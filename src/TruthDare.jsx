import { useEffect, useRef, useState } from "react";
import { Confetti, Crown, Lightning, LockSimple, Question, Shuffle } from "@phosphor-icons/react";
import { BackButton, Segmented, Stepper } from "./Controls.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, LoadingState, RoundProgress, ScoreBurst } from "./GameFeedback.jsx";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { within } from "./request.mjs";
import { SoundToggle, TurnOrder, TurnTwist, useNameShuffle, useShuffleSounds } from "./TurnShuffle.jsx";
import { drinkLevel, readRoster, sips, vibes } from "./party.mjs";
import {
  defaultTruthDareRounds, fallbackTruthDarePrompt, maxTruthDareTurns, nextCandidates, randomTruthDareChoice,
  truthDareAsker, truthDareCandidates, truthDareChoices, truthDareFormat, truthDareLore, truthDareSummary, truthDareTurn,
  truthDareTwist, truthLocked, turnsEach, usedTruthDarePrompts, validTruthDarePrompt,
} from "./truth-dare.mjs";

// The turn order is shown as a row of names while it still fits on a phone.
const mostNamesShown = 10;
const choiceIcons = { truth: Question, dare: Lightning };

// A sentence with a name in it, with the name in its own element: "{name}, truth or dare?"
export function withName(text, name, render) {
  const [before, after = ""] = text.split("{name}");
  return <>{before}{render(name)}{after}</>;
}

// A large name is a box of its own in its heading, and a line may break after a box: the comma or the stop
// that follows the name is kept inside it, so it never starts the next line.
export function nameTail(text) {
  const [before, rest = ""] = text.split("{name}");
  const tail = rest.match(/^[,，、.。!！?？:：;；]+/u)?.[0] ?? "";
  return { before, tail, after: rest.slice(tail.length), mark: tail ? (/[\u3000-\u30ff\uff00-\uffef]/u.test(tail) ? "wide" : "") : undefined };
}

