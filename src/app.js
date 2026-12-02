/**
 * NM-79 Retro Calculator: app.
 *
 * Connects the engine to the page: keys, the keyboard, copy and paste, the paper tape, memory, the
 * slide switches, the shortcuts dialog, and the status messages. The engine decides what a key
 * does; this file only feeds it input and shows the result.
 */

import { createState, groupDigits, press, useNumber } from "./core/engine.js";
import {
  TAPE_LIMIT,
  loadMemory,
  loadSettings,
  loadTape,
  saveMemory,
  saveSettings,
  saveTape,
} from "./services/storage.js";
import { createDisplay, displayText, errorMessage } from "./ui/display.js";
import { keyFor, parsePastedNumber } from "./ui/keyboard.js";
import { playClick, playPrint } from "./ui/sound.js";
import { createTape, tapeText } from "./ui/tape.js";

/**
 * Starts the calculator on the page.
 * @param {Storage} storage where settings, memory, and the tape are saved
 */
export function startApp(storage) {
  // --- State ---
  const settings = loadSettings(storage);
  let state = createState(loadMemory(storage));
  let tape = loadTape(storage);

  const device = document.querySelector(".device");
  const keypad = device.querySelector(".keypad");
  const announcer = document.querySelector("[data-announce]");
  const toast = document.querySelector("[data-toast]");
  const display = createDisplay(device);
  const tapeView = createTape(document.querySelector(".tape"), {
    onUse(result) {
      state = useNumber(state, Number(result));
      display.render(state);
      announce(`${groupDigits(result)} is on the display`);
    },
  });

  // --- Messages ---
  let toastTimer;

  /** Tells screen readers about a result, an error, or a memory change. */
  function announce(message) {
    announcer.textContent = "";
    // A new text node is announced even when the message repeats
    requestAnimationFrame(() => (announcer.textContent = message));
  }

  /**
   * Shows a short message at the bottom of the screen, optionally with one action button.
   * @param {string} message
   * @param {{ label: string, run: () => void }} [action]
   */
  function showToast(message, action) {
    clearTimeout(toastTimer);
    toast.replaceChildren(message);
    if (action) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = action.label;
      button.addEventListener("click", action.run);
      toast.append(button);
    }
    toast.classList.add("is-visible");
    if (!action)
      toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  // --- Key presses ---
  /** Sends one key to the engine and updates the display, the tape, and saved memory. */
  function handle(key) {
    const before = state;
    const next = press(state, key);
    state = next.state;
    display.render(state, { blink: key === "=" && !state.error });

    if (next.printed) {
      const entry = { ...next.printed, time: Date.now() };
      tape = [entry, ...tape].slice(0, TAPE_LIMIT);
      saveTape(storage, tape);
      tapeView.print(entry, tape.length);
      if (settings.sound) setTimeout(playPrint, 60);
      announce(`Result ${groupDigits(entry.result)}`);
    }
    if (state.error && !before.error)
      announce(`Error: ${errorMessage(state.error)}`);
    if (state.memory !== before.memory) {
      saveMemory(storage, state.memory);
      announce(`Memory ${groupDigits(String(state.memory))}`);
    }
  }

  /** The key's press effect, sound, and a short vibration on phones. */
  function feedback(button, { touch = false } = {}) {
    button.classList.add("is-pressed");
    setTimeout(() => button.classList.remove("is-pressed"), 110);
    if (settings.sound)
      playClick({ heavy: button.matches(".key--equals, .key--clear") });
    if (touch) navigator.vibrate?.(8);
  }

  // Keys keep the focus where it was on a mouse or touch press, so Enter still means "="
  keypad.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-key]");
    if (!button) return;
    event.preventDefault();
    feedback(button, { touch: event.pointerType === "touch" });
  });

  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("[data-key]");
    if (!button) return;
    // A keyboard activation (Enter or Space on a focused key) gets its feedback here
    if (event.detail === 0) feedback(button);
    handle(button.dataset.key);
  });

  // --- Keyboard ---
  document.addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return;
    // Enter and Space on a focused button or link keep their normal meaning
    const control = event.target.closest?.(
      "button, a, input, textarea, select",
    );
    if (control && (event.key === "Enter" || event.key === " ")) return;
    const key = keyFor(event);
    if (!key) return;
    event.preventDefault();
    // Typing means the keypad is used from the keyboard: release a focused key, so the next
    // Enter means "=" rather than pressing that key again
    if (event.target.closest?.(".keypad")) event.target.blur();
    const button = keypad.querySelector(
      `[data-key="${CSS.escape(key === "ac" ? "clear" : key)}"]`,
    );
    if (button && !event.repeat) feedback(button);
    handle(key);
  });

  // --- Copy and paste ---
  document.addEventListener("copy", (event) => {
    // Selected text on the page is copied as usual
    if (String(getSelection())) return;
    if (state.error) return;
    const value = displayText(state);
    event.clipboardData.setData("text/plain", value);
    event.preventDefault();
    showToast(`Copied ${groupDigits(value)}`);
  });

  document.addEventListener("paste", (event) => {
    if (event.target.closest?.("input, textarea")) return;
    const value = parsePastedNumber(event.clipboardData.getData("text/plain"));
    event.preventDefault();
    const next = value === null ? state : useNumber(state, value);
    if (next === state) {
      showToast("Paste a number with up to 12 digits");
      return;
    }
    state = next;
    display.render(state, { blink: true });
    announce(`${groupDigits(displayText(state))} pasted`);
  });

  // --- Paper tape ---
  document
    .querySelector('[data-tape="copy"]')
    .addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(tapeText(tape));
        showToast("Tape copied");
      } catch {
        showToast("Copying is blocked in this browser");
      }
    });

  document
    .querySelector('[data-tape="tear"]')
    .addEventListener("click", async () => {
      const torn = tape;
      tape = [];
      saveTape(storage, tape);
      await tapeView.tear();
      showToast("Tape torn off", {
        label: "Undo",
        run() {
          tape = torn;
          saveTape(storage, tape);
          tapeView.render(tape);
          toast.classList.remove("is-visible");
        },
      });
      toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 5000);
    });

  // --- Slide switches ---
  const system = matchMedia("(prefers-color-scheme: light)");
  const soundSwitch = device.querySelector('[data-setting="sound"]');
  const finishSwitch = device.querySelector('[data-setting="finish"]');

  /** Shows a switch's position and its On or Off text. */
  function setSwitch(button, on) {
    button.setAttribute("aria-checked", String(on));
    button.querySelector("[data-state-text]").textContent = on ? "On" : "Off";
  }

  /** The finish in use: the saved choice, or the system scheme. */
  function finish() {
    return settings.finish ?? (system.matches ? "cream" : "graphite");
  }

  function applyFinish() {
    const current = finish();
    document.documentElement.dataset.finish = current;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor)
      themeColor.content = current === "cream" ? "#e9e3d6" : "#1a1b1e";
    setSwitch(finishSwitch, current === "cream");
  }

  soundSwitch.addEventListener("click", () => {
    settings.sound = !settings.sound;
    saveSettings(storage, settings);
    setSwitch(soundSwitch, settings.sound);
    if (settings.sound) playClick();
  });

  finishSwitch.addEventListener("click", () => {
    settings.finish = finish() === "cream" ? "graphite" : "cream";
    saveSettings(storage, settings);
    applyFinish();
  });

  // Follows the system scheme live until a finish is chosen
  system.addEventListener("change", () => {
    if (!settings.finish) applyFinish();
  });

  // --- Shortcuts dialog ---
  const dialog = document.querySelector("#shortcuts");
  document
    .querySelector('[data-open="shortcuts"]')
    .addEventListener("click", () => dialog.showModal());
  dialog
    .querySelector("[data-close]")
    .addEventListener("click", () => dialog.close());
  // A click on the backdrop (outside the dialog box) closes it
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // --- Start ---
  document.querySelector("[data-year]").textContent = String(
    new Date().getFullYear(),
  );
  setSwitch(soundSwitch, settings.sound);
  applyFinish();
  tapeView.render(tape);
  display.render(state);
  const lcd = device.querySelector(".lcd");
  lcd.classList.add("is-booting");
  lcd.addEventListener(
    "animationend",
    () => lcd.classList.remove("is-booting"),
    { once: true },
  );

  return { showToast };
}
