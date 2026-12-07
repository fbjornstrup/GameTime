// The languages the game speaks. `name` is shown in the language menu;
// `english` is how the AI brief refers to the language.
export const languages = [
  { code: "en", name: "English", english: "English" },
  { code: "da", name: "Dansk", english: "Danish" },
  { code: "de", name: "Deutsch", english: "German" },
  { code: "fr", name: "Français", english: "French" },
  { code: "ja", name: "日本語", english: "Japanese" },
];

export const defaultLanguage = "en";

export function isLanguage(code) {
  return typeof code === "string" && languages.some((language) => language.code === code);
}

// A game remembers the language it was written in, so its cards keep their opening line and
// rewrites stay in that language after the player switches. Games saved before the game
// spoke several languages carry no language and are English.
export function gameLanguage(game) {
  return isLanguage(game?.language) ? game.language : defaultLanguage;
}

// A saved choice wins. Otherwise use the first of the browser's languages the game speaks.
export function chooseLanguage(saved, preferred = []) {
  if (isLanguage(saved)) return saved;
  for (const tag of preferred) {
    const code = String(tag).toLowerCase().split("-")[0];
    if (isLanguage(code)) return code;
  }
  return defaultLanguage;
}
