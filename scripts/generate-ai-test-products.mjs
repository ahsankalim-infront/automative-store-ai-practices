import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jsonDir = path.join(root, "data", "json");
const productsPath = path.join(jsonDir, "products.json");
const categoriesPath = path.join(jsonDir, "categories.json");
const vehiclesPath = path.join(jsonDir, "vehicle-makes.json");

const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));
const categories = JSON.parse(fs.readFileSync(categoriesPath, "utf8"));
const vehicleMakes = JSON.parse(fs.readFileSync(vehiclesPath, "utf8"));

const vehicles = vehicleMakes.flatMap((make) =>
  make.models.map((model) => ({
    makeId: make.id,
    makeSlug: make.slug,
    makeName: make.name,
    modelId: model.id,
    modelSlug: model.slug,
    modelName: model.name,
    bodyType: model.bodyType || "Car",
    yearFrom: Math.min(...model.years),
    yearTo: Math.max(...model.years),
  }))
);

if (vehicles.length === 0) {
  throw new Error("No vehicle models found in vehicle-makes.json");
}

const floorStyles = [
  {
    name: "5D Eco Leather",
    material: "PU Leather + EVA Foam",
    layers: "5D, 3 layers",
    colors: ["Black", "Beige", "Coffee Brown", "Black with Red Stitch"],
    price: 6500,
    originalPrice: 7500,
    warranty: "6 Months",
  },
  {
    name: "7D Diamond",
    material: "Premium PU Leather + Detachable Carpet",
    layers: "7D, 5 layers",
    colors: ["Black", "Tan", "Maroon", "Black with Beige Stitch"],
    price: 8500,
    originalPrice: 10000,
    warranty: "1 Year",
  },
  {
    name: "9D Luxury",
    material: "Nappa-Style Leather + Coil Layer",
    layers: "9D, 6 layers",
    colors: ["Jet Black", "Mocha Brown", "Burgundy", "Black with Blue Stitch"],
    price: 11500,
    originalPrice: 13500,
    warranty: "1 Year",
  },
  {
    name: "TPE All Weather",
    material: "Odorless TPE Rubber",
    layers: "Single-piece molded",
    colors: ["Black", "Charcoal Grey"],
    price: 7800,
    originalPrice: 9000,
    warranty: "1 Year",
  },
  {
    name: "Premium Coil",
    material: "Heavy-Duty PVC Coil",
    layers: "18 mm coil",
    colors: ["Black", "Grey", "Beige", "Red and Black"],
    price: 5200,
    originalPrice: 6200,
    warranty: "6 Months",
  },
];

const coverStyles = [
  {
    name: "Waterproof All Weather",
    material: "210D Oxford Polyester",
    layers: "3-layer",
    colors: ["Silver", "Black", "Navy Blue"],
    price: 5200,
    originalPrice: 6200,
    waterproof: "Yes — rain and dust resistant",
    warranty: "6 Months",
  },
  {
    name: "Silver UV Shield",
    material: "Reflective PEVA + Cotton Lining",
    layers: "4-layer",
    colors: ["Reflective Silver"],
    price: 6800,
    originalPrice: 8000,
    waterproof: "Yes — UV and rain protection",
    warranty: "1 Year",
  },
  {
    name: "Premium Cotton Lined",
    material: "Oxford Fabric + Soft Cotton Lining",
    layers: "5-layer",
    colors: ["Grey", "Silver and Black"],
    price: 8500,
    originalPrice: 10000,
    waterproof: "Yes — scratch-safe inner lining",
    warranty: "1 Year",
  },
  {
    name: "Heavy Duty Storm Guard",
    material: "600D Oxford Fabric",
    layers: "6-layer",
    colors: ["Black", "Army Grey"],
    price: 10500,
    originalPrice: 12500,
    waterproof: "Yes — heavy rain and wind straps",
    warranty: "18 Months",
  },
  {
    name: "Indoor Dust Protection",
    material: "Breathable Stretch Polyester",
    layers: "2-layer",
    colors: ["Black", "Red", "Royal Blue"],
    price: 4200,
    originalPrice: 5000,
    waterproof: "Indoor dust protection only",
    warranty: "3 Months",
  },
];

const floorImages = [
  "https://images.unsplash.com/photo-1761846786526-706cf7015afb?auto=format&fit=crop&w=600&h=600&q=80",
  "https://images.unsplash.com/photo-1605437241278-c806d14a4d9?auto=format&fit=crop&w=600&h=600&q=80",
];
const coverImages = [
  "https://images.unsplash.com/photo-1542317048-7a6ce1a438c8?auto=format&fit=crop&w=600&h=600&q=80",
  "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=600&h=600&q=80",
];

