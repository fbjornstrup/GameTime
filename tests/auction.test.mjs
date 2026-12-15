import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  auctionAction, auctionFinished, auctionFormat, auctionRounds, auctionSoundFor, auctionState, auctionSummary, auctionTwists,
  bidUnit, boldKind, canUndo, catalogue, createAuctionSession, defaultKinds, formatNumber, formatPrice, lotArt, lotDrinks, lotKey,
  lotKinds, lotResult, lotTwist, maxAuctionPlayers, maxLotStory, maxLotText, maxOwnLots, opener, padDigits, padZeros,
  planAuctionTwists, playableTwists, pressKey, readBid, readLots, seatOf, seenLots, spellNumber, unsoldOwnLots, validLot,
} from "../src/auction.mjs";
import { auctionCues, createAuctionSounds } from "../src/auction-sounds.mjs";
import english from "../src/i18n/en.mjs";
import { savedDraft, savedSeenLots, savedSession } from "../src/storage.mjs";

// A repeatable stand-in for Math.random.
function sequence(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const players = ["Anna", "Mads", "Sofie"];
const lot = (text, price, kind = "odd", currency = "USD") => ({ kind, text, price, currency });
// A sale whose lots, prices and catches the test chooses: three friends, the lots in the order given.
function sale(prices, { twists = [], drinks = "house", names = players } = {}) {
  const ready = prices.map((price, index) => lot(`Lot ${index + 1}`, price));
  const session = createAuctionSession(names, { rounds: prices.length, drinks, language: "en" }, ready, sequence(1));
  return { ...session, id: "x", lots: ready, twists: prices.map((_, index) => twists[index] ?? null) };
}
const act = (session, ...actions) => actions.reduce(auctionAction, session);
const bid = (amount) => amount === null ? { type: "pass" } : { type: "bid", amount };
// Bids in bidding order, then the hammer.
const sell = (session, ...amounts) => act(session, ...amounts.map(bid), { type: "hammer" });
const stored = (session) => JSON.parse(JSON.stringify(session));

test("the host's own lots are read a line each: what it is, then its price", () => {
  const { lots, skipped } = readLots([
    "Mads’s first car; 12,000 kr",
    "Huset på Strandvejen; 8.500.000 kr",
    "A round at the bar: €64.50",
    "Annas cykel 3500",
    "- The sofa | 1 200",
    "１２番の絵；１２００００",
    "Just a thing with no price",
    "",
    "mads’s first car; 9",
  ].join("\n"));
  assert.deepEqual(lots, [
    { own: true, text: "Mads’s first car", price: 12000, unit: "kr", lead: false },
    { own: true, text: "Huset på Strandvejen", price: 8500000, unit: "kr", lead: false },
    { own: true, text: "A round at the bar", price: 64.5, unit: "€", lead: true },
    { own: true, text: "Annas cykel", price: 3500, unit: "", lead: false },
    { own: true, text: "The sofa", price: 1200, unit: "", lead: false },
    { own: true, text: "12番の絵", price: 120000, unit: "", lead: false },
  ]);
  assert.equal(skipped, 1, "a line without a price is counted, an empty one is not");
  assert.ok(lots.every(validLot));

  assert.deepEqual(readLots(undefined), { lots: [], skipped: 0 });
  assert.equal(readLots("A thing; 0").lots.length, 0, "a price is more than nothing");
  assert.equal(readLots(Array.from({ length: 40 }, (_, index) => `Thing ${index}; ${index + 1}`).join("\n")).lots.length, maxOwnLots);
  const [long] = readLots(`${"A very long description of a thing ".repeat(8)}; 5`).lots;
  assert.ok(long.text.length <= maxLotText && long.text.endsWith("…"));
});

test("a sale takes the host's own lots first and fills up from the collections left in", () => {
  const ready = english.auction;
  const own = readLots("Mads’s first car; 12,000\nThe sofa; 400").lots;
  for (let seed = 1; seed <= 20; seed++) {
    const session = createAuctionSession(players, { rounds: 5, kinds: ["fame"], ownLots: own, language: "en" }, ready, sequence(seed));
    assert.equal(session.format, auctionFormat);
    assert.equal(session.lots.length, 5);
    assert.equal(session.lots.filter((entry) => entry.own).length, 2, "both of the host's lots are sold");
    assert.ok(session.lots.filter((entry) => !entry.own).every((entry) => entry.kind === "fame"));
    assert.equal(new Set(session.lots.map((entry) => entry.text)).size, 5, "no lot twice");
    assert.equal(session.twists.length, 5);
    assert.ok(savedSession(stored({ ...session, id: "x" })), "a new sale can be saved and opened again");
  }

  // A sale is never longer than what there is to sell.
  const short = createAuctionSession(players, { rounds: 6, kinds: [], ownLots: own }, ready, sequence(2));
  assert.equal(short.lots.length, 2);
  assert.ok(short.lots.every((entry) => entry.own));

  assert.throws(() => createAuctionSession(["Solo"], {}, ready), RangeError);
  assert.throws(() => createAuctionSession(Array.from({ length: maxAuctionPlayers + 1 }, (_, index) => `F${index}`), {}, ready), RangeError);
  assert.throws(() => createAuctionSession(players, { rounds: auctionRounds.max + 1 }, ready), RangeError);
  assert.throws(() => createAuctionSession(players, { kinds: [] }, ready), RangeError, "nothing to sell");
  assert.equal(catalogue(ready, lotKinds).length, ready.length);
  assert.equal(catalogue("nothing", lotKinds).length, 0);
});

test("lots this table has bid on before come last, and the host's unsold lots carry over", () => {
  const ready = english.auction.filter(({ kind }) => kind === "odd");
  const first = createAuctionSession(players, { rounds: 6, kinds: ["odd"] }, ready, sequence(4));
  const seen = seenLots([], first);
  assert.equal(seen.length, 6);
  const second = createAuctionSession(players, { rounds: 6, kinds: ["odd"], avoid: seen }, ready, sequence(9));
  assert.ok(second.lots.every((entry) => !seen.includes(lotKey(entry))), "the second sale brings six other lots");
  const all = seenLots(seen, second);
  assert.equal(all.length, 12);
  // The catalogue has run out: the third sale repeats, and the list starts over from it.
  const third = createAuctionSession(players, { rounds: 6, kinds: ["odd"], avoid: all }, ready, sequence(5));
  assert.equal(seenLots(all, third).length, 6);
  assert.deepEqual(savedSeenLots(stored(all)), all);
  assert.deepEqual(savedSeenLots("USD5"), []);
  assert.deepEqual(savedSeenLots([5]), []);

  const own = readLots("One; 1\nTwo; 2\nThree; 3").lots;
  const evening = createAuctionSession(players, { rounds: 2, kinds: ["odd"], ownLots: own }, ready, sequence(3));
  const left = unsoldOwnLots(evening);
  assert.equal(left.length, 1);
  assert.ok(!evening.lots.some((entry) => entry.text === left[0].text));
  const allOwn = createAuctionSession(players, { rounds: 3, kinds: [], ownLots: own }, ready, sequence(3));
  assert.equal(unsoldOwnLots(allOwn).length, 3, "a sale of only the host's lots sells them once more");
});

test("catches never open a sale, never come twice running, and come round in turn", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const count of [1, 2, 3, 6, 12]) {
      const twists = planAuctionTwists(count, auctionTwists, sequence(seed));
      assert.equal(twists.length, count);
      assert.equal(twists[0], null, "never the first lot");
      twists.forEach((twist, index) => assert.ok(!twist || !twists[index - 1], "never two lots running"));
      const used = twists.filter(Boolean);
      if (count >= 3) assert.ok(used.length >= 1, "at least one in a sale of three lots or more");
      used.slice(0, auctionTwists.length).forEach((twist, index) =>
        assert.ok(!used.slice(0, index).includes(twist), "each kind before any repeats"));
    }
    assert.ok(planAuctionTwists(6, [], sequence(seed)).every((twist) => twist === null));
  }
  assert.deepEqual(playableTwists(2), ["double", "under"], "two friends have no bidding war");
  assert.deepEqual(playableTwists(3), auctionTwists);
  const pair = createAuctionSession(["A", "B"], { rounds: 12 }, english.auction, sequence(7));
  assert.ok(!pair.specials.includes("war") && !pair.twists.includes("war"));
  assert.equal(lotTwist({ ...pair, twists: ["double"], drinks: "dry" }, 0), null, "a dry night has no catches");
  assert.equal(lotTwist({ ...pair, twists: ["double"], drinks: "house" }, 0), "double");
});

