import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, Crown, Eye, LockSimple, Plus, Trophy, UsersThree, X } from "@phosphor-icons/react";
import { BackButton, Segmented, Stepper } from "./Controls.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { readRoster } from "./party.mjs";
import { listed } from "./i18n/languages.mjs";
import { bonusError, emptyBonus, friendsDone, maxFriends, standings, totalTurns } from "./friends.mjs";

// A sun and a moon sharing a high five.
function Pals() {
  return <svg className="pals" viewBox="0 0 360 202" aria-hidden="true" fill="none">
    <g stroke="#14204e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M75 143Q58 156 59 185M110 144q-4 28 8 41M236 132q-15 29-8 52M276 138q10 26 6 46" strokeWidth="7"/>
      <path fill="#fff9ee" d="M58 179q-13-6-24 5-7 12 4 12h26l2-12zM113 184l10-6q24-2 23 14-1 6-33 3zM232 180q-26-6-29 11-2 7 31 4zM276 183q18-10 29 4 7 11-28 8z"/>
      <path d="M49 105q-25 10-19 35M132 108q34 6 41-43M231 112q-36 6-44-47M299 105q22 1 32 25" strokeWidth="7"/>
      <path fill="#ffca55" d="M88 25l16 21 24-11 1 25 26 3-12 22 22 16-23 13 10 25-27-1-4 26-23-15-17 20-12-24-25 6 5-25-24-9 17-20-18-20 27-6-4-25 24 6z"/>
      <path fill="#ffe17f" stroke="none" d="M60 91q12-43 50-27 35 13 18 51-20 32-57 12-17-10-11-36Z"/>
      <path fill="#99b7ff" d="M288 38c-35 2-51 49-18 68 15 9 39 5 49-10-1 63-79 84-108 27-24-46 17-104 77-85Z"/>
      <path fill="#ff987e" stroke="none" d="M76 107a9 6 0 1 1-18 0 9 6 0 1 1 18 0m57-6a9 6 0 1 1-18 0 9 6 0 1 1 18 0m126 11a9 6 0 1 1-18 0 9 6 0 1 1 18 0"/>
      <path d="M77 92q5-13 12-1m18-4q7-11 11 0m-30 14q12 19 23-3m103-5q3-10 9 0m10 3q7-10 10 2m-26 8q6 15 19 3"/>
      <path fill="#fffaf0" d="M165 72c-15-11-5-17 1-10-4-12 2-18 6-4 1-18 9-11 8 3l-2 11zM195 72c15-11 5-17-1-10 4-12-2-18-6-4-1-18-9-11-8 3l2 11z"/>
      <path d="M165 40l-9-10m23 6V21m15 19 10-12"/>
      <path fill="#ff8069" d="M322 38c8-20 36-4 2 17-34-18-13-35-2-17Z"/>
    </g>
    <path fill="#ff795c" d="m22 13 5 12 12 4-12 5-5 12-4-12-13-5 13-4zm156 106 5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/>
  </svg>;
}

