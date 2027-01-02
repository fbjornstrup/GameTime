import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise, CheckCircle, Club, Coins, CornersIn, CornersOut, Crown, Diamond, Heart, Spade, SpeakerHigh,
  SpeakerSlash, Star, Trophy, UsersThree, Minus, Plus, PlusMinus, X,
} from "@phosphor-icons/react";
import { Celebration, Mascot, RoundProgress, ScoreBurst } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { answeringTeam, betLimit, boardPoints, boardSize, canUndo, finalIndex, finalLimit, finalSeconds, formats, isOver, itemCount, maxAdjustment,
  pickingTeam, rightTeams, roundItem, roundPoints, tileClaim, winners } from "./game.mjs";
import { createGameSounds, soundFor, soundMuteKey } from "./game-sounds.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";

// Each category of a Jeopardy board carries a card suit, on its name and faintly on its tiles.
const suits = [Spade, Heart, Diamond, Club, Star];
// Tiles lie as if dealt by hand: each a touch off straight, the same way every time.
const tilt = (index) => (((index * 37 + Math.floor(index / 5) * 11) % 9) - 4) * 0.3;

// An iPhone cannot put a page in full screen, so the button is only offered where it works.
export const canFullscreen = typeof document !== "undefined" &&
  Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);

// A number that runs up or down to its new value instead of jumping there.
function useCounted(value) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || motionOff()) return undefined;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      // A frame's own time can lie a moment before `began`; without the floor the score steps the wrong way for a frame.
      const part = Math.min(1, Math.max(0, (now - began) / 520));
      setShown(Math.round(start + (value - start) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return motionOff() ? value : shown;
}

function TeamScore({ name, score, index, leading, picking }) {
  const { language, t } = useLanguage();
  const shown = useCounted(score);
  // What the last change was worth, shown beside the score for a moment.
  const before = useRef(score);
  const [change, setChange] = useState(0);
  useEffect(() => {
    if (score === before.current) return;
    setChange(score - before.current);
    before.current = score;
  }, [score]);
  return (
    <li className={`team-score team-color-${index}`} data-leading={leading || undefined} data-picking={picking || undefined}>
      {/* The animal is re-made when the score moves, so it can hop for points won and shake for points lost. */}
      <span key={`mascot-${score}`} className="team-mascot" data-moved={change > 0 ? "up" : change < 0 ? "down" : undefined}>
        <Mascot team={index} size={24} />
        {leading && <Crown size={17} weight="fill" className="leader-mark" aria-hidden="true" />}
      </span>
      <span className="team-name">{name}</span>
      {/* The running number is for the eye; a screen reader is given the score itself, once. */}
      <strong key={score} className={score ? "score-change" : undefined} data-large={Math.abs(score) >= 10000 || undefined}>
        <b aria-hidden="true">{shown.toLocaleString(language)}</b><span className="visually-hidden">{score.toLocaleString(language)}</span>
        {" "}<span>{t("play.pts")}</span>
      </strong>
      {change !== 0 && <em key={`change-${score}`} className="score-delta" data-sign={change > 0 ? "up" : "down"} aria-hidden="true">
        {change > 0 ? "+" : "\u2212"}{Math.abs(change).toLocaleString(language)}
      </em>}
      {change > 0 && <ScoreBurst key={`burst-${score}`} />}
    </li>
  );
}

export function Scoreboard({ teams, picking }) {
  const { t } = useLanguage();
  // On a phone with three players or more the row scrolls sideways, and the third player's card was out of sight on
  // their own turn. The row brings it in; the page itself stays where it is.
  const row = useRef(null);
  useEffect(() => {
    const list = row.current;
    const card = list?.children[picking];
    if (!card || list.scrollWidth <= list.clientWidth) return;
    const left = card.offsetLeft - list.offsetLeft - (list.clientWidth - card.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: motionOff() ? "auto" : "smooth" });
  }, [picking, teams.length]);
  const best = Math.max(...teams.map(({ score }) => score));
  const alone = best > 0 && teams.filter(({ score }) => score === best).length === 1;
  return (
    <ul className="scoreboard" ref={row} aria-label={t("play.scores")} aria-live="polite">
      {teams.map(({ name, score }, index) => (
        <TeamScore key={name} name={name} score={score} index={index} leading={alone && score === best} picking={index === picking} />
      ))}
    </ul>
  );
}

