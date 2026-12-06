"use client";

import { readPreference, writePreference } from "@/lib/client-preferences";
import { validateJavaScript, validateXml, validateYaml } from "@/lib/syntax-validators";
import { symbolGroups, textUtilityProcessors } from "@/lib/text-utility-processors";
import { removeJavaScriptComments } from "@/lib/source-comments";
import { unicodeUnitCodec } from "@/lib/browser-text-codecs";
import { encodingTools } from "@/lib/encoding-tools";
import { generateStyledText, textStylesFor } from "@/lib/text-styles";
import { ownEntry } from "@/lib/own-entry";
import { translateWingdings } from "@/lib/wingdings";
import { defaultJsonFormat, jsonFormats, jsonToAny, parseJsonFormat } from "@/lib/json-to-any";
import { useEffect, useId, useRef, useState } from "react";
import { ToolBreadcrumbs } from "@/components/tool-breadcrumbs";
import { ArrowLeftRight, Copy, Download, Loader2, Play, Share2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryId, getCategoryLabel, type DirectoryTool } from "@/lib/home-tools";
import { useI18n } from "@/lib/i18n";
import { getDirectoryToolHeader } from "@/lib/tool-page-copy";
import verifiedExamples from "@/data/verified-tool-examples.json";
import { toolIcons } from "@/lib/tool-icons";
import { parseRegexLiteral, runSafeRegex, type SafeRegexOperation } from "@/lib/safe-regex";
import { encodeBase64Text, decodeHtmlEntities, decodeUrlText, unixSecondsToIso, dateToUnixSeconds } from "@/lib/browser-text-codecs";
import { base32Encode, base32Decode, base58Alphabet, base58Decode, morseDecode, morseEncode } from "@/lib/text-decoders";
import { a1z26Decode, base64Codec, caesarCipher, caesarDecode, formatSvg, formatXml, md5Hash, minifyHtml, rot13, toCamelCase, toPascalCase, unstringifyJson, urlCodec, urlSlug, utf8Codec, utmUrl, wordsForCase, type ToolMode } from "@/lib/additional-tool-processors";
import { assertToolInput, assertToolOutput, maxToolInputLength, binaryToText, textToBinary, textToHex, hexToText, unicodeEncode, unicodeDecode, reverseText, removeCharacters, csvRows, csvToJson, jsonToCsv, csvCell, baseConvert, runLengthCodec, digestText, generatePassword, decodeJwt, xpathLookup, jsonToXml, xmlToJson, unavailableToolReason, formatSource, minifyJavaScript, compressText, jsonToClass, parseJsonSafely, formatJson, minifyJson, decodeBase64Text, replaceLiteralText, urlBatch } from "@/lib/tool-processors";

function localizedCategoryLabel(category: string, t: (key: string) => string) {
  const labels: Record<string, string> = {
    Text: t("category.text"),
    "Font Styles": t("category.fontStyles"),
    Encoding: t("category.encoding"),
    Encode: t("nav.encode"),
    Decode: t("nav.decode"),
    Convert: t("nav.convert"),
    Utility: t("nav.utility"),
    Format: t("nav.format"),
    Beautifiers: t("category.beautifiers"),
    Security: t("nav.security"),
    Network: t("nav.network"),
    Code: t("nav.code")
  };

  return labels[category] ?? getCategoryLabel(category);
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).filter(Boolean).length : 0;
}

function defaultTextOption(tool: DirectoryTool) {
  const styles = textStylesFor(tool.href);
  if (styles) return styles[0];
  const name = tool.name.toLowerCase();
  if (name.includes("character remover")) return sampleFor(tool).split(/\r?\n/)[0];
  if (name.includes("repeat text")) return sampleFor(tool).split(/\r?\n/)[0];
  if (name.includes("text line length filter")) return "5";
  if (name.includes("fixed length text lines")) return "12";
  if (name.includes("find and replace text")) return sampleFor(tool).split(/\r?\n/).slice(0, 2).join("\n");
  return "";
}

function textOptionLabel(tool: DirectoryTool) {
  const name = tool.name.toLowerCase();
  if (name.includes("character remover")) return "Letters/Characters to Remove:";
  if (name.includes("repeat text")) return "Repeat Count:";
  if (name.includes("text line length filter")) return "Maximum Line Length:";
  if (name.includes("fixed length text lines")) return "Fixed Line Length:";
  if (name.includes("find and replace text")) return "Find and Replace:";
  return "Text Options:";
}

function textOptionHelp(tool: DirectoryTool) {
  const name = tool.name.toLowerCase();
  if (name.includes("find and replace text")) return "Enter find text on the first line and replacement text on the second line.";
  if (name.includes("character remover")) return "Enter every letter, symbol, or character that should be removed from the text.";
  if (name.includes("repeat text")) return "Enter how many times to repeat the text.";
  if (name.includes("text line length filter")) return "Lines longer than this value will be removed.";
  if (name.includes("fixed length text lines")) return "Text will be wrapped to this line length.";
  return "";
}

function hasTextOption(tool: DirectoryTool) {
  const name = tool.name.toLowerCase();
  return (
    name.includes("character remover") ||
    name.includes("repeat text") ||
    name.includes("text line length filter") ||
    name.includes("fixed length text lines") ||
    name.includes("find and replace text")
  );
}

function textToolPayload(tool: DirectoryTool, input: string, option: string) {
  const name = tool.name.toLowerCase();
  if (hasTextOption(tool)) {
    return `${option}\n${input}`;
  }
  return input;
}

function defaultTextInput(tool: DirectoryTool) {
  const name = tool.name.toLowerCase();
  const sample = sampleFor(tool);
  if (
    name.includes("character remover") ||
    name.includes("repeat text") ||
    name.includes("text line length filter") ||
    name.includes("fixed length text lines")
  ) {
    return sample.split(/\r?\n/).slice(1).join("\n");
  }
  if (name.includes("find and replace text")) {
    return sample.split(/\r?\n/).slice(2).join("\n");
  }
  return sample;
}

