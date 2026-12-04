import { useId } from "react";
import { Confetti, CheckCircle } from "@phosphor-icons/react";
import { RoundProgress } from "./GameFeedback.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { partyFormats, partyTurn, readRoster } from "./party.mjs";

export function PartyRoster({ value, onChange, error }) {
  const help = useId();
  return (
    <label>
      <span>Friends’ names <small>Optional</small></span>
      <textarea rows={2} maxLength={720} value={value}
        placeholder="Alex, Sam, Priya" aria-label="Friends’ names" aria-describedby={help} aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)} />
      <small id={help} className={error ? "roster-error" : ""}>
        {error || "Separate names with commas or new lines. This list stays on this device."}
      </small>
    </label>
  );
}

export function PartySetup({ format, game, roster, onRosterChange, playerCount, onPlayerCountChange, onStart, onBack }) {
  const details = partyFormats[format];
  const { names, error } = readRoster(roster, playerCount);
  return (
    <div className="standard-page setup-page party-surface" data-party={format}>
      <button className="text-button back-link" onClick={onBack}>← All games</button>
      <h1 tabIndex={-1} data-page-heading>{details.name}</h1>
      <p className="intro">Try the sample with your group. Any drink works, and every card can be passed.</p>
      <div className="setup-grid">
        <form className="panel" aria-label="Player setup" onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(game, names);
        }}>
          <div className="section-top"><h2>Who’s playing?</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <button type="submit" className="button" disabled={Boolean(error)}>Play sample</button>
        </form>
        <aside className="panel setup-game" aria-label="Game rules">
          <img src={`/art/club-${format}.jpg`} alt="" />
          <div className="setup-game-copy">
            <h2>{game.title}</h2>
            <p>{details.rules}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function PartyGame({ session, onAction, onReplay, onExit }) {
  const { format, game, completed, pick } = session;
  const details = partyFormats[format];
  const turn = partyTurn(session);

  return (
    <div className="standard-page party-play party-surface" data-party={format}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>← All games</button>
        {completed.length > 0 && <button className="text-button" onClick={() => onAction({ type: "back" })}>Previous card</button>}
      </div>
      {turn ? (
        <section key={turn.index} className="panel question-panel party-card turn-enter">
          <div className="party-card-meta">
            <RoundProgress value={turn.index + 1} total={game.items.length}
              label={`Card ${turn.index + 1} of ${game.items.length}`} />
            <span><strong>{turn.reader}</strong> reads</span>
          </div>
          <p className="party-prefix">{details.prefix}</p>
          <h1 tabIndex={-1} data-page-heading>{game.items[turn.index].prompt}</h1>
          {turn.nominees.length > 0 ? (
            <>
              <fieldset className="party-vote">
                <legend>Vote out loud, then tap your group’s pick.</legend>
                <div className="action-row">
                  {turn.nominees.map((name) => (
                    <button className="button button-outline" key={name} aria-pressed={pick === name}
                      onClick={() => onAction({ type: "pick", index: turn.index, name })}>
                      {pick === name && <CheckCircle size={21} className="vote-check" aria-hidden="true" />}{name}
                    </button>
                  ))}
                </div>
              </fieldset>
              {pick && <p className="party-pick" role="status">{pick} can tell the story, take an optional sip, or pass.</p>}
            </>
          ) : <p className="party-instruction">{details.rules}</p>}
          <div className="party-card-footer">
            <p>Any drink works. Passing is always fine.</p>
            <button className="button" onClick={() => onAction({ type: "next", index: turn.index })}>
              {turn.index + 1 === game.items.length ? "Finish deck" : "Next card →"}
            </button>
          </div>
        </section>
      ) : (
        <section className="panel results party-card">
          <Confetti size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{game.title}</p>
          <h1 tabIndex={-1} data-page-heading>That’s the deck</h1>
          <p>{completed.length} cards played.</p>
          <div className="action-row">
            <button className="button" onClick={onReplay}>Play again</button>
            <button className="text-button" onClick={onExit}>Pick another game</button>
          </div>
        </section>
      )}
    </div>
  );
}
