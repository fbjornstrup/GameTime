import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bicycle, Briefcase, Check, Coffee, Confetti, DeviceMobile, DiceFive, DiscoBall, Eye, EyeSlash, FilmSlate, ForkKnife,
  GameController, Ghost, GlobeHemisphereWest, Hand, Key, Leaf, LockSimple, MapPin, MaskHappy, MusicNotes, PaintBrush, PawPrint, PencilSimple,
  SmileyNervous, SoccerBall, Star, Storefront, TShirt, UsersThree,
} from "@phosphor-icons/react";
import { BackButton, Segmented, Stepper } from "./Controls.jsx";
import { Celebration } from "./GameFeedback.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyRoster } from "./PartyGame.jsx";
import { readRoster } from "./party.mjs";
import { cardWord, customPairs, customWords, maxPlayers, minPlayers, packs, phaseOf, verdict } from "./impostor.mjs";

const symbols = {
  mix: DiceFive, custom: PencilSimple,
  food: ForkKnife, drinks: Coffee, places: MapPin, world: GlobeHemisphereWest, things: Key, animals: PawPrint, jobs: Briefcase, sports: SoccerBall,
  people: Star, screen: FilmSlate, characters: MaskHappy, music: MusicNotes, brands: Storefront, clothes: TShirt, body: Hand, transport: Bicycle,
  nature: Leaf, parties: Confetti, night: DiscoBall, hobbies: PaintBrush, games: GameController, tech: DeviceMobile, moments: SmileyNervous, myths: Ghost,
};

// A masked raccoon in a tilted hat. The same picture appears on every private card.
function Sleuth() {
  return <svg className="sleuth" viewBox="0 0 310 200" fill="none" aria-hidden="true">
    <g fill="#ffd46a">
      <circle cx="158" cy="108" r="87" />
      <path d="M37 68q2 15 15 17-13 1-15 17-3-15-16-17 13-2 16-17m222-38q2 12 13 14-11 2-13 14-2-12-13-14 11-2 13-14M63 24q1 8 9 10-8 1-9 10-1-9-9-10 8-2 9-10m210 99q2 14 14 15-12 2-14 16-2-14-14-16 12-1 14-15"/>
    </g>
    <g stroke="#101c50" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#fa8364" d="M63 197q20-48 94-48t94 48Z"/>
      <path fill="#ffb394" d="m99 146-24 23 32 6-9 12 36 10-15-41m85-13 28 24-29 8 11 13-32 9 6-41"/>
      <g transform="rotate(-6 155 108)">
        <path fill="#95b5ee" d="M97 108Q65 78 77 48q32 0 49 32m61 0q28-33 53-26 5 31-30 55"/>
        <path fill="#ffab98" d="m86 63 18 15-12 5zm140 4-24 14 15 7z"/>
        <path fill="#9dbbf4" d="M91 96q17-42 64-41 48 0 66 44l19 11-9 3 12 16q-11 23-45 33l-43 16-44-13q-27-7-46-36l14-15-10-3z"/>
        <path fill="#fff4dd" stroke="none" d="M69 130q20 30 55 36l31 10 38-15q34-9 47-31l-39-5-45-39-37 34z"/>
        <path fill="#14265b" d="M76 126q29-36 59-17l19 14 21-14q34-20 58 16-34 34-77 21-47 13-80-20Z"/>
        <g fill="#fff8e6" stroke="none">
          <ellipse cx="121" cy="125" rx="17" ry="13"/><ellipse cx="189" cy="125" rx="17" ry="13"/>
        </g>
        <g className="sleuth-eyes" fill="#101c50" stroke="none">
          <circle cx="127" cy="125" r="9"/><circle cx="195" cy="125" r="9"/>
          <path stroke="white" d="M130 122h.5m67 0h.5"/>
        </g>
        <path fill="#fff5df" stroke="none" d="M125 151q29-39 60 0l-30 23z"/>
        <path fill="#101c50" d="M144 140q11-4 22 0-2 10-11 10t-11-10"/>
        <path d="M155 150q9 13 20 0m-20 0q-10 11-16 4m-37-11-31 6m33 1-24 12m129-19 31 7m-32 0 22 13"/>
        <path fill="#213997" d="m97 80 14-48q6-15 24-7l19 6 29-8q15-3 19 10l10 47z"/>
        <path fill="#fa8364" d="m99 63 111-1 4 18H96z"/>
        <path fill="#304dbe" d="M61 80q88-12 189 0-16 18-96 15-71-1-93-15Z"/>
        <path stroke="#6786ea" d="m118 52 4-15 11 2"/>
      </g>
    </g>
  </svg>;
}

