import { useEffect, useRef, useState } from "react";
import { ArrowRight, Champagne, X } from "@phosphor-icons/react";
import { useLanguage } from "./Language.jsx";
import { pagePath, plainClick, pressLink } from "./pages.mjs";
import { seasonPromo } from "./seasons.mjs";
import { readSaved, save } from "./storage.mjs";

// The host asked for a little pop-up in the library that says the New Year's quiz is there ("have you tried our
// New Year's quiz"), since a visitor would otherwise not know. It comes once the library has arrived, stays until
// it is closed or followed, and a device that did either does not get it again for that quiz.
const promoKey = "roundcraft.promo.1";
const seen = (id) => readSaved(promoKey, null) === id;

// The visitor found the game the pop-up points at, by the pop-up or by its row in the list.
export function promoOpened(format) {
  const promo = seasonPromo();
  if (promo?.format === format) save(promoKey, promo.id);
}

// The first library of a visit plays its welcome, so the pop-up waits for it; later it comes sooner.
let arrivedBefore = false;

export function SeasonPromo({ onOpen }) {
  const { language, t } = useLanguage();
  const [promo] = useState(() => seasonPromo());
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (!promo || seen(promo.id)) return undefined;
    const timer = setTimeout(() => { shownAt.current = Date.now(); setShown(true); }, arrivedBefore ? 900 : 2400);
    arrivedBefore = true;
    return () => clearTimeout(timer);
  }, [promo]);
  if (!promo || !shown) return null;
  // The pop-up comes up over the list: a tap that was on its way to a game there does not open the quiz or close
  // the pop-up.
  const settled = () => Date.now() - shownAt.current > 400;
  const close = (event) => {
    event.stopPropagation();
    if (!settled()) return;
    save(promoKey, promo.id);
    setShown(false);
  };
  // The whole card opens the quiz; the button is what a keyboard and a screen reader use, and a click that asks
  // for a new tab is the link's own business.
  const open = (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (!settled()) return;
    save(promoKey, promo.id);
    onOpen(promo.format);
  };
  return (
    <aside className="season-promo" aria-label={t("home.newYear")} onClick={open}>
      <p className="season-badge"><Champagne size={15} weight="bold" aria-hidden="true" />{t("home.newYear")}</p>
      <button className="icon-button season-promo-close" aria-label={t("promo.close")} onClick={close}>
        <X size={18} weight="bold" aria-hidden="true" />
      </button>
      <h2>{t(`promo.${promo.format}.title`)}</h2>
      <p className="season-promo-text">{t(`format.${promo.format}.tagline`)}</p>
      <a className="button card-cta" href={pagePath(language, { format: promo.format })} draggable={false} onKeyDown={pressLink}>
        {t("promo.try")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
      </a>
    </aside>
  );
}
