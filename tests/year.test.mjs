import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerKey, itemAnswer, sameAnswer } from "../src/answers.mjs";
import { canPlay, canUndo, createSession, formats, gameContent, hostAction, isOver, itemCount, repeatedItems, roundPoints, rulesKey, validItem } from "../src/game.mjs";
import { loadLocale, translator } from "../src/i18n/index.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { reviewYear } from "../src/seasons.mjs";
import { savedDraft, savedSession } from "../src/storage.mjs";
import { areasOf, countryCode, dealYear, elsewhere, guessCountry, homeShare, maxStory, monthName, monthOf, planSteps, spreadYear, steadySteps,
  stepLevels, stepPoints, yearAreas, yearCountries, yearFormat, yearPoints, yearSteps } from "../src/year.mjs";
import { yearBank } from "../src/year-bank.mjs";
import { yearTexts } from "../src/year-texts.mjs";
import { yearFacts } from "../server/year-facts.mjs";
import { factsOf, handleYear, pickMonths, shares, tidyYearItem, unknownCountry, validYearBrief } from "../server/year.mjs";
import { handleGenerate } from "../server/generate.mjs";

const english = await yearTexts("en");
const sequence = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const byQuestion = new Map(yearBank.map((entry) => [english[entry.id]?.[0], entry]));

test("every ready-made question is there in every language, with four choices and room on the screen", async () => {
  const ids = yearBank.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const { code } of languages) {
    const texts = await yearTexts(code);
    assert.deepEqual(Object.keys(texts).sort(), [...ids].sort(), code);
    for (const [id, [question, options, story]] of Object.entries(texts)) {
      assert.ok(validItem(yearFormat, { question, options, correct: 0, story }), `${code} ${id}`);
      assert.ok(question.length <= 170 && story.length <= 170 && options.every((option) => option.length <= 60), `${code} ${id}: too long`);
      assert.ok(!options.some((option) => /\p{Ll}\.$/u.test(option)), `${code} ${id}: a choice ends in a full stop`);
      assert.ok(!question.includes(String(reviewYear)), `${code} ${id}: the year stands above the question already`);
      // The question may not say its own answer. A short word can turn up inside another by chance.
      if (options[0].length > 3) assert.ok(!question.toLocaleLowerCase(code).includes(options[0].toLocaleLowerCase(code)), `${code} ${id}: gives its answer away`);
    }
  }
});

test("the collection has something to ask about every month, from the world and from every country it knows", () => {
  for (const { id, month, from, area, level } of yearBank) {
    assert.ok(Number.isInteger(month) && month >= 1 && month <= 12 && [1, 2, 3].includes(level) && yearAreas.includes(area), id);
    assert.ok(from === "world" || yearCountries.includes(from), id);
  }
  for (let month = 1; month <= 12; month += 1) {
    const world = yearBank.filter((entry) => entry.month === month && entry.from === "world");
    assert.ok(world.length >= 3, `month ${month}`);
  }
  for (const country of yearCountries) {
    const months = new Set(yearBank.filter(({ from }) => from === country).map(({ month }) => month));
    assert.ok(months.size > homeShare, country);
  }
});

test("a ready-made quiz has one question from each month, some from home and no answer twice", () => {
  let seed = 1;
  for (const country of ["", ...yearCountries]) for (const difficulty of ["easy", "mixed", "hard"]) for (const areas of [undefined, ["sport"], ["odd", "science"]]) {
    for (let round = 0; round < 8; round += 1) {
      const items = dealYear(english, { country, difficulty, areas }, sequence(seed += 7));
      const game = { title: "2026", items };
      const label = `${country || "world"} ${difficulty} ${areas ?? "all"}`;
      assert.ok(canPlay(yearFormat, game), label);
      assert.deepEqual(repeatedItems(yearFormat, game), [], label);
      const dealt = items.map(({ question }) => byQuestion.get(question));
      assert.ok(dealt.every(({ notAt }) => !notAt || notAt !== country), label);
      assert.deepEqual(dealt.map(({ month }) => month), dealt.map((_, index) => monthOf(index)), label);
      assert.equal(new Set(dealt.map(({ about }) => about)).size, 12, label);
      assert.equal(dealt.filter(({ from }) => from !== "world").length, country ? homeShare : 0, label);
      assert.ok(dealt.every(({ from }) => from === "world" || from === country), label);
      for (const { question, options, correct } of items) {
        const [id] = Object.entries(english).find(([, [text]]) => text === question);
        assert.equal(options[correct], english[id][1][0], "the right choice is still the right one after the shuffle");
      }
    }
  }
});

