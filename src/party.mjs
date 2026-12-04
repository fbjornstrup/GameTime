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
export const partyVibes = { easy: "Chill", mixed: "Playful", hard: "Chaotic" };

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
  // Names are separated by commas or new lines, including the commas a Japanese keyboard types.
  const names = value.split(/[,，、\n]+/).map((name) => name.trim()).filter(Boolean);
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

export function createPartySession(format, game, players) {
  return { format, game: structuredClone(game), players: [...players], completed: [], pick: null };
}

export function partyTurn(session) {
  const index = session.completed.length;
  if (index >= session.game.items.length) return null;
  const { players } = session;
  const reader = players[index % players.length];
  if (session.format !== "likely") return { index, reader, nominees: [] };
  const stride = Math.ceil(players.length / session.game.items.length);
  const first = (index * stride + 1) % players.length;
  const gap = 1 + Math.floor(index * stride / players.length) % (players.length - 1);
  return { index, reader, nominees: [players[first], players[(first + gap) % players.length]] };
}

export function partyAction(session, action) {
  if (action.type === "back" && session.completed.length) {
    return { ...session, pick: null, completed: session.completed.slice(0, -1) };
  }
  const turn = partyTurn(session);
  if (!turn || action.index !== turn.index) return session;
  if (action.type === "pick" && turn.nominees.includes(action.name)) {
    return { ...session, pick: action.name };
  }
  if (action.type === "next") {
    return { ...session, pick: null, completed: [...session.completed, turn.index] };
  }
  return session;
}
