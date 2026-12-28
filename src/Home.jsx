import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, Champagne, Cheers, Clock, DiceFive, LinkSimple, Shuffle, UsersThree, X } from "@phosphor-icons/react";
import { letterWidth } from "./DragonArt.jsx";
import { GameArt } from "./GameArt.jsx";
import { FeedbackFoot } from "./Feedback.jsx";
import { useLanguage } from "./Language.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
import { motionOff } from "./motion.mjs";
import { drinkingFormats, groupSlugs, pagePath, plainClick, pressLink } from "./pages.mjs";
import { inSeason, seasonalFormats } from "./seasons.mjs";
import { catalogGroups, gameDetails, gamesForSize, isNewGame, pickGame } from "./catalog.mjs";
import { PlayerPicker } from "./PlayerPicker.jsx";

function DrinkNote() {
  const { t } = useLanguage();
  return <span className="drink-note">
    <Cheers size={18} weight="duotone" aria-hidden="true" />
    {t("home.group.party")}
  </span>;
}

function GameMeta({ format, showDrinks, showPlayers = false }) {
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

function GamePicker({ formats, size, setSize, onCreate, onGroup }) {
  const { t, language } = useLanguage();
  const dialog = useRef(null);
  const [pick, setPick] = useState(null);
  const options = gamesForSize(formats, size);
  const name = pick && t(`format.${pick}.name`);
  function resize(value) {
    setSize(value);
    const pool = gamesForSize(formats, value);
    if (!pool.includes(pick)) setPick(pickGame(pool));
  }
  return <>
    <button className="pick-game" type="button" aria-haspopup="dialog" onClick={() => {
      setPick(pickGame(options, pick));
      dialog.current.showModal();
    }}>
      <DiceFive size={24} weight="duotone" aria-hidden="true" />{t("home.pick")}
    </button>
    <dialog ref={dialog} className="account-dialog game-picker" aria-label={t("home.pick")}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div>
        <header><h2>{t("home.pick")}</h2>
          <button type="button" className="icon-button" aria-label={t("account.close")} onClick={() => dialog.current.close()}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        <PlayerPicker value={size} onChange={resize} />
        <div className="picked-game" aria-live="polite" aria-atomic="true">
          {pick ? <div key={pick}>
            <GameArt format={pick} />
            <h3>{name}</h3>
            <p>{t(`format.${pick}.tagline`)}</p>
            <GameMeta format={pick} showDrinks showPlayers />
          </div> : <p>{t("home.noMatch", { count: size })}</p>}
        </div>
        {!pick && <button className="button" type="button" onClick={() => {
          dialog.current.close();
          onGroup("all");
        }}>{t("home.showAll")}</button>}
        {pick && <a className="button" href={pagePath(language, { format: pick })} onKeyDown={pressLink}
          aria-label={t("home.makeGame", { game: name })} onClick={(event) => {
            if (!plainClick(event)) return;
            event.preventDefault();
            dialog.current.close();
            onCreate(pick, size);
          }}>
          {t("home.make")} <ArrowRight size={20} aria-hidden="true" />
        </a>}
        {options.length > 1 && <button className="button button-outline" type="button" onClick={() => setPick(pickGame(options, pick))}>
          <Shuffle size={20} aria-hidden="true" /> {t("home.reroll")}
        </button>}
      </div>
    </dialog>
  </>;
}

// What the badge on a season's game says, and its little picture.
const seasonBadges = { newYear: { text: "home.newYear", icon: Champagne } };

function SeasonBadge({ format }) {
  const { t } = useLanguage();
  const badge = seasonBadges[seasonalFormats[format]];
  if (!badge) return null;
  const Icon = badge.icon;
  return <p className="season-badge" data-season={seasonalFormats[format]}><Icon size={15} weight="bold" aria-hidden="true" />{t(badge.text)}</p>;
}

// A heading's words one by one, so they can arrive one after another. A language written without spaces
// arrives as one piece.
function Words({ text, from = 0 }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={index}>{index > 0 && " "}<span className="word" style={{ "--word": from + index }}>{word}</span></Fragment>
  ));
}

// Stars that twinkle in the blue above the table. Places are in hundredths of the picture.
const sparks = [
  { x: 63, y: 6, size: 1.1, wait: 0 },
  { x: 89, y: 12, size: .7, wait: 1.4 },
  { x: 73, y: 20, size: .9, wait: 2.6 },
  { x: 97, y: 24, size: .8, wait: .8 },
  { x: 56, y: 28.5, size: .6, wait: 3.3 },
  { x: 95.5, y: 43.5, size: .7, wait: 2 },
];

