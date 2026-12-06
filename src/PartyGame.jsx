import { useId } from "react";
import { Confetti, CheckCircle } from "@phosphor-icons/react";
import { DrinkLevel, DrinkLevelMenu, DrinkLine, RulesInForce, Twist } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { partyDrinks, partyPrefixes, partyTurn, readRoster } from "./party.mjs";

// `error` is one of readRoster's error codes, or "" when the list is fine.
export function PartyRoster({ value, onChange, error }) {
  const { t } = useLanguage();
  const help = useId();
  return (
    <label>
      <span>{t("roster.label")} <small>{t("common.optional")}</small></span>
      <textarea rows={2} maxLength={720} value={value}
        placeholder={t("roster.placeholder")} aria-label={t("roster.label")} aria-describedby={help} aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)} />
      <small id={help} className={error ? "roster-error" : ""}>
        {error ? t(`roster.error.${error}`) : t("roster.help")}
      </small>
    </label>
  );
}

export function PartySetup({
  format, game, roster, onRosterChange, playerCount, onPlayerCountChange, drinks, onDrinksChange, onStart, onBack,
}) {
  const { t } = useLanguage();
  const { names, error } = readRoster(roster, playerCount, (number) => t("roster.player", { number }));
  return (
    <div className="standard-page setup-page party-surface" data-party={format}>
      <button className="text-button back-link" onClick={onBack}>{t("common.allGames")}</button>
      <h1 tabIndex={-1} data-page-heading>{t(`format.${format}.name`)}</h1>
      <p className="intro">{t("party.setupIntro")}</p>
      <div className="setup-grid">
        <form className="panel" aria-label={t("party.setup")} onSubmit={(event) => {
          event.preventDefault();
          if (!error) onStart(game, names);
        }}>
          <div className="section-top"><h2>{t("common.whoIsPlaying")}</h2></div>
          <PartyRoster value={roster} onChange={onRosterChange} error={error} />
          {!roster.trim() && <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />}
          <DrinkLevel value={drinks} onChange={onDrinksChange} />
          <button type="submit" className="button" disabled={Boolean(error)}>{t("common.playSample")}</button>
        </form>
        <aside className="panel setup-game" aria-label={t("common.rules")}>
          <img src={`/art/club-${format}.jpg`} alt="" />
          <div className="setup-game-copy">
            <h2>{game.title}</h2>
            <p>{t(`format.${format}.rules`)}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function PartyGame({ session, onAction, onDrinksChange, onReplay, onExit }) {
  const { t } = useLanguage();
  const { format, game, completed, pick } = session;
  const turn = partyTurn(session);
  const drinks = partyDrinks(session);
  const dry = drinks.level === "dry";
  // The reader's name stays bold wherever the sentence puts it.
  const [beforeReader, afterReader] = t("party.reads").split("{name}");

  return (
    <div className="standard-page party-play party-surface" data-party={format}>
      <div className="play-toolbar">
        <button className="text-button back-link" onClick={onExit}>{t("common.allGames")}</button>
        <div>
          {completed.length > 0 && <button className="text-button" onClick={() => onAction({ type: "back" })}>{t("party.previous")}</button>}
          {turn && <DrinkLevelMenu value={drinks.level} onChange={onDrinksChange} />}
        </div>
      </div>
      {turn && <RulesInForce rules={drinks.rules} />}
      {turn ? (
        <div className="card-deck" data-left={Math.min(2, game.items.length - turn.index - 1)}>
        <section key={turn.index} className="panel question-panel party-card turn-enter">
          <div className="party-card-meta">
            <RoundProgress value={turn.index + 1} total={game.items.length}
              label={t("party.cardOf", { number: turn.index + 1, total: game.items.length })} />
            <span>{beforeReader}<strong>{turn.reader}</strong>{afterReader}</span>
          </div>
          <Twist drinks={drinks} reader={turn.reader} />
          <p className="party-prefix" lang={gameLanguage(game)}>{partyPrefixes[format][gameLanguage(game)]}</p>
          <h1 tabIndex={-1} data-page-heading lang={gameLanguage(game)}>{game.items[turn.index].prompt}</h1>
          {turn.nominees.length > 0 ? (
            <>
              <fieldset className="party-vote">
                <legend>{t("party.vote")}</legend>
                <div className="action-row">
                  {turn.nominees.map((name) => (
                    <button className="button button-outline" key={name} aria-pressed={pick === name}
                      onClick={() => onAction({ type: "pick", index: turn.index, name })}>
                      {pick === name && <CheckCircle size={21} className="vote-check" aria-hidden="true" />}{name}
                    </button>
                  ))}
                </div>
              </fieldset>
              {pick && <div className="party-pick" role="status">
                <DrinkLine sips={drinks.sips}>
                  {t(dry ? "drinks.likely.dry" : "drinks.likely", { name: pick, count: drinks.sips })}
                </DrinkLine>
              </div>}
            </>
          ) : <div className="party-instruction">
            <DrinkLine sips={drinks.sips}>
              {t(dry ? "drinks.never.dry" : "drinks.never", { reader: turn.reader, count: drinks.sips })}
            </DrinkLine>
          </div>}
          <div className="party-card-footer">
            <p>{t(dry ? "drinks.footer.dry" : "drinks.footer")}</p>
            <button className="button" onClick={() => onAction({ type: "next", index: turn.index })}>
              {t(turn.index + 1 === game.items.length ? "party.finish" : "party.next")}
            </button>
          </div>
        </section>
        </div>
      ) : (
        <section className="panel results party-card">
          <Celebration />
          <Confetti size={56} weight="light" className="result-illustration" aria-hidden="true" />
          <p className="page-context">{game.title}</p>
          <h1 tabIndex={-1} data-page-heading>{t("party.done")}</h1>
          <p>{t("party.played", { count: completed.length })}</p>
          <div className="action-row">
            <button className="button" onClick={onReplay}>{t("common.playAgain")}</button>
            <button className="text-button" onClick={onExit}>{t("common.pickAnother")}</button>
          </div>
        </section>
      )}
    </div>
  );
}
