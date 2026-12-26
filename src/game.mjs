import { answerKey, itemAnswer, sameAnswer } from "./answers.mjs";
import { isPartyFormat, partyFormats } from "./party.mjs";
import { truthDareFormat, truthDareInfo } from "./truth-dare.mjs";
import { hasListShape, listContent, roundsOf, sameRanking, topTenFormat, topTenInfo, topTenRounds, validList } from "./top10.mjs";
import { maxStory, yearFormat, yearInfo, yearPoints, yearSteps } from "./year.mjs";

// `label` is the kind of item a format is made of; names, rules and all other
// display text live in the language files under src/i18n/.
export const formats = {
  board: { label: "question", count: 25 },
  quiz: { label: "question", count: 10 },
  connection: { label: "round", count: 8 },
  // Five rounds, each the ten highest places of a ranking: see src/top10.mjs.
  [topTenFormat]: topTenInfo,
  // The New Year's quiz: twelve questions, one from each month of the year: see src/year.mjs.
  [yearFormat]: yearInfo,
  ...partyFormats,
  [truthDareFormat]: truthDareInfo,
};

export const boardPoints = [100, 200, 300, 400, 500];
// The ready-made Jeopardy topics, by the name of their text. Anything else a host adds is their own wording.
export const boardTopics = ["history", "science", "pop-culture", "geography", "sports", "movies", "music", "literature",
  "technology", "food"];
export const maxTopics = 5;
export const finalSeconds = 60;
// A game played against the clock gives time to answer: time for the clue to be read aloud, about fifteen
// letters a second, or six characters in writing without spaces between its words, and then ten seconds. On a
// board that is for the player whose turn it is, in a quiz and a connection game for everyone at once.
export function answerSeconds(clue = "") {
  const text = String(clue ?? "").trim();
  const reading = Math.ceil(text.length / (/[\u3040-\u30ff\u3400-\u9fff]/.test(text) ? 6 : 15));
  return 10 + Math.max(3, Math.min(15, reading));
}
// Whether the round's clock has run out, at `now`. A round without a clock never runs out.
export function clockOut(round, now) {
  const { from, seconds } = round?.clock ?? {};
  return Number.isFinite(from) && Number.isFinite(seconds) && Number.isFinite(now) && now - from >= seconds * 1000;
}
export const difficulties = ["easy", "mixed", "hard"];
export const playerCounts = Array.from({ length: 23 }, (_, index) => index + 2);
// In a trivia game every player is a team of their own: one name and one score. Two play at least, and nine at most.
export const minTeams = 2;
export const maxTeams = 9;