test("friends bid in turn, the opening bid moves round, and no two bids are the same", () => {
  let session = sale([1000, 500]);
  assert.deepEqual(auctionState(session), { phase: "bids", finished: false, lot: 0, bidder: 0, won: [0, 0, 0], far: [0, 0, 0] });
  assert.equal(canUndo(session), false);

  session = act(session, bid(900));
  assert.equal(auctionState(session).bidder, 1);
  assert.equal(act(session, bid(900)), session, "a bid already made is refused");
  assert.equal(act(session, bid(0)), session);
  assert.equal(act(session, bid(1.5)), session);
  assert.equal(act(session, { type: "hammer" }), session, "the hammer waits for every bid");
  assert.equal(act(session, { type: "next" }), session);

  session = act(session, bid(null), bid(2000));
  assert.equal(auctionState(session).phase, "ready");
  assert.equal(act(session, bid(5)), session, "everyone has bid");
  assert.ok(savedSession(stored(session)));

  // Undo takes back one bid at a time until the hammer falls.
  assert.deepEqual(act(session, { type: "undo" }).bids, [900, null]);
  session = act(session, { type: "hammer" });
  assert.equal(auctionState(session).phase, "sold");
  assert.equal(canUndo(session), false, "the price is known");
  assert.equal(act(session, { type: "undo" }), session);
  assert.equal(act(session, { type: "hammer" }), session);
  assert.ok(savedSession(stored(session)));

  session = act(session, { type: "next" });
  assert.deepEqual(session.log, [{ bids: [900, null, 2000], twist: null }]);
  const state = auctionState(session);
  assert.equal(state.lot, 1);
  assert.equal(state.bidder, 1, "the second lot opens with the second friend");
  assert.equal(opener(session, 1), 1);
  assert.deepEqual([0, 1, 2].map((place) => seatOf(session, 1, place)), [1, 2, 0]);
  assert.deepEqual(state.won, [1, 0, 0]);
  assert.deepEqual(state.far, [0, 0, 1]);

  // Undo on a lot that has just come up goes back to the one before, as it was sold.
  const back = act(session, { type: "undo" });
  assert.equal(auctionState(back).phase, "sold");
  assert.deepEqual(back.bids, [900, null, 2000]);
  assert.deepEqual(back.log, []);

  session = act(sell(session, 400, 450, 700), { type: "next" });
  assert.ok(auctionFinished(session));
  assert.equal(auctionState(session).phase, "over");
  assert.equal(act(session, bid(1)), session);
  assert.equal(canUndo(session), false);
  assert.ok(savedSession(stored(session)));
});

