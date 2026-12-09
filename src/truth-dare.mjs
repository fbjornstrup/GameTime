import { isLanguage } from "./i18n/languages.mjs";
import { noteFacts, planLore } from "./lore.mjs";
import { defaultDrinkLevel, isDrinkLevel, shuffle } from "./party.mjs";

export const truthDareFormat = "truth-dare";
export const truthDareInfo = { count: 12 };
// The two choices. The screens show their translated names.
export const truthDareChoices = { truth: "Truth", dare: "Dare" };
export const maxTruthDareTurns = 24;
// Leave at least one of the 24 ready-to-play prompts of either type available.
const promptHistoryLimit = 23;
export const defaultTruthDareRounds = (playerCount) => Math.max(truthDareInfo.count, playerCount);

export function randomTruthDareChoice(random = Math.random, truthAllowed = true) {
  return truthAllowed && random() < 0.5 ? "truth" : "dare";
}

// Surprises that turn up on a turn now and then, chosen when the game starts and saved with it.
// double: the friend who asks does it too. table: the others choose truth or dare.
// hotseat: no card, everyone asks one question. pick: the player chooses who goes next.
export const truthDareTwists = ["double", "table", "hotseat", "pick"];
const twistFree = 2;

// One entry per turn: the twist it carries, or null. About one turn in four, never in the first
// two turns and never two turns in a row; every twist comes up once before any comes up again.
export function planTruthDareTwists(rounds, random = Math.random) {
  const steps = Array.from({ length: rounds }, () => null);
  const wanted = Math.floor(rounds / 4);
  const places = [];
  for (const index of shuffle(steps.map((_, index) => index).slice(twistFree), random)) {
    if (places.length < wanted && !places.some((taken) => Math.abs(taken - index) < 2)) places.push(index);
  }
  places.sort((a, b) => a - b);
  let bag = [];
  for (const index of places) {
    if (!bag.length) bag = shuffle(truthDareTwists, random);
    // Choosing who goes next is no use on the last turn.
    const pick = bag.findIndex((twist) => twist !== "pick" || index < rounds - 1);
    if (pick >= 0) steps[index] = bag.splice(pick, 1)[0];
  }
  return steps;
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
  const twists = planTruthDareTwists(rounds, random);
  // A hot seat has no card to build a fact into.
  const lore = planLore(sample ? "" : notes, rounds, twists.flatMap((twist, index) => twist === "hotseat" ? [index] : []), random);
  return {
    format: truthDareFormat, players: [...players], difficulty, notes, sample, rounds,
    drinks: isDrinkLevel(drinks) ? drinks : defaultDrinkLevel,
    turnOrder: turnOrder.slice(0, rounds), completed: [], card: null, pickedTurn: null, twists, lore,
  };
}

// What a number of rounds gives each friend. A round is one friend's turn and everyone has one in each
// cycle, so two friends never differ by more than a turn; `without` counts the friends who would get none.
export function turnsEach(rounds, friends) {
  return { low: Math.floor(rounds / friends), high: Math.ceil(rounds / friends), without: Math.max(0, friends - rounds) };
}

export function truthDareTurn(session) {
  const index = session.completed.length;
  return index < session.turnOrder.length ? { index, player: session.turnOrder[index] } : null;
}

// Everyone has one turn in each cycle of the turn order. These are the friends still waiting in the
// cycle of the given turn, that turn's own player included.
export function truthDareCandidates(session, index = session.completed.length) {
  const cycleStart = index - index % session.players.length;
  const played = session.turnOrder.slice(cycleStart, index);
  return session.players.filter((name) => !played.includes(name));
}

// The friend who asks "truth or dare?": whoever had the turn before. The first turn is asked by
// the friend who closes the first cycle, or anyone else when there is no such friend.
export function truthDareAsker(session, index = session.completed.length) {
  const player = session.turnOrder[index];
  const before = index > 0 ? session.turnOrder[index - 1]
    : session.turnOrder[Math.min(session.players.length, session.turnOrder.length) - 1];
  return before && before !== player ? before : session.players.find((name) => name !== player);
}

// The current player's last two turns were both truths: this one is a dare.
export function truthLocked(session, index = session.completed.length) {
  const player = session.turnOrder[index];
  const choices = session.completed.flatMap((card, turn) => session.turnOrder[turn] === player ? [card?.choice ?? null] : []);
  return choices.length >= 2 && choices.slice(-2).every((choice) => choice === "truth");
}

// Who may be chosen to go next on a "pick" turn: the friends still waiting in this cycle, or
// everyone else when this turn closes the cycle.
export function nextCandidates(session, index = session.completed.length) {
  if (index + 1 >= session.turnOrder.length) return [];
  const player = session.turnOrder[index];
  return truthDareCandidates(session, index + 1).filter((name) => name !== player);
}

