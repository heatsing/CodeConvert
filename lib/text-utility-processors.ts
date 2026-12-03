import { assertToolOutput, removeCharacters, replaceLiteralText, reverseText } from "./tool-processors.ts";

const unicodeWords = new RegExp(String.raw`[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*`, "gu");
const splitLines = (value: string) => value.split(/\r?\n/);
const numberToken = /^([-+]?)(\d+(?:\.\d*)?|\.\d+)(?:e([-+]?\d+))?$/i;
const discardHtmlTags = [{ selector: "script", format: "skip" }, { selector: "style", format: "skip" }];

export const symbolGroups = {
  "Arrows": "← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇒ ⇔ ➜",
  "Check marks": "✓ ✔ ✗ ✘ ☑ ☐ ★ ☆ ◆ ◇",
  "Math": "× ÷ ± ≠ ≈ ≤ ≥ ∞ √ ∑ π ∆",
  "Punctuation": "• · … — – « » “ ” ‘ ’ § ¶",
  "Currency": "$ € £ ¥ ₹ ₩ ₿ ₽",
  "Other": "© ® ™ ° ♥ ♡ ♪ ♫ ☀ ☁"
};

function splitBlocks(value: string) {
  const lines = splitLines(value);
  const separator = lines.indexOf("---");
  if (separator < 0) throw new Error("Put --- on a line by itself between the two inputs.");
  return [lines.slice(0, separator), lines.slice(separator + 1)] as const;
}

export function compareLists(value: string) {
  const [left, right] = splitBlocks(value).map((list) => Array.from(new Set(list.map((item) => item.trim()).filter(Boolean))));
  const leftItems = new Set(left);
  const rightItems = new Set(right);
  const list = (label: string, items: string[]) => `${label} (${items.length})\n${items.join("\n")}`.trimEnd();
  return [
    list("In both lists", left.filter((item) => rightItems.has(item))),
    list("Only in list 1", left.filter((item) => !rightItems.has(item))),
    list("Only in list 2", right.filter((item) => !leftItems.has(item)))
  ].join("\n\n");
}

export async function compareText(value: string) {
  const [left, right] = splitBlocks(value);
  if (left.join("\n") === right.join("\n")) return "The texts are identical.";
  const { diffLines } = await import("diff");
  const changes = diffLines(left.join("\n"), right.join("\n"), { timeout: 1500, ignoreNewlineAtEof: true });
  if (!changes) throw new Error("The comparison took too long. Try shorter text.");
  return changes.flatMap(({ value: block, added, removed }) =>
    block.replace(/\n$/, "").split("\n").map((line) => `${added ? "+" : removed ? "-" : " "} ${line}`)
  ).join("\n");
}

export function extractEmails(value: string) {
  const candidates = value.match(/[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9.-]{1,253}/g) ?? [];
  const emails = candidates.map((candidate) => candidate.replace(/\.+$/, "")).filter((candidate) => {
    const [local, domain] = candidate.split("@");
    const labels = domain.split(".");
    return !local.startsWith(".") && !local.endsWith(".") && !local.includes("..") &&
      labels.length > 1 && /^[a-z]{2,63}$/i.test(labels[labels.length - 1]) &&
      labels.every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label));
  });
  return Array.from(new Set(emails)).join("\n") || "No email addresses found.";
}

export function duplicateWords(value: string) {
  const counts = new Map<string, number>();
  for (const word of value.toLowerCase().match(unicodeWords) ?? []) counts.set(word, (counts.get(word) ?? 0) + 1);
  const duplicates = Array.from(counts).filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]);
  return duplicates.length ? duplicates.map(([word, count]) => `${word}: ${count}`).join("\n") : "No duplicate words found.";
}

export function sortNumbers(value: string) {
  const tokens = value.trim().split(/[\s,;]+/).filter(Boolean);
  const numbers = tokens.map((token) => {
    const match = numberToken.exec(token);
    if (!match) throw new Error("Enter numbers separated by whitespace, commas, or semicolons.");
    const [, prefix, mantissa, exponent = "0"] = match;
    const [whole, fraction = ""] = mantissa.split(".");
    const digits = (whole + fraction).replace(/^0+/, "");
    // Compare the leading digit's position before comparing the significant digits.
    // This avoids rounding large integers or expanding a scientific exponent into zeros.
    const magnitude = BigInt(exponent) + BigInt(digits.length - fraction.length);
    return { token, sign: digits ? (prefix === "-" ? -1 : 1) : 0, magnitude, digits: digits.replace(/0+$/, "") };
  });
  return numbers.sort((left, right) => {
    if (left.sign !== right.sign) return left.sign - right.sign;
    if (!left.sign) return 0;
    if (left.magnitude !== right.magnitude) return left.magnitude < right.magnitude ? -left.sign : left.sign;
    if (left.digits === right.digits) return 0;
    return left.digits < right.digits ? -left.sign : left.sign;
  }).map(({ token }) => token).join("\n");
}

