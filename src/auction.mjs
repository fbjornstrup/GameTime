// Under the Hammer: strange and famous things come up for sale, and the friends bid what they think each one
// sold for. Nobody buys anything: the bid closest to the real price takes the lot and hands out sips, and the
// bid furthest off drinks. Every lot and every catch is planned when the game starts and saved with it, texts
// and prices included, so a reload or a change of language never changes what is for sale. The game has no AI.
import { defaultLanguage, isLanguage } from "./i18n/languages.mjs";
import { defaultDrinkLevel, drinkLevel, isDrinkLevel, shuffle, sips } from "./party.mjs";

export const auctionFormat = "auction";
export const auctionRounds = { min: 1, max: 12, start: 6 };
export const maxAuctionPlayers = 12;
// What the ready-made catalogue holds: art, jewels and rare finds, the stars' own things, lots nobody would
// expect to see sold, games, gadgets and film props, and a collection that goes over the line: toilets,
// underwear and worse. The host can leave any of them out, and the last one is only in when the host asks.
export const lotKinds = ["treasure", "fame", "odd", "pop", "line"];
export const boldKind = "line";
export const defaultKinds = lotKinds.filter((kind) => kind !== boldKind);
// The catch a lot may come with: its sips count double, a bid over the price is out, or the two bids closest
// to each other drink.
export const auctionTwists = ["double", "under", "war"];
// The currencies a ready-made lot was sold in. A lot of the host's own has a unit as typed, or none.
export const lotCurrencies = ["USD", "GBP", "EUR", "JPY"];
export const maxOwnLots = 30;
export const maxLotText = 140;
// What is told about a lot once it is sold: a line to read out with the price.
export const maxLotStory = 150;
export const maxLotUnit = 12;
export const maxPrice = 999_999_999_999;
export const maxBid = 9_999_999_999_999;
// A bid this close to the price, as a share of it, is bang on.
export const spotOn = 0.1;

