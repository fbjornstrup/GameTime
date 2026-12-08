import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Coin, Crown, Fire, HandGrabbing, Tooth, Wind } from "@phosphor-icons/react";
import { Segmented, Stepper } from "./Controls.jsx";
import { DenScenery, DragonArt } from "./DragonArt.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress, ScoreBurst } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import { toothLayout } from "./dragon-art.mjs";
import { createDragonSounds } from "./dragon-sounds.mjs";
import { motionOff } from "./motion.mjs";
import {
  canUndo, dragonFormat, dragonMood, dragonRounds, dragonSoundFor, dragonState, dragonSummary, dragonTeeth,
  dragonTempers, dragonTricks, readForfeits, roundPulls, tugLength,
} from "./dragon.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

const trickIcons = { gold: Coin, fire: Fire, swish: Wind };
const haptics = { tug: [10, 110, 10], pull: 8, gold: [12, 40, 12], fire: 60, swish: 20, bite: [40, 50, 140] };
// The friends are shown as a row of names while it still fits on a phone.
const mostNamesShown = 10;

export function DragonSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack,
}) {
  const { t } = useLanguage();
  const {
    teeth = dragonTeeth.start, rounds = dragonRounds.start, temper = "sleepy", tricks = dragonTricks,
    forfeit = false, forfeitText = "",
  } = draft ?? {};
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
          if (!error) onStart(names, { teeth, rounds, temper, tricks, forfeit, ownForfeits: forfeit ? readForfeits(forfeitText) : [] });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <Stepper label={t("dragon.teeth")} value={teeth} min={dragonTeeth.min} max={dragonTeeth.max}
            onChange={(value) => update({ teeth: value })} />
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
          <div className="dragon-stage">
            <DenScenery />
            {/* The teeth grow in again whenever their number changes. */}
            <DragonArt teeth={teeth} mood={temper === "grumpy" ? "restless" : "calm"} label={t("dragon.preview")} round={teeth} />
          </div>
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

// Everyone at the table in turn order: who pulls now, which way the turn goes, and how often each was bitten.
function DragonSeats({ players, current, direction, bites }) {
  const Arrow = direction > 0 ? ArrowRight : ArrowLeft;
  return (
    <div className="dragon-seats" aria-hidden="true">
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

// What the last tooth did: a sigh of relief, or a trick in the warm style of the other games' twists.
function TrickCard({ kind, name, count, children }) {
  const { t } = useLanguage();
  const Icon = trickIcons[kind];
  const dry = count === 0;
  const text = kind === "swish" ? t("dragon.swish.text")
    : t(`dragon.${kind}.text${dry ? ".dry" : ""}`, { name, count });
  return (
    <aside className="twist dragon-trick" data-trick={kind} aria-label={t("twist.label")}>
      <span className="twist-icon"><Icon size={26} weight="light" aria-hidden="true" /></span>
      <div>
        <p className="twist-name"><small>{t("dragon.trickTooth")}</small>{t(`dragon.trick.${kind}`)}</p>
        {kind === "swish" ? <p className="twist-text">{text}</p> : <DrinkLine sips={count}>{text}</DrinkLine>}
        {children}
      </div>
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
  const [look, setLook] = useState(null);
  // The tooth being tugged, before anyone learns what it does: { tooth, length }.
  const [tug, setTug] = useState(null);
  const tugTimer = useRef(0);
  const scrollTimer = useRef(0);
  useEffect(() => () => clearTimeout(tugTimer.current), []);
  const heading = useRef(null);
  const table = useRef(null);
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
    if (!fresh || !table.current) return undefined;
    const active = document.activeElement;
    const lost = !active || active === document.body ||
      (table.current.contains(active) && !active.matches("button, [role='button'][tabindex]"));
    const names = table.current.querySelector(".next-pick-names");
    // The nearest tooth in the drawing, not in number: after the last upper tooth comes its neighbour.
    const layout = toothLayout(session.teeth);
    const away = (element) => {
      const tooth = layout[element.dataset.index];
      return Math.hypot(tooth.x - layout[fresh.tooth].x, tooth.y - layout[fresh.tooth].y);
    };
    const teeth = [...table.current.querySelectorAll(".dragon-tooth[role='button']")];
    const nearest = fresh.tooth == null ? null : teeth.sort((a, b) => away(a) - away(b))[0];
    const target = fresh.cue === "bite" || fresh.cue === "regrow" ? heading.current
      : !byKeyboard.current ? null : names?.querySelector("button") ?? nearest;
    if (lost) target?.focus({ preventScroll: true });
    // The friends to pick from may sit below the dragon on a phone.
    names?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" });
    // After the chomp, the breath or the tail, a phone scrolls on to who drinks, once the den has shown it.
    const below = { bite: ".dragon-bite", fire: ".dragon-trick", swish: ".dragon-trick" }[fresh.cue];
    if (!below) return undefined;
    // A friend who taps the next tooth first keeps the den where it is.
    scrollTimer.current = setTimeout(() => table.current?.querySelector(below)
      ?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" }), fresh.cue === "bite" ? 1100 : 900);
    return () => clearTimeout(scrollTimer.current);
  }, [fresh]);

  // A pick or an undo takes away the button that was pressed; the keyboard's place goes to the heading.
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) heading.current?.focus({ preventScroll: true });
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
      setLook(null);
      onAction({ type: "pull", tooth });
      return;
    }
    setLook(toothLayout(session.teeth)[tooth]);
    setTug({ tooth, length });
    feel("tug");
    tugTimer.current = setTimeout(() => {
      setTug(null);
      setLook(null);
      onAction({ type: "pull", tooth });
    }, length);
  };

  if (!state) return null;
  if (state.phase === "over") {
    return <DragonResults session={session} state={state} onReplay={onReplay} onExit={onExit} />;
  }

  const bitten = state.phase === "bitten";
  const mood = bitten ? "calm" : dragonMood(state);
  const pulls = roundPulls(session, state);
  const biteTooth = bitten ? state.last.tooth : null;
  const pulledTeeth = pulls.map(({ tooth }) => tooth).filter((tooth) => tooth !== biteTooth);
  const last = state.last && state.last.round === state.round && !bitten ? state.last : null;
  const bites = Object.fromEntries(session.players.map((name) => [name, state.tally[name].bitten]));
  const forfeit = bitten ? session.forfeits?.[state.round] : null;
  const finalRound = state.round + 1 === session.rounds;
  const victim = bitten ? state.last.player : null;

  const headingName = bitten ? victim : state.pick ? last.player : state.puller;
  const headingKey = bitten ? "dragon.bittenName" : state.pick ? "dragon.pickHeading" : "dragon.yourTurn";
  const headingText = `${bitten ? `${t("dragon.chomp")} ` : ""}${t(headingKey, { name: headingName })}`;
  // Read out after a change on this screen: what the tooth did, then whose turn it is.
  const eventText = !fresh || bitten ? "" : last?.kind === "safe" ? t("dragon.safe", { name: last.player })
    : last ? t(`dragon.trick.${last.kind}`) : "";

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
      <section className="panel party-card dragon-table" ref={table} data-phase={state.phase}>
        <div className="dragon-head-row">
          <div className="party-card-meta">
            <RoundProgress value={state.round + 1} total={session.rounds}
              label={t("common.roundOf", { number: state.round + 1, total: session.rounds })} />
            {!bitten && <span className="dragon-mood" data-mood={mood}>
              <span className="mood-meter" aria-hidden="true"><i /><i /><i /></span>
              <span>{t(`dragon.mood.${mood}`)}</span>
            </span>}
          </div>
          {session.players.length <= mostNamesShown && <DragonSeats players={session.players}
            current={bitten ? victim : state.pick ? last.player : state.puller} direction={state.direction} bites={bites} />}
          <h1 ref={heading} tabIndex={-1} data-page-heading className="dragon-heading" key={headingText}>
            {bitten && <span className="dragon-chomp-word">{t("dragon.chomp")} </span>}
            {withName(t(headingKey), headingName, (name) => <span className="turn-name">{name}</span>)}
          </h1>
          {!bitten && <p className="dragon-odds">
            <Tooth size={18} weight="fill" aria-hidden="true" />
            {t("dragon.odds", { count: state.biting, left: state.left })}
          </p>}
        </div>

        <div className="dragon-stage" data-fresh={fresh?.cue} data-mood={mood} data-tug={tug ? "" : undefined}
          style={tug ? { "--tug": `${tug.length}ms` } : undefined}>
          <DenScenery />
          <DragonArt teeth={session.teeth} pulled={pulledTeeth} golden={session.plan[state.round]?.tricks.gold ?? null}
            mood={mood} phase={bitten ? "bitten" : "pull"} biter={biteTooth} fresh={fresh} tugging={tug?.tooth ?? null}
            interactive={!bitten && !state.pick} look={look} onLook={tug ? () => {} : setLook} onPull={pull}
            toothLabel={(index) => t("dragon.tooth", { number: index + 1 })} label={t("dragon.label")} round={state.round} />
          {bitten ? <p className="dragon-chomp" aria-hidden="true">
            {t("dragon.chomp")}<small>{victim}</small>{fresh?.cue === "bite" && <ScoreBurst />}
          </p> : <p className="dragon-turn-tag" aria-hidden="true" key={headingName}>
            {state.pick ? <Coin size={16} weight="fill" /> : <Tooth size={16} weight="fill" />}<span>{headingName}</span>
          </p>}
        </div>

        <div className="dragon-events">
          {bitten ? <div className="dragon-bite">
            <DrinkLine sips={count}>{t(count ? "dragon.bite.text" : "dragon.bite.text.dry", { name: victim, count })}</DrinkLine>
            {forfeit && <p className="dragon-forfeit"><small>{t("dragon.forfeitLabel")}</small>
              <span lang={gameLanguage(session)}>{forfeit}</span></p>}
            <button className="button" onClick={() => onAction({ type: "next" })}>
              {t(finalRound ? "dragon.results" : "dragon.nextRound")}
            </button>
          </div> : last && last.kind !== "safe" ? <TrickCard key={last.index} kind={last.kind} name={last.player}
            count={last.kind === "swish" ? 0 : count}>
            {state.pick && <div className="next-pick">
              <p className="field-label">{t("dragon.whoNext")}</p>
              <div className="next-pick-names">
                {session.players.filter((name) => name !== last.player).map((name) => (
                  <button key={name} className="button button-outline" onClick={() => act({ type: "pick", name })}>{name}</button>
                ))}
              </div>
            </div>}
          </TrickCard> : last ? <p className="dragon-safe" key={last.index}>{t("dragon.safe", { name: last.player })}</p>
            : <p className="dragon-safe dragon-hint">{t(state.round ? "dragon.regrown" : "dragon.hint")}</p>}
          <p className="visually-hidden" aria-live="polite">{fresh ? `${eventText} ${headingText}`.trim() : ""}</p>
        </div>
        <div className="party-card-footer">
          <p>{t(count ? "drinks.footer" : "drinks.footer.dry")}</p>
        </div>
      </section>
    </div>
  );
}