export async function plainText(value: string) {
  if (!/<\/?[a-z][\w:-]*(?:\s|\/?>)/i.test(value)) return value;
  const { convert } = await import("html-to-text");
  return convert(value, { wordwrap: false, selectors: discardHtmlTags });
}

export function apaWebCitation(value: string) {
  const [author, date, title, site, link] = splitLines(value).map((line) => line.trim());
  if (!title || !link) throw new Error("Enter author, date, page title, site name, and URL on separate lines. Leave unknown author or date blank.");
  const url = new URL(link);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Enter an HTTP or HTTPS source URL.");
  const name = author ? `${author.replace(/\.$/, "")}. ` : "";
  const page = `*${title.replace(/\*/g, "\\*")}*.`;
  const year = `(${date || "n.d."}).`;
  const source = site && site.toLowerCase() !== author?.toLowerCase() ? ` ${site.replace(/\.$/, "")}.` : "";
  return author ? `${name}${year} ${page}${source} ${url.href}` : `${page} ${year}${source} ${url.href}`;
}

export async function numberToWords(value: string) {
  const text = value.trim().replace(/^−/, "-");
  if (!/^-?\d+(?:\.\d+)?$/.test(text) || text.length > 80) throw new Error("Enter a whole number or decimal using digits and a period.");
  const { default: converter } = await import("number-to-words");
  const negative = text.startsWith("-");
  const [whole, decimal] = (negative ? text.slice(1) : text).split(".");
  if (!Number.isSafeInteger(Number(whole))) throw new Error("The whole number is outside the safe range.");
  const fraction = decimal ? ` point ${Array.from(decimal, (digit) => converter.toWords(Number(digit))).join(" ")}` : "";
  return `${negative ? "minus " : ""}${converter.toWords(Number(whole))}${fraction}`;
}

const filler = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur."
];

function countInRange(value: string, max: number) {
  const text = value.trim();
  if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > max) throw new Error(`Enter a whole number from 1 to ${max}.`);
  return Number(text);
}

export function loremIpsum(value: string) {
  return Array.from({ length: countInRange(value, 20) }, (_, index) => filler[index % filler.length]).join("\n\n");
}

export function invisibleText(value: string) {
  return "\u200b".repeat(countInRange(value, 1000));
}

export async function asciiArt(value: string) {
  if (!value.trim() || value.length > 80 || /[^\x20-\x7e\n]/.test(value)) {
    throw new Error("Enter up to 80 printable ASCII characters.");
  }
  const [{ default: figlet }, { default: standard }] = await Promise.all([import("figlet"), import("figlet/fonts/Standard")]);
  figlet.parseFont("Standard", standard);
  return figlet.textSync(value, { font: "Standard", whitespaceBreak: true });
}

// Decorative single-letter substitution. No claims about ancient Egyptian pronunciation.
const glyphs = Array.from("𓄿𓃀𓎡𓂧𓇋𓆑𓎼𓉔𓇋𓆓𓎡𓃭𓅓𓈖𓅱𓊪𓈎𓂋𓋴𓏏𓅱𓆑𓅱𓎡𓇌𓊃");

export function hieroglyphicText(value: string) {
  if (!/[a-z]/i.test(value)) throw new Error("Enter at least one English letter (A–Z).");
  return value.replace(/[a-z]/gi, (letter) => glyphs[letter.toLowerCase().charCodeAt(0) - 97]);
}

