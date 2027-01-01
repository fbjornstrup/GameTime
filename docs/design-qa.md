# Illustrated One More redesign

final result: passed

The revised selected mock was compared against the packaged home page at 1440 × 1024 CSS pixels and 1× density. The full view matched the split layout, group order, bold sans typography, cream and cobalt palette, and full-height illustration. A focused comparison confirmed legible game names, consistent rows, and right-aligned creation actions. The shipped wordmark uses the existing return-arrow mark. The small game icons use the app’s installed icon library on tinted tiles.

The first 390 × 844 check found that the illustration’s natural height pushed the catalog down. The final phone hero uses a 196 px frame with a cropped illustration. The gallery and mobile Jeopardy board fit the viewport without horizontal scrolling. The home page also fit German and Japanese at 320 px and a phone-sized landscape viewport.

Browser verification covered all six creation entry points, custom topic entry, the editable fallback draft, team setup, opening a Jeopardy clue, buzzing and revealing the answer, party deck play, and a named Truth or Dare wheel with dry-night settings. The local environment exercised the existing fallback behavior for AI calls. The automated suite passed 119 tests and five packaged-build checks.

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

## Phones

final result: passed

A review of the code against how real phones behave found seventeen differences, and all are fixed. The ones a host would have met: the Full screen button is only offered where the browser can do it (an iPhone cannot); a buzzer counts when the finger lifts, so starting to scroll on one no longer buzzes, while a mouse and the number keys still buzz at once; the language menu no longer closes before a tap lands in Safari; a phone turned sideways keeps its text size and has its own tighter layout; nothing zooms on a double tap and no hover colour sticks after a tap; everything a finger presses is at least 44 px in both directions; the screen stays awake while a game is on the table; the wheel's sound comes back after a call or an app switch; an AI request cut off by the phone locking is sent once more; and a save that fails no longer sends the host back to the start. Japanese headings have a matching font, a game's words hyphenate in the game's own language, and the page stays light.

Checks. A real browser with touch emulation ran the game as an iPhone, a Pixel, a small phone (320 px) and an iPad, upright and sideways: 158 of 158 checks passed, among them tap-target sizes measured after the entrance animations, sideways scrolling, clipped text, and the buzzers under a scrolling finger.

These are emulated phones. Nobody has held a real one against this build yet; the live link is there for that.

## The second reading of AI trivia

final result: passed

Every trivia game the AI writes is read once more before it is played. The game builder sends the finished draft back as a `check` request, and a sceptical checker reads it a few items at a time: is the fact right, and is there exactly one correct answer? A correction is itself read once more before it counts. While this runs the builder holds the play button and offers "Skip the check"; afterwards a green dot marks what was corrected and an amber one what deserves a second look, the checker's note is shown with the item, and "Put the original back" undoes a correction. An item the host has edited is never touched, and a check that fails never blocks a game.

Measured on 30 real games in five languages with errors planted in them, the checker caught 108 of 110. It is restrained on purpose and changes nothing for taste. It lowers the number of wrong facts a great deal; it does not bring it to zero, and the host's glance through a game before a big night still has a purpose.

A quiz and a connection game are written as two halves at the same time, like the board's six parts.

## How thirsty is the table

final result: passed

The three card games ask how much the table wants to drink: Dry night, Aperitif, House pour or Last call, worth no drinks or one, two or three sips. The choice is a row of four glasses; the picked one pours itself full and the dry one stands upside down. It is on every card-game setup screen, remembered on the device, and can be changed during a game from the glass button in the toolbar. Every card says in one line who drinks, with a drop per sip.

Never Have I Ever and Most Likely To carry twists on about one card in six: Cheers, Hand it out, Drinking buddy, House rule, Categories, Hands down, Water round and, once, late and only at Last call, Bottoms up. A drinking buddy and a house rule last three cards and show in a "Still in force" strip above the card. The twists are chosen when the game starts and saved with it, so a reload keeps them.

It is sips only, never shots; a sip is of whatever is in the glass and water counts; any card can be passed; a dry night has no drinks and no twists; and the setup screen says the games are for adults of legal drinking age. The AI never writes drink amounts.

Checks. A real browser played each card game at each level in English, Danish, German, French and Japanese at 1440 × 1000 and 390 × 844, and in German at 320 × 640 and Japanese on a phone held sideways: the glasses and their keyboard control, the line on each card, a twist, the rule strip counting down, a level changed mid-game, and a reload. A game saved before the levels existed plays at one sip without twists.

Evidence: `qa/drinks-setup-last-en-1440.jpg`, `qa/drinks-setup-last-de-390.jpg`, `qa/drinks-never-twist-en-1440.jpg`, `qa/drinks-never-rules-en-1440.jpg`, and `qa/drinks-never-menu-en-390.jpg`.

## A playful board

final result: passed

The host looked at the first Jeopardy board and called it boring, so a game on the table was made to feel like one. It stays blue and ivory, with warm gold as the one extra accent.

The tiles are French-blue cards with ivory numbers, a fine inner frame and a card suit for their category; they lie a touch off straight as if dealt by hand, lift under a mouse, and a gleam crosses them now and then. Every team has an animal (cat, bird, fish, rabbit, butterfly, dog) on its score card, its buzzer, its buttons and the tiles it takes; it hops when the team scores and shakes when it loses points, and the leader wears a gold crown. A played tile shows the animal of the team that took it. The board says who picks next: the first team starts, and whoever took the last tile picks the next one. The clue's value is a gold token, and the Final round waits under the board on a gold-edged card with a star.

Trivia games have short synthesised sounds: a tile turning, the hidden bet, a buzz, right, wrong, the answer, the last ten seconds of the Final round and the win. A reload or an undo is silent, and the speaker button in the toolbar turns them off.

With either reduced-motion preference on, nothing loops or flies, and a game saved before this pass still plays.

Checks. The whole Jeopardy flow passed 25 of 25 checks in the five languages on desktop and phone, the phone run passed 158 of 158, and the reduced-motion check found no running animation.

Evidence: `qa/playful-en-1440-02-board.jpg`, `qa/playful-en-1440-04-buzzed.jpg`, `qa/playful-en-1440-08-midgame.jpg`, `qa/playful-en-390-04-buzzed.jpg`, and `qa/playful-en-390-08-midgame.jpg`. These replace `qa/polish-board.jpg` and its neighbours as the reference for the board.

## Cards, questions and translations

final result: passed

The ready-made games were rewritten to the rules the AI is given, and the library kept its size. Every trivia question has a way in, a detail to reason from, and an answer most of the table has heard of; a harder question has a subtler route, never an obscurer answer. The card games are written for adults on a night with friends: nights out, dates told with a smile, work, group chats, the morning after. Cheeky is welcome; cruel, explicit or humiliating is not, and nothing is about bodies, money, health or grief. A deck opens light and gets bolder.

The AI's briefs ask for the same. Truth or Dare is told how far the game has come and is given one everyday thing to build each turn around. The two halves of a quiz or a connection game cannot see each other and reached for the same famous facts in about three games out of four, so each half now writes one spare item and the game leaves out what the other half asks as well. Only a half that repeats more than its spare covers is written once more. In the last ten test games nine were finished in a single pass, and all took between 20 and 41 seconds; the hosted limit is 60.

Cost, measured at OpenAI's listed price for the model (0.10 US dollars per million tokens in, 0.50 out): a Jeopardy board with its second reading 0.0079 dollars, a quiz 0.0031, a connection game 0.0048, a card deck 0.0006, and one Truth or Dare prompt 0.0001.

The ready-made trivia went through the same second reading as AI games, in all five languages. A handful of items changed because of it: a question on the croissant, whose story is contested, became one on Hawaiian pizza; the answer to where polar bears and penguins meet now says there are no penguins in the Arctic; a violin round lost a clue that fits a viola as well; the German pizza round lost one that fits Flammkuchen; the koala question asks for a marsupial, since apes have fingerprints too; the Adele clue says she named the albums after her age when she wrote them; and the French clock round opens with a cuckoo, because a watch has a balance wheel under the same French word as a pendulum. After these the changed items came back from the second reading without a remark. The reading is not the same twice, and what it still raised was a matter of taste (whether a Danish table says "slice", whether Lego still makes the most tyres), so it was left.

Translations. Danish, German, French and Japanese were each written by one translator, read against the English by a reviewer that had not written them, and then read once more by a second reviewer on a different AI model. The first reviewers corrected 16 Danish, 12 German, 17 French and 19 Japanese texts. The second readers made 13, 14, 4 and 11 remarks; all but one in each language were taken. The four kept were a Danish possessive that already points at the right person, the German word "Twist", a French idiom in everyday use, and the Japanese separators, which match the other languages. In Japanese the surprises are now called イベント, the word Japanese party games use, because ツイスト reads as the dance. Nobody who speaks these languages natively has proofread them.

Checks. The unit tests (119) and the build pass. After the corrections a real browser went through every screen, the whole Jeopardy run on desktop and phone, and each card game at each drinking level in Danish, German, French and Japanese, with no console errors and no text wider than its control.

Not verified: a game on a physical phone, and an AI game on the live site, which waits for the OpenAI key to be added to the Vercel project.

## The header without the motion switch

final result: passed

The host asked for the round wave button in the header to be removed. It was the "Reduce motion" switch. The button, its saved setting and its two texts are gone, and reduced motion now follows the device's own setting and nothing else: a phone or computer set to reduce motion still gets a game where nothing loops or flies. The header holds the logo, the two menu entries and the language menu.

Two small things found while checking are repaired with it. On touch screens a short menu word (the Japanese for "Quiz") was 40 px wide and is now at least 44. A score that had just changed could step the wrong way for a single frame as it began to count, showing "-1" on the way from 0 to 100; it now starts where it stood.

Checks. The unit tests (119) and the build pass. A real browser looked at the header at 1440, 1024, 390 and 320 pixels wide in English, German and Japanese: 86 of 86 checks, among them no sideways scrolling, the language menu at the end of the header and beside the logo on phones, 44-pixel tap targets, and the logo fanning on hover only when the device has not asked for less motion. With the device asking for reduced motion no animation ran on a card game, a quiz or the results; without it they ran as before. The English screen walk-through, the whole Jeopardy run on desktop and phone (25 of 25 each) and the phone and tablet run (158 of 158) pass.

Earlier entries that mention the switch in the header describe the build they were written for.

Evidence: `qa/header-no-motion-switch-1440.jpg` and `qa/header-no-motion-switch-390.jpg`.

## Trivia and drinking games apart

final result: passed

The host wanted the drinking games set apart from the others. The library list is now in two groups: the trivia games first (Jeopardy, Quickfire Quiz, Guess the Connection), then the drinking games (Truth or Dare, Most Likely To, Never Have I Ever). Each group has a small label with a one-line note: "Teams, points, no drinks needed" and, beside a gold glass, "Sips only · or play it dry · 18+" (20 in Japan). The header button that said "Party games" now says "Drinking games", "Druklege" in Danish, and both header buttons still show one group at a time. Jeopardy is open when the page loads, where Truth or Dare used to be.

The two labels made the list taller than the photo column, so on a wide screen the photo now grows with the list and the line under its caption meets the line under the last game. When only one group is shown the list is shorter, and the photo keeps its usual shape.

Checks. The unit tests (119), the build and the build tests pass. A real browser looked at the library in English at 1440, 1024 and 390 pixels, in Danish at 1440, in Japanese at 390, in German at 320, and with each header button: the order and the open game were as above, the bottom lines met at 1440 and 1024, nothing scrolled sideways, and the console showed no errors.

Evidence: `qa/library-groups-en-1440.jpg`, `qa/library-groups-en-390.jpg`, `qa/library-groups-ja-390.jpg` and `qa/library-groups-fr-1440-filtered.jpg`. These replace `qa/catalog.jpg` and `qa/blue-library.jpg` as the reference for the library.

## Truth or Dare without the wheel, and notes that stay in the background

final result: passed

The host typed two facts about the group into a Truth or Dare game, and the next turns were all about them. The old build sent every note with every turn and asked for one to be woven in. Played live in Danish, the first five turns were all about getting lost in IKEA or a pigeon, and so was the eighth. The notes are now split into separate facts (a line each, or a sentence each in one paragraph) and handed out sparingly by `src/lore.mjs`. A Truth or Dare game plans at the start which turns get a fact: about one turn in four, never the first, never two in a row, each fact once. Only that turn's fact is sent. Every other turn is written without the notes, and the AI is told not to carry on the subjects of earlier prompts.

The other games had the same problem in a milder form, and are fixed the same way. In a Danish quiz, 4 of 10 questions used the notes, one of them opening "Who from the notes…". A Jeopardy board used 4 of 26 clues on two facts and repeated one of them. A board now deals each fact to a single category, and a quiz or a connection game deals them to one of its two halves. A question built on a fact asks about the group itself and never mentions the notes. A card deck uses each fact once, on at most a quarter of its cards. Under the setup's notes field a short hint now says the notes are a surprise now and then, not the theme.

The wheel is gone. The host found spinning it every turn slow. Instead the game picks the next friend by itself: the names flick past for about 1.3 seconds, fast at first and then slower, lighting up a row of name chips, and land on the friend with a gold underline and a chime. The heading reads "{name}, truth or dare?" and above it the friend before them asks. Everyone has one turn per cycle, nobody goes twice in a row, and a refresh keeps the friend already shown. With reduced motion the friend is simply there. The ticks and chime are behind the speaker button in the toolbar, which shares the trivia games' setting.

The house rules follow how people say they play. After two truths in a row a friend's next turn is a dare: the Truth button is striped and locked, and a line says why. Passing is always allowed. About one turn in four has a gold twist card, never in the first two turns or two turns in a row:
- Double dare: the friend who asks does it too.
- The table decides: the others choose, and Surprise me is hidden.
- Hot seat: there is no card, and everyone asks one question.
- Your pick: after the card, the player taps who goes next among the friends still waiting. With only one friend left it becomes a double dare.

The card shows its kind as a pill with a faint icon behind the text, and "Anna asks · Mads" above it. The end of the game counts truths, dares and passes, and crowns the friend with the most dares.

Live checks, 12 turns each: 2 of 12 turns were given a fact in Danish, English and German, each fact once, and in two more runs in Danish and English. The prompts are shorter: one question or task, without a second task for the room tacked on. A Danish and an English quiz used the notes on 2 and 1 of 10 questions. A Danish and an English board used them on 1 of 26. Never Have I Ever and Most Likely To decks used both facts once each, 2 of 12 cards, in English and Danish. An earlier wording let a Most Likely To deck skip them altogether, so the deck is now asked to build one card on each.

Checks. The unit tests (131), the build and the build tests (5) pass. A real browser played the sample game and saved games for every twist, the locked truth and the results, at 1440 and 390 pixels, in English, Danish and Japanese. Nothing scrolled sideways and the console showed no errors. Sampled 40 times during a shuffle, the lit chip and the name in the heading always matched.

Earlier entries that mention the friend wheel describe the build they were written for.

Evidence:
- The shuffle: `qa/truth-dare-shuffle-en-1440-01-shuffling.jpg`, `-02-landed.jpg` and `-03-card.jpg`, and the same three in Danish at 390 (`qa/truth-dare-shuffle-da-390-…`).
- The house rules and the end: `qa/truth-dare-table-en-1440.jpg`, `qa/truth-dare-locked-en-1440.jpg`, `qa/truth-dare-hotseat-en-390.jpg`, `qa/truth-dare-pick-en-390.jpg`, `qa/truth-dare-results-en-1440.jpg` and `qa/truth-dare-results-ja-390.jpg`.

These replace the `qa/wheel-*.jpg` pictures as the reference for Truth or Dare.

## Dragon's Teeth

final result: passed

A fourth drinking game, our own take on the pull-a-tooth game. A blue dragon of our own drawing lies with its mouth open on a hoard of gold, and the friends take turns tapping a tooth to pull it. One tooth bites, two when the dragon is grumpy. Trick teeth sit among the safe ones: the Golden tooth (the finder hands out sips and picks who pulls next), Dragon's breath (everyone else drinks, or roars on a dry night) and Tail swish (the turn goes back the other way). A bite ends the round, the friend after the bitten one opens the next, and the teeth grow back. Every round is planned when the game starts and saved with it, and the screen is worked out by replaying the pulls, so a reload or an undo never moves the biting tooth.

The host sets the friends, 6 to 12 teeth, the rounds, the temper, which trick teeth are in, the drink level and, if wanted, a forfeit with every bite, from their own list or a ready-made one in each language. The setup shows the dragon as a preview, and it looks restless when the temper is grumpy.

The dragon is alive but never in the way. It breathes, blinks, smokes and sways its tail, watches the tooth under a finger or the mouse, flinches at every pull, rears up for its breath and snaps shut with a shake and a "Chomp!" stamp naming who it caught. As the safe teeth run out it grows restless and then furious, and the mood meter, the odds line ("1 of 4 teeth bites") and a warming den say so too. At the end it falls asleep on its coins and snores. With reduced motion it simply sits open, or shut after a bite.