// The end of the game: every team in order, with a bar as long as its share of the best score.
function Standings({ teams }) {
  const { language, t } = useLanguage();
  const ranked = teams.map((team, index) => ({ ...team, index })).sort((a, b) => b.score - a.score);
  const best = ranked[0].score;
  return (
    <ol className="standings" aria-label={t("play.scores")}>
      {ranked.map(({ name, score, index }, place) => (
        <li key={name} className={`team-color-${index}`} style={{ "--order": place, "--share": best > 0 ? Math.max(0, score) / best : 0 }}>
          <span className="standing-name">
            <Mascot team={index} size={20} />
            {best > 0 && score === best && <Crown size={18} weight="fill" aria-hidden="true" />}{name}
          </span>
          <span className="standing-bar" aria-hidden="true"><i /></span>
          <strong>{score.toLocaleString(language)} <span>{t("play.pts")}</span></strong>
        </li>
      ))}
    </ol>
  );
}

// The seconds left on the clock of a clue played against the clock, or null where there is none. The clock is
// kept as the time it started, so a reload comes back to the same second.
function useSecondsLeft(clock) {
  const [now, setNow] = useState(() => Date.now());
  const { from, seconds } = clock ?? {};
  useEffect(() => {
    if (from == null) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [from, seconds]);
  return from == null ? null : Math.max(0, Math.min(seconds, seconds - Math.floor((now - from) / 1000)));
}

// The clock at the end of the line that says whose turn it is: a ring that empties, warm for the last three
// seconds. It is a picture of the time; the line itself says when the time is up.
function TurnClock({ left, seconds }) {
  return (
    <span className="turn-clock" aria-hidden="true" data-urgent={(left > 0 && left <= 3) || undefined} data-done={!left || undefined}>
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="27" />
        <circle cx="32" cy="32" r="27" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - (left / seconds) * 100} />
      </svg>
      <b key={left}>{left}</b>
    </span>
  );
}

// Whose turn it is on a clue, in that player's colour: there are no buzzers, the player who picked the tile
// answers it. In a quiz or a connection game against the clock the line is for everyone (no team). A ring shows
// the time to answer; when it runs out the line says so, and whether the answer came in time stays the host's call.
function TurnCallout({ team = null, name, title, hint, timeUpHint, clock, onSecond }) {
  const { t } = useLanguage();
  const left = useSecondsLeft(clock);
  const timeUp = left === 0;
  // The last three seconds tick. A clock that is already there after a reload makes no sound.
  const told = useRef(left);
  useEffect(() => {
    if (left === told.current) return;
    told.current = left;
    if (left != null) onSecond?.(left);
  }, [left, onSecond]);
  return (
    <div className={`turn-callout${team === null ? " turn-everyone" : ` team-color-${team}`}`} role="status" aria-atomic="true"
      data-time-up={timeUp || undefined}>
      {team === null ? <span className="turn-everyone-mark" aria-hidden="true"><UsersThree size={22} weight="bold" /></span>
        : <Mascot team={team} size={26} />}
      <p><strong>{!timeUp ? title : team === null ? t("turn.timeUpAll") : t("turn.timeUp", { team: name })}</strong>
        <span>{timeUp ? timeUpHint ?? t("turn.timeUpHint") : hint}</span></p>
      {left != null && <TurnClock left={left} seconds={clock.seconds} />}
    </div>
  );
}

// A bet in points: fine steps with the buttons, any whole number by typing.
function BetInput({ value, max, label, onChange }) {
  const { t } = useLanguage();
  const set = (next) => onChange(Math.max(0, Math.min(max, Math.round(next) || 0)));
  // What is typed is kept as typed, so the field can be emptied and filled in; it is tidied when it is left
  // and whenever the bet changes by another way (the buttons, the limit of another team).
  const [typed, setTyped] = useState(null);
  const shown = typed !== null && (Number(typed) || 0) === value ? typed : String(value);
  return (
    <div className="bet-stepper">
      <button type="button" className="button button-outline" aria-label={t("bet.less")} disabled={value <= 0}
        onClick={() => { setTyped(null); set(value - 100); }}>−</button>
      <input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={shown} aria-label={label}
        onFocus={(event) => event.target.select()} onBlur={() => setTyped(null)}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
          setTyped(digits);
          set(Number(digits));
        }} />
      <button type="button" className="button button-outline" aria-label={t("bet.more")} disabled={value >= max}
        onClick={() => { setTyped(null); set(value + 100); }}>+</button>
      <button type="button" className="text-button" disabled={value === max} onClick={() => { setTyped(null); set(max); }}>{t("bet.allIn")}</button>
    </div>
  );
}

