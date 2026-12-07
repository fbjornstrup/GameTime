import english from "./en.mjs";
import { defaultLanguage, isLanguage } from "./languages.mjs";

// English ships with the app. Each other language is fetched the first time it is chosen.
const loaders = {
  da: () => import("./da.mjs"),
  de: () => import("./de.mjs"),
  fr: () => import("./fr.mjs"),
  ja: () => import("./ja.mjs"),
};
const loaded = { [defaultLanguage]: english };

export async function loadLocale(language) {
  if (!loaded[language] && loaders[language]) loaded[language] = (await loaders[language]()).default;
  return locale(language);
}

// The text and built-in games for a language that has been loaded; English until then.
export function locale(language) {
  return loaded[language] ?? english;
}

// Returns t(key, values): the text for `key` with {curly} words filled in from `values`.
// A text that is missing from a language falls back to English.
export function translator(language) {
  const { ui } = locale(language);
  const plural = new Intl.PluralRules(isLanguage(language) ? language : defaultLanguage);
  function t(key, values) {
    let text = ui[key] ?? english.ui[key] ?? key;
    if (typeof text === "object") text = text[plural.select(Number(values?.count))] ?? text.other;
    return values ? text.replace(/\{(\w+)\}/g, (slot, name) => values[name] ?? slot) : text;
  }
  t.has = (key) => Object.hasOwn(english.ui, key);
  return t;
}