function compatibility(vehicle, index) {
  return {
    id: `ai-fit-${String(index).padStart(3, "0")}`,
    brand: vehicle.makeName,
    model: vehicle.modelName,
    makeSlug: vehicle.makeSlug,
    modelSlug: vehicle.modelSlug,
    vehicleMakeId: vehicle.makeId,
    vehicleModelId: vehicle.modelId,
    yearFrom: vehicle.yearFrom,
    yearTo: vehicle.yearTo,
  };
}

function floorProduct(index) {
  const number = index + 1;
  const vehicle = vehicles[index % vehicles.length];
  const vehicleCycle = Math.floor(index / vehicles.length);
  const style = floorStyles[(index + vehicleCycle) % floorStyles.length];
  const color =
    style.colors[(Math.floor(index / floorStyles.length) + vehicleCycle) % style.colors.length];
  const suffix = String(number).padStart(3, "0");
  const discount = Math.round(((style.originalPrice - style.price) / style.originalPrice) * 100);
  const isLarge = /SUV|Crossover|Pickup|Van/i.test(vehicle.bodyType);
  const price = style.price + (isLarge ? 1200 : 0);
  const originalPrice = style.originalPrice + (isLarge ? 1500 : 0);

  return {
    id: `ai-floor-${suffix}`,
    slug: `${vehicle.makeSlug}-${vehicle.modelSlug}-${style.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-floor-matting-${suffix}`,
    name: `${vehicle.makeName} ${vehicle.modelName} ${style.name} Custom Floor Matting — ${color}`,
    sku: `AI-FM-${vehicle.makeSlug.slice(0, 3).toUpperCase()}-${vehicle.modelSlug.slice(0, 4).toUpperCase()}-${suffix}`,
    brand: number % 3 === 0 ? "Maximus" : "Shahzad Poshish",
    brandSlug: number % 3 === 0 ? "maximus" : "shahzad-poshish",
    category: "Car Floor Matting",
    categorySlug: "car-floor-matting",
    images: floorImages.map((url, imageIndex) => ({
      id: `ai-floor-${suffix}-image-${imageIndex + 1}`,
      url,
      alt: `${vehicle.makeName} ${vehicle.modelName} ${style.name} floor matting ${imageIndex ? "installed" : color}`,
      isPrimary: imageIndex === 0,
    })),
    price,
    originalPrice,
    discount,
    stock: 6 + ((index * 7) % 40),
    inStock: true,
    rating: [4.2, 4.4, 4.5, 4.7, 4.8, 4.9][index % 6],
    reviewCount: 3 + ((index * 11) % 90),
    description: `Precision-cut ${style.name} floor matting for ${vehicle.makeName} ${vehicle.modelName} ${vehicle.yearFrom}-${vehicle.yearTo}. ${style.material} construction with raised edges protects the carpet from mud, water, dust, and spills. Anti-slip backing, driver-side heel pad, and easy-clean removable pieces are included. ${color} finish.`,
    shortDescription: `${style.name} custom-fit floor mats for ${vehicle.makeName} ${vehicle.modelName} ${vehicle.yearFrom}-${vehicle.yearTo}, ${color}, waterproof and anti-slip`,
    specifications: [
      { id: `ai-floor-${suffix}-spec-1`, label: "Material", value: style.material },
      { id: `ai-floor-${suffix}-spec-2`, label: "Construction", value: style.layers },
      { id: `ai-floor-${suffix}-spec-3`, label: "Color", value: color },
      { id: `ai-floor-${suffix}-spec-4`, label: "Pieces", value: isLarge ? "6-piece custom set" : "5-piece custom set" },
      { id: `ai-floor-${suffix}-spec-5`, label: "Protection", value: "Waterproof, dustproof, anti-slip" },
      { id: `ai-floor-${suffix}-spec-6`, label: "Warranty", value: style.warranty },
    ],
    vehicleCompatibility: [compatibility(vehicle, number)],
    installationAvailable: true,
    installationPrice: 500,
    warranty: `${style.warranty} Shop Warranty`,
    tags: [
      "floor matting",
      "floor mats",
      style.name.toLowerCase(),
      vehicle.makeSlug,
      vehicle.modelSlug,
      color.toLowerCase(),
      vehicle.bodyType.toLowerCase(),
      "ai-test-catalog",
    ],
    isFeatured: number % 10 === 0,
    isNew: number > 40,
    isBestSeller: number % 7 === 0,
    isFlashSale: number % 13 === 0,
    createdAt: "2026-08-27T00:00:00.000Z",
    updatedAt: "2026-08-27T00:00:00.000Z",
  };
}

