// Countdown to Midnight, the New Year's Eve special among the drinking games: the last hour of the year in twelve
// cards (or the last two in twenty-four), five minutes on the clock for each, and midnight itself at the end. The
// friends take the cards in turn: a look back at the year, a promise the table has to believe, a New Year question,
// a prediction everyone points at, a game for the table or a toast. Every card is planned when the game starts and
// saved with it, texts included, so a reload or a change of language never changes one. The game has no AI.
import { defaultLanguage, isLanguage } from "./i18n/languages.mjs";
import { defaultDrinkLevel, isDrinkLevel } from "./party.mjs";

export const midnightFormat = "midnight";
export const maxMidnightPlayers = 12;
// How many hours before midnight the clock starts, and how many cards an hour holds.
export const midnightHours = [1, 2];
export const cardsPerHour = 12;
export const maxCardText = 280;
export const maxCardAnswer = 80;

// How many cards of each kind a game holds before midnight, by the hours it lasts.
const mixes = {
  1: { look: 4, vow: 2, quiz: 2, point: 2, crowd: 1, toast: 1 },
  2: { look: 7, vow: 4, quiz: 4, point: 4, crowd: 3, toast: 2 },
};
export const cardKinds = [...Object.keys(mixes[1]), "midnight"];
// What a language's ready-made content needs at least: the longest game without a card twice.
export const midnightNeeds = mixes[2];

// The game is in the library from the day after Christmas Day to the end of New Year's Day.
export function newYearSeason(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 26) || (month === 0 && day === 1);
}

// The year the game counts down to: the coming one, or the one that has just begun when it is played in the first
// half of a year.
export const comingYear = (date = new Date()) => date.getFullYear() + (date.getMonth() >= 6 ? 1 : 0);

function shuffled(list, random) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// The order of the kinds before midnight. The first card looks back at the year, which anyone can do; the first
// three have no toast, and no kind comes twice running.
export function planKinds(hours = 1, random = Math.random) {
  const rest = Object.entries(mixes[hours]).flatMap(([kind, count]) => Array(kind === "look" ? count - 1 : count).fill(kind));
  const fits = (order) => order.every((kind, index) => kind !== (order[index - 1] ?? "look") && !(kind === "toast" && index < 2));
  for (let attempt = 0; attempt < 400; attempt++) {
    const order = shuffled(rest, random);
    if (fits(order)) return ["look", ...order];
  }
  // Hardly ever needed: an order that keeps every rule, built from what there is most of.
  const left = { ...mixes[hours], look: mixes[hours].look - 1 };
  const order = ["look"];
  while (order.length < hours * cardsPerHour) {
    const [kind] = Object.entries(left).filter(([name, count]) => count > 0 && name !== order.at(-1) && !(name === "toast" && order.length < 3))
      .sort((a, b) => b[1] - a[1])[0];
    left[kind] -= 1;
    order.push(kind);
  }
  return order;
}

// Plans a game from a language's ready-made content: { quiz: [{ question, answer }] } and a list of texts for each
// other kind. The last card is midnight, which has no text of its own.
export function planCards(content, hours = 1, random = Math.random) {
  const pools = Object.fromEntries(Object.keys(midnightNeeds).map((kind) => [kind, shuffled(content?.[kind] ?? [], random)]));
  for (const [kind, need] of Object.entries(mixes[hours])) {
    if (pools[kind].length < need) throw new RangeError(`The countdown needs ${need} ${kind} cards.`);
  }
  const cards = planKinds(hours, random).map((kind) => (
    kind === "quiz" ? { kind, ...pools.quiz.pop() } : { kind, text: pools[kind].pop() }
  ));
  return [...cards, { kind: "midnight" }];
}

export function createMidnightSession(players, { hours = 1, drinks = defaultDrinkLevel, language = defaultLanguage, date = new Date() } = {},
  content, random = Math.random) {
  if (players.length < 2 || players.length > maxMidnightPlayers) throw new RangeError("The countdown needs 2 to 12 players.");
  const length = midnightHours.includes(hours) ? hours : 1;
  return {
    format: midnightFormat,
    players: [...players],
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    // The language the cards were written in, so they keep it after a switch.
    language: isLanguage(language) ? language : defaultLanguage,
    hours: length,
    year: comingYear(date),
    cards: planCards(content, length, random),
    // One entry for every card that is done, in order: { won }, { target } or {}.
    log: [],
    revealed: false,
  };
}

// Whose card it is: the friends take turns in the order they were entered. Midnight is everyone's.
export const cardReader = (session, card) => card % session.players.length;

