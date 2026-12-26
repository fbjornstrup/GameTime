import { isLanguage } from "./i18n/languages.mjs";
import { shuffle } from "./party.mjs";

export const friendsFormat = "friends";
export const maxFriends = 12;
export const questionCount = 24;
export const emptyBonus = ["", "", "", ""];
const text = (value, limit) => typeof value === "string" && value.length <= limit;
const validFields = (fields) => Array.isArray(fields) && fields.length === 4 &&
  fields.every((value, i) => text(value, i ? 50 : 120));

export function friendsDraft(value) {
  return {
    rounds: value?.rounds === 2 ? 2 : 1,
    bonus: validFields(value?.bonus) ? value.bonus : emptyBonus,
  };
}

export function bonusError(fields) {
  if (fields.every((v) => !v.trim())) return "";
  if (fields.some((v) => !v.trim())) return "incomplete";
  return new Set(fields.slice(1).map((v) => v.trim().normalize("NFC").toLowerCase())).size === 3 ? "" : "duplicate";
}

// Each lap gives everyone one turn in the spotlight. A personal question adds one final lap.
// Store question IDs so switching language translates the same choices in the same order.
export function dealFriends(players, { rounds, bonus, language }, previous, random = Math.random) {
  const count = players.length * rounds;
  const seen = previous?.seen ?? [];
  const ids = Array.from({ length: questionCount }, (_, i) => i);
  const fresh = shuffle(ids.filter((id) => !seen.includes(id)), random);
  const refill = shuffle(seen, random);
  const deck = [...fresh, ...refill].slice(0, count);
  const own = bonus?.[0].trim() ? bonus.map((field) => field.trim()) : null;
  return {
    format: friendsFormat, players, language, rounds, bonus: own, deck,
    seen: fresh.length >= count ? [...seen, ...deck] : deck.slice(fresh.length),
    log: [], answer: null, revealed: false,
  };
}

export const totalTurns = (game) => game.deck.length + (game.bonus ? game.players.length : 0);
export const friendsDone = (game) => game.log.length === totalTurns(game);

export function friendsAction(game, { turn, type, answer, guesses }) {
  if (turn !== game.log.length || friendsDone(game)) return game;
  if (type === "lock" && game.answer === null && [0, 1, 2].includes(answer)) return { ...game, answer };
  if (type === "reveal" && game.answer !== null && !game.revealed) return { ...game, revealed: true };
  if (type === "score" && game.revealed && validGuesses(guesses, turn, game.players.length)) {
    return { ...game, log: [...game.log, guesses], answer: null, revealed: false };
  }
  return game;
}

function validGuesses(guesses, turn, n) {
  return Array.isArray(guesses) && guesses.length < n && new Set(guesses).size === guesses.length &&
    guesses.every((i) => Number.isInteger(i) && i >= 0 && i < n && i !== turn % n);
}

export function standings({ players, log }) {
  return players.map((name, i) => ({ name, score: log.filter((guesses) => guesses.includes(i)).length }))
    .sort((a, b) => b.score - a.score);
}

const validDeck = (ids) => Array.isArray(ids) && ids.length <= questionCount && new Set(ids).size === ids.length &&
  ids.every((id) => Number.isInteger(id) && id >= 0 && id < questionCount);

export function validFriends(game) {
  const { players, language, rounds, deck, seen, bonus, log, answer, revealed } = game;
  if (!Array.isArray(players) || players.length < 2 || players.length > maxFriends ||
      !players.every((p) => text(p, 24) && p.trim()) ||
      new Set(players.map((p) => p.trim().normalize("NFC").toLowerCase())).size !== players.length) return false;
  return isLanguage(language) && [1, 2].includes(rounds) && validDeck(deck) && deck.length === players.length * rounds &&
    validDeck(seen) && (bonus === null || (validFields(bonus) && Boolean(bonus[0].trim()) && !bonusError(bonus))) &&
    Array.isArray(log) && log.length <= totalTurns(game) && log.every((g, turn) => validGuesses(g, turn, players.length)) &&
    typeof revealed === "boolean" && (answer === null ? !revealed : [0, 1, 2].includes(answer) && !friendsDone(game));
}
