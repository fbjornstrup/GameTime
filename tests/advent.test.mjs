import assert from "node:assert/strict";
import test from "node:test";
import {
  adventAction, adventDoors, adventFinished, adventFormat, adventSoundFor, adventState, adventSummary, canUndo,
  christmasSeason, createAdventSession, doorDrinkers, doorWinners, maxAdventPlayers, needsFriend, nextFriend, opener,
  planDoors, planKinds,
} from "../src/advent.mjs";
import { adventCues, createAdventSounds } from "../src/advent-sounds.mjs";
import english from "../src/i18n/en.mjs";
import { savedSession } from "../src/storage.mjs";

// A repeatable stand-in for Math.random.
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const players = ["Anna", "Mads", "Sofie"];
const calendar = (options = {}, seed = 3) =>
  ({ ...createAdventSession(players, { drinks: "house", language: "en", ...options }, english.advent, sequence(seed)), id: "x" });
const act = (session, ...actions) => actions.reduce(adventAction, session);

// Does the door in turn the way a table would: opens it, shows the answer where there is one, and settles it.
function play(session, entry = {}) {
  const { door } = adventState(session);
  const { kind } = session.doors[door];
  let next = act(session, { type: "open", door });
  if (kind === "quiz" || kind === "finale") next = act(next, { type: "reveal" });
  const settle = kind === "quiz" ? { result: "right" } : kind === "task" ? { result: "done" }
    : kind === "finale" ? { winners: [0] } : needsFriend(session.doors[door]) ? { target: (opener(session, door) + 1) % 3 } : {};
  return act(next, { type: "settle", ...settle, ...entry });
}

test("the calendar is in the library from the first of November to Twelfth Night", () => {
  assert.equal(christmasSeason(new Date(2026, 10, 1)), true);
  assert.equal(christmasSeason(new Date(2026, 11, 24)), true);
  assert.equal(christmasSeason(new Date(2027, 0, 6)), true);
  assert.equal(christmasSeason(new Date(2027, 0, 7)), false);
  assert.equal(christmasSeason(new Date(2027, 9, 31)), false);
  assert.equal(christmasSeason(new Date(2027, 6, 1)), false);
});

test("twenty-three doors before Christmas Eve hold the planned mix, gently at first and never coal or a prank twice in a row", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const kinds = planKinds(sequence(seed));
    assert.equal(kinds.length, adventDoors - 1);
    assert.equal(kinds[0], "quiz", "the first door is a question");
    const count = (kind) => kinds.filter((entry) => entry === kind).length;
    assert.deepEqual([count("quiz"), count("task"), count("everyone"), count("gift"), count("coal"), count("nisse")], [9, 5, 3, 2, 2, 2]);
    assert.ok(!kinds.slice(0, 3).includes("coal"), "no coal in the first three doors");
    assert.ok(!kinds.slice(0, 2).includes("nisse"), "no prank in the first two doors");
    kinds.forEach((kind, index) => {
      if (kind === "coal" || kind === "nisse") assert.notEqual(kinds[index - 1], kind, `seed ${seed}: two ${kind} in a row`);
    });
  }
});

test("a calendar plans its doors with their texts, door 24 last, and hangs them in a jumbled order", () => {
  const doors = planDoors(english.advent, sequence(5));
  assert.equal(doors.length, adventDoors);
  assert.equal(doors.at(-1).kind, "finale");
  assert.ok(english.advent.finale.some(({ question }) => question === doors.at(-1).question));
  const questions = doors.filter(({ kind }) => kind === "quiz").map(({ question }) => question);
  assert.equal(new Set(questions).size, questions.length, "no question twice");
  const pranks = doors.filter(({ kind }) => kind === "nisse").map(({ trick }) => trick);
  assert.equal(new Set(pranks).size, pranks.length, "two different pranks");
  assert.throws(() => planDoors({ quiz: [], task: [], everyone: [], finale: [] }, sequence(1)), RangeError);

  const session = calendar();
  assert.equal(session.format, adventFormat);
  assert.deepEqual([...session.layout].sort((a, b) => a - b), [...Array(adventDoors).keys()]);
  assert.notDeepEqual(session.layout, [...Array(adventDoors).keys()], "the doors are jumbled");
  assert.throws(() => createAdventSession(["Solo"], {}, english.advent), RangeError);
  assert.throws(() => createAdventSession(Array.from({ length: maxAdventPlayers + 1 }, (_, index) => `F${index}`), {}, english.advent), RangeError);
});

