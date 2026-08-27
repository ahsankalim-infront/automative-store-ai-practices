import { getProducts, getStoreSettings } from "@/lib/data/repositories";
import { searchCatalog } from "@/lib/search/catalog-search";
import type { Product } from "@/types";

export type ShopChatRole = "user" | "assistant";

export interface ShopChatMessage {
  role: ShopChatRole;
  content: string;
}

export interface ShopAssistantResult {
  reply: string;
  products: Product[];
  usedFallback: boolean;
  compare: boolean;
}

const FALLBACK_MODELS = [
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
  "gemini-2.0-flash",
  "gemini-flash-latest",
];

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function compactFit(product: Product): string {
  const fits = product.vehicleCompatibility?.slice(0, 4) ?? [];
  if (!fits.length) return "universal / ask staff";
  return fits
    .map((f) => {
      const years =
        f.yearFrom && f.yearTo ? ` ${f.yearFrom}-${f.yearTo}` : "";
      return `${f.brand} ${f.model}${years}`.trim();
    })
    .join("; ");
}

function toCatalogLine(product: Product): string {
  const stock = product.inStock && product.stock > 0 ? "in_stock" : "sold_out";
  const material =
    product.specifications
      ?.find((spec) => spec.label.toLowerCase() === "material")
      ?.value.replace(/\s+/g, " ")
      .slice(0, 60) || "not_listed";
  const desc = (product.shortDescription || product.description || "")
    .replace(/\s+/g, " ")
    .slice(0, 90);
  return [
    `id=${product.id}`,
    `slug=${product.slug}`,
    `name=${product.name}`,
    `price=${product.price}`,
    `category=${product.category}`,
    `brand=${product.brand}`,
    `stock=${stock}`,
    `rating=${product.rating || "new"}`,
    `material=${material}`,
    `warranty=${product.warranty || "not_listed"}`,
    `installation=${product.installationAvailable ? `available:${product.installationPrice || 0}` : "not_needed"}`,
    `fit=${compactFit(product)}`,
    desc ? `note=${desc}` : "",
  ]
    .filter(Boolean)
    .join(" | ");
}

function rankCatalogForQuery(all: Product[], rawQuery: string): Product[] {
  const query = rawQuery.toLowerCase();
  const tokens = query
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !["for", "the", "show", "need", "want", "best"].includes(token));
  const wantsFloor = /\b(floor|mat|matting|carpet)\b/.test(query);
  const wantsCover = /\b(top cover|car cover|body cover|weather cover|dust cover)\b/.test(query);

  return all
    .map((product, index) => {
      const compatibility = (product.vehicleCompatibility ?? [])
        .map((fit) => `${fit.brand} ${fit.model} ${fit.yearFrom} ${fit.yearTo}`)
        .join(" ");
      const haystack = [
        product.name,
        product.category,
        product.brand,
        product.shortDescription,
        product.description,
        ...(product.tags ?? []),
        compatibility,
      ]
        .join(" ")
        .toLowerCase();
      let score = tokens.reduce(
        (total, token) => total + (haystack.includes(token) ? 2 : 0),
        0
      );
      if (wantsFloor && product.categorySlug === "car-floor-matting") score += 20;
      if (wantsCover && product.categorySlug === "car-top-cover") score += 20;
      return { product, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ product }) => product);
}

function pickCatalogContext(
  all: Product[],
  searchHits: Product[],
  ranked: Product[],
  limit = 45
): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of [
    ...searchHits,
    ...ranked,
    ...all.filter((x) => x.isFeatured),
    ...all.filter((x) => x.isBestSeller),
    ...all,
  ]) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length >= limit) break;
  }
  return out;
}

function sanitizeMessages(raw: unknown): ShopChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: ShopChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: string }).role;
    const content = (item as { content?: string }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") continue;
    const trimmed = content.trim().slice(0, 600);
    if (!trimmed) continue;
    out.push({ role, content: trimmed });
    if (out.length >= 12) break;
  }
  return out;
}

function lastUserText(messages: ShopChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content;
  }
  return "";
}

function parseModelJson(text: string): { reply: string; productIds: string[] } {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const parsed = JSON.parse(cleaned) as { reply?: unknown; productIds?: unknown };
  const reply = typeof parsed.reply === "string" ? parsed.reply.trim() : "";
  const productIds = Array.isArray(parsed.productIds)
    ? parsed.productIds.filter((id): id is string => typeof id === "string")
    : [];
  return { reply, productIds };
}

function wantsComparison(text: string): boolean {
  return /\b(compare|comparison|compar\w*|versus|vs\.?|difference|which (?:one|is better)|better option)\b/i.test(
    text
  );
}

