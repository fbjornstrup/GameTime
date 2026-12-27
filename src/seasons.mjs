// The games that are in the library for a few weeks a year. Each has its season; the rest of the year it is not
// listed, but its address works and a game in progress still opens.
//
// The New Year's games are there for the whole of December: a New Year's Eve is planned before Christmas is over,
// and the host asked for them to be in the library then. The two drinking games for the night itself leave after
// New Year's Day; the quiz of the year stays until Twelfth Night, the sixth of January, since a year is still looked
// back on in its first week. There is no Christmas special: the host had the Advent Calendar taken out.

// The year the New Year's quiz looks back on. Its facts (server/year-facts.mjs) and its ready-made questions
// (src/i18n/year/) are about this year, so a new year needs new ones before this is changed.
export const reviewYear = 2026;

export const seasonalFormats = { bingo: "newYear", year: "newYear", midnight: "newYear", fireworks: "newYear" };

// The days of Countdown to Midnight and Light the Fuse: from the first of December to the end of New Year's Day.
export function newYearSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() === 1);
}

// The days of the quiz of the year: the same, and on to Twelfth Night.
export function lookBackSeason(date = new Date()) {
  return newYearSeason(date) || (date.getMonth() === 0 && date.getDate() <= 6);
}

// The days of the bingo card: a year is still new, and cards are still made, for all of January.
export function newCardSeason(date = new Date()) {
  return newYearSeason(date) || date.getMonth() === 0;
}

const days = { bingo: newCardSeason, midnight: newYearSeason, fireworks: newYearSeason, year: lookBackSeason };

// A build that is not the live site (a preview, the dev server) shows the New Year's games whatever the date, so
// they can be tried before their season.
const early = typeof __EARLY_SEASON__ === "boolean" && __EARLY_SEASON__;

// The new year a date in the season belongs to: the one that is about to start or has just begun.
export function comingYear(date = new Date()) {
  return date.getMonth() === 0 ? date.getFullYear() : date.getFullYear() + 1;
}

// Whether the library lists a game. The quiz is only news while its year has just gone, and the bingo card is
// named after the year that follows: a season whose year has no questions yet has the drinking games alone.
export function inSeason(format, date = new Date(), preview = early) {
  if (!Object.hasOwn(days, format)) return true;
  return preview || (days[format](date) && (!["year", "bingo"].includes(format) || comingYear(date) === reviewYear + 1));
}

// The game the library's pop-up points at, if the season has one: the quiz of the year while it is listed. `id`
// names the pop-up, so one a visitor closed stays closed for this quiz and the next year's quiz gets its own.
export function seasonPromo(date = new Date(), preview = early) {
  return inSeason("year", date, preview) ? { format: "year", id: `year-${reviewYear}` } : null;
}
