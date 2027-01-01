import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise, Champagne, ClockCounterClockwise, GlobeHemisphereWest, HandHeart, HandPointing, Sparkle, Star, UsersThree,
} from "@phosphor-icons/react";
import { BackButton, Segmented } from "./Controls.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { NewYearHeading } from "./NewYearHeading.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import { gameLanguage, listed } from "./i18n/languages.mjs";
import {
  canUndo, cardDrinkers, cardsPerHour, cardWinners, isDecided, maxMidnightPlayers, midnightFormat, midnightHours,
  midnightSoundFor, midnightState, midnightSummary, minutesLeft, picksFriend,
} from "./midnight.mjs";
import { createMidnightSounds } from "./midnight-sounds.mjs";
import { motionOff } from "./motion.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

const cardIcons = {
  look: ClockCounterClockwise, vow: HandHeart, quiz: GlobeHemisphereWest, point: HandPointing, crowd: UsersThree,
  toast: Champagne, midnight: Sparkle,
};
const haptics = { win: [10, 40, 10], drink: 30, toast: [12, 40, 12], midnight: [40, 200, 40, 200, 40], end: [20, 60, 20, 60, 60] };
// A tap that lands this soon after the screen changed under it is the second half of a double tap.
const settleTime = 400;

// A time before midnight as the screen's language writes it: "11:05 PM", "23.05".
function clockTime(language, minutes) {
  try {
    return new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(new Date(2026, 0, 1, 0, -minutes));
  } catch {
    return minutes ? `${23 - Math.floor((minutes - 1) / 60)}:${String((60 - minutes % 60) % 60).padStart(2, "0")}` : "0:00";
  }
}

// The clock, whose hands stand at the time of the card that is up and move on by themselves with the next one.
function Clock({ minutes, label }) {
  return (
    <svg className="midnight-clock" viewBox="0 0 200 200" role="img" aria-label={label}>
      <circle className="clock-rim" cx="100" cy="100" r="96" />
      <circle className="clock-face" cx="100" cy="100" r="86" />
      {Array.from({ length: 12 }, (_, hour) => (
        <line key={hour} className="clock-mark" data-quarter={hour % 3 ? undefined : ""} data-twelve={hour ? undefined : ""} x1="100" y1="20" x2="100" y2={hour % 3 ? 27 : 32}
          transform={`rotate(${hour * 30} 100 100)`} />
      ))}
      <g className="clock-hand clock-hour" style={{ "--turn": `${-minutes / 2}deg` }}><line x1="100" y1="106" x2="100" y2="58" /></g>
      <g className="clock-hand clock-minute" style={{ "--turn": `${-minutes * 6}deg` }}><line x1="100" y1="112" x2="100" y2="34" /></g>
      <circle className="clock-pin" cx="100" cy="100" r="6" />
    </svg>
  );
}

// Fireworks over the rooftops, once it is midnight.
const bursts = [{ x: 20, y: 30, size: 92, tone: 0 }, { x: 78, y: 22, size: 116, tone: 1 }, { x: 7, y: 72, size: 62, tone: 2 }, { x: 95, y: 68, size: 58, tone: 0 }];

function Fireworks() {
  return (
    <span className="midnight-fireworks" aria-hidden="true">
      {bursts.map(({ x, y, size, tone }, index) => (
        <svg key={index} viewBox="-50 -50 100 100" data-tone={tone} style={{ left: `${x}%`, top: `${y}%`, width: size, "--order": index }}>
          {Array.from({ length: 14 }, (_, ray) => (
            <line key={ray} x1="0" y1={ray % 2 ? -14 : -20} x2="0" y2={ray % 2 ? -34 : -46} transform={`rotate(${ray * (360 / 14)})`} />
          ))}
        </svg>
      ))}
    </span>
  );
}

// The night the clock hangs in: a dark sky over a row of rooftops.
function Night({ minutes, struck, label, time, children }) {
  return (
    <div className="midnight-night" data-struck={struck ? "" : undefined}>
      {struck && <Fireworks />}
      <svg className="midnight-roofs" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60V38h26V24l16-14 16 14v14h30V20h34v18h22V30l12-12 12 12v8h36V8h10V0h4v8h10v30h28V26h38v12h20V22l18-15 18 15v16h24V30h38v30Z" />
      </svg>
      <Clock minutes={minutes} label={label} />
      {time && <p className="midnight-time" aria-hidden="true">{time}</p>}
      {children}
    </div>
  );
}

