import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import {
  actionNames, adminLinkIn, automated, browserName, change, deviceOf, draftSources, eventFormats, eventNames, eventOf,
  eventPages, feedbackContext, feedbackEntry, feedbackKinds, feedbackProblem, feedbackReady, funnelSteps, overviewOf, retiredFormats,
  scaleTop, sourceOf,
} from "../src/insights.mjs";
import { languages } from "../src/i18n/languages.mjs";

test("an event carries only what the site counts", () => {
  assert.equal(eventOf("clicked"), null);
  assert.deepEqual(eventOf("view"), { name: "view", detail: {} });
  assert.deepEqual(eventOf("start", { page: "play", format: "board", detail: { players: 4, again: false } }),
    { name: "start", page: "play", format: "board", detail: { players: 4, again: false } });
  // A page or a game the site does not have is left out, and so is anything that is not a short fact.
  const event = eventOf("view", { page: "secret", format: "poker", detail: { name: "x".repeat(400), list: [1], Bad: 1, nan: NaN, empty: "" } });
  assert.deepEqual(event, { name: "view", detail: { name: "x".repeat(160) } });
  // Details too large to keep are dropped whole.
  const large = Object.fromEntries(["a", "b", "c", "d", "e"].map((key) => [key, "y".repeat(160)]));
  assert.deepEqual(eventOf("error", { detail: large }).detail, {});
  assert.deepEqual(eventOf("view", { detail: "text" }).detail, {});
});

test("a device is a phone, a tablet or a computer", () => {
  assert.equal(deviceOf({ width: 390, height: 844, coarse: true }), "phone");
  assert.equal(deviceOf({ width: 844, height: 390, coarse: true }), "phone");
  assert.equal(deviceOf({ width: 768, height: 1024, coarse: true }), "tablet");
  assert.equal(deviceOf({ width: 390, height: 844, coarse: false }), "desktop");
  assert.equal(deviceOf({ width: 1440, height: 900, coarse: false }), "desktop");
});

test("where a visit came from is a site's name, never a page", () => {
  assert.equal(sourceOf("https://www.instagram.com/p/abc?x=1", "", "onemoreround.site"), "instagram.com");
  assert.equal(sourceOf("https://onemoreround.site/?game=abc", "", "onemoreround.site"), null);
  assert.equal(sourceOf("", "", "onemoreround.site"), null);
  assert.equal(sourceOf("https://google.com/", "?utm_source=Newsletter", "onemoreround.site"), "newsletter");
  assert.equal(sourceOf("", "?ref=friend", "onemoreround.site"), "friend");
  // A name with anything odd in it is not kept: the referrer is used instead.
  assert.equal(sourceOf("https://t.co/x", "?utm_source=<script>", "onemoreround.site"), "t.co");
  assert.equal(sourceOf("not an address", "", "onemoreround.site"), null);
});

test("programs that read pages are not visitors", () => {
  assert.equal(automated("Mozilla/5.0 (compatible; Googlebot/2.1)", false), true);
  assert.equal(automated("Mozilla/5.0 HeadlessChrome/140", false), true);
  assert.equal(automated("Mozilla/5.0 (iPhone) Safari/604.1", true), true);
  assert.equal(automated("Mozilla/5.0 (iPhone) Safari/604.1", false), false);
  assert.equal(automated(undefined, undefined), false);
});

test("a message needs a few letters and has an end", () => {
  assert.equal(feedbackReady("  hi  "), false);
  assert.equal(feedbackReady("It broke"), true);
  assert.equal(feedbackReady("x".repeat(2000)), true);
  assert.equal(feedbackReady("x".repeat(2001)), false);
  assert.equal(feedbackReady(null), false);
});

test("what goes along with a message is short and says nothing about a person", () => {
  const context = feedbackContext({ page: "play", format: "board", language: "da", width: 390.4, height: 844, agent: "A".repeat(500),
    build: "6801891", installed: true, errors: ["one", "", 3, "two", "three", "f".repeat(300)] });
  assert.deepEqual(Object.keys(context), ["page", "format", "language", "screen", "agent", "build", "installed", "errors"]);
  assert.equal(context.screen, "390 × 844");
  assert.equal(context.agent.length, 300);
  assert.deepEqual(context.errors.map((entry) => entry.length), [3, 5, 160]);
  assert.deepEqual(feedbackContext({ page: "elsewhere", language: "xx" }), {});
  assert.deepEqual(feedbackContext(), {});
  assert.ok(JSON.stringify(context).length < 3000);
});

test("a refused message says why", () => {
  assert.equal(feedbackProblem({ status: 400, message: "feedback_busy" }), "feedback.error.busy");
  assert.equal(feedbackProblem({ status: 429 }), "feedback.error.busy");
  assert.equal(feedbackProblem(new TypeError("Failed to fetch")), "account.error.offline");
  assert.equal(feedbackProblem({ name: "TimeoutError" }), "account.error.offline");
  assert.equal(feedbackProblem({ status: 500, message: "feedback_invalid" }), "account.error.generic");
  assert.equal(feedbackProblem(undefined), "account.error.generic");
});

