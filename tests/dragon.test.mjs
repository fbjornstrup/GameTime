import assert from "node:assert/strict";
import test from "node:test";
import {
  canUndo, createDragonSession, dragonAction, dragonFinished, dragonMood, dragonSoundFor, dragonState, dragonSummary,
  dragonTeeth, readForfeits, toothKind, tugLength,
} from "../src/dragon.mjs";
import { mostSeats, narrowestDragon, seatSpots, toothSpots } from "../src/dragon-art.mjs";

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
// which leaves teeth 4 and 5 safe. (A planned round hides one trick; three make the tests shorter.)
function known(options = {}) {
  const session = createDragonSession(players, { rounds: 3, ...options }, ready, sequence(4));
  return { ...session, plan: session.plan.map(() => ({ bites: [0], tricks: { gold: 1, fire: 2, swish: 3 } })) };
}

const act = (session, ...actions) => actions.reduce(dragonAction, session);
const pull = (tooth) => ({ type: "pull", tooth });

test("a new game plans every round at the start: the biting teeth and the trick tooth", () => {
  const session = createDragonSession(players, { rounds: 6, temper: "grumpy" }, ready, sequence(9));
  assert.equal(session.teeth, dragonTeeth);
  assert.equal(session.plan.length, 6);
  for (const round of session.plan) {
    assert.equal(round.bites.length, 2);
    const tricks = Object.values(round.tricks);
    assert.equal(tricks.length, 1, "one trick tooth a round");
    assert.ok([...round.bites, ...tricks].every((tooth) => tooth >= 0 && tooth < dragonTeeth));
    assert.equal(new Set([...round.bites, ...tricks]).size, 3, "a tooth is one thing only");
  }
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
  assert.equal(state.left, 6);
  session = act(session, pull(4), pull(5));
  state = dragonState(session);
  assert.equal(state.puller, "Sofie");
  assert.deepEqual(state.pulled, [4, 5]);
  assert.equal(state.left, 4);
  // The same tooth cannot be pulled twice, and the dragon has no seventh tooth.
  assert.equal(act(session, pull(5)), session);
  assert.equal(act(session, pull(6)), session);
  session = act(session, pull(0));
  state = dragonState(session);
  assert.equal(state.phase, "bitten");
  assert.deepEqual(state.bitten, ["Sofie"]);
  assert.equal(state.last.kind, "bite");
  assert.equal(state.round, 0);
  assert.equal(act(session, pull(3)), session, "nobody pulls while the dragon has bitten");
  session = act(session, { type: "next" });
  state = dragonState(session);
  assert.equal(state.phase, "pull");
  assert.equal(state.round, 1);
  assert.equal(state.puller, "Anna");
  assert.equal(state.left, 6, "the teeth grow back");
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
  assert.equal(state.left, 6);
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
  session = act(session, pull(4), pull(5));
  assert.equal(dragonMood(dragonState(session)), "restless");
  session = act(session, pull(2), pull(3));
  assert.equal(dragonState(session).left, 2);
  assert.equal(dragonMood(dragonState(session)), "furious");
  const grumpy = { ...known(), plan: known().plan.map((round) => ({ ...round, bites: [0, 5] })) };
  assert.equal(dragonMood(dragonState(grumpy)), "restless", "two biting teeth in six");
});

test("a tapped tooth is tugged longer as the odds of a bite grow, and not at all when nothing can be pulled", () => {
  let session = known();
  const first = tugLength(dragonState(session));
  assert.ok(first >= 400 && first <= 600, `a calm pull keeps the table waiting briefly (${first} ms)`);
  session = act(session, pull(4), pull(5), pull(2), pull(3));
  const late = tugLength(dragonState(session));
  assert.ok(late > first && late <= 1000, `the last teeth take longer, never more than a second (${late} ms)`);
  assert.equal(tugLength(dragonState(act(session, pull(1)))), 0, "the golden tooth's finder picks before anyone pulls");
  assert.equal(tugLength(dragonState(act(session, pull(0)))), 0, "nothing to pull after a bite");
});

test("every tooth has a strip of the jaw to itself, wide enough for a finger on a phone", () => {
  const spots = toothSpots();
  assert.equal(spots.length, dragonTeeth);
  for (const [index, spot] of spots.entries()) {
    assert.ok(spot.x > spot.from && spot.x < spot.to, "the tooth stands inside its strip");
    assert.ok((spot.to - spot.from) / 100 * narrowestDragon >= 44, `tooth ${index} leaves a finger 44 px`);
    assert.ok(spot.tall / 100 * narrowestDragon >= 44);
    if (index) assert.equal(spot.from, spots[index - 1].to, "the strips meet and never overlap");
  }
  assert.ok(spots[0].from > 0 && spots.at(-1).to < 100, "inside the picture");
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

test("forfeits are the host's own lines, or the ready-made ones, planned one a round", () => {
  assert.deepEqual(readForfeits("- Sing a line\n\n2. Do a roar\nSing a line\n...\n"), ["Sing a line", "Do a roar"]);
  const own = createDragonSession(players, { forfeit: true, ownForfeits: ["Dance"], rounds: 3 }, ready, sequence(1));
  assert.deepEqual(own.forfeits, ["Dance", "Dance", "Dance"]);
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