function coverProduct(index) {
  const number = index + 1;
  const vehicle = vehicles[index % vehicles.length];
  const vehicleCycle = Math.floor(index / vehicles.length);
  const style = coverStyles[(index + vehicleCycle) % coverStyles.length];
  const color =
    style.colors[(Math.floor(index / coverStyles.length) + vehicleCycle) % style.colors.length];
  const suffix = String(number).padStart(3, "0");
  const isLarge = /SUV|Crossover|Pickup|Van/i.test(vehicle.bodyType);
  const price = style.price + (isLarge ? 1000 : 0);
  const originalPrice = style.originalPrice + (isLarge ? 1200 : 0);
  const discount = Math.round(((originalPrice - price) / originalPrice) * 100);
  const size = isLarge ? "XL" : /Hatchback/i.test(vehicle.bodyType) ? "M" : "L";

  return {
    id: `ai-cover-${suffix}`,
    slug: `${vehicle.makeSlug}-${vehicle.modelSlug}-${style.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-top-cover-${suffix}`,
    name: `${vehicle.makeName} ${vehicle.modelName} ${style.name} Car Top Cover — ${color}`,
    sku: `AI-TC-${vehicle.makeSlug.slice(0, 3).toUpperCase()}-${vehicle.modelSlug.slice(0, 4).toUpperCase()}-${suffix}`,
    brand: number % 4 === 0 ? "Maximus" : "Shahzad Poshish",
    brandSlug: number % 4 === 0 ? "maximus" : "shahzad-poshish",
    category: "Car Top Cover",
    categorySlug: "car-top-cover",
    images: coverImages.map((url, imageIndex) => ({
      id: `ai-cover-${suffix}-image-${imageIndex + 1}`,
      url,
      alt: `${vehicle.makeName} ${vehicle.modelName} ${style.name} top cover ${imageIndex ? "outdoor protection" : color}`,
      isPrimary: imageIndex === 0,
    })),
    price,
    originalPrice,
    discount,
    stock: 5 + ((index * 9) % 35),
    inStock: true,
    rating: [4.1, 4.3, 4.5, 4.6, 4.8, 4.9][index % 6],
    reviewCount: 2 + ((index * 13) % 75),
    description: `${style.name} custom-size car top cover for ${vehicle.makeName} ${vehicle.modelName} ${vehicle.yearFrom}-${vehicle.yearTo}. Made from ${style.material} with mirror pockets, elastic hems, door zipper, reflective safety strips, and windproof buckle straps. Designed for the ${vehicle.bodyType.toLowerCase()} body shape in ${color}.`,
    shortDescription: `${style.name} ${size} top cover for ${vehicle.makeName} ${vehicle.modelName} ${vehicle.yearFrom}-${vehicle.yearTo}, ${color}, ${style.waterproof.toLowerCase()}`,
    specifications: [
      { id: `ai-cover-${suffix}-spec-1`, label: "Material", value: style.material },
      { id: `ai-cover-${suffix}-spec-2`, label: "Construction", value: style.layers },
      { id: `ai-cover-${suffix}-spec-3`, label: "Size", value: `${size} — ${vehicle.bodyType}` },
      { id: `ai-cover-${suffix}-spec-4`, label: "Color", value: color },
      { id: `ai-cover-${suffix}-spec-5`, label: "Weather Protection", value: style.waterproof },
      { id: `ai-cover-${suffix}-spec-6`, label: "Warranty", value: style.warranty },
    ],
    vehicleCompatibility: [compatibility(vehicle, 100 + number)],
    installationAvailable: false,
    warranty: `${style.warranty} Shop Warranty`,
    tags: [
      "car top cover",
      "car cover",
      style.name.toLowerCase(),
      vehicle.makeSlug,
      vehicle.modelSlug,
      color.toLowerCase(),
      vehicle.bodyType.toLowerCase(),
      "ai-test-catalog",
    ],
    isFeatured: number % 10 === 0,
    isNew: number > 40,
    isBestSeller: number % 8 === 0,
    isFlashSale: number % 14 === 0,
    createdAt: "2026-08-27T00:00:00.000Z",
    updatedAt: "2026-08-27T00:00:00.000Z",
  };
}

const retainedProducts = products.filter(
  (product) => !product.tags?.includes("ai-test-catalog")
);
const generatedProducts = [
  ...Array.from({ length: 50 }, (_, index) => floorProduct(index)),
  ...Array.from({ length: 50 }, (_, index) => coverProduct(index)),
];
const nextProducts = [...retainedProducts, ...generatedProducts];

for (const category of categories) {
  if (category.slug === "car-floor-matting" || category.slug === "car-top-cover") {
    category.productCount = nextProducts.filter(
      (product) => product.categorySlug === category.slug
    ).length;
  }
}

fs.writeFileSync(productsPath, `${JSON.stringify(nextProducts, null, 2)}\n`, "utf8");
fs.writeFileSync(categoriesPath, `${JSON.stringify(categories, null, 2)}\n`, "utf8");

console.log(
  `Generated ${generatedProducts.length} AI test products (${generatedProducts.filter((p) => p.categorySlug === "car-floor-matting").length} floor matting, ${generatedProducts.filter((p) => p.categorySlug === "car-top-cover").length} top covers).`
);
console.log(`Catalog now contains ${nextProducts.length} products.`);
