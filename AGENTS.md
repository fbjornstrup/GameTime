# Prototype Instructions

These are the rules that hold everywhere. What the host decided about one game or one part of the site is in `docs/notes/`, one file for each, and is just as binding: read the files that cover what you are about to change before you change it, and nothing else.

| Before you change | Read |
| --- | --- |
| Jeopardy, Quickfire Quiz, Guess the Connection | `docs/notes/jeopardy-and-quizzes.md` |
| 2027 Bingo Card | `docs/notes/bingo.md` |
| Who knows me best? | `docs/notes/friends.md` |
| The Impostor | `docs/notes/impostor.md` |
| Top 10 | `docs/notes/top-10.md` |
| Truth or Dare, Most Likely To, Never Have I Ever, or the drinking levels | `docs/notes/card-games.md` |
| Dragon's Teeth | `docs/notes/dragons-teeth.md` |
| Countdown to Midnight | `docs/notes/countdown-to-midnight.md` |
| Light the Fuse | `docs/notes/light-the-fuse.md` |
| Quiz of the Year | `docs/notes/quiz-of-the-year.md` |
| Under the Hammer | `docs/notes/under-the-hammer.md` |
| What the AI writes, its fact check, or how much of it a visitor gets | `docs/notes/ai-writing.md` |
| The builder, "Who's playing?", back and forward, starting a new game | `docs/notes/making-a-game.md` |
| The library, the header, or adding a game | `docs/notes/library-and-header.md` |
| How any screen looks, moves or fits | `docs/notes/screens.md` |
| Signing in, saved games, share links, passwords | `docs/notes/accounts.md` |
| Feedback, visitor numbers, the admin panel | `docs/notes/feedback-and-numbers.md` |
| Addresses, search engines, the example questions under a game, the Back button | `docs/notes/addresses-and-search.md` |

A new decision goes into the file it belongs to, and into this one only when it holds for the whole site: this file is read in full every time, so keep it short.

The website is named One More. Use the blue overlapping-card return-arrow logo and lowercase wordmark in `public/brand/`, keeping the existing blue-and-ivory theme. Preserve the existing internal storage keys and settings directory so saved games and API settings continue working.

Keep the header logo crisp: use the SVG card mark with native serif lettering rather than a scaled raster wordmark. Preserve clear letter spacing at desktop and phone sizes.

The header has no motion switch. The host had the round "Reduce motion" button removed, so reduced motion follows the device's own setting (`prefers-reduced-motion`) and nothing else; do not add an in-app switch or a saved setting for it again.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in the notes file they belong to, or here when they hold everywhere.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

The selected illustrated game-night design uses warm ivory, chunky navy sans-serif headings, and cobalt controls with warm yellow and coral accents. The desktop library puts the sketched game-night scene on the left and a continuous game menu on the right. Keep the hero compact on phones so the game choices are within easy reach. Carry the palette and type through creation, team setup, and play.

Interactions should feel responsive and polished within this theme. Use animated menu expansion, short screen and card entrances, visible round progress, loading feedback, and score or vote feedback. Respect the system's reduced-motion preference and keep controls responsive during transitions.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

The app also deploys to Vercel through `api/generate.js` and `vercel.json`. The live site is the Vercel project `one-more`, at https://one-more-sand.vercel.app and https://onemoreround.site. Production follows `main`: a pull request merged into `main` goes live on its own, and other branches get preview builds only. The OpenAI key is a setting on that project for Production only, never in the repository, so a preview build has no key and is never promoted to production; to publish by hand, build `main` for production instead. Keep the request handling in `server/generate.mjs` so the dev server, the Sites worker, and the Vercel Function all share it.

Saved games, drafts, and the friends list are checked in `src/storage.mjs` when they are read, so unusable data is ignored instead of breaking a screen. When a saved shape changes, update those checks and `tests/storage.test.mjs`, and keep accepting what earlier builds saved.

The game speaks English, Danish, German, French and Japanese, chosen with the globe menu at the end of the header (beside the logo on phones). The choice is saved under `roundcraft.language.1`. A first visit is in English whatever the browser's language, since the host asked for the whole app to start in English; a language picked in the menu is kept. Do not go back to following the browser's language. The one other thing that chooses a language is the address: a visit that opens in a language's own folder ("/da/jeopardy", what a search in Danish finds) is in that language when none was picked before, and keeps it (`chooseLanguage` in `src/i18n/languages.mjs`, see `docs/notes/addresses-and-search.md`). Switching language changes the whole game: screens, the Surprise me library, Truth or Dare prompts, and the language the AI writes in.