// The quizzes made of questions with four choices: the Quickfire Quiz and the New Year's quiz are played alike.
export function hasChoices(format) {
  return format === "quiz" || format === yearFormat;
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

// How many items a game holds. A Jeopardy board and a Top 10 game depend on the game itself: a board saved by an
// earlier build is smaller, and the host sets how many rounds a Top 10 game has.
export function itemCount(format, game) {
  return format === "board" ? boardSize(game) ** 2 : format === topTenFormat ? roundsOf(game?.items?.length) : formats[format].count;
}

// Whether a game has a number of items its format can have.
function rightLength(format, length) {
  return format === topTenFormat ? length >= topTenRounds.min && length <= topTenRounds.max : length === formats[format].count;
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
  if (format === topTenFormat) return validList(item);
  if (format === "connection") {
    return Array.isArray(item.clues) && item.clues.length === 3 &&
      item.clues.every((clue) => isText(clue, 100)) && distinct(item.clues) && isText(item.answer, 120);
  }
  if (!isText(item.question, 240)) return false;
  if (format === "board") return isText(item.answer, 120);
  return hasChoices(format) && Array.isArray(item.options) && item.options.length === 4 &&
    item.options.every((option) => isText(option, 100)) && distinct(item.options) &&
    Number.isInteger(item.correct) && item.correct >= 0 && item.correct <= 3 &&
    (item.story === undefined || (typeof item.story === "string" && item.story.length <= maxStory));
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
  return Array.isArray(game.items) && rightLength(format, game.items.length) &&
    game.items.every((item) => validItem(format, item)) &&
    (!isPartyFormat(format) || new Set(game.items.map(({ prompt }) => partyPromptKey(prompt))).size === game.items.length);
}

function texts(value, count) {
  return Array.isArray(value) && value.length === count && value.every((entry) => typeof entry === "string");
}

function hasItemShape(format, item) {
  if (!item || typeof item !== "object") return false;
  if (isPartyFormat(format)) return typeof item.prompt === "string";
  if (format === topTenFormat) return hasListShape(item);
  if (format === "connection") return texts(item.clues, 3) && typeof item.answer === "string";
  if (typeof item.question !== "string") return false;
  if (format === "board") return typeof item.answer === "string";
  return hasChoices(format) && texts(item.options, 4) && (item.story === undefined || typeof item.story === "string") &&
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
  return Array.isArray(game.items) && rightLength(format, game.items.length) &&
    game.items.every((item) => hasItemShape(format, item));
}

// The items of a trivia game whose answer an earlier item already has, each with the item it repeats (`of`), by
// their place in the game with the final clue last. A game never plays one answer twice, so the builder marks
// these and swaps them for new ones. Blank answers are left to `unfinishedItems`.
export function repeatedItems(format, game) {
  // A Top 10 game never asks for one ranking twice: a real game came back with the largest moons as round 2 and
  // again as round 5.
  if (format === topTenFormat && hasGameShape(format, game)) {
    return game.items.flatMap((item, index) => {
      const of = game.items.findIndex((other, place) => place < index && sameRanking(other, item));
      return of < 0 ? [] : [{ index, of }];
    });
  }
  if (!["board", "connection"].includes(format) && !hasChoices(format) || !hasGameShape(format, game)) return [];
  const final = finalIndex(format, game);
  const count = itemCount(format, game) + (final === null ? 0 : 1);
  const seen = [];
  const found = [];
  for (let index = 0; index < count; index++) {
    const key = answerKey(itemAnswer(roundItem(format, game, index)));
    if (!key) continue;
    const earlier = seen.find((other) => sameAnswer(key, other.key));
    if (earlier) found.push({ index, of: earlier.index });
    else seen.push({ key, index });
  }
  return found;
}

// Copies only the fields a game is made of. Call after hasGameShape.
export function gameContent(format, game) {
  const item = (entry) => isPartyFormat(format) ? { prompt: entry.prompt }
    : format === topTenFormat ? listContent(entry)
    : format === "connection" ? { clues: [...entry.clues], answer: entry.answer }
    : format === "board" ? { question: entry.question, answer: entry.answer }
    // A question of the New Year's quiz brings the story that is read out with its answer.
    : { question: entry.question, options: [...entry.options], correct: entry.correct, ...(entry.story ? { story: entry.story } : {}) };
  // A New Year's quiz keeps the step of each month's question, which is what the question is worth.
  if (format !== "board") return { title: game.title, items: game.items.map(item), ...(format === yearFormat && yearSteps(game) ? { steps: [...game.steps] } : {}) };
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
export function createSession(format, game, teamNames, { penalty = false, timers = false, betTile = null } = {}) {
  return {
    format,
    game: structuredClone(game),
    teams: teamNames.map((name) => ({ name: name.trim(), score: 0 })),
    completed: [],
    current: null,
    last: null,
    ...(format === "board" ? { penalty: penalty === true, timers: timers === true, betTile } : { timers: timers === true }),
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

// The text that says how a game is played. A New Year's quiz from before its questions had steps gives 100 points
// for every question, and says so.
export function rulesKey(format, game) {
  return format === yearFormat && !yearSteps(game) ? "format.year.rules.flat" : `format.${format}.rules`;
}

export function roundPoints(format, round, game) {
  if (format === "board") return round.index === finalIndex(format, game) ? 0 : boardPoints[round.index % boardSize(game)];
  if (format === "connection") return (4 - round.clues) * 100;
  // In the New Year's quiz a harder question is worth more, as a clue further down a board is.
  if (format === yearFormat) return yearPoints(game, round.index);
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

// On a Jeopardy board the players take turns: the first player starts, and after every tile the next one picks.
// The player whose turn it is answers the clue they picked; there are no buzzers.
// A game saved before this was kept has no picker and starts again from the first player.
export function pickingTeam(session) {
  const { picker, teams } = session;
  return Number.isInteger(picker) && picker >= 0 && picker < teams.length ? picker : 0;
}

// Who answers the tile in play: the player whose turn it is, which on the hidden bet is the player who bet.
export function answeringTeam(session) {
  const bet = session.current?.bet;
  return Number.isInteger(bet?.team) ? bet.team : pickingTeam(session);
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
// What is read aloud before the table answers: a board's clue, a quiz question with its four choices, or the
// connection clue just shown (`clues` counts those showing).
function readAloud(format, item, clues = 1) {
  if (hasChoices(format)) return [item?.question, ...(item?.options ?? [])].join(" ");
  if (format === "connection") return item?.clues?.[clues - 1] ?? "";
  return item?.question ?? "";
}

// Against the clock a part of a clue starts a clock of its own, kept as when it started and how long it runs.
// Without the rule, or without the time, there is none and that part is played untimed.
function timed(session, now, format, item, clues) {
  return session.timers === true && Number.isFinite(now)
    ? { clock: { from: now, seconds: answerSeconds(readAloud(format, item, clues)) } } : {};
}

function openFollowing(scored, index, now) {
  const { format, game } = scored;
  return format !== "board" && index + 1 < itemCount(format, game)
    ? { ...scored, current: { index: index + 1, revealed: false, clues: 1,
      ...timed(scored, now, format, roundItem(format, game, index + 1)) } } : scored;
}

export function hostAction(session, action) {
  // A second tab may have moved on since this button was rendered. Never apply a tap to another question.
  if (action.expectedRound !== undefined && action.expectedRound !== (session.current?.index ?? null)) return session;
  const { current, format, game, completed, teams, last } = session;
  const final = finalIndex(format, game);
  const onFinal = Boolean(current) && current.index === final;
  const onBet = Boolean(current) && format === "board" && current.index === session.betTile;
  const isTeam = (team) => Number.isInteger(team) && team >= 0 && team < teams.length;
  const score = (team, points) => teams.map((entry, index) => index === team ? { ...entry, score: entry.score + points } : entry);
  // Closes the round in play, giving `points` (which may be negative) to `team`.
  // On a Jeopardy board the tile remembers who took it, and the turn goes on to the next player.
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
        picker: (pickingTeam(session) + 1) % teams.length,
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
        ...(hidesBet ? { bet: null } : timed(session, action.now, format, roundItem(format, game, index))),
      } };
    }
    case "bet": {
      // Before the clue is shown, the player whose turn it is sets a bet on the hidden tile. A null team takes it back.
      if (!onBet || current.revealed || action.index !== current.index) return session;
      if (action.team === null) return { ...session, current: { ...current, bet: null } };
      if (action.team !== pickingTeam(session) || !Number.isInteger(action.amount) || action.amount < 0 ||
          action.amount > betLimit(session, action.team)) return session;
      return { ...session, current: { ...current, bet: { team: action.team, amount: action.amount } } };
    }
    case "miss": {
      // Once the answer is shown, the host says whether the player whose turn it was had it. A wrong answer
      // scores nothing, or costs the clue's value under the penalty rule, and costs the bet on the hidden tile.
      // The others get no second go: the turn passes on.
      if (format !== "board" || !current?.revealed || onFinal || action.index !== current.index) return session;
      if (onBet) return current.bet && action.team === current.bet.team ? finish(current.bet.team, -current.bet.amount) : session;
      if (action.team !== pickingTeam(session)) return session;
      return finish(action.team, session.penalty ? -roundPoints(format, current, game) : 0);
    }
    case "clue":
      if (format !== "connection" || !current || current.revealed || current.clues === 3) return session;
      // Against the clock every new clue gives the table its own time to guess.
      return { ...session, current: { ...current, clues: current.clues + 1,
        ...timed(session, action.now, format, roundItem(format, game, current.index), current.clues + 1) } };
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
      // On a board only the player whose turn it is can score.
      if (action.type === "award" && format === "board" && (onBet ? team !== current.bet?.team : team !== pickingTeam(session))) return session;
      const scored = finish(team, onBet ? current.bet?.amount ?? 0 : roundPoints(format, current, game));
      return action.next === true ? openFollowing(scored, current.index, action.now) : scored;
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
      return action.next === true ? openFollowing(scored, current.index, action.now) : scored;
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
