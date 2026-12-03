const morseWords: Record<string, string> = {
  a: ".-",
  b: "-...",
  c: "-.-.",
  d: "-..",
  e: ".",
  f: "..-.",
  g: "--.",
  h: "....",
  i: "..",
  j: ".---",
  k: "-.-",
  l: ".-..",
  m: "--",
  n: "-.",
  o: "---",
  p: ".--.",
  q: "--.-",
  r: ".-.",
  s: "...",
  t: "-",
  u: "..-",
  v: "...-",
  w: ".--",
  x: "-..-",
  y: "-.--",
  z: "--..",
  "0": "-----",
  "1": ".----",
  "2": "..---",
  "3": "...--",
  "4": "....-",
  "5": ".....",
  "6": "-....",
  "7": "--...",
  "8": "---..",
  "9": "----."
};

export const base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const base58Alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base32Encode(value: string, alphabet = base32Alphabet) {
  const digits: string[] = [];
  let buffer = 0;
  let bits = 0;
  for (const byte of Array.from(new TextEncoder().encode(value))) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      digits.push(alphabet[(buffer >> bits) & 31]);
    }
  }
  if (bits) digits.push(alphabet[(buffer << (5 - bits)) & 31]);
  return digits.join("");
}

export function base32Bytes(value: string) {
  const combined = value.replace(/\s+/g, "").toUpperCase();
  const match = /^([A-Z2-7]*)(=*)$/.exec(combined);
  if (!match) throw new Error("Invalid Base32 characters.");
  const [, text, padding] = match;
  const remainder = text.length % 8;
  if (![0, 2, 4, 5, 7].includes(remainder) || (padding && padding.length !== (8 - remainder) % 8)) {
    throw new Error("Invalid Base32 length or padding.");
  }

  const bytes = new Uint8Array(Math.floor(text.length * 5 / 8));
  let bits = 0;
  let buffer = 0;
  let offset = 0;
  for (const character of text) {
    buffer = (buffer << 5) | base32Alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes[offset++] = buffer >> bits;
      buffer &= (1 << bits) - 1;
    }
  }
  if (buffer) throw new Error("Invalid Base32 trailing bits.");
  return bytes;
}

export function base32Decode(value: string) {
  return new TextDecoder("utf-8", { fatal: true }).decode(base32Bytes(value));
}

export function base58Decode(value: string) {
  if (value.length > 4096) throw new Error("Base58 input must be 4,096 characters or fewer.");
  const text = value.trim();
  if (!text) return "";
  const leadingZeroes = text.match(/^1*/)?.[0].length ?? 0;
  if (leadingZeroes === text.length) return "\0".repeat(leadingZeroes);
  let bytes = [0];
  for (const char of value.trim()) {
    const index = base58Alphabet.indexOf(char);
    if (index < 0) throw new Error("Invalid Base58 input.");
    let carry = index;
    for (let offset = 0; offset < bytes.length; offset += 1) {
      carry += bytes[offset] * 58;
      bytes[offset] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  return "\0".repeat(leadingZeroes) + new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes.reverse()));
}

export function morseEncode(value: string) {
  return value.toLowerCase().split("").map((char) => (char === " " ? "/" : morseWords[char] ?? char)).join(" ");
}

export function morseDecode(value: string) {
  const reverse = Object.fromEntries(Object.entries(morseWords).map(([letter, code]) => [code, letter]));
  return value.trim().split(/\s*\/\s*/).map((word) => word.split(/\s+/).map((part) => {
    if (!part) return "";
    if (!Object.hasOwn(reverse, part)) throw new Error(`Invalid Morse sequence: ${part}. Separate letters with spaces and words with /.`);
    return reverse[part];
  }).join("")).join(" ");
}
