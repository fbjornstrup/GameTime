import { isPartyFormat, partyFormats } from "./party.mjs";
import { truthDareFormat, truthDareInfo } from "./truth-dare.mjs";

// `label` is the kind of item a format is made of; names, rules and all other
// display text live in the language files under src/i18n/.
export const formats = {
  board: { label: "question", count: 25 },
  quiz: { label: "question", count: 10 },
  connection: { label: "round", count: 8 },
  ...partyFormats,
  [truthDareFormat]: truthDareInfo,
};

export const boardPoints = [100, 200, 300, 400, 500];
// The ready-made Jeopardy topics, by the name of their text. Anything else a host adds is their own wording.
export const boardTopics = ["history", "science", "pop-culture", "geography", "sports", "movies", "music", "literature",
  "technology", "food"];
export const maxTopics = 5;
export const finalSeconds = 60;
// A board played against the clock has three clocks: time to buzz once the clue has been read, time for the
// team that buzzed to answer, and a new time to buzz for the others after a wrong answer.
export const answerSeconds = 10;
export const rebuzzSeconds = 10;
// The first clock allows for the clue being read aloud: about fifteen letters a second, or six characters in
// writing without spaces between its words, and then ten seconds to buzz.
export function buzzSeconds(clue = "") {
  const text = String(clue ?? "").trim();
  const reading = Math.ceil(text.length / (/[\u3040-\u30ff\u3400-\u9fff]/.test(text) ? 6 : 15));
  return 10 + Math.max(3, Math.min(15, reading));
}
// A clock on the round in play: when it started and how long it runs. Without the time there is no clock,
// and that part of the clue is played untimed.
const clockFrom = (now, seconds) => Number.isFinite(now) ? { from: now, seconds } : null;
// Whether the round's clock has run out, at `now`. A round without a clock never runs out.
export function clockOut(round, now) {
  const { from, seconds } = round?.clock ?? {};
  return Number.isFinite(from) && Number.isFinite(seconds) && Number.isFinite(now) && now - from >= seconds * 1000;
}
export const difficulties = ["easy", "mixed", "hard"];
export const playerCounts = Array.from({ length: 23 }, (_, index) => index + 2);
export const maxTeams = 6;

export function suggestedTeams(players) {
  return Math.min(maxTeams, Math.max(2, Math.ceil(players / 4)));
}

export function splitPlayers(players, teams) {
  const base = Math.floor(players / teams);
  const remainder = players % teams;
  return Array.from({ length: teams }, (_, index) => base + (index < remainder ? 1 : 0));
}

function isText(value, limit) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= limit;
}

function distinct(values) {
  return new Set(values.map((value) => value.trim().toLowerCase())).size === values.length;
}

// A Jeopardy board is square: five categories of five clues, closed by a final clue.
// Games saved before the final round existed have four categories of four and no final clue.
export function boardSize(game) {
  return game?.categories?.length === 4 ? 4 : 5;
}

// How many items a game holds. Only a Jeopardy board depends on the game itself.
export function itemCount(format, game) {
  return format === "board" ? boardSize(game) ** 2 : formats[format].count;
}

// The final clue is played as the round after the last tile; null when the game has none.
export function finalIndex(format, game) {
  return format === "board" && game?.final ? itemCount(format, game) : null;
}

export function validFinal(final) {
  return Boolean(final) && typeof final === "object" && isText(final.category, 28) &&
    isText(final.question, 240) && isText(final.answer, 120);
}

function hasFinalShape(final) {
  return Boolean(final) && typeof final === "object" &&
    [final.category, final.question, final.answer].every((entry) => typeof entry === "string");
}

function partyPromptKey(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").toLowerCase() : "";
}

export function validItem(format, item) {
  if (!item || typeof item !== "object") return false;
  if (isPartyFormat(format)) return isText(item.prompt, 240);
  if (format === "connection") {
    return Array.isArray(item.clues) && item.clues.length === 3 &&
      item.clues.every((clue) => isText(clue, 100)) && distinct(item.clues) && isText(item.answer, 120);
  }
  if (!isText(item.question, 240)) return false;
  if (format === "board") return isText(item.answer, 120);
  return format === "quiz" && Array.isArray(item.options) && item.options.length === 4 &&
    item.options.every((option) => isText(option, 100)) && distinct(item.options) &&
    Number.isInteger(item.correct) && item.correct >= 0 && item.correct <= 3;
}

