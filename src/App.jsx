import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import { flushSync } from "react-dom";
import { UsersThree, X } from "@phosphor-icons/react";
import { AccountPanel, useAccount } from "./Account.jsx";
import { draftFromShared, matchesSaved, sharedLinkIn } from "./account.mjs";
import { FeedbackButton, FeedbackPanel } from "./Feedback.jsx";
import { adminLinkIn } from "./insights.mjs";
import { track, trackView } from "./track.mjs";
import { sharedGame } from "./cloud.mjs";
import { Editor } from "./Editor.jsx";
import { GameArt } from "./GameArt.jsx";
import { GameOnTable, NewGameDialog } from "./NewGame.jsx";
import { gameLanguage } from "./i18n/languages.mjs";
import { SiteHeader } from "./Header.jsx";
import { showHead } from "./head.mjs";
import { Catalog } from "./Home.jsx";
import { GamePicker } from "./GamePicker.jsx";
import { nextGames, pickerDrinkLevel } from "./catalog.mjs";
import { HostGame } from "./HostGame.jsx";
import { useLanguage } from "./Language.jsx";
import { PartyGame } from "./PartyGame.jsx";
import { Backdrop } from "./Backdrop.jsx";
import { BackButton } from "./Controls.jsx";
import { Bingo } from "./Bingo.jsx";
import { bingoFormat, hasCardLink } from "./bingo.mjs";
import { FriendsGame, FriendsSetup } from "./Friends.jsx";
import { dealFriends, friendsAction, friendsDone, friendsFormat } from "./friends.mjs";
import { ImpostorGame, ImpostorSetup } from "./Impostor.jsx";
import { dealImpostor, impostorAction, impostorFormat, phaseOf } from "./impostor.mjs";
import { AuctionGame, AuctionSetup } from "./Auction.jsx";
import { FireworksGame, FireworksSetup } from "./Fireworks.jsx";
import { DragonGame, DragonSetup } from "./Dragon.jsx";
import { pageIn, pagePath } from "./pages.mjs";
import { PlayerPicker } from "./PlayerPicker.jsx";
import { TruthDareGame, TruthDareSetup } from "./TruthDare.jsx";
import { createSession, formats, hostAction, isOver, maxTeams, minTeams, pickBetTile, playerCounts } from "./game.mjs";
import { createPartySession, drinkLevel, isPartyFormat, partyAction, readRoster } from "./party.mjs";
import { readSaved, save, savedDraft, savedDrinkLevel, savedRoster, savedSeenLots, savedSeenWords, savedSession } from "./storage.mjs";
import { createTruthDareSession, truthDareAction, truthDareFormat } from "./truth-dare.mjs";
import { createDragonSession, dragonAction, dragonFinished, dragonFormat } from "./dragon.mjs";
import {
  auctionAction, auctionFinished, auctionFormat, createAuctionSession, seenLots, unsoldOwnLots,
} from "./auction.mjs";
import { motionOff } from "./motion.mjs";
import { resumeProgress } from "./resume.mjs";
import { groupRoster, lostGame, renamePlayers, screenFormat, stepBackScreen, tableCheck, tableNames, tableUpdate, waitsOnTable } from "./table.mjs";
import { TopTenGame } from "./TopTen.jsx";
import { createFireworksSession, fireworksAction, fireworksFinished, fireworksFormat, seenLines } from "./fireworks.mjs";
import { createTopTenSession, topTenAction, topTenFinished, topTenFormat } from "./top10.mjs";

// The admin panel is for the people who run the site, so its code is only fetched when one of them opens it.
const AdminPanel = lazy(() => import("./Admin.jsx"));

const sessionKey = "roundcraft.session.1";
const playerKey = "roundcraft.players.1";
const rosterKey = "roundcraft.party-roster.1";
const drinksKey = "roundcraft.drinks.1";
// The ready-made lots this device has seen sold in Under the Hammer, so the next sale brings others.
const seenLotsKey = "roundcraft.lots-seen.1";
// The words this device has had in The Impostor, so a new game brings others and other categories.
const seenWordsKey = "roundcraft.words-seen.1";
const draftKey = (format) => `roundcraft.draft.1.${format}`;

// Games with a dedicated setup instead of the shared builder: a reload or Forward finds their setup page.
const ownFormats = [bingoFormat, friendsFormat, impostorFormat, dragonFormat, auctionFormat, fireworksFormat];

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
//
// Every entry has the address of its page (src/pages.mjs): the library's entry the library's, a game's entry the
// game's own, whatever step of the game is on screen. A visit that opens on a game's address has that one entry
// (`landing`), so Back leaves the site as a visitor from a search engine expects; once the visitor moves on
// inside the site the entry becomes the library's, as on any other visit.
const historyMark = "oneMore";
function historyPage() {
  try {
    const state = window.history.state;
    return state?.[historyMark] === true ? state : null;
  } catch { return null; }
}
// What follows the page's name in the address is kept: a shared game's code, or where a link says it came from.
function addressOf(path) {
  return path + window.location.search + window.location.hash;
}
function markHistory(method, page, format, path, landing = false) {
  try {
    window.history[method]({ [historyMark]: true, page, format, ...(landing ? { landing } : {}) }, "", addressOf(path));
  } catch { /* Back then leaves the site, as before. */ }
}
// Puts the address of the entry on screen right, and with `state` given what the entry is marked as.
function showAddress(path, state) {
  try {
    const next = state === undefined ? window.history.state : state;
    if (window.location.pathname !== path || next !== window.history.state) window.history.replaceState(next, "", addressOf(path));
  } catch { /* The address stays as it is. */ }
}

