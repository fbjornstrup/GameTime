import assert from "node:assert/strict";
import test from "node:test";
import { canPlay, formats, gameContent, hasGameShape, itemCount, repeatedItems } from "../src/game.mjs";
import { library, surpriseGame } from "../src/surprise.mjs";
import { savedDraft, savedSession } from "../src/storage.mjs";
import {
  canUndoTopTen, createTopTenSession, listSize, offList, placePoints, rankedBy, roundsOf, sameRanking, tidyList, topTenAction,
  topTenFinished, topTenFormat, topTenRounds, topTenSoundFor, topTenState, validList, validTopTenSession,
} from "../src/top10.mjs";

const game = { title: "Top 10 Mix", items: library.lists.slice(0, 5) };
const start = (names = ["Ben", "Mia", "Leo"]) => createTopTenSession(game, names);
const play = (session, ...actions) => actions.reduce(topTenAction, session);
const reveal = (session) => topTenAction(session, { type: "reveal", round: session.round });
// A round as an earlier build could save it, which showed the list a place at a time: only some places showing.
const partShown = (session, count) => ({ ...session, shown: session.shown.map((shown, index) => index === session.round ? count : shown) });
const pick = (session, team, place) => topTenAction(session, { type: "pick", round: session.round, team, place });
const next = (session) => topTenAction(session, { type: "next", round: session.round });
const scores = (session) => session.teams.map(({ score }) => score);
const copy = (value) => JSON.parse(JSON.stringify(value));

test("a place on the list is its points, and anything below tenth is nothing", () => {
  assert.deepEqual([1, 6, 8, 10].map(placePoints), [1, 6, 8, 10]);
  for (const place of [0, 11, 12, 16, -1, 1.5, null, undefined, "3"]) assert.equal(placePoints(place), 0, String(place));
});

test("a Top 10 game is five rounds of ten, and one of the games the builder makes", () => {
  assert.deepEqual(formats[topTenFormat], { label: "question", count: 5 });
  assert.ok(canPlay(topTenFormat, game));
  const [first] = game.items;
  assert.ok(validList(first));
  assert.ok(validList({ question: first.question, answers: first.answers }), "the source and the places outside are optional");
  assert.ok(!validList({ ...first, answers: first.answers.slice(0, 9) }));
  assert.ok(!validList({ ...first, answers: [...first.answers.slice(0, 9), first.answers[0]] }), "an entry twice");
  assert.ok(!validList({ ...first, answers: [...first.answers.slice(0, 9), `The ${first.answers[0]}`] }), "an entry twice, with an article");
  assert.ok(!validList({ ...first, outside: [first.answers[3]] }), "a place outside the list is none of the ten");
  assert.ok(!validList({ ...first, outside: ["A", "B", "C", "D"] }));
  assert.ok(!validList({ ...first, answers: [...first.answers.slice(0, 9), "x".repeat(61)] }));
  assert.ok(!validList({ ...first, source: "x".repeat(81) }));
  assert.ok(!validList({ ...first, question: " " }));
  // A draft with blank fields has the shape of a game but cannot be played.
  const blank = { title: "", items: game.items.map((item, index) => index ? item : { ...item, answers: Array(10).fill("") }) };
  assert.ok(hasGameShape(topTenFormat, blank) && !canPlay(topTenFormat, blank));
  assert.deepEqual(gameContent(topTenFormat, { ...game, extra: 1, items: game.items.map((item) => ({ ...item, more: true })) }), game);
});

test("one press shows the whole list, and only then is a round scored and closed", () => {
  let session = start();
  assert.equal(topTenState(session).shown, 0);
  assert.equal(pick(session, 0, 1), session, "nothing to tap before the list is out");
  assert.equal(pick(session, 0, offList), session, "and nobody is off a list that is not out");
  assert.equal(next(session), session, "a round is not left before its list is out");
  session = reveal(session);
  assert.deepEqual([topTenState(session).shown, topTenState(session).full], [listSize, true]);
  assert.equal(reveal(session), session, "a second press does nothing");
  session = next(pick(session, 0, 2));
  assert.deepEqual([session.round, topTenState(session).shown, scores(session)], [1, 0, [2, 0, 0]]);
  assert.equal(topTenAction(session, { type: "reveal", round: 0 }), session, "an action names the round it was made on");
});