// The quiz borrows the Jeopardy board's promise: every month has a step, as a clue has a value.
test("every month's question has a step: four gifts, five that take a moment and three to argue about", () => {
  for (const steps of [steadySteps, ...Array.from({ length: 200 }, (_, seed) => planSteps(sequence(seed * 13 + 1)))]) {
    assert.equal(steps.length, 12);
    assert.deepEqual([1, 2, 3].map((step) => steps.filter((value) => value === step).length), [4, 5, 3], steps.join());
    assert.equal(steps[0], 1, "January opens on a gift");
    assert.ok(steps.every((step, index) => !(step === 3 && steps[index - 1] === 3)), `the hardest never come two in a row: ${steps}`);
    assert.ok(steps.every((step, index) => !(step === steps[index - 1] && step === steps[index - 2])), `no step three times running: ${steps}`);
  }
  for (const levels of Object.values(stepLevels)) assert.ok(levels[0] <= levels[1] && levels[1] <= levels[2] && levels[0] < levels[2]);
  for (const numbers of Object.values(shares)) assert.ok(numbers[0] > numbers[1] && numbers[1] > numbers[2] && numbers[2] > 25, "a blind guess gets 25");
  assert.ok(shares.easy.every((share, step) => share > shares.mixed[step] && shares.mixed[step] > shares.hard[step]));
});

test("a ready-made quiz mixes easy and hard questions and spreads its subjects over the year", () => {
  const rounds = 300;
  const seen = { easy: [0, 0, 0], mixed: [0, 0, 0], hard: [0, 0, 0] };
  let crowded = 0, neighbours = 0, seed = 3;
  for (let round = 0; round < rounds; round += 1) {
    const difficulty = ["easy", "mixed", "hard"][round % 3];
    const dealt = dealYear(english, { country: ["", "DK", "GB", "JP"][round % 4], difficulty }, sequence(seed += 11)).map(({ question }) => byQuestion.get(question));
    for (const { level } of dealt) seen[difficulty][level - 1] += 1;
    const counts = yearAreas.map((area) => dealt.filter((entry) => entry.area === area).length);
    if (Math.max(...counts) > 4) crowded += 1;
    assert.ok(Math.max(...counts) <= 5, `one subject fills the quiz: ${counts}`);
    neighbours += dealt.filter((entry, index) => index && entry.area === dealt[index - 1].area).length;
    if (difficulty === "mixed") {
      assert.ok(dealt.filter(({ level }) => level === 1).length >= 2, "a quiz has its gifts");
      assert.ok(dealt.some(({ level }) => level === 3), "and a question to argue about");
    }
  }
  assert.ok(crowded <= rounds / 20, `${crowded} quizzes with one subject more than four times`);
  assert.ok(neighbours / rounds < 1.2, "the same subject seldom comes two months running");
  // What everybody heard of is most of an easy quiz, and what few followed has its place in a hard one.
  assert.ok(seen.easy[0] > seen.mixed[0] && seen.mixed[0] > seen.hard[0], JSON.stringify(seen));
  assert.ok(seen.hard[2] > seen.mixed[2] && seen.mixed[2] > seen.easy[2], JSON.stringify(seen));
});

test("a year is planned by step, with no subject taking more than its share and not around one name", () => {
  const entry = (area, level, more = {}) => ({ area, level, home: false, ...more });
  const steps = [1, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1];
  // Every month offers a question at its step and one a level off, about the same thing: the step decides.
  const level = steps.map((step, index) => [entry(yearAreas[index % 5], step === 3 ? 2 : step + 1, { id: `off ${index}` }), entry(yearAreas[index % 5], step, { id: `fit ${index}` })]);
  assert.ok(spreadYear(level, { steps }, sequence(9)).every(({ id }) => id.startsWith("fit")));
  // When the question at its step is about sport every month, sport still does not fill the year.
  const sporty = steps.map((step, index) => [entry("sport", step, { id: `fit ${index}` }), entry(yearAreas[index % 4], step === 3 ? 2 : step + 1, { id: `off ${index}` })]);
  const sport = spreadYear(sporty, { steps }, sequence(9)).filter(({ area }) => area === "sport").length;
  assert.ok(sport >= 3 && sport <= 6, `${sport} of twelve about sport`);
  // Two questions that fit as well: the one that names what an earlier month asked about steps aside.
  const named = steps.map((step, index) => [entry("sport", step, { id: `cup ${index}`, names: ["Cup"] }), entry("sport", step, { id: `other ${index}`, names: [`Name${index}`] })]);
  assert.ok(spreadYear(named, { steps }, sequence(4)).filter(({ id }) => id.startsWith("cup")).length <= 4);
  assert.equal(spreadYear([[entry("sport", 1)], []], { steps: [1, 2] }), null, "a month with nothing to ask leaves no quiz");
});

