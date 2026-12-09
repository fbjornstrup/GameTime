import assert from "node:assert/strict";
import test from "node:test";
import {
  besideFriend, biteSting, canUndo, createDragonSession, dragonAction, dragonFinished, dragonMood, dragonSoundFor,
  dragonState, dragonStings, dragonSummary, dragonTeeth, lowerTeeth, playableTricks, readForfeits, toothKind, tugLength,
} from "../src/dragon.mjs";
import {
  dragonShape, eyes, lipCover, mostSeats, narrowestDragon, nearestTooth, nostrils, seatSpots, stepTooth, toothSpots,
} from "../src/dragon-art.mjs";

// A repeatable stand-in for Math.random.
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const players = ["Anna", "Mads", "Sofie"];
const ready = ["Roar.", "Bow to the dragon.", "Hum a soundtrack."];

// A session with a known plan: in every round tooth 0 bites, tooth 1 is gold, 2 is fire and 3 is a tail swish,
// which leaves teeth 4 to 10 safe. (A planned round hides two tricks; three make the tests shorter.)
function known(options = {}) {
  const session = createDragonSession(players, { rounds: 3, ...options }, ready, sequence(4));
  return { ...session, plan: session.plan.map(() => ({ bites: [0], tricks: { gold: 1, fire: 2, swish: 3 } })) };
}

const act = (session, ...actions) => actions.reduce(dragonAction, session);
const pull = (tooth) => ({ type: "pull", tooth });

test("a new game plans every round at the start: the biting teeth and the trick teeth", () => {
  const session = createDragonSession(players, { rounds: 6, temper: "grumpy" }, ready, sequence(9));
  assert.equal(session.teeth, dragonTeeth);
  assert.equal(session.plan.length, 6);
  for (const round of session.plan) {
    assert.equal(round.bites.length, 2);
    const tricks = Object.values(round.tricks);
    assert.equal(tricks.length, 2, "two trick teeth a round in a full mouth");
    assert.ok([...round.bites, ...tricks].every((tooth) => tooth >= 0 && tooth < dragonTeeth));
    assert.equal(new Set([...round.bites, ...tricks]).size, 4, "a tooth is one thing only");
  }
  const everywhere = new Set(Array.from({ length: 40 }, (_, seed) => createDragonSession(players, {}, ready, sequence(seed)))
    .flatMap((game) => game.plan.flatMap((round) => round.bites)));
  assert.equal(everywhere.size, dragonTeeth, "any tooth can bite, in either jaw");
  const small = createDragonSession(players, { tricks: ["gold"] }, ready, sequence(2));
  assert.ok(small.plan.every((round) => round.bites.length === 1 && Object.keys(round.tricks).join() === "gold"));
  const plain = createDragonSession(players, { tricks: [] }, ready, sequence(2));
  assert.ok(plain.plan.every((round) => !Object.keys(round.tricks).length));
  assert.throws(() => createDragonSession(["Solo"]), RangeError);
});

test("the friends take turns, a bite ends the round and the next friend opens the next one", () => {
  let session = known();
  let state = dragonState(session);
  assert.equal(state.phase, "pull");
  assert.equal(state.puller, "Anna");
  assert.equal(state.left, dragonTeeth);
  assert.deepEqual(state.gone, []);
  session = act(session, pull(4), pull(9));
  state = dragonState(session);
  assert.equal(state.puller, "Sofie");
  assert.deepEqual(state.pulled, [4, 9]);
  assert.equal(state.left, 9);
  // The same tooth cannot be pulled twice, and the dragon has no twelfth tooth.
  assert.equal(act(session, pull(9)), session);
  assert.equal(act(session, pull(dragonTeeth)), session);
  session = act(session, pull(0));
  state = dragonState(session);
  assert.equal(state.phase, "bitten");
  assert.deepEqual(state.bitten, ["Sofie"]);
  assert.deepEqual(state.gone, [4, 9], "the teeth that were out when the dragon bit");
  assert.equal(state.last.kind, "bite");
  assert.equal(state.round, 0);
  assert.equal(act(session, pull(3)), session, "nobody pulls while the dragon has bitten");
  session = act(session, { type: "next" });
  state = dragonState(session);
  assert.equal(state.phase, "pull");
  assert.equal(state.round, 1);
  assert.equal(state.puller, "Anna");
  assert.equal(state.left, dragonTeeth, "the teeth grow back");
  assert.deepEqual(state.gone, []);
});

