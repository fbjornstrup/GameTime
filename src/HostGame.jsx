import { useEffect, useRef, useState } from "react";
import { Lightning, Trophy } from "@phosphor-icons/react";
import { RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { betLimit, boardPoints, boardSize, finalIndex, finalLimit, finalSeconds, formats, isOver, itemCount, roundItem,
  roundPoints, winners } from "./game.mjs";
import { gameLanguage } from "./i18n/languages.mjs";

// An iPhone cannot put a page in full screen, so the button is only offered where it works.
const canFullscreen = typeof document !== "undefined" &&
  Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);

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

function TeamBuzzers({ current, teams, penalty, onAction }) {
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
            // A mouse buzzes the moment it is pressed. A finger buzzes when it lifts, because a touch
            // that turns into a scroll must not count; the first finger to lift still wins.
            onPointerDown={(event) => { if (event.button === 0 && event.pointerType !== "touch") buzz(); }} onClick={buzz}>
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
          {penalty ? t("buzzer.wrongPenalty", { points: penalty }) : t("buzzer.wrong")}
        </button>}
        {(winner || missedTeams.length > 0) && <button className="text-button" onClick={() => onAction({ type: "reset-buzzers", index })}>
          {t(penalty && missedTeams.length ? "buzzer.resetRefund" : "buzzer.reset")}
        </button>}
        <span className="buzzer-key-hint">{t("buzzer.keys", { count: teams.length })}</span>
      </div>
    </section>
  );
}

// A bet in points: fine steps with the buttons, any whole number by typing.
function BetInput({ value, max, label, onChange }) {
  const { t } = useLanguage();
  const set = (next) => onChange(Math.max(0, Math.min(max, Math.round(next) || 0)));
  return (
    <div className="bet-stepper">
      <button type="button" className="button button-outline" aria-label={t("bet.less")} disabled={value <= 0}
        onClick={() => set(value - 100)}>−</button>
      <input type="number" inputMode="numeric" min={0} max={max} step={100} value={value} aria-label={label}
        onChange={(event) => set(Number(event.target.value))} />
      <button type="button" className="button button-outline" aria-label={t("bet.more")} disabled={value >= max}
        onClick={() => set(value + 100)}>+</button>
      <button type="button" className="text-button" disabled={value === max} onClick={() => set(max)}>{t("bet.allIn")}</button>
    </div>
  );
}

// The hidden bet: the host taps the team that picked the tile, and that team bets before seeing the clue.
function BetSetup({ session, onAction }) {
  const { language, t } = useLanguage();
  const { current, teams, game } = session;
  const [team, setTeam] = useState(null);
  const [amount, setAmount] = useState(() => roundPoints("board", current, game));
  const limit = team === null ? 0 : betLimit(session, team);
  return (
    <fieldset className="score-actions bet-setup">
      <legend>{t("bet.team")}</legend>
      <div className="action-row">
        {teams.map(({ name }, index) => <button key={name} type="button" className="button button-outline"
          aria-pressed={team === index} onClick={() => {
            setTeam(index);
            setAmount((value) => Math.min(value, betLimit(session, index)));
          }}>{name}</button>)}
      </div>
      {team !== null && <>
        <p className="field-note">{t("bet.limit", { points: limit.toLocaleString(language) })}</p>
        <BetInput value={amount} max={limit} label={t("bet.amount", { team: teams[team].name })} onChange={setAmount} />
        <button type="button" className="button" onClick={() => onAction({ type: "bet", index: current.index, team, amount })}>
          {t("bet.lock", { points: amount.toLocaleString(language) })}
        </button>
      </>}
    </fieldset>
  );
}

function Countdown({ startedAt }) {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const passed = startedAt == null ? 0 : Math.floor((now - startedAt) / 1000);
  const left = Math.max(0, Math.min(finalSeconds, finalSeconds - passed));
  return <RoundProgress value={left} total={finalSeconds} label={left ? t("final.secondsLeft", { count: left }) : t("final.timeUp")} />;
}

