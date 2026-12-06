# Roundcraft blue redesign

_Design QA log from the original build, kept as the record of the approved look. Roundcraft was the working name for One More. Image paths are relative to this folder._

final result: passed

## Visual reference and evidence

The selected Supper Club design was revised to blue at the user's request. The source visual is a generated mock kept outside this repository.

The implementation runs at `http://127.0.0.1:4173/`. The source measures 1487 × 1058 pixels. The desktop implementation was captured at 1440 × 1024 CSS pixels with 1× density. The source was normalized proportionally to that desktop frame for comparison.

- `qa/blue-library.jpg` shows the finished library with fonts loaded and Truth or Dare expanded.
- `qa/blue-comparison.jpg` places the normalized source on the left and the implementation on the right, each at 1440 × 1024.
- `qa/blue-detail-comparison.jpg` compares the expanded game actions, typography, thumbnail crops, and menu separators at a readable scale.
- `qa/blue-setup.jpg`, `qa/blue-editor.jpg`, `qa/blue-choice.jpg`, `qa/blue-play.jpg`, `qa/blue-board.jpg`, `qa/blue-quiz.jpg`, and `qa/blue-party.jpg` document the inner screens.
- `qa/blue-mobile-library.jpg`, `qa/blue-mobile-setup.jpg`, and `qa/blue-mobile-play.jpg` document the responsive layout at a verified 390 × 844 CSS pixel viewport.

## Findings and refinements

No actionable P0, P1, or P2 findings remain after the final full-view and focused comparisons.

The first review found the initial serif too narrow, an overlong game menu, and two thumbnails awaiting the completed asset build. The typeface was changed to DM Serif Display, menu row spacing was reduced, and all seven generated photographs were placed and included in the build. A subsequent review caught the broader typeface wrapping the hero onto three lines. Its desktop scale and line height were adjusted to restore the intended two-line heading. The final comparisons above show the corrected hierarchy, all six games in the desktop frame, and the complete asset set.

An early screenshot captured fallback text before font loading finished. The final screenshot and both comparison images were replaced after verifying the rendered font family and inspecting the fully loaded page.

## Required fidelity surfaces

- Fonts and typography use DM Serif Display for editorial headings and DM Sans for controls and body copy. The mixed-case hierarchy and two-line hero match the reference's character and wrapping.
- Spacing and layout retain the split library, large left photograph, circular thumbnails, expanded first game, continuous menu, fine dividers, and restrained pill actions. Forms and play screens extend the same spacing and typography. Mobile stacks the content and keeps all controls accessible through normal scrolling.
- Colors use warm ivory, navy text, French blue actions, and powder blue selected surfaces. Scores use darker semantic accents suited to the light background. Fields, answers, notices, and disabled states were adapted to the new palette.
- Image quality uses seven individual generated photographs in the chosen art direction. No screenshot is embedded as interface content. The final library has no missing images.
- Copy retains the selected library wording and existing functional labels. Personalization remains in the topic, vibe, and inside-joke inputs.

## Interaction checks

Browser checks covered the two category filters, game row expansion, game creation entry points, a saved editable trivia draft, player count and team setup, board questions and point awards, quiz answer reveal, connection clues and scoring, party votes, Never Have I Ever progression, and Truth or Dare names, rounds, Surprise me, Reroll, pass, and results. The six game formats were exercised through their regular UI. Desktop and mobile checks found no horizontal overflow. The browser error log was empty during these checks.

The existing automated suite passed all 35 tests. The production client build succeeded. The packaged-server checks passed all 5 tests.

## Follow-up polish

P3 differences remain in the exact generated photo details, thumbnail lettering, and serif letterforms. The implementation uses a consistent page gutter where the source photo reaches the left edge. These differences preserve the selected hierarchy and usability. Inner screens extend the selected visual language because the reference defines the library only.

The current pass verified UI behavior using samples and saved test drafts. It did not repeat live AI generation because the redesign leaves the generation behavior intact.

## Completion checklist

- Selected blue reference implemented.
- Design carried through setup, editing, play, scoring, and results.
- Responsive library, setup, and play inspected.
- Full-view and focused visual comparisons completed.
- Browser interaction checks and existing automated checks passed.
- Local preview remains available.

