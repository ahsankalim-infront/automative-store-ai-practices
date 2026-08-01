/**
 * Generate PDF from docs/admin-operations-guide.html
 * Usage: node scripts/generate-admin-guide-pdf.mjs
 * Output: docs/Admin-Operations-Guide.pdf
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const htmlPath = path.join(root, "docs", "admin-operations-guide.html");
const pdfPath = path.join(root, "docs", "Admin-Operations-Guide.pdf");
const htmlUrl = `file:///${htmlPath.replace(/\\/g, "/")}`;

if (!fs.existsSync(htmlPath)) {
  console.error("Missing:", htmlPath);
  process.exit(1);
}

const edgePaths = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

const browser = edgePaths.find((p) => fs.existsSync(p));

if (!browser) {
  console.log("\nPDF auto-generation needs Microsoft Edge or Google Chrome.\n");
  console.log("Manual export:");
  console.log("  1. Open docs/admin-operations-guide.html in your browser");
  console.log("  2. Press Ctrl+P → Destination: Save as PDF");
  console.log("  3. Save as docs/Admin-Operations-Guide.pdf\n");
  process.exit(0);
}

const args = [
  "--headless=new",
  "--disable-gpu",
  `--print-to-pdf=${pdfPath}`,
  "--no-pdf-header-footer",
  htmlUrl,
];

console.log("Generating PDF with:", path.basename(browser));
const proc = spawn(browser, args, { stdio: "inherit" });

proc.on("close", (code) => {
  if (code === 0 && fs.existsSync(pdfPath)) {
    const size = (fs.statSync(pdfPath).size / 1024).toFixed(1);
    console.log(`\nCreated: docs/Admin-Operations-Guide.pdf (${size} KB)\n`);
  } else {
    console.error("\nPDF generation failed. Open docs/admin-operations-guide.html and print to PDF manually.\n");
    process.exit(code || 1);
  }
});
