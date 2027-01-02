import assert from "node:assert/strict";
import test from "node:test";
import { canUndo, createSession, hostAction, rightTeams } from "../src/game.mjs";
import { gameLanguage } from "../src/i18n/languages.mjs";
import { createPartySession, drinkLevels, partyAction } from "../src/party.mjs";
import { samples } from "../src/samples.mjs";
import { legacyBoard } from "./legacy.mjs";
import { savedDraft, savedDrinkLevel, savedRoster, savedSeenWords, savedSession } from "../src/storage.mjs";
import { createTruthDareSession, truthDareAction } from "../src/truth-dare.mjs";
import { createDragonSession, dragonAction, dragonState } from "../src/dragon.mjs";
import { auctionAction, auctionState, createAuctionSession, readLots } from "../src/auction.mjs";
import { dealImpostor } from "../src/impostor.mjs";
import english from "../src/i18n/en.mjs";

// What the browser hands back: the session after a trip through JSON.
const stored = (session) => JSON.parse(JSON.stringify({ ...session, id: "saved-game" }));

test("games in progress survive a reload in every format", () => {
  let board = createSession("board", samples.board, ["Reds", "Blues", "Greens"]);
  for (const action of [
    { type: "open", index: 5 }, { type: "reveal" }, { type: "miss", index: 5, team: 0 },
    { type: "open", index: 6 }, { type: "reveal" }, { type: "award", team: 1 },
  ]) {
    board = hostAction(board, action);
    assert.equal(savedSession(stored(board))?.id, "saved-game", action.type);
  }
  assert.ok(board.last);

  for (const format of ["quiz", "connection"]) {
    const session = hostAction(createSession(format, samples[format], ["A", "B"]), { type: "open", index: 0 });
    assert.ok(savedSession(stored(session)), format);
  }

  let likely = createPartySession("likely", samples.likely, ["Alex", "Sam", "Priya"]);
  assert.ok(savedSession(stored(likely)));
  likely = partyAction(likely, { type: "pick", index: 0, name: likely.players[1] });
  likely = partyAction(likely, { type: "next", index: 0 });
  assert.ok(savedSession(stored(likely)));
  assert.ok(savedSession(stored(createPartySession("never", samples.never, ["Player 1", "Player 2"]))));

  let truthDare = createTruthDareSession(["Alex", "Sam", "Priya"], { sample: true, rounds: 4 });
  assert.ok(savedSession(stored(truthDare)));
  truthDare = truthDareAction(truthDare, { type: "pick", index: 0 });
  truthDare = truthDareAction(truthDare, { type: "reveal", index: 0, choice: "dare", prompt: "Invent a mascot.", source: "sample" });
  assert.ok(savedSession(stored(truthDare)));
  truthDare = truthDareAction(truthDare, { type: "next", index: 0 });
  truthDare = truthDareAction(truthDare, { type: "next", index: 1 });
  assert.deepEqual(savedSession(stored(truthDare)).completed.map(Boolean), [true, false]);
  // A hot seat turn is kept without a card, and the planned twists and facts are kept as they were.
  const hotSeat = { ...stored(createTruthDareSession(["Alex", "Sam", "Priya"], { notes: "Alex is scared of pigeons.", rounds: 8 })) };
  hotSeat.twists = hotSeat.turnOrder.map((_, index) => index === 2 ? "hotseat" : null);
  hotSeat.completed = [null, { choice: "truth", prompt: "Who here sings in the shower?" }, { choice: "hotseat" }];
  assert.deepEqual(savedSession(hotSeat), hotSeat);
  assert.equal(savedSession(hotSeat).lore.filter(Boolean).length, 1);
});

test("a quiz reloads on the question that followed a score, and the score can still be taken back", () => {
  for (const format of ["quiz", "connection"]) {
    let session = createSession(format, samples[format], ["Reds", "Blues"]);
    session = hostAction(session, { type: "open", index: 0 });
    session = hostAction(session, { type: "reveal" });
    session = hostAction(session, { type: "award", team: 1, next: true });
    const reloaded = savedSession(stored(session));
    assert.deepEqual(reloaded.current, { index: 1, revealed: false, clues: 1 });
    assert.deepEqual(reloaded.completed, [0]);
    assert.equal(canUndo(reloaded), true);
    const undone = hostAction(reloaded, { type: "undo" });
    assert.equal(undone.current.index, 0);
    assert.equal(undone.current.revealed, true);
    assert.equal(undone.teams[1].score, 0);
  }
});