## Interaction and motion pass

final result: passed

This pass extends the approved blue theme with motion and supporting game UI. The accepted static baseline is `qa/blue-library.jpg`. The current library is `qa/motion-library.jpg`. Both use a 1440 × 1024 CSS viewport with 1× density. `qa/motion-comparison.jpg` places those captures together at their original size for the full-view comparison. The current header includes the existing saved-game action and the new reduced-motion control, which account for a small header-height difference.

The focused game-state evidence is `qa/motion-choice.jpg`, inspected at full desktop size against the earlier choice screen. `qa/motion-mobile-choice.jpg` and `qa/motion-mobile-library.jpg` show the verified 390 × 844 phone layout. The choice screen intentionally adds progress, setup steps, illustrated action buttons, and the existing Truth or Dare photograph. The photo drops out on smaller screens so the choices remain prominent.

No actionable P0/P1/P2 visual findings remain. Typography, navy-and-ivory colors, imagery, text hierarchy, separators, and overall library composition retain the approved direction. The selected game menu now expands with a short grid transition. Screen entrances, new cards, rerolled prompts, clue reveals, score changes, vote confirmation, and results use short easing animations. Animated loading feedback runs only while a request is pending.

Browser checks verified rapid menu selection, a single accessible active set of menu actions, setup and play steps, Truth or Dare sample progression, Surprise me, rerolls, results, a live dare request and reroll with loading feedback, quiz point awards, and Never Have I Ever card progression. Computed styles confirmed the expected scene, card, prompt, loading, score, and result animation names. The reduced-motion control disabled animation and transition durations, retained working menu interactions, and preserved the preference after reload. The operating-system reduced-motion media query also disables animation. Desktop and mobile had no horizontal overflow. The browser error log was empty.

A review caught the new header control competing with the existing header button selector. Its selector was corrected before the final captures. The game-step strip was also aligned with the narrower party-play content. Final desktop and phone captures show those fixes.

The existing suite passed 38 tests, the production build succeeded, and the packaged server passed all 5 checks. This pass used native CSS motion and the installed icon library. Browser evidence verifies behavior and computed animation styles. No frame-rate benchmark was performed.

## Spinning friend wheel

final result: passed

The requested wheel extends the blue Truth or Dare screen. The previous visual baseline is `qa/motion-choice.jpg`. The current desktop states are `qa/wheel-ready.jpg` and `qa/wheel-picked.jpg`, captured at 1440 × 1024 CSS pixels at 1× density. `qa/wheel-comparison.jpg` places the previous and current choice states together at their original size. The added wheel and changed layout are intentional functional additions. The typography, navy-and-ivory surfaces, blue action cards, progress, and game steps retain the approved visual language. The captures use different sample names and round counts.

The wheel is a live canvas chart of the eligible roster, with a fixed pointer and a native button at its centre. It spins for 3.4 seconds, decelerates onto the selected segment, and reveals that friend's existing Truth, Dare, and Surprise me choices. A single remaining friend uses a shorter 1.8-second spin. The durable shuffled order determines the outcome. A completed selection is saved, and the next draw removes friends who have already played in that cycle.

Browser checks confirmed that choices stay hidden during a spin, the spin button disables immediately, the pointer matches the revealed friend, refresh resumes the same selection, Surprise me and prompt rerolls still work, all four friends get a turn before the next cycle, and leaving during a spin cancels the pending reveal. Enabling reduced motion during a spin completes the selection, and subsequent draws reveal immediately. The final settled reduced-motion transform was checked against the selected name before replacing the reveal screenshot.

`qa/wheel-mobile-ready.jpg` and `qa/wheel-mobile-picked.jpg` show the 390 × 844 phone layout with 24 long names. The full eligible roster is available in an expandable list. Wheel labels can be shortened to fit their segments, while the selected name is shown in full in the heading. No horizontal overflow or browser errors were observed.