/** Comparison is useless with a single result, so top up from the ranked catalog. */
function ensureComparableSet(products: Product[], ranked: Product[]): Product[] {
  if (products.length >= 2) return products.slice(0, 3);
  const out = [...products];
  const seen = new Set(out.map((product) => product.id));
  for (const candidate of ranked) {
    if (out.length >= 3) break;
    if (seen.has(candidate.id)) continue;
    if (out.length && candidate.categorySlug !== out[0].categorySlug) continue;
    seen.add(candidate.id);
    out.push(candidate);
  }
  for (const candidate of ranked) {
    if (out.length >= 2) break;
    if (seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    out.push(candidate);
  }
  return out.slice(0, 3);
}

function hydrateProducts(ids: string[], catalog: Product[], max = 6): Product[] {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const out: Product[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const product = byId.get(id);
    if (!product || seen.has(product.id)) continue;
    seen.add(product.id);
    out.push(product);
    if (out.length >= max) break;
  }
  return out;
}

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("Gemini is not configured");

  const preferred = process.env.GEMINI_MODEL?.trim();
  const models = [...new Set([preferred, ...FALLBACK_MODELS].filter(Boolean))] as string[];

  let lastError = "Gemini request failed";
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
        },
      }),
    });

    const json = (await res.json().catch(() => null)) as {
      error?: { message?: string };
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    } | null;

    if (!res.ok) {
      lastError = json?.error?.message || `Gemini HTTP ${res.status}`;
      const tryNext =
        res.status === 404 || /no longer available|not found|not supported/i.test(lastError);
      if (tryNext) continue;
      throw new Error(lastError);
    }

    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    if (text.trim()) return text;
    lastError = "Empty Gemini response";
  }

  throw new Error(lastError);
}

export async function runShopAssistant(rawMessages: unknown): Promise<ShopAssistantResult> {
  const messages = sanitizeMessages(rawMessages);
  const userText = lastUserText(messages);
  if (!userText) {
    return {
      reply: "Tell me your car (make, model, year) and what you need — seat covers, poshish, steering cover, or accessories.",
      products: [],
      usedFallback: false,
      compare: false,
    };
  }

  const compare = wantsComparison(userText);

  const [settings, allProducts, search] = await Promise.all([
    getStoreSettings(),
    getProducts({}),
    searchCatalog(userText, { limit: 12 }),
  ]);

  const rankedProducts = rankCatalogForQuery(allProducts, userText);
  const catalog = pickCatalogContext(allProducts, search.products, rankedProducts);
  const catalogBlock = catalog.map(toCatalogLine).join("\n");

  const history = messages
    .map((m) => `${m.role === "user" ? "Customer" : "Assistant"}: ${m.content}`)
    .join("\n");

  const storeName = settings.storeName || "the store";
  const prompt = `You are the in-store shopping assistant for ${storeName} in ${settings.addressCity || "Lahore"}.
Help customers find car poshish, seat covers, interior upholstery, and automotive accessories from THIS catalog only.

Rules:
- Recommend only products whose id appears in the catalog.
- If nothing fits, say so and suggest browsing / WhatsApp — do not invent products or prices.
- Prices are in PKR (Rs).
- Be concise (2-5 short sentences). Mix English and simple Urdu if the customer does.
- Ask for make/model/year when fitment matters and it was not given.
- For comparison requests you MUST return exactly 2 or 3 productIds from the same category, and in the reply explain which one suits which buyer (value pick vs premium pick) using price, fitment, rating, warranty, and installation.
- Return JSON: {"reply": string, "productIds": string[]} with 0-6 catalog ids.

Catalog:
${catalogBlock}

Conversation:
${history}`;

  try {
    const raw = await callGemini(prompt);
    const parsed = parseModelJson(raw);
    const modelProducts = hydrateProducts(parsed.productIds, catalog);
    const products = compare
      ? ensureComparableSet(modelProducts, rankedProducts)
      : modelProducts;
    const reply =
      parsed.reply ||
      (products.length
        ? "Here are some options from our catalog."
        : "I could not find a match. Tell me your car and budget, or browse the shop.");
    return { reply, products, usedFallback: false, compare: compare && products.length >= 2 };
  } catch (error) {
    console.error(
      "[ai-shop] Gemini response failed:",
      error instanceof Error ? error.message : error
    );
    const matches = (search.products.length ? search.products : rankedProducts).slice(0, 6);
    const products = compare ? ensureComparableSet(matches, rankedProducts) : matches;
    const reply = products.length
      ? compare
        ? `Here are ${products.length} close options from the catalog — check the comparison table for price, fitment, warranty, and stock.`
        : `I found ${products.length} matching item${products.length === 1 ? "" : "s"} in the catalog. Open a product for details, or tell me your car make, model, and year.`
      : "I could not reach the AI service just now. Try a product search, or tell me your car and what you need.";
    return { reply, products, usedFallback: true, compare: compare && products.length >= 2 };
  }
}
