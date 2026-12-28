import { formatsForGroup, groupFormats } from "./pages.mjs";
import { inSeason, seasonalFormats } from "./seasons.mjs";

// Minutes are estimates for the default game, except the countdown's actual clock
// and Bingo's time to make a card (the group ticks it off throughout the year).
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
  year: { min: 2, max: 9, minutes: 15 },
  midnight: { min: 2, max: 12, minutes: "60–120" },
  fireworks: { min: 2, max: 12, minutes: 5 },
  dragon: { min: 2, max: 24, minutes: 5 },
  auction: { min: 2, max: 12, minutes: 15 },
};

export function isNewGame(format, date) {
  return ["friends", "impostor", "bingo"].includes(format) &&
    date >= new Date(2026, 11, 26) && date < new Date(2027, 0, 10);
}

// In All, take the seasonal games out of their regular groups just once.
// A saved Bingo card stays under Social after its season ends.
export function catalogGroups(group, kept, date = new Date(), preview) {
  const available = (format) => format === kept || inSeason(format, date, preview);
  if (group !== "all") return [{ id: group, formats: formatsForGroup(group).filter(available) }];
  const specials = Object.keys(seasonalFormats).filter((format) => inSeason(format, date, preview));
  const groups = Object.entries(groupFormats).map(([id, formats]) => ({
    id, formats: formats.filter((format) => available(format) && !specials.includes(format)),
  }));
  if (specials.length) groups.splice(1, 0, { id: "newYear", formats: specials });
  return groups;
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