// The picture leans a little away from a mouse, so the table seems to have depth. Touch screens keep it still.
function usePointerDrift(target) {
  useEffect(() => {
    const element = target.current;
    if (!element || motionOff() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined;
    let frame = 0;
    let next = null;
    const apply = () => {
      frame = 0;
      element.style.setProperty("--drift-x", next ? next.x.toFixed(3) : "0");
      element.style.setProperty("--drift-y", next ? next.y.toFixed(3) : "0");
    };
    const queue = (value) => {
      next = value;
      frame ||= requestAnimationFrame(apply);
    };
    const move = (event) => {
      const box = element.getBoundingClientRect();
      queue({ x: (event.clientX - box.left) / box.width * 2 - 1, y: (event.clientY - box.top) / box.height * 2 - 1 });
    };
    const rest = () => queue(null);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", rest);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", rest);
    };
  }, [target]);
}

function Hero() {
  const { t } = useLanguage();
  const hero = useRef(null);
  usePointerDrift(hero);
  const first = t("home.hero.line1");
  const last = t("home.hero.line2");
  const firstWords = first.split(" ").length;
  const words = firstWords + last.split(" ").length;
  const sentences = t("home.hero.intro").split(/(?<=[.!?。])\s+/);
  return (
    <section className="hero" ref={hero} style={{ "--words": words }}>
      <div className="hero-copy">
        {/* The longer line sets the size, so the heading keeps to two lines in every language. */}
        <h1 tabIndex={-1} data-page-heading style={{ "--letters": Math.max(letterWidth(first), letterWidth(last)) }}>
          <span className="hero-line"><Words text={first} /></span>{" "}
          <span className="hero-line hero-line--marked">
            <Words text={last} from={firstWords} />
            <svg className="hero-underline" viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path pathLength="1" d="M3 9.5 C38 3.5 70 13 108 7.5 S186 4 237 8.5" />
            </svg>
          </span>
        </h1>
        <p>{sentences.map((sentence, index) => (
          <Fragment key={index}>{index > 0 && " "}<span style={{ "--sentence": index }}>{sentence}</span></Fragment>
        ))}</p>
      </div>
      <div className="hero-art" aria-hidden="true">
        {/* The stage is the whole picture, so what moves over it stays on the lamp and the buzzer at any size. */}
        <div className="hero-stage">
          <img src="/art/game-night.webp" width="948" height="1659" alt="" fetchPriority="high" draggable={false} />
          <i className="hero-glow" />
          <i className="hero-buzz" />
          <i className="hero-buzz" />
          <i className="hero-flash" />
          {sparks.map(({ x, y, size, wait }, index) => (
            <i className="hero-spark" key={index} style={{ left: `${x}%`, top: `${y}%`, "--size": size, "--wait": `${wait}s` }} />
          ))}
        </div>
      </div>
    </section>
  );
}

// Now and then one game's picture moves by itself, so the list is alive on a phone too, where nothing hovers.
function useNudge(formats) {
  const [nudged, setNudged] = useState(null);
  const list = formats.join(" ");
  useEffect(() => {
    if (motionOff()) return undefined;
    const games = list.split(" ");
    let last = -1;
    const timer = setInterval(() => {
      // Never while someone is choosing: a picture that moves beside the mouse pulls the eye away.
      if (document.hidden || document.querySelector(".game-gallery:hover")) return;
      let pick = Math.floor(Math.random() * games.length);
      if (pick === last) pick = (pick + 1) % games.length;
      last = pick;
      setNudged({ format: games[pick] });
    }, 4500);
    return () => clearInterval(timer);
  }, [list]);
  return nudged?.format;
}

// The soft light under a mouse on a game's row.
function lightRow(event) {
  if (event.pointerType !== "mouse") return;
  const row = event.target.closest?.(".game-card");
  if (!row) return;
  const box = row.getBoundingClientRect();
  row.style.setProperty("--spot-x", `${Math.round(event.clientX - box.left)}px`);
  row.style.setProperty("--spot-y", `${Math.round(event.clientY - box.top)}px`);
}

// The welcome (the heading word by word, the picture settling) is for arriving at the site; it plays once.
let welcomed = false;

