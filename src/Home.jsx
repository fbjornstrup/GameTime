import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { letterWidth } from "./DragonArt.jsx";
import { GameArt } from "./GameArt.jsx";
import { useLanguage } from "./Language.jsx";
import { dragonFormat } from "./dragon.mjs";
import { motionOff } from "./motion.mjs";
import { truthDareFormat } from "./truth-dare.mjs";

// The library lists the trivia games first and the drinking games after them, each under its own label.
const catalogGroups = [
  { id: "trivia", formats: ["board", "quiz", "connection"] },
  { id: "party", formats: [truthDareFormat, "likely", "never", dragonFormat] },
];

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

function Hero({ heading }) {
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
        <h1 tabIndex={-1} data-page-heading ref={heading} style={{ "--letters": Math.max(letterWidth(first), letterWidth(last)) }}>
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

// `morph` is the game whose picture a page change carries across: the one just picked, or the one come back from.
export function Catalog({ onCreate, group, onGroupChange, morph }) {
  const { t } = useLanguage();
  const [returning] = useState(welcomed);
  useEffect(() => { welcomed = true; }, []);
  const groups = catalogGroups.filter(({ id }) => group === "all" || id === group);
  const visible = groups.flatMap(({ formats }) => formats);
  const nudged = useNudge(visible);
  const heading = useRef(null);
  return (
    <div className="catalog" data-returning={returning ? "" : undefined}>
      <Hero heading={heading} />
      <section className="game-gallery" key={group} aria-label={t("home.gallery")} onPointerMove={lightRow}>
        <div className="catalog-heading">
          <h2><Words text={t(`home.heading.${group}`)} /></h2>
          {group !== "all" && <button className="text-button" onClick={() => {
            onGroupChange("all");
            // This button leaves the page with the filter, so hand focus to the page heading.
            heading.current?.focus({ preventScroll: true });
          }}>{t("home.showAll")}</button>}
        </div>
        {groups.map(({ id, formats }) => (
          <section className={`game-group game-group--${id}`} key={id} aria-labelledby={`group-${id}`}
            id={id === "party" ? "drinking-games" : "trivia-games"} style={{ "--item-order": visible.indexOf(formats[0]) }}>
            <div className="game-group-label">
              <h3 id={`group-${id}`}>{t(`header.${id}`)}</h3>
              {id === "party" && <p>{t("home.group.party")}</p>}
            </div>
            {formats.map((format) => {
              const name = t(`format.${format}.name`);
              // The whole row opens the game; the button is what a keyboard and a screen reader use.
              return <article className="game-card" key={format} aria-label={name} style={{ "--item-order": visible.indexOf(format) }}
                data-nudge={nudged === format ? "" : undefined} onClick={() => onCreate(format)}>
                <GameArt format={format} morph={morph === format} />
                <div className="game-card-body">
                  <h4>{name}</h4>
                  <p>{t(`format.${format}.tagline`)}</p>
                </div>
                <button className="button card-cta" aria-label={t("home.makeGame", { game: name })}>
                  {t("home.make")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </button>
              </article>;
            })}
          </section>
        ))}
      </section>
    </div>
  );
}
