import { answerKey } from "./answers.mjs";

// Top 10 is the host's own quiz, run like a pub quiz from one device. A round asks for the ten highest places of
// a real ranking. Every player says one answer out loud, one press shows the whole list, and the game then asks
// the host about one player at a time: a tap on the place that player named, or on "Not on the list". The place is
// the score: first place earns 1 point and tenth earns 10, so the far end of the list is what a player aims for,
// and an answer that is not among the ten earns nothing. Names, rules and wording live in the language files (on
// screen a round is called a question); the screens are in src/TopTen.jsx.
export const topTenFormat = "top10";
// A game is five rounds unless the host changes it: one to ten, set in the builder like the lots of a sale.
export const topTenRounds = { min: 1, max: 10, start: 5 };
// On screen a round is a "question" (`label` picks the wording): one ranking asked of the table.
export const topTenInfo = { label: "question", count: topTenRounds.start };
// A number of rounds a game can have, or else the usual five.
export function roundsOf(value) {
  return Number.isInteger(value) && value >= topTenRounds.min && value <= topTenRounds.max ? value : topTenRounds.start;
}
export const listSize = 10;
// The places just outside the list, eleventh to thirteenth: shown after the reveal so a near miss can be told.
export const maxOutside = 3;
export const maxEntry = 60;
export const maxSource = 80;
// "Not on the list": what the host taps for an answer that is none of the ten. It is kept as a pick of its own,
// worth nothing, so the game can tell a player who has been dealt with from one the host is still to be asked about.
export const offList = 0;

// The points an answer earns at a place on the list: its place, and nothing below tenth.
export function placePoints(place) {
  return Number.isInteger(place) && place >= 1 && place <= listSize ? place : 0;
}

const isText = (value, limit) => typeof value === "string" && value.trim().length > 0 && value.length <= limit;

// What the builder and the play screen read from a round, blank fields included.
export function hasListShape(item) {
  return Boolean(item) && typeof item === "object" && typeof item.question === "string" &&
    (item.source === undefined || typeof item.source === "string") &&
    Array.isArray(item.answers) && item.answers.length === listSize && item.answers.every((entry) => typeof entry === "string") &&
    (item.outside === undefined || (Array.isArray(item.outside) && item.outside.length <= maxOutside &&
      item.outside.every((entry) => typeof entry === "string")));
}

// A round that can be played: a question, ten different entries, and at most three more that are none of the ten.
export function validList(item) {
  if (!hasListShape(item) || !isText(item.question, 240)) return false;
  if (item.source !== undefined && item.source.length > maxSource) return false;
  const entries = [...item.answers, ...(item.outside ?? [])];
  if (!entries.every((entry) => isText(entry, maxEntry))) return false;
  const keys = entries.map(answerKey);
  return keys.every(Boolean) && new Set(keys).size === keys.length;
}

// Only the fields a round is made of. Call after hasListShape.
export function listContent(item) {
  return { question: item.question, source: item.source ?? "", answers: [...item.answers], outside: [...(item.outside ?? [])] };
}

