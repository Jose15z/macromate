/* Game strings, one file per area, merged into the app dictionary. */
const files = import.meta.glob(["./*.js", "!./index.js"], { eager: true, import: "default" });
const merge = (lang) => Object.assign({}, ...Object.values(files).map((f) => f[lang]));
export const GAME_STRINGS = { en: merge("en"), es: merge("es") };