// The twist on the current turn, or null. A game saved before the twists has none. The table cannot choose
// when only a dare is allowed, so that twist is left out; a pick with only one friend left to pick becomes a double dare.
export function truthDareTwist(session, index = session.completed.length) {
  const twist = Array.isArray(session.twists) ? session.twists[index] ?? null : null;
  if (!truthDareTwists.includes(twist)) return null;
  if (twist === "table" && truthLocked(session, index)) return null;
  if (twist === "pick" && nextCandidates(session, index).length < 2) return "double";
  return twist;
}

// The fact about the group this turn is built on, or "". A game saved before the plan existed
// used its notes on every fourth turn, a fact at a time.
export function truthDareLore(session, index = session.completed.length) {
  if (session.sample) return "";
  if (Array.isArray(session.lore)) return typeof session.lore[index] === "string" ? session.lore[index] : "";
  const facts = noteFacts(session.notes);
  return facts.length && index % 4 === 2 ? facts[Math.floor(index / 4) % facts.length] : "";
}

// What the night came to: how many truths, dares and passes, and who took on the most dares.
export function truthDareSummary(session) {
  const counts = { truth: 0, dare: 0, hotseat: 0, pass: 0 };
  const dares = new Map();
  session.completed.forEach((card, index) => {
    if (!card) counts.pass++;
    else if (Object.hasOwn(truthDareChoices, card.choice) || card.choice === "hotseat") counts[card.choice]++;
    if (card?.choice === "dare") dares.set(session.turnOrder[index], (dares.get(session.turnOrder[index]) ?? 0) + 1);
  });
  const ranked = [...dares].sort((a, b) => b[1] - a[1]);
  const bravest = ranked.length && ranked[0][1] >= 2 && ranked[0][1] > (ranked[1]?.[1] ?? 0) ? ranked[0][0] : null;
  return { ...counts, bravest };
}

export function usedTruthDarePrompts(session) {
  return session.recentPrompts ?? [
    ...session.completed.flatMap((card) => card?.prompt ? [card.prompt] : []),
    ...(session.card ? [session.card.prompt] : []),
  ].slice(-promptHistoryLimit);
}

// Moves the chosen friend to the next turn, swapping places within the cycle so that everyone still
// has one turn per cycle. A friend never gets two turns in a row.
function chooseNext(session, index, name) {
  const order = [...session.turnOrder];
  const size = session.players.length;
  const next = index + 1;
  const cycleEnd = Math.min(order.length, next - next % size + size);
  const from = order.indexOf(name, next);
  if (from >= next && from < cycleEnd) [order[next], order[from]] = [order[from], order[next]];
  else order[next] = name;
  for (let turn = next + 1; turn < order.length; turn++) {
    if (order[turn] !== order[turn - 1]) continue;
    const swap = order.findIndex((other, at) => at > turn && at - at % size === turn - turn % size && other !== order[turn - 1]);
    if (swap > 0) [order[turn], order[swap]] = [order[swap], order[turn]];
    // A last cycle of a single turn has nobody to swap with: the turn goes to the friend who has waited longest.
    else order[turn] = session.players.filter((other) => other !== order[turn - 1])
      .sort((a, b) => order.lastIndexOf(a, turn - 1) - order.lastIndexOf(b, turn - 1))[0];
  }
  return order;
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
    const twist = truthDareTwist(session);
    const chosen = twist === "pick" && session.card && nextCandidates(session).includes(action.nextPlayer) ? action.nextPlayer : null;
    return {
      ...session, card: null, pickedTurn: null,
      completed: [...session.completed, twist === "hotseat" ? { choice: "hotseat" } : session.card],
      ...(chosen ? { turnOrder: chooseNext(session, turn.index, chosen) } : {}),
    };
  }
  const { card } = session;
  if (action.type !== "reveal" || action.previousPrompt !== card?.prompt ||
      (card && action.choice !== card.choice) || !Object.hasOwn(truthDareChoices, action.choice)) return session;
  // A hot seat has no card, and after two truths in a row the next turn is a dare.
  const twist = truthDareTwist(session);
  if (twist === "hotseat" || (!card && action.choice === "truth" && truthLocked(session))) return session;

  const used = usedTruthDarePrompts(session);
  if (!validTruthDarePrompt(action.prompt, used)) return session;
  return {
    ...session,
    pickedTurn: turn.index,
    card: { choice: action.choice, prompt: action.prompt, source: action.source,
      ...(isLanguage(action.language) ? { language: action.language } : {}) },
    recentPrompts: [...used, action.prompt].slice(-promptHistoryLimit),
  };
}
