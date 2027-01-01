import { isLanguage } from "./i18n/languages.mjs";

// What the site counts, what a visitor can write to the people who make it, and what the admin panel reads back.
// The counting is anonymous by design: no cookie, no stored number, no account. The database gives whoever sends
// an event a number that lasts one day (`supabase/migrations/`), and nothing here adds anything a person could be
// known by. These are the rules; `src/track.mjs` does the sending and `src/Admin.jsx` the showing.

export const eventNames = ["visit", "view", "draft", "draft_failed", "start", "finish", "save", "share", "shared_open",
  "signup", "language", "feedback", "error"];
export const eventPages = ["home", "edit", "setup", "play", "done"];
export const eventFormats = ["board", "quiz", "connection", "likely", "never", "truth-dare", "dragon", "advent", "auction", "top10", "fireworks", "year", "midnight", "impostor", "friends", "bingo"];
// The games that were taken out of the site: the Advent Calendar after Christmas, and Quiz of the Year and Countdown
// to Midnight after New Year's Eve. Nothing counts them any more, but the numbers they left behind are still shown,
// under their names, for as long as the period looked at has any.
export const retiredFormats = ["advent", "year", "midnight"];
export const deviceKinds = ["phone", "tablet", "desktop"];

const detailBytes = 600;

// The few extra facts an event may carry: short texts, numbers and yes or no. Anything else is left out.
function eventDetail(detail) {
  if (!detail || typeof detail !== "object" || Array.isArray(detail)) return {};
  const kept = {};
  for (const [key, value] of Object.entries(detail).slice(0, 8)) {
    if (!/^[a-z_]{1,20}$/.test(key)) continue;
    if (typeof value === "string" && value) kept[key] = value.slice(0, 160);
    else if (typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) kept[key] = value;
  }
  return JSON.stringify(kept).length <= detailBytes ? kept : {};
}

// One event as it is sent, or null for a name the site does not count.
export function eventOf(name, { page, format, detail } = {}) {
  if (!eventNames.includes(name)) return null;
  return {
    name,
    ...(eventPages.includes(page) ? { page } : {}),
    ...(eventFormats.includes(format) ? { format } : {}),
    detail: eventDetail(detail),
  };
}

// A phone, a tablet or a computer, from the window and whether a finger is what points.
export function deviceOf({ width, height, coarse }) {
  if (!coarse) return "desktop";
  return Math.min(width, height) <= 500 ? "phone" : "tablet";
}

const sourceName = (value) => {
  const text = String(value ?? "").trim().toLowerCase().replace(/^www\./, "");
  return /^[a-z0-9._-]{1,80}$/.test(text) ? text : null;
};

// Where a visit came from: the name a link gave itself (`?utm_source=` or `?ref=`), or the site that linked here.
// The site's own pages are not a source, and only the other site's name is kept, never the page.
export function sourceOf(referrer, search, host) {
  try {
    const query = new URLSearchParams(search);
    const named = sourceName(query.get("utm_source") ?? query.get("ref"));
    if (named) return named;
    if (!referrer) return null;
    const from = new URL(referrer).hostname;
    return from === host ? null : sourceName(from);
  } catch {
    return null;
  }
}

// A program that reads pages, not a person: search engines, link previews, and browsers driven by a script.
export function automated(agent, driven) {
  return driven === true || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|prerender|screenshot/i.test(agent ?? "");
}

// Feedback: a bug, an idea, or anything else.
export const feedbackKinds = ["bug", "idea", "other"];
export const feedbackLength = { min: 3, max: 2000 };

export function feedbackReady(message) {
  const length = typeof message === "string" ? message.trim().length : 0;
  return length >= feedbackLength.min && length <= feedbackLength.max;
}

const short = (value, length) => typeof value === "string" ? value.slice(0, length) : undefined;

// What goes along with a message so a bug can be found: where it was sent from and on what. The form says so.
export function feedbackContext({ page, format, language, width, height, agent, build, installed, errors } = {}) {
  const context = {
    ...(eventPages.includes(page) ? { page } : {}),
    ...(eventFormats.includes(format) ? { format } : {}),
    ...(isLanguage(language) ? { language } : {}),
    ...(Number.isFinite(width) && Number.isFinite(height) ? { screen: `${Math.round(width)} × ${Math.round(height)}` } : {}),
    ...(short(agent, 300) ? { agent: short(agent, 300) } : {}),
    ...(short(build, 20) ? { build: short(build, 20) } : {}),
    ...(installed === true ? { installed: true } : {}),
  };
  const seen = Array.isArray(errors) ? errors.filter((entry) => typeof entry === "string" && entry).slice(-3).map((entry) => entry.slice(0, 160)) : [];
  return seen.length ? { ...context, errors: seen } : context;
}

