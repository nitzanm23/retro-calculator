/**
 * NM-79 Retro Calculator: entry point.
 *
 * Loads the fonts and styles, starts the calculator, and registers the service worker that makes
 * it work offline. A new version is applied only when the user chooses to reload.
 */

import "@fontsource-variable/space-grotesk/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/device.css";
import "./styles/tape.css";
import "./styles/dialog.css";

import { registerSW } from "virtual:pwa-register";

import { startApp } from "./app.js";

// --- Storage ---
/** localStorage, or a stand-in that keeps nothing when the browser blocks it. */
function browserStorage() {
  try {
    const probe = "retro-calculator:probe";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return { getItem: () => null, setItem() {} };
  }
}

// --- Start ---
const app = startApp(browserStorage());

// --- Offline and updates ---
if (import.meta.env.PROD) {
  const update = registerSW({
    onNeedRefresh() {
      app.showToast("A new version is ready", {
        label: "Reload",
        run: () => update(true),
      });
    },
  });
}
