/**
 * cPanel / Passenger-friendly production entry for Next.js.
 * Start with: node server.js
 * PORT is injected by the host (cPanel Node.js App).
 */
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const fs = require("fs");
const path = require("path");

// cPanel often omits NODE_ENV — ensure production env files load
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = "production";
}

// Load .env / .env.production when host does not inject variables
const root = __dirname;
for (const name of [".env.production.local", ".env.production", ".env.local", ".env"]) {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

// Hard fallback — frontend-only deploy always targets production API
if (!process.env.BACKEND_URL && !process.env.NEXT_PUBLIC_BACKEND_URL) {
  process.env.BACKEND_URL = "https://api.shahzadposhishhouse.com";
  process.env.NEXT_PUBLIC_BACKEND_URL = "https://api.shahzadposhishhouse.com";
}

const port = parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOSTNAME || "0.0.0.0";
const app = next({ dev: false, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    console.log(`> API backend: ${process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL}`);
    createServer((req, res) => {
      try {
        const parsedUrl = parse(req.url, true);
        handle(req, res, parsedUrl);
      } catch (err) {
        console.error("Request error:", err);
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    }).listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start Next.js server:", err);
    process.exit(1);
  });
