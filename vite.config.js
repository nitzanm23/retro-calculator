/**
 * NM-79 Retro Calculator: Vite config.
 *
 * Build settings and the PWA: manifest, icons, and the precached app, so the calculator opens
 * offline after the first visit. DEPLOY_BASE sets the base path, such as /retro-calculator/
 * on GitHub Pages.
 */

import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: process.env.DEPLOY_BASE || "/",
  plugins: [
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: [
        "favicon.svg",
        "favicon.ico",
        "apple-touch-icon.png",
        "brand/*.svg",
      ],
      manifest: {
        id: "./",
        name: "NM-79 Retro Calculator",
        short_name: "NM-79",
        description:
          "An 80s-style desk calculator with a seven-segment LCD, a printing paper tape, and memory keys.",
        theme_color: "#1a1b1e",
        background_color: "#141517",
        display: "standalone",
        start_url: "./",
        scope: "./",
        icons: [
          {
            src: "web-app-manifest-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "web-app-manifest-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "web-app-manifest-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,ico}"],
        // Only the Latin font files are needed offline; other scripts fall back to system fonts
        globIgnores: [
          "**/*-{cyrillic,cyrillic-ext,greek,latin-ext,vietnamese}-*.woff2",
        ],
        navigateFallback: "index.html",
        // Files opened directly, such as sitemap.xml, come from the server, not the app shell
        navigateFallbackDenylist: [/\/[^/?]+\.[^/?]+$/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: "es2022", sourcemap: false },
  // Vitest reads this file too; UI tests opt into a simulated browser per file
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node",
  },
});
