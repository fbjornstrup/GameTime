import { useEffect, useId, useRef, useState } from "react";
import {
  Champagne, Check, Drop, Gavel, Gift, HandPalm, Handshake, ListBullets, Wine,
} from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";
import { drinkLevels } from "./party.mjs";

// How full each level's glass is. A dry night has no liquid: its glass is turned upside down.
const fills = { dry: 0, aperitif: 0.36, house: 0.68, last: 1 };

export const twistIcons = {
  cheers: Champagne, give: Gift, buddy: Handshake, rule: Gavel,
  categories: ListBullets, table: HandPalm, water: Drop, finish: Wine,
};

export function Glass({ level }) {
  const clip = `glass-${useId().replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg className="glass" data-level={level} viewBox="0 0 40 50" aria-hidden="true" style={{ "--fill": fills[level] }}>
      <defs>
        <clipPath id={clip}><path d="M9 7 L12 42 Q12.3 44 15 44 H25 Q27.7 44 28 42 L31 7 Z" /></clipPath>
      </defs>
      <g className="glass-body">
        <g clipPath={`url(#${clip})`}>
          <rect className="glass-stream" x="18.6" y="0" width="2.8" height="46" />
          <g className="glass-liquid">
            <rect x="6" y="9" width="28" height="37" />
            <rect className="glass-surface" x="6" y="9" width="28" height="2.4" />
          </g>
        </g>
        <path className="glass-foam" d="M8.4 9.4 Q8 5.4 12 6 Q14 2.6 18 5 Q21.5 2 25 5.2 Q29 3.6 30.2 6.4 Q32.6 6.6 31.6 9.4 Z" />
        <path className="glass-outline" d="M7 5 L10.4 42 Q11 46 15 46 H25 Q29 46 29.6 42 L33 5" />
      </g>
    </svg>
  );
}

// The four levels as a row of glasses. Arrow keys move the choice, as in a group of radio buttons.
function Glasses({ value, onChange, labelledBy, autoFocus }) {
  const { t } = useLanguage();
  const group = useRef(null);
  const picked = Math.max(0, drinkLevels.indexOf(value));

  useEffect(() => {
    if (autoFocus) group.current?.querySelector('[aria-checked="true"]')?.focus();
  }, [autoFocus]);

  function move(event) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (picked + step + drinkLevels.length) % drinkLevels.length;
    onChange(drinkLevels[next]);
    group.current?.querySelectorAll("button")[next]?.focus();
  }

  return (
    <div className="drink-glasses" role="radiogroup" aria-labelledby={labelledBy} ref={group} onKeyDown={move}>
      {drinkLevels.map((level, index) => (
        <button type="button" role="radio" key={level} className="drink-option" aria-checked={index === picked}
          tabIndex={index === picked ? 0 : -1} onClick={() => onChange(level)}>
          <Glass level={level} />
          {/* What the level costs stands under its name, so nobody has to pick a glass to find out. */}
          <span>{t(`drinks.level.${level}`)}<small>{t(`drinks.amount.${level}`)}</small></span>
          {index === picked && <Check className="topic-check" weight="bold" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

// The line under the glasses says what the level means in the game it is set for. The card games' line speaks of
// cards and twists, so a game without cards has lines of its own (`game`: "dragon").
const hintKey = (level, game) => game ? `drinks.${game}.${level}` : `drinks.hint.${level}`;

// The setting on a setup screen: the glasses, what the chosen level means, and the house note.
export function DrinkLevel({ value, onChange, game }) {
  const { t } = useLanguage();
  const name = useId();
  return (
    <div className="field drink-level">
      <span id={name} className="field-label">{t("drinks.heading")}</span>
      <Glasses value={value} onChange={onChange} labelledBy={name} />
      <p className="drink-hint" aria-live="polite">{t(hintKey(value, game))}</p>
      {/* A game without cards says "Any card can be passed" in its own words. */}
      <p className="field-note">{t(game && game !== "dares" ? "drinks.fireworks.note" : "drinks.note")}</p>
    </div>
  );
}

// The same choice during a game: a small button in the toolbar that opens the glasses.
export function DrinkLevelMenu({ value, onChange, game }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const toggle = useRef(null);
  const panel = useId();
  const name = useId();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="drink-switch" ref={root} onBlur={(event) => {
      // As with the language menu: a blur with nowhere to go is a tap in Safari, not a reason to close.
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={toggle} type="button" className="drink-toggle" aria-expanded={open} aria-controls={panel}
        aria-label={t("common.labelled", { label: t("drinks.change"), value: t(`drinks.level.${value}`) })} onClick={() => setOpen((previous) => !previous)}>
        <Glass level={value} />
        <span aria-hidden="true">{t(`drinks.level.${value}`)}</span>
      </button>
      <div className="drink-menu" id={panel} hidden={!open}>
        <p id={name} className="field-label">{t("drinks.heading")}</p>
        {open && <Glasses value={value} onChange={onChange} labelledBy={name} autoFocus />}
        <p className="drink-hint" aria-live="polite">{t(hintKey(value, game))}</p>
      </div>
    </div>
  );
}

// The line on a card that says who drinks: as many drops as the card is worth, then the sentence.
export function DrinkLine({ sips, children }) {
  return (
    <p className="drink-line" data-dry={sips ? undefined : ""}>
      {sips > 0 && <span className="sip-drops" aria-hidden="true">
        {Array.from({ length: sips }, (_, index) => <Drop key={index} size={17} weight="fill" style={{ "--order": index }} />)}
      </span>}
      <span>{children}</span>
    </p>
  );
}

// A surprise on a card. `drinks` is what partyDrinks returns; `reader` is whoever reads this card.
export function Twist({ drinks, reader }) {
  const { t } = useLanguage();
  if (!drinks.twist) return null;
  const Icon = twistIcons[drinks.twist];
  return (
    <aside className="twist" data-twist={drinks.twist} aria-label={t("twist.label")}>
      <span className="twist-icon"><Icon size={26} weight="light" aria-hidden="true" /></span>
      <div>
        <p className="twist-name"><small>{t("twist.label")}</small>{t(`twist.${drinks.twist}.name`)}</p>
        <p className="twist-text">{t(`twist.${drinks.twist}.text`, { reader, count: drinks.sips })}</p>
      </div>
    </aside>
  );
}

// Rules from earlier cards that still apply, each with the cards it has left.
export function RulesInForce({ rules }) {
  const { t } = useLanguage();
  if (!rules.length) return null;
  return (
    <div className="rules-strip" role="status">
      <span className="rules-strip-label">{t("rules.inForce")}</span>
      <ul>
        {rules.map(({ twist, reader, from, left }) => {
          const Icon = twistIcons[twist];
          return (
            <li key={`${twist}-${from}`}>
              <Icon size={18} aria-hidden="true" />
              <span>{t(`rules.${twist}`, { reader, count: left })}</span>
              <span className="rule-left" aria-hidden="true">
                {Array.from({ length: 3 }, (_, index) => <i key={index} data-on={index < left ? "" : undefined} />)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
