import { formats, gameContent, hasGameShape, maxTopics } from "./game.mjs";
import { gameLanguage, isLanguage } from "./i18n/languages.mjs";
import { isPartyFormat } from "./party.mjs";
import { truthDareFormat } from "./truth-dare.mjs";
import { yearFormat } from "./year.mjs";

// An account is optional. It keeps the games a host saves from the builder in the One More Supabase project, so
// they can be found again on any device. The address and the publishable key are public by design: what an account
// can read or change is decided by the database's row-level security, not by keeping them secret.
export const accountConfig = {
  url: import.meta.env?.VITE_SUPABASE_URL || "https://uswyhvhqpoctvfhlphao.supabase.co",
  key: import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_kKERmhfWV-mZW2jsX4mG3Q_Bp7sGePm",
};

// Where the browser keeps the signed-in session. Nothing is stored there until someone signs in.
export const accountKey = "roundcraft.account.1";

// The games the builder makes and that can be saved. Truth or Dare and Dragon's Teeth have no written game to keep.
export const savableFormats = Object.keys(formats).filter((format) => format !== truthDareFormat);
export const maxSavedGames = 200;

export const passwordLength = { min: 8, max: 72 };

// The simple rules a new password follows, each with the name of the text that describes it.
export function passwordRules(password, repeat) {
  const text = typeof password === "string" ? password : "";
  return [
    { id: "length", met: text.length >= passwordLength.min && text.length <= passwordLength.max },
    { id: "mix", met: /\p{L}/u.test(text) && /\p{N}/u.test(text) },
    { id: "match", met: text.length > 0 && text === repeat },
  ];
}

export function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
}

// "Forgot your password?" sends an email, and the project has no mail service of its own yet: Supabase's built-in one
// writes to the project's own team only. So the link stays out of sight until a mail service is set up in Supabase
// (docs/notes/accounts.md says how); then `true` here switches it on.
export const passwordReset = import.meta.env?.VITE_PASSWORD_RESET === "on";