test("the teams ticked as right on a quiz question survive a reload, and ticks that are not teams are refused", () => {
  for (const format of ["quiz", "connection"]) {
    let session = createSession(format, samples[format], ["Reds", "Blues", "Greens"]);
    session = hostAction(session, { type: "open", index: 0 });
    session = hostAction(session, { type: "reveal" });
    session = hostAction(session, { type: "mark", index: 0, team: 2 });
    session = hostAction(session, { type: "mark", index: 0, team: 0 });
    const reloaded = savedSession(stored(session));
    assert.deepEqual(rightTeams(reloaded), [0, 2]);
    // Scored, the ticks are kept with the round, so taking the score back shows them again after a reload.
    const scored = savedSession(stored(hostAction(reloaded, { type: "tally", next: true })));
    assert.deepEqual(scored.teams.map(({ score }) => score), format === "quiz" ? [100, 0, 100] : [300, 0, 300]);
    assert.deepEqual(rightTeams(hostAction(scored, { type: "undo" })), [0, 2]);

    for (const right of [[3], [-1], [0, 0], ["0"], [0.5], "0", { 0: true }, null]) {
      assert.equal(savedSession({ ...stored(session), current: { ...session.current, right } }), null, JSON.stringify(right));
    }
  }
});

test("a game of nine players is kept, and one with more players than that is not opened", () => {
  const names = (count) => Array.from({ length: count }, (_, index) => `Player ${index + 1}`);
  for (const format of ["board", "quiz", "connection"]) {
    let session = hostAction(createSession(format, samples[format], names(9)), { type: "open", index: 0 });
    if (format === "board") session = { ...session, picker: 8 };
    else session = hostAction(hostAction(session, { type: "reveal" }), { type: "mark", index: 0, team: 8 });
    const reloaded = savedSession(stored(session));
    assert.equal(reloaded?.teams.length, 9, format);
    assert.equal(format === "board" ? reloaded.picker : rightTeams(reloaded)[0], 8, format);
    assert.equal(savedSession(stored(createSession(format, samples[format], names(10)))), null, format);
  }
});

test("saves from older builds keep working", () => {
  const revealed = { ...stored(createSession("board", samples.board, ["A", "B"])), current: { index: 0, revealed: true, clues: 1 } };
  assert.ok(savedSession(revealed));

  const { id, ...withoutNewerFields } = stored(createSession("quiz", samples.quiz, ["A", "B"]));
  assert.ok(savedSession(withoutNewerFields));

  // A game saved while a team could hold several players kept their number beside its teams, and still opens.
  const shared = savedSession({ ...stored(createSession("board", samples.board, ["Reds", "Blues"])), playerCount: 9 });
  assert.equal(shared?.teams.length, 2);

  const { rounds, recentPrompts, pickedTurn, drinks, twists, lore, ...earlyTruthDare } = stored(createTruthDareSession(["Alex", "Sam"]));
  assert.ok(savedSession(earlyTruthDare));

  // Card games saved before the drinking levels have neither a level nor twists.
  const { drinks: level, steps, ...earlyParty } = stored(createPartySession("never", samples.never, ["Alex", "Sam"]));
  assert.ok(savedSession(earlyParty));
});

test("a game keeps its drinking level and twists across a reload, and only a known level is restored for the device", () => {
  for (const drinks of drinkLevels) {
    const party = savedSession(stored(createPartySession("likely", samples.likely, ["Alex", "Sam"], { drinks })));
    assert.equal(party.drinks, drinks);
    assert.equal(party.steps.length, samples.likely.items.length);
    assert.equal(savedSession(stored(createTruthDareSession(["Alex", "Sam"], { drinks }))).drinks, drinks);
    assert.equal(savedDrinkLevel(drinks), drinks);
  }
  const changed = partyAction(createPartySession("never", samples.never, ["Alex", "Sam"]), { type: "drinks", level: "last" });
  assert.equal(savedSession(stored(changed)).drinks, "last");
  for (const damaged of [undefined, null, "bottomless", 2, ["house"]]) assert.equal(savedDrinkLevel(damaged), "aperitif");
});