test("the friends open the doors in turn and only the door in turn opens", () => {
  let session = calendar();
  assert.deepEqual([opener(session, 0), opener(session, 1), opener(session, 2), opener(session, 3)], [0, 1, 2, 0]);
  assert.equal(nextFriend(session, 2), 0);
  assert.equal(act(session, { type: "open", door: 5 }), session, "a door out of turn stays shut");
  assert.equal(act(session, { type: "settle", result: "right" }), session, "a shut door is not settled");
  session = act(session, { type: "open", door: 0 });
  assert.equal(adventState(session).open, true);
  assert.equal(act(session, { type: "settle", result: "right" }), session, "a question is answered before it is scored");
  session = act(session, { type: "reveal" }, { type: "settle", result: "right" });
  const state = adventState(session);
  assert.deepEqual([state.door, state.player, state.open, state.won], [1, 1, false, [1, 0, 0]]);
});

test("every kind of door says who wins it and who drinks", () => {
  const session = calendar();
  session.doors = session.doors.map((door, index) => index === adventDoors - 1 ? door : { ...door });
  const at = (kind, trick) => session.doors.findIndex((door) => door.kind === kind && (!trick || door.trick === trick));
  const quiz = at("quiz");
  assert.deepEqual(doorWinners(session, quiz, { result: "right" }), [opener(session, quiz)]);
  assert.deepEqual(doorDrinkers(session, quiz, { result: "wrong" }), [opener(session, quiz)]);
  const task = at("task");
  assert.deepEqual(doorDrinkers(session, task, { result: "pass" }), [opener(session, task)]);
  const everyone = at("everyone");
  assert.deepEqual(doorDrinkers(session, everyone, { target: 2 }), [2]);
  assert.deepEqual(doorDrinkers(session, everyone, { target: null }), []);
  assert.deepEqual(doorWinners(session, at("gift"), {}), [opener(session, at("gift"))]);
  assert.deepEqual(doorDrinkers(session, at("coal"), {}), [opener(session, at("coal"))]);
  assert.deepEqual(doorWinners(session, adventDoors - 1, { winners: [0, 2] }), [0, 2]);

  const toast = { ...session, doors: session.doors.map((door) => door.kind === "nisse" ? { ...door, trick: "toast" } : door) };
  assert.deepEqual(doorDrinkers(toast, at("nisse"), {}), [0, 1, 2]);
  const left = { ...session, doors: session.doors.map((door) => door.kind === "nisse" ? { ...door, trick: "left" } : door) };
  assert.deepEqual(doorDrinkers(left, at("nisse"), {}), [nextFriend(left, opener(left, at("nisse")))]);
  const buddy = { ...session, doors: session.doors.map((door) => door.kind === "nisse" ? { ...door, trick: "buddy" } : door) };
  const prank = at("nisse");
  assert.deepEqual(doorDrinkers(buddy, prank, { target: (opener(buddy, prank) + 1) % 3 }),
    [opener(buddy, prank), (opener(buddy, prank) + 1) % 3]);
});

test("a door that needs a friend is settled with one, and a buddy is never the opener", () => {
  let session = calendar();
  session = { ...session, doors: session.doors.map((door) => door.kind === "nisse" ? { ...door, trick: "buddy" } : door) };
  while (session.doors[adventState(session).door].kind !== "nisse") session = play(session);
  const { door } = adventState(session);
  const open = act(session, { type: "open", door });
  assert.equal(act(open, { type: "settle" }), open, "a buddy must be picked");
  assert.equal(act(open, { type: "settle", target: opener(session, door) }), open, "the opener is not their own buddy");
  assert.equal(act(open, { type: "settle", target: 9 }), open);
  assert.equal(adventState(act(open, { type: "settle", target: (opener(session, door) + 1) % 3 })).door, door + 1);

  let table = calendar();
  while (table.doors[adventState(table).door].kind !== "everyone") table = play(table);
  const stuck = act(table, { type: "open", door: adventState(table).door });
  assert.equal(adventState(act(stuck, { type: "settle", target: null })).door, adventState(table).door + 1, "nobody got stuck");
});

test("the night ends on Christmas Eve with every closest guess, and its Santa is whoever won the most doors", () => {
  let replayed = calendar();
  while (adventState(replayed).door < adventDoors - 1) replayed = play(replayed);
  const eve = act(replayed, { type: "open", door: adventDoors - 1 }, { type: "reveal" });
  assert.equal(act(eve, { type: "settle", winners: [1, 1] }), eve, "a friend is ticked once");
  const done = act(eve, { type: "settle", winners: [2, 0] });
  assert.equal(adventFinished(done), true);
  assert.deepEqual(done.log.at(-1), { winners: [0, 2] });
  assert.equal(act(done, { type: "open", door: 0 }), done);

  const summary = adventSummary(done);
  assert.equal(summary.rows.length, 3);
  assert.ok(summary.rows.every((row, index) => index === 0 || summary.rows[index - 1].won >= row.won), "most doors first");
  const best = summary.rows[0].won;
  assert.deepEqual(summary.santas, summary.rows.filter(({ won }) => won === best).map(({ name }) => name));
});

