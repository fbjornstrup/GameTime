import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwise, CheckCircle, CornersIn, CornersOut, Crown, ListNumbers, SpeakerHigh, SpeakerSlash, Trophy, X,
} from "@phosphor-icons/react";
import { BackButton } from "./Controls.jsx";
import { Celebration, Mascot, RoundProgress } from "./GameFeedback.jsx";
import { Scoreboard, canFullscreen, haptics, pageTop } from "./HostGame.jsx";
import { useLanguage } from "./Language.jsx";
import { winners } from "./game.mjs";
import { createGameSounds, soundMuteKey } from "./game-sounds.mjs";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { canUndoTopTen, listSize, offList, placePoints, topTenSoundFor, topTenState } from "./top10.mjs";

// A tap that lands within this long of the screen changing under it does nothing, so a double tap on "Reveal all"
// never goes on to the next question, and a double tap on a place never gives it to the next player as well.
const settleTime = 400;

// Moves the page just far enough for everything from `first` to `last` to stand clear of the docked buttons: down
// to bring the end into sight, but never so far that the start leaves the screen, and up when the start is above
// it. A phone needs this, where the ten places are one long column; a screen that shows it all stays where it is.
function keepInSight(first, last, dock) {
  if (!first || !last) return;
  const scores = document.querySelector(".scoreboard");
  const covered = scores && getComputedStyle(scores).position === "sticky" ? scores.offsetHeight : 0;
  // On a phone lying sideways the dock is no box of its own, and nothing covers the foot of the screen.
  const foot = dock?.offsetHeight || 0;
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
          <small className="standing-rounds" aria-label={t("top10.perQuestion")}>
            {earned.map((round) => round[index]).join(" + ")}
          </small>
        </li>
      ))}
    </ol>
  );
}

