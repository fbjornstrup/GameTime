import assert from "node:assert/strict";
import test from "node:test";
import {
  besides, boxSizes, canUndo, chosenKinds, createFireworksSession, defaultBox, everyBox, fireworksAction, fireworksFinished,
  fireworksFormat, fireworksNeeds, fireworksSoundFor, fireworksState, fireworksSummary, fireworkSips, lighter, lineKinds,
  maxFireworksPlayers, maxOwnLines, maxSkyLine, named, planBox, readOwnLines, rocketCount, seenLines,
} from "../src/fireworks.mjs";
import { createFireworksSounds, fireworksCues } from "../src/fireworks-sounds.mjs";
import english from "../src/i18n/en.mjs";
import { savedDraft, savedSession } from "../src/storage.mjs";

// A repeatable stand-in for Math.random.
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const friends = (count) => Array.from({ length: count }, (_, index) => `Friend ${index + 1}`);
const box = (options = {}, seed = 3, players = friends(4)) =>
  ({ ...createFireworksSession(players, { language: "en", ...options }, english.fireworks, sequence(seed)), id: "x" });
const act = (session, ...actions) => actions.reduce(fireworksAction, session);
const light = (session, times = 1) => act(session, ...Array.from({ length: times }, (_, index) => ({ type: "light", rocket: index % rocketCount })));
const stored = (session) => JSON.parse(JSON.stringify(session));

test("every box is full, starts with everyone and keeps the big one for the last quarter", () => {
  for (const size of boxSizes) for (const players of [2, 3, 4, 7, 12]) for (let seed = 1; seed <= 12; seed++) {
    const plan = box({ size }, seed, friends(players)).plan;
    const kinds = plan.map(({ kind }) => kind);
    const label = `${size} fireworks, ${players} friends, seed ${seed}: ${kinds}`;
    assert.equal(plan.length, size, label);
    assert.equal(kinds[0], "all", label);
    assert.equal(kinds.filter((kind) => kind === "battery").length, 1, label);
    const big = kinds.indexOf("battery");
    assert.ok(big >= Math.floor(size * 0.75) && big < size - 1, label);
    assert.equal(kinds.filter((kind) => kind === "dud").length, size / 12, label);
    assert.equal(kinds.filter((kind) => kind === "rule").length, size / 12, label);
    kinds.forEach((kind, index) => assert.notEqual(kind, kinds[index + 1], label));
    // Between two friends "the friends on either side" and "both of you" would be everyone.
    if (players === 2) assert.ok(!kinds.some((kind) => ["pair", "give", "sides"].includes(kind)), label);
  }
});

test("most of the box is drinking: only the duds and the rules pour nothing at once", () => {
  for (const size of boxSizes) {
    const kinds = planBox({ size, players: 5 }, sequence(4));
    const pours = kinds.filter((kind) => fireworkSips(kind) > 0 && kind !== "rule").length;
    assert.ok(pours / size > 0.8, `${pours} of ${size}`);
  }
  assert.equal(fireworkSips("battery"), 2);
  assert.equal(fireworkSips("dud"), 0);
});

test("the kinds the host leaves out are not in the box, and a box without any of them still plays", () => {
  for (const kind of chosenKinds) {
    const kinds = box({ size: 36, kinds: chosenKinds.filter((other) => other !== kind) }).plan.map((entry) => entry.kind);
    assert.ok(!kinds.includes(kind), kind);
  }
  const bare = box({ size: 36, kinds: [] });
  assert.ok(bare.plan.every(({ kind }) => everyBox.includes(kind)));
  assert.ok(savedSession(stored(bare)));
});

test("no line comes up twice in a box, and the next box brings others", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const first = light(box({ size: 24 }, seed), 24);
    const lines = first.plan.flatMap(({ text }) => text ? [text] : []);
    assert.equal(new Set(lines).size, lines.length);
    const second = box({ size: 12, seen: seenLines(first) }, seed + 40);
    const again = second.plan.filter(({ kind, text }) => text && kind !== "rule" && lines.includes(text));
    assert.deepEqual(again, [], "the second box has none of the first one's lines");
  }
});

