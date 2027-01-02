import { isLanguage } from "./i18n/languages.mjs";

export const impostorFormat = "impostor";
// The categories, twenty words each in every language. The mixed pack draws from all of them.
export const packs = ["food", "drinks", "places", "world", "things", "animals", "jobs", "sports", "people", "screen", "characters", "music",
  "brands", "clothes", "body", "transport", "nature", "parties", "night", "hobbies", "games", "tech", "moments", "myths"];
export const minPlayers = 3;
export const maxPlayers = 12;
// How many of the latest words a table or a device remembers, so they wait their turn. More than a language has.
export const maxSeen = 600;
// The mixed pack takes its next category from this many that have waited the longest, so the same few never keep
// coming back and nobody can work out which one is next.
export const restedPacks = 8;

export function customWords(text) {
  const words = text.normalize("NFC").split(/[,，、;；\n]+/).map((w) => w.trim()).filter(Boolean);
  return [...new Map(words.map((w) => [w.toLowerCase(), w])).values()];
}

// Keep each pair intact. Removing a duplicate from a flat list could silently change its partner.
export function customPairs(text) {
  const rows = text.split("\n").filter((line) => line.trim()).map((line) =>
    line.normalize("NFC").split(/[,，、;；]/).map((w) => w.trim()));
  const words = rows.flat();
  return rows.every((row) => row.length === 2 && row.every(Boolean)) &&
    new Set(words.map((w) => w.toLowerCase())).size === words.length ? words : [];
}

// The categories that have waited the longest, by the words that were dealt: `seen` has the latest last.
function rested(bank, seen) {
  const waits = packs.map((pack) => ({ pack, last: Math.max(...bank[pack].map((word) => seen.lastIndexOf(word))) }));
  const limit = waits.map(({ last }) => last).sort((a, b) => a - b)[restedPacks - 1];
  return waits.filter(({ last }) => last <= limit).map(({ pack }) => pack);
}

// Neighbours in the localized banks, by zero-based position. Each pair shares plausible clues
// (pancakes / waffles, shark / dolphin). Either word can be the odd one out.
const neighbours = {
  food: [[3,19],[4,8],[0,14],[6,7],[5,9],[13,17],[10,18],[15,16]],
  drinks: [[0,1],[2,3],[6,7],[5,8],[9,15],[10,16],[13,14],[11,18]],
  places: [[0,18],[1,19],[2,17],[4,7],[5,14],[8,9],[10,16],[12,13]],
  world: [[0,13],[3,8],[5,19],[7,18],[9,17],[4,14],[11,15],[2,16]],
  things: [[0,17],[2,5],[4,15],[6,12],[8,10],[11,13],[18,19]],
  animals: [[4,14],[2,3],[0,17],[7,18],[9,12],[8,11],[5,10],[6,15]],
  jobs: [[0,6],[1,12],[3,7],[5,15],[9,14],[10,17],[16,18]],
  sports: [[1,12],[0,4],[3,19],[5,14],[8,15],[9,10],[2,13]],
  people: [[1,2],[5,15],[8,11],[6,18],[0,4],[3,10]],
  screen: [[1,13],[2,11],[8,14],[4,16],[15,19],[6,10]],
  characters: [[0,4],[2,10],[5,16],[3,7],[8,19],[9,11],[1,18]],
  music: [[0,3],[2,14],[4,5],[6,7],[8,9],[10,12],[15,16],[1,19]],
  brands: [[5,17],[6,7],[8,13],[3,15],[4,19],[0,1],[14,16]],
  clothes: [[1,14],[3,6],[4,9],[5,18],[7,12],[0,13],[16,17],[2,15]],
  body: [[0,2],[1,7],[3,8],[5,15],[6,11],[9,13],[10,12],[14,17]],
  transport: [[0,6],[1,18],[2,8],[3,11],[5,19],[13,14],[4,16]],
  nature: [[0,13],[1,14],[2,19],[3,6],[5,9],[7,10],[17,18]],
  parties: [[0,12],[1,15],[2,4],[3,14],[5,9],[10,16],[13,17]],
  night: [[0,7],[1,15],[4,18],[8,10],[9,13],[3,12]],
  hobbies: [[0,16],[1,11],[3,14],[5,17],[6,8],[10,18]],
  games: [[0,1],[4,8],[6,12],[3,16],[5,14],[2,17],[9,15]],
  tech: [[0,19],[1,5],[4,7],[6,12],[3,14],[10,18],[2,15],[8,13]],
  moments: [[0,5],[1,14],[2,3],[4,18],[6,17],[7,16],[11,15],[8,10]],
  myths: [[0,7],[1,2],[3,8],[4,14],[5,6],[9,13],[10,11],[16,17]],
};
// Some countries and nightlife references occupy different slots in Japanese.
const localPairs = {
  ja: {
    world: [[0,12],[2,7],[4,10],[6,17],[8,16],[3,13],[11,18],[1,15]],
    night: [[0,7],[1,15],[4,18],[8,10],[9,13],[3,12],[2,14],[11,19]],
  },
};

function drawPair(category, words, language, seen, pick, random) {
  const pairs = category === "custom"
    ? Array.from({ length: words.length / 2 }, (_, i) => [2 * i, 2 * i + 1])
    : localPairs[language]?.[category] ?? neighbours[category];
  // Prefer unseen pairs. Once the pack runs out, draw from its older half.
  const ranked = pairs.map(([i, j]) => ({ pair: [words[i], words[j]],
    last: Math.max(seen.lastIndexOf(words[i]), seen.lastIndexOf(words[j])) })).sort((a, b) => a.last - b.last);
  const limit = ranked[0].last < 0 ? -1 : ranked[Math.floor(ranked.length / 2) - 1].last;
  const { pair } = pick(ranked.filter(({ last }) => last <= limit));
  return random() < 0.5 ? pair : pair.reverse();
}

