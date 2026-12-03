import { encodingTools } from "./encoding-tools.ts";
import { generateStyledText, textStylesFor } from "./text-styles.ts";
import { validateJavaScript, validateXml, validateYaml } from "./syntax-validators.ts";
import { translateWingdings } from "./wingdings.ts";
import { jsonToAny } from "./json-to-any.ts";
import { textUtilityProcessors } from "./text-utility-processors.ts";
import { a1z26Decode, base64Codec, caesarDecode, formatSvg, formatXml, jsonToYaml, md5Hash, minifyHtml, rot13, toCamelCase, toPascalCase, unstringifyJson, urlCodec, urlSlug, utf8Codec, utmUrl, wordsForCase, type ToolMode } from "./additional-tool-processors.ts";
import { base32Decode, base58Decode, morseDecode, morseEncode } from "./text-decoders.ts";
import { qrCodeSvg } from "./qr-code-tool.ts";
import { decodeJwt, hexToText, minifyJson, textToHex, unicodeDecode } from "./tool-processors.ts";
import { csvToMarkdown, htmlToMarkdown, markdownToHtml } from "./markdown-converters.ts";
import { binaryToText, textToBinary, formatJson, formatSource, minifyJavaScript, csvToJson, jsonToCsv, jsonToXml, jsonToClass, decodeBase64Text, digestText } from "./tool-processors.ts";
import { removeJavaScriptComments } from "./source-comments.ts";
import { encodeBase64Text, decodeHtmlEntities, decodeUrlText, unixSecondsToIso, dateToUnixSeconds } from "./browser-text-codecs.ts";

export type ExampleInput = { title: string; description: string; input: string; mode?: string };
export type VerifiedExample = ExampleInput & { output: string };
type ExampleCase = { examples: ExampleInput[]; run: (input: string, mode?: string) => string | Promise<string> };
const sample = (title: string, description: string, input: string, mode?: string): ExampleInput => ({ title, description, input, ...(mode ? { mode } : {}) });
const jsonSamples = [sample("Nested values", "Objects, arrays, booleans and null remain JSON values after formatting.", '{"user":{"name":"李"},"items":[1,true,null]}'), sample("Large identifier", "Formatting preserves this numeric token beyond the JavaScript safe integer range.", '{"id":9007199254740993,"message":"Hello 😀"}')];
const textSamples = [sample("UTF-8 text", "Chinese characters and an emoji are encoded as UTF-8 bytes.", "你好 😀"), sample("Whitespace", "Leading spaces and line breaks are meaningful input and remain in a round trip.", "  first\nsecond\n")];
const jsSamples = [sample("URL and comment-like string", "The URL and comment-like characters inside the string remain literal text.", 'const data={url:"https://example.com/a//b",text:"/* literal */"};'), sample("Array and function", "The source is parsed and formatted without executing the function.", 'function double(values){return values.map(value=>value*2)}')];

