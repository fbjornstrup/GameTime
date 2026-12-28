import { itemCount, finalIndex } from "./game.mjs";
import { totalTurns } from "./friends.mjs";
import { phaseOf } from "./impostor.mjs";

// Show where play will resume, without exposing a clue, secret role or ballot on the home screen.
export function resumeProgress(session, t) {
  const { format, game, players } = session;
  const played = (done, total) => t("play.progress", { done, total });
  switch (format) {
    case "friends": return played(session.log.length, totalTurns(session));
    case "impostor": {
      const phase = phaseOf(session);
      if (phase === "clues") return t("imp.talk") + " · " + ((session.clue ?? 0) + 1) + " / " + players.length;
      if (phase === "verdict") return t("imp.verdict");
      const next = phase === "cards" ? session.step + 1 : session.step - players.length;
      return t("imp." + phase) + " · " + next + " / " + players.length;
    }
    case "auction": return played(session.log.length, session.lots.length);
    case "dragon": return played(session.started - 1, session.plan.length);
    case "fireworks": return session.log.length === session.plan.length
      ? t("fireworks.countdown") : t("fireworks.progress", { count: session.plan.length - session.log.length });
    case "midnight": return session.log.length === session.cards.length - 1
      ? t("fireworks.countdown") : played(session.log.length, session.cards.length - 1);
    case "top10": return played(session.round, game.items.length);
    case "truth-dare": return played(session.completed.length, session.turnOrder.length);
    default: return played(session.completed.length, itemCount(format, game) + Number(finalIndex(format, game) !== null));
  }
}