// The hidden bet: the player whose turn it is picked the tile, and bets before seeing the clue.
function BetSetup({ session, onAction }) {
  const { language, t } = useLanguage();
  const { current, teams, game } = session;
  const team = pickingTeam(session);
  const limit = betLimit(session, team);
  const [requested, setAmount] = useState(() => Math.min(roundPoints("board", current, game), limit));
  const amount = Math.min(requested, limit);
  return (
    <fieldset className={`score-actions bet-setup team-color-${team}`}>
      <legend><Mascot team={team} size={18} />{t("bet.amount", { team: teams[team].name })}</legend>
      <p className="field-note">{t("bet.limit", { points: limit.toLocaleString(language) })}</p>
      <BetInput value={amount} max={limit} label={t("bet.amount", { team: teams[team].name })} onChange={setAmount} />
      <button type="button" className="button" onClick={() => onAction({ type: "bet", index: current.index, team, amount })}>
        {t("bet.lock", { points: amount.toLocaleString(language) })}
      </button>
    </fieldset>
  );
}

function Countdown({ startedAt, onSecond }) {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const passed = startedAt == null ? 0 : Math.floor((now - startedAt) / 1000);
  const left = Math.max(0, Math.min(finalSeconds, finalSeconds - passed));
  // The last ten seconds tick. A clock that is already there after a reload makes no sound.
  const told = useRef(left);
  useEffect(() => {
    if (left === told.current) return;
    told.current = left;
    onSecond?.(left);
  }, [left, onSecond]);
  const label = left ? t("final.secondsLeft", { count: left }) : t("final.timeUp");
  // A ring that empties as the minute runs out; the last ten seconds beat.
  return (
    <div className="countdown" role="timer" aria-label={label} data-urgent={(left > 0 && left <= 10) || undefined} data-done={!left || undefined}>
      <span className="countdown-ring" aria-hidden="true">
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="28" />
          <circle cx="32" cy="32" r="28" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - (left / finalSeconds) * 100} />
        </svg>
        <strong key={left}>{left}</strong>
      </span>
      <span>{left ? t("final.write") : t("final.timeUp")}</span>
    </div>
  );
}

// The final clue: after the answer, the host enters what each team bet and whether it was right.
function FinalScoring({ session, onAction }) {
  const { t } = useLanguage();
  const { teams } = session;
  const limits = teams.map((_, team) => finalLimit(session, team));
  const [requested, setBets] = useState(() => teams.map(() => 0));
  const bets = requested.map((amount, team) => Math.min(amount, limits[team]));
  const [marks, setMarks] = useState(() => teams.map(() => null));
  const ready = marks.every((mark, team) => mark !== null || limits[team] === 0);
  const mark = (team, right) => setMarks(marks.map((entry, index) => index === team ? right : entry));
  return (
    <fieldset className="score-actions final-scoring">
      <legend>{t("final.bets")}</legend>
      {limits.every((limit) => limit === 0) && <p className="field-note">{t("final.nothing")}</p>}
      {teams.map(({ name }, team) => (
        <div className={`final-row team-color-${team}`} key={name}>
          <strong><Mascot team={team} size={18} />{name}</strong>
          {limits[team] === 0 ? <span className="field-note">{t("final.noBet")}</span> : <>
            <BetInput value={bets[team]} max={limits[team]} label={t("bet.amount", { team: name })}
              onChange={(value) => setBets(bets.map((entry, index) => index === team ? value : entry))} />
            <div className="final-marks" role="group" aria-label={name}>
              <button type="button" className="button button-outline" aria-pressed={marks[team] === true}
                onClick={() => mark(team, true)}>{t("final.right")}</button>
              <button type="button" className="button button-outline" aria-pressed={marks[team] === false}
                onClick={() => mark(team, false)}>{t("final.wrong")}</button>
            </div>
          </>}
        </div>
      ))}
      <button type="button" className="button" disabled={!ready} onClick={() => onAction({
        type: "settle",
        results: teams.map((_, team) => ({ bet: limits[team] === 0 ? 0 : bets[team], right: marks[team] === true })),
      })}>{t("final.apply")}</button>
    </fieldset>
  );
}

// On a phone two ticks stand side by side, which leaves a name about seven letters a line. A longer name gets
// the whole row instead of being broken into four.
const longTickName = 9;