function sampleFor(tool: DirectoryTool) {
  const slug = tool.href.slice(1);
  if (Object.hasOwn(verifiedExamples, slug)) {
    return (verifiedExamples as Record<string, { input: string }[]>)[slug][0].input;
  }
  const name = tool.name.toLowerCase();
  const byPath: Record<string, string> = {
    "/binary-to-text": "01001000 01101001",
    "/babel-formatter": "export const double=n=>n*2",
    "/css-validator": ".card { padding: 1rem; }",
    "/hash-identifier": "900150983cd24fb0d6963f7d28e17f72",
    "/ipv4-converter": "192.0.2.1",
    "/xaml-beautifier": '<Grid xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"><TextBlock Text="Hello" /></Grid>',
    "/glimmer-js-formatter": "<section>{{#if @ready}}Hello{{/if}}</section>",
    "/remove-comments": "const count = 2; // number of items",
    "/utf-16-encoder-decoder": "Hi 😀",
    "/utf-32-encoder-decoder": "Hi 😀"
  };
  if (Object.hasOwn(byPath, tool.href)) return byPath[tool.href];
  if (name === "regex tester") return "/[a-z]+/gi\nOne 42 two";
  if (name.includes("base64 to xml")) return "PHJvb3Q+SGVsbG88L3Jvb3Q+";
  if (name.includes("base64 to yaml")) return "bmFtZTogQ29kZVRvb2xz";
  if (name.includes("base64 decode") || name.includes("base64 to text")) return "SGVsbG8gV29ybGQ=";
  if (name.includes("base64 encode") || name.includes("text to base64")) return "Hello World";
  if (name.includes("base32 decode")) return "JBSWY3DPEBLW64TMMQ";
  if (name.includes("base58 decode")) return "2NEpo7TZRRrLZSi2U";
  if (name.includes("base32 encode") || name.includes("base58 encode")) return "Hello World";
  if (name === "morse code decoder") return ".... . .-.. .-.. --- / .-- --- .-. .-.. -..";
  if (name.includes("morse encode")) return "hello world";
  if (name.includes("jwt decode") || name.includes("jwt verify")) return "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJkYXRhIjoiQ29kZVRvb2xzIEFJIn0.sample-signature";
  if (name.includes("json to xml") || name.includes("json to yaml") || name.includes("json to toml") || name.includes("json to ini") || name.includes("json to csv") || name.includes("minify json")) return '{"name":"CodeTools","count":3}';
  if (name.includes("json path")) return "$.user.name\n{\"user\":{\"name\":\"Alice\",\"role\":\"Developer\"}}";
  if (name.includes("xpath")) return "/root/user/name\n<root><user><name>Alice</name></user></root>";
  if (name.includes("json diff") || name.includes("xml diff") || name.includes("file difference")) return "left value\n---\nright value";
  if (name.includes("json5")) return "{name:'CodeTools', count:3,}";
  if (name.includes("csv to json") || name.includes("csv to text")) return "id,name\n1,Alice\n2,Bob";
  if (name.includes("tsv to json")) return "id\tname\n1\tAlice\n2\tBob";
  if (name.includes("xml to json")) return "<root><name>CodeTools</name><count>3</count></root>";
  if (name.includes("yaml to json")) return "name: CodeTools\ncount: 3";
  if (name.includes("toml to json") || name.includes("ini to json")) return "name = CodeTools\ncount = 3";
  if (name.includes("hex to rgb")) return "#3366ff";
  if (name.includes("rgb to hex")) return "rgb(51, 102, 255)";
  if (name.includes("decimal to hex") || name.includes("decimal to octal")) return "255";
  if (name.includes("hex to decimal")) return "ff";
  if (name.includes("octal to decimal")) return "377";
  if (name.includes("unix to date")) return "1782741274";
  if (name.includes("date to unix")) return "2026-06-30T00:00:00Z";
  if (name.includes("json escape")) return '{"name":"CodeTools","text":"Hello \\"world\\""}';
  if (name.includes("json url parameters")) return '{"q":"code tools","page":1}';
  if (name.includes("json to model")) return '{"id":1,"name":"Alice","active":true,"tags":["dev"]}';
  if (name.includes("url parameter formatter")) return "https://example.com/search?q=code%20tools&page=1";
  if (name.includes("url batch generator")) return "https://example.com/search\nq=code,tools\npage=1,2";
  if (name.includes("character encoder")) return "Code";
  if (name.includes("garble")) return "FranÃ§ais";
  if (name.includes("punycode")) return "\u4f8b\u5b50.\u6d4b\u8bd5";
  if (name.includes("base62") || name.includes("base85") || name.includes("base91")) return "CodeTools";
  if (name.includes("text compression")) return "aaabbbbcccdde";
  if (name.includes("file hex")) return "CodeTools";
  if (name.includes("base number") || name.includes("bigint base")) return "10\n16\n255";
  if (name.includes("ieee")) return "3.14159";
  if (name.includes("byte signed")) return "255";
  if (name.includes("little big endian")) return "12 34 56 78";
  if (name.includes("reverse binary")) return "11010010";
  if (name.includes("reverse array")) return "one, two, three, four";
  if (name.includes("caesar cipher")) return "3\nHello Code Tools";
  if (name.includes("rot13")) return "Hello Code Tools";
  if (name.includes("utf-8")) return "Hello Code Tools";
  if (name.includes("morse code translator")) return ".... . .-.. .-.. ---";
  if (name.includes("find and replace")) return "old\nnew\nThis old text has old words.";
  if (name.includes("camelcase") || name.includes("pascalcase") || name.includes("snake_case") || name.includes("kebab-case") || name.includes("dot.case")) return "hello code tools example";
  if (name.includes("character remover")) return "aeiou\nRemove vowels from this sentence.";
  if (name.includes("markdown table")) return "Name,Role\nAlice,Developer\nBob,Designer";
  if (name.includes("repeat text")) return "3\nRepeat this line";
  if (name.includes("roman numeral")) return "2026";
  if (name.includes("nato") || name.includes("phonetic")) return "Code Tools";
  if (name.includes("pig latin")) return "hello developer world";
  if (name.includes("small text generator")) return "Small Text Generator 123";
  if (tool.category === "Font Styles") return "Font Style Generator";
  if (name.includes("remove line breaks")) return "This paragraph\nwas copied\nwith line breaks.\n\nThis should become one clean line.";
  if (name.includes("duplicate word finder")) return "code tools help code writers find repeated repeated words in tools";
  if (name.includes("text splitter")) return "Split this text into words";
  if (name.includes("text joiner")) return "one\ntwo\nthree";
  if (name.includes("text escape")) return "Line one\nLine \"two\"";
  if (name.includes("text beautifier")) return "  hello   world  \n\n  code tools  ";
  if (name.includes("text line length filter")) return "5\nshort\nthis is too long\nsmall";
  if (name.includes("fixed length text lines")) return "12\nThis sentence should wrap into fixed length lines.";
  if (name.includes("punctuation")) return "Hello, world! \"Code tools\"";
  if (name.includes("key value to code")) return "name=Alice\nrole=Developer\nactive=true";
  if (name.includes("directory tree")) return "src/app/page.tsx\nsrc/components/button.tsx\nREADME.md";
  if (name.includes("pinyin")) return "\u4e2d\u6587\u5de5\u5177";
  if (name.includes("simplified traditional")) return "\u6c49\u8bed\u8f6c\u6362";
  if (name.includes("word frequency") || name.includes("word cloud")) return "code tools code text tools converter code";
  if (name.includes("number sorter")) return "10\n2\n33\n4\n1";
  if (name.includes("utm generator")) return "https://example.com\nnewsletter\nemail\nsummer_launch";
  if (name.includes("slugify url")) return "Code Tools AI Online Converter";
  if (name.includes("json stringify")) return "Hello \"Code\" Tools";
  if (name.includes("json unstringifier")) return "\"Hello \\\"Code\\\" Tools\"";
  if (name.includes("json serialize")) return '{"name":"Alice","active":true}';
  if (name.includes("json deserialize")) return "\"{\\\"name\\\":\\\"Alice\\\",\\\"active\\\":true}\"";
  if (name.includes("curl to php")) return "curl -X POST https://api.example.com/users -H \"Content-Type: application/json\" -d '{\"name\":\"Alice\"}'";
  if (name.includes("word to markdown")) return "Title\nThis is a paragraph.\n- First item\n- Second item";
  if (name.includes("graphql")) return "query GetUser{user(id:1){id name email}}";
  if (name.includes("nginx")) return "server{listen 80;location /{proxy_pass http://localhost:3000;}}";
  if (name.includes("scss")) return "$color:#2563eb;.button{color:$color;&:hover{color:red;}}";
  if (name.includes("typescript formatter")) return "type User={id:number;name:string};const user:User={id:1,name:'Alice'};";
  if (name.includes("json beautifier")) return '{"name":"CodeTools","items":[1,2,3]}';
  if (name.includes("yaml beautifier")) return "name: CodeTools\nitems:\n- beautify\n- format";
  if (name.includes("graphql beautifier")) return "query GetUser{user(id:1){id name email}}";
  if (name.includes("less beautifier") || name.includes("scss beautifier")) return "$color:#2563eb;.button{color:$color;&:hover{color:red;}}";
  if (name.includes("c beautifier") || name.includes("c++ beautifier")) return "int main(){printf(\"Hello\");return 0;}";
  if (name.includes("c# beautifier")) return "public class Demo{public string Name{get;set;}}";
  if (name.includes("java beautifier")) return "class Demo{public static void main(String[] args){System.out.println(\"Hello\");}}";
  if (name.includes("php beautifier")) return "<?php function hello($name){echo \"Hello $name\";} ?>";
  if (name.includes("python beautifier")) return "def hello(name):\n print('Hello '+name)";
  if (name.includes("lwc formatter")) return "import { LightningElement } from 'lwc';export default class Demo extends LightningElement{message='Hello LWC';}";
  if (name.includes("flow formatter")) return "// @flow\ntype User={id:number,name:string};const user:User={id:1,name:'Alice'};";
  if (name.includes("wsdl formatter")) return "<definitions><service name=\"Demo\"><port name=\"DemoPort\"></port></service></definitions>";
  if (name.includes("soap formatter")) return "<soap:Envelope><soap:Body><getUser><id>1</id></getUser></soap:Body></soap:Envelope>";
  if (name.includes("markdown formatter")) return "# Title\n\n- item one\n- item two";
  if (name.includes("yaml formatter")) return "name: CodeTools\nitems:\n- format\n- convert";
  if (name.includes("regex replace")) return "/cat/gi\ndog\nThe cat sat with another Cat.";
  if (name.includes("regex split")) return "/[,;\\s]+/g\nred, green; blue yellow";
  if (name.includes("regex escape")) return "https://example.com/search?q=(code tools)+ai";
  if (name.includes("regex unescape")) return "https:\\/\\/example\\.com\\/search\\?q=\\(code tools\\)\\+ai";
  if (name.includes("regex") || name.includes("email regex") || name.includes("url regex") || name.includes("phone regex") || name.includes("password regex")) {
    return "/\\w+@\\w+\\.com/g\nEmail us at hello@example.com or support@codetools.dev.";
  }
  if (tool.category === "Text") return "Paste clean text here.\nAdd another line here.";
  if (name.includes(" to ") && name.includes("converter")) return "function greet(name) {\n  return `Hello ${name}`;\n}";
  if (name.includes("unit test")) return "function add(a, b) {\n  return a + b;\n}";
  if (name.includes("api code")) return "Create a JSON API endpoint for a tasks list.";
  if (name.includes("sql query")) return "users table with id, email, created_at. Find recent users.";
  if (name.includes("shell script")) return "Back up a project folder into a dated archive.";
  if (name.includes("dockerfile")) return "Next.js app using npm run build and npm start.";
  if (name.includes("readme")) return "CodeTools AI - online developer tools built with Next.js.";
  if (name.includes("code diff")) return "const a = 1;\nconst b = 2;\n---\nconst a = 1;\nconst b = 3;";
  if (name.includes("code")) return "function greet(name) {\nconsole.log('Hello ' + name)\n}";
  if (name.includes("json")) return '{"name":"CodeTools","items":[1,2,3]}';
  if (name.includes("url")) return "https://example.com/search?q=code tools";
  if (name.includes("base64")) return "CodeTools AI";
  if (name.includes("html")) return "<section>Hello & welcome</section>";
  if (name.includes("csv")) return "id,name\n1,Alice\n2,Bob";
  if (name.includes("hex")) return "Hello";
  if (name.includes("binary code translator")) return "01001000 01100101 01101100 01101100 01101111";
  if (name.includes("binary")) return "Hello";
  if (name.includes("password")) return "CorrectHorseBatteryStaple!";
  if (name.includes("ping")) return "example.com";
  return `Paste input for ${tool.name}`;
}

function looksLikeBinaryCode(value: string) {
  const compact = value.replace(/\s+/g, "");
  return compact.length > 0 && compact.length % 8 === 0 && /^[01]+$/.test(compact);
}

const regexOperations = new Map<string, SafeRegexOperation>([
  ["/regex-tester", "match"], ["/regex-matcher", "match"], ["/regex-extractor", "match"],
  ["/regex-groups", "groups"], ["/regex-split", "split"], ["/regex-replace", "replace"]
]);

async function runProtectedRegexTool(tool: DirectoryTool, value: string) {
  const operation = regexOperations.get(tool.href);
  if (!operation) return null;

  const lines = value.split(/\r?\n/);
  const { pattern, flags } = parseRegexLiteral(lines[0] || "");
  const replacement = operation === "replace" ? lines[1] ?? "" : "";
  const text = lines.slice(operation === "replace" ? 2 : 1).join("\n");

  const { result, regex } = await runSafeRegex({ pattern, flags, text, operation, replacement });
  if (operation === "replace") return result as string;
  if (operation === "split") return (result as string[]).join("\n");
  if (operation === "groups") {
    const matches = result as string[][];
    return matches.length
      ? matches.map((match, index) => `Match ${index + 1}: ${match[0]}\nGroups: ${match.slice(1).join(", ") || "none"}`).join("\n\n")
      : "No matches found.";
  }
  const matches = result as string[];
  return matches.length
    ? `Pattern: ${regex}\nMatches: ${matches.length}\n\n${matches.map((match, index) => `${index + 1}. ${match}`).join("\n")}`
    : "No matches found.";
}

function explainRegex(patternLine: string) {
  const pattern = patternLine.replace(/^\/|\/[dgimsuvy]*$/g, "");
  const notes = [
    ["\\d", "digit"],
    ["\\w", "word character"],
    ["\\s", "whitespace"],
    [".", "any character except newline"],
    ["+", "one or more"],
    ["*", "zero or more"],
    ["?", "optional or lazy marker"],
    ["^", "start of text"],
    ["$", "end of text"],
    ["[]", "character set"],
    ["()", "capture group"],
    ["|", "either/or"]
  ];
  const found = notes.filter(([token]) => pattern.includes(token));
  return found.length
    ? found.map(([token, meaning]) => `${token}: ${meaning}`).join("\n")
    : "No common tokens detected. Try a pattern such as /\\w+@\\w+\\.com/g.";
}

