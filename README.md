<a id="top"></a>

<div align="center">

  <img src="./public/brand/mark.svg" alt="NM-79 Retro Calculator logo" width="140" />

  <h1>🧮 NM-79 Retro Calculator</h1>

  <h3>An 80s-style desk calculator with a seven-segment LCD, a printing paper tape, and memory keys, built with Vite and vanilla JavaScript.</h3>

  <p>
    <a href="https://nitzanm23.github.io/retro-calculator/">
      <img src="https://img.shields.io/badge/🌐_Live_Demo-Visit-4CAF50?style=for-the-badge" alt="Open the live demo" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white" alt="Progressive Web App" />
    <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css&logoColor=white" alt="CSS3" />
    <img src="https://img.shields.io/badge/Tests-Vitest-6E9F18?logo=vitest&logoColor=white" alt="Tested with Vitest" />
    <a href="https://github.com/nitzanm23/retro-calculator/actions/workflows/ci.yml">
      <img src="https://github.com/nitzanm23/retro-calculator/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    </a>
  </p>

</div>

<p align="center">
  <img src="./docs/demo.gif" alt="Calculator demo on desktop: the LCD powering on, calculations typed on the keyboard printing on the paper tape, a percent addition, switching to the cream finish, memory, and tearing off the tape" width="100%" />
</p>

---

## 🎯 Overview

**NM-79 Retro Calculator** recreates the feel of an 80s desk calculator in the browser: a seven-segment LCD with faint unlit segments, keys that travel down when pressed, a solar panel, slide switches, and a paper tape that prints every result beside it.

Under the look is a careful calculator. The engine is a pure state machine with no `eval()`, follows operator precedence, rounds to the 12 digits the display can show (so `0.1 + 0.2` is `0.3`), and behaves like a real desk calculator for percent, repeated equals, memory, and C / AC. It is covered by 50 automated tests, works with the keyboard, and installs as an app that opens offline.

> **Scope:** A frontend project with no server. Settings, memory, and the paper tape are saved in your own browser (`localStorage`). "NM-79" is a fictional model name of my own.

---

## 🧭 How It Works

1. Type a calculation with the keys or your keyboard. The LCD shows the number, and the line above it shows the expression so far.
2. Press **=** (or <kbd>Enter</kbd>). The result appears with a short blink, and the calculation prints at the top of the **paper tape**.
3. Select a printed result to bring it back to the display, copy the whole tape, or tear it off (with Undo).
4. Keep a running total with **M+** and **M−**; an **M** on the LCD shows that memory holds a value.
5. Use the slide switches for a mechanical **key sound** and the **cream finish**. Your choices, memory, and tape are there the next time you open it.

---

## ✨ Features

- **Desk calculator behavior:** Operator precedence (`2 + 3 × 4 = 14`), repeated equals (`2 + 3 = =` gives 8), `2 + =` gives 4, and a second operator replaces the first.
- **Percent as on a desk calculator:** `200 + 10%` adds 10% of 200 (220), while `200 × 10%` gives 20. The tape prints the percent as you typed it.
- **C and AC:** The first press clears the number being typed and the key reads C; the next clears the whole calculation (AC).
- **Memory:** MC, MR, M−, and M+, kept after AC and after a reload.
- **Seven-segment LCD:** 12 digits on the DSEG font, unlit segments drawn faintly behind the digits, a power-on test of every segment, and M and E indicators.
- **Paper tape:** Up to 60 calculations with their time, newest first, printed with a feed animation. Copy the tape as text or tear it off with Undo.
- **Keyboard and clipboard:** Every key has a shortcut (listed in the Shortcuts dialog), keys press down when typed, <kbd>Ctrl</kbd> + <kbd>C</kbd> copies the display, and <kbd>Ctrl</kbd> + <kbd>V</kbd> pastes a number such as `1,234.50`.
- **Key sound and finishes:** A mechanical click and a printer buzz made with the Web Audio API (off by default), and graphite or cream finishes that follow the system color scheme until you choose one.
- **Install and offline:** A PWA with maskable icons; the whole app is precached, and a new version is applied only when you choose to reload.
- **Accessible:** Real buttons with clear names, a switch role on the slide switches, results and errors announced to screen readers, visible focus, and reduced motion respected.

---

## 🧠 Technical Highlights

