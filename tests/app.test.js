// @vitest-environment happy-dom
/**
 * NM-79 Retro Calculator: app tests.
 *
 * The real page in a simulated browser (happy-dom): keys, the keyboard, C and AC, the paper tape,
 * memory, the slide switches, and saving between visits.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, test, vi } from "vitest";

import { STORAGE_KEYS } from "../src/core/storage-keys.js";
import { startApp } from "../src/app.js";

const page = readFileSync("index.html", "utf8");
const body = page.slice(page.indexOf("<body>") + 6, page.indexOf("</body>"));

/** An in-memory stand-in for localStorage, shared across "visits" in one test. */
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

let storage;

/** Loads the page and starts the app, as a new visit would. */
function visit() {
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/g, "");
  startApp(storage);
}

const display = () => document.querySelector("#display").textContent;
const key = (name) => document.querySelector(`[data-key="${name}"]`);
const press = (...names) => names.forEach((name) => key(name).click());
const type = (text) =>
  [...text].forEach((character) =>
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: character, bubbles: true }),
    ),
  );
const tapeResults = () =>
  [...document.querySelectorAll(".tape__result")].map(
    (button) => button.dataset.result,
  );

beforeEach(() => {
  storage = memoryStorage();
  visit();
});

afterEach(() => {
  vi.useRealTimers();
});

test("clicking keys calculates and prints the result on the tape", () => {
  press("1", "2", "*", "3", "=");
  assert.equal(display(), "36");
  assert.deepEqual(tapeResults(), ["36"]);
  assert.equal(
    document.querySelector(".tape__expression").textContent,
    "12 × 3",
  );
});

test("typing on the keyboard works like the keys", () => {
  type("2+3*4");
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
  );
  assert.equal(display(), "14");
});

test("the clear key reads C while typing and AC after", () => {
  press("8", "+", "5");
  assert.equal(key("clear").textContent, "C");
  press("clear");
  assert.equal(display(), "0");
  assert.equal(key("clear").textContent, "AC");
  assert.equal(document.querySelector("[data-expression]").textContent, "8 +");
});

test("a result on the tape can be used again", () => {
  press("9", "*", "9", "=", "clear");
  document.querySelector(".tape__result").click();
  assert.equal(display(), "81");
  press("+", "1", "=");
  assert.equal(display(), "82");
});

test("dividing by zero shows the error on the display and its message", () => {
  press("7", "/", "0", "=");
  assert.equal(display(), "Error");
  assert.equal(
    document.querySelector("[data-expression]").textContent,
    "Cannot divide by zero",
  );
  assert.equal(document.querySelector('[data-flag="error"]').hidden, false);
});

test("memory shows its flag and survives a new visit", () => {
  press("5", "m+");
  assert.equal(document.querySelector('[data-flag="memory"]').hidden, false);
  visit();
  assert.equal(document.querySelector('[data-flag="memory"]').hidden, false);
  press("mr");
  assert.equal(display(), "5");
});

test("the tape is saved and comes back on the next visit", () => {
  press("2", "+", "2", "=");
  visit();
  assert.deepEqual(tapeResults(), ["4"]);
  assert.equal(document.querySelector('[data-tape="copy"]').disabled, false);
});

test("tearing off the tape can be undone", async () => {
  vi.useFakeTimers();
  press("6", "*", "7", "=");
  document.querySelector('[data-tape="tear"]').click();
  await vi.advanceTimersByTimeAsync(600);
  assert.deepEqual(tapeResults(), []);
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEYS.tape)).length, 0);
  document.querySelector("[data-toast] button").click();
  assert.deepEqual(tapeResults(), ["42"]);
});

test("the slide switches change the finish and the sound, and are remembered", () => {
  const finish = document.querySelector('[data-setting="finish"]');
  const before = document.documentElement.dataset.finish;
  finish.click();
  assert.notEqual(document.documentElement.dataset.finish, before);
  document.querySelector('[data-setting="sound"]').click();
  visit();
  assert.equal(
    document.documentElement.dataset.finish,
    before === "cream" ? "graphite" : "cream",
  );
  assert.equal(
    document
      .querySelector('[data-setting="sound"]')
      .getAttribute("aria-checked"),
    "true",
  );
});

test("keys typed while the shortcuts dialog is open do nothing", () => {
  press("4");
  document.querySelector('[data-open="shortcuts"]').click();
  type("9");
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  assert.equal(display(), "4");
});
