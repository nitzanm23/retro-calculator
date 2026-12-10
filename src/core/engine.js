/**
 * NM-79 Retro Calculator: calculator engine.
 *
 * A pure state machine with no DOM: every key press takes the current state and returns a new one.
 * Expressions follow operator precedence (2 + 3 × 4 = 14), results are rounded to the 12 digits
 * the display can show, and nothing is ever evaluated with eval().
 */

// --- Limits ---
/** Digits the LCD can show, as on a classic 12-digit desktop calculator. */
export const MAX_DIGITS = 12;

const LIMIT = 10 ** MAX_DIGITS;

const OPERATORS = new Set(["+", "-", "*", "/"]);

// --- State ---
/**
 * @typedef {"+" | "-" | "*" | "/"} Operator
 *
 * A number that came from the percent key keeps how it was typed, so the tape reads
 * "250 + 10%" rather than "250 + 25".
 * @typedef {number | { value: number, label: string }} Operand
 *
 * @typedef {object} CalculatorState
 * @property {(Operand | Operator)[]} tokens Committed numbers and operators, such as
 *   [12, "+", 7, "*"]
 * @property {string | null} entry The number on the display, or null right after an operator
 * @property {string | null} label How a percent entry was typed, such as "10%"
 * @property {boolean} result The display shows the result of "="
 * @property {boolean} replace The next digit replaces the entry (after %, MR, or M+)
 * @property {"divide" | "overflow" | null} error
 * @property {number} memory
 * @property {{ op: Operator, operand: number } | null} repeat What a repeated "=" applies again
 * @property {string} expression The expression line above the number
 *
 * @typedef {{ expression: string, result: string }} TapeLine
 */

/**
 * A cleared calculator. Memory survives AC, as on a real calculator.
 * @param {number} [memory]
 * @returns {CalculatorState}
 */
export function createState(memory = 0) {
  return {
    tokens: [],
    entry: "0",
    label: null,
    result: false,
    replace: false,
    error: null,
    memory,
    repeat: null,
    expression: "",
  };
}