// One column of a Jeopardy board: a name and one clue per point value.
export function validCategory(category, size) {
  return isText(category?.name, 28) && Array.isArray(category.items) && category.items.length === size &&
    category.items.every((item) => validItem("board", item));
}

// The items of a draft that cannot be played as they are, by their place in the draft: the builder marks
// them, so the host is not left hunting for the one empty field.
export function unfinishedItems(format, game) {
  if (!Object.hasOwn(formats, format) || !game || typeof game !== "object") return [];
  if (format === "board") {
    if (!Array.isArray(game.categories)) return [];
    const size = game.categories.length;
    const missing = game.categories.flatMap((category, column) => (Array.isArray(category?.items) ? category.items : [])
      .flatMap((item, row) => validItem("board", item) ? [] : [column * size + row]));
    return size === 5 && !validFinal(game.final) ? [...missing, size * size] : missing;
  }
  if (!Array.isArray(game.items)) return [];
  const seen = new Set();
  return game.items.flatMap((item, index) => {
    if (!validItem(format, item)) return [index];
    if (!isPartyFormat(format)) return [];
    // The second of two cards with the same prompt is the one to change.
    const key = partyPromptKey(item.prompt);
    if (seen.has(key)) return [index];
    seen.add(key);
    return [];
  });
}

export function canPlay(format, game) {
  if (!Object.hasOwn(formats, format) || !isText(game?.title, 72)) return false;
  if (format === "board") {
    if (!Array.isArray(game.categories) || ![4, 5].includes(game.categories.length)) return false;
    const size = game.categories.length;
    return game.categories.every((category) => validCategory(category, size)) &&
      distinct(game.categories.map(({ name }) => name)) &&
      (size === 5 ? validFinal(game.final) : game.final === undefined);
  }
  return Array.isArray(game.items) && game.items.length === formats[format].count &&
    game.items.every((item) => validItem(format, item)) &&
    (!isPartyFormat(format) || new Set(game.items.map(({ prompt }) => partyPromptKey(prompt))).size === game.items.length);
}

function texts(value, count) {
  return Array.isArray(value) && value.length === count && value.every((entry) => typeof entry === "string");
}

function hasItemShape(format, item) {
  if (!item || typeof item !== "object") return false;
  if (isPartyFormat(format)) return typeof item.prompt === "string";
  if (format === "connection") return texts(item.clues, 3) && typeof item.answer === "string";
  if (typeof item.question !== "string") return false;
  if (format === "board") return typeof item.answer === "string";
  return format === "quiz" && texts(item.options, 4) &&
    Number.isInteger(item.correct) && item.correct >= 0 && item.correct <= 3;
}

// The structure the editor and play screens read, without canPlay's content rules.
// A draft with blank fields has this shape; anything else would crash a screen.
export function hasGameShape(format, game) {
  if (!Object.hasOwn(formats, format) || !game || typeof game !== "object" || typeof game.title !== "string") return false;
  if (format === "board") {
    if (!Array.isArray(game.categories) || ![4, 5].includes(game.categories.length)) return false;
    const size = game.categories.length;
    return game.categories.every((category) => typeof category?.name === "string" &&
        Array.isArray(category.items) && category.items.length === size &&
        category.items.every((item) => hasItemShape(format, item))) &&
      (size === 5 ? hasFinalShape(game.final) : game.final === undefined);
  }
  return Array.isArray(game.items) && game.items.length === formats[format].count &&
    game.items.every((item) => hasItemShape(format, item));
}

// Copies only the fields a game is made of. Call after hasGameShape.
export function gameContent(format, game) {
  const item = (entry) => isPartyFormat(format) ? { prompt: entry.prompt }
    : format === "connection" ? { clues: [...entry.clues], answer: entry.answer }
    : format === "board" ? { question: entry.question, answer: entry.answer }
    : { question: entry.question, options: [...entry.options], correct: entry.correct };
  if (format !== "board") return { title: game.title, items: game.items.map(item) };
  const { category, question, answer } = game.final ?? {};
  return {
    title: game.title,
    categories: game.categories.map(({ name, items }) => ({ name, items: items.map(item) })),
    ...(game.final ? { final: { category, question, answer } } : {}),
  };
}