export function cardWord({ word, spy, oddWord }, index) {
  return index === spy ? oddWord ?? null : word;
}

// `previous` is the game before this one, or only the words this device has had (`seen`).
export function dealImpostor(players, { pack, custom = [], hint = "", hidden = false, language }, bank, previous, random = Math.random) {
  const pick = (items) => items[Math.floor(random() * items.length)];
  let seen = previous?.seen ?? [];
  const category = pack === "mix" ? pick(rested(bank, seen)) : pack;
  const words = category === "custom" ? custom : bank[category];
  let word, oddWord;
  if (hidden) {
    [word, oddWord] = drawPair(category, words, language, seen, pick, random);
    seen = [...seen.filter((w) => w !== word && w !== oddWord), oddWord];
  } else {
    let fresh = words.filter((word) => !seen.includes(word));
    if (!fresh.length) {
      // Every word has had its turn: they all come back, but not the one that was just played.
      const last = seen.at(-1);
      seen = seen.filter((word) => !words.includes(word));
      fresh = words.filter((word) => word !== last);
    }
    word = pick(fresh);
  }
  return {
    ...(hidden ? { hidden, oddWord } : {}),
    format: impostorFormat, players, pack, category, language, custom, hint, word, seen: [...seen, word].slice(-maxSeen),
    spy: Math.floor(random() * players.length), starter: Math.floor(random() * players.length),
    step: 0, counts: players.map(() => 0),
  };
}

// A reveal is private to the component. Only completed handovers and anonymous totals persist.
export function phaseOf({ step, players }) {
  const n = players.length;
  if (step < n) return "cards";
  if (step === n) return "clues";
  if (step <= 2 * n) return "vote";
  return step === 2 * n + 1 ? "verdict" : "done";
}

export function impostorAction(session, { step, type, suspect, clue }) {
  if (type === "anotherLap" && session.hidden && phaseOf(session) === "clues" &&
      step === session.step && session.clue === session.players.length - 1) {
    return { ...session, clue: 0, starter: (session.starter + 1) % session.players.length };
  }
  if (type === "moveClue") {
    if (step !== session.step || phaseOf(session) !== "clues" ||
        !Number.isInteger(clue) || clue < 0 || clue >= session.players.length ||
        Math.abs(clue - (session.clue ?? 0)) !== 1) return session;
    return { ...session, clue };
  }
  if (step !== session.step || type !== phaseOf(session) || type === "done") return session;
  if (type !== "vote") return { ...session, step: step + 1 };
  const voter = step - session.players.length - 1;
  if (!Number.isInteger(suspect) || suspect < 0 || suspect >= session.players.length || suspect === voter) return session;
  return { ...session, step: step + 1, counts: session.counts.map((n, i) => n + Number(i === suspect)) };
}

export function verdict({ counts, spy }) {
  const most = Math.max(...counts);
  const tie = counts.filter((n) => n === most).length > 1;
  return { tie, caught: !tie && counts[spy] === most };
}

const validWord = (w) => typeof w === "string" && w.trim().length > 0 && w.length <= 40;
export function validImpostor({ players, pack, category, word, custom, hint, seen, spy, starter, counts, step, language, clue, hidden, oddWord }) {
  if (!Array.isArray(players) || players.length < minPlayers || players.length > maxPlayers ||
      !players.every((p) => validWord(p) && p.length <= 24) || new Set(players.map((name) => name.toLowerCase())).size !== players.length) return false;
  const n = players.length;
  const votes = Math.min(n, Math.max(0, step - n - 1));
  if (hidden === true) {
    if (!validWord(oddWord) || oddWord === word || !Array.isArray(seen) || !seen.includes(oddWord)) return false;
    if (pack === "custom" && (!Array.isArray(custom) || custom.length % 2 ||
        custom[custom.indexOf(word) ^ 1] !== oddWord)) return false;
  } else if (hidden !== undefined || oddWord !== undefined) return false;
  return isLanguage(language) && validWord(word) && [...packs, "custom"].includes(category) &&
    (pack === category || (pack === "mix" && category !== "custom")) &&
    typeof hint === "string" && hint.length <= 40 && (pack === "custom" || !hint) &&
    Array.isArray(custom) && custom.length <= 50 && custom.every(validWord) &&
    (pack === "custom" ? custom.length >= 4 && new Set(custom.map((w) => w.toLowerCase())).size === custom.length && custom.includes(word) : !custom.length) &&
    Array.isArray(seen) && seen.length <= maxSeen && seen.every(validWord) && seen.includes(word) &&
    [spy, starter].every((i) => Number.isInteger(i) && i >= 0 && i < n) &&
    (clue === undefined || (Number.isInteger(clue) && clue >= 0 && clue < n && step >= n)) &&
    Number.isInteger(step) && step >= 0 && step <= 2 * n + 2 &&
    Array.isArray(counts) && counts.length === n &&
    counts.every((count, i) => Number.isInteger(count) && count >= 0 && count <= votes - Number(i < votes)) &&
    counts.reduce((sum, count) => sum + count, 0) === votes;
}
