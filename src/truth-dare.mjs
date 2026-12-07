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
    "What’s the last thing you pretended to like to be polite?",
    "Which lie do you tell most often to get out of plans?",
    "What’s the most childish thing you still do when nobody’s watching?",
    "Whose taste in music here would you ban from the speaker, and what’s your evidence?",
    "What’s the worst gift you’ve had to look delighted about?",
    "Who was your first celebrity crush, and does it still stand up?",
    "What’s your most-used excuse for being late, and has anyone ever believed it?",
    "What’s the funniest thing you’ve done while trying to look cool?",
    "What’s a compliment you got years ago and still think about?",
    "Who at this table would you trust least with your unlocked phone, and why?",
    "What’s the most trouble you were ever in at school?",
    "What have you bought after midnight that you had to explain when it arrived?",
    "When did you last pretend to be busy, and what were you really doing?",
    "What job would you be worst at, and how fast would they fire you?",
    "Which friend here gives the best advice, and which gives the most entertaining?",
    "What’s the pettiest reason you’ve ever gone off someone?",
    "What’s the worst date you’ve been on, in three sentences?",
    "What’s a text you wrote, deleted and are glad you never sent?",
    "What did you do on a night out that you only heard about the next day?",
    "Which of your opinions would get you thrown out of this group if you really defended it?",
    "What’s something everyone here seems to love that you secretly can’t stand?",
    "Who here would last longest on a desert island, and who would be first to go?",
    "What’s the most embarrassing thing you’ve searched for this month that you’re willing to say out loud?",
    "If this group handed out awards, which would you win, and which would you deserve?",
  ],
  dare: [
    "Sell the nearest object to the table as if it cost a fortune.",
    "Announce what you had for breakfast in the voice of a film trailer.",
    "Give everyone at the table a nickname, on the spot.",
    "Narrate what the person opposite you is doing, nature-documentary style, for twenty seconds.",
    "Show how you dance when your favourite song comes on, without leaving your seat.",
    "Hold eye contact with the person on your right for fifteen seconds without laughing.",
    "Give the weather forecast for how this table will feel tomorrow morning.",
    "Order an imaginary pizza like a Shakespearean actor.",
    "Tell the story of your morning as a fairy tale, starting with “Once upon a time”.",
    "Do a silent impression of a film until somebody names it.",
    "Speak only in questions until your next turn.",
    "Pay each person at the table a compliment, in ten words or fewer.",
    "Give a thirty-second best-man speech for the person on your left.",
    "Walk into the room the way you walk into a club, in slow motion.",
    "Do your best impression of someone at this table until somebody guesses who.",
    "Pitch tonight as a reality show, with a role for everyone at the table.",
    "Give a politician’s non-apology for the last thing you did wrong.",
    "Let the table pick a song, then perform its chorus as a dramatic poem.",
    "Commentate the next player’s turn like a cup final.",
    "Swap seats with someone and behave as them until your next turn.",
    "Make up an anthem for this group and sing its first line.",
    "Freeze like a statue: the table has ten seconds to make you laugh.",
    "Raise a toast to the person here who has known you longest, with one true story in it.",
    "Until your next turn, answer only to a new name the table chooses.",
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
