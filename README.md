# One More

Make and host a custom party game on one shared screen.

| Game | How it plays |
| --- | --- |
| **Jeopardy** | Four categories, sixteen questions, team buzzers on the shared screen. |
| **Quickfire Quiz** | Ten multiple-choice questions. |
| **Guess the Connection** | Eight rounds of three clues; fewer clues, more points. |
| **Most Likely To** | Two friends face off on each card and the group votes. |
| **Never Have I Ever** | Take turns reading the cards. |
| **Truth or Dare** | A spinning wheel picks a friend, who picks Truth, Dare, or Surprise me. |

Every game has a ready-to-play sample, so the app works without any setup. **Make your own** builds a game around a topic and your group's inside jokes; that part uses AI and needs an API key.

Jeopardy buzzers are on the shared screen: tap a team's button on a phone or tablet, or press number keys 1–6 on a keyboard. The first team gets the floor. If they miss, the host can reopen buzzers for the remaining teams or reset an accidental buzz. Separate phones do not connect as individual buzzers.

The party games are alcohol-optional and every card can be passed.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the address that appears (normally `http://127.0.0.1:4173`). Choose **Try sample** to play right away, or **Make your own** to build a game. For an in-person game, connect or mirror the host's browser to a shared display.

## Turn on AI

Copy `.env.example` to `.env.local`, set `OPENAI_API_KEY` to your own OpenAI API key, and restart `pnpm dev`.

- The server uses `gpt-5.4-mini`. Set `OPENAI_MODEL` to use another OpenAI model that supports Structured Outputs.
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

> **Before you share the link:** the AI endpoint has no login. Anyone who has the address can create games on your OpenAI key. Set a monthly spending limit on that key in your OpenAI account, or turn on Vercel's deployment protection while you test.

## OpenAI Sites

`pnpm build` also packages the app for OpenAI Sites: the browser app in `dist/client`, a worker in `dist/server/index.js` that serves the site and the AI endpoint, and `dist/.openai/hosting.json`. A hosted worker needs the server-only `OPENAI_API_KEY` binding to create games.

## What stays on the device, and what is sent

- Drafts, team names, scores, the friends list and the game in progress are saved in the host's browser only.
- When you create or rewrite with AI, the topic, the facts or inside jokes you typed, and the draft being rewritten are sent to OpenAI. The friends list is not.

## What's where

| Path | What it holds |
| --- | --- |
| `src/` | The app. `*.jsx` files are screens; `*.mjs` files are the game rules and saved-data checks, with no browser code, so they can be tested directly. |
| `src/styles.css` | All styling. |
| `server/generate.mjs` | The AI endpoint (`POST /api/generate`): checks the request, calls OpenAI, checks the result. |
| `api/generate.js`, `vercel.json` | Vercel hosting. |
| `server/site-entry.mjs`, `worker/`, `.openai/`, `scripts/` | OpenAI Sites hosting. |
| `tests/` | Automated tests (`node --test`). |
| `public/` | Photos and logo files. |
| `docs/` | The design QA log and reference screenshots of the intended look. |
| `AGENTS.md` | Design decisions and working rules for AI coding assistants. |