test("a game saved while the list came a place at a time plays on: the same press shows the rest", () => {
  let session = partShown(start(), 2);
  assert.ok(validTopTenSession(copy(session)));
  assert.ok(!topTenState(session).full);
  assert.equal(pick(session, 0, 3), session, "third place is not showing yet");
  assert.equal(pick(session, 0, offList), session);
  assert.equal(next(session), session);
  session = pick(session, 0, 2);
  assert.deepEqual(scores(session), [2, 0, 0]);
  assert.ok(validTopTenSession(copy(session)));
  session = reveal(session);
  assert.ok(topTenState(session).full && validTopTenSession(copy(session)));
  assert.deepEqual(scores(session), [2, 0, 0]);
});

test("the game asks about one player at a time: a place, or an answer that was not on the list", () => {
  let session = reveal(start());
  assert.deepEqual(topTenState(session).waiting, [0, 1, 2], "in the order the players were entered");
  session = pick(session, 0, 7);
  assert.deepEqual(topTenState(session).waiting, [1, 2]);
  session = pick(session, 1, offList);
  assert.deepEqual([topTenState(session).waiting, scores(session), session.picks[0]], [[2], [7, 0, 0], [7, offList, null]]);
  assert.ok(validTopTenSession(copy(session)), "an answer that was not on the list is saved as one");
  assert.deepEqual(topTenState(session).holders.flat(), [0], "and holds no place");
  session = pick(session, 2, 7);
  assert.deepEqual([topTenState(session).waiting, topTenState(session).holders[6]], [[], [0, 2]]);
  // Putting an answer right: off the list after all, on it after all, and taken back.
  session = pick(session, 0, offList);
  assert.deepEqual(scores(session), [0, 0, 7]);
  session = pick(session, 1, 10);
  assert.deepEqual(scores(session), [0, 10, 7]);
  session = pick(session, 0, offList);
  assert.deepEqual([session.picks[0][0], topTenState(session).waiting], [null, [0]], "the same tap again takes it back");
  session = topTenAction(session, { type: "undo" });
  assert.equal(session.picks[0][0], offList, "and Undo brings it back");
  assert.ok(validTopTenSession(copy(session)));
});

test("the host taps a place and then a team: the place is the score, and several teams may share it", () => {
  let session = reveal(start());
  session = play(session, { type: "pick", round: 0, team: 0, place: 8 }, { type: "pick", round: 0, team: 1, place: 8 },
    { type: "pick", round: 0, team: 2, place: 1 });
  assert.deepEqual(scores(session), [8, 8, 1]);
  assert.deepEqual(topTenState(session).holders[7], [0, 1]);
  assert.deepEqual(topTenState(session).holders[0], [2]);
  // A team that was not on the list, or passed, is simply not tapped.
  session = next(session);
  session = pick(reveal(session), 1, 10);
  assert.deepEqual(scores(session), [8, 18, 1]);
  assert.deepEqual(topTenState(session).earned.slice(0, 2), [[8, 8, 1], [0, 10, 0]]);
});

test("a correction never counts twice: the same tap takes a score back and another place moves it", () => {
  let session = pick(reveal(start()), 0, 6);
  assert.deepEqual(scores(session), [6, 0, 0]);
  session = pick(session, 0, 9);
  assert.deepEqual(scores(session), [9, 0, 0], "moved, not added");
  assert.deepEqual(session.picks[0], [9, null, null]);
  session = pick(session, 0, 9);
  assert.deepEqual(scores(session), [0, 0, 0], "the same tap again takes it back");
  for (const bad of [{ team: 3, place: 1 }, { team: -1, place: 1 }, { team: 0, place: -1 }, { team: 0, place: 11 }, { team: 0.5, place: 2 }]) {
    assert.equal(topTenAction(session, { type: "pick", round: 0, ...bad }), session);
  }
});