test("the host's own lines are read one a line, once each, and fill a third of a box at most", () => {
  const read = readOwnLines("  Everyone who   was at the lake \n\neveryone who was at the lake\nEveryone called Bo\n", 24);
  assert.deepEqual(read, { lines: ["Everyone who was at the lake", "Everyone called Bo"], left: 0 });
  const many = Array.from({ length: 20 }, (_, index) => `Everyone who knows friend ${index}`).join("\n");
  assert.equal(readOwnLines(many, 12).lines.length, 4);
  assert.equal(readOwnLines(many, 12).left, 16);
  assert.equal(readOwnLines(many, 36).lines.length, maxOwnLines);
  assert.ok(readOwnLines("x".repeat(300), 24).lines[0].length <= maxSkyLine);
  const own = readOwnLines(many, 24).lines;
  for (const kinds of [chosenKinds, []]) {
    const session = box({ ownLines: own, kinds });
    assert.deepEqual(session.plan.filter((entry) => entry.own).map(({ text }) => text).sort(), [...own].sort(), "each is in the box once");
    assert.ok(savedSession(stored(session)));
  }
});

test("a stray rocket never lands on whoever lit it, and nobody is left out for long", () => {
  for (const count of [2, 3, 6, 12]) for (let seed = 1; seed <= 10; seed++) {
    const session = light(box({ size: 36 }, seed, friends(count)), 36);
    session.plan.forEach(({ kind, target }, index) => {
      if (kind === "lands" || kind === "pair") assert.notEqual(target, lighter(count, index));
    });
    if (count <= 6) assert.ok(fireworksState(session).hits.every((hits) => hits > 0), `${count} friends, seed ${seed}`);
  }
});

test("the friends light in turn, a tap names its turn, and the hour runs out with the box", () => {
  let session = box({ size: 12 });
  assert.equal(fireworksState(session).player, 0);
  assert.equal(fireworksState(session).minutes, 0);
  session = act(session, { type: "light", rocket: 2, turn: 0 });
  assert.equal(act(session, { type: "light", rocket: 1, turn: 0 }), session, "the second half of a double tap lights nothing");
  assert.equal(act(session, { type: "light", rocket: rocketCount, turn: 1 }), session, "a rocket that is not there lights nothing");
  assert.equal(fireworksState(session).player, 1);
  assert.equal(act(session, { type: "midnight" }), session, "midnight waits for the box");
  session = light(session, 11);
  const state = fireworksState(session);
  assert.ok(state.empty && !state.finished && state.player === null && state.minutes === 59);
  assert.equal(light(session), session, "an empty box has nothing left to light");
  const over = act(session, { type: "midnight" });
  assert.ok(fireworksFinished(over) && fireworksState(over).finished);
  assert.equal(act(over, { type: "undo" }), over);
});

test("a rule holds until the next one, and is only told apart once it has left the sky", () => {
  const session = box({ size: 36 });
  const rules = session.plan.flatMap(({ kind }, index) => kind === "rule" ? [index] : []);
  assert.ok(rules.length > 1);
  assert.equal(fireworksState(light(session, rules[0] + 1)).rule, null);
  assert.equal(fireworksState(light(session, rules[0] + 2)).rule, rules[0]);
  assert.equal(fireworksState(light(session, rules[1])).rule, rules[0]);
  assert.equal(fireworksState(light(session, rules[1] + 2)).rule, rules[1]);
});

test("undo takes back one firework at a time", () => {
  const start = box();
  assert.equal(canUndo(start), false);
  const two = light(start, 2);
  assert.equal(canUndo(two), true);
  assert.deepEqual(act(two, { type: "undo" }, { type: "undo" }).log, []);
});

test("the tally counts whose name was in the sky, and only a clear few are the rocket magnets", () => {
  const session = { ...box({ size: 12 }, 3, friends(4)), plan: [
    { kind: "all" }, { kind: "you" }, { kind: "sides" }, { kind: "lands", target: 1 }, { kind: "pair", target: 1 }, { kind: "dud" },
    { kind: "give" }, { kind: "who", text: "x" }, { kind: "all" }, { kind: "give" }, { kind: "battery" }, { kind: "all" },
  ] };
  const done = act(light(session, 12), { type: "midnight" });
  // Friend 2 lit their own (1), stood beside friend 3 (1), was hit by a stray (1) and drank with friend 1 (1).
  assert.deepEqual(fireworksState(done).hits, [1, 4, 0, 1]);
  assert.deepEqual(named(done, 2), besides(4, 2));
  const { rows, magnets } = fireworksSummary(done);
  assert.deepEqual(rows[0], { name: "Friend 2", hits: 4 });
  assert.deepEqual(magnets, ["Friend 2"]);
  const level = { ...session, plan: session.plan.map(() => ({ kind: "all" })) };
  assert.deepEqual(fireworksSummary(act(light(level, 12), { type: "midnight" })).magnets, [], "nobody hit, no magnet");
});

