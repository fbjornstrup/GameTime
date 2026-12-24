import assert from "node:assert/strict";
import test from "node:test";
import { groupFormats } from "../src/pages.mjs";
import { christmasSeason, comingYear, inSeason, lookBackSeason, newYearSeason, reviewYear, seasonalFormats } from "../src/seasons.mjs";

const day = (year, month, date, hour = 12) => new Date(year, month - 1, date, hour);
const listed = (date) => Object.values(groupFormats).flat().filter((format) => inSeason(format, date, false));
const specials = (date) => listed(date).filter((format) => Object.hasOwn(seasonalFormats, format)).sort();

test("Christmas gives way to New Year the day after Christmas Day, and New Year to an ordinary January", () => {
  const seasons = [
    [day(2026, 10, 31), []], [day(2026, 11, 1), ["advent"]], [day(2026, 12, 24), ["advent"]], [day(2026, 12, 25, 23), ["advent"]],
    [day(2026, 12, 26, 0), ["fireworks", "midnight", "year"]], [day(2026, 12, 31, 23), ["fireworks", "midnight", "year"]],
    [day(2027, 1, 1, 23), ["fireworks", "midnight", "year"]],
    // The night is over: its two drinking games leave, and the quiz stays until Twelfth Night.
    [day(2027, 1, 2, 0), ["year"]], [day(2027, 1, 6), ["year"]], [day(2027, 1, 7), []], [day(2027, 7, 1), []],
  ];
  for (const [date, games] of seasons) assert.deepEqual(specials(date), games, String(date));
  // No day belongs to both.
  for (let date = day(2026, 1, 1); date < day(2027, 2, 1); date = new Date(date.getTime() + 86400000)) {
    assert.ok(!(christmasSeason(date) && lookBackSeason(date)), String(date));
    assert.ok(!newYearSeason(date) || lookBackSeason(date), String(date));
  }
});

test("a season's games are listed in their season only, and every other game always", () => {
  const always = Object.values(groupFormats).flat().filter((format) => !Object.hasOwn(seasonalFormats, format));
  assert.deepEqual(listed(day(2026, 8, 1)), always);
  for (const format of always) assert.ok(listed(day(2026, 12, 31)).includes(format), format);
  // A season's games lead their group, the New Year's drinking games side by side.
  assert.deepEqual(listed(day(2026, 12, 31)).slice(0, 1), ["year"]);
  const party = groupFormats.party.filter((format) => inSeason(format, day(2026, 12, 31), false));
  assert.deepEqual(party.slice(0, 2), ["midnight", "fireworks"]);
});

test("the quiz of the year is news for one New Year only, and the fireworks come back every year", () => {
  assert.equal(inSeason("year", day(reviewYear, 12, 31), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 1, 2), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 12, 31), false), false);
  assert.equal(inSeason("fireworks", day(reviewYear + 1, 12, 31), false), true);
  assert.equal(inSeason("midnight", day(reviewYear + 1, 12, 31), false), true);
});

test("a preview lists the New Year's games whatever the date", () => {
  assert.equal(inSeason("fireworks", day(2026, 7, 1), true), true);
  assert.equal(inSeason("year", day(2026, 7, 1), true), true);
  assert.equal(inSeason("midnight", day(2026, 7, 1), true), true);
  assert.equal(inSeason("advent", day(2026, 12, 20), true), false);
});

test("the year that is celebrated is the coming one until midnight and the new one after it", () => {
  assert.equal(comingYear(day(2026, 12, 31, 23)), 2027);
  assert.equal(comingYear(day(2027, 1, 1, 1)), 2027);
});
