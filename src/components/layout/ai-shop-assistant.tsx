"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Copy,
  GitCompareArrows,
  MessageCircle,
  MessageSquare,
  Package,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { AppImage as Image } from "@/components/ui/app-image";
import { api } from "@/lib/api/client";
import { useBrand } from "@/lib/brand/brand-context";
import { whatsappHref } from "@/lib/brand/config";
import { cn, formatPrice } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import type { Order, Product } from "@/types";

type ChatRole = "user" | "assistant";
type Panel = "cart" | "compare" | "checkout" | "order" | null;

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  products?: Product[];
  order?: Order;
}

interface CheckoutDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  shipping: "standard" | "express";
}

type CheckoutField = "fullName" | "phone" | "address" | "city";
type CheckoutErrors = Partial<Record<CheckoutField, string>>;

interface CompareRow {
  label: string;
  values: string[];
  /** Index of the column that wins this row, when one objectively does. */
  bestIndex?: number;
}

const SUGGESTIONS = [
  "Floor matting for Honda Civic",
  "Compare top covers under Rs 10,000",
  "Seat covers for Corolla 2022",
];

const PROVINCES = ["Punjab", "Sindh", "KPK", "Balochistan", "AJK", "Gilgit-Baltistan"];
const FREE_SHIPPING_THRESHOLD = 1500;
const STANDARD_SHIPPING = 100;
const EXPRESS_SHIPPING = 250;
const MAX_COMPARE = 3;
const INPUT_MAX_HEIGHT = 96;

const FALLBACK_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect fill='%23F3F4F6' width='80' height='80'/%3E%3C/svg%3E";

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function spec(product: Product, label: string): string | undefined {
  return product.specifications?.find(
    (item) => item.label.toLowerCase() === label.toLowerCase()
  )?.value;
}

function fitLabel(product: Product): string {
  const fits = product.vehicleCompatibility ?? [];
  if (!fits.length) return "Universal fit";
  return fits
    .slice(0, 2)
    .map((fit) => `${fit.brand} ${fit.model} ${fit.yearFrom}-${fit.yearTo}`)
    .join(", ");
}

function indexOfMin(values: number[]): number | undefined {
  if (values.length < 2) return undefined;
  const min = Math.min(...values);
  if (values.filter((value) => value === min).length > 1) return undefined;
  return values.indexOf(min);
}

function indexOfMax(values: number[]): number | undefined {
  if (values.length < 2) return undefined;
  const max = Math.max(...values);
  if (max <= 0) return undefined;
  if (values.filter((value) => value === max).length > 1) return undefined;
  return values.indexOf(max);
}

function buildCompareRows(products: Product[]): CompareRow[] {
  return [
    {
      label: "Price",
      values: products.map((product) => formatPrice(product.price)),
      bestIndex: indexOfMin(products.map((product) => product.price)),
    },
    {
      label: "Discount",
      values: products.map((product) =>
        product.discount ? `${product.discount}% off` : "No discount"
      ),
      bestIndex: indexOfMax(products.map((product) => product.discount || 0)),
    },
    {
      label: "Rating",
      values: products.map((product) =>
        product.rating ? `${product.rating}/5 · ${product.reviewCount} reviews` : "Not rated yet"
      ),
      bestIndex: indexOfMax(products.map((product) => product.rating || 0)),
    },
    {
      label: "Material",
      values: products.map((product) => spec(product, "Material") || "Not listed"),
    },
    {
      label: "Build",
      values: products.map(
        (product) => spec(product, "Construction") || spec(product, "Pieces") || "Not listed"
      ),
    },
    {
      label: "Colour",
      values: products.map((product) => spec(product, "Color") || "Ask staff"),
    },
    {
      label: "Vehicle fit",
      values: products.map(fitLabel),
    },
    {
      label: "Warranty",
      values: products.map((product) => product.warranty || "Not listed"),
    },
    {
      label: "Installation",
      values: products.map((product) =>
        product.installationAvailable
          ? product.installationPrice
            ? `Available · ${formatPrice(product.installationPrice)}`
            : "Available"
          : "Not required"
      ),
    },
    {
      label: "Availability",
      values: products.map((product) =>
        product.inStock && product.stock > 0 ? `${product.stock} in stock` : "Sold out"
      ),
      bestIndex: indexOfMax(products.map((product) => (product.inStock ? product.stock : 0))),
    },
  ];
}

