import { defaultLanguage, isLanguage, languages } from "./i18n/languages.mjs";

// The site's addresses. The library, each of its three groups and every game has an address of its own, so a search
// engine can list each one and a link can open it. English is at the root and every other language in a folder
// of its own ("/da/jeopardy"). The app shows the page an address names (`pageIn`), keeps the address in step with
// the page on screen (`pagePath`), and the build writes one HTML file per address (scripts/site-pages.mjs).

// Where the site lives. A preview build and the site's other name point search engines here too.
export const site = "https://onemoreround.site";

// A game's address is its English name in every language, so a link is the same game after a change of language.
export const gameSlugs = {
  bingo: "bingo",
  friends: "who-knows-me-best",
  impostor: "the-impostor",
  board: "jeopardy",
  quiz: "quickfire-quiz",
  connection: "guess-the-connection",
  top10: "top-10",
  "truth-dare": "truth-or-dare",
  likely: "most-likely-to",
  never: "never-have-i-ever",
  dragon: "dragons-teeth",
  auction: "under-the-hammer",
  fireworks: "light-the-fuse",
};

// The library showing one of its groups.
export const groupSlugs = { social: "social-games", trivia: "trivia-games", party: "drinking-games" };

// The games of each group, in the order the library lists them. A season's game (src/seasons.mjs) leads its
// group and is listed in season only, but its address works all year.
export const groupFormats = {
  social: ["bingo", "impostor", "friends", "likely", "truth-dare", "never"],
  trivia: ["board", "quiz", "connection", "top10"],
  party: ["dragon", "fireworks", "auction"],
};

// Each game has one home. These three can also be found through the drinking filter.
export const drinkingFormats = [...groupFormats.party, "truth-dare", "likely", "never"];
export const formatsForGroup = (group) => group === "party" ? drinkingFormats : groupFormats[group];

// Every page with an address: the library, its three groups, then the games.
export const sitePages = [
  {},
  ...Object.keys(groupSlugs).map((group) => ({ group })),
  ...Object.values(groupFormats).flat().map((format) => ({ format })),
];

// The name a page's texts go by: "seo.<name>.title" and "seo.<name>.description".
export function pageName({ format, group } = {}) {
  if (format && Object.hasOwn(gameSlugs, format)) return format;
  return group && Object.hasOwn(groupSlugs, group) ? group : "home";
}

// "/da/jeopardy", "/drinking-games", "/da" or "/".
export function pagePath(language, { format, group } = {}) {
  const folder = isLanguage(language) && language !== defaultLanguage ? `/${language}` : "";
  const slug = format && Object.hasOwn(gameSlugs, format) ? gameSlugs[format]
    : group && Object.hasOwn(groupSlugs, group) ? groupSlugs[group] : "";
  return `${folder}${slug ? `/${slug}` : ""}` || "/";
}

const named = (slugs, slug) => Object.keys(slugs).find((name) => slugs[name] === slug);

// The page an address names: `language` when it is in a language's folder, then `format` or `group`. An address
// that names nothing is the library's; `known` is false for it, so the app can put the address right.
export function pageIn(pathname) {
  // A full stop, a comma or a bracket that a chat put after a pasted address is not part of it ("/jeopardy.").
  const parts = String(pathname ?? "").toLowerCase().split("/").map((part) => part.replace(/[.,;:!?)\]]+$/, ""))
    .filter((part) => part && part !== "index.html");
  const language = languages.some(({ code }) => code === parts[0] && code !== defaultLanguage) ? parts.shift() : null;
  if (!parts.length) return { language, known: true };
  const format = parts.length === 1 ? named(gameSlugs, parts[0]) : undefined;
  const group = parts.length === 1 ? named(groupSlugs, parts[0]) : undefined;
  return { language, ...(format ? { format } : {}), ...(group ? { group } : {}), known: Boolean(format || group) };
}

// A click that opens a link where it is: no key is held that asks the browser for a new tab or window. The app
// then shows the page itself, without loading the site again.
export function plainClick(event) {
  return event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

// A link that looks like a button answers the space bar as a button does.
export function pressLink(event) {
  if (event.key !== " ") return;
  event.preventDefault();
  event.currentTarget.click();
}
