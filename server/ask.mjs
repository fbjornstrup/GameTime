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

// One request to the AI service: what it wrote, or the refusal to pass on to the host.
export function provider({ apiKey, model, fetcher, signal }) {
  return async ({ instructions: task, input: content, name, schema, limit, effort, search }) => {
    const response = await fetcher("https://api.openai.com/v1/responses", {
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
        // Only a plan asks for less thought than the model's own level: it names subjects and states no facts.
        ...(effort ? { reasoning: { effort } } : {}),
        // Only the New Year's quiz looks things up, for a country whose year the game does not know by itself:
        // `search` is how many searches the model may make.
        ...(search ? { tools: [{ type: "web_search", search_context_size: "low" }], max_tool_calls: search } : {}),
        text: { format: { type: "json_schema", name, strict: true, schema } },
      }),
    });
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
