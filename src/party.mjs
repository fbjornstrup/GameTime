export const partyFormats = {
  likely: {
    name: "Most Likely To",
    description: "Two friends face off. Everyone votes.",
    label: "card",
    count: 12,
    prefix: "Who’s most likely to…",
    rules: "Vote between the two names on each card. The group’s pick can tell a story, take an optional sip, or pass.",
  },
  never: {
    name: "Never Have I Ever",
    description: "Read a card. See who has a story.",
    label: "card",
    count: 12,
    prefix: "Never have I ever…",
    rules: "Take turns reading the cards. If you’ve done it, put a finger down or take an optional sip. Share the story if you want.",
  },
};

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

export function readRoster(value, playerCount) {
  const names = value.split(/[,\n]+/).map((name) => name.trim()).filter(Boolean);
  if (!names.length) return {
    names: Array.from({ length: playerCount }, (_, index) => `Player ${index + 1}`),
    error: "",
  };
  if (names.length < 2) return { names, error: "Enter at least two names or leave the list blank." };
  if (names.length > 24) return { names, error: "Use up to 24 names." };
  if (names.some((name) => name.length > 24)) return { names, error: "Keep each name to 24 characters or fewer." };
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
    return { names, error: "Give everyone a different name or nickname." };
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