test("Undo takes the last score back, one at a time, and shows the round it was made on", () => {
  let session = start();
  assert.ok(!canUndoTopTen(session));
  session = pick(pick(reveal(session), 0, 4), 1, 7);
  session = pick(session, 0, 5);
  assert.deepEqual(scores(session), [5, 7, 0]);
  session = topTenAction(session, { type: "undo" });
  assert.deepEqual(scores(session), [4, 7, 0], "the move is taken back, not the answer");
  session = next(session);
  assert.equal(session.round, 1);
  session = topTenAction(session, { type: "undo" });
  assert.equal(session.round, 0, "back on the round the score was given on");
  assert.deepEqual(scores(session), [4, 0, 0]);
  session = topTenAction(session, { type: "undo" });
  assert.deepEqual(scores(session), [0, 0, 0]);
  assert.ok(!canUndoTopTen(session));
  assert.equal(topTenAction(session, { type: "undo" }), session);
  assert.equal(session.shown[0], listSize, "the list stays out");
});

test("the host can step back a round and forward again without losing anything", () => {
  let session = next(pick(reveal(start()), 2, 10));
  session = pick(partShown(session, 4), 0, 3);
  const there = session;
  assert.equal(topTenAction(start(), { type: "back", round: 0 }).round, 0, "no round before the first");
  session = topTenAction(session, { type: "back", round: 1 });
  assert.equal(session.round, 0);
  assert.ok(topTenState(session).full);
  assert.ok(validTopTenSession(copy(session)), "a round part shown may wait behind the one on the table");
  session = pick(session, 1, 2);
  session = next(session);
  assert.equal(session.round, 1);
  assert.equal(topTenState(session).shown, 4, "the later round is as it was left");
  assert.deepEqual(scores(session), [3, 2, 10]);
  assert.deepEqual(session.picks[1], there.picks[1]);
});

function finished(picks) {
  let session = start();
  for (const round of picks) {
    session = reveal(session);
    round.forEach((place, team) => { if (place) session = pick(session, team, place); });
    session = next(session);
  }
  return session;
}

test("the game ends after the last round with every team's points, and all joint winners in front", () => {
  const session = finished([[10, 3, null], [null, 7, 1], [5, null, null], [null, 5, 2], [null, null, 9]]);
  assert.ok(topTenFinished(session));
  assert.ok(topTenState(session).over);
  assert.deepEqual(scores(session), [15, 15, 12]);
  const best = Math.max(...scores(session));
  assert.deepEqual(session.teams.filter(({ score }) => score === best).map(({ name }) => name), ["Ben", "Mia"]);
  assert.deepEqual(topTenState(session).earned.map((round) => round[0]), [10, 0, 5, 0, 0]);
  // Back from the results is the last round, and a score changed there counts.
  const back = topTenAction(session, { type: "back", round: session.round });
  assert.equal(back.round, 4);
  assert.deepEqual(scores(next(pick(back, 2, 10))), [15, 15, 13]);
  assert.equal(next(session), session);
  // A game nobody scored in ends all the same.
  assert.deepEqual(scores(finished([[], [], [], [], []])), [0, 0, 0]);
});

test("a reload comes back to the same place in the game", () => {
  let session = next(pick(pick(reveal(start(["A", "B", "C", "D", "E", "F", "G", "H", "I"])), 0, 8), 8, 8));
  session = pick(partShown(session, 6), 4, 6);
  const saved = savedSession(copy(session));
  assert.deepEqual(saved, session);
  assert.equal(topTenState(saved).shown, 6);
  assert.ok(canUndoTopTen(saved));
  assert.deepEqual(savedSession(copy(finished([[1], [2], [3], [4], [5]]))).round, 5);
});

