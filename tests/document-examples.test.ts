import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import mammoth from "mammoth";
import wordPage from "../data/tools/word-to-markdown-converter.json" with { type: "json" };
import pdfPage from "../data/tools/pdf-to-markdown-converter.json" with { type: "json" };
import { documentToMarkdown } from "../lib/document-markdown.ts";
import { htmlToMarkdown } from "../lib/markdown-converters.ts";

test("published sample documents produce the Markdown shown on the page", async () => {
  for (const page of [wordPage, pdfPage]) {
    for (const example of page.examples) {
      assert.equal(example.file, "/examples/" + example.input);
      const bytes = await readFile(new URL("../public" + example.file, import.meta.url));
      const result = example.input.endsWith(".pdf")
        ? await documentToMarkdown(new File([Uint8Array.from(bytes)], example.input), "pdf")
        : htmlToMarkdown((await mammoth.convertToHtml({ buffer: bytes }, { externalFileAccess: false, includeEmbeddedStyleMap: false })).value);
      assert.equal(result, example.output, example.input);
    }
  }
});
