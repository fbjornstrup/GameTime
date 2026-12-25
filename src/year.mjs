import { answerKey, sameAnswer } from "./answers.mjs";
import { languages } from "./i18n/languages.mjs";
import { shuffle } from "./party.mjs";
import { yearBank } from "./year-bank.mjs";

// The New Year's quiz: twelve multiple-choice questions about the year that is ending, one from each month, so a
// game walks through the year from January to December. It is made in the builder and played like the Quickfire
// Quiz (everyone picks an answer, the host ticks who was right); what is its own is what stands here.
export const yearFormat = "year";
export const yearInfo = { label: "question", count: 12 };

// A question may carry a short story that is read out with its answer.
export const maxStory = 200;

// The countries the game knows the year of: the host says where the table is from, and some of the questions are
// from there. Any other country can be typed in, and the AI then looks its news up.
export const yearCountries = ["DK", "DE", "FR", "GB", "JP", "US"];
export const maxPlace = 40;
export const elsewhere = "other";
// How many of the twelve questions are from home at most. The rest are from the whole world: the host asked for a
// quiz that is a bit more about home, not one that is only about it.
export const homeShare = 5;

// What the questions can be about. All of it unless the host takes something out.
export const yearAreas = ["politics", "sport", "culture", "science", "odd"];

export function isYearCountry(value) {
  return yearCountries.includes(value);
}

// The country a host means: one of the codes, or a name typed in any language the game speaks ("Danmark", "UK").
const nicknames = { UK: "GB", BRITAIN: "GB", "GREAT BRITAIN": "GB", STORBRITANNIEN: "GB", GROSSBRITANNIEN: "GB", USA: "US", AMERICA: "US" };
export function countryCode(value) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  if (isYearCountry(text)) return text;
  const name = text.toLocaleUpperCase("en").replace(/ß/g, "SS");
  if (nicknames[name]) return nicknames[name];
  return yearCountries.find((code) => languages.some((language) =>
    new Intl.DisplayNames([language.code], { type: "region" }).of(code).toLocaleUpperCase("en") === name)) ?? "";
}

// The areas a draft asks for. None picked, or none known, means all of them.
export function areasOf(value) {
  const picked = Array.isArray(value) ? yearAreas.filter((area) => value.includes(area)) : [];
  return picked.length ? picked : yearAreas;
}

// The country a first quiz starts with, which the host sees and can change: the one the device's clock is set to
// where the game knows it, or else the one the language is spoken in. A browser's own language says less: half of
// Europe has it in American English. English alone says nothing, so there it starts with the whole world.
const zones = {
  "Europe/Copenhagen": "DK", "Europe/Berlin": "DE", "Europe/Busingen": "DE", "Europe/Paris": "FR", "Europe/London": "GB",
  "Asia/Tokyo": "JP", "America/New_York": "US", "America/Detroit": "US", "America/Chicago": "US", "America/Denver": "US",
  "America/Boise": "US", "America/Phoenix": "US", "America/Los_Angeles": "US", "America/Anchorage": "US", "Pacific/Honolulu": "US",
};
const homes = { da: "DK", de: "DE", fr: "FR", ja: "JP" };
export function guessCountry(language, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  return zones[zone] ?? homes[language] ?? "";
}

// The month a question is about, by its place in the game: 1 for January.
export function monthOf(index) {
  return index + 1;
}

export function monthName(index, language, style = "long") {
  return new Intl.DateTimeFormat(language, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2026, index, 15)));
}

// A question's choices in a random order: the ready-made ones have the right choice first.
export function mixChoices(item, random = Math.random) {
  const answer = item.options[item.correct];
  const options = shuffle(item.options, random);
  return { ...item, options, correct: options.indexOf(answer) };
}

// A quiz is laid out the way a Jeopardy board is. A board's values promise how hard a clue is, and its categories
// keep the subjects apart; here every month's question has a step, and the subjects are spread over the year.
// Step 1 is a gift, step 2 takes a moment and step 3 is the one the table argues about. A quiz of twelve has
// four, five and three of them. Left to chance, a quiz for Denmark was half sport and had its hard questions in a row.
const stepMix = [4, 5, 3];
// The plan when chance finds none, and the step of a question that is written again by itself, by its month.
export const steadySteps = [1, 2, 3, 2, 1, 2, 3, 1, 2, 2, 3, 1];

// The step of each month's question. January opens on a gift, the hardest never come two in a row, and no step
// comes three times running.
export function planSteps(random = Math.random) {
  const rest = stepMix.flatMap((count, index) => Array(index ? count : count - 1).fill(index + 1));
  for (let attempt = 0; attempt < 60; attempt++) {
    const steps = [1, ...shuffle(rest, random)];
    if (steps.every((step, index) => !(step === 3 && steps[index - 1] === 3) &&
      !(step === steps[index - 1] && step === steps[index - 2]))) return steps;
  }
  return steadySteps;
}

// How well known the thing to ask about should be for each step, 1 (everyone heard of it) to 3 (only those who
// follow such things), in a quiz of each difficulty. The ready-made questions carry such a level each.
export const stepLevels = { easy: [1, 1, 2], mixed: [1, 2, 3], hard: [2, 2.5, 3] };

