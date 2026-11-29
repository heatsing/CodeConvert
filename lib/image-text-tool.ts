import { assertToolOutput } from "./tool-processors.ts";

export async function recognizeImageText(file: File) {
  if (!/\.(?:png|jpe?g|webp)$/i.test(file.name)) throw new Error("Choose a PNG, JPEG, or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an image of 10 MB or less.");
  const image = await createImageBitmap(file);
  try {
    if (image.width * image.height > 10_000_000) throw new Error("Choose an image with fewer than 10 million pixels.");
  } finally {
    image.close();
  }
  const { createWorker } = await import("tesseract.js");
  const base = new URL("/ocr-assets/", window.location.origin).href;
  const worker = await createWorker("eng", 1, {
    workerPath: `${base}worker.min.js`,
    corePath: `${base}tesseract-core-lstm.wasm.js`,
    langPath: base,
    workerBlobURL: false
  });
  try {
    const result = (await worker.recognize(file)).data.text.trim();
    if (!result) throw new Error("No English text was detected.");
    return assertToolOutput(result);
  } finally {
    await worker.terminate();
  }
}
