import type { DirectoryTool } from "@/lib/home-tools";

const titles: Record<string, string> = {
  "/json-beautifier": "JSON Beautify",
  "/sentence-case-converter": "Sentence Case"
};

const descriptions: Record<string, string> = {
  "/json-to-any": "converts or parses JSON in one workspace. Choose CSV, JSON Parse, YAML, XML, TypeScript, Java, or Python, then copy or download the result.",
  "/wingdings-translator": "converts characters to their Unicode Wingdings symbols and back. Choose Encode or Decode before running.",
  "/sentence-case-converter": "capitalizes the first letter of each sentence and lowercases the remaining letters.",
  "/csv-to-json": "turns CSV rows into a JSON array. The first row provides field names, and each remaining row becomes an object.",
  "/csv-to-markdown": "turns comma-separated rows into a Markdown table. The first row becomes the table header.",
  "/markdown-table-generator": "builds a Markdown table from comma-separated rows. Put the column names in the first row.",
  "/json-beautifier": "makes compact or unevenly indented JSON easier to read. Paste valid JSON, run the tool, and copy the formatted output.",
  "/json-formatter": "validates JSON syntax and lets you choose readable indentation or compact output.",
  "/json-validator": "checks JSON syntax and formats valid input. Correct any reported error before running the tool again.",
  "/json-viewer": "displays formatted JSON so you can read nested objects and arrays.",
  "/code-formatter": "formats JavaScript with consistent indentation and spacing.",
  "/code-beautifier": "makes compact JavaScript code easier to read by formatting it.",
  "/mdx-formatter": "formats Markdown with JSX. Paste MDX, run the formatter, and copy or download the formatted output.",
  "/html-formatter": "lets you indent HTML for reading or minify it for compact output.",
  "/pdf-to-markdown-converter": "extracts selectable text from an uploaded PDF and adds Markdown headings by page. Scanned pages require OCR.",
  "/word-to-markdown-converter": "converts text, headings, and lists from an uploaded .docx file into Markdown.",
  "/base64-encode": "encodes UTF-8 text, decodes Base64, or decodes and formats JSON. Choose a mode before running.",
  "/base64-decode": "decodes Base64 containing UTF-8 text.",
  "/base64-encode-and-decode": "converts UTF-8 text to Base64 or decodes Base64 back to text. Choose the mode before running.",
  "/base32-decode": "decodes Base32 containing UTF-8 text. Standard padding is optional.",
  "/morse-code-decoder": "converts dots and dashes to text. Separate letters with spaces and words with a slash.",
  "/base58-decode": "decodes UTF-8 text using the Bitcoin Base58 alphabet.",
  "/jwt-decode": "shows the JSON header and payload of a JWT. The decoded token is unverified.",
  "/utf-8-encoder-decoder": "converts text to hexadecimal UTF-8 bytes or converts those bytes back to text.",
  "/binary-code-translator": "converts text to eight-bit UTF-8 groups or decodes complete binary bytes back to text.",
  "/text-to-hex": "converts between text and UTF-8 hexadecimal bytes. Switch direction to decode a hex string.",
  "/text-to-binary": "converts UTF-8 text to groups of eight binary digits.",
  "/minify-json": "removes whitespace outside JSON strings to make the document more compact.",
  "/unix-to-date": "converts a Unix timestamp in whole seconds to a UTC date and time.",
  "/date-to-unix": "converts a date or a timestamp with an explicit time zone to Unix seconds.",
  "/regex-tester": "finds matches for a regular expression. Put the pattern on the first line and the text to test below it.",
  "/online-notepad": "saves your draft in this browser as you type. Copy the note or download it as a text file.",
  "/copy-and-paste-symbols": "copies a symbol to your clipboard when you select it.",
  "/hieroglyphics-translator": "turns names and initials written in English letters into decorative Egyptian hieroglyphs.",
  "/lorem-ipsum-generator": "creates 1 to 20 paragraphs of plain placeholder text for your layout.",
  "/compare-two-lists": "finds matches and items unique to either list.",
  "/email-extractor": "extracts email addresses from pasted text and removes exact duplicates.",
  "/number-to-words-converter": "spells out integers, negative numbers, and decimals in English.",
  "/shakespeare-translator": "rewrites familiar English phrases in a Shakespearean style.",
  "/number-sorter": "sorts numbers from smallest to largest.",
  "/cursive-generator": "turns English letters into copyable script or bold script.",
  "/fancy-text-generator": "restyles letters and numbers for names, headings, and captions.",
  "/zalgo-text-generator": "adds glitch marks to letters and numbers at three intensity levels.",
  "/bold-text-generator": "turns English letters and digits into copyable bold Unicode text.",
  "/ascii-art-generator": "turns short text into a plain-text banner.",
  "/text-compare": "shows added and removed lines in two versions of a text.",
  "/phonetic-spelling-tool": "spells Latin letters using NATO phonetic alphabet words.",
  "/roman-numeral-dates": "converts a year or a date in YYYY-MM-DD format into Roman numerals.",
  "/character-remover": "removes every occurrence of the letters, spaces, or symbols you choose.",
  "/apa-citation-generator": "formats webpage details as an APA 7 reference you can copy into your reference list.",
  "/utm-generator": "adds campaign parameters to a URL. Provide the URL, source, medium, and campaign on separate lines."
};

export function getVerifiedDirectoryCopy(tool: DirectoryTool) {
  const title = titles[tool.href] ?? tool.name;
  const details = descriptions[tool.href];
  const action = tool.description.charAt(0).toLowerCase() + tool.description.slice(1).replace(/\.$/, "");
  return {
    title,
    description: details ? `${title} ${details}` : `Use ${title} to ${action}.`
  };
}