test("trick teeth: gold picks the next friend, a tail swish turns the order round", () => {
  let session = act(known(), pull(1));
  let state = dragonState(session);
  assert.equal(state.last.kind, "gold");
  assert.ok(state.pick);
  assert.equal(act(session, pull(5)), session, "the pick comes first");
  assert.equal(act(session, { type: "pick", name: "Anna" }), session, "not yourself");
  session = act(session, { type: "pick", name: "Sofie" });
  state = dragonState(session);
  assert.equal(state.pick, false);
  assert.equal(state.puller, "Sofie");
  // Sofie swishes the tail: the turn goes back the other way, to Mads.
  session = act(session, pull(3));
  state = dragonState(session);
  assert.equal(state.direction, -1);
  assert.equal(state.puller, "Mads");
  session = act(session, pull(2));
  state = dragonState(session);
  assert.equal(state.last.kind, "fire");
  assert.equal(state.puller, "Anna");
  assert.deepEqual(state.tally.Anna, { pulled: 1, bitten: 0, tricks: 1, passed: 0 });
});

test("passing is always fine: the turn moves on and no tooth comes out", () => {
  const start = known();
  let session = act(start, { type: "pass" });
  let state = dragonState(session);
  assert.equal(state.puller, "Mads");
  assert.equal(state.left, dragonTeeth);
  assert.equal(state.last.kind, "pass");
  assert.equal(state.tally.Anna.passed, 1);
  assert.deepEqual(state.pulled, []);
  assert.deepEqual(act(session, { type: "undo" }), start);
  assert.equal(dragonSoundFor({ ...start, id: "game" }, { ...session, id: "game" }), "pass");
  // Not while the golden tooth's finder picks, and not after a bite.
  const picking = act(start, pull(1));
  assert.equal(act(picking, { type: "pass" }), picking);
  const bitten = act(start, pull(0));
  assert.equal(act(bitten, { type: "pass" }), bitten);
  // A pass that opens a round is taken back before the round itself is.
  const opened = act(bitten, { type: "next" });
  const passed = act(opened, { type: "pass" });
  assert.equal(dragonState(passed).puller, "Sofie");
  assert.deepEqual(act(passed, { type: "undo" }), opened);
  assert.deepEqual(act(opened, { type: "undo" }), bitten);
  // After a tail swish a pass goes the way the turn goes.
  session = act(start, pull(3), { type: "pass" });
  assert.equal(dragonState(session).puller, "Mads");
  assert.equal(dragonState({ ...start, pulls: [{ pass: true, tooth: 4, player: "Anna" }] }), null, "a pass pulls no tooth");
});

test("undo takes back the last pull, a pick, or the start of a round, and a reload is quiet", () => {
  const start = known();
  const pulled = act(start, pull(1));
  const picked = act(pulled, { type: "pick", name: "Mads" });
  assert.deepEqual(act(picked, { type: "undo" }), pulled);
  assert.deepEqual(act(pulled, { type: "undo" }), start);
  const bitten = act(start, pull(0));
  const opened = act(bitten, { type: "next" });
  assert.deepEqual(act(opened, { type: "undo" }), bitten);
  assert.deepEqual(act(bitten, { type: "undo" }), start);
  assert.equal(canUndo(start), false);
  assert.equal(canUndo(bitten), true);

  const withId = (session) => ({ ...session, id: "game" });
  assert.equal(dragonSoundFor(withId(start), withId(act(start, pull(5)))), "pull");
  assert.equal(dragonSoundFor(withId(start), withId(bitten)), "bite");
  assert.equal(dragonSoundFor(withId(start), withId(pulled)), "gold");
  assert.equal(dragonSoundFor(withId(bitten), withId(opened)), "regrow");
  assert.equal(dragonSoundFor(withId(bitten), withId(start)), null, "an undo is quiet");
  assert.equal(dragonSoundFor(null, withId(bitten)), null, "a reload is quiet");
});

test("the game ends after the last round's bite, with who was bitten most and who pulled most", () => {
  let session = known({ rounds: 2 });
  session = act(session, pull(5), pull(0), { type: "next" }, pull(4), pull(5), pull(0));
  let state = dragonState(session);
  assert.equal(state.phase, "bitten");
  assert.equal(dragonFinished(session), false);
  session = act(session, { type: "next" });
  state = dragonState(session);
  assert.equal(state.phase, "over");
  assert.ok(dragonFinished(session));
  assert.equal(act(session, { type: "undo" }), session);
  const summary = dragonSummary(session, state);
  // Mads was bitten in the first round, so Sofie opened the second.
  assert.deepEqual(summary.rows.map(({ name, pulled, bitten }) => [name, pulled, bitten]),
    [["Anna", 2, 0], ["Mads", 0, 2], ["Sofie", 1, 0]]);
  assert.equal(summary.favourite, "Mads");
  assert.equal(summary.steadiest, "Anna");
  assert.equal(summary.teeth, 3);
});

