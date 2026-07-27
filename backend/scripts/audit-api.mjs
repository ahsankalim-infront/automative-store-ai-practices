/**
 * Smoke-audit Express API used by store + dashboard + admin.
 * Usage: node scripts/audit-api.mjs
 */
const BASE = process.env.BACKEND_URL || "http://localhost:4000";

const results = [];

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  OK  ${name}`);
  } catch (e) {
    results.push({ name, ok: false, error: e.message });
    console.log(`  FAIL ${name}: ${e.message}`);
  }
}

async function json(path, init = {}) {
  const res = await fetch(`${BASE}${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return body;
}

async function main() {
  console.log(`\nAuditing backend API at ${BASE}\n`);

  let health;
  await check("GET /health", async () => {
    const res = await fetch(`${BASE}/health`);
    health = await res.json();
    if (!health.success) throw new Error("health failed");
    console.log(`       dataSource=${health.data?.dataSource}`);
  });

  // ── Store / public ──────────────────────────────────────────
  console.log("\n[Store / public]");
  for (const path of [
    "/api/categories",
    "/api/brands",
    "/api/vehicles",
    "/api/products?limit=3",
    "/api/services",
    "/api/stores",
    "/api/blogs",
    "/api/banners",
    "/api/hero-slides",
    "/api/bundle-offers",
    "/api/about-content",
    "/api/brand",
    "/api/home-layout",
    "/api/seo",
    "/api/promotion-popup",
    "/api/search?q=seat&limit=4",
  ]) {
    await check(`GET ${path}`, () => json(path));
  }

  // ── Auth ────────────────────────────────────────────────────
  console.log("\n[Auth]");
  let adminToken = "";
  let customerToken = "";
  await check("POST /api/auth/admin/login", async () => {
    const body = await json("/api/auth/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@autozone.pk", password: "Admin@123" }),
    });
    adminToken = body.data.token;
    if (!adminToken) throw new Error("no token");
  });
  await check("POST /api/auth/login (customer)", async () => {
    const body = await json("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ahmed@email.com", password: "Customer@123" }),
    });
    customerToken = body.data.token;
    if (!customerToken) throw new Error("no token");
  });
  await check("GET /api/auth/me (admin)", () =>
    json("/api/auth/me", { headers: { Authorization: `Bearer ${adminToken}` } })
  );
  await check("GET /api/auth/me (customer)", () =>
    json("/api/auth/me", { headers: { Authorization: `Bearer ${customerToken}` } })
  );

  // ── Customer dashboard ──────────────────────────────────────
  console.log("\n[Customer dashboard]");
  const cust = { headers: { Authorization: `Bearer ${customerToken}` } };
  for (const path of ["/api/orders", "/api/bookings", "/api/notifications", "/api/users/me"]) {
    await check(`GET ${path}`, () => json(path, cust));
  }
  await check("POST /api/orders/track", () =>
    json("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "0300-1234567" }),
    })
  );
  await check("POST /api/coupons/validate", () =>
    json("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "INVALIDTEST", subtotal: 1000 }),
    }).catch((e) => {
      // invalid coupon may return success:false with 400 — accept structured error
      if (String(e.message).toLowerCase().includes("coupon") || String(e.message).includes("400")) {
        return;
      }
      // Some implementations return { success:true, data:{ valid:false } }
      throw e;
    })
  );

  // Coupons validate often returns 200 with valid:false
  await check("POST /api/coupons/validate (soft)", async () => {
    const res = await fetch(`${BASE}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "INVALIDTEST", subtotal: 1000 }),
    });
    const body = await res.json();
    if (typeof body.success !== "boolean") throw new Error("bad response shape");
  });

  await check("POST /api/contact", () =>
    json("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Audit Bot",
        phone: "03001234567",
        subject: "API audit",
        message: "Smoke test contact message",
      }),
    })
  );
  await check("POST /api/newsletter", () =>
    json("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: `audit-${Date.now()}@example.com` }),
    })
  );

  // ── Admin dashboard ─────────────────────────────────────────
  console.log("\n[Admin dashboard]");
  const adm = { headers: { Authorization: `Bearer ${adminToken}` } };
  for (const path of [
    "/api/admin/stats",
    "/api/admin/nav-counts",
    "/api/admin/orders",
    "/api/admin/customers",
    "/api/admin/products",
    "/api/admin/settings",
    "/api/admin/seo",
    "/api/admin/home-layout",
    "/api/admin/role-permissions",
    "/api/admin/activity-logs?limit=5",
    "/api/admin/files",
    "/api/admin/notifications/list",
    "/api/admin/resources/categories",
    "/api/admin/resources/brands",
    "/api/admin/resources/products",
    "/api/admin/bundle-offers/section",
    "/api/admin/about-content/journey-section",
    "/api/admin/reports?type=sales_summary",
  ]) {
    await check(`GET ${path}`, () => json(path, adm));
  }

  await check("GET /uploads/<file> static", async () => {
    const list = await json("/api/admin/files", adm);
    const first = Array.isArray(list.data) ? list.data[0] : null;
    if (!first?.url) {
      // no files yet — hit a known migrated asset if present
      const res = await fetch(
        `${BASE}/uploads/ERD-Image-Apr-21-2026-02_05_33-PM-3160033e.webp`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return;
    }
    const res = await fetch(`${BASE}${first.url}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${first.url}`);
  });

  // ── Summary ─────────────────────────────────────────────────
  const failed = results.filter((r) => !r.ok);
  const passed = results.filter((r) => r.ok);
  console.log(`\n======== SUMMARY ========`);
  console.log(`Passed: ${passed.length}`);
  console.log(`Failed: ${failed.length}`);
  if (failed.length) {
    for (const f of failed) console.log(` - ${f.name}: ${f.error}`);
    process.exit(1);
  }
  console.log(`All audited endpoints OK.\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
