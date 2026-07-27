/**
 * Compile backend to a single dist/index.js for cPanel / production Node.
 */
import * as esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");
const outDir = path.join(root, "dist");

const SHIMS = {
  "next/cache": path.join(srcDir, "shims", "next-cache.ts"),
  "next/server": path.join(srcDir, "shims", "next-server.ts"),
  "next/image": path.join(srcDir, "shims", "next-image.ts"),
  react: path.join(srcDir, "shims", "react.ts"),
};

function aliasPlugin() {
  return {
    name: "backend-aliases",
    setup(build) {
      build.onResolve({ filter: /^@\// }, (args) => {
        const rel = args.path.slice(2);
        const candidates = [
          path.join(srcDir, rel),
          path.join(srcDir, `${rel}.ts`),
          path.join(srcDir, `${rel}.tsx`),
          path.join(srcDir, rel, "index.ts"),
          path.join(srcDir, rel, "index.tsx"),
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return { path: candidate };
          }
        }
        return { path: path.join(srcDir, `${rel}.ts`) };
      });

      for (const [id, target] of Object.entries(SHIMS)) {
        const filter = new RegExp(`^${id.replace("/", "\\/")}$`);
        build.onResolve({ filter }, () => ({ path: target }));
      }
    },
  };
}

const gen = spawnSync(process.execPath, [path.join(__dirname, "generate-routes.mjs")], {
  cwd: root,
  stdio: "inherit",
});
if (gen.status !== 0) {
  process.exit(gen.status || 1);
}

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(srcDir, "index.ts")],
  outfile: path.join(outDir, "index.js"),
  platform: "node",
  format: "esm",
  target: "node18",
  bundle: true,
  sourcemap: true,
  logLevel: "info",
  jsx: "automatic",
  packages: "external",
  plugins: [aliasPlugin()],
  banner: {
    js: "/* Automotive Store API — production build */\n",
  },
});

console.log("[build] Output: dist/index.js");
console.log("[build] Start with: node dist/index.js  (or npm start)");
