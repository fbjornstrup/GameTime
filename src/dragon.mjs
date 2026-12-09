import { defaultLanguage, isLanguage } from "./i18n/languages.mjs";
import { defaultDrinkLevel, isDrinkLevel, shuffle } from "./party.mjs";

// Dragon's Teeth: a dragon sits at the table with its mouth open and the friends take turns pulling
// its teeth. One tooth (two when it is grumpy) makes it bite, and whoever pulled that tooth drinks.
// Some teeth hide a trick. Everything left to chance is planned when the game starts and saved with
// it, so a reload or an undo never changes which tooth bites.

export const dragonFormat = "dragon";
// Six teeth stand in the picture's sockets and five hang from the upper lip. A game saved before the upper
// jaw has the six lower ones only (`lowerTeeth`) and keeps them.
export const dragonTeeth = 11;
export const lowerTeeth = 6;
// What a bite may bring on top: twice the sips, sips for the friends on either side, or for a friend the
// bitten one picks.
export const dragonStings = ["double", "splash", "share"];
export const dragonRounds = { min: 1, max: 12, start: 5 };
export const dragonTempers = ["sleepy", "grumpy"];
export const dragonTricks = ["gold", "fire", "swish"];
export const maxDragonPlayers = 24;
export const maxForfeits = 30;
export const maxForfeitLength = 120;

export function bitingTeeth(temper) {
  return temper === "grumpy" ? 2 : 1;
}

// The host's own forfeits, one a line, or none: then the game uses its ready-made ones.
export function readForfeits(text) {
  if (typeof text !== "string") return [];
  return [...new Set(text.split(/\r?\n+/).map((line) => line.replace(/^\s*(?:[-*•·]|\d{1,2}[.)])\s*/u, "").trim())
    .filter((line) => /\p{L}/u.test(line)).map(shortForfeit))].slice(0, maxForfeits);
}

