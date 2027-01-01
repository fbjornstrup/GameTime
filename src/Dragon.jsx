import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Coin, Crown, Fire, HandGrabbing, Tooth, Wind } from "@phosphor-icons/react";
import { BackButton, Segmented, Stepper } from "./Controls.jsx";
import { DragonTable, letterWidth, longestWord } from "./DragonArt.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { nameTail, withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import { mostCorners, nearestTooth, seatSpots, toothSpots } from "./dragon-art.mjs";
import { createDragonSounds } from "./dragon-sounds.mjs";
import { motionOff } from "./motion.mjs";
import {
  besideFriend, biteSting, canUndo, dragonFormat, dragonMood, dragonRounds, dragonSoundFor, dragonState, dragonSummary,
  dragonTempers, dragonTricks, lowerTeeth, playableTricks, readForfeits, tugLength,
} from "./dragon.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

const trickIcons = { gold: Coin, fire: Fire, swish: Wind };
const haptics = {
  tug: [10, 110, 10], pull: 8, pass: 6, gold: [12, 40, 12], fire: 60, swish: 20, bite: [40, 50, 140], sting: [40, 50, 140, 70, 60],
};
// A party too large for name cards is shown as a row of names, while that still fits on a phone.
const mostNamesShown = 10;

// A key held down presses a button once, not once for every friend in turn.
const once = (event) => {
  if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
};

// The name cards on the table, with every friend's bites. When the friends do not all fit (on a phone
// more than four, anywhere more than eight), one card stands for whoever's turn it is. `splashed` are the
// friends a bite's splash reached.
function tableSeats(players, current, bites, splashed = []) {
  const spots = seatSpots(players.length);
  const fit = !spots ? "none" : players.length > mostCorners ? "wide" : "all";
  const seats = spots ? players.map((name, index) => (
    { name, spot: spots[index], active: name === current, bites: bites[name], splashed: splashed.includes(name) })) : [];
  if (fit !== "all" && current) {
    seats.push({ name: current, spot: seatSpots(mostCorners)[0], active: true, bites: bites[current], lone: true });
  }
  return { seats, fit };
}

