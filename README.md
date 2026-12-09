# One More

Make and host a custom party game on one shared screen.

| Game | How it plays |
| --- | --- |
| **Jeopardy** | Five categories of five clues, team buzzers on the shared screen, one hidden bet, and a final round where every team bets. |
| **Quickfire Quiz** | Ten multiple-choice questions. |
| **Guess the Connection** | Eight rounds of three clues; fewer clues, more points. |
| **Most Likely To** | Every friend is on each card and the group votes for the one it fits. |
| **Never Have I Ever** | Take turns reading the cards. |
| **Truth or Dare** | The game picks the next friend, who picks Truth, Dare, or Surprise me. |
| **Dragon's Teeth** | Take turns pulling one of the dragon's eleven teeth, upper or lower. Most come out quietly; one bites, and whoever pulled it drinks. Now and then a bite stings a little extra. A turn can always be passed. |

Choose **Create game** to build a round around your topic and your group’s inside jokes. Custom generation uses AI and needs an API key. The builder’s **Surprise me** action can also fill an editable draft from the built-in library when AI is unavailable.

Jeopardy buzzers are on the shared screen: tap a team's button on a phone or tablet, or press number keys 1–6 on a keyboard. The first team gets the floor. If they miss, the host can reopen buzzers for the remaining teams or reset an accidental buzz. Separate phones do not connect as individual buzzers. With "Play against the clock" switched on at team setup, a clue has three clocks: time to buzz, time to answer, and time for the other teams after a wrong answer; the host still decides what is right.

A Jeopardy game is built from up to five topics you pick. One tile hides a bet: the team that picked it bets before seeing the clue, and wins or loses that amount. The game ends with a final round: the category is shown under the board, each team writes down a bet, the clue gets a 60-second countdown, and the host enters the bets and who was right. On the team screen the host can switch on **Wrong answers lose points**. Jeopardy games saved before these rounds existed keep their four-by-four board and play as before.

On the board every team has an animal, which sits on its score, its buzzer and the tiles it takes; the team that took the last tile picks the next one. The trivia games have short sounds (a tile turning, a buzz, right, wrong, the last ten seconds, the win), and the speaker button in the toolbar turns them off.

### How thirsty is the table?

The drinking games ask this before they start, with four glasses to choose from:

| Level | What it means |
| --- | --- |
| **Dry night** | No drinks and no twists, just the cards. |
| **Aperitif** | One sip at a time. |
| **House pour** | Two sips, and twists a little more often. |
| **Last call** | Three sips, and at most one "finish your glass" card, late in the game. |

Every card says in one line who drinks. In Never Have I Ever and Most Likely To about one card in six carries a twist, such as Cheers, Hand it out, a drinking buddy or a house rule for the next three cards. The level is remembered on the device and can be changed during a game from the glass button in the toolbar. It is sips only, never shots; a sip is of whatever is in the glass, water counts, and any card can be passed. The games are for adults of legal drinking age.

## Languages

The game speaks English, Danish, German, French and Japanese. The globe button in the header switches the screens, the built-in question library, and the language the AI writes in.

- The first visit uses the browser's language when it is one of the five, otherwise English. The choice is remembered on that device.
- A game keeps the language it was written in. Switching language while a draft or a game is open changes the screens around it, not the questions already written.
- The translations were written by AI, read against the English by a second reviewer and then by a different AI model, and checked for structure by the tests. They have not been proofread by native speakers. Each language's wording is in one file, so it is easy to correct.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the address that appears (normally `http://127.0.0.1:4173`) and choose **Create game** beside a format. For an in-person game, connect or mirror the host's browser to a shared display.

## Turn on AI

Copy `.env.example` to `.env.local`, set `OPENAI_API_KEY` to your own OpenAI API key, and restart `pnpm dev`.

