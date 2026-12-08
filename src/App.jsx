import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AccountPanel } from "./Account.jsx";
import { draftFromShared, gameStamp, sharedCodeIn } from "./account.mjs";
import { sharedGame } from "./cloud.mjs";
import { Editor } from "./Editor.jsx";
import { GameArt } from "./GameArt.jsx";
import { SiteHeader } from "./Header.jsx";
import { Catalog } from "./Home.jsx";
import { HostGame } from "./HostGame.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyGame } from "./PartyGame.jsx";
import { Backdrop } from "./Backdrop.jsx";
import { DragonGame, DragonSetup } from "./Dragon.jsx";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { TruthDareGame, TruthDareSetup } from "./TruthDare.jsx";
import { createSession, formats, hostAction, isOver, maxTeams, pickBetTile, playerCounts, splitPlayers, suggestedTeams } from "./game.mjs";
import { createPartySession, drinkLevel, isPartyFormat, partyAction } from "./party.mjs";
import { readSaved, save, savedDraft, savedDrinkLevel, savedRoster, savedSession } from "./storage.mjs";
import { createTruthDareSession, truthDareAction, truthDareFormat } from "./truth-dare.mjs";
import { createDragonSession, dragonAction, dragonFinished, dragonFormat } from "./dragon.mjs";
import { motionOff } from "./motion.mjs";

const sessionKey = "roundcraft.session.1";
const playerKey = "roundcraft.players.1";
const rosterKey = "roundcraft.party-roster.1";
const drinksKey = "roundcraft.drinks.1";
const draftKey = (format) => `roundcraft.draft.1.${format}`;

function readSession(fallback) {
  return savedSession(readSaved(sessionKey, fallback));
}

// The tab remembers which game was on the table, so a reload comes back to the game and not to the library. A
// phone reloads a page by itself when another app has had the memory, which is how a table lost its place.
const playingKey = "roundcraft.playing.1";
function wasPlaying(id) {
  try { return sessionStorage.getItem(playingKey) === id; } catch { return false; }
}
function rememberPlaying(id) {
  try {
    if (id) sessionStorage.setItem(playingKey, id);
    else sessionStorage.removeItem(playingKey);
  } catch { /* Without it a reload opens the library, where the game waits to be resumed. */ }
}

// crypto.randomUUID is missing when the host opens the game over plain HTTP on a local network.
function newSessionId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function finishedSession(session) {
  if (!session) return false;
  if (session.format === dragonFormat) return dragonFinished(session);
  if (session.turnOrder) return session.completed.length === session.turnOrder.length;
  return isPartyFormat(session.format) ? session.completed.length === formats[session.format].count : isOver(session);
}

// Keeps the screen on while a game is played: a phone locks itself sooner than a question takes.
function useScreenAwake(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined;
    let lock = null;
    let ended = false;
    const request = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((sentinel) => {
        if (ended) void sentinel.release().catch(() => {});
        else lock = sentinel;
      }, () => {});
    };
    request();
    // The browser drops the lock whenever the page is hidden, so it is asked for again on return.
    document.addEventListener("visibilitychange", request);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

function Heading({ children, ...props }) {
  return <h1 tabIndex={-1} data-page-heading {...props}>{children}</h1>;
}

