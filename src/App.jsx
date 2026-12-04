import { useEffect, useRef, useState } from "react";
import { ArrowCircleRight, ArrowRight, Pause, WaveSine } from "@phosphor-icons/react";
import { Editor } from "./Editor.jsx";
import { GameJourney } from "./GameFeedback.jsx";
import { HostGame } from "./HostGame.jsx";
import { PartyGame, PartySetup } from "./PartyGame.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { TruthDareGame, TruthDareSetup } from "./TruthDare.jsx";
import { createSession, formats, hostAction, maxTeams, playerCounts, splitPlayers, suggestedTeams } from "./game.mjs";
import { createPartySession, isPartyFormat, partyAction } from "./party.mjs";
import { samples } from "./samples.mjs";
import { readSaved, save, savedDraft, savedRoster, savedSession } from "./storage.mjs";
import { createTruthDareSession, truthDareAction, truthDareFormat } from "./truth-dare.mjs";

const sessionKey = "roundcraft.session.1";
const playerKey = "roundcraft.players.1";
const rosterKey = "roundcraft.party-roster.1";
const draftKey = (format) => `roundcraft.draft.1.${format}`;
const defaultTeamNames = Array.from({ length: maxTeams }, (_, index) => `Team ${index + 1}`);

function unusedTeamName(names) {
  return defaultTeamNames.find((name) => !names.some((used) => used.trim().toLowerCase() === name.toLowerCase()));
}

function readSession(fallback) {
  return savedSession(readSaved(sessionKey, fallback));
}

// crypto.randomUUID is missing when the host opens the game over plain HTTP on a local network.
function newSessionId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function finishedSession(session) {
  return Boolean(session && session.completed.length === (session.turnOrder?.length ?? formats[session.format]?.count));
}

function Heading({ children, ...props }) {
  return <h1 tabIndex={-1} data-page-heading {...props}>{children}</h1>;
}

const catalogOrder = [truthDareFormat, "board", "quiz", "likely", "never", "connection"];
const catalogDescriptions = {
  "truth-dare": "One friend. Two choices.", board: "Pick a category. Play for points.",
  quiz: "A quick battle of wits.", likely: "Settle it with a vote.",
  never: "There’s a story in there.", connection: "Three clues. One answer.",
};

function Catalog({ onCreate, onSample, group, onGroupChange }) {
  const [expanded, setExpanded] = useState(truthDareFormat);
  const visible = catalogOrder.filter((format) => group === "all" ||
    (isPartyFormat(format) || format === truthDareFormat) === (group === "party"));
  const selected = visible.includes(expanded) ? expanded : visible[0];
  const heading = useRef(null);
  return (
    <div className="catalog">
      <section className="hero">
        <Heading ref={heading}>Stay for<br />another round.</Heading>
        <p>Pick a game. Add your people. Make it yours.</p>
        <img className="club-hero" src="/art/club-hero.jpg"
          alt="Friends dealing blue playing cards around a candlelit table" fetchPriority="high" />
        <p className="hero-caption">Made for your group, from the first round.</p>
      </section>
      <section className="game-gallery" key={group} aria-label="Choose a game" id="drinking-games">
        <div className="catalog-heading">
          <h2>{group === "all" ? "What are we playing?" : group === "party" ? "A little party spirit." : "A friendly battle of wits."}</h2>
          {group !== "all" && <button className="text-button" onClick={() => {
            onGroupChange("all");
            // This button leaves the page with the filter, so hand focus to the page heading.
            heading.current?.focus({ preventScroll: true });
          }}>All games</button>}
        </div>
        {visible.map((format, index) => {
          const details = formats[format];
          const open = selected === format;
          return <article className={`game-card${open ? " is-selected" : ""}`} key={format}
            style={{ "--item-order": index }} aria-label={details.name}>
            <img className="cover" src={`/art/club-${format}.jpg`} alt="" />
            <div className="game-card-body">
              <button className="game-row-trigger" aria-expanded={open} aria-controls={`actions-${format}`}
                onClick={() => setExpanded(format)}>
                <h3>{details.name}</h3>
                <span>{catalogDescriptions[format]}</span>
                <ArrowCircleRight size={42} weight="thin" aria-hidden="true" />
              </button>
              <div className="game-card-actions" id={`actions-${format}`} inert={!open} aria-hidden={!open}>
                <div className="game-actions-inner">
                <button className="button card-cta" onClick={() => onCreate(format)}
                  aria-label={`Make your own ${details.name}`}>Make your own <ArrowRight size={19} aria-hidden="true" /></button>
                <button className="text-button card-sample" onClick={() => onSample(format)}
                  aria-label={`Try ${details.name} sample`}>Try sample</button>
                </div>
              </div>
            </div>
          </article>;
        })}
      </section>
    </div>
  );
}