// A round as the AI wrote it, made fit to play where that takes no judgement. A list that came numbered loses its
// numbers ("1. India"), but only when every entry carries its own place: "1. FC Köln" is a club's name. A place
// just outside the list goes when it is empty, too long, or one of the entries again. What is left may still not
// be a round that can be played; `validList` says.
const numbered = /^(?:#|nr\.?\s*|no\.?\s*)?(\d{1,2})\s*[.):\-–]\s+/i;
function unnumbered(entries, first) {
  const all = entries.every((entry, index) => typeof entry === "string" && Number(entry.trim().match(numbered)?.[1]) === first + index);
  return entries.map((entry) => typeof entry !== "string" ? entry : (all ? entry.trim().replace(numbered, "") : entry.trim()).replace(/\s+/g, " "));
}
export function tidyList(item) {
  if (!item || typeof item !== "object") return item;
  const answers = Array.isArray(item.answers) ? unnumbered(item.answers, 1) : item.answers;
  const taken = new Set((Array.isArray(answers) ? answers : []).filter((entry) => typeof entry === "string").map(answerKey));
  const outside = [];
  for (const entry of Array.isArray(item.outside) ? unnumbered(item.outside, listSize + 1) : []) {
    const key = typeof entry === "string" ? answerKey(entry) : "";
    if (!key || entry.length > maxEntry || taken.has(key) || outside.length === maxOutside) continue;
    taken.add(key);
    outside.push(entry);
  }
  return {
    question: typeof item.question === "string" ? item.question.trim() : item.question,
    source: typeof item.source === "string" ? item.source.trim().slice(0, maxSource) : "",
    answers,
    outside,
  };
}

// Two rounds ask for one ranking when their questions are the same, or when nearly all of one list is on the
// other: the ten largest countries and the ten largest by land area are one round asked twice. Lists that only
// share some big names are two rankings, as the wine countries and the Olympic medal table are.
const sharedPlaces = 8;
export function sameRanking(first, second) {
  if (!hasListShape(first) || !hasListShape(second)) return false;
  if (answerKey(first.question) && answerKey(first.question) === answerKey(second.question)) return true;
  const keys = new Set(first.answers.map(answerKey).filter(Boolean));
  return second.answers.filter((entry) => keys.has(answerKey(entry))).length >= sharedPlaces;
}

// Whether a list's own figures bear out its order. The AI gives every entry the figure it is ranked by (a count,
// a size, a year), and real games showed why: lists came back with Luxembourg's first Eurovision win of 1961
// after Italy's of 1964, and with two drivers level on 25 wins sharing tenth place. `figures` are the ten numbers
// in the list's order and `next` those of the places just outside it. They must run one way, strictly, from first
// place to tenth and on: a figure out of line is two places the wrong way round, and two the same are a tie.
// Returns the first two places that do not hold (`broken`, counted from 0, with 10 for the first place outside),
// or how many of the places outside carry on in order (`outside`).
export function rankedBy(figures, next = []) {
  if (!Array.isArray(figures) || figures.length !== listSize || !figures.every(Number.isFinite)) return { broken: [0, 1] };
  const down = figures[0] > figures[listSize - 1];
  const before = (first, second) => down ? first > second : first < second;
  for (let place = 1; place < listSize; place++) {
    if (!before(figures[place - 1], figures[place])) return { broken: [place - 1, place] };
  }
  let outside = 0;
  let last = figures[listSize - 1];
  for (const figure of Array.isArray(next) ? next : []) {
    if (!Number.isFinite(figure) || !before(last, figure)) break;
    last = figure;
    outside += 1;
  }
  // The line between tenth place and the next decides who scores ten points and who scores nothing.
  if (Array.isArray(next) && next.length && Number.isFinite(next[0]) && !outside) return { broken: [listSize - 1, listSize] };
  return { broken: null, outside };
}

// An empty round for the builder.
export function blankList() {
  return { question: "", source: "", answers: Array(listSize).fill(""), outside: [] };
}

const sum = (values) => values.reduce((total, value) => total + value, 0);

function scored(session, picks) {
  return { ...session, picks, teams: session.teams.map((team, index) => ({ ...team, score: sum(picks.map((round) => placePoints(round[index]))) })) };
}

export function createTopTenSession(game, names) {
  const rounds = game.items.length;
  return {
    format: topTenFormat,
    game: structuredClone(game),
    teams: names.map((name) => ({ name: name.trim(), score: 0 })),
    // The round on the table; one past the last round is the results.
    round: 0,
    // How many places of each round's list are showing.
    shown: Array(rounds).fill(0),
    // The place each team's answer took in each round, `offList` for an answer that was not among the ten, or null
    // while the host has not said: one answer a team a round.
    picks: Array.from({ length: rounds }, () => names.map(() => null)),
    // What each change of a pick replaced, so the last one can be taken back.
    undo: [],
  };
}

export function topTenFinished(session) {
  return session.round >= session.game.items.length;
}

export function canUndoTopTen(session) {
  return session.undo.length > 0;
}

// The game as the screen shows it.
export function topTenState(session) {
  const rounds = session.game.items.length;
  const over = topTenFinished(session);
  const round = Math.min(session.round, rounds - 1);
  const picks = session.picks[round];
  const shown = over ? listSize : session.shown[round];
  return {
    rounds, round, over, shown,
    item: session.game.items[round],
    picks,
    // The teams that hold each place of this round, by place.
    holders: Array.from({ length: listSize }, (_, index) => picks.flatMap((place, team) => place === index + 1 ? [team] : [])),
    // Every place is showing: the answers can be given in and the round closed.
    full: shown === listSize,
    // The players the host has not been asked about yet, in the order they were entered.
    waiting: picks.flatMap((place, team) => place === null ? [team] : []),
    // What every team earned in every round.
    earned: session.picks.map((entry) => entry.map(placePoints)),
  };
}

const maxUndo = 60;

// Every action names the round it was made on, so a tap or a tick of the reveal that arrives late does nothing.
export function topTenAction(session, action) {
  const rounds = session.game.items.length;
  const { round } = session;
  const live = round < rounds && action.round === round;
  switch (action.type) {
    // One press shows the whole list. (An earlier build showed it a place at a time, so a game it saved may have
    // some places showing: the same press shows the rest.)
    case "reveal": {
      if (!live || session.shown[round] === listSize) return session;
      return { ...session, shown: session.shown.map((count, index) => index === round ? listSize : count) };
    }
    // A team's answer is a place that is showing, or "not on the list" once the whole list is. The same tap again
    // takes it back, and a tap on another place moves the team there: a team has one answer a round, so a
    // correction never counts twice.
    case "pick": {
      const { team, place } = action;
      if (!live || !Number.isInteger(team) || team < 0 || team >= session.teams.length || !Number.isInteger(place) ||
          !(place === offList ? session.shown[round] === listSize : place >= 1 && place <= session.shown[round])) return session;
      const before = session.picks[round][team];
      const after = before === place ? null : place;
      const picks = session.picks.map((entry, index) => index === round ? entry.map((value, position) => position === team ? after : value) : entry);
      return { ...scored(session, picks), undo: [...session.undo, { round, team, place: before }].slice(-maxUndo) };
    }
    case "next":
      return live && session.shown[round] === listSize ? { ...session, round: round + 1 } : session;
    // One round back, or back from the results. Nothing is lost: the round is as it was left.
    case "back":
      return round > 0 && action.round === round ? { ...session, round: round - 1 } : session;
    // Takes the last change of a pick back, and shows the round it was made on.
    case "undo": {
      const last = session.undo.at(-1);
      if (!last) return session;
      const picks = session.picks.map((entry, index) => index === last.round ? entry.map((value, position) => position === last.team ? last.place : value) : entry);
      return { ...scored(session, picks), round: last.round, undo: session.undo.slice(0, -1) };
    }
    default:
      return session;
  }
}

// A saved game as the screens read it: every round with its count of places showing and a pick for every team,
// and scores that are what the picks add up to.
export function validTopTenSession(value, { maxTeams, minTeams = 2 } = {}) {
  if (!value || typeof value !== "object" || value.format !== topTenFormat) return false;
  const items = value.game?.items;
  if (!Array.isArray(items) || !items.length || !items.every(validList) || typeof value.game.title !== "string") return false;
  const { teams, picks, shown, undo, round } = value;
  if (!Array.isArray(teams) || teams.length < minTeams || (maxTeams && teams.length > maxTeams) ||
      !teams.every((team) => team && typeof team.name === "string" && team.name && Number.isInteger(team.score))) return false;
  const place = (entry) => entry === null || (Number.isInteger(entry) && entry >= offList && entry <= listSize);
  if (!Number.isInteger(round) || round < 0 || round > items.length) return false;
  if (!Array.isArray(shown) || shown.length !== items.length ||
      !shown.every((count) => Number.isInteger(count) && count >= 0 && count <= listSize)) return false;
  if (!Array.isArray(picks) || picks.length !== items.length ||
      !picks.every((entry, index) => Array.isArray(entry) && entry.length === teams.length && entry.every(place) &&
        // A pick is a place that has been shown, and "not on the list" can only be said of a list that is out.
        entry.every((pick) => pick === null || (pick === offList ? shown[index] === listSize : pick <= shown[index])))) return false;
  // A round that was left is fully revealed. A later round may be part shown: the host can step back from it.
  if (!shown.every((count, index) => index >= round || count === listSize)) return false;
  if (!Array.isArray(undo) || undo.length > maxUndo || !undo.every((entry) => entry && Number.isInteger(entry.round) &&
      entry.round >= 0 && entry.round < items.length && Number.isInteger(entry.team) && entry.team >= 0 &&
      entry.team < teams.length && place(entry.place))) return false;
  return teams.every((team, index) => team.score === sum(picks.map((entry) => placePoints(entry[index]))));
}

// The sound that goes with a change in the game, or null: a reload, an undo and a step back are silent.
export function topTenSoundFor(before, after) {
  if (!before || !after || before === after || before.id !== after.id) return null;
  if (topTenFinished(after) && !topTenFinished(before)) return "win";
  if (after.round !== before.round || after.undo.length < before.undo.length) return null;
  const { round } = after;
  if (round >= after.game.items.length) return null;
  if (after.shown[round] > before.shown[round]) return "bet";
  const changed = after.picks[round].flatMap((place, team) => place === before.picks[round][team] ? [] : [place]);
  if (changed.some((place) => place > offList)) return "right";
  if (changed.includes(offList)) return "wrong";
  return changed.length ? "pass" : null;
}