test("saved games the screens cannot draw are ignored", () => {
  const board = stored(createSession("board", samples.board, ["A", "B"]));
  const party = stored(createPartySession("likely", samples.likely, ["Alex", "Sam"]));
  const truthDare = stored(createTruthDareSession(["Alex", "Sam"]));
  const unusable = [
    {}, [], "board", 7, true,
    { ...board, format: "charades" },
    { ...board, completed: undefined },
    { ...board, completed: ["first"] },
    { ...board, teams: undefined },
    { ...board, teams: [{ name: "A" }] },
    { ...board, game: samples.quiz },
    { ...board, game: { ...samples.board, categories: samples.board.categories.slice(1) } },
    { ...board, current: { index: 99 } },
    { ...board, last: { round: null, team: 0, points: 100 } },
    { ...party, players: ["Solo"] },
    { ...party, pick: { name: "Alex" } },
    { ...party, game: { title: "Deck", items: [{ prompt: 4 }] } },
    { ...party, drinks: "bottomless" },
    { ...party, steps: "cheers" },
    { ...party, steps: [null, "karaoke"] },
    { ...truthDare, drinks: 3 },
    { ...truthDare, turnOrder: undefined },
    { ...truthDare, turnOrder: ["Someone else"] },
    { ...truthDare, card: { choice: "truth", prompt: { text: "?" } } },
    { ...truthDare, rounds: "many" },
    { ...truthDare, twists: ["double"] },
    { ...truthDare, twists: truthDare.turnOrder.map(() => "dance-off") },
    { ...truthDare, lore: truthDare.turnOrder.map(() => 3) },
    { ...truthDare, completed: [{ choice: "hotseat-ish" }] },
  ];
  for (const value of unusable) assert.equal(savedSession(value), null, JSON.stringify(value).slice(0, 80));
  assert.equal(savedSession(null), null);
});

test("a draft keeps its usable parts and drops the rest", () => {
  const blankItem = structuredClone(samples.board);
  blankItem.categories[2].items[1] = { question: "", answer: "" };
  const draft = { topic: "90s movies", notes: "Jamie ordered five desserts.", difficulty: "hard", game: blankItem };
  assert.deepEqual(savedDraft("board", draft), draft);
  // A board and a quiz remember which way they are built and the host's own facts; no other game has either way.
  const own = { mode: "own", material: "Maja missed her flight.\nJonas ran four marathons.", difficulty: "easy" };
  assert.deepEqual(savedDraft("board", own), own);
  assert.deepEqual(savedDraft("quiz", { ...own, mode: "topics" }), { ...own, mode: "topics" });
  assert.deepEqual(savedDraft("connection", own), { material: own.material, difficulty: "easy" });
  assert.deepEqual(savedDraft("board", { mode: "facts", material: "x".repeat(5001) }), {});
  assert.deepEqual(savedDraft("quiz", { mode: 1, material: ["Maja"] }), {});

  assert.deepEqual(savedDraft("quiz", { topic: ["90s"], notes: 4, difficulty: "extreme", game: samples.board, rounds: 99 }), {});
  assert.deepEqual(savedDraft("quiz", { topic: "Space", game: { title: "Half a quiz", items: [] } }), { topic: "Space" });
  assert.deepEqual(savedDraft("truth-dare", { difficulty: "easy", notes: "Snack suitcase", rounds: 6 }),
    { difficulty: "easy", notes: "Snack suitcase", rounds: 6 });
  // The Naughty vibe belongs to the card games alone.
  for (const format of ["truth-dare", "never", "likely"]) {
    assert.deepEqual(savedDraft(format, { difficulty: "naughty" }), { difficulty: "naughty" }, format);
  }
  for (const format of ["board", "quiz", "connection"]) assert.deepEqual(savedDraft(format, { difficulty: "naughty" }), {}, format);
  for (const value of [undefined, null, "draft", 3, []]) assert.equal(savedDraft("board", value), undefined);
});

test("only a text roster is restored", () => {
  assert.equal(savedRoster("Alex, Sam"), "Alex, Sam");
  for (const value of [["Alex", "Sam"], { names: "Alex" }, 4, null]) assert.equal(savedRoster(value), "");
});