test("the closest bid takes the lot and the furthest off drinks", () => {
  const session = sale([1000]);
  let result = lotResult(session, 0, [400, 1300, 5000]);
  assert.deepEqual(result.entries, [{ seat: 1, bid: 1300, gap: 300 }, { seat: 0, bid: 400, gap: -600 }, { seat: 2, bid: 5000, gap: 4000 }]);
  assert.deepEqual([result.winners, result.furthest, result.out, result.spot, result.war], [[1], [2], [], [], null]);
  assert.deepEqual(lotDrinks(session, result), { amount: 2, give: [1], drink: [2], out: [], spot: [], war: null });
  assert.deepEqual(lotDrinks(session, result, "last").amount, 3);
  assert.deepEqual(lotDrinks(session, result, "dry"), { amount: 0, give: [], drink: [], out: [], spot: [], war: null });

  // Two bids as close as each other share the lot; a bid within a tenth of the price is bang on.
  result = lotResult(session, 0, [900, 1100, 3000]);
  assert.deepEqual([result.winners, result.spot, result.furthest], [[0, 1], [0, 1], [2]]);
  result = lotResult(session, 0, [899, 1102, null]);
  assert.deepEqual([result.winners, result.spot, result.furthest], [[0], [], [1]]);
  // Everyone as close as each other: nobody is furthest off. No bids: nobody at all.
  result = lotResult(session, 0, [900, 1100, null]);
  assert.deepEqual([result.winners, result.furthest], [[0, 1], []]);
  result = lotResult(session, 0, [null, null, null]);
  assert.deepEqual([result.entries, result.winners, result.furthest, result.spot], [[], [], [], []]);

  // Between two friends there is nobody to choose between, so nothing is handed out.
  const pair = sale([1000], { names: ["A", "B"] });
  assert.deepEqual(lotDrinks(pair, lotResult(pair, 0, [10, 20])), { amount: 2, give: [], drink: [0], out: [], spot: [], war: null });
});