function Setup({ format, game, playerCount, onPlayerCountChange, onEdit, onStart, onBack }) {
  const { t } = useLanguage();
  const teamName = (number) => t("setup.team", { number });
  const defaultNames = Array.from({ length: maxTeams }, (_, index) => teamName(index + 1));
  const [names, setNames] = useState(defaultNames);
  const [teamPreference, setTeamPreference] = useState(null);
  const [penalty, setPenalty] = useState(false);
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

  function unusedTeamName(taken) {
    return defaultNames.find((name) => !taken.some((used) => used.trim().toLowerCase() === name.toLowerCase()));
  }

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
      <button className="text-button back-link" onClick={onBack}>{t("common.back")}</button>
      <Heading>{t("setup.heading")}</Heading>
      <p className="intro">{t("setup.intro")}</p>
      <div className="setup-grid">
        <form className="panel team-form" aria-label={t("setup.form")} onSubmit={(event) => {
          event.preventDefault();
          if (ready) onStart(cleanNames, { penalty });
        }}>
          <div className="setup-player-settings">
            <PlayerPicker value={playerCount} onChange={onPlayerCountChange} />
            <p className="field-note">{t("setup.summary", { players: playerCount, teams: teamCount })}</p>
          </div>
          <div className="section-top">
            <h2>{t("setup.teamNames")}</h2>
            <button type="button" className="button button-outline" ref={addTeamButton} onClick={addTeam}
              disabled={teamCount === maxTeamCount}>
              {t("setup.addTeam")}
            </button>
          </div>
          {activeNames.map((name, index) => (
            <div className={`team-row team-color-${index}`} key={index}>
              <label>
                <span>{teamName(index + 1)}<small className="team-size">{t("setup.teamSize", { count: teamSizes[index] })}</small></span>
                <input value={name} maxLength={24} required onChange={(event) => {
                  onEdit();
                  setNames(names.map((entry, position) => position === index ? event.target.value : entry));
                }} />
              </label>
              {teamCount > 2 && <button type="button" className="text-button"
                onClick={() => removeTeam(index)} aria-label={t("setup.removeTeam", { number: index + 1 })}>{t("setup.remove")}</button>}
            </div>
          ))}
          {format === "board" && <label className="check-row">
            <input type="checkbox" role="switch" checked={penalty} onChange={(event) => {
              onEdit();
              setPenalty(event.target.checked);
            }} />
            <span>{t("setup.penalty")}<small>{t("setup.penaltyHint")}</small></span>
          </label>}
          {!ready && <p className="field-note">{t("setup.distinct")}</p>}
          <div className="go-dock"><button className="button" type="submit" disabled={!ready}>{t("setup.start")}</button></div>
        </form>
        <aside className="panel setup-game" aria-label={t("common.rules")}>
          <GameArt format={format} size={86} />
          <div className="setup-game-copy">
            <h2>{game.title}</h2>
            <p>{t(`format.${format}.rules`)}</p>
            {game.final && <p>{t("format.board.rulesExtra")}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function App() {
  const { language, t, content } = useLanguage();
  const [catalogGroup, setCatalogGroup] = useState("all");
  // The game whose picture a change of page carries across: the one picked in the library, or the one come back from.
  const [morph, setMorph] = useState(null);
  // A game a friend shared: the code in the address, then the game it names once it has been fetched.
  const [shared, setShared] = useState(() => {
    const code = sharedCodeIn(window.location.search);
    return code ? { code, state: "loading" } : null;
  });
  const [screen, setPage] = useState(() => {
    const saved = readSession(null);
    // A shared link opens the library, where the shared game waits above the list.
    return saved && wasPlaying(saved.id) && !shared ? { page: "play", format: saved.format } : { page: "home" };
  });
  const [drafts, setDrafts] = useState(() => Object.fromEntries(
    [...Object.keys(formats), dragonFormat].map((format) => [format, savedDraft(format, readSaved(draftKey(format), undefined))]),
  ));
  const [session, setSession] = useState(() => readSession(null));
  const [nextSession, setNextSession] = useState(null);
  // Counts the saved games opened from the account panel, so the builder starts afresh with each one.
  const [opened, setOpened] = useState(0);
  // A game just opened from the panel or a shared link: the builder shows its draft first, once.
  const revealDraft = useRef(false);
  const takeReveal = () => {
    const reveal = revealDraft.current;
    revealDraft.current = false;
    return reveal;
  };
  const [roster, setRoster] = useState(() => savedRoster(readSaved(rosterKey, "")));
  // How much the table drinks in the card games: remembered on the device, and changeable in a game.
  const [drinks, setDrinks] = useState(() => savedDrinkLevel(readSaved(drinksKey, undefined)));
  const [playerCount, setPlayerCount] = useState(() => {
    const savedCount = readSaved(playerKey, 4);
    return playerCounts.includes(savedCount) ? savedCount : 4;
  });
  const main = useRef(null);
  // False when the browser refused the last save. The game on screen is then the one to trust,
  // not the older one still in storage.
  const stored = useRef(true);
  const startConfirmation = useRef(null);
  const confirmationOpener = useRef(null);
  const { page, format, game: setupGame } = screen;
  const party = isPartyFormat(format);
  const truthDare = format === truthDareFormat;
  const dragon = format === dragonFormat;
  // The drinking games without a deck: each has its own setup and play screens.
  const ownScreens = truthDare || dragon;
  // Dragon's Teeth keeps its place between rounds, so a phone stays on the dragon; it moves the focus itself.
  const round = page === "play" && session && !dragon ? (party || truthDare ? session.completed.length : session.current?.index) : null;
  const sessionIsFinished = finishedSession(session);
  const finished = page === "play" && sessionIsFinished;

  // Before the browser paints, so a change of page is pictured from its top.
  useLayoutEffect(() => {
    main.current?.querySelector("[data-page-heading]")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [page, format, round, finished]);
  useEffect(() => { rememberPlaying(page === "play" ? session?.id : null); }, [page, session?.id]);
  useEffect(() => {
    if (shared?.state !== "loading") return undefined;
    const { code } = shared;
    let ended = false;
    sharedGame(code).then((value) => {
      if (ended) return;
      const opened = draftFromShared(value);
      setShared(opened ? { code, state: "ready", ...opened } : { code, state: "missing" });
    }, () => {
      if (!ended) setShared({ code, state: "failed" });
    });
    return () => { ended = true; };
  }, [shared]);
  useEffect(() => { save(playerKey, playerCount); }, [playerCount]);
  useEffect(() => { save(rosterKey, roster); }, [roster]);
  useEffect(() => { save(drinksKey, drinks); }, [drinks]);
  useScreenAwake(page === "play" && Boolean(session) && !sessionIsFinished);
  useEffect(() => {
    if (nextSession) startConfirmation.current?.focus();
  }, [nextSession]);

  // A change of page is one view transition where the browser has them: the old page fades into the new one
  // and the game's picture moves across. Elsewhere, and with motion reduced, the page simply changes.
  function setScreen(next, group) {
    const change = () => {
      setNextSession(null);
      setPage(next);
      if (group) setCatalogGroup(group);
    };
    if ((next.page === page && next.format === format) || !document.startViewTransition || motionOff()) {
      // A row marked for a page change is let go when the library shows another list, so every row arrives
      // alike, and the new list is read from its top: on a wide window the header stays while the list scrolls.
      if (group && group !== catalogGroup) {
        setMorph(null);
        window.scrollTo(0, 0);
      }
      change();
      return;
    }
    // The library marks the picked game's picture before it is left, and the left game's as it comes back.
    flushSync(() => setMorph(next.format ?? format ?? null));
    const picture = () => document.querySelector(".game-art[data-morph], .preview-placeholder .game-art, .setup-game .game-art");
    const from = picture();
    let changed = false;
    const once = () => {
      if (changed) return;
      changed = true;
      flushSync(change);
      // The picture's colour travels with it only when it has somewhere to land; otherwise it fades with its page.
      const to = from && picture();
      if (to) document.documentElement.style.setProperty("--morph-surface", getComputedStyle(to).backgroundColor);
      else document.documentElement.style.removeProperty("--morph-surface");
    };
    try {
      // A transition the browser skips (a hidden tab, a second change on its heels) still changes the page.
      const transition = document.startViewTransition(once);
      transition.ready.catch(() => {});
      transition.finished.catch(() => {});
    } catch {
      once();
    }
  }

  function showLibrary(group) {
    if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
    setScreen({ page: "home" }, group);
  }
  const home = () => showLibrary("all");
  const updateDraft = (update) => {
    const key = draftKey(format);
    const next = update(savedDraft(format, readSaved(key, drafts[format])));
    setNextSession(null);
    save(key, next);
    setDrafts((existing) => ({ ...existing, [format]: next }));
  };

  // A game opened from the account panel becomes the draft in its builder, linked to its saved copy.
  function openSaved({ format: savedFormat, draft }) {
    const next = savedDraft(savedFormat, draft);
    save(draftKey(savedFormat), next);
    setDrafts((existing) => ({ ...existing, [savedFormat]: next }));
    setOpened((count) => count + 1);
    revealDraft.current = true;
    setScreen({ page: "edit", format: savedFormat });
  }

  // The shared game is let go, and its code taken out of the address so a reload does not offer it again.
  function dismissShared() {
    setShared(null);
    const address = new URL(window.location.href);
    address.searchParams.delete("game");
    try { history.replaceState(history.state, "", address.pathname + address.search + address.hash); } catch { /* Kept as it is. */ }
  }

  function openShared() {
    const { format: sharedFormat, draft } = shared;
    dismissShared();
    openSaved({ format: sharedFormat, draft });
  }

  // Whether the builder holds a game for this format that is not saved as it stands, which opening another would lose.
  function unsavedDraft(savedFormat) {
    const current = drafts[savedFormat];
    return Boolean(current?.game) && !(current.saved && current.saved.stamp === gameStamp(savedFormat, current.game));
  }

  function persistSession(next) {
    stored.current = save(sessionKey, next);
    setSession(next);
  }

  const latestSession = () => stored.current ? readSession(session) : session;

  function launch(next) {
    persistSession({ ...next, id: newSessionId() });
    setScreen({ page: "play", format: next.format });
  }

  function start(next) {
    const active = latestSession();
    if (active && !finishedSession(active)) {
      confirmationOpener.current = document.activeElement;
      setSession(active);
      setNextSession(next);
      return;
    }
    launch(next);
  }

  function currentSession() {
    const active = latestSession();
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

  const changeDrinks = (value) => { withdrawStart(); setDrinks(value); };
  const startParty = (game, names) => start(createPartySession(format, game, names, { drinks }));
  const rosterProps = {
    roster, onRosterChange: changeRoster, playerCount, onPlayerCountChange: changePlayerCount,
    drinks, onDrinksChange: changeDrinks,
  };
  // A level changed during a game applies to that game at once and is what the next game starts with.
  const changeDrinksInPlay = (action) => (level) => {
    setDrinks(level);
    updateSession((previous) => action(previous, { type: "drinks", level }));
  };

  return (
    <div className="app-shell" data-page={page}>
      <SiteHeader group={catalogGroup} onHome={home} onGroup={showLibrary}
        journey={page === "home" ? null : { page, party: party || ownScreens }} />
      {page !== "home" && <Backdrop kind={page !== "play" || !session ? "quiet" : dragon ? "embers"
        : party || ownScreens ? "party" : "trivia"} />}
      <main ref={main} key={`${page}-${format ?? "catalog"}`} className="page-scene">
        {nextSession && <div className="standard-page pending-session">
          <section className="panel" aria-label={t("replace.label")}>
            <p ref={startConfirmation} tabIndex={-1}>{t("replace.question")}</p>
            <div className="action-row">
              <button className="button" onClick={() => launch(nextSession)}>{t("replace.start")}</button>
              <button className="text-button" onClick={keepCurrentGame}>{t("replace.keep")}</button>
            </div>
          </section>
        </div>}
        {page === "home" && <Catalog group={catalogGroup} morph={morph}
          shared={shared && { ...shared, unsaved: shared.state === "ready" && unsavedDraft(shared.format) }}
          onOpenShared={openShared} onDismissShared={dismissShared}
          resume={session && { format: session.format, game: session.game, finished: sessionIsFinished }}
          onResume={() => setScreen({ page: "play", format: session.format })}
          onCreate={(selectedFormat) => setScreen({ page: "edit", format: selectedFormat })} />}
        {page === "edit" && truthDare && <TruthDareSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createTruthDareSession(names, { ...settings, drinks }))} />}
        {page === "edit" && dragon && <DragonSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createDragonSession(names, { ...settings, drinks, language }, content.dragon))} />}
        {page === "edit" && !ownScreens && <Editor key={`${format}-${opened}`} format={format} draft={drafts[format]} onUpdate={updateDraft}
          takeReveal={takeReveal}
          {...rosterProps} onBack={home}
          onPlay={party ? startParty : (game) => setScreen({ page: "setup", format, game })} />}
        {page === "setup" && <Setup format={format} game={setupGame}
          onStart={(names, rules) => start(createSession(format, setupGame, names, playerCount,
            { penalty: rules.penalty, betTile: pickBetTile(setupGame) }))}
          playerCount={playerCount} onPlayerCountChange={changePlayerCount} onEdit={withdrawStart}
          onBack={() => setScreen({ page: "edit", format })} />}
        {page === "play" && session && party && <PartyGame session={session}
          onAction={(action) => updateSession((previous) => partyAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(partyAction)}
          onReplay={() => replay((previous) => createPartySession(previous.format, previous.game, previous.players,
            { drinks: drinkLevel(previous) }))}
          onExit={home} />}
        {page === "play" && session && truthDare && <TruthDareGame session={session}
          onAction={(action) => updateSession((previous) => truthDareAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(truthDareAction)}
          onReplay={() => replay((previous) => createTruthDareSession(previous.players, previous))}
          onExit={home} />}
        {page === "play" && session && dragon && <DragonGame session={session}
          onAction={(action) => updateSession((previous) => dragonAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(dragonAction)}
          onReplay={() => replay((previous) => createDragonSession(previous.players, { ...previous, language }, content.dragon))}
          onExit={home} />}
        {page === "play" && session && !party && !ownScreens && <HostGame session={session}
          onAction={(action) => updateSession((previous) => hostAction(previous, action))}
          onRematch={() => replay((previous) => createSession(previous.format, previous.game,
            previous.teams.map(({ name }) => name), previous.playerCount,
            { penalty: previous.penalty, betTile: pickBetTile(previous.game) }))}
          onExit={home} />}
      </main>
      <AccountPanel onOpen={openSaved} unsavedDraft={unsavedDraft} />
    </div>
  );
}
