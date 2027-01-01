// What search engines and link previews read. The app is one page of JavaScript, so on its own every address
// would be served the same empty HTML. This writes one HTML file per address (src/pages.mjs) instead, each with
// its own name, description, address, link-preview card and facts for search engines in its `<head>`, and the
// page in plain words for a reader without JavaScript. It also writes the sitemap and robots.txt.
//
// It runs as part of `vite build`, which is what both the Sites handoff and Vercel run, and fills in the page
// asked for while developing. Every text comes from the language files: "seo.<page>.title" and
// "seo.<page>.description", and the games' own names, taglines and rules.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import da from "../src/i18n/da.mjs";
import de from "../src/i18n/de.mjs";
import en from "../src/i18n/en.mjs";
import fr from "../src/i18n/fr.mjs";
import ja from "../src/i18n/ja.mjs";
import { defaultLanguage, languages } from "../src/i18n/languages.mjs";
import { drinkingFormats, formatsForGroup, groupFormats, groupSlugs, pageIn, pageName, pagePath, site, sitePages } from "../src/pages.mjs";

const locales = { en, da, de, fr, ja };
// How a link preview names each language.
const regions = { en: "en_US", da: "da_DK", de: "de_DE", fr: "fr_FR", ja: "ja_JP" };
// The picture a link to the site is shown with in a chat or a feed.
export const shareImage = { path: "/brand/one-more-share.jpg", width: 1200, height: 630 };

// The picture at the top of the library (`Hero` in src/Home.jsx).
const heroPicture = "/art/game-night.webp";

// Where each game's rules are written.
const rules = {
  bingo: ["bingo.rule1", "bingo.rule2", "bingo.rule3"],
  friends: ["friends.rule1", "friends.rule2", "friends.rule3"],
  impostor: ["imp.rules", "imp.rulesClues", "imp.rulesVote"],
  board: ["format.board.rules", "format.board.rulesExtra"],
  quiz: ["format.quiz.rules"],
  connection: ["format.connection.rules"],
  top10: ["format.top10.rules"],
  year: ["format.year.rules"],
  likely: ["format.likely.rules"],
  never: ["format.never.rules"],
  "truth-dare": ["truthDare.rules", "truthDare.rulesNote"],
  dragon: ["dragon.rules", "dragon.rulesNote"],
  midnight: ["midnight.rules", "midnight.rulesNote"],
  auction: ["auction.rules", "auction.rulesNote"],
  fireworks: ["fireworks.rules", "fireworks.rulesNote"],
};

// A text in a language, without the soft hyphens that only help a narrow screen.
export function pageText(language, key) {
  const text = locales[language]?.ui[key] ?? en.ui[key];
  if (typeof text !== "string") throw new Error(`No text for ${key}`);
  return text.replaceAll("­", "");
}

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const address = (language, page) => site + pagePath(language, page);

// The facts a search engine reads as data: what the site is, what the page is and where it sits in the site.
function pageFacts(language, page) {
  const t = (key) => pageText(language, key);
  const name = pageName(page);
  const url = address(language, page);
  const free = { "@type": "Offer", price: "0", priceCurrency: "EUR" };
  const image = site + shareImage.path;
  const listed = (formats) => formats.map((format, index) => (
    { "@type": "ListItem", position: index + 1, name: t(`format.${format}.name`), url: address(language, { format }) }
  ));
  const trail = (...steps) => ({
    "@type": "BreadcrumbList",
    itemListElement: steps.map(([label, item], index) => ({ "@type": "ListItem", position: index + 1, name: label, item })),
  });
  const whole = { "@type": "WebSite", "@id": `${site}/#site`, url: `${site}/`, name: "One More", inLanguage: languages.map(({ code }) => code) };
  const facts = [whole];
  if (page.format) {
    const game = t(`format.${page.format}.name`);
    const group = Object.keys(groupFormats).find((id) => groupFormats[id].includes(page.format));
    facts.push({
      "@type": "WebApplication", name: game, url, description: t(`seo.${name}.description`), image, inLanguage: language,
      applicationCategory: "GameApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: free,
      isPartOf: { "@id": whole["@id"] },
    }, trail(["One More", address(language)], [t(`header.${group}`), address(language, { group })], [game, url]));
  } else {
    const formats = page.group ? formatsForGroup(page.group) : Object.values(groupFormats).flat();
    facts.push({
      "@type": "WebApplication", name: "One More", url: address(language), description: t("seo.home.description"), image,
      inLanguage: language, applicationCategory: "GameApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: free,
      isPartOf: { "@id": whole["@id"] },
    }, {
      "@type": "ItemList", name: t(page.group ? `header.${page.group}` : "home.showAll"), itemListElement: listed(formats),
    });
    if (page.group) facts.push(trail(["One More", address(language)], [t(`header.${page.group}`), url]));
  }
  // A "<" in a text must not end the script it is written into.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": facts }).replace(/</g, "\\u003c");
}