On a desktop the heading, the turn order and what just happened sit on the left and the dragon on the right. On a phone the dragon takes the full width, a turn tag inside the den says whose turn it is, the page keeps its place between rounds, and after a bite it scrolls on to who drinks. A tooth's tap area reaches to the next tooth, so even twelve teeth leave every finger at least 48 px. Focus moves on to the next tooth only after a keyboard pull, so no tooth looks picked out after a tap, and a held Enter pulls one tooth. The results show who was bitten most and who had the steadiest hand.

Checks. The unit tests (141), the build and the build tests (5) pass. A real browser played the game at 1440, 390 and 320 pixels and in landscape at 844 and 667, in all five languages. Nothing scrolled sideways and the console showed no errors. The smallest tooth was 50.5 px wide in portrait, 48.3 px in landscape and 63.2 px on a desktop. Reduced motion left the jaw resting shut after a bite. The sounds and the short buzz on a bite were not tried on a real phone.

Evidence:
- The library and the setup: `qa/dragon-catalog-en-1440.jpg` and `qa/dragon-setup-en-1440.jpg`.
- A game on a desktop: `qa/dragon-fire-en-1440.jpg`, `qa/dragon-furious-en-1440.jpg`, `qa/dragon-bite-en-1440.jpg` and `qa/dragon-results-en-1440.jpg`.
- A game on a phone: `qa/dragon-play-da-390.jpg`, `qa/dragon-gold-da-390.jpg`, `qa/dragon-bite-da-390.jpg` and `qa/dragon-results-ja-390.jpg`.

## The dragon's den, second pass

final result: passed

A second look at Dragon's Teeth for the moment that matters, the pull. A tap used to give the answer at once, so nobody held their breath. Now a tapped tooth is tugged first: it strains and wiggles in its socket while the dragon stops breathing, opens its eyes wide with slit pupils and stares at it, and the den leans in and warms. A heartbeat and a creak play, and a phone gives a double tick. The tug lasts about half a second while plenty of safe teeth are left and grows to a second at the end (`tugLength` in `src/dragon.mjs`). Other taps and Undo wait for it. With reduced motion the tooth comes out at once.

A pulled tooth no longer falls off the screen. It turns over in the air and lands on the dragon's gold, where it lies for the rest of the round (`restSpot` in `src/dragon-art.mjs`), so the pile shows how far the round has come. The golden tooth stays gold in the pile. When the teeth grow back the pile is gone.

The den is now drawn as one (`DenScenery` in `src/DragonArt.jsx`): an overhang with stalactites, rock at the walls, a ledge with stones and embers drifting up, faint enough that the dragon stays the picture. A bite shakes a little dust from the ceiling. The scenery is drawn square and cropped, so the rock stays in view in a phone's tall den and in the wider dens of the setup and results.

On a phone the breath and the tail swish now scroll on to the card that says who drinks, once the den has shown them, as the bite already did. The results put the sleeping dragon in its den beside the standings on a wide screen, and above them on a phone, instead of a small drawing in the corner.

Checks. The unit tests (143), the build and the build tests (5) pass, including new tests for the tug's length and the resting places. A real browser played the game at 1440, 390 and 320 pixels and in landscape at 844 and 667. A second tap during a tug was ignored, a held Enter still pulled one tooth, and the keyboard's focus still moved to the nearest tooth after a pull and to the heading after an undo or a pick. With reduced motion there was no tug and the tooth lay on the pile at once. The smallest tooth was 50.5 px wide in portrait, 48.2 px in landscape and 63.2 px on a desktop. Nothing scrolled sideways and the console showed no errors. The heartbeat and the double tick were not tried on a real phone.

Evidence:
- The tug and the pile: `qa/dragon-tug-en-1440.jpg` and `qa/dragon-pile-da-390.jpg`.
- The game, retaken with the den: `qa/dragon-fire-en-1440.jpg`, `qa/dragon-furious-en-1440.jpg`, `qa/dragon-bite-en-1440.jpg`, `qa/dragon-play-da-390.jpg`, `qa/dragon-gold-da-390.jpg` and `qa/dragon-bite-da-390.jpg`.
- The setup and the results: `qa/dragon-setup-en-1440.jpg`, `qa/dragon-results-en-1440.jpg` and `qa/dragon-results-ja-390.jpg`.

## Dragon's Teeth at the table

final result: passed

The host supplied a design for the dragon game ("Dragon Chomp": one page with its own pictures) and asked for the game to be built on it, adapted to our look. The cave, the hoard of gold, the mood chip and the "Chomp!" stamp are gone. The play screen is now the design's: a big heading that says whose turn it is with a hand-drawn gold line under the name, one line under it for what just happened, and a dark green felt table with a stitched edge, the round on a stitched tag at its top, the dragon's picture in the middle and the friends' names on cream tent cards round it, the gold card for whoever's turn it is. After a bite the picture changes to the dragon with its mouth shut and "Next round" is a gold button on the felt. The pictures are the design's own (`public/art/dragon/`); the teeth are ours, drawn over the picture's six sockets so each can be tugged and pulled. The heading is DM Sans in navy and cobalt, the controls are ours, and the name stays Dragon's Teeth.

What the design changed in the rules: there are always six teeth, so the teeth setting is gone and a round hides one trick tooth instead of one or two; and a friend can pass a turn ("Pass this turn" under the table), which is saved with the game and can be undone. A dragon game saved by an earlier build with another number of teeth is not opened. What we kept on top of the design: the temper, the three trick teeth, the drink levels, the forfeits, the tug before a pull lands, Undo, the sounds and the buzz. The dragon breathes, trembles while the felt under it warms as the safe teeth run out, flinches at a pull, breathes a ball of fire, sways, and snaps shut with a shake of the table.

The first look in a browser found six things, all fixed. The trick-tooth card and the forfeit card pushed the table down, so "Next round" fell below a 900 px window: what a trick tooth did is now one line the height of the hint, with the golden tooth's name buttons beside it, and the forfeit follows who drinks in the same line. A long heading wrapped and moved the table (the bite in English and Japanese, the golden tooth's question in German): a long heading is now written smaller instead. The results link "Pick another game" lay in cream over the dragon's feet: it moved under the standings. The dragon's breath looked like a leaf: it is now a ball of fire with three tongues. Long names were cut off on the small cards of a table of eight: a long name is written smaller. On a phone in Japanese the round tag touched the corner card: the tag and the cards are a little smaller there.

Checks. The unit tests (145), the build and the build tests (5) pass, with new tests for passing, the tap strips, the name cards and the saved shapes. A real browser played the game at 1440 × 900, 1920 × 1080, 1280 × 720, 1024 × 768 and 760 × 900 in all five languages: the table sat at the same place in every state (start, safe pull, breath, golden tooth, pick, tail, bite), nothing scrolled sideways and the console showed no errors. With parties of 2, 3, 4, 6, 8 and 10 on phones 390, 360 and 320 px wide, a phone held sideways (844 × 390) and a tablet (820 × 1180), every tooth and every other control was at least 44 px both ways, nothing lay over the middle of a tooth, and no name was cut off. With reduced motion a tooth came out at once, no flame was drawn and nothing was running. A tooth pulled with Enter handed the focus to the next tooth and one pulled with the mouse left none picked out; a pass moved the turn on, Undo took it back, and a reload kept the teeth as they were.

Earlier entries about the dragon's den describe the build they were written for.

Evidence:
- The library and the setup: `qa/dragon-catalog-en-1440.jpg` and `qa/dragon-setup-en-1440.jpg`.
- A game on a desktop: `qa/dragon-play-en-1440.jpg`, `qa/dragon-fire-en-1440.jpg`, `qa/dragon-gold-en-1440.jpg`, `qa/dragon-furious-en-1440.jpg`, `qa/dragon-bite-en-1440.jpg`, `qa/dragon-results-en-1440.jpg` and, with eight friends, `qa/dragon-eight-ja-1440.jpg`.
- A game on a phone: `qa/dragon-play-da-390.jpg`, `qa/dragon-gold-da-390.jpg`, `qa/dragon-bite-da-390.jpg`, `qa/dragon-results-ja-390.jpg` and, with eight friends, `qa/dragon-eight-de-390.jpg`.

These replace the earlier `qa/dragon-*.jpg` pictures as the reference for Dragon's Teeth.

## Dragon's Teeth: two jaws and a bite that matters

final result: passed

The host asked for the game to be cooler, with more happening on screen, for teeth in the upper mouth as well, and for something extra to happen when the dragon bites.

The upper jaw. The dragon now has eleven teeth: the six in the picture's sockets and five hanging from its upper lip, one over every gap, so the jaws close like a zip. An upper tooth is the same drawing turned over about its root, and a strip of the picture's own upper lip is drawn once more over it, so the tooth comes out from under the lip with the lip's shadow on it. Any tooth can bite. A round now hides two trick teeth instead of one, and lasts about six pulls instead of three or four. The dragon turns restless once the odds of a bite pass one in six, which a grumpy dragon's do from the first pull. A game saved before this has six teeth and plays on with the lower jaw alone.

The bite. It used to be a snap and a shake. Now the dragon lunges and slams its mouth shut, the felt flashes, a comic burst opens behind the dragon, "Chomp!" lands across it in gold, the teeth that were still in fly out, and the name cards jump while the bitten friend's shakes. It lasts about a second and a half and holds nothing up. Some bites also sting, which is the extra the host asked for: Double chomp (twice the sips), Splash zone (the friends on either side take a sip too) and Plus one (the bitten friend picks one to drink along). A sting never comes with the first bite or two rounds running, a game of three rounds or more has at least one, and a dry night has none. Its name stays on a tag over the dragon's head, where the shut mouth leaves room, and a splash puts a drop on the neighbours' cards.

More that moves. While a tooth is tugged the felt darkens round the dragon. A pulled tooth is flung clear in a spin and its socket pops. An impatient dragon blows steam from its nostrils and, once it is furious, its eyes glow. Its breath blows the name cards back, a tail swish sends three gusts across the table and a wave round the cards, and the round tag carries an arrow for the way the turn goes. The gold card of whoever's turn it is glows and bobs, and now and then a glint runs across the teeth. With reduced motion none of this plays: a pulled tooth is gone, a bite is the shut mouth, the heading and the sting's tag.

Fingers and keys. With two jaws a tooth can no longer have a whole strip of the mouth, so each has its own share instead: the two jaws' ground meets along a zigzag that runs over the tips of the lower teeth and under the tips of the upper ones, and a finger on a tooth always gets that tooth. Every share holds a square of 44 px when the picture is at its narrowest (372 px). The keyboard reaches the upper teeth first and then the lower ones, the arrow keys walk along a jaw and across to the other, and the teeth are named "upper tooth 1" to "lower tooth 6".

An independent reading of the build before this one found thirteen things, fixed here. A double click on "See results" started a new game, because "Play again" appears on the same spot: it now waits a moment. On a touch tablet and a phone held sideways "Next round" lay on the felt below the screen: it stands under who drinks there. The setup's dragon was drawn wrong on a touch tablet. After the first pull the dragon no longer breathed faster or held its breath for a tug, because each reaction replaced its breathing: breathing and reactions are now two layers. The shut picture was squeezed into the open one's shape. The setup's teeth were offered to screen readers as unnamed buttons. A held Enter passed for every friend in turn. Screen readers were not told who drinks, and nothing after an Undo. Names of fourteen letters shrank out of sight. A party of more than ten had no way to see who was next: a line under the heading says so. One unused text and some unused styles are gone, and two taps in the same moment can no longer pull two teeth. One thing is accepted rather than fixed: the golden tooth's pick among five or more friends needs a second row of names and moves the table for that one pick.

When only biting teeth are left the line under the heading now says "Every tooth left bites!" instead of "1 of 1 teeth bites".

Checks. The unit tests, the build and the build tests pass, with new tests for the two jaws' ground (finger room, no two teeth sharing a spot, a tooth's own tip and body inside its ground), the arrow keys, the stings, the friends beside a friend, and six-tooth saves. A real browser played whole games at 1440 × 900, 1920 × 1080, 1280 × 720 and 1024 × 768 in all five languages: the table sat at the same place in every state, including both kinds of sting with a forfeit, nothing scrolled sideways and the console showed no errors. With parties of 2, 3, 4, 6, 8, 10 and 12 on phones 390, 360 and 320 px wide, a phone held sideways (844 × 390), a touch tablet (820 × 1180) and two desktop sizes, every tooth had its 44 px, a finger on a tooth's tip, body or the corners of its ground got that tooth, every other control was at least 44 px both ways, no name was cut off, and "Next round" was on the screen after a bite. With reduced motion a tooth came out at once, nothing was running, and a bite showed the shut mouth and the sting's tag. Tab went through the upper teeth and then the lower ones, the arrows walked both jaws, a tooth pulled with Enter handed the focus to the nearest tooth and one pulled with the mouse left none picked out, two quick taps pulled one tooth, and a held Enter passed once. A six-tooth save opened with six teeth and no lip, and played. The dragon breathed faster once it was restless and held its breath during a tug.

After the merge. A second independent reading played 6,000 random games and 60,000 altered saves through the rules without a fault, and played the game in Firefox as well as Chromium with the same result. It found eight small things, fixed in the next change. The gold name card stopped bobbing after the dragon's breath or a tail swish. A poke on the dragon's nose pulled the tooth below it: an upper tooth's ground now ends just over the lip, so the face from the eyes down to the lip pulls nothing. On a touch screen the browser still gives a near miss of a few millimetres to the nearest tooth, and the nostrils sit that close above the teeth; the 44 px a finger needs leaves no room for more. An arrow key on a tooth was taken even with no tooth that way, so it could not scroll the page. In Firefox, Tab during a tug threw the keyboard's place to the top of the page, because the tugged tooth was switched off: it now waits without being switched off. With reduced motion two quick presses of Enter pulled two teeth: the next tooth now waits a moment. The splash did not say what the neighbours take ("A sip for Mads and Jonas too."), and it read wrong in French for one neighbour, as "Every tooth left bites!" did in Danish and French for one tooth. Two comments, two unused attributes and two sentences in `AGENTS.md` no longer matched the game. One thing is accepted: from the middle upper tooth, down and then up lands on its neighbour, because five teeth hang over six. Its layout audit did not finish, and Safari was not run.

Evidence:
- The library and the setup: `qa/dragon-catalog-en-1440.jpg` and `qa/dragon-setup-en-1440.jpg`.
- A game on a desktop: `qa/dragon-play-en-1440.jpg`, `qa/dragon-tug-en-1440.jpg`, `qa/dragon-fire-en-1440.jpg`, `qa/dragon-gold-en-1440.jpg`, `qa/dragon-furious-en-1440.jpg`, `qa/dragon-chomp-en-1440.jpg` (the bite as it lands), `qa/dragon-bite-en-1440.jpg` (after it), `qa/dragon-sting-en-1440.jpg`, `qa/dragon-results-en-1440.jpg` and, with eight friends, `qa/dragon-eight-ja-1440.jpg`.
- A game on a phone: `qa/dragon-play-da-390.jpg`, `qa/dragon-gold-da-390.jpg`, `qa/dragon-chomp-da-390.jpg`, `qa/dragon-bite-da-390.jpg`, `qa/dragon-results-ja-390.jpg` and, with eight friends, `qa/dragon-eight-de-390.jpg`.

These replace the earlier `qa/dragon-*.jpg` pictures as the reference for Dragon's Teeth.

## The library moves again

final result: passed

The host found the front page "completely static", with none of the motion it once had, and asked for it back across the whole app, with 21st.dev as the inspiration. The library before commit `a5b7d52` had rows that came in one after another, tilted under a mouse and opened; the rows were since made plain, and the header's motion switch was removed, so nothing on the page moved at all. Nothing was put back as it was: the layout, the wording and the single "Create game" per row are unchanged, and the motion is new.

The library. The heading rises word by word out of a blur and a yellow line draws itself under "more.", the intro follows sentence by sentence, each group label draws its rule and the rows come in one after another while their icon tiles pop into place. The picture is now a stage pinned under the words, so things can be drawn on it and keep their place at every window size: the lamp's glow breathes, the red buzzer sends out rings every few seconds, a few stars twinkle in the sky, and the picture leans a little away from a mouse. On a wide window the header and the picture stay while the list scrolls. A whole row now opens its game, not only its button: a light follows the mouse across the row, the tile straightens and lifts, the icon makes a move of its own (the hourglass turns over, the board flips, the puzzle piece snaps, the tooth chomps), the arrow in the button runs through, and every few seconds one icon moves by itself so the page is never quite still.