// --- Numbers ---
/** Rounds to the 12 significant digits the display can show (so 0.1 + 0.2 is exactly 0.3). */
export function round(value) {
  if (value === 0) return 0;
  const rounded = Number(value.toPrecision(MAX_DIGITS));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * A number as display text with at most 12 digits and no exponent, such as "0.333333333333".
 * Numbers too small for 12 digits show as 0, as on a real calculator.
 */
export function toEntry(value) {
  const rounded = round(value);
  if (rounded === 0) return "0";
  const whole =
    Math.abs(rounded) >= 1 ? Math.floor(Math.log10(Math.abs(rounded))) + 1 : 1;
  const decimals = Math.max(0, Math.min(MAX_DIGITS - whole, 20));
  const text = rounded.toFixed(decimals);
  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
}

/** How many digits an entry has (the sign and decimal point do not count). */
export function digitCount(entry) {
  return entry.replace(/[^0-9]/g, "").length;
}

/** True if the value fits on the display. */
function fits(value) {
  return Number.isFinite(value) && Math.abs(value) < LIMIT;
}

/** The numeric value of a token. */
function valueOf(token) {
  return typeof token === "object" ? token.value : token;
}

/** True for a number token (plain or from the percent key). */
function isOperand(token) {
  return !OPERATORS.has(token);
}

/** The number the display shows right now. */
export function currentValue(state) {
  if (state.entry !== null) return Number(state.entry);
  const last = state.tokens.findLast(isOperand);
  return last === undefined ? 0 : valueOf(last);
}

/** The entry as a token, keeping its percent label. */
function operand(state) {
  const value = Number(state.entry);
  return state.label ? { value, label: state.label } : value;
}

// --- Evaluation ---
/**
 * Evaluates numbers and operators with precedence: × and ÷ first, then + and −, left to right.
 * @param {(Operand | Operator)[]} input
 * @returns {{ value: number } | { error: "divide" | "overflow" }}
 */
export function evaluate(input) {
  const tokens = input.map(valueOf);
  const terms = [tokens[0]];
  for (let index = 1; index < tokens.length; index += 2) {
    const op = tokens[index];
    const operand = tokens[index + 1];
    if (op === "*" || op === "/") {
      if (op === "/" && operand === 0) return { error: "divide" };
      const previous = terms.pop();
      terms.push(op === "*" ? previous * operand : previous / operand);
    } else terms.push(op, operand);
  }
  let value = terms[0];
  for (let index = 1; index < terms.length; index += 2)
    value =
      terms[index] === "+"
        ? value + terms[index + 1]
        : value - terms[index + 1];
  value = round(value);
  return fits(value) ? { value } : { error: "overflow" };
}

/** The expression with display symbols and thousands separators, such as "1,200 × 3". */
export function describe(tokens) {
  const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  return tokens
    .map((token) => {
      if (OPERATORS.has(token)) return symbols[token];
      return typeof token === "object"
        ? token.label
        : groupDigits(toEntry(token));
    })
    .join(" ");
}

/** Adds thousands separators to display text: "1234567.5" becomes "1,234,567.5". */
export function groupDigits(text) {
  const [whole, fraction] = text.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

// --- Key presses ---
/**
 * The keys the engine understands: digits "0" to "9", ".", the operators "+", "-", "*", "/",
 * "=", "%", "neg" (±), "back" (⌫), "clear" (C, then AC), "ac" (always AC, for Escape), and the
 * memory keys "mc", "mr", "m+", "m-".
 * @typedef {string} Key
 */

/**
 * Applies one key press.
 * @param {CalculatorState} state
 * @param {Key} key
 * @returns {{ state: CalculatorState, printed?: TapeLine }} the new state, and a tape line
 *   after "="
 */
export function press(state, key) {
  const next = apply(state, key);
  // A percent label belongs to one entry: any other change to the number drops it
  if (key !== "%" && next.state.label && next.state.entry !== state.entry) {
    next.state = { ...next.state, label: null };
  }
  return next;
}

function apply(state, key) {
  if (/^[0-9]$/.test(key)) return { state: inputDigit(state, key) };
  if (OPERATORS.has(key)) return { state: inputOperator(state, key) };
  switch (key) {
    case ".":
      return { state: inputDot(state) };
    case "=":
      return equals(state);
    case "%":
      return { state: percent(state) };
    case "neg":
      return { state: negate(state) };
    case "back":
      return { state: backspace(state) };
    case "clear":
      return { state: clear(state) };
    case "ac":
      return { state: createState(state.memory) };
    case "mc":
    case "mr":
    case "m+":
    case "m-":
      return { state: memoryKey(state, key) };
    default:
      return { state };
  }
}

/**
 * Puts a number on the display, as MR does: from the paper tape or a paste. Values that do not fit
 * are ignored.
 * @param {CalculatorState} state
 * @param {number} value
 * @returns {CalculatorState}
 */
export function useNumber(state, value) {
  if (!fits(round(value))) return state;
  const base = state.error || state.result ? fresh(state) : state;
  return { ...base, entry: toEntry(value), replace: true };
}

/** The clear key's label: "C" clears the number being typed, "AC" clears everything. */
export function clearLabel(state) {
  const typing = state.entry !== null && state.entry !== "0" && !state.result;
  return typing && !state.error ? "C" : "AC";
}

/** Starts a fresh entry, ending an error or a finished calculation first. */
function fresh(state) {
  if (state.error) return createState(state.memory);
  if (state.result)
    return {
      ...state,
      tokens: [],
      result: false,
      repeat: null,
      expression: "",
    };
  return state;
}

function inputDigit(state, digit) {
  const base = fresh(state);
  const { entry } = base;
  if (entry === null || base.replace || state.result) {
    return {
      ...base,
      entry: entry === "-0" ? `-${digit}` : digit,
      replace: false,
    };
  }
  if (digitCount(entry) >= MAX_DIGITS) return base;
  if (entry === "0" || entry === "-0") {
    return { ...base, entry: entry === "-0" ? `-${digit}` : digit };
  }
  return { ...base, entry: entry + digit };
}

function inputDot(state) {
  const base = fresh(state);
  const { entry } = base;
  if (entry === null || base.replace || state.result) {
    return { ...base, entry: entry === "-0" ? "-0." : "0.", replace: false };
  }
  if (entry.includes(".") || digitCount(entry) >= MAX_DIGITS) return base;
  return { ...base, entry: `${entry}.` };
}

function inputOperator(state, op) {
  if (state.error) return state;
  let tokens;
  if (state.result) tokens = [operand(state), op];
  else if (state.entry === null) {
    tokens = state.tokens.length ? [...state.tokens.slice(0, -1), op] : [0, op];
  } else tokens = [...state.tokens, operand(state), op];
  return {
    ...state,
    tokens,
    entry: null,
    result: false,
    replace: false,
    repeat: null,
    expression: describe(tokens),
  };
}

function equals(state) {
  if (state.error) return { state };
  // A repeated "=" applies the last operation again: 2 + 3 = = gives 5, then 8
  if (state.result) {
    if (!state.repeat) return { state };
    const tokens = [operand(state), state.repeat.op, state.repeat.operand];
    return finish(state, tokens, state.repeat);
  }
  if (!state.tokens.length) return { state };
  // "2 + =" uses the number on the display as the second operand, giving 4
  const last = state.entry === null ? currentValue(state) : operand(state);
  const tokens = [...state.tokens, last];
  return finish(state, tokens, { op: tokens.at(-2), operand: valueOf(last) });
}

/** Evaluates `tokens` and shows the result, or an error. */
function finish(state, tokens, repeat) {
  const outcome = evaluate(tokens);
  const expression = `${describe(tokens)} =`;
  if ("error" in outcome)
    return { state: { ...fail(state, outcome.error), expression } };
  const entry = toEntry(outcome.value);
  return {
    state: {
      ...state,
      tokens: [],
      entry,
      result: true,
      replace: false,
      repeat,
      expression,
    },
    printed: { expression: describe(tokens), result: entry },
  };
}

function fail(state, error) {
  return { ...createState(state.memory), entry: null, error };
}

/**
 * Percent as on a desk calculator: 200 + 10 % adds 10 % of 200 (220), while 200 × 10 % and a
 * lone 10 % divide by 100.
 */
function percent(state) {
  if (state.error || state.entry === null) return state;
  const value = Number(state.entry);
  const last = state.tokens.at(-1);
  let next = value / 100;
  if (!state.result && (last === "+" || last === "-")) {
    const base = evaluate(state.tokens.slice(0, -1));
    if ("error" in base) return fail(state, base.error);
    next = (base.value * value) / 100;
  }
  return {
    ...state,
    entry: toEntry(next),
    label: `${groupDigits(toEntry(value))}%`,
    replace: true,
  };
}

/** ± switches the sign of the number on the display. After an operator it starts "-0". */
function negate(state) {
  if (state.error) return state;
  if (state.entry === null) return { ...state, entry: "-0", replace: false };
  const entry = state.entry.startsWith("-")
    ? state.entry.slice(1)
    : `-${state.entry}`;
  return { ...state, entry };
}

/** ⌫ removes the last digit of the number being typed. Results cannot be edited. */
function backspace(state) {
  if (state.error) return createState(state.memory);
  if (state.entry === null || state.result || state.replace) return state;
  const entry = state.entry.slice(0, -1);
  return { ...state, entry: entry === "" || entry === "-" ? "0" : entry };
}

/** C clears the number being typed. AC (a second press) clears the whole calculation. */
function clear(state) {
  if (clearLabel(state) === "C")
    return { ...state, entry: "0", replace: false };
  return createState(state.memory);
}

function memoryKey(state, key) {
  if (key === "mc") return { ...state, memory: 0 };
  if (state.error) return state;
  if (key === "mr") {
    const base = state.result ? fresh(state) : state;
    return { ...base, entry: toEntry(state.memory), replace: true };
  }
  const memory = round(
    state.memory + (key === "m+" ? 1 : -1) * currentValue(state),
  );
  if (!fits(memory)) return fail(state, "overflow");
  return { ...state, memory, replace: true };
}
