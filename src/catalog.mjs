import { drinkingFormats, formatsForGroup, groupFormats } from "./pages.mjs";
import { defaultDrinkLevel } from "./party.mjs";
import { inSeason } from "./seasons.mjs";

// Minutes are estimates for the default game, except Bingo's time to make a card (the group ticks it off
// throughout the year).
export const gameDetails = {
  impostor: { mood: "wild", min: 3, max: 12, minutes: 5 },
  friends: { mood: "chill", min: 2, max: 12, minutes: 10 },
  likely: { mood: "chill", min: 2, max: 24, minutes: 10 },
  "truth-dare": { mood: "wild", min: 2, max: 24, minutes: 15 },
  never: { mood: "chill", min: 2, max: 24, minutes: 10 },
  bingo: { mood: "chill", min: 1, max: 24, minutes: 5 },
  board: { mood: "brainy", min: 2, max: 9, minutes: 30 },
  quiz: { mood: "brainy", min: 2, max: 9, minutes: 10 },
  connection: { mood: "brainy", min: 2, max: 9, minutes: 15 },
  top10: { mood: "brainy", min: 2, max: 9, minutes: 15 },
  dragon: { mood: "wild", min: 2, max: 24, minutes: 5 },
  fireworks: { mood: "wild", min: 2, max: 12, minutes: 5 },
  auction: { mood: "brainy", min: 2, max: 12, minutes: 15 },
};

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

// Only suggest games that fit the whole table. A dry group can still play the social card games.
export function matchingGames(formats, size, { minutes, mood, drinks } = {}) {
  return gamesForSize(formats, size).filter((format) => {
    const details = gameDetails[format];
    if (minutes && details.minutes > minutes) return false;
    if (mood && details.mood !== mood) return false;
    if (drinks === "dry") return !groupFormats.party.includes(format);
    if (drinks === "with") return drinkingFormats.includes(format);
    return true;
  });
}

// Apply an explicit choice when entering a game with a drinks setting. Keep a previously chosen pour.
export function pickerDrinkLevel(format, preference, current) {
  if (!drinkingFormats.includes(format)) return current;
  if (preference === "dry") return "dry";
  if (preference === "with" && current === "dry") return defaultDrinkLevel;
  return current;
}

// A year-long card has no rounds or results. Offer it in the library only.
export function nextGames(previous) {
  return Object.values(groupFormats).flat().filter((format) => format !== previous && format !== "bingo");
}

export function pickGame(options, previous, random = Math.random) {
  const pool = options.length > 1 ? options.filter((format) => format !== previous) : options;
  return pool[Math.floor(random() * pool.length)];
}
