import { htmlToMarkdown } from "./markdown-converters.ts";
import { assertToolOutput } from "./tool-processors.ts";

export async function wordToMarkdown(data: ArrayBuffer) {
  const { default: mammoth } = await import("mammoth");
  const html = await mammoth.convertToHtml({ arrayBuffer: data }, {
    externalFileAccess: false,
    includeEmbeddedStyleMap: false,
    convertImage: mammoth.images.imgElement(async () => ({ src: "" }))
  });
  const result = htmlToMarkdown(html.value);
  if (!result.trim()) throw new Error("No text was found in this Word document.");
  return assertToolOutput(result);
}

export async function pdfToMarkdown(data: ArrayBuffer) {
  const [{ getDocument }, { WorkerMessageHandler }] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs")
  ]);
  // Load PDF.js locally, so there is no external worker URL or document upload.
  Object.assign(globalThis, { pdfjsWorker: { WorkerMessageHandler } });
  const task = getDocument({
    data: new Uint8Array(data),
    useWasm: false,
    useWorkerFetch: false,
    useSystemFonts: false,
    disableFontFace: true
  });
  try {
    const document = await task.promise;
    if (document.numPages > 100) throw new Error("Use a PDF with 100 pages or fewer.");
    const pages: string[] = [];
    let total = 0;
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      const text = items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "").join("").trim();
      if (text) {
        const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/[\\`*_\[\]#|]/g, "\\$&");
        total += escaped.length;
        if (total > 490_000) throw new Error("The extracted document text is too large.");
        pages.push(`## Page ${number}\n\n${escaped}`);
      }
      page.cleanup();
    }
    if (!pages.length) throw new Error("No selectable text was found. Scanned PDFs require OCR before conversion.");
    return assertToolOutput(pages.join("\n\n"));
  } finally {
    await task.destroy();
  }
}

export async function documentToMarkdown(file: File, kind: "pdf" | "docx") {
  if (!file.name.toLowerCase().endsWith(`.${kind}`)) throw new Error(`Choose a .${kind} file.`);
  if (file.size > 15 * 1024 * 1024) throw new Error("Choose a file of 15 MB or less.");
  const data = await file.arrayBuffer();
  return kind === "pdf" ? pdfToMarkdown(data) : wordToMarkdown(data);
}