The rest of the app. The header marks the group shown with a line that draws itself, and a game waiting to be resumed has a small live dot. A gleam crosses a main button under a mouse. The steps of making a game are joined by a line that fills as the host moves on. The making and setup pages arrive part by part, a new draft is dealt into its panel (its fields one after another, its questions tile by tile), and the game's icon keeps moving while a game is being written. A change of page is one movement: the old page fades up and out, the new one rises in, the header stays put, and the game's picture flies from its row to the page it opens, and back to its row on the way home. The play screens already moved and were left alone.

The look into a browser found these, all fixed. In Danish, German and Japanese the hero heading ran to three lines and the intro lay over a face in the picture: the heading is now fitted to its panel and is two lines in every language. The line under the heading showed as a yellow dot before it was drawn. The lamp's glow could not be seen. On a tablet held upright the picture was blown up to a detail, and on a phone held sideways it fell below the words. Where the picture's sky fades out at the top, the panel behind it was a different blue. A star lay on the intro. The Japanese intro ran over the picture on a phone. The game's picture turned into a ghost half way across a page change and, on the way back, shrank to nothing before popping in: the row and the panel it lands on were fading in under it, so they are now in place from the start, and the picture carries its tile's colour. Dragon's Teeth has no icon on its setup page for the picture to land on, so its tile fades with the page instead of leaving a coloured square behind. A panel that had a draft dealt into it must not play its own entrance again.

Checks. The unit tests (149), the build and the build tests (5) pass. A real browser (Chromium) looked at the library in all five languages at 1440 × 1024, 1100 × 700 and 820 × 1100, and at 1920 × 1080, 1024 × 768 with touch, 390 × 844, 320 × 640 and a phone held sideways (844 × 390): the heading was two lines everywhere, no words lay on a face or the lamp, the rings stayed on the buzzer, and nothing scrolled sideways. It walked from the library through Truth or Dare's setup, Dragon's Teeth's setup, the builder, a draft from the library, the team setup and a game, and back, at 1440 × 1024, 1024 × 768 and 390 × 844: after every change of page the new page stood at its top with its heading focused, and the console showed no errors of ours (the AI is not set up here and answered 503, which the builder handles). The page change was frozen at set moments in both directions, in the dev server and in the production build. With reduced motion no animation was running, everything was there at once and a page changed at once. The filter buttons, the row lit by keyboard focus, and the list scrolled to its end on a short window were checked too. Not checked: Safari and Firefox, a real phone, the frame rate, and a game written by the AI.

Evidence:
- The library at rest: `qa/home-motion-en-1440.jpg`, `qa/home-motion-de-1440.jpg`, `qa/home-motion-da-390.jpg` and `qa/home-motion-ja-390.jpg`.
- The library arriving, frozen at six moments, and three on a phone: `qa/home-motion-arrival-en-1440.jpg` and `qa/home-motion-arrival-da-390.jpg`.
- A row under the mouse: `qa/home-motion-row-en-1440.jpg`.
- A short window scrolled to the end of the list, the header and the picture still there: `qa/home-motion-scrolled-en-1440.jpg`.
- A change of page at four moments, there and back: `qa/home-motion-change-en-1440.jpg` and `qa/home-motion-return-en-1440.jpg`.
- A draft being dealt into its panel: `qa/home-motion-draft-en-1440.jpg`.

These are the reference for the library; the earlier `qa/library-groups-*.jpg` pictures show its layout before the motion.

### A calmer pace

final result: passed

The host asked for the movements to be a bit slower. What arrives or moves by itself now takes its time, and what answers a hand stays quick, because slow feedback reads as lag. The arrivals moved from a curve that does most of its travel in the first tenth of its time to a calmer one, and are about a third longer with wider gaps between the parts: the library is settled after about 1.8 seconds instead of 1.4, and its rows are readable within a second. The lamp breathes over 7 seconds and the buzzer rings every 7. A change of page takes about two thirds of a second, and the game's picture now starts and lands softly instead of darting off. A row under a mouse lights up as fast as before; its icon's move and the arrow are a little longer.

Three things beside the pace. The welcome (the heading word by word, the line under it, the picture settling) plays once per visit to the site; back in the library the hero is simply there and only the list arrives, so coming back from a game is not slower than it was. The icons no longer move by themselves while the mouse is on the list, where a picture moving beside the pointer pulls the eye away. And nothing waits for an animation: a row clicked in the first instant after the page loads opens its game.

The games in play keep their pace: the host found slow turns tiresome there.

Checks. The unit tests (149), the build and the build tests (5) pass. A real browser froze the arrival and the page change at set moments, walked every page at 1440 × 1024 and 390 × 844, and confirmed that the welcome did not play again after coming back, that no icon moved by itself in ten seconds with the mouse on the list and one did with the mouse off it, and that a click straight after load opened the builder. With reduced motion nothing was running. Nothing scrolled sideways and the console showed no errors of ours.

Evidence, retaken at the new pace: `qa/home-motion-arrival-en-1440.jpg` (at 0.2, 0.5, 0.85, 1.25, 1.8 and 2.8 seconds), `qa/home-motion-arrival-da-390.jpg`, `qa/home-motion-change-en-1440.jpg` and `qa/home-motion-return-en-1440.jpg` (at 0.09, 0.24, 0.42 and 0.64 seconds; on the way back the hero is there from the first frame).

## A tidier top, and a phone that plays as well as a laptop

final result: passed

The host sent a picture of the library's top, two loose text links over the heading, and asked for it to be set up nicer, for other improvements to the games and the experience, and then for the phone to be as good as it can be.

The top. The header now holds one thing beside the logo and the language menu. In the library it is a switch, All games · Trivia games · Drinking games, whose blue thumb slides to the pick; on a wide window it starts where the list's heading starts, and on a phone it is a row of its own as wide as the screen. On every other page the same place shows the steps of making a game as round marks joined by a line that fills; a phone shows the current step's name only and no steps during a game, which leaves it a one-row header. "Show all" and the "Resume game" pill are gone: a game waiting to be resumed is a card at the top of the list with the game's title, a live dot and one button.

Found on the way, and fixed. A winning Jeopardy buzzer swelled to more than twice its size and faded out for almost two seconds: the library's buzzer rings had been given the same animation name as the buzzer's own ring. On a phone the language menu opened behind the picture, with only its first line showing, on the live site as well: the header is now a layer above the page. A Jeopardy board did not fit a laptop: at 1440 × 900 the bottom row lay below the screen. The tiles are now as tall as the window leaves room for, and a clue, its buzzers and "Reveal" fit as well. After every quiz question came a screen with nothing on it but "Next question": scoring a question now opens the next one at once, and the score can be taken back until that one is touched.

