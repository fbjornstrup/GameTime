# One More

Make and host a custom party game on one shared screen.

| Game | How it plays |
| --- | --- |
| **Jeopardy** | Five categories of five clues, played in turns, with one hidden bet and a final round where everyone bets. |
| **Quickfire Quiz** | Ten multiple-choice questions that everyone answers at once. |
| **Guess the Connection** | Eight rounds of three clues; fewer clues, more points. |
| **Top 10** | Name an answer from a top ten. Tenth place is worth the most, and a miss is worth nothing. |
| **Most Likely To** | Every friend is on each card and the group votes for the one it fits. |
| **Never Have I Ever** | Take turns reading the cards. |
| **Truth or Dare** | The game picks the next friend, who picks Truth, Dare, or Surprise me. |
| **Dragon's Teeth** | Take turns pulling one of the dragon's eleven teeth, upper or lower. Most come out quietly; one bites, and whoever pulled it drinks. Now and then a bite stings a little extra. A turn can always be passed. |
| **Under the Hammer** | Guess what surprising things were sold for. The closest guess takes the lot. |
| **Countdown to Midnight** | The last hour of the year, one card at a time. In the library from 1 December to New Year's Day. |
| **Light the Fuse** | Take turns lighting a rocket; the sky says who drinks. No questions and no dares. In the library from 1 December to New Year's Day. |
| **Quiz of the Year** | Twelve questions about 2026, one from each month, a little more about the country the table is from. Harder questions are worth more. In the library from 1 December to 6 January, with a little pop-up that points at it. |

Choose **Create game** to build a round around your topic and your group’s inside jokes. Custom generation uses AI and needs an API key. The builder’s **Surprise me** action can also fill an editable draft from the built-in library when AI is unavailable.

Jeopardy is played in turns: whoever's turn it is picks a tile and answers out loud, the host reveals the answer and taps **Right** or **Wrong**, and the turn passes to the next player. There are no buzzers. With **Play against the clock** switched on where the players are added, a clue has one clock: time to read it aloud, then ten seconds to answer. The host still decides what is right.

A Jeopardy game is built from up to five topics you pick. One tile hides a bet: the player who picked it bets before seeing the clue, and wins or loses that amount. The game ends with a final round: the category is shown under the board, everyone writes down a bet, the clue gets a 60-second countdown, and the host enters the bets and who was right. Where the players are added the host can switch on **Wrong answers lose points**. Jeopardy games saved before these rounds existed keep their four-by-four board and play as before.

On the board every player has an animal, which sits on their score, their turn and the tiles they take. The trivia games have short sounds (a tile turning, right, wrong, the last ten seconds, the win), and the speaker button in the toolbar turns them off.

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

- The first visit is always in English, whatever the browser's language. A language picked in the menu is remembered on that device.
- Each language has its own addresses (`/da`, `/de/jeopardy`). A visit that opens on one is in that language, unless another was picked before.
- A game keeps the language it was written in. Switching language while a draft or a game is open changes the screens around it, not the questions already written.
- The translations were written by AI, read against the English by a second reviewer and then by a different AI model, and checked for structure by the tests. They have not been proofread by native speakers. Each language's wording is in one file, so it is easy to correct.

## Being found: addresses, search engines and link previews

Every page a search can lead to has an address of its own, in each language:

| Address | Page |
| --- | --- |
| `/` | The library |
| `/trivia-games`, `/drinking-games` | The library showing one group |
| `/jeopardy`, `/quickfire-quiz`, `/guess-the-connection`, `/top-10`, `/quiz-of-the-year` | The trivia games |
| `/truth-or-dare`, `/most-likely-to`, `/never-have-i-ever`, `/dragons-teeth`, `/countdown-to-midnight`, `/light-the-fuse`, `/under-the-hammer` | The drinking games |
| `/da/…`, `/de/…`, `/fr/…`, `/ja/…` | The same pages in Danish, German, French and Japanese |

The build writes one HTML file for each of the seventy-five addresses: the same app, with that page's own title, description, link-preview card and facts for search engines, and the page in plain words for readers that run no JavaScript. It also writes `sitemap.xml` and `robots.txt`. The titles and descriptions are the `seo.…` texts in the language files; the addresses are in `src/pages.mjs`; the writing is done by `scripts/site-pages.mjs`.

Two things are not in the repository and are worth doing once for a site of your own:

