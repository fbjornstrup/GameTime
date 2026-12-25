// Light the Fuse, the New Year's special among the drinking games: a box of fireworks on the table and an hour to
// midnight. The friends take turns to light one. It goes up, it bursts, and what it says in the sky is who drinks.
// One tap is a whole turn. There is nothing to answer and nothing to perform; the most it ever asks is something
// the whole table does together, or an everyday thing the last one pays for. When the box is empty the table
// counts down to midnight and everyone drinks.
//
// Every firework is planned when the game starts and saved with it, texts included, so a reload or a change of
// language never changes what is in the box. The game has no AI.
import { defaultLanguage, isLanguage } from "./i18n/languages.mjs";
import { defaultDrinkLevel, isDrinkLevel } from "./party.mjs";

export const fireworksFormat = "fireworks";
export const maxFireworksPlayers = 12;
export const boxSizes = [12, 24, 36];
export const defaultBox = 24;
// How many rockets stand on the table to pick from. The pick is the friend's and gives the burst its colour.
export const rocketCount = 5;
// The longest line a firework may write in the sky, and the longest one of the host's own.
export const maxSkyLine = 90;
export const maxOwnLines = 12;

// What can come out of the box. The first group is always in it; the host may leave the others out.
//   you: the friend who lit it. all: everyone. give: the friend who lit it hands sips out. sides: the friends on
//   either side. lands: it comes down on somebody else. pair: the friend who lit it and one more, together.
//   dud: nobody, and a glass of water. battery: the big one, late in the box and worth double.
export const everyBox = ["you", "all", "give", "sides", "lands", "pair", "dud", "battery"];
//   who: everyone a line fits. last: the slowest at an everyday thing. together: the whole table does it and
//   drinks. rule: holds until the next rule, or until midnight.
export const chosenKinds = ["who", "last", "together", "rule"];
export const fireworkKinds = [...everyBox, ...chosenKinds];
// The kinds that hold a line of their own, written in the language the game was planned in.
export const lineKinds = chosenKinds;
// What a language's ready-made lines need at least, so the largest box never repeats itself.
export const fireworksNeeds = { who: 16, last: 14, together: 16, rule: 8 };

// How often each kind comes up among the fireworks that have no place of their own.
const weights = { who: 4, last: 4, together: 4, you: 2, all: 2, give: 2, lands: 2, pair: 2, sides: 1 };
// Two fireworks that name nobody new in a row would be a dull minute, so the box keeps these apart as well.
const quiet = ["dud", "rule"];

// How many times the level's sips a firework is worth.
export const fireworkSips = (kind) => kind === "battery" ? 2 : kind === "dud" ? 0 : 1;

function shuffled(list, random) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

// The host's own lines, "Everyone who …", one a line. Each goes in the box once; a line written twice counts once.
export function readOwnLines(text, size = defaultBox) {
  const lines = [];
  for (const line of String(text ?? "").split("\n")) {
    const clean = line.trim().replace(/\s+/g, " ").slice(0, maxSkyLine);
    if (clean && !lines.some((other) => other.toLowerCase() === clean.toLowerCase())) lines.push(clean);
  }
  // A third of a box at most, so there is room for something nobody at the table saw coming.
  const room = Math.min(maxOwnLines, Math.floor(size / 3));
  return { lines: lines.slice(0, room), left: Math.max(0, lines.length - room) };
}

// The friend who lights a firework: the friends take turns in the order they were entered.
export function lighter(players, index) {
  return index % players;
}

