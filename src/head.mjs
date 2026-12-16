import { defaultLanguage, languages } from "./i18n/languages.mjs";
import { pageName, pagePath, site } from "./pages.mjs";

// What a search engine and a link preview read about the page on screen: its name, a sentence or two about it,
// its address, and the same page in the other languages. The HTML each address is served with has all of this
// from the start (scripts/site-pages.mjs); this keeps it true when the page changes without a reload. A page
// that is only a step of a game (who is playing, the game itself) gives its own `title` for the tab.
export function showHead(t, language, page, title) {
  try {
    const name = pageName(page);
    const heading = title ?? t(`seo.${name}.title`);
    const address = (code) => site + pagePath(code, page);
    const set = (selector, attribute, value) => document.head.querySelector(selector)?.setAttribute(attribute, value);
    document.title = heading;
    // The facts written into the HTML for search engines describe the page it was served as, and no other.
    if (document.head.querySelector('link[rel="canonical"]')?.getAttribute("href") !== address(language)) {
      document.head.querySelector('script[type="application/ld+json"]')?.remove();
    }
    set('meta[name="description"]', "content", t(`seo.${name}.description`));
    set('link[rel="canonical"]', "href", address(language));
    for (const { code } of languages) set(`link[rel="alternate"][hreflang="${code}"]`, "href", address(code));
    set('link[rel="alternate"][hreflang="x-default"]', "href", address(defaultLanguage));
    set('meta[property="og:url"]', "content", address(language));
    set('meta[property="og:title"]', "content", t(`seo.${name}.title`));
    set('meta[property="og:description"]', "content", t(`seo.${name}.description`));
    set('meta[property="og:image:alt"]', "content", t("seo.share.alt"));
  } catch { /* The tab keeps the name it had. */ }
}