// The final clue: after the answer, the host enters what each team bet and whether it was right.
function FinalScoring({ session, onAction }) {
  const { t } = useLanguage();
  const { teams } = session;
  const limits = teams.map((_, team) => finalLimit(session, team));
  const [bets, setBets] = useState(() => teams.map(() => 0));
  const [marks, setMarks] = useState(() => teams.map(() => null));
  const ready = marks.every((mark, team) => mark !== null || limits[team] === 0);
  const mark = (team, right) => setMarks(marks.map((entry, index) => index === team ? right : entry));
  return (
    <fieldset className="score-actions final-scoring">
      <legend>{t("final.bets")}</legend>
      {limits.every((limit) => limit === 0) && <p className="field-note">{t("final.nothing")}</p>}
      {teams.map(({ name }, team) => (
        <div className={`final-row team-color-${team}`} key={name}>
          <strong>{name}</strong>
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

export function HostGame({ session, onAction, onRematch, onExit }) {
  const { language, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullscreenError, setFullscreenError] = useState(false);
  const answer = useRef(null);
  const { format, game, current, completed, teams, last } = session;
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
  // Two Jeopardy rounds are played without buzzers: the tile that hides a bet, and the final clue.
  const onFinal = Boolean(current) && current.index === final;
  const onBet = Boolean(current) && format === "board" && current.index === session.betTile;
  const bettor = onBet && current.bet ? teams[current.bet.team] : null;
  const buzzers = format === "board" && !onBet && !onFinal;
  const points = !current ? 0 : onBet ? current.bet?.amount ?? 0 : roundPoints(format, current, game);
  const boardPlayed = completed.filter((index) => index < tiles).length === tiles;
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
          {canFullscreen && <button className="button button-outline" onClick={() => void toggleFullscreen()}>
            {t(fullscreen ? "play.exitFullscreen" : "play.fullscreen")}
          </button>}
        </div>
      </div>
      {fullscreenError && <p role="status" className="field-note">{t("play.fullscreenError")}</p>}
      <Scoreboard teams={teams} />
      {format === "board" && teams.length > 2 && <p className="scoreboard-swipe-hint">{t("play.swipe")}</p>}
      <RoundProgress value={completed.length} total={rounds}
        label={t("play.progress", { done: completed.length, total: rounds })} />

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
              <h1 tabIndex={-1} data-page-heading>{t("bet.heading")}</h1>
              <p className="bet-intro">{t("bet.intro")}</p>
              <BetSetup session={session} onAction={onAction} />
              <div className="action-row">
                <button className="text-button" onClick={() => onAction({ type: "skip" })}>{t("play.skip")}</button>
              </div>
            </>
          ) : (
            <>
              <h1 tabIndex={-1} data-page-heading lang={format === "connection" ? undefined : written}>
                {format === "connection" ? t("play.connectionQuestion") : item.question}
              </h1>
              {format === "quiz" && <ol className="quiz-choices" type="A" lang={written}>
                {item.options.map((option, index) => (
                  <li key={index} className={current.revealed && index === item.correct ? "correct-choice" : ""}>
                    <span>{String.fromCharCode(65 + index)}</span>{option}
                  </li>
                ))}
              </ol>}
              {format === "connection" && <ol className="clue-list" aria-live="polite" lang={written}>
                {item.clues.slice(0, current.clues).map((clue, index) => <li key={index}>{clue}</li>)}
              </ol>}
              {buzzers && !current.revealed && <TeamBuzzers current={current} teams={teams} onAction={onAction}
                penalty={session.penalty ? points : 0} />}
              {bettor && !current.revealed && <div className="buzzer-callout has-winner" role="status">
                <Lightning size={26} weight="fill" aria-hidden="true" />
                <p><strong>{t("bet.locked", { team: bettor.name, points: points.toLocaleString(language) })}</strong>
                  <span>{t("bet.lockedHint")}</span></p>
              </div>}
              {onFinal && !current.revealed && <Countdown startedAt={current.startedAt} />}
              {current.revealed ? (
                <>
                  <p className="revealed-answer" tabIndex={-1} ref={answer} lang={written}>
                    <span lang={language}>{t(format === "connection" ? "play.connection" : "play.answer")}</span>
                    {format === "quiz" ? item.options[item.correct] : item.answer}
                  </p>
                  {onFinal ? <FinalScoring session={session} onAction={onAction} /> : bettor ? (
                    <fieldset className="score-actions">
                      <legend>{t("bet.result", { team: bettor.name })}</legend>
                      <div className="action-row">
                        <button className="button" onClick={() => onAction({ type: "award", team: current.bet.team })}>
                          {t("bet.right", { points: points.toLocaleString(language) })}
                        </button>
                        <button className="button button-outline"
                          onClick={() => onAction({ type: "miss", index: current.index, team: current.bet.team })}>
                          {t("bet.wrong", { points: points.toLocaleString(language) })}
                        </button>
                      </div>
                    </fieldset>
                  ) : (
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
                  )}
                </>
              ) : (
                <div className={`action-row${format === "board" ? " jeopardy-host-actions" : ""}`}>
                  <button className="button" onClick={() => onAction({ type: "reveal" })}>
                    {t(buzzers && !Number.isInteger(current.buzzedTeam) ? "play.revealClose" : "play.reveal")}
                  </button>
                  {format === "connection" && current.clues < 3 &&
                    <button className="button button-outline" onClick={() => onAction({ type: "clue" })}>{t("play.nextClue")}</button>}
                  {bettor && <button className="text-button"
                    onClick={() => onAction({ type: "bet", index: current.index, team: null })}>{t("bet.change")}</button>}
                  <button className="text-button" onClick={() => onAction({ type: "skip" })}>
                    {t(onFinal ? "play.backToBoard" : "play.skip")}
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
            {session.playerCount && ` · ${t("common.playerCount", { count: session.playerCount })}`}
          </p>
          <h1 tabIndex={-1} data-page-heading lang={written}>{game.title}</h1>
          {format === "board" ? (
            <div className="play-board" role="group" aria-label={gameName} data-size={size} style={{ "--board-size": size }}>
              {game.categories.map(({ name }, column) => (
                <div className={`board-column board-color-${column}`} key={name}>
                  <h2 lang={written}>{name}</h2>
                  {boardPoints.slice(0, size).map((value, row) => {
                    const index = column * size + row;
                    const used = completed.includes(index);
                    return <button key={value} disabled={used}
                      aria-label={t(used ? "play.tilePlayed" : "play.tile", { category: name, points: value })}
                      onClick={() => onAction({ type: "open", index })}>{used ? "—" : value}</button>;
                  })}
                </div>
              ))}
              {final !== null && <div className="final-teaser">
                <p><strong>{t("final.name")}</strong><span>{game.final.category}</span></p>
                <p className="field-note">{t("final.hint")}</p>
                <button className={boardPlayed ? "button" : "button button-outline"}
                  onClick={() => onAction({ type: "open", index: final, now: Date.now() })}>
                  {t(boardPlayed ? "final.play" : "final.playEarly")}
                </button>
              </div>}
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
