import { isLanguage } from "./i18n/languages.mjs";

// The New Year's quiz has a question for every month in five languages, which is a lot to load for the games that
// do not use it: each language's questions are fetched the first time a ready-made quiz is dealt in it.
const loaders = {
  en: () => import("./i18n/year/en.mjs"),
  da: () => import("./i18n/year/da.mjs"),
  de: () => import("./i18n/year/de.mjs"),
  fr: () => import("./i18n/year/fr.mjs"),
  ja: () => import("./i18n/year/ja.mjs"),
};

export async function yearTexts(language) {
  return (await loaders[isLanguage(language) ? language : "en"]()).default;
}
