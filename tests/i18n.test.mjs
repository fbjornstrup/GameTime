import assert from "node:assert/strict";
import test from "node:test";
import { sameAnswer, answerKey } from "../src/answers.mjs";
import { canPlay, formats } from "../src/game.mjs";
import english from "../src/i18n/en.mjs";
import { loadLocale, translator } from "../src/i18n/index.mjs";
import { chooseLanguage, isLanguage, languages } from "../src/i18n/languages.mjs";
import { partyPrefixes } from "../src/party.mjs";
import { surpriseGame, surpriseTopic } from "../src/surprise.mjs";
import { fallbackTruthDarePrompt, validTruthDarePrompt } from "../src/truth-dare.mjs";
import { createDragonSession, dragonRounds, readForfeits } from "../src/dragon.mjs";
import { createMidnightSession, maxCardAnswer, maxCardText, midnightNeeds } from "../src/midnight.mjs";
import { adventDoors, adventNeeds, createAdventSession, maxDoorAnswer, maxDoorText } from "../src/advent.mjs";
import { createFireworksSession, fireworksNeeds, maxSkyLine } from "../src/fireworks.mjs";
import { auctionRounds, createAuctionSession, lotKey, lotKinds, validLot } from "../src/auction.mjs";
import { savedSession } from "../src/storage.mjs";
import { createTopTenSession, sameRanking, topTenFormat, validList } from "../src/top10.mjs";

