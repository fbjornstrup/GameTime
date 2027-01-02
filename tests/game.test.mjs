import assert from "node:assert/strict";
import test from "node:test";
import {
  answerSeconds,
  answeringTeam,
  betLimit,
  canPlay,
  canUndo,
  clockOut,
  createSession,
  finalIndex,
  hostAction,
  formatItems,
  isOver,
  itemCount,
  maxTeams,
  minTeams,
  pickBetTile,
  pickingTeam,
  repeatedItems,
  replaceItem,
  rightTeams,
  roundPoints,
  tileClaim,
  unfinishedItems,
  winners,
} from "../src/game.mjs";
import { samples } from "../src/samples.mjs";
import { legacyBoard, sequence } from "./legacy.mjs";
import { surpriseGame, surpriseTopic } from "../src/surprise.mjs";
import { createPartySession, drinkLevels, lastingTwists, partyAction, partyDrinks, partyTurn, planTwists, readRoster, sips,
  twists } from "../src/party.mjs";
import { createTruthDareSession, fallbackTruthDarePrompt, randomTruthDareChoice, truthDareAction, truthDareTurn, usedTruthDarePrompts } from "../src/truth-dare.mjs";
import {
  nextCandidates, planTruthDareTwists, truthDareAsker, truthDareCandidates, truthDareLore, truthDareSummary, truthDareTwist,
  truthDareTwists, truthLocked, turnsEach,
} from "../src/truth-dare.mjs";
import { factsForGame, materialFacts, materialSize, maxMaterial, mostMaterialFacts, needsReading, noteFacts, planLore, shareFacts } from "../src/lore.mjs";

test("each built-in sample is complete and has the intended number of rounds", () => {
  for (const [format, count] of [["board", 25], ["quiz", 10], ["connection", 8]]) {
    assert.equal(canPlay(format, samples[format]), true);
    assert.equal(formatItems(format, samples[format]).length, count);
  }
});

test("all three formats play through to results with their own point values", () => {
  for (const [format, last, expected] of [["board", 24, 500], ["quiz", 9, 100], ["connection", 7, 300]]) {
    let session = createSession(format, samples[format], ["Team A", "Team B"]);
    for (let index = 0; index <= last; index++) {
      session = hostAction(session, { type: "open", index });
      session = hostAction(session, { type: "reveal" });
      session = hostAction(session, index === last ? { type: "award", team: 0 } : { type: "skip" });
    }
    assert.equal(session.completed.length, last + 1);
    assert.deepEqual(winners(session).map((team) => [team.name, team.score]), [["Team A", expected]]);
  }
});

test("a connection scores less after extra clues and undo reopens the round", () => {
  let session = createSession("connection", samples.connection, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 0 });
  assert.equal(session.current.clues, 1);
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);
  session = hostAction(session, { type: "clue" });
  session = hostAction(session, { type: "reveal" });
  session = hostAction(session, { type: "award", team: 0 });
  assert.equal(session.teams[0].score, 200);
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);
  session = hostAction(session, { type: "undo" });
  assert.equal(session.teams[0].score, 0);
  assert.deepEqual(session.completed, []);
  assert.equal(session.current.clues, 2);
  assert.equal(winners(session).length, 2);
});

test("a quiz goes straight on to the next question, and its score can be taken back until that one is touched", () => {
  let session = createSession("quiz", samples.quiz, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 0 });
  assert.equal(canUndo(session), false);
  session = hostAction(session, { type: "reveal" });
  session = hostAction(session, { type: "award", team: 1, next: true });
  assert.deepEqual(session.current, { index: 1, revealed: false, clues: 1 });
  assert.deepEqual(session.completed, [0]);
  assert.equal(session.teams[1].score, 100);
  assert.equal(canUndo(session), true);
  // Undo puts the first question back with its answer showing.
  const undone = hostAction(session, { type: "undo" });
  assert.deepEqual(undone.current, { index: 0, revealed: true, clues: 1 });
  assert.equal(undone.teams[1].score, 0);
  assert.deepEqual(undone.completed, []);
  assert.equal(canUndo(undone), false);
  // Once the next question is answered, the earlier score stands.
  session = hostAction(session, { type: "reveal" });
  assert.equal(canUndo(session), false);
  assert.equal(hostAction(session, { type: "undo" }), session);
  // A skipped question moves on as well, and the last one ends the game instead of opening another.
  session = hostAction(session, { type: "skip", next: true });
  assert.equal(session.current.index, 2);
  for (let index = 2; index < 10; index++) {
    session = hostAction(session, { type: "reveal" });
    session = hostAction(session, { type: "award", team: 0, next: true });
  }
  assert.equal(session.current, null);
  assert.equal(isOver(session), true);
  assert.equal(session.teams[0].score, 800);
  assert.equal(hostAction(session, { type: "undo" }).current.index, 9);
});

test("a connection round with a second clue showing keeps the score before it, and a board never opens a tile by itself", () => {
  let session = createSession("connection", samples.connection, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 0 });
  session = hostAction(session, { type: "reveal" });
  session = hostAction(session, { type: "award", team: 0, next: true });
  assert.equal(session.current.index, 1);
  assert.equal(canUndo(session), true);
  session = hostAction(session, { type: "clue" });
  assert.equal(canUndo(session), false);

  let board = createSession("board", samples.board, ["Team A", "Team B"]);
  board = hostAction(board, { type: "open", index: 0 });
  board = hostAction(board, { type: "reveal" });
  board = hostAction(board, { type: "award", team: 0, next: true });
  assert.equal(board.current, null);
  assert.equal(canUndo(board), true);
});

test("every team that got a quiz question right is given its points", () => {
  let session = createSession("quiz", samples.quiz, ["Team A", "Team B", "Team C"]);
  session = hostAction(session, { type: "open", index: 0 });
  // Nobody can be ticked before the answer is shown, and nothing is scored then either.
  assert.equal(hostAction(session, { type: "mark", index: 0, team: 0 }), session);
  assert.equal(hostAction(session, { type: "tally", next: true }), session);
  session = hostAction(session, { type: "reveal" });
  assert.deepEqual(rightTeams(session), []);
  session = hostAction(session, { type: "mark", index: 0, team: 2 });
  session = hostAction(session, { type: "mark", index: 0, team: 0 });
  assert.deepEqual(rightTeams(session), [0, 2]);
  // A second tick takes the first one back; a team that does not exist or another question's tick is ignored.
  assert.deepEqual(rightTeams(hostAction(session, { type: "mark", index: 0, team: 2 })), [0]);
  for (const action of [{ index: 0, team: 3 }, { index: 0, team: "1" }, { index: 0, team: -1 }, { index: 1, team: 1 }, { index: 0 }]) {
    assert.equal(hostAction(session, { type: "mark", ...action }), session);
  }
  assert.deepEqual(session.teams.map(({ score }) => score), [0, 0, 0], "a tick alone gives no points");

  session = hostAction(session, { type: "tally", next: true });
  assert.deepEqual(session.teams.map(({ score }) => score), [100, 0, 100]);
  assert.deepEqual(session.completed, [0]);
  assert.deepEqual(session.current, { index: 1, revealed: false, clues: 1 }, "the next question starts without ticks");
  assert.equal(canUndo(session), true);
  // Undo puts the question back with its answer and its ticks, and takes the points off every team.
  const undone = hostAction(session, { type: "undo" });
  assert.deepEqual(undone.teams.map(({ score }) => score), [0, 0, 0]);
  assert.deepEqual(undone.current, { index: 0, revealed: true, clues: 1, right: [0, 2] });
  assert.deepEqual(undone.completed, []);

  // With no team ticked the question closes without points.
  session = hostAction(session, { type: "reveal" });
  session = hostAction(session, { type: "tally", next: true });
  assert.deepEqual(session.teams.map(({ score }) => score), [100, 0, 100]);
  assert.equal(session.current.index, 2);
  // Every team can be right at once, and the last question ends the game: here in a tie.
  for (let index = 2; index < 10; index++) {
    session = hostAction(session, { type: "reveal" });
    if (index === 2) session = hostAction(session, { type: "mark", index, team: 1 });
    session = hostAction(session, { type: "tally", next: true });
  }
  assert.equal(session.current, null);
  assert.equal(isOver(session), true);
  assert.deepEqual(session.teams.map(({ score }) => score), [100, 100, 100]);
  assert.equal(winners(session).length, 3);
  assert.equal(hostAction(session, { type: "undo" }).current.index, 9);
});

test("a connection round gives every team that had it the points of the clues shown, and a board keeps its one winner", () => {
  let session = createSession("connection", samples.connection, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 0 });
  session = hostAction(session, { type: "clue" });
  session = hostAction(session, { type: "reveal" });
  session = hostAction(session, { type: "mark", index: 0, team: 0 });
  session = hostAction(session, { type: "mark", index: 0, team: 1 });
  session = hostAction(session, { type: "tally", next: true });
  assert.deepEqual(session.teams.map(({ score }) => score), [200, 200]);
  assert.equal(session.current.index, 1);

  // A Jeopardy clue is answered by the player whose turn it is, so it has no ticks.
  let board = createSession("board", samples.board, ["Team A", "Team B"]);
  board = hostAction(board, { type: "open", index: 0 });
  board = hostAction(board, { type: "reveal" });
  assert.equal(hostAction(board, { type: "mark", index: 0, team: 1 }), board);
  assert.equal(hostAction(board, { type: "tally", next: true }), board);
});

test("a used board tile stays closed and opening a fresh tile clears the undo option", () => {
  let session = createSession("board", samples.board, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 5 });
  session = hostAction(session, { type: "skip" });
  assert.equal(hostAction(session, { type: "open", index: 5 }), session);
  session = hostAction(session, { type: "open", index: 4 });
  assert.equal(hostAction(session, { type: "undo" }), session);
});

