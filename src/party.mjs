export const partyFormats = {
  likely: { label: "card", count: 12 },
  never: { label: "card", count: 12 },
};

// The sentence opening every card completes, shown above the prompt and given to the AI.
export const partyPrefixes = {
  likely: {
    en: "Who’s most likely to…",
    da: "Hvem er mest tilbøjelig til at…",
    de: "Wer würde am ehesten…",
    fr: "Qui serait le plus du genre à…",
    ja: "いちばんやりそうなのは誰？",
  },
  never: {
    en: "Never have I ever…",
    da: "Jeg har aldrig…",
    de: "Ich habe noch nie…",
    fr: "Je n’ai jamais…",
    ja: "今まで一度も…",
  },
};

// One card in each language, to show the AI the grammar a card needs after its opening.
export const partyExamples = {
  likely: {
    en: "start a dance party in an elevator",
    da: "starte en dansefest i en elevator",
    de: "im Aufzug eine Tanzparty starten",
    fr: "lancer une soirée dansante dans un ascenseur",
    ja: "エレベーターでダンスパーティーを始める",
  },
  never: {
    en: "worn mismatched shoes to a party",
    da: "haft to forskellige sko på til en fest",
    de: "zwei verschiedene Schuhe auf einer Party getragen",
    fr: "porté des chaussures dépareillées à une soirée",
    ja: "左右ちがう靴でパーティーに行ったことがない",
  },
};

// English names for the AI brief. The screens show the translated names.
// Naughty belongs to the card games alone: a trivia game's difficulty has the first three steps (`difficulties` in game.mjs).
export const partyVibes = { easy: "Chill", mixed: "Playful", hard: "Chaotic", naughty: "Naughty" };
export const vibes = Object.keys(partyVibes);

export function isPartyFormat(format) {
  return Object.hasOwn(partyFormats, format);
}

export function shuffle(entries, random) {
  const result = [...entries];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

// `error` is "" or the reason the list cannot be used: "few", "many", "long" or "duplicate".
export function readRoster(value, playerCount, playerName = (number) => `Player ${number}`) {
  // Names are separated by commas, semicolons or new lines, including the commas a Japanese keyboard types.
  // An accented letter can be typed as one character or as a letter and its accent: both are read as the same name.
  const names = value.normalize("NFC").split(/[,，、;；\n]+/).map((name) => name.trim()).filter(Boolean);
  if (!names.length) return {
    names: Array.from({ length: playerCount }, (_, index) => playerName(index + 1)),
    error: "",
  };
  if (names.length < 2) return { names, error: "few" };
  if (names.length > 24) return { names, error: "many" };
  if (names.some((name) => name.length > 24)) return { names, error: "long" };
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
    return { names, error: "duplicate" };
  }
  return { names, error: "" };
}

// How much the table drinks: no drinks at all, or one, two or three sips at a time.
// A sip is of whatever is in the glass, and a game saved before the levels existed plays at one sip.
export const drinkLevels = ["dry", "aperitif", "house", "last"];
export const defaultDrinkLevel = "aperitif";
const sipCounts = { dry: 0, aperitif: 1, house: 2, last: 3 };
// The share of cards that carry a twist: about one in six, and a little more often as the level rises.
const twistShare = { dry: 0, aperitif: 1 / 6, house: 1 / 4.5, last: 1 / 3.5 };

export function isDrinkLevel(value) {
  return drinkLevels.includes(value);
}

export function drinkLevel(session) {
  return isDrinkLevel(session.drinks) ? session.drinks : defaultDrinkLevel;
}

export function sips(level) {
  return sipCounts[isDrinkLevel(level) ? level : defaultDrinkLevel];
}

// Surprises that turn up on a card now and then. A drinking buddy and a house rule stay in force
// for the cards that follow; "finish" empties a glass and only ever appears once, late, at the top level.
export const twists = ["cheers", "give", "buddy", "rule", "categories", "table", "water", "finish"];
export const lastingTwists = { buddy: 3, rule: 3 };
const twistFree = 3;

