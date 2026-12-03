import test from "node:test";
import assert from "node:assert/strict";
import { encodingTools } from "../lib/encoding-tools.ts";

const vectors = {
  base64url: ["😿", "8J-Yvw"],
  base32hex: ["foobar", "CPNMUOJ1E8======"],
  "decimal-byte": ["é", "195 169"],
  "octal-byte": ["é", "303 251"],
  "unicode-code-point": ["A🌍", "U+0041 U+1F30D"]
};

test("encoding and decoding use the expected alphabets and preserve Unicode text", () => {
  for (const [format, [plain, encoded]] of Object.entries(vectors)) {
    const encode = encodingTools[format + "-encoder"];
    const decode = encodingTools[format + "-decoder"];
    assert.equal(encode(plain), encoded);
    assert.equal(decode(encoded), plain);
    for (const text of ["", "  01\n", "中文 😀", "\uFEFFheading", "e\u0301", "x\0y"]) {
      assert.equal(decode(encode(text)), text, format);
    }
  }
  assert.equal(encodingTools["base64url-decoder"]("8J-Yvw=="), "😿");
  assert.equal(encodingTools["base32hex-decoder"]("cpnmuoj1e8"), "foobar");
});

test("malformed values are rejected before displaying decoded text", () => {
  const invalid = {
    base64url: ["A", "Zh", "Zg=", "X+//"],
    base32hex: ["XYZ", "01", "CO===", "CPNMU="],
    "decimal-byte": ["256", "-1", "192 255", "1,,2"],
    "octal-byte": ["400", "8", "377 377"],
    "unicode-code-point": ["U+D800", "U+110000", "U+XX"]
  };
  for (const [format, inputs] of Object.entries(invalid)) {
    for (const value of inputs) assert.throws(() => encodingTools[format + "-decoder"](value));
  }
});