test("Jeopardy is played in turns: the player whose turn it is answers, and the turn goes on after every tile", () => {
  let session = createSession("board", samples.board, ["A", "B", "C"]);
  assert.equal(pickingTeam(session), 0);
  session = hostAction(session, { type: "open", index: 2 });
  assert.deepEqual(session.current, { index: 2, revealed: false, clues: 1 });
  assert.equal(answeringTeam(session), 0);
  // There are no buzzers any more.
  for (const type of ["buzz", "reset-buzzers"]) assert.equal(hostAction(session, { type, index: 2, team: 1 }), session);
  // A tile can only be awarded after the reveal. Only the picker can be penalized for a miss.
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);
  assert.equal(hostAction(session, { type: "miss", index: 2, team: 0 }), session);
  session = JSON.parse(JSON.stringify(hostAction(session, { type: "reveal" })));
  for (const team of [1, 2, -1, 3, 0.5, "0"]) {
    if (![1, 2].includes(team)) assert.equal(hostAction(session, { type: "award", team }), session, `award ${team}`);
    assert.equal(hostAction(session, { type: "miss", index: 2, team }), session, `miss ${team}`);
  }
  assert.equal(hostAction(session, { type: "miss", index: 1, team: 0 }), session);
  session = hostAction(session, { type: "award", team: 0 });
  assert.deepEqual(session.teams.map(({ score }) => score), [300, 0, 0]);
  assert.equal(tileClaim(session, 2), 0);
  assert.equal(pickingTeam(session), 1);
  // Undo puts the clue back on the table, with the same player to answer it.
  const undone = hostAction(session, { type: "undo" });
  assert.equal(pickingTeam(undone), 0);
  assert.equal(answeringTeam(undone), 0);
  assert.deepEqual(undone.teams.map(({ score }) => score), [0, 0, 0]);
  // A wrong answer scores nothing and nobody takes the tile; the others get no second go, and the turn goes on.
  session = [{ type: "open", index: 0 }, { type: "reveal" }, { type: "miss", index: 0, team: 1 }].reduce(hostAction, session);
  assert.deepEqual(session.teams.map(({ score }) => score), [300, 0, 0]);
  assert.equal(session.current, null);
  assert.equal(tileClaim(session, 0), null);
  assert.equal(pickingTeam(session), 2);
  // A skipped tile passes the turn too, and after the last player the first one picks again.
  session = [{ type: "open", index: 1 }, { type: "skip" }].reduce(hostAction, session);
  assert.equal(pickingTeam(session), 0);
});

test("a round saved while Jeopardy had buzzers plays on in turns", () => {
  const board = createSession("board", samples.board, ["A", "B"]);
  let session = { ...board, picker: 1, current: { index: 4, revealed: false, clues: 1, buzzedTeam: 0, missedTeams: [1] } };
  session = hostAction(session, { type: "reveal" });
  // The player whose turn it is answers, whoever had buzzed.
  assert.equal(answeringTeam(session), 1);
  assert.equal(tileClaim(hostAction(session, { type: "award", team: 0 }), 4), 0);
  session = hostAction(session, { type: "award", team: 1 });
  assert.deepEqual(session.teams.map(({ score }) => score), [0, 500]);
  // A save from before the picker was kept starts with the first player.
  const older = { ...board, current: { index: 0, revealed: true, clues: 1 } };
  assert.equal(hostAction(older, { type: "award", team: 0 }).teams[0].score, 100);
  const quiz = hostAction(createSession("quiz", samples.quiz, ["A", "B"]), { type: "open", index: 0 });
  for (const type of ["buzz", "miss", "reset-buzzers"]) assert.equal(hostAction(quiz, { type, index: 0, team: 0 }), quiz);
});

test("replacement preserves an edited title, category, and all other questions", () => {
  const game = structuredClone(samples.board);
  game.title = "My movie night";
  game.categories[0].name = "Our favorites";
  game.categories[0].items[0].question = "An edited question?";
  const updated = replaceItem("board", game, 1, { question: "Replacement?", answer: "Yes" });
  assert.equal(updated.title, "My movie night");
  assert.equal(updated.categories[0].name, "Our favorites");
  assert.equal(updated.categories[0].items[0].question, "An edited question?");
  assert.equal(updated.categories[0].items[1].question, "Replacement?");
  assert.notEqual(game.categories[0].items[1].question, "Replacement?");
});

test("an answer used twice in a game is found, give or take an article, an accent or a longer name", () => {
  const board = structuredClone(samples.board);
  assert.deepEqual(repeatedItems("board", board), []);
  board.categories[1].items[2].answer = "Mount Everest";
  board.categories[3].items[0].answer = "everest";
  board.categories[3].items[3].answer = "Zürich";
  board.categories[4].items[1].answer = "Zurich";
  board.final.answer = "Jaws!";
  // Items are counted by category and then by value, and the final clue last; the later one is the repeat.
  assert.deepEqual(repeatedItems("board", board), [{ index: 15, of: 7 }, { index: 21, of: 18 }, { index: 25, of: 2 }]);
  const quiz = structuredClone(samples.quiz);
  quiz.items[5].options[quiz.items[5].correct] = `The ${quiz.items[0].options[quiz.items[0].correct]}`;
  assert.deepEqual(repeatedItems("quiz", quiz), [{ index: 5, of: 0 }]);
  // A word that only opens a longer one is another answer, and a blank answer is no answer yet.
  const apart = structuredClone(samples.board);
  apart.categories[0].items[0].answer = "Niger";
  apart.categories[1].items[0].answer = "Nigeria";
  apart.categories[2].items[0].answer = "";
  apart.categories[3].items[0].answer = " ";
  assert.deepEqual(repeatedItems("board", apart), []);
  assert.deepEqual(repeatedItems("never", samples.never), []);
});

test("blank questions and ambiguous quiz choices block play", () => {
  const updated = replaceItem("quiz", samples.quiz, 0, {
    question: "Which one?",
    options: ["One", "Two", "ONE", "Four"],
    correct: 0,
  });
  assert.equal(canPlay("quiz", updated), false);
  const connection = replaceItem("connection", samples.connection, 0, { clues: ["", "B", "C"], answer: "Link" });
  assert.equal(canPlay("connection", connection), false);
});

test("every player is a team of their own: one name, one score and one turn", () => {
  assert.equal(minTeams, 2);
  assert.equal(maxTeams, 9);
  const names = Array.from({ length: maxTeams }, (_, index) => `Player ${index + 1}`);
  const session = createSession("board", samples.board, names, { betTile: 7 });
  assert.deepEqual(session.teams.map(({ name, score }) => [name, score]), names.map((name) => [name, 0]));
  // A game keeps no count of players beside its teams, so the two can never differ.
  assert.equal("playerCount" in session, false);

  // The turn goes round all nine, each answering the tile they picked, and then the first picks again.
  let round = session;
  for (let team = 0; team < maxTeams; team++) {
    assert.equal(pickingTeam(round), team);
    round = [{ type: "open", index: 10 + team }, { type: "reveal" }, { type: "award", team }].reduce(hostAction, round);
    assert.equal(tileClaim(round, 10 + team), team);
  }
  assert.equal(pickingTeam(round), 0);

  // The Final round takes a bet from each of the nine.
  const scores = [100, 200, 300, 400, 500, 600, 700, 800, 900];
  let final = hostAction({ ...session, teams: session.teams.map((team, index) => ({ ...team, score: scores[index] })) },
    { type: "open", index: finalIndex("board", samples.board), now: 0 });
  final = hostAction(hostAction(final, { type: "reveal" }), {
    type: "settle", results: scores.map((score, index) => ({ bet: score, right: index % 2 === 0 })),
  });
  assert.deepEqual(final.teams.map(({ score }) => score), [200, 0, 600, 0, 1000, 0, 1400, 0, 1800]);
  assert.equal(isOver(final), true);
  assert.deepEqual(winners(final).map(({ name }) => name), ["Player 9"]);

  // In a quiz all nine can be right at once.
  let quiz = hostAction(createSession("quiz", samples.quiz, names), { type: "open", index: 0 });
  quiz = hostAction(quiz, { type: "reveal" });
  for (const team of [8, 0, 4]) quiz = hostAction(quiz, { type: "mark", index: 0, team });
  assert.deepEqual(rightTeams(quiz), [0, 4, 8]);
  assert.deepEqual(hostAction(quiz, { type: "tally" }).teams.map(({ score }) => score), [100, 0, 0, 0, 100, 0, 0, 0, 100]);
});

test("surprises create varied and complete games for each format", () => {
  for (const format of ["board", "quiz", "connection"]) {
    const first = surpriseGame(format, () => 0);
    const second = surpriseGame(format, () => 0.99);
    assert.equal(canPlay(format, first), true);
    assert.equal(canPlay(format, second), true);
    assert.notDeepEqual(first, second);
    assert.notDeepEqual(first, samples[format]);
    const key = format === "connection" ? "answer" : "question";
    const entries = formatItems(format, first);
    assert.equal(new Set(entries.map((item) => item[key])).size, entries.length);
  }
});

test("reshuffling quiz choices keeps the correct answer", () => {
  const game = surpriseGame("quiz", () => 0.99);
  for (const original of samples.quiz.items) {
    const question = game.items.find((item) => item.question === original.question);
    assert.equal(question.options[question.correct], original.options[original.correct]);
  }
  const shuffled = surpriseGame("quiz", () => 0);
  const hatTrick = shuffled.items.find((item) => item.question.includes("hat-trick"));
  assert.equal(hatTrick.options[hatTrick.correct], "Cricket");
  assert.equal(hatTrick.correct, 0);
});

test("a surprise does not suggest the same topic as the current draft", () => {
  const first = surpriseTopic("", () => 0);
  assert.ok(first.length > 0);
  assert.notEqual(surpriseTopic(first, () => 0), first);
});

