import assert from "node:assert/strict";
import test from "node:test";
import { sortNumbers } from "../lib/text-utility-processors.ts";

test("number sorter compares exact decimal values and preserves equal tokens in input order", () => {
  const input = "9007199254740993 9007199254740992 -1.20001 -1.2 1.20001 1.2 .12e1 12e-1 1.00000000000000000001 1";
  assert.equal(sortNumbers(input), "-1.20001\n-1.2\n1\n1.00000000000000000001\n1.2\n.12e1\n12e-1\n1.20001\n9007199254740992\n9007199254740993");
  assert.equal(sortNumbers("1E+9999 0. -0e200 2e-500 -2e-500"), "-2e-500\n0.\n-0e200\n2e-500\n1E+9999");
  assert.throws(() => sortNumbers("2,NaN"), /Enter numbers/);
});
