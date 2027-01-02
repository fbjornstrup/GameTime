import assert from "node:assert/strict";
import test from "node:test";
import { createSession, hostAction } from "../src/game.mjs";
import { createPartySession, partyAction, partyTurn, readRoster } from "../src/party.mjs";
import { samples } from "../src/samples.mjs";
import { translator } from "../src/i18n/index.mjs";
import { resumeProgress } from "../src/resume.mjs";
import { savedSession } from "../src/storage.mjs";
import { groupRoster, tableNames, lostGame, renamePlayers, screenFormat, stepBackScreen, tableCheck, tableUpdate, waitsOnTable } from "../src/table.mjs";

// The device keeps one game. Each tab holds the game it showed last.
function device() {
  let stored = null;
  return {
    read: () => savedSession(JSON.parse(JSON.stringify(stored))),
    write: (session) => { stored = session; },
  };
}

test("a deck finished in a tab whose game was replaced never touches the newer game", () => {
  const saved = device();
  // Tab B plays Most Likely To and skips every vote on the way to the last card.
  let deck = { ...createPartySession("likely", samples.likely, ["Ben", "Mia", "Leo"]), id: "deck" };
  saved.write(deck);
  while (deck.completed.length < samples.likely.items.length - 1) {
    deck = tableUpdate(deck, saved.read(), (previous) => partyAction(previous, { type: "next", index: partyTurn(previous).index }));
    saved.write(deck);
  }
  assert.equal(partyTurn(deck).index, samples.likely.items.length - 1);
  assert.equal(deck.pick, null);

  // Tab C starts Jeopardy over it and plays: a clue scored, taken back, and marked wrong.
  let board = { ...createSession("board", samples.board, ["Ben", "Mia"]), id: "board" };
  saved.write(board);
  for (const action of [{ type: "open", index: 0 }, { type: "reveal" }, { type: "award", teamIndex: 0 }, { type: "undo" }, { type: "miss", teamIndex: 0 }]) {
    board = tableUpdate(board, saved.read(), (previous) => hostAction(previous, action));
    saved.write(board);
  }
  const newer = JSON.stringify(saved.read());

  // Back in tab B, "Finish deck": the tab's game is no longer the device's, so nothing is saved.
  assert.equal(tableCheck(deck, saved.read()), "replaced");
  const finish = { type: "next", index: partyTurn(deck).index };
  assert.equal(tableUpdate(deck, saved.read(), (previous) => partyAction(previous, finish)), null);
  assert.equal(JSON.stringify(saved.read()), newer);
  // The tab names the game it lost, and what it shows next is drawn by the newer game's own screen: the card
  // games' page was once handed the Jeopardy board, which has no cards to count.
  assert.deepEqual(lostGame(deck), { format: "likely", title: samples.likely.title });
  assert.equal(screenFormat({ page: "play", format: "likely" }, saved.read()), "board");
  assert.equal(saved.read().game.items, undefined);
});

test("a tab still on the device's game plays on, and a deck with every vote skipped reaches its end", () => {
  const saved = device();
  let deck = { ...createPartySession("likely", samples.likely, ["Ben", "Mia", "Leo"]), id: "deck" };
  saved.write(deck);
  // A second tab on the same game has played a card on: this tab continues from what the device has.
  saved.write(partyAction(saved.read(), { type: "next", index: partyTurn(deck).index }));
  assert.equal(tableCheck(deck, saved.read()), "current");
  deck = tableUpdate(deck, saved.read(), (previous) => partyAction(previous, { type: "next", index: partyTurn(previous).index }));
  assert.equal(deck.completed.length, 2);
  assert.equal(deck.id, "deck");
  saved.write(deck);
  while (partyTurn(deck)) {
    deck = tableUpdate(deck, saved.read(), (previous) => partyAction(previous, { type: "next", index: partyTurn(previous).index }));
    saved.write(deck);
  }
  assert.equal(deck.completed.length, samples.likely.items.length);
  assert.ok(savedSession(deck));
});

test("a tab knows what the device's saved game means to it", () => {
  assert.equal(tableCheck(null, { id: "a" }), "none");
  assert.equal(tableCheck({ id: "a" }, null), "gone");
  assert.equal(tableCheck({ id: "a" }, { id: "a" }), "current");
  assert.equal(tableCheck({ id: "a" }, { id: "b" }), "replaced");
  assert.equal(tableUpdate({ id: "a" }, null, (game) => game), null);
  // A page that is not a game keeps the game it was opened for.
  assert.equal(screenFormat({ page: "edit", format: "quiz" }, { format: "board" }), "quiz");
  assert.equal(screenFormat({ page: "play", format: "quiz" }, null), "quiz");
  assert.equal(screenFormat({ page: "home" }, { format: "board" }), undefined);
  assert.equal(lostGame(null), null);
  assert.deepEqual(lostGame({ format: "dragon" }), { format: "dragon", title: "" });
});

test("the library reports progress in each game's own units, including the final round", () => {
  const t = translator("en");
  const list = (n) => Array(n).fill(null);
  const progress = (format, state) => resumeProgress({ format, ...state }, t);
  assert.equal(progress("board", { game: samples.board, completed: list(25) }), "25 of 26 played");
  assert.equal(progress("quiz", { completed: list(4) }), "4 of 10 played");
  assert.equal(progress("likely", { completed: list(2) }), "2 of " + samples.likely.items.length + " played");
  assert.equal(progress("truth-dare", { completed: list(2), turnOrder: list(9) }), "2 of 9 played");
  assert.equal(progress("auction", { log: list(1), lots: list(4) }), "1 of 4 played");
  assert.equal(progress("top10", { round: 2, game: { items: list(3) } }), "2 of 3 played");
  assert.equal(progress("dragon", { started: 2, plan: list(4) }), "1 of 4 played");
  assert.equal(progress("fireworks", { log: list(2), plan: list(6) }), "4 left");
});