// A number as people type prices: "12000", "12,000", "12.000", "12 000", "7.50" or "7,50".
const priceToken = /\d{1,3}(?:[ .,'’  ]\d{3})+(?!\d)(?:[.,]\d{1,2}(?!\d))?|\d+(?:[.,]\d{1,2}(?!\d))?/gu;

function tokenValue(token) {
  const cents = token.match(/[.,](\d{1,2})$/);
  const whole = (cents ? token.slice(0, cents.index) : token).replace(/\D/g, "");
  return Number(`${whole}.${cents ? cents[1] : "0"}`);
}

// A text too long for its card ends at a word, with an ellipsis.
function shortText(text) {
  if (text.length <= maxLotText) return text;
  const cut = text.slice(0, maxLotText - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > maxLotText / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.!?、。]+$/u, "")}…`;
}

// One line of the host's: what it is, then its price ("Mads's first car; 12,000 kr"). The price is what
// follows the last semicolon, or else the last number in the line. Null for a line with no usable price.
function readLot(line) {
  const clean = line.normalize("NFKC").replace(/^\s*(?:[-*•·]|\d{1,2}[.)])\s+/u, "").trim();
  const cut = Math.max(clean.lastIndexOf(";"), clean.lastIndexOf("|"), clean.lastIndexOf("\t"));
  let text = clean;
  let tail = "";
  if (cut >= 0) {
    text = clean.slice(0, cut);
    tail = clean.slice(cut + 1);
  } else {
    const last = [...clean.matchAll(priceToken)].at(-1);
    if (!last) return null;
    // A currency sign straight before the number belongs to the price.
    const sign = clean.slice(0, last.index).match(/[$£€¥₹₩₽฿]\s?$/u);
    const start = last.index - (sign ? sign[0].length : 0);
    text = clean.slice(0, start);
    tail = clean.slice(start);
  }
  const number = [...tail.matchAll(priceToken)].at(-1);
  if (!number) return null;
  const price = tokenValue(number[0]);
  text = text.replace(/[\s:;,=|–—-]+$/u, "").trim();
  if (!/[\p{L}\p{N}]/u.test(text) || !(price > 0) || price > maxPrice) return null;
  const tidy = (part) => part.replace(/^[\s:=~–—-]+|[\s:=~–—-]+$/gu, "").replace(/\s+/g, " ");
  const before = tidy(tail.slice(0, number.index));
  const after = tidy(tail.slice(number.index + number[0].length));
  const unit = after || before;
  const kept = unit.length <= maxLotUnit && !/\d/.test(unit) ? unit : "";
  return { own: true, text: shortText(text), price, unit: kept, lead: Boolean(kept) && !after };
}

// The host's own lots, one a line: `lots` are the ones with a price, `skipped` counts the lines without one.
export function readLots(text) {
  if (typeof text !== "string") return { lots: [], skipped: 0 };
  const lots = [];
  let skipped = 0;
  for (const line of text.split(/\r?\n+/)) {
    if (!/[\p{L}\p{N}]/u.test(line)) continue;
    const lot = readLot(line);
    if (!lot) skipped += 1;
    else if (!lots.some((other) => other.text.toLowerCase() === lot.text.toLowerCase())) lots.push(lot);
  }
  return { lots: lots.slice(0, maxOwnLots), skipped };
}

// Whether a lot can be put up for sale: a text, a price, and a currency of ours or a unit of the host's.
export function validLot(lot) {
  if (!lot || typeof lot !== "object" || typeof lot.text !== "string" || !lot.text.trim() || lot.text.length > maxLotText ||
      !Number.isFinite(lot.price) || !(lot.price > 0) || lot.price > maxPrice) return false;
  if (lot.own === true) return typeof lot.unit === "string" && lot.unit.length <= maxLotUnit && typeof lot.lead === "boolean";
  // A lot saved before the stories has none.
  if (lot.story !== undefined && (typeof lot.story !== "string" || !lot.story.trim() || lot.story.length > maxLotStory)) return false;
  return lotKinds.includes(lot.kind) && lotCurrencies.includes(lot.currency);
}

// What a ready-made lot is known by on this device, in every language: no two of ours were sold for the
// same price in the same currency.
export function lotKey(lot) {
  return `${lot.currency}${lot.price}`;
}

// The picture each ready-made lot has, by what the lot is known by. The names are the icons of
// `src/AuctionArt.jsx`; a lot without one here shows its collection's icon.
export const lotArt = {
  USD450312500: "paint", USD119922500: "palette", USD91075000: "rabbit", GBP18582000: "frame", USD31847500: "bone",
  EUR135000000: "car", USD17752500: "watch", USD30802500: "notebook", GBP2187500: "whisky", USD12600000: "baseball",
  EUR8582500: "handbag", USD69346250: "image",
  USD6010000: "guitar", USD4800000: "dress", USD1143000: "jumper", GBP1742000: "piano", GBP7142500: "football",
  USD10091000: "basketball", USD32500000: "heel", USD6385000: "car", GBP467200: "dress", USD790000: "record",
  USD718750: "boat", USD243200: "film",
  USD6240000: "sticker", USD28000: "bread", USD5300: "tissue", USD1350: "grains", USD19000100: "lunch", USD900000: "town",
  JPY333600000: "fish", EUR1932000: "crown", USD1560000: "note", EUR1600000: "bird", EUR15000: "nothing", USD115120: "scissors",
  USD500: "fire", "USD999.99": "gem", USD99997: "alien", USD190373: "phone", USD218750: "footprints", GBP287500: "volleyball",
  USD360000: "console", USD760999: "video", USD2760000: "robot", USD2915835: "bird", USD4620000: "car", USD28000000: "rocket",
  USD6: "cow", USD30: "bath", USD75: "flame", GBP4500: "briefs", USD22400: "pill", USD25000: "doctor", GBP44450: "swim",
  USD175000: "planet", EUR275000: "tin", GBP2546500: "bed", USD12110000: "toilet", USD13000000: "web",
};

// The ready-made lots a host has left in the catalogue.
export function catalogue(ready, kinds) {
  return (Array.isArray(ready) ? ready : []).filter((lot) => kinds.includes(lot.kind) && validLot(lot));
}

// The lots of a sale. Each of the host's own lots is sold once and comes before any of ours; ours fill the
// places theirs do not cover, the ones this table has not bid on before first (`avoid` holds the keys of
// those it has). All of them are shuffled together.
function planLots(own, ours, rounds, avoid, random) {
  const mine = shuffle(own, random).slice(0, rounds);
  const seen = (lot) => avoid.includes(lotKey(lot));
  const fill = [...shuffle(ours.filter((lot) => !seen(lot)), random), ...shuffle(ours.filter(seen), random)];
  return shuffle([...mine, ...fill.slice(0, rounds - mine.length)], random);
}

// The catches a table can play with. Between two friends the two closest bids are simply both bids, so the
// bidding war is left out.
export function playableTwists(friends) {
  return auctionTwists.filter((twist) => twist !== "war" || friends > 2);
}

// Which lots come with a catch: never the first, never two lots running, about one lot in three, and at
// least one in a sale of three lots or more. Each kind comes round before any repeats.
export function planAuctionTwists(count, kinds, random = Math.random) {
  const twists = Array.from({ length: count }, () => null);
  if (!kinds.length) return twists;
  const order = shuffle(kinds, random);
  let used = 0;
  for (let lot = 1; lot < count; lot++) {
    if (!twists[lot - 1] && random() < 0.4) twists[lot] = order[used++ % order.length];
  }
  if (count >= 3 && !used) twists[1 + Math.floor(random() * (count - 1))] = order[0];
  return twists;
}

export function createAuctionSession(players, {
  rounds = auctionRounds.start, kinds = defaultKinds, specials = auctionTwists, ownLots = [],
  drinks = defaultDrinkLevel, language = defaultLanguage, avoid = [],
} = {}, ready = [], random = Math.random) {
  if (players.length < 2 || players.length > maxAuctionPlayers) throw new RangeError("Under the Hammer needs 2 to 12 players.");
  if (!Number.isInteger(rounds) || rounds < auctionRounds.min || rounds > auctionRounds.max) throw new RangeError("Sell 1 to 12 lots.");
  const chosenKinds = lotKinds.filter((kind) => kinds.includes(kind));
  const own = (Array.isArray(ownLots) ? ownLots : []).filter((lot) => lot?.own === true && validLot(lot)).slice(0, maxOwnLots)
    .map(({ text, price, unit, lead }) => ({ own: true, text, price, unit, lead }));
  const ours = catalogue(ready, chosenKinds)
    .map(({ kind, text, price, currency, story }) => ({ kind, text, price, currency, ...(story ? { story } : {}) }));
  const lots = planLots(own, ours, rounds, Array.isArray(avoid) ? avoid : [], random);
  if (!lots.length) throw new RangeError("A sale needs at least one lot.");
  const chosenSpecials = playableTwists(players.length).filter((twist) => specials.includes(twist));
  return {
    format: auctionFormat,
    players: [...players],
    rounds,
    kinds: chosenKinds,
    specials: chosenSpecials,
    ownLots: own,
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    // The language the lots were written in, so they keep it after a switch.
    language: isLanguage(language) ? language : defaultLanguage,
    lots,
    twists: planAuctionTwists(lots.length, chosenSpecials, random),
    // One entry for every lot the hammer has fallen on and the table has left: { bids, twist }. The bids are
    // in the order they were made, null for a friend who made none; the twist is the catch that applied.
    log: [],
    // The lot on the block: the bids so far, and once the hammer has fallen the catch that applied.
    bids: [],
    sold: null,
  };
}

// The ready-made lots this device has seen sold, after a sale: the ones before and this sale's. Once the
// catalogue has run out and a lot came up again, the list starts over from this sale.
export function seenLots(seen, session) {
  const sold = session.lots.filter((lot) => !lot.own).map(lotKey);
  return sold.some((key) => seen.includes(key)) ? sold : [...new Set([...seen, ...sold])];
}

// The host's own lots for the next sale of the same evening: the ones that have not been sold yet. A sale
// that was all the host's own, with every lot sold, sells them once more.
export function unsoldOwnLots(session) {
  const left = session.ownLots.filter((lot) => !session.lots.some((sold) => sold.own && sold.text === lot.text));
  return left.length || session.kinds.length ? left : session.ownLots;
}

// Who opens the bidding on a lot: the opening bid moves round the table, since a later bid has heard the others.
export function opener(session, lot) {
  return lot % session.players.length;
}

// The friend who makes a lot's bid at a place in the bidding order.
export function seatOf(session, lot, place) {
  return (opener(session, lot) + place) % session.players.length;
}

export function validBid(value) {
  return Number.isInteger(value) && value >= 1 && value <= maxBid;
}

// The catch a lot comes with, or none: on a dry night there are no drinks and no catches.
export function lotTwist(session, lot, dry = !sips(drinkLevel(session))) {
  const twist = dry ? null : session.twists?.[lot];
  return auctionTwists.includes(twist) ? twist : null;
}

// How a lot went, from its bids in bidding order and the catch that applied. `entries` are the bids from
// the closest to the furthest off, each { seat, bid, gap }; the rest are seats: who was closest and takes the
// lot, who was furthest off, who went over the price when that is out, who was bang on, and the two whose
// bids lay closest to each other in a bidding war.
export function lotResult(session, lot, bids, twist = null) {
  const { price } = session.lots[lot];
  const entries = bids.map((bid, place) => ({ seat: seatOf(session, lot, place), bid }))
    .filter(({ bid }) => bid !== null)
    .map((entry) => ({ ...entry, gap: entry.bid - price, off: Math.abs(entry.bid - price) }));
  const out = twist === "under" ? entries.filter(({ gap }) => gap > 0) : [];
  const live = entries.filter((entry) => !out.includes(entry));
  const least = Math.min(...live.map(({ off }) => off));
  const most = Math.max(...live.map(({ off }) => off));
  const winners = live.filter(({ off }) => off === least);
  // With everyone as close as each other nobody is furthest off; and when a bid over the price is out,
  // going over is what costs.
  const furthest = !out.length && most > least ? live.filter(({ off }) => off === most) : [];
  let war = null;
  if (twist === "war" && entries.length >= 3) {
    let closest = Infinity;
    entries.forEach((first, index) => entries.slice(index + 1).forEach((second) => {
      const apart = Math.abs(first.bid - second.bid);
      if (apart < closest) [closest, war] = [apart, [first.seat, second.seat]];
    }));
  }
  const seats = (list) => list.map(({ seat }) => seat);
  return {
    twist,
    entries: [...live].sort((a, b) => a.off - b.off).concat([...out].sort((a, b) => a.off - b.off))
      .map(({ seat, bid, gap }) => ({ seat, bid, gap })),
    winners: seats(winners),
    furthest: seats(furthest),
    out: seats(out),
    spot: seats(winners.filter(({ off }) => off <= price * spotOn)),
    war,
  };
}

// Who drinks for a lot at the table's level: the closest bid hands out the level's sips where there is
// someone to choose between, the furthest off and anyone out drink them, and a star lot doubles both. A bid
// bang on costs everyone else a sip, and a bidding war costs its two bidders one each.
export function lotDrinks(session, result, level = drinkLevel(session)) {
  const amount = sips(level) * (result.twist === "double" ? 2 : 1);
  if (!amount) return { amount: 0, give: [], drink: [], out: [], spot: [], war: null };
  return {
    amount,
    give: session.players.length > 2 ? result.winners : [],
    drink: result.furthest,
    out: result.out,
    spot: result.spot,
    war: result.war,
  };
}

function usableBids(list, count, full) {
  if (!Array.isArray(list) || (full ? list.length !== count : list.length > count)) return false;
  const made = list.filter((bid) => bid !== null);
  return made.every(validBid) && new Set(made).size === made.length;
}

const usableTwist = (twist) => twist === null || auctionTwists.includes(twist);

// The game as it stands, worked out from the lots that are done: the lots every friend has won, how often
// each was furthest off or out, the lot on the block and whose bid it waits for. Null for a save whose bids
// do not fit the sale.
export function auctionState(session) {
  const { players, lots, log, bids, sold } = session;
  const count = players.length;
  if (!Array.isArray(log) || log.length > lots.length ||
      !log.every((entry) => entry && typeof entry === "object" && usableBids(entry.bids, count, true) && usableTwist(entry.twist))) return null;
  const finished = log.length >= lots.length;
  const hammered = Boolean(sold) && typeof sold === "object";
  if (sold !== null && !(hammered && usableTwist(sold.twist))) return null;
  if (finished ? bids.length > 0 || hammered : !usableBids(bids, count, hammered)) return null;
  const won = players.map(() => 0);
  const far = players.map(() => 0);
  log.forEach((entry, lot) => {
    const result = lotResult(session, lot, entry.bids, entry.twist);
    for (const seat of result.winners) won[seat] += 1;
    for (const seat of [...result.furthest, ...result.out]) far[seat] += 1;
  });
  const phase = finished ? "over" : hammered ? "sold" : bids.length === count ? "ready" : "bids";
  return {
    phase,
    finished,
    lot: Math.min(log.length, lots.length - 1),
    bidder: phase === "bids" ? seatOf(session, log.length, bids.length) : null,
    won,
    far,
  };
}

export function auctionFinished(session) {
  return session.log.length >= session.lots.length;
}

export function auctionAction(session, action) {
  const state = auctionState(session);
  if (!state) return session;
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  if (state.finished) return session;
  // No two bids on a lot may be the same.
  if (action.type === "bid") {
    if (state.phase !== "bids" || !validBid(action.amount) || session.bids.includes(action.amount)) return session;
    return { ...session, bids: [...session.bids, action.amount] };
  }
  // A friend may sit a lot out: no bid wins nothing and costs nothing.
  if (action.type === "pass") {
    return state.phase === "bids" ? { ...session, bids: [...session.bids, null] } : session;
  }
  if (action.type === "hammer") {
    return state.phase === "ready" ? { ...session, sold: { twist: lotTwist(session, state.lot) } } : session;
  }
  if (action.type === "next") {
    if (state.phase !== "sold") return session;
    return { ...session, log: [...session.log, { bids: session.bids, twist: session.sold.twist }], bids: [], sold: null };
  }
  // The last bid is taken back, until the hammer falls: the price is then known. A lot that has just come up
  // goes back to the one before, as it was sold.
  if (action.type === "undo") {
    if (!canUndo(session, state)) return session;
    if (session.bids.length) return { ...session, bids: session.bids.slice(0, -1) };
    const last = session.log.at(-1);
    return { ...session, log: session.log.slice(0, -1), bids: last.bids, sold: { twist: last.twist } };
  }
  return session;
}

export function canUndo(session, state = auctionState(session)) {
  return Boolean(state) && (state.phase === "bids" || state.phase === "ready") && (session.bids.length > 0 || session.log.length > 0);
}

// The end of the sale: the lots every friend won, most first, the top bidder (or several in a tie) and the
// friend whose bids were furthest off most often, when one friend was more than once.
export function auctionSummary(session, state = auctionState(session)) {
  const rows = session.players.map((name, seat) => ({ name, won: state.won[seat], far: state.far[seat] }))
    .sort((a, b) => b.won - a.won);
  const best = rows[0]?.won ?? 0;
  const most = Math.max(...rows.map((row) => row.far));
  const wild = rows.filter((row) => row.far === most);
  return {
    rows,
    tops: best > 0 ? rows.filter((row) => row.won === best).map((row) => row.name) : [],
    wild: most > 1 && wild.length === 1 ? wild[0].name : null,
  };
}

// The sound for a change in the game, so a reload or an undo stays quiet.
export function auctionSoundFor(before, after) {
  if (!before || !after || before.id !== after.id) return null;
  if (after.log.length === before.log.length + 1) return auctionFinished(after) ? "end" : "next";
  if (after.log.length !== before.log.length) return null;
  if (!before.sold && after.sold) {
    return lotResult(after, after.log.length, after.bids, after.sold.twist).spot.length ? "spot" : "hammer";
  }
  if (!after.sold && after.bids.length === before.bids.length + 1) return after.bids.at(-1) === null ? "pass" : "bid";
  return null;
}

// A bid as it was typed: the digits count, whatever stands between them. Null for none.
export function readBid(text) {
  const digits = String(text ?? "").normalize("NFKC").replace(/\D/g, "").replace(/^0+/, "").slice(0, 13);
  return digits ? Number(digits) : null;
}

// The keys of the game's own number pad, which a phone has in place of its keyboard: the ten digits, three
// zeros at once (twice for a million), and back.
export const padDigits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
export const padZeros = "000";

// The bid after a key of the pad: a digit or zeros are added to its end, "back" takes its last digit away.
// A key that would make the bid longer than a bid may be does nothing. Null for no bid.
export function pressKey(amount, key) {
  const digits = amount === null ? "" : String(amount);
  if (key === "back") return readBid(digits.slice(0, -1));
  if (!/^\d+$/.test(key)) return amount;
  const next = readBid(digits + key);
  return next !== null && String(next).length < (digits + key).replace(/^0+/, "").length ? amount : next;
}

function numberFormat(language, options) {
  try {
    return new Intl.NumberFormat(language, options);
  } catch {
    return new Intl.NumberFormat(defaultLanguage, options);
  }
}

const decimals = (value) => Number.isInteger(value) ? 0 : 2;

// A bare number in the screen's language, with its thousands apart: what a bid looks like while it is typed.
export function formatNumber(value, language) {
  return numberFormat(language, { maximumFractionDigits: decimals(value) }).format(value);
}

// A large number said in words where the language has them: "6 million". Empty for one that reads easily.
export function spellNumber(value, language) {
  if (!(value >= 10_000)) return "";
  return numberFormat(language, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 2 }).format(value);
}

// An amount of a lot's money: its currency's own sign for a lot of ours, the unit as the host typed it for
// theirs. `short` rounds a large amount to a few figures: "$1.2M". Below a million the figures are written
// out, since a thousand's short form is a riddle in some languages (Danish "2,6 t"); Japanese counts in 万.
export function formatPrice(lot, language, value = lot.price, short = false) {
  const size = short && value >= (language === "ja" ? 10_000 : 1_000_000) ? { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }
    : { minimumFractionDigits: decimals(value), maximumFractionDigits: decimals(value) };
  if (!lot.own) {
    return numberFormat(language, { style: "currency", currency: lot.currency, currencyDisplay: "narrowSymbol", ...size }).format(value);
  }
  const number = numberFormat(language, size).format(value);
  if (!lot.unit) return number;
  // A sign stands against its number; a word keeps its distance.
  if (lot.lead) return /\p{L}$/u.test(lot.unit) ? `${lot.unit} ${number}` : `${lot.unit}${number}`;
  return `${number} ${lot.unit}`;
}

// What stands beside the field a bid is typed in: the sign or unit of the lot's money, and whether it leads.
export function bidUnit(lot, language) {
  if (lot.own) return { text: lot.unit, lead: lot.lead };
  const parts = numberFormat(language, { style: "currency", currency: lot.currency, currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0 }).formatToParts(1);
  const sign = parts.findIndex(({ type }) => type === "currency");
  return { text: parts[sign]?.value ?? lot.currency, lead: sign < parts.findIndex(({ type }) => type === "integer") };
}
