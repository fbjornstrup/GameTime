import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Coin, Crown, Fire, HandGrabbing, Tooth, Wind } from "@phosphor-icons/react";
import { Segmented, Stepper } from "./Controls.jsx";
import { DragonTable } from "./DragonArt.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import { mostCorners, seatSpots } from "./dragon-art.mjs";
import { createDragonSounds } from "./dragon-sounds.mjs";
import { motionOff } from "./motion.mjs";
import {
  canUndo, dragonFormat, dragonMood, dragonRounds, dragonSoundFor, dragonState, dragonSummary,
  dragonTempers, dragonTricks, readForfeits, tugLength,
} from "./dragon.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

const trickIcons = { gold: Coin, fire: Fire, swish: Wind };
const haptics = { tug: [10, 110, 10], pull: 8, gold: [12, 40, 12], fire: 60, swish: 20, bite: [40, 50, 140] };
// A party too large for name cards is shown as a row of names, while that still fits on a phone.
const mostNamesShown = 10;

// The name cards on the table, with every friend's bites. When the friends do not all fit (on a phone
// more than four, anywhere more than eight), one card stands for whoever's turn it is.
function tableSeats(players, current, bites) {
  const spots = seatSpots(players.length);
  const fit = !spots ? "none" : players.length > mostCorners ? "wide" : "all";
  const seats = spots ? players.map((name, index) => ({ name, spot: spots[index], active: name === current, bites: bites[name] })) : [];
  if (fit !== "all" && current) {
    seats.push({ name: current, spot: seatSpots(mostCorners)[0], active: true, bites: bites[current], lone: true });
  }
  return { seats, fit };
}