test("a new quiz brings other questions than the one it replaces", () => {
  const first = dealYear(english, { country: "DK" }, sequence(5)).map(({ question }) => question);
  const second = dealYear(english, { country: "DK", avoid: first }, sequence(6)).map(({ question }) => question);
  assert.ok(second.filter((question) => first.includes(question)).length <= 1);
});

test("a country is known by its code, and by its name in any language of the game", () => {
  for (const [name, code] of [["DK", "DK"], ["Danmark", "DK"], ["danmark", "DK"], ["Deutschland", "DE"], ["日本", "JP"], ["UK", "GB"],
    ["Großbritannien", "GB"], ["Storbritannien", "GB"], [" USA ", "US"], ["Norway", ""], ["", ""], [undefined, ""], [4, ""]]) assert.equal(countryCode(name), code, String(name));
  assert.equal(unknownCountry("Norway"), true);
  assert.equal(unknownCountry("Denmark"), false);
  assert.equal(unknownCountry(""), false);
  // The first guess follows the device's clock and then the language. English alone says nothing.
  assert.equal(guessCountry("en", "Europe/Copenhagen"), "DK");
  assert.equal(guessCountry("da", "America/Toronto"), "DK");
  assert.equal(guessCountry("en", "Europe/Oslo"), "");
  assert.deepEqual(areasOf([]), yearAreas);
  assert.deepEqual(areasOf(["odd", "sport", "nonsense"]), ["sport", "odd"]);
  assert.equal(monthName(0, "en"), "January");
  assert.equal(monthName(11, "da"), "december");
});

test("the quiz is played like the Quickfire Quiz, month by month, and a reload keeps it", () => {
  const game = { title: "That Was 2026", language: "en", items: dealYear(english, { country: "GB" }) };
  let session = { ...createSession(yearFormat, game, ["Ann", "Ben", "Cleo"], { timers: true }), id: "year" };
  assert.equal(itemCount(yearFormat, game), formats[yearFormat].count);
  session = hostAction(session, { type: "open", index: 0, now: 1000 });
  assert.ok(session.current.clock, "against the clock there is time to read the question and answer it");
  for (let index = 0; index < 12; index += 1) {
    session = hostAction(session, { type: "reveal" });
    session = hostAction(session, { type: "mark", team: 0, index });
    if (index % 2) session = hostAction(session, { type: "mark", team: 2, index });
    assert.ok(savedSession(JSON.parse(JSON.stringify(session))), `question ${index + 1} is kept over a reload`);
    session = hostAction(session, { type: "tally", next: true, index });
  }
  assert.ok(isOver(session));
  assert.deepEqual(session.teams.map(({ score }) => score), [1200, 0, 600]);
});

