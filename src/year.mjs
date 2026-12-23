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

// How far a question's level (1 to 3) is from what a difficulty asks for: an easy quiz keeps to what everyone
// heard about and a hard one leaves that out, as long as there is something else to ask.
const distance = { easy: [0, 1, 4], mixed: [0, 0, 0], hard: [4, 1, 0] };

// Deals a quiz from the ready-made questions: one from each month, some from home, never one answer twice and
// never two about the same thing. `texts` are the questions in a language (src/i18n/year/), by id, and `avoid` the
// questions the host has just seen, which come back only when a month has nothing else.
export function dealYear(texts, { country = "", areas, difficulty = "mixed", avoid = [] } = {}, random = Math.random) {
  const wanted = areasOf(areas);
  const steps = distance[difficulty] ?? distance.mixed;
  const entries = yearBank.filter(({ id, notAt }) => Array.isArray(texts?.[id]) && (!notAt || notAt !== country)).map((entry) => {
    const [question, options, story] = texts[entry.id];
    return { ...entry, item: { question, options, correct: 0, story }, key: answerKey(options[0]),
      // What the host asked for comes first and the level second; chance decides between equals.
      cost: (wanted.includes(entry.area) ? 0 : 10) + steps[entry.level - 1] + (avoid.includes(question) ? 6 : 0) + random() * 1.5 };
  });
  const months = Array.from({ length: yearInfo.count }, (_, index) => index + 1);
  // The months a question from home is asked in: up to `homeShare` of those that have one, the best suited first.
  const local = entries.filter(({ from }) => from === country);
  const best = (month) => Math.min(...local.filter((entry) => entry.month === month).map(({ cost }) => cost));
  const home = new Set(months.filter((month) => local.some((entry) => entry.month === month))
    .map((month) => ({ month, cost: best(month) + random() * 2 })).sort((one, other) => one.cost - other.cost)
    .slice(0, homeShare).map(({ month }) => month));
  const choices = months.map((month) => entries
    .filter((entry) => entry.month === month && (entry.from === "world" || entry.from === country))
    .map((entry) => ({ ...entry, cost: entry.cost + ((entry.from === country) === home.has(month) ? 0 : 30) }))
    .sort((one, other) => one.cost - other.cost));
  // The questions from home are dealt first, so one from the world never takes their answer, and then the months
  // with the fewest choices. A choice that leaves a later month with nothing is taken back.
  const order = months.map((_, index) => index).sort((one, other) =>
    home.has(other + 1) - home.has(one + 1) || choices[one].length - choices[other].length);
  const picked = [];
  const deal = (place) => {
    if (place === order.length) return true;
    for (const entry of choices[order[place]]) {
      if (picked.some((other) => other.about === entry.about || sameAnswer(other.key, entry.key))) continue;
      picked.push(entry);
      if (deal(place + 1)) return true;
      picked.pop();
    }
    return false;
  };
  if (!deal(0)) return null;
  return [...picked].sort((one, other) => one.month - other.month).map(({ item }) => mixChoices(item, random));
}
