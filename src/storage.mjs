import {
  adventDoors, adventFormat, adventState, doorKinds, maxAdventPlayers, maxDoorAnswer, maxDoorText, nisseTricks,
} from "./advent.mjs";
import {
  cardKinds, cardsPerHour, maxCardAnswer, maxCardText, maxMidnightPlayers, midnightFormat, midnightHours, midnightState,
} from "./midnight.mjs";
import {
  auctionFormat, auctionRounds, auctionState, auctionTwists, lotKinds, maxAuctionPlayers, maxOwnLots, validLot,
} from "./auction.mjs";
import {
  dragonFormat, dragonRounds, dragonState, dragonStings, dragonTeeth, dragonTempers, dragonTricks, lowerTeeth,
  maxForfeitLength, maxForfeits,
} from "./dragon.mjs";
import {
  boxSizes, chosenKinds, fireworkKinds, fireworksFormat, fireworksState, lineKinds, maxFireworksPlayers, maxOwnLines, maxSkyLine,
} from "./fireworks.mjs";
import { savedLink } from "./account.mjs";
import { isLanguage } from "./i18n/languages.mjs";
import { difficulties, finalIndex, formats, hasGameShape, itemCount, maxTeams, maxTopics } from "./game.mjs";
import { defaultDrinkLevel, isDrinkLevel, isPartyFormat, twists, vibes } from "./party.mjs";
import { maxTruthDareTurns, truthDareChoices, truthDareFormat, truthDareTwists } from "./truth-dare.mjs";
import { topTenFormat, topTenRounds, validTopTenSession } from "./top10.mjs";
import { elsewhere, isYearCountry, maxPlace, yearAreas, yearFormat } from "./year.mjs";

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

