import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise, ArrowRight, CheckCircle, CornersIn, CornersOut, Crown, ListNumbers, SpeakerHigh, SpeakerSlash, Trophy, X,
} from "@phosphor-icons/react";
import { BackButton } from "./Controls.jsx";
import { Celebration, Mascot, RoundProgress } from "./GameFeedback.jsx";
import { Scoreboard, canFullscreen, haptics, pageTop } from "./HostGame.jsx";
import { useLanguage } from "./Language.jsx";
import { winners } from "./game.mjs";
import { createGameSounds, soundMuteKey } from "./game-sounds.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import {
  canUndoTopTen, heldPlace, lastBeat, listSize, placePoints, revealBeat, topTenSoundFor, topTenState,
} from "./top10.mjs";

// A tap that lands within this long of the screen changing under it does nothing, so a double tap on "Reveal #10"
// never goes on to the next question.
const settleTime = 400;

// Moves the page just far enough for everything from `first` to `last` to stand clear of the docked buttons: down
// to bring the end into sight, but never so far that the start leaves the screen, and up when the start is above
// it. A phone needs this, where the ten places are one long column; a screen that shows it all stays where it is.
function keepInSight(first, last, dock) {
  if (!first || !last) return;
  const scores = document.querySelector(".scoreboard");
  const covered = scores && getComputedStyle(scores).position === "sticky" ? scores.offsetHeight : 0;
  // On a phone lying sideways the dock is no box of its own: only the players to pick from cover the foot.
  const foot = dock?.offsetHeight || dock?.querySelector(".topten-award")?.offsetHeight || 0;
  const floor = window.innerHeight - foot - 8;
  const above = pageTop(first) - window.scrollY - covered - 8;
  const below = pageTop(last) + last.offsetHeight - window.scrollY - floor;
  const by = below > 0 ? Math.min(below, above) : Math.min(above, 0);
  if (Math.abs(by) >= 1) window.scrollBy({ top: by, behavior: motionOff() ? "auto" : "smooth" });
}

// The end of the game: every team in order with a bar, and what it earned round by round.
function Leaderboard({ teams, earned }) {
  const { language, t } = useLanguage();
  const ranked = teams.map((team, index) => ({ ...team, index })).sort((a, b) => b.score - a.score);
  const best = ranked[0].score;
  return (
    <ol className="standings topten-standings" aria-label={t("play.scores")}>
      {ranked.map(({ name, score, index }, place) => (
        <li key={name} className={`team-color-${index}`} style={{ "--order": place, "--share": best > 0 ? score / best : 0 }}>
          <span className="standing-name">
            <Mascot team={index} size={20} />
            {best > 0 && score === best && <Crown size={18} weight="fill" aria-hidden="true" />}{name}
          </span>
          <span className="standing-bar" aria-hidden="true"><i /></span>
          <strong>{score.toLocaleString(language)} <span>{t("play.pts")}</span></strong>
          {/* Round by round, so a table can see where the game was won. */}
          <small className="standing-rounds" aria-label={t("top10.perRound")}>
            {earned.map((round) => round[index]).join(" + ")}
          </small>
        </li>
      ))}
    </ol>
  );
}