test("a saved game keeps the language it was written in, and older saves are English", () => {
  const danish = { ...samples.never, language: "da" };
  const session = savedSession(stored(createPartySession("never", danish, ["Alex", "Sam"])));
  assert.equal(gameLanguage(session.game), "da");
  assert.equal(gameLanguage(savedDraft("never", { game: danish }).game), "da");
  assert.equal(gameLanguage(savedSession(stored(createSession("quiz", { ...samples.quiz, language: "ja" }, ["A", "B"]))).game), "ja");

  // Saved before the game spoke several languages, or with a language it does not know.
  const older = savedSession(stored(createPartySession("never", samples.never, ["Alex", "Sam"])));
  assert.equal(gameLanguage(older.game), "en");
  const unknown = savedDraft("likely", { game: { ...samples.likely, language: "klingon" } });
  assert.ok(unknown.game);
  assert.equal(gameLanguage(unknown.game), "en");
  assert.equal(gameLanguage(undefined), "en");
});

test("a Jeopardy game from before the final round still reloads, in play and as a draft", () => {
  // As an earlier build stored it: four by four, with no penalty rule or bet tile.
  let { penalty, timers, betTile, ...session } = createSession("board", legacyBoard, ["A", "B"]);
  for (const action of [{ type: "open", index: 15 }, { type: "reveal" }, { type: "award", team: 0 }]) {
    session = hostAction(session, action);
    assert.equal(savedSession(stored(session))?.id, "saved-game", action.type);
  }
  assert.equal(savedSession({ ...stored(session), completed: [16] }), null);
  const draft = { topic: "90s movies", notes: "", difficulty: "mixed", game: legacyBoard };
  assert.deepEqual(savedDraft("board", draft), draft);
});

test("a game reloads in the middle of the hidden bet and of the final round", () => {
  let session = createSession("board", samples.board, ["A", "B"], { penalty: true, betTile: 7 });
  const steps = [
    { type: "open", index: 7 }, { type: "bet", index: 7, team: 0, amount: 300 }, { type: "reveal" },
    { type: "miss", index: 7, team: 0 }, { type: "open", index: 25, now: 1_700_000_000_000 }, { type: "reveal" },
    { type: "settle", results: [{ bet: 0, right: true }, { bet: 0, right: false }] },
  ];
  for (const action of steps) {
    const next = hostAction(session, action);
    assert.notEqual(next, session, action.type);
    session = next;
    assert.deepEqual(savedSession(stored(session)), stored(session), action.type);
  }
  assert.deepEqual(session.last.changes, [0, 0]);
});

test("a game against the clock reloads with its clock running", () => {
  const start = 1_700_000_000_000;
  let session = createSession("board", samples.board, ["A", "B"], { timers: true, betTile: 7 });
  const steps = [
    { type: "open", index: 1, now: start }, { type: "reveal", now: start + 9000 }, { type: "miss", index: 1, team: 0 },
    { type: "open", index: 2, now: start + 20_000 }, { type: "skip" },
  ];
  for (const action of steps) {
    const next = hostAction(session, action);
    assert.notEqual(next, session, action.type);
    session = next;
    assert.deepEqual(savedSession(stored(session)), stored(session), action.type);
  }
});

test("damaged bet, penalty and final-round values are not handed to the play screen", () => {
  const board = stored(createSession("board", samples.board, ["A", "B"], { betTile: 7 }));
  const round = { index: 7, revealed: false, clues: 1 };
  for (const broken of [
    { ...board, betTile: 25 },
    { ...board, betTile: "seven" },
    { ...board, penalty: "yes" },
    { ...board, timers: 1 },
    { ...board, current: { ...round, index: 1, clock: { from: "now", seconds: 10 } } },
    { ...board, current: { ...round, index: 1, clock: { from: 1_700_000_000_000, seconds: 0 } } },
    { ...board, current: { ...round, index: 1, clock: { from: 1_700_000_000_000, seconds: 9000 } } },
    { ...board, current: { ...round, index: 1, clock: 10 } },
    { ...board, current: { ...round, bet: { team: 2, amount: 100 } } },
    { ...board, current: { ...round, bet: { team: 0, amount: -5 } } },
    { ...board, current: { ...round, bet: "all in" } },
    { ...board, current: { index: 25, revealed: false, clues: 1, startedAt: "soon" } },
    { ...board, current: { index: 26, revealed: false, clues: 1 } },
    { ...board, last: { round: { ...round, index: 25 }, team: null, points: 0, changes: [100] } },
    { ...board, game: { ...samples.board, final: { category: "Only a category" } } },
    { ...board, game: { ...samples.board, final: undefined } },
    { ...board, claims: [1, 0] },
    { ...board, claims: { 3: 2 } },
    { ...board, claims: { 25: 0 } },
    { ...board, claims: { first: 0 } },
    { ...board, picker: 2 },
    { ...board, picker: "A" },
    { ...board, last: { round, team: 0, points: 100, picker: 5 } },
  ]) assert.equal(savedSession(broken), null, JSON.stringify(broken).slice(-90));
});