export function DragonSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack,
}) {
  const { t } = useLanguage();
  const { rounds = dragonRounds.start, temper = "sleepy", tricks = dragonTricks, forfeit = false, forfeitText = "" } = draft ?? {};
  const { names, error } = readRoster(roster, playerCount, (number) => t("roster.player", { number }));
  const forfeitHelp = useId();
  const update = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  const toggleTrick = (trick) => update({
    tricks: dragonTricks.filter((entry) => entry === trick ? !tricks.includes(trick) : tricks.includes(entry)),
  });

  return (
    <div className="standard-page setup-page dragon-setup" data-party={dragonFormat}>
      <button className="text-button back-link" onClick={onBack}>{t("common.allGames")}</button>
      <h1 tabIndex={-1} data-page-heading>{t("format.dragon.name")}</h1>
      <p className="intro">{t("dragon.intro")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("dragon.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(names, { rounds, temper, tricks, forfeit, ownForfeits: forfeit ? readForfeits(forfeitText) : [] });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <Stepper label={t("dragon.rounds")} value={rounds} min={dragonRounds.min} max={dragonRounds.max}
            onChange={(value) => update({ rounds: value })} />
          <DrinkLevel value={drinks} onChange={onDrinksChange} />
          <Segmented label={t("dragon.temper")} value={temper} onChange={(value) => update({ temper: value })}
            options={dragonTempers.map((value) => ({ value, label: t(`dragon.temper.${value}`) }))}
            hint={t(`dragon.temper.${temper}.hint`)} />
          <fieldset className="dragon-tricks">
            <legend className="field-label">{t("dragon.tricks")}</legend>
            <div className="dragon-trick-grid">
              {dragonTricks.map((trick) => {
                const on = tricks.includes(trick);
                const Icon = trickIcons[trick];
                return <button type="button" key={trick} aria-pressed={on} data-trick={trick} onClick={() => toggleTrick(trick)}>
                  <Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />
                  <span><strong>{t(`dragon.trick.${trick}`)}</strong><small>{t(`dragon.trick.${trick}.short`)}</small></span>
                  {on && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
                </button>;
              })}
            </div>
            <p className="field-note">{t(tricks.length ? "dragon.tricks.hint" : "dragon.tricks.none")}</p>
          </fieldset>
          <label className="check-row">
            <input type="checkbox" role="switch" checked={forfeit} onChange={(event) => update({ forfeit: event.target.checked })} />
            <span>{t("dragon.forfeit")}<small>{t("dragon.forfeit.hint")}</small></span>
          </label>
          {forfeit && <label className="dragon-forfeits">
            <span>{t("dragon.forfeits")} <small>{t("common.optional")}</small></span>
            <textarea rows={3} maxLength={4000} value={forfeitText} placeholder={t("dragon.forfeits.placeholder")}
              aria-describedby={forfeitHelp} onChange={(event) => update({ forfeitText: event.target.value })} />
            <small id={forfeitHelp}>{t("dragon.forfeits.hint")}</small>
          </label>}
          <button type="submit" className="button" disabled={Boolean(error)}>{t("dragon.start")}</button>
        </form>
        <aside className="panel setup-game dragon-preview" aria-label={t("common.rules")}>
          <DragonTable size="preview" mood={temper === "grumpy" ? "restless" : "calm"} label={t("dragon.preview")} />
          <div className="setup-game-copy">
            <h2>{t("dragon.rulesHeading")}</h2>
            <p>{t("dragon.rules")}</p>
            <p>{t("dragon.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

// A larger party in turn order, as a row of names: who pulls now, which way the turn goes, and how often
// each was bitten. `fit` says where the name cards take over: on wide screens, or nowhere.
function DragonSeats({ players, current, direction, bites, fit }) {
  const Arrow = direction > 0 ? ArrowRight : ArrowLeft;
  return (
    <div className="dragon-seats" data-fit={fit} aria-hidden="true">
      <span className="seat-direction" key={direction}><Arrow size={16} weight="bold" /></span>
      <ul className="turn-order">
        {players.map((name) => (
          <li key={name} data-state={name === current ? "lit" : "waiting"}>
            <span>{name}</span>
            {bites[name] > 0 && <span className="seat-bites"><Tooth size={13} weight="fill" />{bites[name]}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// How much room a text takes, in letters: a kana or kanji character is as wide as two and a bit. The style
// sheet writes a long heading smaller by it, so the heading stays on one line and the table keeps its place.
function letterWidth(text) {
  return Math.round([...text].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2.2 : 1), 0));
}

// What a trick tooth did, in the warm colours of the other games' twists, on one line so the table
// below stays where it is.
function TrickCard({ kind, name, count }) {
  const { t } = useLanguage();
  const Icon = trickIcons[kind];
  const dry = count === 0;
  const text = kind === "swish" ? t("dragon.swish.text")
    : t(`dragon.${kind}.text${dry ? ".dry" : ""}`, { name, count });
  return (
    <aside className="twist dragon-trick" data-trick={kind} aria-label={t("dragon.trickTooth")}>
      <span className="twist-icon"><Icon size={20} weight="light" aria-hidden="true" /></span>
      <p className="twist-name">{t(`dragon.trick.${kind}`)}</p>
      {kind === "swish" ? <p className="twist-text">{text}</p> : <DrinkLine sips={count}>{text}</DrinkLine>}
    </aside>
  );
}

// The change that has just happened on this screen, so it can be shown moving and heard. A reload, an undo
// or a new game shows nothing moving.
function useFresh(session) {
  const [seen, setSeen] = useState(session);
  const [fresh, setFresh] = useState(null);
  if (seen !== session) {
    setSeen(session);
    const cue = dragonSoundFor(seen, session);
    if (cue) {
      const tooth = cue === "regrow" || cue === "end" ? null : dragonState(session)?.last?.tooth ?? null;
      // `beat` alternates with every pull, so the same movement can play again on the next one.
      setFresh({ cue, tooth, key: `${session.started}-${session.pulls.length}`, beat: session.pulls.length % 2 });
    } else if (seen.id !== session.id || session.pulls.length < seen.pulls.length || session.started < seen.started) {
      setFresh(null);
    }
  }
  return fresh;
}

export function DragonGame({ session, onAction, onDrinksChange, onReplay, onExit }) {
  const { t } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createDragonSounds);
  const fresh = useFresh(session);
  // The tooth being tugged, before anyone learns what it does: { tooth, length }.
  const [tug, setTug] = useState(null);
  const tugTimer = useRef(0);
  const scrollTimer = useRef(0);
  useEffect(() => () => clearTimeout(tugTimer.current), []);
  const heading = useRef(null);
  const stage = useRef(null);
  const byKeyboard = useRef(false);
  const state = dragonState(session);
  const level = drinkLevel(session);
  const count = sips(level);

  // A phone that can buzz feels the bite, a heartbeat on the tug and a tick for every tooth. The speaker
  // button silences both sound and buzz.
  const feel = (cue) => {
    sounds.play(cue);
    if (!muted && haptics[cue]) {
      try { navigator.vibrate?.(haptics[cue]); } catch { /* Not every device can buzz. */ }
    }
  };
  useEffect(() => {
    if (fresh) feel(fresh.cue);
  }, [fresh, sounds]);

  // A pulled tooth or a pressed button leaves the page, and with it the keyboard's place: hand it to the
  // nearest tooth still in, to the friends to pick from after the golden tooth, or to the heading.
  // A tooth tapped with a finger or a mouse keeps no focus, so no tooth looks picked out for the next friend.
  useEffect(() => {
    if (!fresh || !stage.current) return undefined;
    const active = document.activeElement;
    const lost = !active || active === document.body || active.disabled;
    const names = stage.current.querySelector(".next-pick-names");
    const teeth = [...stage.current.querySelectorAll(".chomp-tooth:not(:disabled)")];
    const away = (element) => Math.abs(element.dataset.index - fresh.tooth);
    const nearest = fresh.tooth == null ? null : teeth.sort((a, b) => away(a) - away(b))[0];
    const target = fresh.cue === "bite" || fresh.cue === "regrow" ? heading.current
      : !byKeyboard.current ? null : names?.querySelector("button") ?? nearest;
    if (lost) target?.focus({ preventScroll: true });
    // Who drinks and what a trick tooth did stand above the table. On a phone that may have scrolled
    // away, so the page moves back to it once the table has shown what happened. A friend who taps the
    // next tooth first keeps the page where it is.
    if (!["bite", "gold", "fire", "swish"].includes(fresh.cue)) return undefined;
    scrollTimer.current = setTimeout(() => stage.current?.querySelector(".chomp-turn")
      ?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" }), fresh.cue === "bite" ? 900 : 600);
    return () => clearTimeout(scrollTimer.current);
  }, [fresh]);

  // A pick or an undo takes away the button that was pressed; the keyboard's place goes to the heading.
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const active = document.activeElement;
    if (!active || active === document.body || active.disabled) heading.current?.focus({ preventScroll: true });
  }, [session]);
  const act = (action) => {
    refocus.current = true;
    onAction(action);
  };
  // A tapped tooth is tugged for a moment before it comes out, longer as the odds of a bite grow. Every
  // other tooth waits meanwhile. With less motion it comes out at once.
  const pull = (tooth, viaKeyboard) => {
    if (tug) return;
    clearTimeout(scrollTimer.current);
    byKeyboard.current = viaKeyboard;
    const length = motionOff() ? 0 : tugLength(state);
    if (!length) {
      onAction({ type: "pull", tooth });
      return;
    }
    setTug({ tooth, length });
    feel("tug");
    tugTimer.current = setTimeout(() => {
      setTug(null);
      onAction({ type: "pull", tooth });
    }, length);
  };

  if (!state) return null;
  if (state.phase === "over") {
    return <DragonResults session={session} state={state} onReplay={onReplay} onExit={onExit} />;
  }

  const bitten = state.phase === "bitten";
  const mood = bitten ? "calm" : dragonMood(state);
  const last = state.last && state.last.round === state.round && !bitten ? state.last : null;
  const trick = last && dragonTricks.includes(last.kind) ? last : null;
  const bites = Object.fromEntries(session.players.map((name) => [name, state.tally[name].bitten]));
  const forfeit = bitten ? session.forfeits?.[state.round] : null;
  const finalRound = state.round + 1 === session.rounds;
  const victim = bitten ? state.last.player : null;

  const headingName = bitten ? victim : state.pick ? last.player : state.puller;
  const headingKey = bitten ? "dragon.bittenName" : state.pick ? "dragon.pickHeading" : "dragon.yourTurn";
  const headingText = `${bitten ? `${t("dragon.chomp")} ` : ""}${t(headingKey, { name: headingName })}`;
  // The line under the heading: what the last tooth did and the odds now, or how the round opens.
  const odds = bitten ? "" : t("dragon.odds", { count: state.biting, left: state.left });
  const happened = last?.kind === "safe" ? t("dragon.safe", { name: last.player })
    : last?.kind === "pass" ? t("dragon.passed", { name: last.player }) : "";
  const note = happened ? `${happened} ${odds}` : state.round ? t("dragon.regrown") : t(state.biting > 1 ? "dragon.hint.grumpy" : "dragon.hint");
  // Read out after a change on this screen: what the tooth did, then whose turn it is.
  const eventText = !fresh || bitten ? "" : trick ? t(`dragon.trick.${trick.kind}`) : happened;
  const { seats, fit } = tableSeats(session.players, headingName, bites);

  return (
    <div className="standard-page party-play dragon-play" data-party={dragonFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        <div>
          {canUndo(session, state) && <button className="text-button" disabled={Boolean(tug)}
            onClick={() => act({ type: "undo" })}>{t("dragon.undo")}</button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} />
        </div>
      </div>
      <div className="chomp-stage" ref={stage} data-phase={state.phase}>
        <div className="chomp-turn">
          {fit !== "all" && session.players.length <= mostNamesShown && <DragonSeats players={session.players}
            current={headingName} direction={state.direction} bites={bites} fit={fit} />}
          <h1 ref={heading} tabIndex={-1} data-page-heading className="chomp-heading" key={headingText}
            style={{ "--letters": letterWidth(headingText) }}>
            {bitten && `${t("dragon.chomp")} `}
            {withName(t(headingKey), headingName, (name) => <span className="turn-name">{name}</span>)}
          </h1>
          <div className="chomp-events">
            {bitten ? <>
              <DrinkLine sips={count}>
                {t(count ? "dragon.bite.text" : "dragon.bite.text.dry", { name: victim, count })}
                {forfeit && <> <span className="dragon-forfeit" lang={gameLanguage(session)}>{forfeit}</span></>}
              </DrinkLine>
              <div className="chomp-actions">
                <button className="button" onClick={() => onAction({ type: "next" })}>
                  {t(finalRound ? "dragon.results" : "dragon.nextRound")}
                </button>
              </div>
            </> : trick ? <div className="chomp-trick-row">
              <TrickCard key={trick.index} kind={trick.kind} name={trick.player} count={trick.kind === "swish" ? 0 : count} />
              {/* The heading asks who pulls next; these are the answers. */}
              {state.pick && <div className="next-pick-names" role="group" aria-label={t("dragon.whoNext")}>
                {session.players.filter((name) => name !== trick.player).map((name) => (
                  <button key={name} className="button button-outline" onClick={() => act({ type: "pick", name })}>{name}</button>
                ))}
              </div>}
            </div> : <p className="chomp-note" key={`${state.round}-${last?.index ?? "open"}`}>{note}</p>}
            <p className="visually-hidden" aria-live="polite">{fresh ? `${eventText} ${headingText}`.trim() : ""}</p>
          </div>
        </div>
        <DragonTable phase={bitten ? "bitten" : "pull"} pulled={state.pulled} golden={session.plan[state.round]?.tricks.gold ?? null}
          mood={mood} fresh={fresh} tugging={tug?.tooth ?? null} tug={tug?.length ?? 0} interactive={!bitten && !state.pick}
          onPull={pull} toothLabel={(index) => t("dragon.tooth", { number: index + 1 })}
          label={t(bitten ? "dragon.shut" : "dragon.label")} roundKey={state.round}
          round={t("common.roundOf", { number: state.round + 1, total: session.rounds })} seats={seats} fit={fit} />
      </div>
      <p className="chomp-footer">
        <span>{t(count ? "drinks.footer" : "drinks.footer.dry")}</span>
        {!bitten && <button className="text-button" disabled={state.pick || Boolean(tug)}
          onClick={() => act({ type: "pass" })}>{t("dragon.pass")}</button>}
      </p>
    </div>
  );
}

function DragonResults({ session, state, onReplay, onExit }) {
  const { t } = useLanguage();
  const summary = dragonSummary(session, state);
  const most = Math.max(1, ...summary.rows.map(({ bitten }) => bitten));
  const ranked = [...summary.rows].sort((a, b) => b.bitten - a.bitten || b.pulled - a.pulled);
  const bites = Object.fromEntries(summary.rows.map(({ name, bitten }) => [name, bitten]));
  const { seats, fit } = tableSeats(session.players, null, bites);
  return (
    <div className="standard-page party-play dragon-play" data-party={dragonFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
      </div>
      <div className="chomp-stage" data-phase="over">
        <Celebration />
        <div className="chomp-turn">
          <h1 tabIndex={-1} data-page-heading className="chomp-heading"><span className="turn-name">{t("dragon.done")}</span></h1>
          <div className="chomp-events">
            {(summary.favourite || summary.steadiest) && <div className="dragon-awards">
              {summary.favourite && <p className="dragon-award"><Crown size={22} weight="fill" aria-hidden="true" />
                <span>{withName(t("dragon.favourite"), summary.favourite, (name) => <strong>{name}</strong>)}</span></p>}
              {summary.steadiest && <p className="dragon-award"><HandGrabbing size={22} weight="fill" aria-hidden="true" />
                <span>{withName(t("dragon.steadiest"), summary.steadiest, (name) => <strong>{name}</strong>)}</span></p>}
            </div>}
            <div className="chomp-actions">
              <button className="button" onClick={onReplay}>{t("common.playAgain")}</button>
            </div>
          </div>
        </div>
        <DragonTable phase="over" label={t("dragon.shut")} seats={seats} fit={fit}
          round={t("common.roundOf", { number: session.rounds, total: session.rounds })} />
      </div>
      <div className="dragon-tally">
        <ol className="standings dragon-standings" aria-label={t("dragon.tally")}>
          {ranked.map(({ name, bitten, pulled }, place) => (
            <li key={name} style={{ "--order": place, "--share": bitten / most }}>
              <span className="standing-name">{name}</span>
              <span className="standing-bar" aria-hidden="true"><i /></span>
              <strong>{bitten} <span>{t("dragon.biteCount", { count: bitten })} · {t("dragon.pullCount", { count: pulled })}</span></strong>
            </li>
          ))}
        </ol>
        <p>{t("dragon.teethPulled", { count: summary.teeth })} · {t("common.playerCount", { count: session.players.length })}</p>
        <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
      </div>
    </div>
  );
}