function Setup({ format, game, playerCount, onPlayerCountChange, onEdit, onStart, onBack, onEditSample }) {
  const [names, setNames] = useState(defaultTeamNames);
  const [teamPreference, setTeamPreference] = useState(null);
  const addTeamButton = useRef(null);
  const focusAddTeam = useRef(false);
  const maxTeamCount = Math.min(maxTeams, playerCount);
  const teamCount = Math.min(teamPreference ?? suggestedTeams(playerCount), maxTeamCount);
  const activeNames = names.slice(0, teamCount);
  const teamSizes = splitPlayers(playerCount, teamCount);
  const cleanNames = activeNames.map((name) => name.trim());
  const ready = cleanNames.every(Boolean) &&
    new Set(cleanNames.map((name) => name.toLowerCase())).size === cleanNames.length;

  useEffect(() => {
    if (!focusAddTeam.current) return;
    focusAddTeam.current = false;
    addTeamButton.current?.focus();
  }, [teamCount]);

  function addTeam() {
    onEdit();
    if (cleanNames.some((name) => name.toLowerCase() === names[teamCount].trim().toLowerCase())) {
      setNames(names.map((name, index) => index === teamCount ? unusedTeamName(cleanNames) : name));
    }
    setTeamPreference(teamCount + 1);
  }

  function removeTeam(index) {
    onEdit();
    // The pressed button disappears with the last row, or with every Remove button at two teams.
    focusAddTeam.current = index === teamCount - 1 || teamCount === 3;
    const remaining = names.filter((_, position) => position !== index);
    setNames([...remaining, unusedTeamName(remaining)]);
    setTeamPreference(teamCount - 1);
  }

  return (
    <div className="standard-page setup-page">
      <button className="text-button back-link" onClick={onBack}>← Back</button>
      <Heading>Set up teams</Heading>
      <p className="intro">Choose how many people are playing, then name your teams.</p>
      <div className="setup-grid">
        <form className="panel team-form" aria-label="Team setup" onSubmit={(event) => {
          event.preventDefault();
          if (ready) onStart(cleanNames);
        }}>
          <div className="setup-player-settings">
            <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />
            <p className="field-note">{playerCount} players across {teamCount} teams</p>
          </div>
          <div className="section-top">
            <h2>Team names</h2>
            <button type="button" className="button button-outline" ref={addTeamButton} onClick={addTeam}
              disabled={teamCount === maxTeamCount}>
              + Add team
            </button>
          </div>
          {activeNames.map((name, index) => (
            <div className={`team-row team-color-${index}`} key={index}>
              <label>
                <span>Team {index + 1}<small className="team-size">{teamSizes[index]} {teamSizes[index] === 1 ? "player" : "players"}</small></span>
                <input value={name} maxLength={24} required onChange={(event) => {
                  onEdit();
                  setNames(names.map((entry, position) => position === index ? event.target.value : entry));
                }} />
              </label>
              {teamCount > 2 && <button type="button" className="text-button"
                onClick={() => removeTeam(index)} aria-label={`Remove team ${index + 1}`}>Remove</button>}
            </div>
          ))}
          {!ready && <p className="field-note">Give every team a different name.</p>}
          <button className="button" type="submit" disabled={!ready}>Start game</button>
        </form>
        <aside className="panel setup-game" aria-label="Game rules">
          <img src={`/art/club-${format}.jpg`} alt="" />
          <div className="setup-game-copy">
            <h2>{game.title}</h2>
            <p>{formats[format].rules}</p>
            {onEditSample && <button className="text-button" type="button" onClick={onEditSample}>Edit this sample</button>}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function App() {
  const [reduceMotion, setReduceMotion] = useState(() => readSaved("roundcraft.reduced-motion.1", false) === true);
  const [catalogGroup, setCatalogGroup] = useState("all");
  const [screen, setPage] = useState({ page: "home" });
  const [drafts, setDrafts] = useState(() => Object.fromEntries(
    Object.keys(formats).map((format) => [format, savedDraft(format, readSaved(draftKey(format), undefined))]),
  ));
  const [session, setSession] = useState(() => readSession(null));
  const [nextSession, setNextSession] = useState(null);
  const [roster, setRoster] = useState(() => savedRoster(readSaved(rosterKey, "")));
  const [playerCount, setPlayerCount] = useState(() => {
    const savedCount = readSaved(playerKey, 4);
    return playerCounts.includes(savedCount) ? savedCount : 4;
  });
  const main = useRef(null);
  const startConfirmation = useRef(null);
  const confirmationOpener = useRef(null);
  const { page, format } = screen;
  const party = isPartyFormat(format);
  const truthDare = format === truthDareFormat;
  const round = page === "play" && session ? (party || truthDare ? session.completed.length : session.current?.index) : null;
  const sessionIsFinished = finishedSession(session);
  const finished = page === "play" && sessionIsFinished;

  useEffect(() => {
    main.current?.querySelector("[data-page-heading]")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [page, format, round, finished]);
  useEffect(() => save(playerKey, playerCount), [playerCount]);
  useEffect(() => save(rosterKey, roster), [roster]);
  useEffect(() => save("roundcraft.reduced-motion.1", reduceMotion), [reduceMotion]);
  useEffect(() => {
    if (nextSession) startConfirmation.current?.focus();
  }, [nextSession]);

  function setScreen(next) {
    setNextSession(null);
    setPage(next);
  }

  const home = () => {
    if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
    setScreen({ page: "home" });
    setCatalogGroup("all");
  };
  const updateDraft = (update) => {
    const key = draftKey(format);
    const next = update(savedDraft(format, readSaved(key, drafts[format])));
    setNextSession(null);
    save(key, next);
    setDrafts((existing) => ({ ...existing, [format]: next }));
  };
  const openSample = (selectedFormat) => setScreen({
    page: "setup",
    format: selectedFormat,
    game: samples[selectedFormat],
    sample: true,
  });

  function persistSession(next) {
    save(sessionKey, next);
    setSession(next);
  }

  function launch(next) {
    persistSession({ ...next, id: newSessionId() });
    setScreen({ page: "play", format: next.format });
  }

  function start(next) {
    const active = readSession(session);
    if (active && !finishedSession(active)) {
      confirmationOpener.current = document.activeElement;
      setSession(active);
      setNextSession(next);
      return;
    }
    launch(next);
  }

  function currentSession() {
    const active = readSession(session);
    if (active && active.id === session?.id) return active;
    setSession(active);
    setScreen({ page: "home" });
    return null;
  }

  function updateSession(update) {
    const active = currentSession();
    if (active) persistSession({ ...update(active), id: active.id });
  }

  function replay(create) {
    const active = currentSession();
    if (finishedSession(active)) launch(create(active));
    else if (active) setSession(active);
  }

  // The replace prompt holds the game as it was set up, so any later change to that setup withdraws it.
  const withdrawStart = () => setNextSession(null);
  const changeRoster = (value) => { withdrawStart(); setRoster(value); };
  const changePlayerCount = (value) => { withdrawStart(); setPlayerCount(value); };

  function keepCurrentGame() {
    withdrawStart();
    const opener = confirmationOpener.current;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else main.current?.querySelector("[data-page-heading]")?.focus({ preventScroll: true });
  }

  const startParty = (game, names) => start(createPartySession(format, game, names));
  const rosterProps = { roster, onRosterChange: changeRoster, playerCount, onPlayerCountChange: changePlayerCount };

  return (
    <div className="app-shell" data-reduce-motion={reduceMotion || undefined}>
      <header className="site-header">
        <div className="brand-lockup">
          <button className="wordmark" onClick={home} aria-label="One More home">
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
          </button>
          <span className="brand-tagline">Good company, great games</span>
        </div>
        <nav className="header-nav" aria-label="Game categories">
          <button aria-pressed={page === "home" && catalogGroup === "trivia"}
            onClick={() => { home(); setCatalogGroup("trivia"); }}>Trivia games</button>
          <button aria-pressed={page === "home" && catalogGroup === "party"}
            onClick={() => { home(); setCatalogGroup("party"); }}>Party games</button>
        {page === "home" && session &&
          <button className="button button-outline resume" onClick={() => setScreen({
            page: "play", format: session.format,
          })}>{sessionIsFinished ? "View results" : "Resume game"}</button>}
          <button className="motion-toggle" aria-label="Reduce motion" aria-pressed={reduceMotion}
            title={reduceMotion ? "Reduced motion is on" : "Reduce motion"}
            onClick={() => setReduceMotion((previous) => !previous)}>
            {reduceMotion ? <Pause size={21} aria-hidden="true" /> : <WaveSine size={21} aria-hidden="true" />}
          </button>
        </nav>
      </header>
      <main ref={main} key={`${page}-${format ?? "catalog"}`} className="page-scene">
        {page !== "home" && <GameJourney page={page} party={party || truthDare} />}
        {nextSession && <div className="standard-page pending-session">
          <section className="panel" aria-label="Replace current game">
            <p ref={startConfirmation} tabIndex={-1}>Replace your game in progress?</p>
            <div className="action-row">
              <button className="button" onClick={() => launch(nextSession)}>Start new game</button>
              <button className="text-button" onClick={keepCurrentGame}>Keep current game</button>
            </div>
          </section>
        </div>}
        {page === "home" && <Catalog group={catalogGroup} onGroupChange={setCatalogGroup}
          onCreate={(selectedFormat) => setScreen({ page: "edit", format: selectedFormat })}
          onSample={openSample} />}
        {(page === "edit" || page === "setup") && truthDare && <TruthDareSetup draft={drafts[format]}
          {...rosterProps} sample={Boolean(screen.sample)} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createTruthDareSession(names, settings))} />}
        {page === "edit" && !truthDare && <Editor key={format} format={format} draft={drafts[format]} onUpdate={updateDraft}
          {...rosterProps} onBack={home}
          onPlay={party ? startParty : (game) => setScreen({ page: "setup", format, game, sample: false })} />}
        {page === "setup" && party && <PartySetup format={format} game={screen.game}
          {...rosterProps} onBack={home} onStart={startParty} />}
        {page === "setup" && !party && !truthDare && <Setup format={format} game={screen.game}
          onStart={(names) => start(createSession(format, screen.game, names, playerCount))}
          playerCount={playerCount} onPlayerCountChange={changePlayerCount} onEdit={withdrawStart}
          onBack={() => screen.sample ? home() : setScreen({ page: "edit", format })}
          onEditSample={screen.sample && !drafts[format]?.game ? () => {
            updateDraft((existing) => ({ ...existing, game: structuredClone(screen.game) }));
            setScreen({ page: "edit", format });
          } : null} />}
        {page === "play" && session && party && <PartyGame session={session}
          onAction={(action) => updateSession((previous) => partyAction(previous, action))}
          onReplay={() => replay((previous) => createPartySession(previous.format, previous.game, previous.players))}
          onExit={home} />}
        {page === "play" && session && truthDare && <TruthDareGame session={session} reduceMotion={reduceMotion}
          onAction={(action) => updateSession((previous) => truthDareAction(previous, action))}
          onReplay={() => replay((previous) => createTruthDareSession(previous.players, previous))}
          onExit={home} />}
        {page === "play" && session && !party && !truthDare && <HostGame session={session}
          onAction={(action) => updateSession((previous) => hostAction(previous, action))}
          onRematch={() => replay((previous) => createSession(previous.format, previous.game,
            previous.teams.map(({ name }) => name), previous.playerCount))}
          onExit={home} />}
      </main>
    </div>
  );
}