// The lines of a page's `<head>` that say what the page is.
export function pageHead(language, page) {
  const name = pageName(page);
  const title = pageText(language, `seo.${name}.title`);
  const description = pageText(language, `seo.${name}.description`);
  const url = address(language, page);
  const lines = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    '<meta name="robots" content="max-image-preview:large" />',
    `<link rel="canonical" href="${url}" />`,
    ...languages.map(({ code }) => `<link rel="alternate" hreflang="${code}" href="${address(code, page)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${address(defaultLanguage, page)}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="One More" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${regions[language]}" />`,
    `<meta property="og:image" content="${site}${shareImage.path}" />`,
    `<meta property="og:image:width" content="${shareImage.width}" />`,
    `<meta property="og:image:height" content="${shareImage.height}" />`,
    `<meta property="og:image:alt" content="${escape(pageText(language, "seo.share.alt"))}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${pageFacts(language, page)}</script>`,
    // The library's big picture is fetched with the page, not once the app has started and asked for it.
    ...(page.format ? [] : [`<link rel="preload" as="image" href="${heroPicture}" type="image/webp" fetchpriority="high" />`]),
  ];
  return lines.join("\n    ");
}

// A game's example questions and answers (`GameGuide` in src/GameGuide.jsx), where the language has them.
function guidePlain(language, format) {
  const guide = locales[language].guides?.[format];
  if (!guide) return [];
  return [
    `<h2>${escape(guide.title)}</h2>`, `<p>${escape(guide.intro)}</p>`,
    ...guide.lists.map(({ vibe, items }) => (
      `<h3>${escape(pageText(language, `vibe.${vibe}`))}</h3><ul>${items.map((item) => `<li>${escape(item)}</li>`).join("")}</ul>`
    )),
    ...guide.faq.map(([question, answer]) => `<h3>${escape(question)}</h3><p>${escape(answer)}</p>`),
  ];
}

// The page in plain words and links, for a reader that runs no JavaScript: some search engines, and the programs
// that read pages for chat assistants. It says what the app shows: the game, its rules, and the way to the others.
export function pagePlain(language, page) {
  const t = (key) => escape(pageText(language, key));
  const name = pageName(page);
  const link = (target, text) => `<a href="${pagePath(language, target)}">${text}</a>`;
  const games = (formats, id) => `<ul>${formats.map((format) => (
    `<li>${link({ format }, t(`format.${format}.name`))}: ${t(`format.${format}.tagline`)}${id !== "party" && drinkingFormats.includes(format) ? " · " + t("home.group.party") : ""}</li>`
  )).join("")}</ul>`;
  const groups = (ids) => ids.map((id) => (
    `<h2>${link({ group: id }, t(`header.${id}`))}</h2>${id === "party" ? `<p>${t("home.group.party")}</p>` : ""}${games(page.group ? formatsForGroup(id) : groupFormats[id], id)}`
  )).join("");
  const parts = [];
  if (page.format) {
    parts.push(`<h1>${t(`format.${page.format}.name`)}</h1>`, `<p>${t(`format.${page.format}.tagline`)}</p>`,
      `<p>${t(`seo.${name}.description`)}</p>`, `<h2>${t("common.rules")}</h2>`,
      ...rules[page.format].map((key) => `<p>${t(key)}</p>`), ...guidePlain(language, page.format),
      `<p>${link({}, "One More")}</p>`, groups(Object.keys(groupSlugs)));
  } else {
    parts.push(`<h1>${page.group ? t(`header.${page.group}`) : "One More"}</h1>`, `<p>${t(`seo.${name}.description`)}</p>`,
      page.group ? `<p>${link({}, "One More")}</p>` : "", groups(page.group ? [page.group] : Object.keys(groupSlugs)));
  }
  parts.push(`<p>${t("seo.noscript")}</p>`, `<p>${languages.map(({ code, name: label }) => (
    `<a href="${pagePath(code, page)}" hreflang="${code}" lang="${code}">${escape(label)}</a>`
  )).join(" · ")}</p>`);
  // A margin of its own: the app's layout is not there to give it one.
  return `<noscript>\n      <main style="max-width: 46rem; margin: 0 auto; padding: 1.5rem;">\n      ${parts.filter(Boolean).join("\n      ")}\n      </main>\n    </noscript>`;
}

