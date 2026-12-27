import { isLanguage, listed } from "./i18n/languages.mjs";
import { readRoster, shuffle } from "./party.mjs";
import { reviewYear } from "./seasons.mjs";

export const bingoFormat = "bingo";
// The year a new card is about. The game's name and its texts for search engines say it too (tests/bingo.test.mjs).
export const bingoYear = reviewYear + 1;
export const squareCount = 24;
// The middle of the five by five cells: always ticked, and not one of the 24 squares.
export const freeCell = 12;
export const maxSquare = 60;
export const maxNotes = 600;
// ponytail: a device keeps its 12 latest cards and lets the oldest go; a list to tidy when someone gets there.
export const maxCards = 12;

const same = (text) => text.normalize("NFC").trim().toLowerCase();
const plain = (value, most) => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= most;

export const squareOf = (cell) => cell < freeCell ? cell : cell - 1;

// One person can make a card alone, so the friends' list may hold a single name or none.
export function bingoNames(text) {
  const { names, error } = readRoster(text, 0);
  return { names, error: error === "few" ? "" : error };
}

// The predictions a host typed, one on each line; a line written twice counts once.
export function readPredictions(text) {
  const lines = text.normalize("NFC").split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const own = lines.filter((line, index) => lines.findIndex((other) => same(other) === same(line)) === index);
  return { own, error: own.some((line) => line.length > maxSquare) ? "long" : own.length > squareCount ? "many" : "" };
}

// The ready-made predictions with the friends' names in them, each friend named about equally often. Where nobody
// is named, the ones about the whole group come first, so half a card at most is about "Someone".
export function readyPredictions(pool, names, someone, random = Math.random) {
  const cast = shuffle(names.length ? names : [someone], random);
  let turn = 0;
  const about = (line) => Number(!names.length && line.includes("{name}"));
  return shuffle(pool, random).sort((one, other) => about(one) - about(other)).map((line) => line.includes("{name}") ? line.replace("{name}", () => cast[turn++ % cast.length]) : line)
    .filter((line) => line.length <= maxSquare);
}

// A card is the host's own predictions, then what the AI wrote, then ready-made ones for whatever is still empty.
export function makeCard({ own, written = [], ready, names, language }, random = Math.random) {
  const squares = [];
  for (const line of [...own, ...written, ...ready]) {
    if (squares.length < squareCount && plain(line, maxSquare) && !squares.some((other) => same(other) === same(line))) squares.push(line);
  }
  return { year: bingoYear, language, names, squares: shuffle(squares, random), marks: [] };
}

export function validCard(card) {
  if (!card || typeof card !== "object") return false;
  const { year, language, names, squares, marks } = card;
  return Number.isInteger(year) && year >= 2000 && year <= 9999 && isLanguage(language) &&
    Array.isArray(names) && names.length <= 24 && names.every((name) => plain(name, 24)) &&
    Array.isArray(squares) && squares.length === squareCount && squares.every((text) => plain(text, maxSquare)) &&
    Array.isArray(marks) && new Set(marks).size === marks.length &&
    marks.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= squareCount && cell !== freeCell);
}

const lines = [0, 1, 2, 3, 4].flatMap((n) => [[0, 1, 2, 3, 4].map((i) => n * 5 + i), [0, 1, 2, 3, 4].map((i) => i * 5 + n)])
  .concat([[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]]);
// The lines of five that are complete, each as its cells.
export const bingoLines = (marks) => lines.filter((line) => line.every((cell) => cell === freeCell || marks.includes(cell)));

export const tick = (card, cell) => cell === freeCell ? card
  : { ...card, marks: card.marks.includes(cell) ? card.marks.filter((other) => other !== cell) : [...card.marks, cell] };

// A square that is emptied keeps the text it had.
export function rewrite(card, square, text) {
  const line = text.replace(/\s+/g, " ").trim().slice(0, maxSquare).trim();
  return line ? { ...card, squares: card.squares.map((old, index) => index === square ? line : old) } : card;
}