export function FriendsSetup({ roster, onRosterChange, playerCount, onPlayerCountChange, draft, onUpdate, onStart, onBack, restart }) {
  const { t } = useLanguage();
  const { rounds = 1, bonus = emptyBonus } = draft ?? {};
  const count = Math.min(maxFriends, playerCount);
  const { names, error } = readRoster(roster, count, (number) => t("roster.player", { number }));
  const bonusIssue = bonusError(bonus);
  const problem = names.length > maxFriends ? t("friends.limit") : error ? t("roster.error." + error)
    : bonusIssue ? t("friends." + bonusIssue) : "";
  const total = names.length * (rounds + Number(Boolean(bonus[0].trim())));
  const change = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  return <div className="standard-page spy-setup friends-setup">
    <section className="spy-intro">
      <div className="spy-banner">
        <div><h1 data-page-heading tabIndex={-1}>{t("format.friends.name")}</h1>
          <p>{t("friends.meta")}</p></div>
        <Pals />
      </div>
      <ol>{[1, 2, 3].map((n) => <li key={n}>{t("friends.rule" + n)}</li>)}</ol>
    </section>
    <form className="panel" onSubmit={(event) => {
      event.preventDefault();
      if (!problem) onStart(names, { rounds, bonus });
    }}>
      <h2>{t("common.whoIsPlaying")}</h2>
      <PartyRoster value={roster} onChange={onRosterChange} error={names.length <= maxFriends && error} />
      {!roster.trim() && <Stepper label={t("common.players")} min={2} max={maxFriends} value={count} onChange={onPlayerCountChange} />}
      <Segmented label={t("friends.rounds")} value={rounds} options={[1, 2].map((value) => ({ value, label: String(value) }))}
        onChange={(rounds) => change({ rounds })} />
      <details className="friends-bonus" open={bonus.some(Boolean) || undefined}>
        <summary><Plus weight="bold" aria-hidden="true" />{t("friends.extra")}</summary>
        <p>{t("friends.help")}</p>
        {bonus.map((field, i) => <label key={i}>{i ? t("friends.choice", { number: i }) : t("friends.question")}
          <input value={field} maxLength={i ? 50 : 120} placeholder={i ? undefined : t("friends.example")}
            onChange={(event) => change({ bonus: bonus.map((v, j) => j === i ? event.target.value : v) })} />
        </label>)}
      </details>
      <div className="go-dock">
        <p role="status" className={problem ? "dock-note" : "dock-note dock-note--hint"}>
          {problem || t("common.playerCount", { count: names.length }) + " · " + t("friends.total", { count: total })}
        </p>
        <BackButton label={t("common.allGames")} onClick={onBack} />
        <button type="submit" className={restart ? "button button-outline" : "button"} disabled={Boolean(problem)}>{t(restart ? "table.startNew" : "friends.go")} <ArrowRight aria-hidden="true" /></button>
      </div>
    </form>
  </div>;
}

function questionFor(session, content, turn) {
  const name = session.players[turn % session.players.length];
  if (turn >= session.deck.length) return session.bonus;
  const [prompt, ...choices] = content.friends[session.deck[turn]];
  return [prompt.replace("{name}", () => name), ...choices];
}

function PointPicker({ session, question, onAction }) {
  const { t } = useLanguage();
  const turn = session.log.length;
  const guesses = session.log[question] ?? session.pending ?? [];
  return <div className="spy-grid" role="group" aria-label={t("friends.correct")}>
    {session.players.map((name, i) => {
      if (i === question % session.players.length) return null;
      const correct = guesses.includes(i);
      return <button type="button" key={i} aria-pressed={correct}
        onClick={() => onAction({ type: "mark", turn, question, player: i, correct: !correct })}>
        {correct && <Check weight="bold" aria-hidden="true" />}{name}
      </button>;
    })}
  </div>;
}

