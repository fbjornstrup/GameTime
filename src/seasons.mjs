// The games that are in the library for a few weeks a year. Each has its season; the rest of the year it is not
// listed, but its address works and a game in progress still opens.
//
// Christmas runs from the first of November to the day after Christmas Day, and the New Year's games take over
// from the 27th of December to Twelfth Night, the sixth of January, so the library never shows both.

// The year the New Year's quiz looks back on. Its facts (server/year-facts.mjs) and its ready-made questions
// (`year` in each language file) are about this year, so a new year needs new ones before this is changed.
export const reviewYear = 2026;

export const seasonalFormats = { advent: "christmas", year: "newYear", fireworks: "newYear" };

export function christmasSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 10 || (month === 11 && date.getDate() <= 26);
}

export function newYearSeason(date = new Date()) {
  const month = date.getMonth();
  return (month === 11 && date.getDate() >= 27) || (month === 0 && date.getDate() <= 6);
}

// A build that is not the live site (a preview, the dev server) shows the New Year's games whatever the date, so
// they can be tried before their season.
const early = typeof __EARLY_SEASON__ === "boolean" && __EARLY_SEASON__;

// The season the library is in: "christmas", "newYear" or null.
export function seasonOf(date = new Date(), preview = early) {
  if (preview || newYearSeason(date)) return "newYear";
  return christmasSeason(date) ? "christmas" : null;
}

// The new year a date in the season belongs to: the one that is about to start or has just begun.
export function comingYear(date = new Date()) {
  return date.getMonth() === 0 ? date.getFullYear() : date.getFullYear() + 1;
}

// Whether the library lists a game. The quiz is only news while its year has just gone: a season whose year has
// no questions yet has the drinking game alone.
export function inSeason(format, date = new Date(), preview = early) {
  const season = Object.hasOwn(seasonalFormats, format) ? seasonalFormats[format] : null;
  if (!season) return true;
  if (season !== seasonOf(date, preview)) return false;
  return format !== "year" || preview || comingYear(date) === reviewYear + 1;
}