// Why a message could not be sent, as the name of the text the form shows.
export function feedbackProblem(issue) {
  if (/feedback_busy/.test(issue?.message ?? "") || issue?.status === 429) return "feedback.error.busy";
  if (issue instanceof TypeError || issue?.name === "AbortError" || issue?.name === "TimeoutError" || issue?.status === 0 ||
      /fetch|network/i.test(issue?.message ?? "")) return "account.error.offline";
  return "account.error.generic";
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A browser's own long description as two plain words: "Chrome on Android".
export function browserName(agent) {
  if (typeof agent !== "string" || !agent) return "";
  const browser = /Edg(?:e|A|iOS)?\//.test(agent) ? "Edge" : /OPR\/|Opera/.test(agent) ? "Opera" : /SamsungBrowser/.test(agent) ? "Samsung Internet"
    : /Firefox\/|FxiOS/.test(agent) ? "Firefox" : /Chrome\/|CriOS/.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "";
  const system = /iPhone|iPad|iPod/.test(agent) ? "iOS" : /Android/.test(agent) ? "Android" : /Windows/.test(agent) ? "Windows"
    : /Mac OS X|Macintosh/.test(agent) ? "macOS" : /CrOS/.test(agent) ? "ChromeOS" : /Linux/.test(agent) ? "Linux" : "";
  return [browser, system].filter(Boolean).join(" · ");
}

// A message as the admin panel lists it. A row that does not fit is left out rather than breaking the list.
export function feedbackEntry(row) {
  if (!row || typeof row !== "object" || typeof row.id !== "string" || !uuid.test(row.id) ||
      !feedbackKinds.includes(row.kind) || typeof row.message !== "string" || !row.message) return null;
  const sent = Date.parse(row.created_at);
  const context = row.context && typeof row.context === "object" && !Array.isArray(row.context) ? row.context : {};
  return {
    id: row.id, kind: row.kind, message: row.message.slice(0, feedbackLength.max),
    contact: typeof row.contact === "string" ? row.contact.trim().slice(0, 254) : "",
    sent: Number.isFinite(sent) ? sent : null,
    done: typeof row.done_at === "string" && Number.isFinite(Date.parse(row.done_at)),
    page: eventPages.includes(context.page) ? context.page : null,
    format: eventFormats.includes(context.format) ? context.format : null,
    language: isLanguage(context.language) ? context.language : null,
    screen: short(context.screen, 24) ?? "",
    browser: browserName(context.agent),
    build: short(context.build, 20) ?? "",
    installed: context.installed === true,
    errors: Array.isArray(context.errors) ? context.errors.filter((entry) => typeof entry === "string").slice(0, 3).map((entry) => entry.slice(0, 160)) : [],
  };
}

const count = (value) => Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
const counts = (value, names) => Object.fromEntries(names.map((name) => [name, count(value?.[name])]));
const ranked = (value, limit = 8) => (Array.isArray(value) ? value : [])
  .filter((row) => row && typeof row === "object" && typeof row.name === "string" && count(row.count) > 0)
  .slice(0, limit).map((row) => ({ name: row.name.slice(0, 80), count: count(row.count) }));

const measures = ["visitors", "visits", "started", "finished"];
export const funnelSteps = ["visited", "opened", "played", "finished"];
export const actionNames = ["again", "save", "share", "shared_open", "signup", "language", "feedback"];
export const draftSources = ["ai", "surprise", "library", "failed"];

// The database's overview as the admin panel shows it: every number a number and every list a list, so a field
// that is missing is a nought and never a broken screen. Returns null for anything that is not an overview.
export function overviewOf(value) {
  if (!value || typeof value !== "object" || !Array.isArray(value.days)) return null;
  const days = value.days.filter((row) => row && typeof row.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.day))
    .slice(0, 366).map((row) => ({ day: row.day, ...counts(row, measures) }));
  const funnel = counts(value.funnel, funnelSteps);
  // A step never holds more than the step before it, whatever arrived.
  funnelSteps.reduce((most, step) => (funnel[step] = Math.min(funnel[step], most)), funnel.visited);
  return {
    days,
    totals: counts(value.totals, measures),
    before: counts(value.before, measures),
    funnel,
    games: (Array.isArray(value.games) ? value.games : [])
      .filter((row) => row && eventFormats.includes(row.format))
      .map((row) => ({ format: row.format, ...counts(row, ["opened", "drafts", "started", "finished"]) })),
    languages: ranked(value.languages).filter(({ name }) => isLanguage(name)),
    devices: ranked(value.devices).filter(({ name }) => deviceKinds.includes(name)),
    sources: (Array.isArray(value.sources) ? value.sources : [])
      .filter((row) => row && typeof row.name === "string" && count(row.count) > 0)
      .slice(0, 8).map((row) => ({ name: row.name.slice(0, 80), count: count(row.count) })),
    countries: ranked(value.countries).filter(({ name }) => /^[A-Z]{2}$/.test(name)),
    drafts: counts(value.drafts, draftSources),
    refusals: ranked(value.refusals),
    actions: counts(value.actions, actionNames),
    errors: (Array.isArray(value.errors) ? value.errors : [])
      .filter((row) => row && typeof row.message === "string" && row.message && count(row.count) > 0)
      .slice(0, 10).map((row) => {
        const last = Date.parse(row.last);
        return { message: row.message.slice(0, 200), count: count(row.count), last: Number.isFinite(last) ? last : null };
      }),
  };
}

// How a number moved against the days before, as a share (0.12 is 12 % more), or null when there is nothing to
// compare with.
export function change(now, before) {
  return before > 0 ? (now - before) / before : null;
}

// The top of a chart's scale: the first round number at or above the largest value, never less than four so that
// a quiet week does not draw one visit as a mountain.
export function scaleTop(largest) {
  if (!(largest > 4)) return 4;
  const size = 10 ** Math.floor(Math.log10(largest));
  return [1, 2, 4, 5, 10].map((step) => step * size).find((top) => top >= largest);
}

// What an address says about the admin panel: nothing (null), a plain `?admin`, or `?admin=<code>` from an invite.
export function adminLinkIn(search) {
  try {
    const raw = new URLSearchParams(search).get("admin");
    if (raw === null) return null;
    const code = raw.trim().replace(/[.,;:!?)\]>"'»”’]+$/u, "");
    return { code: /^[A-Za-z0-9_-]{24,64}$/.test(code) ? code : null };
  } catch {
    return null;
  }
}