test("a lot with a catch plays by its own rule", () => {
  const session = sale([1000]);
  // Star lot: the sips are doubled.
  assert.equal(lotDrinks(session, lotResult(session, 0, [400, 1300, 5000], "double")).amount, 4);

  // Don't go over: a bid over the price is out and drinks, the closest from below takes the lot.
  let result = lotResult(session, 0, [400, 1001, 800], "under");
  assert.deepEqual([result.winners, result.out, result.furthest], [[2], [1], []]);
  assert.deepEqual(result.entries.map(({ seat }) => seat), [2, 0, 1], "a bid that is out comes last");
  assert.deepEqual(lotDrinks(session, result).out, [1]);
  result = lotResult(session, 0, [400, 1000, 800], "under");
  assert.deepEqual([result.winners, result.out, result.furthest, result.spot], [[1], [], [0], [1]], "the price itself is not over");
  result = lotResult(session, 0, [2000, 1001, 3000], "under");
  assert.deepEqual([result.winners, result.out.sort()], [[], [0, 1, 2]], "everyone over: nobody takes the lot");

  // Bidding war: the two bids closest to each other, with three bids or more.
  result = lotResult(session, 0, [100, 5000, 5200], "war");
  assert.deepEqual(result.war, [1, 2]);
  assert.deepEqual(lotDrinks(session, result).war, [1, 2]);
  assert.equal(lotResult(session, 0, [100, 5000, null], "war").war, null);
  assert.equal(lotResult(session, 0, [100, 5000, 5200]).war, null);

  // The catch that applied is fixed when the hammer falls, so a level changed later does not change the lot.
  let played = sell(sale([1000, 1000], { twists: [null, "double"] }), 1, 2, 3);
  assert.deepEqual(played.sold, { twist: null });
  played = sell(act(played, { type: "next" }), 1, 2, 3);
  assert.deepEqual(played.sold, { twist: "double" });
  const dry = act(played, { type: "drinks", level: "dry" });
  assert.equal(dry.drinks, "dry");
  assert.deepEqual(dry.sold, { twist: "double" });
  assert.equal(act(played, { type: "drinks", level: "plenty" }), played);
  const dryNight = sell(sale([1000], { twists: ["under"], drinks: "dry" }), 1, 2, 3);
  assert.deepEqual(dryNight.sold, { twist: null }, "a dry night has no catches");
});

test("a save whose bids do not fit its sale is not opened", () => {
  const session = act(sell(sale([1000, 500]), 900, 800, 700), { type: "next" });
  assert.ok(savedSession(stored(session)));
  const broken = [
    { bids: [5, 5] },
    { bids: [5, 6, 7, 8] },
    { bids: [5, "6"] },
    { bids: [5], sold: { twist: null } },
    { sold: { twist: "wild" } },
    { sold: true },
    { log: [{ bids: [900, 800], twist: null }] },
    { log: [{ bids: [900, 800, 800], twist: null }] },
    { log: [{ bids: [900, 800, 700], twist: "wild" }] },
    { log: [session.log[0], session.log[0], session.log[0]] },
    { log: [session.log[0], session.log[0]], bids: [4] },
    { twists: [null] },
    { twists: [null, "wild"] },
    { lots: [] },
    { lots: [{ ...session.lots[0], price: -4 }, session.lots[1]] },
    { players: ["Anna", "Anna", "Sofie"] },
    { players: ["Anna"] },
    { drinks: "plenty" },
    { kinds: ["cars"] },
    { ownLots: [{ text: "x", price: 5 }] },
  ];
  for (const change of broken) {
    assert.equal(savedSession(stored({ ...session, ...change })), null, JSON.stringify(change));
  }
  assert.equal(auctionState({ ...session, bids: [5, 5] }), null);
  assert.equal(act({ ...session, bids: [5, 5] }, bid(9)).bids.length, 2, "a broken sale takes no action");

  assert.deepEqual(savedDraft(auctionFormat, { rounds: 5, kinds: ["odd"], specials: ["war"], ownText: "A; 5" }),
    { rounds: 5, kinds: ["odd"], specials: ["war"], ownText: "A; 5" });
  assert.deepEqual(savedDraft(auctionFormat, { rounds: 50, kinds: ["cars"], specials: "war", ownText: 5 }), {});
});