const slots = (text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
const forms = (entry) => typeof entry === "string" ? [entry] : Object.values(entry);
const gameFormats = ["board", "quiz", "connection", "likely", "never"];

// A repeatable stand-in for Math.random.
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

test("the language is the saved one, otherwise English", () => {
  assert.equal(chooseLanguage("ja"), "ja");
  assert.equal(chooseLanguage("da"), "da");
  assert.equal(chooseLanguage(null), "en");
  assert.equal(chooseLanguage("klingon"), "en");
  assert.equal(chooseLanguage(undefined), "en");
  assert.equal(chooseLanguage(["de"]), "en");
  // A page in a language's own folder is in that language, unless another was picked.
  assert.equal(chooseLanguage(null, "fr"), "fr");
  assert.equal(chooseLanguage("ja", "fr"), "ja");
  assert.ok(isLanguage("de") && !isLanguage("DE") && !isLanguage(undefined));
  assert.deepEqual(languages.map(({ code }) => code), ["en", "da", "de", "fr", "ja"]);
});

test("texts fill in their words, choose a plural, and fall back to English", async () => {
  const t = translator("en");
  assert.equal(t("play.picks", { team: "Player 7" }), "Player 7 picks the next clue");
  assert.equal(t("final.secondsLeft", { count: 1 }), "1 second left");
  assert.equal(t("final.secondsLeft", { count: 3 }), "3 seconds left");
  assert.equal(t("roster.player", {}), "Player {number}");
  assert.equal(t("not.a.text"), "not.a.text");
  assert.ok(t.has("error.busy") && !t.has("error.unknown"));

  await loadLocale("ja");
  assert.equal(translator("ja")("final.secondsLeft", { count: 1 }), translator("ja")("final.secondsLeft", { count: 5 }).replace("5", "1"));
  assert.equal(translator("klingon")("setup.start"), "Start game");
});

for (const { code } of languages) {
  test(`${code}: every screen text is present, with the same fill-in words as English`, async () => {
    const { ui } = await loadLocale(code);
    assert.deepEqual(Object.keys(ui).sort(), Object.keys(english.ui).sort());
    const needsOne = new Intl.PluralRules(code).resolvedOptions().pluralCategories.includes("one");
    let unchanged = 0;
    for (const [key, reference] of Object.entries(english.ui)) {
      const entry = ui[key];
      assert.equal(typeof entry, typeof reference, key);
      if (typeof entry === "object") {
        assert.equal(typeof entry.other, "string", `${key} needs an "other" form`);
        if (needsOne) assert.equal(typeof entry.one, "string", `${key} needs a "one" form`);
      }
      const original = forms(reference).at(-1);
      for (const text of forms(entry)) {
        assert.ok(typeof text === "string" && text.trim() === text && text, `${key} is blank or padded`);
        assert.deepEqual(slots(text), slots(original), `${key} must keep its {words}`);
        assert.equal(text.endsWith("→"), original.endsWith("→"), `${key} must keep its arrow`);
        assert.equal(text.startsWith("←"), original.startsWith("←"), `${key} must keep its arrow`);
        assert.equal(text.endsWith("…"), original.endsWith("…"), `${key} must keep its ellipsis`);
      }
      if (JSON.stringify(entry) === JSON.stringify(reference)) unchanged++;
    }
    if (code !== "en") assert.ok(unchanged < 24, `${unchanged} texts are still in English`);
  });

  test(`${code}: the built-in games are complete and playable`, async () => {
    const content = await loadLocale(code);
    const { samples, library, truthDare } = content;
    for (const format of gameFormats) assert.ok(canPlay(format, samples[format]), `${format} sample`);

    // The question library, tried as whole games so every length and uniqueness rule applies.
    assert.equal(samples.board.categories.length, 5);
    assert.equal(library.categories.length, 4);
    assert.equal(library.finals.length, 3);
    // Every library category and final clue is tried in the sample board, where the length rules apply.
    for (const [index, category] of library.categories.entries()) {
      const categories = samples.board.categories.map((entry, position) => position === index ? category : entry);
      assert.ok(canPlay("board", { ...samples.board, categories }), `library category ${index + 1}`);
    }
    for (const final of library.finals) assert.ok(canPlay("board", { ...samples.board, final }), `final clue: ${final?.category}`);
    const finalAnswers = [samples.board.final, ...library.finals].map(({ answer }) => answer.trim().toLowerCase());
    assert.equal(new Set(finalAnswers).size, 4, "final clues must differ");
    // A shuffled board may meet any final clue, so a final answer is never also a tile's answer.
    const tileAnswers = [...samples.board.categories, ...library.categories]
      .flatMap(({ items }) => items.map(({ answer }) => answer.trim().toLowerCase()));
    for (const answer of finalAnswers) assert.ok(!tileAnswers.includes(answer), `"${answer}" is also a tile's answer`);
    assert.ok(canPlay("quiz", { title: library.titles.quiz, items: library.quiz }), "library quiz");
    assert.ok(canPlay("connection", { title: library.titles.connection, items: library.connections }), "library connections");
    const categoryNames = [...samples.board.categories, ...library.categories].map(({ name }) => name.trim().toLowerCase());
    assert.equal(new Set(categoryNames).size, 9, "category names must differ");
    assert.ok(library.quiz.every(({ correct }) => correct === 0), "library quiz answers come first");
    // Surprise me puts any of a format's ready-made items together, so no answer may come twice in a pool,
    // nor stand inside another ("Everest" in "Mount Everest").
    const pools = {
      board: [...samples.board.categories, ...library.categories].flatMap(({ items }) => items.map(({ answer }) => answer))
        .concat([samples.board.final, ...library.finals].map(({ answer }) => answer)),
      quiz: [...samples.quiz.items, ...library.quiz].map(({ options, correct }) => options[correct]),
      connection: [...samples.connection.items, ...library.connections].map(({ answer }) => answer),
    };
    for (const [pool, answers] of Object.entries(pools)) {
      const keys = answers.map(answerKey);
      keys.forEach((key, index) => keys.slice(0, index).forEach((other, earlier) =>
        assert.ok(!sameAnswer(key, other), `${pool}: "${answers[earlier]}" and "${answers[index]}" are one answer`)));
    }

    for (const format of ["likely", "never"]) {
      const prompts = [...samples[format].items.map(({ prompt }) => prompt), ...library.party[format]];
      assert.equal(library.party[format].length, 8, `${format} extras`);
      assert.equal(new Set(prompts.map((prompt) => prompt.trim().toLowerCase())).size, 20, `${format} prompts must differ`);
      const opening = partyPrefixes[format][code].replace(/[….?？]+$/u, "").toLowerCase();
      for (const prompt of prompts) {
        assert.ok(typeof prompt === "string" && prompt.trim() === prompt && prompt.length <= 240, prompt);
        assert.ok(!prompt.toLowerCase().startsWith(opening), `"${prompt}" repeats the card opening`);
        assert.ok(!/[.!?。！？]$/u.test(prompt), `"${prompt}" ends with punctuation`);
      }
      assert.ok(library.titles[format].trim() && library.titles[format].length <= 72);
    }

    // The ready-made Top 10 rounds: the same rankings in every language, in the same order, each one a round
    // that can be played, with its source, and no ranking twice. A language may add rounds from its own country
    // after them, as the Danish library has the year's most streamed artists.
    assert.ok(library.lists.length >= english.library.lists.length && library.lists.length >= 2 * formats[topTenFormat].count);
    library.lists.forEach((list, index) => {
      assert.ok(validList(list), `list ${index + 1}: ${list.question}`);
      assert.ok(list.source.trim(), `list ${index + 1} names its source`);
      assert.ok(!/^\d/.test(list.answers.join("\n")) || !list.answers.every((entry) => /^\d+[.)]/.test(entry)), `list ${index + 1} is not numbered`);
      const reference = english.library.lists[index];
      if (reference) assert.equal(list.outside.length, reference.outside.length, `list ${index + 1} has the places just outside it`);
      for (const other of library.lists.slice(index + 1)) assert.ok(!sameRanking(list, other), `${list.question} / ${other.question}`);
    });
    assert.ok(library.titles[topTenFormat].trim() && library.titles[topTenFormat].length <= 72);
    assert.equal(library.listTopics.length, english.library.listTopics.length);
    assert.equal(new Set(library.listTopics).size, library.listTopics.length);
    for (const topic of library.listTopics) assert.ok(topic.trim() && topic.length <= 240, topic);

    assert.equal(library.topics.length, english.library.topics.length);
    assert.equal(library.partyTopics.length, english.library.partyTopics.length);
    for (const topic of [...library.topics, ...library.partyTopics]) assert.ok(topic.trim() && topic.length <= 240, topic);
    assert.equal(new Set(library.topics).size, library.topics.length);
    assert.equal(new Set(library.partyTopics).size, library.partyTopics.length);

    for (const choice of ["truth", "dare"]) {
      assert.equal(truthDare[choice].length, 24, `${choice} prompts`);
      truthDare[choice].forEach((prompt, index) => {
        assert.ok(validTruthDarePrompt(prompt, truthDare[choice].slice(0, index)), `${choice} prompt ${index + 1}: ${prompt}`);
      });
      const used = [];
      for (let turn = 0; turn < 24; turn++) used.push(fallbackTruthDarePrompt(choice, used, () => 0, truthDare));
      assert.equal(new Set(used).size, 24);
    }

    // The Naughty vibe's own ready-made half: enough for a whole game without the AI, and nothing twice.
    const { naughty } = content;
    assert.equal(naughty.topics.length, english.naughty.topics.length);
    for (const choice of ["truth", "dare"]) {
      assert.equal(naughty[choice].length, 24, `naughty ${choice}`);
      naughty[choice].forEach((prompt, index) =>
        assert.ok(validTruthDarePrompt(prompt, naughty[choice].slice(0, index)), `naughty ${choice} ${index + 1}: ${prompt}`));
    }
    for (const format of ["likely", "never"]) {
      assert.equal(naughty[format].length, english.naughty[format].length, `naughty ${format}`);
      assert.equal(new Set(naughty[format].map((prompt) => prompt.toLowerCase())).size, naughty[format].length);
      for (const prompt of naughty[format]) {
        assert.ok(prompt.trim() === prompt && prompt.length <= 240 && !/[.!?。！？]$/u.test(prompt), prompt);
        if (code === "ja" && format === "never") assert.match(prompt, /ことがない$/);
      }
      const deck = surpriseGame(format, sequence(5), content, "naughty");
      assert.ok(canPlay(format, deck) && deck.title === naughty.titles[format], `naughty ${format} deck`);
      assert.ok(deck.items.every(({ prompt }) => naughty[format].includes(prompt)));
    }
    assert.ok(naughty.topics.includes(surpriseTopic("", sequence(5), "never", library, naughty)));

    // Dragon's Teeth's ready-made forfeits: the same number in every language, each usable and different,
    // and a game started with them plans one for every round.
    assert.equal(content.dragon.length, english.dragon.length, "dragon forfeits");
    assert.deepEqual(readForfeits(content.dragon.join("\n")), content.dragon, "every forfeit is usable and different");
    const dragonGame = createDragonSession(["A", "B"], { forfeit: true, rounds: dragonRounds.max }, content.dragon, sequence(3));
    assert.ok(dragonGame.forfeits.every((line) => content.dragon.includes(line)));

    // The Advent Calendar's doors: as many in every language as in English, enough of each kind, every text
    // short enough to be saved, no question or answer twice, a closest guess that is a year, and a game for the
    // whole table that names whoever opened its door. Any calendar planned from them can be saved and opened again.
    for (const kind of Object.keys(adventNeeds)) {
      assert.equal(content.advent[kind].length, english.advent[kind].length, `advent ${kind}`);
      assert.ok(content.advent[kind].length >= adventNeeds[kind], `enough ${kind} doors`);
    }
    for (const { question, answer } of [...content.advent.quiz, ...content.advent.finale]) {
      assert.ok(question.trim() === question && question.length <= maxDoorText, question);
      assert.ok(answer.trim() === answer && answer && answer.length <= maxDoorAnswer, answer);
    }
    const askedQuestions = [...content.advent.quiz, ...content.advent.finale].map(({ question }) => question);
    assert.equal(new Set(askedQuestions).size, askedQuestions.length, "no Christmas question twice");
    const answers = content.advent.quiz.map(({ answer }) => answer);
    answers.forEach((answer, index) => assert.ok(!answers.slice(0, index).some((other) => sameAnswer(other, answer)),
      `${answer} is an answer twice`));
    for (const { answer } of content.advent.finale) assert.match(answer, /^1[0-9]{3}年?$/, "a closest guess is a year");
    for (const text of [...content.advent.task, ...content.advent.everyone]) {
      assert.ok(text.trim() === text && text.length <= maxDoorText, text);
    }
    for (const text of content.advent.everyone) assert.ok(text.includes("{name}") || !/\{/.test(text), text);
    assert.ok(content.advent.everyone.filter((text) => text.includes("{name}")).length >= adventNeeds.everyone);
    for (let seed = 1; seed <= 10; seed++) {
      const calendar = createAdventSession(["A", "B", "C"], { language: code }, content.advent, sequence(seed));
      assert.equal(calendar.doors.length, adventDoors);
      assert.ok(savedSession(JSON.parse(JSON.stringify(calendar))), `a calendar in ${code} is saved and opened again`);
    }

    // Countdown to Midnight's cards: as many of each kind in every language as in English, short enough to be saved,
    // none twice, a game for the table that names who starts it, and any game planned from them can be saved.
    for (const kind of Object.keys(midnightNeeds)) {
      assert.equal(content.midnight[kind].length, english.midnight[kind].length, `midnight ${kind}`);
      assert.ok(content.midnight[kind].length >= midnightNeeds[kind], `enough ${kind} cards`);
    }
    const nightTexts = Object.values(content.midnight).flat().map((card) => card.question ?? card);
    assert.equal(new Set(nightTexts).size, nightTexts.length, "no card twice");
    for (const text of nightTexts) {
      assert.ok(text.trim() === text && text && text.length <= maxCardText, text);
      assert.doesNotMatch(text.replaceAll("{name}", ""), /[{}]/, text);
    }
    for (const text of content.midnight.crowd) assert.ok(text.includes("{name}"), text);
    const nightAnswers = content.midnight.quiz.map(({ answer }) => answer);
    nightAnswers.forEach((answer, index) => assert.ok(answer && answer.length <= maxCardAnswer &&
      !nightAnswers.slice(0, index).some((other) => sameAnswer(other, answer)), `${answer} is an answer twice`));
    for (let seed = 1; seed <= 10; seed++) {
      const night = createMidnightSession(["A", "B", "C"], { hours: 2, language: code }, content.midnight, sequence(seed));
      assert.ok(savedSession(JSON.parse(JSON.stringify(night))), `a countdown in ${code} is saved and opened again`);
    }

    // Under the Hammer's lots: the same lots in the same order as English, so a price is checked once and a lot
    // sold in one language counts as seen in another; every text usable and different, and any sale planned
    // from them can be saved and opened again.
    assert.equal(content.auction.length, english.auction.length, "auction lots");
    content.auction.forEach((lot, index) => {
      const { kind, price, currency } = english.auction[index];
      assert.deepEqual([lot.kind, lot.price, lot.currency], [kind, price, currency], `lot ${index + 1} is the English one`);
      assert.ok(validLot(lot) && lot.text.trim() === lot.text, lot.text);
      assert.ok(!/["“”„«»]/.test(lot.text), `${lot.text}: titles stand in the file's own quotes`);
      // What there is to tell about the lot once it is sold: one or two short sentences, in every language.
      assert.ok(typeof lot.story === "string" && lot.story.trim() === lot.story && lot.story.length >= 8, `${lot.text}: a story`);
      assert.ok(!/["“”„«»]/.test(lot.story), `${lot.story}: quotes of the file's own kind`);
    });
    assert.equal(new Set(content.auction.map(({ story }) => story)).size, content.auction.length, "no story twice");
    assert.equal(new Set(content.auction.map(({ text }) => text)).size, content.auction.length, "no lot twice");
    assert.equal(new Set(content.auction.map(lotKey)).size, content.auction.length, "no price twice");
    for (const kind of lotKinds) {
      assert.ok(content.auction.filter((lot) => lot.kind === kind).length >= auctionRounds.max, `enough ${kind} lots for a full sale`);
    }
    for (let seed = 1; seed <= 10; seed++) {
      const sale = createAuctionSession(["A", "B", "C"], { rounds: auctionRounds.max, language: code }, content.auction, sequence(seed));
      assert.equal(sale.lots.length, auctionRounds.max);
      assert.ok(savedSession(JSON.parse(JSON.stringify(sale))), `a sale in ${code} is saved and opened again`);
    }

    // Light the Fuse's lines: as many of each kind as in English, enough for the largest box, short enough for the
    // sky, none twice. Any box planned from them can be saved and opened again.
    for (const kind of Object.keys(fireworksNeeds)) {
      const lines = content.fireworks[kind];
      assert.equal(lines.length, english.fireworks[kind].length, `fireworks ${kind}`);
      assert.ok(lines.length >= fireworksNeeds[kind], `enough ${kind} fireworks`);
      assert.equal(new Set(lines).size, lines.length, `no ${kind} firework twice`);
      for (const line of lines) assert.ok(line.trim() === line && line.length <= maxSkyLine && !/[{}]/.test(line), line);
    }
    for (let seed = 1; seed <= 10; seed++) {
      const box = createFireworksSession(["A", "B", "C"], { size: 36, language: code }, content.fireworks, sequence(seed));
      assert.ok(savedSession(JSON.parse(JSON.stringify(box))), `a box in ${code} is saved and opened again`);
    }

    for (let seed = 1; seed <= 25; seed++) {
      for (const format of gameFormats) {
        const game = surpriseGame(format, sequence(seed), content);
        assert.ok(canPlay(format, game), `${format} surprise, seed ${seed}`);
        assert.equal(game.title, library.titles[format]);
      }
      // A Top 10 game of ready-made rounds is five different rankings, and a game of it is saved and opened again.
      const lists = surpriseGame(topTenFormat, sequence(seed), content);
      assert.ok(canPlay(topTenFormat, lists), `top 10 surprise, seed ${seed}`);
      assert.equal(lists.title, library.titles[topTenFormat]);
      assert.equal(new Set(lists.items.map(({ question }) => question)).size, formats[topTenFormat].count);
      assert.ok(savedSession(JSON.parse(JSON.stringify(createTopTenSession({ ...lists, language: code }, ["A", "B", "C"])))),
        `a Top 10 game in ${code} is saved and opened again`);
      assert.ok(library.listTopics.includes(surpriseTopic("", sequence(seed), topTenFormat, library)));
      const topic = surpriseTopic("", sequence(seed), "quiz", library);
      assert.notEqual(surpriseTopic(topic, sequence(seed), "quiz", library), topic);
      assert.ok(library.partyTopics.includes(surpriseTopic("", sequence(seed), "likely", library)));
    }
    assert.equal(formats.board.count, 25);
  });
}

test("each language has an opening for both card games", () => {
  for (const format of ["likely", "never"]) {
    assert.deepEqual(Object.keys(partyPrefixes[format]), languages.map(({ code }) => code));
  }
});