test("a saved game that does not add up is not opened", () => {
  const session = next(pick(reveal(start()), 0, 8));
  const broken = (change) => { const value = copy(session); change(value); return value; };
  assert.ok(validTopTenSession(copy(session)));
  for (const [why, value] of [
    ["a score that is not what the picks add up to", broken((value) => { value.teams[0].score = 80; })],
    ["a pick on a place that was never shown", broken((value) => { value.picks[1][1] = 4; value.teams[1].score = 4; })],
    ["a round that was left before its list was out", broken((value) => { value.shown[0] = 7; })],
    ["a place past tenth", broken((value) => { value.picks[0][0] = 11; })],
    ["an answer off a list that is not out", broken((value) => { value.picks[1][1] = offList; })],
    ["a place before first", broken((value) => { value.picks[0][1] = -1; })],
    ["a list of nine", broken((value) => { value.game.items[2].answers.pop(); })],
    ["a round that does not exist", broken((value) => { value.round = 7; })],
    ["one team", broken((value) => { value.teams.length = 1; value.picks.forEach((entry) => { entry.length = 1; }); })],
    ["picks for too few teams", broken((value) => { value.picks[3].pop(); })],
    ["an undo for a team that is not playing", broken((value) => { value.undo.push({ round: 0, team: 5, place: null }); })],
  ]) {
    assert.ok(!validTopTenSession(value), why);
    assert.equal(savedSession(value), null, why);
  }
  assert.equal(savedSession(copy({ ...start(Array.from({ length: 10 }, (_, index) => `P${index}`)) })), null, "nine play at most");
});

test("a list the AI wrote is made fit to play where that takes no judgement", () => {
  const numbered = { question: " Which are the ten? ", source: " A source ", answers: Array.from({ length: 10 }, (_, index) => `${index + 1}. Entry ${index + 1}`),
    outside: ["11. Next", "12. Entry 3", "13. Another"] };
  const tidy = tidyList(numbered);
  assert.equal(tidy.question, "Which are the ten?");
  assert.equal(tidy.source, "A source");
  assert.deepEqual(tidy.answers.slice(0, 2), ["Entry 1", "Entry 2"]);
  assert.deepEqual(tidy.outside, ["Next", "Another"], "an entry of the ten is not just outside it as well");
  assert.ok(validList(tidy));
  assert.deepEqual(tidyList({ ...tidy, outside: ["Next", "", "next", "x".repeat(61), "Another", "One more", "A fifth"] }).outside,
    ["Next", "Another", "One more"], "a blank, a repeat, one too long and a fourth are left out");
  // A number that is part of a name stays: only a list numbered from first to last loses its numbers.
  const clubs = { question: "Which clubs?", answers: ["FC Bayern", "1. FC Köln", "1. FC Nürnberg", "VfB Stuttgart", "Hamburger SV", "Werder Bremen",
    "Borussia Dortmund", "Schalke 04", "1. FC Kaiserslautern", "Eintracht Frankfurt"] };
  assert.deepEqual(tidyList(clubs).answers, clubs.answers);
  assert.deepEqual(tidyList(clubs).outside, []);
  assert.equal(tidyList(null), null);
  assert.ok(!validList(tidyList({ question: "Q?", answers: ["a"] })));
});

test("two rounds that ask for one ranking are told apart from lists that share a few names", () => {
  const [people, africa] = library.lists;
  assert.ok(sameRanking(people, { ...africa, question: `${people.question.toUpperCase()} ` }), "the same question");
  const reordered = { question: "Which countries have the most people?", answers: [...people.answers].reverse() };
  assert.ok(sameRanking(people, reordered), "the same ten in another order");
  assert.ok(!sameRanking(people, africa));
  for (const [index, list] of library.lists.entries()) {
    for (const other of library.lists.slice(index + 1)) assert.ok(!sameRanking(list, other), `${list.question} / ${other.question}`);
  }
  assert.ok(!sameRanking(people, null));
});