// A prompt remembers the language it was written in from this build on; an earlier save has none.
function truthDareCard(card) {
  return Boolean(card) && typeof card === "object" && Object.hasOwn(truthDareChoices, card.choice) &&
    typeof card.prompt === "string" && (card.language === undefined || isLanguage(card.language));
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

function hostSession({ format, game, teams, completed, current, last, penalty, timers, betTile, claims, picker }) {
  if (!hasGameShape(format, game) || !Array.isArray(teams) || teams.length < 1 || teams.length > maxTeams ||
      !teams.every((team) => typeof team?.name === "string" && Number.isFinite(team.score))) return false;
  // A Jeopardy board saved by an earlier build is smaller and has no final clue, bet tile or penalty rule.
  const tiles = itemCount(format, game);
  const lastIndex = finalIndex(format, game) ?? tiles - 1;
  const team = (value) => wholeNumber(value, 0, teams.length - 1);
  const bet = (value) => value == null || (typeof value === "object" &&
    wholeNumber(value.team, 0, teams.length - 1) && wholeNumber(value.amount, 0, Number.MAX_SAFE_INTEGER));
  // The teams ticked as right on a quiz question are kept from this build on; an earlier save has none.
  const ticks = (value) => value === undefined || (Array.isArray(value) && new Set(value).size === value.length &&
    value.every((entry) => wholeNumber(entry, 0, teams.length - 1)));
  // A game played against the clock keeps the clock of the clue in play; an earlier save has none.
  const clock = (value) => value == null || (typeof value === "object" && Number.isFinite(value.from) && wholeNumber(value.seconds, 1, 120));
  // How many clues are showing and whether the answer is: a save that has them wrong would show a question
  // worth "NaN" points, so it is not opened. A Jeopardy round saved while the game had buzzers may also say who
  // buzzed and who missed; that is checked as before and then left unused, since the players now take turns.
  const round = (value) => Boolean(value) && typeof value === "object" && wholeNumber(value.index, 0, lastIndex) &&
    (value.missedTeams === undefined || (Array.isArray(value.missedTeams) && value.missedTeams.every(team))) &&
    (value.buzzedTeam == null || team(value.buzzedTeam)) && bet(value.bet) &&
    // A connection round is worth less with every clue shown, so it cannot do without the count.
    (value.clues === undefined ? format !== "connection" : wholeNumber(value.clues, 1, 3)) &&
    (value.revealed === undefined || typeof value.revealed === "boolean") &&
    (value.startedAt == null || Number.isFinite(value.startedAt)) && ticks(value.right) && clock(value.clock);
  const changes = (value) => value === undefined ||
    (Array.isArray(value) && value.length === teams.length && value.every(Number.isFinite));
  // Who took each tile and who picks next are kept from this build on; an earlier save has neither.
  const taken = claims === undefined || (Boolean(claims) && typeof claims === "object" && !Array.isArray(claims) &&
    Object.entries(claims).every(([index, owner]) => wholeNumber(Number(index), 0, tiles - 1) && (owner === null || team(owner))));
  // A quiz and a connection game are played in order: the questions answered are the first ones and the one
  // in play is the next. A save that says otherwise could never be played to its end.
  const inOrder = format === "board" || (completed.length <= tiles && completed.every((index, place) => index === place) &&
    (current == null || current.index === completed.length));
  return (penalty === undefined || typeof penalty === "boolean") && (timers === undefined || typeof timers === "boolean") &&
    taken && inOrder && (picker === undefined || team(picker)) &&
    (last?.picker === undefined || team(last.picker)) &&
    (betTile == null || wholeNumber(betTile, 0, tiles - 1)) &&
    completed.every((index) => wholeNumber(index, 0, lastIndex)) &&
    (current == null || round(current)) &&
    (last == null || (round(last.round) && Number.isFinite(last.points) && changes(last.changes)));
}

const texts = (value, most, length) => Array.isArray(value) && value.length <= most &&
  value.every((text) => typeof text === "string" && text.length <= length);

// One round of a dragon game: one or two biting teeth, and trick teeth that are not among them and each
// their own tooth.
function dragonRound(round, teeth) {
  if (!round || typeof round !== "object" || !Array.isArray(round.bites) || !round.tricks ||
      typeof round.tricks !== "object" || Array.isArray(round.tricks)) return false;
  const hidden = Object.values(round.tricks);
  return round.bites.length >= 1 && round.bites.length <= 2 && new Set(round.bites).size === round.bites.length &&
    round.bites.every((tooth) => wholeNumber(tooth, 0, teeth - 1)) &&
    Object.keys(round.tricks).every((trick) => dragonTricks.includes(trick)) && new Set(hidden).size === hidden.length &&
    hidden.every((tooth) => wholeNumber(tooth, 0, teeth - 1) && !round.bites.includes(tooth));
}

// A pull names its tooth; a friend who passed left a pull without one.
function dragonPull(pull, teeth) {
  if (!pull || typeof pull !== "object" || typeof pull.player !== "string") return false;
  if (pull.pass !== undefined) return pull.pass === true && pull.tooth === undefined && pull.next === undefined;
  return wholeNumber(pull.tooth, 0, teeth - 1) && (pull.next === undefined || typeof pull.next === "string");
}

function dragonSession(value) {
  const { players, teeth, rounds, temper, tricks, forfeit, ownForfeits, drinks, plan, forfeits, pulls, started } = value;
  const usable = names(players, 2) && new Set(players).size === players.length &&
    // Six teeth were saved by the build before the upper jaw; they keep playing.
    (teeth === dragonTeeth || teeth === lowerTeeth) && wholeNumber(rounds, dragonRounds.min, dragonRounds.max) &&
    dragonTempers.includes(temper) && Array.isArray(tricks) && tricks.every((trick) => dragonTricks.includes(trick)) &&
    typeof forfeit === "boolean" && texts(ownForfeits, maxForfeits, maxForfeitLength) && drinksChoice(drinks) &&
    Array.isArray(plan) && plan.length === rounds && plan.every((round) => dragonRound(round, teeth)) &&
    (forfeits === null || texts(forfeits, rounds, maxForfeitLength)) &&
    // A game saved before the stings has none.
    (value.stings === undefined || (Array.isArray(value.stings) && value.stings.length === rounds &&
      value.stings.every((sting) => sting === null || dragonStings.includes(sting)))) &&
    Array.isArray(pulls) && pulls.every((pull) => dragonPull(pull, teeth)) &&
    wholeNumber(started, 1, rounds + 1) && (value.language === undefined || isLanguage(value.language));
  // The pulls are played through once more: a pull out of turn or after the last bite is refused there.
  return usable && dragonState(value) !== null;
}

// A door of the Advent Calendar holds what is behind it: a question and its answer, a text, or a nisse's prank.
function adventDoor(door, index) {
  if (!door || typeof door !== "object" || !doorKinds.includes(door.kind)) return false;
  if ((door.kind === "finale") !== (index === adventDoors - 1)) return false;
  const text = (value, most) => typeof value === "string" && value.trim() !== "" && value.length <= most;
  if (door.kind === "quiz" || door.kind === "finale") return text(door.question, maxDoorText) && text(door.answer, maxDoorAnswer);
  if (door.kind === "task" || door.kind === "everyone") return text(door.text, maxDoorText);
  if (door.kind === "nisse") return nisseTricks.includes(door.trick);
  return true;
}

function adventSession(value) {
  const { players, drinks, doors, layout, log, open, revealed } = value;
  const usable = names(players, 2) && players.length <= maxAdventPlayers && new Set(players).size === players.length &&
    isDrinkLevel(drinks) && isLanguage(value.language) &&
    Array.isArray(doors) && doors.length === adventDoors && doors.every(adventDoor) &&
    Array.isArray(layout) && layout.length === adventDoors && new Set(layout).size === adventDoors &&
    layout.every((door) => wholeNumber(door, 0, adventDoors - 1)) &&
    Array.isArray(log) && log.length <= adventDoors && typeof open === "boolean" && typeof revealed === "boolean";
  // The doors that are done are played through once more: an entry that does not fit its door is refused there.
  return usable && adventState(value) !== null;
}

// A card of Countdown to Midnight holds a text, or a question and its answer. The last one is midnight itself.
function midnightCard(card, index, cards) {
  if (!card || typeof card !== "object" || !cardKinds.includes(card.kind)) return false;
  if ((card.kind === "midnight") !== (index === cards.length - 1)) return false;
  const text = (value, most) => typeof value === "string" && value.trim() !== "" && value.length <= most;
  if (card.kind === "quiz") return text(card.question, maxCardText) && text(card.answer, maxCardAnswer);
  return card.kind === "midnight" || text(card.text, maxCardText);
}

function midnightSession(value) {
  const { players, drinks, hours, year, cards, log, revealed } = value;
  const usable = names(players, 2) && players.length <= maxMidnightPlayers && new Set(players).size === players.length &&
    isDrinkLevel(drinks) && isLanguage(value.language) && midnightHours.includes(hours) && wholeNumber(year, 2000, 9999) &&
    Array.isArray(cards) && cards.length === hours * cardsPerHour + 1 && cards.every(midnightCard) &&
    Array.isArray(log) && typeof revealed === "boolean";
  // The cards that are done are played through once more: an entry that does not fit its card is refused there.
  return usable && midnightState(value) !== null;
}

// A sale of Under the Hammer holds its lots with their prices, the catch each may come with and the bids made.
function auctionSession(value) {
  const { players, rounds, kinds, specials, ownLots, drinks, lots, twists, log, bids } = value;
  const listOf = (list, all) => Array.isArray(list) && new Set(list).size === list.length && list.every((entry) => all.includes(entry));
  const usable = names(players, 2) && players.length <= maxAuctionPlayers && new Set(players).size === players.length &&
    wholeNumber(rounds, auctionRounds.min, auctionRounds.max) && listOf(kinds, lotKinds) && listOf(specials, auctionTwists) &&
    Array.isArray(ownLots) && ownLots.length <= maxOwnLots && ownLots.every((lot) => lot?.own === true && validLot(lot)) &&
    isDrinkLevel(drinks) && isLanguage(value.language) &&
    Array.isArray(lots) && lots.length >= 1 && lots.length <= auctionRounds.max && lots.every(validLot) &&
    Array.isArray(twists) && twists.length === lots.length && twists.every((twist) => twist === null || auctionTwists.includes(twist)) &&
    Array.isArray(log) && Array.isArray(bids);
  // The bids are read once more: a bid made twice, a bid too many or a hammer that fell too soon is refused there.
  return usable && auctionState(value) !== null;
}

// A box of Light the Fuse holds what each firework is, with the line it writes or the friend it comes down on, and
// the rockets that have been lit.
function fireworksSession(value) {
  const { players, drinks, size, kinds, ownLines, seen, plan, log, midnight } = value;
  if (!names(players, 2) || players.length > maxFireworksPlayers || new Set(players).size !== players.length) return false;
  const firework = (entry) => {
    if (!entry || typeof entry !== "object" || !fireworkKinds.includes(entry.kind)) return false;
    if (lineKinds.includes(entry.kind)) return typeof entry.text === "string" && entry.text.trim() !== "" && entry.text.length <= maxSkyLine;
    return !["lands", "pair"].includes(entry.kind) || wholeNumber(entry.target, 0, players.length - 1);
  };
  const usable = isDrinkLevel(drinks) && isLanguage(value.language) && boxSizes.includes(size) &&
    Array.isArray(kinds) && kinds.every((kind) => chosenKinds.includes(kind)) && texts(ownLines, maxOwnLines, maxSkyLine) &&
    texts(seen, 200, maxSkyLine) && Array.isArray(plan) && plan.length === size && plan.every(firework) &&
    Array.isArray(log) && typeof midnight === "boolean";
  // The fireworks are lit once more: a rocket too many, or a midnight before the box is empty, is refused there.
  return usable && fireworksState(value) !== null;
}

export function savedSession(value) {
  if (value?.format === dragonFormat) return dragonSession(value) ? value : null;
  if (value?.format === adventFormat) return adventSession(value) ? value : null;
  if (value?.format === auctionFormat) return auctionSession(value) ? value : null;
  if (value?.format === fireworksFormat) return fireworksSession(value) ? value : null;
  if (value?.format === midnightFormat) return midnightSession(value) ? value : null;
  // A Top 10 game keeps a place for every team in every round, and scores that are what those places add up to.
  if (value?.format === topTenFormat) {
    return hasGameShape(topTenFormat, value.game) && validTopTenSession(value, { maxTeams }) ? value : null;
  }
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
  if (!(format === truthDareFormat || isPartyFormat(format) ? vibes : difficulties).includes(draft.difficulty)) delete draft.difficulty;
  if (!hasGameShape(format, draft.game)) delete draft.game;
  // A draft saved to an account remembers which saved game it is, so saving again updates that one.
  if (!draft.game || !savedLink(draft.saved)) delete draft.saved;
  if (!wholeNumber(draft.rounds, 1, maxTruthDareTurns)) delete draft.rounds;
  if (format === dragonFormat) {
    if (!wholeNumber(draft.rounds, dragonRounds.min, dragonRounds.max)) delete draft.rounds;
    // The dragon's teeth are not a setting any more: an earlier build let the host choose.
    delete draft.teeth;
    if (!dragonTempers.includes(draft.temper)) delete draft.temper;
    if (!Array.isArray(draft.tricks) || !draft.tricks.every((trick) => dragonTricks.includes(trick))) delete draft.tricks;
    if (typeof draft.forfeit !== "boolean") delete draft.forfeit;
    if (typeof draft.forfeitText !== "string" || draft.forfeitText.length > 4000) delete draft.forfeitText;
  }
  if (format === yearFormat) {
    if (draft.country !== "" && draft.country !== elsewhere && !isYearCountry(draft.country)) delete draft.country;
    if (typeof draft.place !== "string" || draft.place.length > maxPlace) delete draft.place;
    if (!Array.isArray(draft.areas) || !draft.areas.every((area) => yearAreas.includes(area))) delete draft.areas;
  }
  if (format === topTenFormat && !wholeNumber(draft.rounds, topTenRounds.min, topTenRounds.max)) delete draft.rounds;
  if (format === auctionFormat) {
    if (!wholeNumber(draft.rounds, auctionRounds.min, auctionRounds.max)) delete draft.rounds;
    if (!Array.isArray(draft.kinds) || !draft.kinds.every((kind) => lotKinds.includes(kind))) delete draft.kinds;
    if (!Array.isArray(draft.specials) || !draft.specials.every((twist) => auctionTwists.includes(twist))) delete draft.specials;
    if (typeof draft.ownText !== "string" || draft.ownText.length > 4000) delete draft.ownText;
  }
  if (format === fireworksFormat) {
    if (!boxSizes.includes(draft.size)) delete draft.size;
    if (!Array.isArray(draft.kinds) || !draft.kinds.every((kind) => chosenKinds.includes(kind))) delete draft.kinds;
    if (typeof draft.ownText !== "string" || draft.ownText.length > 4000) delete draft.ownText;
  }
  return draft;
}

// The ready-made lots this device has seen sold in Under the Hammer: short keys, or nothing usable.
export function savedSeenLots(value) {
  return Array.isArray(value) && value.length <= 400 && value.every((key) => typeof key === "string" && key.length <= 24) ? value : [];
}

export function savedDrinkLevel(value) {
  return isDrinkLevel(value) ? value : defaultDrinkLevel;
}

export function savedRoster(value) {
  return typeof value === "string" ? value : "";
}
