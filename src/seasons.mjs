// The games that are in the library for a few weeks a year. Each has its season; the rest of the year it is not
// listed, but its address works and a game in progress still opens.
//
// Christmas runs from the first of November to Christmas Day, and the New Year's games take over the day after, so
// the library never shows both. The two drinking games for the night itself leave after New Year's Day; the quiz of
// the year stays until Twelfth Night, the sixth of January, since a year is still looked back on in its first week.

// The year the New Year's quiz looks back on. Its facts (server/year-facts.mjs) and its ready-made questions
// (src/i18n/year/) are about this year, so a new year needs new ones before this is changed.
export const reviewYear = 2026;

export const seasonalFormats = { advent: "christmas", year: "newYear", midnight: "newYear", fireworks: "newYear" };

export function christmasSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 10 || (month === 11 && date.getDate() <= 25);
}

// The days of Countdown to Midnight and Light the Fuse: from the day after Christmas Day to the end of New Year's Day.
export function newYearSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 26) || (month === 0 && day === 1);
}

// The days of the quiz of the year: the same, and on to Twelfth Night.
export function lookBackSeason(date = new Date()) {
  return newYearSeason(date) || (date.getMonth() === 0 && date.getDate() <= 6);
}

const days = { advent: christmasSeason, midnight: newYearSeason, fireworks: newYearSeason, year: lookBackSeason };

// A build that is not the live site (a preview, the dev server) shows the New Year's games whatever the date, so
// they can be tried before their season.
const early = typeof __EARLY_SEASON__ === "boolean" && __EARLY_SEASON__;

// The new year a date in the season belongs to: the one that is about to start or has just begun.
export function comingYear(date = new Date()) {
  return date.getMonth() === 0 ? date.getFullYear() : date.getFullYear() + 1;
}

// Whether the library lists a game. The quiz is only news while its year has just gone: a season whose year has
// no questions yet has the drinking games alone.
export function inSeason(format, date = new Date(), preview = early) {
  if (!Object.hasOwn(days, format)) return true;
  if (preview) return seasonalFormats[format] === "newYear";
  return days[format](date) && (format !== "year" || comingYear(date) === reviewYear + 1);
}