export function TopTenGame({ session, onAction, onReplay, onBack, onExit }) {
  const { language, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const [sounds] = useState(() => createGameSounds());
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(soundMuteKey) === "true"; } catch { return false; }
  });
  const heard = useRef(session);
  const { game, teams } = session;
  const { rounds, round, over, shown, item, picks, holders, full, waiting, earned } = topTenState(session);
  const written = gameLanguage(game);
  const list = useRef(null);
  const dock = useRef(null);
  const heading = useRef(null);
  // Where the round stands: the question is being asked, or the list is out and the answers are given in.
  const stage = over ? "over" : full ? "full" : "ask";
  const settled = useRef(0);
  useEffect(() => { settled.current = performance.now(); }, [round, stage]);
  const act = (action) => {
    if (performance.now() - settled.current < settleTime) return;
    onAction({ round: session.round, ...action });
  };
  // Whose answer the host is giving in. The game asks about the players in the order they were entered, one at a
  // time; a tap on a player's chip asks about that one instead, which is how an answer is put right. A choice
  // belongs to the round it was made on.
  const [chosen, setChosen] = useState(null);
  const current = stage !== "full" ? null : chosen?.round === round ? chosen.team : waiting[0] ?? null;
  // A tap on the list when nobody is being asked about points at the players, where a correction starts.
  const [nudged, setNudged] = useState(0);
  const tapped = useRef(0);

  // The answer of the player the game is asking about: a place on the list, or `offList`.
  function give(place) {
    // The line that asks comes up where "Reveal all" was: the second tap of a double tap there is nobody's answer.
    if (performance.now() - settled.current < settleTime) return;
    if (current === null) { setNudged((count) => count + 1); return; }
    // Two taps in a moment are one tap: the second would be the next player's answer, and it need not even land
    // on the same place, since the line that asks can change its height between the two.
    const now = performance.now();
    if (now - tapped.current < settleTime) return;
    tapped.current = now;
    const back = picks[current] === place;
    onAction({ type: "pick", round: session.round, team: current, place });
    // An answer taken back leaves that player the one being asked about; any other goes on to whoever is next.
    setChosen(back ? { round, team: current } : null);
  }

  // On a phone the list is longer than the screen: when it comes out, the question goes to the top so that as many
  // places as fit are in sight.
  const began = useRef(shown);
  useEffect(() => {
    const places = list.current?.children;
    const out = shown === listSize && began.current !== listSize;
    began.current = shown;
    if (places && out) keepInSight(heading.current, places[listSize - 1], dock.current);
  }, [shown]);
  // A player picked for a correction has their place brought into sight.
  useEffect(() => {
    if (!chosen || chosen.round !== round || !(picks[chosen.team] > offList)) return;
    const place = list.current?.children[picks[chosen.team] - 1];
    keepInSight(place, place, dock.current);
  }, [chosen]);
  // On a phone the players' chips are one row that scrolls sideways when they are many: the chip of the player
  // being asked about is kept in the middle of it.
  const chips = useRef(null);
  useEffect(() => {
    const row = chips.current;
    const chip = current === null ? null : row?.children[current];
    if (!chip || row.scrollWidth <= row.clientWidth + 1) return;
    const left = chip.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    row.scrollTo({ left: left - (row.clientWidth - chip.offsetWidth) / 2, behavior: motionOff() ? "auto" : "smooth" });
  }, [current, stage]);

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

  const leaders = over ? winners(session) : [];
  const best = leaders[0]?.score ?? 0;
  const last = round + 1 === rounds;
  const onward = t(last ? "play.toResults" : "top10.next");
  // Whether any answer on this question was on the list.
  const scored = picks.some((place) => place > offList);
  // What the game asks the host: about one player, or nothing more once every player has an answer.
  const asking = current === null ? t("top10.award.done") : t("top10.award.ask", { team: teams[current].name });

  return (
    <div className={`standard-page play-page topten-page ${fullscreen ? "play-page--fullscreen" : ""}`} data-format="top10"
      data-stage={stage} data-teams={teams.length}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        <div>
          {canUndoTopTen(session) && <button className="text-button toolbar-tool" title={t("top10.undo")}
            onClick={() => { setChosen(null); onAction({ type: "undo" }); }}>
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
            <p className="page-context">{t("play.questionOf", { number: round + 1, total: rounds })}</p>
            <RoundProgress value={round + (full ? 1 : 0)} total={rounds} label={t("play.progress", { done: round + (full ? 1 : 0), total: rounds })} />
          </div>
          <h1 tabIndex={-1} data-page-heading lang={written} ref={heading}
            style={{ "--letters": [...item.question].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2 : 1), 0) }}>{item.question}</h1>
          <p className="topten-hint" key={stage}>
            <ListNumbers size={22} weight="bold" aria-hidden="true" /><span>{t(`top10.hint.${stage}`)}</span>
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
                  {/* Once the list is out a place is the answer of whoever the game is asking about. */}
                  <button type="button" className={`topten-place${held.length === 1 ? ` team-color-${held[0]}` : ""}`}
                    data-open={open || undefined} data-held={held.length ? (held.length === 1 ? "one" : "many") : undefined}
                    data-last={place === listSize || undefined} data-live={current !== null || undefined}
                    aria-pressed={current !== null ? picks[current] === place : undefined}
                    aria-disabled={current === null || undefined} aria-label={label}
                    onClick={() => { if (full) give(place); }}>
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
            {/* Giving the answers in: the game asks about one player at a time, and the host taps that player's
                answer in the list, or "Not on the list". Every player has a chip that shows what they got. */}
            {full && <div className={`topten-award${current === null ? "" : ` team-color-${current}`}`} role="group" aria-label={asking}
              data-done={current === null || undefined}>
              <p className="award-title" role="status" key={nudged} data-nudged={nudged > 0 || undefined}
                style={{ "--letters": [...asking].reduce((sum, letter) => sum + (letter.codePointAt(0) > 0x2e7f ? 2 : 1), 0) }}>
                {current === null ? <CheckCircle size={26} weight="fill" aria-hidden="true" /> : <Mascot key={current} team={current} size={22} />}
                <span><b>{asking}</b><small>{t(current === null ? "top10.award.change" : "top10.award.how")}</small></span>
              </p>
              <div className="award-row">
                <div className="award-teams" ref={chips}>
                  {teams.map(({ name }, team) => {
                    const place = picks[team];
                    const state = place === null ? "waiting" : place === offList ? "missed" : "placed";
                    return (
                      <button key={name} type="button" className={`award-chip team-color-${team}`} data-state={state}
                        aria-pressed={current === team} aria-label={t(`top10.award.${state}`, { team: name, place })} title={name}
                        onClick={() => setChosen(chosen?.round === round && chosen.team === team ? null : { round, team })}>
                        <Mascot team={team} size={18} />
                        <span className="chip-name">{name}</span>
                        <b className="chip-mark" key={state} aria-hidden="true">
                          {state === "placed" ? `+${placePoints(place)}` : state === "missed" ? <X size={13} weight="bold" /> : null}
                        </b>
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="button button-outline award-miss" disabled={current === null}
                  aria-pressed={current !== null && picks[current] === offList} onClick={() => give(offList)}>
                  <X size={17} weight="bold" aria-hidden="true" />{t("top10.award.miss")}
                </button>
              </div>
            </div>}
            <div className="topten-actions">
              <BackButton label={t("top10.previous")} onClick={() => { setChosen(null); act({ type: "back" }); }} disabled={round === 0} />
              {full ? (
                // While players are still waiting for their answer the button stands back; with nobody on the list
                // it says that no points are given, so a question is never closed unscored by mistake.
                <button className={`button topten-go${waiting.length ? " button-outline" : ""}`} key={waiting.length ? "waiting" : "ready"}
                  data-long={!scored || undefined} onClick={() => { setChosen(null); act({ type: "next" }); }}>
                  {scored ? onward : t("play.nobody", { next: onward })}
                </button>
              ) : (
                <button className="button topten-go" onClick={() => act({ type: "reveal" })}>{t("top10.reveal")}</button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
