import assert from "node:assert/strict";
import test from "node:test";
import { bonusError, dealFriends, friendsAction, friendsDone, questionCount, standings, totalTurns } from "../src/friends.mjs";
import { loadLocale, translator } from "../src/i18n/index.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { resumeProgress } from "../src/resume.mjs";
import { savedSession } from "../src/storage.mjs";

const names = ["Freja", "Lou", "山田"];
const settings = { rounds: 2, language: "da", bonus: ["Our next trip?", "Paris", "Aarhus", "Tokyo"] };
const apply = (game, type, patch) => friendsAction(game, { turn: game.log.length, type, ...patch });
const restore = (game) => {
  const reloaded = savedSession(JSON.parse(JSON.stringify(game)));
  assert.deepEqual(reloaded, game);
  return reloaded;
};

test("all languages have 24 unique personalized questions with three distinct responses", async () => {
  for (const { code } of languages) {
    const { friends } = await loadLocale(code);
    assert.equal(friends.length, questionCount);
    assert.equal(new Set(friends.map(([question]) => question)).size, questionCount);
    for (const [question, ...answers] of friends) {
      assert.equal(question.split("{name}").length, 2);
      assert.equal(answers.length, 3);
      assert.equal(new Set(answers).size, 3);
      assert.ok(answers.every((a) => a.trim() && a.length <= 50));
    }
  }
});

test("a bonus question must have three different answers or be completely blank", () => {
  assert.equal(bonusError([" ", "", "", ""]), "");
  assert.equal(bonusError(["Go?", "Yes", "No", " "]), "incomplete");
  assert.equal(bonusError(["Go?", "Yes", "Café", " CAFE\u0301 "]), "duplicate");
  assert.equal(bonusError(settings.bonus), "");
});

test("every player gets equal turns, the bonus goes last, and the screen survives a reload at every stage", () => {
  for (const n of [2, 3, 12]) {
    const players = Array.from({ length: n }, (_, i) => "Person " + i);
    let game = dealFriends(players, settings);
    assert.equal(totalTurns(game), 3 * n);
    assert.equal(new Set(game.deck).size, 2 * n);
    for (let turn = 0; turn < 3 * n; turn++) {
      assert.equal(friendsDone(game), false);
      const seat = turn % n;
      const guesses = players.map((_, i) => i).filter((i) => i !== seat);
      assert.equal(game.answer, null);
      const locked = restore(apply(restore(game), "lock", { answer: turn % 3 }));
      assert.equal(locked.revealed, false);
      assert.equal(resumeProgress(locked, translator("en")), turn + " of " + 3 * n + " played");
      const shown = restore(apply(locked, "reveal"));
      assert.equal(shown.revealed, true);
      assert.equal(shown.answer, turn % 3);
      game = restore(apply(shown, "score", { guesses }));
    }
    assert.ok(friendsDone(game));
    assert.equal(apply(game, "lock", { answer: 0 }), game);
    assert.ok(standings(game).every(({ score }) => score === (n - 1) * 3));
    const again = dealFriends(players, game, game);
    assert.deepEqual(again.bonus, settings.bonus);
    assert.equal(again.log.length, 0);
    assert.equal(again.answer, null);
  }
});

test("no scoring before reveal, no self-points, no double awards and no stale turns", () => {
  const game = dealFriends(names, settings);
  for (const answer of [-1, 3, 1.1, null]) assert.equal(apply(game, "lock", { answer }), game);
  assert.equal(apply(game, "reveal"), game);
  const locked = apply(game, "lock", { answer: 0 });
  assert.equal(apply(locked, "lock", { answer: 1 }), locked);
  assert.equal(apply(locked, "score", { guesses: [1] }), locked);
  const shown = apply(locked, "reveal");
  for (const guesses of [[0], [1, 1], [3], [-1], [1.5], null]) assert.equal(apply(shown, "score", { guesses }), shown);
  assert.ok(standings(apply(shown, "score", { guesses: [] })).every(({ score }) => !score));
  const next = apply(shown, "score", { guesses: [2] });
  assert.equal(friendsAction(next, { type: "lock", answer: 1, turn: 0 }), next);
  assert.deepEqual(standings(next)[0], { name: "山田", score: 1 });
});

test("rematches use fresh prompts before refilling, with no duplicates in a game", () => {
  let game;
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    game = dealFriends(names, game ?? { language: "en", rounds: 1 }, game);
    assert.equal(new Set(game.deck).size, 3);
    assert.equal(game.bonus, null);
    if (i < 8) game.deck.forEach((question) => seen.add(question));
    restore(game);
  }
  assert.equal(seen.size, questionCount);
});