// crypto.randomUUID is missing when the host opens the game over plain HTTP on a local network.
function newSessionId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// A game as a notice names it: "Jeopardy · Around the world".
function gameLabel(t, { format, title }) {
  return [t(`format.${format}.name`), title].filter(Boolean).join(" · ");
}

function finishedSession(session) {
  if (!session) return false;
  if (session.format === friendsFormat) return friendsDone(session);
  if (session.format === impostorFormat) return phaseOf(session) === "done";
  if (session.format === dragonFormat) return dragonFinished(session);
  if (session.format === auctionFormat) return auctionFinished(session);
  if (session.format === fireworksFormat) return fireworksFinished(session);
  if (session.format === topTenFormat) return topTenFinished(session);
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

// In a trivia game every player is a team of their own, so the page has one number: the stepper counts the name
// fields and the name fields are the count. Each takes a field with it or brings one.
// `started` holds the names and the rules of a game in progress, when the page was reached by stepping back from
// that game: the fields show who is playing it instead of "Player 1" and "Player 2".
function Setup({ format, game, players, friends = [], started, groupNames, restart, typed, onPlayersChange, onEdit, onStart, onBack }) {
  const { language, t } = useLanguage();
  const playerName = (number) => t("roster.player", { number });
  const defaultNames = Array.from({ length: maxTeams }, (_, index) => playerName(index + 1));
  // A name for every place there can be. The first `players` of them are on screen; one the − button took away
  // waits behind them, so a slip of the thumb costs nobody the name they typed.
  const [names, setNames] = useState(() => {
    const initial = started?.names ?? groupNames ?? [];
    return [...initial, ...defaultNames.slice(initial.length)];
  });
  // A player who still has the name they were given follows a change of language; a name the host typed stays.
  const given = useRef(defaultNames);
  useEffect(() => {
    const before = given.current;
    given.current = defaultNames;
    setNames((current) => current.map((name) => before.includes(name) ? defaultNames[before.indexOf(name)] : name));
  }, [language]);
  const [penalty, setPenalty] = useState(started?.penalty === true);
  const [timers, setTimers] = useState(started?.timers === true);
  const addButton = useRef(null);
  const focusAdd = useRef(false);
  const activeNames = names.slice(0, players);
  const cleanNames = activeNames.map((name) => name.trim());
  const named = cleanNames.every(Boolean);
  const ready = named && new Set(cleanNames.map((name) => name.toLowerCase())).size === cleanNames.length;
  const full = players === maxTeams;
  // The names as they stand on the page, for the game that waits on the table: "Back to the game" takes them along.
  useEffect(() => {
    if (!typed) return undefined;
    typed.current = ready ? cleanNames : null;
    return () => { typed.current = null; };
  });

  useEffect(() => {
    if (!focusAdd.current) return;
    focusAdd.current = false;
    addButton.current?.focus();
  }, [players]);

  const same = (name, other) => name.trim().toLowerCase() === other.trim().toLowerCase();
  // The name a new place is given: its own number, or the first one nobody has.
  const freeName = (place, taken) => [defaultNames[place], ...defaultNames].find((name) => !taken.some((used) => same(used, name)));

  // The stepper and "Add team" both come here: one more player is one more field at the end, one fewer takes
  // the last field away.
  function setPlayers(next) {
    const count = Math.max(minTeams, Math.min(maxTeams, next));
    if (count === players) return;
    const list = [...names];
    for (let place = players; place < count; place++) {
      // A name the host typed comes back with its field. Anything else gets a name nobody has.
      const before = list.slice(0, place);
      const typed = list[place].trim() && !defaultNames.includes(list[place]) && !before.some((used) => same(used, list[place]));
      if (!typed) list[place] = freeName(place, before);
    }
    setNames(list);
    onPlayersChange(count);
  }

  // The friends the device already knows from a card game are offered here, so nobody types the same names twice.
  // The offer goes once the fields hold them; the fields stay the host's to change.
  const offer = friends.slice(0, maxTeams);
  const offered = offer.length >= minTeams && !(players === offer.length && offer.every((name, index) => same(name, names[index])));
  function useFriends() {
    onEdit();
    setNames([...offer, ...defaultNames.slice(offer.length)]);
    onPlayersChange(offer.length);
  }
  function friendsLabel() {
    const shown = offer.length > 3 ? [...offer.slice(0, 2), t("setup.friendsMore", { count: offer.length - 2 })] : offer;
    return t("setup.useFriends", { names: new Intl.ListFormat(language, { style: "long", type: "conjunction" }).format(shown) });
  }

  function removePlayer(index) {
    if (players <= minTeams) return;
    // The pressed button goes with the last row, and every remove button goes when two players are left.
    focusAdd.current = index === players - 1 || players - 1 === minTeams;
    const rest = names.filter((_, place) => place !== index);
    // The players after the one who left move up a place, and a name that was only a number moves with its place.
    const shown = rest.slice(0, players - 1).map((name, place) => defaultNames.includes(name) ? defaultNames[place] : name);
    setNames([...shown, ...rest.slice(players - 1), defaultNames.at(-1)]);
    onPlayersChange(players - 1);
  }

  return (
    <div className="standard-page setup-page">
      <Heading>{t("setup.heading")}</Heading>
      <p className="intro">{t("setup.intro")}</p>
      <div className="setup-grid">
        <form className="panel team-form" aria-label={t("setup.form")} onSubmit={(event) => {
          event.preventDefault();
          // Names the host typed, every one of them, are worth remembering for the next game.
          if (ready) onStart(cleanNames, { penalty, timers }, cleanNames.every((name) => !defaultNames.includes(name)));
        }}>
          {/* First on the page: one tap sets both the number of players and their names. */}
          {offered && <div className="friends-offer">
            <button type="button" className="button button-outline" onClick={useFriends}>
              <UsersThree size={20} aria-hidden="true" /><span>{friendsLabel()}</span>
            </button>
            <small>{t("setup.useFriends.hint")}</small>
          </div>}
          <div className="setup-player-settings">
            <PlayerPicker value={players} max={maxTeams} onChange={setPlayers} />
            <p className="field-note" aria-live="polite">{t("common.playerCount", { count: players })}</p>
          </div>
          <div className="section-top">
            <h2>{t("setup.playerNames")}</h2>
            <button type="button" className="button button-outline" ref={addButton} onClick={() => setPlayers(players + 1)}
              disabled={full}>
              {t("setup.addTeam")}
            </button>
          </div>
          {/* A button that cannot be pressed says why. */}
          {full && <p className="field-note">{t("setup.full", { count: maxTeams })}</p>}
          {activeNames.map((name, index) => (
            <div className={`team-row team-color-${index}`} key={index}>
              <label>
                <span>{playerName(index + 1)}</span>
                <input value={name} maxLength={24} required onChange={(event) => {
                  onEdit();
                  setNames(names.map((entry, position) => position === index ? event.target.value : entry));
                }} />
              </label>
              {players > minTeams && <button type="button" className="icon-button team-remove" onClick={() => removePlayer(index)}
                aria-label={t("setup.removePlayer", { number: index + 1 })} title={t("setup.remove")}>
                <X size={18} weight="bold" aria-hidden="true" />
              </button>}
            </div>
          ))}
          {format === "board" && <label className="check-row">
            <input type="checkbox" role="switch" checked={penalty} onChange={(event) => {
              onEdit();
              setPenalty(event.target.checked);
            }} />
            <span>{t("setup.penalty")}<small>{t("setup.penaltyHint")}</small></span>
          </label>}
          {/* Against the clock a board gives the player whose turn it is time to read the clue and answer it, and a
              quiz or a connection game gives everyone time to answer each question or clue. Top 10 has no clock:
              the host reveals the list when everyone has answered. */}
          {format !== topTenFormat && <label className="check-row">
            <input type="checkbox" role="switch" checked={timers} onChange={(event) => {
              onEdit();
              setTimers(event.target.checked);
            }} />
            <span>{t("setup.timers")}<small>{t(format === "board" ? "setup.timersHint" : `setup.timersHint.${format}`)}</small></span>
          </label>}
          <div className="go-dock">
            {/* What is missing is said beside the button it holds back. */}
            {!ready && <p className="dock-note" role="status">{t(named ? "setup.distinct" : "setup.named")}</p>}
            <BackButton label={t("common.back")} onClick={onBack} />
            <button className={restart ? "button button-outline" : "button"} type="submit" disabled={!ready}>{t(restart ? "table.startNew" : "setup.start")}</button>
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
  // The page the address named when the site was opened: a game, one of the library's groups, or the library.
  const [arrival] = useState(() => pageIn(window.location.pathname));
  const [catalogGroup, setCatalogGroup] = useState(arrival.group ?? "all");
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
    // So does a bingo card a friend sent, on its own page.
    if (arrival.format === bingoFormat && hasCardLink(window.location.hash)) return { page: "edit", format: bingoFormat };
    if (saved && wasPlaying(saved.id)) return { page: "play", format: saved.format };
    // A reload while a game was being made comes back to its builder, where the draft is waiting.
    const marked = historyPage();
    const making = marked && ["edit", "setup"].includes(marked.page) &&
      (Object.hasOwn(formats, marked.format) || ownFormats.includes(marked.format));
    if (making) return { page: "edit", format: marked.format };
    // A game's own address opens that game, ready to be made.
    return !marked && arrival.format ? { page: "edit", format: arrival.format } : { page: "home" };
  });
  const [drafts, setDrafts] = useState(() => Object.fromEntries(
    [...Object.keys(formats), bingoFormat, friendsFormat, impostorFormat, dragonFormat, auctionFormat, fireworksFormat].map((format) => [format, savedDraft(format, readSaved(draftKey(format), undefined))]),
  ));
  const [session, setSession] = useState(() => readSession(null));
  const [nextSession, setNextSession] = useState(null);
  // The game this tab had on the table when another tab started a new one: named in a notice where the game was.
  const [displaced, setDisplaced] = useState(null);
  // Counts the saved games opened from the account panel, so the builder starts afresh with each one.
  const [opened, setOpened] = useState(0);
  // A game just opened from the panel or a shared link: the builder shows its draft first, once.
  const revealDraft = useRef(false);
  const takeReveal = () => {
    const reveal = revealDraft.current;
    revealDraft.current = false;
    return reveal;
  };
  const [savedNames, setSavedNames] = useState(() => savedRoster(readSaved(rosterKey, "")));
  // A group brought in from results belongs to this game, not to the device's saved friends list.
  const roster = screen.group?.roster ?? savedNames;
  // How much the table drinks in the card games: remembered on the device, and changeable in a game.
  const [drinks, setDrinks] = useState(() => savedDrinkLevel(readSaved(drinksKey, undefined)));
  const [playerCount, setPlayerCount] = useState(() => {
    const savedCount = readSaved(playerKey, 4);
    return playerCounts.includes(savedCount) ? savedCount : 4;
  });
  const account = useAccount();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  // The admin panel when it is open: `notice` names what to say at its top, if anything.
  const [adminPanel, setAdminPanel] = useState(null);
  // An address that asks for the admin panel (`?admin`), with the one-time code of an invite if it carries one.
  const [adminLink, setAdminLink] = useState(() => adminLinkIn(window.location.search));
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
  const confirmationOpener = useRef(null);
  const { page, game: setupGame, started, stepped } = screen;
  // A game on the table is drawn by its own screen, whatever page this tab was on: see src/table.mjs.
  const format = screenFormat(screen, session);
  // No game to show where one was: another tab replaced it, or it is no longer saved.
  const lost = page === "play" && (Boolean(displaced) || !session);
  const party = isPartyFormat(format);
  const truthDare = format === truthDareFormat;
  const dragon = format === dragonFormat;
  const auction = format === auctionFormat;
  const fireworks = format === fireworksFormat;
  const friendsQuiz = format === friendsFormat;
  const impostor = format === impostorFormat;
  // Top 10 is made in the builder like the other trivia games and has a play screen of its own.
  const topTen = format === topTenFormat;
  // Games with a dedicated setup and play screen.
  const ownScreens = truthDare || ownFormats.includes(format);
  // These games manage focus and scrolling between turns themselves.
  const round = page === "play" && session && !lost && !ownFormats.includes(format)
    ? (topTen ? session.round : party || truthDare ? session.completed.length : session.current?.index) : null;
  const sessionIsFinished = finishedSession(session);
  const finished = page === "play" && !lost && sessionIsFinished;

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
  useEffect(() => { rememberPlaying(page === "play" && !lost ? session?.id : null); }, [page, lost, session?.id]);
  // What is counted: the page on screen, and a game that reaches its end while it is being played. A finished
  // game that is only looked at again is not a game finished.
  useEffect(() => { trackView(finished ? "done" : page, format); }, [page, format, finished]);
  const played = useRef(null);
  // The game started on this visit and when, so a game that is finished can say how long it took.
  const launched = useRef(null);
  useEffect(() => {
    const before = played.current;
    played.current = session ? { id: session.id, finished: sessionIsFinished } : null;
    if (page !== "play" || lost || !session || !sessionIsFinished || before?.id !== session.id || before.finished) return;
    const minutes = launched.current && launched.current.id === session.id ? Math.round((Date.now() - launched.current.at) / 60000) : undefined;
    track("finish", { format: session.format, detail: { minutes } });
  }, [page, session?.id, sessionIsFinished]);
  // An address with `?admin` opens the admin panel, after signing in if nobody is; with an invite's code it first
  // makes the account an admin. The address is tidied at once, so the code is not left in the bar or the history.
  useEffect(() => {
    if (!adminLink || !account.known) return;
    const { code } = adminLink;
    setAdminLink(null);
    const address = new URL(window.location.href);
    address.searchParams.delete("admin");
    try { history.replaceState(history.state, "", address.pathname + address.search + address.hash); } catch { /* Kept as it is. */ }
    account.requireAccount("admin", async () => {
      if (!code) return void setAdminPanel({ notice: null });
      const made = await account.claimAdmin(code).catch(() => false);
      setAdminPanel({ notice: made ? "admin.claimed" : "admin.claimFailed" });
    });
  }, [adminLink, account.known]);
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
  // The library's address: the site's root in the language on screen, or the group the library shows.
  const library = pagePath(language, { group: catalogGroup });
  shown.current = { page, format, session, lost, setScreen, library, stepBack };
  // Set while the site itself steps back off its own history entry, so that step is not read as the Back button.
  const steppingBack = useRef(false);
  // True until the history has been told about the page the site opened on.
  const opening = useRef(true);
  useEffect(() => {
    const marked = historyPage();
    // The visit opened on a game's own address: the entry it arrived on shows the game.
    const landed = opening.current && !marked && page === "edit" && format === arrival.format;
    opening.current = false;
    if (page !== "home") {
      const address = pagePath(language, { format });
      const moved = marked && (marked.page !== page || marked.format !== format);
      if (landed) markHistory("replaceState", page, format, address, true);
      else if (marked?.landing && moved) {
        // The visitor has moved on from the game the visit opened on: its entry is the library's from here.
        showAddress(library, null);
        markHistory("pushState", page, format, address);
      } else markHistory(marked ? "replaceState" : "pushState", page, format, address, marked?.landing === true);
    } else if (marked?.landing) showAddress(library, null);
    else if (marked && !steppingBack.current) {
      // The library was reached by a link on the page: its entry is the one underneath.
      steppingBack.current = true;
      window.history.back();
    } else if (!marked) showAddress(library);
    // The builder's tab says what the game is, as its address does to a search engine; a game's later steps name the game.
    showHead(t, language, page === "home" ? { group: catalogGroup } : { format },
      page === "home" || page === "edit" ? undefined : `${t(`format.${format}.name`)} · One More`);
  }, [page, format, language, catalogGroup]);
  useEffect(() => {
    function onPop() {
      const now = shown.current;
      // Back on the library's entry, whose address may be from before a change of language or group.
      if (steppingBack.current) { steppingBack.current = false; showAddress(now.library); return; }
      // A bingo card's link opened over the page it belongs to changes only the end of the address: no way back.
      if (hasCardLink(window.location.hash)) { now.setScreen({ page: "edit", format: bingoFormat }); return; }
      const marked = historyPage();
      if (!marked) {
        // Back: one step up, the way the page's own link goes. A game steps back to where it was set up, and
        // waits there to be gone back into.
        if (now.page === "setup") now.setScreen({ page: "edit", format: now.format });
        else if (now.page === "play" && now.session && !now.lost) now.stepBack();
        else if (now.page !== "home") now.setScreen({ page: "home" });
        return;
      }
      // Forward on to a page that was left: the game if it is still there, or the builder with its draft.
      const known = Object.hasOwn(formats, marked.format) || ownFormats.includes(marked.format);
      const active = readSession(now.session);
      if (marked.page === "play" && active) {
        setSession(active);
        now.setScreen({ page: "play", format: active.format });
      }
      else if (marked.page !== "play" && known) now.setScreen({ page: "edit", format: marked.format });
      else { steppingBack.current = true; window.history.back(); }
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // The site may be open in several tabs, and the device keeps one game. A tab hears at once when another tab
  // starts a new game or plays on: its own game is then either the same one, moved on, or no longer on the table.
  useEffect(() => {
    function onStorage(event) {
      if (event.key !== sessionKey && event.key !== null) return;
      const now = shown.current;
      const active = readSession(null);
      const playing = now.page === "play" && now.session && !now.lost;
      const changed = tableCheck(now.session, active) !== "current";
      if (playing && changed) setDisplaced(lostGame(now.session));
      // A replacement can only be confirmed for the game named in the dialog.
      if (changed || finishedSession(active)) setNextSession(null);
      setSession(active);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { save(playerKey, playerCount); }, [playerCount]);
  useEffect(() => { save(rosterKey, savedNames); }, [savedNames]);
  useEffect(() => { save(drinksKey, drinks); }, [drinks]);
  useScreenAwake(page === "play" && Boolean(session) && !sessionIsFinished);

  // A change of page is one view transition where the browser has them: the old page fades into the new one
  // and the game's picture moves across. Elsewhere, and with motion reduced, the page simply changes.
  function setScreen(next, group) {
    const change = () => {
      setNextSession(null);
      setDisplaced(null);
      setPage(next.format === format && screen.group ? { ...next, group: screen.group } : next);
      if (group) setCatalogGroup(group);
    };
    const same = next.page === page && next.format === format;
    // The tap that is changing the page, if a tap is: a second one in the same spot is not for the new page.
    if (!same) pageTap.current = lastTap.current && performance.now() - lastTap.current.time < 100 ? lastTap.current : null;
    // Never leave a snapshot of a private card or ballot on screen during navigation.
    if (same || (page === "play" && (impostor || friendsQuiz)) || !document.startViewTransition || motionOff()) {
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
  // The way back from a game is one step, not the whole way to the library: a tester in the middle of a deck
  // wanted to change its vibe and was sent past the builder to the list of games, where she lost the game too.
  // A trivia game steps back to its players, with the names and rules it was started with, and any other game to
  // the page it was set up on. The game stays on the table, and that page says so and leads back into it.
  function stepBack() {
    if (!session || lost) return home();
    if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
    const played = session.format;
    const next = stepBackScreen(session, !(isPartyFormat(played) || played === truthDareFormat || ownFormats.includes(played)));
    // The players page counts its players with the number the device remembers: it is the game's number again.
    const players = next.started?.names.length;
    if (players && players !== triviaPlayers && playerCounts.includes(players)) setPlayerCount(players);
    setScreen(next);
  }
  // The way back into the game that waits. A name changed on the page it was stepped back to goes along: the
  // players page of a trivia game, when it was reached from that game, and the friends list of a deck of cards.
  const typedNames = useRef(null);
  function resume() {
    const deck = isPartyFormat(session.format) ? readRoster(roster, playerCount, (number) => t("roster.player", { number })) : null;
    const names = page === "setup" && started ? typedNames.current : deck && !deck.error ? deck.names : null;
    if (names && page !== "play") updateSession((previous) => renamePlayers(previous, names));
    setScreen({ page: "play", format: session.format });
  }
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
    track("shared_open", { format: sharedFormat });
    dismissShared();
    openSaved({ format: sharedFormat, draft });
  }

  // Whether the builder holds a game for this format that is not saved as it stands, which opening another would lose.
  function unsavedDraft(savedFormat) {
    const current = drafts[savedFormat];
    return Boolean(current?.game) && !matchesSaved(savedFormat, current);
  }

  function persistSession(next) {
    stored.current = save(sessionKey, next);
    setSession(next);
  }

  const latestSession = () => stored.current ? readSession(session) : session;

  function launch(next, again = false) {
    const id = newSessionId();
    launched.current = { id, at: Date.now() };
    track("start", { format: next.format, detail: { players: (next.teams ?? next.players)?.length, again } });
    persistSession({ ...next, id });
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

  // The game this tab shows, as the device has it now. When another tab has started a new game since, this tab
  // says so where its game was and saves nothing: a tab left open never writes over the newer game.
  function currentSession() {
    const active = latestSession();
    if (tableCheck(session, active) === "current") return active;
    setDisplaced(lostGame(session));
    setSession(active);
    return null;
  }

  function updateSession(update) {
    const next = tableUpdate(session, currentSession(), update);
    if (next) persistSession(next);
  }

  function replay(create) {
    const active = currentSession();
    if (finishedSession(active)) launch(create(active), true);
    else if (active) setSession(active);
  }

  // The question about a new game holds the game as it was set up, so any later change to that setup withdraws it.
  const withdrawStart = () => setNextSession(null);
  function changeRoster(value) {
    withdrawStart();
    if (screen.group) setPage((current) => ({ ...current, group: { ...current.group, roster: value } }));
    else setSavedNames(value);
  }
  const changePlayerCount = (value) => { withdrawStart(); setPlayerCount(value); };
  // A trivia game has a player for every number key, so the count the card games may have set higher stops there.
  const triviaPlayers = Math.max(minTeams, Math.min(maxTeams, playerCount));
  // The friends list the card games keep on this device, when it can be used as it stands.
  const friends = useMemo(() => {
    const read = roster.trim() ? readRoster(roster, 0) : null;
    return read && !read.error ? read.names : [];
  }, [roster]);

  function chooseGame(selectedFormat, size, preference, names) {
    if (document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
    if (size) setPlayerCount(size);
    if (preference) setDrinks(pickerDrinkLevel(selectedFormat, preference, drinks));
    const next = { page: "edit", format: selectedFormat };
    if (names) {
      next.group = { names, roster: groupRoster(names) };
    } else if (size && roster.trim() && size !== friends.length) {
      // A custom count in Pick for us should work even if a different group is saved.
      next.group = { roster: "" };
    }
    setScreen(next);
  }
  const namesAtTable = finished && tableNames(session);
  const nextGame = finished && <GamePicker key={session.id} names={namesAtTable} size={namesAtTable.length}
    formats={nextGames(format)} onGroup={showLibrary}
    onCreate={(pick, size, preference) => chooseGame(pick, size, preference, namesAtTable)} />;

  function confirmStart() {
    if (!nextSession) return;
    const active = latestSession();
    // A storage event may still be on its way from another tab.
    if (tableCheck(session, active) !== "current" || finishedSession(active)) {
      setSession(active);
      keepCurrentGame();
      return;
    }
    launch(nextSession);
  }

  function keepCurrentGame() {
    withdrawStart();
    const opener = confirmationOpener.current;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else main.current?.querySelector("[data-page-heading]")?.focus({ preventScroll: true });
  }

  const changeDrinks = (value) => { withdrawStart(); setDrinks(value); };
  const startParty = (game, names) => start(createPartySession(format, game, names, { drinks }));
  // A game that was stepped back from waits on the table while the page it was made on is open. Until it is
  // finished, that page's own button starts another game and says so.
  // A finished game is only shown there to whoever has just stepped back from its results: they are one step away.
  const onTable = waitsOnTable({ page, format }, session, { replaced: Boolean(displaced) }) && (!sessionIsFinished || stepped === true);
  const restart = onTable && !sessionIsFinished;
  const rosterProps = {
    roster, onRosterChange: changeRoster, playerCount, onPlayerCountChange: changePlayerCount,
    drinks, onDrinksChange: changeDrinks, restart,
  };
  // A sale takes the ready-made lots this device has not seen sold yet, and remembers the ones it sells.
  function auctionSession(names, settings) {
    const seen = savedSeenLots(readSaved(seenLotsKey, []));
    const next = createAuctionSession(names, { ...settings, language, avoid: seen }, content.auction);
    save(seenLotsKey, seenLots(seen, next));
    return next;
  }
  // So does a game of The Impostor with its words. A group's own list only remembers its words while it is played.
  function impostorSession(names, settings, previous) {
    const own = settings.pack === "custom";
    const next = dealImpostor(names, { ...settings, language }, content.impostor,
      own ? previous : { seen: savedSeenWords(readSaved(seenWordsKey, previous?.seen ?? [])) });
    if (!own) save(seenWordsKey, next.seen);
    return next;
  }
  // A level changed during a game applies to that game at once and is what the next game starts with.
  const changeDrinksInPlay = (action) => (level) => {
    setDrinks(level);
    updateSession((previous) => action(previous, { type: "drinks", level }));
  };

  return (
    <div className="app-shell" data-page={page}>
      <SiteHeader group={catalogGroup} onHome={home} onGroup={showLibrary}
        journey={page === "home" || lost ? null : {
          page, party: party || ownScreens,
          // A step already done is the way back to it: the builder from the players' page, and either of them from
          // a game, which waits on the table meanwhile.
          onMake: page === "setup" || (page === "play" && session) ? () => setScreen({ page: "edit", format }) : undefined,
          onTeams: page === "play" && session && !party && !ownScreens ? stepBack : undefined,
        }} />
      {page !== "home" && <Backdrop kind={lost ? "quiet" : page !== "play" || !session ? "quiet" : dragon || fireworks ? "embers"
        : party || ownScreens ? "party" : "trivia"} session={session} />}
      <main ref={main} key={lost ? "lost" : `${page}-${format ?? "catalog"}`} className="page-scene" data-arrives={arrives ? "" : undefined}>
        {/* A game that was stepped back from is still on the table: the pages it was made on say so, with the way
            back into it, so a step back never costs the game. */}
        {onTable && <GameOnTable game={session} finished={sessionIsFinished} onResume={resume} />}
        {/* The game that was here has been replaced from another tab: say so, and offer the game that is on the table. */}
        {lost && <div className="standard-page lost-game">
          <Heading>{t("lost.heading")}</Heading>
          <section className="panel" aria-label={t("lost.heading")}>
            <p>{displaced && session ? t("lost.replaced", { game: gameLabel(t, displaced) }) : t("lost.gone")}</p>
            {session && <p className="lost-now"><span className="live-dot" aria-hidden="true" />
              {t("lost.now", { game: gameLabel(t, lostGame(session)) })}</p>}
            <div className="action-row">
              {session && <button className="button" onClick={() => setDisplaced(null)}>{t("lost.resume")}</button>}
              <button className={session ? "button button-outline" : "button"} onClick={home}>{t("lost.back")}</button>
            </div>
          </section>
        </div>}
        {page === "home" && <Catalog group={catalogGroup} morph={morph} groupSize={friends.length || playerCount} kept={drafts[bingoFormat]?.cards.length ? bingoFormat : undefined}
          shared={shared && { ...shared, unsaved: shared.state === "ready" && unsavedDraft(shared.format) }}
          onOpenShared={openShared} onDismissShared={dismissShared}
          resume={session && { format: session.format, game: session.game, finished: sessionIsFinished,
            progress: !sessionIsFinished && resumeProgress(session, t) }}
          onResume={() => setScreen({ page: "play", format: session.format })}
          onFeedback={() => setFeedbackOpen(true)} onGroup={showLibrary}
          onCreate={chooseGame} />}
        {page === "edit" && truthDare && <TruthDareSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createTruthDareSession(names, { ...settings, drinks }))} />}
        {page === "edit" && dragon && <DragonSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createDragonSession(names, { ...settings, drinks, language }, content.dragon))} />}
        {page === "edit" && format === bingoFormat && <Bingo roster={roster} onRosterChange={changeRoster} onBack={home}
          draft={drafts[format]} onUpdate={updateDraft} />}
        {page === "edit" && friendsQuiz && <FriendsSetup {...rosterProps} onBack={home}
          draft={drafts[format]} onUpdate={updateDraft}
          onStart={(names, settings) => start(dealFriends(names, { ...settings, language }))} />}
        {page === "edit" && impostor && <ImpostorSetup {...rosterProps} onBack={home}
          draft={drafts[format]} onUpdate={updateDraft}
          onStart={(names, settings) => start(impostorSession(names, settings))} />}
        {page === "edit" && auction && <AuctionSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(auctionSession(names, { ...settings, drinks }))} />}
        {page === "edit" && fireworks && <FireworksSetup draft={drafts[format]}
          {...rosterProps} onUpdate={updateDraft} onBack={home}
          onStart={(names, settings) => start(createFireworksSession(names, { ...settings, drinks, language }, content.fireworks))} />}
        {page === "edit" && !ownScreens && <Editor key={`${format}-${opened}`} format={format} draft={drafts[format]} onUpdate={updateDraft}
          takeReveal={takeReveal}
          {...rosterProps} onBack={home}
          onPlay={party ? startParty : (game) => setScreen({ page: "setup", format, game })} />}
        {page === "setup" && <Setup format={format} game={setupGame}
          onStart={(names, rules, typed) => {
            // A device without a friends list keeps the names typed here as one, so the next game, a card game
            // too, starts with the same people. A list the host already has is never written over.
            if (typed && !screen.group && !roster.trim() && names.every((name) => !/[,，、;；\n]/.test(name))) setSavedNames(names.join("\n"));
            start(topTen ? createTopTenSession(setupGame, names) : createSession(format, setupGame, names,
              { penalty: rules.penalty, timers: rules.timers, betTile: pickBetTile(setupGame) }));
          }}
          players={triviaPlayers} friends={friends} started={started} groupNames={screen.group?.names} restart={restart} typed={typedNames}
          onPlayersChange={changePlayerCount} onEdit={withdrawStart}
          onBack={() => setScreen({ page: "edit", format })} />}
        {page === "play" && !lost && party && <PartyGame session={session}
          onAction={(action) => updateSession((previous) => partyAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(partyAction)}
          onReplay={() => replay((previous) => createPartySession(previous.format, previous.game, previous.players,
            { drinks: drinkLevel(previous) }))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && truthDare && <TruthDareGame session={session}
          onAction={(action) => updateSession((previous) => truthDareAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(truthDareAction)}
          onReplay={() => replay((previous) => createTruthDareSession(previous.players, previous))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && dragon && <DragonGame session={session}
          onAction={(action) => updateSession((previous) => dragonAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(dragonAction)}
          onReplay={() => replay((previous) => createDragonSession(previous.players, { ...previous, language }, content.dragon))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && friendsQuiz && <FriendsGame key={session.id + "-" + session.log.length} session={session}
          onAction={(action) => updateSession((previous) => friendsAction(previous, action))}
          onReplay={() => replay((previous) => dealFriends(previous.players, previous, previous))}
          nextGame={nextGame} onChange={() => setScreen({ page: "edit", format })} onBack={stepBack} />}
        {page === "play" && !lost && impostor && <ImpostorGame key={session.id + "-" + session.step} session={session}
          onAction={(action) => updateSession((previous) => impostorAction(previous, action))}
          onReplay={() => replay((previous) => impostorSession(previous.players, previous, previous))}
          nextGame={nextGame} onChange={() => setScreen({ page: "edit", format })} onBack={stepBack} />}
        {page === "play" && !lost && auction && <AuctionGame session={session}
          onAction={(action) => updateSession((previous) => auctionAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(auctionAction)}
          // The next sale of the evening: the host's lots that are still unsold, and others of ours.
          onReplay={() => replay((previous) => auctionSession(previous.players, { ...previous, ownLots: unsoldOwnLots(previous) }))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && fireworks && <FireworksGame session={session}
          onAction={(action) => updateSession((previous) => fireworksAction(previous, action))}
          onDrinksChange={changeDrinksInPlay(fireworksAction)}
          // The next box of the evening has other lines in it than the ones this table has had.
          onReplay={() => replay((previous) => createFireworksSession(previous.players,
            { ...previous, drinks: drinkLevel(previous), language, seen: seenLines(previous) }, content.fireworks))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && topTen && <TopTenGame session={session}
          onAction={(action) => updateSession((previous) => topTenAction(previous, action))}
          onReplay={() => replay((previous) => createTopTenSession(previous.game, previous.teams.map(({ name }) => name)))}
          onBack={stepBack} nextGame={nextGame} />}
        {page === "play" && !lost && !party && !ownScreens && !topTen && <HostGame session={session}
          onAction={(action) => updateSession((previous) => hostAction(previous, action))}
          onRematch={() => replay((previous) => createSession(previous.format, previous.game,
            previous.teams.map(({ name }) => name),
            { penalty: previous.penalty, timers: previous.timers, betTile: pickBetTile(previous.game) }))}
          onBack={stepBack} nextGame={nextGame} />}
      </main>
      {/* The way to the feedback form: a speech bubble in the corner of the library, where it is in nobody's way. */}
      {page === "home" && <FeedbackButton open={feedbackOpen} onOpen={() => setFeedbackOpen(true)} />}
      {/* A new game would end the one in progress: asked in a pop-up over the page, where it cannot be missed. */}
      <NewGameDialog open={Boolean(nextSession)} current={session}
        onStart={confirmStart} onKeep={keepCurrentGame} />
      <AccountPanel onOpen={openSaved} unsavedDraft={unsavedDraft} onFeedback={() => setFeedbackOpen(true)}
        onAdmin={() => setAdminPanel({ notice: null })} />
      <FeedbackPanel open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      {adminPanel && <Suspense fallback={null}>
        <AdminPanel open notice={adminPanel.notice} onClose={() => setAdminPanel(null)} />
      </Suspense>}
    </div>
  );
}
