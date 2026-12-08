import {
  dragonFormat, dragonRounds, dragonState, dragonTeeth, dragonTempers, dragonTricks, maxForfeitLength, maxForfeits,
} from "./dragon.mjs";
import { isLanguage } from "./i18n/languages.mjs";
import { difficulties, finalIndex, formats, hasGameShape, itemCount, maxTeams, maxTopics } from "./game.mjs";
import { defaultDrinkLevel, isDrinkLevel, isPartyFormat, twists } from "./party.mjs";
import { maxTruthDareTurns, truthDareChoices, truthDareFormat, truthDareTwists } from "./truth-dare.mjs";

export function readSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// Returns whether the value was stored. Play remains available when the browser blocks storage or it is full.
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Saved data can come from an older build or be edited by hand. These checks cover
// what the screens read while rendering, so unusable data is ignored instead of
// leaving a blank page on every reload.

function names(value, least) {
  return Array.isArray(value) && value.length >= least && value.length <= maxTruthDareTurns &&
    value.every((name) => typeof name === "string");
}

function wholeNumber(value, least, most) {
  return Number.isInteger(value) && value >= least && value <= most;
}

function truthDareCard(card) {
  return Boolean(card) && typeof card === "object" && Object.hasOwn(truthDareChoices, card.choice) &&
    typeof card.prompt === "string";
}

// A game saved before the drinking levels has none, and plays at the default.
function drinksChoice(value) {
  return value === undefined || isDrinkLevel(value);
}

// One entry per turn. A game saved before the twists and the planned facts has neither.
function perTurn(value, turnOrder, entry) {
  return value === undefined || (Array.isArray(value) && value.length === turnOrder.length && value.every((step) => step == null || entry(step)));
}

function truthDareSession({ players, turnOrder, completed, card, rounds, recentPrompts, drinks, twists, lore }) {
  return names(players, 2) && names(turnOrder, 1) && turnOrder.every((name) => players.includes(name)) && drinksChoice(drinks) &&
    // A hot seat turn is played without a card.
    completed.every((entry) => entry == null || truthDareCard(entry) || entry?.choice === "hotseat") &&
    perTurn(twists, turnOrder, (twist) => truthDareTwists.includes(twist)) &&
    perTurn(lore, turnOrder, (fact) => typeof fact === "string") &&
    (card == null || truthDareCard(card)) &&
    (rounds === undefined || wholeNumber(rounds, 1, maxTruthDareTurns)) &&
    (recentPrompts === undefined || (Array.isArray(recentPrompts) && recentPrompts.every((prompt) => typeof prompt === "string")));
}

function partySession({ format, game, players, pick, drinks, steps }) {
  return hasGameShape(format, game) && names(players, 2) && (pick == null || typeof pick === "string") && drinksChoice(drinks) &&
    (steps === undefined || (Array.isArray(steps) && steps.every((step) => step == null || twists.includes(step))));
}

function hostSession({ format, game, teams, completed, current, last, penalty, betTile, claims, picker }) {
  if (!hasGameShape(format, game) || !Array.isArray(teams) || teams.length < 1 || teams.length > maxTeams ||
      !teams.every((team) => typeof team?.name === "string" && Number.isFinite(team.score))) return false;
  // A Jeopardy board saved by an earlier build is smaller and has no final clue, bet tile or penalty rule.
  const tiles = itemCount(format, game);
  const lastIndex = finalIndex(format, game) ?? tiles - 1;
  const bet = (value) => value == null || (typeof value === "object" &&
    wholeNumber(value.team, 0, teams.length - 1) && wholeNumber(value.amount, 0, Number.MAX_SAFE_INTEGER));
  const round = (value) => Boolean(value) && typeof value === "object" && wholeNumber(value.index, 0, lastIndex) &&
    (value.missedTeams === undefined || Array.isArray(value.missedTeams)) && bet(value.bet) &&
    (value.startedAt == null || Number.isFinite(value.startedAt));
  const changes = (value) => value === undefined ||
    (Array.isArray(value) && value.length === teams.length && value.every(Number.isFinite));
  // Who took each tile and who picks next are kept from this build on; an earlier save has neither.
  const team = (value) => wholeNumber(value, 0, teams.length - 1);
  const taken = claims === undefined || (Boolean(claims) && typeof claims === "object" && !Array.isArray(claims) &&
    Object.entries(claims).every(([index, owner]) => wholeNumber(Number(index), 0, tiles - 1) && (owner === null || team(owner))));
  return (penalty === undefined || typeof penalty === "boolean") && taken && (picker === undefined || team(picker)) &&
    (last?.picker === undefined || team(last.picker)) &&
    (betTile == null || wholeNumber(betTile, 0, tiles - 1)) &&
    completed.every((index) => wholeNumber(index, 0, lastIndex)) &&
    (current == null || round(current)) &&
    (last == null || (round(last.round) && Number.isFinite(last.points) && changes(last.changes)));
}

