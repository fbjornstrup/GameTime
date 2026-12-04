import { useEffect, useRef, useState } from "react";
import { Lightning, Trophy } from "@phosphor-icons/react";
import { RoundProgress } from "./GameFeedback.jsx";
import { boardPoints, formats, formatItems, roundPoints, winners } from "./game.mjs";

function Scoreboard({ teams }) {
  return (
    <ul className="scoreboard" aria-label="Team scores" aria-live="polite">
      {teams.map(({ name, score }, index) => (
        <li key={name} className={`team-score team-color-${index}`}>
          <span>{name}</span><strong key={score} className={score ? "score-change" : undefined}>
            {score.toLocaleString("en-US")} <span>pts</span>
          </strong>
        </li>
      ))}
    </ul>
  );
}

function TeamBuzzers({ current, teams, onAction }) {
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
    <section className="team-buzzers" aria-label="Team buzzers">
      <div className={`buzzer-callout${winner ? " has-winner" : ""}`} role="status" aria-atomic="true">
        <Lightning size={26} weight={winner ? "fill" : "regular"} aria-hidden="true" />
        <p><strong>{winner ? `${winner.name} buzzed first!` : exhausted ? "Everyone’s had a go." : "Buzzers are open"}</strong>
          <span>{winner ? "You have the floor. Everyone else is locked out."
            : exhausted ? "Reveal the answer, or reset for another try." : "First to buzz gets to answer. Ready, teams?"}</span></p>
      </div>
      <div className="buzzer-grid" style={{ "--buzzer-columns": Math.min(3, teams.length) }}>
        {teams.map(({ name }, team) => {
          const first = team === buzzedTeam;
          const missed = missedTeams.includes(team);
          const buzz = () => onAction({ type: "buzz", index, team });
          return <button key={team} className="buzzer-button" data-winner={first || undefined}
            disabled={Boolean(winner) || missed} aria-label={`Buzz in for ${name}`}
            aria-keyshortcuts={String(team + 1)}
            onPointerDown={(event) => { if (event.button === 0) buzz(); }} onClick={buzz}>
            <span className="buzzer-key" aria-hidden="true">
              {first ? <Lightning size={23} weight="fill" /> : team + 1}
            </span>
            <span className="buzzer-copy"><strong>{name}</strong>
              <span>{first ? "First to buzz" : missed ? "Already tried" : winner ? "Locked out" : "Buzz in"}</span></span>
          </button>;
        })}
      </div>
      <div className="buzzer-host-controls">
        {winner && <button className="button button-outline" onClick={() => onAction({ type: "miss", index, team: buzzedTeam })}>
          Wrong answer · reopen buzzers
        </button>}
        {(winner || missedTeams.length > 0) && <button className="text-button" onClick={() => onAction({ type: "reset-buzzers", index })}>
          Reset buzzers
        </button>}
        <span className="buzzer-key-hint">Sharing a keyboard? Use keys 1–{teams.length}.</span>
      </div>
    </section>
  );
}

export function HostGame({ session, onAction, onRematch, onExit }) {
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState("");
  const answer = useRef(null);
  const { format, game, current, completed, teams, last } = session;
  const details = formats[format];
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
    setFullscreenError("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError("Use your browser’s full-screen control to fill the display.");
    }
  }

  return (
    <div className={`standard-page play-page ${fullscreen ? "play-page--fullscreen" : ""}`} data-format={format}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>← All games</button>
        <div>
          {!current && last && <button className="text-button" onClick={() => onAction({ type: "undo" })}>Undo last round</button>}
          <button className="button button-outline" onClick={() => void toggleFullscreen()}>
            {fullscreen ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      </div>
      {fullscreenError && <p role="status" className="field-note">{fullscreenError}</p>}
      <Scoreboard teams={teams} />
      {format === "board" && teams.length > 2 && <p className="scoreboard-swipe-hint">Swipe scores to see all teams</p>}
      <RoundProgress value={completed.length} total={details.count}
        label={`${completed.length} of ${details.count} played`} />

      {finished ? (
        <section className="panel results">
          <Trophy size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{game.title} · Final scores</p>
          <h1 tabIndex={-1} data-page-heading>
            {leaders.length === 1 ? `${leaders[0].name} wins!` : "It’s a tie!"}
          </h1>
          <p>{leaders.length === 1 ? `${leaders[0].score.toLocaleString("en-US")} points` :
            leaders.map(({ name }) => name).join(" · ")}</p>
          <div className="action-row">
            <button className="button" onClick={onRematch}>Play again</button>
            <button className="text-button" onClick={onExit}>Pick another game</button>
          </div>
        </section>
      ) : current ? (
        <section key={current.index} className={`panel question-panel turn-enter${format === "board" ? " jeopardy-question" : ""}`}>
          <div className="question-top">
            <p className="page-context">
              {format === "board" ? game.categories[Math.floor(current.index / 4)].name :
                `${format === "quiz" ? "Question" : "Round"} ${current.index + 1} of ${details.count}`}
            </p>
            <span className="point-count">{points} pts</span>
          </div>
          <h1 tabIndex={-1} data-page-heading>{format === "connection" ? "What’s the connection?" : item.question}</h1>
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
                <span>{format === "connection" ? "Connection" : "Answer"}</span>
                {format === "quiz" ? item.options[item.correct] : item.answer}
              </p>
              <fieldset className="score-actions">
                <legend>{scoringTeams.length ? `Award ${points} points` : "No points this question"}</legend>
                <div className="action-row">
                  {scoringTeams.map(({ name, index }) => <button key={name} className="button"
                    onClick={() => onAction({ type: "award", team: index })}>{name}</button>)}
                  <button className={scoringTeams.length ? "text-button" : "button"} onClick={() => onAction({ type: "skip" })}>
                    {scoringTeams.length ? "No points" : "Back to board"}
                  </button>
                </div>
              </fieldset>
            </>
          ) : (
            <div className={`action-row${format === "board" ? " jeopardy-host-actions" : ""}`}>
              <button className="button" onClick={() => onAction({ type: "reveal" })}>
                {format === "board" && !Number.isInteger(current.buzzedTeam) ? "Reveal & close buzzers" : "Reveal answer"}
              </button>
              {format === "connection" && current.clues < 3 &&
                <button className="button button-outline" onClick={() => onAction({ type: "clue" })}>Next clue</button>}
              <button className="text-button" onClick={() => onAction({ type: "skip" })}>Skip</button>
            </div>
          )}
        </section>
      ) : (
        <section className="round-stage">
          <p className="page-context">
            {details.name}
            {session.playerCount && ` · ${session.playerCount} players`}
          </p>
          <h1 tabIndex={-1} data-page-heading>{game.title}</h1>
          {format === "board" ? (
            <div className="play-board" role="group" aria-label={details.name}>
              {game.categories.map(({ name }, column) => (
                <div className={`board-column board-color-${column}`} key={name}>
                  <h2>{name}</h2>
                  {boardPoints.map((value, row) => {
                    const index = column * 4 + row;
                    const used = completed.includes(index);
                    return <button key={value} disabled={used} aria-label={`${name}, ${value} points${used ? ", played" : ""}`}
                      onClick={() => onAction({ type: "open", index })}>{used ? "—" : value}</button>;
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="panel between-rounds">
              <p>{details.rules}</p>
              <button className="button" onClick={() => onAction({ type: "open", index: completed.length })}>
                {completed.length ? "Next" : "First"} {details.label} →
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
