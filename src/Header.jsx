import { useLayoutEffect, useRef } from "react";
import { Lightbulb, SquaresFour, UsersThree, Wine } from "@phosphor-icons/react";
import { AccountButton } from "./Account.jsx";
import { GameJourney } from "./GameFeedback.jsx";
import { LanguageMenu, useLanguage } from "./Language.jsx";
import { pagePath, plainClick, pressLink } from "./pages.mjs";

// What the library can show: every game, or one of its three groups.
const tabs = [
  { id: "all", icon: SquaresFour },
  { id: "social", icon: UsersThree },
  { id: "trivia", icon: Lightbulb },
  { id: "party", icon: Wine },
];

// The library's switch: a thumb slides to the group shown. Each tab is as wide as its words, so the thumb is
// measured from the picked tab instead of assuming equal parts.
function LibraryTabs({ group, onPick }) {
  const { language, t } = useLanguage();
  const list = useRef(null);

  useLayoutEffect(() => {
    const element = list.current;
    const place = () => {
      const picked = element.querySelector("[aria-pressed='true']");
      if (!picked) return;
      element.style.setProperty("--thumb-x", `${picked.offsetLeft}px`);
      element.style.setProperty("--thumb-wide", `${picked.offsetWidth}px`);
    };
    place();
    // The thumb only slides once it has a place to slide from, so it does not fly in from the edge on arrival.
    const ready = requestAnimationFrame(() => element.setAttribute("data-ready", ""));
    if (typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(ready);
    // A font that arrives late or a window that changes moves the tabs, and the thumb with them.
    const watch = new ResizeObserver(place);
    watch.observe(element);
    for (const tab of element.children) watch.observe(tab);
    return () => {
      cancelAnimationFrame(ready);
      watch.disconnect();
    };
  }, [group, language]);

  return (
    <nav className="library-tabs" ref={list} aria-label={t("header.categories")}>
      {tabs.map(({ id, icon: Icon }) => (
        <button key={id} aria-pressed={group === id} onClick={() => onPick(id)}>
          <Icon size={18} weight={group === id ? "fill" : "regular"} aria-hidden="true" />
          <span>{t(`header.short.${id}`)}</span>
        </button>
      ))}
    </nav>
  );
}

// The top of every page: the logo, then the library's switch on the home page or the steps of the game being
// made anywhere else, then the account and the language. `journey` is null on the home page.
export function SiteHeader({ group, journey, onHome, onGroup }) {
  const { language, t } = useLanguage();
  return (
    <header className="site-header">
      <div className="brand-lockup">
        {/* A link to the library's own address; a plain click shows the library without loading the site again. */}
        <a className="wordmark" href={pagePath(language)} draggable={false} aria-label={t(journey ? "common.allGames" : "header.home")} onKeyDown={pressLink} onClick={(event) => {
          if (!plainClick(event)) return;
          event.preventDefault();
          onHome();
        }}>
          <svg className="brand-symbol" viewBox="0 0 64 68" fill="none" aria-hidden="true">
            <defs>
              <mask id="brand-again" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="68">
                <path fill="white" d="M0 0h64v68H0z" />
                <g className="brand-arrow">
                  <path d="M47 36a13 13 0 1 1-7-10" stroke="black" strokeWidth="5" strokeLinecap="round" />
                  <path d="m40 19 7 9-11 3" fill="black" stroke="black" strokeWidth="2" strokeLinejoin="round" />
                </g>
              </mask>
            </defs>
            <g className="brand-card-back">
              <rect x="6" y="5" width="41" height="53" rx="8" transform="rotate(-15 26.5 31.5)" fill="#315f9c" />
            </g>
            <g className="brand-card-front">
              <rect x="16" y="13" width="43" height="52" rx="8" transform="rotate(10 37.5 39)" fill="#f7f5ef" stroke="#f7f5ef" strokeWidth="4" />
              <rect x="16" y="13" width="43" height="52" rx="8" transform="rotate(10 37.5 39)" fill="#152f58" mask="url(#brand-again)" />
            </g>
          </svg>
          <span className="brand-name" aria-hidden="true">one more</span>
          {journey && <span className="games-home">{t("common.allGames")}</span>}
        </a>
      </div>
      {journey ? <GameJourney {...journey} /> : <LibraryTabs group={group} onPick={onGroup} />}
      <div className="header-tools">
        <AccountButton />
        <LanguageMenu />
      </div>
    </header>
  );
}
