import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { auctionFormat } from "../src/auction.mjs";
import { fireworksFormat } from "../src/fireworks.mjs";
import { dragonFormat } from "../src/dragon.mjs";
import { formats } from "../src/game.mjs";
import { loadLocale } from "../src/i18n/index.mjs";
import { chooseLanguage, languages } from "../src/i18n/languages.mjs";
import { catalogGroups, gameDetails, gamesForSize, matchingGames, nextGames, pickerDrinkLevel, pickGame } from "../src/catalog.mjs";
import { formatsForGroup, gameSlugs, groupFormats, groupSlugs, pageIn, pageName, pagePath, plainClick, pressLink, site, sitePages } from "../src/pages.mjs";
import { truthDareFormat } from "../src/truth-dare.mjs";
import { notFoundHtml, pageFile, pageHead, pageHtml, pagePlain, pageText, robots, shareImage, sitemap } from "../scripts/site-pages.mjs";

const codes = languages.map(({ code }) => code);
const template = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("every game has an address, and each is in one of the library's three groups", () => {
  const games = [...new Set([...Object.keys(formats), truthDareFormat, dragonFormat, auctionFormat, fireworksFormat, "impostor", "friends", "bingo"])].sort();
  assert.deepEqual(Object.keys(gameSlugs).sort(), games);
  assert.deepEqual(Object.values(groupFormats).flat().sort(), games);
  assert.deepEqual(Object.keys(groupFormats), Object.keys(groupSlugs));
  const slugs = [...Object.values(gameSlugs), ...Object.values(groupSlugs)];
  assert.equal(new Set(slugs).size, slugs.length, "two pages share an address");
  for (const slug of slugs) {
    // Lower-case words joined by hyphens; a word may be a number, as in "top-10", but an address starts with a letter.
    assert.match(slug, /^[a-z]+(-[a-z0-9]+)*$/);
    assert.ok(!codes.includes(slug), `${slug} is a language's folder`);
  }
  assert.equal(sitePages.length, 1 + Object.keys(groupSlugs).length + games.length);
});

test("an address names its page, and a page has one address", () => {
  assert.equal(pagePath("en"), "/");
  assert.equal(pagePath("da"), "/da");
  assert.equal(pagePath("en", { format: "board" }), "/jeopardy");
  assert.equal(pagePath("ja", { format: "truth-dare" }), "/ja/truth-or-dare");
  assert.equal(pagePath("de", { group: "party" }), "/de/drinking-games");
  assert.equal(pagePath("en", { group: "all" }), "/");
  assert.equal(pagePath("klingon", { format: "nothing" }), "/");
  for (const language of codes) {
    for (const page of sitePages) {
      const found = pageIn(pagePath(language, page));
      assert.equal(found.known, true);
      assert.equal(found.language, language === "en" ? null : language);
      assert.equal(found.format, page.format);
      assert.equal(found.group, page.group);
    }
  }
  assert.equal(new Set(codes.flatMap((language) => sitePages.map((page) => pagePath(language, page)))).size, codes.length * sitePages.length);
});

