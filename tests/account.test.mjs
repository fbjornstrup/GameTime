import assert from "node:assert/strict";
import test from "node:test";
import { briefStamp, matchesSaved, accountProblem, draftFromSaved, draftFromShared, gameStamp, goneGame, mailLinkIn, passwordReset, passwordRules,
  savableFormats, savedGameEntry, savedGameRow, savedLink, shareLink, sharedCodeIn, sharedLinkIn, validEmail, validShareCode } from "../src/account.mjs";
import { samples } from "../src/samples.mjs";
import { surpriseGame } from "../src/surprise.mjs";
import { dealYear, planSteps } from "../src/year.mjs";
import yearQuestions from "../src/i18n/year/en.mjs";
import { savedDraft } from "../src/storage.mjs";

const met = (password, repeat) => Object.fromEntries(passwordRules(password, repeat).map(({ id, met: ok }) => [id, ok]));
const owner = "4f0c8a52-91a7-4c43-9d55-0d1b3a6f2e10";
const rowId = "a3b2c1d0-1234-4abc-8def-0123456789ab";

// A row as Supabase hands it back after a game was saved.
function storedRow(format, draft, extra = {}) {
  return { id: rowId, user_id: owner, updated_at: "2026-12-08T18:00:00Z", share_code: null, ...savedGameRow(format, draft), ...extra };
}

test("a new password has eight characters, letters and a number, and is typed the same twice", () => {
  assert.deepEqual(met("party1", "party1"), { length: false, mix: true, match: true });
  assert.deepEqual(met("partytime", "partytime"), { length: true, mix: false, match: true });
  assert.deepEqual(met("12345678", "12345678"), { length: true, mix: false, match: true });
  assert.deepEqual(met("partytime1", "partytime2"), { length: true, mix: true, match: false });
  assert.deepEqual(met("partytime1", "partytime1"), { length: true, mix: true, match: true });
  // Letters from every language count, and nothing past 72 characters, which Supabase would refuse.
  assert.deepEqual(met("æblegrød7", "æblegrød7"), { length: true, mix: true, match: true });
  assert.deepEqual(met("パスワード12345", "パスワード12345"), { length: true, mix: true, match: true });
  assert.equal(met(`a1${"x".repeat(71)}`, `a1${"x".repeat(71)}`).length, false);
  assert.deepEqual(met("", ""), { length: false, mix: false, match: false });
});

test("an email needs a name, an @ and a domain with a dot", () => {
  for (const email of ["sam@example.com", " sam.lee+games@mail.example.dk "]) assert.ok(validEmail(email), email);
  for (const email of ["", "sam", "sam@", "sam@example", "@example.com", "sam @example.com", "sam@example..com", 4, null]) {
    assert.equal(validEmail(email), false, String(email));
  }
});

test("a refusal from Supabase becomes a text the panel can show", () => {
  assert.equal(accountProblem({ code: "invalid_credentials", status: 400 }), "account.error.credentials");
  assert.equal(accountProblem({ code: "user_already_exists" }), "account.error.exists");
  assert.equal(accountProblem({ code: "email_exists" }), "account.error.exists");
  assert.equal(accountProblem({ code: "email_address_not_authorized" }), "account.error.mail");
  assert.equal(accountProblem({ code: "over_email_send_rate_limit" }), "account.error.busy");
  assert.equal(accountProblem({ status: 429 }), "account.error.busy");
  assert.equal(accountProblem({ code: "P0001", message: "saved_games_limit" }), "account.error.full");
  assert.equal(accountProblem(new TypeError("Failed to fetch")), "account.error.offline");
  assert.equal(accountProblem({ name: "AuthRetryableFetchError", status: 0 }), "account.error.offline");
  assert.equal(accountProblem({ code: "something_new" }), "account.error.generic");
  assert.equal(accountProblem(undefined), "account.error.generic");
});

test("a link from a password email is told from other addresses", () => {
  assert.equal(mailLinkIn("#access_token=abc&expires_in=3600&refresh_token=def&token_type=bearer&type=recovery"), "recovery");
  assert.equal(mailLinkIn("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"), "expired");
  // A link that confirms an email signs in as it always did, and no other address says anything.
  assert.equal(mailLinkIn("#access_token=abc&refresh_token=def&type=signup"), null);
  for (const hash of ["", "#", "#type=recovery", "#top", undefined, null]) assert.equal(mailLinkIn(hash), null);
  assert.equal(accountProblem({ code: "same_password" }), "account.error.same");
  // Nobody is offered a link before the project can send one.
  assert.equal(passwordReset, false);
});