test("the roster trims names, rejects duplicates, and supports anonymous players", () => {
  assert.deepEqual(readRoster(" Sam, Ana\nJo ", 4).names, ["Sam", "Ana", "Jo"]);
  assert.deepEqual(readRoster("ゆい、はると，さくら", 4).names, ["ゆい", "はると", "さくら"]);
  assert.deepEqual(readRoster("Ann; Bob；Cy", 4).names, ["Ann", "Bob", "Cy"]);
  assert.equal(readRoster("Sam, sam", 4).error, "duplicate");
  // "é" typed as one character and as an "e" with an accent after it is the same name.
  assert.equal(readRoster("Zo\u00e9, Zoe\u0301", 4).error, "duplicate");
  assert.deepEqual(readRoster("Zoe\u0301, Ana", 4).names, ["Zo\u00e9", "Ana"]);
  assert.equal(readRoster("Sam", 4).error, "few");
  assert.deepEqual(readRoster("", 2, (number) => `Spiller ${number}`).names, ["Spiller 1", "Spiller 2"]);
  assert.deepEqual(readRoster("", 2).names, ["Player 1", "Player 2"]);
});

test("both drinking-game formats have complete samples and varied surprise decks", () => {
  for (const format of ["likely", "never"]) {
    assert.equal(canPlay(format, samples[format]), true);
    const first = surpriseGame(format, () => 0);
    const second = surpriseGame(format, () => 0.99);
    assert.equal(canPlay(format, first), true);
    assert.equal(canPlay(format, second), true);
    assert.notDeepEqual(first.items, second.items);
    assert.equal(canPlay(format, { ...first, items: first.items.map(() => first.items[0]) }), false);
  }
});

test("every friend is on every Most Likely To card, a stranger is refused, and the vote clears on the next card", () => {
  let session = createPartySession("likely", samples.likely, ["Sam", "Ana", "Jo"]);
  // The whole table is the vote, the reader too, in the order the names were entered.
  assert.deepEqual(partyTurn(session), { index: 0, reader: "Sam", nominees: ["Sam", "Ana", "Jo"] });
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Sam" }).pick, "Sam");
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Nobody" }), session);
  session = partyAction(session, { type: "pick", index: 0, name: "Ana" });
  assert.equal(session.pick, "Ana");
  // A second tap on the same friend takes the pick back, and another friend replaces it.
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Ana" }).pick, null);
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Jo" }).pick, "Jo");
  session = partyAction(session, { type: "next", index: 0 });
  assert.equal(session.pick, null);
  assert.deepEqual(partyTurn(session), { index: 1, reader: "Ana", nominees: ["Sam", "Ana", "Jo"] });
  assert.equal(partyAction(session, { type: "next", index: 0 }), session);
  assert.equal(partyTurn(partyAction(session, { type: "back" })).reader, "Sam");
});

test("Never Have I Ever rotates readers and finishes after the last card", () => {
  let session = createPartySession("never", samples.never, ["Ana", "Jo"]);
  assert.deepEqual(partyTurn(session), { index: 0, reader: "Ana", nominees: [] });
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Jo" }), session, "there is no vote in this game");
  for (let index = 0; index < samples.never.items.length; index++) {
    assert.equal(partyTurn(session).reader, index % 2 ? "Jo" : "Ana");
    session = partyAction(session, { type: "next", index });
  }
  assert.equal(partyTurn(session), null);
  assert.equal(partyAction(session, { type: "next", index: 12 }), session);
});

test("a Most Likely To card offers all of the largest table, on every card of the deck", () => {
  const { names } = readRoster("", 24);
  let session = createPartySession("likely", samples.likely, names);
  for (let index = 0; index < samples.likely.items.length; index++) {
    assert.deepEqual(partyTurn(session).nominees, names);
    session = partyAction(session, { type: "next", index });
  }
  // The list on the card is its own: changing it never changes who plays.
  session = createPartySession("likely", samples.likely, ["Sam", "Ana"]);
  partyTurn(session).nominees.push("Stranger");
  assert.deepEqual(session.players, ["Sam", "Ana"]);
});

test("Truth or Dare randomizes the group, gives everyone a turn, and avoids back-to-back repeats", () => {
  const players = ["Alex", "Sam", "Priya"];
  const session = createTruthDareSession(players, {}, () => 0);
  assert.notDeepEqual(session.turnOrder.slice(0, 3), players);
  assert.equal(session.turnOrder.length, 12);
  for (let index = 0; index < session.turnOrder.length; index += 3) {
    assert.deepEqual(new Set(session.turnOrder.slice(index, index + 3)), new Set(players));
  }
  assert.equal(session.turnOrder.some((name, index) => name === session.turnOrder[index - 1]), false);
  const large = readRoster("", 24).names;
  assert.equal(new Set(createTruthDareSession(large, {}, () => 0).turnOrder).size, 24);
});

test("the setup page's count of turns per friend is what a game then gives them", () => {
  assert.deepEqual(turnsEach(12, 4), { low: 3, high: 3, without: 0 });
  assert.deepEqual(turnsEach(12, 5), { low: 2, high: 3, without: 0 });
  assert.deepEqual(turnsEach(3, 5), { low: 0, high: 1, without: 2 });
  for (const friends of [2, 3, 5, 8, 12, 24]) {
    const players = readRoster("", friends).names;
    for (const rounds of [1, 2, 5, 12, 13, 24]) {
      const session = createTruthDareSession(players, { rounds });
      const turns = players.map((name) => session.turnOrder.filter((player) => player === name).length);
      assert.deepEqual(turnsEach(rounds, friends), {
        low: Math.min(...turns), high: Math.max(...turns), without: turns.filter((count) => count === 0).length,
      }, `${friends} friends, ${rounds} rounds`);
    }
  }
});

test("Truth or Dare rejects a roster that cannot fill valid turns", () => {
  assert.throws(() => createTruthDareSession(["Solo"]), RangeError);
});

test("Truth or Dare ends after the chosen number of rounds and keeps it for a rematch", () => {
  const players = ["Alex", "Sam", "Priya"];
  let session = createTruthDareSession(players, { rounds: 2 }, () => 0);
  assert.equal(session.turnOrder.length, 2);
  assert.equal(new Set(session.turnOrder).size, 2);
  for (let index = 0; index < 2; index++) {
    session = truthDareAction(session, { type: "next", index });
  }
  assert.equal(truthDareTurn(session), null);
  assert.equal(createTruthDareSession(players, JSON.parse(JSON.stringify(session))).turnOrder.length, 2);
});

test("Truth or Dare limits round counts to the available prompts", () => {
  const players = ["Alex", "Sam"];
  for (const rounds of [0, 25, 2.5, "4"]) {
    assert.throws(() => createTruthDareSession(players, { rounds }), RangeError);
  }
  assert.equal(createTruthDareSession(players, { rounds: 1 }).turnOrder.length, 1);
  assert.equal(createTruthDareSession(players, { rounds: 24 }).turnOrder.length, 24);
});

test("Truth or Dare Surprise me can choose either prompt type", () => {
  assert.equal(randomTruthDareChoice(() => 0.49), "truth");
  assert.equal(randomTruthDareChoice(() => 0.5), "dare");
});

test("Truth or Dare remembers the revealed card and ignores prompts for a passed turn", () => {
  let session = createTruthDareSession(["Alex", "Sam"], { difficulty: "hard", notes: "Our snack bag", sample: true }, () => 0);
  const reveal = { type: "reveal", index: 0, choice: "truth", prompt: "What snack deserves its own TV show?", source: "sample" };
  session = truthDareAction(session, reveal);
  assert.equal(JSON.parse(JSON.stringify(session)).card.prompt, reveal.prompt);
  assert.equal(session.difficulty, "hard");
  assert.equal(session.notes, "Our snack bag");
  session = truthDareAction(session, { type: "next", index: 0 });
  assert.equal(truthDareAction(session, reveal), session);
  assert.equal(session.completed[0].choice, "truth");
  assert.equal(session.card, null);
  assert.equal(truthDareTurn(session).index, 1);
});

test("the built-in prompts stay distinct through a full game of either choice", () => {
  for (const choice of ["truth", "dare"]) {
    const prompts = [];
    for (let index = 0; index < 24; index++) {
      prompts.push(fallbackTruthDarePrompt(choice, prompts, () => 0));
    }
    assert.equal(new Set(prompts).size, 24);
    assert.ok(prompts.every(Boolean));
  }
});

test("reroll replaces a saved Truth or Dare prompt for the same player and choice", () => {
  const session = {
    ...createTruthDareSession(["Alex", "Sam"], { rounds: 2 }, () => 0),
    card: { choice: "truth", prompt: "What song belongs on your group playlist?", source: "sample" },
  };
  const reroll = {
    type: "reveal", index: 0, choice: "truth", previousPrompt: session.card.prompt,
    prompt: "What song would you play on repeat?", source: "live",
  };
  assert.equal(truthDareAction(session, { ...reroll, choice: "dare" }), session);
  assert.equal(truthDareAction(session, { ...reroll, prompt: session.card.prompt }), session);
  const updated = JSON.parse(JSON.stringify(truthDareAction(session, reroll)));
  assert.equal(updated.card.prompt, reroll.prompt);
  assert.equal(updated.card.choice, "truth");
  assert.deepEqual(truthDareTurn(updated), truthDareTurn(session));
  assert.deepEqual(updated.completed, []);
  assert.equal(truthDareAction(updated, { ...reroll, prompt: "What song do you know by heart?" }), updated);
  assert.equal(truthDareAction(updated, { ...reroll, previousPrompt: updated.card.prompt, prompt: session.card.prompt }), updated);
});

test("sample rerolls still offer a different prompt after exhausting the original deck", () => {
  let session = createTruthDareSession(["Alex", "Sam"], { rounds: 1, sample: true });
  const shown = [];
  for (let i = 0; i < 30; i++) {
    const prompt = fallbackTruthDarePrompt("dare", usedTruthDarePrompts(session), () => 0);
    assert.ok(prompt);
    assert.notEqual(prompt, session.card?.prompt);
    session = truthDareAction(session, { type: "reveal", index: 0, choice: "dare", prompt, previousPrompt: session.card?.prompt, source: "sample" });
    assert.equal(session.card.prompt, prompt);
    shown.push(prompt);
  }
  assert.equal(new Set(shown.slice(0, 24)).size, 24);
});