// The host asked for harder questions to be worth more, as on a Jeopardy board.
test("a harder question is worth more: 100, 200 or 300 points by its step", async () => {
  assert.deepEqual(stepPoints, [100, 200, 300]);
  const steps = planSteps(sequence(5));
  const game = { title: "That Was 2026", language: "en", steps, items: dealYear(english, { country: "GB", steps }, sequence(8)) };
  assert.equal(yearSteps(game), steps);
  assert.deepEqual(steps.map((_, index) => roundPoints(yearFormat, { index }, game)), steps.map((step) => step * 100));
  assert.equal(rulesKey(yearFormat, game), "format.year.rules");

  // Ann gets every question and Ben only the hardest three; the last question is taken back and given again.
  let session = { ...createSession(yearFormat, game, ["Ann", "Ben"]), id: "worth" };
  session = hostAction(session, { type: "open", index: 0 });
  for (let index = 0; index < 12; index += 1) {
    session = hostAction(session, { type: "reveal" });
    session = hostAction(session, { type: "mark", team: 0, index });
    if (steps[index] === 3) session = hostAction(session, { type: "mark", team: 1, index });
    const before = session.teams[0].score;
    assert.ok(savedSession(JSON.parse(JSON.stringify(session))), "a reload keeps a quiz with steps");
    session = hostAction(session, { type: "tally", next: true, index });
    assert.equal(session.teams[0].score - before, steps[index] * 100, `question ${index + 1} gives what its step is worth`);
  }
  assert.ok(isOver(session));
  assert.deepEqual(session.teams.map(({ score }) => score), [4 * 100 + 5 * 200 + 3 * 300, 3 * 300]);
  assert.ok(canUndo(session));
  const undone = hostAction(session, { type: "undo" });
  assert.equal(session.teams[0].score - undone.teams[0].score, steps[11] * 100, "Undo takes back what the question gave");

  // The plan the quiz keeps is the one it was dealt to: what is worth most is what fewest have heard of.
  const levels = [[], [], []];
  for (let seed = 1; seed <= 120; seed += 1) {
    const plan = planSteps(sequence(seed * 7));
    dealYear(english, { steps: plan }, sequence(seed * 31)).forEach(({ question }, index) => levels[plan[index] - 1].push(byQuestion.get(question).level));
  }
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
  assert.ok(mean(levels[0]) + 0.5 < mean(levels[1]) && mean(levels[1]) + 0.5 < mean(levels[2]), levels.map(mean).join());

  // The steps go where the game goes: into a saved or shared copy, and no other game takes them.
  assert.deepEqual(gameContent(yearFormat, game).steps, steps);
  assert.notEqual(gameContent(yearFormat, game).steps, steps, "a copy, not the same list");
  assert.equal("steps" in gameContent("quiz", { ...game, items: game.items.slice(0, formats.quiz.count) }), false);

  // A quiz from before the steps, or one whose steps cannot be read, is worth 100 points a question and says so.
  for (const broken of [undefined, null, [1, 2, 3], Array(12).fill(4), Array(12).fill(0), Array(12).fill(1.5), Array(12).fill("2"), "123212312231", { 0: 1 }]) {
    const flat = { ...game, steps: broken };
    assert.equal(yearSteps(flat), null);
    assert.deepEqual(steps.map((_, index) => yearPoints(flat, index)), Array(12).fill(100));
    assert.equal(roundPoints(yearFormat, { index: 2 }, flat), 100);
    assert.equal("steps" in gameContent(yearFormat, flat), false);
    assert.equal(rulesKey(yearFormat, flat), "format.year.rules.flat");
    assert.ok(savedSession(JSON.parse(JSON.stringify({ ...createSession(yearFormat, flat, ["Ann", "Ben"]), id: "flat" }))));
  }
  assert.equal(rulesKey("quiz", {}), "format.quiz.rules");

  // Every language says what the three steps are worth, in the rules and in the builder.
  for (const { code } of languages) {
    await loadLocale(code);
    const t = translator(code);
    for (const key of ["format.year.rules", "year.worthHint"]) for (const points of stepPoints) assert.ok(t(key).includes(String(points)), `${code}: ${key} names ${points}`);
    assert.ok(t("format.year.rules.flat").includes("100") && !t("format.year.rules.flat").includes("300"), code);
  }
});

test("a story is kept with its question, and one that is too long is refused", () => {
  const [item] = dealYear(english);
  assert.equal(validItem(yearFormat, { ...item, story: undefined }), true);
  assert.equal(validItem(yearFormat, { ...item, story: "" }), true);
  assert.equal(validItem(yearFormat, { ...item, story: "x".repeat(maxStory + 1) }), false);
  assert.equal(validItem(yearFormat, { ...item, story: 4 }), false);
  const items = dealYear(english);
  assert.deepEqual(gameContent(yearFormat, { title: "2026", items, extra: 1 }), { title: "2026", items });
});

test("the builder keeps where the table is from and what to ask about, and drops what it cannot read", () => {
  const kept = { country: elsewhere, place: "Norway", areas: ["sport"], difficulty: "hard" };
  assert.deepEqual(savedDraft(yearFormat, kept), kept);
  assert.deepEqual(savedDraft(yearFormat, { country: "" }), { country: "" });
  assert.deepEqual(savedDraft(yearFormat, { country: "XX", place: "x".repeat(80), areas: ["gossip"] }), {});
});