test("only the games written in the builder can be saved, with their brief and without anything else", () => {
  assert.deepEqual(savableFormats, ["board", "quiz", "connection", "top10", "year", "likely", "never"]);
  const draft = { topic: "Movies", topics: ["movies", "Our trip to Rome"], notes: "Jamie hates pigeons.", difficulty: "hard",
    rounds: 7, game: { ...samples.board, language: "da", extra: "dropped" } };
  const row = savedGameRow("board", draft);
  assert.equal(row.format, "board");
  assert.equal(row.title, samples.board.title);
  assert.equal(row.language, "da");
  assert.equal(row.game.extra, undefined);
  assert.equal(row.game.language, "da");
  assert.deepEqual(row.brief, { topic: "Movies", notes: "Jamie hates pigeons.", difficulty: "hard", topics: ["movies", "Our trip to Rome"] });

  assert.equal(savedGameRow("truth-dare", { game: samples.board }), null);
  assert.equal(savedGameRow("dragon", { game: samples.board }), null);
  assert.equal(savedGameRow("quiz", { game: samples.board }), null);
  assert.equal(savedGameRow("quiz", {}), null);
  assert.equal(savedGameRow("never", { game: { ...samples.never, title: "x".repeat(90) } }).title.length, 72);
});

test("a saved game opens as the same draft, linked to its copy in the account", () => {
  for (const format of savableFormats) {
    // Top 10 has no sample game of its own: its ready-made rounds are in the Surprise me library. The New Year's
    // quiz is dealt from its own collection.
    const game = samples[format] ?? (format === "year" ? { title: "That Was 2026", items: dealYear(yearQuestions, { country: "DK" }) }
      : surpriseGame(format));
    const draft = { topic: "Ours", difficulty: "easy", game: { ...game, language: "fr" } };
    const opened = draftFromSaved(storedRow(format, draft));
    assert.equal(opened.format, format);
    assert.deepEqual(opened.draft.game, { ...game, language: "fr" });
    assert.equal(opened.draft.topic, "Ours");
    assert.deepEqual(opened.draft.saved, { id: rowId, owner, stamp: gameStamp(format, draft.game), briefStamp: briefStamp(format, draft) });
    // The builder keeps the whole draft across a reload, link included.
    assert.deepEqual(savedDraft(format, JSON.parse(JSON.stringify(opened.draft))), opened.draft);
  }
  // Where the players of a New Year's quiz are from is kept too, so a rewrite still knows.
  const year = { country: "other", place: "Norway", areas: ["sport", "odd"], difficulty: "hard", game: { title: "2026", language: "en", items: dealYear(yearQuestions) } };
  const { country, place, areas } = draftFromSaved(storedRow("year", year)).draft;
  assert.deepEqual({ country, place, areas }, { country: "other", place: "Norway", areas: ["sport", "odd"] });
  // And so is what each of its questions is worth: the steps go with the game into the account and a shared link.
  const steps = planSteps(() => 0.4);
  const worth = { game: { ...year.game, steps } };
  assert.deepEqual(savedGameRow("year", worth).game.steps, steps);
  assert.deepEqual(draftFromSaved(storedRow("year", worth)).draft.game.steps, steps);
  assert.deepEqual(draftFromShared({ format: "year", language: "en", game: savedGameRow("year", worth).game }).draft.game.steps, steps);
  assert.notEqual(gameStamp("year", worth.game), gameStamp("year", year.game), "a quiz with steps is not the same game as one without");
  assert.equal("steps" in savedGameRow("year", { game: { ...year.game, steps: [3, 3, 3] } }).game, false, "steps that cannot be read are left out");
  const broken = storedRow("quiz", { game: samples.quiz }, { game: { title: "Half a quiz", items: [] } });
  assert.equal(draftFromSaved(broken), null);
  assert.equal(draftFromSaved(storedRow("quiz", { game: samples.quiz }, { format: "dragon" })), null);
  assert.equal(draftFromSaved(null), null);
});

test("the stamp tells a draft that still matches its saved copy from one that was changed", () => {
  const game = { ...samples.quiz, language: "en" };
  assert.equal(gameStamp("quiz", game), gameStamp("quiz", structuredClone(game)));
  assert.equal(gameStamp("quiz", game), gameStamp("quiz", { ...samples.quiz }), "a game without a language is English");
  assert.notEqual(gameStamp("quiz", game), gameStamp("quiz", { ...game, title: "Another title" }));
  assert.notEqual(gameStamp("quiz", game), gameStamp("quiz", { ...game, language: "de" }));
  const edited = structuredClone(game);
  edited.items[3].correct = (edited.items[3].correct + 1) % 4;
  assert.notEqual(gameStamp("quiz", game), gameStamp("quiz", edited));
  assert.equal(gameStamp("quiz", { title: "Half", items: [] }), "");
});

test("a draft keeps its link to a saved copy only when the link is whole and there is a game", () => {
  const saved = { id: rowId, owner, stamp: "abc-123" };
  assert.ok(savedLink(saved));
  assert.deepEqual(savedDraft("never", { game: samples.never, saved }), { game: samples.never, saved });
  for (const broken of [{ id: "not-a-uuid", owner, stamp: "a" }, { id: rowId, stamp: "a" }, { id: rowId, owner, stamp: 4 },
    { id: rowId, owner, stamp: "x".repeat(41) }, "linked", null]) {
    assert.deepEqual(savedDraft("never", { game: samples.never, saved: broken }), { game: samples.never }, JSON.stringify(broken));
  }
  assert.deepEqual(savedDraft("never", { topic: "Ours", saved }), { topic: "Ours" });
});