// What a question is worth: a hundred points for each step, as a clue's value on a board says how hard it is. A
// game keeps the steps it was planned with (`steps`, one for each month), so a question that is written again, or
// corrected, is worth what its month was. A quiz without them is worth 100 points a question.
export const stepPoints = [100, 200, 300];
export function yearSteps(game) {
  const steps = game?.steps;
  return Array.isArray(steps) && steps.length === yearInfo.count && steps.every((step) => step === 1 || step === 2 || step === 3) ? steps : null;
}
export function yearPoints(game, index) {
  return stepPoints[(yearSteps(game)?.[index] ?? 1) - 1];
}

// Chooses what each month asks about. `choices` holds, for each month, what there is: entries with an `area`, a
// `level`, whether they are from `home`, and optionally a `cost` of their own, an `about` and an answer's `key`,
// neither of which a quiz has twice, and the `names` they speak of. Up to `homeShare` months ask about home, the
// best suited first, and the host's areas come before all others. Then a month takes what suits its step, unless
// that gives one area more than its share of the year; where there is a choice left, the same area does not come
// two months running, and the same names (one person, one tournament) do not come again and again. Returns one entry for each month, or null when the months
// cannot all be filled.
export function spreadYear(choices, { areas = yearAreas, steps, levels = stepLevels.mixed }, random = Math.random) {
  const months = choices.map((_, index) => index);
  const most = Math.ceil(months.length / areas.length);
  const listed = choices.map((list, index) => list.map((entry) => ({ entry, month: index,
    // What the host asked for comes first and the step second; chance decides between equals.
    cost: (areas.includes(entry.area) ? 0 : 20) + Math.abs(entry.level - levels[steps[index] - 1]) * 4 + (entry.cost ?? 0) + random() * 1.5 })));
  const best = (index) => Math.min(...listed[index].filter(({ entry }) => entry.home).map(({ cost }) => cost));
  const home = new Set(months.filter((index) => listed[index].some(({ entry }) => entry.home))
    .map((index) => ({ index, cost: best(index) + random() * 2 })).sort((one, other) => one.cost - other.cost)
    .slice(0, homeShare).map(({ index }) => index));
  // The questions from home are dealt first, so one from the world never takes their answer, and then the months
  // with the fewest choices. A choice that leaves a later month with nothing is taken back.
  const order = [...months].sort((one, other) => home.has(other) - home.has(one) || listed[one].length - listed[other].length);
  const picked = [];
  const weight = ({ entry, month, cost }) => {
    const same = picked.filter((other) => other.entry.area === entry.area);
    const shared = entry.names ? picked.filter((other) => other.entry.names?.some((name) => entry.names.includes(name))).length : 0;
    return cost + (entry.home === home.has(month) ? 0 : 100) + (same.length >= most ? 8 : same.length * 1.2) +
      (same.some((other) => Math.abs(other.month - month) === 1) ? 2.5 : 0) + shared * 1.5;
  };
  const clash = (one, other) => (one.about !== undefined && one.about === other.about) ||
    (one.key !== undefined && other.key !== undefined && sameAnswer(one.key, other.key));
  const deal = (place) => {
    if (place === order.length) return true;
    const open = listed[order[place]].map((choice) => ({ choice, weight: weight(choice) })).sort((one, other) => one.weight - other.weight);
    for (const { choice } of open) {
      if (picked.some((other) => clash(other.entry, choice.entry))) continue;
      picked.push(choice);
      if (deal(place + 1)) return true;
      picked.pop();
    }
    return false;
  };
  if (!deal(0)) return null;
  return [...picked].sort((one, other) => one.month - other.month).map(({ entry }) => entry);
}

// Deals a quiz from the ready-made questions: one from each month, some from home, never one answer twice and
// never two about the same thing. `texts` are the questions in a language (src/i18n/year/), by id, and `avoid` the
// questions the host has just seen, which come back only when a month has nothing else. `steps` is the plan the
// game is dealt to and then keeps, so that its harder questions are worth more.
export function dealYear(texts, { country = "", areas, difficulty = "mixed", avoid = [], steps } = {}, random = Math.random) {
  const entries = yearBank.filter(({ id, notAt }) => Array.isArray(texts?.[id]) && (!notAt || notAt !== country)).map((entry) => {
    const [question, options, story] = texts[entry.id];
    return { ...entry, home: entry.from === country, item: { question, options, correct: 0, story }, key: answerKey(options[0]),
      cost: avoid.includes(question) ? 6 : 0 };
  });
  const choices = Array.from({ length: yearInfo.count }, (_, index) =>
    entries.filter((entry) => entry.month === index + 1 && (entry.from === "world" || entry.home)));
  const picked = spreadYear(choices, { areas: areasOf(areas), steps: steps ?? planSteps(random), levels: stepLevels[difficulty] ?? stepLevels.mixed }, random);
  return picked && picked.map(({ item }) => mixChoices(item, random));
}