test("a level changed on the way keeps the box as it is", () => {
  const session = light(box({ drinks: "aperitif" }), 3);
  const dry = act(session, { type: "drinks", level: "dry" });
  assert.equal(dry.drinks, "dry");
  assert.equal(dry.plan, session.plan);
  assert.equal(act(session, { type: "drinks", level: "shots" }), session);
});

test("a firework is heard once: a reload, an undo and a new level are quiet", () => {
  const session = box();
  const kinds = { dud: "dud", battery: "battery", sides: "double", pair: "double" };
  let before = session;
  for (let index = 0; index < defaultBox; index++) {
    const after = light(before);
    assert.equal(fireworksSoundFor(before, after), kinds[session.plan[index].kind] ?? "burst");
    before = after;
  }
  assert.equal(fireworksSoundFor(before, act(before, { type: "undo" })), null);
  assert.equal(fireworksSoundFor(before, { ...before, drinks: "dry" }), null);
  assert.equal(fireworksSoundFor(null, before), null);
  assert.equal(fireworksSoundFor(before, act(before, { type: "midnight" })), "midnight");
  for (const cue of ["burst", "double", "battery", "dud", "tick", "last", "midnight"]) assert.ok(fireworksCues.includes ? fireworksCues.includes(cue) : fireworksCues[cue], cue);
  // Without a sound card the game is silent, never broken.
  assert.doesNotThrow(() => createFireworksSounds(() => { throw new Error("no audio"); }).play("burst"));
});

test("a game is saved and opened again as it was, and a broken save is not opened", () => {
  const session = light(box({ ownLines: ["Everyone called Bo"], size: 12 }), 5);
  assert.deepEqual(savedSession(stored(session)), stored(session));
  const breaks = {
    "one friend": { players: ["Anna"] }, "the same friend twice": { players: ["Anna", "Anna", "Bo", "Mia"] },
    "too many friends": { players: friends(maxFireworksPlayers + 1) }, "a level that is not there": { drinks: "shots" },
    "a size that is not there": { size: 13 }, "a short plan": { plan: session.plan.slice(1) }, "a kind that is not there": { kinds: ["quiz"] },
    "an unknown firework": { plan: session.plan.map((entry, index) => index ? entry : { kind: "bang" }) },
    "a line that is missing": { plan: session.plan.map((entry, index) => index ? entry : { kind: "who" }) },
    "a line that is too long": { plan: session.plan.map((entry, index) => index ? entry : { kind: "who", text: "x".repeat(maxSkyLine + 1) }) },
    "a target who is not there": { plan: session.plan.map((entry, index) => index ? entry : { kind: "lands", target: 9 }) },
    "a rocket that is not there": { log: [0, 7] }, "more lit than there are": { log: Array(13).fill(0) },
    "midnight too soon": { midnight: true }, "no log": { log: null },
  };
  for (const [name, patch] of Object.entries(breaks)) assert.equal(savedSession({ ...stored(session), ...patch }), null, name);
});

test("a draft's settings are kept when they can be used", () => {
  const draft = { size: 36, kinds: ["who"], ownText: "Everyone called Bo" };
  assert.deepEqual(savedDraft(fireworksFormat, { ...draft }), { ...savedDraft(fireworksFormat, {}), ...draft });
  const kept = savedDraft(fireworksFormat, { size: 40, kinds: ["quiz"], ownText: 7 });
  for (const field of ["size", "kinds", "ownText"]) assert.ok(!(field in kept), field);
});

test("the lines are for everyone at the table: no quiz, no dare, and the kinds that need them have enough", () => {
  assert.deepEqual(Object.keys(fireworksNeeds), lineKinds);
  for (const line of Object.values(english.fireworks).flat()) assert.ok(!/\?$/.test(line), line);
});