// A game that was left: the library offers the way back to it, or to its results, above the list.
function ResumeCard({ game, onResume }) {
  const { t } = useLanguage();
  const name = t(`format.${game.format}.name`);
  const title = game.game?.title;
  return (
    <article className="resume-card" data-live={game.finished ? undefined : ""} onClick={onResume}>
      <GameArt format={game.format} size={30} />
      <div className="resume-card-body">
        <p className="resume-card-state">{t(game.finished ? "home.resume.done" : "home.resume.live")}</p>
        {/* A game's own title is in the language it was written in. */}
        <h3 lang={title ? gameLanguage(game.game) : undefined}>{title || name}</h3>
        {(title || game.progress) && <p>{[title && name, game.progress].filter(Boolean).join(" · ")}</p>}
      </div>
      <button className="button card-cta">
        {t(game.finished ? "header.results" : "header.resume")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
      </button>
    </article>
  );
}

// A game a friend shared with a link: what it is once it has arrived, and the way to open it in the builder.
function SharedCard({ shared, onOpen, onDismiss }) {
  const { t } = useLanguage();
  const ready = shared.state === "ready";
  const name = ready ? t(`format.${shared.format}.name`) : "";
  return (
    <article className="resume-card shared-card" data-state={shared.state} aria-busy={shared.state === "loading"}>
      {ready ? <GameArt format={shared.format} size={30} />
        : <span className="game-art" aria-hidden="true"><LinkSimple size={30} weight="duotone" /></span>}
      <div className="resume-card-body">
        <p className="resume-card-state">{t("shared.label")}</p>
        {ready ? <>
          <h3 lang={shared.language}>{shared.title.trim() || name}</h3>
          <p>{shared.unsaved ? t("shared.replaces", { game: name }) : name}</p>
        </> : <p className="shared-card-message" role="status">
          {t(shared.state === "loading" ? "shared.loading" : `shared.${shared.state}`)}
        </p>}
      </div>
      <div className="shared-card-actions">
        {ready && <button className="button card-cta" onClick={onOpen}>
          {t("shared.open")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>}
        <button className="icon-button" aria-label={t("shared.dismiss")} onClick={onDismiss}>
          <X size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

// `morph` is the game whose picture a page change carries across: the one just picked, or the one come back from.
// `resume` is the game on this device that was left, if any; `shared` a game a friend's link brought.
//
// A game's button and a group's label are links to their own addresses (src/pages.mjs), so a search engine finds
// every page from the library and a visitor can open one in a new tab. A plain click changes the page as before.
export function Catalog({ onCreate, onGroup, group, morph, kept, groupSize, resume, onResume, shared, onOpenShared, onDismissShared, onFeedback }) {
  const { language, t } = useLanguage();
  const [returning] = useState(welcomed);
  useEffect(() => { welcomed = true; }, []);
  const [date] = useState(() => new Date());
  const [size, setSize] = useState(groupSize);
  const groups = catalogGroups(group, kept, date);
  const visible = groups.flatMap(({ formats }) => formats);
  const nudged = useNudge(visible);
  return (
    <div className="catalog" data-returning={returning ? "" : undefined}>
      <Hero />
      <section className="game-gallery" aria-label={t("home.gallery")} onPointerMove={lightRow}>
        {/* The list is made again when the header shows another group, so its rows arrive afresh. */}
        <div className="gallery-list" key={group}>
          <div className="catalog-heading">
            <h2><Words text={t(`home.heading.${group}`)} /></h2>
            <GamePicker formats={visible} size={size} setSize={setSize} onCreate={onCreate} onGroup={onGroup} />
          </div>
          {shared && <SharedCard shared={shared} onOpen={onOpenShared} onDismiss={onDismissShared} />}
          {resume && <ResumeCard game={resume} onResume={onResume} />}
          {groups.map(({ id, formats }) => (
            <section className={`game-group game-group--${id}`} key={id} aria-labelledby={`group-${id}`}
              id={groupSlugs[id] ?? "new-year-specials"} style={{ "--item-order": visible.indexOf(formats[0]) }}>
              <div className="game-group-label">
                <h3 id={`group-${id}`}>
                  {id === "newYear" ? <><Champagne size={24} weight="duotone" aria-hidden="true" />{t("home.specials")}</> :
                  <a href={pagePath(language, { group: id })} onClick={(event) => {
                    if (!plainClick(event)) return;
                    event.preventDefault();
                    onGroup(id);
                  }}>{t(`header.${id}`)}</a>}
                </h3>
                {id === "party" && <p><DrinkNote /></p>}
              </div>
              {formats.map((format) => {
                const name = t(`format.${format}.name`);
                // The whole row opens the game; the button is what a keyboard and a screen reader use.
                return <article className="game-card" key={format} aria-label={name} style={{ "--item-order": visible.indexOf(format) }}
                  data-nudge={nudged === format ? "" : undefined} onClick={(event) => {
                    // A click that asks for a new tab is the link's own business.
                    if (!plainClick(event)) return;
                    event.preventDefault();
                    onCreate(format);
                  }}>
                  <GameArt format={format} morph={morph === format} />
                  <div className="game-card-body">
                    {id !== "newYear" && seasonalFormats[format] && inSeason(format, date) && <SeasonBadge format={format} />}
                    <h4>{name}{isNewGame(format, date) && <> <span className="new-game-badge">{t("home.new")}</span></>}</h4>
                    <p>{t(`format.${format}.tagline`)}</p>
                    <GameMeta format={format} showDrinks={id !== "party"} />
                  </div>
                  <a className="button card-cta" href={pagePath(language, { format })} draggable={false}
                    aria-label={t("home.makeGame", { game: name })} onKeyDown={pressLink}>
                    {t("home.make")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
                  </a>
                </article>;
              })}
            </section>
          ))}
          <FeedbackFoot onOpen={onFeedback} />
        </div>
      </section>
    </div>
  );
}
