// One request to the AI service, and the ways the game's writers wait for it: a slow part asked for twice, a
// second try that never costs the first, and the time a hosted request is given. Shared by server/generate.mjs
// and server/year.mjs.
const defaultModel = "gpt-6-luna";
export const text = { type: "string" };
export const tuple = (items, count) => ({ type: "array", items, minItems: count, maxItems: count });
export const object = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
// `code` names the message, so the game can show it in the player's language.
export function error(message, status, code) {
  return Response.json({ error: message, code }, { status });
}

// What a host is told when the AI has no room: the service says so, or the visitor's allowance is used up.
export const busy = () => error("AI is busy or has reached its limit. Try again shortly.", 429, "busy");

// How many times a request that looks a list up may search the web or open a page. Most Top 10 rounds take two or
// three; the few that took six or eight were also the ones that took most of a minute, and every search is paid for.
// Two was tried, to save money: a round on the Eurovision final then could not read the places below tenth, and
// wrote the final of 2024 from memory instead.
export const maxSearches = 4;

// One request to the AI service: what it wrote, or the refusal to pass on to the host.
// A request uses the web in one of two ways, both called `search`. A number is how many searches a request may
// make that cannot be written without them: the New Year's quiz, for a country whose year the game does not know.
// An object is a second version of the request that is allowed to search (its own instructions and limit, and
// if it likes how many `searches` and how much of a page it reads, `context`), and that version is the one sent
// while searching works: a Top 10 round, whose list is then of this year, or a part of a quiz. There the
// search is an extra and never costs a game: when the service turns the request down, the same thing is asked for
// without it, from what the model knows. A model or an account without web search turns every such request down,
// so the rest of this game's requests do not try again. "Too many requests" is of the moment (what a search reads
// counts towards the account's limit a minute, and three games written at once went over it), so there only that
// one request goes without. `search: false` here writes everything of that second kind without the web.
export function provider({ apiKey, model, fetcher, signal, search: allowed = true }) {
  let searching = allowed;
  const send = ({ instructions: task, input: content, name, schema, limit, effort }, tool, searches) => fetcher("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    signal,
    body: JSON.stringify({
      // An empty OPENAI_MODEL setting means "use the default", like a missing one.
      model: model || defaultModel,
      store: false,
      instructions: task,
      input: JSON.stringify(content),
      // The model's own reasoning counts towards this limit, and is several times the size of what it writes.
      max_output_tokens: limit,
      // Only a plan asks for less thought than the model's own level, or for none: it names subjects and states no facts.
      ...(effort ? { reasoning: { effort } } : {}),
      ...(tool ? { tools: [tool], max_tool_calls: searches } : {}),
      text: { format: { type: "json_schema", name, strict: true, schema } },
    }),
  });
  return async ({ search, ...asked }) => {
    const web = searching && search && typeof search === "object" ? { ...asked, ...search } : null;
    let response = web ? await send(web, { type: "web_search", ...(web.context ? { search_context_size: web.context } : {}) }, web.searches ?? maxSearches)
      // The New Year's quiz reads little of each page it finds: it wants what happened, not a whole table.
      : typeof search === "number" ? await send(asked, { type: "web_search", search_context_size: "low" }, search)
      : await send(asked);
    if (web && !response.ok) {
      if (response.status !== 429) searching = false;
      response = await send(asked);
    }
    if (response.status === 429) return { refusal: busy() };
    if (!response.ok) return { refusal: error("AI is unavailable right now. Try again or use Surprise me.", 502, "unavailable") };
    const payload = await response.json();
    const output = payload.output?.flatMap((entry) => entry.content ?? [])
      .find((entry) => entry.type === "output_text")?.text;
    if (payload.status !== "completed" || !output) {
      return { refusal: error("AI couldn’t finish this game. Try a different topic or try again.", 502, "unfinished") };
    }
    return { draft: JSON.parse(output) };
  };
}

// Now and then the model thinks one part over for most of a minute while the others are back in twenty
// seconds: a Japanese board failed whole because one category was still being written when the time ran
// out. A part that is not back after `after` ms is asked for once more beside the first request, and
// whichever of the two comes back first with something usable is taken.
export async function hedged(run, after, good) {
  let timer;
  const slow = Symbol("slow");
  const first = run();
  const early = await Promise.race([first, new Promise((resolve) => { timer = setTimeout(resolve, after, slow); })])
    .finally(() => clearTimeout(timer));
  if (early !== slow) return early;
  const both = [first, run()];
  return new Promise((resolve, reject) => {
    let left = both.length;
    let unusable;
    both.forEach((attempt) => attempt.then((result) => {
      if (good(result)) return resolve(result);
      unusable ??= result;
      if (--left === 0) resolve(unusable);
    }, reject));
  });
}

// The first of several attempts that comes back with something usable, or null when none does.
export function firstGood(attempts, good) {
  return new Promise((resolve) => {
    let left = attempts.length;
    if (!left) resolve(null);
    attempts.forEach((attempt) => attempt.then((result) => (good(result) ? resolve(result) : null), () => null)
      .finally(() => { if (--left === 0) resolve(null); }));
  });
}

// The time a request may take, and the signal that ends it: the limit, or the player leaving.
// A second try must never cost the game it is meant to improve: it gets what is left of the time,
// and when it is not back by then the first version stands. Resolves to null when the time runs out.
export function withinTime(promise, ms) {
  let timer;
  const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
// The time a second try may take, or 0 when there is too little left to start one.
export function timeForAnother(started, budget) {
  const left = budget - (Date.now() - started) - Math.min(3_000, budget * 0.1);
  return left >= Math.min(12_000, budget * 0.25) ? left : 0;
}

export function deadline(request, budget) {
  const timeout = AbortSignal.timeout(budget);
  return request.signal && AbortSignal.any ? AbortSignal.any([request.signal, timeout]) : timeout;
}
