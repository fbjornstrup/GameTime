# 2027 Bingo Card

A card of 24 predictions for the year and a free middle, made by a group of friends in December or January and ticked through the year. The host asked for it on 27 December 2026, while bingo cards for the new year were going round on TikTok, so it leads the social games in season. Its address is `/bingo`: short enough to say in a video, where a link cannot be clicked.

**The card is not a game on the table.** The other games keep one session on the device, and starting a new one ends it (`src/table.mjs`). A card lasts a year, so it lives in the game's draft instead (`cards`, the latest first, 12 at most) and has no play page: `/bingo` shows the setup, or the card on top. A device that has a card finds the game in the library all year; everyone else sees it from 1 December to 31 January.

**What is on it.** The host's own predictions word for word, then the AI's, then ready-made ones for whatever is still empty (`makeCard`). "Surprise me" uses the ready-made ones alone and never waits for the AI. There are 36 in every language, the same ones in the same order, worded so that they need nobody's gender and so that "Someone" can stand where the name does.

**The AI's part** is `server/bingo.mjs`: one short request with little thought, counted as one call. It sends the names, the host's predictions and the notes, and the page says so. The brief keeps it kind: nothing about bodies, pregnancy, break-ups, illness, money or getting drunk.

**Sharing needs no account and stores nothing.** The whole card is in its own link after the `#` (`cardLink`), which browsers never send to a server. What arrives is checked like anything a stranger could have made up: its size, also once unpacked, and every field (`validCard`). The ticks travel with the card and are added to the ones a device has; none are taken away. That is also the way to keep them: Safari may clear a site's saved data after a week without a visit. A changed square makes it another card for a friend who has the old one. Links carry `?ref=card`, so the numbers show how many visitors a shared card brings.

**The picture** is drawn in the browser (1080 × 1350) and shown before it is saved, because the browser inside TikTok and Instagram often refuses a download; there the picture can be held down.

**Next year:** `bingoYear` in `src/bingo.mjs` is the one number to change. The name and the search texts say the year in all five languages, and `tests/bingo.test.mjs` fails until they are changed with it. Until then the game is not listed: its season (`src/seasons.mjs`) is the December before that year and its January.

The host's mother was not sure she understood the card. The three lines on its first page now begin with what the card is (a bingo card for the whole year, every square a prediction), then what the group writes and what the AI adds, then that squares are ticked through the year as they come true.

The first-timers read the first page after that, at the host's request. The line over the two buttons names them, since nobody could tell what "Surprise me" did differently: "“Create card”: the AI writes 24 squares. “Surprise me”: ready-made ones, at once." (`bingo.left`, with the buttons' own names put in). "A friend sent you this card" stands under the count of squares, not between the card's name and the card. The line about ticks says what is true: each phone keeps its own ticks, and sending the card again passes yours on. The English button for the picture reads "Save as picture".
