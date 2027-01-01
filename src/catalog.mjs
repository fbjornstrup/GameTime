import { formatsForGroup, groupFormats } from "./pages.mjs";
import { inSeason } from "./seasons.mjs";

// Minutes are estimates for the default game, except Bingo's time to make a card (the group ticks it off
// throughout the year).
export const gameDetails = {
  impostor: { min: 3, max: 12, minutes: 5 },
  friends: { min: 2, max: 12, minutes: 10 },
  likely: { min: 2, max: 24, minutes: 10 },
  "truth-dare": { min: 2, max: 24, minutes: 15 },
  never: { min: 2, max: 24, minutes: 10 },
  bingo: { min: 1, max: 24, minutes: 5 },
  board: { min: 2, max: 9, minutes: 30 },
  quiz: { min: 2, max: 9, minutes: 10 },
  connection: { min: 2, max: 9, minutes: 15 },
  top10: { min: 2, max: 9, minutes: 15 },
  dragon: { min: 2, max: 24, minutes: 5 },
  fireworks: { min: 2, max: 12, minutes: 5 },
  auction: { min: 2, max: 12, minutes: 15 },
};

export function isNewGame(format, date) {
  return ["friends", "impostor", "bingo"].includes(format) &&
    date >= new Date(2026, 11, 26) && date < new Date(2027, 0, 10);
}

// The groups the library shows, each with its games. A season's game is listed in its season, and a saved Bingo card
// stays under Social after that.
export function catalogGroups(group, kept, date = new Date(), preview) {
  const available = (format) => format === kept || inSeason(format, date, preview);
  return (group === "all" ? Object.keys(groupFormats) : [group]).map((id) => ({
    id, formats: (group === "all" ? groupFormats[id] : formatsForGroup(id)).filter(available),
  }));
}

export function gamesForSize(formats, size) {
  return formats.filter((format) => {
    const { min, max } = gameDetails[format];
    return size >= min && size <= max;
  });
}

export function pickGame(options, previous, random = Math.random) {
  const pool = options.length > 1 ? options.filter((format) => format !== previous) : options;
  return pool[Math.floor(random() * pool.length)];
}
