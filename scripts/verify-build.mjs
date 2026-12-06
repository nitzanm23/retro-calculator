/**
 * NM-79 Retro Calculator: build check.
 *
 * Runs after "vite build" (npm run build) and fails the build if the page, icons, fonts,
 * manifest, or service worker are missing from dist/.
 */

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

/** @typedef {{ purpose?: string }} ManifestIcon */

// --- Static files ---
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "favicon.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "web-app-manifest-192x192.png",
  "web-app-manifest-512x512.png",
  "web-app-manifest-maskable-512x512.png",
  "og-image.jpg",
  "sitemap.xml",
  "brand/mark.svg",
];

for (const file of required)
  assert.ok(existsSync(`dist/${file}`), `Missing build asset: ${file}`);

// --- Install manifest and page head ---
const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
assert.equal(
  manifest.display,
  "standalone",
  "The app must install as standalone",
);
assert.ok(
  manifest.icons.some(
    (/** @type {ManifestIcon} */ icon) => icon.purpose === "maskable",
  ),
  "The manifest needs a maskable icon",
);

const html = readFileSync("dist/index.html", "utf8");
assert.ok(html.includes("og:image"), "index.html lost its social preview");
assert.ok(
  html.includes("manifest.webmanifest"),
  "index.html lost its manifest link",
);

// --- Service worker ---
// The app shell answers page addresses only; sitemap.xml and other files must come from the server
assert.ok(
  readFileSync("dist/sw.js", "utf8").includes("denylist"),
  "The service worker would answer sitemap.xml with the app shell",
);

// --- Fonts ---
// The LCD font must ship with the build: without it the display falls back to a plain font
const fonts = readdirSync("dist/assets").filter((file) =>
  file.endsWith(".woff2"),
);
assert.ok(
  fonts.some((file) => file.startsWith("DSEG7Classic")),
  "The LCD font is missing from the build",
);

console.log("Build verified: page, icons, fonts, manifest and service worker.");
