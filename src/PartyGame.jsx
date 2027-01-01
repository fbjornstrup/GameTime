import { useId } from "react";
import { BackButton } from "./Controls.jsx";
import { Confetti, CheckCircle } from "@phosphor-icons/react";
import { DrinkLevelMenu, DrinkLine, RulesInForce, Twist } from "./DrinkLevel.jsx";
import { Celebration, RoundProgress } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
import { partyDrinks, partyPrefixes, partyTurn } from "./party.mjs";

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

// The vote on a Most Likely To card: every friend at the table, in the order they were entered so a name is
// found in the same place on every card. A small table has big buttons; a larger one has chips that still take
// a finger.
function Vote({ turn, pick, onPick }) {
  const { t } = useLanguage();
  const count = turn.nominees.length;
  return (
    <fieldset className="party-vote" data-table={count <= 4 ? "few" : count <= 8 ? "some" : "many"}>
      <legend>{t("party.vote")}</legend>
      <div className="vote-names">
        {turn.nominees.map((name) => (
          <button className="button button-outline" key={name} aria-pressed={pick === name} onClick={() => onPick(name)}>
            <span>{name}</span>{pick === name && <CheckCircle size={22} weight="fill" className="vote-check" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PartyGame({ session, onAction, onDrinksChange, onReplay, onBack, onExit }) {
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
        <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
        {turn && <div><DrinkLevelMenu value={drinks.level} onChange={onDrinksChange} /></div>}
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
              <Vote turn={turn} pick={pick}
                onPick={(name) => onAction({ type: "pick", index: turn.index, name })} />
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
            {/* Back and on stand together at the foot of the card; the first card has nothing before it. */}
            <div className="card-go">
              <BackButton label={t("party.previous")} disabled={!completed.length} onClick={() => onAction({ type: "back" })} />
              <button className="button" onClick={() => onAction({ type: "next", index: turn.index })}>
                {t(turn.index + 1 === game.items.length ? "party.finish" : "party.next")}
              </button>
            </div>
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
            <button className="text-button" onClick={() => onAction({ type: "back" })}>{t("party.previous")}</button>
          </div>
        </section>
      )}
    </div>
  );
}