Tests cover selection persistence, stale and duplicate selection actions, eligible candidates across multiple cycles, and landing geometry for every supported segment count from 1 through 24. All 41 existing and regression tests passed, the production build succeeded, and the packaged-server checks passed all 5 tests. No actionable P0/P1/P2 findings remain. The initial comparison caught a screenshot taken during the final compositor update after enabling reduced motion. A fresh capture after checking the settled transform replaced that intermediate frame.

## One More branding

final result: passed

The site now uses the One More name, a blue overlapping-card return-arrow logo, and a matching browser icon. The shared header carries the logo into the game screens. The existing blue-and-ivory palette, game state storage, and local API settings location are preserved.

Browser verification confirmed the updated page title, loaded logo, favicon reference, working logo home button, and the Truth or Dare setup header. Desktop and 390-pixel mobile layouts had no horizontal overflow. No browser errors were observed. Evidence: `qa/one-more-library.jpg` and `qa/one-more-mobile-setup.jpg`.

The production client and packaged server builds succeeded. All 41 game/generation tests and all 5 packaged-build checks passed.

## Header logo clarity

final result: passed

Replaced the scaled raster wordmark in the shared header with a clean SVG overlapping-card mark and native bold serif lettering. The two blue colors, lowercase name, accessible home button, and header dimensions are retained. The SVG mark has no pixel resolution limit, and the lettering renders at its final display size instead of being downsampled from an image.

The production client and packaged server builds succeeded; all 5 packaged-build checks passed. Browser checks confirmed that the SVG loads, the name reads clearly on desktop and at 390 pixels, and the mobile layout has no horizontal overflow. No browser errors were observed. Focused visual evidence: `qa/one-more-crisp-library.jpg`. The unchanged game behavior suite was not rerun for this visual-only change.


## Logo hover motion

final result: passed

The shared header now renders the SVG mark inline so the cards and masked arrow can move independently. Hovering the logo or focusing it with the keyboard gently fans the cards; the arrow spins once over 800 milliseconds. Leaving returns the cards to rest. The lowercase wordmark and logo dimensions stay unchanged.

Browser checks confirmed a real pointer hover activates both card transforms and the single arrow animation, keyboard focus activates the same effect, and the in-app reduced-motion setting disables both transforms and the spin even while hovered. Restoring the preference and leaving the logo returns it to its idle state. The system reduced-motion media query also gates the effect. No browser errors were observed.

The production client and packaged server builds succeeded, and all 5 packaged-build checks passed. The unchanged game behavior suite was not rerun for this CSS/SVG-only update.

## Wheel sound effects

final result: passed

The friend wheel now plays gentle decelerating ticks and a short ascending chime on selection. A blue Sound on / Sound off toggle sits below the wheel, remains available while spinning, supports keyboard activation, and remembers the mute preference on this device. Audio starts from the spin action. Revealing a friend replaces queued ticks; muting or unmounting cancels scheduled notes and releases the audio nodes. Reduced-motion selection plays only the chime. Unsupported or blocked audio leaves the game usable.

Browser checks used a separate localhost sample session and confirmed spinning, muting mid-spin, a normal friend reveal, preference persistence after reload and resume, keyboard unmuting, and sound-on behavior in the next round. The main preview's saved game was preserved. The 390-pixel layout has no horizontal overflow and keeps the sound control usable. No browser errors were observed. Evidence: `qa/wheel-sound-desktop.jpg` and `qa/wheel-sound-mobile.jpg`.

Tests verify decelerating note timing, cancellation on mute/disposal, replacement of ticks by the reveal, re-enabling sound, and missing/blocked audio support using a simulated audio device. All 44 game/generation/audio tests and all 5 packaged-build checks passed, and both production builds succeeded. Browser interactions exercised Web Audio without errors; speaker output and subjective loudness were not independently measured.

## Jeopardy option

final result: passed

The existing category-and-points game is now clearly labeled Jeopardy in the catalog, custom builder, play screen, and accessible board label. The original board identifier preserves existing drafts and saved games. The game supports four custom categories, sixteen editable questions, player/team setup, 100–400-point tiles, answer reveals, team scores, and a sample.