test("the dragon grows restless as the safe teeth run out", () => {
  let session = known();
  assert.equal(dragonMood(dragonState(session)), "calm");
  session = act(session, pull(4), pull(5), pull(6), pull(7), pull(8));
  assert.equal(dragonMood(dragonState(session)), "calm", "one tooth in six");
  session = act(session, pull(9));
  assert.equal(dragonMood(dragonState(session)), "restless", "one in five");
  session = act(session, pull(10), pull(2));
  assert.equal(dragonMood(dragonState(session)), "restless");
  session = act(session, pull(3));
  assert.equal(dragonState(session).left, 2);
  assert.equal(dragonMood(dragonState(session)), "furious");
  let grumpy = { ...known(), plan: known().plan.map((round) => ({ ...round, bites: [0, 5] })) };
  assert.equal(dragonMood(dragonState(grumpy)), "restless", "two biting teeth in eleven");
  grumpy = act(grumpy, pull(4), pull(6), pull(7), pull(8), pull(9), pull(10));
  assert.equal(dragonMood(dragonState(grumpy)), "furious", "two in five");
});

test("a tapped tooth is tugged longer as the odds of a bite grow, and not at all when nothing can be pulled", () => {
  let session = known();
  const first = tugLength(dragonState(session));
  assert.ok(first >= 400 && first <= 600, `a calm pull keeps the table waiting briefly (${first} ms)`);
  session = act(session, pull(4), pull(5), pull(6), pull(7), pull(8), pull(9), pull(10), pull(2), pull(3));
  const late = tugLength(dragonState(session));
  assert.ok(late > first && late <= 1000, `the last teeth take longer, never more than a second (${late} ms)`);
  assert.equal(tugLength(dragonState(act(session, pull(1)))), 0, "the golden tooth's finder picks before anyone pulls");
  assert.equal(tugLength(dragonState(act(session, pull(0)))), 0, "nothing to pull after a bite");
});

// Whether a point lies inside a polygon.
function inside([x, y], polygon) {
  let within = false;
  for (let index = 0, before = polygon.length - 1; index < polygon.length; before = index++) {
    const [ax, ay] = polygon[index];
    const [bx, by] = polygon[before];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) within = !within;
  }
  return within;
}

test("every tooth, upper and lower, has ground of its own wide enough for a finger on a phone", () => {
  const spots = toothSpots();
  assert.equal(spots.length, dragonTeeth);
  assert.deepEqual(spots.map(({ index }) => index), [...Array(dragonTeeth).keys()]);
  assert.ok(spots.slice(0, lowerTeeth).every(({ jaw }) => jaw === "lower"), "the lower teeth come first, as in earlier games");
  assert.ok(spots.slice(lowerTeeth).every(({ jaw }) => jaw === "upper"));
  const tall = narrowestDragon / dragonShape;
  for (const spot of spots) {
    const { core, box, area } = spot;
    assert.ok((core.right - core.left) / 100 * narrowestDragon >= 44, `tooth ${spot.index} leaves a finger 44 px across`);
    assert.ok((core.bottom - core.top) / 100 * tall >= 44, `tooth ${spot.index} leaves a finger 44 px down`);
    const corners = [[core.left + 0.05, core.top + 0.05], [core.right - 0.05, core.top + 0.05],
      [core.left + 0.05, core.bottom - 0.05], [core.right - 0.05, core.bottom - 0.05]];
    assert.ok(corners.every((corner) => inside(corner, area)), `tooth ${spot.index}'s finger room is its own ground`);
    for (const point of [spot.tip, spot.body, [spot.x, spot.y]]) {
      const owners = spots.filter((other) => inside(point, other.area)).map(({ index }) => index);
      assert.deepEqual(owners, [spot.index], `a finger on tooth ${spot.index} pulls tooth ${spot.index}`);
    }
    assert.ok(area.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), "inside the picture");
    assert.ok(area.every(([x, y]) => x >= box.left - 0.01 && x <= box.left + box.width + 0.01 &&
      y >= box.top - 0.01 && y <= box.top + box.height + 0.01), "the box holds the ground");
    // An upper tooth hangs down from the lip, a lower one stands up from its socket.
    assert.ok(spot.jaw === "upper" ? spot.tip[1] > spot.y : spot.tip[1] < spot.y);
  }
  // No spot in the mouth belongs to two teeth.
  for (let x = 10.05; x < 90; x += 0.5) {
    for (let y = 30.05; y < 72; y += 0.5) {
      assert.ok(spots.filter((spot) => inside([x, y], spot.area)).length <= 1, `two teeth share ${x}, ${y}`);
    }
  }
  // The face above the lip is no tooth's ground: a poke on the nose or an eye pulls nothing.
  for (const point of [...nostrils, ...eyes, [50, 38], [50, 33], [38, 37], [62, 37]]) {
    assert.deepEqual(spots.filter((spot) => inside(point, spot.area)), [], `${point} on the dragon's face pulls a tooth`);
  }
  // The lip that covers the upper teeth's roots is a closed strip above their tips.
  assert.ok(spots.slice(lowerTeeth).every((spot) => inside([spot.x, spot.y - 1], lipCover) && !inside(spot.tip, lipCover)));
  // A game saved before the upper jaw shows the six lower teeth only.
  assert.deepEqual(toothSpots(lowerTeeth).map(({ jaw }) => jaw), Array(lowerTeeth).fill("lower"));
});

