import test from "node:test";
import assert from "node:assert/strict";
import { cardWord, customPairs, customWords, dealImpostor, impostorAction, maxSeen, packs, phaseOf, restedPacks, validImpostor, verdict } from "../src/impostor.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { loadLocale, translator } from "../src/i18n/index.mjs";
import { resumeProgress } from "../src/resume.mjs";
import { savedDraft, savedSession } from "../src/storage.mjs";

const { impostor } = await loadLocale("en");
const t = translator("en");
const players = ["Alma", "Viggo", "Freja"];
const deal = (names = players) => dealImpostor(names, { pack: "mix", language: "en" }, impostor, undefined, () => 0);
const advance = (s, suspect) => impostorAction(s, { type: phaseOf(s), step: s.step, suspect });

test("every language has the same categories, twenty words each, and no word is in two of them", async () => {
  for (const { code } of languages) {
    const { impostor: bank, ui } = await loadLocale(code);
    assert.deepEqual(Object.keys(bank).sort(), [...packs].sort(), code);
    for (const category of packs) {
      assert.equal(bank[category].length, 20, `${code} ${category}`);
      assert.ok(ui["imp." + category]?.trim(), `${code} ${category}`);
    }
    const words = Object.values(bank).flat();
    assert.equal(new Set(words.map((word) => word.toLowerCase())).size, words.length, code);
    assert.ok(words.every((word) => word.trim() === word && word.length > 0 && word.length <= 40), code);
    assert.ok(words.length < maxSeen, code);
  }
});

test("the mixed pack keeps bringing other categories, and no word comes back, in every language", async () => {
  for (const { code } of languages) {
    const bank = (await loadLocale(code)).impostor;
    for (const random of [() => 0, () => 0.999, Math.random]) {
      const words = [];
      const categories = [];
      let game;
      for (let i = 0; i < 200; i++) {
        game = dealImpostor(players, { pack: "mix", language: code }, bank, game, random);
        assert.ok(validImpostor(game));
        assert.ok(bank[game.category].includes(game.word));
        words.push(game.word);
        categories.push(game.category);
      }
      assert.equal(new Set(words).size, 200, code);
      // A category rests until at least sixteen others have had a turn.
      const rest = packs.length - restedPacks;
      categories.forEach((category, i) => assert.ok(!categories.slice(Math.max(0, i - rest), i).includes(category), `${code} ${i} ${category}`));
      assert.equal(new Set(categories.slice(0, rest + 1)).size, rest + 1);
    }
  }
});

test("a new game goes on from the words the device has had, and a category that is used up starts again", () => {
  const first = deal();
  // Only the words are kept between games: no role, no players.
  const next = dealImpostor(players, { pack: "mix", language: "en" }, impostor, { seen: first.seen }, () => 0);
  assert.notEqual(next.category, first.category);
  assert.deepEqual(next.seen, [first.word, next.word]);
  let game = { seen: ["Pizza", "Penguin"] };
  const drawn = [];
  for (let i = 0; i < 20; i++) {
    game = dealImpostor(players, { pack: "animals", language: "en" }, impostor, game, () => 0);
    drawn.push(game.word);
    assert.ok(validImpostor(game));
  }
  assert.equal(new Set(drawn).size, 20);
  assert.equal(drawn.at(-1), "Penguin", "the one from before comes back last");
  assert.ok(game.seen.includes("Pizza"), "another category keeps its place");
  const long = dealImpostor(players, { pack: "mix", language: "en" }, impostor, { seen: Array.from({ length: maxSeen }, (_, i) => "w" + i) });
  assert.equal(long.seen.length, maxSeen);
  assert.ok(validImpostor(long));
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

test("every hidden card gives a word and either side of every pair can be the odd word", async () => {
  for (const { code } of languages) {
    const bank = (await loadLocale(code)).impostor;
    for (const pack of packs) {
      let game;
      const used = new Set();
      for (let i = 0; i < 10; i++) {
        const settings = { language: code, pack, hidden: true };
        const first = dealImpostor(players, settings, bank, game, () => 0);
        const reverse = [0, 0.9, 0, 0];
        const second = dealImpostor(players, settings, bank, game, () => reverse.shift());
        assert.equal(second.word, first.oddWord);
        assert.equal(second.oddWord, first.word);
        assert.ok(validImpostor(first) && validImpostor(second));
        assert.deepEqual(players.map((_, i) => cardWord(first, i)), [first.oddWord, first.word, first.word]);
        assert.ok(bank[pack].includes(first.word) && bank[pack].includes(first.oddWord));
        if (i < 6) assert.ok(!used.has(first.word) && !used.has(first.oddWord), code + pack);
        assert.ok(!game || ![game.word, game.oddWord].includes(first.word));
        used.add(first.word);
        used.add(first.oddWord);
        game = first;
      }
    }
  }
  const classic = deal();
  assert.equal(cardWord(classic, classic.spy), null);
});

test("hidden role survives a reload, another lap, voting and a rematch without leaking on resume", () => {
  const draft = { pack: "custom", hidden: true, pairs: "Beach, Pool\nTrain、Tram", text: "", hint: "" };
  assert.deepEqual(savedDraft("impostor", { ...draft, oddWord: "Beach" }), draft);
  const custom = customPairs(draft.pairs);
  assert.deepEqual(custom, ["Beach", "Pool", "Train", "Tram"]);
  for (const text of ["Beach,Pool\nTram", "Beach,Pool\nTrain,beach", "A,B,C\nD,E,F"]) assert.deepEqual(customPairs(text), []);
  let game = dealImpostor(players, { ...draft, custom, language: "en" }, null, null, () => 0);
  for (const oddWord of [undefined, game.word, "Train"]) assert.equal(savedSession({ ...game, oddWord }), null);
  for (const _ of players) {
    assert.doesNotMatch(resumeProgress(game, t), /Beach|Pool|Alma/);
    game = advance(savedSession(JSON.parse(JSON.stringify(game))));
  }
  const lap = { type: "anotherLap", step: 3 };
  assert.equal(impostorAction(game, lap), game);
  for (const clue of [1, 2]) game = impostorAction(game, { type: "moveClue", step: 3, clue });
  game = impostorAction(game, lap);
  assert.equal(game.starter, 1);
  assert.equal(game.clue, 0);
  assert.equal(impostorAction(game, lap), game);
  game = advance(game);
  for (const suspect of [1, 0, 0]) game = advance(game, suspect);
  assert.equal(phaseOf(game), "verdict");
  assert.doesNotMatch(resumeProgress(game, t), /Beach|Pool|Alma/);
  game = advance(game);
  assert.ok(validImpostor(game) && verdict(game).caught);
  const replay = dealImpostor(players, game, null, game, () => 0);
  assert.deepEqual([replay.word, replay.oddWord], ["Train", "Tram"]);
});