Browser verification followed the menu into the custom builder, loaded an existing board draft, set up two teams for six players, opened a 100-point tile, revealed the answer, and awarded Team 1 the points. The board showed 100 points for Team 1, one completed question, and the used tile disabled. No browser errors were observed. Evidence: `qa/jeopardy-board.jpg`. The main preview is left on the expanded Jeopardy menu option with its saved game intact.

All 44 game/generation/audio tests and all 5 packaged-build checks passed. Both production builds succeeded. A live generation request was not needed for this naming and discoverability change.

## Jeopardy buzzer checks

final result: passed

Jeopardy now has shared-device team buzzers. The first pointer press, accessible button activation, or number key wins the question and locks out the other teams. Wrong-answer controls reopen the buzzers for teams that have not yet tried; the host can reset an accidental buzz. Revealing the answer closes buzzing and allows points only for the selected team. If nobody buzzed, the answer can be revealed and the question closed without points. New questions clear the buzzer state, while a refresh preserves the current winner. Older revealed saves remain scoreable.

Tests cover invalid and stale buzzes, competing teams, persistence through serialization, winner-only scoring, wrong-answer reopening, repeated host actions, exhausted teams, resets, fresh questions, undo, legacy saves, and unchanged non-Jeopardy games. All 47 game/generation/audio tests and all 5 packaged-build checks passed. Both production builds succeeded.

Browser checks confirmed keyboard lockout (4 followed by 2 kept team 4), quick competing pointer taps, wrong-answer reopening, exclusion of the team that missed, resetting, winner persistence after refresh, winner-only scoring, and the no-answer path. Reduced motion disabled the winner animation without affecting buzzing. No browser errors were observed. The main preview's custom Jeopardy draft and team setup were preserved.

## Mobile buzzer checks

final result: passed

Checked 320 × 740 and 390 × 844 phone sizes, a 768 × 1024 tablet, and a 1440 × 1024 desktop. Phone buzzers use two columns with large touch targets; six teams with long names fit without horizontal page overflow. At 320 pixels the smallest tested buzzer was over 120 pixels tall. Two-team scores fit side by side. With more teams, phones and tablets use a compact horizontally scrollable score row with a swipe hint, avoiding the earlier sticky-scoreboard obstruction.

Final evidence: `qa/jeopardy-buzzers-desktop.jpg`, `qa/jeopardy-buzzers-tablet.jpg`, `qa/jeopardy-buzzers-mobile.jpg`, `qa/jeopardy-buzzers-small-phone.jpg`, and `qa/jeopardy-buzzers-two-team-phone.jpg`. These are browser viewport checks, not tests on physical phones. Buzzers share the current screen; separate phones do not connect independently.

## Project archive

The complete deliverable includes the app source, server and hosting source, assets and logos, tests, lockfile, setup documentation, visual-check captures, and production build. Installed dependencies, temporary files, logs, and private environment settings are excluded; `.env.example` is included for configuration.

## Language checks

final result: passed

The game now speaks English, Danish, German, French and Japanese. A globe button at the end of the header opens the list of languages; on phones it sits beside the logo so the link row keeps its place. The button and menu use the existing outline-pill and panel styling. Switching changes every screen, the samples, the Surprise me library, the Truth or Dare prompts and the language the AI writes in. The choice is remembered on the device, and a first visit follows the browser's language.

English is unchanged: screenshots of 27 screens at 1440 × 1024 and 390 × 844 match the earlier build pixel for pixel outside the header, apart from sub-pixel spacing where a sentence that used to be assembled from parts is now one text.

Each language was driven through 31 screens at desktop and phone size, and the three home views at 320, 360, 768 and 1024 pixels wide, with an automated check for sideways scrolling, text wider than its control and controls outside the screen. Texts that did not fit were shortened in the language file. Four small style rules apply only outside English: Japanese line breaking and two smaller phone headings, a narrower Truth or Dare label in Danish, and buttons beside a section heading keeping their arrow on one line.

Browser checks covered the browser-language default, remembering the choice across a reload, keyboard use of the menu (Enter, Tab, Escape, focus return), closing on an outside click, a card game keeping the language it was written in after a switch, AI requests carrying the right language, and AI refusals shown in the current language. No browser errors were observed. A live AI request was not made, so AI-written games in the four new languages are covered by tests of the request only.

