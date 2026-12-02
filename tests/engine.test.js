/**
 * NM-79 Retro Calculator: engine tests.
 *
 * Typing, precedence, repeated equals, percent, sign, memory, C and AC, rounding, limits, and
 * errors, all through the same key presses the buttons and keyboard send.
 */

import assert from "node:assert/strict";
import { test } from "vitest";

import {
  MAX_DIGITS,
  clearLabel,
  createState,
  evaluate,
  groupDigits,
  press,
  round,
  toEntry,
  useNumber,
} from "../src/core/engine.js";

/** Presses keys separated by spaces ("1 2 + 3 =") and returns the last state and the tape. */
function run(keys, state = createState()) {
  const tape = [];
  for (const key of keys.split(" ").filter(Boolean)) {
    const next = press(state, key);
    state = next.state;
    if (next.printed) tape.push(next.printed);
  }
  return { state, tape, display: state.error ? "Error" : state.entry };
}

test("typing builds a number without leading zeros", () => {
  assert.equal(run("0 0 7").display, "7");
  assert.equal(run("1 2 . 5").display, "12.5");
  assert.equal(run(". 5").display, "0.5");
  assert.equal(run("1 . . 2").display, "1.2");
});

test("the display stops at 12 digits", () => {
  const { display } = run("1 2 3 4 5 6 7 8 9 0 1 2 3 4");
  assert.equal(display, "123456789012");
  assert.equal(MAX_DIGITS, 12);
});

test("multiplication and division come before addition and subtraction", () => {
  assert.equal(run("2 + 3 * 4 =").display, "14");
  assert.equal(run("1 0 - 6 / 3 =").display, "8");
  assert.equal(run("2 * 3 + 4 * 5 =").display, "26");
});

test("a second operator replaces the first", () => {
  const { state, display } = run("9 + * 2 =");
  assert.equal(display, "18");
  assert.equal(state.expression, "9 × 2 =");
});

test("decimals are exact to 12 digits, the leading zero included", () => {
  assert.equal(run(". 1 + . 2 =").display, "0.3");
  assert.equal(run("1 / 3 =").display, "0.33333333333");
  assert.equal(run("1 / 3 * 3 =").display, "1");
  assert.equal(run("2 / 3 =").display, "0.66666666667");
});

test("each result is printed on the tape with its expression", () => {
  const { tape } = run("1 2 0 0 * 3 = 5 + 5 =");
  assert.deepEqual(tape, [
    { expression: "1,200 × 3", result: "3600" },
    { expression: "5 + 5", result: "10" },
  ]);
});

test("a repeated equals applies the last operation again", () => {
  const { display, tape } = run("2 + 3 = = =");
  assert.equal(display, "11");
  assert.deepEqual(
    tape.map((line) => line.expression),
    ["2 + 3", "5 + 3", "8 + 3"],
  );
});

test("equals right after an operator reuses the number on the display", () => {
  assert.equal(run("2 + =").display, "4");
  assert.equal(run("5 * =").display, "25");
});

test("an operator after a result continues from it, a digit starts over", () => {
  assert.equal(run("2 + 3 = * 4 =").display, "20");
  const { state, display } = run("2 + 3 = 7");
  assert.equal(display, "7");
  assert.deepEqual(state.tokens, []);
});

test("percent adds or subtracts a share of the first number", () => {
  assert.equal(run("2 0 0 + 1 0 % =").display, "220");
  assert.equal(run("8 0 - 2 5 % =").display, "60");
  assert.equal(run("2 0 0 * 1 0 % =").display, "20");
  assert.equal(run("5 0 %").display, "0.5");
});

test("the tape shows a percent as it was typed", () => {
  assert.deepEqual(run("2 5 0 + 1 0 % =").tape, [
    { expression: "250 + 10%", result: "275" },
  ]);
  assert.deepEqual(run("2 0 0 * 1 5 % =").tape, [
    { expression: "200 × 15%", result: "30" },
  ]);
  // Changing the number after % drops the label
  assert.equal(run("2 0 0 + 1 0 % neg =").tape[0].expression, "200 + -20");
});

test("a digit after percent starts a new number", () => {
  assert.equal(run("5 0 % 7").display, "7");
});

test("plus-minus switches the sign, and works before typing", () => {
  assert.equal(run("5 neg").display, "-5");
  assert.equal(run("5 neg neg").display, "5");
  assert.equal(run("3 * neg 2 =").display, "-6");
  assert.equal(run("2 + 3 = neg").display, "-5");
});

test("backspace edits the number being typed, but not a result", () => {
  assert.equal(run("1 2 3 back").display, "12");
  assert.equal(run("7 back").display, "0");
  assert.equal(run("5 neg back").display, "0");
  assert.equal(run("2 + 3 = back").display, "5");
});

test("C clears the entry, then AC clears the calculation", () => {
  const typed = run("8 + 5");
  assert.equal(clearLabel(typed.state), "C");
  const cleared = run("clear", typed.state);
  assert.equal(cleared.display, "0");
  assert.deepEqual(cleared.state.tokens, [8, "+"]);
  assert.equal(clearLabel(cleared.state), "AC");
  assert.deepEqual(run("clear", cleared.state).state.tokens, []);
  assert.equal(run("3 =", cleared.state).display, "11");
});

test("dividing by zero shows an error until the next number or AC", () => {
  const { state, display } = run("7 / 0 =");
  assert.equal(display, "Error");
  assert.equal(state.error, "divide");
  assert.equal(run("+ =", state).display, "Error");
  assert.equal(run("4", state).display, "4");
  assert.equal(run("clear", state).display, "0");
});

test("results too large for the display overflow", () => {
  const { state } = run("9 9 9 9 9 9 9 9 9 9 9 9 * 1 0 =");
  assert.equal(state.error, "overflow");
  assert.deepEqual(evaluate([1e11, "*", 5]), { value: 5e11 });
  assert.deepEqual(evaluate([1e11, "*", 50]), { error: "overflow" });
});

test("memory adds, subtracts, recalls, and survives AC", () => {
  let { state } = run("1 0 m+ 4 m- clear clear");
  assert.equal(state.memory, 6);
  ({ state } = run("mr * 2 =", state));
  assert.equal(state.entry, "12");
  ({ state } = run("mc", state));
  assert.equal(state.memory, 0);
});

test("memory adds the current result", () => {
  const { state } = run("2 + 3 = m+ m+");
  assert.equal(state.memory, 10);
  assert.equal(run("7", state).display, "7");
});

test("results never show as negative zero or with an exponent", () => {
  assert.equal(run("2 - 2 =").display, "0");
  assert.equal(toEntry(-0), "0");
  assert.equal(toEntry(1e-7), "0.0000001");
  assert.equal(toEntry(123456789012), "123456789012");
  assert.equal(round(0.1 + 0.7), 0.8);
});

test("numbers are grouped for the expression and the tape", () => {
  assert.equal(groupDigits("1234567.125"), "1,234,567.125");
  assert.equal(groupDigits("-1000"), "-1,000");
  assert.equal(groupDigits("999"), "999");
});

test("unknown keys change nothing", () => {
  const state = createState();
  assert.equal(press(state, "x").state, state);
});

test("a number from the tape or a paste replaces the display", () => {
  const { state } = run("4 + 1");
  const used = useNumber(state, 3600);
  assert.equal(used.entry, "3600");
  assert.equal(run("=", used).display, "3604");
  assert.equal(run("2 =", useNumber(createState(), 5)).display, "2");
  assert.equal(useNumber(state, 1e13), state);
});