// A forfeit too long for its line ends at a word, with an ellipsis, not in the middle of one.
function shortForfeit(line) {
  if (line.length <= maxForfeitLength) return line;
  const cut = line.slice(0, maxForfeitLength - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > maxForfeitLength / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.!?、。]+$/u, "")}…`;
}

// One round: which teeth bite, and which hide a trick, chosen from the tricks the host switched on: two
// of them in a full mouth, one among six teeth.
function planRound(teeth, temper, tricks, random) {
  const order = shuffle(Array.from({ length: teeth }, (_, index) => index), random);
  const bites = order.slice(0, bitingTeeth(temper)).sort((a, b) => a - b);
  const hidden = shuffle(tricks, random).slice(0, Math.min(tricks.length, teeth > lowerTeeth ? 2 : 1));
  return { bites, tricks: Object.fromEntries(hidden.map((trick, index) => [trick, order[bites.length + index]])) };
}

// Which rounds' bites come with a sting: never the first, never two rounds running, about one bite in
// three, and at least one in a game of three rounds or more. Each kind comes round before any repeats.
function planStings(rounds, random) {
  const kinds = shuffle(dragonStings, random);
  const stings = Array.from({ length: rounds }, () => null);
  let used = 0;
  for (let round = 1; round < rounds; round++) {
    if (!stings[round - 1] && random() < 0.4) stings[round] = kinds[used++ % kinds.length];
  }
  if (rounds >= 3 && !used) stings[1 + Math.floor(random() * (rounds - 1))] = kinds[0];
  return stings;
}

// A forfeit for each round's bite: the host's own lines and ours, mixed. A friend wrote one line of her own
// and met it at every bite, so each of the host's lines is used once and ours fill the rounds they do not
// cover, shuffled together. Nothing comes twice until both lists are used up; a host who writes a line for
// every round plays with those alone.
function planForfeits(own, ready, rounds, random) {
  const ours = ready.filter((line) => !own.includes(line));
  const planned = [];
  while ((own.length || ours.length) && planned.length < rounds) {
    const left = rounds - planned.length;
    const mine = shuffle(own, random).slice(0, left);
    planned.push(...shuffle([...mine, ...shuffle(ours, random).slice(0, left - mine.length)], random));
  }
  return planned;
}

// The trick teeth a party can play with. Between two friends the turn has no other way to go, so the
// tail swish is left out.
export function playableTricks(friends) {
  return dragonTricks.filter((trick) => trick !== "swish" || friends > 2);
}

export function createDragonSession(players, {
  rounds = dragonRounds.start, temper = "sleepy", tricks = dragonTricks,
  forfeit = false, ownForfeits = [], drinks = defaultDrinkLevel, language = defaultLanguage,
} = {}, ready = [], random = Math.random) {
  if (players.length < 2 || players.length > maxDragonPlayers) throw new RangeError("Dragon's Teeth needs 2 to 24 players.");
  if (!Number.isInteger(rounds) || rounds < dragonRounds.min || rounds > dragonRounds.max) throw new RangeError("Play 1 to 12 rounds.");
  const chosenTricks = playableTricks(players.length).filter((trick) => tricks.includes(trick));
  const own = Array.isArray(ownForfeits) ? ownForfeits.filter((line) => typeof line === "string" && line.trim()) : [];
  return {
    format: dragonFormat,
    players: [...players],
    teeth: dragonTeeth,
    rounds,
    temper: dragonTempers.includes(temper) ? temper : "sleepy",
    tricks: chosenTricks,
    forfeit: Boolean(forfeit),
    ownForfeits: own,
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    // The language the ready-made forfeits were planned in, so they keep it after a switch.
    language: isLanguage(language) ? language : defaultLanguage,
    plan: Array.from({ length: rounds }, () => planRound(dragonTeeth, temper, chosenTricks, random)),
    stings: planStings(rounds, random),
    forfeits: forfeit ? planForfeits(own, ready, rounds, random) : null,
    pulls: [],
    started: 1,
  };
}

// The sting in a round's bite, or none: on a dry night, and in a game saved before there were stings.
export function biteSting(session, round, dry = false) {
  const sting = dry ? null : session.stings?.[round];
  return dragonStings.includes(sting) ? sting : null;
}

// The friends on either side of a friend at the table: one name when only two play.
export function besideFriend(players, name) {
  const seat = players.indexOf(name);
  if (seat < 0 || players.length < 2) return [];
  return [...new Set([players[(seat + players.length - 1) % players.length], players[(seat + 1) % players.length]])];
}

// What a tooth is in a round: "bite", a trick, or "safe".
export function toothKind(round, tooth) {
  if (round.bites.includes(tooth)) return "bite";
  return dragonTricks.find((trick) => round.tricks[trick] === tooth) ?? "safe";
}

// Everything the screens show, worked out from the pulls so far. A friend who passes leaves a pull without
// a tooth (`pass`). Null when the saved pulls do not fit the game: a tooth pulled twice in a round, a pull
// out of turn, or a pull after the last bite.
export function dragonState(session) {
  const { players, plan, pulls, started } = session;
  const count = players.length;
  const step = (seat, direction) => (seat + direction + count) % count;
  let round = 0;
  let pulled = [];
  let seat = 0;
  let direction = 1;
  let pick = false;
  // The teeth already out when the dragon last bit, so the rest can be seen flying.
  let gone = [];
  const bitten = [];
  const tally = Object.fromEntries(players.map((name) => [name, { pulled: 0, bitten: 0, tricks: 0, passed: 0 }]));
  let last = null;
  for (const [index, pull] of pulls.entries()) {
    const current = plan[round];
    if (!current || pick || round >= started || pull.player !== players[seat]) return null;
    if (pull.pass) {
      if (pull.tooth !== undefined || pull.next !== undefined) return null;
      last = { ...pull, kind: "pass", round, index };
      tally[pull.player].passed += 1;
      seat = step(seat, direction);
      continue;
    }
    if (pulled.includes(pull.tooth)) return null;
    const kind = toothKind(current, pull.tooth);
    last = { ...pull, kind, round, index };
    if (kind === "bite") {
      if (pull.next !== undefined) return null;
      bitten.push(pull.player);
      tally[pull.player].bitten += 1;
      round += 1;
      gone = pulled;
      pulled = [];
      seat = step(seat, direction);
      continue;
    }
    pulled.push(pull.tooth);
    tally[pull.player].pulled += 1;
    if (kind !== "safe") tally[pull.player].tricks += 1;
    if (kind === "swish") direction = -direction;
    if (kind === "gold") {
      // The friend who found the golden tooth picks who pulls next.
      if (pull.next === undefined) {
        if (index !== pulls.length - 1) return null;
        pick = true;
        continue;
      }
      const chosen = players.indexOf(pull.next);
      if (chosen < 0 || chosen === seat) return null;
      seat = chosen;
    } else {
      if (pull.next !== undefined) return null;
      seat = step(seat, direction);
    }
  }
  // The round on screen is the one being played, or the one the dragon has just closed with a bite.
  if ((started !== round && started !== round + 1) || started > plan.length + 1) return null;
  const phase = started > plan.length ? "over" : round === started ? "bitten" : "pull";
  const open = phase === "pull" ? plan[round] : null;
  return {
    phase,
    round: phase === "pull" ? round : Math.min(started - 1, plan.length - 1),
    started,
    pulled: phase === "pull" ? pulled : [],
    gone: phase === "bitten" ? gone : [],
    left: open ? session.teeth - pulled.length : 0,
    biting: open ? open.bites.length : 0,
    puller: phase === "pull" ? players[seat] : null,
    direction,
    pick,
    bitten,
    tally,
    last,
  };
}

// How the dragon feels: calm with plenty of safe teeth, restless once the odds of a bite pass one in six
// (a grumpy dragon's do from the first pull), then furious near the end.
export function dragonMood(state) {
  if (!state || state.phase !== "pull") return "calm";
  const odds = state.biting / state.left;
  return odds > 0.34 ? "furious" : odds > 0.17 ? "restless" : "calm";
}

// How long a tapped tooth is tugged before it comes out, in milliseconds: the table holds its breath
// a little longer as the odds of a bite grow. Nothing is tugged while the golden tooth's finder picks.
export function tugLength(state) {
  if (!state || state.phase !== "pull" || state.pick || !state.left) return 0;
  return Math.round(420 + 580 * state.biting / state.left);
}

export function dragonFinished(session) {
  return session.started > session.plan.length;
}

export function dragonAction(session, action) {
  const state = dragonState(session);
  if (!state) return session;
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  if (action.type === "pull") {
    if (state.phase !== "pull" || state.pick || !Number.isInteger(action.tooth) || action.tooth < 0 ||
        action.tooth >= session.teeth || state.pulled.includes(action.tooth)) return session;
    const pull = { tooth: action.tooth, player: state.puller };
    // Between two friends the golden tooth's finder has one friend to pick, so the pick is made for them.
    const only = session.players.length === 2 && toothKind(session.plan[state.round], action.tooth) === "gold";
    return { ...session, pulls: [...session.pulls, only ? { ...pull, next: session.players.find((name) => name !== state.puller) } : pull] };
  }
  // Passing is always fine: the turn simply moves on.
  if (action.type === "pass") {
    if (state.phase !== "pull" || state.pick) return session;
    return { ...session, pulls: [...session.pulls, { pass: true, player: state.puller }] };
  }
  if (action.type === "pick") {
    if (!state.pick || action.name === state.last.player || !session.players.includes(action.name)) return session;
    return { ...session, pulls: [...session.pulls.slice(0, -1), { ...session.pulls.at(-1), next: action.name }] };
  }
  if (action.type === "next") {
    return state.phase === "bitten" ? { ...session, started: session.started + 1 } : session;
  }
  if (action.type === "undo") {
    if (state.phase === "over") return session;
    // A round that has just opened goes back to the bite that closed the one before.
    if (state.phase === "pull" && state.started > 1 && state.last?.kind === "bite") {
      return { ...session, started: session.started - 1 };
    }
    const lastPull = session.pulls.at(-1);
    if (!lastPull) return session;
    // A pick the finder made is taken back first; one made for them goes with its tooth.
    if (lastPull.next !== undefined && session.players.length > 2) {
      const { next, ...pull } = lastPull;
      return { ...session, pulls: [...session.pulls.slice(0, -1), pull] };
    }
    return { ...session, pulls: session.pulls.slice(0, -1) };
  }
  return session;
}

export function canUndo(session, state = dragonState(session)) {
  return Boolean(state) && state.phase !== "over" && session.pulls.length > 0;
}

// The end of the game: who the dragon liked best, and who pulled the most teeth without a bite.
export function dragonSummary(session, state = dragonState(session)) {
  const rows = session.players.map((name) => ({ name, ...state.tally[name] }));
  const most = Math.max(...rows.map((row) => row.bitten));
  const snacks = rows.filter((row) => row.bitten === most);
  const steadiest = Math.max(...rows.map((row) => row.pulled));
  const steady = rows.filter((row) => row.pulled === steadiest);
  return {
    rows,
    favourite: most > 0 && snacks.length === 1 ? snacks[0].name : null,
    steadiest: steadiest > 0 && steady.length === 1 ? steady[0].name : null,
    teeth: rows.reduce((sum, row) => sum + row.pulled, 0),
  };
}

// The sound for a change in the game, so a reload or an undo stays quiet. A pass has a soft sound of its own.
export function dragonSoundFor(before, after) {
  if (!before || !after || before.id !== after.id) return null;
  if (after.pulls.length === before.pulls.length + 1) {
    const state = dragonState(after);
    return state?.last ? state.last.kind === "safe" ? "pull" : state.last.kind : null;
  }
  if (after.started === before.started + 1) return dragonFinished(after) ? "end" : "regrow";
  return null;
}
