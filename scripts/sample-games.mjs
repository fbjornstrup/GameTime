// Writes real games with the AI and prints them, so a change to the brief in server/generate.mjs can be read
// against what the model does with it before it is kept.
//
//   node scripts/sample-games.mjs board:mixed:en:Geography "board:hard:da:Historie|Mad" quiz:mixed:en:Space
//
// A case is format:difficulty:language:topic. A Jeopardy board takes up to five topics, separated by "|".
// Add "::notes" for facts about the group. The key is read from OPENAI_API_KEY (and OPENAI_MODEL names
// another model); where a network proxy adds the key by itself, any value will do.
import { writeFileSync } from "node:fs";
import { handleGenerate } from "../server/generate.mjs";
import { boardSize } from "../src/game.mjs";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args.splice(outIndex, 2)[1] : null;
if (!args.length) {
  console.error("Give at least one case, such as board:mixed:en:Geography");
  process.exit(1);
}

function request(body) {
  return new Request("http://localhost/api/generate", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

function print(format, game) {
  const lines = [`Title: ${game.title}`];
  if (format === "board") {
    const size = boardSize(game);
    for (const { name, items } of game.categories) {
      lines.push("", `  ${name}`);
      items.slice(0, size).forEach(({ question, answer }, row) => lines.push(`    ${(row + 1) * 100}  ${question}  →  ${answer}`));
    }
    if (game.final) lines.push("", `  Final (${game.final.category})  ${game.final.question}  →  ${game.final.answer}`);
  } else if (format === "quiz") {
    game.items.forEach(({ question, options, correct }, index) => lines.push(`  ${index + 1}. ${question}`,
      `     ${options.map((option, place) => `${place === correct ? "*" : " "}${option}`).join("  |  ")}`));
  } else if (format === "connection") {
    game.items.forEach(({ clues, answer }, index) => lines.push(`  ${index + 1}. ${clues.join("  ·  ")}  →  ${answer}`));
  } else {
    game.items.forEach(({ prompt }, index) => lines.push(`  ${index + 1}. ${prompt}`));
  }
  return lines.join("\n");
}

async function sample(spec) {
  const [head, notes = ""] = spec.split("::");
  const [format, difficulty = "mixed", language = "en", ...rest] = head.split(":");
  const topic = rest.join(":");
  const topics = topic.split("|").map((entry) => entry.trim()).filter(Boolean);
  const body = { format, difficulty, language, notes,
    ...(format === "board" ? { topics, topic: topics.join(", ") } : { topic }) };
  const started = Date.now();
  let text;
  try {
    const reply = await handleGenerate(request(body), {
      apiKey: process.env.OPENAI_API_KEY || "added-by-the-proxy", model: process.env.OPENAI_MODEL,
    });
    const result = await reply.json();
    text = reply.ok && result.game ? print(format, result.game) : `FAILED ${reply.status}: ${result.code} · ${result.error}`;
  } catch (issue) {
    text = `FAILED: ${issue?.message ?? issue}`;
  }
  return `=== ${spec}  (${Math.round((Date.now() - started) / 1000)} s)\n${text}\n`;
}

const report = (await Promise.all(args.map(sample))).join("\n");
if (out) writeFileSync(out, report);
console.log(report);