export function AiShopAssistant() {
  const brand = useBrand();
  const user = useAuthStore((s) => s.user);
  const cartItems = useCartStore((s) => s.items);
  const couponCode = useCartStore((s) => s.couponCode);
  const couponDiscount = useCartStore((s) => s.couponDiscount);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clearCart = useCartStore((s) => s.clearCart);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);

  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [compareProducts, setCompareProducts] = useState<Product[]>([]);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [checkoutErrors, setCheckoutErrors] = useState<CheckoutErrors>({});
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [checkout, setCheckout] = useState<CheckoutDetails>({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "Punjab",
    postalCode: "",
    shipping: "standard",
  });
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I am the ${brand.shortName || "store"} shopping assistant. Tell me your car and what you need — I can suggest products, compare them, and place a Cash on Delivery order right here.`,
    },
  ]);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.shopAssistantStatus().then((res) => {
      if (!cancelled && res.success && res.data?.enabled) setEnabled(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open || panel) return;
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, open, loading, panel]);

  // The widget is a full-screen sheet on phones, so lock the page behind it.
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 639px)").matches) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (panel) setPanel(null);
      else setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, panel]);

  const whatsappUrl = useMemo(() => {
    if (!brand.whatsapp?.replace(/\D/g, "")) return null;
    const text = encodeURIComponent("Hi! I need help choosing a product.");
    return `${whatsappHref(brand.whatsapp)}?text=${text}`;
  }, [brand.whatsapp]);

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) =>
          sum +
          item.price * item.quantity +
          (item.installationRequested ? item.installationPrice || 0 : 0),
        0
      ),
    [cartItems]
  );
  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const compareRows = useMemo(() => buildCompareRows(compareProducts), [compareProducts]);
  const visibleCompareRows = useMemo(
    () =>
      onlyDifferences
        ? compareRows.filter((row) => new Set(row.values).size > 1)
        : compareRows,
    [compareRows, onlyDifferences]
  );

  const shippingCost =
    checkout.shipping === "express"
      ? EXPRESS_SHIPPING
      : cartSubtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING;
  const checkoutTotal = Math.max(0, cartSubtotal + shippingCost - couponDiscount);

  if (!enabled) return null;

  const resizeInput = (element: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, INPUT_MAX_HEIGHT)}px`;
  };

  const pushAssistant = (content: string, extra?: Partial<ChatMessage>) => {
    setMessages((prev) => [...prev, { id: newId(), role: "assistant", content, ...extra }]);
  };

  const openCheckout = () => {
    if (!cartItems.length) {
      setPanel("cart");
      pushAssistant("Your cart is empty. Add a product first, then I can take you to checkout.");
      return;
    }
    setCheckoutStep(1);
    setCheckoutErrors({});
    if (user) {
      setCheckout((current) => ({
        ...current,
        fullName: current.fullName || user.name || "",
        phone: current.phone || user.phone || "",
      }));
    }
    setPanel("checkout");
    pushAssistant(
      user
        ? "Let's complete your order. Confirm your contact and delivery details, then place the Cash on Delivery order."
        : "Please sign in to place the order. Your cart stays saved, then come back here to finish checkout."
    );
  };

  const updateCheckout = <K extends keyof CheckoutDetails>(
    field: K,
    value: CheckoutDetails[K]
  ) => {
    setCheckout((current) => ({ ...current, [field]: value }));
    if (field === "fullName" || field === "phone" || field === "address" || field === "city") {
      setCheckoutErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const nextCheckoutStep = () => {
    const errors: CheckoutErrors = {};

    if (checkoutStep === 1) {
      if (checkout.fullName.trim().length < 2) errors.fullName = "Enter your full name";
      if (checkout.phone.replace(/\D/g, "").length < 10) {
        errors.phone = "Enter a valid mobile number";
      }
      setCheckoutErrors(errors);
      if (!Object.keys(errors).length) setCheckoutStep(2);
      return;
    }

    if (checkoutStep === 2) {
      if (checkout.address.trim().length < 5) errors.address = "Enter a complete street address";
      if (checkout.city.trim().length < 2) errors.city = "Enter your city";
      setCheckoutErrors(errors);
      if (!Object.keys(errors).length) setCheckoutStep(3);
    }
  };

  const addToCart = (product: Product) => {
    if (!product.inStock || product.stock <= 0) {
      toast.error("This product is sold out");
      return;
    }
    addItem({
      productId: product.id,
      name: product.name,
      image: product.images[0]?.url || "",
      slug: product.slug,
      price: product.price,
      originalPrice: product.originalPrice,
      quantity: 1,
      maxStock: product.stock,
    });
    toast.success("Added to cart", { id: `ai-cart-${product.id}` });
  };

  const toggleCompare = (product: Product) => {
    setCompareProducts((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current.filter((item) => item.id !== product.id);
      }
      if (current.length >= MAX_COMPARE) {
        toast.error(`You can compare up to ${MAX_COMPARE} products`);
        return current;
      }
      return [...current, product];
    });
  };

  const submitCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    const applied = await applyCoupon(code);
    setCouponLoading(false);
    if (applied) {
      setCouponInput("");
      toast.success("Coupon applied");
    } else {
      toast.error("Invalid or expired coupon");
    }
  };

  const copyOrderNumber = async (orderNumber: string) => {
    try {
      await navigator.clipboard.writeText(orderNumber);
      toast.success("Order number copied");
    } catch {
      toast.error("Could not copy. Please note it manually.");
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: "Fresh start. What are you shopping for today?",
      },
    ]);
    setCompareProducts([]);
    setPanel(null);
  };

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;

    const next: ChatMessage[] = [...messages, { id: newId(), role: "user", content }];
    setMessages(next);
    setInput("");
    resizeInput(inputRef.current);

    if (/\b(check\s*out|place (?:the )?order|complete (?:the )?order|buy now)\b/i.test(content)) {
      openCheckout();
      return;
    }
    if (/\b(cart|basket)\b/i.test(content) && /\b(show|open|view|my|see)\b/i.test(content)) {
      setPanel("cart");
      pushAssistant(
        cartItems.length
          ? "Here is your cart. Adjust quantities, apply a coupon, or start checkout."
          : "Your cart is empty right now. Ask me for a recommendation first."
      );
      return;
    }
    if (/\b(track|order status|order number)\b/i.test(content) && lastOrder) {
      setPanel("order");
      pushAssistant(`Your latest order is ${lastOrder.orderNumber}.`);
      return;
    }

    setLoading(true);
    const history = next
      .filter((message) => message.id !== "welcome")
      .map((message) => ({ role: message.role, content: message.content }));

    const res = await api.shopAssistant(history);
    setLoading(false);

    if (!res.success || !res.data) {
      pushAssistant(res.error || "I could not answer just now. Please try again.");
      return;
    }

    const recommended = res.data.products;
    pushAssistant(res.data.reply, { products: recommended });

    const comparisonAsked =
      res.data.compare ?? /\b(compare|comparison|versus|vs\.?|difference)\b/i.test(content);
    if (comparisonAsked && recommended.length >= 2) {
      setCompareProducts(recommended.slice(0, MAX_COMPARE));
      setOnlyDifferences(false);
      setPanel("compare");
    }
  };

  const placeOrder = async () => {
    if (!user || !cartItems.length || placingOrder) return;

    setPlacingOrder(true);
    const res = await api.createOrder({
      items: cartItems,
      customerEmail: user.email,
      shippingAddress: {
        fullName: checkout.fullName.trim(),
        phone: checkout.phone.trim(),
        address: checkout.address.trim(),
        city: checkout.city.trim(),
        state: checkout.state,
        postalCode: checkout.postalCode.trim(),
        country: "Pakistan",
      },
      paymentMethod: "cod",
      couponCode: couponCode || undefined,
      shippingCost,
      notes: "Order placed through AI shopping assistant",
    });
    setPlacingOrder(false);

    if (!res.success || !res.data) {
      toast.error(res.error || "Could not place order");
      return;
    }

    const order = res.data;
    clearCart();
    setLastOrder(order);
    setPanel("order");
    pushAssistant(
      `Your order is confirmed. Order number ${order.orderNumber} — please save it to track your delivery.`,
      { order }
    );
    toast.success(`Order ${order.orderNumber} placed`);
  };

  const panelTitle: Record<Exclude<Panel, null>, string> = {
    cart: `Your cart (${cartCount})`,
    compare: "Compare products",
    checkout: "Secure checkout",
    order: "Order confirmed",
  };

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close shopping assistant" : "Open AI shopping assistant"}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "fixed z-[55] h-14 w-14 items-center justify-center rounded-full",
          "bg-primary text-white shadow-lg shadow-primary/30",
          "transition-all hover:scale-105 active:scale-95",
          "bottom-[calc(8.75rem+env(safe-area-inset-bottom,0px))] right-4",
          "lg:bottom-24 lg:right-6",
          // The mobile sheet has its own close button, so keep the screen clear.
          open ? "hidden sm:flex" : "flex"
        )}
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
        {!open && cartCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-primary shadow">
            {cartCount}
          </span>
        )}
      </button>

      {open && (
        <button
          type="button"
          aria-label="Close shopping assistant"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[56] bg-black/50 backdrop-blur-sm sm:hidden"
        />
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI shopping assistant"
          className={cn(
            "fixed z-[57] flex flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-950",
            // Phones: full-screen sheet so the table and forms get real room.
            "inset-0",
            // Tablets and up: docked panel beside the floating buttons.
            "sm:inset-auto sm:bottom-24 sm:right-4 sm:rounded-2xl sm:border sm:border-border",
            "sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-[23rem]",
            "md:w-[27rem]",
            "lg:bottom-24 lg:right-6 lg:h-[min(40rem,calc(100dvh-9rem))] lg:w-[30rem]"
          )}
        >
          <div className="flex items-center gap-2 bg-primary px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top,0px))] text-white sm:pt-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight">Shopping assistant</p>
              <p className="flex items-center gap-1.5 truncate text-[11px] text-white/80">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-green-400" />
                <span className="truncate">Online · {brand.shortName}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={resetChat}
              className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
              aria-label="Start a new chat"
              title="New chat"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-lg bg-white/15 p-2 hover:bg-white/25 xs:block"
                aria-label="Continue on WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
              aria-label="Close shopping assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {panel === "checkout" || panel === "order" ? (
            <div className="flex items-center gap-1 border-b border-border px-2 py-2">
              <button
                type="button"
                onClick={() => setPanel(panel === "order" ? null : "cart")}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-foreground dark:hover:bg-gray-900"
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h3 className="min-w-0 flex-1 truncate text-sm font-bold">{panelTitle[panel]}</h3>
            </div>
          ) : (
            <div
              role="tablist"
              aria-label="Assistant sections"
              className="grid grid-cols-3 border-b border-border"
            >
              {(
                [
                  { id: null, label: "Chat", icon: MessageSquare, badge: 0 },
                  {
                    id: "compare" as const,
                    label: "Compare",
                    icon: GitCompareArrows,
                    badge: compareProducts.length,
                  },
                  {
                    id: "cart" as const,
                    label: "Cart",
                    icon: ShoppingCart,
                    badge: cartCount,
                  },
                ] as const
              ).map((tab) => {
                const active = panel === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPanel(tab.id)}
                    className={cn(
                      "-mb-px flex items-center justify-center gap-1.5 border-b-2 px-1 py-2.5 text-[11px] font-semibold transition-colors sm:text-xs",
                      active
                        ? "border-primary text-primary"
                        : "border-transparent text-gray-500 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                    {tab.badge > 0 && (
                      <span
                        className={cn(
                          "flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold",
                          active ? "bg-primary text-white" : "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        )}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative flex-1 overflow-hidden">
            <div
              ref={listRef}
              className="h-full space-y-3 overflow-y-auto overscroll-contain px-3 py-3 sm:px-3.5"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex items-end gap-2",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {message.role === "assistant" && (
                    <span className="mb-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:flex">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div
                    className={cn(
                      "min-w-0 rounded-2xl px-3 py-2 text-[13px] leading-relaxed sm:text-sm",
                      message.role === "user"
                        ? "max-w-[85%] rounded-br-md bg-primary text-white"
                        : "max-w-[90%] rounded-bl-md bg-gray-100 text-foreground dark:bg-gray-900 sm:max-w-[85%]"
                    )}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>

                    {message.products && message.products.length > 0 && (
                      <ul className="mt-2 space-y-2">
                        {message.products.map((product) => {
                          const selected = compareProducts.some((item) => item.id === product.id);
                          return (
                            <li
                              key={product.id}
                              className="rounded-xl bg-white p-2 text-foreground shadow-sm dark:bg-gray-950"
                            >
                              <div className="flex gap-2">
                                <Link href={`/products/${product.slug}`} className="shrink-0">
                                  <Image
                                    src={product.images[0]?.url || FALLBACK_SVG}
                                    alt={product.name}
                                    width={56}
                                    height={56}
                                    className="h-12 w-12 rounded-lg object-cover sm:h-14 sm:w-14"
                                  />
                                </Link>
                                <div className="min-w-0 flex-1">
                                  <Link
                                    href={`/products/${product.slug}`}
                                    className="line-clamp-2 text-xs font-medium hover:text-primary"
                                  >
                                    {product.name}
                                  </Link>
                                  <p className="text-xs font-semibold text-primary">
                                    {formatPrice(product.price)}
                                    {product.inStock ? "" : " · sold out"}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-2 grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => addToCart(product)}
                                  className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg bg-primary/10 px-2 py-1.5 text-[11px] font-semibold text-primary"
                                >
                                  <ShoppingCart className="h-3 w-3 shrink-0" />
                                  <span className="truncate">Add to cart</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleCompare(product);
                                    setPanel("compare");
                                  }}
                                  className={cn(
                                    "inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold",
                                    selected
                                      ? "border-green-500 text-green-600"
                                      : "border-border text-gray-500"
                                  )}
                                >
                                  <GitCompareArrows className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{selected ? "Selected" : "Compare"}</span>
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {message.order && (
                      <button
                        type="button"
                        onClick={() => {
                          setLastOrder(message.order!);
                          setPanel("order");
                        }}
                        className="mt-2 flex w-full items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-left text-green-900 dark:border-green-900 dark:bg-green-950/30 dark:text-green-100"
                      >
                        <CheckCircle className="h-4 w-4 shrink-0 text-green-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10px] uppercase tracking-wide opacity-70">
                            Order number
                          </span>
                          <span className="block truncate font-bold">
                            {message.order.orderNumber}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-gray-100 px-3 py-2.5 dark:bg-gray-900">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70" />
                  </div>
                </div>
              )}
            </div>

            {panel && (
              <div className="absolute inset-0 flex flex-col bg-white dark:bg-gray-950">
                <div className="flex-1 overflow-y-auto p-3 sm:p-3.5">
                  {panel === "cart" && (
                    <div>
                      {cartItems.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-6 text-center">
                          <ShoppingCart className="mx-auto mb-2 h-7 w-7 text-gray-300" />
                          <p className="text-xs font-semibold">Your cart is empty</p>
                          <p className="mt-1 text-[11px] text-gray-500">
                            Ask me for a recommendation, then tap Add to cart.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <ul className="space-y-2">
                            {cartItems.map((item) => (
                              <li
                                key={item.id}
                                className="flex items-center gap-2 rounded-xl border border-border p-2"
                              >
                                <Image
                                  src={item.image || FALLBACK_SVG}
                                  alt={item.name}
                                  width={40}
                                  height={40}
                                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-medium">{item.name}</p>
                                  <div className="mt-1 flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateQuantity(item.productId, item.quantity - 1, item.variant)
                                      }
                                      className="flex h-6 w-6 items-center justify-center rounded border border-border text-sm leading-none"
                                      aria-label={`Decrease ${item.name} quantity`}
                                    >
                                      −
                                    </button>
                                    <span className="min-w-5 text-center text-[11px] font-semibold">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateQuantity(item.productId, item.quantity + 1, item.variant)
                                      }
                                      disabled={item.quantity >= item.maxStock}
                                      className="flex h-6 w-6 items-center justify-center rounded border border-border text-sm leading-none disabled:opacity-30"
                                      aria-label={`Increase ${item.name} quantity`}
                                    >
                                      +
                                    </button>
                                    <span className="ml-auto text-[11px] font-semibold text-primary">
                                      {formatPrice(item.price * item.quantity)}
                                    </span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.productId, item.variant)}
                                  className="p-1 text-gray-400 hover:text-red-500"
                                  aria-label={`Remove ${item.name}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>

                          {couponCode ? (
                            <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-[11px] text-green-700 dark:border-green-900 dark:bg-green-950/30">
                              <span className="flex items-center gap-1 font-semibold">
                                <Tag className="h-3 w-3" /> {couponCode} · −{formatPrice(couponDiscount)}
                              </span>
                              <button type="button" onClick={removeCoupon} className="hover:underline">
                                Remove
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <input
                                value={couponInput}
                                onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    void submitCoupon();
                                  }
                                }}
                                placeholder="Coupon code"
                                className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-transparent px-3 text-base uppercase outline-none focus:border-primary sm:h-9 sm:text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => void submitCoupon()}
                                disabled={couponLoading || !couponInput.trim()}
                                className="rounded-lg border border-primary px-3 text-xs font-semibold text-primary disabled:opacity-40"
                              >
                                {couponLoading ? "Checking…" : "Apply"}
                              </button>
                            </div>
                          )}

                          <div className="rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-900">
                            <div className="flex justify-between">
                              <span>Subtotal</span>
                              <span className="font-semibold">{formatPrice(cartSubtotal)}</span>
                            </div>
                            {couponDiscount > 0 && (
                              <div className="mt-1 flex justify-between text-green-600">
                                <span>Coupon</span>
                                <span>− {formatPrice(couponDiscount)}</span>
                              </div>
                            )}
                            <p className="mt-1 text-[10px] text-gray-500">
                              Delivery is calculated at checkout.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={openCheckout}
                            className="flex w-full items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-white"
                          >
                            Continue to checkout <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {panel === "compare" && (
                    <div>
                      {compareProducts.length < 2 ? (
                        <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-6 text-center">
                          <GitCompareArrows className="mx-auto mb-2 h-7 w-7 text-primary/60" />
                          <p className="text-xs font-semibold">
                            {compareProducts.length === 1
                              ? "Add one more product"
                              : "Nothing to compare yet"}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-500">
                            Tap Compare on 2–3 product cards, or ask me to compare options.
                          </p>
                          {compareProducts.length === 1 && (
                            <p className="mt-2 truncate text-[11px] font-medium">
                              Selected: {compareProducts[0].name}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <label className="flex items-center gap-2 text-[11px] font-medium text-gray-600 dark:text-gray-300">
                            <input
                              type="checkbox"
                              checked={onlyDifferences}
                              onChange={(event) => setOnlyDifferences(event.target.checked)}
                              className="h-3.5 w-3.5 rounded border-border text-primary"
                            />
                            Show only differences
                          </label>

                          <div className="-mx-3 overflow-x-auto overscroll-x-contain px-3">
                            <table className="w-full min-w-[20rem] border-collapse text-left text-[11px]">
                              <thead>
                                <tr>
                                  <th
                                    scope="col"
                                    className="sticky left-0 z-10 w-14 bg-white p-1.5 align-bottom text-[9px] font-bold uppercase tracking-wide text-gray-400 dark:bg-gray-950 sm:w-20"
                                  >
                                    Feature
                                  </th>
                                  {compareProducts.map((product) => (
                                    <th
                                      key={product.id}
                                      scope="col"
                                      className="min-w-[6.5rem] border-b border-border p-1.5 align-top font-normal sm:min-w-[7.5rem]"
                                    >
                                      <div className="relative">
                                        <button
                                          type="button"
                                          onClick={() => toggleCompare(product)}
                                          className="absolute -right-1 -top-1 rounded-full bg-white p-0.5 text-gray-400 shadow-sm hover:text-red-500 dark:bg-gray-900"
                                          aria-label={`Remove ${product.name} from comparison`}
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                        <Image
                                          src={product.images[0]?.url || FALLBACK_SVG}
                                          alt={product.name}
                                          width={120}
                                          height={64}
                                          className="mb-1.5 h-14 w-full rounded-lg object-cover"
                                        />
                                        <Link
                                          href={`/products/${product.slug}`}
                                          className="line-clamp-2 font-semibold hover:text-primary"
                                        >
                                          {product.name}
                                        </Link>
                                      </div>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {visibleCompareRows.map((row, rowIndex) => (
                                  <tr
                                    key={row.label}
                                    className={cn(
                                      "border-b border-border",
                                      rowIndex % 2 === 1 && "bg-gray-50 dark:bg-gray-900/50"
                                    )}
                                  >
                                    <th
                                      scope="row"
                                      className={cn(
                                        "sticky left-0 z-10 p-1.5 align-top text-[9px] font-bold uppercase tracking-wide text-gray-400",
                                        rowIndex % 2 === 1
                                          ? "bg-gray-50 dark:bg-gray-900"
                                          : "bg-white dark:bg-gray-950"
                                      )}
                                    >
                                      {row.label}
                                    </th>
                                    {row.values.map((value, columnIndex) => (
                                      <td
                                        key={`${row.label}-${compareProducts[columnIndex].id}`}
                                        className={cn(
                                          "p-1.5 align-top",
                                          row.bestIndex === columnIndex
                                            ? "font-bold text-green-600 dark:text-green-400"
                                            : "font-medium"
                                        )}
                                      >
                                        {value}
                                        {row.bestIndex === columnIndex && (
                                          <span className="ml-1 align-middle text-[9px] font-bold text-green-600">
                                            ★
                                          </span>
                                        )}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr>
                                  <td className="sticky left-0 z-10 bg-white dark:bg-gray-950" />
                                  {compareProducts.map((product) => (
                                    <td key={product.id} className="p-1.5 align-top">
                                      <button
                                        type="button"
                                        onClick={() => addToCart(product)}
                                        disabled={!product.inStock}
                                        className="w-full rounded-lg bg-primary px-1.5 py-2 text-[10px] font-bold text-white disabled:opacity-40"
                                      >
                                        Add to cart
                                      </button>
                                    </td>
                                  ))}
                                </tr>
                              </tfoot>
                            </table>
                          </div>

                          {visibleCompareRows.length === 0 && (
                            <p className="rounded-lg bg-gray-50 p-3 text-center text-[11px] text-gray-500 dark:bg-gray-900">
                              These products match on every listed attribute.
                            </p>
                          )}

                          <p className="text-[10px] text-gray-400">
                            ★ marks the strongest value in that row.
                          </p>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setCompareProducts([])}
                              className="flex-1 rounded-xl border border-border px-3 py-2 text-[11px] font-semibold text-gray-500 hover:text-red-500"
                            >
                              Clear comparison
                            </button>
                            <button
                              type="button"
                              onClick={() => setPanel("cart")}
                              className="flex-1 rounded-xl border border-primary px-3 py-2 text-[11px] font-semibold text-primary"
                            >
                              View cart ({cartCount})
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {panel === "checkout" && !user && (
                    <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                      <p className="mb-3">
                        Sign in to place the order securely. Your cart stays saved.
                      </p>
                      <Link
                        href="/auth/login"
                        className="inline-flex rounded-lg bg-primary px-3 py-2 font-semibold text-white"
                      >
                        Sign in to continue
                      </Link>
                    </div>
                  )}

                  {panel === "checkout" && user && (
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between text-[10px] font-medium">
                          {["Contact", "Delivery", "Review"].map((label, index) => {
                            const step = (index + 1) as 1 | 2 | 3;
                            return (
                              <div
                                key={label}
                                className={cn(
                                  "flex items-center gap-1",
                                  checkoutStep >= step ? "text-primary" : "text-gray-400"
                                )}
                              >
                                <span
                                  className={cn(
                                    "flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-bold",
                                    checkoutStep > step
                                      ? "border-primary bg-primary text-white"
                                      : checkoutStep === step
                                        ? "border-primary bg-primary/10"
                                        : "border-gray-300"
                                  )}
                                >
                                  {checkoutStep > step ? <CheckCircle className="h-3 w-3" /> : step}
                                </span>
                                {label}
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${(checkoutStep / 3) * 100}%` }}
                          />
                        </div>
                      </div>

                      {checkoutStep === 1 && (
                        <div className="space-y-2">
                          <label className="block text-[10px] font-semibold text-gray-500">
                            Full name
                            <input
                              value={checkout.fullName}
                              onChange={(event) => updateCheckout("fullName", event.target.value)}
                              placeholder="e.g. Ahmed Khan"
                              autoComplete="name"
                              className={cn(
                                "mt-1 h-11 w-full rounded-lg border bg-transparent px-3 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs",
                                checkoutErrors.fullName ? "border-red-400" : "border-border"
                              )}
                            />
                            {checkoutErrors.fullName && (
                              <span className="mt-1 block font-normal text-red-500">
                                {checkoutErrors.fullName}
                              </span>
                            )}
                          </label>
                          <label className="block text-[10px] font-semibold text-gray-500">
                            Mobile number
                            <input
                              value={checkout.phone}
                              onChange={(event) => updateCheckout("phone", event.target.value)}
                              placeholder="e.g. 0300 1234567"
                              inputMode="tel"
                              autoComplete="tel"
                              className={cn(
                                "mt-1 h-11 w-full rounded-lg border bg-transparent px-3 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs",
                                checkoutErrors.phone ? "border-red-400" : "border-border"
                              )}
                            />
                            {checkoutErrors.phone && (
                              <span className="mt-1 block font-normal text-red-500">
                                {checkoutErrors.phone}
                              </span>
                            )}
                          </label>
                          <button
                            type="button"
                            onClick={nextCheckoutStep}
                            className="flex w-full items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-white"
                          >
                            Continue to delivery <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {checkoutStep === 2 && (
                        <div className="space-y-2">
                          <label className="block text-[10px] font-semibold text-gray-500">
                            Street address
                            <input
                              value={checkout.address}
                              onChange={(event) => updateCheckout("address", event.target.value)}
                              placeholder="House, street and area"
                              autoComplete="street-address"
                              className={cn(
                                "mt-1 h-11 w-full rounded-lg border bg-transparent px-3 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs",
                                checkoutErrors.address ? "border-red-400" : "border-border"
                              )}
                            />
                            {checkoutErrors.address && (
                              <span className="mt-1 block font-normal text-red-500">
                                {checkoutErrors.address}
                              </span>
                            )}
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="block text-[10px] font-semibold text-gray-500">
                              City
                              <input
                                value={checkout.city}
                                onChange={(event) => updateCheckout("city", event.target.value)}
                                placeholder="Lahore"
                                autoComplete="address-level2"
                                className={cn(
                                  "mt-1 h-11 w-full min-w-0 rounded-lg border bg-transparent px-3 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs",
                                  checkoutErrors.city ? "border-red-400" : "border-border"
                                )}
                              />
                              {checkoutErrors.city && (
                                <span className="mt-1 block font-normal text-red-500">
                                  {checkoutErrors.city}
                                </span>
                              )}
                            </label>
                            <label className="block text-[10px] font-semibold text-gray-500">
                              Province
                              <select
                                value={checkout.state}
                                onChange={(event) => updateCheckout("state", event.target.value)}
                                className="mt-1 h-11 w-full min-w-0 rounded-lg border border-border bg-transparent px-2 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs"
                              >
                                {PROVINCES.map((province) => (
                                  <option key={province} value={province}>
                                    {province}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <label className="block text-[10px] font-semibold text-gray-500">
                            Postal code <span className="font-normal">(optional)</span>
                            <input
                              value={checkout.postalCode}
                              onChange={(event) => updateCheckout("postalCode", event.target.value)}
                              placeholder="54000"
                              inputMode="numeric"
                              autoComplete="postal-code"
                              className="mt-1 h-11 w-full rounded-lg border border-border bg-transparent px-3 text-base text-foreground outline-none focus:border-primary sm:h-10 sm:text-xs"
                            />
                          </label>
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setCheckoutStep(1)}
                              className="flex items-center justify-center gap-1 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" /> Back
                            </button>
                            <button
                              type="button"
                              onClick={nextCheckoutStep}
                              className="flex items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-white"
                            >
                              Review <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {checkoutStep === 3 && (
                        <div className="space-y-2">
                          <div className="rounded-xl border border-border p-2.5 text-[11px]">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-semibold">{checkout.fullName}</p>
                                <p className="text-gray-500">{checkout.phone}</p>
                                <p className="mt-1 text-gray-500">
                                  {checkout.address}, {checkout.city}, {checkout.state}
                                  {checkout.postalCode ? ` ${checkout.postalCode}` : ""}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setCheckoutStep(1)}
                                className="shrink-0 font-semibold text-primary hover:underline"
                              >
                                Edit
                              </button>
                            </div>
                          </div>

                          <div className="rounded-xl border border-border p-2.5">
                            <div className="mb-2 flex items-center justify-between">
                              <p className="text-[11px] font-semibold">Items ({cartCount})</p>
                              <button
                                type="button"
                                onClick={() => setPanel("cart")}
                                className="text-[10px] font-semibold text-primary hover:underline"
                              >
                                Edit cart
                              </button>
                            </div>
                            <ul className="max-h-24 space-y-1 overflow-y-auto">
                              {cartItems.map((item) => (
                                <li key={item.id} className="flex justify-between gap-2 text-[10px]">
                                  <span className="truncate text-gray-500">
                                    {item.quantity}× {item.name}
                                  </span>
                                  <span className="shrink-0 font-medium">
                                    {formatPrice(item.price * item.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <p className="pt-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                            Delivery method
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {(["standard", "express"] as const).map((method) => {
                              const cost =
                                method === "express"
                                  ? EXPRESS_SHIPPING
                                  : cartSubtotal >= FREE_SHIPPING_THRESHOLD
                                    ? 0
                                    : STANDARD_SHIPPING;
                              return (
                                <button
                                  key={method}
                                  type="button"
                                  onClick={() => updateCheckout("shipping", method)}
                                  className={cn(
                                    "rounded-lg border px-2 py-2 text-left text-[11px]",
                                    checkout.shipping === method
                                      ? "border-primary bg-primary/5"
                                      : "border-border"
                                  )}
                                >
                                  <span className="block font-semibold capitalize">{method}</span>
                                  <span className="text-gray-500">
                                    {cost === 0 ? "Free" : formatPrice(cost)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="rounded-xl bg-gray-50 p-2.5 text-xs dark:bg-gray-900">
                            <div className="flex justify-between">
                              <span>Subtotal</span>
                              <span>{formatPrice(cartSubtotal)}</span>
                            </div>
                            <div className="mt-1 flex justify-between">
                              <span>Delivery</span>
                              <span>{shippingCost ? formatPrice(shippingCost) : "Free"}</span>
                            </div>
                            {couponDiscount > 0 && (
                              <div className="mt-1 flex justify-between text-green-600">
                                <span>Coupon {couponCode}</span>
                                <span>− {formatPrice(couponDiscount)}</span>
                              </div>
                            )}
                            <div className="mt-2 flex justify-between border-t border-border pt-2 font-bold">
                              <span>Total · COD</span>
                              <span className="text-primary">{formatPrice(checkoutTotal)}</span>
                            </div>
                          </div>

                          <div className="flex items-start gap-2 rounded-xl bg-green-50 p-2.5 text-[10px] text-green-800 dark:bg-green-950/30 dark:text-green-200">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                            <p>
                              Cash on Delivery. Stock, prices, coupon and delivery charges are
                              verified on the server before the order is created.
                            </p>
                          </div>

                          <div className="grid grid-cols-[auto_1fr] gap-2">
                            <button
                              type="button"
                              onClick={() => setCheckoutStep(2)}
                              disabled={placingOrder}
                              className="flex items-center justify-center gap-1 rounded-xl border border-border px-3 py-2.5 text-xs font-semibold disabled:opacity-50"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" /> Back
                            </button>
                            <button
                              type="button"
                              onClick={() => void placeOrder()}
                              disabled={placingOrder || cartItems.length === 0}
                              className="rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                            >
                              {placingOrder
                                ? "Placing order…"
                                : `Confirm order · ${formatPrice(checkoutTotal)}`}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {panel === "order" && lastOrder && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-center dark:border-green-900 dark:bg-green-950/30">
                        <CheckCircle className="mx-auto mb-2 h-8 w-8 text-green-600" />
                        <p className="text-xs font-semibold text-green-900 dark:text-green-100">
                          Thank you! Your order is confirmed.
                        </p>
                        <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-green-700 dark:text-green-300">
                          Your order number
                        </p>
                        <p className="select-all break-all text-lg font-black text-green-900 dark:text-green-50">
                          {lastOrder.orderNumber}
                        </p>
                        <button
                          type="button"
                          onClick={() => void copyOrderNumber(lastOrder.orderNumber)}
                          className="mx-auto mt-2 inline-flex items-center gap-1 rounded-lg border border-green-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-green-700 dark:border-green-800 dark:bg-gray-950 dark:text-green-200"
                        >
                          <Copy className="h-3 w-3" /> Copy order number
                        </button>
                      </div>

                      <dl className="overflow-hidden rounded-xl border border-border text-[11px]">
                        {[
                          { label: "Total paid on delivery", value: formatPrice(lastOrder.total) },
                          { label: "Payment method", value: "Cash on Delivery" },
                          { label: "Status", value: "Confirmed — being processed" },
                          {
                            label: "Deliver to",
                            value: `${lastOrder.shippingAddress.fullName}, ${lastOrder.shippingAddress.city}`,
                          },
                          { label: "Contact", value: lastOrder.shippingAddress.phone },
                        ].map((row, index) => (
                          <div
                            key={row.label}
                            className={cn(
                              "flex justify-between gap-3 px-3 py-2",
                              index % 2 === 1 && "bg-gray-50 dark:bg-gray-900/50"
                            )}
                          >
                            <dt className="text-gray-500">{row.label}</dt>
                            <dd className="text-right font-semibold">{row.value}</dd>
                          </div>
                        ))}
                      </dl>

                      <div className="grid gap-2">
                        <Link
                          href={`/track-order?order=${encodeURIComponent(lastOrder.orderNumber)}`}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2.5 text-xs font-bold text-white"
                        >
                          <Package className="h-3.5 w-3.5" /> Track this order
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPanel(null)}
                          className="rounded-xl border border-border px-3 py-2.5 text-xs font-semibold"
                        >
                          Keep shopping
                        </button>
                      </div>

                      <p className="text-center text-[10px] text-gray-400">
                        Save your order number. You can also ask me to “track my order”.
                      </p>
                    </div>
                  )}

                  {panel === "order" && !lastOrder && (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[11px] text-gray-500">
                      No order placed in this chat yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {!panel && messages.length <= 2 && (
            <div className="border-t border-border px-3 pb-2 pt-2">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-border px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            className="flex items-end gap-2 border-t border-border p-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:pb-2"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <div className="relative flex-1">
              <textarea
                ref={inputRef}
                value={input}
                rows={1}
                onChange={(event) => {
                  setInput(event.target.value);
                  resizeInput(event.target);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                onFocus={() => setPanel(null)}
                placeholder="Ask about floor mats, top covers, your car…"
                maxLength={600}
                disabled={loading}
                className={cn(
                  "w-full resize-none rounded-xl border border-border bg-transparent px-3 py-2.5 pr-12 leading-snug outline-none",
                  // 16px on phones stops iOS Safari from zooming the page on focus.
                  "text-base sm:text-sm",
                  "placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
                )}
              />
              {input.length > 400 && (
                <span className="absolute bottom-1.5 right-3 text-[9px] text-gray-400">
                  {input.length}/600
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition-opacity disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