test("claimed tiles and the player whose turn it is survive a reload", () => {
  let session = createSession("board", samples.board, ["A", "B"], { betTile: 7 });
  for (const action of [
    { type: "open", index: 3 }, { type: "reveal" }, { type: "award", team: 0 },
    { type: "open", index: 4 }, { type: "reveal" }, { type: "skip" },
  ]) {
    session = hostAction(session, action);
    assert.deepEqual(savedSession(stored(session)), stored(session), action.type);
  }
  const reloaded = savedSession(stored(session));
  assert.deepEqual(reloaded.claims, { 3: 0, 4: null });
  assert.equal(reloaded.picker, 0);
  assert.deepEqual(savedSession(stored(hostAction(session, { type: "undo" }))).claims, { 3: 0 });
});

test("a draft keeps its Jeopardy topics when they are usable", () => {
  const topics = ["history", "Our trip to Lisbon"];
  assert.deepEqual(savedDraft("board", { topics }), { topics });
  for (const broken of [["a", "b", "c", "d", "e", "f"], ["history", 3], [" "], ["x".repeat(61)], "history"]) {
    assert.deepEqual(savedDraft("board", { topics: broken, notes: "kept" }), { notes: "kept" });
  }
});

test("a dragon game reloads mid-round, after a bite and at the end, and damaged ones are ignored", () => {
  let game = createDragonSession(["Anna", "Mads", "Sofie"], { rounds: 2, forfeit: true }, ["Roar."]);
  assert.deepEqual(savedSession(stored(game)), stored(game));
  const safe = [...Array(game.teeth).keys()].filter((tooth) => !game.plan[0].bites.includes(tooth) && !Object.values(game.plan[0].tricks).includes(tooth));
  game = dragonAction(game, { type: "pull", tooth: safe[0] });
  assert.deepEqual(savedSession(stored(game)), stored(game));
  game = dragonAction(game, { type: "pass" });
  assert.deepEqual(savedSession(stored(game)), stored(game), "a pass is saved with the pulls");
  game = dragonAction(game, { type: "pull", tooth: game.plan[0].bites[0] });
  assert.equal(dragonState(savedSession(stored(game))).phase, "bitten");
  game = dragonAction(dragonAction(game, { type: "next" }), { type: "pull", tooth: game.plan[1].bites[0] });
  game = dragonAction(game, { type: "next" });
  assert.equal(dragonState(savedSession(stored(game))).phase, "over");

  const fresh = stored(createDragonSession(["Anna", "Mads"], {}, []));
  for (const broken of [
    { ...fresh, teeth: 10 },
    { ...fresh, players: ["Anna", "Anna"] },
    { ...fresh, temper: "volcanic" },
    { ...fresh, tricks: ["laser"] },
    { ...fresh, plan: fresh.plan.slice(1) },
    { ...fresh, plan: fresh.plan.map(() => ({ bites: [99], tricks: {} })) },
    { ...fresh, plan: fresh.plan.map(({ bites }) => ({ bites, tricks: { gold: bites[0] } })) },
    { ...fresh, plan: fresh.plan.map(({ bites }) => ({ bites, tricks: { gold: (bites[0] + 1) % 11, fire: (bites[0] + 1) % 11 } })) },
    { ...fresh, stings: fresh.stings.slice(1) },
    { ...fresh, stings: fresh.stings.map(() => "boom") },
    { ...fresh, stings: "double" },
    { ...fresh, pulls: [{ tooth: 0, player: "Mads" }] },
    { ...fresh, pulls: "none" },
    { ...fresh, pulls: [{ pass: "yes", player: "Anna" }] },
    { ...fresh, pulls: [{ pass: true, tooth: 0, player: "Anna" }] },
    { ...fresh, started: 3 },
    { ...fresh, forfeits: [7] },
    { ...fresh, language: "klingon" },
  ]) assert.equal(savedSession(broken), null);
  assert.equal(savedSession({ ...fresh, stings: fresh.stings.map(() => "splash") }).stings[0], "splash");
  // A game saved before the upper jaw has six teeth and no stings, and still plays; its teeth stay six.
  const { stings, ...early } = fresh;
  const six = { ...early, teeth: 6, plan: early.plan.map(() => ({ bites: [2], tricks: { gold: 4 } })) };
  assert.deepEqual(savedSession(six), six);
  assert.deepEqual(savedSession({ ...six, pulls: [{ tooth: 5, player: "Anna" }] }).pulls, [{ tooth: 5, player: "Anna" }]);
  assert.equal(savedSession({ ...six, pulls: [{ tooth: 7, player: "Anna" }] }), null, "no upper teeth in an earlier game");
  assert.equal(savedSession({ ...six, plan: six.plan.map(() => ({ bites: [8], tricks: {} })) }), null);
  // A game saved before it remembered its language still plays.
  const { language, ...unmarked } = fresh;
  assert.equal(language, "en");
  assert.deepEqual(savedSession(unmarked), unmarked);
});