test("a change in the game has its sound, and a reload, an undo and a step back have none", () => {
  const first = start();
  assert.equal(topTenSoundFor(null, first), null);
  assert.equal(topTenSoundFor(first, first), null);
  const ten = reveal(first);
  assert.equal(topTenSoundFor(first, ten), "bet", "the list coming out has a sound of its own");
  const scored = pick(ten, 0, 10);
  assert.equal(topTenSoundFor(ten, scored), "right");
  const missed = pick(scored, 1, offList);
  assert.equal(topTenSoundFor(scored, missed), "wrong", "an answer that was not on the list");
  assert.equal(topTenSoundFor(missed, pick(missed, 1, 4)), "right");
  const cleared = pick(scored, 0, 10);
  assert.equal(topTenSoundFor(scored, cleared), "pass");
  assert.equal(topTenSoundFor(cleared, topTenAction(cleared, { type: "undo" })), null);
  const second = next(scored);
  assert.equal(topTenSoundFor(scored, second), null);
  assert.equal(topTenSoundFor(second, topTenAction(second, { type: "back", round: 1 })), null);
  const done = finished([[1], [], [], [], []]);
  assert.equal(topTenSoundFor(topTenAction(done, { type: "back", round: 5 }), done), "win");
});

test("the host sets how many rounds a game has: one to ten, and five unless they say", () => {
  assert.deepEqual(topTenRounds, { min: 1, max: 10, start: 5 });
  for (const value of [undefined, null, 0, 11, 2.5, "7", Number.NaN]) assert.equal(roundsOf(value), 5, String(value));
  for (const value of [1, 5, 10]) assert.equal(roundsOf(value), value);
  // A game is as long as its rounds, and every screen reads that from the game.
  for (const rounds of [1, 3, 8, 10]) {
    const sized = { title: "Top 10 Mix", items: library.lists.slice(0, rounds) };
    assert.ok(canPlay(topTenFormat, sized) && hasGameShape(topTenFormat, sized), `${rounds} rounds`);
    assert.equal(itemCount(topTenFormat, sized), rounds);
    let session = createTopTenSession(sized, ["Ben", "Mia"]);
    assert.ok(validTopTenSession(session));
    for (let round = 0; round < rounds; round++) {
      assert.ok(!topTenFinished(session));
      session = next(pick(reveal(session), 0, 10));
    }
    assert.ok(topTenFinished(session) && validTopTenSession(session));
    assert.deepEqual(scores(session), [10 * rounds, 0]);
    assert.deepEqual(savedSession(copy(session)), copy(session));
  }
  // No rounds, or more than ten, are no game.
  assert.ok(!canPlay(topTenFormat, { title: "Top 10 Mix", items: [] }));
  assert.ok(!hasGameShape(topTenFormat, { title: "Top 10 Mix", items: [] }));
  const eleven = { title: "Top 10 Mix", items: library.lists.slice(0, 11) };
  assert.equal(eleven.items.length, 11);
  assert.ok(!canPlay(topTenFormat, eleven) && !hasGameShape(topTenFormat, eleven));
  // The other trivia games keep their own count.
  assert.equal(itemCount("quiz", { items: [] }), formats.quiz.count);
  // The builder remembers the number with the draft, and forgets one a game cannot have.
  assert.deepEqual(savedDraft(topTenFormat, { topic: "Sport", rounds: 8 }), { topic: "Sport", rounds: 8 });
  assert.deepEqual(savedDraft(topTenFormat, { topic: "Sport", rounds: 11 }), { topic: "Sport" });
  assert.deepEqual(savedDraft(topTenFormat, { topic: "Sport", rounds: 0 }), { topic: "Sport" });
  assert.deepEqual(savedDraft(topTenFormat, { rounds: 3, game: { title: "Top 10 Mix", items: library.lists.slice(0, 3) } }),
    { rounds: 3, game: { title: "Top 10 Mix", items: library.lists.slice(0, 3) } });
});

