/**
 * NM-79 Retro Calculator: LCD.
 *
 * Shows the engine state on the display: the number, the expression line above it, the memory
 * and error flags, and the label of the clear key.
 */

import { clearLabel, currentValue, toEntry } from "../core/engine.js";

// --- Messages ---
const ERRORS = {
  divide: "Cannot divide by zero",
  overflow: "More than 12 digits",
};

/** The plain-language message for an error, for the expression line and screen readers. */
export function errorMessage(error) {
  return ERRORS[error] ?? "";
}

/**
 * The text the LCD shows for a state: "Error", the number being typed, or the last number.
 * @param {import("../core/engine.js").CalculatorState} state
 */
export function displayText(state) {
  if (state.error) return "Error";
  return state.entry ?? toEntry(currentValue(state));
}

// --- Rendering ---
/**
 * Creates the LCD renderer for the calculator in `root`.
 * @param {HTMLElement} root
 */
export function createDisplay(root) {
  const value = root.querySelector("#display");
  const expression = root.querySelector("[data-expression]");
  const memoryFlag = root.querySelector('[data-flag="memory"]');
  const errorFlag = root.querySelector('[data-flag="error"]');
  const clearKey = root.querySelector('[data-key="clear"]');

  return {
    /**
     * Shows a state. `blink` flashes the digits briefly, as a real LCD does on "=".
     * @param {import("../core/engine.js").CalculatorState} state
     * @param {{ blink?: boolean }} [options]
     */
    render(state, { blink = false } = {}) {
      value.textContent = displayText(state);
      // The line is right-to-left so a long expression keeps its end visible. The <bdi> keeps the
      // expression itself reading left to right
      const line = document.createElement("bdi");
      line.dir = "ltr";
      line.textContent = state.error
        ? errorMessage(state.error)
        : state.expression;
      expression.replaceChildren(line);
      memoryFlag.hidden = state.memory === 0;
      errorFlag.hidden = !state.error;

      const label = clearLabel(state);
      clearKey.textContent = label;
      clearKey.setAttribute(
        "aria-label",
        label === "C" ? "C, clear entry" : "AC, all clear",
      );

      if (blink) {
        value.classList.remove("is-blink");
        // Reading offsetWidth restarts the CSS animation
        void value.offsetWidth;
        value.classList.add("is-blink");
      }
    },
  };
}
