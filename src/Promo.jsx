import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Champagne, X } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";
import { pagePath, plainClick, pressLink } from "./pages.mjs";
import { seasonPromo } from "./seasons.mjs";
import { readSaved, save } from "./storage.mjs";

// The host asked for a little pop-up in the library that says the New Year's quiz is there ("have you tried our
// New Year's quiz"), since a visitor would otherwise not know. It first stood in a corner, on the picture or on a
// row of the list, and the host asked for it in the middle of the screen instead, to be answered and gone. A
// device that has answered it, either way, does not get it again for that quiz.
const promoKey = "roundcraft.promo.1";
const seen = (id) => readSaved(promoKey, null) === id;

// The visitor found the game the pop-up points at, by the pop-up or by its row in the list.
export function promoOpened(format) {
  const promo = seasonPromo();
  if (promo?.format === format) save(promoKey, promo.id);
}

// The first library of a visit plays its welcome, so the pop-up waits for it; later it comes sooner.
let arrivedBefore = false;

// It lies over the whole page, so it never comes up while the visitor is doing something: not until the page has
// been left alone for a moment, and not over another panel or the language menu.
const quietTime = 1200;
const stirs = ["pointerdown", "keydown", "scroll"];
const occupied = () => document.querySelector("dialog[open], .language-toggle[aria-expanded='true']");

// A tap this soon after the pop-up has come up was meant for what was there before it.
const settleTime = 400;

export function SeasonPromo({ onOpen }) {
  const { language, t } = useLanguage();
  const [promo] = useState(() => seasonPromo());
  const [shown, setShown] = useState(false);
  const dialog = useRef(null);
  const heading = useRef(null);
  const shownAt = useRef(0);
  const label = useId();
  const about = useId();

  useEffect(() => {
    if (!promo || seen(promo.id)) return undefined;
    let due = performance.now() + (arrivedBefore ? 900 : 2400);
    arrivedBefore = true;
    let timer = 0;
    const stir = () => { due = Math.max(due, performance.now() + quietTime); };
    const come = () => {
      const left = due - performance.now();
      if (left > 0 || occupied()) timer = setTimeout(come, Math.max(left, 300));
      else setShown(true);
    };
    timer = setTimeout(come, due - performance.now());
    for (const name of stirs) window.addEventListener(name, stir, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      for (const name of stirs) window.removeEventListener(name, stir, { capture: true });
    };
  }, [promo]);

  useEffect(() => {
    const element = dialog.current;
    if (!shown || !element || element.open) return;
    element.showModal();
    shownAt.current = performance.now();
    // The focus is on the question, not on a button, so a key still held answers nothing.
    heading.current?.focus();
  }, [shown]);

  if (!promo || !shown) return null;
  const settled = () => performance.now() - shownAt.current > settleTime;
  // Every way out ends here: the X, "Not now", a tap beside the card, Escape and a phone's own Back.
  const closed = () => {
    save(promoKey, promo.id);
    setShown(false);
  };
  const close = () => { if (settled()) dialog.current?.close(); };
  // A click that asks for a new tab is the link's own business.
  const open = (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (!settled()) return;
    save(promoKey, promo.id);
    onOpen(promo.format);
  };
  return (
    <dialog ref={dialog} className="account-dialog season-promo" aria-labelledby={label} aria-describedby={about} onClose={closed}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="season-promo-sheet">
        <p className="season-badge"><Champagne size={15} weight="bold" aria-hidden="true" />{t("home.newYear")}</p>
        <h2 id={label} ref={heading} tabIndex={-1}>{t(`promo.${promo.format}.title`)}</h2>
        <p id={about} className="season-promo-text">{t(`format.${promo.format}.tagline`)}</p>
        <div className="season-promo-actions">
          <a className="button" href={pagePath(language, { format: promo.format })} draggable={false} onClick={open} onKeyDown={pressLink}>
            {t("promo.try")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </a>
          <button type="button" className="button button-outline" onClick={close}>{t("promo.later")}</button>
        </div>
        <button type="button" className="icon-button season-promo-close" aria-label={t("promo.close")} onClick={close}>
          <X size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
