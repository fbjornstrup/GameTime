// Writes real games with the AI and prints them, so a change to the brief in server/generate.mjs can be read
// against what the model does with it before it is kept.
//
//   node scripts/sample-games.mjs board:mixed:en:Geography "board:hard:da:Historie|Mad" quiz:mixed:en:Space
//
// A case is format:difficulty:language:topic. A Jeopardy board takes up to five topics, separated by "|".
// Add "::notes" for facts about the group. The key is read from OPENAI_API_KEY (and OPENAI_MODEL names
// another model); where a network proxy adds the key by itself, any value will do.
//
// board:mixed:en:@facts.txt and quiz:easy:da:@facts.txt build the game from the host's own facts: the file after
// "@" is what the host would paste into "Your own facts". How many items stand on those facts is printed too.
//
// truth-dare:mixed:en plays eight turns of Truth or Dare, each told the prompts before it, as the game does.
//
// year:mixed:da:DK writes the New Year's quiz for a table from Denmark: the last part is where the players are from,
// a country's code or any name, or nothing for the whole world.
//
// --raw also prints every part as the model returned it, in the order it was asked for, with how long it took
// and what a second try was told. For a Top 10 round that is every entry with the figure it is ranked by.
//
// --check sends each trivia game on to the second reading, as the builder does, and prints what it would note
// or change; with --raw also the figures and rivals the checker wrote down for a Top 10 list.
//
// --rounds 8 asks for a Top 10 game of that many rounds, one to ten, where the builder's stepper would.
//
// --plain writes and checks a Top 10 game without the web search, from what the model knows, for a comparison.
import { readFileSync, writeFileSync } from "node:fs";
import { handleGenerate } from "../server/generate.mjs";
import { boardSize } from "../src/game.mjs";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args.splice(outIndex, 2)[1] : null;
const rawIndex = args.indexOf("--raw");
const raw = rawIndex >= 0 && args.splice(rawIndex, 1).length > 0;
const roundsIndex = args.indexOf("--rounds");
const listRounds = roundsIndex >= 0 ? Number(args.splice(roundsIndex, 2)[1]) : undefined;
const checkIndex = args.indexOf("--check");
const checked = checkIndex >= 0 && args.splice(checkIndex, 1).length > 0;
const plainIndex = args.indexOf("--plain");
const search = !(plainIndex >= 0 && args.splice(plainIndex, 1).length > 0);
if (!args.length) {
  console.error("Give at least one case, such as board:mixed:en:Geography");
  process.exit(1);
}