test("a friend picked by the shuffle is remembered without advancing the round", () => {
  const session = createTruthDareSession(["Alex", "Sam", "Priya"], { rounds: 3 });
  const picked = truthDareAction(session, { type: "pick", index: 0 });
  assert.equal(picked.pickedTurn, 0);
  assert.deepEqual(truthDareTurn(picked), truthDareTurn(session));
  assert.deepEqual(picked.completed, []);
  assert.equal(JSON.parse(JSON.stringify(picked)).pickedTurn, 0);
  assert.equal(truthDareAction(picked, { type: "pick", index: 0 }), picked);
  const next = truthDareAction(picked, { type: "next", index: 0 });
  assert.equal(next.pickedTurn, null);
  assert.equal(truthDareAction(next, { type: "pick", index: 0 }), next);
});

test("the shuffle only lands on friends still waiting in the current cycle", () => {
  const players = ["Alex", "Sam", "Priya", "Jo"];
  let session = createTruthDareSession(players, { rounds: 12 }, () => 0);
  for (let index = 0; index < 12; index++) {
    const candidates = truthDareCandidates(session);
    const alreadyPlayed = session.turnOrder.slice(index - index % 4, index);
    assert.deepEqual(candidates, players.filter((name) => !alreadyPlayed.includes(name)));
    assert.ok(candidates.includes(truthDareTurn(session).player));
    session = truthDareAction(session, { type: "next", index });
  }
});

test("the host's own material is read as facts: a line each, a pasted paragraph a sentence at a time", () => {
  assert.deepEqual(materialFacts("Our friends:\n- Maja missed her flight\n* Jonas ran four marathons\n\n3. Sofie fears geese"),
    ["Maja missed her flight", "Jonas ran four marathons", "Sofie fears geese"]);
  // A long line is a paragraph: its sentences are facts of their own, and "Dr." does not end one.
  const paragraph = "Maja missed her flight to Lisbon because she was queueing for a cinnamon bun. Dr. Bo drove the rental van into a ditch on the way to the festival. Sofie has been terrified of geese since one chased her at the lake.";
  assert.deepEqual(materialFacts(`Jonas ran four marathons\n${paragraph}`), ["Jonas ran four marathons",
    "Maja missed her flight to Lisbon because she was queueing for a cinnamon bun.",
    "Dr. Bo drove the rental van into a ditch on the way to the festival.",
    "Sofie has been terrified of geese since one chased her at the lake."]);
  assert.deepEqual(materialFacts("Maja missed her flight. Jonas ran four marathons."), ["Maja missed her flight.", "Jonas ran four marathons."]);
  assert.deepEqual(materialFacts("マヤは飛行機に乗り遅れた。ヨナスはマラソンを4回走った。"), ["マヤは飛行機に乗り遅れた。", "ヨナスはマラソンを4回走った。"]);
  assert.deepEqual(materialFacts("   \n"), []);
  assert.deepEqual(materialFacts(undefined), []);
  // More lines than a game can use are cut off, and the limits are the ones the builder shows.
  assert.equal(materialFacts(Array.from({ length: 90 }, (_, index) => `Fact number ${index + 1}`).join("\n")).length, mostMaterialFacts);
  assert.deepEqual([maxMaterial, factsForGame.board, factsForGame.quiz], [5000, 26, 10]);
});

test("the host's own material is free text: nothing about its form is asked, and doubtful full stops end nothing", () => {
  // Typed as it comes: lower case, no line breaks.
  assert.deepEqual(materialFacts("ok so maja missed her flight lol. jonas has run 4 marathons, best time 3:41! we always go to skagen in july"),
    ["ok so maja missed her flight lol.", "jonas has run 4 marathons, best time 3:41!", "we always go to skagen in july"]);
  // Two sentences on one line are two facts, also on a line of a list.
  assert.deepEqual(materialFacts("- Maja missed her flight. She blames the bun.\n- Jonas ran four marathons"),
    ["Maja missed her flight.", "She blames the bun.", "Jonas ran four marathons"]);
  // A day of the month, an abbreviation, an initial, dots that trail off and a quote the sentence goes on after end nothing.
  assert.deepEqual(materialFacts("Vi blev gift den 3. juli 2021 i Skagen. Inger er f.eks. vild med kl. 8-nyhederne... og bager ca. 20 boller hver søndag!"),
    ["Vi blev gift den 3. juli 2021 i Skagen.", "Inger er f.eks. vild med kl. 8-nyhederne... og bager ca. 20 boller hver søndag!"]);
  assert.deepEqual(materialFacts("Wir haben am 3. Juli geheiratet. J. K. Rowling hat z.B. Harry Potter geschrieben."),
    ["Wir haben am 3. Juli geheiratet.", "J. K. Rowling hat z.B. Harry Potter geschrieben."]);
  assert.deepEqual(materialFacts('Anna said: "I\'m fine!" and fell asleep. Peter always says "never again." Then he does it again.'),
    ['Anna said: "I\'m fine!" and fell asleep.', 'Peter always says "never again."', "Then he does it again."]);
  // A single word says nothing to ask about; a few signs of Japanese do.
  assert.deepEqual(materialFacts("Ok.\nHaha!\nSkagen\nSkagen 2019"), ["Skagen 2019"]);
  assert.deepEqual(materialFacts("ガチョウが怖い。"), ["ガチョウが怖い。"]);

  // The bar under the box goes by how much there is to ask about: a long passage counts for the things it tells.
  assert.equal(materialSize(""), 0);
  assert.equal(materialSize("Maja missed her flight.\nJonas ran four marathons."), 2);
  const runOn = "peter always burns the sausages, anna is afraid of pigeons, we met in 2012 at uni, jonas ran 4 marathons, sofie hates geese since lake garda, emil proposed to ida on preikestolen, we rent the same house in skagen every july";
  assert.equal(materialFacts(runOn).length, 1);
  assert.equal(materialSize(runOn), 2);
  // Such a passage is read by the AI before a game is written; facts written one by one are not.
  assert.equal(needsReading(materialFacts(runOn)), true);
  assert.equal(needsReading(materialFacts("Maja missed her flight to Lisbon because she was queueing for a cinnamon bun.\nJonas ran four marathons.")), false);
  assert.equal(needsReading(materialFacts("マヤはシナモンロールの列に並んでいて飛行機に乗り遅れたし、ヨナスはマラソンを4回完走して今でも1回目の話をするし、毎年7月はスケーエンの同じ家を借りている")), true);
  assert.equal(needsReading([]), false);
});

test("the notes are read as separate facts: a line each, or a sentence each in one paragraph", () => {
  assert.deepEqual(noteFacts("- Anna is scared of pigeons\n- Mads got lost in IKEA\n\n"), ["Anna is scared of pigeons", "Mads got lost in IKEA"]);
  assert.deepEqual(noteFacts("Anna er bange for duer. Mads farede vild i IKEA i 3 timer!"),
    ["Anna er bange for duer.", "Mads farede vild i IKEA i 3 timer!"]);
  assert.deepEqual(noteFacts("Wir waren z.B. in Rom. Dr. Weber kam mit."), ["Wir waren z.B. in Rom.", "Dr. Weber kam mit."]);
  assert.deepEqual(noteFacts("アンナは鳩が怖い。マッズはイケアで迷子になった。"), ["アンナは鳩が怖い。", "マッズはイケアで迷子になった。"]);
  assert.deepEqual(noteFacts("  "), []);
  assert.deepEqual(noteFacts(undefined), []);
  assert.equal(noteFacts(Array.from({ length: 40 }, (_, index) => `Fact ${index}`).join("\n")).length, 24);
});

test("every fact goes to one part of a game, so no two parts build on the same fact", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const shares = shareFacts("One fact\nTwo facts\nThree facts", 5, sequence(seed));
    assert.equal(shares.length, 5);
    assert.deepEqual(shares.flatMap((share) => share ? share.split("\n") : []).sort(), ["One fact", "Three facts", "Two facts"]);
    assert.equal(shares.filter(Boolean).length, 3);
  }
  assert.deepEqual(shareFacts("", 2), ["", ""]);
});

test("Truth or Dare builds about one turn in four on a fact, never two in a row, and each fact once", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const random = sequence(seed);
    // The two facts the host gave are used once each, far apart, and never on the first turn.
    const two = planLore("Anna is scared of pigeons\nMads got lost in IKEA", 12, [], random);
    const used = two.flatMap((fact, index) => fact ? [index] : []);
    assert.equal(used.length, 2);
    assert.ok(two[0] === null && used[1] - used[0] >= 2);
    assert.deepEqual(two.filter(Boolean).sort(), ["Anna is scared of pigeons", "Mads got lost in IKEA"]);
    // Many facts are still used on only about a quarter of the turns, and skipped turns get none.
    const many = planLore(Array.from({ length: 12 }, (_, index) => `Fact ${index}`).join("\n"), 12, [3, 4], random);
    assert.equal(many.filter(Boolean).length, 3);
    assert.equal(new Set(many.filter(Boolean)).size, 3);
    assert.ok(many[3] === null && many[4] === null);
    assert.ok(many.every((fact, index) => !fact || !many[index + 1]));
  }
  assert.deepEqual(planLore("", 12), Array(12).fill(null));
});

test("Truth or Dare sends a turn's own fact only, and a sample or an earlier save stays sparing", () => {
  const session = createTruthDareSession(["Alex", "Sam", "Priya"], { notes: "Alex sings in the shower.\nSam hates cilantro." }, sequence(3));
  const facts = session.turnOrder.map((_, index) => truthDareLore(session, index));
  assert.equal(facts.filter(Boolean).length, 2);
  assert.equal(facts[0], "");
  assert.ok(session.lore.every((fact, index) => !fact || session.twists[index] !== "hotseat"));
  assert.ok(createTruthDareSession(["Alex", "Sam"], { notes: "Alex sings.", sample: true }).lore.every((fact) => fact === null));
  // A game saved before the plan existed uses its notes on every fourth turn, a fact at a time.
  const { lore, ...early } = session;
  const earlier = early.turnOrder.map((_, index) => truthDareLore(early, index));
  assert.deepEqual(earlier.flatMap((fact, index) => fact ? [index] : []), [2, 6, 10]);
  assert.deepEqual(earlier.filter(Boolean), ["Alex sings in the shower.", "Sam hates cilantro.", "Alex sings in the shower."]);
});

