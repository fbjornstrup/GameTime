import assert from "node:assert/strict";
import test from "node:test";
import english from "../src/i18n/en.mjs";
import {
  canUndo, cardDrinkers, cardKinds, cardReader, cardsPerHour, cardWinners, comingYear, createMidnightSession, isDecided,
  maxMidnightPlayers, midnightAction, midnightFinished, midnightFormat, midnightNeeds, midnightSoundFor, midnightState,
  midnightSummary, minutesLeft, newYearSeason, picksFriend, planCards, planKinds,
} from "../src/midnight.mjs";
import { createMidnightSounds, midnightCues } from "../src/midnight-sounds.mjs";
import { defaultDrinkLevel } from "../src/party.mjs";
import { savedSession } from "../src/storage.mjs";
import { sequence } from "./legacy.mjs";

const friends = ["Anna", "Mads", "Sofie"];
const eve = new Date(2026, 11, 31, 22, 0);
const start = (options = {}, seed = 1, players = friends) =>
  ({ ...createMidnightSession(players, { drinks: "house", language: "en", date: eve, ...options }, english.midnight, sequence(seed)), id: "x" });
const act = (session, ...actions) => actions.reduce(midnightAction, session);
// Settles the card that is up, the good way unless told otherwise.
const play = (session, { won = true, target = 0 } = {}) => {
  const { card } = midnightState(session);
  return act(session, { type: "reveal" }, { type: "settle", card, won, target });
};
const kindOf = (session) => session.cards[midnightState(session).card].kind;

test("the game is in the library from the first of December to the end of New Year's Day", () => {
  for (const day of [[2026, 11, 1], [2026, 11, 25], [2026, 11, 31], [2027, 0, 1]]) assert.equal(newYearSeason(new Date(...day)), true, String(day));
  for (const day of [[2026, 10, 30], [2027, 0, 2], [2027, 5, 31]]) assert.equal(newYearSeason(new Date(...day)), false, String(day));
  assert.equal(comingYear(eve), 2027);
  // Played on after midnight, it is still the same new year.
  assert.equal(comingYear(new Date(2027, 0, 1, 0, 30)), 2027);
});

test("the cards start with a look back, keep toasts for later and never repeat a kind at once", () => {
  for (const hours of [1, 2]) {
    for (let seed = 1; seed <= 60; seed++) {
      const kinds = planKinds(hours, sequence(seed));
      assert.equal(kinds.length, hours * cardsPerHour);
      assert.equal(kinds[0], "look");
      assert.ok(kinds.indexOf("toast") >= 3);
      kinds.forEach((kind, index) => assert.notEqual(kind, kinds[index - 1], `${seed}: ${kinds}`));
      assert.deepEqual([...new Set(kinds)].sort(), cardKinds.filter((kind) => kind !== "midnight").sort());
    }
    // Even with a die that always falls the same way the order keeps its rules.
    const stuck = planKinds(hours, () => 0);
    assert.equal(stuck.length, hours * cardsPerHour);
    stuck.forEach((kind, index) => assert.notEqual(kind, stuck[index - 1]));
  }
  const cards = planCards(english.midnight, 2, sequence(4));
  assert.equal(cards.length, 25);
  assert.equal(cards.at(-1).kind, "midnight");
  const texts = cards.slice(0, -1).map((card) => card.question ?? card.text);
  assert.equal(new Set(texts).size, texts.length, "no card twice");
  assert.throws(() => planCards({ ...english.midnight, look: [] }), RangeError);
  for (const [kind, need] of Object.entries(midnightNeeds)) assert.ok(english.midnight[kind].length >= need, kind);
});

test("a game takes two to twelve friends and counts down to the coming year", () => {
  const session = start();
  assert.equal(session.format, midnightFormat);
  assert.equal(session.year, 2027);
  assert.throws(() => createMidnightSession(["Solo"], {}, english.midnight), RangeError);
  assert.throws(() => createMidnightSession(Array.from({ length: maxMidnightPlayers + 1 }, (_, index) => `F${index}`), {}, english.midnight), RangeError);
  assert.equal(start({ hours: 7 }).hours, 1);
  assert.equal(start({ drinks: "bucket" }).drinks, defaultDrinkLevel);
});

test("every card moves the clock five minutes, and the last one is midnight", () => {
  const hour = start();
  assert.deepEqual([0, 1, 11, 12].map((card) => minutesLeft(hour, card)), [60, 55, 5, 0]);
  assert.equal(minutesLeft(start({ hours: 2 }), 0), 120);
  assert.equal(minutesLeft(start({ hours: 2 }), 24), 0);
});

test("the friends take turns, and a card says who hands out and who drinks", () => {
  const session = start();
  const at = (kind) => session.cards.findIndex((card) => card.kind === kind);
  for (const kind of ["look", "vow", "quiz"]) {
    const card = at(kind);
    assert.deepEqual(cardWinners(session, card, { won: true }), [cardReader(session, card)]);
    assert.deepEqual(cardDrinkers(session, card, { won: true }), []);
    assert.deepEqual(cardWinners(session, card, { won: false }), []);
    assert.deepEqual(cardDrinkers(session, card, { won: false }), [cardReader(session, card)]);
  }
  for (const kind of ["point", "crowd"]) {
    assert.deepEqual(cardDrinkers(session, at(kind), { target: 2 }), [2]);
    assert.deepEqual(cardDrinkers(session, at(kind), { target: null }), []);
  }
  for (const kind of ["toast", "midnight"]) assert.deepEqual(cardDrinkers(session, at(kind), {}), [0, 1, 2]);
  assert.equal(cardReader(session, 4), 1);
});

