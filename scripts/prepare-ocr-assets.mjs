import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const packageDir = (name) => dirname(require.resolve(`${name}/package.json`));
const target = new URL("../public/ocr-assets/", import.meta.url);
await mkdir(target, { recursive: true });
const files = [
  [join(packageDir("tesseract.js"), "dist", "worker.min.js"), "worker.min.js"],
  [join(packageDir("tesseract.js-core"), "tesseract-core-lstm.wasm.js"), "tesseract-core-lstm.wasm.js"],
  [join(packageDir("@tesseract.js-data/eng"), "4.0.0_best_int", "eng.traineddata.gz"), "eng.traineddata.gz"]
];
await Promise.all(files.map(([source, name]) => copyFile(source, new URL(name, target))));
