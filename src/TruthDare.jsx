import { useEffect, useRef, useState } from "react";
import { Confetti, Lightning, Question, Shuffle } from "@phosphor-icons/react";
import { Segmented, Stepper } from "./Controls.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, LoadingState, RoundProgress } from "./GameFeedback.jsx";
import { FriendWheel } from "./FriendWheel.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { difficulties } from "./game.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";
import {
  defaultTruthDareRounds, fallbackTruthDarePrompt, maxTruthDareTurns, randomTruthDareChoice,
  truthDareCandidates, truthDareChoices, truthDareFormat, truthDareTurn, usedTruthDarePrompts, validTruthDarePrompt,
} from "./truth-dare.mjs";

export function TruthDareSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, sample, onUpdate, onStart, onBack,
}) {
  const { t } = useLanguage();
  const { difficulty = "mixed", notes = "" } = draft ?? {};
  const { names, error } = readRoster(roster, playerCount, (number) => t("roster.player", { number }));
  const rounds = draft?.rounds ?? defaultTruthDareRounds(names.length);

  function update(patch) {
    onUpdate((previous) => ({ ...previous, ...patch }));
  }

  return (
    <div className="standard-page setup-page" data-party={truthDareFormat}>
      <button className="text-button back-link" onClick={onBack}>{t("common.allGames")}</button>
      <h1 tabIndex={-1} data-page-heading>{t("format.truth-dare.name")}</h1>
      <p className="intro">{t(sample ? "truthDare.intro.sample" : "truthDare.intro.custom")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("truthDare.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(names, { difficulty, notes: sample ? "" : notes, sample, rounds });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <Stepper label={t("truthDare.rounds")} value={rounds} min={1} max={maxTruthDareTurns} onChange={(value) => update({ rounds: value })} />
          <DrinkLevel value={drinks} onChange={onDrinksChange} />
          {!sample && <>
            <Segmented label={t("common.vibe")} value={difficulty} onChange={(value) => update({ difficulty: value })}
              options={difficulties.map((value) => ({ value, label: t(`vibe.${value}`) }))} />
            <label><span>{t("truthDare.lore")} <small>{t("common.optional")}</small></span>
              <textarea rows={3} maxLength={1500} value={notes}
                placeholder={t("truthDare.lorePlaceholder")}
                onChange={(event) => update({ notes: event.target.value })} />
            </label>
          </>}
          <button type="submit" className="button" disabled={Boolean(error)}>{t(sample ? "common.playSample" : "truthDare.pickFriend")}</button>
        </form>
        <aside className="panel setup-game" aria-label={t("common.rules")}>
          <img src="/art/club-truth-dare.jpg" alt="" />
          <div className="setup-game-copy">
            <h2>{t("truthDare.rulesHeading")}</h2>
            <p>{t("truthDare.rules")}</p>
            <p>{t("truthDare.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function TruthDareGame({ session, onAction, onDrinksChange, onReplay, onExit, reduceMotion }) {
  const { language, t, content } = useLanguage();
  const [pending, setPending] = useState(null);
  const request = useRef(null);
  const promptHeading = useRef(null);
  const friendHeading = useRef(null);
  const { card } = session;
  const turn = truthDareTurn(session);
  const picked = Boolean(card) || session.pickedTurn === turn?.index;
  const level = drinkLevel(session);
  const dry = level === "dry";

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
      reveal(fallbackTruthDarePrompt(choice, used, Math.random, content.truthDare), "sample");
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
        body: JSON.stringify({
          format: truthDareFormat, language, choice, difficulty: session.difficulty, notes: session.notes, used,
          round: turn.index + 1, rounds: session.turnOrder.length,
        }),
      });
      const data = await response.json();
      if (!response.ok || !validTruthDarePrompt(data.prompt, used)) throw new Error("No usable prompt");
      if (!controller.signal.aborted) reveal(data.prompt, "live");
    } catch {
      if (!controller.signal.aborted) reveal(fallbackTruthDarePrompt(choice, used, Math.random, content.truthDare), "fallback");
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
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        {turn && <DrinkLevelMenu value={level} onChange={onDrinksChange} />}
      </div>
      {turn ? (
        <div className="card-deck" data-left={Math.min(2, session.turnOrder.length - turn.index - 1)}>
        <section key={turn.index} className="panel question-panel party-card turn-enter">
          <div className="party-card-meta">
            <RoundProgress value={turn.index + 1} total={session.turnOrder.length}
              label={t("common.roundOf", { number: turn.index + 1, total: session.turnOrder.length })} />
            {card && <strong>{turn.player}</strong>}
          </div>
          {card ? <>
            <p className={`party-prefix truth-dare-${card.choice}`}>{t(`truthDare.${card.choice}`)}</p>
            <h1 key={card.prompt} className="prompt-reveal" ref={promptHeading} tabIndex={-1} data-page-heading>{card.prompt}</h1>
            {card.source === "fallback" && <p className="field-note">{t("truthDare.fallback")}</p>}
            <div className="party-instruction">
              <DrinkLine sips={sips(level)}>{t(dry ? "drinks.truthDare.dry" : "drinks.truthDare", { count: sips(level) })}</DrinkLine>
            </div>
          </> : <FriendWheel key={`${session.id}-${turn.index}`} players={truthDareCandidates(session)}
            winner={turn.player} picked={picked} reduceMotion={reduceMotion}
            onPick={() => onAction({ type: "pick", index: turn.index })}>
            <div>
              <h1 className="friend-reveal" ref={friendHeading} tabIndex={-1} data-page-heading>{t("truthDare.youAreUp", { name: turn.player })}</h1>
              <p className="truth-dare-question">{t("truthDare.question")}</p>
              <div className="truth-dare-choices" role="group" aria-label={t("truthDare.choose")}>
                {Object.keys(truthDareChoices).map((choice) => (
                  <button key={choice} className={`button truth-dare-${choice}`} disabled={Boolean(pending)}
                    onClick={() => void choose(choice)}>
                    {choice === "truth" ? <Question size={32} weight="light" aria-hidden="true" />
                      : <Lightning size={32} weight="light" aria-hidden="true" />}
                    {t(`truthDare.${choice}`)}
                  </button>
                ))}
                <button className="button button-outline truth-dare-surprise" disabled={Boolean(pending)}
                  onClick={() => void choose(randomTruthDareChoice())}><Shuffle size={21} aria-hidden="true" />{t("common.surprise")}</button>
              </div>
            </div>
          </FriendWheel>}
          {pending && <LoadingState>
            {t(`truthDare.${card ? "rewriting" : "writing"}.${pending}`)}
          </LoadingState>}
          <div className="party-card-footer">
            <p>{t(dry ? "drinks.footer.dry" : "drinks.footer")}</p>
            {card ? <div className="action-row">
              <button className="button button-outline" disabled={Boolean(pending)}
                onClick={() => void choose(card.choice)}>{t("truthDare.reroll")}</button>
              <button className="button" onClick={next}>
                {t(turn.index + 1 === session.turnOrder.length ? "truthDare.finish" : "truthDare.next")}
              </button>
            </div> : picked && <button className="text-button" onClick={next}>{t("truthDare.pass")}</button>}
          </div>
        </section>
        </div>
      ) : (
        <section className="panel results party-card">
          <Celebration />
          <Confetti size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{t("format.truth-dare.name")}</p>
          <h1 tabIndex={-1} data-page-heading>{t("truthDare.done")}</h1>
          <p>{t("truthDare.roundsPlayed", { count: session.completed.length })} · {t("common.playerCount", { count: session.players.length })}</p>
          <div className="action-row">
            <button className="button" onClick={onReplay}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
          </div>
        </section>
      )}
    </div>
  );
}
