import assert from "node:assert/strict";
import test from "node:test";
import { handleGenerate } from "../server/generate.mjs";
import { samples } from "../src/samples.mjs";

function request(data) {
  return new Request("http://localhost/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}

function reply(value) {
  return Response.json({
    status: "completed",
    output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(value) }] }],
  });
}

const settings = { apiKey: "test-key", timeoutMs: 20 };
const input = { format: "quiz", topic: "Movie night", difficulty: "mixed", notes: "" };

test("all formats return complete validated drafts", async () => {
  for (const format of ["board", "quiz", "connection", "likely", "never"]) {
    const response = await handleGenerate(request({ ...input, format }), {
      ...settings,
      fetcher: async () => reply(samples[format]),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { game: samples[format] });
  }
});

test("the party schema supports replacing a single card without sending a roster", async () => {
  const replacement = { prompt: "turn an elevator ride into a tiny dance party" };
  const response = await handleGenerate(request({
    ...input,
    format: "likely",
    roster: ["Name kept on device"],
    replace: { game: samples.likely, index: 3, instruction: "Make this one about music" },
  }), {
    ...settings,
    fetcher: async (_url, requestOptions) => {
      const requestBody = JSON.parse(requestOptions.body);
      assert.equal(requestBody.input.includes("Name kept on device"), false);
      assert.deepEqual(requestBody.text.format.schema.required, ["prompt"]);
      return reply(replacement);
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { item: replacement });
});

test("rewriting a party card cannot turn it into a duplicate of another card", async () => {
  const duplicate = samples.never.items[1].prompt.toUpperCase().replace(/ /g, "  ");
  const response = await handleGenerate(request({
    ...input,
    format: "never",
    replace: { game: samples.never, index: 0, instruction: "Ask about the bathroom" },
  }), { ...settings, fetcher: async () => reply({ prompt: duplicate }) });
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /different card/);
});

test("a valid single-item response returns just the requested replacement", async () => {
  const replacement = { question: "Which planet?", options: ["Mars", "Earth", "Venus", "Jupiter"], correct: 2 };
  const response = await handleGenerate(request({
    ...input,
    replace: { game: samples.quiz, index: 2, instruction: "Ask about planets" },
  }), { ...settings, fetcher: async () => reply(replacement) });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { item: replacement });
});

const repetitiveNever = {
  title: "Too Much Running",
  items: ["through a sprinkler", "for a bus", "in the rain", "around a park", "to a shop", "up a hill",
    "down a beach", "past my stop", "into a friend", "across a field", "in fancy dress", "with a suitcase"]
    .map((ending, index) => ({ prompt: `${index % 2 ? "Run" : "run"} ${ending}` })),
};

test("a repetitive Never Have I Ever deck is regenerated before returning it", async () => {
  let calls = 0;
  const response = await handleGenerate(request({ ...input, format: "never", topic: "Funny holidays", notes: "Our snack suitcase" }), {
    ...settings,
    fetcher: async () => reply(calls++ === 0 ? repetitiveNever : samples.never),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { game: samples.never });
  assert.equal(calls, 2);
});

test("a still-repetitive deck stops after one retry", async () => {
  let calls = 0;
  const response = await handleGenerate(request({ ...input, format: "never" }), {
    ...settings,
    fetcher: async () => { calls++; return reply(repetitiveNever); },
  });
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /variety|varied/i);
  assert.equal(calls, 2);
});

test("rewriting a card avoids adding another repeated opening verb", async () => {
  const game = structuredClone(samples.never);
  game.items[1].prompt = "run for a bus";
  game.items[2].prompt = "run into a neighbour on holiday";
  const response = await handleGenerate(request({ ...input, format: "never",
    replace: { game, index: 0, instruction: "A different holiday story" },
  }), { ...settings, fetcher: async () => reply({ prompt: "run through a sprinkler" }) });
  assert.equal(response.status, 502);
});

test("a structurally incomplete AI draft is rejected", async () => {
  const response = await handleGenerate(request(input), {
    ...settings,
    fetcher: async () => reply({ title: "Short draft", items: [] }),
  });
  assert.equal(response.status, 502);
  assert.equal(typeof (await response.json()).error, "string");
});

test("a timeout returns a retryable failure and a missing key leaves samples available", async () => {
  const fetcher = async () => { throw new DOMException("Timed out", "TimeoutError"); };
  assert.equal((await handleGenerate(request(input), { ...settings, fetcher })).status, 504);
  assert.equal((await handleGenerate(request(input), { apiKey: "" })).status, 503);
});

test("an unknown format is rejected before making a provider request", async () => {
  let providerCalls = 0;
  const response = await handleGenerate(request({ ...input, format: "other" }), {
    ...settings,
    fetcher: async () => { providerCalls++; return reply(samples.quiz); },
  });
  assert.equal(response.status, 400);
  assert.equal(providerCalls, 0);
});

test("Truth or Dare generates the chosen prompt with the vibe and notes but no roster", async () => {
  for (const choice of ["truth", "dare"]) {
    const prompt = choice === "truth" ? "Which snack deserves its own award at your road-trip reunion?"
      : "Give the emergency snack bag a dramatic weather forecast.";
    const response = await handleGenerate(request({
      format: "truth-dare", choice, difficulty: "hard", notes: "We travel with an emergency snack bag.",
      used: ["An earlier prompt"], friends: ["Local roster only"],
    }), {
      ...settings,
      fetcher: async (_url, requestOptions) => {
        const body = JSON.parse(requestOptions.body);
        assert.deepEqual(JSON.parse(body.input), {
          choice, vibe: "Chaotic", notes: "We travel with an emergency snack bag.", used: ["An earlier prompt"],
        });
        assert.deepEqual(body.text.format.schema.required, ["prompt"]);
        return reply({ prompt: choice === "dare" ? `Dare: ${prompt}` : prompt });
      },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { prompt });
  }
});

test("Truth or Dare rejects unknown choices and a repeated prompt", async () => {
  const base = { format: "truth-dare", difficulty: "mixed", notes: "", used: ["Make up a snack jingle."] };
  assert.equal((await handleGenerate(request({ ...base, choice: "unknown" }), settings)).status, 400);
  const response = await handleGenerate(request({ ...base, choice: "dare" }), {
    ...settings,
    fetcher: async () => reply({ prompt: "Make up a snack jingle!" }),
  });
  assert.equal(response.status, 502);
});

test("malformed settings are rejected before making a provider request", async () => {
  let providerCalls = 0;
  const fetcher = async () => { providerCalls++; return reply(samples.quiz); };
  const truthTurn = { format: "truth-dare", difficulty: "mixed", notes: "", used: [] };
  for (const data of [
    { ...input, format: ["quiz"] },
    { ...truthTurn, choice: ["truth"] },
    { ...input, replace: { game: {}, index: 0, instruction: "" } },
    { ...input, replace: { game: samples.board, index: 0, instruction: "" } },
    { ...input, format: "never", replace: { game: { title: "Deck", items: [] }, index: 0, instruction: "" } },
  ]) {
    assert.equal((await handleGenerate(request(data), { ...settings, fetcher })).status, 400, JSON.stringify(data).slice(0, 60));
  }
  assert.equal(providerCalls, 0);
});

test("a rewrite accepts a draft with blank fields and sends only the draft's own content", async () => {
  const game = structuredClone(samples.connection);
  game.items[4] = { clues: ["", "", ""], answer: "" };
  game.items[0].device = "Kept on this device";
  game.owner = "Kept on this device";
  const replacement = { clues: ["Crust", "Sauce", "Mozzarella"], answer: "Pizza" };
  const response = await handleGenerate(request({
    ...input, format: "connection",
    replace: { game, index: 4, instruction: "Something about food", session: "Kept on this device" },
  }), {
    ...settings,
    fetcher: async (_url, requestOptions) => {
      const sent = JSON.parse(JSON.parse(requestOptions.body).input);
      assert.deepEqual(Object.keys(sent.replace), ["game", "index", "instruction"]);
      assert.deepEqual(sent.replace.game.items[4], { clues: ["", "", ""], answer: "" });
      assert.deepEqual(sent.replace.game.items[0], samples.connection.items[0]);
      assert.equal(requestOptions.body.includes("Kept on this device"), false);
      return reply(replacement);
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { item: replacement });
});

test("a blank model setting uses the default model", async () => {
  for (const [model, expected] of [["", "gpt-5.4-mini"], [undefined, "gpt-5.4-mini"], ["gpt-custom", "gpt-custom"]]) {
    const response = await handleGenerate(request(input), {
      ...settings, model,
      fetcher: async (_url, requestOptions) => {
        assert.equal(JSON.parse(requestOptions.body).model, expected);
        return reply(samples.quiz);
      },
    });
    assert.equal(response.status, 200);
  }
});
