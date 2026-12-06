import { defaultDrinkLevel, isDrinkLevel, shuffle } from "./party.mjs";

export const truthDareFormat = "truth-dare";
export const truthDareInfo = { count: 12 };
// The two choices. The screens show their translated names.
export const truthDareChoices = { truth: "Truth", dare: "Dare" };
export const maxTruthDareTurns = 24;
// Leave at least one of the 24 ready-to-play prompts of either type available.
const promptHistoryLimit = 23;
export const defaultTruthDareRounds = (playerCount) => Math.max(truthDareInfo.count, playerCount);

export function randomTruthDareChoice(random = Math.random) {
  return random() < 0.5 ? "truth" : "dare";
}

export const readyPrompts = {
  truth: [
    "What harmless habit would make a great running joke in a sitcom about you?",
    "What’s the funniest detail you remember from a trip with this group?",
    "Which snack do you secretly think is worth planning a whole afternoon around?",
    "What song do you know much better than anyone here would guess?",
    "Which of your past outfits would you put in a museum of questionable decisions?",
    "What’s your most unreasonably specific comfort meal?",
    "What completely ordinary thing are you surprisingly good at?",
    "What’s a silly opinion you’d happily defend in a debate?",
    "What phrase have you picked up from this group?",
    "What’s the most ridiculous item you’ve ever packed just in case?",
    "What childhood game do you think you’d still win today?",
    "What’s a tiny inconvenience that always makes you laugh?",
    "Which film would you choose to recreate with this group?",
    "What’s the funniest thing you’ve done while trying to look cool?",
    "What’s a hobby you tried once and still talk about?",
    "What small disaster turned into a story you now love telling?",
    "Which fictional character would fit right into your friend group?",
    "What’s the strangest compliment you’ve ever received?",
    "What ordinary object would you save first from an imaginary museum heist?",
    "What’s the last thing you bought just because it made you smile?",
    "What outdated trend do you wish would come back for a day?",
    "Which everyday task do you turn into a performance when you’re alone?",
    "What’s a group tradition you hope you’ll still be doing in ten years?",
    "If you had a one-line intro on a game show, what should it say?",
  ],
  dare: [
    "Give a ten-second acceptance speech for the award for Best Snack Strategy.",
    "Invent a jingle for a completely imaginary cereal.",
    "Describe the room like a very serious wildlife documentary narrator.",
    "Give a seated victory pose for winning an event called Competitive Napping.",
    "Pitch your favourite comfort food as a luxury invention.",
    "Speak one line like a villain announcing an unusually friendly plan.",
    "Invent a mascot for the group and introduce it.",
    "Mime opening an envelope that contains the world’s tiniest surprise.",
    "Deliver a short weather forecast for the mood in the room.",
    "Tell a five-word story about a lost penguin.",
    "Make up a movie title about the last snack you ate.",
    "Name three imaginary flavours of ice cream as fast as you can.",
    "Pretend you’re a radio host introducing a song called The Lost Sock.",
    "Give a one-sentence pep talk to an imaginary nervous houseplant.",
    "Invent a new word for the feeling of finding a snack you forgot about.",
    "Read the phrase ‘Where did the fries go?’ as dramatically as you can.",
    "Pitch a sequel to a well-known fairy tale in one sentence.",
    "Give an imaginary pet rock a name and a very specific job.",
    "Make up a polite complaint a ghost might leave in a hotel review.",
    "Describe your shoes as if they were fine art at an auction.",
    "Compose a one-line toast to a very underrated vegetable.",
    "Pretend to launch a podcast about an everyday object.",
    "Give a sports commentary for an imaginary snail crossing the finish line.",
    "Advertise the sofa like it’s the grand prize on a game show.",
  ],
};

// A leading "Truth:" or "Dare –" label, in any language the game speaks.
const choiceLabel = /^(?:truth|dare|sandhed|konsekvens|wahrheit|pflicht|vérité|action|真実|挑戦)(?:\s*[:：]\s*|\s+[–—-]\s+)/i;