test("a dragon game's settings are kept as a draft when they are usable", () => {
  assert.deepEqual(savedDraft("dragon", { teeth: 8, rounds: 4, temper: "grumpy", tricks: ["gold"], forfeit: true, forfeitText: "Roar" }),
    { rounds: 4, temper: "grumpy", tricks: ["gold"], forfeit: true, forfeitText: "Roar" }, "the dragon's teeth are no longer a setting");
  assert.deepEqual(savedDraft("dragon", { teeth: 40, rounds: 20, temper: "?", tricks: ["laser"], forfeit: "yes", forfeitText: 3 }), {});
});

test("a round in play with a broken clue count, answer flag or buzzer is not opened", () => {
  let session = createSession("connection", samples.connection, ["Reds", "Blues"]);
  session = hostAction(session, { type: "open", index: 0 });
  assert.ok(savedSession(stored(session)));
  for (const patch of [{ clues: "two" }, { clues: 0 }, { clues: 4 }, { clues: 1.5 }, { clues: null }, { revealed: "yes" }, { revealed: 1 }]) {
    assert.equal(savedSession({ ...stored(session), current: { ...session.current, ...patch } }), null, JSON.stringify(patch));
  }
  // A connection round is worth less with every clue shown: without the count it would be worth "NaN" points.
  assert.equal(savedSession({ ...stored(session), current: { index: 0 } }), null);
  // A quiz question does not use either field, so one saved without them still opens.
  const quiz = hostAction(createSession("quiz", samples.quiz, ["Reds", "Blues"]), { type: "open", index: 0 });
  assert.ok(savedSession({ ...stored(quiz), current: { index: 0 } }));

  // A Jeopardy round saved while the game had buzzers still opens, unless who buzzed is broken.
  let board = createSession("board", samples.board, ["Reds", "Blues"]);
  board = hostAction(board, { type: "open", index: 0 });
  board = { ...board, current: { ...board.current, buzzedTeam: 1, missedTeams: [0] } };
  assert.equal(savedSession(stored(board)).current.buzzedTeam, 1);
  for (const patch of [{ buzzedTeam: 2 }, { buzzedTeam: "1" }, { missedTeams: [5] }, { missedTeams: ["0"] }]) {
    assert.equal(savedSession({ ...stored(board), current: { ...board.current, ...patch } }), null, JSON.stringify(patch));
  }
});

