// One game is on the table at a time, saved on the device, and the site may be open in several tabs. A tab that
// still shows a game another tab has since replaced once drew the new game with the old game's screen: a Jeopardy
// board handed to the card games' page, which left an empty cream screen at the end of a deck. So what a tab shows
// is decided here, from the saved game itself.

// The game a page is about. A game on the table decides it, whatever the page was opened for.
export function screenFormat(screen, session) {
  return screen?.page === "play" && session ? session.format : screen?.format;
}

// What the device's saved game means to a tab that shows `mine`: it is the same game ("current"), another game has
// taken its place ("replaced"), or no game is saved any more ("gone"). A tab without a game has nothing to lose.
export function tableCheck(mine, stored) {
  if (!mine) return "none";
  if (!stored) return "gone";
  return stored.id === mine.id ? "current" : "replaced";
}

// What a tab does with a change to its game: only the tab that still has the game on the table saves, so a tab
// left open on an older game never writes over the newer one. Returns the game to save, or null to save nothing.
export function tableUpdate(mine, stored, update) {
  if (tableCheck(mine, stored) !== "current") return null;
  return { ...update(stored), id: stored.id };
}

// The game a tab lost, as the notice names it.
export function lostGame(session) {
  return session ? { format: session.format, title: typeof session.game?.title === "string" ? session.game.title : "" } : null;
}

// One step back from a game on the table. A player in the middle of a deck wanted another theme and the only way
// back led to the library, past the page she was looking for. A game with players to name steps back to them, with
// the names and the rules it was started with; every other game steps back to the page it was set up on.
export function stepBackScreen(session, namesPlayers) {
  const { format } = session;
  if (!namesPlayers) return { page: "edit", format, stepped: true };
  return { page: "setup", format, game: session.game, stepped: true,
    started: { names: session.teams.map(({ name }) => name), penalty: session.penalty === true, timers: session.timers === true } };
}

// The pages a game was made on say that it is still on the table, with the way back into it: the pages of that
// game only, while it is not over, and not in a tab whose game another tab has replaced.
export function waitsOnTable(screen, session, { finished = false, replaced = false } = {}) {
  return Boolean(session) && !finished && !replaced && (screen?.page === "edit" || screen?.page === "setup") && screen.format === session.format;
}

// The names a game on the table is played under, changed on the page it was stepped back to. A tester who had
// started as "Player 1" stepped back to type the real names, pressed "Back to the game" and found them gone. Only
// the names go along, and only when there are as many as the game has players: a different number is a new game.
// A trivia game keeps its players as `teams`; a deck of cards keeps names, and a pick that is one of them.
export function renamePlayers(session, names) {
  if (!session || !Array.isArray(names)) return session;
  const clean = names.map((name) => typeof name === "string" ? name.trim() : "");
  if (clean.some((name) => !name) || new Set(clean.map((name) => name.toLowerCase())).size !== clean.length) return session;
  if (Array.isArray(session.teams)) {
    if (clean.length !== session.teams.length || session.teams.every((team, index) => team.name === clean[index])) return session;
    return { ...session, teams: session.teams.map((team, index) => ({ ...team, name: clean[index] })) };
  }
  if ((session.format === "likely" || session.format === "never") && Array.isArray(session.players)) {
    if (clean.length !== session.players.length || session.players.every((name, index) => name === clean[index])) return session;
    const picked = session.players.indexOf(session.pick);
    return { ...session, players: clean, ...(picked >= 0 ? { pick: clean[picked] } : {}) };
  }
  return session;
}

// A finished game knows who actually played, even if the device has a different saved friends list.
export function tableNames(session) {
  return session.players ?? session.teams.map(({ name }) => name);
}

// The shared names field treats commas and semicolons as separators. Keep one seat per trivia team,
// even when a team name contains punctuation or two names normalize to the same spelling.
export function groupRoster(names) {
  const used = new Set();
  return names.map((name, index) => {
    const base = name.normalize("NFC").replace(/\s*[,，、;；\n]+\s*/g, " ").trim().slice(0, 24) || String(index + 1);
    let label = base;
    for (let n = 2; used.has(label.toLowerCase()); n++) {
      const suffix = " " + n;
      label = base.slice(0, 24 - suffix.length) + suffix;
    }
    used.add(label.toLowerCase());
    return label;
  }).join("\n");
}