export function TopTenGame({ session, onAction, onReplay, onExit }) {
  const { language, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const [sounds] = useState(() => createGameSounds());
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(soundMuteKey) === "true"; } catch { return false; }
  });
  const heard = useRef(session);
  const { game, teams } = session;
  const { rounds, round, over, shown, item, picks, holders, full, earned } = topTenState(session);
  const written = gameLanguage(game);
  // The place the host is giving out: its tray of teams stands over the game's main button.
  const [selected, setSelected] = useState(null);
  const tray = useRef(null);
  const list = useRef(null);
  const dock = useRef(null);
  const heading = useRef(null);
  // Where the round stands: asking, the list revealing itself, its breath before tenth place, or all ten showing.
  const stage = over ? "over" : shown === 0 ? "ask" : shown < heldPlace ? "run" : shown < listSize ? "hold" : "full";
  const settled = useRef(0);
  useEffect(() => { settled.current = performance.now(); }, [round, stage]);
  const act = (action) => {
    if (performance.now() - settled.current < settleTime) return;
    onAction({ round: session.round, ...action });
  };
  useEffect(() => { setSelected(null); }, [round, over]);

  // One press shows the whole list, place by place and a beat apart, with a longer breath before tenth place.
  // With motion reduced the places are simply there.
  useEffect(() => {
    if (stage !== "run" && stage !== "hold") return undefined;
    if (motionOff()) {
      onAction({ type: "reveal", round, to: listSize });
      return undefined;
    }
    const timer = setTimeout(() => onAction({ type: "reveal", round, to: shown + 1 }), stage === "hold" ? lastBeat : revealBeat);
    return () => clearTimeout(timer);
  }, [stage, round, shown]);
  // On a phone the list is longer than the screen: when it starts, the question goes to the top so that as many
  // places as fit are in sight, and after that the page follows the place that comes next.
  const began = useRef(shown);
  useEffect(() => {
    const places = list.current?.children;
    if (!places || shown === 0 || shown === began.current) { began.current = shown; return; }
    const first = began.current === 0;
    began.current = shown;
    if (first) keepInSight(heading.current, places[listSize - 1], dock.current);
    else keepInSight(places[Math.min(shown, listSize - 1)], places[Math.min(shown, listSize - 1)], dock.current);
  }, [shown]);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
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
    const cue = topTenSoundFor(heard.current, session);
    heard.current = session;
    if (!cue) return;
    sounds.play(cue);
    if (!muted && haptics[cue]) {
      try { navigator.vibrate?.(haptics[cue]); } catch { /* Not every device can buzz. */ }
    }
  }, [session, sounds]);
  // The players to pick from stand over the docked button, which makes the dock taller: the place they are
  // picked for is moved clear of it.
  useEffect(() => {
    if (selected === null) return;
    const place = list.current?.children[selected - 1];
    // Where the players to pick from lie over the foot of the page, the page gains their height, so the last row
    // of places can still be brought clear of them.
    tray.current?.closest(".topten-page")?.style.setProperty("--tray", `${tray.current.offsetHeight}px`);
    keepInSight(place, place, dock.current);
  }, [selected]);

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

  function reveal() {
    setSelected(null);
    // The first press starts the list, a press while it runs skips to the breath before tenth place, and a press
    // there brings tenth place at once.
    act({ type: "reveal", to: stage === "ask" ? (motionOff() ? listSize : 1) : stage === "run" ? heldPlace : listSize });
  }

  const leaders = over ? winners(session) : [];
  const best = leaders[0]?.score ?? 0;
  const last = round + 1 === rounds;
  const hint = stage === "ask" ? "top10.hint.ask" : stage === "run" ? "top10.hint.run" : stage === "hold" ? "top10.hint.hold" : "top10.hint.full";
  const selectedName = selected === null ? "" : item.answers[selected - 1];

  return (
    <div className={`standard-page play-page topten-page ${fullscreen ? "play-page--fullscreen" : ""}`} data-format="top10"
      data-stage={stage} data-teams={teams.length} data-award={selected !== null || undefined}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        <div>
          {canUndoTopTen(session) && <button className="text-button toolbar-tool" title={t("top10.undo")}
            onClick={() => { setSelected(null); onAction({ type: "undo" }); }}>
            <ArrowCounterClockwise size={20} aria-hidden="true" /><span>{t("top10.undo")}</span>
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
      {!over && <Scoreboard teams={teams} />}

      {over ? (
        <section className="panel results topten-results">
          {best > 0 && <Celebration />}
          <Trophy size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context" lang={written}>{t("play.finalScores", { title: game.title })}</p>
          <h1 tabIndex={-1} data-page-heading>
            {best === 0 ? t("top10.noPoints") : leaders.length === 1 ? t("play.wins", { team: leaders[0].name }) : t("play.tie")}
          </h1>
          <p>{best === 0 ? t("top10.noPointsHint") : leaders.length === 1 ? t("play.points", { points: best.toLocaleString(language) })
            : leaders.map(({ name }) => name).join(" · ")}</p>
          <Leaderboard teams={teams} earned={earned} />
          <div className="action-row">
            <button className="button" onClick={onReplay}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
            {/* A score that was tapped wrong can still be put right: the last round is as it was left. */}
            <button className="text-button" onClick={() => act({ type: "back" })}>{t("top10.backToLast")}</button>
          </div>
        </section>
      ) : (
        <section key={round} className="panel question-panel topten-round turn-enter">
          <div className="question-top">
            <p className="page-context">{t("common.roundOf", { number: round + 1, total: rounds })}</p>
            <RoundProgress value={round + (full ? 1 : 0)} total={rounds} label={t("play.progress", { done: round + (full ? 1 : 0), total: rounds })} />
          </div>
          <h1 tabIndex={-1} data-page-heading lang={written} ref={heading}
            style={{ "--letters": [...item.question].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2 : 1), 0) }}>{item.question}</h1>
          <p className="topten-hint" role="status" key={stage}>
            <ListNumbers size={22} weight="bold" aria-hidden="true" /><span>{t(hint)}</span>
          </p>
          <ol className="topten-list" lang={written} ref={list}>
            {item.answers.map((answer, index) => {
              const place = index + 1;
              const open = place <= shown;
              const held = holders[index];
              const label = !open ? t("top10.place.hidden", { place })
                : held.length ? t("top10.place.held", { place, answer, teams: held.map((team) => teams[team].name).join(", ") })
                : t("top10.place.open", { place, answer });
              return (
                <li key={place} style={{ "--place": index }}>
                  <button type="button" className={`topten-place${held.length === 1 ? ` team-color-${held[0]}` : ""}`}
                    data-open={open || undefined} data-held={held.length ? (held.length === 1 ? "one" : "many") : undefined}
                    data-last={place === listSize || undefined} aria-pressed={open ? selected === place : undefined}
                    aria-disabled={!open || undefined} aria-label={label}
                    onClick={() => { if (open) setSelected(place); }}>
                    <span className="place-number" aria-hidden="true">{place}</span>
                    {/* The answer is re-made when its place is shown, so it turns over as it arrives. */}
                    <span className="place-answer" key={open ? "open" : "hidden"} aria-hidden="true">
                      {open ? answer : <i className="place-dots">• • •</i>}
                    </span>
                    {held.length > 0 && <span className="place-holders" aria-hidden="true">
                      {held.map((team) => <Mascot key={team} team={team} size={20} />)}
                      <b>+{placePoints(place)}</b>
                    </span>}
                  </button>
                </li>
              );
            })}
          </ol>
          {/* The places just outside the ten, and where the ranking comes from: told once the whole list is showing. */}
          {full && (item.outside?.length > 0 || item.source) && <div className="topten-after">
            {item.outside?.length > 0 && <p className="topten-outside" lang={written}>
              <strong>{t("top10.outside")}</strong>
              {item.outside.map((entry, index) => <span key={entry}><b>{listSize + index + 1}</b> {entry}</span>)}
            </p>}
            {item.source && <p className="topten-source" lang={written}>{t("top10.source", { source: item.source })}</p>}
          </div>}
          <div className="topten-dock" ref={dock}>
            {selected !== null && <div className="topten-award" ref={tray} role="group" aria-label={t("top10.award.who", { answer: selectedName })}>
              <p className="award-title">
                <span className="place-number" aria-hidden="true">{selected}</span>
                <span lang={written}>{t("top10.award.who", { answer: selectedName })}</span>
                <b>{t("play.pointCount", { points: placePoints(selected) })}</b>
              </p>
              <button type="button" className="icon-button award-close" aria-label={t("top10.award.close")} title={t("top10.award.close")}
                onClick={() => setSelected(null)}><X size={18} weight="bold" aria-hidden="true" /></button>
              <div className="award-teams">
                {teams.map(({ name }, team) => {
                  const mine = picks[team] === selected;
                  const other = picks[team] !== null && !mine ? picks[team] : null;
                  return (
                    <button key={name} type="button" className={`team-tick team-color-${team}`} aria-pressed={mine}
                      aria-label={other ? t("top10.award.move", { team: name, place: other }) : undefined}
                      onClick={() => onAction({ type: "pick", round: session.round, team, place: selected })}>
                      <Mascot team={team} size={18} />
                      {/* A team that already has a place this round is moved, never counted twice. */}
                      <span>{name}{other && <small className="award-other" aria-hidden="true">{t("top10.award.has", { place: other })}</small>}</span>
                      <CheckCircle size={26} weight="fill" className="tick-mark" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>}
            <div className="topten-actions">
              <BackButton label={t("top10.previous")} onClick={() => { setSelected(null); act({ type: "back" }); }} disabled={round === 0} />
              {full ? (
                <button className="button topten-go" onClick={() => { setSelected(null); act({ type: "next" }); }}>
                  {t(last ? "play.toResults" : "top10.next")}
                </button>
              ) : (
                <button className={`button topten-go${stage === "hold" ? " button-gold" : ""}`} onClick={reveal}>
                  {t(stage === "ask" ? "top10.reveal" : stage === "run" ? "top10.revealRest" : "top10.revealLast")}
                  {stage === "hold" && <ArrowRight size={20} weight="bold" aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