test("the facts the AI writes from cover every month, and each has its sources in the docs", () => {
  for (let index = 0; index < 12; index += 1) {
    assert.ok(yearFacts.filter(({ month, from }) => month === index + 1 && from === "world").length >= 5, `month ${index + 1}`);
    for (const country of yearCountries) assert.ok(yearFacts.some(({ month, from }) => month === index + 1 && from === country), `${country} ${index + 1}`);
  }
  const sourced = readFileSync(new URL("../docs/year-2026-facts.jsonl", import.meta.url), "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(new Set(sourced.map(({ fact }) => fact)), new Set(yearFacts.map(({ fact }) => fact)));
  assert.ok(sourced.every(({ sources }) => Array.isArray(sources) && sources.length >= 1));
  const [{ month, facts }] = factsOf([7], "Danmark");
  assert.equal(month, "August");
  assert.ok(facts.some((fact) => /Danes/.test(fact)) && !facts.some((fact) => /Oktoberfest/.test(fact)));
});

// The AI as it answers a quarter of the year: two questions for each month, whose answers name their place.
const question = (name) => ({ question: `Who is ${name}'s neighbour?`, options: [`Answer ${name}`, `${name} two`, `${name} three`, `${name} four`], correct: 0, story: `Story ${name}.` });
const reply = (value) => Response.json({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify(value) }] }] });
const send = (body) => new Request("http://localhost/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ notes: "", ...body }) });
const settings = { apiKey: "test", now: () => new Date("2026-12-28T12:00:00Z") };
function writer(sent, change = {}) {
  return async (_, { body }) => {
    const request = JSON.parse(body);
    const input = JSON.parse(request.input);
    const name = request.text.format.name;
    sent.push({ ...request, name, input });
    if (change[name]) return change[name](request, input);
    if (name === "year_home") return reply({ items: [2, 5, 8].map((month) => ({ month, happened: "It did.", ...question(`Home ${month}`) })) });
    const part = Number(name.at(-1));
    return reply({ ...(part === 1 ? { title: "2026 and All That" } : {}),
      items: input.questions.map(({ month, place }, index) => question(`${place} ${month} ${index % 2}`)),
      ...(request.text.format.schema.properties.group ? { group: [] } : {}) });
  };
}

test("the AI writes the year a quarter at a time, from the facts of each month and nothing else", async () => {
  const sent = [];
  const response = await handleGenerate(send({ format: "year", difficulty: "mixed", language: "da", country: "DK", areas: ["sport"] }), { ...settings, fetcher: writer(sent) });
  const { game } = await response.json();
  assert.equal(response.status, 200);
  assert.ok(canPlay(yearFormat, game));
  assert.equal(game.title, "2026 and All That");
  // The game keeps the plan it was written to: a month's step is what its question is worth.
  const steps = yearSteps(game);
  assert.ok(steps, "the quiz comes with its steps");
  assert.deepEqual(sent.map(({ name }) => name).sort(), ["year_quarter_1", "year_quarter_2", "year_quarter_3", "year_quarter_4"]);
  const known = new Map(yearFacts.map((entry) => [entry.fact, entry]));
  for (const { input, tools, instructions } of sent) {
    assert.equal(tools, undefined, "a country the game knows is never looked up");
    assert.match(instructions, /you do not know the year 2026 yourself/);
    assert.match(instructions, /Danish/);
    assert.equal(input.questions.length, 4, "a question for each month and one spare");
    assert.ok(input.questions.every(({ step }) => [1, 2, 3].includes(step)));
    for (const { month, place, facts } of input.questions) {
      assert.ok(facts.length >= 1);
      for (const fact of facts) assert.deepEqual([known.get(fact).month, known.get(fact).from], [new Date(`${month} 1, 2026`).getMonth() + 1, place === "home" ? "DK" : "world"]);
    }
  }
  // Every question is sent with its step, and what a step is worth is said in numbers.
  const asked = sent.flatMap(({ input }) => input.questions);
  assert.ok(sent.every(({ instructions }) => instructions.includes(`about ${shares.mixed[0]} should pick the right choice of a step 1 question`)));
  // What everybody heard of is asked at the first step. One quiz about sport alone has too few facts to show it,
  // so it is counted over the questions of twenty quizzes about everything.
  const fames = [[], [], []];
  for (let seed = 1; seed <= 20; seed += 1) {
    const many = [];
    await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en", country: "DK" }), { ...settings, random: sequence(seed * 97), fetcher: writer(many) });
    for (const { step, facts } of many.flatMap(({ input }) => input.questions)) fames[step - 1].push(known.get(facts[0]).fame);
  }
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
  assert.ok(mean(fames[0]) + 0.4 < mean(fames[1]) && mean(fames[1]) + 0.4 < mean(fames[2]), fames.map(mean).join());
  assert.deepEqual(steps.length, 12);
  for (const { month, step } of asked) assert.equal(step, steps[new Date(`${month} 1, 2026`).getMonth()]);
  assert.equal(asked.filter(({ place }, index) => place === "home" && asked.findIndex((entry) => entry.month === asked[index].month) === index).length, homeShare, "five months are planned to be from home");
  assert.ok(game.items.filter(({ options }) => options.some((option) => /Answer home/.test(option))).length <= homeShare);
  assert.ok(game.items.some(({ options }) => options.some((option) => /Answer home/.test(option))));
  assert.equal(repeatedItems(yearFormat, game).length, 0);
});

test("a country the facts do not cover is looked up on the web, and a search that fails leaves a quiz about the world", async () => {
  const sent = [];
  const found = await (await handleGenerate(send({ format: "year", difficulty: "easy", language: "en", country: "Norway" }), { ...settings, fetcher: writer(sent) })).json();
  const search = sent.find(({ name }) => name === "year_home");
  assert.deepEqual(search.tools, [{ type: "web_search", search_context_size: "low" }]);
  assert.ok(search.max_tool_calls <= 6);
  assert.equal(search.input.country, "Norway");
  assert.equal(sent.filter(({ tools }) => tools).length, 1);
  assert.match(found.game.items[1].options.join(), /Answer Home 2/);
  assert.equal(found.abroad, undefined);
  const failed = await (await handleGenerate(send({ format: "year", difficulty: "easy", language: "en", country: "Atlantis" }), { ...settings,
    fetcher: writer([], { year_home: () => new Response("", { status: 500 }) }) })).json();
  assert.ok(canPlay(yearFormat, failed.game));
  assert.equal(failed.abroad, false);
});

test("what happened to the group is asked in its month, twice a game at most", async () => {
  const sent = [];
  const group = (month) => (request, input) => reply({ ...(month === 1 ? { title: "Ours" } : {}),
    items: input.questions.map((entry, index) => question(`${entry.place} ${entry.month} ${index % 2}`)), group: [{ month, ...question(`Group ${month}`) }] });
  const { game } = await (await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en", country: "", notes: "Anna got married in June." }), { ...settings,
    fetcher: writer(sent, { year_quarter_1: group(1), year_quarter_2: group(6), year_quarter_3: group(9), year_quarter_4: group(2) }) })).json();
  const own = game.items.flatMap(({ options }, index) => options.some((option) => /Answer Group/.test(option)) ? [index + 1] : []);
  assert.equal(own.length, 2);
  assert.ok(own.every((month) => [1, 6, 9].includes(month)), "a part may only write about its own months");
  assert.equal(sent.filter(({ input }) => input.undated).length, 1);
});