// A quiz and a connection game are answered by every team at once, so more than one can be right. The host ticks
// each team that got it, and one button gives them all their points and brings the next question.
function RightTeams({ session, onAction }) {
  const { language, t } = useLanguage();
  const { current, format, game, teams } = session;
  const right = rightTeams(session);
  const points = roundPoints(format, current, game).toLocaleString(language);
  const onward = t(current.index + 1 === itemCount(format, game) ? "play.toResults" : `kind.${formats[format].label}.next`);
  return (
    <fieldset className="score-actions right-teams" data-long-names={teams.some(({ name }) => name.length > longTickName) || undefined}>
      <legend>{t("play.whoRight")}</legend>
      <p className="field-note">{t("play.tickHint", { points })}</p>
      <div className="action-row">
        {teams.map(({ name }, index) => (
          <button key={name} type="button" className={`team-tick team-color-${index}`} aria-pressed={right.includes(index)}
            onClick={() => onAction({ type: "mark", index: current.index, team: index })}>
            <Mascot team={index} size={18} /><span>{name}</span>
            <CheckCircle size={26} weight="fill" className="tick-mark" aria-hidden="true" />
          </button>
        ))}
      </div>
      {/* With no team ticked the button says what going on means, so points are never left out by mistake. */}
      <button type="button" className="button right-teams-go" onClick={() => onAction({ type: "tally", next: true })}>
        {right.length ? onward : t("play.nobody", { next: onward })}
      </button>
    </fieldset>
  );
}

// Keep the turn order for picking, but let the host decide who actually answered.
function AwardTile({ session, points, onAction, onAdjust }) {
  const { t, language } = useLanguage();
  const { teams, current, penalty } = session;
  const picker = pickingTeam(session);
  const value = points.toLocaleString(language);
  return (
    <fieldset className="score-actions right-teams award-tile" data-long-names={teams.some(({ name }) => name.length > longTickName) || undefined}>
      <legend>{t("play.whoRight")}</legend>
      <div className="action-row">
        {teams.map(({ name }, team) => (
          <button type="button" className={`team-tick team-color-${team}`} key={team}
            onClick={() => onAction({ type: "award", team })}>
            <Mascot team={team} size={18} /><span>{name}</span><b>+{value}</b>
          </button>
        ))}
      </div>
      <div className="award-options">
        {penalty && <button className="button button-outline" onClick={() => onAction({ type: "miss", index: current.index, team: picker })}>
          {t("turn.penalize", { team: teams[picker].name, points: value })}
        </button>}
        <button className="text-button" onClick={() => onAction({ type: "skip" })}>{t("turn.none")}</button>
        <button className="text-button" aria-haspopup="dialog" onClick={onAdjust}>{t("score.adjust")}</button>
      </div>
    </fieldset>
  );
}

// Score changes are independent of clue ownership and can be made before or after a round.
function ScoreEditor({ session, onAction, onClose }) {
  const { t, language } = useLanguage();
  const dialog = useRef(null);
  const [amount, setAmount] = useState("100");
  const points = Number(amount);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  return (
    <dialog className="account-dialog score-editor" ref={dialog} aria-labelledby="score-heading" onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="account-sheet">
        <div className="account-top">
          <h2 id="score-heading">{t("score.adjust")}</h2>
          <button className="icon-button" aria-label={t("account.close")} onClick={() => dialog.current.close()}><X size={20} /></button>
        </div>
        <label className="score-amount">{t("score.amount")}
          <input type="text" inputMode="numeric" autoComplete="off" maxLength={String(maxAdjustment).length} value={amount}
            onFocus={(event) => event.target.select()} onChange={(event) => {
              if (/^[0-9]*$/.test(event.target.value)) setAmount(event.target.value);
            }} />
        </label>
        <p className="field-note">{t("score.hint")}</p>
        {session.teams.map(({ name, score }, team) => (
          <div className={`score-edit-row team-color-${team}`} key={team}>
            <Mascot team={team} size={20} />
            <div><strong>{name}</strong><output aria-live="polite">{t("play.points", { points: score.toLocaleString(language) })}</output></div>
            {[-1, 1].map((sign) => (
              <button key={sign} type="button" className={sign > 0 ? "button" : "button button-outline"} disabled={!points}
                aria-label={t(sign > 0 ? "score.add" : "score.subtract", { team: name, points: points.toLocaleString(language) })}
                onClick={() => onAction({ type: "adjust", team, points: sign * points })}>
                {sign > 0 ? <Plus size={20} weight="bold" /> : <Minus size={20} weight="bold" />}
              </button>
            ))}
          </div>
        ))}
        <div className="score-edit-footer">
          <button className="text-button" disabled={!session.adjustment} onClick={() => onAction({ type: "undo", correctionOnly: true })}>{t("play.undo")}</button>
          <button className="button" onClick={() => dialog.current.close()}>{t("account.close")}</button>
        </div>
      </div>
    </dialog>
  );
}

// A bet locked in is felt as a buzz.
export const haptics = { buzz: 30, mark: 12, wrong: [30, 60, 30], right: 18, win: [40, 60, 40, 60, 140] };

// Where an element lies on the page once it has settled: a card that is still turning over as it arrives is
// measured where it will be, not where the animation has it for the moment.
export function pageTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