export function validReplacement(format, game, index, item) {
  if (index === finalIndex(format, game)) return validFinal(item);
  if (!validItem(format, item)) return false;
  if (!isPartyFormat(format)) return true;
  return Array.isArray(game?.items) && game.items.length === formats[format].count &&
    !game.items.some((entry, position) => position !== index &&
      partyPromptKey(entry?.prompt) === partyPromptKey(item.prompt));
}

export function formatItems(format, game) {
  return format === "board" ? game.categories.flatMap(({ items }) => items) : game.items;
}

// The item a round is played with: a tile, a question, or the final clue.
export function roundItem(format, game, index) {
  return index === finalIndex(format, game) ? game.final : formatItems(format, game)[index];
}

export function replaceItem(format, game, index, item) {
  if (format === "board") {
    if (index === finalIndex(format, game)) return { ...game, final: item };
    const size = boardSize(game);
    const categoryIndex = Math.floor(index / size);
    return {
      ...game,
      categories: game.categories.map((category, position) => position === categoryIndex
        ? { ...category, items: category.items.map((entry, row) => row === index % size ? item : entry) }
        : category),
    };
  }
  return { ...game, items: game.items.map((entry, position) => position === index ? item : entry) };
}

// `penalty` is the host's "wrong answers lose points" rule, `timers` the "play against the clock" one;
// `betTile` is the tile that hides a bet.
export function createSession(format, game, teamNames, playerCount = teamNames.length,
  { penalty = false, timers = false, betTile = null } = {}) {
  return {
    format,
    playerCount,
    game: structuredClone(game),
    teams: teamNames.map((name) => ({ name: name.trim(), score: 0 })),
    completed: [],
    current: null,
    last: null,
    ...(format === "board" ? { penalty: penalty === true, timers: timers === true, betTile } : {}),
  };
}

// One tile below the top row hides a bet. Boards without a final round have none.
export function pickBetTile(game, random = Math.random) {
  if (!game?.final) return null;
  const size = boardSize(game);
  const column = Math.min(size - 1, Math.floor(random() * size));
  const row = 1 + Math.min(size - 2, Math.floor(random() * (size - 1)));
  return column * size + row;
}

export function roundPoints(format, round, game) {
  if (format === "board") return round.index === finalIndex(format, game) ? 0 : boardPoints[round.index % boardSize(game)];
  if (format === "connection") return (4 - round.clues) * 100;
  return 100;
}

// The most a team may put on the hidden bet: its score, or the board's top value if it has less.
export function betLimit(session, team) {
  return Math.max(session.teams[team]?.score ?? 0, boardPoints[boardSize(session.game) - 1]);
}

// The most a team may put on the final clue: what it has, and nothing when it is at zero or below.
export function finalLimit(session, team) {
  return Math.max(0, session.teams[team]?.score ?? 0);
}

// A game with a final clue ends with it; any other game ends when every item is played.
export function isOver({ format, game, completed }) {
  const final = finalIndex(format, game);
  return final === null ? completed.length === itemCount(format, game) : completed.includes(final);
}

// On a Jeopardy board the team that took the last tile picks the next one; the first team starts.
// A game saved before this was kept has no picker and starts again from the first team.
export function pickingTeam(session) {
  const { picker, teams } = session;
  return Number.isInteger(picker) && picker >= 0 && picker < teams.length ? picker : 0;
}

// Who took a played tile: a team's number, null when nobody did, undefined when the game did not keep it.
export function tileClaim(session, index) {
  const team = session.claims?.[index];
  return Number.isInteger(team) && team >= 0 && team < session.teams.length ? team : team === null ? null : undefined;
}

// A quiz and a connection game go straight on to the next question once one is scored. Until something
// is done with that question, the score before it can still be taken back.
function freshFollowUp({ format, current, last }) {
  return format !== "board" && Boolean(current) && Boolean(last) && !current.revealed && current.clues === 1 &&
    current.index === last.round.index + 1;
}

// Whether the last scored round can be taken back: between rounds, or on a question nobody has touched yet.
export function canUndo(session) {
  return Boolean(session.last) && (!session.current || freshFollowUp(session));
}

// The teams ticked as right on the question in play. Only a quiz and a connection game keep ticks, and a
// question saved before they existed has none.
export function rightTeams({ current, teams }) {
  return Array.isArray(current?.right)
    ? current.right.filter((team) => Number.isInteger(team) && team >= 0 && team < teams.length) : [];
}