function request(body) {
  return new Request("http://localhost/api/generate", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

// A New Year's quiz says how hard each question was planned to be, 1 to 3 (`steps`), which is what it is worth.
function print(format, game) {
  const steps = game.steps;
  const lines = [`Title: ${game.title}`];
  if (format === "board") {
    const size = boardSize(game);
    for (const { name, items } of game.categories) {
      lines.push("", `  ${name}`);
      items.slice(0, size).forEach(({ question, answer }, row) => lines.push(`    ${(row + 1) * 100}  ${question}  →  ${answer}`));
    }
    if (game.final) lines.push("", `  Final (${game.final.category})  ${game.final.question}  →  ${game.final.answer}`);
  } else if (format === "quiz" || format === "year") {
    game.items.forEach(({ question, options, correct, story }, index) => lines.push(`  ${index + 1}. ${steps ? `[step ${steps[index]}] ` : ""}${question}`,
      `     ${options.map((option, place) => `${place === correct ? "*" : " "}${option}`).join("  |  ")}`, ...(story ? [`     ${story}`] : [])));
  } else if (format === "connection") {
    game.items.forEach(({ clues, answer }, index) => lines.push(`  ${index + 1}. ${clues.join("  ·  ")}  →  ${answer}`));
  } else if (format === "top10") {
    game.items.forEach(({ question, source, answers, outside }, index) => lines.push("", `  ${index + 1}. ${question}`,
      ...answers.map((entry, place) => `     ${String(place + 1).padStart(2)}  ${entry}`),
      ...(outside.length ? [`     just outside: ${outside.join(", ")}`] : []), `     source: ${source || "(none)"}`));
  } else {
    game.items.forEach(({ prompt }, index) => lines.push(`  ${index + 1}. ${prompt}`));
  }
  return lines.join("\n");
}

// Passes every request on and notes down what came back.
function recorder(notes) {
  return async (url, options) => {
    const asked = JSON.parse(options.body);
    const started = Date.now();
    const response = await fetch(url, options);
    const entry = { name: asked.text?.format?.name, seconds: Math.round((Date.now() - started) / 1000), status: response.status,
      input: JSON.parse(asked.input) };
    notes.push(entry);
    try {
      const payload = await response.clone().json();
      entry.tokens = payload.usage?.output_tokens;
      entry.reasoning = payload.usage?.output_tokens_details?.reasoning_tokens;
      entry.state = payload.status;
      entry.searches = (payload.output ?? []).filter((part) => part.type === "web_search_call").map((part) => part.action?.query ?? part.action?.type ?? "?");
      const output = payload.output?.flatMap((part) => part.content ?? []).find((part) => part.type === "output_text")?.text;
      entry.draft = output && JSON.parse(output);
    } catch {
      // What could not be read is printed as it is.
    }
    return response;
  };
}

function printRaw(notes) {
  const lines = ["", "  Parts as they were written:"];
  for (const { name, seconds, status, state, tokens, reasoning, searches, input, draft } of notes) {
    const told = ["subject", "kind", "area", "side", "sides", "taken", "otherHalf"].filter((key) => input[key]?.length)
      .map((key) => `${key}: ${[input[key]].flat().join(" / ")}`).join(" · ");
    lines.push("", `  [${name}] ${seconds} s · ${status} ${state ?? ""} · ${tokens ?? "?"} tokens, ${reasoning ?? "?"} of them reasoning${told ? ` · ${told}` : ""}`);
    if (searches?.length) lines.push(`    searched ${searches.length}: ${searches.join(" | ")}`);
    if (!draft) continue;
    // The facts the AI listed from material that runs on, before anything was written from them.
    if (name === "own_facts") (draft.facts ?? []).forEach((fact, index) => lines.push(`    ${index + 1}. ${fact}`));
    if (draft.title) lines.push(`    title: ${draft.title}`);
    if (draft.name) lines.push(`    name: ${draft.name}`);
    if (draft.final) lines.push(`    final (${draft.final.category}): ${draft.final.question}  →  ${draft.final.answer}`);
    // A Top 10 game's plan: the ranking named for every round, and the subject it is to stay on.
    // A subject the plan calls settled for good is written from memory, without a search: it is marked "(settled)".
    if (name?.endsWith("top10_plan")) lines.push(`    subjects: ${(draft.subjects ?? []).map((subject, index) => `${subject}${draft.settled?.[index] ? " (settled)" : ""}`).join(" · ")}`);
    if (draft.round) {
      const places = (list) => (list ?? []).map(({ entry, figure }) => `${entry} (${figure})`).join(" · ");
      const listed = new Set((draft.round.ranked ?? []).map(({ entry }) => entry));
      lines.push(`    subject: ${draft.subject ?? ""}${draft.round.holds === false ? " · DOES NOT HOLD" : ""}`, `    ${draft.round.question}`, `      ${places(draft.round.ranked)}`,
        `      rest of the field: ${places((draft.round.field ?? []).filter(({ entry }) => !listed.has(entry))) || "none"}`);
    }
    for (const result of name?.endsWith("top10_check") ? draft.results ?? [] : []) {
      lines.push(`    ${result.verdict}: ${result.item?.question ?? ""}`, `      figures: ${(result.figures ?? []).join(" · ")}`,
        `      rivals: ${(result.rivals ?? []).map(({ entry, figure }) => `${entry} (${figure})`).join(" · ") || "none"}`,
        `      doubt: ${result.doubt ?? ""}`);
    }
    for (const item of name?.endsWith("top10_check") ? [] : draft.items ?? draft.results ?? []) {
      lines.push(`    ${item.knows === undefined ? "" : `knows ${String(item.knows).padStart(3)}  `}${item.question ?? item.clues?.join(" · ") ?? JSON.stringify(item)}  →  ${
        item.options ? item.options[item.correct] : item.answer}`);
    }
  }
  return lines.join("\n");
}

// Eight turns of Truth or Dare: two truths, then a dare, as a table tends to choose.
async function turns(difficulty, language, notes) {
  const rounds = 8;
  const used = [];
  const lines = [];
  for (let round = 1; round <= rounds; round++) {
    const choice = round % 3 === 0 ? "dare" : "truth";
    const reply = await handleGenerate(request({ format: "truth-dare", choice, difficulty, language, notes, used, round, rounds }), {
      apiKey: process.env.OPENAI_API_KEY || "added-by-the-proxy", model: process.env.OPENAI_MODEL,
    });
    const result = await reply.json();
    if (!reply.ok || !result.prompt) {
      lines.push(`  ${round}. ${choice}: FAILED ${reply.status}: ${result.code} · ${result.error}`);
      continue;
    }
    used.push(result.prompt);
    lines.push(`  ${round}. ${choice}: ${result.prompt}`);
  }
  return lines.join("\n");
}

// The second reading of a finished game, as the builder asks for it.
async function secondReading(format, game, language, notes, parts, country, material) {
  const began = Date.now();
  const reply = await handleGenerate(request({ format, check: { game }, notes, language, ...(country ? { country } : {}), ...(material ? { material } : {}) }), {
    apiKey: process.env.OPENAI_API_KEY || "added-by-the-proxy", model: process.env.OPENAI_MODEL, search,
    ...(raw ? { fetcher: recorder(parts) } : {}),
  });
  const result = await reply.json();
  if (!reply.ok) return `  Second reading FAILED ${reply.status}: ${result.code} · ${result.error}`;
  const lines = [`  Second reading (${Math.round((Date.now() - began) / 1000)} s): read ${result.checked} of ${result.total}, ${result.fixes.length} noted`];
  for (const { index, note, item } of result.fixes) {
    lines.push(`    ${index + 1}: ${item ? "changed" : "note only"} — ${note}`);
    if (item?.answers) lines.push(`       ${item.question}`, `       ${item.answers.map((entry, place) => `${place + 1} ${entry}`).join(" · ")}${
      item.outside?.length ? ` ‖ ${item.outside.join(", ")}` : ""}`);
    else if (item) lines.push(`       ${JSON.stringify(item)}`);
  }
  return lines.join("\n");
}

async function sample(spec) {
  const [head, notes = ""] = spec.split("::");
  const [format, difficulty = "mixed", language = "en", ...rest] = head.split(":");
  if (format === "truth-dare") {
    const began = Date.now();
    const played = await turns(difficulty, language, notes).catch((issue) => `FAILED: ${issue?.message ?? issue}`);
    return `=== ${spec}  (${Math.round((Date.now() - began) / 1000)} s)\n${played}\n`;
  }
  const topic = rest.join(":");
  const topics = topic.split("|").map((entry) => entry.trim()).filter(Boolean);
  // A game from the host's own facts has no topic: the facts are the game.
  const material = topic.startsWith("@") ? readFileSync(topic.slice(1), "utf8") : "";
  const body = { format, difficulty, language, notes,
    ...(material ? { topic: "", material } : format === "board" ? { topics, topic: topics.join(", ") } : format === "year" ? { country: topic.trim() } : { topic }),
    ...(format === "top10" && listRounds !== undefined ? { rounds: listRounds } : {}) };
  const started = Date.now();
  let text;
  const parts = [];
  try {
    const reply = await handleGenerate(request(body), {
      apiKey: process.env.OPENAI_API_KEY || "added-by-the-proxy", model: process.env.OPENAI_MODEL, search,
      ...(raw ? { fetcher: recorder(parts) } : {}),
    });
    const result = await reply.json();
    text = reply.ok && result.game ? print(format, result.game) : `FAILED ${reply.status}: ${result.code} · ${result.error}`;
    if (reply.ok && Number.isInteger(result.built)) text += `\n\n  Built on the host's facts: ${result.built}`;
    if (checked && reply.ok && result.game) text += `\n\n${await secondReading(format, result.game, language, notes, parts, body.country, material)}`;
  } catch (issue) {
    text = `FAILED: ${issue?.message ?? issue}`;
  }
  return `=== ${spec}  (${Math.round((Date.now() - started) / 1000)} s)\n${text}\n${raw ? `${printRaw(parts)}\n` : ""}`;
}

const report = (await Promise.all(args.map(sample))).join("\n");
if (out) writeFileSync(out, report);
console.log(report);