export function TruthDareSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack, restart,
}) {
  const { t } = useLanguage();
  const { difficulty = "mixed", notes = "" } = draft ?? {};
  const { names, error } = readRoster(roster, playerCount, (number) => t("roster.player", { number }));
  const rounds = draft?.rounds ?? defaultTruthDareRounds(names.length);
  const turns = turnsEach(rounds, names.length);

  function update(patch) {
    onUpdate((previous) => ({ ...previous, ...patch }));
  }

  return (
    <div className="standard-page setup-page" data-party={truthDareFormat}>
      <h1 tabIndex={-1} data-page-heading>{t("format.truth-dare.name")}</h1>
      <p className="intro">{t("truthDare.intro.custom")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("truthDare.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(names, { difficulty, notes, rounds });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <Stepper label={t("truthDare.rounds")} value={rounds} min={1} max={maxTruthDareTurns} onChange={(value) => update({ rounds: value })} />
          {/* A round is one friend's turn, so the host sees what the number gives each friend, and who would be left out. */}
          {!error && <p className="field-note rounds-note" role="status" data-short={turns.without > 0 || undefined}>
            {turns.without ? t("truthDare.roundsHint.short", { count: turns.without })
              : turns.low === turns.high ? t("truthDare.roundsHint.even", { count: turns.low })
                : t("truthDare.roundsHint.uneven", turns)}
          </p>}
          <DrinkLevel value={drinks} onChange={onDrinksChange} game="dares" />
          <Segmented label={t("common.vibe")} value={difficulty} onChange={(value) => update({ difficulty: value })}
            hint={difficulty === "naughty" ? t("vibe.naughty.hint") : undefined}
            options={vibes.map((value) => ({ value, label: t(`vibe.${value}`) }))} />
          <label><span>{t("truthDare.lore")} <small>{t("common.optional")}</small></span>
            <textarea rows={3} maxLength={1500} value={notes}
              placeholder={t("truthDare.lorePlaceholder")}
              onChange={(event) => update({ notes: event.target.value })} />
            <small>{t("truthDare.loreHint")}</small>
          </label>
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{t(`roster.error.${error}`)}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className={restart ? "button button-outline" : "button"} disabled={Boolean(error)}>{t(restart ? "table.startNew" : "truthDare.pickFriend")}</button>
          </div>
        </form>
        <aside className="panel setup-game" aria-label={t("common.rules")}>
          <GameArt format={truthDareFormat} size={86} />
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

// The start of a turn: the names shuffle and land on the friend, who is asked "truth or dare?".
function TurnIntro({ session, turn, twist, pending, sounds, onLand, onChoose, headingRef }) {
  const { t } = useLanguage();
  const landed = session.pickedTurn === turn.index;
  const waiting = truthDareCandidates(session);
  const pool = waiting.length > 1 ? waiting : session.players;
  const { shown, step, running } = useNameShuffle({ pool, winner: turn.player, landed, onLand, sounds });
  const asker = truthDareAsker(session);
  const locked = truthLocked(session);
  const hotSeat = twist === "hotseat";
  const choices = Object.keys(truthDareChoices);
  const { before, tail, after, mark } = nameTail(t(hotSeat ? "truthDare.hotSeat" : "truthDare.yourTurn"));

  useEffect(() => {
    if (!running) headingRef.current?.focus({ preventScroll: true });
  }, [running]);

  return (
    <div className={`turn-intro${running ? " is-shuffling" : " is-landed"}`}>
      {session.players.length <= mostNamesShown && <TurnOrder players={session.players} waiting={waiting}
        lit={shown} landed={!running} />}
      <p className="turn-asker" aria-live="polite">
        {/* In the hot seat everyone asks, so no one friend is named as the one who does. */}
        {running ? t("truthDare.shuffling") : hotSeat ? null : withName(t("truthDare.asks"), asker, (name) => <strong>{name}</strong>)}
      </p>
      <h1 ref={headingRef} tabIndex={-1} data-page-heading aria-busy={running}>
        {before}
        <span className="turn-name" key={step} data-tail={mark}>
          {shown}{tail && <span className="turn-name-tail">{tail}</span>}{!running && <ScoreBurst />}
        </span>
        {after}
      </h1>
      {!running && <div className="turn-body">
        <TurnTwist twist={twist} player={turn.player} asker={asker} />
        {!hotSeat && <>
          <div className="truth-dare-choices" role="group" aria-label={t("truthDare.choose")}>
            {choices.map((choice) => {
              const Icon = choiceIcons[choice];
              const off = choice === "truth" && locked;
              return (
                <button key={choice} className={`button truth-dare-${choice}`} disabled={Boolean(pending) || off}
                  onClick={() => onChoose(choice)}>
                  {off ? <LockSimple size={30} weight="light" aria-hidden="true" /> : <Icon size={32} weight="light" aria-hidden="true" />}
                  {t(`truthDare.${choice}`)}
                </button>
              );
            })}
            {/* With truth locked there is nothing left to be surprised with: the only card is a dare. */}
            {twist !== "table" && !locked && <button className="button button-outline truth-dare-surprise" disabled={Boolean(pending)}
              onClick={() => onChoose(randomTruthDareChoice(Math.random, !locked))}>
              <Shuffle size={21} aria-hidden="true" />{t("common.surprise")}
            </button>}
          </div>
          {locked && <p className="truth-lock" role="note"><LockSimple size={17} aria-hidden="true" />{t("truthDare.truthLocked")}</p>}
        </>}
      </div>}
    </div>
  );
}

export function TruthDareGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
  const { language, t, content } = useLanguage();
  const [pending, setPending] = useState(null);
  const request = useRef(null);
  const promptHeading = useRef(null);
  const turnHeading = useRef(null);
  const { sounds, muted, toggle } = useShuffleSounds();
  const { card } = session;
  const turn = truthDareTurn(session);
  const landed = Boolean(card) || session.pickedTurn === turn?.index;
  const level = drinkLevel(session);
  const dry = level === "dry";
  const twist = turn ? truthDareTwist(session) : null;
  const asker = turn ? truthDareAsker(session) : null;
  const hotSeat = twist === "hotseat";
  const ready = session.difficulty === "naughty" ? content.naughty : content.truthDare;
  const choosers = twist === "pick" && card ? nextCandidates(session) : [];
  const last = turn && turn.index + 1 === session.turnOrder.length;

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (card) promptHeading.current?.focus();
  }, [card?.prompt]);

  async function choose(choice) {
    if (!turn || !landed || request.current) return;
    const used = usedTruthDarePrompts(session);
    // The prompt remembers the language it was written in, so its words still break correctly after a switch.
    const reveal = (prompt, source) => onAction({
      type: "reveal", index: turn.index, choice, prompt, source, language, previousPrompt: card?.prompt,
    });
    // A game started from a sample, before the samples were taken out, keeps playing the ready-made prompts.
    if (session.sample) {
      reveal(fallbackTruthDarePrompt(choice, used, Math.random, ready), "sample");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(choice);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // A turn that is not written in half a minute is played from the ready-made prompts.
        signal: within(30_000, controller.signal),
        // Only this turn's fact about the group travels with it, and most turns have none.
        body: JSON.stringify({
          format: truthDareFormat, language, choice, difficulty: session.difficulty, notes: truthDareLore(session), used,
          round: turn.index + 1, rounds: session.turnOrder.length,
        }),
      });
      const data = await response.json();
      if (!response.ok || !validTruthDarePrompt(data.prompt, used)) throw new Error("No usable prompt");
      if (!controller.signal.aborted) reveal(data.prompt, "live");
    } catch {
      if (!controller.signal.aborted) reveal(fallbackTruthDarePrompt(choice, used, Math.random, ready), "fallback");
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  }

  function next(nextPlayer) {
    request.current?.abort();
    request.current = null;
    setPending(null);
    onAction({ type: "next", index: turn.index, ...(nextPlayer ? { nextPlayer } : {}) });
  }

  const summary = turn ? null : truthDareSummary(session);
  const ChoiceIcon = card ? choiceIcons[card.choice] : null;

  return (
    <div className="standard-page party-play" data-party={truthDareFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {turn && <SoundToggle muted={muted} onToggle={toggle} />}
          {turn && <DrinkLevelMenu value={level} onChange={onDrinksChange} game="dares" />}
        </div>
      </div>
      {turn ? (
        <div className="card-deck" data-left={Math.min(2, session.turnOrder.length - turn.index - 1)}>
        <section key={turn.index} className="panel question-panel party-card turn-enter truth-dare-card"
          data-choice={card?.choice}>
          <div className="party-card-meta">
            <RoundProgress value={turn.index + 1} total={session.turnOrder.length}
              label={t("common.roundOf", { number: turn.index + 1, total: session.turnOrder.length })} />
            {card && <span>{withName(t("truthDare.asks"), asker, (name) => <span className="asker-name">{name}</span>)}</span>}
          </div>
          {card ? <>
            <ChoiceIcon className="card-watermark" weight="thin" aria-hidden="true" />
            {/* The friend whose card it is leads the card, in letters the table can read. */}
            <div className="card-for">
              <p className={`party-prefix truth-dare-${card.choice}`}>
                <ChoiceIcon size={18} weight="bold" aria-hidden="true" />{t(`truthDare.${card.choice}`)}
              </p>
              <strong className="card-for-name">{turn.player}</strong>
            </div>
            <h1 key={card.prompt} className="prompt-reveal" ref={promptHeading} tabIndex={-1} data-page-heading
              lang={card.language}>{card.prompt}</h1>
            {twist === "double" && <TurnTwist twist={twist} player={turn.player} asker={asker} compact />}
            {card.source === "fallback" && <p className="field-note">{t("truthDare.fallback")}</p>}
            <div className="party-instruction">
              <DrinkLine sips={sips(level)}>{t(dry ? "drinks.truthDare.dry" : "drinks.truthDare", { count: sips(level) })}</DrinkLine>
            </div>
          </> : <TurnIntro key={`${session.id}-${turn.index}`} session={session} turn={turn} twist={twist} pending={pending}
            sounds={sounds} headingRef={turnHeading}
            onLand={() => onAction({ type: "pick", index: turn.index })} onChoose={(choice) => void choose(choice)} />}
          {landed && hotSeat && <div className="party-instruction">
            <DrinkLine sips={sips(level)}>{t(dry ? "drinks.hotSeat.dry" : "drinks.hotSeat", { count: sips(level) })}</DrinkLine>
          </div>}
          {pending && <LoadingState>
            {t(`truthDare.${card ? "rewriting" : "writing"}.${pending}`)}
          </LoadingState>}
          <div className="party-card-footer">
            <p>{t(dry ? "drinks.footer.dry" : "drinks.footer")}</p>
            {card ? choosers.length > 0 ? <div className="next-pick">
              <div className="next-pick-top">
                <p className="field-label">{t("truthDare.whoNext")}</p>
                <button className="text-button" disabled={Boolean(pending)} onClick={() => void choose(card.choice)}>{t("truthDare.reroll")}</button>
              </div>
              {/* Not every friend is offered: those who have had this round's turn come back in the next. */}
              {choosers.length < session.players.length - 1 && <p className="field-note next-pick-note">{t("truthDare.whoNextHint")}</p>}
              <div className="next-pick-names">
                {choosers.map((name) => <button key={name} className="button button-outline" disabled={Boolean(pending)}
                  onClick={() => next(name)}>{name}</button>)}
              </div>
            </div> : <div className="action-row card-go">
              <button className="button button-outline" disabled={Boolean(pending)}
                onClick={() => void choose(card.choice)}>{t("truthDare.reroll")}</button>
              <button className="button" onClick={() => next()}>
                {t(last ? "truthDare.finish" : "truthDare.next")}
              </button>
            </div> : landed && (hotSeat
              ? <div className="card-go"><button className="button" onClick={() => next()}>{t(last ? "truthDare.finish" : "truthDare.next")}</button></div>
              : <button className="text-button" onClick={() => next()}>{t("truthDare.pass")}</button>)}
          </div>
        </section>
        </div>
      ) : (
        <section className="panel results party-card">
          <Celebration />
          <Confetti size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{t("format.truth-dare.name")}</p>
          <h1 tabIndex={-1} data-page-heading>{t("truthDare.done")}</h1>
          <ul className="truth-dare-tally">
            {["truth", "dare", "hotseat", "pass"].map((kind) => (summary[kind] > 0 || kind === "truth" || kind === "dare") &&
              <li key={kind} data-kind={kind}><strong>{summary[kind]}</strong>{t(`truthDare.tally.${kind}`, { count: summary[kind] })}</li>)}
          </ul>
          {summary.bravest && <p className="truth-dare-bravest"><Crown size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t("truthDare.bravest"), summary.bravest, (name) => <strong>{name}</strong>)}</span></p>}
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