test("a quiz or connection game that was not played in order is not opened", () => {
  for (const format of ["quiz", "connection"]) {
    let session = createSession(format, samples[format], ["Reds", "Blues"]);
    const items = samples[format].items.length;
    session = hostAction(session, { type: "open", index: 0 });
    session = hostAction(hostAction(session, { type: "reveal", index: 0 }), { type: "tally", index: 0, next: true });
    assert.deepEqual(session.completed, [0]);
    assert.equal(session.current.index, 1);
    assert.ok(savedSession(stored(session)));
    // Questions that were skipped over, answered twice or never asked, and a question in play that is not the next one:
    // nothing could be opened after any of these, and the game would never end.
    for (const patch of [
      { completed: [1] }, { completed: [0, 0] }, { completed: [1, 0] },
      { completed: Array.from({ length: items + 1 }, (_, index) => Math.min(index, items - 1)) },
      { current: { ...session.current, index: 3 } }, { current: { ...session.current, index: 0 } },
    ]) assert.equal(savedSession({ ...stored(session), ...patch }), null, `${format} ${JSON.stringify(patch)}`);
  }
  // A Jeopardy board is played in any order.
  let board = createSession("board", samples.board, ["Reds", "Blues"]);
  board = hostAction(board, { type: "open", index: board.betTile === 7 ? 8 : 7 });
  board = hostAction(board, { type: "skip", index: board.current.index });
  assert.equal(board.completed.length, 1);
  assert.ok(savedSession(stored(board)));
});

test("a Truth or Dare prompt remembers the language it was written in, and an earlier save has none", () => {
  let session = createTruthDareSession(["Alex", "Sam", "Priya"], { rounds: 6 }, () => 0.3);
  session = { ...session, twists: Array(6).fill(null) };
  const written = truthDareAction(session, { type: "reveal", index: 0, choice: "dare", prompt: "Erfinde ein Maskottchen.", source: "live", language: "de" });
  assert.equal(written.card.language, "de");
  assert.ok(savedSession(stored(written)));
  // A language the game does not speak is left out when the prompt is shown, and refused in a save.
  const odd = truthDareAction(session, { type: "reveal", index: 0, choice: "dare", prompt: "Invent a mascot.", source: "live", language: "klingon" });
  assert.equal(odd.card.language, undefined);
  assert.equal(savedSession({ ...stored(written), card: { ...written.card, language: "klingon" } }), null);
  const { language, ...earlier } = written.card;
  assert.ok(savedSession({ ...stored(written), card: earlier }));
});

test("a sale of Under the Hammer survives a reload at every step", () => {
  const own = readLots("Mads’s first car; 12,000 kr\nA round at the bar: €64.50").lots;
  let sale = createAuctionSession(["Anna", "Mads", "Sofie"], { rounds: 4, ownLots: own, drinks: "last", language: "da" }, english.auction);
  assert.equal(savedSession(stored(sale))?.id, "saved-game");
  const steps = [
    { type: "bid", amount: 5000 }, { type: "pass" }, { type: "undo" }, { type: "bid", amount: 120000 }, { type: "bid", amount: 7 },
    { type: "hammer" }, { type: "drinks", level: "dry" }, { type: "next" }, { type: "undo" }, { type: "next" },
    { type: "pass" }, { type: "pass" }, { type: "pass" }, { type: "hammer" }, { type: "next" },
  ];
  for (const action of steps) {
    sale = auctionAction(sale, action);
    const opened = savedSession(stored(sale));
    assert.equal(opened?.id, "saved-game", action.type);
    assert.deepEqual(auctionState(opened), auctionState(sale), action.type);
  }
  assert.equal(sale.log.length, 2);
  // A sale from another build of the game, or one that was tampered with, is not opened.
  assert.equal(savedSession(stored({ ...sale, lots: sale.lots.slice(1) })), null);
  assert.equal(savedSession(stored({ ...sale, bids: [1, 1] })), null);
  assert.equal(savedSession(stored({ ...sale, language: "xx" })), null);
});

test("a game left on a device from before it was taken out of the site is not opened", () => {
  const calendar = { format: "advent", players: ["Anna", "Ben"], drinks: 1, language: "en", layout: [...Array(24).keys()],
    doors: Array.from({ length: 24 }, (_, index) => (index === 23 ? { kind: "finale", question: "When?", answer: "1984" } : { kind: "gift" })),
    log: [], open: false, revealed: false };
  assert.equal(savedSession(calendar), null);
  const countdown = { format: "midnight", players: ["Anna", "Ben"], drinks: 1, language: "en", hours: 1, year: 2026,
    cards: [...Array.from({ length: 12 }, () => ({ kind: "toast", text: "To the night." })), { kind: "midnight" }], log: [], revealed: false };
  assert.equal(savedSession(countdown), null);
  // Quiz of the Year was played on the quiz's own screen: twelve questions, each with the month it was from.
  const items = Array.from({ length: 12 }, (_, index) => ({ question: `Question ${index + 1}?`, options: ["A", "B", "C", "D"], correct: 0, story: "So it was." }));
  const quiz = createSession("quiz", { title: "That Was 2026", items, steps: Array(12).fill(1) }, ["Anna", "Ben"]);
  assert.equal(savedSession({ ...quiz, format: "year" }), null);
});