test("one broken question costs nothing, and a broken quarter is written once more", async () => {
  let tries = 0;
  const { game } = await (await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en" }), { ...settings, fetcher: writer([], {
    year_quarter_2: (request, input) => {
      const items = input.questions.map((entry, index) => question(`${entry.place} ${entry.month} ${index % 2}`));
      tries += 1;
      // The month with two questions can lose one of them; a month left with none is a quarter to write again.
      const twice = input.questions.findIndex(({ month }, place) => input.questions.findIndex((entry) => entry.month === month) !== place);
      return reply({ items: tries === 1 ? items.slice(0, 3) : items.map((item, place) => place === twice ? { ...item, options: ["a", "a", "b", "c"] } : item) });
    },
  }) })).json();
  assert.equal(tries, 2);
  assert.ok(canPlay(yearFormat, game));
});

test("a month takes another question when its first choice repeats an answer", () => {
  const entry = (from, name) => ({ from, cost: 0, item: question(name) });
  const written = Array.from({ length: 12 }, (_, index) => [entry("world", `W${index}`), entry("world", `V${index}`)]);
  written[3] = [entry("world", "W0")];
  written[0] = [entry("world", "W0"), entry("world", "Other")];
  const keys = pickMonths(written, sequence(3)).map((item) => answerKey(itemAnswer(item)));
  assert.ok(keys.every((key, index) => !keys.some((other, place) => place !== index && sameAnswer(key, other))));
});