const texts = (value, most, length) => Array.isArray(value) && value.length <= most &&
  value.every((text) => typeof text === "string" && text.length <= length);

// One round of a dragon game: one or two biting teeth, and trick teeth that are not among them.
function dragonRound(round) {
  return Boolean(round) && typeof round === "object" && Array.isArray(round.bites) &&
    round.bites.length >= 1 && round.bites.length <= 2 && new Set(round.bites).size === round.bites.length &&
    round.bites.every((tooth) => wholeNumber(tooth, 0, dragonTeeth - 1)) &&
    Boolean(round.tricks) && typeof round.tricks === "object" && !Array.isArray(round.tricks) &&
    Object.entries(round.tricks).every(([trick, tooth]) => dragonTricks.includes(trick) &&
      wholeNumber(tooth, 0, dragonTeeth - 1) && !round.bites.includes(tooth));
}

// A pull names its tooth; a friend who passed left a pull without one.
function dragonPull(pull) {
  if (!pull || typeof pull !== "object" || typeof pull.player !== "string") return false;
  if (pull.pass !== undefined) return pull.pass === true && pull.tooth === undefined && pull.next === undefined;
  return wholeNumber(pull.tooth, 0, dragonTeeth - 1) && (pull.next === undefined || typeof pull.next === "string");
}

function dragonSession(value) {
  const { players, teeth, rounds, temper, tricks, forfeit, ownForfeits, drinks, plan, forfeits, pulls, started } = value;
  const usable = names(players, 2) && new Set(players).size === players.length &&
    teeth === dragonTeeth && wholeNumber(rounds, dragonRounds.min, dragonRounds.max) &&
    dragonTempers.includes(temper) && Array.isArray(tricks) && tricks.every((trick) => dragonTricks.includes(trick)) &&
    typeof forfeit === "boolean" && texts(ownForfeits, maxForfeits, maxForfeitLength) && drinksChoice(drinks) &&
    Array.isArray(plan) && plan.length === rounds && plan.every(dragonRound) &&
    (forfeits === null || texts(forfeits, rounds, maxForfeitLength)) &&
    Array.isArray(pulls) && pulls.every(dragonPull) &&
    wholeNumber(started, 1, rounds + 1) && (value.language === undefined || isLanguage(value.language));
  // The pulls are played through once more: a pull out of turn or after the last bite is refused there.
  return usable && dragonState(value) !== null;
}

export function savedSession(value) {
  if (value?.format === dragonFormat) return dragonSession(value) ? value : null;
  if (!value || typeof value !== "object" || !Object.hasOwn(formats, value.format) ||
      !Array.isArray(value.completed)) return null;
  const usable = value.format === truthDareFormat ? truthDareSession(value)
    : isPartyFormat(value.format) ? partySession(value) : hostSession(value);
  return usable ? value : null;
}

// Keeps every usable part of a draft, so one bad field does not cost the rest.
export function savedDraft(format, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const draft = { ...value };
  if (typeof draft.topic !== "string") delete draft.topic;
  if (typeof draft.notes !== "string") delete draft.notes;
  if (!Array.isArray(draft.topics) || draft.topics.length > maxTopics ||
      !draft.topics.every((topic) => typeof topic === "string" && topic.trim() && topic.length <= 60)) delete draft.topics;
  if (!difficulties.includes(draft.difficulty)) delete draft.difficulty;
  if (!hasGameShape(format, draft.game)) delete draft.game;
  if (!wholeNumber(draft.rounds, 1, maxTruthDareTurns)) delete draft.rounds;
  if (format === dragonFormat) {
    if (!wholeNumber(draft.rounds, dragonRounds.min, dragonRounds.max)) delete draft.rounds;
    // The dragon always has six teeth now: an earlier build let the host choose.
    delete draft.teeth;
    if (!dragonTempers.includes(draft.temper)) delete draft.temper;
    if (!Array.isArray(draft.tricks) || !draft.tricks.every((trick) => dragonTricks.includes(trick))) delete draft.tricks;
    if (typeof draft.forfeit !== "boolean") delete draft.forfeit;
    if (typeof draft.forfeitText !== "string" || draft.forfeitText.length > 4000) delete draft.forfeitText;
  }
  return draft;
}

export function savedDrinkLevel(value) {
  return isDrinkLevel(value) ? value : defaultDrinkLevel;
}

export function savedRoster(value) {
  return typeof value === "string" ? value : "";
}