function DragonResults({ session, state, onReplay, onExit }) {
  const { t } = useLanguage();
  const summary = dragonSummary(session, state);
  const most = Math.max(1, ...summary.rows.map(({ bitten }) => bitten));
  const ranked = [...summary.rows].sort((a, b) => b.bitten - a.bitten || b.pulled - a.pulled);
  return (
    <div className="standard-page party-play dragon-play" data-party={dragonFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
      </div>
      <section className="panel results party-card dragon-results">
        <Celebration />
        <div className="dragon-stage dragon-asleep">
          <DenScenery />
          <DragonArt teeth={session.teeth} phase="asleep" label={t("dragon.asleep")} />
        </div>
        <div className="dragon-results-copy">
          <p className="page-context">{t("format.dragon.name")}</p>
          <h1 tabIndex={-1} data-page-heading>{t("dragon.done")}</h1>
          {summary.favourite && <p className="dragon-award"><Crown size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t("dragon.favourite"), summary.favourite, (name) => <strong>{name}</strong>)}</span></p>}
          {summary.steadiest && <p className="dragon-award"><HandGrabbing size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t("dragon.steadiest"), summary.steadiest, (name) => <strong>{name}</strong>)}</span></p>}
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
          <div className="action-row">
            <button className="button" onClick={onReplay}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
          </div>
        </div>
      </section>
    </div>
  );
}