- **No `eval()`, ever:** The engine keeps committed numbers and operators as tokens and evaluates them in two passes (× and ÷, then + and −), so input can never run as code.
- **A pure state machine:** `press(state, key)` returns a new state and, after =, the line to print. The DOM never decides what a key does, which is why the engine is tested without a browser.
- **12-digit precision:** Results are rounded to 12 significant digits with `toPrecision`, which removes floating-point noise without hiding real decimals. Numbers that need more than 12 digits are an overflow error, as on a real calculator.
- **One input path:** A click, a tap, and a key press all go through the same `press()` call and the same visual feedback, so the keyboard never behaves differently from the keys.
- **Focus that respects both inputs:** Mouse and touch presses do not move focus, so <kbd>Enter</kbd> always means equals; a keyboard user who tabs to a key can still press it with <kbd>Enter</kbd> or <kbd>Space</kbd>.
- **Validated saved data:** Settings, memory, and every tape line are checked when they are loaded; anything edited by hand or corrupt falls back to a default, and a blocked storage never breaks the calculator.
- **No flash of the wrong finish:** A tiny script in `index.html` applies the saved finish (or the system scheme) before the first paint.
- **One origin, many projects:** Storage keys follow the `retro-calculator:<name>:v1` convention because my projects share one GitHub Pages origin.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    main["main.js<br/>styles, fonts, PWA"] --> app["app.js<br/>keys, keyboard, clipboard, switches"]
    app --> engine["core/engine.js<br/>pure state machine"]
    app --> ui["ui/*<br/>LCD, tape, keyboard map, sound"]
    app --> storage["services/storage.js<br/>validated localStorage"]
    storage --> keys["core/storage-keys.js"]
```

| Module                | Responsibility                                                     | Touches the DOM |
| --------------------- | ------------------------------------------------------------------ | :-------------: |
| `core/engine.js`      | Every key press, precedence, rounding, percent, memory, and errors |       No        |
| `services/storage.js` | Loading and validating settings, memory, and the tape              |       No        |
| `ui/keyboard.js`      | The keyboard map and pasted numbers                                |       No        |
| `ui/display.js`       | The LCD: number, expression line, indicators, and the C / AC label |       Yes       |
| `ui/tape.js`          | Printing, copying, and tearing off the paper tape                  |       Yes       |
| `ui/sound.js`         | Key click and printer sounds with the Web Audio API                |       No        |
| `app.js`              | Connects input to the engine and the result to the page            |       Yes       |

---

## 🧪 Testing

The project has **50 tests** written with [Vitest](https://vitest.dev/), the test runner built for Vite. The engine, storage, and keyboard tests run in Node; the app tests load the real page into a simulated browser ([happy-dom](https://github.com/capricorn86/happy-dom), chosen over jsdom because it implements the native `<dialog>` methods `showModal()` and `close()` that the app uses) and press its keys:

```bash
npm test
```

| File                     | What it checks                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `tests/engine.test.js`   | Typing, precedence, repeated equals, percent, sign, memory, C and AC, rounding, limits, errors |
| `tests/storage.test.js`  | Defaults, saving and loading, tampered data, the tape limit, a blocked storage, key names      |
| `tests/keyboard.test.js` | The keyboard map, ignored shortcuts, and pasted numbers                                        |
| `tests/app.test.js`      | The page in a simulated browser: keys, keyboard, C and AC, tape, memory, switches, saving      |
| `tests/site.test.js`     | Elements the scripts use, ARIA references, a button for every key, files, and README links     |

`npm run check` runs ESLint, Prettier, and the tests together. The built app was also checked in Chrome at 390 px and 1440 px in both finishes, with Lighthouse (100 in all four categories) and `html-validate`.

---

## 🧰 Tech Stack

- **Vanilla JavaScript (ES modules)** and **Vite 8**, with no UI framework
- **CSS:** custom properties for the two finishes, container query units for the LCD, `color-mix()` for the key edges
- **vite-plugin-pwa (Workbox):** manifest, precached app, update prompt
- **Web APIs:** Web Audio, Clipboard, `localStorage`, native `<dialog>`, `matchMedia`
- **Fonts:** DSEG7 Classic for the LCD, Space Grotesk for the labels, IBM Plex Mono for the tape
- **Vitest** with **happy-dom**, **ESLint 10**, and **Prettier**
- **GitHub Actions:** checks, build, HTML validation, Lighthouse CI, and GitHub Pages deployment

---

## 📁 Project Structure

```text
retro-calculator/
├── index.html            # the page: calculator, paper tape, shortcuts dialog, finish before first paint
├── vite.config.js        # build, base path (DEPLOY_BASE), and the PWA manifest
├── src/
│   ├── main.js           # entry point: styles, fonts, service worker
│   ├── app.js            # connects keys, keyboard, clipboard, tape, and switches to the engine
│   ├── core/             # engine (pure state machine) and storage keys
│   ├── services/         # validated localStorage
│   ├── ui/               # LCD, paper tape, keyboard map, sound
│   ├── styles/           # tokens, base, layout, device, tape, dialog
│   └── assets/fonts/     # DSEG7 LCD font and its license
├── public/               # icons, logo, sitemap, social preview
├── tests/                # Vitest suites (engine, storage, keyboard, app, site)
├── scripts/              # verify-build.mjs: checks dist/ after every build
├── docs/                 # README screenshots, demo GIF, signatures
└── .github/              # CI workflow, Dependabot, html-validate and Lighthouse settings
```

---

## 🚀 Getting Started

### Run locally

Requires Node.js 24 (see `.nvmrc`) or 22.13+:

```bash
npm ci
npm run dev
```

Then open the address Vite prints (usually `http://localhost:5173`).

