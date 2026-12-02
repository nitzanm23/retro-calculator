/**
 * NM-79 Retro Calculator: keyboard map.
 *
 * Turns a key on the computer keyboard into a calculator key, so the engine sees the same input
 * from a click, a tap, or a key press.
 */

const DIRECT = {
  ".": ".",
  ",": ".",
  "+": "+",
  "-": "-",
  "*": "*",
  x: "*",
  X: "*",
  "/": "/",
  "=": "=",
  Enter: "=",
  "%": "%",
  F9: "neg",
  n: "neg",
  N: "neg",
  Backspace: "back",
  Delete: "clear",
  Escape: "ac",
  m: "m+",
  M: "m-",
  r: "mr",
  R: "mc",
};

/**
 * The calculator key for a keyboard event, or null. Shortcuts with Ctrl, Cmd, or Alt are left to
 * the browser (copy and paste are handled separately).
 * @param {{ key: string, ctrlKey?: boolean, metaKey?: boolean, altKey?: boolean }} event
 * @returns {string | null}
 */
export function keyFor(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (/^[0-9]$/.test(event.key)) return event.key;
  return DIRECT[event.key] ?? null;
}

/**
 * A pasted text as a number: "1,234.50" and " -42 " work, anything else gives null.
 * @param {string} text
 * @returns {number | null}
 */
export function parsePastedNumber(text) {
  const cleaned = String(text).trim().replace(/[,\s]/g, "").replace(/^−/, "-");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}
