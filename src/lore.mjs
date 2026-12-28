import { shuffle } from "./party.mjs";

// The host's notes are facts and inside jokes about the group. They are a nice surprise now and then,
// never the whole game, so they are split into separate facts and handed out sparingly: each fact
// goes to one turn, one category or one half of a game, and most of the game is written without any.

const bullet = /^\s*(?:[-*•·–—]|\d{1,2}[.)])\s*/u;
// A full stop after a title or inside an abbreviation such as "f.eks." or "z.B." does not end a fact.
const abbreviation = /(?:^|\s)(?:(?:\p{L}{1,4}\.){2,}|(?:dr|mr|mrs|ms|st|hr|fr|mme|mlle|nr|ca|bzw|vs)\.)$/iu;
const mostFacts = 24;

// A line or a paragraph read a sentence at a time.
function sentences(line) {
  return line.split(/(?<=[.!?])\s+(?=[\p{Lu}\d"“„«])|(?<=[。！？])\s*/u)
    .reduce((joined, piece) => {
      if (joined.length && abbreviation.test(joined.at(-1))) joined[joined.length - 1] += ` ${piece}`;
      else joined.push(piece);
      return joined;
    }, []);
}

export function noteFacts(notes) {
  if (typeof notes !== "string") return [];
  const lines = notes.split(/\r?\n+/).map((line) => line.replace(bullet, "").trim()).filter(Boolean);
  // One fact per line is the usual way. A single paragraph is read a sentence at a time.
  const pieces = lines.length > 1 ? lines : lines.flatMap(sentences);
  return pieces.map((piece) => piece.trim()).filter((piece) => /\p{L}/u.test(piece)).slice(0, mostFacts);
}

// A game can also be built from the host's own material: the facts are then the game and not a surprise in it.
// The host found picking topics too little: "just enter a lot of facts, and then it makes it", and then found
// "one fact per line" too much to ask: "let's make it even simpler". So the material is free text, typed as it
// comes, dictated or pasted, and nothing about its form is asked of the host. It is read a sentence at a time on
// every line, and a sentence may begin in lower case, as people type. What is doubtful stays together, since a
// passage that tells two things is asked about twice and half a sentence is asked about wrongly: a full stop
// after an abbreviation, an initial or a day of the month ("den 3. juli") ends nothing, and neither do dots that
// trail off, nor a quote the sentence goes on after. A short line that only introduces what follows ("Trips:")
// is no fact, and neither is a single word.
export const maxMaterial = 5000;
export const mostMaterialFacts = 60;
// A whole board plays 25 clues and a final one, and a quiz ten questions.
export const factsForGame = { board: 26, quiz: 10 };
const openEnded = /(?:^|\s)(?:(?:\p{L}{1,4}\.){2,}|(?:dr|mr|mrs|ms|st|hr|fr|mme|mlle|nr|ca|bzw|vs|etc|kl|inkl|evt|ggf|approx|env|jr|sr|prof)\.|\d{1,2}\.)$/iu;
const initial = /(?:^|\s)\p{Lu}\.$/u;
const trailing = /(?:\.\.|…)$/u;
const eastAsian = /[\u3040-\u30ff\u3400-\u9fff]/u;

function passages(line) {
  return line.split(/(?<=[.!?…]["”’»)]?)\s+|(?<=[。！？][」』）]?)\s*/u).filter(Boolean)
    .reduce((joined, piece) => {
      const last = joined.at(-1);
      // Words that go on in lower case after a closing quote or bracket belong to the same sentence.
      const goesOn = last !== undefined && /["”’»)]$/u.test(last) && /^\p{Ll}/u.test(piece);
      if (last !== undefined && (openEnded.test(last) || initial.test(last) || trailing.test(last) || goesOn)) joined[joined.length - 1] += ` ${piece}`;
      else joined.push(piece);
      return joined;
    }, []);
}

// Something can be asked about a passage that says something: two words at least, or a few signs of Japanese.
const tells = (piece) => (piece.match(/[\p{L}\p{N}]+/gu) ?? []).length >= 2 || (piece.match(/[\u3040-\u30ff\u3400-\u9fff]/gu) ?? []).length >= 4;

export function materialFacts(material) {
  if (typeof material !== "string") return [];
  const lines = material.split(/\r?\n+/).map((line) => line.replace(bullet, "").trim()).filter(Boolean);
  return lines.flatMap((line) => line.length <= 40 && /[:：]$/u.test(line) ? [] : passages(line))
    .map((piece) => piece.trim()).filter((piece) => /\p{L}/u.test(piece) && tells(piece)).slice(0, mostMaterialFacts);
}

// About how long one thing to ask about is when it is written out, in letters. Japanese says it in fewer.
const typical = (text) => eastAsian.test(text) ? 40 : 100;

// How much there is to ask about, for the bar under the builder's box: a passage counts once, and a long one
// for the several things it tells. It is an estimate, and the builder never shows it as a number.
export function materialSize(material) {
  return materialFacts(material).reduce((size, fact) => size + Math.max(1, Math.round(fact.length / typical(fact))), 0);
}

// Text written without full stops, or with "and" and commas between one thing and the next, leaves passages too
// long to deal out one question each: such material is read by the AI first, which lists what it says
// (`ownReader` in server/generate.mjs). A fact written on its own came to 30 to 95 letters in the texts this was
// tried on, and a passage of 160 told of a fear of geese and of a proposal, of which only one was then asked.
export function needsReading(facts) {
  return facts.some((fact) => fact.length > 1.4 * typical(fact));
}

// Deals the facts out over a game's parts: every fact to exactly one part, in a random order,
// so that two categories or halves never build on the same fact. Parts left without one get "".
export function shareFacts(notes, parts, random = Math.random) {
  const facts = shuffle(noteFacts(notes), random);
  const start = Math.floor(random() * parts);
  const shares = Array.from({ length: parts }, () => []);
  facts.forEach((fact, index) => shares[(start + index) % parts].push(fact));
  return shares.map((share) => share.join("\n"));
}

// How many cards of a deck may draw on the notes: one in four at most, and each fact once.
export function loreCards(notes, cards) {
  return Math.min(noteFacts(notes).length, Math.max(1, Math.floor(cards / 4)));
}

// Which Truth or Dare turns build on a fact: about one in four, never the first turn, never two turns
// in a row, never a turn in `skip`, and each fact once. One entry per turn: the fact, or null.
export function planLore(notes, rounds, skip = [], random = Math.random) {
  const turns = Array.from({ length: rounds }, () => null);
  const facts = shuffle(noteFacts(notes), random);
  const wanted = Math.min(facts.length, Math.max(1, Math.round(rounds / 4)));
  const places = [];
  for (const index of shuffle(turns.map((_, index) => index).slice(1), random)) {
    if (places.length < wanted && !skip.includes(index) && !places.some((taken) => Math.abs(taken - index) < 2)) places.push(index);
  }
  places.forEach((index, order) => { turns[index] = facts[order]; });
  return turns;
}
