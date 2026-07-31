/**
 * Smoke test: local Next.js store → production/local API via /api proxy.
 * Usage: node scripts/smoke-store-api.mjs
 * Env:   APP_URL (default http://localhost:3000)
 */
const APP = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const API = `${APP}/api`;

const checks = [];

async function ok(name, fn) {
  try {
    await fn();
    checks.push({ name, ok: true });
    console.log(`  OK   ${name}`);
  } catch (e) {
    checks.push({ name, ok: false, error: e.message });
    console.log(`  FAIL ${name}: ${e.message}`);
  }
}

async function apiJson(path) {
  const res = await fetch(`${API}${path}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return body.data;
}

async function pageContains(path, needle) {
  const res = await fetch(`${APP}${path}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (!html.includes(needle)) throw new Error(`missing "${needle}" in HTML`);
}

async function main() {
  console.log(`\nStore smoke test → ${APP}\n`);

  await ok("GET /api/categories", async () => {
    const data = await apiJson("/categories");
    if (!Array.isArray(data) || data.length === 0) throw new Error("empty categories");
  });

  await ok("GET /api/products?limit=3", async () => {
    const data = await apiJson("/products?limit=3");
    if (!Array.isArray(data) || data.length === 0) throw new Error("empty products");
  });

  await ok("GET /api/products?q=floor", async () => {
    await apiJson("/products?q=floor");
  });

  await ok("GET /api/products/dash-cam-4k-front-rear", async () => {
    const p = await apiJson("/products/dash-cam-4k-front-rear");
    if (!p?.slug) throw new Error("product missing");
  });

  await ok("GET /api/reviews", async () => {
    const data = await apiJson("/reviews");
    if (!Array.isArray(data)) throw new Error("reviews not array");
  });

  await ok("GET /api/brands", () => apiJson("/brands"));
  await ok("GET /api/vehicles", () => apiJson("/vehicles"));
  await ok("GET /api/hero-slides", () => apiJson("/hero-slides"));
  await ok("GET /api/bundle-offers", () => apiJson("/bundle-offers"));
  await ok("GET /api/home-layout", () => apiJson("/home-layout"));

  console.log("\n[Store pages]");
  await ok("GET / (home)", () => pageContains("/", "Top Products"));
  await ok("GET / reviews from API", () => pageContains("/", "Usman Raza"));
  await ok("GET /products?q=floor", () => pageContains("/products?q=floor", "Products"));
  await ok("GET /products/dash-cam-4k-front-rear", () =>
    pageContains("/products/dash-cam-4k-front-rear", "Dash Camera 4K")
  );

  const passed = checks.filter((c) => c.ok).length;
  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${passed}/${checks.length} passed`);
  if (failed.length) {
    failed.forEach((f) => console.log(`  - ${f.name}: ${f.error}`));
    process.exit(1);
  }
  console.log("\nAll store API smoke checks passed.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