test("the end names the top bidder and the friend with the wildest bids", () => {
  let session = sale([1000, 1000, 1000]);
  // Bidding order: lot 1 Anna, Mads, Sofie; lot 2 Mads, Sofie, Anna; lot 3 Sofie, Anna, Mads.
  session = act(sell(session, 1000, 500, 9000), { type: "next" });
  session = act(sell(session, 700, 9000, 1050), { type: "next" });
  session = act(sell(session, 20, 400, 990), { type: "next" });
  const state = auctionState(session);
  assert.deepEqual(state.won, [2, 1, 0]);
  assert.deepEqual(state.far, [0, 0, 3]);
  assert.deepEqual(auctionSummary(session), {
    rows: [{ name: "Anna", won: 2, far: 0 }, { name: "Mads", won: 1, far: 0 }, { name: "Sofie", won: 0, far: 3 }],
    tops: ["Anna"],
    wild: "Sofie",
  });
  // Nobody bid on anything: no top bidder and nobody wild.
  let silent = sale([1000]);
  silent = act(sell(silent, null, null, null), { type: "next" });
  assert.deepEqual([auctionSummary(silent).tops, auctionSummary(silent).wild], [[], null]);
});

test("every change in the sale has its sound, and a reload or an undo is quiet", () => {
  const start = sale([1000, 1000]);
  const one = act(start, bid(950));
  assert.equal(auctionSoundFor(start, one), "bid");
  const two = act(one, bid(null));
  assert.equal(auctionSoundFor(one, two), "pass");
  const ready = act(two, bid(5000));
  const sold = act(ready, { type: "hammer" });
  assert.equal(auctionSoundFor(ready, sold), "spot", "a bid bang on has its own sound");
  const next = act(sold, { type: "next" });
  assert.equal(auctionSoundFor(sold, next), "next");
  const plain = sell(next, 1, 2, 3);
  assert.equal(auctionSoundFor(act(next, bid(1), bid(2), bid(3)), plain), "hammer");
  assert.equal(auctionSoundFor(plain, act(plain, { type: "next" })), "end");

  assert.equal(auctionSoundFor(one, start), null, "an undo");
  assert.equal(auctionSoundFor(next, act(next, { type: "undo" })), null);
  assert.equal(auctionSoundFor(sold, sold), null);
  assert.equal(auctionSoundFor(null, sold), null, "a reload");
  assert.equal(auctionSoundFor(sold, { ...sold, id: "another" }), null);

  const sounds = createAuctionSounds(undefined);
  for (const cue of auctionCues) assert.doesNotThrow(() => sounds.play(cue));
  for (const cue of ["bid", "pass", "hammer", "spot", "next", "end"]) assert.ok(auctionCues.includes(cue), cue);
});

test("bids and prices are read and written in the table's language", () => {
  assert.equal(readBid("1,200,000"), 1200000);
  assert.equal(readBid("1.200.000"), 1200000);
  assert.equal(readBid("１２００"), 1200, "full-width digits from a Japanese keyboard");
  assert.equal(readBid("007"), 7);
  assert.equal(readBid("abc"), null);
  assert.equal(readBid(""), null);
  assert.equal(readBid("0"), null);
  assert.ok(readBid("9".repeat(30)) <= 9_999_999_999_999);

  assert.equal(formatNumber(1200000, "en"), "1,200,000");
  assert.equal(formatNumber(1200000, "da"), "1.200.000");
  assert.equal(spellNumber(900, "en"), "");
  assert.equal(spellNumber(1200000, "en"), "1.2 million");

  const dollars = lot("x", 450312500);
  assert.equal(formatPrice(dollars, "en"), "$450,312,500");
  assert.match(formatPrice(dollars, "da"), /^450\.312\.500\s\$$/);
  assert.equal(formatPrice(dollars, "en", 5600000, true), "$5.6M");
  assert.equal(formatPrice(dollars, "en", 2600, true), "$2,600", "below a million the figures are written out");
  assert.match(formatPrice(dollars, "da", 2600, true), /^2\.600\s\$$/);
  assert.equal(formatPrice(dollars, "ja", 5600000, true), "$560万");
  assert.deepEqual(bidUnit(dollars, "en"), { text: "$", lead: true });
  assert.deepEqual(bidUnit(lot("x", 5, "odd", "EUR"), "de"), { text: "€", lead: false });

  const [car, round, bike] = readLots("Car; 12,000 kr\nRound: €64.50\nBike 3500").lots;
  assert.equal(formatPrice(car, "da"), "12.000 kr");
  assert.equal(formatPrice(round, "en"), "€64.50");
  assert.equal(formatPrice(bike, "en"), "3,500");
  assert.deepEqual(bidUnit(car, "da"), { text: "kr", lead: false });
  assert.deepEqual(bidUnit(round, "en"), { text: "€", lead: true });
});

