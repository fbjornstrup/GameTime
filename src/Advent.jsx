import { useEffect, useRef, useState } from "react";
import {
  Check, Fire, Gift, MicrophoneStage, Question, Snowflake, Sparkle, Star, TreeEvergreen, UsersThree,
} from "@phosphor-icons/react";
import { BackButton } from "./Controls.jsx";
import { DrinkLevel, DrinkLevelMenu, DrinkLine } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { nameTail, withName } from "./TruthDare.jsx";
import { SoundToggle, useShuffleSounds } from "./TurnShuffle.jsx";
import {
  adventDoors, adventFormat, adventSoundFor, adventState, adventSummary, canUndo, doorDrinkers, doorSips, doorWinners,
  maxAdventPlayers, needsFriend, nextFriend, opener,
} from "./advent.mjs";
import { createAdventSounds } from "./advent-sounds.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { drinkLevel, readRoster, sips } from "./party.mjs";

export const kindIcons = {
  quiz: Question, task: MicrophoneStage, everyone: UsersThree, gift: Gift, coal: Fire, nisse: Sparkle, finale: Star,
};
const haptics = { door: 8, gift: [12, 40, 12], coal: [50, 40, 90], nisse: [8, 30, 8, 30, 8], finale: [20, 60, 20], win: [10, 40, 10], drink: 30, end: [20, 60, 20, 60, 60] };
// A tap that lands this soon after the screen changed under it is the second half of a double tap.
const settleTime = 400;

// Every door hangs a touch off straight, the same way on every visit.
const tilt = (door) => `${(((door * 37) % 7) - 3) * 0.55}deg`;

// A few names as one phrase in the screen's language: "Mads and Sofie".
export function listed(names, language) {
  try {
    return new Intl.ListFormat(language, { style: "long", type: "conjunction" }).format(names);
  } catch {
    return names.join(", ");
  }
}