export function ImpostorSetup({ roster, onRosterChange, playerCount, onPlayerCountChange, draft, onUpdate, onBack, onStart, restart }) {
  const { t } = useLanguage();
  const { pack = "mix", text = "", hint = "", hidden = false, pairs = "" } = draft ?? {};
  const change = (patch) => onUpdate((previous) => ({ ...previous, ...patch }));
  const count = Math.max(minPlayers, Math.min(maxPlayers, playerCount));
  const { names, error } = readRoster(roster, count, (number) => t("roster.player", { number }));
  const custom = pack !== "custom" ? [] : hidden ? customPairs(pairs) : customWords(text);
  const wordError = pack !== "custom" ? "" : custom.some((word) => word.length > 40) ? t("imp.long")
    : custom.length < 4 || custom.length > 50 ? t(hidden ? "imp.pairError" : "imp.count", { count: custom.length }) : "";
  const sizeError = names.length < minPlayers || names.length > maxPlayers;
  const problem = sizeError ? t("imp.size") : error ? t(`roster.error.${error}`) : wordError;
  const choice = (key) => {
    const Icon = symbols[key];
    return <button type="button" key={key} aria-pressed={pack === key} onClick={() => change({ pack: key })}>
      <Icon size={23} weight="duotone" aria-hidden="true" />
      <span>{t("imp." + key)}{key === "mix" && <small>{t("imp.mixHint", { count: packs.length })}</small>}</span>
    </button>;
  };
  return <div className="standard-page spy-setup">
    <section className="spy-intro">
      <div className="spy-banner">
        <div><h1 data-page-heading tabIndex={-1}>{t("format.impostor.name")}</h1>
          <p>{t("imp.meta")}</p></div>
        <Sleuth />
      </div>
      <Segmented label={t("imp.mode")} value={hidden} onChange={(hidden) => change({ hidden })}
        options={[{ value: false, label: t("imp.classic") }, { value: true, label: t("imp.hidden") }]} />
      <ol aria-live="polite">{[hidden ? "hiddenRules" : "rules", hidden ? "hiddenClues" : "rulesClues", "rulesVote"].map((key) => <li key={key}>{t("imp." + key)}</li>)}</ol>
    </section>
    <form className="panel" onSubmit={(event) => {
      event.preventDefault();
      if (!problem) onStart(names, { pack, hidden, custom, hint: pack === "custom" ? hint.trim() : "" });
    }}>
      <h2>{t("common.whoIsPlaying")}</h2>
      <PartyRoster value={roster} onChange={onRosterChange} error={!sizeError && error} />
      {roster.trim() && !problem && <p className="spy-order">{t("imp.clueOrder")}</p>}
      {!roster.trim() && <Stepper label={t("common.players")} min={minPlayers} max={maxPlayers} value={count} onChange={onPlayerCountChange} />}
      <fieldset><legend>{t("imp.pack")}</legend>
        {/* The mix first, since it is what most tables want, then the group's own words, then one category alone. */}
        <div className="spy-grid">{["mix", "custom"].map(choice)}</div>
        {pack === "custom" && <>
          <label>{t(hidden ? "imp.pairs" : "imp.words")}
            <textarea rows={3} maxLength={2100} autoComplete="off" autoFocus value={hidden ? pairs : text}
              onChange={(e) => change({ [hidden ? "pairs" : "text"]: e.target.value })} />
          </label>
          <label><span>{t(hidden ? "imp.pairHint" : "imp.hint")} <small>{t("common.optional")}</small></span>
            <input maxLength={40} autoComplete="off" value={hint} onChange={(e) => change({ hint: e.target.value })} />
          </label>
        </>}
        <div className="spy-grid spy-packs">{packs.map(choice)}</div>
      </fieldset>
      <div className="go-dock">
        <p className={problem ? "dock-note" : "dock-note dock-note--hint"} role="status">
          {problem || t("common.playerCount", { count: names.length }) + " · " + t("imp." + pack)}
        </p>
        <BackButton label={t("common.allGames")} onClick={onBack} />
        <button type="submit" className={restart ? "button button-outline" : "button"} disabled={Boolean(problem)}>{t(restart ? "table.startNew" : "imp.deal")} <ArrowRight aria-hidden="true" /></button>
      </div>
    </form>
  </div>;
}

