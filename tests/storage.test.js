/**
 * NM-79 Retro Calculator: storage tests.
 *
 * Defaults, saving and loading, tampered data, the tape limit, a blocked storage, and the storage
 * key convention.
 */

import assert from "node:assert/strict";
import { test } from "vitest";

import { STORAGE_KEYS } from "../src/core/storage-keys.js";
import {
  TAPE_LIMIT,
  loadMemory,
  loadSettings,
  loadTape,
  saveMemory,
  saveSettings,
  saveTape,
} from "../src/services/storage.js";

/** An in-memory stand-in for localStorage. */
function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

/** A storage that throws, as Safari does in some private modes. */
const blocked = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
};

const entry = (result, time = 1) => ({ expression: "2 + 2", result, time });

test("an empty browser starts with the defaults", () => {
  const storage = memoryStorage();
  assert.deepEqual(loadSettings(storage), { sound: false, finish: null });
  assert.equal(loadMemory(storage), 0);
  assert.deepEqual(loadTape(storage), []);
});

test("settings, memory, and the tape survive a reload", () => {
  const storage = memoryStorage();
  saveSettings(storage, { sound: true, finish: "cream" });
  saveMemory(storage, 42.5);
  saveTape(storage, [entry("4")]);
  assert.deepEqual(loadSettings(storage), { sound: true, finish: "cream" });
  assert.equal(loadMemory(storage), 42.5);
  assert.deepEqual(loadTape(storage), [entry("4")]);
});

test("tampered or corrupt data falls back to safe values", () => {
  const storage = memoryStorage({
    [STORAGE_KEYS.settings]: JSON.stringify({ sound: "yes", finish: "neon" }),
    [STORAGE_KEYS.memory]: JSON.stringify(1e20),
    [STORAGE_KEYS.tape]: JSON.stringify([
      entry("4"),
      entry("<img src=x>"),
      { expression: 5, result: "5", time: 1 },
      entry("7", "soon"),
      null,
    ]),
  });
  assert.deepEqual(loadSettings(storage), { sound: false, finish: null });
  assert.equal(loadMemory(storage), 0);
  assert.deepEqual(loadTape(storage), [entry("4")]);
  assert.deepEqual(
    loadTape(memoryStorage({ [STORAGE_KEYS.tape]: "{not json" })),
    [],
  );
});

test("the tape keeps only the latest calculations", () => {
  const storage = memoryStorage();
  const long = Array.from({ length: TAPE_LIMIT + 5 }, (_, index) =>
    entry(String(index), index),
  );
  saveTape(storage, long);
  const tape = loadTape(storage);
  assert.equal(tape.length, TAPE_LIMIT);
  assert.equal(tape[0].result, "0");
});

test("a blocked storage never breaks the calculator", () => {
  assert.doesNotThrow(() =>
    saveSettings(blocked, { sound: true, finish: null }),
  );
  assert.doesNotThrow(() => saveTape(blocked, [entry("1")]));
  assert.deepEqual(loadSettings(blocked), { sound: false, finish: null });
  assert.equal(loadMemory(blocked), 0);
  assert.deepEqual(loadTape(blocked), []);
});

test("storage keys follow the name:key:version convention", () => {
  const keys = Object.values(STORAGE_KEYS);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) assert.match(key, /^retro-calculator:[a-z]+:v1$/);
});
