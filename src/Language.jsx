import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Globe } from "@phosphor-icons/react";
import { loadLocale, locale, translator } from "./i18n/index.mjs";
import { languages } from "./i18n/languages.mjs";
import { save } from "./storage.mjs";
import { track } from "./track.mjs";

export const languageKey = "roundcraft.language.1";

const LanguageContext = createContext(null);

// { language, setLanguage, t, content }: the current language code, a way to change it,
// the text lookup, and that language's built-in games.
export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ initial, children }) {
  const [language, setCurrent] = useState(initial);
  const wanted = useRef(initial);

  const value = useMemo(() => {
    async function setLanguage(next) {
      wanted.current = next;
      try {
        await loadLocale(next);
      } catch {
        return; // The language could not be fetched, so the game stays as it is.
      }
      if (wanted.current !== next) return;
      save(languageKey, next);
      if (next !== language) track("language", { detail: { to: next } });
      setCurrent(next);
    }
    return { language, setLanguage, t: translator(language), content: locale(language) };
  }, [language]);

  // The tab's title follows the page as well as the language, so the app sets it (`App` in src/App.jsx).
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function LanguageMenu() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const toggle = useRef(null);
  const list = useId();
  const current = languages.find(({ code }) => code === language);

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

  function choose(code) {
    setOpen(false);
    toggle.current?.focus();
    void setLanguage(code);
  }

  return (
    <div className="language-switch" ref={root} onBlur={(event) => {
      // Safari does not move focus to a button that is tapped, so a blur with nowhere to go is not
      // a reason to close: the menu would vanish before the tap reached it. A tap outside closes it above.
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={toggle} className="language-toggle" aria-label={t("common.labelled", { label: t("header.language"), value: current.name })}
        aria-expanded={open} aria-controls={list} onClick={() => setOpen((previous) => !previous)}>
        <Globe size={20} aria-hidden="true" />
        <span aria-hidden="true">{language.toUpperCase()}</span>
      </button>
      <ul className="language-menu" id={list} hidden={!open} aria-label={t("header.language")}>
        {languages.map(({ code, name }) => (
          <li key={code}>
            <button lang={code} aria-current={code === language ? "true" : undefined} onClick={() => choose(code)}>
              {name}
              {code === language && <Check size={17} weight="bold" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
