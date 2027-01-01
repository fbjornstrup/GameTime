import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowCounterClockwise, ArrowsHorizontal, ArrowUUpLeft, Champagne, Check, Clock, Confetti, Crosshair, Drop, Eye, Gift, Lightning, Scroll, Sparkle, Timer,
  UsersThree,
} from "@phosphor-icons/react";
import { BackButton, Segmented } from "./Controls.jsx";
import { letterWidth, longestWord } from "./DragonArt.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Burst, FarFireworks, RocketArt, tones, Town } from "./FireworksArt.jsx";
import { useLanguage } from "./Language.jsx";
import { NewYearHeading } from "./NewYearHeading.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { nameTail, withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import {
  besides, boxSizes, canUndo, chosenKinds, defaultBox, fireworksFormat, fireworksSoundFor, fireworksState, fireworksSummary,
  fireworkSips, lighter, lineKinds, maxFireworksPlayers, maxSkyLine, readOwnLines, rocketCount,
} from "./fireworks.mjs";
import { createFireworksSounds } from "./fireworks-sounds.mjs";
import { gameLanguage, listed } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";
import { comingYear } from "./seasons.mjs";

const kindIcons = {
  you: ArrowUUpLeft, all: Confetti, give: Gift, sides: ArrowsHorizontal, lands: Crosshair, pair: Champagne, dud: Drop,
  battery: Lightning, who: Eye, last: Timer, together: UsersThree, rule: Scroll,
};
const haptics = { burst: [8, 560, 34], double: [8, 560, 26, 120, 26], battery: [8, 560, 40, 60, 40, 60, 40, 60, 60], dud: 8, midnight: [60, 90, 60, 90, 60, 90, 160] };
// How long a rocket climbs before it bursts (ms); the sounds keep the same time.
const flight = 620;
// While a rocket is in the air a tap lights nothing, so a double tap is one turn. With motion reduced nothing
// flies, and only the second half of a double tap is dropped.
const settled = 400;

// Where the bursts of each kind of firework stand in the sky, and when each goes off after the first.
const bursts = {
  sides: [{ x: 21, y: 27 }, { x: 79, y: 27, at: 170 }],
  pair: [{ x: 36, y: 28 }, { x: 64, y: 28, at: 170 }],
  all: [{ x: 50, y: 30, size: 1.35 }],
  give: [{ x: 50, y: 30 }, { x: 24, y: 22, size: 0.55, at: 220 }, { x: 76, y: 22, size: 0.55, at: 300 }],
  battery: [{ x: 50, y: 32, size: 1.2 }, { x: 20, y: 24, at: 130 }, { x: 80, y: 26, at: 240 }, { x: 34, y: 48, at: 380 }, { x: 68, y: 46, at: 500 }, { x: 50, y: 18, size: 1.3, at: 660 }],
};
const oneBurst = [{ x: 50, y: 30 }];

