import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Cheers, Clock, DiceFive, Shuffle, UsersThree, X } from "@phosphor-icons/react";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { drinkingFormats, pagePath, plainClick, pressLink } from "./pages.mjs";
import { gameDetails, matchingGames, pickGame } from "./catalog.mjs";
import { PlayerPicker } from "./PlayerPicker.jsx";

export function DrinkNote() {
  const { t } = useLanguage();
  return <span className="drink-note">
    <Cheers size={18} weight="duotone" aria-hidden="true" />
    {t("home.group.party")}
  </span>;
}

export function GameMeta({ format, showDrinks, showPlayers = false }) {
  const { t } = useLanguage();
  const { min, max, minutes } = gameDetails[format];
  return <div className="game-meta">
    {showPlayers && <span><UsersThree size={16} weight="bold" aria-hidden="true" />
      {t("common.playerCount", { count: min + "–" + max })}</span>}
    <span><Clock size={15} weight="bold" aria-hidden="true" />
      {t(format === "bingo" ? "home.timeToMake" : "home.minutes", { minutes })}</span>
    {showDrinks && drinkingFormats.includes(format) && <DrinkNote />}
  </div>;
}

const choices = {
  minutes: [null, 5, 10, 15],
  mood: [null, "chill", "brainy", "wild"],
  drinks: [null, "dry", "with"],
};

export function GamePicker({ formats, size, setSize, names, onCreate, onGroup }) {
  const { t, language } = useLanguage();
  const dialog = useRef(null);
  const [pick, setPick] = useState(null);
  const [filters, setFilters] = useState({});
  const options = matchingGames(formats, size, filters);
  const title = t(names ? "common.pickAnother" : "home.pick");
  const name = pick && t(`format.${pick}.name`);
  const constrained = Object.values(filters).some(Boolean);

  function refine(next, count = size) {
    setFilters(next);
    const pool = matchingGames(formats, count, next);
    if (!pool.includes(pick)) setPick(pickGame(pool));
  }

  function open() {
    setPick(pickGame(options, pick));
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }

  function choose(event) {
    if (!names && !plainClick(event)) return;
    event.preventDefault();
    dialog.current.close();
    onCreate(pick, size, filters.drinks);
  }
  const action = <>{t("home.make")} <ArrowRight size={20} aria-hidden="true" /></>;

  // The dialog sits outside themed result panels, including when a game fills the screen.
  return <>
    <button className={names ? "text-button next-game" : "pick-game"} type="button" aria-haspopup="dialog" onClick={open}>
      <DiceFive size={names ? 20 : 24} weight="duotone" aria-hidden="true" />{title}
    </button>
    {createPortal(<dialog ref={dialog} className="account-dialog game-picker" aria-label={title}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div>
        <header><h2>{title}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={() => dialog.current.close()}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        <div className="picker-settings">
          {names ? <div className="picker-group">
            <strong>{t("common.playerCount", { count: size })}</strong>
            <span>{names.join(" · ")}</span>
          </div> : <PlayerPicker value={size} onChange={(count) => { setSize(count); refine(filters, count); }} />}
          {Object.entries(choices).map(([key, values]) => <fieldset className="picker-choice" key={key}>
            <legend>{t(`picker.${key}`)}</legend>
            <div>{values.map((value) => <label key={value ?? "any"}>
              <input type="radio" name={key} checked={(filters[key] ?? null) === value}
                onChange={() => refine({ ...filters, [key]: value })} />
              <span>{typeof value === "number" ? t("home.minutes", { minutes: value }) : t(`picker.${value ?? "any"}`)}</span>
            </label>)}</div>
          </fieldset>)}
        </div>
        <div className="picker-result">
          <div className="picked-game" aria-live="polite" aria-atomic="true">
            {pick ? <div key={pick}>
              <GameArt format={pick} />
              <h3>{name}</h3>
              <p>{t(`format.${pick}.tagline`)}</p>
              <GameMeta format={pick} showDrinks showPlayers={!names} />
            </div> : <p>{t(constrained ? "picker.noMatch" : "home.noMatch", { count: size })}</p>}
          </div>
          {pick && (names
            ? <button className="button" type="button" onClick={choose}>{action}</button>
            : <a className="button" href={pagePath(language, { format: pick })} onKeyDown={pressLink}
              aria-label={t("home.makeGame", { game: name })} onClick={choose}>{action}</a>)}
          {!pick && constrained && <button className="button" type="button" onClick={() => refine({})}>{t("picker.reset")}</button>}
          {pick && options.length > 1 && <div className="picker-alternatives">
            <button type="button" className="text-button" onClick={() => setPick(pickGame(options, pick))}>
              <Shuffle size={18} aria-hidden="true" />{t("home.reroll")}
            </button>
            <label>
              <span>{t("picker.choose", { count: options.length })} ▾</span>
              <select aria-label={t("picker.choose", { count: options.length })} value={pick} onChange={(event) => setPick(event.target.value)}>
                {options.map((format) => <option key={format} value={format}>{t(`format.${format}.name`)}</option>)}
              </select>
            </label>
          </div>}
          {(names || !pick) && <button className="text-button picker-all" type="button" onClick={() => {
            dialog.current.close();
            onGroup("all");
          }}>{t("home.showAll")}</button>}
        </div>
      </div>
    </dialog>, document.body)}
  </>;
}
