/**
 * NM-79 Retro Calculator: ESLint config.
 *
 * Recommended JavaScript rules, with Prettier handling formatting.
 */

import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["dist/**", "node_modules/**", "public/**"] },
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs}"],
    // Node globals for tests, scripts, and config files. Browser globals only for the app (src/)
    languageOptions: { globals: globals.node },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  { files: ["src/**/*.js"], languageOptions: { globals: globals.browser } },
  // App tests run the page in a simulated browser (happy-dom)
  {
    files: ["tests/app.test.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  prettier,
];
