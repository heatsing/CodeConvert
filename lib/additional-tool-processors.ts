import { decodeUrlText, encodeBase64Text } from "./browser-text-codecs.ts";
import { decodeBase64Text, formatJson, hexToText, parseJsonSafely, textToHex } from "./tool-processors.ts";

export type ToolMode = "encode" | "decode" | "decode-json" | "format" | "minify";

export function a1z26Decode(input: string) {
  const text = input.trim();
  if (!text) return "";
  return text.split(/\s*\/\s*/).map((word) => word.split(/[\s-]+/).map((token) => {
    if (!/^(?:[1-9]|1\d|2[0-6])$/.test(token)) throw new Error("Use numbers 1–26, separated by spaces or hyphens. Use / between words.");
    return String.fromCharCode(64 + Number(token));
  }).join("")).join(" ");
}

export function caesarDecode(value: string) {
  const [shiftText, ...lines] = value.split(/\r?\n/);
  if (!/^(?:[0-9]|1\d|2[0-5])$/.test(shiftText.trim()) || !lines.length) {
    throw new Error("Enter a shift from 0 to 25 on the first line, followed by the text to decode.");
  }
  return caesarCipher(lines.join("\n"), -Number(shiftText));
}

export function caesarCipher(value: string, shift: number) {
  const offset = ((shift % 26) + 26) % 26;
  return value.replace(/[A-Z]/gi, (letter) => {
    const base = letter >= "a" ? 97 : 65;
    return String.fromCharCode(base + (letter.charCodeAt(0) - base + offset) % 26);
  });
}

export function rot13(value: string) {
  return value.replace(/[A-Z]/gi, (letter) => {
    const base = letter >= "a" ? 97 : 65;
    return String.fromCharCode(base + (letter.charCodeAt(0) - base + 13) % 26);
  });
}

export function wordsForCase(value: string) {
  return value
    .replace(new RegExp(String.raw`(\p{Lu})(\p{Lu}\p{Ll})`, "gu"), "$1 $2")
    .replace(new RegExp(String.raw`([\p{Ll}\p{N}])(\p{Lu})`, "gu"), "$1 $2")
    .match(new RegExp(String.raw`[\p{L}\p{M}\p{N}]+`, "gu"))?.map((word) => word.toLowerCase()) ?? [];
}

function capitalize(word: string) {
  const initial = Array.from(word)[0];
  return initial ? initial.toUpperCase() + word.slice(initial.length) : "";
}

export function toCamelCase(value: string) {
  const [first = "", ...rest] = wordsForCase(value);
  return first + rest.map(capitalize).join("");
}

export function toPascalCase(value: string) {
  return wordsForCase(value).map(capitalize).join("");
}

export function urlSlug(value: string) {
  return value.normalize("NFKD").replace(new RegExp(String.raw`\p{M}`, "gu"), "").toLowerCase()
    .replace(new RegExp(String.raw`[^\p{L}\p{N}]+`, "gu"), "-").replace(/^-|-$/g, "");
}

export function utmUrl(value: string) {
  const [base, source, medium, campaign, term, content] = value.split(/\r?\n/).map((line) => line.trim());
  if (!base || !source || !medium || !campaign) {
    throw new Error("Enter the URL, source, medium, and campaign on separate lines.");
  }
  const url = new URL(base);
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("Enter an HTTP or HTTPS URL without credentials.");
  for (const [key, part] of Object.entries({ source, medium, campaign, term, content })) {
    if (part) url.searchParams.set(`utm_${key}`, part);
  }
  return url.href;
}

export function unstringifyJson(value: string) {
  const decoded = parseJsonSafely(value);
  if (typeof decoded !== "string") throw new Error("Enter a JSON string surrounded by double quotes.");
  return decoded;
}

export function base64Codec(value: string, mode: ToolMode) {
  if (mode === "decode-json") return formatJson(decodeBase64Text(value));
  return mode === "decode" ? decodeBase64Text(value) : encodeBase64Text(value);
}

export function urlCodec(value: string, mode: ToolMode) {
  return mode === "decode" ? decodeUrlText(value) : encodeURIComponent(value);
}

export function utf8Codec(value: string, mode: ToolMode) {
  return mode === "decode" ? hexToText(value) : textToHex(value).match(/.{2}/g)?.join(" ") ?? "";
}

export async function jsonToYaml(value: string) {
  const { stringify } = await import("yaml");
  const data = parseJsonSafely(value);
  return stringify(data, { lineWidth: 0 });
}

export async function md5Hash(value: string) {
  const { md5 } = await import("js-md5");
  return md5(value);
}

export function formatXml(value: string) {
  return prettyXml(value, false);
}

export function formatSvg(value: string) {
  return prettyXml(value, true);
}

async function prettyXml(value: string, svg: boolean) {
  if (/<!DOCTYPE|<!ENTITY/i.test(value)) throw new Error("XML document types and entities are not supported.");
  const [{ default: format }, { default: saxes }] = await Promise.all([import("xml-formatter"), import("saxes")]);
  const parser = new saxes.SaxesParser({ xmlns: true });
  const ignoredPaths = new Set<string>();
  if (svg) {
    let root = true;
    const preserve = new Set(["text", "tspan", "textPath", "style", "script", "foreignObject", "title", "desc", "metadata"]);
    parser.on("opentag", (tag) => {
      if (root && (tag.local !== "svg" || (tag.uri && tag.uri !== "http://www.w3.org/2000/svg"))) throw new Error("Enter an SVG document with an svg root element.");
      root = false;
      if (preserve.has(tag.local)) ignoredPaths.add(tag.name);
    });
  }
  parser.write(value).close();
  return format(value, { ignoredPaths: Array.from(ignoredPaths), indentation: "  ", lineSeparator: "\n", collapseContent: true, throwOnFailure: true });
}

export async function minifyHtml(value: string) {
  const { minify } = await import("#html-minifier");
  return minify(value, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true
  });
}
