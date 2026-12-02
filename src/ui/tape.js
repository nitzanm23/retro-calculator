/**
 * NM-79 Retro Calculator: paper tape.
 *
 * Prints each result on the tape, newest first, and offers copying the whole roll or tearing it
 * off. Selecting a printed result puts it back on the display.
 */

import { groupDigits } from "../core/engine.js";

// --- Formatting ---
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * The tape as plain text, oldest first, as it would read on paper.
 * @param {import("../services/storage.js").TapeEntry[]} tape
 */
export function tapeText(tape) {
  return [...tape]
    .reverse()
    .map((entry) => `${entry.expression}\n= ${groupDigits(entry.result)}`)
    .join("\n\n");
}

// --- Rendering ---
/**
 * Creates the tape view in `root`.
 * @param {HTMLElement} root
 * @param {{ onUse: (result: string) => void }} handlers
 */
export function createTape(root, { onUse }) {
  const roll = root.querySelector("[data-roll]");
  const empty = root.querySelector("[data-empty]");
  const paper = root.querySelector(".tape__paper");
  const actions = root.querySelectorAll("[data-tape]");

  /** One printed calculation. Text is set with textContent, never as HTML. */
  function entryElement(entry, animate) {
    const item = document.createElement("li");
    item.className = "tape__entry";
    if (!animate) item.classList.add("is-static");

    const line = document.createElement("div");
    line.className = "tape__line";
    const time = document.createElement("time");
    time.dateTime = new Date(entry.time).toISOString();
    time.textContent = timeFormat.format(entry.time);
    const expression = document.createElement("span");
    expression.className = "tape__expression";
    expression.textContent = entry.expression;
    line.append(time, expression);

    const result = document.createElement("button");
    result.type = "button";
    result.className = "tape__result";
    result.dataset.result = entry.result;
    result.setAttribute("aria-label", `Use ${groupDigits(entry.result)}`);
    const hint = document.createElement("span");
    hint.className = "tape__use";
    hint.textContent = "Use";
    const amount = document.createElement("span");
    amount.textContent = `= ${groupDigits(entry.result)}`;
    result.append(hint, amount);

    item.append(line, result);
    return item;
  }

  function sync(count) {
    empty.hidden = count > 0;
    for (const button of actions) button.disabled = count === 0;
  }

  roll.addEventListener("click", (event) => {
    const button = event.target.closest(".tape__result");
    if (button) onUse(button.dataset.result);
  });

  return {
    /** Draws the whole tape (on load). */
    render(tape) {
      roll.replaceChildren(...tape.map((entry) => entryElement(entry, false)));
      sync(tape.length);
    },

    /** Prints a new result at the top of the roll. */
    print(entry, count) {
      roll.prepend(entryElement(entry, true));
      paper.scrollTo({ top: 0, behavior: "smooth" });
      // Keep the page as light as the saved tape: drop lines past the limit
      while (roll.children.length > count) roll.lastElementChild.remove();
      sync(count);
    },

    /** Plays the tear-off animation, then empties the roll. */
    tear() {
      return new Promise((resolve) => {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        paper.classList.add("is-tearing");
        setTimeout(
          () => {
            paper.classList.remove("is-tearing");
            roll.replaceChildren();
            sync(0);
            resolve();
          },
          reduced ? 0 : 500,
        );
      });
    },
  };
}