const between = (name) => new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);

// index.html written for one page: its language, its `<head>` and its plain words, between the marks left for them.
export function pageHtml(template, language, page) {
  for (const mark of ["page:head", "page:plain"]) {
    if (!between(mark).test(template)) throw new Error(`index.html has lost its <!-- ${mark} --> marks`);
  }
  return template
    .replace(/<html lang="[^"]*">/, `<html lang="${language}">`)
    .replace(between("page:head"), (_, open, close) => `${open}\n    ${pageHead(language, page)}\n    ${close}`)
    .replace(between("page:plain"), (_, open, close) => `${open}\n    ${pagePlain(language, page)}\n    ${close}`);
}

// The page for an address that names nothing. A host serves it with "404 Not Found", so a search engine does not take
// every mistyped address for a copy of the library. A visitor still gets the app, which shows the library.
export function notFoundHtml(built) {
  return built
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex" />')
    .replace(/\s*<link rel="(?:canonical|alternate)"[^>]*>/g, "");
}

// Every address, each with the same page in the other languages, for search engines to find them all.
export function sitemap() {
  const entries = languages.flatMap(({ code: language }) => sitePages.map((page) => [
    "  <url>",
    `    <loc>${address(language, page)}</loc>`,
    ...languages.map(({ code }) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${address(code, page)}" />`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${address(defaultLanguage, page)}" />`,
    "  </url>",
  ].join("\n")));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

// Everything may be read except the door the app talks to the AI through.
export const robots = ["User-agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${site}/sitemap.xml`, ""].join("\n");

// The file an address is served from: "da/jeopardy/index.html".
export const pageFile = (language, page) => path.join(pagePath(language, page).slice(1), "index.html");

// The Vite plugin: the page asked for while developing, and every page's file after a build.
export function sitePagesPlugin() {
  // A page's own file is what a host serves for its address; the local preview is told to do the same.
  const servePages = (server) => {
    server.middlewares.use((req, _res, next) => {
      const [pathname, query = ""] = (req.url ?? "").split("?");
      const { language, format, group, known } = pageIn(pathname);
      const page = { format, group };
      if (known && !path.extname(pathname) && pagePath(language, page) !== "/") {
        req.url = `${pagePath(language, page)}/index.html${query && `?${query}`}`;
      }
      next();
    });
  };
  return {
    name: "one-more-site-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html, context) {
        // The build writes the library's page in English here and the others from it once it is done.
        const asked = context.server ? pageIn((context.originalUrl ?? "/").split("?")[0]) : {};
        return pageHtml(html, asked.language ?? defaultLanguage, { format: asked.format, group: asked.group });
      },
    },
    configurePreviewServer: servePages,
    writeBundle(options) {
      const built = readFileSync(path.join(options.dir, "index.html"), "utf8");
      for (const { code: language } of languages) {
        for (const page of sitePages) {
          const file = path.join(options.dir, pageFile(language, page));
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, pageHtml(built, language, page));
        }
      }
      writeFileSync(path.join(options.dir, "404.html"), notFoundHtml(built));
      writeFileSync(path.join(options.dir, "sitemap.xml"), sitemap());
      writeFileSync(path.join(options.dir, "robots.txt"), robots);
    },
  };
}
