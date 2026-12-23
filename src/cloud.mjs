import { accountConfig, accountKey, maxSavedGames } from "./account.mjs";

// The Supabase client is fetched the first time it is needed (someone opens the account panel, saves a game, or
// comes back signed in), so a visit that never signs in does not load it.
let pending = null;

export function cloud() {
  pending ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(accountConfig.url, accountConfig.key, {
    auth: { storageKey: accountKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })).catch((issue) => {
    pending = null;
    throw issue;
  });
  return pending;
}

// Whether this browser may have a session to restore: a stored one, or a link from an email.
export function mayBeSignedIn() {
  try {
    if (localStorage.getItem(accountKey)) return true;
  } catch { /* Storage blocked: nobody can have stayed signed in. */ }
  return /access_token=|error_description=/.test(window.location.hash);
}

function check({ data, error }) {
  if (error) throw error;
  return data;
}

export async function currentUser() {
  const { auth } = await cloud();
  return check(await auth.getSession()).session?.user ?? null;
}

export async function signIn(email, password) {
  const { auth } = await cloud();
  return check(await auth.signInWithPassword({ email: email.trim(), password })).user;
}

// Returns the new account's session, or none when the project asks people to confirm their email first.
export async function signUp(email, password) {
  const { auth } = await cloud();
  const data = check(await auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } }));
  return { user: data.user, signedIn: Boolean(data.session) };
}

// Sends the link that lets someone choose a new password. Supabase answers the same whether the address has an
// account or not, so nobody can find out who has one.
export async function sendPasswordLink(email) {
  const { auth } = await cloud();
  check(await auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/` }));
}

// Gives the account signed in a new password.
export async function changePassword(password) {
  const { auth } = await cloud();
  check(await auth.updateUser({ password }));
}

export async function signOut() {
  const { auth } = await cloud();
  // Signing out on this device always works, even when the server cannot be reached.
  const { error } = await auth.signOut();
  if (error) await auth.signOut({ scope: "local" });
}

export async function onAccountChange(listen) {
  const { auth } = await cloud();
  const { data } = auth.onAuthStateChange((_event, session) => listen(session?.user ?? null));
  return () => data.subscription.unsubscribe();
}

const listed = "id, user_id, format, title, language, updated_at, share_code";

export async function listGames() {
  const client = await cloud();
  return check(await client.from("saved_games").select(listed).order("updated_at", { ascending: false }).limit(maxSavedGames));
}

export async function loadGame(id) {
  const client = await cloud();
  return check(await client.from("saved_games").select(`${listed}, game, brief`).eq("id", id).maybeSingle());
}

// Saves a game as a new row, or over the row it was saved as before. A row that is gone, or belongs to another
// account, is not reachable here, so the game is then saved as a new one.
export async function storeGame(row, id) {
  const client = await cloud();
  if (id) {
    const updated = check(await client.from("saved_games").update(row).eq("id", id).select(listed));
    if (updated.length) return updated[0];
  }
  return check(await client.from("saved_games").insert(row).select(listed).single());
}

export async function removeGame(id) {
  const client = await cloud();
  check(await client.from("saved_games").delete().eq("id", id));
}

// Gives one of the account's games a link, or returns the link code it already has.
export async function shareGame(id) {
  const client = await cloud();
  return check(await client.rpc("share_saved_game", { game_id: id }));
}

// Turns a game's link off: whoever has it can no longer open the game.
export async function stopSharing(id) {
  const client = await cloud();
  check(await client.from("saved_games").update({ share_code: null }).eq("id", id));
}

// The game behind a shared link: its format, title, language and content, or null when the link is off.
// Anyone may read it, signed in or not.
export async function sharedGame(code) {
  const client = await cloud();
  return check(await client.rpc("shared_game", { code }));
}

// Deletes the signed-in account and, with it, every game it saved.
export async function deleteAccount() {
  const client = await cloud();
  check(await client.rpc("delete_my_account"));
  await client.auth.signOut({ scope: "local" });
}

// Whether the signed-in account may open the admin panel.
export async function isAdmin() {
  const client = await cloud();
  return check(await client.rpc("is_admin")) === true;
}

// Makes the signed-in account an admin with the one-time code from an invite link. False for a code that has
// been used or has run out.
export async function claimAdmin(code) {
  const client = await cloud();
  return check(await client.rpc("claim_admin", { code })) === true;
}

// The admin panel's numbers for the last `days` days, counted in the time zone given.
export async function siteOverview(days, zone) {
  const client = await cloud();
  return check(await client.rpc("site_overview", { days, zone }));
}

const feedbackColumns = "id, created_at, kind, message, contact, context, done_at";

// The messages visitors sent, newest first. Only an admin gets any.
export async function listFeedback() {
  const client = await cloud();
  return check(await client.from("feedback").select(feedbackColumns).order("created_at", { ascending: false }).limit(300));
}

export async function markFeedback(id, done) {
  const client = await cloud();
  check(await client.from("feedback").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id));
}

export async function removeFeedback(id) {
  const client = await cloud();
  check(await client.from("feedback").delete().eq("id", id));
}
