import { encodeBase64Text } from "./browser-text-codecs.ts";
import { base32Alphabet, base32Bytes, base32Encode } from "./text-decoders.ts";

const base32hexAlphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUV";

function utf8Text(bytes: Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error("These bytes do not form valid UTF-8 text.");
  }
}

function encodeBase64Url(value: string) {
  return encodeBase64Text(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(value: string) {
  const text = value.trim();
  if (!/^[A-Za-z0-9_-]*={0,2}$/.test(text)) throw new Error("Enter Base64URL using letters, digits, hyphens, or underscores.");
  const digits = text.replace(/=+$/, "");
  const padded = digits.padEnd(Math.ceil(digits.length / 4) * 4, "=");
  if (digits.length % 4 === 1 || (text.includes("=") && padded !== text)) throw new Error("Invalid Base64URL length or padding.");
  const bytes = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const decoded = utf8Text(Uint8Array.from(bytes, (c) => c.charCodeAt(0)));
  if (encodeBase64Url(decoded) !== digits) throw new Error("Invalid trailing bits in Base64URL input.");
  return decoded;
}

function encodeBase32hex(value: string) {
  const digits = base32Encode(value, base32hexAlphabet);
  return digits.padEnd(Math.ceil(digits.length / 8) * 8, "=");
}

function decodeBase32hex(value: string) {
  const text = value.replace(/\s/g, "").toUpperCase();
  if (!/^[0-9A-V]*={0,6}$/.test(text)) throw new Error("Enter Base32hex using digits 0–9, letters A–V, and optional padding.");
  return utf8Text(base32Bytes(text.replace(/[0-9A-V]/g, (c) => base32Alphabet[base32hexAlphabet.indexOf(c)])));
}

function encodeBytes(value: string, radix: number) {
  return Array.from(new TextEncoder().encode(value), (byte) => byte.toString(radix).padStart(radix === 8 ? 3 : 1, "0")).join(" ");
}

function decodeBytes(value: string, radix: number) {
  if (!value.trim()) return "";
  const digits = radix === 8 ? /^[0-7]{1,3}$/ : /^[0-9]{1,3}$/;
  const max = radix === 8 ? "377" : "255";
  const bytes = value.trim().split(/\s*,\s*|\s+/).map((token) => {
    const byte = Number.parseInt(token, radix);
    if (!digits.test(token) || byte > 255) throw new Error(`Enter bytes from 0 to ${max}, separated by spaces or commas.`);
    return byte;
  });
  return utf8Text(Uint8Array.from(bytes));
}

function encodeCodePoints(value: string) {
  return Array.from(value, (character) => {
    const point = character.codePointAt(0)!;
    if (point >= 0xd800 && point <= 0xdfff) throw new Error("The text contains an unpaired UTF-16 surrogate.");
    return "U+" + point.toString(16).toUpperCase().padStart(4, "0");
  }).join(" ");
}

function decodeCodePoints(value: string) {
  if (!value.trim()) return "";
  return value.trim().split(/\s*,\s*|\s+/).map((token) => {
    const match = /^(?:U\+)?([0-9a-f]{1,6})$/i.exec(token);
    if (!match) throw new Error("Separate hexadecimal code points with spaces or commas, for example U+0041 U+1F600.");
    const point = Number.parseInt(match[1], 16);
    if (point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) throw new Error("Enter Unicode scalar values from U+0000 to U+10FFFF, excluding surrogates.");
    return String.fromCodePoint(point);
  }).join("");
}

export const encodingTools: Record<string, (value: string) => string> = {
  "base64url-encoder": encodeBase64Url,
  "base64url-decoder": decodeBase64Url,
  "base32hex-encoder": encodeBase32hex,
  "base32hex-decoder": decodeBase32hex,
  "decimal-byte-encoder": (value) => encodeBytes(value, 10),
  "decimal-byte-decoder": (value) => decodeBytes(value, 10),
  "octal-byte-encoder": (value) => encodeBytes(value, 8),
  "octal-byte-decoder": (value) => decodeBytes(value, 8),
  "unicode-code-point-encoder": encodeCodePoints,
  "unicode-code-point-decoder": decodeCodePoints
};