test("the impostor table rejects broken roles, decks, impossible votes and invalid handovers", () => {
  const game = stored(dealImpostor(["Alma", "Viggo", "Freja"], { pack: "food", language: "en" }, english.impostor));
  assert.deepEqual(savedSession(game), game);
  for (const patch of [
    { players: ["A", "B"] }, { players: ["A", "B", "a"] }, { counts: [1, 0, 0] },
    { spy: 3 }, { starter: -1 }, { pack: "mix", category: "custom" }, { category: "places" },
    { word: "" }, { custom: ["oops"] }, { seen: [] }, { language: "xx" }, { step: 9 },
    { clue: 0 }, { step: 3, clue: -1 }, { step: 3, clue: 3 }, { step: 3, clue: 1.5 },
    { step: 5, counts: [1, 0, 0] }, { step: 7, counts: [0, 3, 0] },
  ]) assert.equal(savedSession({ ...game, ...patch }), null, JSON.stringify(patch));
});

test("the impostor setup keeps only local pack settings, never a private card or ballot", () => {
  const draft = { pack: "custom", text: "Pool, beach, cafe, pier", hint: "Holiday" };
  assert.deepEqual(savedDraft("impostor", { ...draft, spy: 1, choice: 2 }), draft);
  assert.deepEqual(savedDraft("impostor", { pack: "unknown", text: 0, hint: "X".repeat(41) }),
    { pack: "mix", text: "", hint: "" });
});

test("the words a device has had in The Impostor are read, or start again when they are no use", () => {
  assert.deepEqual(savedSeenWords(["Pizza", "Penguin"]), ["Pizza", "Penguin"]);
  for (const bad of [null, "Pizza", [1], ["x".repeat(41)], Array(601).fill("Pizza")]) assert.deepEqual(savedSeenWords(bad), []);
});

test("the friends quiz keeps a partial bonus draft and ignores invalid sessions", () => {
  const draft = { rounds: 2, bonus: ["Next trip?", "Berlin", "", ""] };
  assert.deepEqual(savedDraft("friends", { ...draft, answer: 2 }), draft);
  assert.deepEqual(savedDraft("friends", { rounds: 7, bonus: [null] }), { rounds: 1, bonus: ["", "", "", ""] });
  const session = stored({ format: "friends", players: ["Alex", "Sam"], rounds: 1, bonus: null,
    deck: [0, 1], seen: [0, 1], log: [], language: "en", answer: null, revealed: false });
  assert.deepEqual(savedSession(session), session);
  for (const patch of [
    { players: ["Alma", "alma"] }, { language: "xx" }, { deck: [0, 0] }, { deck: [1, 24] },
    { pending: [] }, { answer: 1, pending: [1] }, { answer: 0, revealed: true, pending: [0] },
    { answer: 1, revealed: true, pending: [1, 1] }, { answer: 1, revealed: true, pending: [2] },
    { revealed: true }, { answer: 3 }, { bonus: draft.bonus }, { log: [[0]] },
    { log: [[], []], answer: 0 }, { log: [[], [], []] }, { seen: [1, 1] },
  ]) assert.equal(savedSession({ ...session, ...patch }), null);
});


test("a Jeopardy correction and its undo survive reload", () => {
  const board = createSession("board", samples.board, ["A", "B"]);
  const saved = stored(hostAction(board, { type: "adjust", team: 1, points: -25 }));
  const restored = savedSession(saved);
  assert.equal(restored.teams[1].score, -25);
  assert.deepEqual(hostAction(restored, { type: "undo" }).teams, board.teams);
  for (const adjustment of [null, { team: 4, before: 0 }, { team: 1, before: "0" }]) {
    assert.equal(savedSession({ ...saved, adjustment }), null);
  }
});
