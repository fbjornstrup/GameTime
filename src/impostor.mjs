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

// The categories that have waited the longest, by the words that were dealt: `seen` has the latest last.
function rested(bank, seen) {
  const waits = packs.map((pack) => ({ pack, last: Math.max(...bank[pack].map((word) => seen.lastIndexOf(word))) }));
  const limit = waits.map(({ last }) => last).sort((a, b) => a - b)[restedPacks - 1];
  return waits.filter(({ last }) => last <= limit).map(({ pack }) => pack);
}

// `previous` is the game before this one, or only the words this device has had (`seen`).
export function dealImpostor(players, { pack, custom = [], hint = "", language }, bank, previous, random = Math.random) {
  const pick = (items) => items[Math.floor(random() * items.length)];
  let seen = previous?.seen ?? [];
  const category = pack === "mix" ? pick(rested(bank, seen)) : pack;
  const words = category === "custom" ? custom : bank[category];
  let fresh = words.filter((word) => !seen.includes(word));
  if (!fresh.length) {
    // Every word has had its turn: they all come back, but not the one that was just played.
    const last = seen.at(-1);
    seen = seen.filter((word) => !words.includes(word));
    fresh = words.filter((word) => word !== last);
  }
  const word = pick(fresh);
  return {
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
export function validImpostor({ players, pack, category, word, custom, hint, seen, spy, starter, counts, step, language, clue }) {
  if (!Array.isArray(players) || players.length < minPlayers || players.length > maxPlayers ||
      !players.every((p) => validWord(p) && p.length <= 24) || new Set(players.map((name) => name.toLowerCase())).size !== players.length) return false;
  const n = players.length;
  const votes = Math.min(n, Math.max(0, step - n - 1));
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