// Moves the page just far enough to show everything from `first` to `last`: down to bring the end on screen, but
// never so far that the start leaves it, and up when the start is above the screen. A phone needs this; a wide
// screen that shows it all already stays where it is.
function showTogether(first, last, margin = 12) {
  const scores = document.querySelector(".scoreboard");
  const covered = scores && getComputedStyle(scores).position === "sticky" ? scores.offsetHeight : 0;
  const above = pageTop(first) - window.scrollY - covered - margin;
  const below = pageTop(last) + last.offsetHeight + 16 - window.scrollY - window.innerHeight;
  const by = below > 0 ? Math.min(below, above) : Math.min(above, 0);
  if (by) window.scrollBy({ top: by, behavior: motionOff() ? "auto" : "smooth" });
}

export function HostGame({ session, onAction, onRematch, onBack, onExit }) {
  const { language, t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const [sounds] = useState(() => createGameSounds());
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(soundMuteKey) === "true"; } catch { return false; }
  });
  const heard = useRef(session);
  const answer = useRef(null);
  const { format, game, current, completed, teams, last } = session;
  // The second tap of a double tap lands on whatever has just arrived under the finger: a tile on the board that
  // came back, or "Reveal" on the clue that opened. So what has just arrived waits a moment before it answers;
  // nobody reads a clue that fast.
  const arrived = useRef(0);
  const place = current ? current.index : "between";
  useEffect(() => { arrived.current = performance.now(); }, [place]);
  // The same holds on the clue itself. The answer brings the buttons that score it up under the finger that pressed
  // "Reveal": a second tap there marked an answer nobody judged, or went on to the next question without points.
  // So those buttons wait a moment too.
  const shifted = useRef(0);
  const stage = current ? `${place} ${current.revealed ? "answer" : "clue"} ${current.bet ? "bet" : ""}` : place;
  useEffect(() => { shifted.current = performance.now(); }, [stage]);
  const act = (action) => {
    const now = performance.now();
    if (["open", "reveal", "clue", "skip"].includes(action.type) && now - arrived.current < 400) return;
    if (["reveal", "skip", "mark", "tally", "award", "miss", "settle"].includes(action.type) &&
        now - shifted.current < 400) return;
    // Every action carries its time: a board played against the clock starts and closes its clocks by it.
    onAction({ now: Date.now(), expectedRound: current?.index ?? null, ...action });
  };
  const details = formats[format];
  const gameName = t(`format.${format}.name`);
  // The game's own words are marked with the language they were written in, so they hyphenate and wrap by its rules.
  const written = gameLanguage(game);
  const size = format === "board" ? boardSize(game) : 0;
  const tiles = itemCount(format, game);
  const final = finalIndex(format, game);
  const rounds = tiles + (final === null ? 0 : 1);
  const finished = isOver(session);
  const leaders = finished ? winners(session) : [];
  const item = current ? roundItem(format, game, current.index) : null;
  // On a Jeopardy clue the player whose turn it is answers. The tile that hides a bet is played by the player who
  // picked it, once the bet is in, and the final clue by everyone.
  const onFinal = Boolean(current) && current.index === final;
  const onBet = Boolean(current) && format === "board" && current.index === session.betTile;
  const bettor = onBet && current.bet ? teams[current.bet.team] : null;
  const turn = format === "board" && current && !onFinal && (!onBet || bettor) ? answeringTeam(session) : null;
  // A quiz and a connection game are played in order, so scoring one question brings the next at once.
  const inOrder = format !== "board";
  const points = !current ? 0 : onBet ? current.bet?.amount ?? 0 : roundPoints(format, current, game);
  const boardPlayed = completed.filter((index) => index < tiles).length === tiles;
  const picker = format === "board" && !boardPlayed ? pickingTeam(session) : null;
  // The score card that is ringed: the player who picks next on the board, and the one answering on a clue.
  const ringed = format !== "board" || onFinal ? null : current ? onBet && !bettor ? pickingTeam(session) : turn : picker;

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  // The answer brings the buttons that score it on screen with it, so a phone needs no scroll between the two.
  useEffect(() => {
    const shown = answer.current;
    if (!current?.revealed || !shown) return;
    shown.focus({ preventScroll: true });
    showTogether(shown, shown.closest(".question-panel")?.lastElementChild ?? shown);
  }, [current?.revealed]);
  // A clue opens with whose turn it is and the host's buttons on screen as well, where the screen has room for them.
  useEffect(() => {
    const panel = current && document.querySelector(".play-page > .question-panel");
    if (panel) showTogether(panel, panel, 8);
  }, [current?.index, Boolean(current?.bet)]);

  // Once every tile is played the Final round is the next thing to do, so its card comes on screen by itself:
  // it waits under the board, which is below the screen's edge on a phone and on most laptops.
  const finalWaiting = format === "board" && final !== null && boardPlayed && !current && !completed.includes(final);
  useEffect(() => {
    const teaser = finalWaiting && document.querySelector(".final-teaser");
    if (teaser) showTogether(teaser, teaser, 8);
  }, [finalWaiting]);

  // Every step of the game has a short sound. The first tap or key press lets the browser play them.
  useEffect(() => { sounds.setMuted(muted); }, [muted, sounds]);
  useEffect(() => {
    const unlock = () => sounds.unlock();
    document.addEventListener("pointerdown", unlock);
    document.addEventListener("keydown", unlock);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      sounds.dispose();
    };
  }, [sounds]);
  useEffect(() => {
    const cue = soundFor(heard.current, session);
    heard.current = session;
    if (!cue) return;
    sounds.play(cue);
    // A phone that can buzz lets the table feel a bet locked in, a miss and the win. The speaker button silences that too.
    if (!muted && haptics[cue]) {
      try { navigator.vibrate?.(haptics[cue]); } catch { /* Not every device can buzz. */ }
    }
  }, [session, sounds]);
  const [tick] = useState(() => (left) => sounds.play(left === 0 ? "timeUp" : left <= 10 ? "tick" : ""));
  // The clock to answer on a board against the clock ticks for its last three seconds only.
  const [shortTick] = useState(() => (left) => sounds.play(left === 0 ? "timeUp" : left <= 3 ? "tick" : ""));

  function toggleSound() {
    const next = !muted;
    sounds.setMuted(next);
    setMuted(next);
    try { localStorage.setItem(soundMuteKey, String(next)); } catch { /* The button still works without storage. */ }
  }

  async function toggleFullscreen() {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError(true);
    }
  }

  return (
    <div className={`standard-page play-page ${fullscreen ? "play-page--fullscreen" : ""}`} data-format={format}>
      {editing && <ScoreEditor session={session} onAction={act} onClose={() => {
        arrived.current = shifted.current = performance.now();
        setEditing(false);
      }} />}
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {/* On a phone the toolbar is a row of round buttons, so one that comes and goes never moves the question. */}
          {format === "board" && <button className="text-button toolbar-tool" aria-haspopup="dialog" title={t("score.adjust")}
            onClick={() => setEditing(true)}>
            <PlusMinus size={22} weight="bold" aria-hidden="true" /><span>{t("score.adjust")}</span>
          </button>}
          {canUndo(session) && <button className="text-button toolbar-tool" title={t("play.undo")}
            onClick={() => act({ type: "undo", correctionOnly: Boolean(session.adjustment) })}>
            <ArrowCounterClockwise size={20} aria-hidden="true" /><span>{t("play.undo")}</span>
          </button>}
          <button className="sound-toggle" aria-pressed={muted} aria-label={t("sound.mute")}
            title={t(muted ? "sound.unmute" : "sound.mute")} onClick={toggleSound}>
            {muted ? <SpeakerSlash size={20} aria-hidden="true" /> : <SpeakerHigh size={20} aria-hidden="true" />}
          </button>
          {canFullscreen && <button className="button button-outline toolbar-tool" onClick={() => void toggleFullscreen()}>
            {fullscreen ? <CornersIn size={20} aria-hidden="true" /> : <CornersOut size={20} aria-hidden="true" />}
            <span>{t(fullscreen ? "play.exitFullscreen" : "play.fullscreen")}</span>
          </button>}
        </div>
      </div>
      {fullscreenError && <p role="status" className="field-note">{t("play.fullscreenError")}</p>}
      {!finished && <>
        <Scoreboard teams={teams} picking={ringed} />
        {format === "board" && teams.length > 2 && <p className="scoreboard-swipe-hint">{t("play.swipe")}</p>}
        <RoundProgress value={completed.length} total={rounds}
          label={t("play.progress", { done: completed.length, total: rounds })} />
      </>}

      {finished ? (
        <section className="panel results">
          <Celebration />
          <Trophy size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{t("play.finalScores", { title: game.title })}</p>
          <h1 tabIndex={-1} data-page-heading>
            {leaders.length === 1 ? t("play.wins", { team: leaders[0].name }) : t("play.tie")}
          </h1>
          <p>{leaders.length === 1 ? t("play.points", { points: leaders[0].score.toLocaleString(language) }) :
            leaders.map(({ name }) => name).join(" · ")}</p>
          <Standings teams={teams} />
          <div className="action-row">
            <button className="button" onClick={onRematch}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
          </div>
        </section>
      ) : current ? (
        // A board's clue wears the colour of the category it was picked from.
        <section key={current.index} className={`panel question-panel turn-enter${format === "board" ? " jeopardy-question" : ""}${
          format === "board" && !onFinal ? ` board-color-${Math.floor(current.index / size)}` : ""}`}>
          <div className="question-top">
            <p className="page-context" lang={format === "board" && !onFinal ? written : undefined}>
              {onFinal ? t("final.context", { category: item.category })
                : format === "board" ? game.categories[Math.floor(current.index / size)].name
                : t(format === "quiz" ? "play.questionOf" : "common.roundOf", { number: current.index + 1, total: details.count })}
            </p>
            {!onFinal && <span className="point-count">
              {onBet && !bettor ? t("bet.name") : t("play.pointCount", { points: points.toLocaleString(language) })}
            </span>}
          </div>
          {onBet && !bettor ? (
            <>
              <span className="bet-seal" aria-hidden="true"><Coins size={34} weight="light" /></span>
              <h1 tabIndex={-1} data-page-heading>{t("bet.heading")}</h1>
              <p className="bet-intro">{t("bet.intro")}</p>
              <BetSetup session={session} onAction={act} />
              <div className="action-row">
                <button className="text-button" onClick={() => act({ type: "skip" })}>{t("play.skip")}</button>
              </div>
            </>
          ) : (
            <>
              <h1 tabIndex={-1} data-page-heading lang={format === "connection" ? undefined : written}>
                {format === "connection" ? t("play.connectionQuestion") : item.question}
              </h1>
              {format === "quiz" && <ol className="quiz-choices" type="A" lang={written}>
                {item.options.map((option, index) => (
                  <li key={index} style={{ "--order": index }}
                    className={!current.revealed ? "" : index === item.correct ? "correct-choice" : "other-choice"}>
                    <span>{String.fromCharCode(65 + index)}</span>{option}
                    {current.revealed && index === item.correct && <CheckCircle size={26} weight="fill" className="choice-mark" aria-hidden="true" />}
                  </li>
                ))}
              </ol>}
              {format === "connection" && <ol className="clue-list" aria-live="polite" lang={written}>
                {item.clues.slice(0, current.clues).map((clue, index) => <li key={index}>{clue}</li>)}
                {/* The clues still to come hold their places, so the row does not jump when one is turned over. */}
                {!current.revealed && item.clues.slice(current.clues).map((_, index) => (
                  <li key={`waiting-${index}`} className="clue-waiting" aria-hidden="true">{current.clues + index + 1}</li>
                ))}
              </ol>}
              {turn !== null && !current.revealed && (bettor
                ? <TurnCallout team={turn} name={bettor.name} title={t("bet.locked", { team: bettor.name, points: points.toLocaleString(language) })}
                  hint={t("bet.lockedHint")} />
                : <TurnCallout team={turn} name={teams[turn].name} title={t("turn.answer", { team: teams[turn].name })}
                  hint={t("turn.hint")} clock={current.clock} onSecond={shortTick} />)}
              {/* A quiz or a connection game: everyone answers, and the line says what a guess leads to. A first-timer
                  met one clue and three buttons with nothing to say which to press; the line used to come only with
                  the clock. Against the clock every new clue has its own time. */}
              {format !== "board" && !current.revealed &&
                <TurnCallout key={`${current.index}-${current.clues}`}
                  title={t(format === "quiz" ? "turn.everyone" : "turn.guess")}
                  hint={t(format === "quiz" ? "turn.everyoneHint" : current.clues < 3 ? "turn.guessHint" : "turn.guessHint.last")}
                  timeUpHint={format === "connection" && current.clues < 3 ? t("turn.timeUpClue") : undefined}
                  clock={current.clock} onSecond={shortTick} />}
              {onFinal && !current.revealed && <Countdown startedAt={current.startedAt} onSecond={tick} />}
              {current.revealed ? (
                <>
                  <p className="revealed-answer" tabIndex={-1} ref={answer} lang={written}>
                    <span lang={language}>{t(format === "connection" ? "play.connection" : "play.answer")}</span>
                    {format === "quiz" ? item.options[item.correct] : item.answer}
                  </p>
                  {onFinal ? <FinalScoring session={session} onAction={act} />
                    : inOrder ? <RightTeams session={session} onAction={act} />
                    : !bettor ? <AwardTile session={session} points={points} onAction={act} onAdjust={() => setEditing(true)} /> : (
                    <fieldset className={`score-actions turn-result team-color-${turn}`}>
                      <legend><Mascot team={turn} size={18} />{t("turn.result", { team: teams[turn].name })}</legend>
                      <div className="action-row">
                        <button className="button" onClick={() => act({ type: "award", team: turn })}>
                          {t("turn.right", { points: points.toLocaleString(language) })}
                        </button>
                        <button className="button button-outline" onClick={() => act({ type: "miss", index: current.index, team: turn })}>
                          {t("turn.wrongPenalty", { points: points.toLocaleString(language) })}
                        </button>
                      </div>
                    </fieldset>
                  )}
                </>
              ) : (
                <div className={`action-row${format === "board" ? " jeopardy-host-actions" : ""}`}>
                  <button className="button" onClick={() => act({ type: "reveal" })}>{t("play.reveal")}</button>
                  {format === "connection" && current.clues < 3 &&
                    <button className="button button-outline" onClick={() => act({ type: "clue" })}>{t("play.nextClue")}</button>}
                  {bettor && <button className="text-button"
                    onClick={() => act({ type: "bet", index: current.index, team: null })}>{t("bet.change")}</button>}
                  <button className="text-button" onClick={() => act({ type: "skip", next: inOrder })}>
                    {t(onFinal ? "play.backToBoard" : format === "connection" ? "play.skipRound" : "play.skip")}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="round-stage">
          <p className="page-context">
            {gameName}
            {/* A game saved while a team could hold several players kept their number, and still says it. */}
            {` · ${t("common.playerCount", { count: session.playerCount ?? teams.length })}`}
          </p>
          <div className="stage-head">
            {/* On a laptop a long title is written smaller, so it keeps to one line and the board keeps its room. */}
            <h1 tabIndex={-1} data-page-heading lang={written}
              style={{ "--letters": [...game.title].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2 : 1), 0) }}>{game.title}</h1>
            {picker !== null && <p key={`${picker}-${completed.length}`} className={`picker-line team-color-${picker}`} role="status">
              <Mascot team={picker} size={22} />
              <span>{t(completed.length ? "play.picks" : "play.picksFirst", { team: teams[picker].name })}</span>
            </p>}
          </div>
          {format === "board" ? (
            <div className="play-board" role="group" aria-label={gameName} data-size={size} style={{ "--board-size": size }}
              // A board nobody has played on yet is dealt out tile by tile.
              data-fresh={(completed.length === 0 && !last) || undefined}>
              {game.categories.map(({ name }, column) => {
                const Suit = suits[column % suits.length];
                return (
                  <div className={`board-column board-color-${column}`} key={name} style={{ "--column": column }}>
                    <h2 lang={written}><Suit size={15} weight="fill" className="column-suit" aria-hidden="true" /><span>{name}</span></h2>
                    {boardPoints.slice(0, size).map((value, row) => {
                      const index = column * size + row;
                      const used = completed.includes(index);
                      // A played tile shows the animal of the team that took it, when the game kept that.
                      const owner = used ? tileClaim(session, index) : undefined;
                      const taken = Number.isInteger(owner);
                      return <button key={value} disabled={used} className={taken ? `team-color-${owner}` : undefined}
                        style={{ "--row": row, "--tilt": `${tilt(index)}deg` }} data-taken={taken || undefined}
                        data-just={(used && last?.round?.index === index) || undefined}
                        aria-label={taken ? t("play.tileTaken", { category: name, points: value, team: teams[owner].name })
                          : t(used ? "play.tilePlayed" : "play.tile", { category: name, points: value })}
                        onClick={() => act({ type: "open", index })}>
                        {!used && <Suit weight="fill" className="tile-suit" aria-hidden="true" />}
                        {taken ? <><Mascot team={owner} size={26} /><small>{value}</small></> : used ? "—" : <span>{value}</span>}
                      </button>;
                    })}
                  </div>
                );
              })}
              {final !== null && <div className="final-teaser" data-ready={boardPlayed || undefined}>
                <Star size={30} weight="fill" className="final-star" aria-hidden="true" />
                <p><strong>{t("final.name")}</strong><span>{game.final.category}</span></p>
                <p className="field-note">{t("final.hint")}</p>
                <button className={boardPlayed ? "button" : "button button-outline"}
                  onClick={() => act({ type: "open", index: final, now: Date.now() })}>
                  {t(boardPlayed ? "final.play" : "final.playEarly")}
                </button>
              </div>}
            </div>
          ) : (
            <div className="panel between-rounds">
              <p>{t(`format.${format}.rules`)}</p>
              <button className="button" onClick={() => act({ type: "open", index: completed.length })}>
                {t(`kind.${details.label}.${completed.length ? "next" : "first"}`)}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