test("a saved game is listed with its format, title, date and link, and rows that do not fit are left out", () => {
  const entry = savedGameEntry(storedRow("likely", { game: { ...samples.likely, language: "ja" } }, { share_code: "Ab3_-Ab3_-Ab" }));
  assert.deepEqual(entry, { id: rowId, format: "likely", title: samples.likely.title, party: true, language: "ja",
    updated: Date.parse("2026-12-08T18:00:00Z"), shared: "Ab3_-Ab3_-Ab" });
  assert.equal(savedGameEntry({ ...storedRow("quiz", { game: samples.quiz }), share_code: "short" }).shared, null);
  for (const broken of [null, {}, { ...storedRow("quiz", { game: samples.quiz }), id: 4 }, { ...storedRow("quiz", { game: samples.quiz }), format: "dragon" }]) {
    assert.equal(savedGameEntry(broken), null);
  }
});

test("a shared link carries a twelve-character code in the address", () => {
  assert.ok(validShareCode("Ab3_-Ab3_-Ab"));
  for (const code of ["Ab3_-Ab3_-A", "Ab3_-Ab3_-Abc", "Ab3_-Ab3_-A!", "", null, 12]) assert.equal(validShareCode(code), false, String(code));
  const link = shareLink("Ab3_-Ab3_-Ab", "https://onemoreround.site");
  assert.equal(link, "https://onemoreround.site/?game=Ab3_-Ab3_-Ab");
  assert.equal(sharedCodeIn(new URL(link).search), "Ab3_-Ab3_-Ab");
  assert.equal(sharedCodeIn("?lang=da&game=Ab3_-Ab3_-Ab"), "Ab3_-Ab3_-Ab");
  for (const search of ["", "?game=", "?game=short", "?game=<script>alert(1)</script>"]) assert.equal(sharedCodeIn(search), null, search);
  // A link pasted into a sentence keeps the full stop or bracket that followed it: the code is still read.
  for (const tail of [".", ",", ")", "!", "”", ").", " "]) assert.equal(sharedCodeIn(`?game=Ab3_-Ab3_-Ab${encodeURIComponent(tail)}`), "Ab3_-Ab3_-Ab", tail);
  // A link that names a game but lost part of its code says so, instead of opening the library as if nothing was asked.
  assert.equal(sharedLinkIn(""), null);
  assert.equal(sharedLinkIn("?lang=da"), null);
  assert.deepEqual(sharedLinkIn("?game=Ab3_-Ab3_-Ab"), { code: "Ab3_-Ab3_-Ab" });
  for (const search of ["?game=", "?game=short", "?game=Ab3_-Ab3_-AbX", "?game=<script>alert(1)</script>"]) assert.deepEqual(sharedLinkIn(search), { code: null }, search);
});

test("the database's refusal of a saved game that is gone is told apart from other refusals", () => {
  assert.equal(goneGame({ code: "P0002", message: "not_found" }), true);
  assert.equal(goneGame({ message: "not_found" }), true);
  for (const issue of [null, undefined, {}, new TypeError("Failed to fetch"), { code: "42501", message: "permission denied" }]) {
    assert.equal(goneGame(issue), false);
  }
});

test("a shared game opens in a friend's builder as a new draft of their own", () => {
  const shared = { format: "connection", title: samples.connection.title, language: "de", game: { ...samples.connection, language: "de" } };
  const opened = draftFromShared(JSON.parse(JSON.stringify(shared)));
  assert.equal(opened.format, "connection");
  assert.equal(opened.language, "de");
  assert.deepEqual(opened.draft, { game: { ...samples.connection, language: "de" } });
  assert.equal(opened.draft.saved, undefined, "saving it adds a copy to the friend's own games");
  assert.deepEqual(savedDraft("connection", opened.draft), opened.draft);
  assert.equal(draftFromShared({ ...shared, game: { title: "Half", items: [] } }), null);
  assert.equal(draftFromShared({ ...shared, format: "truth-dare" }), null);
  assert.equal(draftFromShared(null), null);
  assert.equal(draftFromShared({ ...shared, game: { ...samples.connection } }).language, "de", "the row's language is used when the game has none");
});

test("changes to private notes and difficulty need a save even when the shared game stays the same", () => {
  const { draft } = draftFromSaved(storedRow("quiz", { game: samples.quiz, notes: "Paris", difficulty: "easy" }));
  assert.ok(matchesSaved("quiz", draft));
  for (const patch of [{ notes: "private details" }, { difficulty: "hard" }]) {
    const changed = { ...draft, ...patch };
    assert.equal(matchesSaved("quiz", changed), false);
    assert.equal(gameStamp("quiz", changed.game), draft.saved.stamp);
    assert.deepEqual(savedGameRow("quiz", changed).game, savedGameRow("quiz", draft).game);
  }
  const { briefStamp: old, ...legacy } = draft.saved;
  assert.ok(savedLink(legacy));
  assert.equal(matchesSaved("quiz", { ...draft, saved: legacy }), false);
});