// Puts a card on top of the ones a device has. A card it already has gains the ticks that came with it: what
// came true for one friend came true for all of them.
export function keepCard(cards, card) {
  const known = cards.find((other) => other.year === card.year && other.squares.join("\n") === card.squares.join("\n"));
  const marks = known ? [...new Set([...known.marks, ...card.marks])] : card.marks;
  return [{ ...card, marks }, ...cards.filter((other) => other !== known)].slice(0, maxCards);
}

export function bingoDraft(value) {
  return {
    own: typeof value?.own === "string" ? value.own.slice(0, 2000) : "",
    notes: typeof value?.notes === "string" ? value.notes.slice(0, maxNotes) : "",
    cards: Array.isArray(value?.cards) ? value.cards.filter(validCard).slice(0, maxCards) : [],
  };
}

// "Emma, Jonas and Sofie", or the first four of a crowd and how many more there are.
export function cardNames({ names, language }) {
  return names.length > 5 ? `${names.slice(0, 4).join(", ")} +${names.length - 4}` : listed(names, language);
}

// A card travels in its own link, after the "#", which a browser never sends to a server: nothing about the
// friends is stored anywhere but on their own devices.
// ponytail: the link is some 700 letters long; short codes in the database if a chat app ever cuts one off.
const linkStart = "#card=";
const maxLink = 8_000;
const maxCardBytes = 16_000;

const pack = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const unpack = (text) => Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));

async function through(bytes, stream, most) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let length = 0;
  for (let { done, value } = await reader.read(); !done; { done, value } = await reader.read()) {
    length += value.length;
    if (length > most) {
      await reader.cancel();
      throw new Error("Too large");
    }
    parts.push(...value);
  }
  return Uint8Array.from(parts);
}

// "z" is a compressed card; "j" a plain one, from a browser that cannot compress.
export async function cardLink({ year, language, names, squares, marks }) {
  const bytes = new TextEncoder().encode(JSON.stringify([year, language, names, squares, marks]));
  try {
    return `${linkStart}z${pack(await through(bytes, new CompressionStream("deflate-raw"), maxCardBytes))}`;
  } catch {
    return `${linkStart}j${pack(bytes)}`;
  }
}

export const hasCardLink = (hash) => String(hash ?? "").startsWith(linkStart);

// The card in a link, or null for a link that was cut off or made up.
export async function cardFromLink(hash) {
  try {
    const code = String(hash).slice(linkStart.length);
    if (!hasCardLink(hash) || code.length > maxLink) return null;
    const bytes = unpack(code.slice(1));
    const json = code[0] === "z" ? await through(bytes, new DecompressionStream("deflate-raw"), maxCardBytes) : bytes;
    const [year, language, names, squares, marks] = JSON.parse(new TextDecoder().decode(json));
    const card = { year, language, names, squares, marks };
    return validCard(card) ? card : null;
  } catch {
    return null;
  }
}

// The pieces a text may be broken between. Japanese has no spaces: the browser knows its words, a mark stays with
// the word it belongs to, and without that knowledge any two letters may part.
function pieces(text, language) {
  if (language !== "ja") return text.split(" ");
  const words = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(text), ({ segment }) => segment) : [...text];
  return words.reduce((kept, word) => {
    if (kept.length && (/^[」』、。！？ー]/.test(word) || /[「『]$/.test(kept.at(-1)))) kept.push(kept.pop() + word);
    else kept.push(word);
    return kept;
  }, []);
}

// Breaks a square's text into lines no wider than `width`, for the picture. A word too long for a line is cut,
// with a hyphen where the language has them.
export function wrapText(text, width, measure, language) {
  const [space, hyphen] = language === "ja" ? ["", ""] : [" ", "-"];
  const lines = [];
  let line = "";
  for (const word of pieces(text, language)) {
    const longer = line ? line + space + word : word;
    if (measure(longer) <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    while (measure(line) > width && line.length > 2) {
      let cut = line.length - 1;
      while (cut > 1 && measure(line.slice(0, cut) + hyphen) > width) cut--;
      lines.push(line.slice(0, cut) + hyphen);
      line = line.slice(cut);
    }
  }
  return line ? [...lines, line] : lines;
}