test("an address is read kindly: a slash or a capital too many, and what names nothing is the library's", () => {
  assert.deepEqual(pageIn("/"), { language: null, known: true });
  assert.deepEqual(pageIn("/index.html"), { language: null, known: true });
  assert.deepEqual(pageIn("/da/"), { language: "da", known: true });
  assert.deepEqual(pageIn("/Jeopardy/"), { language: null, format: "board", known: true });
  // What a chat puts after a pasted address is not part of it.
  assert.deepEqual(pageIn("/jeopardy."), { language: null, format: "board", known: true });
  assert.deepEqual(pageIn("/da/truth-or-dare,"), { language: "da", format: "truth-dare", known: true });
  assert.deepEqual(pageIn("/jeopardy)."), { language: null, format: "board", known: true });
  assert.deepEqual(pageIn("/FR/Drinking-Games"), { language: "fr", group: "party", known: true });
  assert.deepEqual(pageIn("/ja/jeopardy/index.html"), { language: "ja", format: "board", known: true });
  assert.deepEqual(pageIn("/nothing-here"), { language: null, known: false });
  // The games that were taken out of the site have no address any more.
  for (const gone of ["advent-calendar", "quiz-of-the-year", "countdown-to-midnight"]) {
    assert.deepEqual(pageIn(`/${gone}`), { language: null, known: false });
    assert.deepEqual(pageIn(`/da/${gone}`), { language: "da", known: false });
  }
  assert.deepEqual(pageIn("/de/jeopardy/extra"), { language: "de", known: false });
  // English has no folder of its own.
  assert.deepEqual(pageIn("/en/jeopardy"), { language: null, known: false });
  assert.deepEqual(pageIn(undefined), { language: null, known: true });
  assert.equal(pageName({ format: "quiz" }), "quiz");
  assert.equal(pageName({ group: "party" }), "party");
  assert.equal(pageName({ group: "all" }), "home");
  assert.equal(pageName(), "home");
});

test("a language's own address chooses the language only when none was picked", () => {
  assert.equal(chooseLanguage(null, "da"), "da");
  assert.equal(chooseLanguage("en", "da"), "en");
  assert.equal(chooseLanguage("ja", null), "ja");
  assert.equal(chooseLanguage(null, null), "en");
  assert.equal(chooseLanguage(null, "klingon"), "en");
});

test("a click that asks for a new tab is left to the browser", () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  assert.equal(plainClick(click), true);
  for (const held of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) assert.equal(plainClick({ ...click, [held]: true }), false);
  assert.equal(plainClick({ ...click, button: 1 }), false);
  // A link that looks like a button is pressed with the space bar too.
  const presses = [];
  const key = (name) => ({ key: name, preventDefault: () => presses.push("stopped"), currentTarget: { click: () => presses.push("clicked") } });
  pressLink(key("Tab"));
  assert.deepEqual(presses, []);
  pressLink(key(" "));
  assert.deepEqual(presses, ["stopped", "clicked"]);
});

for (const language of codes) {
  test(`${language}: every page has a name and a description a search result can show`, () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const page of sitePages) {
      const name = pageName(page);
      const title = pageText(language, `seo.${name}.title`);
      const description = pageText(language, `seo.${name}.description`);
      // A search result shows about 60 letters of a name and 155 of a description; Japanese letters are twice as wide.
      const wide = language === "ja" ? 2 : 1;
      assert.ok(title.length * wide <= 70, `${name}: the title has ${title.length} letters`);
      assert.ok(description.length * wide >= 110 && description.length * wide <= 170, `${name}: the description has ${description.length} letters`);
      assert.ok(title.includes("One More"), `${name}: the title names the site`);
      assert.ok(!/[­\n]/.test(title + description), `${name}: a soft hyphen or a line break`);
      if (page.format) {
        const game = pageText(language, `format.${page.format}.name`).replace(/[\s?？!！]/g, "").toLowerCase();
        assert.ok(title.replace(/\s/g, "").toLowerCase().includes(game), `${name}: the title names the game`);
      }
      titles.add(title);
      descriptions.add(description);
    }
    assert.equal(titles.size, sitePages.length, "two pages share a title");
    assert.equal(descriptions.size, sitePages.length, "two pages share a description");
  });
}