export function cleanTruthDarePrompt(prompt) {
  return typeof prompt === "string"
    ? prompt.trim().replace(choiceLabel, "").trim()
    : "";
}

function promptKey(prompt) {
  return cleanTruthDarePrompt(prompt).replace(/\s+/g, " ").replace(/[.!?…]+$/, "").toLowerCase();
}

export function validTruthDarePrompt(prompt, used) {
  return typeof prompt === "string" && prompt.length <= 240 && Boolean(promptKey(prompt)) &&
    !used.some((earlier) => promptKey(earlier) === promptKey(prompt));
}

export function fallbackTruthDarePrompt(choice, used, random = Math.random, ready = readyPrompts) {
  const prompts = ready[choice].filter((prompt) => validTruthDarePrompt(prompt, used));
  return prompts[Math.floor(random() * prompts.length)];
}

export function createTruthDareSession(players, {
  difficulty = "mixed", notes = "", sample = false, rounds = defaultTruthDareRounds(players.length), drinks = defaultDrinkLevel,
} = {}, random = Math.random) {
  if (players.length < 2 || players.length > maxTruthDareTurns) {
    throw new RangeError("Truth or Dare needs 2 to 24 players.");
  }
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > maxTruthDareTurns) {
    throw new RangeError("Truth or Dare needs 1 to 24 rounds.");
  }
  const turnOrder = [];
  while (turnOrder.length < rounds) {
    const cycle = shuffle(players, random);
    if (cycle[0] === turnOrder.at(-1)) [cycle[0], cycle[1]] = [cycle[1], cycle[0]];
    turnOrder.push(...cycle);
  }
  return {
    format: truthDareFormat, players: [...players], difficulty, notes, sample, rounds,
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    turnOrder: turnOrder.slice(0, rounds), completed: [], card: null, pickedTurn: null,
  };
}

export function truthDareTurn(session) {
  const index = session.completed.length;
  return index < session.turnOrder.length ? { index, player: session.turnOrder[index] } : null;
}

export function truthDareCandidates(session) {
  const index = session.completed.length;
  const cycleStart = index - index % session.players.length;
  const played = session.turnOrder.slice(cycleStart, index);
  return session.players.filter((name) => !played.includes(name));
}

export function friendWheelRotation(count, winnerIndex) {
  return 5 * 360 + 360 - (winnerIndex + 0.5) * 360 / count;
}

export function usedTruthDarePrompts(session) {
  return session.recentPrompts ?? [
    ...session.completed.flatMap((card) => card ? [card.prompt] : []),
    ...(session.card ? [session.card.prompt] : []),
  ].slice(-promptHistoryLimit);
}

export function truthDareAction(session, action) {
  // The drinking level can be changed at any point in the game.
  if (action.type === "drinks") return isDrinkLevel(action.level) ? { ...session, drinks: action.level } : session;
  const turn = truthDareTurn(session);
  if (!turn || action.index !== turn.index) return session;
  if (action.type === "pick") {
    return session.pickedTurn === turn.index ? session : { ...session, pickedTurn: turn.index };
  }
  if (action.type === "next") {
    return { ...session, card: null, pickedTurn: null, completed: [...session.completed, session.card] };
  }
  const { card } = session;
  if (action.type !== "reveal" || action.previousPrompt !== card?.prompt ||
      (card && action.choice !== card.choice) || !Object.hasOwn(truthDareChoices, action.choice)) return session;

  const used = usedTruthDarePrompts(session);
  if (!validTruthDarePrompt(action.prompt, used)) return session;
  return {
    ...session,
    pickedTurn: turn.index,
    card: { choice: action.choice, prompt: action.prompt, source: action.source },
    recentPrompts: [...used, action.prompt].slice(-promptHistoryLimit),
  };
}
