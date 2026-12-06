# Prototype Instructions

The website is named One More. Use the blue overlapping-card return-arrow logo and lowercase wordmark in `public/brand/`, keeping the existing blue-and-ivory theme. Preserve the existing internal storage keys and settings directory so saved games and API settings continue working.

Show the category-and-points game as Jeopardy in the catalog, setup, and play screens. Keep its existing `board` format identifier so drafts and saved games remain compatible.

Jeopardy uses shared-screen team buzzers: the first touch or number key locks the other teams out. Wrong answers reopen buzzing for the remaining teams, and the host can reset accidental buzzes. Only the winning buzzer can earn points. Use large two-column touch controls on phones and preserve first-buzz state after reload. These are shared-device buzzers, not separate phone connections. A finger buzzes when it lifts, so starting to scroll on a buzzer never counts; a mouse and the number keys buzz at once.

Jeopardy borrows its structure from jeopardy.life but only resembles it a little: keep our own look, wording, flow and names, and do not copy that site's texts, screens, share links, music or "What is…?" answers. A new game is five categories of five clues worth 100–500, written from up to five topics the host picks (ready-made chips or their own), plus one final clue.

One tile per game hides a bet, called "Hidden bet", never in the top row. The host taps the team that picked it; that team bets up to its score, or up to 500 if it has less, before seeing the clue. There are no buzzers on it: a right answer wins the bet and a wrong one loses it. The tile is chosen when the game starts and saved with it, so a reload keeps it.

The game ends with the "Final round". Its category shows under the board with a button that becomes the main action once every tile is played. The clue has a 60-second countdown that never ends the round by itself. After the answer the host enters what each team bet, up to its score, and whether it was right; a team without points has nothing to bet.

"Wrong answers lose points" is a switch on the team setup screen, off by default. With it on, a wrong buzz costs the clue's value and resetting the buzzers gives those points back. Play again keeps the choice.

The board's size is read from the game, never assumed: a game with a `final` clue is 5 × 5; a game saved by an earlier build is 4 × 4 without a hidden bet or final round and keeps playing as it was. Use `boardSize`, `itemCount`, `finalIndex` and `isOver` in `src/game.mjs` instead of fixed numbers.

Keep the header logo crisp: use the SVG card mark with native serif lettering rather than a scaled raster wordmark. Preserve clear letter spacing at desktop and phone sizes.

On logo hover or keyboard focus, gently fan the cards and spin the arrow once. Respect both the system and in-app reduced-motion preferences.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

The selected Supper Club design uses warm ivory surfaces, navy serif headings, French blue accents, blue table photography, circular game thumbnails, and fine dividers. The library has a split layout with a large heading and photo on the left and a continuous game menu on the right. Carry this design through creation, team setup, and play. Use action-led labels such as “Make your own” and “Create game” when introducing the game builder. AI personalization should feel intuitive in the inputs and actions.

Interactions should feel responsive and polished within this theme. Use animated menu expansion, short screen and card entrances, visible round progress, loading feedback, and score or vote feedback. Respect reduced-motion preferences and keep controls responsive during transitions.

Truth or Dare uses a blue spinning wheel before each friend's choice. Show the eligible friends, slow down onto the selected name, and reveal Truth, Dare, and Surprise me after landing. Preserve the selected friend on refresh and give everyone a turn before repeating names.

The wheel has light decelerating ticks and a short friend-reveal chime. Keep a visible mute control beside the wheel, remember its setting on this device, and stop all scheduled sounds when muted or leaving the wheel.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

The app also deploys to Vercel through `api/generate.js` and `vercel.json`. Keep the request handling in `server/generate.mjs` so the dev server, the Sites worker, and the Vercel Function all share it.

Saved games, drafts, and the friends list are checked in `src/storage.mjs` when they are read, so unusable data is ignored instead of breaking a screen. When a saved shape changes, update those checks and `tests/storage.test.mjs`, and keep accepting what earlier builds saved.

The game speaks English, Danish, German, French and Japanese, chosen with the globe menu at the end of the header (beside the logo on phones). The choice is saved under `roundcraft.language.1`; a first visit follows the browser's language. Switching language changes the whole game: screens, samples, the Surprise me library, Truth or Dare prompts, and the language the AI writes in.

All wording lives in `src/i18n/<language>.mjs`; screens read it through `useLanguage()` in `src/Language.jsx` and never hard-code text. English (`en.mjs`) is the reference and its wording is the approved original copy. When a text is added or changed, change every language file; `tests/i18n.test.mjs` fails if a language is missing a text, loses a `{placeholder}`, or has a built-in game that cannot be played. Keep translations about as long as the English so buttons and the phone layout still fit.

