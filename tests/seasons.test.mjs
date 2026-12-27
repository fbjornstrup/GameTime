import assert from "node:assert/strict";
import test from "node:test";
import { loadLocale } from "../src/i18n/index.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { catalogGroups, isNewGame } from "../src/catalog.mjs";
import { groupFormats } from "../src/pages.mjs";
import { comingYear, inSeason, lookBackSeason, newYearSeason, reviewYear, seasonalFormats, seasonPromo } from "../src/seasons.mjs";

const day = (year, month, date, hour = 12) => new Date(year, month - 1, date, hour);
const listed = (date) => Object.values(groupFormats).flat().filter((format) => inSeason(format, date, false));
const specials = (date) => listed(date).filter((format) => Object.hasOwn(seasonalFormats, format)).sort();

test("the New Year's games are there for the whole of December and give way to an ordinary January", () => {
  const seasons = [
    [day(2026, 10, 31), []], [day(2026, 11, 30, 23), []],
    // The host asked for them to be in the library before Christmas is over, not from the day after it.
    [day(2026, 12, 1, 0), ["bingo", "fireworks", "midnight", "year"]], [day(2026, 12, 24), ["bingo", "fireworks", "midnight", "year"]],
    [day(2026, 12, 25), ["bingo", "fireworks", "midnight", "year"]], [day(2026, 12, 31, 23), ["bingo", "fireworks", "midnight", "year"]],
    [day(2027, 1, 1, 23), ["bingo", "fireworks", "midnight", "year"]],
    // The night is over: its two drinking games leave, and the quiz stays until Twelfth Night.
    [day(2027, 1, 2, 0), ["bingo", "year"]], [day(2027, 1, 6), ["bingo", "year"]],
    // Cards for the year are still made for the rest of January.
    [day(2027, 1, 7), ["bingo"]], [day(2027, 1, 31, 23), ["bingo"]], [day(2027, 2, 1, 0), []], [day(2027, 7, 1), []],
  ];
  for (const [date, games] of seasons) assert.deepEqual(specials(date), games, String(date));
  for (let date = day(2026, 1, 1); date < day(2027, 2, 1); date = new Date(date.getTime() + 86400000)) {
    assert.ok(!newYearSeason(date) || lookBackSeason(date), String(date));
  }
  assert.ok(!Object.hasOwn(seasonalFormats, "advent") && !Object.values(groupFormats).flat().includes("advent"));
});

test("the library's pop-up points at the quiz of the year for as long as the quiz is listed", async () => {
  const promo = seasonPromo(day(2026, 12, 25), false);
  assert.deepEqual(promo, { format: "year", id: `year-${reviewYear}` });
  assert.ok(Object.values(groupFormats).flat().includes(promo.format));
  for (const date of [day(2026, 12, 1), day(2026, 12, 31), day(2027, 1, 6)]) assert.equal(seasonPromo(date, false)?.format, "year", String(date));
  // No pop-up without the quiz: out of season, and in a winter whose year has no questions yet.
  for (const date of [day(2026, 11, 30), day(2027, 1, 7), day(2027, 7, 1), day(2027, 12, 31)]) assert.equal(seasonPromo(date, false), null, String(date));
  // A preview build shows it whatever the date, as it shows the games.
  assert.equal(seasonPromo(day(2027, 7, 1), true)?.format, "year");
  // What the pop-up says is there in every language.
  for (const { code } of languages) {
    const { ui } = await loadLocale(code);
    for (const key of [`promo.${promo.format}.title`, "promo.try", "promo.later", "promo.close", `format.${promo.format}.tagline`]) assert.ok(ui[key]?.trim(), `${code} ${key}`);
  }
});

test("a season's games are listed in their season only, and every other game always", () => {
  const always = Object.values(groupFormats).flat().filter((format) => !Object.hasOwn(seasonalFormats, format));
  assert.deepEqual(listed(day(2026, 8, 1)), always);
  for (const format of always) assert.ok(listed(day(2026, 12, 31)).includes(format), format);
  // A season's games lead their group, the New Year's drinking games side by side.
  assert.equal(groupFormats.social[0], "bingo");
  assert.equal(groupFormats.trivia[0], "year");
  const party = groupFormats.party.filter((format) => inSeason(format, day(2026, 12, 31), false));
  assert.deepEqual(party.slice(0, 2), ["midnight", "fireworks"]);
});

test("the quiz of the year is news for one New Year only, and the fireworks come back every year", () => {
  assert.equal(inSeason("year", day(reviewYear, 12, 31), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 1, 2), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 12, 31), false), false);
  // The bingo card is named after the year it is for, so it waits for the next one's name as well.
  assert.equal(inSeason("bingo", day(reviewYear + 1, 1, 31), false), true);
  assert.equal(inSeason("bingo", day(reviewYear + 1, 12, 31), false), false);
  assert.equal(inSeason("fireworks", day(reviewYear + 1, 12, 31), false), true);
  assert.equal(inSeason("midnight", day(reviewYear + 1, 12, 31), false), true);
});

test("a preview lists the New Year's games whatever the date", () => {
  assert.equal(inSeason("fireworks", day(2026, 7, 1), true), true);
  assert.equal(inSeason("year", day(2026, 7, 1), true), true);
  assert.equal(inSeason("midnight", day(2026, 7, 1), true), true);
});

test("the year that is celebrated is the coming one until midnight and the new one after it", () => {
  assert.equal(comingYear(day(2026, 12, 31, 23)), 2027);
  assert.equal(comingYear(day(2027, 1, 1, 1)), 2027);
});

test("the featured section moves seasonal games once, then leaves saved cards under Social", () => {
  const groups = (date, kept) => catalogGroups("all", kept, date, false);
  const dec = groups(day(2026, 12, 31));
  assert.deepEqual(dec.map(({ id }) => id), ["social", "newYear", "trivia", "party"]);
  assert.deepEqual(dec[1].formats, ["bingo", "year", "midnight", "fireworks"]);
  assert.deepEqual(dec.flatMap(({ formats }) => formats).sort(), Object.values(groupFormats).flat().sort());
  assert.deepEqual(groups(day(2027, 1, 3))[1].formats, ["bingo", "year"]);
  assert.deepEqual(groups(day(2027, 1, 7))[1].formats, ["bingo"]);
  const summer = day(2027, 6, 1);
  assert.deepEqual(groups(summer).map(({ id }) => id), ["social", "trivia", "party"]);
  assert.ok(!groups(summer)[0].formats.includes("bingo"));
  assert.ok(groups(summer, "bingo")[0].formats.includes("bingo"));
  assert.ok(isNewGame("impostor", day(2026, 12, 27)));
  assert.ok(!isNewGame("impostor", day(2027, 1, 10)));
  assert.ok(!isNewGame("board", day(2026, 12, 27)));
});