test("a card is settled once, on the card it was made on, and a question only after its answer", () => {
  let session = start();
  const next = act(session, { type: "settle", card: 0, won: true });
  assert.equal(midnightState(next).card, 1);
  // The second tap of a double tap still names the first card.
  assert.equal(act(next, { type: "settle", card: 0, won: true }), next);
  assert.equal(act(session, { type: "settle", card: 0 }), session, "a story is told or passed");
  assert.equal(act(session, { type: "reveal" }), session, "only a question has an answer");
  while (kindOf(session) !== "quiz") session = play(session);
  const { card } = midnightState(session);
  assert.equal(act(session, { type: "settle", card, won: true }), session);
  assert.equal(midnightState(act(session, { type: "reveal" }, { type: "settle", card, won: true })).card, card + 1);
  while (!picksFriend(kindOf(session))) session = play(session);
  const here = midnightState(session).card;
  assert.equal(act(session, { type: "settle", card: here, target: 9 }), session);
  assert.equal(midnightState(act(session, { type: "settle", card: here, target: null })).card, here + 1);
});

test("undo brings the last card back, a question with its answer showing", () => {
  let session = start();
  assert.equal(canUndo(session), false);
  while (kindOf(session) !== "quiz") session = play(session);
  const asked = act(session, { type: "reveal" });
  const back = act(play(session, { won: false }), { type: "undo" });
  assert.deepEqual(back, asked);
  assert.equal(midnightState(back).revealed, true);
  assert.equal(act(session, { type: "undo" }).log.length, session.log.length - 1);
});

test("the night ends after midnight, with its stars and what the table foretold", () => {
  let session = start();
  while (!midnightState(session).midnight) {
    const { player } = midnightState(session);
    session = play(session, { won: player === 1, target: 2 });
  }
  assert.equal(midnightFinished(session), false);
  const done = act(session, { type: "settle", card: 12 });
  assert.equal(midnightFinished(done), true);
  assert.equal(midnightState(done).player, null);
  assert.equal(act(done, { type: "undo" }), done);
  const summary = midnightSummary(done);
  assert.deepEqual(summary.stars, ["Mads"]);
  assert.equal(summary.rows[0].name, "Mads");
  assert.equal(summary.foretold.length, 2);
  assert.ok(summary.foretold.every(({ text, name }) => name === "Sofie" && english.midnight.point.includes(text)));
  // A night on which nobody won a card has no star, and a tie foretells nothing.
  let quiet = start();
  while (!midnightFinished(quiet)) quiet = play(quiet, { won: false, target: null });
  assert.deepEqual(midnightSummary(quiet).stars, []);
  assert.deepEqual(midnightSummary(quiet).foretold, []);
});

test("a saved game opens where it was, and one that does not fit is not opened", () => {
  let session = start({ hours: 2 });
  while (true) {
    const copy = JSON.parse(JSON.stringify(session));
    assert.deepEqual(savedSession(copy), session);
    if (midnightFinished(session)) break;
    session = play(session);
  }
  const good = JSON.parse(JSON.stringify(play(start())));
  const broken = (patch) => savedSession({ ...good, ...patch });
  assert.ok(broken({}));
  assert.equal(broken({ hours: 2 }), null);
  assert.equal(broken({ year: "2027" }), null);
  assert.equal(broken({ players: ["Anna", "Anna"] }), null);
  assert.equal(broken({ cards: good.cards.slice(1) }), null);
  assert.equal(broken({ cards: good.cards.map((card) => ({ ...card, kind: "midnight" })) }), null);
  assert.equal(broken({ cards: good.cards.map((card) => ({ ...card, text: "" })) }), null);
  assert.equal(broken({ log: [{ target: 1 }] }), null);
  assert.equal(broken({ log: Array(14).fill({ won: true }) }), null);
  assert.equal(broken({ language: "klingon" }), null);
  const bad = { ...good, log: [{}] };
  assert.equal(midnightState(bad), null);
  assert.equal(midnightAction(bad, { type: "reveal" }), bad);
});

test("a level can be changed during the game", () => {
  assert.equal(act(start(), { type: "drinks", level: "dry" }).drinks, "dry");
  const session = start();
  assert.equal(act(session, { type: "drinks", level: "bucket" }), session);
});

test("a change is heard, a reload or an undo is not", () => {
  const session = start();
  assert.equal(midnightSoundFor(session, play(session)), "win");
  assert.equal(midnightSoundFor(session, play(session, { won: false })), "drink");
  assert.equal(midnightSoundFor(play(session), session), null);
  assert.equal(midnightSoundFor(null, session), null);
  assert.equal(midnightSoundFor(session, { ...play(session), id: "y" }), null);
  let last = session;
  const heard = new Set();
  while (!midnightFinished(last)) {
    const shown = act(last, { type: "reveal" });
    if (shown !== last) heard.add(midnightSoundFor(last, shown));
    const next = play(last, { target: null });
    heard.add(midnightSoundFor(shown, next));
    last = next;
  }
  for (const cue of ["win", "toast", "tick", "reveal", "midnight", "end"]) assert.ok(heard.has(cue), cue);
  for (const cue of heard) assert.ok(midnightCues.includes(cue), cue);
  const sounds = createMidnightSounds(undefined);
  for (const cue of midnightCues) assert.doesNotThrow(() => sounds.play(cue));
  assert.ok(isDecided("look") && !isDecided("point"));
});