The translations are AI-written and have not been proofread by native speakers.

Evidence: `qa/language-menu-desktop.jpg`, `qa/language-menu-phone.jpg`, `qa/language-home-danish.jpg`, `qa/language-jeopardy-german.jpg`, `qa/language-party-french-phone.jpg`, and `qa/language-wheel-japanese-phone.jpg`.

## Jeopardy rounds and question quality

final result: passed

Jeopardy now resembles the structure of jeopardy.life while keeping its own look, wording and buzzers. A new game is five categories of five clues worth 100–500, written from up to five topics picked as chips in the game builder, plus a final clue. One tile below the top row hides a bet: the host taps the team that picked it, the team bets up to its score (or 500 if it has less), and the clue is played without buzzers. The game ends with a Final round: its category shows under the board, the clue has a 60-second countdown that never ends the round by itself, and the host enters each team's bet and whether it was right. "Wrong answers lose points" is a switch on the team setup screen, off by default. The board, bet and final screens reuse the existing panel, button and progress styles; the board has a fifth tile blue from the same family, and category headings shrink on phones so five columns fit.

Jeopardy games, drafts and games in progress saved by earlier builds keep their four-by-four board without the new rounds. A saved game from the earlier format was put into browser storage, resumed, and played to the end with the earlier scoring; its draft opened in the game builder with the typed topic as one chip.