function toTitleCase(value: string) {
  return value.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function toSmallText(value: string) {
  const smallLetters: Record<string, string> = {
    a: "\u1d43",
    b: "\u1d47",
    c: "\u1d9c",
    d: "\u1d48",
    e: "\u1d49",
    f: "\u1da0",
    g: "\u1d4d",
    h: "\u02b0",
    i: "\u1da6",
    j: "\u02b2",
    k: "\u1d4f",
    l: "\u02e1",
    m: "\u1d50",
    n: "\u207f",
    o: "\u1d52",
    p: "\u1d56",
    q: "\u1d60",
    r: "\u02b3",
    s: "\u02e2",
    t: "\u1d57",
    u: "\u1d58",
    v: "\u1d5b",
    w: "\u02b7",
    x: "\u02e3",
    y: "\u02b8",
    z: "\u1dbb"
  };
  const smallNumbers: Record<string, string> = {
    "0": "\u2070",
    "1": "\u00b9",
    "2": "\u00b2",
    "3": "\u00b3",
    "4": "\u2074",
    "5": "\u2075",
    "6": "\u2076",
    "7": "\u2077",
    "8": "\u2078",
    "9": "\u2079"
  };

  return Array.from(value).map((char) => {
    const lower = char.toLowerCase();
    return smallLetters[lower] ?? smallNumbers[char] ?? char;
  }).join("");
}

function styledAlphaNumeric(value: string, upperStart: number, lowerStart: number, digitStart?: number) {
  return Array.from(value).map((char) => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + code - 97);
    if (digitStart !== undefined && code >= 48 && code <= 57) return String.fromCodePoint(digitStart + code - 48);
    return char;
  }).join("");
}

function overlayText(value: string, mark: string) {
  return Array.from(value).map((char) => (char.trim() ? `${char}${mark}` : char)).join("");
}

function wideText(value: string) {
  return Array.from(value).map((char) => {
    const code = char.charCodeAt(0);
    if (code === 32) return "\u3000";
    if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xfee0);
    return char;
  }).join("");
}

function bubbleText(value: string) {
  const digitMap = ["\u24ea", "\u2460", "\u2461", "\u2462", "\u2463", "\u2464", "\u2465", "\u2466", "\u2467", "\u2468"];
  return Array.from(value).map((char) => {
    const lower = char.toLowerCase();
    const code = lower.charCodeAt(0);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x24d0 + code - 97);
    if (/[0-9]/.test(char)) return digitMap[Number(char)];
    return char;
  }).join("");
}

function mirrorText(value: string) {
  const map: Record<string, string> = {
    a: "\u0252", b: "d", c: "\u0254", d: "b", e: "\u01dd", f: "\u025f", g: "\u0183", h: "\u0265", i: "i", j: "\u027e", k: "\u029e", l: "l", m: "m", n: "n", o: "o", p: "q", q: "p", r: "\u027f", s: "s", t: "\u0287", u: "u", v: "v", w: "w", x: "x", y: "\u028e", z: "z"
  };
  return Array.from(value).reverse().map((char) => map[char.toLowerCase()] ?? char).join("");
}

function upsideDownText(value: string) {
  const map: Record<string, string> = {
    a: "\u0250", b: "q", c: "\u0254", d: "p", e: "\u01dd", f: "\u025f", g: "\u0183", h: "\u0265", i: "\u1d09", j: "\u027e", k: "\u029e", l: "l", m: "\u026f", n: "u", o: "o", p: "d", q: "b", r: "\u0279", s: "s", t: "\u0287", u: "n", v: "\u028c", w: "\u028d", x: "x", y: "\u028e", z: "z", ".": "\u02d9", "?": "\u00bf", "!": "\u00a1"
  };
  return Array.from(value).reverse().map((char) => map[char.toLowerCase()] ?? char).join("");
}

function subscriptText(value: string) {
  const map: Record<string, string> = {
    a: "\u2090", e: "\u2091", h: "\u2095", i: "\u1d62", j: "\u2c7c", k: "\u2096", l: "\u2097", m: "\u2098", n: "\u2099", o: "\u2092", p: "\u209a", r: "\u1d63", s: "\u209b", t: "\u209c", u: "\u1d64", v: "\u1d65", x: "\u2093", "0": "\u2080", "1": "\u2081", "2": "\u2082", "3": "\u2083", "4": "\u2084", "5": "\u2085", "6": "\u2086", "7": "\u2087", "8": "\u2088", "9": "\u2089"
  };
  return Array.from(value).map((char) => map[char.toLowerCase()] ?? char).join("");
}

function zalgoText(value: string, intense = false) {
  const marks = ["\u0300", "\u0301", "\u0302", "\u0303", "\u0304", "\u0307", "\u0308", "\u0336", "\u034f", "\u035c"];
  return Array.from(value).map((char, index) => {
    if (!char.trim()) return char;
    const count = intense ? 4 : 2;
    return char + Array.from({ length: count }, (_, offset) => marks[(index + offset) % marks.length]).join("");
  }).join("");
}

function fontStyleText(toolName: string, value: string) {
  if (toolName.includes("aesthetic")) return Array.from(value.toUpperCase()).join(" ");
  if (toolName.includes("big text")) return Array.from(value.toUpperCase()).join("  ");
  if (toolName.includes("bold") || toolName.includes("facebook") || toolName.includes("whatsapp")) return styledAlphaNumeric(value, 0x1d400, 0x1d41a, 0x1d7ce);
  if (toolName.includes("italic") || toolName.includes("twitter")) return styledAlphaNumeric(value, 0x1d434, 0x1d44e);
  if (toolName.includes("double-struck")) return styledAlphaNumeric(value, 0x1d538, 0x1d552, 0x1d7d8);
  if (toolName.includes("typewriter") || toolName.includes("discord")) return styledAlphaNumeric(value, 0x1d670, 0x1d68a, 0x1d7f6);
  if (toolName.includes("gothic")) return styledAlphaNumeric(value, 0x1d504, 0x1d51e);
  if (toolName.includes("bubble")) return bubbleText(value);
  if (toolName.includes("cursed")) return zalgoText(value);
  if (toolName.includes("zalgo")) return zalgoText(value, true);
  if (toolName.includes("cute") || toolName.includes("fancy") || toolName.includes("instagram") || toolName.includes("tiktok")) return `${toSmallText(value)} ${bubbleText(value)}`;
  if (toolName.includes("mirror")) return mirrorText(value);
  if (toolName.includes("upside down")) return upsideDownText(value);
  if (toolName.includes("slash")) return overlayText(value, "\u0338");
  if (toolName.includes("stacked")) return overlayText(value, "\u034d");
  if (toolName.includes("strikethrough")) return overlayText(value, "\u0336");
  if (toolName.includes("underline")) return overlayText(value, "\u0332");
  if (toolName.includes("subscript")) return subscriptText(value);
  if (toolName.includes("superscript") || toolName.includes("small text")) return toSmallText(value);
  if (toolName.includes("wide")) return wideText(value);
  if (toolName.includes("unicode text converter")) return unicodeEncode(value);
  if (toolName.includes("unicode to text converter")) return unicodeDecode(value);
  return value;
}

function toSentenceCase(value: string) {
  return value
    .toLowerCase()
    .replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (match) => match.toUpperCase());
}