test("Surprise me deals as many ready-made rankings as the host asked for, all different", () => {
  const dealt = (rounds) => surpriseGame(topTenFormat, Math.random, undefined, undefined, rounds);
  for (const rounds of [1, 3, 5, 8, 10]) {
    const game = dealt(rounds);
    assert.ok(canPlay(topTenFormat, game), `${rounds} rounds`);
    assert.equal(new Set(game.items.map(({ question }) => question)).size, rounds);
  }
  assert.equal(dealt(undefined).items.length, 5);
  assert.equal(dealt(40).items.length, 5);
});

test("Surprise me deals five different ready-made rankings", () => {
  for (let seed = 0; seed < 20; seed++) {
    let state = seed + 1;
    const random = () => { state = (state * 1664525 + 1013904223) % 4294967296; return state / 4294967296; };
    const dealt = surpriseGame(topTenFormat, random);
    assert.ok(canPlay(topTenFormat, dealt));
    assert.equal(new Set(dealt.items.map(({ question }) => question)).size, 5);
    assert.ok(dealt.items.every(({ source }) => source.trim()), "every ready-made list names its source");
  }
});

test("a list's own figures must bear out its order", () => {
  const falling = [1450, 1419, 345, 283, 251, 233, 212, 174, 145, 132];
  assert.deepEqual(rankedBy(falling), { broken: null, outside: 0 });
  assert.deepEqual(rankedBy(falling, [131, 124, 117]), { broken: null, outside: 3 });
  // The first ten to do something run the other way, by year.
  assert.deepEqual(rankedBy([1956, 1957, 1958, 1961, 1963, 1964, 1966, 1967, 1968, 1970], [1971, 1974]), { broken: null, outside: 2 });
  // Two places the wrong way round, as a real list had them: Denmark 1963 and Italy 1964 before Luxembourg 1961.
  assert.deepEqual(rankedBy([1956, 1957, 1958, 1963, 1964, 1961, 1966, 1967, 1968, 1970]).broken, [4, 5]);
  // Two places level are a tie, and a tie has no order.
  assert.deepEqual(rankedBy([105, 91, 63, 53, 51, 41, 32, 31, 27, 27]).broken, [8, 9]);
  // Tenth place level with the next in line: who scores ten points is not settled.
  assert.deepEqual(rankedBy([105, 91, 63, 53, 51, 41, 32, 31, 27, 25], [25, 24]).broken, [9, 10]);
  // Places outside that fall out of line are cut where they do, and the ten stand.
  assert.deepEqual(rankedBy(falling, [131, 140, 117]), { broken: null, outside: 1 });
  // Figures that are missing or not numbers bear nothing out.
  for (const figures of [undefined, [], falling.slice(1), [...falling.slice(1), Number.NaN], falling.map(String)]) {
    assert.ok(rankedBy(figures).broken, JSON.stringify(figures));
  }
});

test("a game never asks for one ranking twice: the builder finds the later round", () => {
  assert.deepEqual(repeatedItems(topTenFormat, game), []);
  // The largest moons came as round 2 and again as round 5, with another question.
  const twice = { ...game, items: game.items.map((item, index) => index === 4 ? { ...game.items[1], question: "As of today, which ten are they?" } : item) };
  assert.deepEqual(repeatedItems(topTenFormat, twice), [{ index: 4, of: 1 }]);
  // Lists that share some big names are two rankings.
  const some = { ...game, items: game.items.map((item, index) => index === 4
    ? { ...item, answers: [...game.items[1].answers.slice(0, 5), ...item.answers.slice(5)] } : item) };
  assert.deepEqual(repeatedItems(topTenFormat, some), []);
});