test("nobody is Santa on a night when no door was won, and the coal collector found coal twice", () => {
  let session = calendar();
  while (!adventFinished(session)) {
    const { door } = adventState(session);
    const { kind } = session.doors[door];
    session = play(session, kind === "quiz" ? { result: "wrong" } : kind === "task" ? { result: "pass" } : kind === "finale" ? { winners: [] } : {});
  }
  const gifts = session.doors.filter(({ kind }) => kind === "gift").length;
  const summary = adventSummary(session);
  assert.equal(summary.rows.reduce((sum, { won }) => sum + won, 0), gifts, "only the gifts were won");
  const coal = session.doors.map((door, index) => door.kind === "coal" ? opener(session, index) : null).filter((friend) => friend !== null);
  assert.equal(summary.sooty, coal[0] === coal[1] ? players[coal[0]] : null);
});

test("undo opens the last door again, its answer showing, until the next door is opened", () => {
  let session = calendar();
  assert.equal(canUndo(session), false);
  session = play(session);
  assert.equal(canUndo(session), true);
  const back = act(session, { type: "undo" });
  assert.deepEqual([back.log.length, back.open, back.revealed], [0, true, true]);
  assert.equal(adventState(act(back, { type: "settle", result: "wrong" })).won[0], 0);
  const opened = act(session, { type: "open", door: 1 });
  assert.equal(canUndo(opened), false);
  assert.equal(act(opened, { type: "undo" }), opened);
});

test("a level changed mid-game applies at once, and a log that does not fit its doors is refused", () => {
  const session = calendar();
  assert.equal(act(session, { type: "drinks", level: "last" }).drinks, "last");
  assert.equal(act(session, { type: "drinks", level: "shots" }).drinks, "house");
  const broken = { ...session, log: [{ result: "maybe" }] };
  assert.equal(adventState(broken), null);
  assert.equal(adventAction(broken, { type: "open", door: 1 }), broken);
});

test("a calendar is saved and opened again at every step, and a damaged one is ignored", () => {
  const stored = (value) => JSON.parse(JSON.stringify(value));
  let session = calendar();
  for (let step = 0; step < adventDoors; step++) {
    assert.ok(savedSession(stored(session)), `before door ${step + 1}`);
    const open = act(session, { type: "open", door: step });
    assert.ok(savedSession(stored(open)), `door ${step + 1} open`);
    session = play(session);
  }
  assert.ok(savedSession(stored(session)), "the finished calendar");
  const damaged = [
    { ...session, players: ["Solo"] },
    { ...session, players: Array.from({ length: 13 }, (_, index) => `F${index}`) },
    { ...session, drinks: "shots" },
    { ...session, language: "xx" },
    { ...session, doors: session.doors.slice(1) },
    { ...session, doors: session.doors.map((door, index) => index === 0 ? { ...door, answer: "" } : door) },
    { ...session, doors: session.doors.map((door, index) => index === 0 ? { ...door, question: "x".repeat(300) } : door) },
    { ...session, doors: session.doors.map((door) => door.kind === "nisse" ? { ...door, trick: "fire" } : door) },
    { ...session, doors: session.doors.map((door, index) => index === 23 ? { kind: "gift" } : door) },
    { ...session, layout: session.layout.map(() => 0) },
    { ...session, log: [...session.log, {}] },
    { ...session, log: session.log.map((entry, index) => index === 0 ? { result: "perhaps" } : entry) },
    { ...session, open: "yes" },
  ];
  for (const value of damaged) assert.equal(savedSession(stored(value)), null);
});

test("the calendar's sounds follow the game, and a reload or another game stays quiet", () => {
  const session = calendar();
  const opened = act(session, { type: "open", door: 0 });
  assert.equal(adventSoundFor(session, opened), "door");
  const revealed = act(opened, { type: "reveal" });
  assert.equal(adventSoundFor(opened, revealed), "reveal");
  assert.equal(adventSoundFor(revealed, act(revealed, { type: "settle", result: "right" })), "win");
  assert.equal(adventSoundFor(revealed, act(revealed, { type: "settle", result: "wrong" })), "drink");
  assert.equal(adventSoundFor(session, { ...opened, id: "y" }), null);
  assert.equal(adventSoundFor(null, session), null);
  let coal = session;
  while (coal.doors[adventState(coal).door].kind !== "coal") coal = play(coal);
  assert.equal(adventSoundFor(coal, act(coal, { type: "open", door: adventState(coal).door })), "coal");
  let last = session;
  while (adventState(last).door < adventDoors - 1) last = play(last);
  const eve = act(last, { type: "open", door: adventDoors - 1 });
  assert.equal(adventSoundFor(last, eve), "finale");
  const ended = act(eve, { type: "reveal" }, { type: "settle", winners: [] });
  assert.equal(adventSoundFor(act(eve, { type: "reveal" }), ended), "end");

  const sounds = createAdventSounds(undefined);
  for (const cue of adventCues) assert.doesNotThrow(() => sounds.play(cue));
});