const shakespearePhrases: Record<string, string> = {
  "how are you": "how dost thou fare", "thank you": "i thank thee", "good morning": "good morrow",
  "you are": "thou art", "you have": "thou hast", "you do": "thou dost", "where are you": "where art thou",
  "your": "thy", "yours": "thine", "yourself": "thyself", "hello": "hail", "perhaps": "perchance",
  "before": "ere", "soon": "anon", "here": "hither", "there": "thither", "yes": "ay", "please": "prithee"
};
const phrasePattern = new RegExp(`\\b(?:${Object.keys(shakespearePhrases).sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");

export function shakespeareText(value: string) {
  return value.replace(phrasePattern, (phrase) => {
    const replacement = shakespearePhrases[phrase.toLowerCase()]!;
    if (phrase === phrase.toUpperCase()) return replacement.toUpperCase();
    return /^[A-Z]/.test(phrase) ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
  });
}

const romanNumerals = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]] as const;

function roman(value: number) {
  let result = "";
  for (const [amount, digits] of romanNumerals) {
    result += digits.repeat(Math.floor(value / amount));
    value %= amount;
  }
  return result;
}

export function romanDate(value: string) {
  const text = value.trim();
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (date) {
    const [year, month, day] = date.slice(1).map(Number);
    const monthLength = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year < 1 || year > 3999 || month < 1 || month > 12 || day < 1 || day > monthLength[month - 1]) throw new Error("Enter a valid date with a year between 1 and 3999.");
    return [year, month, day].map(roman).join("-");
  }
  if (!/^\d{1,4}$/.test(text)) throw new Error("Enter a year or a date in YYYY-MM-DD format.");
  return roman(countInRange(text, 3999));
}

const natoAlphabet = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split(" ");

export function natoSpelling(value: string) {
  return Array.from(value.trim()).flatMap((char) => {
    const upper = char.toUpperCase();
    return char.length === 1 && /^[A-Z]$/.test(upper) ? [natoAlphabet[upper.charCodeAt(0) - 65]] : /\s/.test(char) ? [] : [char];
  }).join(" ");
}

export function pigLatin(value: string) {
  return value.replace(/[A-Za-z]+/g, (word) => {
    const lower = word.toLowerCase();
    const consonants = lower.match(/^[^aeiou]+/)?.[0] ?? "";
    const translated = consonants ? `${lower.slice(consonants.length)}${consonants}ay` : `${lower}way`;
    if (word === word.toUpperCase()) return translated.toUpperCase();
    return /^[A-Z]/.test(word) ? translated[0].toUpperCase() + translated.slice(1) : translated;
  });
}

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

export function sentenceCount(value: string) {
  const count = Array.from(sentences.segment(value)).filter(({ segment }) => segment.trim()).length;
  return `Sentences: ${count}`;
}

export function sentenceCase(value: string) {
  const letter = new RegExp(String.raw`\p{L}`, "u");
  return Array.from(sentences.segment(value), ({ segment }) => segment.toLowerCase().replace(letter, (char) => char.toUpperCase())).join("");
}

export function repeatText(value: string) {
  const [countLine, ...lines] = splitLines(value);
  const repetitions = countInRange(countLine, 100);
  const text = lines.join("\n");
  if ((text.length + 1) * repetitions > 500_000) throw new Error("Repeated output is too large. Reduce the count or input.");
  return assertToolOutput(Array.from({ length: repetitions }, () => text).join("\n"));
}

export const textUtilityProcessors: Record<string, (value: string) => string | Promise<string>> = {
  "apa-citation-generator": apaWebCitation,
  "ascii-art-generator": asciiArt,
  "character-remover": (value) => {
    const [characters, ...text] = splitLines(value);
    return removeCharacters(text.join("\n"), characters);
  },
  "compare-two-lists": compareLists,
  "duplicate-line-remover": (value) => Array.from(new Set(splitLines(value))).join("\n"),
  "duplicate-word-finder": duplicateWords,
  "em-dash-remover": (value) => value.replace(/\u2014/g, "-"),
  "email-extractor": extractEmails,
  "find-and-replace-text": (value) => {
    const [find, replace = "", ...text] = splitLines(value);
    return replaceLiteralText(text.join("\n"), find, replace);
  },
  "hieroglyphics-translator": hieroglyphicText,
  "invisible-text-generator": invisibleText,
  "lorem-ipsum-generator": loremIpsum,
  "nato-phonetic-alphabet-translator": natoSpelling,
  "number-sorter": sortNumbers,
  "number-to-words-converter": numberToWords,
  "online-sentence-counter": sentenceCount,
  "phonetic-spelling-tool": natoSpelling,
  "pig-latin-translator": pigLatin,
  "plain-text-converter": plainText,
  "remove-line-breaks": (value) => splitLines(value).map((line) => line.trim()).filter(Boolean).join(" "),
  "remove-text-formatting": plainText,
  "remove-underscores": (value) => value.replace(/_/g, " "),
  "repeat-text-generator": repeatText,
  "reverse-text-generator": reverseText,
  "roman-numeral-dates": romanDate,
  "sentence-case-converter": sentenceCase,
  "shakespeare-translator": shakespeareText,
  "sort-words-alphabetically": (value) => value.split(/\s+/).filter(Boolean).sort(new Intl.Collator("en").compare).join("\n"),
  "text-compare": compareText
};