export function AdventSetup({ roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onStart, onBack }) {
  const { t } = useLanguage();
  // A card game may have counted more friends than the calendar takes; without names it starts from at most twelve.
  const read = readRoster(roster, Math.min(playerCount, maxAdventPlayers), (number) => t("roster.player", { number }));
  const tooMany = !read.error && read.names.length > maxAdventPlayers;
  const error = read.error ? t(`roster.error.${read.error}`) : tooMany ? t("advent.many") : "";
  return (
    <div className="standard-page setup-page advent-setup" data-party={adventFormat}>
      <h1 tabIndex={-1} data-page-heading>{t("format.advent.name")}</h1>
      <p className="intro">{t("advent.intro")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("advent.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(read.names);
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={read.error} />
          {!roster.trim() && <PlayerPicker value={Math.min(playerCount, maxAdventPlayers)} max={maxAdventPlayers}
            onChange={onPlayerCountChange} />}
          <DrinkLevel value={drinks} onChange={onDrinksChange} />
          <div className="go-dock">
            {error && <p className="dock-note" role="status">{error}</p>}
            <BackButton label={t("common.allGames")} onClick={onBack} />
            <button type="submit" className="button" disabled={Boolean(error)}>{t("advent.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game advent-preview" aria-label={t("common.rules")}>
          <CalendarPreview label={t("advent.preview")} />
          <div className="setup-game-copy">
            <h2>{t("advent.rulesHeading")}</h2>
            <p>{t("advent.rules")}</p>
            <p>{t("advent.rulesNote")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

// The calendar on the setup page: a few doors already open, the rest waiting, door 24 in gold.
const previewLayout = [13, 4, 20, 9, 0, 17, 6, 22, 11, 2, 15, 8, 19, 1, 23, 12, 5, 16, 10, 21, 3, 14, 7, 18];
const previewOpen = { 0: "quiz", 1: "gift", 2: "task", 3: "nisse" };

function CalendarPreview({ label }) {
  return (
    <div className="advent-calendar" data-preview role="img" aria-label={label}>
      <CalendarTop />
      <ul className="advent-doors">
        {previewLayout.map((door) => {
          const kind = previewOpen[door];
          const Icon = kind && kindIcons[kind];
          return <li key={door} style={{ "--tilt": tilt(door) }} data-last={door === adventDoors - 1 ? "" : undefined}
            data-done={kind ? "" : undefined}>
            <span className="advent-door">{Icon ? <Icon size={22} weight="duotone" /> : door + 1}</span>
          </li>;
        })}
      </ul>
    </div>
  );
}

// The calendar's crown: a gold star over a string of lights.
function CalendarTop() {
  return (
    <div className="advent-top" aria-hidden="true">
      <Star className="advent-star" size={30} weight="fill" />
      <span className="advent-lights">{Array.from({ length: 9 }, (_, index) => (
        <i key={index} style={{ "--light": index, "--from-middle": Math.abs(index - 4) }} />))}</span>
    </div>
  );
}

// The calendar in play: the doors hang where the session's layout put them. The doors already opened show
// what was behind them; the others are buttons, and only the door in turn opens.
function Calendar({ session, state, miss, onPick, label }) {
  const { t } = useLanguage();
  return (
    <div className="advent-calendar" role="group" aria-label={label}>
      <CalendarTop />
      <ul className="advent-doors">
        {session.layout.map((door) => {
          const number = door + 1;
          const done = door < state.door;
          const kind = done ? session.doors[door].kind : null;
          const Icon = kind && kindIcons[kind];
          return <li key={door} style={{ "--tilt": tilt(door) }} data-last={number === adventDoors ? "" : undefined}
            data-done={done ? "" : undefined} data-next={door === state.door ? "" : undefined}
            data-kind={kind ?? undefined}>
            {done ? <span className="advent-door" role="img" aria-label={t("advent.doorDone", { number })}>
              <Icon size={24} weight="duotone" aria-hidden="true" />
              <small aria-hidden="true">{number}</small>
            </span> : <button type="button" className="advent-door" key={miss?.door === door ? miss.key : "shut"}
              data-miss={miss?.door === door ? "" : undefined} aria-label={t("advent.door", { number })}
              onClick={() => onPick(door)}>
              {number === adventDoors && <Star className="advent-door-star" size={16} weight="fill" aria-hidden="true" />}
              {number}
            </button>}
          </li>;
        })}
      </ul>
    </div>
  );
}

// The friends in turn order, with the doors each has won; the friend whose turn it is is lit.
function Friends({ players, current, won }) {
  return (
    <ul className="turn-order advent-friends" aria-hidden="true">
      {players.map((name, index) => (
        <li key={name} data-state={index === current ? "lit" : "waiting"}>
          <span>{name}</span>
          {won[index] > 0 && <span className="advent-won"><Star size={12} weight="fill" />{won[index]}</span>}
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
    const cue = adventSoundFor(seen, session);
    if (cue) setFresh({ cue, key: `${session.log.length}-${session.open}-${session.revealed}` });
  }
  return fresh;
}

export function AdventGame({ session, onAction, onDrinksChange, onReplay, onExit }) {
  const { t, language } = useLanguage();
  const { sounds, muted, toggle } = useShuffleSounds(createAdventSounds);
  const fresh = useFresh(session);
  const state = adventState(session);
  const level = drinkLevel(session);
  const count = sips(level);
  const [miss, setMiss] = useState(null);
  const heading = useRef(null);
  // When the screen last changed under the finger, so the second tap of a double tap does nothing.
  const view = state ? `${state.door}-${state.open}-${state.revealed}` : "none";
  const changed = useRef({ view, at: 0 });
  if (changed.current.view !== view) changed.current = { view, at: Date.now() };
  const act = (action) => {
    if (Date.now() - changed.current.at < settleTime) return;
    onAction(action);
  };

  useEffect(() => {
    if (!fresh) return;
    sounds.play(fresh.cue);
    if (!muted && haptics[fresh.cue]) {
      try { navigator.vibrate?.(haptics[fresh.cue]); } catch { /* Not every device can buzz. */ }
    }
  }, [fresh, sounds]);

  // A door opened or done changes the whole screen: the keyboard's place goes to its heading, and a phone
  // that had scrolled down to the door is taken back up.
  const place = state ? `${state.door}-${state.open}` : "";
  const placed = useRef(place);
  useEffect(() => {
    if (placed.current === place) return;
    placed.current = place;
    setMiss(null);
    heading.current?.focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [place]);

  if (!state) return null;
  if (state.finished) return <AdventResults session={session} state={state} onReplay={onReplay} onExit={onExit} />;

  const door = session.doors[state.door];
  const player = session.players[state.player];

  function pick(index) {
    if (Date.now() - changed.current.at < settleTime) return;
    if (index === state.door) {
      onAction({ type: "open", door: index });
      return;
    }
    setMiss({ door: index, key: Date.now() });
    sounds.play("drink");
  }

  return (
    <div className="standard-page party-play party-surface advent-play" data-party={adventFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        <div>
          {canUndo(session, state) && <button className="text-button" onClick={() => onAction({ type: "undo" })}>{t("advent.undo")}</button>}
          <SoundToggle muted={muted} onToggle={toggle} />
          <DrinkLevelMenu value={level} onChange={onDrinksChange} />
        </div>
      </div>
      {state.open
        ? <DoorCard session={session} state={state} door={door} player={player} count={count} heading={heading} onAct={act} />
        : <CalendarView session={session} state={state} player={player} count={count} miss={miss} heading={heading}
          language={language} onPick={pick} />}
    </div>
  );
}

// What the last door left the table with: who hands out sips or drinks them, or on a dry night who won it.
function Recap({ session, count, language }) {
  const { t } = useLanguage();
  const index = session.log.length - 1;
  if (index < 0) return null;
  const entry = session.log[index];
  const { kind } = session.doors[index];
  const names = (list) => list.length === session.players.length && list.length > 2
    ? t("advent.everyone") : listed(list.map((friend) => session.players[friend]), language);
  const winners = doorWinners(session, index, entry);
  const drinkers = doorDrinkers(session, index, entry);
  const amount = count * doorSips[kind];
  const Icon = kindIcons[kind];
  let line = null;
  if (amount && winners.length) line = t("advent.last.give", { names: names(winners), count: amount });
  else if (amount && drinkers.length) line = t("advent.last.drink", { names: names(drinkers), count: amount });
  else if (winners.length) line = t("advent.last.won", { names: names(winners), number: index + 1 });
  if (!line) return null;
  return (
    <div className="advent-recap" key={index} data-kind={kind}>
      <span className="advent-recap-door"><Icon size={18} weight="duotone" aria-hidden="true" />{index + 1}</span>
      <DrinkLine sips={winners.length || drinkers.length ? amount : 0}>{line}</DrinkLine>
    </div>
  );
}

function CalendarView({ session, state, player, count, miss, heading, language, onPick }) {
  const { t } = useLanguage();
  const last = state.door === adventDoors - 1;
  const text = t(last ? "advent.findLast" : "advent.find", { door: state.door + 1 });
  const head = nameTail(text);
  return (
    <div className="advent-stage">
      <div className="advent-head">
        <Recap session={session} count={count} language={language} />
        <Friends players={session.players} current={state.player} won={state.won} />
        <h1 ref={heading} tabIndex={-1} data-page-heading className="advent-heading" key={state.door}>
          {head.before}
          <span className="turn-name" data-tail={head.mark}>
            {player}{head.tail && <span className="turn-name-tail">{head.tail}</span>}
          </span>
          {head.after}
        </h1>
        <p className="advent-hint" role="status" key={miss?.key ?? "hint"} data-miss={miss ? "" : undefined}>
          {miss ? t("advent.notThat", { number: miss.door + 1, door: state.door + 1 }) : t("advent.findHint", { door: state.door + 1 })}
        </p>
      </div>
      <Calendar session={session} state={state} miss={miss} onPick={onPick} label={t("advent.label")} />
      <p className="advent-footer">
        <span>{t(count ? "drinks.footer" : "drinks.footer.dry")}</span>
        <span>{t("advent.progress", { number: state.door + 1, total: adventDoors })}</span>
      </p>
    </div>
  );
}

// What a door says, in the language the calendar was written in where it holds a text of its own.
function doorText(t, session, door, index) {
  const name = session.players[opener(session, index)];
  const next = session.players[nextFriend(session, opener(session, index))];
  const dry = !sips(drinkLevel(session));
  if (door.kind === "quiz" || door.kind === "finale") return { text: door.question, own: true };
  if (door.kind === "task") return { text: door.text, own: true };
  if (door.kind === "everyone") return { text: door.text.replaceAll("{name}", name), own: true };
  if (door.kind === "gift") return { text: t("advent.gift.text", { name }) };
  if (door.kind === "coal") return { text: t(dry ? "advent.coal.dry" : "advent.coal.text", { name }) };
  return { text: t(`advent.nisse.${door.trick}${dry ? ".dry" : ""}`, { name, next }) };
}

// Who drinks, said before anything is decided. On a dry night the door says what winning it takes.
function drinkText(t, session, door, index, count) {
  const name = session.players[opener(session, index)];
  const next = session.players[nextFriend(session, opener(session, index))];
  const key = door.kind === "nisse" ? door.trick : door.kind;
  if (count) return t(`advent.drink.${key}`, { count, name, next });
  return ["quiz", "task", "everyone", "gift", "finale"].includes(door.kind) ? t(`advent.dry.${door.kind}`, { name }) : null;
}

function DoorCard({ session, state, door, player, count, heading, onAct }) {
  const { t } = useLanguage();
  const [closest, setClosest] = useState([]);
  // The answer comes up under the docked buttons on a short screen, so it is brought into sight.
  const answer = useRef(null);
  useEffect(() => {
    if (state.revealed) answer.current?.scrollIntoView({ block: "nearest", behavior: motionOff() ? "instant" : "smooth" });
  }, [state.revealed]);
  const index = state.door;
  const number = index + 1;
  const finale = door.kind === "finale";
  const Icon = kindIcons[door.kind];
  const { text, own } = doorText(t, session, door, index);
  const amount = count * doorSips[door.kind];
  const drink = drinkText(t, session, door, index, amount);
  const asks = door.kind === "quiz" || finale;
  const lastDoor = index === adventDoors - 1;
  const others = session.players.map((name, friend) => ({ name, friend }))
    .filter(({ friend }) => door.kind !== "nisse" || friend !== state.player);
  const settle = (patch) => onAct({ type: "settle", ...patch });

  let actions;
  if (asks && !state.revealed) {
    actions = <div className="card-go"><button className="button" onClick={() => onAct({ type: "reveal" })}>{t("advent.reveal")}</button></div>;
  } else if (door.kind === "quiz" || door.kind === "task") {
    const quiz = door.kind === "quiz";
    // The question stays with its two answers, docked at the foot of a phone's screen.
    actions = <div className="action-row card-go advent-decide">
      <p className="field-label advent-ask">{t(quiz ? "advent.didRight" : "advent.didTask", { name: player })}</p>
      <button className="button button-outline" onClick={() => settle({ result: quiz ? "wrong" : "pass" })}>
        {t(quiz ? "advent.wrong" : "advent.pass")}
      </button>
      <button className="button" onClick={() => settle({ result: quiz ? "right" : "done" })}>
        {t(quiz ? "advent.right" : "advent.done")}
      </button>
    </div>;
  } else if (needsFriend(door)) {
    actions = <div className="next-pick advent-pick">
      {door.kind === "everyone" && <p className="field-label">{t("advent.stuck")}</p>}
      <div className="next-pick-names" role="group" aria-label={door.kind === "everyone" ? t("advent.stuck") : text}>
        {others.map(({ name, friend }) => <button key={name} className="button button-outline"
          onClick={() => settle({ target: friend })}>{name}</button>)}
      </div>
      {door.kind === "everyone" && <button className="text-button" onClick={() => settle({ target: null })}>{t("advent.nobody")}</button>}
    </div>;
  } else if (finale) {
    actions = <>
      <div className="next-pick advent-pick">
        <p className="field-label">{t("advent.closest")}</p>
        <div className="next-pick-names advent-closest" role="group" aria-label={t("advent.closest")}>
          {session.players.map((name, friend) => {
            const on = closest.includes(friend);
            return <button key={name} className="button button-outline" aria-pressed={on}
              onClick={() => setClosest(on ? closest.filter((entry) => entry !== friend) : [...closest, friend])}>
              {on && <Check size={16} weight="bold" aria-hidden="true" />}{name}
            </button>;
          })}
        </div>
      </div>
      <div className="card-go"><button className="button" onClick={() => settle({ winners: closest })}>{t("advent.finish")}</button></div>
    </>;
  } else {
    actions = <div className="card-go"><button className="button" onClick={() => settle({})}>
      {t(lastDoor ? "advent.finish" : "advent.continue")}
    </button></div>;
  }

  return (
    <div className="card-deck advent-deck" data-left={Math.min(2, adventDoors - number)}>
      <section key={index} className="panel question-panel party-card turn-enter advent-card" data-kind={door.kind}>
        <div className="party-card-meta">
          <RoundProgress value={number} total={adventDoors} label={t("advent.progress", { number, total: adventDoors })} />
          <span className="advent-kind"><Icon size={18} weight="bold" aria-hidden="true" />{t(`advent.kind.${door.kind}`)}</span>
        </div>
        <Icon className="card-watermark" weight="thin" aria-hidden="true" />
        <div className="card-for">
          <p className="party-prefix advent-number">{t("advent.door", { number })}</p>
          <strong className="card-for-name">{finale ? t("advent.everyone") : player}</strong>
        </div>
        <h1 ref={heading} tabIndex={-1} data-page-heading className="prompt-reveal" key={text}
          lang={own ? gameLanguage(session) : undefined}>{text}</h1>
        {finale && <p className="advent-note">{t("advent.finale.hint")}</p>}
        {asks && state.revealed && <p ref={answer} className="advent-answer" lang={gameLanguage(session)}>
          <span>{t("advent.answer")}</span><strong>{door.answer}</strong>
        </p>}
        {drink && <div className="party-instruction"><DrinkLine sips={amount}>{drink}</DrinkLine></div>}
        <div className="party-card-footer">
          <p>{t(count ? "drinks.footer" : "drinks.footer.dry")}</p>
          {actions}
        </div>
      </section>
      <span className="advent-leaf" key={`leaf-${index}`} aria-hidden="true">
        <span><Snowflake size={22} weight="duotone" />{number}</span>
      </span>
    </div>
  );
}

function AdventResults({ session, state, onReplay, onExit }) {
  const { t, language } = useLanguage();
  // "See who won" and "Play again" stand on the same spot, so a double click on the first must not reach
  // the second: the button waits a moment before it listens.
  const [shown] = useState(() => Date.now());
  const summary = adventSummary(session, state);
  const most = Math.max(1, ...summary.rows.map(({ won }) => won));
  return (
    <div className="standard-page party-play advent-play" data-party={adventFormat}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
      </div>
      <section className="panel results party-card advent-results">
        <Celebration />
        <TreeEvergreen size={56} weight="duotone" className="result-illustration" aria-hidden="true" />
        <p className="page-context">{t("format.advent.name")}</p>
        <h1 tabIndex={-1} data-page-heading>{t("advent.over")}</h1>
        {(summary.santas.length > 0 || summary.sooty) && <div className="dragon-awards advent-awards">
          {summary.santas.length > 0 && <p className="dragon-award"><Star size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t(summary.santas.length > 1 ? "advent.santas" : "advent.santa"), listed(summary.santas, language),
              (name) => <strong>{name}</strong>)}</span></p>}
          {summary.sooty && <p className="dragon-award advent-sooty"><Fire size={22} weight="fill" aria-hidden="true" />
            <span>{withName(t("advent.sooty"), summary.sooty, (name) => <strong>{name}</strong>)}</span></p>}
        </div>}
        <ol className="standings advent-standings" aria-label={t("advent.tally")}>
          {summary.rows.map(({ name, won }, place) => (
            <li key={name} style={{ "--order": place, "--share": won / most }}>
              <span className="standing-name">{name}</span>
              <span className="standing-bar" aria-hidden="true"><i /></span>
              <strong>{t("advent.wonCount", { count: won })}</strong>
            </li>
          ))}
        </ol>
        <p>{t("advent.opened")} · {t("common.playerCount", { count: session.players.length })}</p>
        <div className="action-row">
          <button className="button" onClick={() => { if (Date.now() - shown > 600) onReplay(); }}>{t("common.playAgain")}</button>
          <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
        </div>
      </section>
    </div>
  );
}