export function DragonSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack, restart,
}) {
  const { t } = useLanguage();
  const { rounds = dragonRounds.start, temper = "sleepy", tricks = dragonTricks, forfeit = false, forfeitText = "" } = draft ?? {};
  const { names, error } = readRoster(roster, playerCount, (number) => t("roster.player", { number }));
  const forfeitHelp = useId();
  // Between two friends a tail swish has nowhere to send the turn, so it is not offered.
  const offered = playableTricks(names.length);
  const update = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  const toggleTrick = (trick) => update({
    tricks: dragonTricks.filter((entry) => entry === trick ? !tricks.includes(trick) : tricks.includes(entry)),
  });

  return (
    <div className="standard-page setup-page dragon-setup" data-party={dragonFormat}>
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
          <DrinkLevel value={drinks} onChange={onDrinksChange} game="dragon" />
          <Segmented label={t("dragon.temper")} value={temper} onChange={(value) => update({ temper: value })}
            options={dragonTempers.map((value) => ({ value, label: t(`dragon.temper.${value}`) }))}
            hint={t(`dragon.temper.${temper}.hint`)} />
          <fieldset className="dragon-tricks">
            <legend className="field-label">{t("dragon.tricks")}</legend>
            <div className="dragon-trick-grid">
              {offered.map((trick) => {
                const on = tricks.includes(trick);
                const Icon = trickIcons[trick];
                return <button type="button" key={trick} aria-pressed={on} data-trick={trick} onClick={() => toggleTrick(trick)}>
                  <Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />
                  <span><strong>{t(`dragon.trick.${trick}`)}</strong><small>{t(`dragon.trick.${trick}.short`)}</small></span>
                  {on && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
                </button>;
              })}
            </div>
            <p className="field-note">{t(offered.some((trick) => tricks.includes(trick)) ? "dragon.tricks.hint" : "dragon.tricks.none")}</p>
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
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{t(`roster.error.${error}`)}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className={restart ? "button button-outline" : "button"} disabled={Boolean(error)}>{t(restart ? "table.startNew" : "dragon.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game dragon-preview" aria-label={t("common.rules")}>
          <DragonTable mood={temper === "grumpy" ? "restless" : "calm"} label={t("dragon.preview")} />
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

// A few names as one phrase in the screen's language: "Mads and Sofie".
function listed(names, language) {
  try {
    return new Intl.ListFormat(language, { style: "long", type: "conjunction" }).format(names);
  } catch {
    return names.join(", ");
  }
}

// What a trick tooth did, in the warm colours of the other games' twists, on one line so the table
// below stays where it is.
function TrickCard({ kind, text, count }) {
  const { t } = useLanguage();
  const Icon = trickIcons[kind];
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

export function DragonGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createDragonSounds);
  const fresh = useFresh(session);
  // The tooth being tugged, before anyone learns what it does: { tooth, length }.
  const [tug, setTug] = useState(null);
  // Set from the first tap until the pull has landed, so a second tap in the same moment is not a second pull.
  const busy = useRef(false);
  const tugTimer = useRef(0);
  const scrollTimer = useRef(0);
  useEffect(() => () => clearTimeout(tugTimer.current), []);
  const heading = useRef(null);
  const stage = useRef(null);
  const byKeyboard = useRef(false);
  const state = dragonState(session);
  const level = drinkLevel(session);
  const count = sips(level);
  const bitten = state?.phase === "bitten";
  // What this bite brings on top, if anything. A dry night has only the bite.
  const sting = bitten ? biteSting(session, state.round, !count) : null;

  // A phone that can buzz feels the bite, a heartbeat on the tug and a tick for every tooth. The speaker
  // button silences both sound and buzz.
  const feel = (cue) => {
    sounds.play(cue);
    if (!muted && haptics[cue]) {
      try { navigator.vibrate?.(haptics[cue]); } catch { /* Not every device can buzz. */ }
    }
  };
  useEffect(() => {
    if (!fresh) return;
    if (fresh.cue === "bite" && sting) {
      sounds.play("bite");
      feel("sting");
    } else feel(fresh.cue);
  }, [fresh, sounds]);

  // A pulled tooth or a pressed button leaves the page, and with it the keyboard's place: hand it to the
  // nearest tooth still in, to the friends to pick from after the golden tooth, or to the heading.
  // A tooth tapped with a finger or a mouse keeps no focus, so no tooth looks picked out for the next friend.
  useEffect(() => {
    if (!fresh || !stage.current) return undefined;
    const active = document.activeElement;
    const lost = !active || active === document.body || active.disabled;
    const names = stage.current.querySelector(".next-pick-names");
    const open = [...stage.current.querySelectorAll(".chomp-tooth:not(:disabled)")].map((element) => Number(element.dataset.index));
    const nearest = fresh.tooth == null ? null : nearestTooth(toothSpots(session.teeth), fresh.tooth, open);
    const target = fresh.cue === "bite" || fresh.cue === "regrow" ? heading.current
      : !byKeyboard.current ? null
        : names?.querySelector("button") ?? stage.current.querySelector(`.chomp-tooth[data-index="${nearest}"]`);
    if (lost) target?.focus({ preventScroll: true });
    // Who drinks and what a trick tooth did stand above the table. On a phone that may have scrolled
    // away, so the page moves back to it once the table has shown what happened. A friend who taps the
    // next tooth first keeps the page where it is.
    if (!["bite", "gold", "fire", "swish"].includes(fresh.cue)) return undefined;
    scrollTimer.current = setTimeout(() => stage.current?.querySelector(".chomp-turn")
      ?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" }), fresh.cue === "bite" ? 1100 : 600);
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
  // A double tap on "Pass this turn" passes one friend, not two.
  const passedAt = useRef(0);
  const pass = () => {
    if (performance.now() - passedAt.current < 500) return;
    passedAt.current = performance.now();
    act({ type: "pass" });
  };
  // A tapped tooth is tugged for a moment before it comes out, longer as the odds of a bite grow. Every
  // other tooth waits meanwhile. With less motion it comes out at once.
  const pull = (tooth, viaKeyboard) => {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(scrollTimer.current);
    byKeyboard.current = viaKeyboard;
    const length = motionOff() ? 0 : tugLength(state);
    const land = () => {
      busy.current = false;
      setTug(null);
      onAction({ type: "pull", tooth });
    };
    if (!length) {
      onAction({ type: "pull", tooth });
      // No tug takes up a second press here, so the next tooth waits a moment instead.
      setTimeout(() => { busy.current = false; }, 350);
      return;
    }
    setTug({ tooth, length });
    feel("tug");
    tugTimer.current = setTimeout(land, length);
  };

  if (!state) return null;
  if (state.phase === "over") {
    return <DragonResults session={session} state={state} onReplay={onReplay} onBack={onBack} onExit={onExit} />;
  }

  const mood = bitten ? "calm" : dragonMood(state);
  const last = state.last && state.last.round === state.round && !bitten ? state.last : null;
  const trick = last && dragonTricks.includes(last.kind) ? last : null;
  const bites = Object.fromEntries(session.players.map((name) => [name, state.tally[name].bitten]));
  const forfeit = bitten ? session.forfeits?.[state.round] : null;
  const finalRound = state.round + 1 === session.rounds;
  const victim = bitten ? state.last.player : null;
  const crowd = session.players.length;

  const headingName = bitten ? victim : state.pick ? last.player : state.puller;
  const headingKey = bitten ? "dragon.bittenName" : state.pick ? "dragon.pickHeading" : "dragon.yourTurn";
  const headingText = `${bitten ? `${t("dragon.chomp")} ` : ""}${t(headingKey, { name: headingName })}`;
  // The comma after the name stays with the name, so it never starts a line of its own.
  const head = nameTail(t(headingKey));
  // The line under the heading: what the last tooth did and the odds now, or how the round opens.
  const odds = bitten ? "" : state.left <= state.biting ? t("dragon.odds.all")
    : t("dragon.odds", { count: state.biting, left: state.left });
  const happened = last?.kind === "safe" ? t("dragon.safe", { name: last.player })
    : last?.kind === "pass" ? t("dragon.passed", { name: last.player }) : "";
  const note = happened ? `${happened} ${odds}` : state.round ? t("dragon.regrown") : t(state.biting > 1 ? "dragon.hint.grumpy" : "dragon.hint");
  // Who drinks after a bite. A sting doubles the sips, splashes the friends on either side, or lets the
  // bitten friend pick one to drink along.
  const splashed = sting === "splash" ? besideFriend(session.players, victim) : [];
  const biteSips = sting === "double" ? count * 2 : count;
  // On a dry night with a forfeit, the forfeit is what happens: "just has to live with it" stood right before a task.
  const biteText = !bitten ? "" : !count ? forfeit ? "" : t("dragon.bite.text.dry", { name: victim })
    : sting === "splash" ? t("dragon.sting.splash.text", { name: victim, count, others: listed(splashed, language) })
      : sting === "share" ? t("dragon.sting.share.text", { name: victim, count })
        : t("dragon.bite.text", { name: victim, count: biteSips });
  const trickCount = trick?.kind === "swish" ? 0 : count;
  const trickText = !trick ? "" : trick.kind === "swish" ? t("dragon.swish.text")
    : t(`dragon.${trick.kind}.text${trickCount ? "" : ".dry"}`, { name: trick.player, count: trickCount });
  // Read out after every change on this screen: what happened and who drinks, then whose turn it is.
  const spoken = (bitten ? [headingText, sting && `${t(`dragon.sting.${sting}`)}:`, biteText, forfeit]
    : trick ? [t(`dragon.trick.${trick.kind}`), trickText, headingText]
      : [note, headingText]).filter(Boolean).join(" ");
  const { seats, fit } = tableSeats(session.players, headingName, bites, splashed);
  // With more friends than names on screen, say who is up after this one.
  const upNext = crowd > mostNamesShown && state.phase === "pull" && !state.pick
    ? session.players[(session.players.indexOf(state.puller) + state.direction + crowd) % crowd] : null;

  return (
    <div className="standard-page party-play dragon-play" data-party={dragonFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {canUndo(session, state) && <button className="text-button" disabled={Boolean(tug)} onKeyDown={once}
            onClick={() => act({ type: "undo" })}>{t("dragon.undo")}</button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} game="dragon" />
        </div>
      </div>
      <div className="chomp-stage" ref={stage} data-phase={state.phase}>
        <div className="chomp-turn">
          {fit !== "all" && crowd <= mostNamesShown && <DragonSeats players={session.players}
            current={headingName} direction={state.direction} bites={bites} fit={fit} />}
          <h1 ref={heading} tabIndex={-1} data-page-heading className="chomp-heading" key={headingText}
            style={{ "--letters": letterWidth(headingText), "--word": longestWord(headingName) + 1 }}>
            {bitten && `${t("dragon.chomp")} `}
            {head.before}
            <span className="turn-name" data-tail={head.mark}>
              {headingName}{head.tail && <span className="turn-name-tail">{head.tail}</span>}
            </span>
            {head.after}
          </h1>
          <div className="chomp-events">
            {bitten ? <>
              {/* A long line is written smaller, so who drinks stays on one line and the table keeps its place. */}
              <div className="chomp-bite-row" style={{ "--letters": letterWidth(`${biteText} ${forfeit ?? ""}`) + 2 * biteSips }}>
                <DrinkLine sips={biteSips}>
                  {biteText}
                  {forfeit && <> <span className="dragon-forfeit" lang={gameLanguage(session)}>{forfeit}</span></>}
                </DrinkLine>
              </div>
              <div className="chomp-actions">
                <button className="button" onKeyDown={once} onClick={() => onAction({ type: "next" })}>
                  {t(finalRound ? "dragon.results" : "dragon.nextRound")}
                </button>
              </div>
            </> : trick ? <div className="chomp-trick-row">
              <TrickCard key={trick.index} kind={trick.kind} text={trickText} count={trickCount} />
              {/* The heading asks who pulls next; these are the answers. */}
              {state.pick && <div className="next-pick-names" role="group" aria-label={t("dragon.whoNext")}
                data-crowd={crowd > 5 ? "" : undefined}>
                {session.players.filter((name) => name !== trick.player).map((name) => (
                  <button key={name} className="button button-outline" onKeyDown={once}
                    onClick={() => act({ type: "pick", name })}>{name}</button>
                ))}
              </div>}
            </div> : <p className="chomp-note" key={`${state.round}-${last?.index ?? "open"}`}>{note}</p>}
            {upNext && <p className="chomp-next">{t("dragon.nextUp", { name: upNext })}</p>}
            <p className="visually-hidden" aria-live="polite">{spoken}</p>
          </div>
        </div>
        <DragonTable phase={bitten ? "bitten" : "pull"} teeth={session.teeth} pulled={state.pulled} gone={state.gone}
          golden={session.plan[state.round]?.tricks.gold ?? null} mood={mood} fresh={fresh} tugging={tug?.tooth ?? null}
          tug={tug?.length ?? 0} interactive={!bitten && !state.pick} onPull={pull}
          toothLabel={(spot) => t(`dragon.tooth.${spot.jaw}`, { number: spot.jaw === "upper" ? spot.index - lowerTeeth + 1 : spot.index + 1 })}
          label={t(bitten ? "dragon.shut" : "dragon.label")} roundKey={state.round}
          round={t("common.roundOf", { number: state.round + 1, total: session.rounds })} seats={seats} fit={fit}
          turn={crowd > 2 ? state.direction : null} slam={t("dragon.chomp")}
          sting={sting ? { kind: sting, name: t(`dragon.sting.${sting}`) } : null} />
      </div>
      <p className="chomp-footer">
        <span>{t(count ? "drinks.footer" : "drinks.footer.dry")}</span>
        {!bitten && <button className="text-button" disabled={state.pick || Boolean(tug)} onKeyDown={once}
          onClick={pass}>{t("dragon.pass")}</button>}
      </p>
    </div>
  );
}

function DragonResults({ session, state, onReplay, onBack, onExit }) {
  const { t } = useLanguage();
  // "See results" and "Play again" stand on the same spot, so a double click on the first must not reach
  // the second: the button waits a moment before it listens.
  const [shown] = useState(() => Date.now());
  const summary = dragonSummary(session, state);
  const most = Math.max(1, ...summary.rows.map(({ bitten }) => bitten));
  const ranked = [...summary.rows].sort((a, b) => b.bitten - a.bitten || b.pulled - a.pulled);
  const bites = Object.fromEntries(summary.rows.map(({ name, bitten }) => [name, bitten]));
  const { seats, fit } = tableSeats(session.players, null, bites);
  return (
    <div className="standard-page party-play dragon-play" data-party={dragonFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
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
              <button className="button" onKeyDown={once}
                onClick={() => { if (Date.now() - shown > 600) onReplay(); }}>{t("common.playAgain")}</button>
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
