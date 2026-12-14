// The Advent Calendar, the Christmas special among the drinking games: twenty-four doors in a jumbled calendar,
// opened in order from 1 to 24 by the friends in turn. Behind each door is a surprise that decides who drinks:
// a Christmas question, a little challenge, a game for the whole table, a gift, coal or a nisse's prank, and
// behind door 24 a closest-guess question for everyone. Every door is planned when the game starts and saved
// with it, texts included, so a reload or a change of language never changes what is behind a door. The game
// has no AI.
import { defaultLanguage, isLanguage } from "./i18n/languages.mjs";
import { defaultDrinkLevel, isDrinkLevel } from "./party.mjs";

export const adventFormat = "advent";
export const adventDoors = 24;
export const maxAdventPlayers = 12;
// The nisse's pranks: everyone drinks, the opener picks a friend to drink with, or the friend after the opener drinks.
export const nisseTricks = ["toast", "buddy", "left"];
// The longest text a door may hold, and the longest answer.
export const maxDoorText = 280;
export const maxDoorAnswer = 80;

// What hides behind the twenty-three doors before Christmas Eve. Door 24 is always the finale.
const mix = { quiz: 9, task: 5, everyone: 3, gift: 2, coal: 2, nisse: 2 };
export const doorKinds = [...Object.keys(mix), "finale"];
// What a language's ready-made content needs at least, so every kind of door can be filled.
export const adventNeeds = { quiz: mix.quiz, task: mix.task, everyone: mix.everyone, finale: 1 };

// How many times the table’s sip count a door is worth: a gift, coal and Christmas Eve count double.
export const doorSips = { quiz: 1, task: 1, everyone: 1, gift: 2, coal: 2, nisse: 1, finale: 2 };

// The calendar is in the library in season: from the first of November to Twelfth Night, the sixth of January.
export function christmasSeason(date = new Date()) {
  const month = date.getMonth();
  return month >= 10 || (month === 0 && date.getDate() <= 6);
}

function shuffled(list, random) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// The order of the kinds behind doors 1 to 23. The first door is a question, so the evening starts gently;
// coal never comes in the first three doors, a nisse never in the first two, and neither comes twice in a row.
export function planKinds(random = Math.random) {
  const rest = Object.entries(mix).flatMap(([kind, count]) => Array(kind === "quiz" ? count - 1 : count).fill(kind));
  const fits = (order) => order.every((kind, index) => {
    const door = index + 2;
    if (kind === "coal" && door <= 3) return false;
    if (kind === "nisse" && door <= 2) return false;
    return !["coal", "nisse"].includes(kind) || order[index - 1] !== kind;
  });
  for (let attempt = 0; attempt < 400; attempt++) {
    const order = shuffled(rest, random);
    if (fits(order)) return ["quiz", ...order];
  }
  // Never needed in practice: an order that keeps every rule.
  return ["quiz", "task", "quiz", "everyone", "nisse", "quiz", "coal", "task", "quiz", "gift", "quiz", "everyone",
    "task", "coal", "quiz", "nisse", "task", "gift", "quiz", "everyone", "quiz", "task", "quiz"];
}

// Plans a calendar from a language's ready-made content: { quiz: [{ question, answer }], task: [text],
// everyone: [text], finale: [{ question, answer }] }.
export function planDoors(content, random = Math.random) {
  const pools = Object.fromEntries(Object.keys(adventNeeds).map((kind) => [kind, shuffled(content?.[kind] ?? [], random)]));
  for (const [kind, need] of Object.entries(adventNeeds)) {
    if (pools[kind].length < need) throw new RangeError(`The calendar needs ${need} ${kind} doors.`);
  }
  const tricks = shuffled(nisseTricks, random);
  const doors = planKinds(random).map((kind) => {
    if (kind === "quiz") return { kind, ...pools.quiz.pop() };
    if (kind === "task" || kind === "everyone") return { kind, text: pools[kind].pop() };
    if (kind === "nisse") return { kind, trick: tricks.pop() };
    return { kind };
  });
  return [...doors, { kind: "finale", ...pools.finale.pop() }];
}

export function createAdventSession(players, { drinks = defaultDrinkLevel, language = defaultLanguage } = {}, content,
  random = Math.random) {
  if (players.length < 2 || players.length > maxAdventPlayers) throw new RangeError("The calendar needs 2 to 12 players.");
  return {
    format: adventFormat,
    players: [...players],
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    // The language the doors were written in, so they keep it after a switch.
    language: isLanguage(language) ? language : defaultLanguage,
    doors: planDoors(content, random),
    // Where each door hangs: the calendar's places, read row by row, hold these doors (0 is door 1).
    layout: shuffled(Array.from({ length: adventDoors }, (_, index) => index), random),
    // One entry for every door that is done, in order: { result }, { target } or { winners }.
    log: [],
    open: false,
    revealed: false,
  };
}

// Who opens a door: the friends take turns in the order they were entered. Door 24 is everyone's, opened by
// whoever's turn it is.
export function opener(session, door) {
  return door % session.players.length;
}

// The friend after another in the list, round the table.
export function nextFriend(session, player) {
  return (player + 1) % session.players.length;
}

// Whether a door needs a friend picked before it is done: who got stuck in a game for the table (or nobody),
// and the drinking buddy a nisse lets the opener pick.
export function needsFriend(door) {
  return door.kind === "everyone" || (door.kind === "nisse" && door.trick === "buddy");
}

