import assert from "node:assert/strict";
import test from "node:test";
import { groupFormats } from "../src/pages.mjs";
import { christmasSeason, comingYear, inSeason, newYearSeason, reviewYear, seasonalFormats, seasonOf } from "../src/seasons.mjs";

const day = (year, month, date, hour = 12) => new Date(year, month - 1, date, hour);

test("Christmas gives way to New Year the day after Christmas, and New Year to an ordinary January", () => {
  const seasons = [
    [day(2026, 10, 31), null], [day(2026, 11, 1), "christmas"], [day(2026, 12, 24), "christmas"], [day(2026, 12, 26, 23), "christmas"],
    [day(2026, 12, 27, 0), "newYear"], [day(2026, 12, 31, 23), "newYear"], [day(2027, 1, 1, 0), "newYear"], [day(2027, 1, 6), "newYear"],
    [day(2027, 1, 7), null], [day(2027, 7, 1), null],
  ];
  for (const [date, season] of seasons) assert.equal(seasonOf(date, false), season, String(date));
  // No day belongs to both.
  for (let date = day(2026, 1, 1); date < day(2027, 2, 1); date = new Date(date.getTime() + 86400000)) {
    assert.ok(!(christmasSeason(date) && newYearSeason(date)), String(date));
  }
});

test("a season's games are listed in their season only, and every other game always", () => {
  const listed = (date) => Object.values(groupFormats).flat().filter((format) => inSeason(format, date, false));
  const always = Object.values(groupFormats).flat().filter((format) => !Object.hasOwn(seasonalFormats, format));
  assert.deepEqual(listed(day(2026, 8, 1)), always);
  assert.ok(listed(day(2026, 12, 20)).includes("advent"));
  assert.ok(!listed(day(2026, 12, 20)).includes("fireworks"));
  assert.ok(listed(day(2026, 12, 31)).includes("fireworks"));
  assert.ok(!listed(day(2026, 12, 31)).includes("advent"));
  for (const format of always) assert.ok(listed(day(2026, 12, 31)).includes(format), format);
});

test("the quiz of the year is news for one New Year only, and the fireworks come back every year", () => {
  assert.equal(inSeason("year", day(reviewYear, 12, 31), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 1, 2), false), true);
  assert.equal(inSeason("year", day(reviewYear + 1, 12, 31), false), false);
  assert.equal(inSeason("fireworks", day(reviewYear + 1, 12, 31), false), true);
});

test("a preview lists the New Year's games whatever the date", () => {
  assert.equal(inSeason("fireworks", day(2026, 7, 1), true), true);
  assert.equal(inSeason("year", day(2026, 7, 1), true), true);
  assert.equal(inSeason("advent", day(2026, 12, 20), true), false);
});

test("the year that is celebrated is the coming one until midnight and the new one after it", () => {
  assert.equal(comingYear(day(2026, 12, 31, 23)), 2027);
  assert.equal(comingYear(day(2027, 1, 1, 1)), 2027);
});