// What the link in a password email brings with it in the address: "recovery" when it works, "expired" when it was
// used before or is too old, and null for any other address.
export function mailLinkIn(hash) {
  const parts = new URLSearchParams(typeof hash === "string" ? hash.replace(/^#/, "") : "");
  if (parts.get("type") === "recovery" && parts.get("access_token")) return "recovery";
  return parts.get("error_code") === "otp_expired" ? "expired" : null;
}

// A Supabase refusal, by its code, as the name of the text the account panel shows.
const authProblems = {
  invalid_credentials: "credentials",
  email_not_confirmed: "unconfirmed",
  user_already_exists: "exists",
  email_exists: "exists",
  weak_password: "weak",
  same_password: "same",
  email_address_invalid: "email",
  validation_failed: "email",
  over_request_rate_limit: "busy",
  over_email_send_rate_limit: "busy",
  signup_disabled: "closed",
  email_provider_disabled: "closed",
  email_address_not_authorized: "mail",
  saved_games_limit: "full",
};

export function accountProblem(issue) {
  if (!issue) return "account.error.generic";
  const code = issue.code ?? issue.error_code;
  if (Object.hasOwn(authProblems, code)) return `account.error.${authProblems[code]}`;
  // The database's own refusal of a 201st game names itself in its message.
  if (typeof issue.message === "string" && issue.message.includes("saved_games_limit")) return "account.error.full";
  if (issue.status === 429) return "account.error.busy";
  // A request that never reached Supabase: offline, or a connection that was cut.
  if (issue instanceof TypeError || issue.name === "AuthRetryableFetchError" || issue.status === 0 ||
      /fetch|network/i.test(issue.message ?? "")) return "account.error.offline";
  return "account.error.generic";
}

// The database's answer when a saved game is asked for that is no longer there: it was deleted, here or elsewhere.
export function goneGame(issue) {
  return issue?.code === "P0002" || /\bnot_found\b/.test(issue?.message ?? "");
}

// A short fingerprint of a game's content, so the builder can tell whether the draft still matches its saved copy.
export function gameStamp(format, game) {
  if (!hasGameShape(format, game)) return "";
  return stampOf([gameLanguage(game), gameContent(format, game)]);
}

function stampOf(value) {
  const text = JSON.stringify(value);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${text.length.toString(36)}-${(hash >>> 0).toString(36)}`;
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The link from a draft to its saved copy: which row, whose account it is in, and the fingerprint of the game
// when it was saved.
export function savedLink(value) {
  return Boolean(value) && typeof value === "object" && typeof value.id === "string" && uuid.test(value.id) &&
    typeof value.owner === "string" && uuid.test(value.owner) && typeof value.stamp === "string" && value.stamp.length <= 40 &&
    (value.briefStamp === undefined || (typeof value.briefStamp === "string" && value.briefStamp.length <= 40));
}

// What a game is saved with: the game itself and the brief it was written from, so rewrites still know the topic.
export function savedGameRow(format, draft) {
  const game = draft?.game;
  if (!savableFormats.includes(format) || !hasGameShape(format, game)) return null;
  const language = gameLanguage(game);
  const brief = {};
  if (typeof draft.topic === "string") brief.topic = draft.topic.slice(0, 240);
  if (typeof draft.notes === "string") brief.notes = draft.notes.slice(0, 1500);
  if (typeof draft.difficulty === "string") brief.difficulty = draft.difficulty;
  if (format === "board" && Array.isArray(draft.topics)) brief.topics = draft.topics.slice(0, maxTopics);
  // Where the players of a New Year's quiz are from and what it asks about, so a rewrite still knows.
  if (format === yearFormat) for (const field of ["country", "place", "areas"]) if (draft[field] !== undefined) brief[field] = draft[field];
  return { format, title: game.title.slice(0, 72), language, game: { ...gameContent(format, game), language }, brief };
}

// Only the game goes into a share link. Personal notes and settings belong to the account copy.
export function briefStamp(format, draft) {
  return stampOf(savedGameRow(format, draft)?.brief ?? {});
}

export function matchesSaved(format, draft) {
  return Boolean(draft?.saved) && draft.saved.stamp === gameStamp(format, draft.game) &&
    draft.saved.briefStamp === briefStamp(format, draft);
}

// A saved game as listed in the account panel. Rows that do not fit are left out rather than breaking the list.
export function savedGameEntry(row) {
  if (!row || typeof row !== "object" || typeof row.id !== "string" || !uuid.test(row.id) ||
      !savableFormats.includes(row.format) || typeof row.title !== "string") return null;
  const updated = Date.parse(row.updated_at);
  return {
    id: row.id, format: row.format, title: row.title, party: isPartyFormat(row.format),
    language: isLanguage(row.language) ? row.language : "en", updated: Number.isFinite(updated) ? updated : null,
    shared: validShareCode(row.share_code) ? row.share_code : null,
  };
}

// A shared game's link carries a random code of twelve letters, digits, dashes and underscores.
export function validShareCode(code) {
  return typeof code === "string" && /^[A-Za-z0-9_-]{12}$/.test(code);
}

// The address a friend opens to get the game: the site itself, with the game's code.
export function shareLink(code, origin) {
  return `${origin}/?game=${code}`;
}

// What an address says about a shared game: nothing (null), the game's code, or `{ code: null }` for a link that
// names a game but lost part of its code on the way. A link pasted in a chat often picks up the full stop or the
// bracket that followed it, so those are taken off first.
export function sharedLinkIn(search) {
  try {
    const raw = new URLSearchParams(search).get("game");
    if (raw === null) return null;
    const code = raw.trim().replace(/[.,;:!?)\]>"'»”’]+$/u, "");
    return { code: validShareCode(code) ? code : null };
  } catch {
    return null;
  }
}

// The code of a shared game in an address's query string, or null.
export function sharedCodeIn(search) {
  return sharedLinkIn(search)?.code ?? null;
}

// A shared game as a friend receives it: the draft it becomes in their builder, not linked to anyone's saved copy,
// so saving it adds a copy to their own games. Returns null when this build cannot play it.
export function draftFromShared(value) {
  if (!value || typeof value !== "object" || !savableFormats.includes(value.format) || !hasGameShape(value.format, value.game)) {
    return null;
  }
  const language = isLanguage(value.game.language) ? value.game.language : isLanguage(value.language) ? value.language : "en";
  const game = { ...gameContent(value.format, value.game), language };
  return { format: value.format, title: game.title, language, draft: { game } };
}

// A saved game opened into the builder: the draft it becomes, linked to its row so later changes update it.
// Returns null when the saved game cannot be played by this build.
export function draftFromSaved(row) {
  const entry = savedGameEntry(row);
  if (!entry || !row.game || typeof row.game !== "object" || !hasGameShape(entry.format, row.game)) return null;
  const game = { ...gameContent(entry.format, row.game), language: isLanguage(row.game.language) ? row.game.language : entry.language };
  const brief = row.brief && typeof row.brief === "object" && !Array.isArray(row.brief) ? row.brief : {};
  const owner = typeof row.user_id === "string" && uuid.test(row.user_id) ? row.user_id : null;
  const draft = { game, ...(owner ? { saved: { id: entry.id, owner, stamp: gameStamp(entry.format, game) } } : {}) };
  for (const field of ["topic", "notes", "difficulty", ...(entry.format === yearFormat ? ["country", "place"] : [])]) if (typeof brief[field] === "string") draft[field] = brief[field];
  if (Array.isArray(brief.topics)) draft.topics = brief.topics;
  if (entry.format === yearFormat && Array.isArray(brief.areas)) draft.areas = brief.areas;
  if (owner) draft.saved.briefStamp = briefStamp(entry.format, draft);
  return { format: entry.format, draft };
}
