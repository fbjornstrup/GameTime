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
  if (!namesPlayers) return { page: "edit", format };
  return { page: "setup", format, game: session.game,
    started: { names: session.teams.map(({ name }) => name), penalty: session.penalty === true, timers: session.timers === true } };
}

// The pages a game was made on say that it is still on the table, with the way back into it: the pages of that
// game only, while it is not over, and not in a tab whose game another tab has replaced.
export function waitsOnTable(screen, session, { finished = false, replaced = false } = {}) {
  return Boolean(session) && !finished && !replaced && (screen?.page === "edit" || screen?.page === "setup") && screen.format === session.format;
}

