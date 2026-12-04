import assert from "node:assert/strict";
import test from "node:test";
import {
  canPlay,
  createSession,
  hostAction,
  formatItems,
  replaceItem,
  splitPlayers,
  suggestedTeams,
  winners,
} from "../src/game.mjs";
import { samples } from "../src/samples.mjs";
import { surpriseGame, surpriseTopic } from "../src/surprise.mjs";
import { createPartySession, partyAction, partyTurn, readRoster } from "../src/party.mjs";
import { createTruthDareSession, fallbackTruthDarePrompt, randomTruthDareChoice, truthDareAction, truthDareTurn, usedTruthDarePrompts } from "../src/truth-dare.mjs";
import { friendWheelRotation, truthDareCandidates } from "../src/truth-dare.mjs";

test("each built-in sample is complete and has the intended number of rounds", () => {
  for (const [format, count] of [["board", 16], ["quiz", 10], ["connection", 8]]) {
    assert.equal(canPlay(format, samples[format]), true);
    assert.equal(formatItems(format, samples[format]).length, count);
  }
});

test("all three formats play through to results with their own point values", () => {
  for (const [format, last, expected] of [["board", 15, 400], ["quiz", 9, 100], ["connection", 7, 300]]) {
    let session = createSession(format, samples[format], ["Team A", "Team B"]);
    for (let index = 0; index <= last; index++) {
      session = hostAction(session, { type: "open", index });
      if (format === "board" && index === last) session = hostAction(session, { type: "buzz", index, team: 0 });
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

test("a used board tile stays closed and opening a fresh tile clears the undo option", () => {
  let session = createSession("board", samples.board, ["Team A", "Team B"]);
  session = hostAction(session, { type: "open", index: 5 });
  session = hostAction(session, { type: "skip" });
  assert.equal(hostAction(session, { type: "open", index: 5 }), session);
  session = hostAction(session, { type: "open", index: 4 });
  assert.equal(hostAction(session, { type: "undo" }), session);
});

test("Jeopardy locks the first valid buzz and awards only that team", () => {
  let session = createSession("board", samples.board, ["A", "B", "C"]);
  session = hostAction(session, { type: "open", index: 2 });
  for (const team of [-1, 3, 0.5, "1"]) {
    assert.equal(hostAction(session, { type: "buzz", index: 2, team }), session);
  }
  assert.equal(hostAction(session, { type: "buzz", index: 1, team: 0 }), session);
  session = hostAction(session, { type: "buzz", index: 2, team: 1 });
  assert.equal(session.current.buzzedTeam, 1);
  assert.equal(hostAction(session, { type: "buzz", index: 2, team: 0 }), session);
  assert.equal(hostAction(session, { type: "buzz", index: 2, team: 2 }), session);
  session = JSON.parse(JSON.stringify(session));
  session = hostAction(session, { type: "reveal" });
  assert.equal(hostAction(session, { type: "buzz", index: 2, team: 2 }), session);
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);
  session = hostAction(session, { type: "award", team: 1 });
  assert.deepEqual(session.teams.map(({ score }) => score), [0, 300, 0]);
  session = hostAction(session, { type: "undo" });
  assert.equal(session.current.buzzedTeam, 1);
  assert.deepEqual(session.teams.map(({ score }) => score), [0, 0, 0]);
});

test("a missed answer reopens Jeopardy for other teams, with safe resets and fresh questions", () => {
  let session = hostAction(createSession("board", samples.board, ["A", "B"]), { type: "open", index: 0 });
  session = hostAction(session, { type: "buzz", index: 0, team: 0 });
  const firstMiss = { type: "miss", index: 0, team: 0 };
  session = hostAction(session, firstMiss);
  assert.equal(session.current.buzzedTeam, null);
  assert.deepEqual(session.current.missedTeams, [0]);
  assert.equal(hostAction(session, { type: "buzz", index: 0, team: 0 }), session);
  session = hostAction(session, { type: "buzz", index: 0, team: 1 });
  assert.equal(hostAction(session, firstMiss), session, "a repeated host click cannot reject the next team");
  session = hostAction(session, { type: "miss", index: 0, team: 1 });
  assert.deepEqual(session.current.missedTeams, [0, 1]);
  assert.equal(hostAction(session, { type: "buzz", index: 0, team: 1 }), session);
  assert.equal(hostAction(session, { type: "reset-buzzers", index: 1 }), session);
  session = hostAction(session, { type: "reset-buzzers", index: 0 });
  assert.deepEqual(session.current.missedTeams, []);
  session = hostAction(session, { type: "buzz", index: 0, team: 1 });
  session = hostAction(session, { type: "reveal" });
  assert.equal(hostAction(session, { type: "reset-buzzers", index: 0 }), session);
  session = hostAction(session, { type: "skip" });
  session = hostAction(session, { type: "open", index: 1 });
  assert.equal(session.current.buzzedTeam, null);
  assert.deepEqual(session.current.missedTeams, []);
  assert.equal(hostAction(session, { type: "buzz", index: 0, team: 0 }), session);
});

test("unclaimed Jeopardy answers cannot score, while older revealed saves and other games still work", () => {
  let session = hostAction(createSession("board", samples.board, ["A", "B"]), { type: "open", index: 0 });
  session = hostAction(session, { type: "reveal" });
  assert.equal(hostAction(session, { type: "award", team: 0 }), session);
  assert.equal(hostAction(session, { type: "buzz", index: 0, team: 0 }), session);
  const legacy = { ...session, current: { index: 0, revealed: true, clues: 1 } };
  assert.equal(hostAction(legacy, { type: "award", team: 0 }).teams[0].score, 100);
  const quiz = hostAction(createSession("quiz", samples.quiz, ["A", "B"]), { type: "open", index: 0 });
  for (const type of ["buzz", "miss", "reset-buzzers"]) {
    assert.equal(hostAction(quiz, { type, index: 0, team: 0 }), quiz);
  }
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

test("team suggestions stay within the group size and split an uneven group fairly", () => {
  assert.equal(suggestedTeams(2), 2);
  assert.equal(suggestedTeams(11), 3);
  assert.equal(suggestedTeams(24), 6);
  assert.deepEqual(splitPlayers(11, 3), [4, 4, 3]);
  assert.deepEqual(splitPlayers(7, 4), [2, 2, 2, 1]);
  assert.deepEqual(splitPlayers(2, 2), [1, 1]);
});

test("starting a game keeps the chosen group size and supports older callers", () => {
  assert.equal(createSession("board", samples.board, ["A", "B"], 9).playerCount, 9);
  assert.equal(createSession("board", samples.board, ["A", "B"]).playerCount, 2);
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
  const olympicRings = shuffled.items.find((item) => item.question.includes("Olympic"));
  assert.equal(olympicRings.options[olympicRings.correct], "Five");
  assert.equal(olympicRings.correct, 0);
});

test("a surprise does not suggest the same topic as the current draft", () => {
  const first = surpriseTopic("", () => 0);
  assert.ok(first.length > 0);
  assert.notEqual(surpriseTopic(first, () => 0), first);
});

test("the roster trims names, rejects duplicates, and supports anonymous players", () => {
  assert.deepEqual(readRoster(" Sam, Ana\nJo ", 4).names, ["Sam", "Ana", "Jo"]);
  assert.deepEqual(readRoster("ゆい、はると，さくら", 4).names, ["ゆい", "はると", "さくら"]);
  assert.equal(readRoster("Sam, sam", 4).error, "duplicate");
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

test("named face-offs rotate, reject an invalid pick, and clear the vote on the next card", () => {
  let session = createPartySession("likely", samples.likely, ["Sam", "Ana", "Jo"]);
  assert.deepEqual(partyTurn(session), { index: 0, reader: "Sam", nominees: ["Ana", "Jo"] });
  assert.equal(partyAction(session, { type: "pick", index: 0, name: "Sam" }), session);
  session = partyAction(session, { type: "pick", index: 0, name: "Ana" });
  assert.equal(session.pick, "Ana");
  session = partyAction(session, { type: "next", index: 0 });
  assert.equal(session.pick, null);
  assert.deepEqual(partyTurn(session), { index: 1, reader: "Ana", nominees: ["Jo", "Sam"] });
  assert.equal(partyAction(session, { type: "next", index: 0 }), session);
  assert.equal(partyTurn(partyAction(session, { type: "back" })).reader, "Sam");
});

test("Never Have I Ever rotates readers and finishes after the last card", () => {
  let session = createPartySession("never", samples.never, ["Ana", "Jo"]);
  assert.deepEqual(partyTurn(session), { index: 0, reader: "Ana", nominees: [] });
  for (let index = 0; index < samples.never.items.length; index++) {
    assert.equal(partyTurn(session).reader, index % 2 ? "Jo" : "Ana");
    session = partyAction(session, { type: "next", index });
  }
  assert.equal(partyTurn(session), null);
  assert.equal(partyAction(session, { type: "next", index: 12 }), session);
});

test("a full Most Likely To deck gives each of 24 friends a place in a face-off", () => {
  const { names } = readRoster("", 24);
  let session = createPartySession("likely", samples.likely, names);
  const nominated = new Set();
  for (let index = 0; index < samples.likely.items.length; index++) {
    partyTurn(session).nominees.forEach((name) => nominated.add(name));
    session = partyAction(session, { type: "next", index });
  }
  assert.equal(nominated.size, 24);
});

test("Most Likely To gives a large group new matchups after its first pass", () => {
  const { names } = readRoster("", 14);
  let session = createPartySession("likely", samples.likely, names);
  const matchups = new Set();
  for (let index = 0; index < samples.likely.items.length; index++) {
    matchups.add(partyTurn(session).nominees.slice().sort().join("|"));
    session = partyAction(session, { type: "next", index });
  }
  assert.equal(matchups.size, samples.likely.items.length);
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

test("the wheel remembers a picked friend without advancing the round", () => {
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

test("the wheel only shows friends still waiting in the current cycle", () => {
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

test("the spinning wheel lands on the chosen segment for every supported group size", () => {
  for (let count = 1; count <= 24; count++) {
    for (let winnerIndex = 0; winnerIndex < count; winnerIndex++) {
      const rotation = friendWheelRotation(count, winnerIndex);
      assert.ok(rotation >= 4 * 360);
      const pointerAngle = (360 - rotation % 360) % 360;
      assert.equal(Math.floor(pointerAngle / (360 / count)), winnerIndex);
    }
  }
});
