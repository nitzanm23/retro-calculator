/**
 * NM-79 Retro Calculator: storage keys.
 *
 * Every key the app saves in the browser, in one place. The site shares its origin
 * (nitzanm23.github.io) with my other projects, so each key starts with the project name and ends
 * with a version, following the name:key:version convention. Bump v1 if a saved shape changes.
 */

export const STORAGE_KEYS = {
  settings: "retro-calculator:settings:v1",
  memory: "retro-calculator:memory:v1",
  tape: "retro-calculator:tape:v1",
};
