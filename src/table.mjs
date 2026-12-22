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
