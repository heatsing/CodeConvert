import assert from "node:assert/strict";
import test from "node:test";
import examples from "../data/verified-tool-examples.json" with { type: "json" };
import { generateVerifiedExamples } from "../lib/verified-example-cases.ts";

test("published examples exactly match the processors and selected modes", async () => {
  assert.deepEqual(await generateVerifiedExamples(), examples, "Run node --experimental-strip-types scripts/generate-tool-examples.ts after reviewing processor changes.");
});

test("representative examples keep Unicode, exact integers and genuine output", () => {
  assert.equal(examples["base64-encode-and-decode"][1].output, "你好 😀");
  assert.match(examples["json-formatter"][1].output, /9007199254740993/);
  assert.equal(examples["sha256-generator"][0].output, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(examples["html-decode"][0].output, "© 中文 😀 &");
  for (const entries of Object.values(examples)) for (const example of entries) assert.doesNotMatch(example.output, /Review note:|processed result appears here|Compare this result with the expected/);
});

test("Markdown converters preserve text and reject malformed CSV", async () => {
  const { csvToMarkdown, htmlToMarkdown, markdownToHtml } = await import("../lib/markdown-converters.ts");
  assert.match(markdownToHtml("<b>literal</b>"), /&lt;b&gt;literal&lt;\/b&gt;/);
  assert.equal(htmlToMarkdown("<p>&lt;tag&gt;</p><style>body {color: red}</style>"), "&lt;tag>");
  assert.match(csvToMarkdown('Title,Notes\r\nAda,"a|b\nc"'), /a\\\|b c/);
  assert.throws(() => csvToMarkdown("Name,Status\nAda"), /Row 2 has 1 fields; expected 2/);
});

test("additional tools reject invalid input without returning a plausible result", async () => {
  const { a1z26Decode, caesarDecode, formatXml, unstringifyJson, utmUrl } = await import("../lib/additional-tool-processors.ts");
  const { base32Decode, base58Decode, morseDecode } = await import("../lib/text-decoders.ts");
  assert.throws(() => a1z26Decode("8-27"), /1–26/);
  assert.throws(() => caesarDecode("26\ntext"), /0 to 25/);
  assert.throws(() => base32Decode("MZ======"), /trailing bits/);
  assert.throws(() => base32Decode("MZXW6="), /padding/);
  assert.throws(() => base58Decode("0"), /Base58/);
  assert.throws(() => morseDecode("......"), /Morse/);
  assert.throws(() => unstringifyJson("{}"), /JSON string/);
  assert.throws(() => utmUrl("ftp://example.com\na\nb\nc"), /HTTP or HTTPS/);
  await assert.rejects(formatXml("<root><child></root>"));
});
