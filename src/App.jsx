import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AccountPanel } from "./Account.jsx";
import { draftFromShared, gameStamp, sharedLinkIn } from "./account.mjs";
import { sharedGame } from "./cloud.mjs";
import { Editor } from "./Editor.jsx";
import { GameArt } from "./GameArt.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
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

// The browser's Back button belongs to the game too: a phone's back gesture must not drop the table out of the
// site. Every page but the library sits on one history entry of its own, marked with the page it shows, so Back
// arrives on the entry under it and is answered like the page's own way back; a reload or Forward finds the page
// in the entry again.
const historyMark = "oneMore";
function historyPage() {
  try {
    const state = window.history.state;
    return state?.[historyMark] === true ? state : null;
  } catch { return null; }
}
function markHistory(method, page, format) {
  try { window.history[method]({ [historyMark]: true, page, format }, ""); } catch { /* Back then leaves the site, as before. */ }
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
  const { language, t } = useLanguage();
  const teamName = (number) => t("setup.team", { number });
  const defaultNames = Array.from({ length: maxTeams }, (_, index) => teamName(index + 1));
  const [names, setNames] = useState(defaultNames);
  // A team that still has the name it was given follows a change of language; a name the host typed stays.
  const given = useRef(defaultNames);
  useEffect(() => {
    const before = given.current;
    given.current = defaultNames;
    setNames((current) => current.map((name) => before.includes(name) ? defaultNames[before.indexOf(name)] : name));
  }, [language]);
  const [teamPreference, setTeamPreference] = useState(null);
  const [penalty, setPenalty] = useState(false);
  const [timers, setTimers] = useState(false);
  const addTeamButton = useRef(null);
  const focusAddTeam = useRef(false);
  const maxTeamCount = Math.min(maxTeams, playerCount);
  const teamCount = Math.min(teamPreference ?? suggestedTeams(playerCount), maxTeamCount);
  const activeNames = names.slice(0, teamCount);
  const teamSizes = splitPlayers(playerCount, teamCount);
  const cleanNames = activeNames.map((name) => name.trim());
  const named = cleanNames.every(Boolean);
  const ready = named && new Set(cleanNames.map((name) => name.toLowerCase())).size === cleanNames.length;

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
          if (ready) onStart(cleanNames, { penalty, timers });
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
          {teamCount === playerCount && playerCount < maxTeams && <p className="field-note">{t("setup.addTeamHint")}</p>}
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
          {/* The three clocks of a board against the clock: to buzz, to answer, and for the others after a miss. */}
          {format === "board" && <label className="check-row">
            <input type="checkbox" role="switch" checked={timers} onChange={(event) => {
              onEdit();
              setTimers(event.target.checked);
            }} />
            <span>{t("setup.timers")}<small>{t("setup.timersHint")}</small></span>
          </label>}
          <div className="go-dock">
            {/* What is missing is said beside the button it holds back. */}
            {!ready && <p className="dock-note" role="status">{t(named ? "setup.distinct" : "setup.named")}</p>}
            <button className="button" type="submit" disabled={!ready}>{t("setup.start")}</button>
          </div>
        </form>
        <aside className="panel setup-game" aria-label={t("common.rules")}>
          <GameArt format={format} size={86} />
          <div className="setup-game-copy">
            <h2 lang={gameLanguage(game)}>{game.title}</h2>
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
    const link = sharedLinkIn(window.location.search);
    // A link that lost part of its code cannot be opened: the friend is told so, where the game would have been.
    return link && { code: link.code, state: link.code ? "loading" : "missing" };
  });
  const [screen, setPage] = useState(() => {
    const saved = readSession(null);
    // A shared link opens the library, where the shared game waits above the list.
    if (shared) return { page: "home" };
    if (saved && wasPlaying(saved.id)) return { page: "play", format: saved.format };
    // A reload while a game was being made comes back to its builder, where the draft is waiting.
    const marked = historyPage();
    const making = marked && ["edit", "setup"].includes(marked.page) &&
      (Object.hasOwn(formats, marked.format) || marked.format === dragonFormat);
    return making ? { page: "edit", format: marked.format } : { page: "home" };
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
  // A page reached by a change of page rises in; the page the site opens on is simply there.
  const [arrives, setArrives] = useState(false);
  // A double tap never does two things. A new page takes taps from its first moment, and the button that
  // brought it often has the next one right under it ("Set up teams" and "Start game" are docked in the same
  // place), so the second tap of a double tap is dropped: a tap in the same spot within 400 ms of the tap that
  // changed the page. A tap anywhere else counts at once.
  const lastTap = useRef(null);
  const pageTap = useRef(null);
  useEffect(() => {
    const second = (event) => {
      const first = pageTap.current;
      return event.isTrusted && first && performance.now() - first.time < 400 &&
        Math.hypot(event.clientX - first.x, event.clientY - first.y) < 40;
    };
    const press = (event) => {
      // Not even the focus moves, so a phone's keyboard does not come up over the new page.
      if (second(event)) event.preventDefault();
    };
    const tap = (event) => {
      if (second(event)) {
        event.preventDefault();
        event.stopPropagation();
      } else if (event.isTrusted) {
        lastTap.current = { time: performance.now(), x: event.clientX, y: event.clientY };
      }
    };
    document.addEventListener("mousedown", press, true);
    document.addEventListener("click", tap, true);
    return () => {
      document.removeEventListener("mousedown", press, true);
      document.removeEventListener("click", tap, true);
    };
  }, []);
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

  // Before the browser paints, so a change of page is pictured from its top. The library the site opens on keeps
  // the focus where the browser has it, so the first Tab reaches the logo and the header before the list.
  const focusedFor = useRef(null);
  useLayoutEffect(() => {
    const shownNow = [page, format, round, finished].join(" ");
    const opening = focusedFor.current === null || focusedFor.current === shownNow;
    focusedFor.current = shownNow;
    if (!opening || page !== "home") main.current?.querySelector("[data-page-heading]")?.focus({ preventScroll: true });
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

  // What the Back button answers to: the page on screen, read when the button is pressed.
  const shown = useRef(null);
  shown.current = { page, format, session, setScreen };
  // Set while the site itself steps back off its own history entry, so that step is not read as the Back button.
  const steppingBack = useRef(false);
  useEffect(() => {
    if (page !== "home") markHistory(historyPage() ? "replaceState" : "pushState", page, format);
    else if (historyPage() && !steppingBack.current) {
      // The library was reached by a link on the page: its entry is the one underneath.
      steppingBack.current = true;
      window.history.back();
    }
    document.title = page === "home" ? t("meta.title") : `${t(`format.${format}.name`)} · One More`;
  }, [page, format, language]);
  useEffect(() => {
    function onPop() {
      if (steppingBack.current) { steppingBack.current = false; return; }
      const now = shown.current;
      const marked = historyPage();
      if (!marked) {
        // Back: one step up, the way the page's own link goes. A game is left for the library, where it waits.
        if (now.page === "setup") now.setScreen({ page: "edit", format: now.format });
        else if (now.page !== "home") now.setScreen({ page: "home" });
        return;
      }
      // Forward on to a page that was left: the game if it is still there, or the builder with its draft.
      const known = Object.hasOwn(formats, marked.format) || marked.format === dragonFormat;
      const active = readSession(now.session);
      if (marked.page === "play" && active) now.setScreen({ page: "play", format: active.format });
      else if (marked.page !== "play" && known) now.setScreen({ page: "edit", format: marked.format });
      else { steppingBack.current = true; window.history.back(); }
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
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
    const same = next.page === page && next.format === format;
    // The tap that is changing the page, if a tap is: a second one in the same spot is not for the new page.
    if (!same) pageTap.current = lastTap.current && performance.now() - lastTap.current.time < 100 ? lastTap.current : null;
    if (same || !document.startViewTransition || motionOff()) {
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
    // Only the page that leaves is a picture in the transition. The new page is the real one from its first
    // moment and arrives by itself: a page that is part of a transition takes no click or tap until it ends,
    // which made every page deaf for most of a second.
    const leaving = main.current;
    leaving?.setAttribute("data-leaving", "");
    let changed = false;
    const once = () => {
      if (changed) return;
      changed = true;
      leaving?.removeAttribute("data-leaving");
      flushSync(() => {
        change();
        setArrives(true);
      });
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
        journey={page === "home" ? null : {
          page, party: party || ownScreens,
          // On the team page the step already done is the way back to it. In a game the steps only show the way come.
          onMake: page === "setup" ? () => setScreen({ page: "edit", format }) : undefined,
        }} />
      {page !== "home" && <Backdrop kind={page !== "play" || !session ? "quiet" : dragon ? "embers"
        : party || ownScreens ? "party" : "trivia"} />}
      <main ref={main} key={`${page}-${format ?? "catalog"}`} className="page-scene" data-arrives={arrives ? "" : undefined}>
        {nextSession && <div className="standard-page pending-session">
          <section className="panel" aria-label={t("replace.label")}>
            <p ref={startConfirmation} tabIndex={-1}>{t("replace.question")}</p>
            {session && <p className="field-note">{t("replace.current", { game: [t(`format.${session.format}.name`),
              session.game?.title].filter(Boolean).join(" · ") })}</p>}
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
            { penalty: rules.penalty, timers: rules.timers, betTile: pickBetTile(setupGame) }))}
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
            { penalty: previous.penalty, timers: previous.timers, betTile: pickBetTile(previous.game) }))}
          onExit={home} />}
      </main>
      <AccountPanel onOpen={openSaved} unsavedDraft={unsavedDraft} />
    </div>
  );
}
