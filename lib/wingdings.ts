import { codePoint } from "dingbat-to-unicode";

const toSymbol = new Map<string, string>();
const fromSymbol = new Map<string, string>();
for (let code = 32; code <= 255; code += 1) {
  const symbol = codePoint("Wingdings", code)?.string;
  if (!symbol) continue;
  const character = String.fromCharCode(code);
  toSymbol.set(character, symbol);
  fromSymbol.set(symbol, character);
  fromSymbol.set(String.fromCharCode(0xf000 + code), character);
}

export function translateWingdings(value: string, mode: string = "encode") {
  if (mode !== "decode") {
    return Array.from(value, (character) => toSymbol.get(character) ?? character).join("");
  }

  let skipPresentation = false;
  return Array.from(value, (character) => {
    if (skipPresentation && (character === "\ufe0e" || character === "\ufe0f")) {
      skipPresentation = false;
      return "";
    }
    const decoded = fromSymbol.get(character);
    skipPresentation = decoded !== undefined;
    return decoded ?? character;
  }).join("");
}