// `next` on a scoring action asks for the following question at once, where the questions come in order.
function openFollowing(scored, index) {
  const { format, game } = scored;
  return format !== "board" && index + 1 < itemCount(format, game)
    ? { ...scored, current: { index: index + 1, revealed: false, clues: 1 } } : scored;
}

export function hostAction(session, action) {
  const { current, format, game, completed, teams, last } = session;
  const final = finalIndex(format, game);
  const onFinal = Boolean(current) && current.index === final;
  const onBet = Boolean(current) && format === "board" && current.index === session.betTile;
  const isTeam = (team) => Number.isInteger(team) && team >= 0 && team < teams.length;
  // Against the clock, each part of a clue starts a clock of its own; without the rule there is none.
  const clock = (seconds) => session.timers === true ? { clock: clockFrom(action.now, seconds) } : {};
  const buzzTime = () => buzzSeconds(roundItem(format, game, current?.index ?? action.index)?.question);
  const score = (team, points) => teams.map((entry, index) => index === team ? { ...entry, score: entry.score + points } : entry);
  // Closes the round in play, giving `points` (which may be negative) to `team`.
  // On a Jeopardy board the tile remembers who took it, and that team picks the next one.
  const finish = (team, points) => {
    const won = team !== null && points > 0;
    return {
      ...session,
      teams: score(team, points),
      completed: [...completed, current.index],
      current: null,
      last: { round: current, team, points, ...(format === "board" ? { picker: pickingTeam(session) } : {}) },
      ...(format === "board" ? {
        claims: { ...session.claims, [current.index]: won ? team : null },
        picker: won ? team : pickingTeam(session),
      } : {}),
    };
  };

  switch (action.type) {
    case "open": {
      const { index } = action;
      if (current || isOver(session) || !Number.isInteger(index) || index < 0 || completed.includes(index)) return session;
      if (index === final) {
        return { ...session, last: null, current: { index, revealed: false, clues: 1,
          startedAt: Number.isFinite(action.now) ? action.now : null } };
      }
      if (index >= itemCount(format, game) || (format !== "board" && index !== completed.length)) return session;
      const hidesBet = format === "board" && index === session.betTile;
      return { ...session, last: null, current: { index, revealed: false, clues: 1,
        ...(hidesBet ? { bet: null } : format === "board" ? { buzzedTeam: null, missedTeams: [], ...clock(buzzTime()) } : {}),
      } };
    }
    case "bet":
      // Before the clue is shown, the team that picked the hidden tile sets its bet. A null team takes it back.
      if (!onBet || current.revealed || action.index !== current.index) return session;
      if (action.team === null) return { ...session, current: { ...current, bet: null } };
      if (!isTeam(action.team) || !Number.isInteger(action.amount) || action.amount < 0 ||
          action.amount > betLimit(session, action.team)) return session;
      return { ...session, current: { ...current, bet: { team: action.team, amount: action.amount } } };
    case "buzz":
      if (format !== "board" || !current || onBet || onFinal || current.revealed || action.index !== current.index ||
          Number.isInteger(current.buzzedTeam) || !isTeam(action.team) || current.missedTeams?.includes(action.team)) return session;
      // A buzz after the time to buzz has run out does not count. The team that buzzed in time gets its own clock.
      if (clockOut(current, action.now)) return session;
      return { ...session, current: { ...current, buzzedTeam: action.team, missedTeams: current.missedTeams ?? [], ...clock(answerSeconds) } };
    case "miss": {
      if (format !== "board" || !current || onFinal || action.index !== current.index) return session;
      if (onBet) {
        // A wrong answer on the hidden bet costs the bet and closes the round.
        if (!current.revealed || !current.bet || action.team !== current.bet.team) return session;
        return finish(current.bet.team, -current.bet.amount);
      }
      if (current.revealed || !Number.isInteger(current.buzzedTeam) || action.team !== current.buzzedTeam) return session;
      const missed = [...(current.missedTeams ?? []), current.buzzedTeam];
      return { ...session,
        teams: session.penalty ? score(current.buzzedTeam, -roundPoints(format, current, game)) : teams,
        // The others get a new, shorter time to buzz: the clue has been read. With nobody left there is no clock.
        current: { ...current, buzzedTeam: null, missedTeams: missed,
          ...(missed.length < teams.length ? clock(rebuzzSeconds) : session.timers === true ? { clock: null } : {}) },
      };
    }
    case "reset-buzzers": {
      if (format !== "board" || !current || onBet || onFinal || current.revealed || action.index !== current.index) return session;
      // Under the penalty rule every team that missed has paid the clue's value; a reset hands it back.
      const refund = session.penalty ? roundPoints(format, current, game) : 0;
      const missed = current.missedTeams ?? [];
      return { ...session,
        teams: teams.map((entry, index) => missed.includes(index) ? { ...entry, score: entry.score + refund } : entry),
        current: { ...current, buzzedTeam: null, missedTeams: [], ...clock(buzzTime()) },
      };
    }
    case "clue":
      if (format !== "connection" || !current || current.revealed || current.clues === 3) return session;
      return { ...session, current: { ...current, clues: current.clues + 1 } };
    case "reveal":
      if (!current || current.revealed || (onBet && !current.bet)) return session;
      return { ...session, current: { ...current, revealed: true } };
    case "award":
    case "skip": {
      if (!current) return session;
      if (onFinal) {
        // The final clue is scored with "settle". Until its answer is shown it can be put back.
        return action.type === "skip" && !current.revealed ? { ...session, current: null } : session;
      }
      const team = action.type === "award" ? action.team : null;
      if (action.type === "award" && (!current.revealed || !isTeam(team))) return session;
      if (action.type === "award" && onBet && team !== current.bet?.team) return session;
      if (action.type === "award" && format === "board" &&
          Object.hasOwn(current, "buzzedTeam") && team !== current.buzzedTeam) return session;
      const scored = finish(team, onBet ? current.bet?.amount ?? 0 : roundPoints(format, current, game));
      return action.next === true ? openFollowing(scored, current.index) : scored;
    }
    case "mark": {
      // A quiz and a connection game are answered by every team at once, so several can be right: once the answer
      // is shown the host ticks each team that got it. A second tick takes the first one back.
      if (format === "board" || !current?.revealed || action.index !== current.index || !isTeam(action.team)) return session;
      const right = rightTeams(session);
      return { ...session, current: { ...current, right: right.includes(action.team)
        ? right.filter((team) => team !== action.team) : [...right, action.team].sort((a, b) => a - b) } };
    }
    case "tally": {
      // Closes such a question: every ticked team gets its points, and nobody does when no team is ticked.
      if (format === "board" || !current?.revealed) return session;
      const points = roundPoints(format, current, game);
      const right = rightTeams(session);
      const changes = teams.map((_, index) => right.includes(index) ? points : 0);
      const scored = {
        ...session,
        teams: teams.map((entry, index) => ({ ...entry, score: entry.score + changes[index] })),
        completed: [...completed, current.index],
        current: null,
        last: { round: current, team: null, points: 0, changes },
      };
      return action.next === true ? openFollowing(scored, current.index) : scored;
    }
    case "settle": {
      // The final clue: every team's bet is added or taken away at once, which ends the game.
      if (!onFinal || !current.revealed || !Array.isArray(action.results) || action.results.length !== teams.length) return session;
      const changes = [];
      for (const [team, result] of action.results.entries()) {
        if (!result || typeof result.right !== "boolean" || !Number.isInteger(result.bet) ||
            result.bet < 0 || result.bet > finalLimit(session, team)) return session;
        changes.push(result.right || !result.bet ? result.bet : -result.bet);
      }
      return {
        ...session,
        teams: teams.map((entry, index) => ({ ...entry, score: entry.score + changes[index] })),
        completed: [...completed, current.index],
        current: null,
        last: { round: current, team: null, points: 0, changes },
      };
    }
    case "undo": {
      if (!canUndo(session)) return session;
      const { [last.round.index]: undone, ...claims } = session.claims ?? {};
      return {
        ...session,
        teams: teams.map((entry, index) => ({ ...entry,
          score: entry.score - (last.changes ? last.changes[index] ?? 0 : index === last.team ? last.points : 0) })),
        completed: completed.slice(0, -1),
        current: last.round,
        last: null,
        ...(session.claims ? { claims } : {}),
        ...(Number.isInteger(last.picker) ? { picker: last.picker } : {}),
      };
    }
    default:
      return session;
  }
}

export function winners(session) {
  const best = Math.max(...session.teams.map(({ score }) => score));
  return session.teams.filter(({ score }) => score === best);
}