The phone. The setup pages are two to three screens long on a phone, with the start button at their end: that button is now docked at the foot of the screen while its panel is filled in, as are the builder's two buttons until there is a draft and, on one column, the draft's own button. It turned out the start button was below the screen on a laptop too (Truth or Dare, Dragon's Teeth, the builder), so the dock is there at every size. When a game starts being written the builder scrolls to the draft, where the icon moves while the host waits; before, a phone showed a greyed-out button for half a minute. Undo and Full screen are round buttons beside the speaker on a phone, so Undo coming and going no longer moves the question. A game's main button is as wide as its card. A clue opens with its buzzers and the host's buttons on screen, and the answer brings the scoring buttons with it.

A phone lying sideways is how a shared game is played, and it was the weakest screen: under the header, the toolbar and the scores, one row of the board was on screen, and a clue's buzzers were below it. There a game now takes the whole screen. The site's header is hidden in every game. In a trivia game the way out, the scores and the tools share one row; the whole board is on screen; a clue has the question, who buzzed and the host's buttons on the left and the buzzers on the right. Narrow score cards show the animal and the score, the team that picks is ringed, five or six teams buzz from three across, and on a small phone their scores have a row of their own.

A reload comes back to the game on the table instead of the library. A phone reloads a page by itself when another app has had its memory, which is how a table lost its place; a new tab still opens the library with the game waiting. The site can be added to a phone's home screen and then opens without the browser's bars. Its icon has an ivory ground of its own: the icon we had was see-through, which an iPhone paints black. A phone that can buzz feels a buzz, a miss and the win.

Left as it is. Dragon's Teeth is a portrait game: sideways its mouth is below the first screen, as before, and it only gained the header's room. Most Likely To offers two friends to choose between on each card; more would be a change of rules, which is the host's call. With six teams and a long question, a sideways clue on a large phone still scrolls by about 30 px once a team has buzzed.

Checks. The unit tests (152), the build and the build tests (5) pass, with new tests for a quiz going straight on, taking a score back, reloading on the question that followed, and their sounds. A real browser (Chromium) measured the header in all five languages at twelve sizes from 320 × 640 to 1920 × 1080 and a phone held sideways, on the library with each group picked and on a builder page: nothing left the header or lay over anything, no label was cut off or wrapped, the thumb sat on the pick, every tab was 44 px high on touch, and nothing scrolled sideways. It walked every screen at 390 × 844 and 320 × 640 with touch: no field has type under 16 px (an iPhone would zoom the page), nothing scrolled sideways, and the language menu was on top on the library, a builder and a game, upright and sideways. It played Jeopardy sideways at 844 × 390, 740 × 340 and 667 × 375 with two, four and six teams, a quiz and a connection game sideways, and the card games and Truth or Dare sideways: the board and each clue were on screen as described. At 390 × 664, 360 × 640 and 375 × 553, the room a phone's browser really leaves, and at 1440 × 900 and 1280 × 720, every clue opened with its last button on screen. A reload in Truth or Dare, Dragon's Teeth and a Jeopardy clue came back to the same turn, and a new tab opened the library with the resume card. A quiz was played to its end upright and sideways and played again. Not checked: Safari and Firefox, a real phone (the buzz, the home-screen icon and the browser's own bars are by the book, not by eye), and a game written by the AI, which is not set up here.

Evidence:
- The top: `qa/header-switch-en-1440.jpg`, `qa/header-switch-drinking-en-1440.jpg`, `qa/header-switch-da-390.jpg`, the steps and the docked buttons in `qa/header-steps-en-1440.jpg`, and the resume card in `qa/header-resume-en-1440x800.jpg` and `qa/header-resume-en-390.jpg`.
- A laptop: `qa/laptop-board-en-1440x800.jpg` and `qa/laptop-clue-en-1440x800.jpg`.
- A phone upright: `qa/phone-language-menu-da-390.jpg`, `qa/phone-dock-setup-en-390.jpg`, `qa/phone-dock-draft-en-390.jpg`, `qa/phone-quiz-next-en-390.jpg` and `qa/phone-quiz-answer-en-390.jpg` (retaken with the ticks described below).
- A phone sideways: `qa/phone-sideways-board-en-844.jpg`, `qa/phone-sideways-clue-en-844.jpg`, `qa/phone-sideways-answer-en-844.jpg` and, with six teams on a small phone, `qa/phone-sideways-six-teams-en-667.jpg`.

Earlier pictures that show the two header links, the "Resume game" pill or the steps under the header describe the build they were taken for.

## Every team that got it right

final result: passed

A friend of the host's tried Quickfire Quiz on a phone and wrote back: surely every team answers at the same time, and then both can be right, but only one could be given the points, because tapping Team 1 scored Team 1 and went straight on to the next question. The friend was right, and the same held for Guess the Connection, where every team guesses after a clue.

Now the answer is followed by "Who got it right?" and a card for every team, in the team's colour with its animal and an empty ring. A tap fills the ring with a check and turns the card to the team's colour; a second tap takes it back. Under the cards one button gives every ticked team the points and brings the next question. With no team ticked it reads "No points · Next question →", so going on without points is something the host can see before tapping; on the last question it reads "See results →". The points land on every ticked team's score card at once, each with its "+100". Undo brings the question back with its answer and its ticks, and a reload keeps the ticks, because they are saved with the game. The rules on the game's first screen now say how it is played: every team picks a letter and all say theirs together.

Jeopardy keeps its one winner, the first buzzer. Its scoring buttons are as they were.

On a phone the cards are two across and never smaller than 52 px; six teams make three rows and the button is still on screen with the answer. On the narrowest phones (320 px) the animal is left out so a name is not broken in the middle of a word. On a wide screen the cards keep one size in a row instead of stretching across the page, and a phone held sideways has three across.

Checks. The unit tests (155), the build and the build tests (5) pass, with new tests for ticking and unticking, several teams scoring at once, nobody scoring, Undo, a tie at the end, the connection game's points, Jeopardy refusing a tick, the sounds, and a save with ticks surviving a reload while ticks that are not teams are refused. A real browser (Chromium) played a quiz on a phone: both teams right, a reload, Undo, one team right, nobody right, and on to the results. It then measured the answer and the button at 320 × 640, 390 × 844, 768 × 1024, 844 × 390, 667 × 375, 1280 × 720 and 1440 × 900 with two to six teams, in the quiz and the connection game and in all five languages: the answer and the button were on screen together every time, no card was under 44 px or cut off, the hint took one line, and nothing scrolled sideways. Not checked: Safari, Firefox and a real phone.

Evidence: `qa/phone-quiz-answer-en-390.jpg` (nobody ticked yet), `qa/quiz-ticks-en-390.jpg`, `qa/quiz-ticks-six-teams-en-390.jpg`, `qa/quiz-ticks-sideways-en-844.jpg`, `qa/quiz-ticks-en-1440.jpg` and, in Danish, `qa/connection-ticks-da-390.jpg`.

## Played from every angle

final result: passed

The host asked for the games to be played from every angle, by testers trying to break them, and for what they found to be fixed. Seven testers played the local build in a real browser: one each on Jeopardy, the quiz and the connection game, the two card games, Truth or Dare and Dragon's Teeth, one on the way from the library to a game and back, and one on broken saves, a failing server and odd screens. Nothing crashed, about 580 damaged saves were all refused cleanly, and text from a hostile server was shown as text. What they did find was mostly small things in the way, and one real bug.

The bug. A double tap on a scoring button in Jeopardy opened the tile that came up under the finger, so a clue was shown that nobody had picked. A tap that lands within 400 ms of a new screen is now ignored for opening a tile, buzzing, revealing and skipping. "Pass this turn" in Dragon's Teeth passed two friends on a double tap and now passes one.

Back. The browser's Back button left the site from anywhere, which on a phone is the gesture people use most. Now Back from the builder or a game shows the library (with the game waiting on its card), Back from team setup shows the builder, Forward goes back in, and a reload on the builder or the setup page comes back to that game's builder with its draft. Back in the library still leaves the site. The tab's title names the game.

Buttons that could not be pressed did not say why, or said it far up the page. The reason now stands beside the button: a team without a name, two teams with one name, a friends list with a problem, no topic yet ("or let Surprise me choose", which also says what Surprise me is for), a draft that is not finished. An unfinished draft marks the items in red where they are picked, counts them, and "Show me" opens the first. Five Jeopardy topics say the board is full and how to swap one. "Add team" says why it is off when every team has one player. Replacing a game in progress names the game that would be lost.

The card games on a phone. "Next card" was below the screen's edge on every card of a 320 px phone, on most cards of a phone lying sideways and on cards with a twist at 390 px. It is now docked at the foot of the screen, like the start button of a setup page. A second tap on a friend in Most Likely To takes the pick back. Friends can be listed with semicolons.

Truth or Dare. The friend whose card it is stands beside the Truth or Dare tag in large letters; before, the name was only in the small line at the top once the card showed. The end of the game counts hot seats, so the counts add up to the turns played (a game with one hot seat used to show eleven of twelve).

Dragon's Teeth for two. The golden tooth asked its finder to pick from a list of one, and a tail swish did nothing. Between two friends there is no tail swish now, on the setup page or in the plan, and the golden tooth's pick is made by itself. A forfeit too long for its line ends at a word with an ellipsis instead of mid-word.

Jeopardy. Once every tile is played, "Play the Final round" was below the screen's edge at every size we measured; its card now comes on screen by itself. With five or six teams on an upright phone the buzzers are lower, so "Reveal" is on screen with them. A clue is scrolled to where it will lie, not where its arriving animation has it, which left the last button cut by the screen's edge now and then. The bet field showed "012" after typing over the zero and could not be emptied; it can now. After a buzz from the keyboard the focus is no longer lost.

Underneath. A request to the AI that never answers gives up: a game after 90 seconds with the usual message, a Truth or Dare turn after 30, which is then played from the ready-made prompts. A saved round with a broken clue count or answer flag showed "NaN pts" and is now not opened. Every item in a draft is at least 44 px on a touch screen.

Left as it is, as the host's call or below our sizes: Most Likely To offers two friends to vote between; the steps in the header are not links; default team names keep the language they were made in; the Final round's countdown starts again after "Back to board"; a window narrower than 320 px may scroll sideways; a 1024 × 600 window scrolls a little to reach the board's last row. On the narrowest phone the builder's dock is taller while it says that a topic is needed, and returns to its size with the first topic.

Checks. The unit tests (159), the build and the build tests (5) pass, with new tests for unfinished items, a pick taken back, semicolons, hot seats in the count, two friends at the dragon's table, long forfeits, broken rounds in a save, and a request running out of time. A real browser (Chromium) then played all seven games from the library to their last screen at 390 × 844, 320 × 568 and 844 × 390 with touch, at 1440 × 900, and at 1280 × 720 with reduced motion: 35 games, each to its results, with no page error, nothing scrolling sideways, the next-card button on screen on every card with touch, the scoring button on screen on every quiz question, and the Final round's button on screen when the board was done. It double-tapped every scoring button of four Jeopardy tiles on a phone and a laptop without a tile opening, typed and emptied a bet, walked Back, Forward and reload through library, builder, setup and game, and read the new notes in all five languages at 320 px, where nothing was cut off. The quiz was played again with ticks, a reload and Undo, as before. Not checked: Safari and Firefox, a real phone (the Back gesture and the docked button under a phone's own bars are by the book, not by eye), and a game written by the AI, which is not set up here.

Evidence: `qa/playtest-builder-needs-topic-en-390.jpg`, `qa/playtest-draft-unfinished-en-390.jpg`, `qa/playtest-setup-team-name-en-390.jpg`, `qa/playtest-card-docked-en-320.jpg`, `qa/playtest-card-docked-sideways-en-844.jpg`, `qa/playtest-truth-dare-name-en-390.jpg`, `qa/playtest-truth-dare-tally-en-390.jpg`, `qa/playtest-jeopardy-six-teams-en-390.jpg`, `qa/playtest-jeopardy-final-waiting-en-390.jpg` and `qa/playtest-dragon-two-friends-en-390.jpg`.

## What a friend asked for

final result: passed

A friend of the host's tried the live site and sent four points, and the host asked for them to be fixed. The host had also left three open points from the play-test to us ("you decide what makes sense"). All of it was checked in a real browser on the local build.

Most Likely To: every friend on every card. She had four players and the card offered two of them. A card now shows the whole table, in the order the names were entered, so a name is in the same place on every card: four friends are four large buttons, two across on a phone; five to eight are chips; nine or more are smaller chips, three across on a phone and eight across on a laptop. Measured with 4, 6, 7, 8, 10, 12 and 24 friends at 320, 360, 390, 440 and 844 px and on laptops of 1280 × 720, 1366 × 768 and 1440 × 900: every name is at least 46 px high and 72 px wide, no page scrolls sideways, and "Next card" is on screen at every one of them (docked on a phone; on a laptop the card's foot now stays at the foot of a low window, where 24 friends had pushed it 73 px under the edge). The pick's tick sits on the button's corner: picking a name no longer makes its button taller, which the first version did. A second tap takes the pick back and the next card starts without one. This replaces both the two-name vote and the "Someone else" button we had first added for the open point.

Guess the Connection: clues that can be read. On her phone (440 px wide) the three clues stood side by side in columns 117 px wide, and "Diamond" broke as "Diam / ond"; we reproduced it exactly. Stacking began at 430 px, so the largest phones missed it. Now an upright phone or tablet up to 720 px wide has the clues one under another, each as wide as the card (370 px at 440). Where three columns stay and are narrow (a phone lying sideways, a tablet, a small window, up to 1100 px) the number stands over its sentence, as she suggested, so the sentence has the whole column; only a word of ten letters or more is hyphenated. A laptop is unchanged. Checked with clues as long as the AI writes them at 320, 390, 440, 667 × 375, 768, 844 × 390, 1024 and 1440 px.

Dragon's Teeth: own forfeits mixed with ours. She wrote one forfeit of her own and got it at every bite. The host's lines and the ready-made ones are now mixed: each of the host's lines is used once, ours fill the other rounds, shuffled together, and nothing comes twice until both lists are used up. A host who writes a line for every round plays with those alone. A game of five rounds started with her one line had it once among four of ours, in English and in Danish. The hint under the field says so in all five languages.

Jeopardy: three clocks. She missed the timers of the TV game: time to buzz once the clue is read, time for the team that buzzed to answer, and new time for the others after a wrong answer. "Play against the clock" is a second switch on the team page, off by default like "Wrong answers lose points", since the host found slow or pressed turns tiresome and should choose; Play again keeps it. The first clock allows for the clue being read aloud (13 to 25 seconds by its length), the other two are ten seconds. The clock is a ring at the end of the line that says whose move it is, so a clue is no taller with it; it turns warm and ticks for its last three seconds. When the time to buzz runs out the buzzers close, for fingers and for number keys, the line says "Time's up. Nobody buzzed." and the host reveals the answer or resets the buzzers. When the answer time runs out the line says "Time's up, Team 1!" and nothing else happens: whether the answer came in time is the host's tap, as with the Final round's countdown. Played through every step at 320, 390 (two and six teams), 844 × 390 and 1440 px, with a reload in the middle of the answer clock, which came back to the same second. On a 390 px phone "Reveal" stays on screen in every state: before the fix a buzz left it 58 px under the edge and a clock running out 27 px, because the host's buttons arrive under the buzzers, so the clue is now brought back on screen at both moments. The wording was read at 320 px in Danish, German, French and Japanese without a line running off.

The open points. On the team page the finished step in the header is a link back to the builder with its draft (tap area 46 × 46 px on a phone). A team name nobody has typed over follows a change of language ("Team 1" became "Hold 1" while "The Owls" stayed). A window narrower than 320 px may still scroll sideways.

Checks. The unit tests (160), the build and the build tests (5) pass, with new tests for the whole table on a card, the mixed forfeits, the three clocks and a clocked game reloaded at each of them, and damaged clocks refused. All seven games were played to their end again at five sizes (35 play-throughs) with no page error and no sideways scroll.

Evidence: `qa/friend-likely-four-en-390.jpg`, `qa/friend-likely-twelve-en-390.jpg`, `qa/friend-likely-24-en-1280.jpg`, `qa/friend-connection-clues-en-440.jpg`, `qa/friend-connection-clues-en-768.jpg`, `qa/friend-connection-clues-sideways-en-667.jpg`, `qa/friend-forfeits-mixed-en-390.jpg`, `qa/friend-clock-setup-en-390.jpg`, `qa/friend-clock-buzz-en-390.jpg`, `qa/friend-clock-nobody-en-390.jpg`, `qa/friend-clock-answer-en-390.jpg`, `qa/friend-clock-time-up-en-390.jpg`, `qa/friend-clock-answer-sideways-en-844.jpg`, `qa/friend-clock-buzz-en-1440.jpg`, `qa/friend-clock-setup-da-320.jpg` and `qa/friend-clock-time-up-da-320.jpg`.

## The friend's feedback, applied to the whole app

final result: passed

The host asked for the logic of the friend's four points to be applied to the rest of the app, and for what turned up to be fixed. Her points stand for four patterns: text that does not fit where it stands, at a size between the ones we had tried; the game showing or using only part of what the host entered; the host's own input coming back in a way nobody expected; and a rule people know from the real game that we lacked.

How it was looked for. Every game was built in every state worth seeing, from the app's own rules: 175 states of the seven games, with the longest text the AI may write, long German compound words, team and friends' names of up to twenty letters, two and six teams and tables of two to twenty-four friends, each saved as a game in progress and reopened in a real browser. A script then read every screen, at the top and at the foot of the page, for a word broken across two lines, text smaller than 12 px, text off the screen's edge or cut off by its box, a control smaller than 44 px under a finger, two controls lying on each other, a page that scrolls sideways, and errors. It ran at fifteen window sizes from 320 × 568 to 1440 × 900, three of them phones lying sideways, on the library, the builder and the setup pages as well, and again in English, Danish, French and Japanese.

What it found. No page error, nothing off the screen's edge, no control too small or under another, and no sideways scroll at any size. What it did find was nearly all of the kind she found: words cut in the middle, at sizes between our breakpoints or with more teams and longer names than our own play-throughs used.

Words that were cut. A word too long for its line was cut wherever the line ended, which left a letter or two on the next line: "Wohnungsbesichtigun / g" in a card's headline on a 390 px phone, "Die Quizmeisterinne / n" on a score card, "Besse / rwiss / er & / Söhn / e" on a quiz tick, "Bartholomä / us" on a vote chip. Such a word is now hyphenated at a syllable, in the language of the text ("Wohnungs-besichtigung", "Quizmeiste-rinnen"). Names and short texts in small boxes are hyphenated at every size; a question or a card only on a phone up to 480 px wide and only a word of fourteen letters or more, so a heading on a laptop keeps its words whole. The ready-made English games came through without a single word changed.

Boxes that were too narrow. Quiz answers stood side by side in columns 180 px wide on a 440 px phone and are one under another up to 560 px. With six teams the quiz ticks had 48 px for a name on a 360 px phone; a name longer than nine letters now gives every tick the whole row. Six buzzers on a small phone lying sideways (667 × 375) had 36 px for a name beside the animal; there the animal stands over the name. In the builder the mood switch stood beside the stepper with 80 px a choice, and "Entspannt" lost its last letter on a 1280 px laptop; under 300 px it takes a row of its own, and a narrow switch writes smaller. On a tablet held upright (741 to 900 px) the builder's first panel was 240 px wide, narrower than a phone, and cut "Geography", "Aperitif" and "Tranquille"; the builder's two panels stand one under the other there. The topic tiles fit "Technology" on a 320 px phone. Vote chips on a laptop hold a name of eleven letters.

Half the screen under the scores. In a quiz or a connection game the score cards stay at the top while the page scrolls. With six teams on an upright phone that was three rows, 310 px: 48 % of a 360 × 640 screen and 37 % of a 390 × 844 one, with three of six ticks left in sight. On a phone, three teams or more now scroll away with the page; two teams are one row and still stay. The price: with five or six teams on a small phone (360 × 640) the scores are above the screen when the next question opens, so the points are heard and felt but the numbers are a scroll away. A single row of animal and score that stays on screen, as a phone lying sideways already has, would give both and is left to the host, since it takes the names off the score cards.

Only part of what the host entered. Truth or Dare's "Rounds" are turns: twelve rounds are three turns each for four friends, and a number the host once set stays when the friends list grows, so with fourteen friends and twelve rounds two of them never had a turn and nothing said so. Under the stepper the setup page now says what the number gives ("everyone gets 2 or 3 turns") and says in red how many friends would get none. A "Your pick" turn offers only the friends still waiting this time round, which looked like names missing, the same thing she met in Most Likely To; a line now says so when someone is not offered. The facts hint in the builder says that a few of the facts are used, since a deck uses three at most.

Looked at and left. A Jeopardy board's five category names are 11 px on a phone and are hyphenated, as they were. The dragon's round tag is 11 px on a 320 px phone. Chrome does not hyphenate an English word that starts with a capital, so under the English interface a team name that is one word of twelve letters or more is still cut in a narrow box there (138 px for a quiz tick and 112 px for a score card with six teams on a laptop); Safari hyphenates it. Japanese has no word list, so a long name in Latin letters is cut there too. A name is hyphenated by the rules of the language it is shown in, so a name with a letter foreign to that language ("Bartholomäus" under the French interface, in the dragon's standings on a 320 px phone) may still be cut. On a 320 px phone with nine friends or more a long name in a vote chip is hyphenated. The dock's button lies over a scrolling page by design. Ideas that change how a game goes are left to the host: "Play again" brings the same questions and cards, Most Likely To cannot record a tie, and the quiz has no clock.

Checks. The unit tests (161, one new for the count of turns per friend), the build and the build tests (5) pass. After the fixes the sweep was run again: every state in German at all fifteen sizes, the making and setup pages in German at fifteen sizes and in the other four languages at six, and half the states in English, Danish, French and Japanese at four sizes. In German no word is cut at any size, and in Danish and French none of the app's own or the games' words is; what is left is listed above. All seven games were then played from the library to their results on two phones, a phone lying sideways and two laptops, one with reduced motion: 35 of 35 came through.

Evidence: `qa/sweep-card-long-word-de-390.jpg`, `qa/sweep-score-cards-de-390.jpg`, `qa/sweep-ticks-six-teams-de-360.jpg`, `qa/sweep-quiz-answers-de-440.jpg`, `qa/sweep-buzzers-sideways-de-667.jpg`, `qa/sweep-buzzers-six-teams-de-390.jpg`, `qa/sweep-vote-24-de-390.jpg`, `qa/sweep-vote-nine-de-1280.jpg`, `qa/sweep-truth-dare-pick-de-390.jpg`, `qa/sweep-results-de-390.jpg`, `qa/sweep-connection-clues-de-1280.jpg`, `qa/sweep-builder-tablet-en-768.jpg`, `qa/sweep-mood-switch-de-1280.jpg`, `qa/sweep-rounds-short-en-390.jpg` and `qa/sweep-rounds-even-da-1280.jpg`.

## Battle-tested by nine testers

final result: passed

The host asked for the whole site to be checked and battle-tested by several testers at once, and for the mistakes to be put right. Nine testers worked side by side, each on one part and each trying to break it in a real browser on laptops and phones: the library and the app's frame, Jeopardy, the quiz and the connection game, the card games, Truth or Dare, Dragon's Teeth, the accounts, the rules read as code, and what the AI writes. Every finding was reproduced before it was touched.

What mattered most. After every change of page the new page took no click or tap for about three quarters of a second: a page that is part of a view transition cannot be pressed until the transition ends. Now only the page that leaves is a picture; the new page is the real one from its first moment and rises in by itself, and the header is simply still there. Frame by frame at one tenth speed the change looks as it did. Since a page is live at once, the second tap of a double tap on the button that changed it is dropped, so "Set up teams" pressed twice does not start the game. In the quiz and the connection game a double tap on "Reveal answer" scored the question and went on (12 of 12 tries); the scoring buttons now wait a moment after the answer comes up.

The library's header. On a phone lying sideways it ran up to 250 px off the screen with the language out of reach, and in English and French the switch touched or pushed out the account's button on a tablet and a small laptop. It now fits from 320 to 1920 px in all five languages, the smallest gap being 8 px.

Games. Truth or Dare could give a friend two turns in a row after "Your pick" when the last cycle had one turn; the comma after a long name started the next line; a hot seat named one friend as the one who asks. A drinking buddy or a house rule could be dealt on the third card from the end and say "3 cards left" with two to go, and a change of level could deal one a second time while it was in force. In Jeopardy "Reveal" went under the screen's edge on a laptop with four to six teams, on a phone with six teams after a buzz and on a small phone lying sideways with five or six; a title of seventy letters pushed the last row of tiles off a laptop. A long word in a clue or a card was cut where the line ended on a phone lying sideways and on a tablet. In Dragon's Teeth a friend's name of twenty letters was cut in the heading on a phone. All of these are put right, as are a saved quiz that was not played in order (not opened), a game's long title on the team setup page (it wraps), and the note about unfinished questions that stood twice on a phone.

Accounts. A draft whose saved copy had been deleted still read "Saved" and "Share link" failed; "Save game" and "Share link" pressed together made two saved games; an email that could not be one gave no reason; a share link with a full stop after it showed nothing. Checked again in a browser with one throwaway account, which the app's own "Delete account" removed; the database holds no test account.

What the AI writes. Seven boards in a row had used none of the host's facts, and a quiz given eight facts spent four or five of ten questions on them. A category now builds one clue on a fact it was dealt and a half one item at most: boards in English, Danish, German and French used each fact once, and a quiz and a connection game used two. A compound that ends in another answer ("Pfand", "Mehrwegpfand") counts as that answer again, and a final clue whose answer stands in a clue of its board is written again. Checked against real output in five languages.

Left on purpose. Forward after Back from team setup stays on the builder. A bet typed but not locked in is not kept over a reload. A team's name is hyphenated in the language of the screen. A 360 × 640 phone cannot show a six-line clue with its buzzers and buttons at once, and a laptop window 650 px high scrolls a little on the board. With four friends whose names all have sixteen letters or more, the dragon's table moves 12 px for the golden tooth's pick.

Checks. The unit tests (176, five of them new, with more cases in others), the build and the build tests pass. Every fix was looked at in a browser at the sizes it concerns, and all seven games were then played from the library into play on a laptop, a phone and a phone lying sideways, with Back and Forward.

Evidence: `qa/battle-page-change-frames.jpg`, `qa/battle-header-sideways-fr-667.jpg`, `qa/battle-reveal-six-teams-390.jpg`, `qa/battle-sideways-six-teams-667.jpg`, `qa/battle-long-title-1280.jpg` and `qa/battle-dragon-long-name-390.jpg`.

## One player, one team

final result: passed

The host reported a bug on the "Set up teams" page: players and teams were two things. With Players at 3 the page said "3 players across 2 teams", Team 1 had "2 players" and Team 2 "1 player", and "+ Add team" added a team without touching the count, so the two drifted apart. For this game that is wrong: one team is one player.

What changed. The Players stepper and the list of name fields are one number. Setting the stepper to N shows N fields; "+ Add team" adds a field and raises the stepper; each field has a × that removes that player and lowers it. Two play at least, so with two there is no ×. Nine play at most, so every player has a number key (1 to 9); at nine the + and "+ Add team" are off and a line beside them says "9 players is the most for one game." The page says "3 players" and nothing about teams of several, the list is headed "Player names", and the names start as "Player 1", "Player 2" with their colour dots. The players after one who is removed move up a place, a name that was only a number is renumbered and a typed name is kept; a typed name the − button took away comes back with its field. The code that shared players out over teams is gone. "Wrong answers lose points" and "Play against the clock" are as they were.

The page is shared by Jeopardy, Quickfire Quiz and Guess the Connection, so all three follow it. The words the host named were kept as named: the button is still "+ Add team" and the page "Set up teams", and a game in play still says "team".

Seven to nine players are new on the table, so they have layouts of their own and three more colours and animals (horse, cow, beetle). The score cards stay one row on a laptop, a tablet and a phone lying sideways, and are two rows on an upright phone. The buzzers are two rows of four or five on a wide window, one row on a low laptop and three across on a phone; a long name is written smaller so it stands on its line whole. With seven, eight and nine players, with short names and with long ones, "Reveal" and every buzzer are on screen with the clue at 1920 × 1080, 1440 × 900, 1366 × 768, 1280 × 720, 1024 × 768, 1000 × 700, 768 × 1024, 390 × 844 and sideways at 932 × 430, 844 × 390 and 667 × 375, before and after a buzz and after a wrong answer, and the whole board is on screen sideways. Nothing scrolls sideways at any of them.

Checks. In a browser, for each of the three games: the stepper at 2, 3 and 5 shows that many fields; "+ Add team" and × move the stepper; nine is the cap and two the floor. Jeopardy was then started with 2, 3, 5 and 9 players: one buzzer and one score card per player, each buzzer showing its key, keys 1 to N each buzzing their own player, a key past the last player and 0 buzzing nobody, a second key changing nothing once one has won, and the points going to the winning buzzer alone. The hidden bet, the Final round with nine bets, the results and the quiz's ticks were looked at with nine players. The setup page was measured in all five languages at 1440, 768, 390, 320 and sideways 667: no sideways scroll, the × 44 px on touch screens and level with its field. Games of two to six players are unchanged: 318 screens (every state of the three games at six sizes) were drawn by the new and the old code from the same saved games; 294 are identical to the pixel, and the others differ by rendering noise or by where the page was caught scrolling, with every element in the same place. A table of twelve from a card game shows nine in a trivia game and is still twelve in the card game. The unit tests (176), the build and the build tests (5) pass.

Left as it is. A 320 × 568 phone cannot show a clue, nine buzzers and "Reveal" at once. A name that is one word of about fifteen letters or more is still broken on a nine-player buzzer on a phone. At 320 px "+ Add team" is on two lines, as it was.

Evidence: `qa/one-player-setup-en-1440.jpg`, `qa/one-player-setup-nine-en-390.jpg`, `qa/one-player-board-nine-en-1440.jpg`, `qa/one-player-clue-nine-en-1366.jpg`, `qa/one-player-buzzed-nine-en-390.jpg`, `qa/one-player-clue-nine-sideways-en-667.jpg`, `qa/one-player-board-nine-sideways-en-844.jpg` and `qa/one-player-quiz-ticks-nine-en-390.jpg`.

## Harder questions, and players instead of teams

final result: passed

The host played a Jeopardy board on Medium and found it far too easy, and no harder at 500 than at 100: Medium Geography asked for the tallest mountain in the world as its 500. The host asked for the questions to be made better, with a look at how other quiz and card games do it, and for other obvious things like the players-and-teams mix-up to be put right.

What the old boards looked like. Real boards were written by the live model with the brief as it was and read clue by clue. The values did not rise: a 500 was as easy as a 100, and every clue carried two or three hints, the last of which named the best-known thing about the answer (a 500 asked for Memphis and named Graceland). Nothing in the brief said what a value meant.

What changed in what the AI is asked for. Difficulty is now stated in numbers and in words. Each of a board's five values says how many players in a hundred should get it (Medium: 90, 72, 52, 34, 20), the final clue likewise, and a quiz and a connection game run along the same numbers from their first question to their last. Each difficulty says how well known the answers are: on Easy every answer is a household name; on Medium the table recognises every answer when it is read out, so a hard clue is a familiar answer reached by a harder route, never a name nobody has heard of; Hard may reach further. From 300 up a clue has one way in and no second hint, and a 400 or 500 never asks for a headline fact (the tallest, the deepest, a big country's capital, someone's best-known work) however it is worded. The card games gained what players and reviewers of such games say makes a good card: something a friend does, in a scene; a card that makes the table ask "what happened?"; a truth about the smallest or the latest, not the worst ever; a dare with a twist of its own.

What was tried and dropped. Asking the model to rate its own clues, and sorting or rejecting by the ratings: it gave back the numbers it had been asked for and took far longer. The first numbers made Easy too hard (Upper Volta at 400) and gave Medium 500s nobody at a table could name, so the wording per difficulty was added and the numbers raised.

What changed on the screens. In the three trivia games every player is a team of one, so the screens now say player: the setup page is "Who's playing?", its step in the header "Add players", the button "+ Add player", and the rules, the buzzers, the hidden bet and the Final round speak of players and everyone, in all five languages. Who plays is asked in one place: the builder of a trivia game had a Players stepper of its own whose number the setup page then asked for again, and it is gone. A card game without a list of names still asks in its builder. On a Japanese phone the topic tile "ポップカルチャー" broke with its long-vowel mark alone on the second line; it now breaks as "ポップカル" over "チャー".

What the phone check found. Three places where a text did not fit its box, the first made worse by the new wording and the others older. On a 320 or 360 px phone the German step name "Spieler eintragen" ran into the line after it in the header (the Japanese one too at 320): the step the host is on is now never narrower than its name. On the same phones "+ Neuer Spieler" ran out of its card beside "Spielernamen", by 55 px at 320, and "+ Neues Team" had done so by 45 px before: the heading and the button still share a row while they fit, the heading on two lines if need be, and when even its longest word leaves the button no room the button takes a row of its own. In English at 320 the button is now on one line beside a two-line heading, where the button used to be on two. On a phone lying sideways the French step name "Personnaliser" ran into its line because "Se connecter" took the room: on the pages where the steps share the header's row, the account keeps its picture and its words go, as on an upright phone.

What changed behind the screens. Now and then the model thinks one part of a game over for most of a minute while the others are back in twenty seconds; a Japanese board failed whole that way. A part that is not back after about 25 seconds is asked for a second time beside the first and whichever comes back first is taken, and a board's second try is asked for twice the same way. "Die Donau" and "Donau" count as one answer, as do answers with "La", "Le", "Den" and the like.

Checks. Real games were written by the live model five times over, 42 of them in the last three rounds: boards on Easy, Medium and Hard in English, Danish, German, French and Japanese, quizzes, connection games, card decks and Truth or Dare turns, each read clue by clue. In the last two rounds all 21 came back whole: boards in 20 to 52 seconds, quizzes in 26 to 37, connection games in 32 to 49. The last round was four boards after the two fixes for repeats: a German and an English board each had a category written again because it repeated an answer, a French board a final clue because a clue had given its answer away, and all three came back without a repeat. A Medium Geography board now runs from Canada (the longest border with the United States) at 100 to Uzbekistan (doubly landlocked) and Kiel (the sailing at the 1972 Games) at 500; Mount Everest still turns up, at 100. An Easy board is a family board from start to finish, and a Hard one is hard. In a browser the setup page and the builder with a draft were measured in five languages at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 and sideways at 667 × 375, and every state of the three trivia games in five languages at four sizes: no sideways scroll, no text out of its box and no button label on more lines than before, once the three places above were put right. The header was measured again sideways at 667 × 375 and 568 × 320 in five languages, on the builder and the setup page: the step's name inside its box, the steps clear of the account and the language, nothing off the screen. The unit tests (178), the build and the build tests (5) pass.

Left as it is. The model still slips now and then: a 500 that is easier than it should be, a connection round whose first clue gives the set away, a number nobody could know on a Japanese board (the height of a film monster). The second reading in the builder is there for wrong facts, not for taste. A second try that is not back in time still leaves a repeated answer on a board rather than an error. The ready-made boards already rose from 100 to 500 at a family level and were not changed.

Evidence: `qa/players-setup-en-390.jpg`, `qa/players-setup-de-1440.jpg`, `qa/players-builder-en-1440.jpg`, `qa/players-builder-ja-390.jpg`, `qa/players-names-de-320.jpg` and `qa/players-header-sideways-fr-568.jpg`.

## Back and forward at the foot of the screen

final result: passed

The host asked for back and forward to be pressed at the bottom, as better to use. Until now the button that goes on was docked at the foot of the screen while the way back was a text link at the top of the page, and in the card games "Next card" was at the foot of the card while "Previous card" was in the toolbar above it.

What changed on the pages where a game is made. The way back stands in the dock beside the button that goes on, back on the left and forward on the right, on the builder, on "Who's playing?" and on the setup pages of Truth or Dare and Dragon's Teeth. The text link at the top of those pages is gone, which also gives a phone about 40 px back. On a phone the way back is a round arrow the height of the button beside it; a dock with at least 400 px of room shows its name, "← Back" on the players page and "← All games" elsewhere. In the builder the arrow stands with "Create game" and "Surprise me" until a draft is being written, and then in the draft's dock. The draft's button is docked at every size now: on a laptop it used to stand beside the draft's heading, at the top, and the dock is now the one place that says what is not finished.

What changed in the card games. In Never Have I Ever and Most Likely To "← Previous card" stands beside "Next card →" at the foot of the card, a round arrow on a phone. On the first card it is there but off. The end of a deck keeps a way back to the last card.

What the checks found. With the arrow beside them "Create game" and "Surprise me" took two rows on a 390 px phone where they had taken one: they have less padding in the dock and write a little smaller where their row is under 300 px wide, and stand on one row again from 360 px in English, Danish and Japanese, on a phone and in the narrow first panel of a laptop window about 900 px wide. At 320 px five forward buttons went to two lines beside the arrow ("Wake the dragon →", "Spieler eintragen →", "Namen auslosen →", "Weck den Drachen →", "Terminer le paquet"): under 375 px the button that goes on has less padding and all stand on one line. On a tablet 741 to about 860 px wide the players' form is no wider than a phone, and in German the named way back took a row of its own: whether the name shows now follows the dock's own width, not the window's.

Checks. A script opened the builder with and without a draft, the players page, both drinking-game setup pages and two cards of a card game at 320, 360, 375 and 390 px in all five languages, at 600, 741, 820, 901, 1024 and 1280 px in German and French (741 to 1440 in English and Danish too), and on a phone lying sideways (568, 667 and 844 px wide) in all five. It measured every button in every dock: all at least 44 px both ways, none outside its dock, no words cut and no page scrolling sideways. Back and forward were pressed through the whole way and back again: library, builder, players, builder, library; a card forward, back, and back from the end of a deck. A game being written, a game that failed to be written and an unfinished draft were looked at on a phone and a laptop: one way back on the page in each. The unit tests (178), the build and the build tests pass.

Left as it is. In German and French the two buttons that make a draft still take a second row on a phone, with the arrow beside the first, as they took two rows before. A game in play keeps "← All games" at its top, and the trivia games keep Undo in their toolbar.

Evidence: `qa/back-forward-builder-en-390.jpg`, `qa/back-forward-builder-de-320.jpg`, `qa/back-forward-draft-da-390.jpg`, `qa/back-forward-draft-de-320.jpg`, `qa/back-forward-players-en-390.jpg`, `qa/back-forward-card-en-390.jpg`, `qa/back-forward-builder-en-1440.jpg`, `qa/back-forward-draft-en-1440.jpg`, `qa/back-forward-players-en-1440.jpg` and `qa/back-forward-card-en-1440.jpg`.

## Jeopardy in turns, and never the same answer twice

final result: passed

The host played a board that had the same answer twice and asked for that never to happen, and asked for the buzzers to go: "we just take turns, like normal Jeopardy".

What changed in play. There are no buzzers, number keys or "Reset buzzers". The players take turns in the order they were entered: whoever's turn it is picks a tile and answers out loud. Under the clue a line in their colour, with their animal, says "Annemarie-Sophie, your answer?". After the answer "Did Annemarie-Sophie get it?" has two buttons, "Right · +100" and "Wrong" ("Wrong · −100" with "Wrong answers lose points" on, and always on the hidden bet). Then the next player picks, a skipped tile too, and the board rings their score card. Nobody else gets a go at a missed clue. The hidden bet is made by the player whose turn it is, so the host no longer taps who found it. "Play against the clock" is one clock: time to read the clue aloud, from its length, then ten seconds to answer, on a ring at the end of the turn line. When it runs out the line turns warm, "Time's up, Annemarie-Sophie!", and the empty ring goes. A round saved while the game had buzzers opens and plays on in turns.

What changed in the builder. When two answers count as the same is now one rule, shared by the server and the builder: case, accents, punctuation and a leading article don't count, and an answer inside another counts as the same. The server reads a board again after every second try, and a single rewritten item that repeats an answer is written again. After the AI's draft the builder swaps any repeat by itself while the facts are checked, and marks the new item green ("Swapped for a new one"). An answer it cannot swap is red like an unfinished item, the dock says "1 answer is used twice, marked in red" and the game cannot be started. The item says "Same answer as On the Screen, 300 points" with a button that shows the other. The ready-made boards, quizzes and connection games have no answer twice in any language.

What the checks found. At 320 px the turn line put its title and hint between the animal and the clock: the German hint was a word or two a line, and the Japanese one was cut into seven short lines. On a phone up to 480 px wide the title now stands between the animal and the clock, and the hint runs under both. "Annemarie-Sophie" broke before its hyphen; it now breaks after it. "Richtig · +100" went onto two lines beside "Falsch" at 320 and 360 px. The two buttons now keep their words on one line, side by side while both fit and one under the other where they don't.

Checks. A script built a board with four players (two with long names) and both switches on. In all five languages it opened a clue, let the clock run out, revealed the answer, scored it wrong, found the hidden bet, locked it in and revealed it. It did this at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 1280 × 720, 1440 × 900 and sideways at 667 × 375 and 568 × 320, with motion reduced, and again at 390 and 1440 with motion on: 300 states. It measured every element of the turn line, the scoring row and the bet: none was outside its card, no text was wider than its box, every touch button was at least 44 px both ways, and no page scrolled sideways. Earlier runs played whole turns with three, five and nine players on a phone, a laptop and a phone lying sideways, and checked that the score card rings the right player, that the turn passes on, and that the scores add up with and without the penalty. The builder was tried with a faked AI on a phone and a laptop: once with every swap coming back, once with the final clue's swap failing. The unit tests (180), the build and the build tests (5) pass.

Left as it is. In an English or Japanese screen a German compound typed as a player's name can still break with a letter on the next line in its score card, because a name is hyphenated in the language of the screen (as recorded before).

Evidence: `qa/turns-clue-en-390.jpg`, `qa/turns-answer-da-390.jpg`, `qa/turns-time-up-de-320.jpg`, `qa/turns-answer-de-320.jpg`, `qa/turns-bet-en-390.jpg`, `qa/turns-bet-locked-fr-390.jpg`, `qa/turns-answer-fr-1440.jpg`, `qa/turns-clue-de-sideways-568.jpg`, `qa/repeats-swapped-en-390.jpg` and `qa/repeats-left-en-1440.jpg`.

## The clock in the other quizzes

final result: passed

The host asked for what had changed in Jeopardy to be brought to the other quizzes where it makes sense, and only there. The same work added a Christmas special, the Advent Calendar; the host later had it taken out of the site (see "New Year's Eve: three specials, and no Christmas special"), so what was recorded about it here is gone with it.

What was brought to the other quizzes, and what was not. Quickfire Quiz and Guess the Connection already never have the same answer twice: the same rule and the same swap in the builder cover them. They never had buzzers. The turns, "Wrong answers lose points" and the hidden bet stay Jeopardy's own. In those games everyone answers at once, so there is no one player whose turn it is. A penalty would hit every player who guessed, and a bet needs one player to make it. What they gained is "Play against the clock": the same switch on the same page, off by default. A question's clock is the time to read it and its four choices aloud, then ten seconds for everyone to pick. In a connection game each clue starts the clock again, with the time to read that clue. The clock stands on a line under the question that speaks to the whole table, "Everyone, your answers?" or "Everyone, your guess?", with a mark of three people where Jeopardy has the player's animal. The line leaves once the answer is shown. When the time is up the line says so, and between two clues it says to show the next clue or reveal the answer. As in Jeopardy, the clock never scores or moves on by itself.

Checks. The quiz and the connection game were opened with the clock on in five languages at 320 × 568, 390 × 844, 1440 × 900 and sideways at 667 × 375, with the clock running, the time up and the answer shown: 140 states, nothing out of its box and no sideways scroll. The unit tests (193), the build and the build tests (5) pass.

Evidence: `qa/clock-quiz-en-390.jpg` and `qa/clock-connection-time-up-de-320.jpg`.

## English first

final result: passed

The host asked for the whole app to start in English. Until now a first visit followed the browser's language, so a Danish phone opened the site in Danish. Now a first visit is in English whatever the browser's language. A language picked in the globe menu is still saved and kept on the next visit, so anyone who chose a language keeps it.

Checks. Browsers set to Danish, German and Japanese opened the library in English with nothing saved, and in Danish once Danish was picked; no errors. The unit tests, the build and the build tests pass.

## Under the Hammer

final result: passed

The host asked for a "hammerslag" drinking game that can be made their own the way the other drinking games can. "Hammerslag" is the fall of an auctioneer's hammer, and also the name of a Danish TV show in which estate agents guess what homes sold for. The new game is a game of our own about guessing what things were sold for, with its own name, look and wording: Under the Hammer ("Under hammeren", "Unterm Hammer", "Adjugé, vendu !", "落札！"). It borrows nothing from the show. The Danish word is used as ordinary auction language: "Hammerslag!" is the stamp when the hammer falls, and a friend wins "3 hammerslag". It is the last of the drinking games in the library, with a gavel that knocks.

The sale:
- Two to twelve friends pass the device round. Every lot is something that was really sold, and each friend types what they think the buyer paid.
- The opening bid moves round the table lot by lot, since a later bid has heard the others. No two bids on a lot may be the same, and a friend may sit a lot out ("No bid").
- When every bid is in, "Bring down the hammer" is the game's gold button. One tap and the price runs up beside a red "Sold!" stamp, and the bids are ranked from the closest to the furthest off, each with how far over or under it was. (The first build held the price back for about a second; the host asked for the game to stay simple and that wait is gone, see the next section.)

Who drinks, by the drinking level as in the other drinking games:
- The closest takes the lot and hands out the level's sips, and the furthest off drinks them.
- A bid within a tenth of the price is "bang on", which costs everyone else a sip.
- A dry night has no drinks and is played for the glory.

What the host sets, on one setup page:
- The number of lots, one to twelve, and the drinking level.
- The collections that are in: Treasures, Fame, Oddities and Pop culture, and Over the line when the host adds it; twelve ready-made lots each, the same lots in every language.
- Lots with a catch, none unless the host taps one: Star lot (the sips are doubled), Don't go over (a bid over the price is out and drinks) and Bidding war (the two bids closest to each other take a sip each).
- Lots of their own, one a line as "what it is; price": a friend's first car, the rent, a home. Under the field the page says how many lots it read and how many lines have no price yet. The host's lots are sold first, and Play again sells those that were not sold yet.

The night ends with "Sold out!", the top bidder, the wildest bids when one friend was furthest off more than once, and a bar of lots won for everyone.

What the checks found:
- The question over the bid field broke after the name ("Anna" over ", your bid?"), and the field showed a second frame inside its own. Both came from the app's general form rules and have rules of their own now.
- On a 320 px phone in German the toolbar took a second row when Undo came with the first bid, which moved the lot under the finger. Undo is a round button on a phone.
- On a small phone the price lay under the docked button when the hammer fell. It is scrolled into sight above the dock.
- A gap under a million was shortened ("2,6 t under" in Danish, a riddle). It is written out in full; only a million or more is rounded.
- A bid chip with a long name and a long bid had the amount lying over the name. The amount takes a second line in its chip.
- In the ranking on a phone, upright or sideways, the "Closest" and "Furthest off" tags lay over a long bid ("Am nächsten" over "64.000.004 €" at 320 px), and a long name ran into a bid of thirteen digits. A row is now two lines that each wrap: the name, its tag and the bid, then the bar and the gap. On a phone the tag has a line of its own under the name, so the bids stand one under another, and a bid too long for a line of its own breaks before its unit.
- The bid input was 42 px high inside its 58 px field. It fills the field.
- On a laptop the last bid left the keyboard nowhere. The focus goes to the hammer, and a second Enter within 400 ms of the last bid does nothing.

Checks. A script walked a sale from the setup page to the results in five languages at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 820 × 1180, 1280 × 720, 1440 × 900 and sideways at 667 × 375 and 568 × 320, with twelve friends (long names among them), a lot of the host's own of 108 characters that opens on a word of 48 letters, with its price in a unit the host typed, and bids of thirteen digits: the setup page, a lot, a bid being typed, all bids in, the hammer falling, six lots sold and the results, 540 states. It measured every text and button in each state. After the fixes above it found nothing out of its box or off the screen, no texts lying over each other, every button a finger's size on touch screens, no page scrolling sideways and no errors. A sale was also played by tapping on a phone and a laptop: Back and Forward, a reload on a sold lot, a new tab with the sale waiting, twelve friends with their own lots and two collections switched off, a dry night between two friends with motion reduced, a lot by keyboard alone, and Play again, which sold the host's lot that was left. The unit tests (206), the build and the build tests (5) pass.

Left as it is:
- The lots are ready-made, not written by the AI, so a sale opens at once and plays without a network. Their prices were looked up when the lots were written and include the buyer's fees.
- A price is in the money the lot was sold in (US dollars, pounds, euros or yen) and is not converted.
- There are sixty ready-made lots, forty-eight without Over the line: eight sales of six. The device remembers the lots it has seen sold; after that the catalogue starts again.
- Two bids far under a large price can show the same rounded gap ("2.4M under"); the bids themselves stand in full beside it.
- Between two friends nobody hands out sips and there is no bidding war.

Evidence: `qa/auction-library-en-1440.jpg`, `qa/auction-setup-en-1440.jpg`, `qa/auction-setup-da-390.jpg`, `qa/auction-bids-en-1440.jpg`, `qa/auction-ready-en-1440.jpg`, `qa/auction-sold-en-1440.jpg`, `qa/auction-results-en-1440.jpg`, `qa/auction-catch-da-390.jpg`, `qa/auction-results-da-390.jpg`, `qa/auction-bids-de-320.jpg`, `qa/auction-ready-de-320.jpg`, `qa/auction-sold-de-320.jpg`, `qa/auction-star-lot-fr-390.jpg`, `qa/auction-sold-fr-390.jpg`, `qa/auction-bids-ja-sideways-667.jpg`, `qa/auction-sold-ja-sideways-667.jpg` and `qa/auction-dry-en-390.jpg`. The pictures were taken again after the next section's changes.

## Under the Hammer: fun things, a simpler lot and Over the line

final result: passed

The host asked for the game to be about guessing the prices of fun things, for a better experience, and for "maybe a more 'over grænsen' version". While that was built the host added: keep the game simple, who has to guess at the top, "no ringing a bell or anything", the same simplicity as the other games like Jeopardy, since a good experience is what it is all about.

A lot is one screen with one thing to do:
- Whose guess it is stands first on the card, in large letters with the name in blue: "Anna, what did it sell for?". Under it are the lot, the bids so far, what is at stake and the amount.
- When every bid is in the line says so, and the gold button brings the hammer down at once. The "Going once… going twice…" second between the last guess and the price is gone, and so is the chime over the gavel's knock.
- Lots with a catch are extras: the setup page starts with all three off, and the rules beside it do not speak of them. The basic game is guess, hammer, next lot.

Fun things:
- Pop culture is a fourth collection: the chicken nugget shaped like a game character, the first tweet, Wilson the volleyball, a sealed first iPhone, twelve lots.
- Every ready-made lot has a small picture (a guitar for the guitar, a fish for the tuna) in a gold tile before the line that says whose guess it is, and faintly behind the card.
- Every ready-made lot has a story of one or two short sentences, read out with the price on a pale blue line under it: who bought it, what it cost new, what happened next.

Over the line ("Over grænsen", "Grenzwertig", "Osé", "きわどい品"):
- A fifth collection of twelve cheeky lots: toilets, underwear and worse, about famous people and artworks, never about the friends at the table. Cheeky, never explicit or cruel.
- It is off unless the host adds it, as a coral row of its own under the four tiles, and the hint under the tiles says when it is in. A host may sell that collection alone.

The bid on a phone:
- A screen worked by a finger has the game's own keys instead of the phone's keyboard: two rows of five digits, and under them the key that takes a digit back, "000" and "Bid". A key of six zeros was built and dropped as one key too many.
- On an upright phone the field, the line under it and the keys are docked at the foot of the screen, so the lot is read above them and bid on without scrolling. On a phone lying sideways the lot has the left of the card and the keys the right.
- Under the field one line says the amount in words, or what money the bids are in while nothing is typed, with "No bid" at its end. A laptop types in the field and has "000" and "Bid" beside it.

What the checks found:
- On a 320 × 568 phone the docked keys hid the lot's text, and sideways "Bid" was below the screen. Who guesses moved to the top of the card, the card moves up to the top of the screen when a lot comes up where the keys would hide it, and sideways the keys start at the top of the card.
- On the shortest phones (up to 700 px high) a long lot under a name of twenty letters still had its last lines behind the keys. There the lot's number and its collection share one row and the lot is written a little smaller.
- The page went blank when the last bid was in: the code that moves the card looked for the keys after they had gone. It asks first.
- Two lots would have had the same price, by which a lot is known; one was left out.
- The stories were checked against what could be looked up, and nine were corrected or made more careful ("reportedly", "the auction house says"); candidate lots whose prices could not be settled were left out. The checking read search results, not every source page itself.

Checks. A script walked a sale from the setup page to the results in five languages at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 820 × 1180, 1280 × 720, 1440 × 900 and sideways at 667 × 375 and 568 × 320, with twelve friends (long names among them), the bold collection added, a lot of the host's own that opens on a word of 48 letters, and bids of thirteen digits typed on the game's keys a key at a time: 540 states. It measured every text and button in each state, and on a phone that "Bid", the lot's text and the line that says whose guess it is are on screen together. After the fixes above it found nothing out of its box or off the screen, no texts lying over each other, every key a finger's size, no page scrolling sideways and no errors; 375 × 667 was walked as well. Walked by themselves: Over the line alone in Danish, a dry night between two friends with motion reduced, a laptop in German and a tablet in French. The unit tests (210), the build and the build tests (5) pass.

Left as it is:
- On the smallest phone the bids so far may lie partly behind the keys when the names are long; the lot and whose guess it is are in sight, and the page scrolls.
- A lot with a catch on a short phone has its catch above the lot, so the lot's text may need a scroll there.
- The stories rest on what could be looked up when they were written; a price or a story that changes later is not followed.

Evidence: `qa/auction-pad-en-390.jpg`, `qa/auction-ready-en-390.jpg`, `qa/auction-sold-en-390.jpg`, `qa/auction-line-da-390.jpg`, `qa/auction-setup-da-390.jpg`, `qa/auction-setup-en-1440.jpg`, `qa/auction-bids-en-1440.jpg`, `qa/auction-sold-en-1440.jpg`, `qa/auction-bids-de-320.jpg`, `qa/auction-bids-ja-sideways-667.jpg` and the other `qa/auction-*.jpg` pictures listed in the section above.

## Lamplight behind the trivia games

final result: passed

The host found the background of the Jeopardy game boring and all too blue, and asked for movement in the back or a nicer background, with the players' experience in mind. Behind the board there was a wash of pale blue with card outlines so faint they could hardly be seen, so the screen was blue tiles on blue-tinted ivory and nothing moved that anyone noticed.

Now a trivia game is played under the lamp of the library's picture:
- The ground is warm, and light falls from above the screen: a glow that breathes and a fan of rays that sways as slowly as a lamp on its cord.
- Pools of gold, coral and a little blue drift behind it all.
- Ivory cards with the board's suits float at the screen's edges, with a few loose suits and a glint now and then.
- The tiles stay French blue. On a warm page they stand out, where before they sank into a blue wash.

The room follows the game:
- The Final round turns it gold, and so do the results.
- A right answer makes the lamp flare for a moment. A wrong answer, a reload and an undo bring no flare.
- The scene comes up as one when a game starts.

The quiz and the connection game have the same scene, since they share the play page. The other pages keep the quiet scenery they had.

For the players: nothing moves under a line somebody reads. A clue, the score cards and the tiles are solid, and the pieces keep to the screen's edges; on a phone or an upright tablet, which has no edges to spare, the cards and suits at mid-height are left out. The text that stands on the page itself (the title, "7 of 26 played", the links) keeps a contrast of at least 5.6 to 1 on the strongest gold. Everything moves by transform or opacity alone, so an idle board asked for no layout in five seconds. With reduced motion the scene stands still and there is no flare.

What the checks found. A flare in the scoring player's own colour was tried first: teal over the yellow light came out a muddy green, so the flare is gold for everyone. The blue pool lay over the lamp and turned grey there; it now lies low on the left. The first flare rose from the foot of the screen, where the board hid it; it now comes from the lamp. On an upright tablet the cards at mid-height peeked out from behind the tiles as smudges, so they wait for 900 px.

Checks. The board, a clue, an answer, the hidden bet, the Final round with its answer, and the results, with three and nine players, and the quiz and the connection game at their start, on a question and on an answer: 17 states at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 1280 × 720, 1440 × 900, 1920 × 1080, 2560 × 1440 and sideways at 667 × 375 and 568 × 320. In all 170 there was no sideways scroll and no error, and no point on the screen was answered by the scenery. The unit tests, the build and the build tests pass.

Left as it is:
- On a laptop a full board covers most of the screen, so the scene shows above the board, in the gaps between the tiles and at the edges; a wide monitor shows all of it.
- The screenshots of the trivia games from earlier passes show the former background and are otherwise current.

Evidence: `qa/lamplight-before-en-1440.jpg`, `qa/lamplight-board-en-1440.jpg`, `qa/lamplight-board-en-1920.jpg`, `qa/lamplight-clue-en-1920.jpg`, `qa/lamplight-board-en-390.jpg`, `qa/lamplight-clue-en-390.jpg`, `qa/lamplight-board-en-sideways-667.jpg`, `qa/lamplight-final-en-1440.jpg`, `qa/lamplight-results-en-390.jpg`, `qa/lamplight-flare-en-1440.jpg`, `qa/lamplight-quiz-en-1440.jpg` and `qa/lamplight-still-en-1440.jpg` (reduced motion).

## Feedback, and an admin panel with the site's numbers

final result: passed in the browser with a stand-in for the database, and the database's own rules passed on a local Postgres. The migration is applied to the project, and there the same rules passed again: real requests with the publishable key counted a visit and a page and stored a message, a one-letter message was refused, and without an admin's sign-in the numbers, the events and the inbox were all refused. Then the form itself in a real browser with counting on: the visit, the page and the message arrived with the page, language, window and browser they came from, and the thank-you came up. The test rows were deleted afterwards. Still to see with one's own eyes: the panel filled by a real signed-in admin on the live site. Under the Hammer came in from `main` while this waited: it is counted like the other games (a second migration, applied, and a real event for it arrived with the game's name) and has its row in the panel.

The host asked for a place where people can give feedback and report bugs, nicely made and tucked away behind an icon, and for an admin panel with an overview of the people who visit, to improve the site from. PostHog was named as an idea and the choice left to us.

Feedback:
- Where there is a mouse and the window is wide, a small round speech bubble sits in the corner of the library and says "Feedback" under the mouse.
- On a phone or a tablet the first bubble lay on a game's "Create game", so there the way in is one quiet line at the end of the list. The account panel ends on the same line.
- The form is a panel like the account's: Bug, Idea or Other on a switch (the question and its hint follow), the message, and an email address for whoever wants an answer. One line says what is sent along so a bug can be found.
- A sent message ends on a green tick and a thank-you, with "Send another". A message half written is kept when the form is closed.
- A flood, a missing connection and an address that cannot be one each say so in the form.

Counting: anonymous by design, in the project's own database. No cookie, nothing stored on the device, no account, and the day's number for a visitor cannot be traced to anyone or joined to the next day's. Programs, development builds, browsers that ask not to be tracked and the host's own device are left out.

The admin panel, for an account made an admin by a one-time link:
- Overview: four numbers with their change against the days before, visits per day as one line (read with the mouse or the arrow keys, or as a table), how far visits get, each game's numbers, where visits come from, devices, languages, countries, how games were written and why the AI refused, what else happened, and errors in visitors' browsers. For 7, 30 or 90 days.
- Feedback: the inbox, Open and Done, with what was written, where it came from, a button that writes back, "Mark as done" and Delete.
- One blue on ivory throughout; green and red only on a change, always with an arrow and a sign.

What the checks found. The floating bubble covered half of "Create game" on a phone at whatever row was at the foot of the screen: it is a line at the end of the list there. The games' table cut "Geöffnet", "Gestartet" and "Beendet" in two on a German phone: under 470 px each game is its name with its numbers under it. The days' table wrote "Besuche" on three lines and "訪問" one character a line: it keeps its width and scrolls in its box with the day held in place. "How far visits get" stood beside the much longer games table with half its card empty: the cards are paired by length. The panel for an account that is no admin was a full sheet with one line in it: it is as small as its line. A long German word in a visitor's message was cut without a hyphen: a message carries the language its sender had the site in. The page was counted twice while developing: the same page twice in a row is one view.

Checks. In the browser, with the database's answers supplied by the test: the library, the form, the sent state, the profile, the overview, the days' table, the inbox open and done, and the refused panel, in all five languages at 320 × 568, 360 × 640, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900, 1920 × 1080 and sideways at 568 × 320 and 844 × 390: 495 screens with no sideways scroll, nothing outside its panel, no error and, on touch screens, nothing a finger presses under 44 px. Thirty-five interaction checks pass: the form's refusals and its keyboard, focus going back to the bubble, the event sent after a message, `?admin` signed out, a good and a wrong invite code, the code leaving the address, the chart on the arrow keys, another period, and marking, deleting and reopening messages. On a local Postgres with a Supabase project's roles: a visitor can add events and a message and read nothing; what does not fit is dropped without an error; the limits hold (300 events a visitor a day, five messages an hour); an account that is no admin gets no numbers and no messages; an invite works once and a used, late or wrong one never; an admin can mark and delete but not rewrite a message; a new day deletes the old secret; deleting an account takes its admin row along. The unit tests (16 new), the build and the build tests pass.

Left as it is:
- Under a mouse the bubble's name comes out over the end of the row behind it for as long as the mouse is there.
- A very long email address in the inbox ends in an ellipsis on its button; the button still writes to the whole address.
- The chart's blue is the site's own (`#2039bd`), a touch darker than a chart palette would pick; it is one line, so nothing has to be told apart.
- Countries come from a header the database's host adds to a request; if it does not arrive, the card says "Nothing yet".

Evidence: `qa/feedback-bubble-en-1440.jpg`, `qa/feedback-foot-en-390.jpg`, `qa/feedback-foot-de-320.jpg`, `qa/feedback-form-en-1440.jpg`, `qa/feedback-form-fr-390.jpg`, `qa/feedback-form-ja-sideways-667.jpg`, `qa/feedback-sent-en-390.jpg`, `qa/admin-profile-en-1440.jpg`, `qa/admin-overview-en-1440.jpg`, `qa/admin-chart-en-1440.jpg`, `qa/admin-cards-en-1440.jpg`, `qa/admin-more-en-1440.jpg`, `qa/admin-empty-en-1440.jpg`, `qa/admin-denied-en-1440.jpg`, `qa/admin-inbox-en-1440.jpg`, `qa/admin-inbox-en-390.jpg`, `qa/admin-overview-en-390.jpg`, `qa/admin-overview-da-768.jpg`, `qa/admin-games-de-320.jpg`, `qa/admin-table-ja-390.jpg` and `qa/admin-still-en-1440.jpg` (reduced motion). The numbers and messages in them are made up for the test.

## Being found: addresses, search engines and link previews

final result: passed in the browser on the dev server and on the built site, and the built pages pass a search-engine audit. Nothing on a screen moved. Still to see on the live site once this is merged: that the host serves each page's own file at its address, and how the pages look in a search result and a link preview. Outside the repository and still to do: the site added to Google Search Console and Bing Webmaster Tools with its sitemap.

The host asked for SEO on the site. Before this the whole site was one address that served an empty page for JavaScript to fill in: one title ("One More — Pick tonight’s game"), no description of any game, nothing for a link preview, no sitemap and no robots file (the live site answered 404 for it), and two names for the same site with nothing to say which is the site.

What changed:
- Every game and both groups have an address of their own, in every language: "/jeopardy", "/da/jeopardy", "/drinking-games", "/ja/drinking-games". Sixty in all. The address follows the page on screen and the page follows the address the site is opened on.
- Each address is a file of its own with its own title and description, its address on onemoreround.site as the one that counts, the same page in the other languages, a picture and words for a link preview, and the game's facts for a search engine. Under them is the page in plain words and links for a reader that runs no JavaScript.
- A sitemap with all sixty addresses and a robots file.
- A picture for link previews: the logo beside the game-night scene, no words, so it suits every language.
- In the library a game's "Create game", a group's label and the logo are links, so a search engine can follow them and a visitor can open one in a new tab. They look and work as they did.
- An address in a language's folder opens in that language when none was picked before.
- The tab's title on the library and on a game's first page is the title a search result shows.

What the checks found. A visit that opened on a game's address first got an entry for the library put under it in the history, so Back stayed on the site: a visitor from a search result expects Back to return to the results, and search engines count the opposite against a site, so a landing page is one history entry and Back leaves. The library's picture was counted as shown two seconds after the page, at the end of its welcome, because a browser does not count a picture that starts invisible: its welcome starts at 1 % instead, which no eye can tell from nothing, and it is counted with the first paint (0.2 s instead of 2.2 s on a fast connection). The picture was also only asked for once the app had started: the library's pages ask for it at once. The plain-words page stood against the screen's edge: it has a margin. A row's link lost the space bar that its button had: the space bar presses it. A group's label was too small a thing for a finger: its tap area is 48 px high on a touch screen, and the label looks as before.

Checks. 62 checks of addresses and history in a browser, with motion and with reduced motion, on the dev server and on the built site: a row to its game and back, Forward, reload, the docked back button and the logo; landing on a game (no entry added, Back leaves the site, the library takes the same entry, a game started from there adds one); a Danish address is Danish and stays so; a picked language wins over an address and puts it right; picking a language moves to the page's address in that language; the two groups by address, by the header's switch and by their labels; an unknown address, capital letters and a trailing slash are put right; a shared game's code and a link's own additions are kept; Ctrl and a click opens a new tab. 26 more on a phone-sized touch screen: a quiz from the library through Surprise me and the players page to the table as one history entry, reload, Back to the library with the game waiting, Resume, the game's own way out, the space bar and Enter on the links. Before and after, measured: the "Create game" link, the group labels, the logo and the page's size at 1440, 1024, 768, 390 and 320 px wide and sideways at 667, in English, German and Japanese: nothing moved. Lighthouse 12 on the built site, phone emulation: the library, "/never-have-i-ever" and "/da/drinking-games" each score 100 for SEO, 100 for accessibility and 100 for best practices; every check passes (crawlable, title, description, link text, links that can be followed, robots file, languages, canonical address). The unit tests (12 new: addresses both ways in five languages, each title's and description's length and that no two pages share one, what each of the sixty pages holds, the sitemap and the robots file), the build and the build tests (the sixty built files) pass.

Left as it is:
- The pages are not rendered on the server. A search engine that runs JavaScript sees the real page; one that does not gets the plain words and links.
- On a slow phone connection the library's speed score is in the seventies of a hundred: the app is one file of about 300 KB and the picture about 360 KB. Splitting the app or redrawing the picture is a job of its own.
- The vercel.app name still serves the site and is not redirected: saved games and drafts live in the browser per name. Every page names onemoreround.site as the one that counts.
- The language button reads "EN" and is named "Language: English" for a screen reader, which one audit notes; it was so before.
- "Jeopardy" now stands in page titles and addresses, as it did on the screens.

Evidence: `qa/seo-library-en-1440.jpg`, `qa/seo-group-da-1440.jpg` ("/da/drinking-games"), `qa/seo-game-de-390.jpg` ("/de/jeopardy" opened directly), `qa/seo-plain-en-1440.jpg` and `qa/seo-plain-ja-390.jpg` (JavaScript off), and the link-preview picture itself, `public/brand/one-more-share.jpg`.

## A Naughty vibe for the card games

final result: passed in the browser, with the AI's answers refused by the test so that the ready-made prompts play, and read in what the AI itself writes: seventeen decks and four games of Truth or Dare in five languages, none refused.

The host asked for a dirty category, as sexual as the AI allows. Truth or Dare, Most Likely To and Never Have I Ever have a fourth vibe, Naughty, with its own brief for the AI, its own ready-made prompts in all five languages and a line under the switch that says adults only and that any card can be passed. The trivia games do not have it.

What the checks found. Four words did not fit beside each other on a phone, so the switch stands two by two where it has 455 px or less. In Japanese "はちゃめちゃ" broke onto a second line at 430 px, so the switch may be 470 px wide. The AI's first decks repeated the brief's own cautions ("consensual", "boundaries"), were shy of threesomes and numbers, and one Danish deck took more than its 30 seconds: the brief now keeps its limits out of the text and says what the last four cards are, and a deck has 55 seconds. A deck asked for on "High school memories" kept to grown-up life.

Checks. The two setup pages in all five languages at 320 × 568, 360 × 640, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 and sideways at 667 × 375: every word on one line, the thumb on the picked choice, no sideways scroll, 44 px for a finger, and no Naughty in Quickfire Quiz. Played in English, Danish and Japanese with the AI refusing: a truth and both decks came from the naughty prompts, and a reload kept the vibe.

Evidence: `qa/naughty-setup-en-1440.png`, `qa/naughty-setup-de-320.png`.

## New Year's Eve: Quiz of the Year and Light the Fuse

final result: passed in the browser and in the unit tests, with the quiz also written, checked and rewritten by the real AI. The database change for both games is applied to the project, with the host's yes.

The host asked for the Christmas special to become a New Year's Eve special with two games: a quiz about 2026 that leans towards the country the players are from, and a drinking game without quizzes or dares, easy and "mostly drinking". Both stand first in their group with a "New Year's special" badge in their season (see "The New Year's games from the first of December, and a pop-up for the quiz" for the days).

What the checks found. Seven of the 147 ready-made questions were wrong or unsure when a separate reader looked each one up again; all are put right. On a 320 px phone the month's leaf and the points left the question's number a letter a line, so the smallest phones leave the points out: every question is worth the same. The story under the answer pushed the players' ticks below a laptop's screen, so it stands beside the answer where there is room. In a quiz for Japan one question asked which country Japan's own prime minister leads, so that one is never dealt there. In about one Japanese quiz in twenty a world question took a home question's answer first, which left four from home, not five: home questions are dealt first. During the countdown "Skip" lay on the lit window of the town's clock tower and has a dark ground now. The drinking note spoke of cards in a game that has none.

Checks. The quiz from its address to the last question at 390 × 844 in Danish, 1440 × 900 in English, 320 × 568 in German and sideways at 844 × 390 in French, and a question with its answer in Japanese and with reduced motion: no error, no sideways scroll. "Somewhere else" empty (the button is off and says why), filled in, and dealt from our own questions (it says it is about the world). With the real AI in Danish with two notes about the group: written, checked, June about the group, June rewritten as sport. Eight more AI quizzes for Denmark, Germany, France, Japan, Norway and the world were read, and the second reading found all twelve wrong answers and all three broken stories planted in three more. Light the Fuse in all five languages, with three to six friends, long names, 320 px, sideways at 740 × 360, a dry night, reduced motion, the countdown and the end. The answer screens of Jeopardy, the Quickfire Quiz and Guess the Connection were measured before and after at five sizes: nothing moved, but for a connection question on a 390 px phone, which scrolls 35 px further so its button clears the screen's edge.

Left as it is:
- The Japanese spelling of a few foreign names could not be confirmed in a Japanese source (Shana Mendes, Moyin Odeniran, Moe Mahir, Viktor Hald Thorup, Cherie DeVaux, Claire Tabouret).
- The translations were written by AI, as in the rest of the app, and have not been read by a native speaker.
- The news of the last days of December is not in the facts, which were gathered before Christmas.

Evidence: `qa/new-year-library-en-1440.jpg`, `qa/new-year-library-da-390.jpg`, `qa/year-setup-en-1440.jpg`, `qa/year-setup-da-390.jpg`, `qa/year-setup-de-320.jpg`, `qa/year-players-en-1440.jpg`, `qa/year-question-en-1440.jpg`, `qa/year-question-da-390.jpg`, `qa/year-question-de-320.jpg`, `qa/year-answer-en-1440.jpg`, `qa/year-answer-da-390.jpg`, `qa/year-answer-de-320.jpg`, `qa/fuse-setup-en-1440.jpg`, `qa/fuse-setup-da-390.jpg`, `qa/fuse-sky-en-1440.jpg`, `qa/fuse-sky-da-390.jpg`.

## Quiz of the Year: questions with steps, after the Jeopardy board

final result: passed in the unit tests and against real output of the AI in five languages; the screens are as they were.

The host asked for the questions of the New Year's quiz to be made better, "maybe take something from the Jeopardy logic". Nothing on screen changed: this is about what is asked.

What reading the quizzes found. Five real quizzes and the 147 ready-made questions were read against the rules the Jeopardy brief has. Every question of a quiz was about as hard as the next: the brief gave one range for the whole quiz. Wrong choices were often jokes that left one serious choice, and some questions told the whole story and asked for the one part anybody could supply. A quiz for Denmark had six sport questions of twelve. A hard quiz, read for the first time, was hard by being dull: it asked for the square, the runner-up and the count.

What changed. Every month's question has a step, 1 to 3: four gifts, five that take a moment, three the table argues about, January a gift and never two of the hardest running. The brief says how many players in a hundred should pick the right choice at each step, per difficulty, and what each step is in words; the year is planned before it is written or dealt, so a month's fact or ready-made question is as well known as its step asks for, no subject has more than its share and the same subject seldom comes two months running. The brief has the Jeopardy rules in the quiz's own words (one way in is enough; the first famous name that comes to mind is an easy answer; an answer nobody has heard of is a blank; harder is never a smaller detail), and wrong choices have to be real candidates. A quarter writes four questions and not six. Seventeen ready-made questions were rewritten in all five languages, three had their level put right, one dull fact was taken out and one marked as less well known.

Checks.
- Unit tests: the steps of a plan, the mix of levels and subjects over 300 ready-made quizzes, the plan's rules, and what the AI is sent (a step with every question, the numbers in the brief, better-known facts at the lower steps, five months planned from home).
- Real output: seventeen quizzes while the brief was worked on, the last ten with the brief as it is (Medium in English for the United Kingdom, Danish, French and English for Norway; Hard in German and in English for the world; Easy in French and Japanese). All ten came back whole, in 26 to 37 seconds, 48 with a country that is looked up. The second reading read all sixty questions of five of them and changed one, rightly: a wrong choice that the month's fact made half right.
- Before the quarters were cut to four questions, the longer brief took 39 to 55 seconds and one quiz of four ran out of time.
- The builder with the real AI in the browser, and a ready-made quiz from its address to the results, as before the change.

Left as it is:
- Now and then a question still asks for a number or a small detail where its fact has little else, and a hard quiz may ask for a name few kept.
- The look-up for a country the facts do not cover was slow on the day of the check: with five searches it was not back in time in five tries of five, with the old brief too. It has three searches now, which was back in 42 seconds in the one try; when it is late the quiz is about the world and says so, as before.
- Every question was still worth the same when this was written. The host then asked for harder questions to be worth more: see the next section.
- The second reading's brief was not changed, so its planted-error check was not run again.

## Quiz of the Year: harder questions are worth more

final result: passed in the unit tests and in the browser at seven sizes in five languages, and once from a quiz written by the real AI.

The host said yes to harder questions being worth more points, as on a Jeopardy board. A question is worth 100, 200 or 300 points by its step, so a quiz has four questions of 100, five of 200 and three of 300, 2,300 in all. The game keeps its plan of steps, so a reload, a saved copy and a shared link all give the same points, and a question that is corrected or written again is worth what its month was.

What the screens show. The gold token over a question and the line over the ticks say what the question is worth, as they said 100 before. In the builder every month has its worth under its name, with one line that says why. The rules on the players page and on the game's first screen say that the harder the question, the more it is worth. On a 320 px phone the token used to be hidden, because every question was worth the same; it is shown now, and the question's number gives it its room there.

Checks.
- Unit tests: the points of every step, a whole game played with Undo, the plan a dealt quiz keeps, saved and shared copies, a rewrite told its month's step, the rules text in five languages, and a quiz without steps or with broken ones (100 a question, as before).
- In the browser: the builder, the players page, the first screen, all twelve questions and the results at 1440 × 900 (English), 1280 × 650 (French), 768 × 1024 and 320 × 568 (German), 390 × 844 (Danish), 360 × 740 (Japanese) and sideways at 844 × 390 (French). Every question showed the worth the builder had said, the twelve months were four, five and three, a player who got everything ended on 2,300, nothing ran out of its box and nothing scrolled sideways.
- A draft with its steps taken out, and with broken ones, at 390 × 844: no worth under the months, the rules say 100 points each, and all twelve questions showed and gave 100.
- One quiz written by the real AI for Denmark, in 42 seconds: it came with its steps, a 300-point month written again kept its 300 and was told its step, and three questions gave 100, 200 and 300.
- An earlier test of mine turned out to depend on chance (about one run in twelve failed): it compared how well known the facts of one sport quiz were. It now counts twenty quizzes with fixed dice.

Left as it is:
- The host cannot change what a month is worth. A question the host makes easier by hand keeps its points.
- A question about the group is worth what its month is worth, which may be 300 for something the whole table knows.
- The Quickfire Quiz still gives 100 points a question.

Evidence: `qa/year-worth-builder-en-1440.jpg`, `qa/year-worth-builder-de-320.jpg`, `qa/year-worth-question-en-1440.jpg`, `qa/year-worth-question-de-320.jpg`, `qa/year-worth-answer-da-390.jpg`; `qa/year-players-en-1440.jpg` and `qa/year-question-de-320.jpg` were taken again.

## New Year's Eve: three specials, and no Christmas special

final result: passed in the unit tests, the build and the browser. Countdown to Midnight was compared element by element with how it was before, and nothing in it changed.

Two things happened to this branch on its way to a pull request. The host had Countdown to Midnight made for the same night, and it went live first. And with the New Year's games on their way the host said "lets delete the christms one", so the Advent Calendar was taken out of the site.

The three New Year's games together. Countdown to Midnight had a season of its own and its own badge colours; Quiz of the Year and Light the Fuse had another. There is one rule now (`src/seasons.mjs`) and one badge, the yellow one with the champagne glass that Countdown to Midnight had on the live site:
- All three come on the 26th of December, the day after Christmas Day, which was Countdown to Midnight's day. (Since then they come on the first of December: see "The New Year's games from the first of December, and a pop-up for the quiz".)
- Countdown to Midnight and Light the Fuse, the two drinking games, leave after New Year's Day. They stand first among the drinking games, side by side.
- Quiz of the Year stays until the sixth of January and stands first among the trivia games. It is about 2026 and does not come back next winter; the two drinking games do.

The Advent Calendar is gone: its screens, rules and sounds, its doors in five languages, its snow, its pictures in `qa/` and its page for search engines. The site has seventy-five addresses, where it had eighty.
- "/advent-calendar" names nothing any more. It is served as not found and shows the library, as any mistyped address does.
- A calendar that was in progress on a device is not opened. The library opens, with nothing to resume.
- Before the 26th of December the library has no special at all. (Changed since: see the next section.)
- Its name and its gift picture are kept for one place: the admin panel, which still lists the numbers the game had, for as long as the days looked at have any. Nothing counts it any more. The database is left as it is.

Countdown to Midnight was built on the calendar's words and styles: "Reveal answer", "Right", "Wrong", "Pass", "Undo", who drinks, and the look of the answer, the recap strip and the friends' row. They are the game's own now, under its own names, in all five languages.

Checks.
- Countdown to Midnight, before and after, on built copies of both: the same seeded game from the game's first page through all twelve cards to the results, at 1440 × 900 in English, 390 × 844 in Danish, sideways at 844 × 390 in German, 320 × 568 in Japanese and 768 × 1024 in French. Every element's box and every computed style were compared in each of seventeen states: 15,790 elements, none different, no errors.
- The built site by date: no special on the 15th of November, the 24th and the 25th of December; all three with three badges from the 26th of December to New Year's Day; Quiz of the Year alone from the second to the sixth of January; none on the seventh; on the 31st of December 2027 the two drinking games and no quiz.
- "/advent-calendar" and "/da/advent-calendar" opened the library in English and in Danish. A device with a calendar in progress opened the library with nothing to resume. No errors.
- The drinking games' list with both badges at 320 px in German, 360 px in French and 390 px in Japanese: no badge cut off and no sideways scroll.
- Every text a screen asks for exists in all five languages, and each language has the same 1,040 texts.
- The unit tests (325), the build and the build tests (7) pass.

Left as it is:
- There are two New Year's drinking games in the library at once, each made at the host's asking.
- The database's list of games still has `advent`, so the numbers it holds stay valid. Taking it out would be a database change of its own.
- The live library has no seasonal game between this going live and the 26th of December. (Put right in the next section.)

Evidence: `qa/new-year-library-en-1440.jpg` and `qa/new-year-library-da-390.jpg` (taken again, with the three games), `qa/new-year-drinking-en-1440.jpg`, `qa/midnight-setup-en-1440.jpg`, `qa/midnight-setup-da-390.jpg`, `qa/midnight-card-en-1440.jpg` and `qa/midnight-card-da-390.jpg`.

## The New Year's games from the first of December, and a pop-up for the quiz

final result: passed in the unit tests, the build and the browser.

On Christmas Day the host opened the live site and did not find the New Year's games: they were set to come the day after. The host asked for them to be in the list ("Men det skal jo komme op her") and for a little pop-up, "have you tried our New Year's quiz", since people would otherwise not know it is there.

The season. The three New Year's games are in the library from the first of December. Countdown to Midnight and Light the Fuse still leave after New Year's Day and Quiz of the Year after the sixth of January.

The pop-up. A small cream card with the "New Year's special" badge, "Have you tried our New Year's quiz?", the quiz's line and "Try the quiz" (its place and its buttons have changed since: see "The quiz's pop-up in the middle of the screen"):
- On a wide window it stands on the picture, at the foot of its column. It covers no game and not the feedback bubble.
- On a phone it lies along the foot of the screen, the question beside its button; on the smallest phones the button is under the question.
- It rises in once the library has arrived, and does not move with reduced motion.
- The whole card opens the quiz, and × closes it. After either, or after the quiz was opened from its row, that device does not get it again.
- It shows in the library only, and only while the quiz is listed.

Checks.
- The pop-up at twelve sizes in five languages, from 320 × 568 to 1440 × 900 and sideways at 844 × 390 and 568 × 320: nothing out of its card or cut off, every button a finger's size on touch screens, no sideways scroll, never there before the library had arrived. On wide windows it lay on no "Create game" and not on the feedback bubble.
- Sixteen things it has to do, by clicking and tapping: it comes; a click on the card opens the quiz; it stays away after that, after a reload and in another language; × closes it for good; opening the quiz from its row retires it; it is not on a game's page and comes again after another game; taps in its first moment do nothing; Enter on its button opens the quiz; it does not move with reduced motion; broken saved data does not break it.
- The built site by date: nothing on the 30th of November; the three games, their badges and the pop-up from the first of December to New Year's Day; the quiz and the pop-up to the sixth of January; nothing on the seventh or in July; on the 31st of December 2027 the two drinking games and no pop-up.
- The unit tests (326), the build and the build tests (7) pass.

Left as it is:
- On a phone the pop-up lies on a row of the list until it is closed or followed. A floating feedback bubble was taken off touch screens for that reason; this one goes away at the first tap on it and does not come back. (Put right in the next section.)
- Nothing counts how often it is shown or followed. That would need a database change.
- A winter without a quiz of its own has no pop-up.

Evidence: the pictures of the pop-up were taken again for the next section.

## The quiz's pop-up in the middle of the screen

final result: passed in the unit tests, the build and the browser.

The host sent a picture of the pop-up lying on the faces in the library's picture and asked for a better place, more subtle and not in the way, "maybe just in the middle of the screen, where you then have to press X or Continue".

What changed.
- The card stands in the middle of the screen at every size, over a page that is lightly dimmed. It is at most 384 px wide, about 235 px high, and covers neither the picture nor the list once it is answered.
- "Not now" stands beside "Try the quiz"; on the smallest phones the two stand one under the other. The X, a tap beside the card and Escape do the same as "Not now", and a device that answered does not get it again.
- Only "Try the quiz" opens the quiz. The whole card used to, so a tap that missed the X opened it.
- It waits until the visitor has not tapped, typed or scrolled for a moment, and does not come up over another panel or the open language menu.

Checks.
- Thirteen sizes in five languages, from 320 × 568 to 1920 × 1080 and sideways at 844 × 390, 667 × 375 and 568 × 320: in the middle, nothing cut off or out of the card, nothing under the X, every button a finger's size on touch screens, no scrolling inside the card and no sideways scroll.
- Twenty things it has to do, by clicking, tapping and typing: each way of closing it, and that it stays away after a reload; a tap on the card does nothing; the link by mouse, Enter and the space bar; taps in its first moment do nothing; it holds off during a scroll and comes after it; not over the language menu, the account panel or the feedback form; the quiz's own row retires it; not on a game's page, and there again after another game; not when a shared game waits; broken saved data; a device that closed the old one; no movement with reduced motion.
- The unit tests (330), the build and the build tests (7) pass.

Evidence: `qa/promo-en-1440.jpg`, `qa/promo-fr-800.jpg`, `qa/promo-da-390.jpg`, `qa/promo-de-320.jpg` and `qa/promo-ja-sideways-667.jpg`.

## Setting up the three New Year's games

The illustrated header keeps the whole group beside the title, even when the introduction wraps onto a third line below it. The quiz starts with a memory from the group. The host can see the topics, place and difficulty together before making a draft. Long choices wrap in the editor. Each countdown start time now shows its card count, and each box of rockets shows its approximate playing time.

Checked in the browser at 320 and 390 px, on a tablet and at 1440 px, with a round of Light the Fuse in landscape. The quiz setup was checked in all five languages. The Danish library invitation opened the quiz. A round from the built-in collection gave two players 100 points each and advanced to February. A 24-card countdown advanced from 22.00 to 22.05. Lighting a rocket passed the turn to the next player. Live AI generation was not exercised.

The 333 unit tests, production build and 7 build tests passed.

Screenshots are in [the desktop quiz](qa/year-invitation-da-1440.jpg) and the phone views of [Quiz of the Year](qa/year-invitation-da-390.jpg), [Countdown to Midnight](qa/midnight-invitation-da-390.jpg) and [Light the Fuse](qa/fuse-invitation-da-390.jpg).

## Jeopardy from your own facts, and a colour for each category

The builder of Jeopardy and of the quiz opens with a switch between the two ways to build: "Pick topics" (a quiz: "Give a topic") is the builder as it was, and "Your own facts" is one box to paste into, with a bar under it that fills as the facts come to a whole game. A draft built from facts says how many of its questions stand on them. Under a clue of a board the row now has two buttons, "Rewrite question" and "Rewrite category", and a rewritten category can be brought back.

On the table, each Jeopardy category has a colour of its own: teal, the old French blue, violet, raspberry and coral, from cool to warm across the board. The open clue wears its category's colour as a band and a chip, the builder's columns have it under their names, and on a laptop the board lies on a pale tabletop. The lamplight behind it is as it was, with its cards and suits in the board's colours.

Checked in the browser at 320 and 390 px, a phone held sideways, a tablet, a 1280 × 650 laptop, 1440 and 1920 px: no page scrolled sideways, and the switch's two labels fit in all five languages at 320 px. With the real AI: a board from thirty facts in English (25 or 26 of 26 clues on the facts, 12 to 15 seconds) and from twelve in Danish, a quiz from facts in Danish and French, a category written anew in a board from facts and in a board from topics, the old category brought back, one clue rewritten from the facts, and the second reading of each. A game was resumed and five tiles played: a taken tile keeps its team's colour and animal, an empty place is as before. With reduced motion the tabletop is simply there.

The 367 unit tests, the production build and the 7 build tests passed.

Evidence: the builder in `qa/own-facts-topics-en-1440.jpg`, `qa/own-facts-box-en-1440.jpg`, `qa/own-facts-draft-en-1440.jpg`, `qa/own-facts-quiz-da-390.jpg`, `qa/own-facts-rewrite-en-390.jpg`, and at 320 px in `qa/own-facts-box-de-320.jpg`, `qa/own-facts-box-fr-320.jpg` and `qa/own-facts-box-ja-320.jpg`; the board in `qa/board-colours-en-1440.jpg`, `qa/board-colours-played-en-1440.jpg`, `qa/board-colours-en-390.jpg` and `qa/board-colours-en-sideways-844.jpg`, and an open clue in `qa/board-colours-clue-en-1440.jpg`, `qa/board-colours-clue-en-390.jpg` and `qa/board-colours-clue-en-sideways-844.jpg`.

## The box that takes any text

The host found "one fact per line" in the box too much to ask, so nothing about the form of the text is asked any more. The box is headed "Write or paste anything", its example is a few sentences as a friend would tell them, and the line under it says what to write about and that it needs no tidying. The bar fills as before; the line beside it says "A good start" and then "That is plenty for a whole game of your own" and names no number of facts. The box is as tall as what is in it. In the draft, the columns of a board keep their tiles level when one category's name takes a line more than its neighbours.

Checked in the browser at 320 and 390 px and at 1440 px, in all five languages at 320 px: no page scrolled sideways and the heading fits on two lines at most. With the real AI, on a phone: text typed in lower case with one long sentence in it became a draft of five named categories with 8 or 9 of 26 questions on it, in about half a minute. Read from the endpoint: seven things typed in one line with commas between them (a fact in every category, 13 seconds), a Danish paragraph without a full stop (17 of 26 clues, and all ten questions of a quiz), a Japanese sentence of five things (eight of ten questions), and the tidy lists of thirty, twelve and ten facts, which read as they did.

The 372 unit tests, the production build and the 7 build tests passed.

Evidence: `qa/own-facts-box-en-1440.jpg`, `qa/own-facts-free-text-en-390.jpg`, `qa/own-facts-built-en-390.jpg`, `qa/own-facts-quiz-da-390.jpg`, and at 320 px `qa/own-facts-box-de-320.jpg`, `qa/own-facts-box-fr-320.jpg` and `qa/own-facts-box-ja-320.jpg`. The earlier `qa/own-facts-topics-en-1440.jpg` and `qa/own-facts-rewrite-en-390.jpg` are as they were.

## One step back from a game, and plainer words

The host's mother played the games and sent her notes. The way back from a game is now one step: the link at the top of every game reads "← Back" and leads to the page the game was started from ("Who's playing?" for a trivia game, with its names; the builder or the game's own setup page for the others), and the browser's Back button does the same. The game stays on the table, and those pages carry a strip above their heading, "Game in progress" with the game's picture, title and progress and the button "Back to the game". The builder no longer says draft: "Create a new deck" or "Create a new game", a line above the two buttons that says what each does, and "Create a new game? It replaces the one you have now." with "Yes, replace it" and "No, keep it". The rules of The Impostor, Truth or Dare, Never Have I Ever, Most Likely To, the bingo card and Jeopardy are written for a table that has never played them. In Jeopardy a line beside Right and Wrong says, for every player's first turn, that only that player can win the points; the line under Difficulty says how the level and the points go together; and "Who's playing?" says that a team is entered as one player. Earlier pictures in this record that show "← All games" at the top of a game are as they were taken.

Checked in the browser by playing it: a Most Likely To deck at 1440 px and 390 px (back from the third card, back into the game on the same card, a new deck from the builder and the pop-up that guards the game in progress), a Jeopardy game in English at 1280 px, Danish at 390 px, German, French and Japanese at 320 px and English on a phone lying sideways (back to the players with the typed name, back into the game with its score, then the browser's Back three times: players, builder, library), and a step back and in again in The Impostor, Truth or Dare, Who knows me best? and Dragon's Teeth. No page scrolled sideways and no text ran out of its box; the rules of the five rewritten games were looked at in all five languages at 320 to 1440 px. On the sideways phone the line about whose points they are stands beside the buttons and adds no height.

With the real AI, five boards were read for their category names after the brief changed (English twice, Danish twice, German, French, Japanese): every name says what its clues are about, such as "History", "Authors", "Musikrekorder", "Madens oprindelse", "Essen: Herkunft", "Métiers du cinéma", and the final clue's category too ("Dansk historie", "Film Characters").

A three-player game with "Wrong answers lose points" on came back to its players page with the three names and the switch on, asked before starting over from there, and was still on the table after a reload. The 379 unit tests, the production build and the 7 build tests passed.

Evidence: `qa/step-back-game-en-1440.jpg`, `qa/step-back-game-da-390.jpg`, `qa/step-back-strip-en-1440.jpg`, `qa/step-back-strip-da-390.jpg`, `qa/step-back-players-en-1440.jpg`, `qa/step-back-players-da-390.jpg`, `qa/step-back-players-de-320.jpg`, `qa/plain-words-deck-en-1440.jpg`, `qa/plain-words-deck-da-390.jpg`, `qa/plain-words-replace-en-1440.jpg`, `qa/plain-words-replace-da-390.jpg`, `qa/plain-words-replace-de-320.jpg`, `qa/jeopardy-whose-points-en-1440.jpg`, `qa/jeopardy-whose-points-da-390.jpg`, `qa/jeopardy-whose-points-de-320.jpg`, `qa/impostor-rules-plain-en-1440.jpg` and `qa/impostor-rules-plain-da-390.jpg`.
