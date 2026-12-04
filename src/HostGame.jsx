import { useEffect, useRef, useState } from "react";
import { Lightning, Trophy } from "@phosphor-icons/react";
import { RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { boardPoints, formats, formatItems, roundPoints, winners } from "./game.mjs";

function Scoreboard({ teams }) {
  const { language, t } = useLanguage();
  return (
    <ul className="scoreboard" aria-label={t("play.scores")} aria-live="polite">
      {teams.map(({ name, score }, index) => (
        <li key={name} className={`team-score team-color-${index}`}>
          <span>{name}</span><strong key={score} className={score ? "score-change" : undefined}>
            {score.toLocaleString(language)} <span>{t("play.pts")}</span>
          </strong>
        </li>
      ))}
    </ul>
  );
}

function TeamBuzzers({ current, teams, onAction }) {
  const { t } = useLanguage();
  const { index, buzzedTeam, missedTeams = [] } = current;
  const winner = teams[buzzedTeam];
  const exhausted = missedTeams.length === teams.length;

  useEffect(() => {
    function buzzKey(event) {
      if (event.repeat || event.isComposing || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          event.target.closest("input, textarea, select, button, [contenteditable='true']")) return;
      const team = Number(event.key) - 1;
      if (!/^[1-6]$/.test(event.key) || team >= teams.length) return;
      event.preventDefault();
      onAction({ type: "buzz", index, team });
    }
    document.addEventListener("keydown", buzzKey);
    return () => document.removeEventListener("keydown", buzzKey);
  }, [index, teams.length, onAction]);

  return (
    <section className="team-buzzers" aria-label={t("buzzer.label")}>
      <div className={`buzzer-callout${winner ? " has-winner" : ""}`} role="status" aria-atomic="true">
        <Lightning size={26} weight={winner ? "fill" : "regular"} aria-hidden="true" />
        <p><strong>{winner ? t("buzzer.first", { team: winner.name }) : t(exhausted ? "buzzer.exhausted" : "buzzer.open")}</strong>
          <span>{t(winner ? "buzzer.firstHint" : exhausted ? "buzzer.exhaustedHint" : "buzzer.openHint")}</span></p>
      </div>
      <div className="buzzer-grid" style={{ "--buzzer-columns": Math.min(3, teams.length) }}>
        {teams.map(({ name }, team) => {
          const first = team === buzzedTeam;
          const missed = missedTeams.includes(team);
          const buzz = () => onAction({ type: "buzz", index, team });
          return <button key={team} className="buzzer-button" data-winner={first || undefined}
            disabled={Boolean(winner) || missed} aria-label={t("buzzer.buzzFor", { team: name })}
            aria-keyshortcuts={String(team + 1)}
            onPointerDown={(event) => { if (event.button === 0) buzz(); }} onClick={buzz}>
            <span className="buzzer-key" aria-hidden="true">
              {first ? <Lightning size={23} weight="fill" /> : team + 1}
            </span>
            <span className="buzzer-copy"><strong>{name}</strong>
              <span>{t(`buzzer.state.${first ? "first" : missed ? "tried" : winner ? "locked" : "ready"}`)}</span></span>
          </button>;
        })}
      </div>
      <div className="buzzer-host-controls">
        {winner && <button className="button button-outline" onClick={() => onAction({ type: "miss", index, team: buzzedTeam })}>
          {t("buzzer.wrong")}
        </button>}
        {(winner || missedTeams.length > 0) && <button className="text-button" onClick={() => onAction({ type: "reset-buzzers", index })}>
          {t("buzzer.reset")}
        </button>}
        <span className="buzzer-key-hint">{t("buzzer.keys", { count: teams.length })}</span>
      </div>
    </section>
  );
}

export function HostGame({ session, onAction, onRematch, onExit }) {
  const { language, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const answer = useRef(null);
  const { format, game, current, completed, teams, last } = session;
  const details = formats[format];
  const gameName = t(`format.${format}.name`);
  const finished = completed.length === details.count;
  const leaders = finished ? winners(session) : [];
  const item = current ? formatItems(format, game)[current.index] : null;
  const points = current ? roundPoints(format, current) : 0;
  const scoringTeams = teams.map((team, index) => ({ ...team, index })).filter(({ index }) =>
    format !== "board" || !current || !Object.hasOwn(current, "buzzedTeam") || index === current.buzzedTeam);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  useEffect(() => {
    if (current?.revealed) answer.current?.focus();
  }, [current?.revealed]);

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
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        <div>
          {!current && last && <button className="text-button" onClick={() => onAction({ type: "undo" })}>{t("play.undo")}</button>}
          <button className="button button-outline" onClick={() => void toggleFullscreen()}>
            {t(fullscreen ? "play.exitFullscreen" : "play.fullscreen")}
          </button>
        </div>
      </div>
      {fullscreenError && <p role="status" className="field-note">{t("play.fullscreenError")}</p>}
      <Scoreboard teams={teams} />
      {format === "board" && teams.length > 2 && <p className="scoreboard-swipe-hint">{t("play.swipe")}</p>}
      <RoundProgress value={completed.length} total={details.count}
        label={t("play.progress", { done: completed.length, total: details.count })} />

      {finished ? (
        <section className="panel results">
          <Trophy size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{t("play.finalScores", { title: game.title })}</p>
          <h1 tabIndex={-1} data-page-heading>
            {leaders.length === 1 ? t("play.wins", { team: leaders[0].name }) : t("play.tie")}
          </h1>
          <p>{leaders.length === 1 ? t("play.points", { points: leaders[0].score.toLocaleString(language) }) :
            leaders.map(({ name }) => name).join(" · ")}</p>
          <div className="action-row">
            <button className="button" onClick={onRematch}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
          </div>
        </section>
      ) : current ? (
        <section key={current.index} className={`panel question-panel turn-enter${format === "board" ? " jeopardy-question" : ""}`}>
          <div className="question-top">
            <p className="page-context">
              {format === "board" ? game.categories[Math.floor(current.index / 4)].name :
                t(format === "quiz" ? "play.questionOf" : "common.roundOf", { number: current.index + 1, total: details.count })}
            </p>
            <span className="point-count">{t("play.pointCount", { points })}</span>
          </div>
          <h1 tabIndex={-1} data-page-heading>{format === "connection" ? t("play.connectionQuestion") : item.question}</h1>
          {format === "quiz" && <ol className="quiz-choices" type="A">
            {item.options.map((option, index) => (
              <li key={index} className={current.revealed && index === item.correct ? "correct-choice" : ""}>
                <span>{String.fromCharCode(65 + index)}</span>{option}
              </li>
            ))}
          </ol>}
          {format === "connection" && <ol className="clue-list" aria-live="polite">
            {item.clues.slice(0, current.clues).map((clue, index) => <li key={index}>{clue}</li>)}
          </ol>}
          {format === "board" && !current.revealed && <TeamBuzzers current={current} teams={teams} onAction={onAction} />}
          {current.revealed ? (
            <>
              <p className="revealed-answer" tabIndex={-1} ref={answer}>
                <span>{t(format === "connection" ? "play.connection" : "play.answer")}</span>
                {format === "quiz" ? item.options[item.correct] : item.answer}
              </p>
              <fieldset className="score-actions">
                <legend>{scoringTeams.length ? t("play.award", { points }) : t("play.noPointsQuestion")}</legend>
                <div className="action-row">
                  {scoringTeams.map(({ name, index }) => <button key={name} className="button"
                    onClick={() => onAction({ type: "award", team: index })}>{name}</button>)}
                  <button className={scoringTeams.length ? "text-button" : "button"} onClick={() => onAction({ type: "skip" })}>
                    {t(scoringTeams.length ? "play.noPoints" : "play.backToBoard")}
                  </button>
                </div>
              </fieldset>
            </>
          ) : (
            <div className={`action-row${format === "board" ? " jeopardy-host-actions" : ""}`}>
              <button className="button" onClick={() => onAction({ type: "reveal" })}>
                {t(format === "board" && !Number.isInteger(current.buzzedTeam) ? "play.revealClose" : "play.reveal")}
              </button>
              {format === "connection" && current.clues < 3 &&
                <button className="button button-outline" onClick={() => onAction({ type: "clue" })}>{t("play.nextClue")}</button>}
              <button className="text-button" onClick={() => onAction({ type: "skip" })}>{t("play.skip")}</button>
            </div>
          )}
        </section>
      ) : (
        <section className="round-stage">
          <p className="page-context">
            {gameName}
            {session.playerCount && ` · ${t("common.playerCount", { count: session.playerCount })}`}
          </p>
          <h1 tabIndex={-1} data-page-heading>{game.title}</h1>
          {format === "board" ? (
            <div className="play-board" role="group" aria-label={gameName}>
              {game.categories.map(({ name }, column) => (
                <div className={`board-column board-color-${column}`} key={name}>
                  <h2>{name}</h2>
                  {boardPoints.map((value, row) => {
                    const index = column * 4 + row;
                    const used = completed.includes(index);
                    return <button key={value} disabled={used}
                      aria-label={t(used ? "play.tilePlayed" : "play.tile", { category: name, points: value })}
                      onClick={() => onAction({ type: "open", index })}>{used ? "—" : value}</button>;
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="panel between-rounds">
              <p>{t(`format.${format}.rules`)}</p>
              <button className="button" onClick={() => onAction({ type: "open", index: completed.length })}>
                {t(`kind.${details.label}.${completed.length ? "next" : "first"}`)}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
