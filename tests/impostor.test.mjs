import test from "node:test";
import assert from "node:assert/strict";
import { customWords, dealImpostor, impostorAction, packs, phaseOf, validImpostor, verdict } from "../src/impostor.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { loadLocale, translator } from "../src/i18n/index.mjs";
import { resumeProgress } from "../src/resume.mjs";
import { savedSession } from "../src/storage.mjs";

const { impostor } = await loadLocale("en");
const t = translator("en");
const players = ["Alma", "Viggo", "Freja"];
const deal = (names = players) => dealImpostor(names, { pack: "mix", language: "en" }, impostor, undefined, () => 0);
const advance = (s, suspect) => impostorAction(s, { type: phaseOf(s), step: s.step, suspect });

test("all five languages can deal the entire mixed pack without repeating a word", async () => {
  for (const { code } of languages) {
    const bank = (await loadLocale(code)).impostor;
    for (const category of packs) assert.equal(bank[category].length, 20);
    const drawn = new Set();
    let game;
    for (let i = 0; i < 80; i++) {
      game = dealImpostor(players, { pack: "mix", language: code }, bank, game, () => 0);
      assert.ok(validImpostor(game));
      assert.ok(bank[game.category].includes(game.word));
      drawn.add(game.word);
    }
    assert.equal(drawn.size, 80, code);
  }
});

test("personal words support pasted lists, accents and Asian separators, with no repeats across the refill", () => {
  const custom = customWords(" Århus, café\n cafe\u0301、TOKYO；Tokyo，New York; ");
  assert.deepEqual(custom, ["Århus", "café", "Tokyo", "New York"]);
  let game;
  for (let i = 0; i < 9; i++) {
    const previous = game;
    game = dealImpostor(players, { pack: "custom", custom, language: "da" }, null, previous, () => 0);
    assert.ok(validImpostor(game));
    assert.notEqual(game.word, previous?.word);
    assert.equal(game.seen.length, i % 4 + 1);
    assert.equal(game.category, "custom");
  }
});

test("the starting player and impostor have independent draws, including the same player", () => {
  const draws = [0, 0.99, 0.5];
  const game = dealImpostor(players, { pack: "animals", language: "en" }, impostor, null, () => draws.shift());
  assert.equal(game.spy, 2);
  assert.equal(game.starter, 1);
  assert.equal(deal().spy, deal().starter);
});

test("every handover survives a reload, without showing a word, player or vote on the resume card", () => {
  for (const n of [3, 12]) {
    let game = deal(Array.from({ length: n }, (_, i) => "Guest " + i));
    for (const phase of [...Array(n).fill("cards"), "clues", ...Array(n).fill("vote"), "verdict", "done"]) {
      const loaded = savedSession(JSON.parse(JSON.stringify(game)));
      assert.deepEqual(loaded, game);
      assert.equal(phaseOf(loaded), phase);
      if (phase === "done") {
        assert.equal(advance(loaded), loaded);
        break;
      }
      const progress = resumeProgress(loaded, t);
      assert.ok(progress && !progress.includes("Guest") && !progress.includes(game.word));
      const voter = loaded.step - n - 1;
      const suspect = voter === 0 ? 1 : 0;
      const next = advance(loaded, suspect);
      assert.equal(impostorAction(next, { step: loaded.step, type: phase, suspect }), next);
      game = next;
    }
    assert.equal(game.counts[0], n - 1);
    assert.deepEqual(verdict(game), { tie: false, caught: true });
  }
});

test("a private ballot rejects self votes and invalid choices, and ties let the impostor escape", () => {
  let game = deal();
  for (let i = 0; i < 4; i++) game = advance(game);
  assert.equal(phaseOf(game), "vote");
  for (const suspect of [0, 3, -1, 1.5, null, "2", undefined]) assert.equal(advance(game, suspect), game);
  assert.equal(impostorAction(game, { type: "verdict", step: 4 }), game);
  const tie = [1, 2, 0].reduce(advance, game);
  const miss = [1, 2, 1].reduce(advance, game);
  assert.deepEqual(verdict(tie), { tie: true, caught: false });
  assert.deepEqual(verdict(miss), { tie: false, caught: false });
  assert.equal(phaseOf(tie), "verdict");
  assert.equal(phaseOf(advance(tie)), "done");
});

test("the optional clue tracker resumes without exposing the speaker or changing the ballot", () => {
  const move = (game, clue) => impostorAction(game, { type: "moveClue", step: game.step, clue });
  const cards = deal();
  assert.equal(move(cards, 1), cards);
  const clues = advance(advance(advance(cards)));
  assert.equal(resumeProgress(clues, t), "Clue round · 1 / 3");
  for (const clue of [-1, 0, 0.5, 2, "1"]) assert.equal(move(clues, clue), clues);
  const second = savedSession(JSON.parse(JSON.stringify(move(clues, 1))));
  assert.deepEqual(second, { ...clues, clue: 1 });
  assert.equal(resumeProgress(second, t), "Clue round · 2 / 3");
  assert.equal(move(second, 1), second);
  assert.equal(move(second, 0).clue, 0);
  const last = move(second, 2);
  assert.equal(move(last, 3), last);
  for (const state of [clues, second, last]) {
    const voting = advance(state);
    assert.equal(phaseOf(voting), "vote");
    assert.equal(move(voting, 1), voting);
    assert.deepEqual(advance(voting, 1).counts, [0, 1, 0]);
  }
});