test("Truth or Dare plans its twists: about one turn in four, never early, never in a row, all of them before any repeats", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const steps = planTruthDareTwists(12, sequence(seed));
    const places = steps.flatMap((twist, index) => twist ? [index] : []);
    assert.equal(places.length, 3);
    assert.ok(places.every((index, order) => index >= 2 && (order === 0 || index - places[order - 1] >= 2)));
    assert.equal(new Set(steps.filter(Boolean)).size, 3);
    assert.ok(steps.every((twist) => twist === null || truthDareTwists.includes(twist)));
    assert.notEqual(steps.at(-1), "pick");
    const long = planTruthDareTwists(24, sequence(seed)).filter(Boolean);
    assert.equal(long.length, 6);
    assert.deepEqual(new Set(long.slice(0, 4)), new Set(truthDareTwists));
  }
  assert.deepEqual(planTruthDareTwists(3, () => 0), [null, null, null]);
  // A game saved before the twists has none.
  const { twists, ...early } = createTruthDareSession(["Alex", "Sam"]);
  assert.equal(truthDareTwist(early, 5), null);
});

test("the friend before you asks, and the first turn is asked by someone else at the table", () => {
  const session = createTruthDareSession(["Alex", "Sam", "Priya"], { rounds: 6 }, sequence(5));
  for (let index = 0; index < 6; index++) {
    const asker = truthDareAsker(session, index);
    assert.notEqual(asker, session.turnOrder[index]);
    if (index) assert.equal(asker, session.turnOrder[index - 1]);
  }
  const single = createTruthDareSession(["Alex", "Sam"], { rounds: 1 });
  assert.notEqual(truthDareAsker(single), single.turnOrder[0]);
});

// Plays the current turn with the given choice, or passes it.
function playTurn(session, choice) {
  const { index } = truthDareTurn(session);
  if (choice) session = truthDareAction(session, { type: "reveal", index, choice, prompt: `${choice} ${index}`, source: "sample" });
  return truthDareAction(session, { type: "next", index });
}

test("after two truths in a row a friend's next turn is a dare, and the table cannot choose for them then", () => {
  let session = { ...createTruthDareSession(["Alex", "Sam"], { rounds: 6 }, () => 0), twists: Array(6).fill(null) };
  session = playTurn(playTurn(session, "truth"), "dare");
  session = playTurn(session, "truth");
  // The fourth turn is the second friend's: a dare and then... a dare is not two truths.
  assert.equal(truthLocked(session), false);
  session = playTurn(session, "truth");
  assert.equal(truthLocked(session), true, "the first friend chose truth twice");
  const { index } = truthDareTurn(session);
  assert.equal(truthDareAction(session, { type: "reveal", index, choice: "truth", prompt: "Who here?", source: "sample" }), session);
  assert.equal(truthDareAction(session, { type: "reveal", index, choice: "dare", prompt: "Sing it.", source: "sample" }).card.choice, "dare");
  assert.equal(truthDareTwist({ ...session, twists: session.twists.map((_, turn) => turn === index ? "table" : null) }), null);
  // A pass breaks the run.
  assert.equal(truthLocked(playTurn(playTurn(session, null), "truth")), false);
});

test("a hot seat turn has no card, and the next turn follows on", () => {
  let session = createTruthDareSession(["Alex", "Sam", "Priya"], { rounds: 6 }, () => 0);
  session = { ...session, twists: session.turnOrder.map((_, index) => index === 2 ? "hotseat" : null) };
  session = playTurn(playTurn(session, "truth"), "dare");
  assert.equal(truthDareTwist(session), "hotseat");
  const { index } = truthDareTurn(session);
  assert.equal(truthDareAction(session, { type: "reveal", index, choice: "dare", prompt: "Sing it.", source: "sample" }), session);
  session = truthDareAction(session, { type: "next", index });
  assert.deepEqual(session.completed[2], { choice: "hotseat" });
  assert.equal(truthDareTurn(session).index, 3);
  assert.deepEqual(usedTruthDarePrompts({ ...session, recentPrompts: undefined }), ["truth 0", "dare 1"]);
});

test("on a pick turn the player chooses who goes next, and everyone still has one turn per cycle", () => {
  const players = ["Alex", "Sam", "Priya", "Jo", "Kim"];
  for (let seed = 1; seed <= 20; seed++) {
    for (const at of [1, 2, 3, 4, 6]) {
      let session = createTruthDareSession(players, { rounds: 15 }, sequence(seed));
      session = { ...session, twists: session.turnOrder.map((_, index) => index === at ? "pick" : null) };
      for (let index = 0; index < at; index++) session = playTurn(session, "dare");
      const choices = nextCandidates(session);
      assert.equal(truthDareTwist(session), choices.length >= 2 ? "pick" : "double");
      assert.ok(!choices.includes(truthDareTurn(session).player));
      const chosen = choices.at(-1);
      const revealed = truthDareAction(session, { type: "reveal", index: at, choice: "dare", prompt: "Pick me.", source: "sample" });
      // Someone who is not waiting cannot be chosen, and without a card there is no choice to make.
      assert.deepEqual(truthDareAction(revealed, { type: "next", index: at, nextPlayer: truthDareTurn(session).player }).turnOrder, session.turnOrder);
      assert.deepEqual(truthDareAction(session, { type: "next", index: at, nextPlayer: chosen }).turnOrder, session.turnOrder);
      const after = truthDareAction(revealed, { type: "next", index: at, nextPlayer: chosen });
      assert.equal(truthDareTurn(after).player, chosen);
      for (let start = 0; start < 15; start += 5) assert.deepEqual(new Set(after.turnOrder.slice(start, start + 5)), new Set(players));
      assert.equal(after.turnOrder.some((name, index) => name === after.turnOrder[index - 1]), false);
    }
  }
});

test("a pick never gives a friend two turns in a row, whatever the table and the number of rounds", () => {
  // The last cycle may hold a single turn, which has nobody to swap places with.
  const lone = { ...createTruthDareSession(["A", "B", "C"], { rounds: 7 }, () => 0.5),
    turnOrder: ["A", "B", "C", "B", "C", "A", "C"], twists: [null, null, null, "pick", null, null, null] };
  let played = lone;
  for (let index = 0; index < 3; index++) played = playTurn(played, "dare");
  played = truthDareAction(played, { type: "reveal", index: 3, choice: "dare", prompt: "Pick me.", source: "sample" });
  assert.deepEqual(truthDareAction(played, { type: "next", index: 3, nextPlayer: "A" }).turnOrder, ["A", "B", "C", "B", "A", "C", "B"]);

  for (let friends = 2; friends <= 8; friends++) {
    const players = Array.from({ length: friends }, (_, index) => `Friend ${index + 1}`);
    for (let rounds = 2; rounds <= 24; rounds++) {
      for (let seed = 1; seed <= 12; seed++) {
        const random = sequence(seed * 31 + friends * 7 + rounds);
        let session = createTruthDareSession(players, { rounds }, random);
        // Every turn that can be a pick is one, with the friend chosen at random.
        session = { ...session, twists: session.turnOrder.map((_, index) => index > 0 ? "pick" : null) };
        while (truthDareTurn(session)) {
          const { index } = truthDareTurn(session);
          const choices = nextCandidates(session);
          session = truthDareAction(session, { type: "reveal", index, choice: "dare", prompt: `Dare ${index}.`, source: "sample" });
          session = truthDareAction(session, { type: "next", index,
            ...(truthDareTwist(session) === "pick" ? { nextPlayer: choices[Math.floor(random() * choices.length)] } : {}) });
        }
        const order = session.turnOrder;
        assert.equal(order.length, rounds);
        assert.equal(order.some((name, index) => name === order[index - 1]), false, `${friends} friends, ${rounds} rounds: ${order.join(", ")}`);
        for (let start = 0; start < rounds; start += friends) {
          const cycle = order.slice(start, start + friends);
          assert.equal(new Set(cycle).size, cycle.length, `${friends} friends, ${rounds} rounds: ${order.join(", ")}`);
        }
      }
    }
  }
});

test("the end of a game counts the truths, dares and passes, and crowns the bravest", () => {
  let session = { ...createTruthDareSession(["Alex", "Sam"], { rounds: 6 }, () => 0), twists: Array(6).fill(null) };
  const first = session.turnOrder[0];
  for (const choice of ["dare", "truth", "dare", null, "dare", "dare"]) session = playTurn(session, choice);
  assert.deepEqual(truthDareSummary(session), { truth: 1, dare: 4, hotseat: 0, pass: 1, bravest: first });
  // A hot seat is a turn of its own kind, so the counts add up to the turns played.
  let seated = { ...createTruthDareSession(["Alex", "Sam", "Priya"], { rounds: 3 }, () => 0), twists: [null, null, "hotseat"] };
  seated = playTurn(playTurn(seated, "truth"), "dare");
  seated = truthDareAction(seated, { type: "next", index: 2 });
  const { bravest, ...counts } = truthDareSummary(seated);
  assert.deepEqual(counts, { truth: 1, dare: 1, hotseat: 1, pass: 0 });
  assert.equal(Object.values(counts).reduce((sum, count) => sum + count, 0), seated.completed.length);
  let even = { ...createTruthDareSession(["Alex", "Sam"], { rounds: 4 }, () => 0), twists: Array(4).fill(null) };
  for (const choice of ["dare", "dare", "dare", "dare"]) even = playTurn(even, choice);
  assert.equal(truthDareSummary(even).bravest, null);
});

// Plays one ordinary tile: the player whose turn it is picks it, the answer is shown, and that player scores.
function win(session, index) {
  const team = pickingTeam(session);
  return [{ type: "open", index }, { type: "reveal" }, { type: "award", team }].reduce(hostAction, session);
}