test("sources a search leaves in the text are taken out, and a story too long is left out", () => {
  const tidy = tidyYearItem({ question: "Who won? ([nrk.no](https://nrk.no/a?utm_source=x))", options: ["A [b](https://b.no)", "B", "C", "D"], correct: 0, story: "x".repeat(maxStory + 1) });
  assert.deepEqual(tidy, { question: "Who won?", options: ["A", "B", "C", "D"], correct: 0 });
});

test("the check reads a quarter at a time beside that quarter's facts", async () => {
  const sent = [];
  const game = { title: "2026", language: "en", items: dealYear(english, { country: "DK" }) };
  const checker = async (_, { body }) => {
    const request = JSON.parse(body);
    const input = JSON.parse(request.input);
    sent.push({ ...request, input });
    return reply({ results: input.items.map((item) => ({ verdict: "ok", note: "", item: { ...item, marked: undefined } })) });
  };
  const checked = await (await handleGenerate(send({ format: "year", check: { game }, language: "en", country: "DK" }), { ...settings, fetcher: checker })).json();
  assert.deepEqual(checked, { fixes: [], checked: 12, total: 12 });
  assert.equal(sent.length, 4);
  for (const { input, tools } of sent) {
    assert.equal(input.months.length, 3);
    assert.equal(tools, undefined);
  }
  sent.length = 0;
  await handleGenerate(send({ format: "year", check: { game }, language: "en", country: "Norway" }), { ...settings, fetcher: checker });
  assert.ok(sent.every(({ tools }) => tools), "what was looked up for another country may be looked up again");
});

test("a rewritten question stays in its month, takes no answer the quiz has, and is read a second time", async () => {
  const sent = [];
  const game = { title: "2026", language: "en", items: dealYear(english, { country: "DK" }) };
  const taken = itemAnswer(game.items[0]);
  const fetcher = async (_, { body }) => {
    const request = JSON.parse(body);
    const input = JSON.parse(request.input);
    sent.push({ name: request.text.format.name, input, instructions: request.instructions });
    if (request.text.format.name === "year_item") {
      return reply(sent.length === 1 ? { ...question("New"), options: [taken, "One", "Two", "Three"] } : question("New"));
    }
    return reply({ results: [{ verdict: "ok", note: "", item: question("New") }] });
  };
  const { item, checked } = await (await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en", country: "DK",
    replace: { game, index: 4, instruction: "About sport" } }), { ...settings, fetcher })).json();
  assert.equal(itemAnswer(item), "Answer New");
  assert.equal(checked, true);
  assert.deepEqual(sent.map(({ name }) => name), ["year_item", "year_item", "year_check"]);
  assert.ok(sent[1].input.avoid.includes(taken));
  assert.deepEqual(new Set(sent[0].input.facts), new Set(factsOf([4], "DK")[0].facts));
  assert.match(sent[0].instructions, new RegExp(`it is a step ${steadySteps[4]} question`));
  // A quiz with steps has the question written for the step its month has in that game, which is what it is worth.
  for (const step of [1, 2, 3]) {
    sent.length = 0;
    const planned = { ...game, steps: steadySteps.map((value, index) => index === 4 ? step : value) };
    await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en", country: "DK", replace: { game: planned, index: 4, instruction: "" } }), { ...settings, fetcher });
    assert.match(sent.find(({ name }) => name === "year_item").instructions, new RegExp(`it is a step ${step} question`));
  }
});

test("a request with a country or an area that cannot be is refused", async () => {
  assert.equal(validYearBrief({}), true);
  assert.equal(validYearBrief({ country: "x".repeat(41) }), false);
  assert.equal(validYearBrief({ areas: ["gossip"] }), false);
  for (const wrong of [{ country: 4 }, { areas: "sport" }, { areas: ["gossip"] }, { difficulty: "naughty" }, { notes: 4 }]) {
    const response = await handleGenerate(send({ format: "year", difficulty: "mixed", language: "en", ...wrong }), { ...settings, fetcher: () => assert.fail("nothing is sent") });
    assert.equal(response.status, 400, JSON.stringify(wrong));
  }
  assert.equal(typeof handleYear, "function");
});
