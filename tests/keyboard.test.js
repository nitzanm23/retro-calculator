/**
 * NM-79 Retro Calculator: keyboard tests.
 *
 * The keyboard map and pasted numbers.
 */

import assert from "node:assert/strict";
import { test } from "vitest";

import { keyFor, parsePastedNumber } from "../src/ui/keyboard.js";

test("keys on the keyboard map to calculator keys", () => {
  const cases = {
    7: "7",
    ".": ".",
    ",": ".",
    "*": "*",
    x: "*",
    Enter: "=",
    "=": "=",
    "%": "%",
    F9: "neg",
    Backspace: "back",
    Delete: "clear",
    Escape: "ac",
    m: "m+",
    M: "m-",
    r: "mr",
    R: "mc",
  };
  for (const [key, expected] of Object.entries(cases))
    assert.equal(keyFor({ key }), expected, key);
});

test("other keys and browser shortcuts are ignored", () => {
  assert.equal(keyFor({ key: "a" }), null);
  assert.equal(keyFor({ key: "Tab" }), null);
  assert.equal(keyFor({ key: "c", ctrlKey: true }), null);
  assert.equal(keyFor({ key: "r", metaKey: true }), null);
  assert.equal(keyFor({ key: "7", altKey: true }), null);
});

test("pasted numbers may have separators and spaces", () => {
  assert.equal(parsePastedNumber("1,234.50"), 1234.5);
  assert.equal(parsePastedNumber("  -42 "), -42);
  assert.equal(parsePastedNumber("−8"), -8);
  assert.equal(parsePastedNumber(".5"), 0.5);
});

test("pasted text that is not a number is rejected", () => {
  for (const text of ["", "abc", "1e9", "2+2", "1.2.3", "--4", "Infinity"])
    assert.equal(parsePastedNumber(text), null, text);
});