test("a Jeopardy board is five by five with a final clue, and its tiles are worth 100 to 500", () => {
  const game = samples.board;
  assert.equal(itemCount("board", game), 25);
  assert.equal(finalIndex("board", game), 25);
  assert.deepEqual([0, 4, 7, 24].map((index) => roundPoints("board", { index }, game)), [100, 500, 300, 500]);
  assert.equal(replaceItem("board", game, 7, { question: "New?", answer: "Yes" }).categories[1].items[2].question, "New?");
  const final = { category: "Last one", question: "New final?", answer: "Yes" };
  assert.deepEqual(replaceItem("board", game, 25, final).final, final);
  assert.equal(canPlay("board", { ...game, final: undefined }), false);
  assert.equal(canPlay("board", { ...game, final: { ...game.final, answer: " " } }), false);
  assert.equal(canPlay("board", { ...game, categories: game.categories.map((category) => ({ ...category, items: category.items.slice(0, 4) })) }), false);
});

test("a board saved before the final round existed still plays as four by four", () => {
  assert.equal(canPlay("board", legacyBoard), true);
  assert.equal(itemCount("board", legacyBoard), 16);
  assert.equal(finalIndex("board", legacyBoard), null);
  assert.equal(pickBetTile(legacyBoard, () => 0.5), null);
  assert.equal(replaceItem("board", legacyBoard, 5, { question: "New?", answer: "Yes" }).categories[1].items[1].question, "New?");
  // As an earlier build stored it: no penalty rule and no bet tile.
  let { penalty, timers, betTile, ...session } = createSession("board", legacyBoard, ["A", "B"]);
  for (let index = 0; index < 16; index++) {
    assert.equal(isOver(session), false);
    session = win(session, index);
  }
  assert.equal(isOver(session), true);
  assert.deepEqual(session.teams.map(({ score }) => score), [1600, 2400]);
  assert.equal(hostAction(session, { type: "open", index: 16 }), session);
});

test("a wrong answer costs the clue's value only when the host turned the rule on", () => {
  const miss = (penalty) => [{ type: "open", index: 1 }, { type: "reveal" }, { type: "miss", index: 1, team: 0 }]
    .reduce(hostAction, createSession("board", samples.board, ["A", "B", "C"], { penalty }));
  assert.deepEqual(miss(false).teams.map(({ score }) => score), [0, 0, 0]);
  const session = miss(true);
  assert.deepEqual(session.teams.map(({ score }) => score), [-200, 0, 0]);
  assert.equal(tileClaim(session, 1), null);
  assert.equal(pickingTeam(session), 1);
  // Undo gives the points back and puts the clue on the table again, with the same player to answer it.
  const undone = hostAction(session, { type: "undo" });
  assert.deepEqual(undone.teams.map(({ score }) => score), [0, 0, 0]);
  assert.equal(undone.current.revealed, true);
  assert.equal(answeringTeam(undone), 0);
});

test("against the clock the player whose turn it is has time to read the clue, then ten seconds to answer", () => {
  const start = 1_700_000_000_000;
  // The clock allows for the clue being read aloud, then ten seconds.
  assert.equal(answerSeconds(""), 13);
  assert.equal(answerSeconds("x".repeat(75)), 15);
  assert.equal(answerSeconds("x".repeat(600)), 25);
  assert.equal(answerSeconds("この都市で開かれる映画祭は何でしょう"), 13);
  assert.equal(answerSeconds("あ".repeat(48)), 18, "writing without spaces is read by the character");
  assert.equal(answerSeconds(undefined), 13);

  let session = createSession("board", samples.board, ["A", "B", "C"], { timers: true, betTile: 7 });
  assert.equal(session.timers, true);
  session = hostAction(session, { type: "open", index: 1, now: start });
  const seconds = answerSeconds(samples.board.categories[0].items[1].question);
  assert.deepEqual(session.current, { index: 1, revealed: false, clues: 1, clock: { from: start, seconds } });
  assert.equal(clockOut(session.current, start + seconds * 1000 - 1), false);
  assert.equal(clockOut(session.current, start + seconds * 1000), true);
  // The clock never scores or ends anything by itself: long after it ran out the host still says right or wrong.
  session = hostAction(session, { type: "reveal", now: start + 60_000 });
  assert.equal(hostAction(session, { type: "award", team: 0 }).teams[0].score, 200);
  assert.equal(hostAction(session, { type: "miss", index: 1, team: 0 }).teams[0].score, 0);
  // The hidden bet and the Final round have no clock.
  const timed = () => createSession("board", samples.board, ["A", "B"], { timers: true, betTile: 7 });
  assert.equal("clock" in hostAction(timed(), { type: "open", index: 7, now: start }).current, false);
  assert.equal("clock" in hostAction(timed(), { type: "open", index: 25, now: start }).current, false);
  // Without the rule there is no clock.
  const untimed = hostAction(createSession("board", samples.board, ["A", "B"], { betTile: 7 }), { type: "open", index: 1, now: start });
  assert.equal(untimed.timers, false);
  assert.equal("clock" in untimed.current, false);
  // A timed game whose screen sent no time plays that clue untimed.
  assert.equal("clock" in hostAction(timed(), { type: "open", index: 1 }).current, false);
});

test("a quiz and a connection game against the clock give everyone time for every question and every clue", () => {
  const start = 1_700_000_000_000;
  // A quiz question is read with its four choices, and scoring it opens the next one with a clock of its own.
  let quiz = createSession("quiz", samples.quiz, ["A", "B"], { timers: true });
  assert.equal(quiz.timers, true);
  assert.equal("penalty" in quiz, false);
  quiz = hostAction(quiz, { type: "open", index: 0, now: start });
  const read = (item) => answerSeconds([item.question, ...item.options].join(" "));
  assert.deepEqual(quiz.current.clock, { from: start, seconds: read(samples.quiz.items[0]) });
  quiz = hostAction(quiz, { type: "reveal", now: start + 90_000 });
  quiz = hostAction(quiz, { type: "mark", index: 0, team: 1 });
  quiz = hostAction(quiz, { type: "tally", next: true, now: start + 100_000 });
  assert.deepEqual(quiz.teams.map(({ score }) => score), [0, 100], "the clock never scores anything by itself");
  assert.deepEqual(quiz.current.clock, { from: start + 100_000, seconds: read(samples.quiz.items[1]) });
  // Skipping one opens the next with its own clock too.
  quiz = hostAction(quiz, { type: "skip", next: true, now: start + 120_000 });
  assert.equal(quiz.current.index, 2);
  assert.equal(quiz.current.clock.from, start + 120_000);

  // A connection round gives time for every clue as it is shown.
  let connection = createSession("connection", samples.connection, ["A", "B"], { timers: true });
  connection = hostAction(connection, { type: "open", index: 0, now: start });
  const clues = samples.connection.items[0].clues;
  assert.deepEqual(connection.current.clock, { from: start, seconds: answerSeconds(clues[0]) });
  connection = hostAction(connection, { type: "clue", now: start + 30_000 });
  assert.deepEqual(connection.current.clock, { from: start + 30_000, seconds: answerSeconds(clues[1]) });
  assert.equal(clockOut(connection.current, start + 29_000), false, "a new clue starts a new clock");

  // Without the rule neither game has a clock, and an earlier save without the field plays untimed.
  const untimed = hostAction(createSession("quiz", samples.quiz, ["A", "B"]), { type: "open", index: 0, now: start });
  assert.equal(untimed.timers, false);
  assert.equal("clock" in untimed.current, false);
  const { timers, ...earlier } = createSession("connection", samples.connection, ["A", "B"], { timers: true });
  assert.equal("clock" in hostAction(earlier, { type: "open", index: 0, now: start }).current, false);
});

test("one tile below the top row hides a bet, played by the player whose turn it is", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const tile = pickBetTile(samples.board, sequence(seed));
    assert.ok(Number.isInteger(tile) && tile >= 0 && tile < 25 && tile % 5 !== 0, `tile ${tile}`);
  }
  assert.equal(pickBetTile(samples.board, () => 0.999999), 24);

  // The first player takes a 500; then it is the second player's turn, and they find the bet.
  let session = win(createSession("board", samples.board, ["A", "B"], { betTile: 7 }), 4);
  assert.equal(pickingTeam(session), 1);
  session = hostAction(session, { type: "open", index: 7 });
  assert.deepEqual(session.current, { index: 7, revealed: false, clues: 1, bet: null });
  assert.equal(hostAction(session, { type: "reveal" }), session, "the bet comes before the clue");
  assert.equal(betLimit(session, 1), 500, "a player with less may still bet the top tile's value");
  assert.equal(betLimit(session, 0), 500);
  for (const bet of [{ team: 1, amount: 501 }, { team: 1, amount: -1 }, { team: 1, amount: 12.5 }, { team: 0, amount: 100 },
    { team: 2, amount: 100 }]) {
    assert.equal(hostAction(session, { type: "bet", index: 7, ...bet }), session, JSON.stringify(bet));
  }
  session = hostAction(session, { type: "bet", index: 7, team: 1, amount: 400 });
  assert.equal(answeringTeam(session), 1);
  assert.equal(hostAction(session, { type: "bet", index: 7, team: null }).current.bet, null);
  session = hostAction(session, { type: "reveal" });
  assert.equal(hostAction(session, { type: "bet", index: 7, team: 1, amount: 100 }), session, "no new bet once the answer is out");
  assert.equal(hostAction(session, { type: "award", team: 0 }), session, "only the player who bet can score");

  const won = hostAction(session, { type: "award", team: 1 });
  assert.deepEqual(won.teams.map(({ score }) => score), [500, 400]);
  assert.equal(pickingTeam(won), 0);
  assert.deepEqual(hostAction(won, { type: "undo" }).teams.map(({ score }) => score), [500, 0]);
  const lost = hostAction(session, { type: "miss", index: 7, team: 1 });
  assert.deepEqual(lost.teams.map(({ score }) => score), [500, -400]);
  assert.deepEqual(lost.completed, [4, 7]);
  const undone = hostAction(lost, { type: "undo" });
  assert.deepEqual(undone.teams.map(({ score }) => score), [500, 0]);
  assert.deepEqual(undone.current.bet, { team: 1, amount: 400 });
});