A real browser played the whole flow in English, Danish, German, French and Japanese at 1440 × 1024 and 390 × 844: the wrong-answer rule and its refund, the hidden bet (all in, a lost bet, undo, a won bet, a reload with the bet locked), the Final round (a reload on the open clue, a team with nothing to bet, all in and right), the results, and the game builder (the five-topic limit, an own topic, the final clue's fields and rewrite, the request sent for a new draft). All 25 checks passed in every language at both sizes, with an automated check for sideways scrolling, clipped board text and text wider than its control. The five-by-five board was also checked at 320 pixels wide in every language. No browser errors were observed.

Screenshots of the other screens at 1440 × 1024 and 390 × 844 match the previous build pixel for pixel, apart from the line under the difficulty choice in the trivia game builders and the screens whose card, friend or prompt is drawn at random.

The AI brief for all six games now asks for surprising, story-rich questions with one clear answer, varied angles, plausible wrong choices and local references outside English, and the server cleans up repeated answers and lopsided quiz choices. Tests cover the requests and the clean-up with a stand-in for the AI.

Real AI output was then judged with an OpenAI key: about fifty requests across the six formats and the five languages. The earlier model, `gpt-5.4-mini`, wrote a nonsense fifth category and got facts wrong, so the default is now `gpt-6-luna`. At its normal reasoning level the questions were accurate, varied and local (Danish television and sport, German football, French cooking, Japanese anime and school life), and the group's inside jokes appeared in different categories. A lower reasoning level was faster but wrote muddled and wrong questions, and was rejected. Reading the output led to these changes: connection clues are now short things or names instead of sentences; a clue no longer starts with its point value; the final clue is not built on the host's notes; a record is asked about with the year it was set; answers are plain text.

One request for a whole board took 28 to 52 seconds, too close to the 60 seconds a hosted request is given, so a board is now written as six requests at once and put together on the server. Through the game builder in a browser a board arrived in 14 and 22 seconds; direct runs took 18 to 36 seconds, the longer ones including a second request for a category that repeated an answer. A quiz took 5 to 36 seconds, a connection game 21 to 26, a card deck 3 to 14, a single rewrite 4 to 13 and a Truth or Dare prompt about 2. The end-to-end browser run created a board from two topic chips, an own topic and inside jokes, rewrote one clue and the final clue, and played the board at desktop and phone width; it also created a Japanese quiz, a German connection game and a French card deck. All ten checks passed with no browser errors.

Not every AI fact was verified. Reading the boards closely turned up a handful of wrong or doubtful clues among roughly three hundred (a handball final, a product's launch year, a muddled film question), which is why the game builder asks the host to review a game before playing.

Evidence: `qa/jeopardy-five-by-five-board.jpg`, `qa/jeopardy-hidden-bet.jpg`, `qa/jeopardy-final-round.jpg`, `qa/jeopardy-wrong-answer-switch.jpg`, `qa/jeopardy-topics-editor.jpg`, `qa/jeopardy-five-by-five-phone.jpg`, `qa/jeopardy-final-round-phone.jpg`, `qa/jeopardy-five-by-five-small-phone-german.jpg`, and `qa/jeopardy-earlier-four-by-four.jpg`. These are browser viewport checks, not tests on physical phones.

## Controls, scenery and motion

final result: passed

This pass was asked for with a screenshot of the Jeopardy builder, where the ten topic chips wrapped unevenly beside two native dropdowns: tidy the topics, find the other places like it, and give a game in play scenery and motion. It stays inside the approved theme: warm ivory, navy serif headings, French blue, fine dividers.

Forms. The native dropdowns are gone. A number (players, Truth or Dare rounds) is set with a − / + stepper, and one choice out of a few (difficulty, vibe, the correct quiz choice) with a switch whose blue thumb slides to the pick; both are in `src/Controls.jsx` and work with the keyboard. Jeopardy topics are a grid of equal tiles, two across, each with an icon; a picked tile turns blue with a tick on its corner, five pips count the picks, and a topic the host typed is a removable pill below the grid. "Wrong answers lose points" is drawn as a switch. While the AI writes, the preview picture breathes and a bar runs along its foot.

Scenery. Every page except the home page has slow pools of blue and warm light behind it; a trivia game adds card outlines drifting at the screen edges and a party game adds rising bubbles. The layer sits under everything, takes no taps and keeps text contrast as it was.

A game in play. A fresh board is dealt out tile by tile under navy category names, and tiles have a little depth; the tile just played lets go of its colour. A clue opens like a card turned over, with its heading, buzzers and buttons following one after another. The bolt beats while buzzers are open and the first buzz sends out a ring. A score runs to its new value with the change beside it ("+200"), the team in front wears a crown, and the scoreboard blurs what scrolls under it. The hidden bet arrives with a seal that catches the light. The Final round counts down on a ring that turns warm for the last ten seconds. A revealed quiz dims the wrong choices and ticks the right one; a connection round keeps a dashed place for each clue still to come. The results drop confetti once and list every team with a bar as long as its share of the best score. A party card is the top card of a deck: it is dealt on to the pile, and the pile thins over the last two cards.

Reduced motion. With the system preference or the switch in the header on, nothing loops or flies: the scenery stands still, scores change at once, and the change chip and confetti are left out.

Checks. The unit tests (101) and the build pass. A real browser played the whole Jeopardy flow in English, Danish, German, French and Japanese at 1440 × 1024 and 390 × 844: all 25 checks passed in every language at both sizes, with no sideways scrolling, clipped board text or text wider than its control. Each language was also driven through its 31 screens at desktop and phone size with the same layout checks. The phone run on emulated iPhone, Pixel, small phone and iPad in both orientations passed 158 of 158 checks, including 44-pixel tap targets measured after the entrance animations; it caught the fanned deck making the page 27 pixels too wide on phones, which is fixed (smaller angles on phones, and a play page never scrolls sideways). The new controls were read at 320 pixels wide in all five languages; long topic names hyphenate inside their tile. Frames were captured while the animations ran, at both sizes, to see the motion as a player would. No browser errors were observed.

These pictures replace the earlier ones as the reference for the screens they show; the earlier pictures stay as the record of how the screens looked before.

Evidence: `qa/polish-topics-editor.jpg`, `qa/polish-topics-editor-phone.jpg`, `qa/polish-truth-dare-setup.jpg`, `qa/polish-board-dealing.jpg`, `qa/polish-board.jpg`, `qa/polish-buzzed.jpg`, `qa/polish-score.jpg`, `qa/polish-hidden-bet.jpg`, `qa/polish-final-ring.jpg`, `qa/polish-results.jpg`, `qa/polish-party-card.jpg`, `qa/polish-phone-board.jpg`, `qa/polish-phone-results.jpg`, and `qa/polish-phone-party-card.jpg`. These are browser viewport checks, not tests on physical phones.
