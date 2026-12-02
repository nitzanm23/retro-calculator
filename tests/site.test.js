/**
 * NM-79 Retro Calculator: site tests.
 *
 * Static checks with no browser: every element the scripts look for exists, ARIA references
 * resolve, every engine key has a button, local files and README links exist, and the page text
 * uses plain hyphens.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "vitest";

import { STORAGE_KEYS } from "../src/core/storage-keys.js";

const html = readFileSync("index.html", "utf8");
const readme = readFileSync("README.md", "utf8");
const scripts = readdirSync("src", { recursive: true })
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFileSync(`src/${file}`, "utf8"))
  .join("\n");

/** Every match of a regular expression's first group. */
const all = (text, pattern) =>
  [...text.matchAll(pattern)].map((match) => match[1]);

test("every id and data hook the scripts use is in the page", () => {
  for (const id of all(scripts, /querySelector\("#([\w-]+)"\)/g))
    assert.match(html, new RegExp(`id="${id}"`), `#${id}`);
  for (const hook of all(
    scripts,
    /querySelector(?:All)?\('?"?\[(data-[\w-]+)/g,
  ))
    assert.ok(html.includes(hook), hook);
});

test("ARIA references point to elements that exist", () => {
  for (const id of all(
    html,
    /aria-(?:labelledby|describedby|controls)="([\w-]+)"/g,
  ))
    assert.match(html, new RegExp(`id="${id}"`), id);
});

test("every calculator key has a button", () => {
  const keys = [
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    ".",
    "+",
    "-",
    "*",
    "/",
  ];
  keys.push("=", "%", "neg", "back", "clear", "mc", "mr", "m+", "m-");
  for (const key of keys) assert.ok(html.includes(`data-key="${key}"`), key);
});

test("buttons have a type and images have alternative text", () => {
  for (const button of html.match(/<button\b[^>]*>/g))
    assert.match(button, /type="button"/);
  for (const image of html.match(/<img\b[^>]*>/g))
    assert.match(image, /\balt="/);
});

test("the early theme script reads the same settings key as the app", () => {
  assert.ok(html.includes(`"${STORAGE_KEYS.settings}"`));
});

test("local files in the page and the README exist", () => {
  for (const path of all(html, /(?:href|src)="\/([^"#]+)"/g)) {
    const file = existsSync(`public/${path}`) ? `public/${path}` : path;
    assert.ok(existsSync(file), path);
  }
  for (const path of all(readme, /\]\((?:\.\/)?((?!http|#|mailto)[^)\s]+)\)/g))
    assert.ok(existsSync(path), path);
  for (const path of all(readme, /src="\.\/([^"]+)"/g))
    assert.ok(existsSync(path), path);
});

test("the page and the README use plain hyphens, never en or em dashes", () => {
  for (const [name, text] of [
    ["index.html", html],
    ["README.md", readme],
    ["src", scripts],
  ])
    assert.doesNotMatch(text, /[–—]/, name);
});
