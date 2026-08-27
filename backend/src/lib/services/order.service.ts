import {
  createOrder as saveOrder,
  getCouponByCode,
  updateCoupon,
  getStoreSettings,
  getProductById,
  updateProduct,
} from "@/lib/data/repositories";
import { isProductSellable } from "@/lib/products/stock";
import type { CartItem } from "@/types";
import type { Order, OrderItem, ShippingAddress } from "@/types";

export interface CreateOrderInput {
  userId: string;
  items: CartItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: Order["paymentMethod"];
  couponCode?: string;
  notes?: string;
  shippingCost?: number;
}

export async function createOrderFromCart(input: CreateOrderInput): Promise<Order> {
  const products = new Map<string, NonNullable<Awaited<ReturnType<typeof getProductById>>>>();
  const requestedQuantities = new Map<string, number>();
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Invalid quantity for ${item.name}`);
    }
    const product = await getProductById(item.productId);
    if (!product || !isProductSellable(product)) {
      throw new Error(`${item.name} is sold out`);
    }
    const requested = (requestedQuantities.get(item.productId) || 0) + item.quantity;
    if (requested > product.stock) {
      throw new Error(`Only ${product.stock} unit(s) of ${item.name} available`);
    }
    products.set(item.productId, product);
    requestedQuantities.set(item.productId, requested);
  }

  // Never trust browser-supplied names, prices, images, or installation charges.
  const orderItems: OrderItem[] = input.items.map((item) => {
    const product = products.get(item.productId)!;
    const installationRequested =
      item.installationRequested === true && product.installationAvailable;
    return {
      id: crypto.randomUUID(),
      productId: product.id,
      productName: product.name,
      productImage: product.images[0]?.url || "",
      productSlug: product.slug,
      sku: product.sku,
      quantity: item.quantity,
      price: product.price,
      originalPrice: product.originalPrice,
      variant: item.variant,
      installationRequested,
      installationPrice: installationRequested ? product.installationPrice : undefined,
    };
  });

  const subtotal = orderItems.reduce(
    (s, i) => s + i.price * i.quantity + (i.installationPrice || 0),
    0
  );

  let discount = 0;
  if (input.couponCode) {
    const coupon = await getCouponByCode(input.couponCode);
    if (coupon && coupon.isActive) {
      const now = new Date();
      if (new Date(coupon.validFrom) <= now && new Date(coupon.validTo) >= now) {
        if (!coupon.minOrderAmount || subtotal >= coupon.minOrderAmount) {
          if (coupon.type === "fixed") discount = coupon.value;
          else if (coupon.type === "percentage") {
            discount = (subtotal * coupon.value) / 100;
            if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
          }
          await updateCoupon(coupon.id, { usedCount: coupon.usedCount + 1 });
        }
      }
    }
  }

  const settings = await getStoreSettings();
  const standardShipping =
    subtotal >= settings.freeShippingThreshold ? 0 : settings.standardShipping;
  const allowedShippingCosts = new Set([standardShipping, settings.expressShipping]);
  const shippingCost =
    input.shippingCost != null && allowedShippingCosts.has(input.shippingCost)
      ? input.shippingCost
      : standardShipping;
  const total = Math.max(0, subtotal + shippingCost - discount);

  const order: Order = {
    id: crypto.randomUUID(),
    orderNumber: `${settings.orderPrefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
    userId: input.userId,
    items: orderItems,
    subtotal,
    shippingCost,
    discount,
    tax: 0,
    total,
    status: "pending",
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === "cod" ? "pending" : "paid",
    shippingAddress: input.shippingAddress,
    couponCode: input.couponCode,
    notes: input.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const saved = await saveOrder(order);

  // Decrement stock; products with stock <= 0 become sold out via normalizeProductAvailability
  for (const [productId, quantity] of requestedQuantities) {
    const product = products.get(productId);
    if (!product) continue;
    const nextStock = Math.max(0, product.stock - quantity);
    await updateProduct(product.id, {
      stock: nextStock,
      inStock: nextStock > 0,
    });
  }

  return saved;
}

export async function validateCoupon(code: string, subtotal: number) {
  const coupon = await getCouponByCode(code);
  if (!coupon) return { valid: false, message: "Invalid coupon code" };
  if (!coupon.isActive) return { valid: false, message: "Coupon is inactive" };

  const now = new Date();
  if (new Date(coupon.validFrom) > now || new Date(coupon.validTo) < now) {
    return { valid: false, message: "Coupon has expired" };
  }
  if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
    return { valid: false, message: `Minimum order Rs. ${coupon.minOrderAmount} required` };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, message: "Coupon usage limit reached" };
  }

  let discount = 0;
  if (coupon.type === "fixed") discount = coupon.value;
  else if (coupon.type === "percentage") {
    discount = (subtotal * coupon.value) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  }

  return { valid: true, discount, coupon };
}
