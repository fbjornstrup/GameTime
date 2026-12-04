# Prototype Instructions

The website is named One More. Use the blue overlapping-card return-arrow logo and lowercase wordmark in `public/brand/`, keeping the existing blue-and-ivory theme. Preserve the existing internal storage keys and settings directory so saved games and API settings continue working.

Show the category-and-points game as Jeopardy in the catalog, setup, and play screens. Keep its existing `board` format identifier so drafts and saved games remain compatible.

Jeopardy uses shared-screen team buzzers: the first touch or number key locks the other teams out. Wrong answers reopen buzzing for the remaining teams, and the host can reset accidental buzzes. Only the winning buzzer can earn points. Use large two-column touch controls on phones and preserve first-buzz state after reload. These are shared-device buzzers, not separate phone connections.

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

`docs/design-qa.md` and `docs/qa/` record the approved look. Compare against them after any change that could affect a screen. Run `pnpm check` before finishing work.