A game remembers the language it was written in (`game.language`), so card openings and AI rewrites stay in that language after a switch; a game without one is English. `partyPrefixes` and `partyExamples` in `src/party.mjs` hold each language's card opening and the example given to the AI; `cardGrammar` in `server/generate.mjs` holds the grammar hint that goes with them. The AI brief in `server/generate.mjs` stays in English and gains a language instruction; its errors carry a `code` that the screens translate.

Questions should be varied, fun, interesting and relevant in every game. The effort goes into what the AI writes, so improve the brief in `server/generate.mjs` and keep the ready-made library about its current size. The brief asks for surprising facts people enjoy hearing, one clear answer, no repeated answers, plausible wrong choices and a mix of connection types; it carries today's date, a few random angles so the same topic gives a different game each time, and outside English a hint to draw on that country's own culture. A new draft sends the answers of the draft it replaces as a list to avoid. The server writes a part of a trivia game once more when it repeats an answer, and reshuffles quiz choices that favour one position; neither ever becomes an error.

The AI runs on `gpt-6-luna` at its normal reasoning level; `OPENAI_MODEL` can name another model. A lower reasoning level was tried and gave wrong and muddled questions, so keep the normal one. The model's reasoning counts towards `max_output_tokens` and takes most of the time, and a hosted request has 60 seconds, so a Jeopardy board is written as six requests at once: one per category, each given its topic and a different side of it, and one for the title and final clue. The server puts them together, takes a point value off the front of a clue, and asks once more for a part that failed or that repeats a name or an answer. A quiz and a connection game are written the same way as two halves (`halves` in `server/generate.mjs`), which takes about 20 seconds instead of up to 36. Check a change to the brief against real output in several languages before keeping it.

Every trivia game the AI writes gets a second reading before it is played. The builder sends the finished draft back as a `check` request; the server has a sceptical checker (`checkBrief`) read it a few items at a time, and returns `fixes`: per item a short note and, when it is sure, a corrected item. A correction is read once more before it counts, and one the second reading would change again is returned as a note only. The builder holds the play button while this runs (with "Skip the check"), puts a green dot on what was corrected and an amber one on what is worth a second look, shows the note with the item, and offers "Put the original back". An item the host has edited is never touched, and a failed check never blocks a game. A single rewritten item is checked in the same request when there is time. The check is restrained on purpose: it reads like a table of friends, not a lawyer, and changes nothing for taste. Measured on 30 real games in five languages it caught 108 of 110 planted errors; when the checker's brief changes, run that test again, and count the correct items it changed as well as the errors it caught. The ready-made games are checked when they are written, not on the device.

The game is played on phones as much as on laptops. Anything a finger presses is at least 44 px in both directions on touch screens (`@media (pointer: coarse)` in `src/styles.css`), and hover colours sit inside `@media (hover: hover)` so they do not stick after a tap. A phone held sideways has its own tighter layout (`orientation: landscape` with `max-height: 500px`). Offer Full screen only where the browser can do it; an iPhone cannot. The screen is kept awake while a game is on the table. A game's own words carry the game's language (`lang={gameLanguage(game)}`) so they hyphenate correctly after a language switch. The page stays light: do not add a dark theme.

Forms use our own controls from `src/Controls.jsx`, never a native dropdown: a number is set with a − / + stepper (`Stepper`), and one choice out of a few is a switch whose blue thumb slides to the pick (`Segmented`; arrow keys move it). Jeopardy topics are a tidy grid of equal tiles, two across in the builder, each with an icon; a picked tile turns blue with a tick on its corner, five pips count the picks, and a topic the host typed is a removable pill below the grid. "Wrong answers lose points" is drawn as a switch.

Every page except the home page has quiet scenery behind it (`src/Backdrop.jsx`): slow pools of blue and warm light, with card outlines drifting at the screen edges behind a trivia game and bubbles rising behind a party game. It sits under everything, never takes a tap, stays faint enough to read over, and stands still when motion is reduced.

A game in play moves: a board nobody has played on is dealt out tile by tile under navy category names, and tiles have a little depth; a clue opens like a card turned over and its parts follow one after another; the first buzz sends out a ring; a score runs to its new value with a "+200" chip beside it and a crown on the team in front; the Final round counts down on a ring that turns warm for the last ten seconds; the results drop confetti once and list every team with a bar; a party card is the top card of a deck, dealt on to the pile, and the pile thins as the game runs out. All of it is decoration on top of working screens: with either reduced-motion preference on, nothing loops or flies, and what an animation would have brought in is simply there (`motionOff()` in `src/motion.mjs` for motion run from code). Cards that are dealt or fanned must never make the page scroll sideways.

`docs/design-qa.md` and `docs/qa/` record the approved look. Compare against them after any change that could affect a screen. Run `pnpm check` before finishing work.