All wording lives in `src/i18n/<language>.mjs`; screens read it through `useLanguage()` in `src/Language.jsx` and never hard-code text. English (`en.mjs`) is the reference and its wording is the approved original copy. When a text is added or changed, change every language file; `tests/i18n.test.mjs` fails if a language is missing a text, loses a `{placeholder}`, or has a built-in game that cannot be played. Keep translations about as long as the English so buttons and the phone layout still fit.

A game remembers the language it was written in (`game.language`), so card openings and AI rewrites stay in that language after a switch; a game without one is English. `partyPrefixes` and `partyExamples` in `src/party.mjs` hold each language's card opening and the example given to the AI; `cardGrammar` in `server/generate.mjs` holds the grammar hint that goes with them. The AI brief in `server/generate.mjs` stays in English and gains a language instruction; its errors carry a `code` that the screens translate.

The game is played on phones as much as on laptops. Anything a finger presses is at least 44 px in both directions on touch screens (`@media (pointer: coarse)` in `src/styles.css`), and hover colours sit inside `@media (hover: hover)` so they do not stick after a tap. A phone held sideways has its own tighter layout (`orientation: landscape` with `max-height: 500px`). Offer Full screen only where the browser can do it; an iPhone cannot. The screen is kept awake while a game is on the table. A game's own words carry the game's language (`lang={gameLanguage(game)}`) so they hyphenate correctly after a language switch. The page stays light: do not add a dark theme.

The host had the games play-tested from every angle (a table of testers on each game, on phones and laptops, trying to break them) and asked for what they found to be fixed. These hold since then:

A double tap never does two things. In a trivia game a tap that lands within 400 ms of a new screen is ignored for opening a tile, revealing and skipping (`act` in `src/HostGame.jsx`): a second tap on a scoring button used to open the tile that came up under the finger. "Pass this turn" in Dragon's Teeth passes one friend however fast it is tapped.

Left as it is, on purpose: a window narrower than 320 px may scroll sideways.

Every `@keyframes` in `src/styles.css` needs a name of its own: a later one with the same name silently replaces the earlier one everywhere. The library's buzzer rings are `hero-ring`; when they were also called `buzz-ring`, the winning buzzer Jeopardy had then swelled up and faded away.

The host then had the whole site battle-tested once more: nine testers at once, one each on the library and the app's frame, Jeopardy, the quiz and the connection game, the card games, Truth or Dare, Dragon's Teeth, the accounts, the rules read as code, and what the AI writes. These hold since then:

Looked at and left, on purpose: Forward after Back from team setup stays on the builder (the app keeps one entry of its own in the history); a hidden bet or the Final round's entries typed but not yet locked in are not kept over a reload; a team's name is hyphenated in the language of the screen, not of the name; a laptop window only 650 px high scrolls a little on the board; bravest of the night needs two dares and a clear lead.

The host then sent a brief with playtest notes and a new game, and asked for the empty screen a tester had met to be looked into first. These hold since then:

A tab never draws a game it does not have. The tester finished a Most Likely To deck in a tab that had been left open while another tab started a Jeopardy game, and got an empty cream screen: the tab read the device's newer game and drew it with the old game's page. One game is on the table at a time, so what a tab shows is decided from the saved game itself (`src/table.mjs`): the page follows the game's own format (`screenFormat`), and a tab whose game another tab has replaced says so where its game was ("Another game was started", with "Resume current game" and "Back to games") and saves nothing (`tableCheck`, `tableUpdate`), so a tab left open never writes over the newer game. Anything that still goes wrong while a page is drawn ends on a plain message with a way back, never on an empty page (`CrashGuard` in `src/Crash.jsx`), and is counted as an error. `tests/table.test.mjs` plays the two tabs.

Looked at and left as proposals, on purpose: an example of an inside joke on the home page's picture, which is the host's approved design and needs a mock first; a finished draft that hides its editor behind "Review & edit" with the answers covered, and setup that goes on while the AI writes, which are both a new flow for the builder; "Let the others guess" in Jeopardy, which goes against its turns; a choice between "Only ours" and "Mix with house forfeits" in Dragon's Teeth and the forfeit on a large card of its own, which go against what the host decided for the forfeits and for a table that does not move; a follow-up question after a vote; forfeits written by the AI; "One more with this group" for "Play again", which is on every game's last screen in five languages; ready-made sets to start from, which the host had removed. The notes also ask for a personal card among the first two of a deck: the brief still says never the first card, and a change to it has to be read against real output before it is kept.

`docs/design-qa.md` and `docs/qa/` record the approved look. Compare against them after any change that could affect a screen. Run `pnpm check` before finishing work.