test("each page's HTML says what it is: language, address, the other languages, a preview card and facts", () => {
  assert.equal(readFileSync(new URL(`../public${shareImage.path}`, import.meta.url)).subarray(0, 2).toString("hex"), "ffd8");
  for (const language of codes) {
    for (const page of sitePages) {
      const html = pageHtml(template, language, page);
      const url = site + pagePath(language, page);
      assert.ok(html.includes(`<html lang="${language}">`));
      assert.equal(html.match(/<title>/g).length, 1);
      assert.ok(html.includes(`<link rel="canonical" href="${url}" />`), url);
      assert.ok(html.includes(`<meta property="og:url" content="${url}" />`));
      assert.ok(html.includes(`<meta property="og:image" content="${site}${shareImage.path}" />`));
      for (const code of codes) assert.ok(html.includes(`<link rel="alternate" hreflang="${code}" href="${site}${pagePath(code, page)}" />`));
      assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${site}${pagePath("en", page)}" />`));
      const facts = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
      assert.equal(facts["@graph"][0]["@type"], "WebSite");
      assert.ok(facts["@graph"].some((fact) => fact.url === (page.format ? url : site + pagePath(language))));
      // The plain words name the page and link to every game, in the page's own language.
      const plain = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
      assert.equal(plain.match(/<h1>/g).length, 1);
      const listed = page.group ? formatsForGroup(page.group) : Object.keys(gameSlugs);
      for (const format of listed) assert.ok(plain.includes(`href="${pagePath(language, { format })}"`), `${url} links to ${format}`);
      for (const code of codes) assert.ok(plain.includes(`href="${pagePath(code, page)}" hreflang="${code}"`));
      // Filling a page in again changes nothing, which is how the build writes every page from the first.
      assert.equal(pageHtml(html, language, page), html);
    }
  }
  assert.ok(pageHead("en", {}).includes("trivia &amp; drinking games"), "a text is written as HTML");
  assert.ok(pagePlain("da", { format: "connection" }).includes("<h1>Gæt sammenhængen</h1>"), "without the soft hyphen of a narrow screen");
  assert.throws(() => pageHtml("<html lang=\"en\"></html>", "en", {}), /marks/);
});

