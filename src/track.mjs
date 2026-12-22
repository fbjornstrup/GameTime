import { accountConfig } from "./account.mjs";
import { automated, deviceOf, eventOf, feedbackContext, sourceOf } from "./insights.mjs";

// The sending side of the site's counting and of the feedback form. Both go straight to the database's own
// address with the publishable key, as plain requests, so a visitor who never signs in does not fetch the
// account code for them. Counting must never get in a game's way: every call here is guarded, a request that
// fails is dropped, and nothing waits for one.

// Set on a device where the admin panel has been opened: the host's own visits are left out of the numbers.
const untrackedKey = "roundcraft.untracked.1";
const local = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.local)$/;
const build = typeof __BUILD__ === "string" ? __BUILD__ : "";

function untracked() {
  try { return localStorage.getItem(untrackedKey) === "1"; } catch { return false; }
}

// Whether this visit is counted: on the real site only, for a person and not a program, and not for someone
// whose browser asks not to be tracked. `VITE_TRACK=on` counts in a development build, for testing.
let counted = null;
function counting() {
  if (counted !== null) return counted;
  try {
    counted = import.meta.env?.VITE_TRACK === "on" || (Boolean(import.meta.env?.PROD) && !local.test(window.location.hostname) &&
      !automated(navigator.userAgent, navigator.webdriver) && navigator.doNotTrack !== "1" &&
      navigator.globalPrivacyControl !== true && !untracked());
  } catch {
    counted = false;
  }
  return counted;
}

// The admin's own device stops counting, now and on later visits.
export function leaveUncounted() {
  counted = false;
  queue.length = 0;
  try { localStorage.setItem(untrackedKey, "1"); } catch { /* Counted again next time, which only adds a visit. */ }
}

function call(name, args, { keepalive = false, signal } = {}) {
  return fetch(`${accountConfig.url}/rest/v1/rpc/${name}`, {
    method: "POST", keepalive, signal,
    headers: { apikey: accountConfig.key, Authorization: `Bearer ${accountConfig.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
}

// One opening of the site has a random name that lives in memory only: a reload is a new visit.
const visit = Array.from({ length: 16 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");
const queue = [];
let timer = 0;
// The page and the game on screen, which every event is sent with.
let place = { page: "home" };

function flush(leaving = false) {
  clearTimeout(timer);
  timer = 0;
  if (!queue.length) return;
  try {
    const batch = {
      visit,
      language: document.documentElement.lang,
      device: deviceOf({ width: window.innerWidth, height: window.innerHeight, coarse: matchMedia("(pointer: coarse)").matches }),
      source: sourceOf(document.referrer, window.location.search, window.location.hostname),
      events: queue.splice(0, 20),
    };
    // A request sent while the page is closing is finished by the browser after it.
    void call("track", { batch }, { keepalive: leaving }).catch(() => {});
  } catch { /* Not counted. */ }
  if (queue.length) timer = setTimeout(flush, 1500);
}

// Counts one thing that happened: `name` is one of `eventNames`, with the game and a few facts about it.
export function track(name, { format, detail, page } = {}) {
  try {
    if (!counting()) return;
    const event = eventOf(name, { page: page ?? place.page, format: format ?? place.format, detail });
    if (!event) return;
    queue.push(event);
    // Events that come together are sent together.
    timer ||= setTimeout(flush, 1500);
  } catch { /* Not counted. */ }
}

// The page now on screen. The first one opens the visit.
let opened = false;
export function trackView(page, format) {
  // The same page asked for twice in a row is one view: React runs an effect twice while developing.
  if (opened && place.page === page && place.format === format) return;
  place = { page, format };
  if (!opened) {
    opened = true;
    let installed = false;
    try { installed = matchMedia("(display-mode: standalone)").matches; } catch { /* Not known. */ }
    track("visit", { detail: { landing: page, ...(installed ? { installed } : {}) } });
  }
  track("view");
}

// The errors a visitor's browser ran into on this visit: the last few go along with a bug report, and the first
// few are counted so a crash is known about even when nobody writes.
const errors = [];
let reported = 0;
// A screen that failed to draw is caught on the page (src/Crash.jsx) and never reaches the window's own error
// event, so it is reported from there.
export function reportProblem(message) {
  try { report(message); } catch { /* Not counted. */ }
}
function report(message) {
  const text = String(message ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  // What an extension or another site's script threw says nothing about this site.
  if (!text || /^Script error\.?$/i.test(text) || /ResizeObserver loop/.test(text)) return;
  errors.push(text);
  if (errors.length > 3) errors.shift();
  if (reported++ < 3) track("error", { detail: { message: text } });
}

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => report(event.message));
  window.addEventListener("unhandledrejection", (event) => report(event.reason?.message ?? event.reason));
  window.addEventListener("pagehide", () => flush(true));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
}

// Sends a message from the feedback form with what helps find a bug: the page, the language, the window and the
// browser. Throws what the database answered when it refuses, and a TypeError when it cannot be reached.
export async function sendFeedback({ kind, message, contact }, signal) {
  const context = feedbackContext({
    ...place, language: document.documentElement.lang, width: window.innerWidth, height: window.innerHeight,
    agent: navigator.userAgent, build, errors, installed: matchMedia("(display-mode: standalone)").matches,
  });
  const response = await call("send_feedback", { kind, message: message.trim(), contact: contact.trim(), context }, { signal });
  if (response.ok) return;
  const refused = await response.json().catch(() => null);
  throw Object.assign(new Error(refused?.message ?? "refused"), { status: response.status, code: refused?.code });
}