test("the final round is bet on by every team and ends the game", () => {
  let session = win(win(createSession("board", samples.board, ["A", "B", "C"]), 4), 3);
  assert.deepEqual(session.teams.map(({ score }) => score), [500, 400, 0]);
  session = hostAction(session, { type: "open", index: 25, now: 1_000 });
  assert.deepEqual(session.current, { index: 25, revealed: false, clues: 1, startedAt: 1_000 });
  // Before the answer is shown the final clue can be put back for later.
  const back = hostAction(session, { type: "skip" });
  assert.equal(back.current, null);
  assert.deepEqual(back.completed, [4, 3]);
  session = hostAction(session, { type: "reveal" });
  assert.equal(hostAction(session, { type: "skip" }), session);
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);

  const results = [{ bet: 500, right: true }, { bet: 150, right: false }, { bet: 0, right: true }];
  for (const wrong of [
    results.slice(0, 2),
    [{ bet: 501, right: true }, results[1], results[2]],
    [results[0], results[1], { bet: 100, right: true }],
    [results[0], { bet: 150 }, results[2]],
  ]) assert.equal(hostAction(session, { type: "settle", results: wrong }), session);

  const over = hostAction(session, { type: "settle", results });
  assert.deepEqual(over.teams.map(({ score }) => score), [1000, 250, 0]);
  assert.equal(isOver(over), true);
  assert.deepEqual(winners(over).map(({ name }) => name), ["A"]);
  assert.equal(hostAction(over, { type: "open", index: 0 }), over, "nothing opens after the final round");
  const undone = hostAction(over, { type: "undo" });
  assert.deepEqual(undone.teams.map(({ score }) => score), [500, 400, 0]);
  assert.equal(undone.current.revealed, true);
  assert.equal(isOver(undone), false);
});

test("a board with a final round is not over until that round is played", () => {
  let session = createSession("board", samples.board, ["A", "B"]);
  for (let index = 0; index < 25; index++) session = hostAction(hostAction(session, { type: "open", index }), { type: "skip" });
  assert.equal(session.completed.length, 25);
  assert.equal(isOver(session), false);
  session = hostAction(hostAction(session, { type: "open", index: 25 }), { type: "reveal" });
  session = hostAction(session, { type: "settle", results: [{ bet: 0, right: false }, { bet: 0, right: true }] });
  assert.equal(isOver(session), true);
});