test("one step back from a game leads to the page it was started from, and the game waits there", () => {
  // A Jeopardy game steps back to its players, with the names and the rules it was started with.
  const board = { ...createSession("board", samples.board, ["Mor", "Henrik", "Ben"], { penalty: true }), id: "board" };
  const players = stepBackScreen(board, true);
  assert.equal(players.page, "setup");
  assert.equal(players.format, "board");
  assert.equal(players.game, board.game);
  assert.deepEqual(players.started, { names: ["Mor", "Henrik", "Ben"], penalty: true, timers: false });

  // A deck of cards steps back to its builder, and so does every game with a setup page of its own.
  const deck = { ...createPartySession("likely", samples.likely, ["Ben", "Mia", "Leo"]), id: "deck" };
  assert.deepEqual(stepBackScreen(deck, false), { page: "edit", format: "likely", stepped: true });
  assert.equal(players.stepped, true);

  // The game is still on the table there: its own pages say so, and only they do.
  assert.equal(waitsOnTable(players, board), true);
  assert.equal(waitsOnTable({ page: "edit", format: "board" }, board), true);
  assert.equal(waitsOnTable({ page: "edit", format: "quiz" }, board), false);
  assert.equal(waitsOnTable({ page: "home" }, board), false);
  assert.equal(waitsOnTable({ page: "play", format: "board" }, board), false);
  assert.equal(waitsOnTable({ page: "edit", format: "board" }, null), false);
  // A game that is over has nothing to go back into, and a tab whose game was replaced does not offer the old one.
  assert.equal(waitsOnTable(players, board, { finished: true }), false);
  assert.equal(waitsOnTable(players, board, { replaced: true }), false);
});

test("names changed on the page a game was stepped back to go with it into the game", () => {
  // A trivia game started as "Player 1" and "Player 2" gets its real names, and keeps its scores and its turn.
  let board = { ...createSession("board", samples.board, ["Player 1", "Player 2", "Player 3"]), id: "board" };
  board = hostAction(board, { type: "select", index: 0 });
  board = hostAction(board, { type: "reveal" });
  board = hostAction(board, { type: "award", team: 0 });
  const named = renamePlayers(board, ["Mor ", "Henrik", "Ben"]);
  assert.deepEqual(named.teams.map(({ name }) => name), ["Mor", "Henrik", "Ben"]);
  assert.deepEqual(named.teams.map(({ score }) => score), board.teams.map(({ score }) => score));
  assert.deepEqual(named.completed, board.completed);
  assert.ok(savedSession(named));

  // Another number of players is another game, and so is a name that is missing or there twice: nothing changes.
  assert.equal(renamePlayers(board, ["Mor", "Henrik"]), board);
  assert.equal(renamePlayers(board, ["Mor", "", "Ben"]), board);
  assert.equal(renamePlayers(board, ["Mor", "mor", "Ben"]), board);
  assert.equal(renamePlayers(board, ["Player 1", "Player 2", "Player 3"]), board);
  assert.equal(renamePlayers(board, null), board);
  assert.equal(renamePlayers(null, ["Mor"]), null);

  // A deck of cards keeps its players as names, and a pick that was made is still the same friend's.
  let deck = { ...createPartySession("likely", samples.likely, ["Player 1", "Player 2", "Player 3"]), id: "deck" };
  deck = partyAction(deck, { type: "pick", index: 0, name: "Player 2" });
  const friends = renamePlayers(deck, ["Ben", "Mia", "Leo"]);
  assert.deepEqual(friends.players, ["Ben", "Mia", "Leo"]);
  assert.equal(friends.pick, "Mia");
  assert.deepEqual(partyTurn(friends).nominees, ["Ben", "Mia", "Leo"]);
  assert.ok(savedSession(friends));
  assert.equal(renamePlayers(deck, ["Ben", "Mia"]), deck);

  // A game that keeps more than names about its players is left as it is.
  const dragon = { format: "dragon", players: ["Player 1", "Player 2"], pulls: [] };
  assert.equal(renamePlayers(dragon, ["Ben", "Mia"]), dragon);
});

test("switching games takes seated players or trivia teams in their original order", () => {
  const names = ["Bo", "Aya", "Zoe"];
  const teams = names.map((name, score) => ({ name, score }));
  assert.deepEqual(tableNames({ teams }), names);
  assert.deepEqual(tableNames({ players: names }), names);
  assert.deepEqual(readRoster(groupRoster(tableNames({ teams })), 0), { names, error: "" });
});

test("a comma in a trivia name never turns one player into two in a card game", () => {
  const names = ["Mia, Jo", "Mia Jo", "Mia Jo 2", "Zoë", "Zoe\u0308", "桃、花", "Æ;Ø"];
  const roster = readRoster(groupRoster(names), 0);
  assert.equal(roster.error, "");
  assert.equal(roster.names.length, names.length);
  assert.deepEqual(roster.names.slice(0, 3), ["Mia Jo", "Mia Jo 2", "Mia Jo 2 2"]);
});