test("the arrow keys walk along a jaw and across to the other, past the teeth that are out", () => {
  const spots = toothSpots();
  const all = spots.map(({ index }) => index);
  assert.equal(stepTooth(spots, 0, "ArrowRight", all), 1);
  assert.equal(stepTooth(spots, 0, "ArrowLeft", all), null);
  assert.equal(stepTooth(spots, 5, "ArrowRight", all), null);
  assert.equal(stepTooth(spots, 1, "ArrowRight", all.filter((index) => index !== 2)), 3, "over a gap");
  assert.equal(stepTooth(spots, 6, "ArrowRight", all), 7);
  assert.equal(stepTooth(spots, 10, "ArrowLeft", all), 9);
  assert.equal(stepTooth(spots, 0, "ArrowUp", all), 6, "to the upper tooth above");
  assert.equal(stepTooth(spots, 5, "ArrowUp", all), 10);
  assert.equal(stepTooth(spots, 8, "ArrowDown", all.filter((index) => index !== 2)), 3);
  assert.equal(stepTooth(spots, 8, "ArrowUp", all), null);
  assert.equal(stepTooth(spots, 2, "ArrowDown", all), null);
  assert.equal(stepTooth(spots, 2, "ArrowUp", all.slice(0, lowerTeeth)), null, "no upper teeth left");
  assert.equal(stepTooth(spots, 2, "Enter", all), null);
  // After a pull the keyboard's place goes to the nearest tooth still in.
  assert.equal(nearestTooth(spots, 6, all.filter((index) => index !== 6)), 7);
  assert.ok([0, 1].includes(nearestTooth(spots, 6, all.slice(0, lowerTeeth))));
  assert.equal(nearestTooth(spots, 3, [3]), null);
  assert.equal(nearestTooth(spots, 3, [3, 9]), 9);
});

test("the friends sit round the table in turn order: down the left side and back up the right", () => {
  for (let count = 2; count <= mostSeats; count++) {
    const seats = seatSpots(count);
    assert.equal(seats.length, count);
    const left = seats.filter(({ side }) => side < 0);
    const right = seats.filter(({ side }) => side > 0);
    assert.equal(left.length, Math.ceil(count / 2));
    assert.deepEqual(seats, [...left, ...right], "the left side comes first");
    assert.deepEqual(left.map(({ down }) => down), left.map(({ down }) => down).sort((a, b) => a - b), "down the left");
    assert.deepEqual(right.map(({ down }) => down), right.map(({ down }) => down).sort((a, b) => b - a), "up the right");
    for (const cards of [left, right]) {
      for (const [row, card] of cards.entries()) {
        const next = cards[row + 1];
        if (next) assert.ok(Math.abs(next.down - card.down) >= card.tall, "cards on a side never overlap");
        assert.ok(card.across + card.wide / 2 <= 1, "a card stays clear of the dragon");
        assert.ok(card.down - card.tall / 2 > 8 && card.down + card.tall / 2 < 92, "and on the felt");
      }
    }
  }
  // The design's own table of four, and its smaller ones.
  assert.deepEqual(seatSpots(4).map(({ corner }) => corner), ["tl", "bl", "br", "tr"]);
  assert.deepEqual(seatSpots(3).map(({ corner }) => corner), ["tl", "bl", "br"]);
  assert.deepEqual(seatSpots(2).map(({ corner }) => corner), ["bl", "br"]);
  assert.equal(seatSpots(5)[0].corner, null, "a phone seats four");
  assert.equal(seatSpots(mostSeats + 1), null, "a larger party is a row of names");
});

