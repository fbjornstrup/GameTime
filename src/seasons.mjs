import { bingoFormat, bingoYear } from "./bingo.mjs";

// The games that are in the library for part of the year only. One is left: the bingo card, which is named after the
// year it is for. It is listed from the first of December before that year to the end of January, while cards are
// still made. The rest of the year it is not listed, but its address works and a card that was made stays on its
// device. The other New Year's games were taken out once the night was over: see docs/notes/library-and-header.md.
export const seasonalFormats = [bingoFormat];

// A build that is not the live site (a preview, the dev server) lists them whatever the date, so they can be tried
// before their season.
const early = typeof __EARLY_SEASON__ === "boolean" && __EARLY_SEASON__;

// Whether the library lists a game.
export function inSeason(format, date = new Date(), preview = early) {
  if (!seasonalFormats.includes(format) || preview) return true;
  return date.getMonth() === 11 ? date.getFullYear() === bingoYear - 1 : date.getMonth() === 0 && date.getFullYear() === bingoYear;
}