// Whether an entry is a way the door could have been done.
function validEntry(session, door, entry) {
  const kind = session.doors[door]?.kind;
  const count = session.players.length;
  const friend = (value) => Number.isInteger(value) && value >= 0 && value < count;
  if (!kind || !entry || typeof entry !== "object") return false;
  if (kind === "quiz") return ["right", "wrong"].includes(entry.result);
  if (kind === "task") return ["done", "pass"].includes(entry.result);
  if (kind === "everyone") return entry.target === null || friend(entry.target);
  if (kind === "nisse" && session.doors[door].trick === "buddy") return friend(entry.target) && entry.target !== opener(session, door);
  if (kind === "finale") return Array.isArray(entry.winners) && new Set(entry.winners).size === entry.winners.length &&
    entry.winners.every(friend);
  return true;
}

// Who won a door, and so hands out its sips: the opener for a right answer, a challenge done or a gift, and
// the closest guesses on Christmas Eve.
export function doorWinners(session, door, entry) {
  const kind = session.doors[door].kind;
  const who = opener(session, door);
  if (kind === "finale") return entry.winners;
  return (kind === "quiz" && entry.result === "right") || (kind === "task" && entry.result === "done") || kind === "gift" ? [who] : [];
}

// Who drinks for a door, as far as the game knows (sips handed out go wherever their giver sends them):
// the opener for a wrong answer, a pass or coal, whoever got stuck, and the friends a nisse names.
export function doorDrinkers(session, door, entry) {
  const { kind, trick } = session.doors[door];
  const who = opener(session, door);
  if ((kind === "quiz" && entry.result === "wrong") || (kind === "task" && entry.result === "pass") || kind === "coal") return [who];
  if (kind === "everyone") return entry.target === null ? [] : [entry.target];
  if (kind === "nisse") {
    if (trick === "toast") return session.players.map((_, index) => index);
    if (trick === "buddy") return [who, entry.target];
    return [nextFriend(session, who)];
  }
  return [];
}

// The game as it stands, worked out by playing the doors that are done once more: the doors each friend won,
// their coal, the door in turn and who opens it. Null for a log that does not fit the calendar.
export function adventState(session) {
  const { players, log } = session;
  const won = players.map(() => 0);
  const coal = players.map(() => 0);
  for (const [door, entry] of log.entries()) {
    if (door >= adventDoors || !validEntry(session, door, entry)) return null;
    for (const winner of doorWinners(session, door, entry)) won[winner] += 1;
    if (session.doors[door].kind === "coal") coal[opener(session, door)] += 1;
  }
  const door = log.length;
  const finished = door >= adventDoors;
  return {
    won,
    coal,
    door,
    finished,
    player: finished ? null : opener(session, door),
    open: !finished && session.open === true,
    revealed: !finished && session.open === true && session.revealed === true,
  };
}

export function adventFinished(session) {
  return session.log.length >= adventDoors;
}

export function adventAction(session, action) {
  const state = adventState(session);
  if (!state) return session;
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  if (state.finished) return session;
  const door = session.doors[state.door];
  const asks = door.kind === "quiz" || door.kind === "finale";
  if (action.type === "open") {
    return !state.open && action.door === state.door ? { ...session, open: true, revealed: false } : session;
  }
  if (action.type === "reveal") return state.open && !state.revealed && asks ? { ...session, revealed: true } : session;
  if (action.type === "settle") {
    if (!state.open || (asks && !state.revealed)) return session;
    const entry = door.kind === "finale" ? { winners: [...(action.winners ?? [])].sort((a, b) => a - b) }
      : needsFriend(door) ? { target: action.target ?? null }
      : door.kind === "quiz" || door.kind === "task" ? { result: action.result } : {};
    if (!validEntry(session, state.door, entry)) return session;
    return { ...session, log: [...session.log, entry], open: false, revealed: false };
  }
  // The last door that was done opens again, its answer showing, until the next door is opened.
  if (action.type === "undo") {
    if (!canUndo(session, state)) return session;
    const last = session.doors[state.door - 1].kind;
    return { ...session, log: session.log.slice(0, -1), open: true, revealed: last === "quiz" || last === "finale" };
  }
  return session;
}

export function canUndo(session, state = adventState(session)) {
  return Boolean(state) && !state.open && session.log.length > 0;
}

// The end of the evening: the doors every friend won, most first, the night's Santa (the most doors won, or
// several in a tie) and who found the most coal, when someone found more than one.
export function adventSummary(session, state = adventState(session)) {
  const rows = session.players.map((name, index) => ({ name, won: state.won[index], coal: state.coal[index] }))
    .sort((a, b) => b.won - a.won);
  const best = rows[0]?.won ?? 0;
  const mostCoal = Math.max(...rows.map((row) => row.coal));
  const sooty = rows.filter((row) => row.coal === mostCoal);
  return {
    rows,
    santas: best > 0 ? rows.filter((row) => row.won === best).map((row) => row.name) : [],
    sooty: mostCoal > 1 && sooty.length === 1 ? sooty[0].name : null,
  };
}

// The sound for a change in the game, so a reload or an undo stays quiet.
export function adventSoundFor(before, after) {
  if (!before || !after || before.id !== after.id) return null;
  if (!before.open && after.open && after.log.length === before.log.length) {
    const kind = after.doors[after.log.length]?.kind;
    return ["coal", "nisse", "gift", "finale"].includes(kind) ? kind : "door";
  }
  if (after.log.length === before.log.length + 1) {
    if (adventFinished(after)) return "end";
    const door = after.log.length - 1;
    const entry = after.log.at(-1);
    if (doorWinners(after, door, entry).length) return "win";
    return doorDrinkers(after, door, entry).length ? "drink" : null;
  }
  if (!before.revealed && after.revealed && before.log.length === after.log.length) return "reveal";
  return null;
}