test("forfeits mix the host's own lines with the ready-made ones, planned one a round", () => {
  assert.deepEqual(readForfeits("- Sing a line\n\n2. Do a roar\nSing a line\n...\n"), ["Sing a line", "Do a roar"]);
  // A line too long for the table ends at a word, with an ellipsis.
  const [long] = readForfeits(`Do your best impression of ${"a very sleepy dragon ".repeat(8)}`);
  assert.ok(long.length <= 120 && long.endsWith("…") && !long.endsWith(" …"), long);
  assert.ok("a very sleepy dragon".split(" ").some((word) => long.endsWith(`${word}…`)), "no word is cut in two");
  assert.equal(readForfeits("x".repeat(300))[0].length, 120);
  // One line of the host's own is one bite's forfeit, not every bite's: ours fill the other rounds.
  for (let seed = 0; seed < 40; seed++) {
    const { forfeits } = createDragonSession(players, { forfeit: true, ownForfeits: ["Dance"], rounds: 3 }, ready, sequence(seed));
    assert.equal(forfeits.length, 3);
    assert.equal(forfeits.filter((line) => line === "Dance").length, 1, forfeits.join(" | "));
    assert.equal(new Set(forfeits).size, 3, "nothing twice while the lists last");
    assert.ok(forfeits.every((line) => line === "Dance" || ready.includes(line)));
  }
  // A line for every round and the game is the host's own; with more lines than rounds, none of ours either.
  const three = ["Dance", "Hum a tune", "Bow to the table"];
  assert.deepEqual([...createDragonSession(players, { forfeit: true, ownForfeits: three, rounds: 3 }, ready, sequence(2)).forfeits].sort(), [...three].sort());
  const five = [...three, "Tell a joke", "Do a roar"];
  const some = createDragonSession(players, { forfeit: true, ownForfeits: five, rounds: 3 }, ready, sequence(3)).forfeits;
  assert.ok(some.length === 3 && new Set(some).size === 3 && some.every((line) => five.includes(line)), some.join(" | "));
  // A line of the host's that is also one of ours counts once, and a long game starts over only when all are used.
  const marathon = createDragonSession(players, { forfeit: true, ownForfeits: ["Dance", ready[0]], rounds: 12 }, ready, sequence(4)).forfeits;
  const all = new Set(["Dance", ...ready]);
  assert.equal(marathon.length, 12);
  assert.equal(new Set(marathon.slice(0, all.size)).size, all.size);
  assert.ok(marathon.every((line) => all.has(line)));
  assert.deepEqual(createDragonSession(players, { forfeit: true, ownForfeits: ["Dance"], rounds: 3 }, [], sequence(1)).forfeits, ["Dance", "Dance", "Dance"]);
  const ours = createDragonSession(players, { forfeit: true, rounds: 3 }, ready, sequence(1));
  assert.deepEqual([...ours.forfeits].sort(), [...ready].sort(), "no repeats while the list lasts");
  assert.equal(createDragonSession(players, { rounds: 3 }, ready, sequence(1)).forfeits, null);
});

test("saved pulls that do not fit the game are refused", () => {
  const session = known();
  assert.equal(dragonState({ ...session, pulls: [{ tooth: 5, player: "Mads" }] }), null, "out of turn");
  assert.equal(dragonState({ ...session, pulls: [{ tooth: 5, player: "Anna" }, { tooth: 5, player: "Mads" }] }), null, "twice");
  assert.equal(dragonState({ ...session, pulls: [{ tooth: 0, player: "Anna" }, { tooth: 5, player: "Mads" }] }), null, "after a bite");
  assert.equal(dragonState({ ...session, started: 2 }), null, "a round opened without a bite");
  assert.equal(dragonState({ ...session, pulls: [{ tooth: 1, player: "Anna", next: "Anna" }] }), null, "picks itself");
  assert.equal(toothKind({ bites: [3], tricks: { gold: 4 } }, 4), "gold");
});

