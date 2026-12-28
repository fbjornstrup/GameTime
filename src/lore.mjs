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
// The host found picking topics too little: "just enter a lot of facts, and then it makes it". The material is
// longer than the notes and may be pasted prose, so a long line of several sentences is read a sentence at a
// time, and a short line that only introduces what follows ("Trips:") is no fact.
export const maxMaterial = 5000;
export const mostMaterialFacts = 60;
// A whole board plays 25 clues and a final one, and a quiz ten questions.
export const factsForGame = { board: 26, quiz: 10 };
const longLine = 140;

export function materialFacts(material) {
  if (typeof material !== "string") return [];
  const lines = material.split(/\r?\n+/).map((line) => line.replace(bullet, "").trim()).filter(Boolean);
  const pieces = lines.flatMap((line) => {
    if (line.length <= 40 && /[:：]$/u.test(line)) return [];
    const parts = lines.length === 1 || line.length > longLine ? sentences(line) : [line];
    return parts.length > 1 ? parts : [line];
  });
  return pieces.map((piece) => piece.trim()).filter((piece) => /\p{L}/u.test(piece)).slice(0, mostMaterialFacts);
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