function wordCounts(value: string) {
  const counts = new Map<string, number>();
  value.toLowerCase().match(/[a-z0-9']+/g)?.forEach((word) => {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  });
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function toRoman(value: number) {
  const parts: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"]
  ];
  let rest = Math.max(1, Math.min(3999, Math.floor(value)));
  return parts.reduce((output, [number, numeral]) => {
    while (rest >= number) {
      output += numeral;
      rest -= number;
    }
    return output;
  }, "");
}

function pigLatinWord(word: string) {
  const match = word.match(/^([^aeiou]*)(.*)$/i);
  if (!match || !match[2]) return `${word}way`;
  return `${match[2]}${match[1]}ay`;
}

const natoWords: Record<string, string> = {
  a: "Alpha",
  b: "Bravo",
  c: "Charlie",
  d: "Delta",
  e: "Echo",
  f: "Foxtrot",
  g: "Golf",
  h: "Hotel",
  i: "India",
  j: "Juliett",
  k: "Kilo",
  l: "Lima",
  m: "Mike",
  n: "November",
  o: "Oscar",
  p: "Papa",
  q: "Quebec",
  r: "Romeo",
  s: "Sierra",
  t: "Tango",
  u: "Uniform",
  v: "Victor",
  w: "Whiskey",
  x: "X-ray",
  y: "Yankee",
  z: "Zulu"
};

function htmlEncode(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function htmlDecode(value: string) {
  return decodeHtmlEntities(value);
}

function jsEncode(value: string) {
  return JSON.stringify(value).slice(1, -1);
}

function jsDecode(value: string) {
  try {
    return JSON.parse(`"${value.replace(/"/g, "\\\"")}"`) as string;
  } catch {
    return value;
  }
}

function base58Encode(value: string) {
  if (value.length > 4096) throw new Error("Base58 input must be 4,096 characters or fewer.");
  if (!value) return "";
  const leadingZeroes = value.match(/^\x00*/)?.[0].length ?? 0;
  if (leadingZeroes === value.length) return "1".repeat(leadingZeroes);
  let digits = [0];
  for (const byte of Array.from(new TextEncoder().encode(value))) {
    let carry = byte;
    for (let index = 0; index < digits.length; index += 1) {
      carry += digits[index] * 256;
      digits[index] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return "1".repeat(leadingZeroes) + digits.reverse().map((digit) => base58Alphabet[digit]).join("");
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function jsonEscape(value: string) {
  try {
    return JSON.stringify(JSON.stringify(parseJsonSafely(value)));
  } catch {
    return JSON.stringify(value);
  }
}

function jsonUrlParameters(value: string) {
  if (value.trim().startsWith("{")) {
    try {
      const data = parseJsonSafely(value);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Enter a JSON object.");
      return new URLSearchParams(Object.entries(data).map(([key, item]) => [key, String(item)])).toString();
    } catch {
      return "Invalid JSON input.";
    }
  }
  const query = value.includes("?") ? value.split("?").slice(1).join("?") : value;
  return JSON.stringify(Object.fromEntries(new URLSearchParams(query)), null, 2);
}

function jsonPathLookup(value: string) {
  const [pathLine = "$", ...jsonLines] = value.split(/\r?\n/);
  const data = parseJsonSafely(jsonLines.join("\n") || "{}");
  const path = pathLine.trim().replace(/^\$\.?/, "").split(/[.[\]]+/).filter(Boolean);
  const result = path.reduce<unknown>((current, key) => {
    if (current && typeof current === "object" && Object.hasOwn(current, key)) return (current as Record<string, unknown>)[key];
    return undefined;
  }, data);
  return JSON.stringify(result ?? null, null, 2);
}

function diffBlocks(value: string) {
  const [left = "", right = ""] = value.split(/\n---\n/);
  const leftLines = left.split(/\r?\n/);
  const rightLines = right.split(/\r?\n/);
  const max = Math.max(leftLines.length, rightLines.length);
  return Array.from({ length: max }, (_, index) => {
    if (leftLines[index] === rightLines[index]) return `  ${leftLines[index] ?? ""}`;
    return `- ${leftLines[index] ?? ""}\n+ ${rightLines[index] ?? ""}`;
  }).join("\n");
}

function curlToPhp(value: string) {
  const url = value.match(/https?:\/\/[^\s'"]+/)?.[0] ?? "https://api.example.com";
  const method = value.match(/-X\s+([A-Z]+)/i)?.[1] ?? "GET";
  const data = value.match(/-d\s+['"]([^'"]+)['"]/)?.[1];
  return `<?php\n$ch = curl_init(${JSON.stringify(url)});\ncurl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${JSON.stringify(method)});\ncurl_setopt($ch, CURLOPT_RETURNTRANSFER, true);${data ? `\ncurl_setopt($ch, CURLOPT_POSTFIELDS, ${JSON.stringify(data)});` : ""}\n$response = curl_exec($ch);\ncurl_close($ch);\necho $response;\n?>`;
}

function characterCodes(value: string) {
  return Array.from(value).map((char) => {
    const code = char.codePointAt(0) ?? 0;
    return `${char}  dec:${code}  hex:${code.toString(16).toUpperCase()}  unicode:U+${code.toString(16).toUpperCase().padStart(4, "0")}`;
  }).join("\n");
}

function garbleDecode(value: string) {
  try {
    return decodeURIComponent(escape(value));
  } catch {
    return value.replace(/Ã§/g, "\u00e7").replace(/Ã©/g, "\u00e9").replace(/Ã¨/g, "\u00e8").replace(/Ã/g, "\u00c0");
  }
}

function punycodePreview(value: string) {
  try {
    const host = value.replace(/^https?:\/\//, "").split("/")[0];
    const ascii = new URL(`https://${host}`).hostname;
    return ascii.includes("xn--")
      ? `ASCII/Punycode: ${ascii}\nUnicode decoding depends on browser URL support.`
      : `ASCII/Punycode: ${ascii}`;
  } catch {
    return "Enter a valid domain name.";
  }
}

function ieee754(value: string) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "Enter a valid number.";
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setFloat64(0, number, false);
  return Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, "0")).join(" ").toUpperCase();
}

function byteSignedUnsigned(value: string) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return "Enter a byte value.";
  const unsigned = ((number % 256) + 256) % 256;
  const signed = unsigned > 127 ? unsigned - 256 : unsigned;
  return `signed: ${signed}\nunsigned: ${unsigned}`;
}

function reverseBytePairs(value: string) {
  return value.replace(/[^0-9a-f]/gi, "").match(/.{1,2}/g)?.reverse().join(" ") ?? "";
}

function fixedLengthLines(value: string) {
  const [widthLine = "12", ...textLines] = value.split(/\r?\n/);
  const width = Math.max(1, Math.min(120, Number.parseInt(widthLine, 10) || 12));
  const text = textLines.join(" ") || widthLine;
  return text.match(new RegExp(`.{1,${width}}`, "g"))?.join("\n") ?? "";
}

function keyValueToCode(value: string) {
  const entries = value.split(/\r?\n/).map((line) => line.split(/[=:]/)).filter((parts) => parts.length >= 2).map(([key, ...rest]) => [key.trim(), rest.join(":").trim()]);
  return `const data = {\n${entries.map(([key, item]) => `  ${JSON.stringify(key)}: ${JSON.stringify(item)},`).join("\n")}\n};`;
}

function directoryTree(value: string) {
  return value.split(/\r?\n/).filter(Boolean).map((path) => {
    const depth = Math.max(0, path.split(/[\\/]/).length - 1);
    return `${"  ".repeat(depth)}- ${path.split(/[\\/]/).pop()}`;
  }).join("\n");
}

function encodingReference(name: string) {
  if (name.includes("ascii")) return "0x20 SPACE\n0x30 0\n0x41 A\n0x61 a\n0x7F DEL";
  if (name.includes("emoji")) return "😀 grinning face\n🚀 rocket\n✅ check mark\n🔥 fire\n✨ sparkles";
  if (name.includes("special symbols")) return "© ® ™ ✓ ✕ ★ ☆ → ← ↑ ↓ ≤ ≥ ≠ ±";
  if (name.includes("utf-16")) return "UTF-16 uses 16-bit code units. Characters outside BMP use surrogate pairs.";
  if (name.includes("unicode")) return "Unicode assigns code points such as U+0041 for A and U+1F600 for 😀.";
  if (name.includes("gb18030")) return "GB18030 is a Chinese encoding standard compatible with GBK and GB2312 ranges.";
  if (name.includes("gbk")) return "GBK extends GB2312 for simplified Chinese characters.";
  if (name.includes("gb2312")) return "GB2312 is an older simplified Chinese character set.";
  if (name.includes("big5")) return "Big5 is a traditional Chinese character encoding.";
  return "UTF-8\nUTF-16\nASCII\nISO-8859-1\nGB2312\nGBK\nGB18030\nBig5";
}

function hexToRgb(value: string) {
  const hex = value.replace("#", "").trim();
  const full = hex.length === 3 ? hex.split("").map((char) => char + char).join("") : hex;
  const number = Number.parseInt(full, 16);
  return `rgb(${(number >> 16) & 255}, ${(number >> 8) & 255}, ${number & 255})`;
}

function rgbToHex(value: string) {
  const parts = value.match(/\d+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
  return `#${parts.map((part) => Math.max(0, Math.min(255, part)).toString(16).padStart(2, "0")).join("")}`;
}

async function processTool(tool: DirectoryTool, input: string, mode: ToolMode, style?: string) {
  assertToolInput(input);
  if (style) return generateStyledText(input, style);
  const value = input;
  const name = tool.name.toLowerCase();
  if (tool.href === "/utf-16-encoder-decoder" || tool.href === "/utf-32-encoder-decoder") {
    return unicodeUnitCodec(value, tool.href.startsWith("/utf-16") ? 16 : 32, mode === "decode");
  }
  if (name === "xaml beautifier") return formatXml(value);
  if (name === "remove comments") return removeJavaScriptComments(value, "JavaScript");
  if (name === "text minifier") return value.trim().replace(/\s+/g, " ");
  if (name === "text beautifier") return value.trim().split(/\r?\n/).map(line => line.trim().replace(/[ \t]+/g, " ")).join("\n");
  if (name === "svg beautifier") return formatSvg(value);
  if (name === "wingdings translator") return translateWingdings(value, mode);
  if (name === "qr code generator") return (await import("@/lib/qr-code-tool")).qrCodeSvg(value);
  const textProcessor = ownEntry(textUtilityProcessors, tool.href.slice(1)) ?? ownEntry(encodingTools, tool.href.slice(1));
  if (textProcessor) return textProcessor(value);
  if (name === "a1z26 cipher decoder") return a1z26Decode(value);
  if (name === "caesar cipher decoder") return caesarDecode(value);
  if (name === "url encode and decode") return urlCodec(value, mode);
  if (name === "utf-8 encoder/decoder") return utf8Codec(value, mode);
  if (name === "xml formatter" || name === "xml beautifier") return formatXml(value);
  if (name === "html formatter" && mode === "minify") return minifyHtml(value);
  if (tool.href === "/minify-json" || (name === "json formatter" && mode === "minify")) return minifyJson(value);
  if (name === "md5 hash generator") return md5Hash(value);
  const unavailable = unavailableToolReason(name);
  if (unavailable) throw new Error(unavailable);
  if (/json formatter|json beautifier/.test(name)) return formatJson(value);
  if (/json viewer|json editor|json parser|json validator/.test(name)) return formatJson(value);

  if (name.includes("regex generator")) throw new Error("Automatic regex generation is not available. Use Regex Tester to test an expression you provide.");
  if (/javascript minifier|minify js|code minifier/.test(name)) return minifyJavaScript(value);
  if (/formatter|beautifier/.test(name) && !/json|xml|wsdl|soap|text|url parameter/.test(name)) {
    const language = /typescript|^tsx beautifier$/.test(name) ? "typescript"
      : /javascript|jsx? beautifier|react|babel|lwc|flow|^code /.test(name) ? "javascript"
      : /glimmer/.test(name) ? "glimmer" : /graphql/.test(name) ? "graphql" : /scss/.test(name) ? "scss"
      : /less/.test(name) ? "less" : /css/.test(name) ? "css"
      : /yaml/.test(name) ? "yaml" : /mdx/.test(name) ? "mdx" : /markdown/.test(name) ? "markdown"
      : /vue/.test(name) ? "vue" : /angular/.test(name) ? "angular"
      : /html/.test(name) ? "html" : "unsupported";
    return formatSource(value, language);
  }

  if (tool.category === "Font Styles") return fontStyleText(name, value);
  if (tool.category === "Encoding") return encodingReference(name);
  if (name.includes("json path tester")) {
    try {
      return jsonPathLookup(value);
    } catch {
      return "Invalid JSONPath or JSON input.";
    }
  }
  if (name.includes("xpath tester")) return xpathLookup(value);
  if (name.includes("json diff") || name.includes("xml diff") || name.includes("file difference")) return diffBlocks(value);
  if (name.includes("json to c#")) return jsonToClass(value, "csharp");

  if (name === "xml validator") return validateXml(value);
  if (name.includes("html validator")) throw new Error("HTML validation is not available. Formatting is not a validation result.");
  if (name.includes("xml viewer") || name.includes("xml parser") || name.includes("html viewer")) return value.replace(/></g, ">\n<");
  if (name === "yaml validator") return validateYaml(value);
  if (name.includes("yaml viewer")) return `${await formatSource(value, "yaml")}\nValid YAML syntax.`;
  if (name.includes("css validator")) { await formatSource(value, "css"); return "CSS syntax parsed successfully. This does not validate browser support or property values."; }
  if (name === "javascript validator") return validateJavaScript(value);
  if (name.includes("javascript obfuscator")) return `eval(String.fromCharCode(${value.split("").map((char) => char.charCodeAt(0)).join(",")}));`;
  if (name.includes("string to json")) return JSON.stringify({ value }, null, 2);
  if (name.includes("json serialize")) return JSON.stringify(value);
  if (name.includes("json deserialize")) {
    try {
      const decoded = parseJsonSafely(value);
      if (typeof decoded !== "string") throw new Error("Enter a serialized JSON string.");
      return formatJson(decoded);
    } catch {
      return "Invalid serialized JSON string.";
    }
  }
  if (name.includes("xml stringify")) return JSON.stringify(value);
  if (name.includes("curl to php")) return curlToPhp(value);
  if (name.includes("json escape")) return jsonEscape(value);
  if (name.includes("json url parameters")) return jsonUrlParameters(value);
  if (name.includes("json to model")) return jsonToClass(value, "typescript");

  if (name.includes("url batch generator")) return urlBatch(value);
  if (name.includes("javascript url encoder")) return value.includes("%") ? decodeUrlText(value) : encodeURIComponent(value);
  if (name.includes("character encoder")) return characterCodes(value);
  if (name.includes("garble")) return garbleDecode(value);
  if (name.includes("punycode")) return punycodePreview(value);

  if (name.includes("text compression")) return runLengthCodec(value);
  if (name.includes("file hex")) return /^(?:[a-f\d]{2}\s*)+$/i.test(value) ? hexToText(value) : textToHex(value);
  if (name.includes("base number") || name.includes("bigint base")) return baseConvert(value);
  if (name.includes("ieee")) return ieee754(value);
  if (name.includes("byte signed")) return byteSignedUnsigned(value);
  if (name.includes("little big endian")) return reverseBytePairs(value);
  if (name.includes("reverse binary")) return value.replace(/\s+/g, "").split("").reverse().join("");
  if (name.includes("reverse array")) return value.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean).reverse().join("\n");
  if (name.includes("gzip text compressor") || name.includes("deflate text compressor")) return compressText(value, name.includes("gzip") ? "gzip" : "deflate");
  if (name.includes("json url encode") || name.includes("xml url encode") || name.includes("yaml url encode")) return encodeURIComponent(value);
  if (name.includes("json url decode") || name.includes("xml url decode") || name.includes("yaml url decode")) return decodeUrlText(value);
  if (name === "base64 encode" || name === "base64 encode and decode") return base64Codec(value, mode);
  if (name.includes("json to base64") || name.includes("xml to base64") || name.includes("yaml to base64") || name.includes("text to base64")) return encodeBase64Text(value);
  if (name.includes("base64 to xml") || name.includes("base64 to yaml") || name.includes("base64 to text") || name.includes("base64 decode")) return decodeBase64Text(value);
  if (name.includes("url encode")) return encodeURIComponent(value);
  if (name.includes("url decode")) return decodeUrlText(value);
  if (name.includes("html entity decode") || name.includes("html decode") || name.includes("unescape html")) return htmlDecode(value);
  if (name.includes("html entity encode") || name.includes("html encode") || name.includes("escape html")) return htmlEncode(value);
  if (name.includes("javascript encode")) return jsEncode(value);
  if (name.includes("javascript decode")) return jsDecode(value);
  if (name.includes("unicode encode")) return unicodeEncode(value);
  if (name.includes("unicode decode")) return unicodeDecode(value);
  if (name.includes("utf-8")) return /^(?:[a-f\d]{2}(?:\s+|$))+$/i.test(value.trim()) ? hexToText(value) : textToHex(value).match(/.{2}/g)?.join(" ") ?? "";
  if (name.includes("rot13")) return rot13(value);
  if (name.includes("caesar cipher")) {
    const [shiftLine = "3", ...text] = value.split(/\r?\n/);
    return caesarCipher(text.join("\n") || shiftLine, Number.parseInt(shiftLine, 10) || 3);
  }
  if (name.includes("base32 encode")) return base32Encode(value);
  if (name.includes("base32 decode")) return base32Decode(value);
  if (name.includes("base58 encode")) return base58Encode(value);
  if (name.includes("base58 decode")) return base58Decode(value);
  if (name.includes("morse code translator")) return /^[.\-/\s]+$/.test(value) ? morseDecode(value) : morseEncode(value);
  if (name.includes("morse encode")) return morseEncode(value);
  if (name === "morse code decoder") return morseDecode(value);
  if (name.includes("quoted printable encode")) {
    return Array.from(value).map((char) => /[A-Za-z0-9 ]/.test(char) ? char : `=${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`).join("");
  }
  if (name.includes("quoted printable decode")) return value.replace(/=([0-9A-F]{2})/gi, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));
  if (name.includes("jwt decode")) return decodeJwt(value);
  if (name.includes("json stringify text")) return JSON.stringify(value);
  if (name.includes("json unstringifier")) return unstringifyJson(value);
  if (name.includes("minify html") || name.includes("minify xml")) return value.replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();

  if (name.includes("csv to json")) return csvToJson(value);
  if (name.includes("tsv to json")) return csvToJson(value, "\t");
  if (name.includes("json to tsv")) return jsonToCsv(value, "\t");
  if (name.includes("xml to json")) return xmlToJson(value);
  if (name.includes("csv to xml")) return jsonToXml(csvToJson(value));

  if (name === "markdown to html" || name === "html to markdown" || name === "csv to markdown") {
    const { markdownToHtml, htmlToMarkdown, csvToMarkdown } = await import("@/lib/markdown-converters");
    if (name === "markdown to html") return markdownToHtml(value);
    if (name === "html to markdown") return htmlToMarkdown(value);
    return csvToMarkdown(value);
  }
  if (name.includes("html to text")) return htmlDecode(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  if (name.includes("text to html")) return value.split(/\r?\n/).map((line) => `<p>${htmlEncode(line)}</p>`).join("\n");
  if (name.includes("text to csv")) return value.split(/\r?\n/).map(csvCell).join("\r\n");
  if (name.includes("csv to text")) return csvRows(value).map((row) => row.join(" ")).join("\n");
  if (name.includes("hex to rgb")) return hexToRgb(value);
  if (name.includes("rgb to hex")) return rgbToHex(value);
  if (name.includes("decimal to hex")) return baseConvert(`10\n16\n${value}`);
  if (name.includes("hex to decimal")) return baseConvert(`16\n10\n${value.replace(/^0x/i, "")}`);
  if (name.includes("octal to decimal")) return baseConvert(`8\n10\n${value}`);
  if (name.includes("decimal to octal")) return baseConvert(`10\n8\n${value}`);
  if (name.includes("unix to date")) return unixSecondsToIso(value);
  if (name.includes("date to unix")) return dateToUnixSeconds(value);
  if (name.includes("inline to css")) return value.match(/style=["']([^"']+)["']/)?.[1].split(";").filter(Boolean).map((rule) => `  ${rule.trim()};`).join("\n") ?? value;

  if (name.includes("word counter")) return `Words: ${value.split(/\s+/).filter(Boolean).length}`;
  if (name.includes("character counter")) return `Characters: ${Array.from(value).length}`;
  if (name.includes("line counter")) return `Lines: ${value.split(/\r?\n/).length}`;
  if (name.includes("binary code translator")) return looksLikeBinaryCode(value) ? binaryToText(value) : textToBinary(value);
  if (name.includes("text to binary")) return textToBinary(value);
  if (name.includes("binary to text")) {
    return binaryToText(value);
  }
  if (tool.href === "/text-to-hex") return mode === "decode" ? hexToText(value) : textToHex(value);
  if (name.includes("hex to text")) return hexToText(value);
  if (name.includes("camelcase converter")) return toCamelCase(value);
  if (name.includes("pascalcase converter")) return toPascalCase(value);
  if (name.includes("snake_case converter")) return wordsForCase(value).join("_");
  if (name.includes("kebab-case converter")) return wordsForCase(value).join("-");
  if (name.includes("dot.case converter")) return wordsForCase(value).join(".");
  if (name === "case converter") return `UPPER\n${value.toUpperCase()}\n\nlower\n${value.toLowerCase()}`;
  if (name.includes("remove duplicates")) return Array.from(new Set(value.split(/\r?\n/))).join("\n");
  if (name.includes("sort lines")) return value.split(/\r?\n/).sort((a, b) => a.localeCompare(b)).join("\n");
  if (name.includes("number sorter")) return value.match(/-?\d+(\.\d+)?/g)?.map(Number).sort((a, b) => a - b).join("\n") ?? "";
  if (name.includes("text reverser")) return reverseText(value);
  if (name.includes("remove line breaks")) return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" ");
  if (name.includes("duplicate line remover")) return Array.from(new Set(value.split(/\r?\n/).filter(Boolean))).join("\n");
  if (name.includes("remove text formatting") || name.includes("plain text converter")) return value.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  if (name.includes("remove underscores")) return value.replace(/_/g, " ");
  if (name.includes("whitespace remover")) return value.replace(/\s+/g, " ").trim();
  if (name.includes("em dash remover")) return value.replace(/\u2014/g, "-").replace(/\u2013/g, "-");
  if (name.includes("small text generator")) return toSmallText(value);
  if (name.includes("reverse text generator")) return reverseText(value);
  if (name.includes("sentence case converter")) return toSentenceCase(value);
  if (name.includes("title case converter")) return toTitleCase(value);
  if (name.includes("sort words alphabetically")) return value.split(/\s+/).filter(Boolean).sort((a, b) => a.localeCompare(b)).join(" ");
  if (name.includes("online sentence counter")) return `Sentences: ${value.split(/[.!?]+/).filter((part) => part.trim()).length}`;
  if (name.includes("word frequency counter") || name.includes("word cloud generator")) {
    return wordCounts(value).map(([word, count]) => `${word}: ${count}`).join("\n") || "No words found.";
  }
  if (name.includes("duplicate word finder")) {
    const duplicates = wordCounts(value).filter(([, count]) => count > 1);
    return duplicates.length ? `Duplicate words found\n\n${duplicates.map(([word, count]) => `${word}: ${count}`).join("\n")}` : "No duplicate words found.";
  }
  if (name.includes("find and replace text")) {
    const [find = "", replace = "", ...text] = value.split(/\r?\n/);
    return replaceLiteralText(text.join("\n"), find, replace);
  }
  if (name.includes("character remover")) {
    const [chars = "", ...text] = value.split(/\r?\n/);
    if (!chars) return text.join("\n");
    return removeCharacters(text.join("\n"), chars);
  }
  if (name.includes("repeat text generator")) {
    const [countLine = "3", ...text] = value.split(/\r?\n/);
    const count = Math.max(1, Math.min(100, Number.parseInt(countLine, 10) || 3));
    const source = text.join("\n");
    if ((source.length + 1) * count > 500_000) throw new Error("Repeated output is too large. Reduce the count or input.");
    return Array.from({ length: count }, () => source).join("\n");
  }
  if (name.includes("invisible text generator")) return "\u200B".repeat(Math.max(1, Math.min(200, Number.parseInt(value, 10) || 24)));
  if (name.includes("text splitter")) return value.split(/\s+/).filter(Boolean).join("\n");
  if (name.includes("text joiner")) return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" ");
  if (name.includes("text escape")) return JSON.stringify(value);

  if (name.includes("text line length filter")) {
    const [limitLine = "20", ...lines] = value.split(/\r?\n/);
    const limit = Number.parseInt(limitLine, 10) || 20;
    return lines.filter((line) => line.length <= limit).join("\n");
  }
  if (name.includes("fixed length text lines")) return fixedLengthLines(value);
  if (name.includes("punctuation")) return value.replace(/,/g, "\uff0c").replace(/\./g, "\u3002").replace(/!/g, "\uff01").replace(/\?/g, "\uff1f").replace(/"/g, "\u201d");
  if (name.includes("key value to code")) return keyValueToCode(value);
  if (name.includes("directory tree")) return directoryTree(value);

  if (name.includes("markdown table generator")) return (await import("@/lib/markdown-converters")).csvToMarkdown(value);
  if (name.includes("nato phonetic alphabet translator") || name.includes("phonetic spelling tool")) {
    return value.toLowerCase().split("").map((char) => natoWords[char] ?? char).join(" ");
  }
  if (name.includes("pig latin translator")) return value.split(/\s+/).map(pigLatinWord).join(" ");
  if (name.includes("roman numeral dates")) return value.match(/\d{1,4}/g)?.map((number) => `${number}: ${toRoman(Number(number))}`).join("\n") ?? "Enter a year or number.";
  if (name.includes("wingdings translator")) return Array.from(value).map((char) => `&#${10000 + char.charCodeAt(0)};`).join(" ");

  if (name.includes("online notepad")) return value;
  if (name.includes("text compare") || name.includes("text diff")) {
    const [left = "", right = ""] = value.split(/\n---\n/);
    return left === right ? "The two text blocks match." : `Different text blocks\n\nLeft length: ${left.length}\nRight length: ${right.length}`;
  }
  if (name.includes("password generator")) return generatePassword();
  if (name.includes("slug generator")) return slugify(value);
  if (name.includes("slugify url generator")) return urlSlug(value);
  if (name.includes("utm generator")) return utmUrl(value);
  if (name.includes("username generator")) return `${slugify(value || "code tools").slice(0, 16)}_${Math.floor(Math.random() * 1000)}`;
  if (name.includes("cron generator")) return `# Every day at 09:00\n0 9 * * * ${value || "run-command"}`;
  if (name.includes("cron expression parser")) {
    const [minute = "*", hour = "*", day = "*", month = "*", weekday = "*"] = value.split(/\s+/);
    return `Minute: ${minute}\nHour: ${hour}\nDay of month: ${day}\nMonth: ${month}\nWeekday: ${weekday}`;
  }

  if (name.includes("htaccess generator")) return `RewriteEngine On\nRewriteCond %{HTTPS} !=on\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\n\n# ${value}`;
  if (name.includes("lorem ipsum") || name.includes("lorem faker")) {
    return "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae velit at massa luctus tincidunt.";
  }

  if (name.includes("code diff")) {
    const [left = "", right = ""] = value.split(/\n---\n/);
    const leftLines = left.split(/\r?\n/);
    const rightLines = right.split(/\r?\n/);
    const max = Math.max(leftLines.length, rightLines.length);
    return Array.from({ length: max }, (_, index) => {
      if (leftLines[index] === rightLines[index]) return `  ${leftLines[index] ?? ""}`;
      return `- ${leftLines[index] ?? ""}\n+ ${rightLines[index] ?? ""}`;
    }).join("\n");
  }

  if (name.includes("code documentation")) return `# Documentation template\n\nThis is a generic template, not an analysis of your code. Fill in and verify each section.\n\n## Purpose\nDescribe what this code does and when to use it.\n\n## Inputs\nList parameters, types, and expected values.\n\n## Output\nDescribe the returned value or side effect.\n\n## Source\n\`\`\`\n${value}\n\`\`\``;

  if (name.includes("readme")) return `# Project Name\n\nShort description of the tool or application.\n\n## Getting Started\n\n\`\`\`bash\nnpm install\nnpm run dev\n\`\`\`\n\n## Features\n\n- Fast developer workflow\n- Clean UI\n- Extensible architecture`;

  if (name.includes("xml formatter") || name.includes("html formatter") || name.includes("wsdl formatter") || name.includes("soap formatter") || name.includes("xml beautifier") || name.includes("html beautifier")) {
    return value.replace(/></g, ">\n<");
  }

  if (name.includes("add line numbers")) return value.split(/\r?\n/).map((line, index) => `${String(index + 1).padStart(3, " ")}  ${line}`).join("\n");
  if (name.includes("text wrap")) return value.match(/.{1,80}(\s|$)/g)?.map((line) => line.trim()).join("\n") ?? value;
  if (name.includes("hash generator") || name.includes("sha1 generator") || name.includes("sha256 generator") || name.includes("sha512 generator")) {
    return digestText(value, name.includes("sha1") ? "SHA-1" : name.includes("sha512") ? "SHA-512" : "SHA-256");
  }
  if (name.includes("hash identifier")) {
    const hash = value.trim();
    if (!/^[a-f\d]+$/i.test(hash)) throw new Error("Enter a hexadecimal hash value.");
    const length = hash.length;
    if (length === 32) return "Likely MD5";
    if (length === 40) return "Likely SHA1";
    if (length === 64) return "Likely SHA256";
    if (length === 128) return "Likely SHA512";
    return "Unknown hash length";
  }
  if (name.includes("password strength")) {
    const score = [value.length >= 12, /[A-Z]/.test(value), /[a-z]/.test(value), /\d/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length;
    return `Character checks passed: ${score}/5\nThis only checks length and character variety. It does not measure resistance to guessing or detect compromised passwords.`;
  }

  if (name.includes("user agent parser")) return `Browser: ${value.includes("Chrome") ? "Chrome-like" : "Unknown"}\nOS: ${value.includes("Windows") ? "Windows" : "Unknown"}\nRaw: ${value}`;

  if (name.includes("url extractor")) return value.match(/https?:\/\/[^\s]+/g)?.join("\n") ?? "No URLs found.";

  if (name.includes("domain checker")) return `${value}\nStatus: available check requires registrar API\nSyntax: ${/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value) ? "valid" : "check domain format"}`;

  if (name.includes("url parser")) {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    return `Protocol: ${url.protocol}\nHost: ${url.host}\nPath: ${url.pathname}\nQuery: ${url.search}`;
  }
  if (name.includes("query string parser") || name === "url parameter formatter") {
    const text = value.trim();
    const query = /^https?:\/\//i.test(text) ? new URL(text).search : text.split("#", 1)[0];
    return Array.from(new URLSearchParams(query).entries()).map(([key, item]) => `${key}: ${item}`).join("\n") || "No query params found.";
  }

  if (name.includes("ipv4 converter")) {
    const parts = value.trim().split(".");
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) throw new Error("Enter four IPv4 octets between 0 and 255.");
    return parts.map((part) => Number(part).toString(16).padStart(2, "0")).join("");
  }

  if (name.includes("base64 to image") || name.includes("image to base64")) return `Data URL preview\ndata:image/png;base64,${name.includes("image to") ? btoa(value) : value.slice(0, 120)}`;
  if (name.includes("regex cheat sheet")) {
    return "\\d digit\n\\w word character\n\\s whitespace\n. any character\n+ one or more\n* zero or more\n? optional\n^ start\n$ end\n[] character set\n() capture group\n| either/or";
  }
  if (name.includes("email regex")) return "/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/";
  if (name.includes("url regex")) return "/https?:\\/\\/[^\\s/$.?#].[^\\s]*/gi";
  if (name.includes("phone regex")) return "/\\+?[0-9][0-9\\s().-]{7,}[0-9]/g";
  if (name.includes("password regex")) return "/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$/";
  if (name.includes("regex escape")) return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (name.includes("regex unescape")) return value.replace(/\\([.*+?^${}()|[\]\\])/g, "$1");
  if (name.includes("regex validator")) {
    const { pattern, flags } = parseRegexLiteral(value.split(/\r?\n/)[0]);
    if (pattern.length > 500) throw new Error("Regular expressions must be 500 characters or fewer.");
    return `Valid regex\nPattern: ${new RegExp(pattern, flags).toString()}`;
  }
  if (name.includes("regex explainer")) return explainRegex(value.split(/\r?\n/)[0]);
  if (name.includes("regex")) throw new Error("Run expressions with the protected regex worker.");
  throw new Error("This operation is not implemented yet. Your input has been kept unchanged; no result has been generated.");
}

export function DirectoryToolWorkspace({ tool, unavailableReason }: { tool: DirectoryTool; unavailableReason?: string }) {
  const [input, setInput] = useState(tool.category === "Text" ? defaultTextInput(tool) : sampleFor(tool));
  const [resultText, setOutput] = useState<string | null>(null);
  const output = resultText ?? "";
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [textOption, setTextOption] = useState(defaultTextOption(tool));
  const slug = tool.href.slice(1);
  const styles = textStylesFor(tool.href);
  const documentKind = slug === "pdf-to-markdown-converter" ? "pdf" : slug === "word-to-markdown-converter" ? "docx" : null;
  const isNotepad = slug === "online-notepad";
  const isSymbols = slug === "copy-and-paste-symbols";
  const fileType = documentKind ? `.${documentKind}` : null;
  const [file, setFile] = useState<File | null>(null);
  const isQr = slug === "qr-code-generator";
  const isJsonToAny = slug === "json-to-any";
  const [jsonTarget, setJsonTarget] = useState(defaultJsonFormat);
  const isCsvOutput = isJsonToAny && jsonTarget === "csv";
  const isWingdings = slug === "wingdings-translator";
  const combinedBase64 = slug === "base64-encode";
  const codec = ["base64-encode", "base64-encode-and-decode", "url-encode-and-decode", "utf-8-encoder-decoder", "utf-16-encoder-decoder", "utf-32-encoder-decoder", "wingdings-translator"].includes(slug);
  const minifier = ["json-formatter", "html-formatter"].includes(slug);
  const defaultMode = minifier ? "format" : "encode";
  const [mode, setMode] = useState<ToolMode>(defaultMode);
  const modes: ToolMode[] = minifier ? ["format", "minify"]
    : combinedBase64 ? ["encode", "decode", "decode-json"] : codec ? ["encode", "decode"] : [];
  const { t } = useI18n();
  const Icon = toolIcons[tool.iconName];
  const headerCopy = getDirectoryToolHeader(tool);
  const pageDescription = headerCopy.description;
  const availabilityNote = unavailableReason ?? unavailableToolReason(tool.name);
  const category = tool.category;
  const isTextHex = slug === "text-to-hex";
  const hexDecode = mode === "decode";
  const breadcrumbs = <ToolBreadcrumbs name={tool.name} category={localizedCategoryLabel(category, t)} section={getCategoryId(category)} />;
  const inputId = useId();
  const inputHelpId = useId();
  const optionLabelId = useId();
  const outputId = useId();
  const requestId = useRef(0);
  const running = useRef(false);
  const inputHints: Record<string, string> = {
    "a1z26-cipher-decoder": "Use 1–26 for letters and / between words.",
    "caesar-cipher-decoder": "Enter the original shift (0–25) on line 1 and the encoded text below.",
    "remove-comments": "Enter JavaScript source. To remove comments from TypeScript, use Comment Remover.",
    "utf-16-encoder-decoder": mode === "decode" ? "Enter four-digit hexadecimal UTF-16 code units separated by spaces." : "Enter text to list its four-digit hexadecimal UTF-16 code units.",
    "utf-32-encoder-decoder": mode === "decode" ? "Enter eight-digit hexadecimal Unicode values separated by spaces." : "Enter text to list its eight-digit hexadecimal UTF-32 values.",
    "glimmer-js-formatter": "Paste a Glimmer template, including any Handlebars expressions.",
    "regex-tester": "Put a pattern such as /[a-z]+/gi on line 1 and the text to test below.",
    "utm-generator": "Enter the full URL, source, medium, and campaign on separate lines. Optional lines 5 and 6 are term and content.",
    "text-to-hex": hexDecode ? "Paste hexadecimal UTF-8 bytes, with or without spaces." : "Enter text to encode as hexadecimal UTF-8 bytes.",
    "utf-8-encoder-decoder": mode === "decode" ? "Paste hexadecimal UTF-8 bytes." : "Paste text to convert to hexadecimal UTF-8 bytes.",
    "md5-hash-generator": "MD5 is for legacy checksums. Use SHA-256 for security-sensitive checks.",
    "wingdings-translator": mode === "decode" ? "Paste Unicode Wingdings symbols to recover the source characters." : "Enter characters to convert to Unicode Wingdings symbols.",
    "hieroglyphics-translator": "Enter English letters (A–Z). Spaces, numbers, and punctuation are kept.",
    "compare-two-lists": "Paste one item per line and separate the two lists with --- on its own line.",
    "text-compare": "Separate the two versions with --- on its own line.",
    "apa-citation-generator": "Use five lines: author, date, page title, website, and URL. Leave an unknown field blank.",
    "invisible-text-generator": "Enter the number of zero-width spaces to generate (1–1,000).",
    "lorem-ipsum-generator": "Enter a paragraph count between 1 and 20.",
    "roman-numeral-dates": "Enter a year or a complete date in YYYY-MM-DD format."
  };
  const inputHelp = tool.name.toLowerCase().includes("unix to date")
    ? "Enter a whole Unix timestamp in seconds, not milliseconds. The output uses UTC; mixed text is rejected."
    : tool.name.toLowerCase().includes("date to unix")
      ? "Use YYYY-MM-DD for midnight UTC, or an ISO date/time with Z or an explicit offset (for example 2024-02-29T12:30:00+08:00)."
      : combinedBase64 || slug === "base64-encode-and-decode"
        ? mode === "decode-json" ? "Paste Base64 containing valid JSON." : mode === "encode" ? "Encode UTF-8 text as Base64." : "Decode Base64 containing UTF-8 text. Binary content is not supported."
        : inputHints[slug] ?? "";

  useEffect(() => () => { requestId.current += 1; }, []);

  useEffect(() => {
    requestId.current += 1;
    running.current = false;
    const query = new URLSearchParams(window.location.search);
    const startsInJsonMode = combinedBase64 && query.get("mode") === "decode-json";
    const initialJsonFormat = isJsonToAny ? parseJsonFormat(query.get("format")) : defaultJsonFormat;
    setJsonTarget(initialJsonFormat);
    const initialInput = startsInJsonMode
      ? verifiedExamples["base64-encode"].find((example) => "mode" in example && example.mode === "decode-json")?.input ?? ""
      : isJsonToAny
        ? verifiedExamples["json-to-any"].find((example) => example.mode === initialJsonFormat)?.input ?? sampleFor(tool)
        : tool.category === "Text" ? defaultTextInput(tool) : sampleFor(tool);
    setInput(isNotepad ? (readPreference("codetools-notepad") ?? "") : initialInput);
    setTextOption(defaultTextOption(tool));
    setMode(startsInJsonMode ? "decode-json" : defaultMode);
    setFile(null);
    setOutput(null);
    setError("");
    setStatus("");
    setLoading(false);
  }, [tool, defaultMode, isNotepad, combinedBase64, isJsonToAny]);

  const invalidate = () => {
    requestId.current += 1;
    running.current = false;
    setLoading(false);
    setOutput(null);
    setError("");
    setStatus("");
  };

  const updateInput = (value: string) => {
    invalidate();
    setInput(value);
    if (isNotepad) writePreference("codetools-notepad", value);
    if (value.length > maxToolInputLength) setError("Input must be 100,000 characters or fewer. Your input has been retained.");
  };

  const updateOption = (value: string) => {
    invalidate();
    setTextOption(value);
  };

  const run = async () => {
    if (running.current) return;
    running.current = true;
    const currentRequest = ++requestId.current;
    setLoading(true);
    setOutput(null);
    setError("");
    setStatus("");
    try {
      if (documentKind) {
        if (!file) throw new Error(`Choose a .${documentKind} file to convert.`);
        const result = await (await import("@/lib/document-markdown")).documentToMarkdown(file, documentKind);
        if (currentRequest === requestId.current) {
          setOutput(result);
          setStatus("Conversion complete.");
        }
        return;
      }
      const payload = tool.category === "Text" ? textToolPayload(tool, input, textOption) : input;
      assertToolInput(payload);
      const protectedRegexResult = await runProtectedRegexTool(tool, payload);
      const result = assertToolOutput(isJsonToAny ? await jsonToAny(payload, jsonTarget) : protectedRegexResult ?? await processTool(tool, payload, mode, styles ? textOption : undefined));
      if (currentRequest !== requestId.current) return;
      setOutput(result);
      setStatus(result === "" ? "Processing complete. The result is empty." : "Processing complete.");
    } catch (err) {
      if (currentRequest === requestId.current) {
        setOutput(null);
        setStatus("");
        setError(err instanceof Error ? err.message : t("online.processError"));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        running.current = false;
      }
    }
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copied to clipboard.");
    } catch {
      setError("Clipboard access was denied. Select the output and copy it manually.");
    }
  };

  const copy = () => { void copyText(isNotepad ? input : output); };

  const download = () => {
    const isCsv = isCsvOutput || tool.name.toLowerCase().includes("to csv");
    const mime = isQr ? "image/svg+xml" : isCsv ? "text/csv" : "text/plain";
    const jsonExtension = isJsonToAny ? jsonFormats.find((format) => format.id === jsonTarget)?.extension : undefined;
    const extension = jsonExtension ?? (isQr ? "svg" : documentKind || slug.endsWith("-to-markdown") ? "md" : isCsv ? "csv" : "txt");
    const blob = new Blob([isNotepad ? input : output], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${tool.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tool-output"}.${extension}`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: tool.name, url: `${window.location.origin}${window.location.pathname}` });
      } else {
        await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}`);
        setStatus("Tool link copied. Your input and output were not shared.");
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setError("Sharing is unavailable. Copy the tool's address from the browser.");
    }
  };

  const clearAll = () => {
    invalidate();
    setInput("");
    if (isNotepad) writePreference("codetools-notepad", "");
    setFile(null);
  };

  if (isNotepad || isSymbols) {
    return (
      <main className="page-column">
        {breadcrumbs}
        <section className="tool-workspace rounded-xl border bg-slate-50 p-4 sm:p-7">
          <h1 className="text-3xl font-black text-slate-950">{headerCopy.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{pageDescription}</p>
          {isNotepad ? (
            <>
              <label htmlFor={inputId} className="mt-5 block text-sm font-semibold">Notes</label>
              <textarea id={inputId} value={input} onChange={(event) => updateInput(event.target.value)}
                className="mt-2 min-h-80 w-full resize-y rounded-md border bg-white p-4 text-sm" />
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={!input} onClick={copy}>Copy</Button>
                <Button type="button" variant="outline" disabled={!input} onClick={download}>Download</Button>
                <Button type="button" variant="outline" disabled={!input} onClick={clearAll}>Clear</Button>
              </div>
            </>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {Object.entries(symbolGroups).map(([label, symbols]) => (
                <section key={label}>
                  <h2 className="mb-2 text-sm font-semibold">{label}</h2>
                  <div className="flex flex-wrap gap-2">
                    {symbols.split(" ").map((symbol) => (
                      <Button key={symbol} type="button" variant="outline" aria-label={`Copy ${symbol}`}
                        className="w-10 p-0 text-base" onClick={() => { void copyText(symbol); }}>
                        {symbol}
                      </Button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
          <p role="status" className="mt-3 text-sm text-slate-600">{status}</p>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </section>
      </main>
    );
  }

  if (tool.category === "Text" && !isWingdings) {
    const inputLines = input ? input.split(/\r?\n/).length : 0;
    const outputLines = output ? output.split(/\r?\n/).length : 0;
    const hasOption = hasTextOption(tool);

    return (
        <main className="page-column">
          {breadcrumbs}
          <section className="tool-workspace rounded-xl border bg-slate-50 p-4 sm:p-7">

            <div className="tool-workspace-heading">
              <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{headerCopy.title}</h1>
              <p className="mx-auto mt-2 text-sm leading-6 text-slate-700">{pageDescription}</p>
              {availabilityNote && <p className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{availabilityNote}</p>}
              <p role="status" aria-live="polite" className="mt-2 text-sm text-slate-600">{loading ? t("online.running") : status}</p>
              {(isCsvOutput || tool.name.toLowerCase().includes("to csv")) && <p className="mt-2 text-sm text-slate-600">Spreadsheet formula-like text is prefixed with an apostrophe for safe export.</p>}
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div className="overflow-hidden rounded border border-slate-300 bg-white shadow-sm">
                <textarea
                  id={inputId}
                  aria-label={t("online.input")}
                  value={input}
                  onChange={(event) => updateInput(event.target.value)}
                  placeholder={`Type or paste text to ${tool.name.toLowerCase()}...`}
                  className="min-h-[420px] w-full resize-y bg-white p-4 text-base leading-7 text-slate-900 outline-none placeholder:text-slate-500"
                  spellCheck={false}
                />
                <div className="border-t-8 border-slate-300 bg-white px-4 py-3 text-right text-sm font-medium text-slate-700">
                  Character Count: {input.length} | Word Count: {countWords(input)} | Line Count: {inputLines}
                </div>
              </div>

              <div className="overflow-hidden rounded border border-slate-300 bg-white shadow-sm">
                <textarea
                  id={outputId}
                  aria-label={t("online.output")}
                  value={output}
                  readOnly
                  placeholder={resultText === null ? t("online.outputPlaceholder") : undefined}
                  className={`min-h-[420px] w-full resize-y bg-white p-4 text-base leading-7 text-slate-900 outline-none placeholder:text-slate-500 ${slug === "hieroglyphics-translator" ? "hieroglyph-output" : ""}`}
                  spellCheck={false}
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t-8 border-slate-300 bg-white px-4 py-3">
                  <div className="flex gap-2">
                    <button type="button" onClick={copy} disabled={resultText === null} aria-label={t("online.copy")} title={t("online.copy")} className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-900 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400">
                      <Copy className="h-5 w-5" />
                    </button>
                    <button type="button" onClick={share} aria-label="Share tool link" title="Share tool link" className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-900 transition hover:bg-blue-50">
                      <Share2 className="h-5 w-5" />
                    </button>
                    <button type="button" onClick={download} disabled={resultText === null} aria-label={t("tool.download")} title={t("tool.download")} className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-900 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400">
                      <Download className="h-5 w-5" />
                    </button>
                    <button type="button" onClick={clearAll} aria-label={t("online.clear")} title={t("online.clear")} className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-900 transition hover:bg-blue-50">
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    Character Count: {output.length} | Word Count: {countWords(output)} | Line Count: {outputLines}
                  </p>
                </div>
              </div>
            </div>

            <section className="mt-5 rounded border border-slate-300 bg-white p-4 shadow-sm">
              <div className="grid gap-4 lg:grid-cols-[minmax(240px,360px)_1fr] lg:items-end">
                {styles && (
                  <label className="grid gap-2 text-sm font-semibold">
                    {slug === "zalgo-text-generator" ? "Intensity" : "Style"}
                    <select value={textOption} onChange={(event) => updateOption(event.target.value)}
                      className="h-10 rounded border border-slate-300 bg-white px-3 text-sm text-slate-900">
                      {styles.map((style) => <option key={style}>{style}</option>)}
                    </select>
                  </label>
                )}
                {hasOption && (
                  <label className="grid gap-2 text-sm font-semibold text-slate-900">
                    <span id={optionLabelId}>{textOptionLabel(tool)}</span>
                    {textOption.includes("\n") || tool.name.toLowerCase().includes("find and replace") ? (
                      <textarea
                        aria-labelledby={optionLabelId}
                        value={textOption}
                        onChange={(event) => updateOption(event.target.value)}
                        className="min-h-20 rounded border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    ) : (
                      <input
                        aria-labelledby={optionLabelId}
                        value={textOption}
                        onChange={(event) => updateOption(event.target.value)}
                        className="h-10 rounded border border-slate-300 px-3 text-sm font-normal outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    )}
                  </label>
                )}
                {(inputHints[slug] || textOptionHelp(tool)) && <p className="text-sm leading-6 text-slate-600">{inputHints[slug] || textOptionHelp(tool)}</p>}
                <div className="col-span-full flex flex-wrap justify-center gap-3">
                  <Button type="button" variant="gradient" onClick={run} disabled={loading || Boolean(availabilityNote)}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    <span>{loading ? t("online.running") : t("online.runTool")}</span>
                  </Button>
                  <Button type="button" variant="outline" onClick={clearAll}>
                    <Trash2 className="h-4 w-4" />
                    <span>{t("online.clear")}</span>
                  </Button>
                </div>
              </div>
              {error && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
            </section>
          </section>
        </main>
    );
  }

  return (
      <main className="page-column">
        {breadcrumbs}

        <section className="tool-workspace rounded-xl border bg-slate-50 p-4 sm:p-7">
        <div className="tool-workspace-heading">
          <span className={`mx-auto grid h-10 w-10 place-items-center rounded-md ${tool.accent}`}>
            <Icon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="mt-2 text-3xl font-black text-slate-950">{isTextHex && hexDecode ? "HEX to Text" : headerCopy.title}</h1>
            <p className="mx-auto mt-2 text-sm leading-6 text-slate-600">{pageDescription}</p>
              {availabilityNote && <p className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{availabilityNote}</p>}
              <p role="status" aria-live="polite" className="mt-2 text-sm text-slate-600">{loading ? t("online.running") : status}</p>
              {(isCsvOutput || tool.name.toLowerCase().includes("to csv")) && <p className="mt-2 text-sm text-slate-600">Spreadsheet formula-like text is prefixed with an apostrophe for safe export.</p>}
          </div>
        </div>

        {isJsonToAny && (
          <label className="mt-5 grid w-full max-w-xs gap-2 text-sm font-semibold text-slate-900">
            Output format
            <select className="rounded-md border bg-white px-3 py-2" value={jsonTarget} onChange={(event) => {
              invalidate();
              setJsonTarget(parseJsonFormat(event.target.value));
            }}>
              {jsonFormats.map((format) => <option key={format.id} value={format.id}>{format.label}</option>)}
            </select>
          </label>
        )}
        {isTextHex && (
          <Button type="button" variant="outline" className="mt-5" onClick={() => {
            invalidate();
            if (resultText !== null) setInput(output);
            setMode(hexDecode ? "encode" : "decode");
          }}>
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            {hexDecode ? "Switch to Text to HEX" : "Switch to HEX to Text"}
          </Button>
        )}
        {modes.length > 0 && (
          <fieldset className="mt-5 flex flex-wrap gap-4 rounded-md border p-3">
            <legend className="px-1 text-sm font-bold">Mode</legend>
            {modes.map((option) => (
              <label key={option} className="flex items-center gap-2 text-sm font-semibold">
                <input type="radio" name={`${inputId}-mode`} value={option} checked={mode === option} onChange={() => { invalidate(); setMode(option); }} />
                {option === "decode-json" ? "Decode to JSON" : option.charAt(0).toUpperCase() + option.slice(1)}
              </label>
            ))}
          </fieldset>
        )}
        {inputHelp && <p id={inputHelpId} className="mt-3 text-sm text-slate-600">{inputHelp}</p>}

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 content-start gap-3">
            <label htmlFor={inputId} className="flex min-h-9 items-center text-sm font-black text-slate-900">{documentKind ? "Document" : t("online.input")}</label>
            {fileType ? (
              <div className="grid min-h-[320px] content-start gap-3 rounded-md border bg-white p-4 text-sm">
                <input id={inputId} type="file" accept={fileType} onChange={(event) => {
                  invalidate();
                  setFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }} />
                {file && <p className="break-all font-semibold">{file.name}</p>}
                <p className="text-slate-600">{documentKind === "pdf" ? "Choose a text-based PDF (up to 15 MB and 100 pages). Scanned pages require OCR." : "Choose a .docx file (up to 15 MB). Text and basic formatting are converted."}</p>
              </div>
            ) : <textarea
              id={inputId}
              aria-label={t("online.input")}
              value={input}
              aria-describedby={inputHelp ? inputHelpId : undefined}
              onChange={(event) => updateInput(event.target.value)}
              className="code-scrollbar min-h-[320px] resize-y rounded-md border bg-slate-50 p-4 font-mono text-sm leading-6 outline-none focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
              spellCheck={false}
            />}
          </div>

          <div className="grid min-w-0 content-start gap-3">
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
              <span id={outputId} className="text-sm font-black text-slate-900">{t("online.output")}</span>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={resultText === null} onClick={copy}>
                  <Copy className="h-4 w-4" />
                  <span>{t("online.copy")}</span>
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={resultText === null} onClick={download}>
                  <Download className="h-4 w-4" />
                  <span>{t("tool.download")}</span>
                </Button>
              </div>
            </div>
            {isQr && output ? (
              <div className="grid h-[320px] place-items-center rounded-md border bg-white">
                <img width={240} height={240} alt="Generated QR code" src={`data:image/svg+xml,${encodeURIComponent(output)}`} />
              </div>
            ) : <pre aria-labelledby={outputId} tabIndex={0} className={`code-scrollbar h-[320px] overflow-auto whitespace-pre-wrap break-words rounded-md border bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100 ${isWingdings ? "wingdings-output" : ""}`}>
              {resultText ?? <span className="text-slate-400">{t("online.outputPlaceholder")}</span>}
            </pre>}
            {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button type="button" variant="gradient" onClick={run} disabled={loading || Boolean(availabilityNote)}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>{loading ? t("online.running") : t("online.runTool")}</span>
          </Button>
          <Button type="button" variant="outline" onClick={clearAll}>
            <Trash2 className="h-4 w-4" />
            <span>{t("online.clear")}</span>
          </Button>
        </div>
        </section>
      </main>
  );
}