export function ImpostorGame({ session, onAction, onReplay, nextGame, onChange, onBack }) {
  const { t } = useLanguage();
  const { players, step, spy, word, starter, category, counts, hidden, oddWord } = session;
  const phase = phaseOf(session);
  const voting = phase === "vote";
  const tracking = phase === "clues";
  const clue = session.clue ?? 0;
  const lastClue = clue === players.length - 1;
  const speaker = players[(starter + clue) % players.length];
  const privateTurn = voting || phase === "cards";
  const index = voting ? step - players.length - 1 : step;
  const name = players[index];
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(null);
  const heading = useRef(null);
  const entered = useRef(0);
  // Remounted on every handover. Never store whether the card is face up, even on a reload.
  useLayoutEffect(() => {
    const cover = () => { setOpen(false); setChoice(null); };
    window.addEventListener("blur", cover);
    window.addEventListener("pagehide", cover);
    document.addEventListener("visibilitychange", cover);
    return () => {
      window.removeEventListener("blur", cover);
      window.removeEventListener("pagehide", cover);
      document.removeEventListener("visibilitychange", cover);
    };
  }, []);
  useLayoutEffect(() => {
    entered.current = performance.now();
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [open, clue]);
  function moveClue(delta) {
    if (performance.now() - entered.current >= 400) onAction({ type: "moveClue", step, clue: clue + delta });
  }
  function next() {
    if (performance.now() - entered.current < 400) return;
    if (privateTurn && !open) setOpen(true);
    else onAction({ step, type: phase, suspect: choice });
  }
  const { caught, tie } = verdict(session);
  const done = phase === "done";
  const personal = cardWord(session, index);
  const title = privateTurn ? !open ? name : voting ? t(hidden ? "imp.hiddenSuspect" : "imp.suspect") : personal ?? t("imp.spy")
    : tracking ? t(clue ? "imp.clueNow" : "imp.start", { name: speaker })
    : done ? t(caught ? "imp.caught" : "imp.escape") : t("imp.verdict");
  const label = privateTurn ? open ? t("imp.private", { name }) : t("imp.pass")
    : t(phase === "clues" ? "imp.talk" : "format.impostor.name");
  const action = voting ? open ? "confirm" : "ballot" : phase === "cards" ? open ? "hide" : "show"
    : phase === "clues" ? "begin" : "reveal";
  const Icon = !privateTurn ? UsersThree : voting ? open ? Check : LockSimple : open ? EyeSlash : Eye;
  return <div className="standard-page spy-play">
    <nav><button className="text-button" onClick={onBack}>{t("common.back")}</button>
      <strong>{privateTurn ? t(voting ? "imp.vote" : "imp.cards") + " · " + (index + 1) + " / " + players.length : t("format.impostor.name")}</strong>
    </nav>
    <section className="panel spy-table" data-phase={phase} data-open={open || undefined}>
      {done && <Celebration />}
      {!(open && voting) && <div className="spy-scene"><Sleuth /></div>}
      <div className="spy-content" key={String(open)}>
        <p className="spy-label">{label}</p>
        <h1 data-page-heading tabIndex={-1} ref={heading} lang={open && !voting && personal ? session.language : undefined}>{title}</h1>
        {privateTurn && !open && <p>{t("imp.alone")}</p>}
        {open && !voting && <>
          {/* A group's own words without a category: the button's name ("Our words") stood there as if it were one. */}
          <strong className="spy-category" lang={session.hint ? session.language : undefined}>{session.hint || t(category === "custom" ? "imp.ownWords" : "imp." + category)}</strong>
          <p>{t(hidden ? "imp.hiddenCard" : personal ? "imp.remember" : "imp.bluff")}</p>
        </>}
        {tracking && <>
          <p>{t(lastClue ? hidden ? "imp.hiddenLast" : "imp.lastClue" : "imp.clues")}</p>
          <div className="clue-order" aria-label={t("imp.talk")} role="group">
            <button type="button" className="icon-button" disabled={!clue} aria-label={t("imp.clueBack")} onClick={() => moveClue(-1)}>
              <ArrowLeft size={20} weight="bold" aria-hidden="true" />
            </button>
            <strong>{clue + 1} / {players.length}</strong>
            <button type="button" className={lastClue ? "button button-outline" : "button"} disabled={lastClue} onClick={() => moveClue(1)}>
              {t("imp.clueNext")} <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </>}
        {tracking && lastClue && hidden && <button type="button" className="button button-outline" onClick={() => {
          if (performance.now() - entered.current >= 400) onAction({ step, type: "anotherLap" });
        }}>{t("imp.lap")}</button>}
        {voting && open && <div className="spy-grid" role="group" aria-label={title}>
          {players.map((person, i) => i !== index && <button type="button" key={i} aria-pressed={choice === i} onClick={() => setChoice(i)}>
            {choice === i && <Check weight="bold" aria-hidden="true" />}{person}
          </button>)}
        </div>}
        {phase === "verdict" && <p>{t("imp.together")}</p>}
        {done ? <>
          <h2>{t("imp.was", { name: players[spy] })}</h2>
          {tie && <p>{t("imp.tie")}</p>}
          <p>{t(hidden ? "imp.groupWord" : "imp.word")} · <strong lang={session.language}>{word}</strong></p>
          {hidden && <p>{t("imp.oddWord")} · <strong lang={session.language}>{oddWord}</strong></p>}
          <ol className="spy-tally">
            {players.map((person, i) => ({ person, count: counts[i], i })).sort((a, b) => b.count - a.count).map(({ person, count, i }) =>
              <li key={i} data-spy={i === spy || undefined}><span>{person}</span><meter min={0} max={players.length - 1} value={count} aria-label={person} /><span className="spy-count">{t("imp.votes", { count })}</span></li>)}
          </ol>
          <button type="button" className="button" onClick={onReplay}>{t("imp.again")} <ArrowRight aria-hidden="true" /></button>
          {nextGame}
          <button type="button" className="text-button" onClick={onChange}>{t("imp.change")}</button>
        </> : <button type="button" className={tracking && !lastClue ? "button button-outline" : "button"}
          disabled={voting && open && choice === null} onClick={next}>
          <Icon size={23} weight="bold" aria-hidden="true" />{t(tracking && !lastClue ? "imp.skipVote" : "imp." + action)}
        </button>}
      </div>
    </section>
  </div>;
}
