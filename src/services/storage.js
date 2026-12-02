/**
 * NM-79 Retro Calculator: saved data.
 *
 * Settings, memory, and the paper tape are kept in localStorage. Every value is checked when it is
 * loaded: anything missing, edited by hand, or from another version falls back to a safe default,
 * and a browser that blocks storage simply starts fresh each visit.
 */

import { STORAGE_KEYS } from "../core/storage-keys.js";

// --- Limits ---
/** The tape keeps the latest 60 calculations, like a roll that is torn off now and then. */
export const TAPE_LIMIT = 60;

const MAX_TEXT = 200;

// --- Reading and writing ---
/** Parsed JSON from `key`, or undefined if it is missing, corrupt, or blocked. */
function read(storage, key) {
  try {
    const raw = storage.getItem(key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Saves a value. A full or blocked storage is ignored: the calculator still works. */
function write(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Saving is a convenience; nothing breaks without it.
  }
}

// --- Settings ---
/**
 * @typedef {{ sound: boolean, finish: "graphite" | "cream" | null }} Settings
 * `finish` is null until the user picks one, so the system color scheme decides.
 */

/**
 * The saved settings, with defaults for anything invalid.
 * @param {Storage} storage
 * @returns {Settings}
 */
export function loadSettings(storage) {
  const saved = read(storage, STORAGE_KEYS.settings);
  const finish = saved?.finish;
  return {
    sound: saved?.sound === true,
    finish: finish === "graphite" || finish === "cream" ? finish : null,
  };
}

/**
 * Saves the settings.
 * @param {Storage} storage
 * @param {Settings} settings
 */
export function saveSettings(storage, settings) {
  write(storage, STORAGE_KEYS.settings, settings);
}

// --- Memory ---
/** The saved memory value, or 0. */
export function loadMemory(storage) {
  const value = read(storage, STORAGE_KEYS.memory);
  return typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) < 1e12
    ? value
    : 0;
}

/** Saves the memory value. */
export function saveMemory(storage, value) {
  write(storage, STORAGE_KEYS.memory, value);
}

// --- Paper tape ---
/**
 * @typedef {{ expression: string, result: string, time: number }} TapeEntry
 */

/**
 * The saved tape, newest first. Entries that are not valid are dropped one by one.
 * @param {Storage} storage
 * @returns {TapeEntry[]}
 */
export function loadTape(storage) {
  const saved = read(storage, STORAGE_KEYS.tape);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter(
      (entry) =>
        typeof entry?.expression === "string" &&
        entry.expression.length <= MAX_TEXT &&
        typeof entry.result === "string" &&
        /^-?\d+(\.\d+)?$/.test(entry.result) &&
        Number.isFinite(entry.time),
    )
    .slice(0, TAPE_LIMIT);
}

/**
 * Saves the tape, trimmed to the latest 60 calculations.
 * @param {Storage} storage
 * @param {TapeEntry[]} tape
 */
export function saveTape(storage, tape) {
  write(storage, STORAGE_KEYS.tape, tape.slice(0, TAPE_LIMIT));
}