export function MidnightSetup({ roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onStart, onBack }) {
  const { t, language } = useLanguage();
  const [hours, setHours] = useState(midnightHours[0]);
  const startTime = clockTime(language, hours * 60);
  // A card game may have counted more friends than this game takes; without names it starts from at most twelve.
  const read = readRoster(roster, Math.min(playerCount, maxMidnightPlayers), (number) => t("roster.player", { number }));
  const tooMany = !read.error && read.names.length > maxMidnightPlayers;
  const error = read.error ? t(`roster.error.${read.error}`) : tooMany ? t("midnight.many") : "";
  return (
    <div className="standard-page setup-page midnight-setup" data-party={midnightFormat}>
      <NewYearHeading format={midnightFormat} intro={t("midnight.intro")} />
      <div className="setup-grid">
        <form className="panel" aria-label={t("midnight.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(read.names, { hours });
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={read.error} />
          {!roster.trim() && <PlayerPicker value={Math.min(playerCount, maxMidnightPlayers)} max={maxMidnightPlayers}
            onChange={onPlayerCountChange} />}
          <Segmented label={t("midnight.length")} value={hours} onChange={setHours}
            options={midnightHours.map((value) => ({
              value,
              label: <>{clockTime(language, value * 60)}<small>{t("midnight.cardCount", { count: value * cardsPerHour })}</small></>,
            }))} />
          <DrinkLevel value={drinks} onChange={onDrinksChange} />
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{error}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className="button" disabled={Boolean(error)}>{t("midnight.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game midnight-preview" aria-label={t("common.rules")}>
          <Night minutes={hours * 60} time={startTime} label={t("midnight.clock", { time: startTime })} />
          <div className="setup-game-copy">
            <h2>{t("midnight.rulesHeading")}</h2>
            <p>{t("midnight.rules")}</p>
            <p>{t("midnight.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

// The friends in turn order, with the cards each has won; the friend whose card it is is lit.
function Friends({ players, current, won }) {
  return (
    <ul className="turn-order midnight-friends" aria-hidden="true">
      {players.map((name, index) => (
        <li key={name} data-state={index === current ? "lit" : "waiting"}>
          <span>{name}</span>
          {won[index] > 0 && <span className="midnight-won"><Star size={12} weight="fill" />{won[index]}</span>}
        </li>
      ))}
    </ul>
  );
}

// The change that has just happened, so it can be heard and felt. A reload or a new game is quiet.
function useFresh(session) {
  const [seen, setSeen] = useState(session);
  const [fresh, setFresh] = useState(null);
  if (seen !== session) {
    setSeen(session);
    const cue = midnightSoundFor(seen, session);
    if (cue) setFresh({ cue, key: `${session.log.length}-${session.revealed}` });
  }
  return fresh;
}

export function MidnightGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createMidnightSounds);
  const fresh = useFresh(session);
  const state = midnightState(session);
  const level = drinkLevel(session);
  const count = sips(level);
  const heading = useRef(null);
  // When the screen last changed under the finger, so the second tap of a double tap does nothing.
  const view = state ? `${state.card}-${state.revealed}` : "none";
  const changed = useRef({ view, at: 0 });
  if (changed.current.view !== view) changed.current = { view, at: Date.now() };
  const act = (action) => {
    if (Date.now() - changed.current.at >= settleTime) onAction(action);
  };

  useEffect(() => {
    if (!fresh) return;
    sounds.play(fresh.cue);
    if (!muted && haptics[fresh.cue]) {
      try { navigator.vibrate?.(haptics[fresh.cue]); } catch { /* Not every device can buzz. */ }
    }
  }, [fresh, sounds]);

  // The next card takes the keyboard's place with it, and a phone that had scrolled down is taken back up.
  const placed = useRef(state?.card);
  useEffect(() => {
    if (placed.current === state?.card) return;
    placed.current = state?.card;
    heading.current?.focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [state?.card]);

  if (!state) return null;
  if (state.finished) return <MidnightResults session={session} state={state} onReplay={onReplay} onBack={onBack} onExit={onExit} />;
  const minutes = minutesLeft(session, state.card);
  const time = clockTime(language, minutes);

  return (
    <div className="standard-page party-play party-surface midnight-play" data-party={midnightFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {canUndo(session) && <button className="text-button toolbar-tool" title={t("midnight.undo")} onClick={() => act({ type: "undo" })}>
            <ArrowCounterClockwise size={20} aria-hidden="true" /><span>{t("midnight.undo")}</span>
          </button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} />
        </div>
      </div>
      <div className="midnight-stage">
        <Night minutes={minutes} struck={state.midnight} time={time} label={t("midnight.clock", { time })}>
          <Recap session={session} count={count} language={language} />
        </Night>
        <Friends players={session.players} current={state.midnight ? null : state.player} won={state.won} />
        <NightCard session={session} state={state} count={count} heading={heading}
          onAct={(patch) => act({ card: state.card, ...patch })} />
      </div>
    </div>
  );
}

// What the last card left the table with: who hands out sips or drinks them, or on a dry night who won it.
function Recap({ session, count, language }) {
  const { t } = useLanguage();
  const card = session.log.length - 1;
  if (card < 0) return null;
  const entry = session.log[card];
  const names = (list) => list.length === session.players.length && list.length > 2
    ? t("midnight.everyone") : listed(list.map((friend) => session.players[friend]), language);
  const winners = cardWinners(session, card, entry);
  const drinkers = cardDrinkers(session, card, entry);
  // A dry night only tells of a card that was won.
  const line = winners.length ? t(count ? "midnight.last.give" : "midnight.last.won", { names: names(winners), count })
    : count && drinkers.length ? t("midnight.last.drink", { names: names(drinkers), count }) : null;
  return line && <div className="midnight-recap" key={card}><DrinkLine sips={count}>{line}</DrinkLine></div>;
}

// Who drinks, said before anything is decided. On a dry night the card says what winning it takes.
const drinkKeys = { quiz: "midnight.drink.quiz", crowd: "midnight.drink.everyone", toast: "midnight.drink.toast", midnight: "midnight.drink.toast" };
const dryKeys = { crowd: "midnight.dry.everyone", toast: null, midnight: null };

function drinkText(t, kind, count) {
  if (count) return t(drinkKeys[kind] ?? `midnight.drink.${kind}`, { count });
  const key = kind in dryKeys ? dryKeys[kind] : `midnight.dry.${kind}`;
  return key && t(key);
}

function NightCard({ session, state, count, heading, onAct }) {
  const { t } = useLanguage();
  // The answer comes up under the docked buttons on a short screen, so it is brought into sight.
  const answer = useRef(null);
  useEffect(() => {
    if (state.revealed) answer.current?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "instant" : "smooth" });
  }, [state.revealed]);
  const card = session.cards[state.card];
  const { kind } = card;
  const total = session.cards.length - 1;
  const player = session.players[state.player];
  const Icon = cardIcons[kind];
  const text = state.midnight ? t("midnight.strike") : (card.question ?? card.text).replaceAll("{name}", player);
  const drink = drinkText(t, kind, count);
  const settle = (patch) => onAct({ type: "settle", ...patch });

  let actions;
  if (kind === "quiz" && !state.revealed) {
    actions = <div className="card-go"><button className="button" onClick={() => onAct({ type: "reveal" })}>{t("midnight.reveal")}</button></div>;
  } else if (isDecided(kind)) {
    // The question stays with its two answers, docked at the foot of a phone's screen.
    const [ask, no, yes] = {
      look: ["midnight.look.ask", "midnight.pass", "midnight.look.yes"],
      vow: ["midnight.vow.ask", "midnight.vow.no", "midnight.vow.yes"],
      quiz: ["midnight.didRight", "midnight.wrong", "midnight.right"],
    }[kind];
    actions = <div className="action-row card-go midnight-decide">
      <p className="field-label midnight-ask">{t(ask, { name: player })}</p>
      <button className="button button-outline" onClick={() => settle({ won: false })}>{t(no)}</button>
      <button className="button" onClick={() => settle({ won: true })}>{t(yes)}</button>
    </div>;
  } else if (picksFriend(kind)) {
    const ask = t(kind === "point" ? "midnight.point.ask" : "midnight.stuck");
    actions = <div className="next-pick midnight-pick">
      <p className="field-label">{ask}</p>
      <div className="next-pick-names" role="group" aria-label={ask}>
        {session.players.map((name, target) => <button key={name} className="button button-outline"
          onClick={() => settle({ target })}>{name}</button>)}
      </div>
      <button className="text-button" onClick={() => settle({ target: null })}>{t(kind === "point" ? "midnight.point.tie" : "midnight.nobody")}</button>
    </div>;
  } else {
    actions = <div className="card-go"><button className={`button${state.midnight ? " midnight-shout" : ""}`} onClick={() => settle({})}>
      {t(state.midnight ? "midnight.finish" : "party.next")}
    </button></div>;
  }

  return (
    <div className="card-deck midnight-deck" data-left={Math.min(2, total - state.card)}>
      <section key={state.card} className="panel question-panel party-card turn-enter midnight-card" data-kind={kind}>
        <div className="party-card-meta">
          {!state.midnight && <RoundProgress value={state.card + 1} total={total}
            label={t("party.cardOf", { number: state.card + 1, total })} />}
          <span className="midnight-kind"><Icon size={18} weight="bold" aria-hidden="true" />{t(`midnight.kind.${kind}`)}</span>
        </div>
        <Icon className="card-watermark" weight="thin" aria-hidden="true" />
        <div className="card-for"><strong className="card-for-name">{state.midnight ? t("midnight.everyone") : player}</strong></div>
        <h1 ref={heading} tabIndex={-1} data-page-heading className="prompt-reveal" key={text}
          lang={state.midnight ? undefined : gameLanguage(session)}>{text}</h1>
        {kind === "point" && <p className="midnight-note">{t("midnight.point.hint")}</p>}
        {state.revealed && <p ref={answer} className="midnight-answer" lang={gameLanguage(session)}>
          <span>{t("midnight.answer")}</span><strong>{card.answer}</strong>
        </p>}
        {drink && <div className="party-instruction"><DrinkLine sips={count}>{drink}</DrinkLine></div>}
        <div className="party-card-footer">
          <p>{t(count ? "drinks.footer" : "drinks.footer.dry")}</p>
          {actions}
        </div>
      </section>
    </div>
  );
}

function MidnightResults({ session, state, onReplay, onBack, onExit }) {
  const { t, language } = useLanguage();
  // "Happy New Year!" and "Play again" stand on the same spot, so a double click on the first must not reach
  // the second: the button waits a moment before it listens.
  const [shown] = useState(() => Date.now());
  const { rows, stars, foretold } = midnightSummary(session, state);
  const most = Math.max(1, ...rows.map(({ won }) => won));
  return (
    <div className="standard-page party-play midnight-play" data-party={midnightFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
      </div>
      <section className="panel results party-card midnight-results">
        <Celebration />
        <Night minutes={0} struck label={t("midnight.clock", { time: clockTime(language, 0) })}>
          <h1 tabIndex={-1} data-page-heading>{t("midnight.over", { year: session.year })}</h1>
        </Night>
        {stars.length > 0 && <div className="dragon-awards midnight-awards">
          <p className="dragon-award"><Star size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t(stars.length > 1 ? "midnight.stars" : "midnight.star"), listed(stars, language), (name) => <strong>{name}</strong>)}</span></p>
        </div>}
        {foretold.length > 0 && <section className="midnight-foretold" aria-labelledby="midnight-foretold">
          <h2 id="midnight-foretold">{t("midnight.foretold", { year: session.year })}</h2>
          <ul>
            {foretold.map(({ text, name }) => (
              <li key={text}><span lang={gameLanguage(session)}>{text}</span><strong>{name}</strong></li>
            ))}
          </ul>
        </section>}
        <ol className="standings midnight-standings" aria-label={t("midnight.tally")}>
          {rows.map(({ name, won }, place) => (
            <li key={name} style={{ "--order": place, "--share": won / most }}>
              <span className="standing-name">{name}</span>
              <span className="standing-bar" aria-hidden="true"><i /></span>
              <strong>{t("midnight.wonCount", { count: won })}</strong>
            </li>
          ))}
        </ol>
        <div className="action-row">
          <button className="button" onClick={() => { if (Date.now() - shown > 600) onReplay(); }}>{t("common.playAgain")}</button>
          <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
        </div>
      </section>
    </div>
  );
}
