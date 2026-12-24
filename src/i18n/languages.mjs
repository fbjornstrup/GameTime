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

// A few names as one phrase in a language: "Mads and Sofie".
export function listed(names, language) {
  try {
    return new Intl.ListFormat(language, { style: "long", type: "conjunction" }).format(names);
  } catch {
    return names.join(", ");
  }
}

// A saved choice wins. Otherwise a page in a language's own folder ("/da/jeopardy", what a search in that
// language finds) is in that language, and everything else starts in English, whatever the browser's
// language: the host asked for the whole app to start in English.
export function chooseLanguage(saved, address) {
  return isLanguage(saved) ? saved : isLanguage(address) ? address : defaultLanguage;
}
