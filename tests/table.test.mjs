import assert from "node:assert/strict";
import test from "node:test";
import { createSession, hostAction } from "../src/game.mjs";
import { createPartySession, partyAction, partyTurn } from "../src/party.mjs";
import { samples } from "../src/samples.mjs";
import { savedSession } from "../src/storage.mjs";
import { lostGame, screenFormat, tableCheck, tableUpdate } from "../src/table.mjs";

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