// A repeatable stand-in for chance, so a failing plan can be found again.
function chance(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

test("each drinking level is worth its sips, and an unknown one plays at one sip", () => {
  assert.deepEqual(drinkLevels.map(sips), [0, 1, 2, 3]);
  assert.equal(sips("bottomless"), 1);
  assert.equal(sips(undefined), 1);
});

test("twists keep to their rules at every level and deck size", () => {
  for (const level of drinkLevels) {
    for (const count of [6, 12, 20]) {
      for (let seed = 1; seed <= 200; seed++) {
        const steps = planTwists(count, level, chance(seed));
        const where = `${level}, ${count} cards, seed ${seed}: ${steps}`;
        assert.equal(steps.length, count, where);
        assert.ok(steps.every((step) => step === null || twists.includes(step)), where);
        assert.ok(steps.slice(0, 3).every((step) => step === null), `a twist in the first three cards (${where})`);
        assert.ok(steps.every((step, index) => !step || !steps[index + 1]), `two twists in a row (${where})`);
        const used = steps.filter(Boolean);
        if (level === "dry") assert.equal(used.length, 0, where);
        else assert.ok(used.length >= 1, `no twist at all (${where})`);
        assert.ok(used.filter((step) => step === "finish").length <= (level === "last" ? 1 : 0), `too many emptied glasses (${where})`);
        assert.ok(steps.indexOf("finish") === -1 || steps.indexOf("finish") >= count * 2 / 3, `a glass emptied early (${where})`);
        assert.ok(steps.every((step, index) => index + (lastingTwists[step] ?? 0) < count),
          `a rule for three cards with fewer than three left (${where})`);
        if (count <= 12) assert.equal(new Set(used).size, used.length, `a twist twice in one short game (${where})`);
      }
    }
  }
  assert.equal(planTwists(12, "aperitif", chance(7)).filter(Boolean).length, 2);
  assert.equal(planTwists(12, "house", chance(7)).filter(Boolean).length, 3);
  assert.equal(planTwists(12, "last", chance(7)).filter(Boolean).length, 3);
});

test("a card game is dealt its twists once, and a rule stays in force for three cards", () => {
  let session = createPartySession("never", samples.never, ["Ana", "Jo", "Kim"], { drinks: "house" }, chance(3));
  assert.equal(session.drinks, "house");
  assert.deepEqual(session.steps, planTwists(12, "house", chance(3)));
  assert.deepEqual(partyDrinks(session), { level: "house", sips: 2, twist: null, rules: [] });

  session = { ...session, steps: [null, null, null, "rule", null, "cheers", null, null, "buddy", null, null, null] };
  const seen = [];
  for (let index = 0; index < 12; index++) {
    const { twist, rules } = partyDrinks(session);
    seen.push([twist, rules.map(({ twist: rule, reader, left }) => `${rule}:${reader}:${left}`).join(" ")]);
    session = partyAction(session, { type: "next", index });
  }
  assert.deepEqual(seen, [
    [null, ""], [null, ""], [null, ""], ["rule", ""], [null, "rule:Ana:3"], ["cheers", "rule:Ana:2"], [null, "rule:Ana:1"],
    [null, ""], ["buddy", ""], [null, "buddy:Kim:3"], [null, "buddy:Kim:2"], [null, "buddy:Kim:1"],
  ]);
});

test("a rule in force never counts more cards than the deck has left, and is not handed out twice at once", () => {
  // A game planned by an earlier build could have a rule on the third card from the end.
  let session = createPartySession("never", samples.never, ["Ana", "Jo", "Kim"], { drinks: "house" }, chance(3));
  session = { ...session, steps: [null, null, null, null, null, null, null, null, null, "rule", null, null] };
  for (let index = 0; index < 10; index++) session = partyAction(session, { type: "next", index });
  assert.deepEqual(partyDrinks(session).rules.map(({ left }) => left), [2]);
  session = partyAction(session, { type: "next", index: 10 });
  assert.deepEqual(partyDrinks(session).rules.map(({ left }) => left), [1]);

  // Changing the level plans the rest of the deck again: the rule still running is never dealt a second time.
  for (const level of ["aperitif", "house", "last"]) {
    for (let seed = 1; seed <= 400; seed++) {
      let game = createPartySession("likely", { ...samples.likely, items: Array.from({ length: 20 }, (_, index) => `Card ${index}`) },
        ["Ana", "Jo", "Kim", "Lou"], { drinks: "last" }, chance(seed));
      const at = game.steps.findIndex((step) => Object.hasOwn(lastingTwists, step));
      if (at < 0) continue;
      for (let index = 0; index <= at; index++) game = partyAction(game, { type: "next", index });
      game = partyAction(game, { type: "drinks", level: level === "last" ? "house" : level }, chance(seed + 1000));
      game = partyAction(game, { type: "drinks", level }, chance(seed + 2000));
      for (let index = at + 1; index < 20; index++) {
        const { rules } = partyDrinks(game);
        const where = `${level}, seed ${seed}, card ${index}: ${game.steps}`;
        assert.equal(new Set(rules.map(({ twist }) => twist)).size, rules.length, `the same rule twice (${where})`);
        assert.ok(rules.every(({ left }) => left >= 1 && left <= 20 - index), `a rule outlasts the deck (${where})`);
        assert.ok(!rules.some(({ twist }) => twist === game.steps[index]), `a rule dealt while it is in force (${where})`);
        game = partyAction(game, { type: "next", index });
      }
    }
  }
});

test("the drinking level can change mid-game without touching the cards already played", () => {
  let session = createPartySession("likely", samples.likely, ["Ana", "Jo", "Kim"], { drinks: "last" }, chance(5));
  for (let index = 0; index < 5; index++) session = partyAction(session, { type: "next", index });
  const before = session.steps;
  assert.equal(partyAction(session, { type: "drinks", level: "last" }), session);
  assert.equal(partyAction(session, { type: "drinks", level: "bottomless" }), session);

  const dry = partyAction(session, { type: "drinks", level: "dry" }, chance(9));
  assert.equal(dry.drinks, "dry");
  assert.deepEqual(dry.steps.slice(0, 6), before.slice(0, 6));
  assert.ok(dry.steps.slice(6).every((step) => step === null));
  assert.deepEqual(partyDrinks(dry), { level: "dry", sips: 0, twist: null, rules: [] });
  assert.equal(dry.completed.length, 5);

  for (let seed = 1; seed <= 100; seed++) {
    const back = partyAction(dry, { type: "drinks", level: "last" }, chance(seed));
    assert.deepEqual(back.steps.slice(0, 6), before.slice(0, 6));
    assert.ok(back.steps.every((step, index) => !step || !back.steps[index + 1]), `two twists in a row (${back.steps})`);
    assert.ok(back.steps.filter((step) => step === "finish").length <= 1, `two emptied glasses (${back.steps})`);
  }
  // A glass is only emptied at the top level, even on a card planned before the level was lowered.
  const lowered = { ...session, drinks: "house", steps: session.steps.map((step, index) => index === 5 ? "finish" : step) };
  assert.equal(partyDrinks(lowered).twist, "cheers");
});

test("a card game saved before the drinking levels plays at one sip without twists", () => {
  const { drinks, steps, ...early } = createPartySession("likely", samples.likely, ["Ana", "Jo"]);
  assert.deepEqual(partyDrinks(early), { level: "aperitif", sips: 1, twist: null, rules: [] });
  const changed = partyAction(early, { type: "drinks", level: "house" }, chance(2));
  assert.equal(changed.drinks, "house");
  assert.equal(changed.steps.length, samples.likely.items.length);
  assert.equal(changed.steps[0], null);
});

test("Truth or Dare keeps its drinking level and lets it change at any point", () => {
  let session = createTruthDareSession(["Alex", "Sam"], { drinks: "last" }, () => 0);
  assert.equal(session.drinks, "last");
  assert.equal(createTruthDareSession(["Alex", "Sam"], { drinks: "bottomless" }).drinks, "aperitif");
  assert.equal(createTruthDareSession(["Alex", "Sam"]).drinks, "aperitif");
  session = truthDareAction(session, { type: "drinks", level: "dry" });
  assert.equal(session.drinks, "dry");
  assert.equal(truthDareAction(session, { type: "drinks", level: "bottomless" }), session);
  // Play again keeps the choice.
  assert.equal(createTruthDareSession(session.players, JSON.parse(JSON.stringify(session))).drinks, "dry");
});

test("a Jeopardy tile remembers who took it, and the next player picks", () => {
  const play = (session, steps) => steps.reduce(hostAction, session);
  let session = createSession("board", samples.board, ["Reds", "Blues", "Greens"], { betTile: 7 });
  assert.equal(pickingTeam(session), 0);
  assert.equal(tileClaim(session, 0), undefined);

  session = play(session, [{ type: "open", index: 0 }, { type: "reveal" }, { type: "award", team: 0 }]);
  assert.equal(tileClaim(session, 0), 0);
  assert.equal(pickingTeam(session), 1);

  // A tile answered wrong is nobody's.
  session = play(session, [{ type: "open", index: 1 }, { type: "reveal" }, { type: "miss", index: 1, team: 1 }]);
  assert.equal(tileClaim(session, 1), null);
  assert.equal(pickingTeam(session), 2);

  // A lost hidden bet is nobody's tile either; a won one belongs to the player who bet.
  const lost = play(session, [{ type: "open", index: 7 }, { type: "bet", index: 7, team: 2, amount: 300 }, { type: "reveal" },
    { type: "miss", index: 7, team: 2 }]);
  assert.equal(tileClaim(lost, 7), null);
  assert.equal(pickingTeam(lost), 0);
  const won = play(session, [{ type: "open", index: 7 }, { type: "bet", index: 7, team: 2, amount: 300 }, { type: "reveal" },
    { type: "award", team: 2 }]);
  assert.equal(tileClaim(won, 7), 2);
  assert.equal(pickingTeam(won), 0);

  // Undo hands the tile back and returns the turn to whoever had it.
  const undone = hostAction(won, { type: "undo" });
  assert.equal(tileClaim(undone, 7), undefined);
  assert.equal(pickingTeam(undone), 2);
  assert.equal(tileClaim(undone, 0), 0);

  // The final round is nobody's tile, and the other games keep no claims at all.
  const quiz = play(createSession("quiz", samples.quiz, ["A", "B"]), [{ type: "open", index: 0 }, { type: "reveal" }, { type: "award", team: 1 }]);
  assert.equal(quiz.claims, undefined);
  assert.equal(quiz.picker, undefined);
});

test("a board saved before tiles were claimed still plays, and starts keeping them", () => {
  let { penalty, timers, betTile, ...session } = createSession("board", legacyBoard, ["A", "B"]);
  session = { ...session, completed: [0], teams: [{ name: "A", score: 0 }, { name: "B", score: 100 }] };
  assert.equal(tileClaim(session, 0), undefined);
  assert.equal(pickingTeam(session), 0);
  session = [{ type: "open", index: 5 }, { type: "reveal" }, { type: "award", team: 0 }].reduce(hostAction, session);
  assert.equal(tileClaim(session, 5), 0);
  assert.equal(tileClaim(session, 0), undefined);
  assert.equal(pickingTeam(session), 1);
  assert.equal(pickingTeam({ ...session, picker: 9 }), 0);
});

test("a draft's unfinished items are named by their place, so the builder can mark them", () => {
  const quiz = surpriseGame("quiz", () => 0.2);
  assert.deepEqual(unfinishedItems("quiz", quiz), []);
  const holes = { ...quiz, items: quiz.items.map((item, index) => index === 2 ? { ...item, question: " " }
    : index === 5 ? { ...item, options: item.options.map(() => "Same") } : item) };
  assert.deepEqual(unfinishedItems("quiz", holes), [2, 5]);
  assert.equal(canPlay("quiz", holes), false);

  const board = surpriseGame("board", () => 0.2);
  assert.deepEqual(unfinishedItems("board", board), []);
  const size = board.categories.length;
  const gaps = { ...board, final: { ...board.final, answer: "" }, categories: board.categories.map((category, column) => column !== 1 ? category
    : { ...category, items: category.items.map((item, row) => row === 3 ? { ...item, answer: "" } : item) }) };
  assert.deepEqual(unfinishedItems("board", gaps), [size + 3, finalIndex("board", gaps)]);

  // Of two cards with the same prompt, the second is the one to change.
  const deck = surpriseGame("never", () => 0.2);
  const twice = { ...deck, items: deck.items.map((item, index) => index === 4 ? deck.items[1] : item) };
  assert.deepEqual(unfinishedItems("never", twice), [4]);
  assert.deepEqual(unfinishedItems("quiz", null), []);
  assert.deepEqual(unfinishedItems("nothing", quiz), []);
});

test("a request gives up when its time runs out, or when it is called off", async () => {
  const { ranOut, within } = await import("../src/request.mjs");
  const late = within(20);
  // Node does not wait for a signal's own timer, so a timer of ours keeps the test alive meanwhile.
  const waiting = setTimeout(() => {}, 5000);
  await new Promise((resolve) => late.addEventListener("abort", resolve));
  clearTimeout(waiting);
  assert.equal(ranOut(late.reason), true);
  const controller = new AbortController();
  const called = within(60_000, controller.signal);
  controller.abort();
  assert.equal(called.aborted, true);
  assert.equal(ranOut(called.reason), false);
  assert.equal(ranOut(new TypeError("Failed to fetch")), false);
});

test("a skip from a second tab cannot skip the following question too", () => {
  const first = hostAction(createSession("quiz", samples.quiz, ["A", "B"]), { type: "open", index: 0 });
  const skip = { type: "skip", next: true, expectedRound: 0 };
  const second = hostAction(first, skip);
  assert.equal(second.current.index, 1);
  assert.equal(hostAction(second, skip), second);
  assert.equal(hostAction(second, { ...skip, expectedRound: 1 }).current.index, 2);
});


test("another team can take a tile without a penalty or changing whose turn comes next", () => {
  const board = createSession("board", samples.board, ["A", "B", "C"], { penalty: true });
  const revealed = [{ type: "open", index: 3 }, { type: "reveal" }].reduce(hostAction, board);
  const won = hostAction(revealed, { type: "award", team: 2 });
  assert.equal(tileClaim(won, 3), 2);
  assert.equal(pickingTeam(won), 1);
  assert.deepEqual(won.teams.map(t => t.score), [0, 0, 400]);
  assert.equal(hostAction(won, { type: "award", team: 1 }), won);
  const undone = hostAction(won, { type: "undo" });
  assert.deepEqual(undone.current, revealed.current);
  assert.deepEqual(undone.teams, revealed.teams);
  assert.equal(pickingTeam(undone), 0);
  assert.equal(tileClaim(undone, 3), undefined);
});

test("manual corrections keep the round, claims and turn, and undo before the last tile", () => {
  const board = createSession("board", samples.board, ["A", "B"]);
  const adjust = { type: "adjust", team: 1, points: -37 };
  const lower = hostAction(board, adjust);
  assert.equal(lower.teams[1].score, -37);
  assert.deepEqual(hostAction(lower, { type: "undo" }), board);
  const open = hostAction(lower, { type: "open", index: 4 });
  assert.equal(canUndo(open), false);
  const bonus = hostAction(open, { ...adjust, points: 112 });
  assert.equal(bonus.teams[1].score, 75);
  assert.equal(bonus.current, open.current);
  assert.equal(hostAction(bonus, { type: "award", team: 1 }), bonus);
  const won = [{ type: "reveal" }, { type: "award", team: 1 }].reduce(hostAction, bonus);
  const fixed = hostAction(won, adjust);
  assert.equal(fixed.teams[1].score, 538);
  assert.equal(fixed.picker, won.picker);
  assert.equal(fixed.claims, won.claims);
  assert.equal(fixed.completed, won.completed);
  assert.equal(hostAction(fixed, { type: "undo", correctionOnly: false }), fixed);
  assert.deepEqual(hostAction(fixed, { type: "undo", correctionOnly: true }), won);
  assert.equal(hostAction(won, { type: "undo", correctionOnly: true }), won);
  assert.equal(hostAction(won, { type: "undo" }).teams[1].score, 75);
  for (const bad of [{ points: NaN }, { points: Infinity }, { points: 0 }, { points: 1.2 }, { points: 1000000 },
    { team: -1 }, { team: 2 }, { team: "0" }, { expectedRound: 3 }]) {
    assert.equal(hostAction(board, { ...adjust, ...bad }), board);
  }
  const quiz = createSession("quiz", samples.quiz, ["A", "B"]);
  assert.equal(hostAction(quiz, adjust), quiz);
});

test("corrections keep a locked bet and can change the winner after the final", () => {
  const board = createSession("board", samples.board, ["A", "B"], { betTile: 2 });
  const locked = [{ type: "open", index: 2 }, { type: "bet", index: 2, team: 0, amount: 300 }].reduce(hostAction, board);
  const fixed = hostAction(locked, { type: "adjust", team: 1, points: 200 });
  assert.equal(fixed.current, locked.current);
  const revealed = hostAction(fixed, { type: "reveal" });
  assert.equal(hostAction(revealed, { type: "award", team: 1 }), revealed);
  const finished = [{ type: "award", team: 0 }, { type: "open", index: 25 }, { type: "reveal" },
    { type: "settle", results: [{ bet: 50, right: true }, { bet: 50, right: true }] }].reduce(hostAction, revealed);
  assert.equal(isOver(finished), true);
  assert.equal(winners(finished)[0].name, "A");
  const bonus = hostAction(finished, { type: "adjust", team: 1, points: 150 });
  assert.equal(winners(bonus)[0].name, "B");
  assert.deepEqual(hostAction(bonus, { type: "undo" }), finished);
});