// Which kinds make up the box, in order.
export function planBox({ size = defaultBox, players, kinds = chosenKinds, own = 0 }, random = Math.random) {
  const quarter = Math.floor(size / 12);
  const fits = (kind) => kind === "sides" ? players > 3 : kind === "pair" || kind === "give" ? players > 2 : true;
  const rules = kinds.includes("rule") ? quarter : 0;
  const duds = quarter;
  const fixed = [...Array(rules).fill("rule"), ...Array(duds).fill("dud"), ...Array(own).fill("who")];
  const open = Object.keys(weights).filter((kind) => fits(kind) && (everyBox.includes(kind) || kinds.includes(kind)));
  // The first firework is everyone's and the big one is counted in as well.
  const free = size - 2 - fixed.length;
  const total = open.reduce((sum, kind) => sum + weights[kind], 0);
  const shares = open.map((kind) => ({ kind, share: free * weights[kind] / total }));
  const counts = Object.fromEntries(shares.map(({ kind, share }) => [kind, Math.floor(share)]));
  // The fractions decide who gets the last few places, a little at random so no two boxes are alike.
  const rest = shuffled(shares, random).sort((a, b) => (b.share % 1) - (a.share % 1));
  for (let left = free - Object.values(counts).reduce((sum, count) => sum + count, 0), index = 0; left > 0; left--, index++) {
    counts[rest[index % rest.length].kind] += 1;
  }
  // The host's own lines count towards the "everyone who" fireworks: together they are a third of the box at most,
  // and the ready-made ones give way.
  const others = open.filter((kind) => kind !== "who");
  for (let index = 0; (counts.who ?? 0) > Math.max(0, Math.floor(size / 3) - own); index++) {
    counts.who -= 1;
    counts[others[index % others.length]] += 1;
  }
  const loose = [...fixed, ...Object.entries(counts).flatMap(([kind, count]) => Array(count).fill(kind))];
  // The big one goes off in the last quarter of the hour, never as the very last.
  const late = Math.max(2, Math.floor(size * 0.75));
  const big = late + Math.floor(random() * Math.max(1, size - 1 - late));
  const allowed = (kind, order) => {
    const index = order.length;
    const before = order[index - 1];
    if (kind === before || (quiet.includes(kind) && quiet.includes(before))) return false;
    // Nothing fizzles and no rule comes before the table is warm, and a rule needs a few turns to be broken in.
    if (kind === "dud") return index > 2;
    return kind !== "rule" || (index > 1 && index <= size - 4 && !order.slice(-4).includes("rule"));
  };
  // The box is packed one firework at a time from what is left. A kind there is a lot of comes first when it would
  // otherwise be left over with nothing to keep its fireworks apart.
  const pack = () => {
    const left = new Map();
    for (const kind of loose) left.set(kind, (left.get(kind) ?? 0) + 1);
    const order = ["all"];
    while (order.length < size) {
      if (order.length === big) { order.push("battery"); continue; }
      const choices = [...left].filter(([kind, count]) => count > 0 && allowed(kind, order));
      if (!choices.length) return null;
      const room = size - order.length;
      const pressing = choices.find(([, count]) => count > room / 2);
      const total = choices.reduce((sum, [, count]) => sum + count, 0);
      let ticket = random() * total;
      const [kind] = pressing ?? choices.find(([, count]) => (ticket -= count) < 0) ?? choices[choices.length - 1];
      left.set(kind, left.get(kind) - 1);
      order.push(kind);
    }
    return order;
  };
  for (let attempt = 0; attempt < 400; attempt++) {
    const order = pack();
    if (order) return order;
  }
  // Never seen; a box is a box, and one with two of a kind in a row still plays.
  return ["all", ...loose.slice(0, big - 1), "battery", ...loose.slice(big - 1)];
}

// Plans the box with its texts and its targets. `seen` are the lines this table has already had tonight, which
// come last, so playing again brings others.
export function planFireworks(content, { size = defaultBox, players, kinds = chosenKinds, own = [], seen = [] }, random = Math.random) {
  const pools = Object.fromEntries(lineKinds.map((kind) => {
    const lines = shuffled(content?.[kind] ?? [], random);
    if (kinds.includes(kind) && lines.length < fireworksNeeds[kind]) throw new RangeError(`The box needs ${fireworksNeeds[kind]} ${kind} lines.`);
    return [kind, [...lines.filter((line) => !seen.includes(line)), ...lines.filter((line) => seen.includes(line))]];
  }));
  // The host's own lines are dealt among the "everyone who" fireworks, so they turn up all through the evening.
  const order = planBox({ size, players, kinds, own: own.length }, random);
  const everyoneWho = order.flatMap((kind, index) => kind === "who" ? [index] : []);
  const ownAt = new Map(shuffled(everyoneWho, random).slice(0, own.length).map((index, place) => [index, own[place]]));
  // Somebody else's firework comes down on whoever has been hit the least, so nobody is left out or picked on.
  const hits = Array(players).fill(0);
  const other = (who) => {
    const others = Array.from({ length: players }, (_, index) => index).filter((index) => index !== who);
    const least = Math.min(...others.map((index) => hits[index]));
    const pick = shuffled(others.filter((index) => hits[index] === least), random)[0];
    return pick;
  };
  return order.map((kind, index) => {
    const who = lighter(players, index);
    if (kind === "you") hits[who] += 1;
    if (kind === "sides") for (const side of besides(players, who)) hits[side] += 1;
    if (kind === "lands" || kind === "pair") {
      const target = other(who);
      hits[target] += 1;
      if (kind === "pair") hits[who] += 1;
      return { kind, target };
    }
    if (ownAt.has(index)) return { kind, text: ownAt.get(index), own: true };
    return lineKinds.includes(kind) ? { kind, text: pools[kind].shift() } : { kind };
  });
}

// The friends on either side of one, round the table.
export function besides(players, who) {
  return [...new Set([(who + players - 1) % players, (who + 1) % players])].filter((index) => index !== who);
}