| Command              | Purpose                                                      |
| -------------------- | ------------------------------------------------------------ |
| `npm run dev`        | Development server with hot reload                           |
| `npm test`           | Run the test suite once                                      |
| `npm run test:watch` | Run the tests again on every change                          |
| `npm run check`      | ESLint, Prettier check, and tests                            |
| `npm run build`      | Production build to `dist/`, then build verification         |
| `npm run preview`    | Serve the production build (to try the PWA and offline mode) |
| `npm run format`     | Format every file with Prettier                              |

### CI & deployment

Every push and pull request runs [`ci.yml`](.github/workflows/ci.yml): `npm run check`, the production build with `DEPLOY_BASE=/retro-calculator/`, `html-validate` on the built page, and Lighthouse CI, which fails the run if Accessibility, Best Practices, or SEO drop below 95. Pushes to `main` that pass publish that same `dist/` folder to GitHub Pages. Dependabot opens one grouped update a month for minor and patch versions of the npm packages, a separate pull request for each major version, and one grouped update for the workflow's actions.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="64%" valign="top"><img src="./docs/screenshots/desktop.png" alt="The calculator in the graphite finish on desktop, with a calculation on the LCD and four results on the paper tape" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile.png" alt="The calculator on mobile in the graphite finish" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-tape.png" alt="The paper tape below the calculator on mobile" width="100%" /></td>
  </tr>
</table>

<details>
  <summary>More views (cream finish, error, keyboard shortcuts)</summary>
  <br />
  <img src="./docs/screenshots/page-cream.jpg" alt="The calculator in the cream finish on desktop" width="49%" />
  <img src="./docs/screenshots/page-error.jpg" alt="The LCD showing Error and the message Cannot divide by zero" width="49%" />
  <img src="./docs/screenshots/page-shortcuts.jpg" alt="The keyboard shortcuts dialog" width="49%" />
  <img src="./docs/screenshots/mobile-cream.png" alt="The calculator on mobile in the cream finish" width="24%" />
</details>

---

## 🔭 Possible Improvements

- Add a scientific mode (square root, powers, parentheses) behind a third slide switch.
- Add browser end-to-end tests (for example Playwright) for the key, keyboard, and tape flows in CI.
- Let the tape be exported as a printable receipt or a CSV file.

---

## 🙏 Credits & License

- **Artwork:** The logo, app icons, and calculator design are my own.
- **Fonts:** [DSEG](https://www.keshikan.net/fonts-e.html) by keshikan (OFL 1.1, license in `src/assets/fonts/DSEG-LICENSE.txt`), [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) and [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) (OFL 1.1, self-hosted with Fontsource).
- **Icons:** [Lucide](https://lucide.dev/) (ISC).
- **License:** My own code is released under the [MIT License](LICENSE). Third-party assets above keep their own terms.

---

## 👤 About Me

<div align="center">

  <h3>NM Dev · Nitzan Mizrachi</h3>

  <p>
    <a href="https://nm-dev.com">
      <img src="https://img.shields.io/badge/Portfolio-Visit-FF5722?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Visit my portfolio" />
    </a>
    <a href="https://www.linkedin.com/in/nitzan-mizrachi/">
      <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Connect on LinkedIn" />
    </a>
    <a href="mailto:nitzanm23@gmail.com">
      <img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Contact by email" />
    </a>
    <a href="https://github.com/nitzanm23">
      <img src="https://img.shields.io/badge/GitHub-Profile-181717?style=for-the-badge&logo=github&logoColor=white" alt="View my GitHub profile" />
    </a>
  </p>

  <table align="center">
    <tr>
      <td align="center">
        <img src="./docs/branding/ascii-signature.png" alt="NM Dev ASCII signature" width="250" />
      </td>
      <td align="center">
        <img src="./docs/branding/handwritten-signature.png" alt="Nitzan Mizrachi handwritten signature" width="250" />
      </td>
    </tr>
  </table>

  <p><a href="#top">⬆ Back to top</a></p>

</div>