- The server uses `gpt-6-luna`. Set `OPENAI_MODEL` to use another OpenAI model that supports Structured Outputs.
- A whole Jeopardy board, quiz or connection game takes the AI about 20 to 35 seconds to write, and now and then up to 50. Card decks and single rewrites take a few seconds. A Jeopardy board is written as six requests at the same time, and a quiz or connection game as two.
- Every trivia game is then read a second time by a sceptical checker before it is played. The game builder holds the play button while that runs (you can skip it), marks what was corrected in green and what deserves a second look in amber, and lets you put the original back. This catches most wrong facts, not all of them: glance through a game before a big night.
- Cost, measured in December 2026 at OpenAI's listed price for `gpt-6-luna` ($0.10 per million tokens in, $0.50 out): a Jeopardy board with its fact check is a little under one US cent, a quiz or connection game about a third to half a cent, a card deck well under a tenth of a cent, and a Truth or Dare prompt a hundredth of a cent. Prices change; [OpenAI's pricing page](https://developers.openai.com/api/docs/pricing) has the current ones.
- On Windows you can keep the key outside a synced project folder in `%LOCALAPPDATA%\Roundcraft\.env.local`. Settings in the project folder take precedence.
- Without a key the app still works: **Surprise me** shuffles a game from the built-in question library, and Truth or Dare uses its ready-to-play prompts.

## Check that everything works

```sh
pnpm check
```

This runs the tests, builds the site, and tests the build. The steps are also available one at a time as `pnpm test`, `pnpm build` and `pnpm test:build`. `pnpm preview` serves the built site locally.

The same checks run on GitHub for every push and pull request (`.github/workflows/ci.yml`).

## Put it online with Vercel

The repository is ready for [Vercel](https://vercel.com); `vercel.json` holds the settings.

1. In Vercel, choose **Add New → Project** and import this repository. Leave the build settings as detected.
2. Under **Environment Variables**, add `OPENAI_API_KEY` with your OpenAI key. Also add `ENABLE_EXPERIMENTAL_COREPACK` with the value `1`, so Vercel installs with the pnpm version this project pins.
3. Press **Deploy**.

The site is served from `dist/client`, and `api/generate.js` runs as a Vercel Function for the AI requests.

This project's own live site is https://one-more-sand.vercel.app. It is redeployed on every push. After adding or changing an environment variable in Vercel, redeploy once so the running site picks it up.

> **Before you share the link:** the AI endpoint has no login. Anyone who has the address can create games on your OpenAI key. Set a monthly spending limit on that key in your OpenAI account, or turn on Vercel's deployment protection while you test.

## OpenAI Sites

`pnpm build` also packages the app for OpenAI Sites: the browser app in `dist/client`, a worker in `dist/server/index.js` that serves the site and the AI endpoint, and `dist/.openai/hosting.json`. A hosted worker needs the server-only `OPENAI_API_KEY` binding to create games.

## What stays on the device, and what is sent

- Drafts, team names, scores, the friends list and the game in progress are saved in the host's browser only.
- When you create or rewrite with AI, the topic or topics, the facts or inside jokes you typed, the chosen language, today's date, and the draft being rewritten are sent to OpenAI. A new draft also sends the answers of the draft it replaces, so they are not repeated. The friends list is not.
- The chosen language is saved in the browser too.

## Change a text or add a language

All wording lives in `src/i18n/`, one file per language (`en.mjs`, `da.mjs`, `de.mjs`, `fr.mjs`, `ja.mjs`). Each file has the screen texts (`ui`), the sample games (`samples`), the question library used by **Surprise me** (`library`), and the ready-to-play Truth or Dare prompts (`truthDare`).

- To fix a translation, edit the text in that language's file. Keep the words in `{curly brackets}` as they are; the app fills them in.
- To add a language: copy `en.mjs` to a new file and translate it, add the language to `src/i18n/languages.mjs` and to the loader list in `src/i18n/index.mjs`, give it a card opening and an example in `partyPrefixes` and `partyExamples` in `src/party.mjs`, and a grammar hint for the AI in `cardGrammar` in `server/generate.mjs`. `pnpm test` then checks that nothing is missing and that the built-in games are playable.

## What's where

| Path | What it holds |
| --- | --- |
| `src/` | The app. `*.jsx` files are screens; `*.mjs` files are the game rules and saved-data checks, with no browser code, so they can be tested directly. |
| `src/i18n/` | Every text and built-in game, one file per language. |
| `src/styles.css` | All styling. |
| `server/generate.mjs` | The AI endpoint (`POST /api/generate`): checks the request, calls OpenAI, checks the result. |
| `api/generate.js`, `vercel.json` | Vercel hosting. |
| `server/site-entry.mjs`, `worker/`, `.openai/`, `scripts/` | OpenAI Sites hosting. |
| `tests/` | Automated tests (`node --test`). |
| `public/` | Photos, logo files and the pictures of the dragon's table (`art/dragon/`). |
| `docs/` | The design QA log and reference screenshots of the intended look. |
| `AGENTS.md` | Design decisions and working rules for AI coding assistants. |