export function createFireworksSession(players, {
  drinks = defaultDrinkLevel, language = defaultLanguage, size = defaultBox, kinds = chosenKinds, ownLines = [], seen = [],
} = {}, content, random = Math.random) {
  if (players.length < 2 || players.length > maxFireworksPlayers) throw new RangeError("Light the Fuse needs 2 to 12 players.");
  const box = boxSizes.includes(size) ? size : defaultBox;
  const chosen = chosenKinds.filter((kind) => kinds.includes(kind));
  const own = ownLines.slice(0, Math.min(maxOwnLines, Math.floor(box / 3)));
  return {
    format: fireworksFormat,
    players: [...players],
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    // The language the box was written in, so its lines keep it after a switch.
    language: isLanguage(language) ? language : defaultLanguage,
    size: box,
    kinds: chosen,
    ownLines: own,
    seen: [...seen],
    plan: planFireworks(content, { size: box, players: players.length, kinds: chosen, own, seen }, random),
    // One entry for every firework that has been lit: the rocket the friend picked, which is its colour.
    log: [],
    // The countdown is over and the year has turned.
    midnight: false,
  };
}

// The lines this table has had, for the next box.
export function seenLines(session) {
  const had = session.plan.slice(0, session.log.length).filter(({ text, own }) => text && !own).map(({ text }) => text);
  return [...new Set([...(session.seen ?? []), ...had])].slice(-120);
}

// Who a firework names: the friends whose names are in the sky. Nobody for one that is for the whole table, for a
// line the table has to judge, or for sips somebody hands out.
export function named(session, index) {
  const { kind, target } = session.plan[index];
  const who = lighter(session.players.length, index);
  if (kind === "you") return [who];
  if (kind === "lands") return [target];
  if (kind === "pair") return [who, target];
  if (kind === "sides") return besides(session.players.length, who);
  return [];
}

// The game as it stands, worked out by lighting the fireworks once more. Null for a log that does not fit the box.
export function fireworksState(session) {
  const { players, plan, log } = session;
  if (log.length > plan.length || !log.every((pick) => Number.isInteger(pick) && pick >= 0 && pick < rocketCount)) return null;
  if (session.midnight && log.length < plan.length) return null;
  const hits = players.map(() => 0);
  let rule = null;
  for (let index = 0; index < log.length; index++) {
    for (const friend of named(session, index)) hits[friend] += 1;
    if (plan[index].kind === "rule") rule = index;
  }
  const lit = log.length;
  const empty = lit >= plan.length;
  return {
    hits,
    lit,
    // The firework in the sky, or null before the first.
    last: lit ? lit - 1 : null,
    // The rule that holds. The one in the sky right now says so itself.
    rule: rule !== null && rule !== lit - 1 ? rule : null,
    player: empty ? null : lighter(players.length, lit),
    // Every firework is up: the table counts down.
    empty,
    finished: empty && session.midnight === true,
    // Minutes past eleven, so the hour runs out with the box.
    minutes: Math.min(59, Math.floor(lit / plan.length * 60)),
  };
}

export function fireworksFinished(session) {
  return session.midnight === true;
}

export function fireworksAction(session, action) {
  const state = fireworksState(session);
  if (!state) return session;
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  if (state.finished) return session;
  if (action.type === "light") {
    const fits = Number.isInteger(action.rocket) && action.rocket >= 0 && action.rocket < rocketCount;
    // A tap names the turn it was made on, so a second one never lights the next friend's firework.
    if (state.empty || !fits || (action.turn !== undefined && action.turn !== state.lit)) return session;
    return { ...session, log: [...session.log, action.rocket] };
  }
  if (action.type === "midnight") return state.empty ? { ...session, midnight: true } : session;
  if (action.type === "undo") return canUndo(session, state) ? { ...session, log: session.log.slice(0, -1) } : session;
  return session;
}

export function canUndo(session, state = fireworksState(session)) {
  return Boolean(state) && !state.finished && session.log.length > 0;
}

// The end of the evening: how often each friend's name was in the sky, most first, and whoever led that list on
// their own, or the few who shared it.
export function fireworksSummary(session, state = fireworksState(session)) {
  const rows = session.players.map((name, index) => ({ name, hits: state.hits[index] })).sort((a, b) => b.hits - a.hits);
  const most = rows[0]?.hits ?? 0;
  const magnets = most > 0 ? rows.filter(({ hits }) => hits === most).map(({ name }) => name) : [];
  return { rows, magnets: magnets.length <= 3 && magnets.length < rows.length ? magnets : [] };
}

// The sound for a change in the game, so a reload or an undo stays quiet.
export function fireworksSoundFor(before, after) {
  if (!before || !after || before.id !== after.id) return null;
  if (!before.midnight && after.midnight) return "midnight";
  if (after.log.length !== before.log.length + 1) return null;
  const { kind } = after.plan[after.log.length - 1];
  return kind === "dud" || kind === "battery" ? kind : ["sides", "pair"].includes(kind) ? "double" : "burst";
}