// One entry per card: the twist it carries, or null. Chosen when the game starts and saved with it,
// so a reload keeps the same surprises. Never in the first three cards and never two in a row.
export function planTwists(count, level, random = Math.random) {
  const steps = Array.from({ length: count }, () => null);
  const wanted = Math.round(count * (twistShare[level] ?? 0));
  const places = [];
  for (const index of shuffle(steps.map((_, index) => index).slice(twistFree), random)) {
    if (places.length < wanted && !places.some((taken) => Math.abs(taken - index) === 1)) places.push(index);
  }
  places.sort((a, b) => a - b);
  let bag = [];
  for (const index of places) {
    // A rule for the next three cards needs three cards after it: near the end of the deck another twist is taken.
    const fits = (twist) => index < count - (lastingTwists[twist] ?? 0);
    if (!bag.some(fits)) bag = shuffle(twists.filter((twist) => twist !== "finish"), random);
    steps[index] = bag.splice(bag.findIndex(fits), 1)[0];
  }
  const late = places.findLast((index) => index >= count * 2 / 3);
  if (level === "last" && late !== undefined) steps[late] = "finish";
  return steps;
}

function partyReader(session, index) {
  return session.players[index % session.players.length];
}

// What the current card asks of the glasses: the level, the sips it is worth, the twist on the card
// and the rules from earlier cards that are still in force (with the cards each has left, this one included).
export function partyDrinks(session) {
  const level = drinkLevel(session);
  const index = session.completed.length;
  const steps = level === "dry" || !Array.isArray(session.steps) ? [] : session.steps;
  const rules = [];
  // A game planned by an earlier build may have a rule so late that the deck ends first: it never counts more
  // cards than there are left.
  const remaining = session.game.items.length - index;
  for (let from = Math.max(0, index - 3); from < index; from++) {
    const length = lastingTwists[steps[from]];
    if (length && index - from <= length) {
      rules.push({ twist: steps[from], reader: partyReader(session, from), from, left: Math.min(from + length - index + 1, remaining) });
    }
  }
  // A glass is only emptied at the top level, even when the level was lowered after the card was planned.
  const twist = steps[index] === "finish" && level !== "last" ? "cheers" : steps[index] ?? null;
  return { level, sips: sips(level), twist, rules };
}

export function createPartySession(format, game, players, { drinks = defaultDrinkLevel } = {}, random = Math.random) {
  const level = isDrinkLevel(drinks) ? drinks : defaultDrinkLevel;
  return {
    format, game: structuredClone(game), players: [...players], completed: [], pick: null,
    drinks: level, steps: planTwists(game.items.length, level, random),
  };
}

export function partyTurn(session) {
  const index = session.completed.length;
  if (index >= session.game.items.length) return null;
  const { players } = session;
  const reader = players[index % players.length];
  // In Most Likely To the whole table is on every card: a friend asked why only two of four names were offered.
  return { index, reader, nominees: session.format === "likely" ? [...players] : [] };
}

export function partyAction(session, action, random = Math.random) {
  // The level can change mid-game. The cards already played keep their twists; the rest are planned afresh.
  if (action.type === "drinks" && isDrinkLevel(action.level)) {
    if (action.level === drinkLevel(session) && session.drinks) return session;
    const played = session.completed.length + 1;
    const count = session.game.items.length;
    const steps = [
      ...Array.from({ length: Math.min(played, count) }, (_, index) => session.steps?.[index] ?? null),
      ...planTwists(count, action.level, random).slice(played),
    ];
    // The seam must not put two twists side by side, and a glass is only emptied once a game.
    if (steps[played - 1] && steps[played]) steps[played] = null;
    // A drinking buddy or a house rule is not handed out again while the last one is still in force.
    for (let index = played; index < steps.length; index++) {
      const length = lastingTwists[steps[index]];
      if (length && steps.slice(Math.max(0, index - length), index).includes(steps[index])) steps[index] = "cheers";
    }
    const first = steps.indexOf("finish");
    for (let index = first + 1; first >= 0 && index < steps.length; index++) if (steps[index] === "finish") steps[index] = "cheers";
    return { ...session, drinks: action.level, steps };
  }
  if (action.type === "back" && session.completed.length) {
    return { ...session, pick: null, completed: session.completed.slice(0, -1) };
  }
  const turn = partyTurn(session);
  if (!turn || action.index !== turn.index) return session;
  if (action.type === "pick" && turn.nominees.includes(action.name)) {
    // A second tap on the same friend takes the pick back.
    return { ...session, pick: session.pick === action.name ? null : action.name };
  }
  if (action.type === "next") {
    return { ...session, pick: null, completed: [...session.completed, turn.index] };
  }
  return session;
}