test("some bites sting: never the first round's, never two rounds running, and none on a dry night", () => {
  let kinds = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const rounds = 1 + seed % 12;
    const game = createDragonSession(players, { rounds }, ready, sequence(seed));
    assert.equal(game.stings.length, rounds);
    assert.equal(game.stings[0], null, "the first bite is a plain one");
    assert.ok(game.stings.every((sting) => sting === null || dragonStings.includes(sting)));
    assert.ok(game.stings.every((sting, round) => !sting || !game.stings[round - 1]), "never two running");
    const stung = game.stings.filter(Boolean);
    if (rounds >= 3) assert.ok(stung.length >= 1, "a game of three rounds has at least one");
    assert.ok(stung.length <= Math.ceil(rounds / 2));
    // Every kind has its turn before one comes back.
    stung.slice(0, dragonStings.length).forEach((sting, index, first) => assert.equal(first.indexOf(sting), index));
    kinds = new Set([...kinds, ...stung]);
    for (const [round, sting] of game.stings.entries()) {
      assert.equal(biteSting(game, round), sting);
      assert.equal(biteSting(game, round, true), null, "a dry night has no stings");
    }
  }
  assert.deepEqual([...kinds].sort(), [...dragonStings].sort());
  const { stings, ...early } = known();
  assert.equal(biteSting(early, 1), null, "a game saved before the stings has none");
  assert.equal(biteSting({ ...early, stings: [null, "boom", null] }, 1), null);
});

test("the friends beside the bitten one are the two next to them at the table", () => {
  assert.deepEqual(besideFriend(["Anna", "Mads", "Sofie", "Emil"], "Anna"), ["Emil", "Mads"]);
  assert.deepEqual(besideFriend(["Anna", "Mads", "Sofie", "Emil"], "Sofie"), ["Mads", "Emil"]);
  assert.deepEqual(besideFriend(["Anna", "Mads", "Sofie"], "Mads"), ["Anna", "Sofie"]);
  assert.deepEqual(besideFriend(["Anna", "Mads"], "Anna"), ["Mads"], "one neighbour when two play");
  assert.deepEqual(besideFriend(["Anna", "Mads"], "Nobody"), []);
});

test("a game saved before the upper jaw keeps its six lower teeth", () => {
  const { stings, ...early } = known();
  let session = { ...early, teeth: lowerTeeth };
  let state = dragonState(session);
  assert.equal(state.left, lowerTeeth);
  assert.equal(act(session, pull(lowerTeeth)), session, "it has no upper teeth to pull");
  session = act(session, pull(4), pull(5));
  assert.equal(dragonState(session).left, 4);
  assert.equal(dragonMood(dragonState(session)), "restless");
  state = dragonState(act(session, pull(0)));
  assert.equal(state.phase, "bitten");
});

test("between two friends the golden tooth picks for itself and there is no tail swish", () => {
  assert.deepEqual(playableTricks(2), ["gold", "fire"]);
  assert.deepEqual(playableTricks(3), ["gold", "fire", "swish"]);
  for (let seed = 1; seed < 30; seed++) {
    const pair = createDragonSession(["Ann", "Bob"], { rounds: 6 }, ready, sequence(seed));
    assert.ok(pair.plan.every((round) => !("swish" in round.tricks)), "no tail swish for two");
    assert.ok(!pair.tricks.includes("swish"));
  }
  let session = createDragonSession(["Ann", "Bob"], { rounds: 2 }, ready, sequence(3));
  session = { ...session, plan: session.plan.map(() => ({ bites: [0], tricks: { gold: 1, fire: 2 } })) };
  const found = act(session, { type: "pull", tooth: 1 });
  let state = dragonState(found);
  assert.equal(state.last.kind, "gold");
  assert.equal(state.pick, false, "nobody is asked to pick the only other friend");
  assert.equal(state.puller, "Bob");
  assert.deepEqual(found.pulls, [{ tooth: 1, player: "Ann", next: "Bob" }]);
  // Undo takes the tooth and its pick back in one step.
  assert.deepEqual(act(found, { type: "undo" }).pulls, []);
  // A game saved while two friends were still asked to pick plays on.
  const asked = { ...session, pulls: [{ tooth: 1, player: "Ann" }] };
  assert.equal(dragonState(asked).pick, true);
  assert.equal(dragonState(act(asked, { type: "pick", name: "Bob" })).puller, "Bob");
  // With three friends the finder still picks, and Undo takes the pick back first.
  const three = act(known(), { type: "pull", tooth: 1 });
  assert.equal(dragonState(three).pick, true);
  const picked = act(three, { type: "pick", name: "Sofie" });
  assert.equal(dragonState(act(picked, { type: "undo" })).pick, true);
});
