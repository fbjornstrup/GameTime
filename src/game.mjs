import { isPartyFormat, partyFormats } from "./party.mjs";
import { truthDareFormat, truthDareInfo } from "./truth-dare.mjs";

export const formats = {
  board: {
    name: "Jeopardy",
    description: "Pick a category. Play for points.",
    label: "question",
    count: 16,
    rules: "Choose a category and point value. Tap your team’s buzzer or press its number key. The first team answers; a wrong answer reopens buzzers for the others. Reveal the answer and award the points.",
  },
  quiz: {
    name: "Quickfire Quiz",
    description: "Race through multiple-choice questions.",
    label: "question",
    count: 10,
    rules: "Read the question and its four choices. Award 100 points for a correct answer.",
  },
  connection: {
    name: "Guess the Connection",
    description: "Find what three clues have in common.",
    label: "round",
    count: 8,
    rules: "Let teams guess after each clue. Reveal another clue for 100 fewer points.",
  },
  ...partyFormats,
  [truthDareFormat]: truthDareInfo,
};

export const boardPoints = [100, 200, 300, 400];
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

export function canPlay(format, game) {
  if (!Object.hasOwn(formats, format) || !isText(game?.title, 72)) return false;
  if (format === "board") {
    return Array.isArray(game.categories) && game.categories.length === 4 &&
      game.categories.every((category) => isText(category?.name, 28) &&
        Array.isArray(category.items) && category.items.length === 4 &&
        category.items.every((item) => validItem(format, item))) &&
      distinct(game.categories.map(({ name }) => name));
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
    return Array.isArray(game.categories) && game.categories.length === 4 &&
      game.categories.every((category) => typeof category?.name === "string" &&
        Array.isArray(category.items) && category.items.length === 4 &&
        category.items.every((item) => hasItemShape(format, item)));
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
  return format === "board"
    ? { title: game.title, categories: game.categories.map(({ name, items }) => ({ name, items: items.map(item) })) }
    : { title: game.title, items: game.items.map(item) };
}

export function validReplacement(format, game, index, item) {
  if (!validItem(format, item)) return false;
  if (!isPartyFormat(format)) return true;
  return Array.isArray(game?.items) && game.items.length === formats[format].count &&
    !game.items.some((entry, position) => position !== index &&
      partyPromptKey(entry?.prompt) === partyPromptKey(item.prompt));
}

export function formatItems(format, game) {
  return format === "board" ? game.categories.flatMap(({ items }) => items) : game.items;
}

export function replaceItem(format, game, index, item) {
  if (format === "board") {
    const categoryIndex = Math.floor(index / 4);
    return {
      ...game,
      categories: game.categories.map((category, position) => position === categoryIndex
        ? { ...category, items: category.items.map((entry, row) => row === index % 4 ? item : entry) }
        : category),
    };
  }
  return { ...game, items: game.items.map((entry, position) => position === index ? item : entry) };
}

export function createSession(format, game, teamNames, playerCount = teamNames.length) {
  return {
    format,
    playerCount,
    game: structuredClone(game),
    teams: teamNames.map((name) => ({ name: name.trim(), score: 0 })),
    completed: [],
    current: null,
    last: null,
  };
}

export function roundPoints(format, round) {
  if (format === "board") return boardPoints[round.index % 4];
  if (format === "connection") return (4 - round.clues) * 100;
  return 100;
}

export function hostAction(session, action) {
  const { current, format, completed, teams, last } = session;
  switch (action.type) {
    case "open":
      if (current || !Number.isInteger(action.index) || action.index < 0 ||
          action.index >= formats[format].count || completed.includes(action.index) ||
          (format !== "board" && action.index !== completed.length)) return session;
      return { ...session, last: null, current: { index: action.index, revealed: false, clues: 1,
        ...(format === "board" ? { buzzedTeam: null, missedTeams: [] } : {}),
      } };
    case "buzz":
      if (format !== "board" || !current || current.revealed || action.index !== current.index ||
          Number.isInteger(current.buzzedTeam) || !Number.isInteger(action.team) ||
          action.team < 0 || action.team >= teams.length || current.missedTeams?.includes(action.team)) return session;
      return { ...session, current: { ...current, buzzedTeam: action.team, missedTeams: current.missedTeams ?? [] } };
    case "miss":
      if (format !== "board" || !current || current.revealed || action.index !== current.index ||
          !Number.isInteger(current.buzzedTeam) || action.team !== current.buzzedTeam) return session;
      return { ...session, current: { ...current, buzzedTeam: null,
        missedTeams: [...(current.missedTeams ?? []), current.buzzedTeam],
      } };
    case "reset-buzzers":
      if (format !== "board" || !current || current.revealed || action.index !== current.index) return session;
      return { ...session, current: { ...current, buzzedTeam: null, missedTeams: [] } };
    case "clue":
      if (format !== "connection" || !current || current.revealed || current.clues === 3) return session;
      return { ...session, current: { ...current, clues: current.clues + 1 } };
    case "reveal":
      if (!current || current.revealed) return session;
      return { ...session, current: { ...current, revealed: true } };
    case "award":
    case "skip": {
      if (!current) return session;
      const team = action.type === "award" ? action.team : null;
      if (action.type === "award" &&
          (!current.revealed || !Number.isInteger(team) || team < 0 || team >= teams.length)) return session;
      if (action.type === "award" && format === "board" &&
          Object.hasOwn(current, "buzzedTeam") && team !== current.buzzedTeam) return session;
      const points = roundPoints(format, current);
      return {
        ...session,
        teams: teams.map((entry, index) => index === team ? { ...entry, score: entry.score + points } : entry),
        completed: [...completed, current.index],
        current: null,
        last: { round: current, team, points },
      };
    }
    case "undo":
      if (current || !last) return session;
      return {
        ...session,
        teams: teams.map((entry, index) => index === last.team ? { ...entry, score: entry.score - last.points } : entry),
        completed: completed.slice(0, -1),
        current: last.round,
        last: null,
      };
    default:
      return session;
  }
}

export function winners(session) {
  const best = Math.max(...session.teams.map(({ score }) => score));
  return session.teams.filter(({ score }) => score === best);
}
