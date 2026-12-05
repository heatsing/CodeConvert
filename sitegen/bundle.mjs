import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import postcss from "postcss";
import tailwind from "tailwindcss";
import autoprefixer from "autoprefixer";

const siteUrl =
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://codeconvert.net";
const gaId =
  process.env.GA_MEASUREMENT_ID ??
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ??
  "G-6NC8K1DFTQ";
const browser = await build({
  entryPoints: ["sitegen/browser.tsx"],
  outdir: "dist/assets",
  entryNames: "[name]-[hash]",
  chunkNames: "chunks/[name]-[hash]",
  platform: "browser",
  format: "esm",
  target: "es2022",
  bundle: true,
  splitting: true,
  minify: true,
  metafile: true,
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.SITE_URL": JSON.stringify(siteUrl),
    "process.env.GA_MEASUREMENT_ID": JSON.stringify(gaId),
    "process.env.NEXT_PUBLIC_SITE_URL": "undefined",
    "process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID": "undefined",
  },
});
const js = Object.entries(browser.metafile.outputs)
  .find(([, o]) => o.entryPoint === "sitegen/browser.tsx")[0]
  .slice(4);
const source = await readFile("sitegen/site.css", "utf8");
const { css } = await postcss([
  tailwind("./tailwind.config.ts"),
  autoprefixer(),
]).process(source, { from: "sitegen/site.css" });
const cssPath =
  "/assets/site-" +
  createHash("sha256").update(css).digest("hex").slice(0, 12) +
  ".css";
await writeFile("dist" + cssPath, css);
await writeFile("build/assets.json", JSON.stringify({ js, css: cssPath }));
await build({
  entryPoints: ["sitegen/catalog.tsx"],
  outfile: "build/catalog.cjs",
  platform: "node",
  format: "cjs",
  bundle: true,
  packages: "external",
  target: "node24",
  define: { "process.env.NODE_ENV": '"production"' },
});