export const verifiedExampleCases: Record<string, ExampleCase> = {};
const add = (slugs: string[], examples: ExampleInput[], run: ExampleCase["run"]) => { for (const slug of slugs) verifiedExampleCases[slug] = { examples, run }; };
add(["base64url-encoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "foo"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "é中 🐢")], encodingTools["base64url-encoder"]);
add(["base64url-decoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "Zm9v"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "w6nkuK0g8J-Qog")], encodingTools["base64url-decoder"]);
add(["base32hex-encoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "foo"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "é中 🐢")], encodingTools["base32hex-encoder"]);
add(["base32hex-decoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "CPNMU==="), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "OEKU9E5D43O9V452")], encodingTools["base32hex-decoder"]);
add(["decimal-byte-encoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "foo"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "é中 🐢")], encodingTools["decimal-byte-encoder"]);
add(["decimal-byte-decoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "102 111 111"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "195 169 228 184 173 32 240 159 144 162")], encodingTools["decimal-byte-decoder"]);
add(["octal-byte-encoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "foo"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "é中 🐢")], encodingTools["octal-byte-encoder"]);
add(["octal-byte-decoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "146 157 157"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "303 251 344 270 255 040 360 237 220 242")], encodingTools["octal-byte-decoder"]);
add(["unicode-code-point-encoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "foo"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "é中 🐢")], encodingTools["unicode-code-point-encoder"]);
add(["unicode-code-point-decoder"], [sample("ASCII text", "A short text value makes the representation easy to check.", "U+0066 U+006F U+006F"), sample("Multilingual text", "Keep the accented letter, Chinese character, emoji, and space.", "U+00E9 U+4E2D U+0020 U+1F422")], encodingTools["unicode-code-point-decoder"]);
add(["graphql-beautifier"], [sample("GraphQL source", "Format a compact sample while retaining its structure.", "query Library{books{id title}}")], (input) => formatSource(input, "graphql"));
add(["less-beautifier"], [sample("Less source", "Format a compact sample while retaining its structure.", "@gap:8px;.card{padding:@gap;&:hover{color:blue}}")], (input) => formatSource(input, "less"));
add(["jsx-beautifier"], [sample("JSX source", "Format a compact sample while retaining its structure.", "export function Card(){return <article><h2>Tea</h2><span>Hot</span></article>}")], (input) => formatSource(input, "javascript"));
add(["tsx-beautifier"], [sample("TSX source", "Format a compact sample while retaining its structure.", "type Props={name:string};export const Card=({name}:Props)=><strong>{name}</strong>;")], (input) => formatSource(input, "typescript"));
add(["svg-beautifier"], [sample("SVG source", "Format a compact sample while retaining its structure.", "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 10 10\"><g><path d=\"M0 0L10 10\"/></g></svg>")], formatSvg);
add(["json-formatter", "json-beautifier"], jsonSamples, formatJson);
add(["json-validator", "json-viewer"], jsonSamples, formatJson);
add(["javascript-formatter", "code-formatter", "code-beautifier"], jsSamples, (input) => formatSource(input, "javascript"));
add(["xml-validator"], [sample("Namespaced document", "Check that the elements and attributes form a well-formed XML document.", '<book xmlns="urn:library"><title>Tea &amp; Coffee</title></book>')], validateXml);
add(["yaml-validator"], [sample("Release configuration", "Validate indentation and mapping keys.", "release:\n  enabled: true\n  regions: [us, eu]")], validateYaml);
add(["javascript-validator"], [sample("Module export", "Check module syntax locally.", "export const double = value => value * 2;")], validateJavaScript);
add(["javascript-minifier"], jsSamples, minifyJavaScript);
add(["typescript-formatter"], [sample("Typed record", "Type annotations are retained while spacing is normalized.", 'type User={name:string;active:boolean};'), sample("Typed function", "Formatting does not execute or type-check this function.", 'function greet(name:string):string{return `Hello ${name}`}')], (input) => formatSource(input, "typescript"));
add(["css-formatter", "css-beautifier"], [sample("CSS declarations", "The selector and declarations are parsed as CSS.", 'p{color:red;margin:0 1rem}'), sample("String content", "Semicolons and braces within a quoted content value remain literal.", 'a::before{content:"a;{b}"}')], (input) => formatSource(input, "css"));
add(["html-formatter"], [sample("Nested tags", "Markup is formatted without rendering or executing it.", '<section><h1>Hello</h1><p>你好 😀</p></section>'), sample("Attribute value", "An ampersand entity in an attribute remains part of the markup.", '<a href="/?a=1&amp;b=2">Open</a>')], (input) => formatSource(input, "html"));
add(["yaml-formatter"], [sample("Nested YAML", "Nested list indentation is preserved by the YAML parser.", 'root:\n  items:\n  - one\n  - two\n'), sample("Quoted value", "Quoted punctuation is treated as string content.", 'message: "a: b # text"\nenabled: true\n')], (input) => formatSource(input, "yaml"));
add(["markdown-formatter"], [sample("List formatting", "Markdown list indentation is normalized.", '# Title\n\n* one\n* two\n'), sample("Code fence", "Code fences remain part of the Markdown document.", 'Text with **bold**.\n\n```text\nhello 😀\n```\n')], (input) => formatSource(input, "markdown"));
add(["graphql-formatter"], [sample("Query fields", "The query is formatted without sending it to a GraphQL server.", '{user(id:1){name email}}'), sample("Named operation", "Variables and a named operation are preserved.", 'query GetUser($id:ID!){user(id:$id){name}}')], (input) => formatSource(input, "graphql"));
add(["base64-encode"], [
  ...textSamples,
  sample("Decode text", "Choose Decode to recover the original text.", encodeBase64Text("你好 😀"), "decode"),
  sample("Decode to JSON", "Decode and format JSON stored as Base64.", encodeBase64Text(jsonSamples[0].input), "decode-json")
], (input, mode) => base64Codec(input, (mode ?? "encode") as ToolMode));
add(["base64-decode"], textSamples.map((entry) => ({ ...entry, input: encodeBase64Text(entry.input) })), decodeBase64Text);
add(["base64-encode-and-decode"], [sample("Encode UTF-8", "Choose Encode to turn this text into Base64.", "你好 😀", "encode"), sample("Decode UTF-8", "Choose Decode to recover the original Unicode text.", encodeBase64Text("你好 😀"), "decode")], (input, mode) => mode === "decode" ? decodeBase64Text(input) : encodeBase64Text(input));
add(["url-encode"], [sample("Query value", "Encode a parameter value before placing it in a URL.", "hello world & 你好 😀"), sample("Reserved characters", "Reserved URL characters are percent-encoded.", "a=b?x#fragment")], encodeURIComponent);
add(["url-decode"], [sample("Unicode value", "Percent-encoded UTF-8 becomes readable text.", encodeURIComponent("hello world & 你好 😀")), sample("Reserved characters", "This decodes a single layer of percent encoding.", "a%3Db%3Fx%23fragment")], decodeUrlText);
add(["html-decode"], [sample("Named and numeric entities", "Named entities and decimal or hexadecimal character references are decoded.", "&copy; &#20013;&#25991; &#x1F600; &amp;"), sample("Decode once", "A doubly escaped ampersand is decoded once; markup remains text output.", "&amp;copy; &lt;script&gt; &NotEqualTilde;")], decodeHtmlEntities);
add(["json-to-csv"], [sample("Quoted values", "Commas, quotes and newlines are quoted correctly in CSV cells.", JSON.stringify([{ name: "Smith, Alice", note: 'She said "hi"\nagain' }])), sample("Spreadsheet formula protection", "Formula-like text is prefixed with an apostrophe for spreadsheet safety.", JSON.stringify([{ name: "=1+1", count: 2 }, { name: "李😀", count: 3 }]))], jsonToCsv);
add(["csv-to-json"], [sample("Quoted multiline cells", "Quoted commas, doubled quotes and line breaks stay within their original fields.", 'name,note\r\n"Smith, Alice","She said ""hi""\nagain"'), sample("Empty field and Unicode", "Empty cells remain empty strings; values are not silently coerced into numbers.", 'name,id,note\n李😀,001,')], csvToJson);
add(["json-to-xml"], [sample("Nested values", "Arrays become item elements under the containing key.", '{"user":{"name":"李"},"roles":["editor","reader"]}'), sample("Escaped text", "Markup punctuation in string values is escaped as XML text.", '{"message":"<b> & hello"}')], jsonToXml);
for (const [slug, language] of [["json-to-typescript", "typescript"], ["json-to-java", "java"], ["json-to-python", "python"]] as const) add([slug], [sample("Model fields", "Types are inferred from this sample only; the result is not a schema guarantee.", '{"name":"Alice","count":2,"active":true}'), sample("Containers and null", "Unknown container values and null receive general types.", '{"items":[],"meta":{},"optional":null}')], (input) => jsonToClass(input, language));
add(["binary-code-translator"], [sample("UTF-8 to bytes", "Each group is one UTF-8 byte, including the emoji's four bytes.", "Hi 😀"), sample("Bytes to Unicode", "Complete binary bytes are decoded as UTF-8.", textToBinary("中文😀"))], (input) => /^(?:[01]{8}\s*)+$/.test(input) ? binaryToText(input) : textToBinary(input));
for (const [slug, algorithm] of [["sha1-generator", "SHA-1"], ["sha256-generator", "SHA-256"], ["sha512-generator", "SHA-512"]] as const) add([slug], [sample("Standard abc vector", "Compare this digest with the standard abc test vector.", "abc"), sample("Unicode bytes", "The digest is calculated over the UTF-8 bytes of the exact input.", "你好 😀")], (input) => digestText(input, algorithm));
add(["comment-remover"], [sample("JavaScript literals", "Select JavaScript. Comment characters inside the URL and string are preserved; removed comments leave spaces.", 'const url = "https://example.com/*literal*/"; // comment\nconsole.log(url);', "JavaScript"), sample("TypeScript annotation", "Select TypeScript. The type annotation and line structure are retained.", 'const value: string = "/* literal */"; /* remove */\nexport { value };', "TypeScript")], (input, language) => removeJavaScriptComments(input, language ?? "JavaScript"));
add(["unix-to-date"], [sample("Unix epoch", "Integer seconds are converted to an ISO date in UTC.", "0"), sample("Before the epoch", "Negative seconds represent instants before 1970-01-01.", "-1")], unixSecondsToIso);
add(["date-to-unix"], [sample("Explicit UTC", "Use an ISO date with an explicit timezone for an unambiguous instant.", "2026-11-08T00:00:00Z"), sample("Timezone offset", "Equivalent timezone offsets map to the same Unix instant.", "2026-11-08T08:00:00+08:00")], dateToUnixSeconds);

add(["markdown-to-html"], [
  sample("Headings and links", "Headings, emphasis and a relative link become HTML tags.", "# Notes\n\nRead the **latest** [guide](/guide)."),
  sample("Markdown table", "A Markdown table becomes an HTML table.", "| Name | Status |\n| --- | --- |\n| 中文 | Ready |")
], markdownToHtml);
add(["html-to-markdown"], [
  sample("Headings and links", "Convert a heading and formatting to Markdown.", '<h2>Notes</h2><p>Read the <strong>latest</strong> <a href="/guide">guide</a>.</p>'),
  sample("Lists and code", "Retain list items and preformatted text.", "<ul><li>One</li><li>Two</li></ul><pre><code>const n = 2;</code></pre>")
], htmlToMarkdown);
add(["csv-to-markdown"], [
  sample("Simple table", "The first CSV row becomes the table header.", "Name,Status\nAda,Ready\nLin,Pending"),
  sample("Quoted cells", "Quoted commas stay within a cell. Pipes are escaped.", 'Name,Note\n"Li, Mei","A | B"')
], csvToMarkdown);


verifiedExampleCases["json-formatter"].examples = [...jsonSamples, sample("Compact JSON", "Minify removes formatting whitespace and preserves spaces inside strings.", '{ "label": "two words", "ok": true }', "minify")];
verifiedExampleCases["json-formatter"].run = (input, mode) => mode === "minify" ? minifyJson(input) : formatJson(input);
verifiedExampleCases["html-formatter"].examples.push(sample("Compact HTML", "Minify keeps a space between inline text elements.", '<p>Hello <strong>world</strong></p><!-- note -->', "minify"));
verifiedExampleCases["html-formatter"].run = (input, mode) => mode === "minify" ? minifyHtml(input) : formatSource(input, "html");

add(["a1z26-cipher-decoder"], [
  sample("Numbers and word break", "Each number points to a letter. A slash separates words.", "8-5-12-12-15 / 23-15-18-12-4")
], a1z26Decode);
add(["caesar-cipher-decoder"], [
  sample("Known shift", "The first line is the shift applied during encoding.", "3\nKhoor, Zruog!"),
  sample("Wraparound", "The decode step wraps through A and Z without changing punctuation.", "1\nBba!")
], caesarDecode);
add(["hex-to-text"], [
  sample("UTF-8 bytes", "Decode space-separated hexadecimal bytes.", "48 69 20 f0 9f 98 80"),
  sample("Compact hex", "Spaces between bytes are optional.", "636166c3a9")
], hexToText);
add(["base32-decode"], [
  sample("Padded Base32", "Standard Base32 padding is optional.", "MZXW6==="),
  sample("Lowercase Base32", "The decoder accepts lowercase Base32 characters.", "nbswy3dp")
], base32Decode);
add(["base58-decode"], [
  sample("Bitcoin Base58 alphabet", "Decode a UTF-8 string using the Bitcoin alphabet.", "2g"),
  sample("Base58 text", "Decode another known Base58 value.", "a3gV")
], base58Decode);
add(["unicode-decode"], [
  sample("UTF-16 escapes", "Surrogate pairs combine into an emoji.", String.raw`\u4f60\u597d \ud83d\ude00`),
  sample("Code point escape", "Braces delimit a complete Unicode code point.", String.raw`Smile: \u{1f600}`)
], unicodeDecode);
add(["jwt-decode"], [
  sample("Inspect claims", "Read only. A decoded JWT is unverified.", "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZW1vIn0.sample")
], decodeJwt);
add(["morse-code-decoder"], [
  sample("Morse code words", "A slash separates words.", "... --- ... / .---- ..---")
], morseDecode);
add(["morse-code-translator"], [
  sample("Text to Morse", "Encode an ASCII word and digits.", "SOS 12"),
  sample("Morse to text", "Dot and dash input is automatically decoded.", "... --- ...")
], (value) => /^[.\-/\s]+$/.test(value) ? morseDecode(value) : morseEncode(value));
add(["rot13-encoder-decoder"], [
  sample("Apply ROT13", "ROT13 shifts Latin letters by 13 positions.", "Hello, 世界!")
], rot13);
add(["url-encode-and-decode"], [
  sample("Encode a value", "Encode UTF-8 and reserved characters.", "a b & 中文", "encode"),
  sample("Decode a value", "Decode one level of percent encoding.", "a%20b%20%26%20%E4%B8%AD%E6%96%87", "decode")
], (value, mode) => urlCodec(value, mode as ToolMode));
add(["utf-8-encoder-decoder"], [
  sample("Encode Unicode", "Each output pair is one UTF-8 byte.", "Hi 😀", "encode"),
  sample("Decode bytes", "The decoder accepts lowercase and uppercase hex.", "48 69 20 F0 9F 98 80", "decode")
], (value, mode) => utf8Codec(value, mode as ToolMode));
const caseSamples = [
  sample("Identifier and acronym", "Uppercase runs and lowercase words become separate components.", "parseHTTPResponse"),
  sample("Unicode letters", "Words can contain accented letters.", "Crème brûlée")
];
add(["camelcase-converter"], caseSamples, toCamelCase);
add(["pascalcase-converter"], caseSamples, toPascalCase);
add(["snake-case-converter"], caseSamples, (value) => wordsForCase(value).join("_"));
add(["kebab-case-converter"], caseSamples, (value) => wordsForCase(value).join("-"));
add(["dot-case-converter"], caseSamples, (value) => wordsForCase(value).join("."));
add(["json-stringify-text"], [
  sample("Quoted text", "Wrap arbitrary text as a JSON string and escape its internal quotes.", 'Hello "world"')
], (value) => JSON.stringify(value));
add(["json-unstringifier"], [
  sample("Escape sequences", "Decode a JSON string without evaluating it.", String.raw`"Hello\nworld"`)
], unstringifyJson);
add(["json-to-yaml"], [
  sample("Nested JSON", "Objects and arrays stay structured.", '{"owner":"Ada","ready":true,"tags":["docs","dev"]}'),
  sample("String literals", "YAML quotes a string when needed to retain its type.", '{"text":"123","state":"true","empty":null}')
], jsonToYaml);
add(["markdown-table-generator"], [
  sample("Markdown table from rows", "Paste a CSV header followed by data rows.", 'Name,Role\n"Ada, L",Dev')
], csvToMarkdown);
add(["md5-hash-generator"], [
  sample("Known MD5 digest", "MD5 is available for legacy checksums.", "abc")
], md5Hash);
add(["qr-code-generator"], [
  sample("Generate a QR code", "Turn short text into a downloadable SVG QR code.", "CodeConvert")
], qrCodeSvg);
add(["slugify-url-generator"], [
  sample("Article slug", "Convert the title to a hyphen-separated slug.", "Crème brûlée: A Quick Guide!")
], urlSlug);
add(["utm-generator"], [
  sample("Campaign URL", "Fill the URL, source, medium and campaign on separate lines.", "https://example.com/?id=2#buy\nNewsletter\nemail\nwinter sale"),
  sample("Optional term and content", "The last two lines set utm_term and utm_content.", "https://example.com/\nblog\nreferral\nlaunch\nproduct\nfooter")
], utmUrl);
add(["xml-formatter"], [
  sample("Nested elements", "Add indentation to nested elements.", '<catalog><item id="1"><name>Ada</name></item></catalog>'),
  sample("Mixed content", "Preserve spacing around an inline element.", "<p>Hello <b>world</b> today</p>")
], formatXml);
for (const [slug, parser, input] of [
  ["scss-formatter", "scss", "$gap:1rem;.card{padding:$gap;&:hover{color:red}}"],
  ["less-formatter", "less", "@gap:1rem;.card{padding:@gap;}"],
  ["react-formatter", "javascript", 'export function Card(){return <section className="card"><h2>Hello</h2></section>}'],
  ["vue-js-formatter", "vue", "<template><section><h2>{{title}}</h2></section></template>"],
  ["angular-formatter", "angular", '<section *ngIf="ready"><p>{{ title }}</p></section>'],
  ["mdx-formatter", "mdx", '# Heading\n\n<Component title="Hi" enabled={true}/>' ]
]) {
  add([slug], [sample("Format a sample", "Normalize spacing and indentation with the language parser.", input)], (value) => formatSource(value, parser));
}

const jsonAnyTargets = ["csv", "yaml", "xml", "typescript", "java", "python"] as const;
const combinedJsonExamples = jsonAnyTargets.flatMap((mode) => verifiedExampleCases[`json-to-${mode}`].examples.map((example) => ({ ...example, mode })));
for (const mode of jsonAnyTargets) delete verifiedExampleCases[`json-to-${mode}`];
add(["json-to-any"], [...combinedJsonExamples, ...jsonSamples.map((example) => ({ ...example, mode: "parse" }))], (input, mode) => jsonToAny(input, mode ?? "csv"));
for (const [slug, parser] of [["typescript", "typescript"], ["scss", "scss"], ["yaml", "yaml"], ["markdown", "markdown"]]) {
  add([`${slug}-beautifier`], verifiedExampleCases[`${slug}-formatter`].examples, (input) => formatSource(input, parser));
}

add(["wingdings-translator"], [
  sample("Encode letters", "Convert ASCII letters to their Wingdings symbols.", "ABC", "encode"),
  sample("Decode symbols", "Unicode presentation selectors are optional.", "✌️🖏👍", "decode"),
  sample("Decode legacy symbols", "Decode Wingdings symbols copied with private-use code points.", "\uF041\uF042\uF043", "decode")
], translateWingdings);

for (const [slug, input] of Object.entries({
  "cursive-generator": "Hello, Belle!",
  "fancy-text-generator": "Studio 27",
  "zalgo-text-generator": "Glitch 9",
  "bold-text-generator": "Open 24/7"
})) {
  const styles = textStylesFor(`/${slug}`)!;
  add([slug], styles.map(style => sample(style, `Apply the ${style.toLowerCase()} setting.`, input, style)),
    (value, style = styles[0]) => generateStyledText(value, style));
}

const textSamplesBySlug: Record<string, [string, string]> = {
  "apa-citation-generator": ["Website citation", "Example Organization\n2026, November 29\nA guide to public records\nExample Organization\nhttps://example.com/guide"],
  "ascii-art-generator": ["ASCII text banner", "Hi"],
  "character-remover": ["Remove selected characters", "-!\nwell-known!"],
  "compare-two-lists": ["Shared and unique items", "red\nblue\nred\n---\nblue\ngreen"],
  "duplicate-line-remover": ["Keep the earliest occurrence", "alpha\nbeta\nalpha"],
  "duplicate-word-finder": ["Find repeated words", "Tea, tea; coffee. COFFEE. Chocolate."],
  "em-dash-remover": ["Replace only the em dash", "Hello—world. Keep 2024–2026."],
  "email-extractor": ["Find and deduplicate addresses", "Write to support@example.com or help+docs@example.org. support@example.com"],
  "find-and-replace-text": ["Replace literal text", "dog\ncat\nA dog and another dog."],
  "hieroglyphics-translator": ["Decorative Unicode glyphs", "ABC"],
  "invisible-text-generator": ["Three zero-width spaces", "3"],
  "lorem-ipsum-generator": ["Two filler paragraphs", "2"],
  "nato-phonetic-alphabet-translator": ["Spell letters by radio", "CAT 7"],
  "number-sorter": ["Sort signed numbers and decimals", "7, -1; 2.5 02"],
  "number-to-words-converter": ["Write a negative decimal", "-25.07"],
  "online-sentence-counter": ["Count sentences", "Hello there. Are you ready? Great!"],
  "phonetic-spelling-tool": ["Spell words with NATO letter names", "A B C"],
  "pig-latin-translator": ["Convert English words", "Hello, apple!"],
  "plain-text-converter": ["Convert HTML to plain text", "<p>Hello <strong>world</strong>.</p>"],
  "remove-line-breaks": ["Join text lines", "One\nTwo\n\nThree"],
  "remove-text-formatting": ["Remove HTML markup", "<p>Tea &amp; coffee</p>"],
  "remove-underscores": ["Replace underscores", "hello_world"],
  "repeat-text-generator": ["Repeat three times", "3\nhello"],
  "reverse-text-generator": ["Reverse text with Unicode", "Hi 👩‍💻"],
  "roman-numeral-dates": ["Convert a complete date", "2026-11-29"],
  "sentence-case-converter": ["Normalize sentence case", "HELLO THERE. HOW ARE YOU?"],
  "shakespeare-translator": ["Replace familiar phrases", "Good morning! Thank you."],
  "sort-words-alphabetically": ["Sort words by English collation", "Pear apple banana"],
  "text-compare": ["Compare edited lines", "unchanged\nold line\n---\nunchanged\nnew line"],
};
for (const [slug, [title, input]] of Object.entries(textSamplesBySlug)) {
  add([slug], [sample(title, title + ".", input)], textUtilityProcessors[slug]);
}

add(["minify-json"], [sample("Compact nested JSON", "Keep string spaces and numeric tokens while removing formatting whitespace.", '{ "id": 9007199254740993, "text": "two words" }')], minifyJson);
add(["text-to-hex"], [sample("UTF-8 bytes", "Represent multilingual text and emoji as hexadecimal bytes.", "Hi 中文 😀")], textToHex);
add(["text-to-binary"], [sample("UTF-8 binary", "Represent each byte as eight binary digits.", "Hi 😀")], textToBinary);
add(["html-beautifier"], verifiedExampleCases["html-formatter"].examples.filter((example) => !example.mode), (input) => formatSource(input, "html"));
add(["xml-beautifier"], verifiedExampleCases["xml-formatter"].examples, formatXml);
add(["javascript-beautifier"], jsSamples, (input) => formatSource(input, "javascript"));

export async function generateVerifiedExamples() {
  const results: Record<string, VerifiedExample[]> = {};
  for (const [slug, entry] of Object.entries(verifiedExampleCases)) {
    results[slug] = await Promise.all(entry.examples.map(async (example) => ({ ...example, output: await entry.run(example.input, example.mode) })));
  }
  return results;
}