function Scores({ session, onAction, onOpen }) {
  const { t, content } = useLanguage();
  const dialog = useRef(null);
  const questions = session.revealed ? [...session.log, session.pending ?? []] : session.log;
  const [question, select] = useState(questions.length - 1);
  const names = session.players;
  const done = friendsDone(session);
  const title = t(done ? "friends.review" : "play.scores");
  return <>
    <button type="button" className="friends-score-button" title={title} aria-label={title} aria-haspopup="dialog"
      onClick={() => { onOpen(); dialog.current.showModal(); }}>
      <Trophy size={21} weight="duotone" aria-hidden="true" /><span>{title}</span>
    </button>
    <dialog ref={dialog} className="account-dialog friends-review" aria-label={title}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div>
        <header><h2>{t("play.scores")}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={() => dialog.current.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <ol aria-live="polite">
          {standings(session).map(({ name, score }) => <li key={name}><span>{name}</span><b>{score}</b></li>)}
        </ol>
        <label>{t("friends.review")}
          <select value={question} onChange={(event) => select(Number(event.target.value))}>
            {questions.map((_, i) => <option key={i} value={i}>
              {t("play.questionOf", { number: i + 1, total: totalTurns(session) })} · {names[i % names.length]}
            </option>)}
          </select>
        </label>
        <h3 lang={question >= session.deck.length ? session.language : undefined}>{questionFor(session, content, question)[0]}</h3>
        <p>{t("friends.adjust")}</p>
        <PointPicker session={session} question={question} onAction={onAction} />
        <button type="button" className="button" onClick={() => dialog.current.close()}>{t("account.close")}</button>
      </div>
    </dialog>
  </>;
}

function Results({ session, onReplay, nextGame, onChange }) {
  const { language, t } = useLanguage();
  const ranking = standings(session);
  const chances = (ranking.length - 1) * (session.rounds + Number(Boolean(session.bonus)));
  const winners = ranking.filter((p) => p.score === ranking[0].score);
  const tie = winners.length > 1;
  const zero = ranking[0].score === 0;
  return <section className="panel friends-results">
    <Celebration />
    <Crown size={48} weight="duotone" aria-hidden="true" />
    <p>{t(zero ? "friends.zero" : tie ? "play.tie" : "friends.winner")}</p>
    <h1 data-page-heading tabIndex={-1}>{zero ? t("friends.zeroNote") : listed(winners.map((p) => p.name), language)}</h1>
    <ol aria-label={t("friends.scores")}>
      {ranking.map(({ name, score }) => <li key={name}><span>{name}</span><b>{score} / {chances}</b></li>)}
    </ol>
    <button className="button" onClick={onReplay}>{t("friends.again")} <ArrowRight aria-hidden="true" /></button>
    {nextGame}
    <button className="text-button" onClick={onChange}>{t("friends.edit")}</button>
  </section>;
}

export function FriendsGame({ session, onAction, onReplay, nextGame, onChange, onBack }) {
  const { t, content } = useLanguage();
  const { players, deck, log, answer, revealed } = session;
  const turn = log.length;
  const seat = turn % players.length;
  const name = players[seat];
  const total = totalTurns(session);
  const done = friendsDone(session);
  const privateTurn = answer === null;
  const [picked, pick] = useState(null);
  const guesses = session.pending ?? [];
  const panel = useRef(null);
  const arrived = useRef(0);
  useLayoutEffect(() => {
    const clear = () => pick(null);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);
  useLayoutEffect(() => {
    arrived.current = performance.now();
    panel.current.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [privateTurn, revealed]);
  function advance() {
    if (performance.now() - arrived.current < 400) return;
    if (privateTurn) onAction({ type: "lock", turn, answer: picked });
    else if (!revealed) onAction({ type: "reveal", turn });
    else onAction({ type: "score", turn, guesses });
  }
  const own = turn >= deck.length;
  const [question, ...choices] = done ? [] : questionFor(session, content, turn);
  return <div ref={panel} className="standard-page spy-play friends-play">
    <nav>
      <button className="text-button" onClick={onBack}>{t("common.back")}</button>
      {(turn > 0 || revealed) && <Scores key={String(revealed)} session={session} onAction={onAction} onOpen={() => pick(null)} />}
      {!done && <RoundProgress value={turn + 1} total={total}
        label={t("play.questionOf", { number: turn + 1, total })} />}
    </nav>
    {done ? <Results session={session} onReplay={onReplay} nextGame={nextGame} onChange={onChange} /> :
      <section className="panel friends-card" key={privateTurn ? "pick" : revealed ? "score" : "guess"}>
        <div className="friends-band">
          {privateTurn ? <LockSimple weight="fill" /> : revealed ? <Check weight="bold" /> : <UsersThree weight="fill" />}
          {t(privateTurn ? "friends.turn" : revealed ? "friends.picked" : "friends.guess", { name })}
        </div>
        <div className="friends-content">
          <h1 tabIndex={-1} data-page-heading lang={own ? session.language : undefined}>{revealed
            ? <><b className="friends-number" data-choice={answer}>{answer + 1}</b> {choices[answer]}</> : question}</h1>
          {revealed ? <>
            <h2>{t("friends.correct")}</h2>
            <p>{t("friends.points")}</p>
            <PointPicker session={session} question={turn} onAction={onAction} />
          </> : <>
            <p>{t(privateTurn ? "friends.private" : "friends.show", { name })}</p>
            <div className="friends-choices" lang={own ? session.language : undefined}>
              {choices.map((choice, i) => {
                const label = <><b className="friends-number" data-choice={i}>{i + 1}</b><span>{choice}</span></>;
                return privateTurn ? <button key={i} aria-pressed={picked === i} onClick={() => pick(i)}>
                  {label}{picked === i && <Check weight="bold" aria-hidden="true" />}
                </button> : <div key={i}>{label}</div>;
              })}
            </div>
          </>}
          <button type="button" className="button" onClick={advance} disabled={privateTurn && picked === null}>
            {privateTurn ? <LockSimple aria-hidden="true" /> : !revealed ? <Eye aria-hidden="true" /> : null}
            {t(privateTurn ? "friends.lock" : !revealed ? "play.reveal" : !guesses.length ? "friends.none"
              : turn + 1 === total ? "play.toResults" : "friends.next")}
          </button>
        </div>
      </section>}
  </div>;
}
