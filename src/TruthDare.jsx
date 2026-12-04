import { useEffect, useRef, useState } from "react";
import { Confetti, Lightning, Question, Shuffle } from "@phosphor-icons/react";
import { LoadingState, RoundProgress } from "./GameFeedback.jsx";
import { FriendWheel } from "./FriendWheel.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { partyVibes, readRoster } from "./party.mjs";
import {
  defaultTruthDareRounds, fallbackTruthDarePrompt, maxTruthDareTurns, randomTruthDareChoice,
  truthDareCandidates, truthDareChoices, truthDareFormat, truthDareTurn, usedTruthDarePrompts, validTruthDarePrompt,
} from "./truth-dare.mjs";

const roundCounts = Array.from({ length: maxTruthDareTurns }, (_, index) => index + 1);

export function TruthDareSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, sample, onUpdate, onStart, onBack,
}) {
  const { difficulty = "mixed", notes = "" } = draft ?? {};
  const { names, error } = readRoster(roster, playerCount);
  const rounds = draft?.rounds ?? defaultTruthDareRounds(names.length);

  function update(patch) {
    onUpdate((previous) => ({ ...previous, ...patch }));
  }

  return (
    <div className="standard-page setup-page" data-party={truthDareFormat}>
      <button className="text-button back-link" onClick={onBack}>← All games</button>
      <h1 tabIndex={-1} data-page-heading>Truth or Dare</h1>
      <p className="intro">{sample ? "Try a ready-to-play round with your group."
        : "Give us your group’s vibe and a little of its lore. We’ll pick who goes first."}</p>
      <div className="setup-grid">
        <form className="panel" aria-label="Truth or Dare setup" onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(names, { difficulty, notes: sample ? "" : notes, sample, rounds });
        }}>
          <div className="section-top"><h2>Who’s playing?</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <label><span>Rounds</span>
            <select value={rounds} onChange={(event) => update({ rounds: Number(event.target.value) })}>
              {roundCounts.map((count) => <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
          {!sample && <>
            <label><span>Vibe</span>
              <select value={difficulty} onChange={(event) => update({ difficulty: event.target.value })}>
                {Object.entries(partyVibes).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </label>
            <label><span>Inside jokes or group lore <small>Optional</small></span>
              <textarea rows={3} maxLength={1500} value={notes}
                placeholder="The emergency snack suitcase from our trip, or the karaoke song we always pick."
                onChange={(event) => update({ notes: event.target.value })} />
            </label>
          </>}
          <button type="submit" className="button" disabled={Boolean(error)}>{sample ? "Play sample" : "Pick a friend →"}</button>
        </form>
        <aside className="panel setup-game" aria-label="Game rules">
          <img src="/art/club-truth-dare.jpg" alt="" />
          <div className="setup-game-copy">
            <h2>One friend per round</h2>
            <p>Spin the wheel to pick a friend. Everyone gets a turn before names repeat. Then pick Truth, Dare, or Surprise me for a fresh prompt.</p>
            <p>Any drink works. Pass whenever you like.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function TruthDareGame({ session, onAction, onReplay, onExit, reduceMotion }) {
  const [pending, setPending] = useState(null);
  const request = useRef(null);
  const promptHeading = useRef(null);
  const friendHeading = useRef(null);
  const { card } = session;
  const turn = truthDareTurn(session);
  const picked = Boolean(card) || session.pickedTurn === turn?.index;

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (card) promptHeading.current?.focus();
  }, [card?.prompt]);
  useEffect(() => {
    if (picked && !card) friendHeading.current?.focus();
  }, [picked, turn?.index]);

  async function choose(choice) {
    if (!turn || !picked || request.current) return;
    const used = usedTruthDarePrompts(session);
    const reveal = (prompt, source) => onAction({
      type: "reveal", index: turn.index, choice, prompt, source, previousPrompt: card?.prompt,
    });
    if (session.sample) {
      reveal(fallbackTruthDarePrompt(choice, used), "sample");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(choice);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ format: truthDareFormat, choice, difficulty: session.difficulty, notes: session.notes, used }),
      });
      const data = await response.json();
      if (!response.ok || !validTruthDarePrompt(data.prompt, used)) throw new Error("No usable prompt");
      if (!controller.signal.aborted) reveal(data.prompt, "live");
    } catch {
      if (!controller.signal.aborted) reveal(fallbackTruthDarePrompt(choice, used), "fallback");
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  }

  function next() {
    request.current?.abort();
    request.current = null;
    setPending(null);
    onAction({ type: "next", index: turn.index });
  }

  return (
    <div className="standard-page party-play" data-party={truthDareFormat}>
      <div className="play-toolbar"><button className="text-button back-link" onClick={onExit}>← All games</button></div>
      {turn ? (
        <section key={turn.index} className="panel question-panel party-card turn-enter">
          <div className="party-card-meta">
            <RoundProgress value={turn.index + 1} total={session.turnOrder.length}
              label={`Round ${turn.index + 1} of ${session.turnOrder.length}`} />
            {card && <strong>{turn.player}</strong>}
          </div>
          {card ? <>
            <p className={`party-prefix truth-dare-${card.choice}`}>{truthDareChoices[card.choice]}</p>
            <h1 key={card.prompt} className="prompt-reveal" ref={promptHeading} tabIndex={-1} data-page-heading>{card.prompt}</h1>
            {card.source === "fallback" && <p className="field-note">Using a ready-to-play prompt this turn.</p>}
          </> : <FriendWheel key={`${session.id}-${turn.index}`} players={truthDareCandidates(session)}
            winner={turn.player} picked={picked} reduceMotion={reduceMotion}
            onPick={() => onAction({ type: "pick", index: turn.index })}>
            <div>
              <h1 className="friend-reveal" ref={friendHeading} tabIndex={-1} data-page-heading>{turn.player}, you’re up.</h1>
              <p className="truth-dare-question">What’s it going to be?</p>
              <div className="truth-dare-choices" role="group" aria-label="Choose Truth or Dare">
                {Object.entries(truthDareChoices).map(([choice, label]) => (
                  <button key={choice} className={`button truth-dare-${choice}`} disabled={Boolean(pending)}
                    onClick={() => void choose(choice)}>
                    {choice === "truth" ? <Question size={32} weight="light" aria-hidden="true" />
                      : <Lightning size={32} weight="light" aria-hidden="true" />}
                    {label}
                  </button>
                ))}
                <button className="button button-outline truth-dare-surprise" disabled={Boolean(pending)}
                  onClick={() => void choose(randomTruthDareChoice())}><Shuffle size={21} aria-hidden="true" />Surprise me</button>
              </div>
            </div>
          </FriendWheel>}
          {pending && <LoadingState>
            {card ? `Finding another ${pending}…` : `Coming up with a ${pending}…`}
          </LoadingState>}
          <div className="party-card-footer">
            <p>Any drink works. Passing is always fine.</p>
            {card ? <div className="action-row">
              <button className="button button-outline" disabled={Boolean(pending)}
                onClick={() => void choose(card.choice)}>Reroll</button>
              <button className="button" onClick={next}>
                {turn.index + 1 === session.turnOrder.length ? "Finish game" : "Next friend →"}
              </button>
            </div> : picked && <button className="text-button" onClick={next}>Pass turn</button>}
          </div>
        </section>
      ) : (
        <section className="panel results party-card">
          <Confetti size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">Truth or Dare</p>
          <h1 tabIndex={-1} data-page-heading>That’s a wrap</h1>
          <p>{session.completed.length} {session.completed.length === 1 ? "round" : "rounds"} · {session.players.length} players</p>
          <div className="action-row">
            <button className="button" onClick={onReplay}>Play again</button>
            <button className="text-button" onClick={onExit}>Pick another game</button>
          </div>
        </section>
      )}
    </div>
  );
}