export function FireworksSetup({
  draft, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onUpdate, onStart, onBack,
}) {
  const { t } = useLanguage();
  const { size = defaultBox, kinds = chosenKinds, ownText = "" } = draft ?? {};
  // A card game may have counted more friends than fit round this box; without names it starts from at most twelve.
  const read = readRoster(roster, Math.min(playerCount, maxFireworksPlayers), (number) => t("roster.player", { number }));
  const tooMany = !read.error && read.names.length > maxFireworksPlayers;
  const error = read.error ? t(`roster.error.${read.error}`) : tooMany ? t("fireworks.many") : "";
  const own = readOwnLines(ownText, size);
  const ownHelp = useId();
  const update = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  return (
    <div className="standard-page setup-page fireworks-setup" data-party={fireworksFormat}>
      <NewYearHeading format={fireworksFormat} intro={t("fireworks.intro")} />
      <div className="setup-grid">
        <form className="panel" aria-label={t("fireworks.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(read.names, { size, kinds, ownLines: own.lines });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={read.error} />
          {!roster.trim() && <PlayerPicker value={Math.min(playerCount, maxFireworksPlayers)} max={maxFireworksPlayers}
            onChange={onPlayerCountChange} />}
          <Segmented label={t("fireworks.size")} value={size} onChange={(value) => update({ size: value })}
            options={boxSizes.map((value) => ({
              value,
              label: <>{value}<small>{t("fireworks.minutes", { minutes: value / 12 * 5 })}</small></>,
            }))} />
          <label className="dragon-forfeits fireworks-own">
            <span>{t("fireworks.own")} <small>{t("common.optional")}</small></span>
            <textarea rows={3} maxLength={2000} value={ownText} placeholder={t("fireworks.own.placeholder")} aria-describedby={ownHelp}
              onChange={(event) => update({ ownText: event.target.value })} />
            {/* What the box made of the lines, so nobody waits all evening for one that did not fit. */}
            <small id={ownHelp} aria-live="polite">
              {own.lines.length ? <>
                <span>{t("fireworks.own.read", { count: own.lines.length })} </span>
                {own.left > 0 && <span className="roster-error">{t("fireworks.own.left", { count: own.left })}</span>}
              </> : t("fireworks.own.hint", { length: maxSkyLine })}
            </small>
          </label>
          <DrinkLevel value={drinks} onChange={onDrinksChange} game="fireworks" />
          <fieldset className="dragon-tricks fireworks-kinds">
            <legend className="field-label">{t("fireworks.kinds")}</legend>
            <div className="dragon-trick-grid">
              {chosenKinds.map((kind) => {
                const on = kinds.includes(kind);
                const Icon = kindIcons[kind];
                return <button type="button" key={kind} aria-pressed={on}
                  onClick={() => update({ kinds: chosenKinds.filter((other) => other === kind ? !on : kinds.includes(other)) })}>
                  <Icon size={24} weight={on ? "fill" : "regular"} aria-hidden="true" />
                  <span><strong>{t(`fireworks.kinds.${kind}`)}</strong><small>{t(`fireworks.kinds.${kind}.short`)}</small></span>
                  {on && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
                </button>;
              })}
            </div>
            <p className="field-note">{t(kinds.length ? "fireworks.kinds.hint" : "fireworks.kinds.none")}</p>
          </fieldset>
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{error}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className="button" disabled={Boolean(error)}>{t("fireworks.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game fireworks-preview" aria-label={t("common.rules")}>
          <div className="fw-sky" data-preview role="img" aria-label={t("fireworks.preview")}>
            <Night late={0.6} />
            <Burst x={30} y={34} tone="coral" size={0.9} />
            <Burst x={70} y={30} tone="gold" size={1.1} />
            <span className="fw-rockets" aria-hidden="true">
              {tones.map((tone) => <span className="fw-pad" key={tone}><RocketArt tone={tone} /></span>)}
            </span>
          </div>
          <div className="setup-game-copy">
            <h2>{t("fireworks.rulesHeading")}</h2>
            <p>{t("fireworks.rules")}</p>
            <p>{t("fireworks.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Night({ late }) {
  return (
    <span className="fw-night" aria-hidden="true">
      <FarFireworks late={late} />
      <Town />
    </span>
  );
}

// The change that has just happened, so it can be heard, felt and played out. A reload or an undo is quiet.
function useFresh(session) {
  const [seen, setSeen] = useState(session);
  const [fresh, setFresh] = useState(null);
  if (seen !== session) {
    setSeen(session);
    const cue = fireworksSoundFor(seen, session);
    // A drinking level changed in the middle of a turn is no firework, and lets the one in the sky be.
    if (cue || seen.log.length !== session.log.length) setFresh(cue ? { cue, turn: session.log.length } : null);
  }
  return fresh;
}

// The hour as the screen's language writes it: "11:35 PM", "23.35".
function clock(language, minutes) {
  try {
    return new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 11, 31, 23, minutes));
  } catch {
    return `23:${String(minutes).padStart(2, "0")}`;
  }
}

// What a firework writes in the sky, and what the ones it means have to do.
function skyText(t, language, session, index, count) {
  const { kind, text, target } = session.plan[index];
  const { players } = session;
  const who = lighter(players.length, index);
  const names = { name: players[who], target: players[target], names: listed(besides(players.length, who).map((side) => players[side]), language) };
  const amount = count * fireworkSips(kind);
  // The kinds that ask for something in words of their own; the others simply say how much.
  const ask = ["give", "all", "together", "rule", "dud"].includes(kind) ? `.${kind}` : kind === "battery" ? ".all"
    : kind === "pair" || kind === "sides" ? ".each" : "";
  return {
    line: lineKinds.includes(kind) ? text : t(`fireworks.sky.${kind}`, names),
    own: lineKinds.includes(kind),
    amount,
    drink: count ? t(`fireworks.drink${ask}`, { ...names, count: amount }) : t(`fireworks.dry${ask === ".each" ? "" : ask}`, names),
  };
}

export function FireworksGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createFireworksSounds);
  const fresh = useFresh(session);
  const state = fireworksState(session);
  const level = drinkLevel(session);
  const count = sips(level);
  const [left, setLeft] = useState(null);
  const busy = useRef(0);
  const sky = useRef(null);

  useEffect(() => {
    if (!fresh) return;
    sounds.play(fresh.cue);
    if (muted || !haptics[fresh.cue]) return;
    try { navigator.vibrate?.(haptics[fresh.cue]); } catch { /* Not every device can buzz. */ }
  }, [fresh, sounds]);

  // The countdown is the table's own: ten seconds to shout along to, and midnight at the end of them. It can be
  // skipped, and a reload in the middle of it simply waits to start it again.
  useEffect(() => {
    if (left === null) return undefined;
    if (left === 0) {
      onAction({ type: "midnight" });
      return undefined;
    }
    sounds.play(left <= 3 ? "last" : "tick");
    const timer = setTimeout(() => setLeft((now) => now === null ? null : now - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  // On a small phone the sky is a little taller than what the header leaves, so it takes the screen: the rockets
  // are then under the thumb and the line above them in sight.
  const turn = state?.lit;
  useEffect(() => {
    const element = sky.current;
    if (!element || state?.finished) return;
    const box = element.getBoundingClientRect();
    if (box.bottom > window.innerHeight + 2) window.scrollTo({ top: window.scrollY + Math.min(box.top - 8, box.bottom - window.innerHeight + 8), behavior: motionOff() ? "instant" : "smooth" });
  }, [turn]);

  if (!state) return null;
  if (state.finished) return <FireworksResults session={session} state={state} count={count} fresh={fresh?.cue === "midnight"} onReplay={onReplay} onBack={onBack} onExit={onExit} />;

  function light(rocket) {
    if (Date.now() < busy.current) return;
    busy.current = Date.now() + (motionOff() ? settled : flight + settled);
    onAction({ type: "light", rocket, turn: state.lit });
  }

  function undo() {
    if (Date.now() < busy.current) return;
    setLeft(null);
    onAction({ type: "undo" });
  }

  const flying = fresh && fresh.turn === state.lit && state.last !== null;
  const kind = state.last === null ? null : session.plan[state.last].kind;
  const tone = state.last === null ? "gold" : tones[session.log[state.last]];
  const text = state.last === null ? null : skyText(t, language, session, state.last, count);
  const Icon = kind && kindIcons[kind];
  const counting = left !== null;

  return (
    <div className="standard-page party-play party-surface fireworks-play" data-party={fireworksFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {canUndo(session, state) && !counting && <button className="text-button toolbar-tool" title={t("fireworks.undo")} onClick={undo}>
            <ArrowCounterClockwise size={20} aria-hidden="true" /><span>{t("fireworks.undo")}</span>
          </button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} game="fireworks" />
        </div>
      </div>
      <section ref={sky} className="fw-sky" data-kind={kind ?? undefined} data-counting={counting ? "" : undefined} aria-label={t("format.fireworks.name")}>
        <Night late={state.lit / session.plan.length} />
        {state.lit === 0 && <span className="fw-air fw-opening" aria-hidden="true">
          <Burst x={19} y={24} tone="gold" size={0.75} />
          <Burst x={84} y={32} tone="coral" size={0.58} at={300} />
        </span>}
        {/* The one that has just been lit: up from the spot it stood on, and out where it bursts. What is left of it
            glows on behind the words until the next one, after a reload as well. */}
        {kind && !counting && <span className="fw-air" key={`air-${state.lit}`} data-kind={kind} data-still={flying ? undefined : ""} aria-hidden="true">
          {flying && <span className="fw-flight" data-tone={tone} style={{ "--from": session.log[state.last] - (rocketCount - 1) / 2 }}><i /></span>}
          {kind === "dud" ? flying && <span className="fw-puff"><i /><i /><i /></span>
            : (bursts[kind] ?? oneBurst).map((burst, index) => (
              <Burst key={index} {...burst} at={flight + (burst.at ?? 0)} tone={index ? tones[(session.log[state.last] + index) % tones.length] : tone} />
            ))}
        </span>}
        <div className="fw-top">
          <span className="fw-clock"><Clock size={18} weight="bold" aria-hidden="true" />{state.empty ? clock(language, 59) : clock(language, state.minutes)}</span>
          {!state.empty && <span className="fw-count">{t("fireworks.progress", { count: session.plan.length - state.lit })}</span>}
          <progress className="fw-progress" value={state.lit} max={session.plan.length} aria-hidden="true" />
        </div>
        {state.rule !== null && !counting && <p className="fw-rule">
          <Scroll size={18} weight="bold" aria-hidden="true" />
          <span><small>{t("rules.inForce")}</small> <span lang={gameLanguage(session)}>{session.plan[state.rule].text}</span></span>
        </p>}
        {counting ? <div className="fw-verdict fw-countdown" role="timer">
          <h1 className="fw-ten" key={left} data-last={left <= 3 ? "" : undefined}>{Math.max(1, left)}</h1>
        </div> : <div className="fw-verdict" key={`verdict-${state.lit}`} data-flying={flying ? "" : undefined} role="status">
          {text ? <>
            <span className="fw-kind"><Icon size={17} weight="bold" aria-hidden="true" />{t(`fireworks.kind.${kind}`)}</span>
            <h1 tabIndex={-1} data-page-heading className="fw-line" lang={text.own ? gameLanguage(session) : undefined}
              data-long={letterWidth(text.line) > 34 ? "" : undefined} style={{ "--word": longestWord(text.line) }}>{text.line}</h1>
            <DrinkLine sips={text.amount}>{text.drink}</DrinkLine>
          </> : <>
            <span className="fw-kind"><Sparkle size={17} weight="bold" aria-hidden="true" />{t("fireworks.pick")}</span>
            <h1 tabIndex={-1} data-page-heading className="fw-line">{t("fireworks.opening")}</h1>
          </>}
        </div>}
        <div className="fw-launch">
          {state.empty ? <>
            <p className="fw-turn" key="empty">{counting ? t("fireworks.countAlong") : t("fireworks.empty")}</p>
            {counting ? <button className="text-button fw-skip" onClick={() => setLeft(0)}>{t("fireworks.skip")}</button>
              : <button className="button fw-midnight" onClick={() => { if (Date.now() >= busy.current) setLeft(10); }}>{t("fireworks.countdown")}</button>}
          </> : <>
            <Turn key={state.lit} name={session.players[state.player]} text={t(state.lit ? "fireworks.next" : "fireworks.first")} flying={flying} />
            <div className="fw-rockets" role="group" aria-label={t("fireworks.pick")}>
              {tones.map((rocket, index) => (
                <button type="button" className="fw-pad" key={rocket} aria-label={t("fireworks.rocket", { number: index + 1 })} onClick={() => light(index)}>
                  {/* The one that has just gone up leaves an empty bottle, and the next stands in it a moment later. */}
                  <span key={flying && session.log[state.last] === index ? `new-${state.lit}` : "stands"}
                    data-new={flying && session.log[state.last] === index ? "" : undefined}><RocketArt tone={rocket} /></span>
                </button>
              ))}
            </div>
          </>}
        </div>
      </section>
      <p className="fw-footer">{t(count ? "drinks.footer" : "drinks.footer.dry")}</p>
    </div>
  );
}

// Whose turn it is, over the rockets. The line changes once the last one has burst, so nobody reads ahead.
function Turn({ name, text, flying }) {
  const { before, tail, after } = nameTail(text);
  return (
    <p className="fw-turn" data-flying={flying ? "" : undefined} style={{ "--letters": letterWidth(`${before}${name}${tail}${after}`) }}>
      {before}<strong>{name}{tail}</strong>{after}
    </p>
  );
}

// Midnight: the whole sky, and under it whose name was in it the most.
function FireworksResults({ session, state, count, fresh, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  // "Skip" and "Play again" can lie on the same spot, so a double tap on the first must not reach the second.
  const [shown] = useState(() => Date.now());
  const [year] = useState(() => comingYear());
  const { rows, magnets } = fireworksSummary(session, state);
  const most = Math.max(1, ...rows.map(({ hits }) => hits));
  return (
    <div className="standard-page party-play fireworks-play" data-party={fireworksFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
      </div>
      <section className="fw-sky fw-sky--midnight" data-fresh={fresh ? "" : undefined}>
        <Night late={1} />
        <span className="fw-air" aria-hidden="true">
          {[[50, 26, 1.3], [18, 30, 1], [82, 26, 1.05], [33, 52, .8], [68, 54, .85], [8, 58, .7], [92, 56, .75]].map(([x, y, size], index) => (
            <Burst key={index} x={x} y={y} size={size} at={index * 460} tone={tones[index % tones.length]} />
          ))}
        </span>
        <div className="fw-verdict">
          <p className="fw-year" aria-hidden="true">{year}</p>
          <h1 tabIndex={-1} data-page-heading className="fw-line">{t("fireworks.over")}</h1>
          <DrinkLine sips={count * 2}>{count ? t("fireworks.drink.midnight", { count: count * 2 }) : t("fireworks.dry.midnight")}</DrinkLine>
        </div>
      </section>
      <section className="panel results party-card fireworks-results">
        <h2>{t("fireworks.tally")}</h2>
        {magnets.length > 0 && <div className="dragon-awards"><p className="dragon-award"><Sparkle size={22} weight="fill" aria-hidden="true" />
          <span>{withName(t("fireworks.magnet"), listed(magnets, language), (name) => <strong>{name}</strong>)}</span></p></div>}
        <ol className="standings fireworks-standings" aria-label={t("fireworks.tally")}>
          {rows.map(({ name, hits }, place) => (
            <li key={name} style={{ "--order": place, "--share": hits / most }}>
              <span className="standing-name">{name}</span>
              <span className="standing-bar" aria-hidden="true"><i /></span>
              <strong>{t("fireworks.hits", { count: hits })}</strong>
            </li>
          ))}
        </ol>
        <p>{t("fireworks.litCount", { count: session.plan.length })} · {t("common.playerCount", { count: session.players.length })}</p>
        <div className="action-row">
          <button className="button" onClick={() => { if (Date.now() - shown > 600) onReplay(); }}>{t("common.playAgain")}</button>
          <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
        </div>
      </section>
    </div>
  );
}