test("the collection that goes over the line is only in a sale when the host asks for it", () => {
  assert.ok(lotKinds.includes(boldKind) && !defaultKinds.includes(boldKind));
  assert.deepEqual(defaultKinds, lotKinds.filter((kind) => kind !== boldKind));
  for (let seed = 1; seed <= 20; seed++) {
    const usual = createAuctionSession(players, { rounds: 12, language: "en" }, english.auction, sequence(seed));
    assert.ok(usual.lots.every(({ kind }) => kind !== boldKind), "a sale nobody set up has none of it");
    assert.ok(!usual.kinds.includes(boldKind));
    const bold = createAuctionSession(players, { rounds: 12, kinds: [boldKind], language: "en" }, english.auction, sequence(seed));
    assert.ok(bold.lots.every(({ kind }) => kind === boldKind), "a host may sell that collection alone");
    assert.equal(bold.lots.length, 12);
    assert.ok(savedSession(stored({ ...bold, id: "x" })));
  }
});

test("a lot brings its story to the sale, and a lot saved before the stories still plays", () => {
  const told = { ...lot("A guitar", 500), story: "It was found in a skip." };
  const session = createAuctionSession(players, { rounds: 2, language: "en" }, [told, lot("A hat", 90)], sequence(3));
  assert.equal(session.lots.find(({ text }) => text === "A guitar").story, "It was found in a skip.");
  assert.ok(!("story" in session.lots.find(({ text }) => text === "A hat")), "a lot without a story has no empty one");
  assert.ok(savedSession(stored({ ...session, id: "x" })));
  assert.ok(validLot(told) && validLot(lot("A hat", 90)));
  assert.ok(!validLot({ ...told, story: "" }));
  assert.ok(!validLot({ ...told, story: 5 }));
  assert.ok(!validLot({ ...told, story: "x".repeat(maxLotStory + 1) }));
  assert.ok(!savedSession(stored({ ...session, id: "x", lots: session.lots.map((entry) => ({ ...entry, story: 5 })) })));
});

test("the number pad builds a bid a key at a time and never goes past the highest bid", () => {
  const type = (...keys) => keys.reduce(pressKey, null);
  assert.deepEqual(padDigits, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]);
  assert.equal(type("4", "5", "0"), 450);
  assert.equal(type("4", "5", "0", padZeros), 450000);
  assert.equal(type("4", "5", "0", padZeros, padZeros), 450000000, "a million is the key of zeros twice");
  assert.equal(type("4", "5", "0", padZeros, padZeros, padZeros, padZeros), 450000000000, "zeros that would pass the highest bid are refused");
  assert.equal(type(..."9999999999999".split(""), "9"), 9999999999999, "and so is a fourteenth digit");
  assert.equal(type("0"), null, "a bid does not start with a zero");
  assert.equal(type(padZeros), null);
  assert.equal(type("7", "back"), null);
  assert.equal(type("1", "2", "0", "0", "back"), 120);
  assert.equal(type("back"), null);
  assert.equal(type("5", "x"), 5, "anything but a key of the pad changes nothing");
});

test("every ready-made lot has a story and a picture", () => {
  const art = readFileSync(new URL("../src/AuctionArt.jsx", import.meta.url), "utf8");
  for (const entry of english.auction) {
    assert.ok(typeof entry.story === "string" && entry.story.trim() === entry.story && entry.story.length <= maxLotStory, entry.text);
    const name = lotArt[lotKey(entry)];
    assert.ok(name, `${entry.text}: a picture`);
    assert.match(art, new RegExp(`\\b${name}: [A-Z]`), `${name} is drawn`);
  }
  assert.equal(Object.keys(lotArt).length, english.auction.length, "no picture for a lot that is gone");
});

test("the ready-made lots are sound: a kind, a price, and no price twice", () => {
  const lots = english.auction;
  assert.ok(lots.every(validLot));
  for (const kind of lotKinds) assert.ok(lots.filter((entry) => entry.kind === kind).length >= auctionRounds.max, `enough ${kind} for a full sale`);
  assert.equal(new Set(lots.map(lotKey)).size, lots.length, "a lot is known by its price and currency");
  assert.equal(new Set(lots.map(({ text }) => text)).size, lots.length);
});