1. Change `site` in `src/pages.mjs` to your own domain. Every page tells search engines that this is its real address.
2. Add the site to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) and give each the sitemap (`/sitemap.xml`). They then show which searches lead to the site.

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
- A whole Jeopardy board, quiz, connection game or Top 10 game takes the AI about 20 to 45 seconds to write, and now and then up to 80 when it looks many things up. Card decks and single rewrites take a few seconds. A Jeopardy board is written as six requests at the same time, and a quiz or connection game as two.
- Every trivia game is then read a second time by a sceptical checker before it is played. The game builder holds the play button while that runs (you can skip it), marks what was corrected in green and what deserves a second look in amber, and lets you put the original back. This catches most wrong facts, not all of them: glance through a game before a big night.
- Cost, measured in December 2026 at OpenAI's listed price for `gpt-6-luna` ($0.10 per million tokens in, $0.50 out): a card deck is well under a tenth of a cent and a Truth or Dare prompt a hundredth of a cent. The trivia games cost more, because the model knows the world only up to mid-2024: what a game says about the present is looked up on the web, and OpenAI charges $10 per thousand searches on top of the tokens. Only what can have changed since then is looked up. A Jeopardy board with its fact check is a little over 1 cent on topics such as history and geography, where nothing is looked up, and 4 to 17 cents on sport, music, film or the year's news; a quiz or connection game is half a cent to 5 cents. A Top 10 game looks up every list that can have changed: five questions with their check cost 1 to 5 cents on history, 7 to 24 on film, music, geography or a country, and 15 to 34 on sport, where every list is this year's table. Prices change; [OpenAI's pricing page](https://developers.openai.com/api/docs/pricing) has the current ones.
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

This project's own live site is https://onemoreround.site (also https://one-more-sand.vercel.app). It follows `main`; other branches get preview builds. After adding or changing an environment variable in Vercel, redeploy once so the running site picks it up.

> **Before you share the link:** the AI endpoint has no login. Anyone who has the address can create games on your OpenAI key. On Vercel one visitor can ask for about eight checked Jeopardy boards or four checked Top 10 games in ten minutes (a game that looks things up costs ten to forty cents, so at worst one visitor is under ten dollars a day and the whole site under a hundred), and the whole site has a daily limit too (`server/allowance.mjs`), counted in the Supabase project. That caps what a visitor can cost you, not what you spend: also set a monthly spending limit on that key in your OpenAI account, or turn on Vercel's deployment protection while you test.

## OpenAI Sites

`pnpm build` also packages the app for OpenAI Sites: the browser app in `dist/client`, a worker in `dist/server/index.js` that serves the site and the AI endpoint, and `dist/.openai/hosting.json`. A hosted worker needs the server-only `OPENAI_API_KEY` binding to create games.

## Accounts, saved games and share links

An account is optional: everything above works without one. **Sign in** in the header (beside the language) opens a small panel where a host signs in or makes an account with an email and a password. A new password needs at least 8 characters, letters and at least one number, and is typed twice.

- **Save game** sits under the heading of a finished draft in Jeopardy, Quickfire Quiz, Guess the Connection, Most Likely To and Never Have I Ever. Pressed while signed out, it asks the host to sign in or make an account, then saves. After a change it reads **Save changes**. The header's **My games** lists the saved games; **Open** puts one back in its builder.
- **Share link** saves the game if needed and makes a link such as `https://onemoreround.site/?game=Ab3dEf6hIj9k`, with **Copy link** and, on a phone, the phone's own share sheet. A friend who opens the link sees the game at the top of the library and opens it in their own builder, ready to add players and play; saving it there gives them their own copy. The link always shows the version saved last. **Stop sharing** turns it off.
- A shared link shows the game's title and questions only: never the facts or inside jokes typed to write it, and never who made it.
- **Delete account** removes the account and every game saved to it.

The accounts and saved games live in a Supabase project (`one-more`, in the EU). The tables, the row-level security that keeps every account's games to itself, and the two functions behind share links are in `supabase/migrations/`. The browser talks to Supabase directly with the project's publishable key, which is in `src/account.mjs` (it is meant to be public; `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` override it). The Supabase client is only downloaded once someone opens the panel, saves, opens a shared link or comes back signed in. One account holds up to 200 games.

Two settings live in the Supabase dashboard, under **Authentication**, and both are set:

- **Confirm email** (Sign In / Providers → Email) is off, so a new account is signed in at once. Supabase's built-in mail service only sends to the project's own team, so do not turn it back on without first connecting a mail service under **Emails → SMTP Settings**, or strangers cannot sign up. The app handles both: with it on, it tells the new account to check their inbox.
- **URL Configuration**: the Site URL is `https://onemoreround.site` and `https://one-more-sand.vercel.app/**` is a redirect URL, so links in emails come back to the site.

"Forgot your password?" is built but switched off, since it needs the mail service above. `docs/notes/accounts.md` lists the steps to switch it on.

## What stays on the device, and what is sent

- Drafts, player names, scores, the friends list and the game in progress are saved in the host's browser only.
- A game the host saves to an account is stored in that account in Supabase, with the topic and the facts or inside jokes it was written from, so they can be used again when it is reopened. Only the account can read them. A shared link shows the game itself, not those notes. The account's email and password are kept by Supabase Auth.
- When you create or rewrite with AI, the topic or topics, the facts or inside jokes you typed, the chosen language, today's date, and the draft being rewritten are sent to OpenAI. A new draft also sends the answers of the draft it replaces, so they are not repeated. For a trivia game OpenAI's model may also search the web for what it writes about; those searches are about the game's topics and questions. The friends list is not.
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
| `src/pages.mjs`, `scripts/site-pages.mjs` | The site's addresses, and the HTML, sitemap and `robots.txt` the build writes for search engines. |
| `src/styles.css` | All styling. |
| `server/generate.mjs` | The AI endpoint (`POST /api/generate`): checks the request, calls OpenAI, checks the result. |
| `server/allowance.mjs` | How much AI one visitor, and the whole site, can ask for. |
| `api/generate.js`, `vercel.json` | Vercel hosting. |
| `supabase/migrations/` | The database behind accounts, saved games, share links, visitor numbers, feedback and the AI allowance. |
| `server/site-entry.mjs`, `worker/`, `.openai/`, `scripts/` | OpenAI Sites hosting. |
| `tests/` | Automated tests (`node --test`). |
| `public/` | Photos, logo files and the pictures of the dragon's table (`art/dragon/`). |
| `docs/` | The design QA log, reference screenshots of the intended look, and `notes/`: what was decided about each game and each part of the site. |
| `AGENTS.md` | The working rules that hold everywhere for AI coding assistants, and which note to read before changing what. |
