import assert from "node:assert/strict";
import test from "node:test";
import { bingoYear } from "../src/bingo.mjs";
import { catalogGroups, isNewGame } from "../src/catalog.mjs";
import { groupFormats } from "../src/pages.mjs";
import { inSeason, seasonalFormats } from "../src/seasons.mjs";

const day = (year, month, date, hour = 12) => new Date(year, month - 1, date, hour);
const listed = (date) => Object.values(groupFormats).flat().filter((format) => inSeason(format, date, false));

test("the bingo card is listed while cards for its year are made, and every other game always", () => {
  const always = Object.values(groupFormats).flat().filter((format) => format !== "bingo");
  assert.deepEqual(seasonalFormats, ["bingo"]);
  const seasons = [
    [day(bingoYear - 1, 11, 30, 23), false], [day(bingoYear - 1, 12, 1, 0), true], [day(bingoYear - 1, 12, 31, 23), true],
    [day(bingoYear, 1, 1, 0), true], [day(bingoYear, 1, 31, 23), true], [day(bingoYear, 2, 1, 0), false], [day(bingoYear, 7, 1), false],
    // The card is named after its year, so the next winter waits for the next one's name.
    [day(bingoYear - 1, 1, 15), false], [day(bingoYear, 12, 1), false], [day(bingoYear, 12, 31), false], [day(bingoYear + 1, 1, 1), false],
  ];
  for (const [date, there] of seasons) assert.deepEqual(listed(date), there ? ["bingo", ...always] : always, String(date));
  // A preview build shows it whatever the date.
  assert.equal(inSeason("bingo", day(bingoYear, 7, 1), true), true);
});

test("the New Year's games that were taken out are in no group, and the fuse is there all year", () => {
  for (const gone of ["advent", "year", "midnight"]) assert.ok(!Object.values(groupFormats).flat().includes(gone), gone);
  for (const date of [day(2027, 1, 2), day(2027, 7, 1), day(2027, 12, 31)]) assert.ok(listed(date).includes("fireworks"), String(date));
});

test("the library has its three groups whatever the date, and a saved card stays under Social", () => {
  const groups = (date, kept) => catalogGroups("all", kept, date, false);
  for (const date of [day(2026, 12, 31), day(2027, 1, 3), day(2027, 6, 1)]) {
    assert.deepEqual(groups(date).map(({ id }) => id), ["social", "trivia", "party"], String(date));
  }
  assert.equal(groups(day(2027, 1, 3))[0].formats[0], "bingo");
  const summer = day(2027, 6, 1);
  assert.ok(!groups(summer)[0].formats.includes("bingo"));
  assert.ok(groups(summer, "bingo")[0].formats.includes("bingo"));
  assert.ok(isNewGame("impostor", day(2026, 12, 27)));
  assert.ok(!isNewGame("impostor", day(2027, 1, 10)));
  assert.ok(!isNewGame("board", day(2026, 12, 27)));
});