// The time on the clock while a card is up, in minutes before midnight.
export const minutesLeft = (session, card) => Math.max(0, (session.hours * cardsPerHour - card) * 5);

// Cards the reader wins or loses, cards the table points a friend out for, and cards for everyone.
export const isDecided = (kind) => kind === "look" || kind === "vow" || kind === "quiz";
export const picksFriend = (kind) => kind === "point" || kind === "crowd";

function validEntry(session, card, entry) {
  const kind = session.cards[card]?.kind;
  if (!kind || !entry || typeof entry !== "object") return false;
  if (isDecided(kind)) return typeof entry.won === "boolean";
  if (picksFriend(kind)) {
    return entry.target === null || (Number.isInteger(entry.target) && entry.target >= 0 && entry.target < session.players.length);
  }
  return true;
}

// Who hands out a card's sips: the reader who told, was believed or was right.
export function cardWinners(session, card, entry) {
  return isDecided(session.cards[card].kind) && entry.won ? [cardReader(session, card)] : [];
}

// Who drinks for a card, as far as the game knows: sips handed out go wherever their giver sends them.
export function cardDrinkers(session, card, entry) {
  const { kind } = session.cards[card];
  if (isDecided(kind)) return entry.won ? [] : [cardReader(session, card)];
  if (picksFriend(kind)) return entry.target === null ? [] : [entry.target];
  return session.players.map((_, index) => index);
}

// The game as it stands, worked out by playing the cards that are done once more. Null for a log that does not fit.
export function midnightState(session) {
  const { players, cards, log } = session;
  if (log.length > cards.length) return null;
  const won = players.map(() => 0);
  for (const [card, entry] of log.entries()) {
    if (!validEntry(session, card, entry)) return null;
    for (const winner of cardWinners(session, card, entry)) won[winner] += 1;
  }
  const card = log.length;
  const finished = card >= cards.length;
  return {
    won,
    card,
    finished,
    midnight: !finished && cards[card].kind === "midnight",
    player: finished ? null : cardReader(session, card),
    revealed: !finished && session.revealed === true && cards[card].kind === "quiz",
  };
}

export const midnightFinished = (session) => session.log.length >= session.cards.length;

export const canUndo = (session) => session.log.length > 0 && !midnightFinished(session);

export function midnightAction(session, action) {
  const state = midnightState(session);
  if (!state) return session;
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  if (state.finished) return session;
  const { kind } = session.cards[state.card];
  if (action.type === "reveal") return kind === "quiz" && !state.revealed ? { ...session, revealed: true } : session;
  if (action.type === "settle") {
    // Every action names the card it was made on, so a late tap never settles the next one.
    if (action.card !== state.card || (kind === "quiz" && !state.revealed)) return session;
    const entry = isDecided(kind) ? { won: action.won } : picksFriend(kind) ? { target: action.target ?? null } : {};
    return validEntry(session, state.card, entry) ? { ...session, log: [...session.log, entry], revealed: false } : session;
  }
  // The last card that was done comes back, a question with its answer showing.
  if (action.type === "undo" && canUndo(session)) {
    return { ...session, log: session.log.slice(0, -1), revealed: session.cards[state.card - 1].kind === "quiz" };
  }
  return session;
}

// The end of the evening: the cards every friend won, most first, who won the most (several in a tie) and what the
// table foretold for the year ahead, with the friend it pointed at.
export function midnightSummary(session, state = midnightState(session)) {
  const rows = session.players.map((name, index) => ({ name, won: state.won[index] })).sort((a, b) => b.won - a.won);
  const best = rows[0]?.won ?? 0;
  return {
    rows,
    stars: best > 0 ? rows.filter((row) => row.won === best).map((row) => row.name) : [],
    foretold: session.log.flatMap((entry, card) => session.cards[card].kind === "point" && entry.target !== null
      ? [{ text: session.cards[card].text, name: session.players[entry.target] }] : []),
  };
}

// The sound for a change in the game, so a reload or an undo stays quiet.
export function midnightSoundFor(before, after) {
  if (!before || !after || before.id !== after.id) return null;
  if (after.log.length === before.log.length + 1) {
    if (midnightFinished(after)) return "end";
    if (after.cards[after.log.length].kind === "midnight") return "midnight";
    const card = after.log.length - 1;
    const entry = after.log.at(-1);
    if (after.cards[card].kind === "toast") return "toast";
    if (cardWinners(after, card, entry).length) return "win";
    return cardDrinkers(after, card, entry).length ? "drink" : "tick";
  }
  if (!before.revealed && after.revealed && before.log.length === after.log.length) return "reveal";
  return null;
}
