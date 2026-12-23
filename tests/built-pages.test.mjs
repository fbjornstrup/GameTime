import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { languages } from "../src/i18n/languages.mjs";
import { pagePath, site, sitePages } from "../src/pages.mjs";
import { pageFile, shareImage } from "../scripts/site-pages.mjs";

const built = (file) => new URL(`../dist/client/${file}`, import.meta.url);

test("the build leaves one HTML file per address, each the app with its own head", async () => {
  const home = await readFile(built("index.html"), "utf8");
  const [script] = home.match(/<script type="module"[^>]*src="\/assets\/[^"]+"><\/script>/);
  for (const { code: language } of languages) {
    for (const page of sitePages) {
      const html = await readFile(built(pageFile(language, page)), "utf8");
      assert.ok(html.includes(script), `${pageFile(language, page)} starts the app`);
      assert.ok(html.includes(`<html lang="${language}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${site}${pagePath(language, page)}" />`));
      assert.ok(html.includes('<div id="root"></div>'));
    }
  }
  assert.match(home, /<title>One More — /);
});

test("the build leaves the sitemap, robots.txt and the link-preview picture", async () => {
  const map = await readFile(built("sitemap.xml"), "utf8");
  assert.equal(map.match(/<loc>/g).length, languages.length * sitePages.length);
  assert.match(await readFile(built("404.html"), "utf8"), /noindex/);
  assert.match(await readFile(built("robots.txt"), "utf8"), /Sitemap: https:\/\/onemoreround\.site\/sitemap\.xml/);
  assert.ok((await stat(built(shareImage.path.slice(1)))).size > 20000);
});
