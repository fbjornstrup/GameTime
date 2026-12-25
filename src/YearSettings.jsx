import { Atom, Bank, ChartBar, Check, FilmSlate, GlobeHemisphereWest, MapPin, SmileyWink, SoccerBall, Stack } from "@phosphor-icons/react";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { areasOf, elsewhere, maxPlace, yearAreas, yearCountries } from "./year.mjs";

// What the New Year's quiz asks before it is made: where the players are from, and what it is to be about.

// The six flags, drawn as simply as they can be and still be known: the tiles show them 27 px wide.
const flags = {
  DK: <><path fill="#c60c30" d="M0 0h24v16H0z" /><path fill="#fff" d="M7 0h3v16H7zM0 6.5h24v3H0z" /></>,
  DE: <><path fill="#1c1c1c" d="M0 0h24v5.4H0z" /><path fill="#d00" d="M0 5.33h24v5.4H0z" /><path fill="#ffce00" d="M0 10.67h24V16H0z" /></>,
  FR: <><path fill="#0a2f8f" d="M0 0h8v16H0z" /><path fill="#fff" d="M8 0h8v16H8z" /><path fill="#e1000f" d="M16 0h8v16h-8z" /></>,
  GB: <><path fill="#012169" d="M0 0h24v16H0z" /><path stroke="#fff" strokeWidth="3.2" d="m0 0 24 16M24 0 0 16" /><path stroke="#c8102e" strokeWidth="1.2" d="m0 0 24 16M24 0 0 16" />
    <path fill="#fff" d="M9.4 0h5.2v16H9.4zM0 5.4h24v5.2H0z" /><path fill="#c8102e" d="M10.5 0h3v16h-3zM0 6.5h24v3H0z" /></>,
  JP: <><path fill="#fff" d="M0 0h24v16H0z" /><circle fill="#bc002d" cx="12" cy="8" r="4.6" /></>,
  US: <><path fill="#fff" d="M0 0h24v16H0z" /><path fill="#b22234" d="M0 0h24v2.29H0zM0 4.57h24v2.29H0zM0 9.14h24v2.29H0zM0 13.71h24V16H0z" />
    <path fill="#3c3b6e" d="M0 0h10.5v9.14H0z" /><path fill="#fff" d="M1.4 1.6h1.3v1.3H1.4zM4.6 1.6h1.3v1.3H4.6zM7.8 1.6h1.3v1.3H7.8zM3 4h1.3v1.3H3zM6.2 4h1.3v1.3H6.2zM1.4 6.4h1.3v1.3H1.4zM4.6 6.4h1.3v1.3H4.6zM7.8 6.4h1.3v1.3H7.8z" /></>,
};

function Flag({ country }) {
  return <svg className="country-flag" viewBox="0 0 24 16" width="27" height="18" aria-hidden="true" focusable="false">{flags[country]}</svg>;
}

const areaIcons = { politics: Bank, sport: SoccerBall, culture: FilmSlate, science: Atom, odd: SmileyWink };

export function YearSettings({ country, place, areas, onChange }) {
  const { t } = useLanguage();
  const on = areasOf(areas);
  const none = Array.isArray(areas) && areas.length === 0;
  const choices = ["", ...yearCountries, elsewhere];

  // Arrow keys move the choice, as they do in a group of radio buttons.
  function move(event) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (choices.indexOf(country) + step + choices.length) % choices.length;
    onChange({ country: choices[next] });
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  }

  return (
    <>
      <div className="topic-picker country-picker">
        <span id="year-country" className="field-label">{t("year.country")}</span>
        <div className="topic-grid" role="radiogroup" aria-labelledby="year-country" onKeyDown={move}>
          {choices.map((code) => {
            const picked = code === country;
            return <button type="button" role="radio" key={code || "world"} aria-checked={picked} tabIndex={picked ? 0 : -1}
              onClick={() => onChange({ country: code })}>
              {code === "" ? <GlobeHemisphereWest size={24} weight={picked ? "fill" : "regular"} aria-hidden="true" />
                : code === elsewhere ? <MapPin size={24} weight={picked ? "fill" : "regular"} aria-hidden="true" /> : <Flag country={code} />}
              <span>{t(`year.country.${code || "world"}`)}</span>
              {picked && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
            </button>;
          })}
        </div>
        {country === elsewhere && <input value={place} maxLength={maxPlace} aria-label={t("year.place")} placeholder={t("year.placePlaceholder")}
          autoComplete="country-name" onChange={(event) => onChange({ place: event.target.value })} />}
        <p className="field-note" role="status">{t(country === "" ? "year.countryHint.world" : country === elsewhere ? "year.countryHint.other" : "year.countryHint")}</p>
      </div>
      <div className="topic-picker area-picker" role="group" aria-labelledby="year-areas">
        <div className="topic-picker-top">
          <span id="year-areas" className="field-label">{t("year.areas")}</span>
          <button type="button" className="text-button" disabled={!none && on.length === yearAreas.length}
            onClick={() => onChange({ areas: yearAreas })}>{t("year.selectAll")}</button>
        </div>
        <div className="topic-grid">
          {yearAreas.map((area) => {
            const picked = on.includes(area) && !none;
            const Icon = areaIcons[area];
            return <button type="button" key={area} aria-pressed={picked}
              onClick={() => onChange({ areas: yearAreas.filter((other) => other === area ? !picked : !none && on.includes(other)) })}>
              <Icon size={22} weight={picked ? "fill" : "regular"} aria-hidden="true" />
              <span>{t(`year.area.${area}`)}</span>
              {picked && <Check size={16} weight="bold" className="topic-check" aria-hidden="true" />}
            </button>;
          })}
        </div>
        <p className="field-note" role="status">{t(none ? "year.areas.none" : on.length === yearAreas.length ? "year.areas.all" : "year.areas.some")}</p>
      </div>
    </>
  );
}

// A live summary of the next quiz. The editor replaces it with the actual questions once they are ready.
export function YearPreview({ country, place, areas, difficulty, busy, headingRef }) {
  const { t } = useLanguage();
  const location = country === elsewhere && place.trim() ? place.trim() : t(`year.country.${country || "world"}`);
  return (
    <>
      <div className="preview-placeholder year-preview" data-busy={busy ? "" : undefined}>
        <div className="year-preview-title">
          <GameArt format="year" size={40} />
          <h2 ref={headingRef} tabIndex={-1}>{t("year.title")}</h2>
        </div>
        <ul>
          <li><MapPin size={22} aria-hidden="true" />{location}</li>
          <li><Stack size={22} aria-hidden="true" />{areas.map((area) => t(`year.area.${area}`)).join(" · ")}</li>
          <li><ChartBar size={22} aria-hidden="true" />{t("editor.difficulty")} · {t(`difficulty.${difficulty}`)}</li>
        </ul>
      </div>
      <h3 className="year-how">{t("common.rules")}</h3>
      <p>{t("year.howTo")}</p>
      <p className="field-note">{t("year.worthHint")}</p>
    </>
  );
}