test("the sitemap lists every address once, and robots.txt points to it", () => {
  const map = sitemap();
  const listed = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
  assert.equal(listed.length, codes.length * sitePages.length);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(listed.includes(`${site}/`) && listed.includes(`${site}/da/drinking-games`) && listed.includes(`${site}/ja/jeopardy`));
  assert.equal(map.match(/hreflang="x-default"/g).length, listed.length);
  assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`) && robots.includes("Disallow: /api/"));
  assert.equal(pageFile("en", {}), "index.html");
  assert.equal(pageFile("da", { format: "board" }).replaceAll("\\", "/"), "da/jeopardy/index.html");
});

test("a game's example questions are whole, are not cards of the ready-made decks, and are in its plain words", async () => {
  let guides = 0;
  for (const language of codes) {
    const content = await loadLocale(language);
    for (const [format, guide] of Object.entries(content.guides ?? {})) {
      guides++;
      assert.ok(Object.hasOwn(gameSlugs, format));
      assert.deepEqual(guide.lists.map(({ vibe }) => vibe), ["easy", "mixed", "hard"]);
      const items = guide.lists.flatMap((list) => list.items);
      assert.equal(items.length, 18);
      assert.equal(new Set(items).size, items.length);
      const deck = [...content.samples[format].items.map(({ prompt }) => prompt), ...content.library.party[format]];
      for (const item of items) assert.ok(!deck.some((prompt) => item.endsWith(prompt)), item);
      const plain = pagePlain(language, { format });
      for (const [question, answer] of guide.faq) assert.ok(question && answer && plain.includes(`<h3>${question}</h3>`), question);
      assert.equal(plain.match(/<li>(?!<a)/g).length, items.length);
    }
  }
  assert.ok(guides >= 2);
  assert.ok(!pagePlain("de", { format: "never" }).includes("undefined"));
});

test("an address that names nothing gets the app with a page search engines leave out, and nothing rewrites it to the library", () => {
  const page = notFoundHtml(pageHtml(template, "en", {}));
  assert.ok(page.includes('<meta name="robots" content="noindex" />') && page.includes('<div id="root"></div>'));
  assert.ok(!/rel="(canonical|alternate)"/.test(page));
  assert.equal(JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url))).rewrites, undefined);
});

test("Social and Drinking share three games without duplicate links or search entries in All", () => {
  assert.equal(pagePath("da", { group: "social" }), "/da/social-games");
  const list = (group) => catalogGroups(group, null, new Date(2026, 11, 27), false)[0].formats;
  assert.deepEqual(list("social"), ["impostor", "friends", "likely", "never", "truth-dare", "bingo"]);
  assert.deepEqual(list("party"), ["never", "likely", "truth-dare", "fireworks", "dragon", "auction"]);
  assert.deepEqual(list("trivia"), ["quiz", "board", "top10", "connection"]);
  for (const group of ["social", "party", undefined]) {
    const html = pagePlain("en", { group });
    for (const slug of ["truth-or-dare", "most-likely-to", "never-have-i-ever"]) {
      assert.equal(html.split('href="/' + slug + '"').length, 2);
    }
    const facts = JSON.parse(pageHead("en", { group }).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const links = facts["@graph"].find((item) => item["@type"] === "ItemList").itemListElement.map((item) => item.url);
    assert.equal(new Set(links).size, group ? list(group).length : Object.keys(gameSlugs).length);
    const order = group ? list(group) : Object.values(groupFormats).flat();
    assert.deepEqual(links, order.map((format) => site + pagePath("en", { format })));
  }
});

test("suggestions honor the group, season and player count, with no immediate repeat", () => {
  assert.deepEqual(Object.keys(gameDetails).sort(), Object.keys(gameSlugs).sort());
  const summer = new Date(2027, 6, 1);
  const social = catalogGroups("social", null, summer, false)[0].formats;
  assert.deepEqual(gamesForSize(social, 2), ["friends", "likely", "never", "truth-dare"]);
  assert.ok(gamesForSize(social, 3).includes("impostor"));
  assert.deepEqual(gamesForSize(social, 24), ["likely", "never", "truth-dare"]);
  assert.deepEqual(gamesForSize(groupFormats.trivia, 10), []);
  assert.equal(pickGame([], null), undefined);
  assert.equal(pickGame(["friends"], "friends"), "friends");
  assert.equal(pickGame(social, "impostor", () => 0), "friends");
  assert.equal(pickGame(social, "friends", () => 0.99), "truth-dare");
});

test("the picker combines a time budget, mood and drinks with the current category and group size", () => {
  const games = Object.values(groupFormats).flat();
  assert.deepEqual(matchingGames(games, 4), games);
  assert.deepEqual(matchingGames(games, 4, { minutes: 5, mood: "wild", drinks: "dry" }), ["impostor"]);
  assert.deepEqual(matchingGames(games, 4, { minutes: 10, mood: "chill", drinks: "with" }), ["likely", "never"]);
  assert.deepEqual(matchingGames(games, 4, { minutes: 15, mood: "brainy", drinks: "dry" }), ["quiz", "top10", "connection"]);
  assert.deepEqual(matchingGames(groupFormats.trivia, 4, { drinks: "with" }), []);
  assert.deepEqual(matchingGames(formatsForGroup("party"), 13, { minutes: 5 }), ["dragon"]);
  assert.deepEqual(matchingGames(groupFormats.trivia, 10, { mood: "brainy" }), []);
  assert.deepEqual(matchingGames(games, 4, { mood: "brainy", minutes: 5 }), []);
});

test("every finished game has a different game for the whole table, even at its limits", () => {
  for (const [previous, { min, max }] of Object.entries(gameDetails)) {
    if (previous === "bingo") continue;
    const pool = nextGames(previous);
    assert.ok(!pool.includes(previous) && !pool.includes("bingo"));
    assert.equal(new Set(pool).size, Object.keys(gameDetails).length - 2);
    for (const size of [min, max]) assert.ok(matchingGames(pool, size).length > 0);
  }
});

test("the selected game's drink level respects a dry choice and keeps a chosen pour", () => {
  for (const format of formatsForGroup("party")) {
    assert.equal(pickerDrinkLevel(format, "dry", "house"), "dry");
    assert.equal(pickerDrinkLevel(format, "with", "dry"), "aperitif");
    assert.equal(pickerDrinkLevel(format, "with", "house"), "house");
    assert.equal(pickerDrinkLevel(format, null, "dry"), "dry");
  }
  assert.equal(pickerDrinkLevel("quiz", "dry", "house"), "house");
});