test("a browser is named in two words", () => {
  assert.equal(browserName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"), "Safari · iOS");
  assert.equal(browserName("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36"), "Chrome · Android");
  assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0"), "Edge · Windows");
  assert.equal(browserName("Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0"), "Firefox · macOS");
  assert.equal(browserName(""), "");
  assert.equal(browserName(42), "");
});

test("a message is listed as it was sent, and a broken row is left out", () => {
  const row = { id: "11111111-1111-4111-8111-111111111111", created_at: "2026-12-14T20:41:00Z", kind: "bug", message: "It broke",
    contact: " maria@example.com ", done_at: null,
    context: { page: "play", format: "board", language: "en", screen: "390 × 844", build: "6801891", installed: true,
      agent: "Mozilla/5.0 (iPhone) Version/18.1 Safari/604.1", errors: ["boom", 4] } };
  assert.deepEqual(feedbackEntry(row), {
    id: row.id, kind: "bug", message: "It broke", contact: "maria@example.com", sent: Date.parse(row.created_at), done: false,
    page: "play", format: "board", language: "en", screen: "390 × 844", browser: "Safari · iOS", build: "6801891", installed: true,
    errors: ["boom"],
  });
  assert.equal(feedbackEntry({ ...row, done_at: "2026-12-15T08:00:00Z" }).done, true);
  // What a row may lack: an address, a context, a date that reads.
  const bare = feedbackEntry({ id: row.id, kind: "idea", message: "More games", created_at: "soon", context: "none" });
  assert.deepEqual([bare.contact, bare.sent, bare.page, bare.browser, bare.errors], ["", null, null, "", []]);
  for (const broken of [null, "text", { ...row, id: "7" }, { ...row, kind: "praise" }, { ...row, message: "" }, { ...row, message: 4 }]) {
    assert.equal(feedbackEntry(broken), null);
  }
});

const overview = {
  days: [{ day: "2026-12-13", visitors: 8, visits: 10, started: 3, finished: 2 }, { day: "2026-12-14", visitors: 4, visits: 5, started: 1, finished: 1 }],
  totals: { visitors: 12, visits: 15, started: 4, finished: 3 }, before: { visitors: 6, visits: 10, started: 4, finished: 1 },
  funnel: { visited: 15, opened: 9, played: 4, finished: 3 },
  games: [{ format: "board", opened: 6, drafts: 4, started: 3, finished: 2 }, { format: "poker", opened: 9 }],
  languages: [{ name: "en", count: 9 }, { name: "da", count: 6 }, { name: "xx", count: 3 }],
  devices: [{ name: "phone", count: 10 }, { name: "watch", count: 1 }],
  sources: [{ name: "", count: 8 }, { name: "instagram.com", count: 7 }, { name: "nobody", count: 0 }],
  countries: [{ name: "DK", count: 12 }, { name: "Denmark", count: 3 }],
  drafts: { ai: 3, surprise: 1, library: 0, failed: 1 }, refusals: [{ name: "error.timeout", count: 1 }],
  actions: { again: 1, save: 2, share: 1, shared_open: 0, signup: 1, language: 4, feedback: 1 },
  errors: [{ message: "boom", count: 2, visits: 2, last: "2026-12-14T10:00:00Z" }, { message: "", count: 1 }],
};

test("the overview is read into numbers and lists, whatever arrives", () => {
  const read = overviewOf(overview);
  assert.equal(read.days.length, 2);
  assert.deepEqual(read.totals, overview.totals);
  assert.deepEqual(read.games, [{ format: "board", opened: 6, drafts: 4, started: 3, finished: 2 }]);
  assert.deepEqual(read.languages.map(({ name }) => name), ["en", "da"]);
  assert.deepEqual(read.devices, [{ name: "phone", count: 10 }]);
  // A visit that came from nowhere is kept: it is the "direct" row.
  assert.deepEqual(read.sources, [{ name: "", count: 8 }, { name: "instagram.com", count: 7 }]);
  assert.deepEqual(read.countries, [{ name: "DK", count: 12 }]);
  assert.deepEqual(read.errors, [{ message: "boom", count: 2, last: Date.parse("2026-12-14T10:00:00Z") }]);
  assert.deepEqual(Object.keys(read.actions), actionNames);
  assert.deepEqual(Object.keys(read.drafts), draftSources);

  for (const nothing of [null, "text", {}, { days: "many" }]) assert.equal(overviewOf(nothing), null);
  // A bare answer is an overview of noughts, never a broken screen.
  const bare = overviewOf({ days: [{ day: "2026-12-14" }, { day: "today" }, null] });
  assert.deepEqual(bare.days, [{ day: "2026-12-14", visitors: 0, visits: 0, started: 0, finished: 0 }]);
  assert.deepEqual(bare.funnel, { visited: 0, opened: 0, played: 0, finished: 0 });
  assert.deepEqual([bare.games, bare.sources, bare.errors, bare.refusals], [[], [], [], []]);
  // Numbers that are not counts are noughts.
  assert.deepEqual(overviewOf({ days: [], totals: { visitors: -3, visits: "7", started: NaN, finished: 2.6 } }).totals,
    { visitors: 0, visits: 0, started: 0, finished: 3 });
});

test("no step of the way through the site holds more than the step before", () => {
  const read = overviewOf({ days: [], funnel: { visited: 10, opened: 14, played: 12, finished: 20 } });
  assert.deepEqual(read.funnel, { visited: 10, opened: 10, played: 10, finished: 10 });
  assert.deepEqual(Object.keys(read.funnel), funnelSteps);
});

test("a change is a share of what was before", () => {
  assert.equal(change(12, 10), .2);
  assert.equal(change(5, 10), -.5);
  assert.equal(change(0, 10), -1);
  assert.equal(change(7, 0), null);
});

test("a chart's scale ends on a round number", () => {
  for (const [largest, top] of [[0, 4], [3, 4], [4, 4], [5, 5], [7, 10], [12, 20], [38, 40], [62, 100], [100, 100], [101, 200], [450, 500], [2600, 4000]]) {
    assert.equal(scaleTop(largest), top, `largest ${largest}`);
    assert.ok(scaleTop(largest) >= largest);
  }
  assert.equal(scaleTop(undefined), 4);
});

test("an address opens the admin panel, with or without an invite", () => {
  assert.equal(adminLinkIn(""), null);
  assert.equal(adminLinkIn("?game=abcdefghjkmn"), null);
  assert.deepEqual(adminLinkIn("?admin"), { code: null });
  assert.deepEqual(adminLinkIn("?admin="), { code: null });
  const code = "Ab3_".repeat(8);
  assert.deepEqual(adminLinkIn(`?admin=${code}`), { code });
  // A full stop a chat added after the link is not part of the code.
  assert.deepEqual(adminLinkIn(`?admin=${code}.`), { code });
  assert.deepEqual(adminLinkIn("?admin=short"), { code: null });
  assert.deepEqual(adminLinkIn(`?admin=${"a".repeat(65)}`), { code: null });
  assert.deepEqual(adminLinkIn(`?admin=${"a".repeat(23)}%20or%201`), { code: null });
});

// The database checks every event again. What the site sends and what the database takes are the same lists.
test("the database takes the events, pages, games and languages the site sends", () => {
  const folder = new URL("../supabase/migrations/", import.meta.url);
  const all = readdirSync(folder).filter((name) => name.endsWith(".sql")).sort().map((name) => readFileSync(new URL(name, folder), "utf8"));
  const first = all.findIndex((text) => text.includes("create table public.site_events"));
  assert.ok(first >= 0, "the migration that makes the events table");
  // A later migration that changes a list of the events table has the last word: every list in it is a new one.
  const counting = all.slice(first).filter((text) => text.includes("site_events"));
  const lists = (text, column) => [...text.matchAll(new RegExp(`${column}'? in \\(([^)]*)\\)`, "g"))]
    .map((match) => match[1].split(",").map((part) => part.trim().replace(/^'|'$/g, "")));
  const listed = (column) => {
    const found = counting.map((text) => lists(text, column)).filter((list) => list.length).at(-1);
    assert.ok(found, `a check on ${column}`);
    // The table's check and the function that fills the table name the same things. A shorter list is a question
    // about some of them, as "started or finished" is.
    const whole = found.filter((list) => list.length === Math.max(...found.map((each) => each.length)));
    for (const list of whole) assert.deepEqual(list, whole[0], `the lists of ${column} in one migration`);
    return whole[0];
  };
  assert.deepEqual(listed("name"), eventNames);
  assert.deepEqual(listed("page"), eventPages);
  assert.deepEqual(listed("format"), eventFormats);
  assert.deepEqual(listed("language").sort(), languages.map(({ code }) => code).sort());
  assert.deepEqual(listed("kind"), feedbackKinds);
});

test("every game the library lists can be counted", async () => {
  const { formats } = await import("../src/game.mjs");
  const { partyFormats } = await import("../src/party.mjs");
  const { truthDareFormat } = await import("../src/truth-dare.mjs");
  const { dragonFormat } = await import("../src/dragon.mjs");
  const { auctionFormat } = await import("../src/auction.mjs");
  const { fireworksFormat } = await import("../src/fireworks.mjs");
  const { midnightFormat } = await import("../src/midnight.mjs");
  for (const format of [...Object.keys(formats), ...Object.keys(partyFormats), truthDareFormat, dragonFormat, auctionFormat, fireworksFormat, midnightFormat, "impostor", "friends", "bingo"]) {
    assert.ok(eventFormats.includes(format), format);
  }
  // A game that was taken out keeps its name for the numbers it left, and is no game of the library any more.
  const { groupFormats } = await import("../src/pages.mjs");
  const { default: english } = await import("../src/i18n/en.mjs");
  assert.deepEqual(retiredFormats, ["advent"]);
  for (const format of retiredFormats) {
    assert.ok(eventFormats.includes(format), format);
    assert.ok(!Object.values(groupFormats).flat().includes(format), format);
    assert.ok(english.ui[`format.${format}.name`], format);
  }
});
