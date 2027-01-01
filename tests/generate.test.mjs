import assert from "node:assert/strict";
import test from "node:test";
import { handleGenerate, namesRecentYear, readFacts } from "../server/generate.mjs";
import english from "../src/i18n/en.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { partyExamples, partyPrefixes } from "../src/party.mjs";
import { samples } from "../src/samples.mjs";
import { legacyBoard, sequence } from "./legacy.mjs";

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

// Stands in for the AI writing a Jeopardy board, which is asked for in parts: the categories in
// the order they are asked for, and the title with the final clue.
function boardWriter(game = samples.board, bodies = []) {
  let categories = 0;
  return async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    return reply(body.text.format.name === "board_frame" ? { title: game.title, final: game.final }
      : game.categories[categories++ % game.categories.length]);
  };
}

// A half writes one item more than it plays. The stand-in's spare is a good item of its own, put where
// the game leaves one out: last, or first in the harder half of a quiz.
function spareItem(format, part) {
  return format === "quiz"
    ? { question: `Which spare belongs to half ${part + 1}?`, options: [`Spare ${part + 1}`, "A wheel", "A key", "A room"], correct: 0 }
    : { clues: [`Tyre ${part + 1}`, `Key ${part + 1}`, `Room ${part + 1}`], answer: `Spares of half ${part + 1}` };
}

function halfItems(format, game, part) {
  const size = game.items.length / 2;
  const own = game.items.slice(part * size, (part + 1) * size);
  return format === "quiz" && part === 1 ? [spareItem(format, part), ...own] : [...own, spareItem(format, part)];
}

// Stands in for the AI writing a quiz or a connection game, which is asked for as two halves.
function halfWriter(game, bodies = []) {
  return async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    const format = body.text.format.name.split("_")[0];
    const part = body.text.format.name.includes("_first_") ? 0 : 1;
    return reply({ ...(part === 0 ? { title: game.title } : {}), items: halfItems(format, game, part) });
  };
}

// The stand-in that suits a whole game of each format; a deck of cards is written in one piece.
function writer(format, game = samples[format], bodies = []) {
  return format === "board" ? boardWriter(game, bodies) : ["quiz", "connection"].includes(format) ? halfWriter(game, bodies)
    : async (_url, requestOptions) => { bodies.push(JSON.parse(requestOptions.body)); return reply(game); };
}

test("all formats return complete validated drafts", async () => {
  for (const format of ["board", "quiz", "connection", "likely", "never"]) {
    const response = await handleGenerate(request({ ...input, format }), { ...settings, fetcher: writer(format) });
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
  const replacement = { question: "Which planet has the most moons?", options: ["Mars", "Earth", "Saturn", "Mercury"], correct: 2 };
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

test("a timeout returns a retryable failure and a missing key leaves Surprise me available", async () => {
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
  const replacement = { clues: ["Crust", "Filling", "Lattice"], answer: "Pies" };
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
  for (const [model, expected] of [["", "gpt-6-luna"], [undefined, "gpt-6-luna"], ["gpt-custom", "gpt-custom"]]) {
    const response = await handleGenerate(request(input), {
      ...settings, model,
      fetcher: async (url, requestOptions) => {
        assert.equal(JSON.parse(requestOptions.body).model, expected);
        return writer("quiz")(url, requestOptions);
      },
    });
    assert.equal(response.status, 200);
  }
});

const deck = (title, prompts) => ({ title, items: prompts.map((prompt) => ({ prompt })) });

test("a game is written in the language the players chose", async () => {
  for (const { code, english: name } of languages) {
    const response = await handleGenerate(request({ ...input, language: code }), {
      ...settings,
      fetcher: async (url, requestOptions) => {
        const { instructions } = JSON.parse(requestOptions.body);
        assert.equal(instructions.includes(`idiomatic ${name}`), code !== "en", code);
        return writer("quiz")(url, requestOptions);
      },
    });
    assert.equal(response.status, 200, code);
  }
});

test("a request without a language is written in English, and an unknown language is refused", async () => {
  let calls = 0;
  const fetcher = async (url, requestOptions) => {
    calls++;
    assert.doesNotMatch(JSON.parse(requestOptions.body).instructions, /idiomatic/);
    return writer("quiz")(url, requestOptions);
  };
  assert.equal((await handleGenerate(request(input), { ...settings, fetcher })).status, 200);
  for (const language of ["klingon", "EN", "", null, ["da"], 7]) {
    const response = await handleGenerate(request({ ...input, language }), { ...settings, fetcher });
    assert.equal(response.status, 400, JSON.stringify(language));
    assert.equal((await response.json()).code, "settings");
  }
  assert.equal(calls, 2);
});

test("a card game in another language is told the opening its cards complete", async () => {
  for (const format of ["likely", "never"]) {
    for (const { code } of languages) {
      await handleGenerate(request({ ...input, format, language: code }), {
        ...settings,
        fetcher: async (_url, requestOptions) => {
          const { instructions } = JSON.parse(requestOptions.body);
          const english = format === "likely" ? "Who’s most likely to…" : "Never have I ever…";
          assert.equal(instructions.includes(english), code === "en", `${format} ${code}`);
          if (code !== "en") {
            assert.ok(instructions.includes(partyPrefixes[format][code]), `${format} ${code} opening`);
            assert.ok(instructions.includes(partyExamples[format][code]), `${format} ${code} example`);
            assert.doesNotMatch(instructions, /undefined/, `${format} ${code} grammar`);
          }
          return reply(samples[format]);
        },
      });
    }
  }
});

test("a German deck is not judged by its first word, because its verbs come last", async () => {
  const german = deck("Noch nie", [
    "im Aufzug getanzt", "im Regen gepicknickt", "im Kino eingeschlafen", "im Zug den Ausstieg verpasst",
    "im Urlaub den Pass vergessen", "im Supermarkt jemanden verwechselt", "eine Sandburg gebaut",
    "eine Pizza zum Frühstück gegessen", "eine Karaoke-Nacht gewonnen", "einen Kuchen komplett verbrannt",
    "einen Flug fast verpasst", "einen Schlüssel im Kühlschrank gefunden",
  ]);
  let calls = 0;
  const fetcher = async () => { calls++; return reply(german); };
  const written = await handleGenerate(request({ ...input, format: "never", language: "de" }), { ...settings, fetcher });
  assert.equal(written.status, 200);
  assert.equal(calls, 1);

  const rewritten = await handleGenerate(request({ ...input, format: "never", language: "de",
    replace: { game: german, index: 11, instruction: "" },
  }), { ...settings, fetcher: async () => reply({ prompt: "im Schlafanzug eingekauft" }) });
  assert.equal(rewritten.status, 200);

  // The same deck is too repetitive where cards open with their verb.
  const inEnglish = await handleGenerate(request({ ...input, format: "never" }), { ...settings, fetcher });
  assert.equal(inEnglish.status, 502);
  assert.equal((await inEnglish.json()).code, "variety");
});

test("French cards that open with se or s’ are compared by their verb", async () => {
  const french = deck("Soirée entre amis", [
    "se perdre avec un GPS", "se lever à l’aube pour un croissant", "se déguiser pour un simple apéro",
    "s’endormir pendant un film", "s’inviter à un mariage", "oublier son propre anniversaire",
    "chanter sous la douche", "adopter un chat errant", "organiser un pique-nique surprise",
    "rater son train de deux minutes", "collectionner les tasses", "danser sur la table basse",
  ]);
  let calls = 0;
  const varied = await handleGenerate(request({ ...input, format: "likely", language: "fr" }), {
    ...settings, fetcher: async () => { calls++; return reply(french); },
  });
  assert.equal(varied.status, 200);
  assert.equal(calls, 1);

  const repetitive = structuredClone(french);
  ["faire une sieste au bureau", "faire rire tout un wagon", "faire trois desserts d’un coup"]
    .forEach((prompt, index) => { repetitive.items[index].prompt = prompt; });
  calls = 0;
  const retried = await handleGenerate(request({ ...input, format: "likely", language: "fr" }), {
    ...settings, fetcher: async () => reply(calls++ === 0 ? repetitive : french),
  });
  assert.equal(retried.status, 200);
  assert.equal(calls, 2);
});

test("a Truth or Dare prompt in another language loses its leading label", async () => {
  const response = await handleGenerate(request({
    format: "truth-dare", choice: "truth", difficulty: "mixed", notes: "", used: [], language: "ja",
  }), {
    ...settings,
    fetcher: async (_url, requestOptions) => {
      assert.match(JSON.parse(requestOptions.body).instructions, /idiomatic Japanese/);
      return reply({ prompt: "真実：子どものころ、いちばん得意だった遊びは？" });
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { prompt: "子どものころ、いちばん得意だった遊びは？" });
});

test("every refusal the game builder can show has a code with a text in the language files", async () => {
  const code = async (data, options) => (await (await handleGenerate(request(data), options)).json()).code;
  const answer = (response) => ({ ...settings, fetcher: async () => response() });
  const replace = { game: samples.quiz, index: 0, instruction: "" };
  const seen = [
    await code(input, { apiKey: "" }),
    await code({ ...input, difficulty: "impossible" }, settings),
    await code({ ...input, replace: { ...replace, index: 99 } }, settings),
    await code(input, answer(() => new Response("", { status: 429 }))),
    await code(input, answer(() => new Response("", { status: 500 }))),
    await code(input, answer(() => Response.json({ status: "incomplete", output: [] }))),
    await code(input, answer(() => reply({ title: "Short draft", items: [] }))),
    await code({ ...input, replace }, answer(() => reply({ question: "" }))),
    await code({ ...input, format: "never", replace: { game: samples.never, index: 0, instruction: "" } },
      answer(() => reply({ prompt: samples.never.items[1].prompt }))),
    await code(input, answer(() => { throw new DOMException("Timed out", "TimeoutError"); })),
    await code(input, answer(() => { throw new Error("Network down"); })),
  ];
  assert.deepEqual(seen, [
    "key", "settings", "replace", "busy", "unavailable", "unfinished", "incomplete-game", "incomplete-item", "card",
    "timeout", "failed",
  ]);
  for (const name of [...seen, "body", "variety"]) assert.equal(typeof english.ui[`error.${name}`], "string", name);
});

// Sends one request and hands back what went to the AI service.
async function sent(data, options = {}) {
  const bodies = [];
  const whole = !data.replace && data.format !== "truth-dare";
  const response = await handleGenerate(request(data), {
    ...settings,
    ...options,
    fetcher: whole ? writer(data.format, options.draft ?? samples[data.format], bodies) : async (_url, requestOptions) => {
      bodies.push(JSON.parse(requestOptions.body));
      return reply(options.draft ?? samples[data.format]);
    },
  });
  const body = bodies.at(-1);
  return { response, body, bodies, input: body && JSON.parse(body.input) };
}

const partsAsked = (bodies, name) => bodies.filter((body) => body.text.format.name === name)
  .map((body) => ({ ...body, input: JSON.parse(body.input) }));

test("a Jeopardy board is written in six parts at once: five categories, and the title with the final clue", async () => {
  const topics = ["History", "Our trip to Lisbon"];
  const notes = "Jamie ordered five desserts.\nSam cried at Toy Story 3.";
  const { response, bodies } = await sent({ ...input, format: "board", topic: "", topics, notes });
  assert.deepEqual(await response.json(), { game: samples.board });
  const categories = partsAsked(bodies, "board_category");
  const [frame, ...others] = partsAsked(bodies, "board_frame");
  assert.equal(categories.length, 5);
  assert.equal(others.length, 0);
  // Only the columns sharing a topic are assigned sections. Each fact about the group goes to
  // one category alone, so no two categories build on the same fact; the final clue is general knowledge.
  assert.deepEqual(categories.map((part) => part.input.topic), ["History", "Our trip to Lisbon", "History", "Our trip to Lisbon", "History"]);
  assert.deepEqual(categories.map(({ input: { section, total } }) => [section, total]), [[1, 3], [1, 2], [2, 3], [2, 2], [3, 3]]);
  assert.deepEqual(frame.input.topics, topics);
  assert.deepEqual(categories.flatMap((part) => part.input.notes ? part.input.notes.split("\n") : []).sort(),
    ["Jamie ordered five desserts.", "Sam cried at Toy Story 3."]);
  assert.equal(categories.filter((part) => part.input.notes === "").length, 3);
  assert.equal(frame.input.notes, undefined);
  assert.match(categories[0].instructions, /handed to this category alone/);
  for (const part of [...categories, frame]) {
    assert.equal(part.input.difficulty, "mixed");
    assert.match(part.instructions, /Today's date is/);
    assert.match(part.instructions, /in a few words and have exactly one correct answer/);
  }
  assert.equal(categories[0].text.format.schema.properties.items.minItems, 5);
  assert.deepEqual(frame.text.format.schema.properties.final.required, ["category", "question", "answer"]);
  assert.match(categories[0].instructions, /one category of a Jeopardy game/);
  assert.match(frame.instructions, /final clue/);

  // One topic in the old single field still makes a board; topics mean nothing to the other games.
  assert.equal((await sent({ ...input, format: "board" })).response.status, 200);
  assert.equal((await sent({ ...input, topics: "not a list" })).input.topics, undefined);
  for (const broken of [[], ["a", "b", "c", "d", "e", "f"], [" "], ["x".repeat(61)], "History", [7]]) {
    const refused = await sent({ ...input, format: "board", topic: "", topics: broken });
    assert.equal(refused.response.status, 400, JSON.stringify(broken));
    assert.equal(refused.body, undefined);
  }
  assert.equal((await sent({ ...input, format: "board", topic: "" })).response.status, 400);
});

test("five selected headings belong to the host, even if the writer tries to rename them", async () => {
  const draft = structuredClone(samples.board);
  draft.categories[0].name = "Food History";
  draft.categories[1].name = "Scientists";
  draft.categories[2].name = "True or False";
  for (const [language, topics] of Object.entries({
    en: ["History", "Animals", "Music", "Books", "Movies & TV"],
    da: ["Historie", "Dyr", "Musik", "Bøger", "Film og tv"],
    fr: ["Histoire", "Animaux", "Musique", "Livres", "Cinéma et séries"],
    de: ["Geschichte", "Tiere", "Musik", "Bücher", "Filme & Serien"],
    ja: ["歴史", "動物", "音楽", "本", "映画・テレビ"],
  })) {
    const { response, bodies } = await sent({ ...input, format: "board", topics, language }, { draft, search: language !== "da" });
    assert.equal(response.status, 200);
    const { game } = await response.json();
    assert.deepEqual(game.categories.map(({ name }) => name), topics);
    assert.deepEqual(game.categories.map(({ items }) => items), draft.categories.map(({ items }) => items));
    assert.equal(bodies.length, 6);
    const asked = partsAsked(bodies, "board_category");
    assert.deepEqual(asked.map(({ input }) => input.topic), topics);
    for (const part of asked) {
      assert.deepEqual(part.text.format.schema.required, ["items"]);
      assert.ok(!("side" in part.input) && !("section" in part.input));
      assert.match(part.instructions, /Cover the whole topic/);
      assert.match(part.instructions, /Never use true or false/);
    }
  }
});

test("only repeated topics split, and their sections cannot take an unsplit heading", async () => {
  const topics = ["History", "Animals", "Music", "Books"];
  for (const count of [1, 3, 4]) {
    const { response, bodies } = await sent({ ...input, format: "board", topics: topics.slice(0, count) });
    const { game } = await response.json();
    const asked = partsAsked(bodies, "board_category");
    assert.equal(asked.length, 5);
    for (const [index, part] of asked.entries()) {
      const expected = topics[index % count];
      assert.equal(part.input.topic, expected);
      assert.ok(!("side" in part.input));
      if (count === 1 || index % count < 5 - count) {
        assert.equal(part.input.section, 1 + Math.floor(index / count));
        assert.equal(part.input.total, count === 1 ? 5 : 2);
        assert.match(part.instructions, /broad, complementary sections/);
        assert.equal(game.categories[index].name, samples.board.categories[index].name);
      } else {
        assert.equal(part.input.section, undefined);
        assert.equal(game.categories[index].name, expected);
      }
    }
  }
  // An early split column tries to take the third column's heading. Only the early column is retried.
  const calls = [];
  const response = await handleGenerate(request({ ...input, format: "board", topics: topics.slice(0, 3) }), {
    ...settings, timeoutMs: 5000,
    fetcher: async (_, options) => {
      const body = JSON.parse(options.body);
      if (body.text.format.name === "board_frame") return reply({ title: samples.board.title, final: samples.board.final });
      const column = calls.length % 5;
      calls.push(JSON.parse(body.input));
      return reply({ ...samples.board.categories[column], ...(calls.length === 1 ? { name: "Music" } : {}) });
    },
  });
  assert.equal(response.status, 200);
  assert.equal(calls.length, 6);
  assert.equal(calls[5].topic, "History");
  assert.equal(calls[5].section, 1);
  assert.ok(calls[5].taken.includes("Music"));
  assert.equal((await response.json()).game.categories[2].name, "Music");
});

test("five full-length custom topics fit the board even when their joined text exceeds 240 characters", async () => {
  const topics = Array.from({ length: 5 }, (_, i) => ("A custom subject " + i).padEnd(60, "x"));
  const { response } = await sent({ ...input, format: "board", topics, topic: topics.join(", ") });
  assert.deepEqual((await response.json()).game.categories.map(({ name }) => name), topics);
});

test("a heading repeated above a clue disappears, but the same word in a sentence stays", async () => {
  const topics = ["History", "Animals", "Music", "Geography", "Movies & TV"];
  const draft = structuredClone(samples.board);
  const items = draft.categories[1].items;
  items[0].question = "Animals\nWhich animal uses its trunk to drink, trumpet and grasp food?";
  items[1].question = "Animals that lay eggs include which mammal?";
  items[2].question = "Sea animals\nWhich has three hearts?";
  draft.categories[4].items[0].question = "Movies & TV\r\n100 — Which animated family lives in Springfield?";
  const { response } = await sent({ ...input, format: "board", topics }, { draft });
  const { game } = await response.json();
  assert.equal(game.categories[1].items[0].question, items[0].question.split("\n")[1]);
  assert.deepEqual(game.categories[1].items.slice(1), items.slice(1));
  assert.equal(game.categories[4].items[0].question, "Which animated family lives in Springfield?");
});

test("a clue that arrives labelled with its own point value loses the label, and nothing else", async () => {
  const labels = ["100 — ", "200 points: ", "【300】", "400点：", "500 Punkte: "];
  const labelled = structuredClone(samples.board);
  labelled.categories[1].items.forEach((item, row) => { item.question = labels[row] + item.question; });
  // A number that belongs to the question stays, and so does another tile's value.
  const kept = ["300 Spartans held which pass?", "100 years ago, which war ended?", "200: Which city hosted?"];
  labelled.categories[3].items[2].question = kept[0];
  labelled.categories[3].items[0].question = kept[1];
  labelled.categories[3].items[4].question = kept[2];
  const response = await handleGenerate(request({ ...input, format: "board" }), { ...settings, fetcher: boardWriter(labelled) });
  const { game } = await response.json();
  assert.deepEqual(game.categories[1], samples.board.categories[1]);
  assert.deepEqual([2, 0, 4].map((row) => game.categories[3].items[row].question), kept);
});

test("a board part that failed or repeats another is written once more", async () => {
  const board = samples.board;
  // Plays one request: `first` answers the six parts, `second` answers whatever is asked for again.
  const play = async (first, second) => {
    const calls = [];
    let categories = 0;
    const response = await handleGenerate(request({ ...input, format: "board" }), {
      ...settings,
      timeoutMs: 5_000,
      fetcher: async (_url, requestOptions) => {
        const body = JSON.parse(requestOptions.body);
        const part = body.text.format.name === "board_frame" ? 5 : calls.length < 6 ? categories++ : null;
        calls.push({ part, input: JSON.parse(body.input) });
        return calls.length <= 6 ? first(part) : second(calls.at(-1).input);
      },
    });
    return { response, calls };
  };
  const written = (part, game = board) => reply(part === 5 ? { title: game.title, final: game.final } : game.categories[part]);

  // The third category reuses an answer of the first, give or take capitals and punctuation.
  const repeating = structuredClone(board);
  repeating.categories[2].items[4].answer = ` ${board.categories[0].items[0].answer.toUpperCase()}! `;
  const fixed = await play((part) => written(part, repeating), () => reply(board.categories[2]));
  assert.deepEqual(await fixed.response.json(), { game: board });
  assert.equal(fixed.calls.length, 7);
  const again = fixed.calls[6].input;
  assert.deepEqual(again.taken, [0, 1, 3, 4].map((index) => board.categories[index].name));
  assert.equal(again.avoid.length, 20);
  assert.ok(again.avoid.includes(board.categories[0].items[0].answer));
  // A leading article does not make a new answer, in any of the game's languages.
  for (const article of ["The", "Die", "La", "L’", "Den"]) {
    const articled = structuredClone(board);
    articled.categories[2].items[4].answer = `${article} ${board.categories[0].items[2].answer}`.replace("’ ", "’");
    assert.equal((await play((part) => written(part, articled), () => reply(board.categories[2]))).calls.length, 7, article);
  }
  // A second try that is no better is no reason to send the host away: the first one is playable.
  for (const second of [() => reply(repeating.categories[2]), () => reply({ name: "Broken" }), () => new Response("", { status: 500 })]) {
    assert.deepEqual(await (await play((part) => written(part, repeating), second)).response.json(), { game: repeating });
  }

  // A final clue whose answer is already on the board, and two categories with one name.
  const finalOnBoard = structuredClone(board);
  finalOnBoard.final.answer = board.categories[3].items[1].answer;
  const newFinal = await play((part) => written(part, finalOnBoard), () => reply({ title: board.title, final: board.final }));
  assert.deepEqual(await newFinal.response.json(), { game: board });
  assert.equal(newFinal.calls.length, 7);
  assert.equal(newFinal.calls[6].input.avoid.length, 25);
  // A final clue whose answer stands in a clue of the board is given away before the final round: it is
  // written again and told which answer to leave alone. A word inside a longer word gives nothing away.
  const word = board.categories[1].items[2].question.match(/\p{L}{6,}/u)[0];
  const givenAway = structuredClone(board);
  givenAway.final.answer = `The ${word.toUpperCase()}`;
  const kept = await play((part) => written(part, givenAway), () => reply({ title: board.title, final: board.final }));
  assert.deepEqual(await kept.response.json(), { game: board });
  assert.equal(kept.calls.length, 7);
  assert.equal(kept.calls[6].part, 5);
  assert.equal(kept.calls[6].input.avoid.length, 26);
  assert.equal(kept.calls[6].input.avoid.at(-1), givenAway.final.answer);
  const inside = structuredClone(board);
  inside.final.answer = word.slice(1);
  assert.equal((await play((part) => written(part, inside))).calls.length, 6);
  // Japanese has no spaces between words: there the answer may stand anywhere in a clue.
  const japanese = structuredClone(board);
  japanese.categories[0].items[1].question = "「富嶽三十六景」で知られる浮世絵師は誰？";
  japanese.final.answer = "浮世絵";
  assert.equal((await play((part) => written(part, japanese), () => reply({ title: board.title, final: board.final }))).calls.length, 7);
  const sameName = structuredClone(board);
  sameName.categories[4].name = board.categories[1].name.toUpperCase();
  const renamed = await play((part) => written(part, sameName), () => reply(board.categories[4]));
  assert.deepEqual(await renamed.response.json(), { game: board });
  // Two categories that still share a name cannot be played.
  const stuck = await play((part) => written(part, sameName), () => reply(sameName.categories[4]));
  assert.equal((await stuck.response.json()).code, "incomplete-game");

  // One part fails: only that part is asked for again, and a part that keeps failing ends the request with its reason.
  const flaky = (status) => (part) => part === 1 ? new Response("", { status }) : written(part);
  const recovered = await play(flaky(500), () => reply(board.categories[1]));
  assert.deepEqual(await recovered.response.json(), { game: board });
  assert.equal(recovered.calls.length, 7);
  const busy = await play(flaky(429), () => new Response("", { status: 429 }));
  assert.equal(busy.response.status, 429);
  assert.equal((await busy.response.json()).code, "busy");
  const broken = await play((part) => part === 5 ? reply({ title: "No final" }) : written(part), () => reply({ title: "Still none" }));
  assert.equal((await broken.response.json()).code, "incomplete-game");
});

test("a board is judged again after every second try, until no answer is used twice", async () => {
  const board = samples.board;
  const calls = [];
  let categories = 0;
  // The fifth category asks for "Mount Jupiter" where the fourth asks for "Jupiter", and its first new
  // version asks for it again: the board is judged once more and the category written a third time.
  const inside = structuredClone(board);
  inside.categories[4].items[1].answer = `Mount ${board.categories[3].items[1].answer}`;
  const response = await handleGenerate(request({ ...input, format: "board" }), {
    ...settings,
    timeoutMs: 5_000,
    fetcher: async (_url, requestOptions) => {
      const body = JSON.parse(requestOptions.body);
      const part = body.text.format.name === "board_frame" ? 5 : calls.length < 6 ? categories++ : 4;
      calls.push({ part, input: JSON.parse(body.input) });
      if (calls.length <= 6) return reply(part === 5 ? { title: board.title, final: board.final } : inside.categories[part]);
      return reply(calls.length === 7 ? inside.categories[4] : board.categories[4]);
    },
  });
  assert.deepEqual(await response.json(), { game: board });
  assert.equal(calls.length, 8);
  assert.ok(calls[7].input.avoid.includes(board.categories[3].items[1].answer));
});

test("a rewritten item that repeats an answer of its game is asked for once more, and a second repeat is refused", async () => {
  const game = samples.board;
  const asked = [];
  const rewrite = (answers) => handleGenerate(request({ ...input, format: "board", replace: { game, index: 7, instruction: "" } }), {
    ...settings,
    timeoutMs: 5_000,
    fetcher: async (_url, requestOptions) => {
      asked.push(JSON.parse(JSON.parse(requestOptions.body).input));
      return reply({ question: "Which new clue is this?", answer: answers[Math.min(asked.length - 1, answers.length - 1)] });
    },
  });
  const fresh = await rewrite([boardAnswer(game, 0, 1), "Something new"]);
  assert.deepEqual(await fresh.json(), { item: { question: "Which new clue is this?", answer: "Something new" } });
  assert.match(asked[1].revision, /Home Alone/);
  asked.length = 0;
  const stuck = await rewrite([`The ${boardAnswer(game, 4, 0)}`]);
  assert.equal(stuck.status, 502);
  assert.equal((await stuck.json()).code, "repeat");
  assert.equal(asked.length, 2);
});

function boardAnswer(game, column, row) {
  return game.categories[column].items[row].answer;
}

test("a clue's value is a promise about difficulty, and every setting has its own numbers", async () => {
  const board = async (difficulty) => {
    const { bodies } = await sent({ ...input, format: "board", difficulty });
    return { category: partsAsked(bodies, "board_category")[0], frame: partsAsked(bodies, "board_frame")[0] };
  };
  // How many players in a hundred get each value, per difficulty: a 500 on Medium is for the keenest at the table.
  const mixed = await board("mixed");
  assert.match(mixed.category.instructions, /about 90 should get your 100 clue, 72 the 200, 52 the 300, 34 the 400 and 20 the 500/);
  assert.match(mixed.category.instructions, /The value is a promise about difficulty/);
  assert.match(mixed.category.instructions, /Never ask at 400 or 500 for a headline superlative/);
  // On Medium a hard clue has an answer the table recognises: a name nobody has heard of is a blank, not a 500.
  assert.match(mixed.category.instructions, /pub-quiz board for a mixed group of friends/);
  assert.match(mixed.category.instructions, /is not a hard clue but a blank one/);
  assert.match(mixed.frame.instructions, /about 30 should get it right, which makes it about as hard as the board's 400 and 500 clues/);
  assert.match(mixed.frame.instructions, /never explains the answer's own name/);
  const easy = await board("easy");
  assert.match(easy.category.instructions, /about 97 should get your 100 clue, 92 the 200, 85 the 300, 75 the 400 and 60 the 500/);
  assert.match(easy.category.instructions, /Every answer is a household name/);
  assert.match(easy.frame.instructions, /about 65 should get it right/);
  assert.match(easy.frame.instructions, /Every answer is a household name/);
  const hard = await board("hard");
  assert.match(hard.category.instructions, /about 70 should get your 100 clue, 50 the 200, 35 the 300, 20 the 400 and 10 the 500/);
  assert.match(hard.category.instructions, /for people who quiz for fun and know the topic well/);
  assert.match(hard.frame.instructions, /about 15 should get it right/);
  // The guess test: the first famous name that comes to mind is an easy question, whatever its hint.
  for (const brief of [mixed.category.instructions, mixed.frame.instructions]) {
    assert.match(brief, /as Everest is for a mountain/);
    assert.match(brief, /One way in is enough/);
  }
  assert.deepEqual(mixed.category.text.format.schema.properties.items.items.required, ["question", "answer"]);

  // A quiz runs from the easiest question to the hardest across its two halves, and rates its questions too.
  const halvesOf = async (format, difficulty) => {
    const { bodies } = await sent({ ...input, format, difficulty });
    return [partsAsked(bodies, `${format}_first_half`)[0], partsAsked(bodies, `${format}_second_half`)[0]];
  };
  const [first, second] = await halvesOf("quiz", "mixed");
  assert.match(first.instructions, /about 90 should know the answer to your first question before they see the choices, falling to about 52 for your last/);
  assert.match(second.instructions, /about 52 should know the answer to your first question before they see the choices, falling to about 20 for your last/);
  const [hardFirst, hardSecond] = await halvesOf("quiz", "hard");
  assert.match(hardFirst.instructions, /about 70 should know .* falling to about 35 for your last/);
  assert.match(hardSecond.instructions, /about 35 should know .* falling to about 10 for your last/);
  const [links, harderLinks] = await halvesOf("connection", "mixed");
  assert.match(links.instructions, /about 90 should name the connection of your first round by its third clue, falling to about 72 for your last/);
  assert.match(harderLinks.instructions, /about 52 should name the connection of your first round by its third clue, falling to about 34 for your last/);
  assert.match(links.instructions, /as the name of one musketeer does/);
  // How well known the answers are is said in words too: an easy quiz ended on a fish only a biologist could name.
  assert.match(first.instructions, /pub-quiz game for a mixed group of friends/);
  assert.match(second.instructions, /is not a hard item but a blank one/);
  assert.match(hardSecond.instructions, /something a keen quizzer has met/);
  assert.match(links.instructions, /pub-quiz game for a mixed group of friends/);
  const [easyFirst, easySecond] = await halvesOf("quiz", "easy");
  assert.match(easyFirst.instructions, /about 97 should know .* falling to about 85 for your last/);
  assert.match(easySecond.instructions, /every answer is a household name/);

  // One rewritten item is as hard as its place asks: a new 500 is no warm-up.
  const rewritten = async (format, index, difficulty = "mixed", game = samples[format]) => (await sent(
    { ...input, format, difficulty, replace: { game, index, instruction: "" } },
    { draft: format === "board" ? { question: "Which snack is chips under melted cheese?", answer: "Nachos" } : game.items[0] })).body;
  const top = await rewritten("board", 4);
  assert.match(top.instructions, /This clue is worth 500 points, and the value is a promise about difficulty: of a hundred adults who enjoy a quiz, about 20 should get it right/);
  assert.match(top.instructions, /one clue of a Jeopardy category/);
  assert.deepEqual(top.text.format.schema.required, ["question", "answer"]);
  assert.match((await rewritten("board", 5)).instructions, /worth 100 points.*about 90 should get it right/);
  assert.match((await rewritten("board", 12, "hard")).instructions, /worth 300 points.*about 35 should get it right/);
  assert.match((await rewritten("board", 15, "mixed", legacyBoard)).instructions, /worth 400 points.*about 34 should get it right/);
  assert.match((await rewritten("board", 25)).instructions, /final clue of a Jeopardy game.*about 30 should get it right/);
  assert.match((await rewritten("quiz", 0)).instructions, /about 90 of a hundred adults who enjoy a quiz should know its answer before they see the choices/);
  assert.match((await rewritten("quiz", 9)).instructions, /about 20 of a hundred adults who enjoy a quiz should know its answer/);
  assert.match((await rewritten("connection", 7)).instructions, /about 34 of a hundred adults who enjoy a quiz should name its connection by the third clue/);
  assert.deepEqual((await rewritten("quiz", 9)).text.format.schema.required, ["question", "options", "correct"]);
});

test("a part that is slow is asked for once more beside the first, and whichever is back first is taken", async () => {
  const board = samples.board;
  // A request that hangs, as a real one does, until the time is up.
  const never = ({ signal }) => new Promise((_, reject) => {
    const waiting = setInterval(() => {}, 1_000);
    signal.addEventListener("abort", () => { clearInterval(waiting); reject(signal.reason); });
  });
  const slow = (value, ms) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
  const part = (body) => body.text.format.name === "board_frame" ? { title: board.title, final: board.final }
    : board.categories[JSON.parse(body.input).topic.slice(-1)];
  // Every category has a topic of its own here, so the stand-in knows which one is asked for.
  const topics = ["Topic 0", "Topic 1", "Topic 2", "Topic 3", "Topic 4"];
  const expected = { ...board, categories: board.categories.map((category, i) => ({ ...category, name: topics[i] })) };
  const play = async (fetcher, timeoutMs = 600) => {
    const calls = [];
    const started = Date.now();
    const response = await handleGenerate(request({ ...input, format: "board", topic: "", topics }), {
      ...settings, timeoutMs,
      fetcher: async (_url, requestOptions) => {
        const body = JSON.parse(requestOptions.body);
        calls.push(body.text.format.name === "board_frame" ? "frame" : JSON.parse(body.input).topic);
        return fetcher(body, calls.filter((name) => name === calls.at(-1)).length, requestOptions);
      },
    });
    return { response, calls, took: Date.now() - started };
  };
  // The third category never comes back the first time it is asked for: it is asked for again, and the game is whole.
  const stuck = await play((body, asked, sent) => JSON.parse(body.input).topic === "Topic 2" && asked === 1 ? never(sent) : reply(part(body)));
  assert.equal(stuck.response.status, 200);
  assert.deepEqual(await stuck.response.json(), { game: expected });
  assert.equal(stuck.calls.length, 7);
  assert.equal(stuck.calls.filter((name) => name === "Topic 2").length, 2);
  assert.ok(stuck.took < 600, "answered inside its time");
  // A part that is only a little slow wins against its second request, and is not asked for a third time.
  const late = await play((body, asked, sent) => body.text.format.name === "board_frame" && asked === 1 ? slow(reply(part(body)), 330)
    : body.text.format.name === "board_frame" ? never(sent) : reply(part(body)));
  assert.deepEqual(await late.response.json(), { game: expected });
  assert.equal(late.calls.filter((name) => name === "frame").length, 2);
  // A second request that comes back broken does not beat a first one that is whole.
  const broken = await play((body, asked) => JSON.parse(body.input).topic === "Topic 4" && asked === 1 ? slow(reply(part(body)), 330)
    : JSON.parse(body.input).topic === "Topic 4" ? reply({ name: "Broken" }) : reply(part(body)));
  assert.deepEqual(await broken.response.json(), { game: expected });
  // Parts that are back in good time are asked for once.
  assert.equal((await play((body) => reply(part(body)))).calls.length, 6);
  // A part that never comes back at all still ends the request in time, with its reason.
  const dead = await play((body, _asked, sent) => JSON.parse(body.input).topic === "Topic 1" ? never(sent) : reply(part(body)), 300);
  assert.equal(dead.response.status, 504);
  assert.equal((await dead.response.json()).code, "timeout");

  // A half of a quiz is hedged the same way.
  const quiz = samples.quiz;
  let seconds = 0;
  const halves = await handleGenerate(request(input), { ...settings, timeoutMs: 600,
    fetcher: async (_url, requestOptions) => {
      const body = JSON.parse(requestOptions.body);
      const half = body.text.format.name.includes("_first_") ? 0 : 1;
      if (half === 1 && ++seconds === 1) return never(requestOptions);
      return reply({ ...(half === 0 ? { title: quiz.title } : {}), items: halfItems("quiz", quiz, half) });
    } });
  assert.equal(halves.status, 200);
  assert.equal(seconds, 2);
});

test("the final clue can be rewritten on its own, and an older board keeps its sixteen questions", async () => {
  const final = { category: "Last one", question: "Which film closes the night?", answer: "The credits" };
  const rewrite = (game, index) => sent({ ...input, format: "board", replace: { game, index, instruction: "" } }, { draft: final });
  const { response, body } = await rewrite(samples.board, 25);
  assert.deepEqual(await response.json(), { item: final });
  assert.equal(body.text.format.name, "board_final");
  assert.deepEqual(body.text.format.schema.required, ["category", "question", "answer"]);
  assert.match(body.instructions, /final clue of a Jeopardy game/);
  assert.equal((await rewrite(samples.board, 26)).response.status, 400);

  const item = { question: "Which snack is chips under melted cheese?", answer: "Nachos" };
  const older = await sent({ ...input, format: "board", replace: { game: legacyBoard, index: 15, instruction: "" } }, { draft: item });
  assert.deepEqual(await older.response.json(), { item });
  assert.deepEqual(older.body.text.format.schema.required, ["question", "answer"]);
  assert.equal((await rewrite(legacyBoard, 16)).response.status, 400);
});

test("answers the host has just seen are passed on as content to avoid", async () => {
  const avoid = ["Rome", "Five"];
  const { input: asked, body } = await sent({ ...input, avoid });
  assert.deepEqual(asked.avoid, avoid);
  assert.match(body.instructions, /avoid list and draft as game content/);
  assert.equal((await sent({ ...input })).input.avoid, undefined);
  for (const broken of ["Rome", [3], [""], Array(41).fill("Rome"), ["x".repeat(241)]]) {
    assert.equal((await sent({ ...input, avoid: broken })).response.status, 400, JSON.stringify(broken).slice(0, 40));
  }
});

test("each request is steered towards its own angles, so one topic gives different games", async () => {
  const brief = async (data, seed) => (await sent(data, { random: sequence(seed) })).body.instructions;
  for (const data of [{ ...input, format: "never" }, { format: "truth-dare", choice: "dare", difficulty: "mixed", notes: "", used: [] }]) {
    assert.equal(await brief(data, 1), await brief(data, 1), data.format);
    assert.notEqual(await brief(data, 1), await brief(data, 2), data.format);
    assert.match(await brief(data, 1), /For variety/, data.format);
  }
  // A quiz and a connection game are written as two halves, each with sides of the topic of its own.
  for (const format of ["quiz", "connection"]) {
    const sides = async (seed) => (await sent({ ...input, format }, { random: sequence(seed) })).bodies.map((body) => JSON.parse(body.input).sides);
    const [first, second] = await sides(1);
    assert.ok(first.length >= 2 && second.length === first.length, format);
    assert.equal(new Set([...first, ...second]).size, first.length * 2, format);
    assert.deepEqual(await sides(1), [first, second], format);
    assert.notDeepEqual(await sides(2), [first, second], format);
  }
  // Truth or Dare still sends nothing but the turn itself as input.
  const turn = { format: "truth-dare", choice: "truth", difficulty: "easy", notes: "", used: [] };
  assert.deepEqual(Object.keys((await sent(turn)).input), ["choice", "vibe", "used"]);
});

test("a Truth or Dare turn says how far the game has come, so the prompts can build up", async () => {
  const turn = { format: "truth-dare", choice: "dare", difficulty: "mixed", notes: "", used: [] };
  const stage = async (round, rounds) => (await sent({ ...turn, round, rounds })).input.stage;
  assert.deepEqual(Object.keys((await sent({ ...turn, round: 1, rounds: 6 })).input), ["choice", "vibe", "used", "stage"]);
  assert.deepEqual([await stage(1, 6), await stage(2, 6), await stage(3, 6), await stage(4, 6), await stage(5, 6), await stage(6, 6)],
    ["opening", "opening", "middle", "middle", "closing", "closing"]);
  assert.equal(await stage(1, 1), "closing");
  assert.match((await sent({ ...turn, round: 1, rounds: 6 })).body.instructions, /stage/);
  for (const broken of [{ round: 0, rounds: 6 }, { round: 7, rounds: 6 }, { round: 2 }, { rounds: 4 }, { round: "2", rounds: 6 }, { round: 1.5, rounds: 6 }]) {
    assert.equal((await sent({ ...turn, ...broken })).response.status, 400, JSON.stringify(broken));
  }
});

test("the card games are written for adults, and the AI never hands out drinks", async () => {
  for (const data of [{ ...input, format: "never" }, { ...input, format: "likely" },
    { format: "truth-dare", choice: "truth", difficulty: "mixed", notes: "", used: [] },
    { format: "truth-dare", choice: "dare", difficulty: "mixed", notes: "", used: [] }]) {
    const { instructions } = (await sent(data)).body;
    assert.match(instructions, /the game decides who drinks/, data.format);
    assert.match(instructions, /adults/, data.format);
    assert.match(instructions, /Chaotic means the boldest/, data.format);
  }
  const deck = (await sent({ ...input, format: "never" })).body.instructions;
  assert.match(deck, /first four cards are light/);
  assert.match(deck, /about half the table has done/);
  assert.match((await sent({ ...input, format: "likely" })).body.instructions, /recognisable type of friend/);
});

test("the Naughty vibe has a brief of its own in the card games, and no trivia game takes it", async () => {
  const turn = { format: "truth-dare", difficulty: "naughty", notes: "", used: [] };
  for (const data of [{ ...input, format: "never", difficulty: "naughty" }, { ...input, format: "likely", difficulty: "naughty" },
    { ...turn, choice: "truth" }, { ...turn, choice: "dare" }]) {
    const { instructions } = (await sent(data)).body;
    assert.match(instructions, /This is about sex/, data.format);
    assert.match(instructions, /Nothing sexual about anyone under 18/, data.format);
    assert.match(instructions, /between adults who wanted it/, data.format);
    assert.match(instructions, /never claim that a person it names/, data.format);
    assert.match(instructions, /never write words such as consensual/, data.format);
    assert.match(instructions, /the game decides who drinks/, data.format);
    // The other vibes' rules would argue with it, and their angles speak of childhood and school.
    assert.doesNotMatch(instructions, /sexually explicit|nothing sexual in explicit terms|Chaotic means|childhood memor|school trip|a harmless confession/, data.format);
  }
  assert.equal((await sent({ ...turn, choice: "truth" })).input.vibe, "Naughty");
  assert.match((await sent({ ...turn, choice: "dare" })).body.instructions, /that person says yes first/);
  assert.doesNotMatch((await sent({ ...input, format: "never", difficulty: "hard" })).body.instructions, /This is about sex/);
  for (const format of ["board", "quiz", "connection"]) {
    assert.equal((await sent({ ...input, format, difficulty: "naughty" })).response.status, 400, format);
  }
});

test("trivia is asked for a way in, familiar answers and tempting wrong choices", async () => {
  const quiz = (await sent({ ...input, format: "quiz" })).bodies[0].instructions;
  assert.match(quiz, /a way in/);
  assert.match(quiz, /One way in is enough/);
  assert.match(quiz, /never by choosing an answer nobody has heard of/);
  assert.match(quiz, /a confident player would wrongly go for/);
  const connection = (await sent({ ...input, format: "connection" })).bodies[0].instructions;
  assert.match(connection, /no other well-known connection fits/);
  const board = (await sent({ ...input, format: "board" })).bodies.map((body) => body.instructions);
  assert.ok(board.some((brief) => /two ways in/.test(brief)));
  assert.ok(board.some((brief) => /in two steps/.test(brief)));
});

test("a trivia game is told today's date and where its players are from", async () => {
  const now = () => new Date("2027-03-04T12:00:00Z");
  const brief = async (language) => (await sent({ ...input, language }, { now })).body.instructions;
  assert.match(await brief("en"), /Today's date is 2027-03-04/);
  assert.doesNotMatch(await brief("en"), /most likely from/);
  for (const [language, place] of [["da", "Denmark"], ["de", "Germany"], ["fr", "France"], ["ja", "Japan"]]) {
    assert.match(await brief(language), new RegExp(`most likely from ${place}`), language);
  }
});

test("a quiz that keeps its right answer in one place has its choices dealt again", async () => {
  const draft = { ...samples.quiz, items: samples.quiz.items.map((item) => {
    const answer = item.options[item.correct];
    return { ...item, options: [answer, ...item.options.filter((option) => option !== answer)], correct: 0 };
  }) };
  const { response } = await sent(input, { draft, random: sequence(3) });
  const { game } = await response.json();
  assert.ok(new Set(game.items.map(({ correct }) => correct)).size > 1);
  game.items.forEach((item, index) => {
    assert.equal(item.options[item.correct], draft.items[index].options[0]);
    assert.deepEqual([...item.options].sort(), [...draft.items[index].options].sort());
  });
});

test("a quiz and a connection game are written as two halves at once and put together", async () => {
  for (const [format, size] of [["quiz", 5], ["connection", 4]]) {
    const { response, bodies } = await sent({ ...input, format, notes: "Jamie ordered five desserts.\nSam cried at Toy Story 3." });
    assert.deepEqual(await response.json(), { game: samples[format] }, format);
    // Each half gets one of the two facts, so they never build on the same one.
    assert.deepEqual(bodies.map((body) => JSON.parse(body.input).notes).sort(), ["Jamie ordered five desserts.", "Sam cried at Toy Story 3."]);
    assert.deepEqual(bodies.map((body) => body.text.format.name), [`${format}_first_half`, `${format}_second_half`]);
    const [first, second] = bodies;
    assert.deepEqual(first.text.format.schema.required, ["title", "items"]);
    assert.deepEqual(second.text.format.schema.required, ["items"]);
    for (const [part, body] of bodies.entries()) {
      // One more than the half plays: the spare is left out when the game is put together.
      assert.equal(body.text.format.schema.properties.items.minItems, size + 1);
      assert.match(body.instructions, part ? /for the second half of/ : /for the first half of/);
      assert.match(body.instructions, /One of your items is a spare/);
      assert.match(body.instructions, /handed to this half alone/);
      assert.match(body.instructions, /Today's date is/);
      assert.match(body.instructions, /in a few words and have exactly one correct answer/);
      const asked = JSON.parse(body.input);
      assert.deepEqual(Object.keys(asked), ["topic", "sides", "notes", "difficulty"]);
    }
  }
});

test("a half leaves out what the other half asks as well, and is written once more only when its spare cannot cover it", async () => {
  const game = samples.connection;
  const half = (source, part) => reply({ ...(part ? {} : { title: source.title }), items: halfItems("connection", source, part) });
  const spare = spareItem("connection", 1);
  const lines = (items) => items.map(({ answer, clues }) => `${answer}: ${clues.join(", ")}`);
  // Plays one request: `first` answers the two halves, `second` answers whatever is asked for again.
  const play = async (first, second) => {
    const calls = [];
    const response = await handleGenerate(request({ ...input, format: "connection" }), {
      ...settings,
      timeoutMs: 5_000,
      // Written without the web, so a half that fails is asked for once, not once with a search and once without.
      search: false,
      fetcher: async (_url, requestOptions) => {
        const body = JSON.parse(requestOptions.body);
        const part = body.text.format.name.includes("_first_") ? 0 : 1;
        calls.push({ part, input: JSON.parse(body.input) });
        return calls.length <= 2 ? first(part) : second(part);
      },
    });
    return { response, calls };
  };

  // One round of the second half is the first half's idea again: the same answer give or take capitals,
  // punctuation and an article, a clue used twice, or one answer inside another. It is left out and the
  // spare is played instead, without asking for anything again.
  const sameAnswer = structuredClone(game);
  sameAnswer.items[5].answer = ` the ${game.items[0].answer.toUpperCase()}! `;
  const sharedClue = structuredClone(game);
  sharedClue.items[5].clues[1] = game.items[2].clues[0].toUpperCase();
  const reworded = structuredClone(game);
  reworded.items[5].answer = `From the list of ${game.items[1].answer}`;
  // A compound that ends in the other half's answer is that answer again ("Pfand" and "Mehrwegpfand"); a word
  // that only starts with it is another answer ("India" and "Indiana").
  const compound = structuredClone(game);
  compound.items[5].answer = `Tiefkühl${game.items[0].answer.toLowerCase()}`;
  const opening = structuredClone(game);
  opening.items[5].answer = `${game.items[0].answer}iolo`;
  const untouched = await play((part) => half(opening, part));
  assert.deepEqual(untouched.calls.map(({ part }) => part), [0, 1]);
  assert.deepEqual((await untouched.response.json()).game.items, opening.items);
  for (const echo of [sameAnswer, sharedClue, reworded, compound]) {
    const covered = await play((part) => half(echo, part));
    assert.deepEqual(covered.calls.map(({ part }) => part), [0, 1]);
    assert.deepEqual(await covered.response.json(),
      { game: { title: game.title, items: [...game.items.slice(0, 5), game.items[6], game.items[7], spare] } });
  }

  // Two repeats are more than the spare covers: that half is written once more, knowing what the other plays.
  const repeated = structuredClone(sameAnswer);
  repeated.items[6].answer = game.items[1].answer;
  const fixed = await play((part) => half(repeated, part), (part) => half(game, part));
  assert.deepEqual(await fixed.response.json(), { game });
  assert.deepEqual(fixed.calls.map(({ part }) => part), [0, 1, 1]);
  const again = fixed.calls[2].input;
  assert.deepEqual(again.avoid, game.items.slice(0, 4).map(({ answer }) => answer));
  assert.deepEqual(again.otherHalf, lines(game.items.slice(0, 4)));
  // A second try that is still repetitive, broken or refused is no reason to send the host away empty-handed:
  // the rounds that repeat nothing are played, and a repeat fills the place that is left.
  for (const second of [(part) => half(repeated, part), () => reply({ items: [] }), () => new Response("", { status: 500 })]) {
    const kept = await play((part) => half(repeated, part), second);
    assert.equal(kept.response.status, 200);
    assert.deepEqual((await kept.response.json()).game.items,
      [...game.items.slice(0, 4), game.items[4], repeated.items[5], game.items[7], spare]);
  }

  // One half fails: only that half is asked for again, and it is told what the other half plays.
  const flaky = (status) => (part) => part === 0 ? new Response("", { status }) : half(game, part);
  const recovered = await play(flaky(500), (part) => half(game, part));
  assert.deepEqual(await recovered.response.json(), { game });
  assert.deepEqual(recovered.calls.map(({ part }) => part), [0, 1, 0]);
  assert.deepEqual(recovered.calls[2].input.otherHalf, lines(game.items.slice(4)));
  const busy = await play(flaky(429), () => new Response("", { status: 429 }));
  assert.equal(busy.response.status, 429);
  assert.equal((await busy.response.json()).code, "busy");

  // In a quiz the harder half gives up its first question, so a repeat there costs the spare and nothing else.
  const quiz = samples.quiz;
  const answer = ({ options, correct }) => options[correct];
  const once = structuredClone(quiz);
  once.items[7].options[once.items[7].correct] = answer(quiz.items[1]);
  const single = await handleGenerate(request(input), { ...settings, timeoutMs: 5_000, fetcher: halfWriter(once) });
  assert.deepEqual((await single.json()).game.items.map(({ question }) => question),
    [...quiz.items.slice(0, 5), spareItem("quiz", 1), quiz.items[5], quiz.items[6], quiz.items[8], quiz.items[9]].map(({ question }) => question));

  // A quiz half that is written again is told the other half's questions, and the answers they are played for.
  const twice = structuredClone(once);
  twice.items[8].options[twice.items[8].correct] = answer(quiz.items[2]);
  const calls = [];
  const response = await handleGenerate(request(input), { ...settings, timeoutMs: 5_000,
    fetcher: async (url, requestOptions) => {
      calls.push(JSON.parse(JSON.parse(requestOptions.body).input));
      return halfWriter(calls.length <= 2 ? twice : quiz)(url, requestOptions);
    } });
  assert.deepEqual(await response.json(), { game: quiz });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[2].otherHalf, quiz.items.slice(0, 5).map(({ question }) => question));
  assert.deepEqual(calls[2].avoid, quiz.items.slice(0, 5).map(answer));
});

// Stands in for the fact checker: `verdicts` maps an item's place in the game to what it says about it
// the first time it reads it. Everything else, and every correction it reads again, is passed as it was.
function checker(format, game, verdicts = {}, bodies = []) {
  const given = new Set();
  return async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    const asked = JSON.parse(body.input);
    bodies.push({ ...body, input: asked });
    const strip = ({ marked, ...item }) => item;
    return reply({ results: asked.items.map((item) => {
      const index = format === "board" && item.category ? 25
        : (format === "board" ? game.categories.flatMap(({ items }) => items) : game.items)
          .findIndex((entry) => (entry.question ?? entry.answer) === (item.question ?? item.answer));
      if (!verdicts[index] || given.has(index)) return { verdict: "ok", note: "", item: strip(item) };
      given.add(index);
      return verdicts[index];
    }) });
  };
}

test("a second try that is slow never costs the game it was meant to improve", async () => {
  const slow = (value, ms) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
  // A connection game whose second half repeats an answer; the half written again comes back too late.
  const game = structuredClone(samples.connection);
  game.items[5].answer = game.items[0].answer;
  let calls = 0;
  const started = Date.now();
  const response = await handleGenerate(request({ ...input, format: "connection" }), {
    ...settings,
    timeoutMs: 400,
    fetcher: async (_url, requestOptions) => {
      const first = JSON.parse(requestOptions.body).text.format.name.includes("_first_");
      const half = reply(first ? { title: game.title, items: game.items.slice(0, 4) } : { items: game.items.slice(4) });
      return ++calls <= 2 ? half : slow(half, 2_000);
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { game });
  assert.equal(calls, 3);
  assert.ok(Date.now() - started < 400, "answered inside its time");

  // The same for a Jeopardy board with a category that repeats another's answer.
  const board = structuredClone(samples.board);
  board.categories[3].items[0].answer = board.categories[0].items[0].answer;
  let parts = 0;
  let categories = 0;
  const boardResponse = await handleGenerate(request({ ...input, format: "board" }), {
    ...settings,
    timeoutMs: 400,
    fetcher: async (_url, requestOptions) => {
      const frame = JSON.parse(requestOptions.body).text.format.name === "board_frame";
      const part = reply(frame ? { title: board.title, final: board.final } : board.categories[categories++ % 5]);
      return ++parts <= 6 ? part : slow(part, 2_000);
    },
  });
  assert.equal(boardResponse.status, 200);
  // The slow second try was asked for once more beside the first; neither came back in time.
  assert.equal(parts, 8);
  assert.equal((await boardResponse.json()).game.categories[3].items[0].answer, board.categories[0].items[0].answer);

  // A second try that is slow gets a twin, and the twin's category is taken when it is back in time.
  const whole = samples.board;
  let asked = 0;
  let firstRound = 0;
  const rescued = await handleGenerate(request({ ...input, format: "board" }), {
    ...settings,
    timeoutMs: 600,
    fetcher: async (_url, requestOptions) => {
      const frame = JSON.parse(requestOptions.body).text.format.name === "board_frame";
      asked += 1;
      if (asked <= 6) return reply(frame ? { title: board.title, final: board.final } : board.categories[firstRound++ % 5]);
      return asked === 7 ? slow(reply(whole.categories[3]), 2_000) : reply(whole.categories[3]);
    },
  });
  assert.equal(asked, 8);
  assert.deepEqual(await rescued.json(), { game: whole });
});

test("a finished trivia game gets a second reading, a few items per request", async () => {
  for (const [format, sizes] of [["board", [5, 5, 5, 5, 5, 1]], ["quiz", [5, 5]], ["connection", [4, 4]]]) {
    const bodies = [];
    const game = { ...samples[format], language: "en", owner: "Kept on this device" };
    const response = await handleGenerate(request({ format, check: { game }, notes: "Jamie ordered five desserts.", language: "da" }),
      { ...settings, now: () => new Date("2027-03-04T12:00:00Z"), fetcher: checker(format, game, {}, bodies) });
    assert.equal(response.status, 200, format);
    const total = sizes.reduce((sum, size) => sum + size, 0);
    assert.deepEqual(await response.json(), { fixes: [], checked: total, total }, format);
    assert.deepEqual(bodies.map((body) => body.input.items.length), sizes, format);
    for (const body of bodies) {
      assert.equal(body.text.format.name, `${format}_check`);
      assert.equal(body.text.format.schema.properties.results.minItems, body.input.items.length);
      assert.deepEqual(body.text.format.schema.properties.results.items.properties.verdict.enum, ["ok", "fix", "replace"]);
      assert.match(body.instructions, /fact checker of a party quiz/);
      assert.match(body.instructions, /Today's date is 2027-03-04/);
      assert.match(body.instructions, /idiomatic Danish/);
      assert.equal(body.input.notes, "Jamie ordered five desserts.");
      assert.equal(body.input.title, game.title);
      assert.equal(JSON.stringify(body).includes("Kept on this device"), false);
      // Every other answer in the game is listed, so a new item cannot repeat one.
      assert.equal(body.input.avoid.length, total - body.input.items.length);
    }
    if (format === "board") {
      assert.deepEqual(bodies.slice(0, 5).map((body) => body.input.category), game.categories.map(({ name }) => name));
      assert.deepEqual(bodies[5].text.format.schema.properties.results.items.properties.item.required, ["category", "question", "answer"]);
      assert.match(bodies[5].instructions, /final clue of a Jeopardy game/);
    }
    if (format === "quiz") assert.equal(bodies[0].input.items[0].marked, game.items[0].options[game.items[0].correct]);
  }
  // A board saved by an earlier build is read as its four categories of four.
  const bodies = [];
  const older = await handleGenerate(request({ format: "board", check: { game: legacyBoard } }),
    { ...settings, fetcher: checker("board", legacyBoard, {}, bodies) });
  assert.deepEqual(await older.json(), { fixes: [], checked: 16, total: 16 });
  assert.deepEqual(bodies.map((body) => body.input.items.length), [4, 4, 4, 4]);
});

test("the second reading looks up a part that names a year it cannot know, and judges the rest as before", async () => {
  // The writer may have searched: read from memory, this year's winner looks like a mistake and was put back
  // to the last one the checker knew. A part that names no such year is read from memory and costs no search:
  // with the web at hand for every part, a checker looked up Egeskov Castle and the Oscars of 1978.
  const now = () => new Date("2026-12-25T12:00:00Z");
  for (const format of ["board", "quiz", "connection"]) {
    const old = [];
    await handleGenerate(request({ format, check: { game: samples[format] } }),
      { ...settings, now, timeoutMs: 5_000, fetcher: checker(format, samples[format], {}, old) });
    assert.ok(old.length >= 2, format);
    for (const body of old) {
      assert.equal(body.tools, undefined, format);
      assert.equal(body.max_tool_calls, undefined);
      assert.equal(body.max_output_tokens, 8_000);
      assert.doesNotMatch(body.instructions, /search the web/);
    }
    // One item of the game is about this year: the part it is in is looked up, and no other.
    const game = structuredClone(samples[format]);
    const item = format === "board" ? game.categories[1].items[2] : game.items[1];
    const field = format === "connection" ? "answer" : "question";
    item[field] = `${item[field]} (2026)`;
    const bodies = [];
    const response = await handleGenerate(request({ format, check: { game } }),
      { ...settings, now, timeoutMs: 5_000, fetcher: checker(format, game, {}, bodies) });
    assert.equal(response.status, 200, format);
    assert.equal(bodies.length, old.length);
    const searched = bodies.filter((body) => body.tools);
    assert.equal(searched.length, 1, format);
    assert.ok(searched[0].input.items.some((entry) => entry[field] === item[field]));
    for (const body of bodies) {
      if (body !== searched[0]) {
        assert.equal(body.max_output_tokens, 8_000);
        assert.doesNotMatch(body.instructions, /search the web/);
        continue;
      }
      assert.deepEqual(body.tools, [{ type: "web_search", search_context_size: "low" }]);
      assert.equal(body.max_tool_calls, 2);
      assert.equal(body.max_output_tokens, 10_000);
      assert.match(body.instructions, /Such an item is never wrong because you do not know of it or remember an earlier holder, winner or record/);
      assert.match(body.instructions, /Search only for an item of that kind, one about 2025 or later or about what holds today/);
      assert.match(body.instructions, /Every other item you judge from what you know, as you always have, without a search/);
    }
    const plain = [];
    await handleGenerate(request({ format, check: { game } }),
      { ...settings, now, timeoutMs: 5_000, search: false, fetcher: checker(format, game, {}, plain) });
    assert.equal(plain.length, bodies.length);
    for (const body of plain) {
      assert.equal(body.tools, undefined);
      assert.equal(body.max_output_tokens, 8_000);
      assert.doesNotMatch(body.instructions, /search the web/);
    }
  }
});

test("a year the model cannot know is told from one it can", () => {
  const today = "2026-12-25";
  for (const text of ["Who won the World Cup in 2026?", "Premier League 2025/26", "The medal table of Paris 2024",
    "2026年のワールドカップ", "２０２６年", "The season of 2027"]) {
    assert.equal(namesRecentYear({ question: text, answers: ["Spain"] }, today), true, text);
  }
  // An old year, a year far ahead, and a figure that only looks like a year.
  for (const text of ["The Oscars of 1978", "The census of 2010 and that of 2023", "A plan for 2031", "A club of 12024 members", "No year at all"]) {
    assert.equal(namesRecentYear({ question: text, answers: ["Spain"] }, today), false, text);
  }
  // The year may stand anywhere in the item: in a list's source as well as in its question.
  assert.equal(namesRecentYear([{ question: "Which ten countries?", source: "Eurostat (2025)" }], today), true);
});

test("the second reading returns what to change, and never a correction that cannot be played", async () => {
  const game = samples.quiz;
  const fixed = { ...game.items[2], options: ["Oslo", "Bergen", "Tromsø", "Stavanger"], correct: 1 };
  const other = game.items[6].options[game.items[6].correct];
  const verdicts = {
    // A changed item under "ok" is ignored: the checker said nothing was wrong.
    0: { verdict: "ok", note: "", item: { ...game.items[0], question: "Reworded for taste?" } },
    2: { verdict: "fix", note: " Bergen is the rainiest of them, not Oslo. ", item: fixed },
    // Unplayable, unchanged, or bringing in an answer the game already has: the remark is kept, the item is not.
    3: { verdict: "replace", note: "Could not be confirmed.", item: { ...game.items[3], options: ["Same", "Same", "Other", "More"] } },
    4: { verdict: "fix", note: "Nothing to change after all.", item: game.items[4] },
    8: { verdict: "replace", note: "Now repeats another answer.", item: { question: "A new question?", options: [other, "B", "C", "D"], correct: 0 } },
  };
  const response = await handleGenerate(request({ format: "quiz", check: { game } }), { ...settings, fetcher: checker("quiz", game, verdicts) });
  assert.deepEqual(await response.json(), {
    fixes: [
      { index: 2, note: "Bergen is the rainiest of them, not Oslo.", item: fixed },
      { index: 3, note: "Could not be confirmed." },
      { index: 4, note: "Nothing to change after all." },
      { index: 8, note: "Now repeats another answer." },
    ],
    checked: 10, total: 10,
  });

  // A correction is read once more before it counts. One the second reading would change again is not applied.
  const bodies = [];
  let readings = 0;
  const unsure = await handleGenerate(request({ format: "quiz", check: { game } }), { ...settings,
    fetcher: async (url, requestOptions) => {
      const asked = JSON.parse(JSON.parse(requestOptions.body).input);
      bodies.push(asked);
      if (++readings <= 2) return checker("quiz", game, { 2: verdicts[2], 7: { verdict: "fix", note: "Wrong choice marked.", item: { ...game.items[7], correct: (game.items[7].correct + 1) % 4 } } })(url, requestOptions);
      return reply({ results: asked.items.map(({ marked, ...item }) => item.question === fixed.question
        ? { verdict: "ok", note: "", item } : { verdict: "fix", note: "It was right the first time.", item: game.items[7] }) });
    } });
  assert.deepEqual((await unsure.json()).fixes, [
    { index: 2, note: "Bergen is the rainiest of them, not Oslo.", item: fixed },
    { index: 7, note: "Wrong choice marked." },
  ]);
  assert.equal(bodies.length, 3);
  assert.deepEqual(bodies[2].items.map(({ question }) => question), [game.items[2].question, game.items[7].question]);
  assert.equal(bodies[2].items[0].marked, "Bergen");

  // Two corrections made at the same time cannot both bring in the same new answer.
  const twice = (answer) => ({ verdict: "replace", note: "New clue.", item: { question: `Which one is ${answer}?`, answer } });
  const board = samples.board;
  const pair = await handleGenerate(request({ format: "board", check: { game: board } }),
    { ...settings, fetcher: checker("board", board, { 1: twice("Brand new"), 7: twice("brand new!") }) });
  assert.deepEqual((await pair.json()).fixes, [{ index: 1, note: "New clue.", item: twice("Brand new").item }, { index: 7, note: "New clue." }]);
});

test("a part that could not be read is left out, and a check that reads nothing says why", async () => {
  const game = samples.connection;
  let calls = 0;
  const half = await handleGenerate(request({ format: "connection", check: { game } }), { ...settings,
    fetcher: async (url, requestOptions) => calls++ ? new Response("", { status: 500 }) : checker("connection", game)(url, requestOptions) });
  assert.deepEqual(await half.json(), { fixes: [], checked: 4, total: 8 });
  const short = await handleGenerate(request({ format: "connection", check: { game } }), { ...settings,
    fetcher: async () => reply({ results: [] }) });
  assert.equal((await short.json()).code, "failed");
  const code = async (fetcher) => (await (await handleGenerate(request({ format: "connection", check: { game } }), { ...settings, fetcher })).json()).code;
  assert.equal(await code(async () => new Response("", { status: 429 })), "busy");
  assert.equal(await code(async () => { throw new DOMException("Timed out", "TimeoutError"); }), "timeout");
  assert.equal(await code(async () => { throw new Error("Network down"); }), "failed");
  assert.equal((await handleGenerate(request({ format: "connection", check: { game } }), { apiKey: "" })).status, 503);

  // Only a complete trivia game can be checked, and nothing is sent to the AI service for anything else.
  let providerCalls = 0;
  const fetcher = async () => { providerCalls++; return reply({ results: [] }); };
  const blank = structuredClone(game);
  blank.items[2].answer = "";
  for (const data of [
    { format: "never", check: { game: samples.never } },
    { format: "truth-dare", check: { game } },
    { format: "connection", check: {} },
    { format: "connection", check: { game: samples.quiz } },
    { format: "connection", check: { game: blank } },
    { format: "connection", check: { game }, notes: "x".repeat(1_501) },
    { format: "connection", check: { game }, language: "klingon" },
    { format: ["connection"], check: { game } },
    { format: "connection", check: null },
  ]) {
    const response = await handleGenerate(request(data), { ...settings, fetcher });
    assert.equal(response.status, 400, JSON.stringify(data).slice(0, 70));
    assert.equal((await response.json()).code, "settings");
  }
  assert.equal(providerCalls, 0);
});

test("a rewritten question is read a second time in the same request, when there is time", async () => {
  const replacement = { question: "Which Norwegian city is the rainiest?", options: ["Tromsø", "Oslo", "Bergen", "Stavanger"], correct: 1 };
  const corrected = { ...replacement, correct: 2 };
  const rewrite = async (second, data = {}) => {
    const bodies = [];
    const response = await handleGenerate(request({ ...input, notes: "A note", language: "fr",
      replace: { game: samples.quiz, index: 2, instruction: "Ask about rain" }, ...data }), {
      ...settings, timeoutMs: 60_000,
      fetcher: async (_url, requestOptions) => {
        bodies.push(JSON.parse(requestOptions.body));
        return bodies.length === 1 ? reply(data.written ?? replacement) : second();
      },
    });
    return { response, bodies };
  };
  const result = (verdict, note, item) => () => reply({ results: [{ verdict, note, item }] });

  const fine = await rewrite(result("ok", "", replacement));
  assert.deepEqual(await fine.response.json(), { item: replacement, checked: true });
  const [, check] = fine.bodies;
  assert.equal(check.text.format.name, "quiz_check");
  const asked = JSON.parse(check.input);
  assert.deepEqual(asked.items, [{ ...replacement, marked: "Oslo" }]);
  assert.equal(asked.notes, "A note");
  assert.equal(asked.avoid.length, 9);
  assert.match(check.instructions, /idiomatic French/);

  const fixed = await rewrite(result("fix", "Bergen is wetter than Oslo.", corrected));
  assert.deepEqual(await fixed.response.json(), { item: corrected, checked: true, note: "Bergen is wetter than Oslo." });
  const unsure = await rewrite(result("replace", "Could not be confirmed.", { question: "" }));
  assert.deepEqual(await unsure.response.json(), { item: replacement, checked: true, note: "Could not be confirmed.", doubt: true });
  // A check that fails costs nothing: the host still gets the new question.
  for (const second of [() => new Response("", { status: 500 }), () => { throw new Error("Network down"); }, () => reply({ results: [] })]) {
    assert.deepEqual(await (await rewrite(second)).response.json(), { item: replacement });
  }

  // A board clue is checked with its category's name, and the final clue as the final clue.
  const clue = { question: "Which snack is chips under melted cheese?", answer: "Nachos" };
  const onBoard = await rewrite(result("ok", "", clue), { format: "board", written: clue, replace: { game: samples.board, index: 7, instruction: "" } });
  assert.deepEqual(await onBoard.response.json(), { item: clue, checked: true });
  assert.equal(JSON.parse(onBoard.bodies[0].input).category, samples.board.categories[1].name);
  assert.doesNotMatch(onBoard.bodies[0].instructions, /For variety, work these angles/);
  assert.equal(JSON.parse(onBoard.bodies[1].input).category, samples.board.categories[1].name);
  const final = { category: "Last one", question: "Which film closes the night?", answer: "The credits" };
  const last = await rewrite(result("ok", "", final), { format: "board", written: final, replace: { game: samples.board, index: 25, instruction: "" } });
  assert.deepEqual(await last.response.json(), { item: final, checked: true });
  assert.match(last.bodies[1].instructions, /final clue of a Jeopardy game, with its own category name/);
  assert.equal(JSON.parse(last.bodies[1].input).category, undefined);

  // A card of a party deck has no facts to check.
  const card = { prompt: "turn an elevator ride into a tiny dance party" };
  const deck = await rewrite(() => { throw new Error("Not asked"); }, { format: "likely", written: card,
    replace: { game: samples.likely, index: 3, instruction: "" } });
  assert.deepEqual(await deck.response.json(), { item: card });
  assert.equal(deck.bodies.length, 1);
});

test("a Truth or Dare turn builds on one fact about the group at most, and forgets the facts of earlier turns", async () => {
  const turn = { format: "truth-dare", choice: "dare", difficulty: "mixed", used: ["Sell the snack bag to the table."] };
  // The game sends one fact on the turns it planned for one: the turn is built on it, without a random everyday thing.
  const planned = await sent({ ...turn, notes: "We travel with an emergency snack bag." });
  assert.equal(planned.input.notes, "We travel with an emergency snack bag.");
  assert.match(planned.body.instructions, /picked for this turn alone/);
  assert.doesNotMatch(planned.body.instructions, /If it helps, build the turn around this/);
  // Every other turn has no fact at all, and the earlier prompts are only there so they are not repeated.
  const plain = await sent({ ...turn, notes: "" });
  assert.equal(plain.input.notes, undefined);
  assert.match(plain.body.instructions, /has no fact about the group/);
  assert.match(plain.body.instructions, /do not carry on their subjects, jokes or names/);
  assert.match(plain.body.instructions, /If it helps, build the turn around this/);
  // Notes with several facts, as an earlier build sent on every turn, give one fact now and then.
  const notes = "Anna is scared of pigeons.\nMads got lost in IKEA for three hours.";
  const sometimes = await sent({ ...turn, notes }, { random: () => 0.1 });
  assert.ok(notes.split("\n").includes(sometimes.input.notes));
  assert.equal((await sent({ ...turn, notes }, { random: () => 0.9 })).input.notes, undefined);
});

test("a deck uses the group's facts on a few cards, each fact once", async () => {
  const two = (await sent({ ...input, format: "never", notes: "Anna is scared of pigeons.\nMads got lost in IKEA." })).body.instructions;
  assert.match(two, /The notes hold 2 facts or inside jokes about the group. Build one card on each of them, and only one/);
  assert.match(two, /never the first card and never two such cards in a row/);
  const many = (await sent({ ...input, format: "likely", notes: "One.\nTwo.\nThree.\nFour.\nFive.\nSix." })).body.instructions;
  assert.match(many, /The notes hold 6 facts or inside jokes about the group. Pick the 3 that make the best cards/);
  assert.match((await sent({ ...input, format: "never", notes: "" })).body.instructions, /The notes are empty/);
});

// Top 10: five rounds, each the ten highest places of a real ranking, written as seven requests at once, two of them spares.
const sevenLists = english.library.lists.slice(0, 7);
const topTenGame = { title: english.library.titles.top10, items: sevenLists.slice(0, 5) };
// A round as the AI returns it: the field of candidates it went through, each with the figure it is ranked by, and
// the ten of them that stand highest. Here the figures fall from first place on, and `more` adds to the field.
const listDraftOf = (item, figure = (place) => 1_000 - place * 10, more = []) => {
  const ranked = item.answers.map((entry, place) => ({ entry, figure: figure(place) }));
  const next = (item.outside ?? []).map((entry, place) => ({ entry, figure: figure(10 + place) }));
  return { question: item.question, source: item.source, field: [...next, ...more, ...ranked], ranked };
};

// Stands in for the AI writing a Top 10 game: each round is asked for by its number. `answer` may return a round as
// a game holds it, a round with its figures as the AI returns it, or a whole response.
// `plan` answers the two requests for a plan: nothing usable unless a test gives one, so the rounds are written
// as they are when a plan is late. The plans asked for are kept in `plans`, apart from the rounds in `bodies`.
function listWriter(bodies = [], answer = (part, item) => item, { lists = sevenLists, title = topTenGame.title, subjects = [], plan = () => ({ title: "", subjects: [] }), plans = [] } = {}) {
  const asked = {};
  return async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    if (body.text.format.name === "top10_plan") {
      plans.push(body);
      const planned = await plan(plans.length, body);
      return planned instanceof Response ? planned : reply(planned);
    }
    bodies.push(body);
    const part = Number(body.text.format.name.replace("top10_round_", "")) - 1;
    asked[part] = (asked[part] ?? 0) + 1;
    const item = await answer(part, lists[part], asked[part], JSON.parse(body.input));
    return item instanceof Response ? item : reply({ title, subject: subjects[part] ?? "", round: item.ranked ? item : listDraftOf(item) });
  };
}

test("a Top 10 game is written as seven rounds at once, two of them spares, each with a kind of ranking of its own", async () => {
  const bodies = [];
  const notes = "Jamie ordered five desserts.\nWe all went to Lisbon in May.";
  const response = await handleGenerate(request({ format: "top10", topic: "Europe by the numbers", difficulty: "hard", notes, language: "da",
    avoid: ["Which were the ten largest cities?"] }),
  { ...settings, now: () => new Date("2027-03-04T12:00:00Z"), fetcher: listWriter(bodies) });
  assert.equal(response.status, 200);
  // The game is the first five rounds that can be used.
  assert.deepEqual(await response.json(), { game: topTenGame });
  const parts = bodies.map((body) => ({ ...body, input: JSON.parse(body.input) }))
    .sort((first, second) => first.text.format.name.localeCompare(second.text.format.name));
  assert.deepEqual(parts.map((body) => body.text.format.name), [1, 2, 3, 4, 5, 6, 7].map((round) => `top10_round_${round}`));
  // Every round brings a title for the game, and is a question, its source, the field of candidates with the
  // figure each is ranked by (written first, asked for as thirteen or more, and twelve where a league has no more),
  // the ten of them that stand highest, and last whether its writer stands by it.
  for (const body of parts) assert.deepEqual(body.text.format.schema.required, ["title", "subject", "round"]);
  const round = parts[1].text.format.schema.properties.round;
  assert.deepEqual(round.required, ["question", "source", "field", "ranked", "holds"]);
  assert.equal(round.properties.holds.type, "boolean");
  assert.equal(round.properties.field.minItems, 12);
  assert.equal(round.properties.field.maxItems, 20);
  assert.equal(round.properties.ranked.minItems, 10);
  assert.equal(round.properties.ranked.maxItems, 10);
  assert.deepEqual(round.properties.ranked.items.required, ["entry", "figure"]);
  assert.equal(round.properties.ranked.items.properties.figure.type, "number");
  // The rounds cannot see each other, so each has a kind of ranking of its own, and none that has to be worked out.
  assert.equal(new Set(parts.map((body) => body.input.side)).size, 7);
  for (const body of parts) assert.doesNotMatch(body.input.side, /longest-serving|youngest|counted back from today/);
  // And a part of the topic of its own to look in: with a kind alone, three of seven asked for the same final.
  assert.equal(new Set(parts.map((body) => body.input.area)).size, 7);
  assert.match(parts[0].instructions, /Yours is the opening round, so it may be the best-known ranking the topic has/);
  for (const body of parts.slice(1)) assert.match(body.instructions, /belongs to the opening round, which is not yours: leave it alone/);
  for (const [index, body] of parts.entries()) {
    assert.equal(body.input.topic, "Europe by the numbers");
    assert.deepEqual(body.input.avoid, ["Which were the ten largest cities?"]);
    assert.match(body.instructions, /first place is worth 1 point and tenth place is worth 10/);
    assert.match(body.instructions, /choose only a ranking you know place by place/);
    assert.match(body.instructions, /Never rank by taste or opinion/);
    assert.match(body.instructions, /Prefer a ranking that is published as a ranking/);
    assert.match(body.instructions, /a list whose figures do not bear out its order is thrown away/);
    assert.match(body.instructions, new RegExp(`yours is step ${index + 1} of 7`));
    assert.match(body.instructions, /the most common mistake is that someone who belongs is left out/);
    assert.match(body.instructions, /China and the United States by area/);
    assert.match(body.instructions, /for people who quiz for fun/);
    // What the model knows by heart ends a year or two before the game is played, so a round may search the web,
    // a few times at most, and asks for the latest edition that is over. It is never dated to today.
    assert.deepEqual(body.tools, [{ type: "web_search" }]);
    assert.equal(body.max_tool_calls, 4);
    assert.equal(body.max_output_tokens, 10_000);
    assert.match(body.instructions, /Today's date is 2027-03-04\. What you know by heart ends a year or two before that/);
    assert.match(body.instructions, /search for its most recent edition, season or year that is over as of today, looking for 2027 first/);
    // The search settles which edition a round is of, never what it is about: told only to find this year's, three
    // rounds of one game left their subjects for the Eurovision final of the year.
    assert.match(body.instructions, /It never changes what your ranking is about: stay with the subject you were given or chose/);
    assert.match(body.instructions, /never date a ranking to today/);
    assert.match(body.instructions, /Put no links, citations or reference marks in anything you return/);
    assert.doesNotMatch(body.instructions, /you cannot know the last year or two for certain/);
    // A writer never explains itself in the question: it says whether the round holds.
    assert.match(body.instructions, /A question is never an explanation or an apology/);
    assert.match(body.instructions, /Never fill the field with an entry that is not real/);
    assert.match(body.instructions, /idiomatic Danish/);
    assert.doesNotMatch(body.instructions, /four choices|way in/);
  }
  // The group's facts may suggest one ranking of the night, never the first, and never become its subject.
  const noted = parts.filter((body) => body.input.notes);
  assert.equal(noted.length, 1);
  assert.notEqual(noted[0], parts[0]);
  assert.equal(noted[0].input.notes, notes);
  assert.match(noted[0].instructions, /A ranking is never about the group itself/);
  // Two of the rounds are asked for a ranking from the players' own country.
  assert.equal(parts.filter((body) => /make this a ranking from their world/.test(body.instructions)).length, 2);
  assert.equal(parts.filter((body) => /Leave out rankings that only Americans would know/.test(body.instructions)).length, 5);
});

test("a Top 10 round that cannot search the web is written from what the model knows", async () => {
  const known = /Today's date is 2027-03-04, and you cannot know the last year or two for certain/;
  const now = () => new Date("2027-03-04T12:00:00Z");
  const game = { format: "top10", topic: "The map", difficulty: "mixed", notes: "" };
  // With the search switched off no request asks for it, and a round is told to keep to a year it knows.
  const bodies = [];
  const plain = await handleGenerate(request(game), { ...settings, timeoutMs: 5_000, search: false, now, fetcher: listWriter(bodies) });
  assert.deepEqual((await plain.json()).game, topTenGame);
  assert.equal(bodies.length, 7);
  for (const body of bodies) {
    assert.equal(body.tools, undefined);
    assert.equal(body.max_tool_calls, undefined);
    assert.equal(body.max_output_tokens, 6_000);
    assert.match(body.instructions, known);
    assert.match(body.instructions, /never today's date or the year we are in/);
    assert.doesNotMatch(body.instructions, /search the web/);
  }

  // A service that turns a searching request down, as a model or an account without web search does, still writes
  // the game: every round is asked for again without the search, in the words for a writer that cannot look up.
  const asked = [];
  const writer = listWriter();
  const refused = await handleGenerate(request(game), { ...settings, timeoutMs: 5_000, now, fetcher: async (url, options) => {
    const body = JSON.parse(options.body);
    asked.push(body);
    return body.tools ? Response.json({ error: { message: "Hosted tool 'web_search' is not supported." } }, { status: 400 }) : writer(url, options);
  } });
  assert.equal(refused.status, 200);
  assert.deepEqual((await refused.json()).game, topTenGame);
  const rounds = asked.filter((body) => body.text.format.name.startsWith("top10_round_"));
  assert.ok(rounds.some((body) => body.tools));
  const without = rounds.filter((body) => !body.tools);
  assert.deepEqual(without.map((body) => body.text.format.name).sort(), [1, 2, 3, 4, 5, 6, 7].map((round) => `top10_round_${round}`));
  for (const body of without) {
    assert.match(body.instructions, known);
    assert.equal(body.max_output_tokens, 6_000);
  }
  // The plan names subjects and states no facts: it never searches.
  for (const body of asked.filter((entry) => entry.text.format.name === "top10_plan")) assert.equal(body.tools, undefined);

  // What a search reads counts towards the account's limit a minute. A round that is told "too many requests"
  // is written without the search, and the next one still tries with it.
  const crowded = [];
  const limited = await handleGenerate(request(game), { ...settings, timeoutMs: 5_000, fetcher: async (url, options) => {
    const body = JSON.parse(options.body);
    crowded.push(body);
    return body.tools && body.text.format.name === "top10_round_2" ? new Response("{}", { status: 429 }) : writer(url, options);
  } });
  assert.deepEqual((await limited.json()).game, topTenGame);
  const second = crowded.filter((body) => body.text.format.name === "top10_round_2");
  assert.deepEqual(second.map((body) => Boolean(body.tools)), [true, false]);
  assert.ok(crowded.filter((body) => body.text.format.name.startsWith("top10_round_") && body !== second[1]).every((body) => body.tools));
  // A service that is busy either way is busy.
  const busy = await handleGenerate(request(game), { ...settings, timeoutMs: 5_000, fetcher: async () => new Response("{}", { status: 429 }) });
  assert.equal(busy.status, 429);
  assert.equal((await busy.json()).code, "busy");

});

test("a quiz, a connection game and a board look up what they say about the present, and nothing else", async () => {
  // The model knows the world up to the middle of 2024. A sports quiz at Christmas 2026 never mentioned that
  // year's World Cup, and a quiz on "the news of 2026" ran out of its time.
  const now = () => new Date("2026-12-25T12:00:00Z");
  const web = [{ type: "web_search", search_context_size: "low" }];
  for (const format of ["quiz", "connection"]) {
    const { response, bodies } = await sent({ ...input, format }, { now, timeoutMs: 5_000 });
    assert.equal(response.status, 200);
    assert.equal(bodies.length, 2);
    for (const body of bodies) {
      assert.deepEqual(body.tools, web);
      assert.equal(body.max_tool_calls, 3);
      assert.equal(body.max_output_tokens, 10_000);
      assert.match(body.instructions, /Today's date is 2026-12-25\. What you know by heart ends about two years before that/);
      // What is said about the present is looked up, a topic the model cannot know is written from what it reads,
      // and a topic that lives in the present gets one item of this year.
      assert.match(body.instructions, /whatever an item says about the present has to be true today/);
      assert.match(body.instructions, /every item is about that topic itself and comes from what you read/);
      // Everything else is written from memory: a history quiz costs no search.
      assert.match(body.instructions, /Nothing else is searched for/);
      assert.doesNotMatch(body.instructions, /present nothing as current unless you are sure it still is/);
    }
    // The halves cannot see each other, and both asked who won the year's World Cup: so the first half brings in
    // the year and the second leaves it alone.
    const [first, second] = ["_first_", "_second_"].map((name) => bodies.find((body) => body.text.format.name.includes(name)));
    assert.match(first.instructions, /make one of your items, two at most, about something from 2026 that the whole table has heard of/);
    assert.match(first.instructions, /only when that finds nothing worth asking take 2025/);
    assert.match(second.instructions, /another part of this game brings in what happened in 2026/);
    assert.match(second.instructions, /add nothing of 2026 or 2025 yourself, unless the topic itself is of those years/);
    assert.doesNotMatch(second.instructions, /make one of your items/);
  }
  // Early in a year the table still thinks of last year.
  const spring = await sent(input, { now: () => new Date("2027-03-04T12:00:00Z"), timeoutMs: 5_000 });
  const opening = spring.bodies.find((body) => body.text.format.name.includes("_first_"));
  assert.match(opening.instructions, /about something from 2026 that the whole table has heard of/);
  assert.match(opening.instructions, /take 2027/);

  // A board's categories may search; its title and final clue are written from what the model knows.
  const board = await sent({ ...input, format: "board" }, { now, timeoutMs: 5_000 });
  assert.equal(board.response.status, 200);
  const categories = partsAsked(board.bodies, "board_category");
  assert.equal(categories.length, 5);
  for (const body of categories) {
    assert.deepEqual(body.tools, web);
    assert.equal(body.max_tool_calls, 3);
    assert.equal(body.max_output_tokens, 8_000);
    assert.match(body.instructions, /it is there for three things only/);
  }
  // Five categories on one topic: the first brings in the year. With a topic each, every category does.
  assert.deepEqual(categories.map((body) => /make one of your items/.test(body.instructions)), [true, false, false, false, false]);
  const topics = ["Sport", "Music", "Film", "History", "Food"];
  const five = await sent({ ...input, format: "board", topics, topic: topics.join(", ") }, { now, timeoutMs: 5_000 });
  assert.ok(partsAsked(five.bodies, "board_category").every((body) => /make one of your items/.test(body.instructions)));
  const [frame] = partsAsked(board.bodies, "board_frame");
  assert.equal(frame.tools, undefined);
  assert.equal(frame.max_output_tokens, 6_000);
  assert.match(frame.instructions, /present nothing as current unless you are sure it still is/);

  // One rewritten item is made recent only when the host asks for it.
  const replace = { game: samples.quiz, index: 2, instruction: "Ask about this year's final" };
  const rewritten = [];
  const item = await handleGenerate(request({ ...input, replace }), { ...settings, now, timeoutMs: 5_000, search: true,
    fetcher: async (_url, requestOptions) => {
      const body = JSON.parse(requestOptions.body);
      rewritten.push(body);
      return body.text.format.name === "quiz_item" ? reply({ question: "Which film opened the night?", options: ["Up", "Jaws", "Heat", "Big"], correct: 0 })
        : reply({ results: JSON.parse(body.input).items.map(({ marked, ...kept }) => ({ verdict: "ok", note: "", item: kept })) });
    } });
  assert.equal(item.status, 200);
  const [asked] = rewritten;
  assert.deepEqual(asked.tools, web);
  assert.equal(asked.max_output_tokens, 5_000);
  assert.match(asked.instructions, /when the requested change asks for something from 2026 or 2025, search for it/);
  assert.doesNotMatch(asked.instructions, /make one of your items/);

  // Without the web everything is written as before, and so it is when the service turns the search down.
  const plain = await sent(input, { now, timeoutMs: 5_000, search: false });
  for (const body of plain.bodies) {
    assert.equal(body.tools, undefined);
    assert.equal(body.max_output_tokens, 8_000);
    assert.match(body.instructions, /present nothing as current unless you are sure it still is/);
  }
  const refused = [];
  const without = await handleGenerate(request(input), { ...settings, now, timeoutMs: 5_000, fetcher: async (url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    refused.push(body);
    return body.tools ? new Response("{}", { status: 400 }) : halfWriter(samples.quiz)(url, requestOptions);
  } });
  assert.equal(without.status, 200);
  assert.ok(refused.some((body) => body.tools));
  assert.equal(refused.filter((body) => !body.tools).length, 2);

  // The cards are about the people in the room and never search.
  for (const format of ["likely", "never"]) {
    assert.equal((await sent({ ...input, format }, { now, timeoutMs: 5_000 })).body.tools, undefined);
  }
  const turn = await sent({ format: "truth-dare", choice: "truth", difficulty: "mixed", notes: "", used: [] },
    { now, timeoutMs: 5_000, draft: { prompt: "Which film do you only pretend to like?" } });
  assert.equal(turn.response.status, 200);
  assert.equal(turn.body.tools, undefined);
});

test("a round its writer does not stand by is left out, and a spare takes its place", async () => {
  // Looked up, a ranking can turn out to have no list of ten: nine people have held the office, or seventh place
  // is shared. The writer then says so, where it once explained itself in the question.
  const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter([], (part, item) => part === 1
      ? { ...listDraftOf({ ...item, question: "No valid round: seventh place is shared." }), holds: false } : { ...listDraftOf(item), holds: true }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).game, { ...topTenGame, items: [0, 2, 3, 4, 5].map((part) => sevenLists[part]) });
});

test("a Top 10 game has as many rounds as the host asked for, with spares that grow with it", async () => {
  // Fourteen rankings that are none of them the same: the ready-made ones, and three more made from them.
  const many = [...english.library.lists, ...english.library.lists.slice(0, 3).map((item, index) => ({ ...item,
    question: `${item.question} (set ${index + 2})`, answers: item.answers.map((entry) => `${entry} II`), outside: [] }))];
  assert.equal(many.length, 14);
  const play = async (rounds, notes = "") => {
    const bodies = [];
    const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes, ...(rounds === undefined ? {} : { rounds }) }),
      { ...settings, timeoutMs: 5_000, fetcher: listWriter(bodies, undefined, { lists: many }) });
    return { response, bodies: bodies.map((body) => ({ ...body, input: JSON.parse(body.input) })) };
  };
  // A game of five has two spares; a short one keeps two, and a long one has more, so its last round is no
  // slower in coming: ten rounds are the first ten of fourteen.
  for (const [rounds, written] of [[undefined, 7], [1, 3], [3, 5], [5, 7], [6, 9], [8, 12], [10, 14]]) {
    const { response, bodies } = await play(rounds);
    assert.equal(response.status, 200, `${rounds} rounds`);
    const { game } = await response.json();
    assert.deepEqual(game.items, many.slice(0, rounds ?? 5), `${rounds} rounds`);
    assert.equal(bodies.length, written, `${rounds} rounds`);
    for (const [index, body] of bodies.sort((first, second) => Number(first.text.format.name.slice(12)) - Number(second.text.format.name.slice(12))).entries()) {
      assert.match(body.instructions, new RegExp(`yours is step ${index + 1} of ${written}\\b`));
    }
    // About two rounds in five are asked for a ranking from the players' own world.
    assert.equal(bodies.filter((body) => /make this a ranking from their world/.test(body.instructions)).length, 0);
  }
  const danish = await handleGenerate(request({ format: "top10", topic: "Sport", difficulty: "mixed", notes: "", language: "da", rounds: 10 }),
    { ...settings, timeoutMs: 5_000, fetcher: listWriter([], undefined, { lists: many }) });
  assert.equal((await danish.json()).game.items.length, 10);
  // The host's facts may shape one round that is not the first: a game of one round has no such round.
  const single = await play(1, "We all follow Formula 1.");
  assert.ok(single.bodies.every((body) => body.input.notes === undefined));
  const eight = await play(8, "We all follow Formula 1.");
  const noted = eight.bodies.filter((body) => body.input.notes);
  assert.equal(noted.length, 1);
  assert.notEqual(noted[0].text.format.name, "top10_round_1");
  // A number of rounds a game cannot have is refused before anything is written.
  for (const rounds of [0, 11, 2.5, "5", null]) {
    const { response, bodies } = await play(rounds);
    assert.equal(response.status, 400, String(rounds));
    assert.equal((await response.json()).code, "settings");
    assert.equal(bodies.length, 0);
  }
});

test("a Top 10 game is planned first: every round is given a subject of its own to stay on", async () => {
  const subjects = ["Eurovision final", "Olympic medal table", "Premier League table", "worldwide box office of a year",
    "German federal states by population", "Formula 1 drivers' championship", "Tour de France general classification"];
  const plans = [];
  const bodies = [];
  const notes = "We all follow Formula 1.\nTwo of us are from Leeds.";
  const response = await handleGenerate(request({ format: "top10", topic: "Europe by the numbers", difficulty: "mixed", notes, language: "de",
    avoid: ["Which were the ten largest cities?"] }),
  { ...settings, timeoutMs: 5_000, fetcher: listWriter(bodies, undefined, { plans, plan: () => ({ title: "Europa in Zahlen", subjects }) }) });
  assert.equal(response.status, 200);
  const { game } = await response.json();
  // The plan's title is the game's: it is about the whole night, where a round's title is about its own ranking.
  assert.equal(game.title, "Europa in Zahlen");
  assert.deepEqual(game.items, sevenLists.slice(0, 5));
  // The plan is asked for twice at once, so a slow one does not hold the game up: the first whole plan is taken.
  assert.equal(plans.length, 2);
  for (const body of plans) {
    assert.equal(body.text.format.name, "top10_plan");
    assert.deepEqual(body.text.format.schema.required, ["title", "subjects", "settled"]);
    assert.deepEqual(body.text.format.schema.properties.settled, { type: "array", items: { type: "boolean" }, minItems: 7, maxItems: 7 });
    // It also says which rankings are settled for good, so that only the others are looked up on the web.
    assert.match(body.instructions, /settled says for each subject, in the same order, whether its ranking is settled for good/);
    assert.match(body.instructions, /when in doubt say false/);
    assert.match(body.instructions, /every list in order that someone can still join at the end/);
    // A parliament seldom seats twelve parties: rounds on an election by seats were thrown away one after another.
    assert.match(body.instructions, /An election is ranked by votes, never by seats/);
    assert.match(body.instructions, /Return the title, the subjects and settled\./);
    assert.equal(body.text.format.schema.properties.subjects.minItems, 7);
    assert.equal(body.text.format.schema.properties.subjects.maxItems, 7);
    // It names subjects and states no facts, so it alone is written with less thought than the model's own level.
    assert.deepEqual(body.reasoning, { effort: "low" });
    assert.match(body.instructions, /Name 7 subjects on the input's topic/);
    assert.match(body.instructions, /no two subjects are the same thing or two sides of one thing/);
    assert.match(body.instructions, /one contest, league or prize is one subject however many tables or categories it has/);
    assert.match(body.instructions, /at most 2 of the 7 subjects are of that kind/);
    assert.match(body.instructions, /sales and airplay charts, year-end ones too; career and all-time records/);
    assert.match(body.instructions, /never a reason to leave it: a night on history has no league table/);
    // Read as the model wrote it: a night on Japan was given the Eurovision final, copied from the brief's examples.
    assert.match(body.instructions, /the topic comes before everything else in this brief: a night on a country is that country all through/);
    assert.match(body.instructions, /those show the form only, and none of them belongs in a night on anything else/);
    // Two rounds in five are from the players' own world, and the plan says so in numbers.
    assert.match(body.instructions, /The players are most likely from Germany, Austria and Switzerland\..*about 2 of the 7 subjects are from their world/);
    assert.match(body.instructions, /Write the title in natural German/);
    // The host's facts go to the plan and to no writer: one fact may decide one subject, never the first.
    assert.match(body.instructions, /One fact, and only one, may decide what one subject is/);
    const input = JSON.parse(body.input);
    assert.equal(input.topic, "Europe by the numbers");
    assert.equal(input.notes, notes);
    assert.deepEqual(input.avoid, ["Which were the ten largest cities?"]);
    assert.equal(input.areas.length, 11);
  }
  const rounds = bodies.map((body) => ({ ...body, input: JSON.parse(body.input) }))
    .sort((first, second) => first.text.format.name.localeCompare(second.text.format.name));
  assert.equal(rounds.length, 7);
  rounds.forEach((body, part) => {
    // A writer gets its subject in place of an area and a kind, and is told to stay on it.
    assert.equal(body.input.subject, subjects[part]);
    assert.ok(!("area" in body.input) && !("side" in body.input) && !("notes" in body.input));
    assert.match(body.instructions, /the input's subject is yours: write a ranking of that subject and of nothing else/);
    assert.match(body.instructions, /Stay on your subject even when a more famous list comes to mind/);
    assert.doesNotMatch(body.instructions, /area is the part of the topic to look in/);
    assert.doesNotMatch(body.instructions, /make this a ranking from their world/);
    assert.match(body.instructions, new RegExp(`yours is step ${part + 1} of 7\\b`));
    // A round is written at the model's own level of thought, as before.
    assert.equal(body.reasoning, undefined);
    // A plan that says nothing about what is settled leaves every round free to look its ranking up.
    assert.deepEqual(body.tools, [{ type: "web_search" }]);
  });
});

test("a round on a subject the plan calls settled for good is written from memory, and the others are looked up", async () => {
  // A search is paid for apiece. Europe's largest countries by area are the same every year, and a round on them
  // that searched came back asking for one website's list of 2024.
  const subjects = ["Eurovision final", "European countries by area", "Premier League table", "Mountains of the Alps by height",
    "German federal states by population", "Formula 1 drivers' championship", "First ten Tour de France winners"];
  const settled = [false, true, false, true, false, false, true];
  const sent = async (plan, options = {}) => {
    const bodies = [];
    const response = await handleGenerate(request({ format: "top10", topic: "Europe by the numbers", difficulty: "mixed", notes: "" }),
      { ...settings, timeoutMs: 5_000, now: () => new Date("2026-12-25T12:00:00Z"), ...options, fetcher: listWriter(bodies, undefined, { plan: () => plan }) });
    assert.equal(response.status, 200);
    return bodies.sort((first, second) => first.text.format.name.localeCompare(second.text.format.name));
  };
  const rounds = await sent({ title: "Europe by the numbers", subjects, settled });
  assert.equal(rounds.length, 7);
  rounds.forEach((body, part) => {
    assert.equal(JSON.parse(body.input).subject, subjects[part]);
    if (settled[part]) {
      assert.equal(body.tools, undefined, subjects[part]);
      assert.equal(body.max_tool_calls, undefined);
      assert.equal(body.max_output_tokens, 6_000);
      assert.match(body.instructions, /you cannot know the last year or two for certain/);
      assert.doesNotMatch(body.instructions, /search for its most recent edition/);
      // A plan that calls "Danish prime ministers in order" settled got "the ten latest, up to the end of 2022".
      assert.match(body.instructions, /The plan holds your subject to be settled for good/);
      assert.match(body.instructions, /Never its latest ten, and never a list that has to be closed at a date/);
    } else {
      assert.deepEqual(body.tools, [{ type: "web_search" }], subjects[part]);
      assert.equal(body.max_tool_calls, 4);
      assert.equal(body.max_output_tokens, 10_000);
      assert.match(body.instructions, /search for its most recent edition, season or year that is over as of today, looking for 2026 first/);
      assert.doesNotMatch(body.instructions, /settled for good/);
    }
  });
  // Anything but a plain yes is a no: a plan whose answer is not whole leaves every round free to search.
  for (const broken of [undefined, settled.slice(0, 6), "all of them"]) {
    const all = await sent({ title: "Europe by the numbers", subjects, settled: broken });
    assert.ok(all.every((body) => body.tools), String(broken));
  }
  // Without the web nothing is looked up, settled or not.
  const plain = await sent({ title: "Europe by the numbers", subjects, settled }, { search: false });
  assert.ok(plain.every((body) => body.tools === undefined));
});

test("requests that are still out when the game is done are ended, so nothing more is paid for", async () => {
  // Five rounds make the game. The two spares are still being written, each with searches to pay for: they are
  // ended when the game is on its way to the host.
  const signals = [];
  const hung = (signal) => new Promise((resolve, reject) => {
    signals.push(signal);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const writer = listWriter([], undefined, { plan: () => ({ title: "", subjects: [] }) });
  const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: (url, options) => {
      const { name } = JSON.parse(options.body).text.format;
      return name === "top10_round_6" || name === "top10_round_7" ? hung(options.signal) : writer(url, options);
    },
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).game.items.length, 5);
  assert.equal(signals.length, 2);
  assert.ok(signals.every((signal) => signal.aborted));
});

test("a plan that is late, refused or not whole is done without, and never costs the game", async () => {
  const subjects = ["a", "b", "c", "d", "e", "f", "g"];
  const play = async (plan, timeoutMs = 2_000) => {
    const bodies = [];
    const began = Date.now();
    const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }),
      { ...settings, timeoutMs, fetcher: listWriter(bodies, undefined, { plan }) });
    return { response, took: Date.now() - began, inputs: bodies.map((body) => JSON.parse(body.input)) };
  };
  const unplanned = ({ response, inputs }) => {
    assert.equal(response.status, 200);
    assert.equal(inputs.length, 7);
    assert.ok(inputs.every((input) => input.area && input.side && !("subject" in input)));
  };
  // A subject short, a subject that is no text, an empty one, and an answer that is no plan at all.
  for (const broken of [{ title: "T", subjects: subjects.slice(0, 6) }, { title: "T", subjects: [...subjects.slice(0, 6), 7] },
    { title: "T", subjects: [...subjects.slice(0, 6), " "] }, { title: "T" }, null]) {
    unplanned(await play(() => broken));
  }
  // The model busy or down for the plan: the rounds are still asked for.
  unplanned(await play(() => new Response("{}", { status: 429 })));
  unplanned(await play(() => new Response("{}", { status: 500 })));
  unplanned(await play(() => { throw new Error("network"); }));
  // A plan has a fifth of the time. When neither is back by then the rounds are written without one, at once.
  const slow = (value, ms) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
  const late = await play(() => slow({ title: "T", subjects }, 1_500), 1_000);
  unplanned(late);
  assert.ok(late.took >= 180 && late.took < 700, String(late.took));
  // One of the two plans is slow and the other is not: the game goes on with the one that is back.
  const one = await play((asked) => (asked === 1 ? slow({ title: "T", subjects }, 1_500) : { title: "T", subjects }), 1_000);
  assert.equal(one.response.status, 200);
  assert.ok(one.took < 150, String(one.took));
  assert.deepEqual(one.inputs.map((input) => input.subject).sort(), subjects);
  // The first plan back is broken and the second is whole: the whole one is waited for and taken.
  const second = await play((asked) => (asked === 1 ? { title: "T", subjects: [] } : slow({ title: "T", subjects }, 60)), 2_000);
  assert.deepEqual(second.inputs.map((input) => input.subject).sort(), subjects);
});

test("a planned round is known by the subject it was given and by the one its writer says it wrote about", async () => {
  // Read as the model wrote it: given "German companies by revenue", a writer came back with the Bundesliga's
  // final table, which was another round's subject. The game takes rounds on subjects of their own first.
  const planned = ["Bundesliga table", "city populations", "German companies by revenue", "airports", "elections", "rivers", "mountains"];
  const written = ["Bundesliga", "Städte", "Fußball-Bundesliga", "Flughäfen", "Bundestagswahl", "Flüsse", "Berge"];
  const response = await handleGenerate(request({ format: "top10", topic: "Deutschland", difficulty: "mixed", notes: "" }),
    { ...settings, timeoutMs: 5_000, fetcher: listWriter([], undefined, { subjects: written, plan: () => ({ title: "Deutschland", subjects: planned }) }) });
  const { game } = await response.json();
  assert.deepEqual(game.items, [0, 1, 3, 4, 5].map((part) => sevenLists[part]));
  // A writer that calls its subject by another name is still on it: the planned subject counts as well.
  const renamed = await handleGenerate(request({ format: "top10", topic: "Deutschland", difficulty: "mixed", notes: "" }),
    { ...settings, timeoutMs: 5_000, fetcher: listWriter([], undefined, { subjects: ["Fußball", "Städte", "Umsätze", "Flughäfen", "Wahlen", "Flüsse", "Berge"],
      plan: () => ({ title: "Deutschland", subjects: planned }) }) });
  assert.deepEqual((await renamed.json()).game.items, sevenLists.slice(0, 5));
});

test("every difficulty has its own kind of Top 10 list", async () => {
  for (const [difficulty, wording] of [["easy", /a list of household names/], ["mixed", /pub-quiz level/], ["hard", /takes real knowledge/]]) {
    const bodies = [];
    const response = await handleGenerate(request({ format: "top10", topic: "Sport", difficulty, notes: "" }),
      { ...settings, fetcher: listWriter(bodies) });
    assert.equal(response.status, 200, difficulty);
    for (const body of bodies) assert.match(body.instructions, wording);
  }
});

test("a Top 10 list is held to its own figures, and a spare round takes the place of one that does not hold", async () => {
  // Read as the model wrote them: Luxembourg's first Eurovision win of 1961 stood after Italy's of 1964, two
  // drivers level on 25 wins shared tenth place, and a list ended on an entry level with the next in line.
  const cases = {
    "two places the wrong way round": (item) => listDraftOf(item, (place) => [1956, 1957, 1958, 1963, 1964, 1961, 1966, 1967, 1968, 1970, 1971, 1974, 1978][place]),
    "two places level": (item) => listDraftOf(item, (place) => place === 8 || place === 9 ? 27 : 105 - place * 8 - (place > 9 ? 60 : 0)),
    "tenth place level with the next in line": (item) => listDraftOf({ ...item, outside: ["Jim Clark"] }, (place) => place >= 9 ? 25 : 105 - place * 8),
    // The most common mistake: someone who belongs is left out. The field the writer went through shows it.
    "a candidate of the field that reaches tenth place": (item) => listDraftOf(item, undefined, [{ entry: "Jersey Boys", figure: 925 }]),
  };
  for (const [name, broken] of Object.entries(cases)) {
    const bodies = [];
    const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }),
      { ...settings, timeoutMs: 5_000, fetcher: listWriter(bodies, (part, item) => part === 1 ? broken(item) : item) });
    assert.equal(response.status, 200, name);
    assert.deepEqual((await response.json()).game.items, [0, 2, 3, 4, 5].map((part) => sevenLists[part]), name);
    // Nothing had to be written a second time.
    assert.equal(bodies.length, 7, name);
  }
  // A ranking that runs from the smallest up holds as well. The places just outside the list are the best of the
  // field that are not on it, as far as they are in line: two of them level are cut short.
  const rising = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter([], (part, item) => part === 0
      ? listDraftOf({ ...item, outside: ["Eleven", "Twelve", "Thirteen"] }, (place) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 13][place],
        [{ entry: "Fourteen", figure: 14 }, { entry: item.answers[2].toUpperCase(), figure: 3 }]) : item),
  });
  assert.deepEqual((await rising.json()).game.items[0], { ...sevenLists[0], outside: ["Eleven"] });
  const four = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter([], (part, item) => part === 0
      ? listDraftOf({ ...item, outside: ["Thirteen", "Eleven", "Fourteen", "Twelve"] }, (place) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 11, 14, 12][place]) : item),
  });
  // At most three, in their order, whatever order the field was written in.
  assert.deepEqual((await four.json()).game.items[0].outside, ["Eleven", "Twelve", "Thirteen"]);
});

test("a game prefers rounds on different subjects, and does not wait for the slowest round to get them", async () => {
  const play = (subjects, answer, timeoutMs = 5_000) => handleGenerate(request({ format: "top10", topic: "Film and music", difficulty: "mixed", notes: "" }),
    { ...settings, timeoutMs, fetcher: listWriter([], answer, { subjects }) }).then((response) => response.json());
  const picked = ({ game }) => game.items.map((item) => sevenLists.indexOf(sevenLists.find((list) => list.question === item.question)));
  // Read as the model wrote it: three rounds of one game were about Eurovision. With seven written and five
  // played, the rounds on a subject of their own come first, and the game stays in the rounds' order.
  const eurovision = ["Eurovision", "box office", "the Eurovision", "Eurovision Song Contest", "Broadway", "albums", "charts"];
  assert.deepEqual(picked(await play(eurovision)), [0, 1, 4, 5, 6]);
  // A subject is one subject whatever its case, accents or article; a round that names none is one of its own.
  // Four subjects among seven rounds: the fifth place goes to the first round that is left.
  assert.deepEqual(picked(await play(["Box office", "", "the box-office", "", "BOX OFFICE", "Cinéma", "cinema"])), [0, 1, 2, 3, 5]);
  // Variety is a preference, never a reason to leave a place empty.
  assert.deepEqual(picked(await play(Array(7).fill("Eurovision"))), [0, 1, 2, 3, 4]);
  // Five rounds on five subjects end the wait: the game is not held up by a slow sixth and seventh.
  const slow = (value, ms) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
  const began = Date.now();
  assert.deepEqual(picked(await play(["a", "b", "c", "d", "e", "f", "g"], (part, item) => part >= 5 ? slow(item, 1_500) : item)), [0, 1, 2, 3, 4]);
  assert.ok(Date.now() - began < 1_000);
  // With two rounds on one subject among the first five, the game waits for a round on another, but only until
  // the slow rounds would be asked for again (after 45% of the time there is).
  assert.deepEqual(picked(await play(["a", "a", "c", "d", "e", "f", "g"], (part, item) => part >= 5 ? slow(item, 120) : item, 2_000)), [0, 2, 3, 4, 5]);
  const waited = Date.now();
  assert.deepEqual(picked(await play(["a", "a", "c", "d", "e", "f", "g"], (part, item) => part >= 5 ? slow(item, 2_000) : item, 600)), [0, 1, 2, 3, 4]);
  assert.ok(Date.now() - waited < 1_500);
});

test("a Top 10 round that came numbered is tidied, and rounds the spares do not cover are written once more", async () => {
  const bodies = [];
  const [first, second] = sevenLists;
  const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter(bodies, (part, item, asked) =>
      // Round 2 comes numbered; round 3 first asks for round 1's ranking again; round 4 first comes a place short;
      // round 5 never comes right.
      part === 1 ? { ...item, answers: item.answers.map((entry, index) => `${index + 1}. ${entry}`) }
        : part === 2 && asked === 1 ? { ...first, question: "Which ten countries have the most people today?", answers: [...first.answers].reverse() }
          : part === 3 && asked === 1 || part === 4 ? { ...item, answers: item.answers.slice(0, 9) }
            : item),
  });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).game, { ...topTenGame, items: [0, 1, 2, 3, 5].map((part) => sevenLists[part]) });
  // The spares covered two of the three; one more round was needed, and two were asked for again to be safe,
  // told what the rounds that hold already ask.
  const again = bodies.filter((body) => JSON.parse(body.input).taken);
  assert.deepEqual(again.map((body) => body.text.format.name).sort(), ["top10_round_3", "top10_round_4"]);
  for (const body of again) {
    const { taken } = JSON.parse(body.input);
    assert.deepEqual(taken, [first.question, second.question, sevenLists[5].question, sevenLists[6].question]);
    assert.match(body.instructions, /other rounds of this game already ask them/);
  }
});

test("a Top 10 game that is short of a round is refused, not played with a hole in it", async () => {
  // Two rounds that never come right are covered by the spares.
  const covered = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter([], (part, item) => part === 2 || part === 3 ? { ...item, answers: item.answers.slice(0, 9) } : item),
  });
  assert.deepEqual((await covered.json()).game.items, [0, 1, 4, 5, 6].map((part) => sevenLists[part]));
  // Three are one too many.
  const refused = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 5_000,
    fetcher: listWriter([], (part, item) => part >= 2 && part <= 4 ? { ...item, answers: item.answers.slice(0, 9) } : item),
  });
  assert.equal(refused.status, 502);
  assert.equal((await refused.json()).code, "incomplete-game");
  // A game nobody gave a title is no game either; one round with a title is enough.
  const untitled = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }),
    { ...settings, timeoutMs: 5_000, fetcher: listWriter([], undefined, { title: " " }) });
  assert.equal(untitled.status, 502);
});

test("with no time for another try, a ranking asked twice still makes a game for the builder to put right", async () => {
  const slow = (value, ms) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
  const twin = { ...sevenLists[0], question: "Which ten countries are home to the most people?" };
  // Rounds 3, 4 and 5 all ask for round 1's ranking, and every round takes most of the time there is.
  const response = await handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "" }), {
    ...settings, timeoutMs: 600,
    fetcher: listWriter([], (part, item) => slow(part >= 2 && part <= 4 ? twin : item, 480)),
  });
  assert.equal(response.status, 200);
  const { game } = await response.json();
  // One of them fills the game, and no more than is needed.
  assert.deepEqual(game.items.map(({ question }) => question),
    [sevenLists[0].question, sevenLists[1].question, twin.question, sevenLists[5].question, sevenLists[6].question]);
});

test("one Top 10 round is rewritten for its place, held to its figures, and never asks what another round asks", async () => {
  const fresh = english.library.lists[7];
  const asked = [];
  const rewrite = (drafts) => handleGenerate(request({ format: "top10", topic: "The map", difficulty: "mixed", notes: "",
    replace: { game: topTenGame, index: 2, instruction: "Make it about space" } }), {
    ...settings, timeoutMs: 5_000,
    fetcher: async (_url, requestOptions) => {
      const body = JSON.parse(requestOptions.body);
      asked.push({ ...body, input: JSON.parse(body.input) });
      // A second reading of the new round finds nothing.
      if (body.text.format.name.endsWith("_check")) {
        return reply({ results: JSON.parse(body.input).items.map((item) => ({ verdict: "ok", note: "", item })) });
      }
      return reply(drafts[Math.min(asked.filter((entry) => !entry.text.format.name.endsWith("_check")).length - 1, drafts.length - 1)]);
    },
  });
  const numbered = listDraftOf({ ...fresh, answers: fresh.answers.map((entry, index) => `${index + 1}. ${entry}`) });
  const done = await rewrite([numbered]);
  assert.equal(done.status, 200);
  assert.deepEqual((await done.json()).item, fresh);
  assert.deepEqual(asked[0].text.format.schema.required, ["question", "source", "field", "ranked", "holds"]);
  assert.match(asked[0].instructions, /Write one round to take the place of the round at the draft's zero-based index/);
  assert.match(asked[0].instructions, /choose only a ranking you know place by place/);
  // A new round may search the web like a whole game's, and so may its second reading.
  for (const body of asked) {
    assert.deepEqual(body.tools, [{ type: "web_search" }]);
    assert.match(body.instructions, /What you know by heart ends a year or two before that/);
  }
  assert.equal(asked[0].input.replace.instruction, "Make it about space");
  assert.equal(asked[0].input.replace.index, 2);

  asked.length = 0;
  const twin = listDraftOf({ ...topTenGame.items[0], question: "Which ten countries are home to the most people?" });
  const second = await rewrite([twin, listDraftOf(fresh)]);
  assert.deepEqual((await second.json()).item, fresh);
  assert.match(asked[1].input.revision, /Another round of this game already asks/);
  assert.ok(asked[1].input.revision.includes(topTenGame.items[0].question));

  asked.length = 0;
  const stuck = await rewrite([twin]);
  assert.equal(stuck.status, 502);
  assert.equal((await stuck.json()).code, "repeat");

  // A new round whose figures do not bear out its order is written once more, and never put in.
  asked.length = 0;
  const level = listDraftOf(fresh, (place) => place === 4 ? 970 : 1_000 - place * 10);
  const sound = await rewrite([level, listDraftOf(fresh)]);
  assert.deepEqual((await sound.json()).item, fresh);
  assert.match(asked[1].input.revision, /did not bear out its order/);
  asked.length = 0;
  const unsound = await rewrite([level]);
  assert.equal(unsound.status, 502);
  assert.equal((await unsound.json()).code, "incomplete-item");

  // Nor is a round its writer does not stand by: it is written once more, as another ranking.
  asked.length = 0;
  const left = await rewrite([{ ...listDraftOf(fresh), holds: false }, listDraftOf(fresh)]);
  assert.deepEqual((await left.json()).item, fresh);
  assert.match(asked[1].input.revision, /did not hold/);
  asked.length = 0;
  assert.equal((await rewrite([{ ...listDraftOf(fresh), holds: false }])).status, 502);
});

test("a Top 10 game gets a second reading, one list per request, and a corrected list is read again", async () => {
  const bodies = [];
  const game = { ...topTenGame, language: "en" };
  const clean = await handleGenerate(request({ format: "top10", check: { game } }), { ...settings, fetcher: checker("top10", game, {}, bodies) });
  assert.deepEqual(await clean.json(), { fixes: [], checked: 5, total: 5 });
  assert.deepEqual(bodies.map((body) => body.input.items.length), [1, 1, 1, 1, 1]);
  // Three of these five lists name 2024 or later, in their question or their source.
  assert.equal(bodies.filter((body) => body.tools).length, 3);
  for (const body of bodies) {
    assert.equal(body.text.format.name, "top10_check");
    assert.match(body.instructions, /one round of a Top 10 game/);
    // The checker does the work before it gives a verdict: a figure for every place, and who else could belong.
    // A list that names 2024 or a later year is past what it knows by heart, so it reads the list against a
    // source: one search and the page with the table. Any other list it reads from what it knows, as it always
    // did, and that costs nothing.
    if (namesRecentYear(body.input.items, "2026-12-25")) {
      assert.deepEqual(body.tools, [{ type: "web_search" }]);
      assert.equal(body.max_tool_calls, 2);
      assert.equal(body.max_output_tokens, 12_000);
      assert.match(body.instructions, /write the figure the source you read gives it/);
      assert.match(body.instructions, /a list is never wrong because it is newer than what you remember/);
      assert.match(body.instructions, /to a year or season that is not over/);
    } else {
      assert.equal(body.tools, undefined);
      assert.equal(body.max_output_tokens, 8_000);
      assert.match(body.instructions, /write the figure you yourself know it by/);
      assert.doesNotMatch(body.instructions, /Search the web/);
    }
    assert.match(body.instructions, /Never settle a tie with a rule of your own/);
    assert.match(body.instructions, /a question may ask for one of the ten/);
    const result = body.text.format.schema.properties.results.items;
    assert.deepEqual(result.required, ["figures", "rivals", "doubt", "verdict", "note", "item"]);
    assert.equal(result.properties.figures.minItems, 10);
    assert.equal(result.properties.rivals.maxItems, 4);
    assert.deepEqual(result.properties.item.required, ["question", "source", "answers", "outside"]);
    // The other rounds' questions are listed, so a new round cannot ask one of them again, and those of the rounds
    // before this one, so a round that asks what an earlier one asks in other words can be told.
    assert.match(body.instructions, /even in other words or with the entries named another way/);
    assert.deepEqual(body.input.earlier, game.items.slice(0, game.items.findIndex((item) => item.question === body.input.items[0].question)).map(({ question }) => question));
    assert.equal(body.input.avoid.length, 4);
    assert.ok(body.input.avoid.every((question) => game.items.some((item) => item.question === question)));
  }

  // Without the web the checker goes by its own figures, and doubts a year it cannot know.
  bodies.length = 0;
  await handleGenerate(request({ format: "top10", check: { game } }), { ...settings, search: false, fetcher: checker("top10", game, {}, bodies) });
  assert.equal(bodies.length, 5);
  for (const body of bodies) {
    assert.equal(body.tools, undefined);
    assert.equal(body.max_output_tokens, 8_000);
    assert.match(body.instructions, /write the figure you yourself know it by/);
    assert.match(body.instructions, /to a year whose final figures you cannot know/);
    assert.doesNotMatch(body.instructions, /Search the web/);
  }

  // Two places the wrong way round are put right. A round that cannot be trusted is a remark for the host and no
  // more, whatever the checker wrote in its place, and so is a correction that is no list.
  const swapped = { ...game.items[1], answers: game.items[1].answers.map((entry, index, all) => index === 3 ? all[4] : index === 4 ? all[3] : entry) };
  const other = english.library.lists[7];
  const twin = { ...game.items[0], question: "Which ten countries are home to the most people?" };
  bodies.length = 0;
  const found = await handleGenerate(request({ format: "top10", check: { game } }), { ...settings, fetcher: checker("top10", game, {
    1: { verdict: "fix", note: "Libya and Chad were the wrong way round.", item: { ...swapped, answers: swapped.answers.map((entry, index) => `${index + 1}. ${entry}`) } },
    2: { verdict: "replace", note: "Sources disagree about ninth and tenth place.", item: other },
    4: { verdict: "replace", note: "The order is not certain.", item: twin },
    3: { verdict: "fix", note: "This is not a list.", item: { ...game.items[3], answers: game.items[3].answers.slice(0, 9) } },
  }, bodies) });
  const { fixes, checked, total } = await found.json();
  assert.deepEqual([checked, total], [5, 5]);
  assert.deepEqual(fixes.find(({ index }) => index === 1), { index: 1, note: "Libya and Chad were the wrong way round.", item: swapped });
  assert.deepEqual(fixes.find(({ index }) => index === 2), { index: 2, note: "Sources disagree about ninth and tenth place." });
  assert.deepEqual(fixes.find(({ index }) => index === 4), { index: 4, note: "The order is not certain." });
  assert.deepEqual(fixes.find(({ index }) => index === 3), { index: 3, note: "This is not a list." });
  // The corrected list was read once more, by itself.
  assert.deepEqual(bodies.slice(5).map((body) => body.input.items[0].question), [swapped.question]);
  for (const body of bodies) assert.match(body.instructions, /For a round, replace writes nothing new: the host is shown your note and decides/);

  // A correction that asks for the ranking of another round stays a remark, and so does one whose second reading
  // gives figures that go against it.
  const level = Array.from({ length: 10 }, (_, place) => place === 4 ? 85 : 100 - place * 5);
  let readings = 0;
  const again = await handleGenerate(request({ format: "top10", check: { game } }), { ...settings, fetcher: async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    const [item] = JSON.parse(body.input).items;
    const index = game.items.findIndex(({ question }) => question === item.question);
    const second = index < 0 || JSON.stringify(item) !== JSON.stringify(game.items[index]);
    if (second) readings += 1;
    return reply({ results: [second ? { figures: level, rivals: [], doubt: "Fourth and fifth place are level.", verdict: "ok", note: "", item }
      : index === 1 ? { verdict: "fix", note: "Libya and Chad were the wrong way round.", item: swapped }
        : index === 4 ? { verdict: "fix", note: "The order was not certain.", item: twin }
          : { verdict: "ok", note: "", item }] });
  } });
  assert.deepEqual((await again.json()).fixes, [{ index: 1, note: "Libya and Chad were the wrong way round." }, { index: 4, note: "The order was not certain." }]);
  assert.ok(readings >= 1);
});

test("a Top 10 list the checker passed is still doubted when the checker's own figures go against it", async () => {
  const game = { ...topTenGame, language: "en" };
  const falling = Array.from({ length: 10 }, (_, place) => 100 - place * 5);
  const passed = (item, work) => ({ figures: falling, rivals: [], doubt: "", verdict: "ok", note: "", item, ...work });
  const reading = (work) => handleGenerate(request({ format: "top10", check: { game } }), { ...settings, fetcher: checker("top10", game, {
    // Two places the wrong way round by the checker's figures.
    0: passed(game.items[0], { figures: falling.map((figure, place) => place === 3 ? 70 : place === 4 ? 85 : figure), doubt: "Places 4 and 5 are close: check them." }),
    // Two places level.
    1: passed(game.items[1], { figures: falling.map((figure, place) => place === 9 ? 60 : figure), doubt: "Ninth and tenth place are level." }),
    // An entry that is not on the list reaches tenth place.
    2: passed(game.items[2], { rivals: [{ entry: "Saionji Kinmochi", figure: 58 }, { entry: "Someone else", figure: 12 }], doubt: "Saionji Kinmochi may belong in ninth place." }),
    // Figures that hold, with rivals below tenth place: nothing to say.
    3: passed(game.items[3], { rivals: [{ entry: "Eleventh", figure: 54 }] }),
    ...work,
  }) });
  const { fixes } = await (await reading({})).json();
  assert.deepEqual(fixes, [
    { index: 0, note: "Places 4 and 5 are close: check them." },
    { index: 1, note: "Ninth and tenth place are level." },
    { index: 2, note: "Saionji Kinmochi may belong in ninth place." },
  ]);
  // A ranking that runs from the smallest up is read the same way: a rival below tenth place's figure belongs.
  const rising = falling.map((figure) => 200 - figure);
  const smallest = await (await reading({
    0: passed(game.items[0], { figures: rising, rivals: [{ entry: "Smaller still", figure: 120 }], doubt: "One may be missing." }),
    1: passed(game.items[1], { figures: rising, rivals: [{ entry: "Larger", figure: 160 }] }),
    2: passed(game.items[2], {}),
  })).json();
  assert.deepEqual(smallest.fixes, [{ index: 0, note: "One may be missing." }]);
});

// A game built from the host's own facts (`material`): the host asked for "one where you can literally build the
// whole Jeopardy: just enter a lot of facts, and then it makes it".
const ownMaterial = Array.from({ length: 12 }, (_, index) => `Friend ${index + 1} once did thing ${index + 1}.`).join("\n");
const ownPlanned = { title: "Our own board", final: 12, categories: [
  { name: "First things", about: "The first facts.", who: "Friend 1", facts: [1, 2, 3, 4, 5] },
  { name: "Second things", about: "The next facts.", who: "Friend 6", facts: [6, 7, 8, 9, 10] },
  { name: "Third things", about: "What is left. The other clues are general knowledge about ditches.", who: "", facts: [11, 12] },
  { name: "Fourth things", about: "The other clues are general knowledge about vans.", who: "", facts: [3] },
  { name: "Fifth things", about: "The other clues are general knowledge about hedges.", who: "Friend 1", facts: [] },
] };

// Stands in for the AI writing a board from facts: the plan, then each category from the facts it was dealt, every
// clue saying which fact it is built on, and the final clue.
function ownBoardWriter(bodies = [], plan = ownPlanned, game = samples.board) {
  let categories = 0;
  return async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    const name = body.text.format.name;
    if (name === "board_plan") return plan ? reply(plan) : new Response("no", { status: 500 });
    if (name === "board_frame") return reply({ title: game.title, final: game.final });
    const sent = JSON.parse(body.input);
    const category = game.categories[categories++ % game.categories.length];
    return reply({ name: sent.name ?? category.name, items: category.items.map((item, row) => ({ ...item, fact: sent.facts[row]?.number ?? 0 })) });
  };
}

test("a board is built from the host's own facts: planned first, every fact dealt to one writer", async () => {
  const bodies = [];
  const response = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: ownMaterial,
    avoid: ["An answer of the draft before"] }), { ...settings, fetcher: ownBoardWriter(bodies) });
  assert.equal(response.status, 200);
  const { game, built } = await response.json();
  assert.equal(game.title, "Our own board");
  assert.deepEqual(game.categories.map(({ name }) => name), ownPlanned.categories.map(({ name }) => name));
  assert.deepEqual(game.categories[0].items[0], samples.board.categories[0].items[0]);
  assert.deepEqual(game.final, samples.board.final);
  // Five facts each for two categories, one for the third (the twelfth is the final clue's), none twice: 11, and the final clue.
  assert.equal(built, 12);
  const plans = bodies.filter((body) => body.text.format.name === "board_plan");
  assert.equal(plans.length, 2);
  assert.equal(plans[0].reasoning.effort, "none");
  assert.equal(JSON.parse(plans[0].input).facts.length, 12);
  const written = bodies.filter((body) => body.text.format.name === "board_category").map((body) => JSON.parse(body.input));
  assert.deepEqual(written.map(({ facts }) => facts.map(({ number }) => number)), [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11], [], []]);
  assert.deepEqual(written[0].facts[0], { number: 1, fact: "Friend 1 once did thing 1." });
  // A person is an answer in one category only, the fact kept for the final clue is named to every writer, and
  // nothing of the draft before is kept out.
  assert.deepEqual(written.map(({ who }) => who), ["Friend 1", "Friend 6", undefined, undefined, undefined]);
  assert.ok(written.every(({ kept, material, avoid }) => kept === "Friend 12 once did thing 12." && material === ownMaterial && avoid === undefined));
  const frame = JSON.parse(bodies.find((body) => body.text.format.name === "board_frame").input);
  assert.equal(frame.fact, "Friend 12 once did thing 12.");
  // No request of such a game looks anything up on the web.
  assert.ok(bodies.every((body) => !body.tools));
  assert.ok(bodies.every((body) => !body.instructions.includes("An answer of the draft before")));
});

test("a board from facts is still written when no plan arrives: the facts are dealt in the order they were written", async () => {
  const bodies = [];
  const response = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "easy", material: ownMaterial }),
    { ...settings, fetcher: ownBoardWriter(bodies, null) });
  assert.equal(response.status, 200);
  const { game, built } = await response.json();
  assert.equal(game.title, samples.board.title);
  assert.equal(built, 12);
  const written = bodies.filter((body) => body.text.format.name === "board_category").map((body) => JSON.parse(body.input));
  assert.deepEqual(written.map(({ facts }) => facts.map(({ number }) => number)), [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12], []]);
  assert.ok(written.every(({ name, kept }) => name === undefined && kept === undefined));
});

test("a quiz is built from the host's own facts, shared out between its halves", async () => {
  const bodies = [];
  const fetcher = async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    const part = body.text.format.name.includes("_first_") ? 0 : 1;
    const sent = JSON.parse(body.input);
    return reply({ ...(part === 0 ? { title: samples.quiz.title } : {}),
      items: halfItems("quiz", samples.quiz, part).map((item, index) => ({ ...item, fact: sent.facts[index]?.number ?? 0 })) });
  };
  const response = await handleGenerate(request({ format: "quiz", topic: "", notes: "", difficulty: "mixed", material: ownMaterial }), { ...settings, fetcher });
  assert.equal(response.status, 200);
  const { game, built } = await response.json();
  assert.deepEqual(game, samples.quiz);
  assert.ok(built >= 9 && built <= 10, String(built));
  const dealt = bodies.map((body) => JSON.parse(body.input).facts.map(({ number }) => number));
  assert.equal(dealt.length, 2);
  assert.deepEqual([...dealt[0], ...dealt[1]].sort((a, b) => a - b), Array.from({ length: 12 }, (_, index) => index + 1));
  assert.ok(bodies.every((body) => !body.tools));
});

test("a game from facts needs facts, and only a board and a quiz are built from them", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return reply({}); };
  for (const data of [
    { format: "board", topic: "", notes: "", difficulty: "mixed", material: "x".repeat(5001) },
    { format: "board", topic: "", notes: "", difficulty: "mixed", material: 12 },
    { format: "quiz", topic: "", notes: "", difficulty: "mixed", material: "   \n  " },
    { format: "connection", topic: "Films", notes: "", difficulty: "mixed", material: ownMaterial },
    { format: "quiz", topic: "", notes: "", difficulty: "mixed", material: "Our friends:" },
  ]) {
    assert.equal((await handleGenerate(request(data), { ...settings, fetcher })).status, 400, JSON.stringify(data).slice(0, 70));
  }
  assert.equal(calls, 0);
});

test("the plan of a board from facts deals every fact once and keeps one for the final clue", async () => {
  const { dealPlan } = await import("../server/generate.mjs");
  const plan = dealPlan({ title: " Our board ", final: 3, categories: [
    { name: " One ", about: "About one.", who: "Maja", facts: [1, 2, 3, 3, 99, "4"] },
    { name: "Two", about: 5, who: "maja", facts: [2, 4] },
    { name: "Three", about: "", who: "Jonas", facts: [] },
    { name: "Four", about: "", who: "", facts: [5, 6, 7, 8, 9, 10] },
    { name: "Five", about: "", who: 7, facts: [0, -1, 1.5] },
  ] }, 10);
  assert.equal(plan.title, "Our board");
  assert.equal(plan.final, 3);
  assert.deepEqual(plan.categories.map(({ facts }) => facts), [[1, 2], [4], [], [5, 6, 7, 8, 9, 10], []]);
  assert.deepEqual(plan.categories.map(({ who }) => who), ["Maja", "", "Jonas", "", ""]);
  assert.deepEqual(plan.categories.map(({ name, about }) => [name, about]), [["One", "About one."], ["Two", ""], ["Three", ""], ["Four", ""], ["Five", ""]]);
  // Without a plan the facts are dealt in order, and no fact is kept back.
  for (const broken of [undefined, null, {}, { categories: [] }, { categories: [{ name: "One", facts: [1] }] }]) {
    const dealt = dealPlan(broken, 7);
    assert.equal(dealt.final, 0);
    assert.deepEqual(dealt.categories.map(({ facts }) => facts), [[1, 2], [3, 4], [5, 6], [7], []]);
  }
});

// One category of a finished board written anew: the host asked to be able to "ask it to rewrite a certain category".
const newCategory = { name: "Night Skies", items: ["Polaris", "Orion", "Halley", "Andromeda", "Betelgeuse"].map((answer, row) =>
  ({ question: `Which sight in the night sky is clue ${row + 1} about?`, answer })) };

test("a whole category is written anew for a board, and told what the rest of the board has", async () => {
  const bodies = [];
  const fetcher = async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    return reply(body.text.format.name === "board_category" ? newCategory : { verdicts: [] });
  };
  const response = await handleGenerate(request({ ...input, format: "board", topic: "Space",
    replace: { game: samples.board, category: 1, instruction: "Make it about the night sky" } }), { ...settings, fetcher });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.deepEqual(data.category, newCategory);
  const asked = bodies.find((body) => body.text.format.name === "board_category");
  const sent = JSON.parse(asked.input);
  assert.deepEqual(sent.current, samples.board.categories[1]);
  assert.equal(sent.change, "Make it about the night sky");
  assert.deepEqual(sent.taken, samples.board.categories.filter((_, index) => index !== 1).map(({ name }) => name));
  assert.ok(sent.avoid.includes(samples.board.categories[0].items[0].answer));
  assert.ok(sent.avoid.includes(samples.board.final.answer));
  assert.ok(!sent.avoid.includes(samples.board.categories[1].items[0].answer));
});

test("a new category that repeats an answer of the board is written once more, and refused if it still does", async () => {
  const taken = samples.board.categories[0].items[2].answer;
  const repeating = { ...newCategory, items: newCategory.items.map((item, row) => row === 3 ? { ...item, answer: taken } : item) };
  const tries = [];
  const fetcher = (drafts) => async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    if (body.text.format.name !== "board_category") return reply({ verdicts: [] });
    tries.push(JSON.parse(body.input));
    return reply(drafts[Math.min(tries.length, drafts.length) - 1]);
  };
  const ask = { ...input, format: "board", topic: "Space", replace: { game: samples.board, category: 4, instruction: "" } };
  const fixed = await handleGenerate(request(ask), { ...settings, timeoutMs: 20_000, fetcher: fetcher([repeating, newCategory]) });
  assert.equal(fixed.status, 200);
  assert.deepEqual((await fixed.json()).category, { ...newCategory, name: samples.board.categories[4].name });
  assert.equal(tries.length, 2);
  assert.ok(tries[1].avoid.includes(taken));
  tries.length = 0;
  const refused = await handleGenerate(request(ask), { ...settings, timeoutMs: 20_000, fetcher: fetcher([repeating]) });
  assert.equal(refused.status, 502);
  assert.equal((await refused.json()).code, "repeat");
});

test("a category rewrite is refused for anything but a category of a board", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return reply(newCategory); };
  for (const data of [
    { ...input, format: "board", replace: { game: samples.board, category: 5, instruction: "" } },
    { ...input, format: "board", replace: { game: samples.board, category: -1, instruction: "" } },
    { ...input, format: "board", replace: { game: samples.board, category: 1.5, instruction: "" } },
    { ...input, format: "board", replace: { game: samples.board, category: 1, index: 3, instruction: "" } },
    { ...input, format: "board", replace: { game: samples.board, category: 1, instruction: "x".repeat(241) } },
    { ...input, format: "quiz", replace: { game: samples.quiz, category: 0, instruction: "" } },
  ]) {
    assert.equal((await handleGenerate(request(data), { ...settings, fetcher })).status, 400, JSON.stringify(data.replace).slice(-60));
  }
  assert.equal(calls, 0);
});

test("a rewrite inside a game from facts is written from the facts, without the web", async () => {
  const bodies = [];
  const fetcher = async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    const name = body.text.format.name;
    return reply(name === "board_category" ? newCategory : name === "board_item" ? { question: "What did Friend 3 once do?", answer: "Thing 3" } : { verdicts: [] });
  };
  const category = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: ownMaterial,
    replace: { game: samples.board, category: 2, instruction: "" } }), { ...settings, fetcher });
  assert.equal(category.status, 200);
  assert.deepEqual((await category.json()).category, newCategory);
  const sent = JSON.parse(bodies.find((body) => body.text.format.name === "board_category").input);
  assert.equal(sent.material, ownMaterial);
  assert.equal(sent.others.length, 4);
  assert.ok(sent.final.includes(samples.board.final.answer));
  const item = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: ownMaterial,
    replace: { game: samples.board, index: 3, instruction: "Ask about Friend 3" } }), { ...settings, fetcher });
  assert.equal(item.status, 200);
  assert.deepEqual((await item.json()).item, { question: "What did Friend 3 once do?", answer: "Thing 3" });
  assert.equal(JSON.parse(bodies.find((body) => body.text.format.name === "board_item").input).material, ownMaterial);
  assert.ok(bodies.every((body) => !body.tools));
});

// What a host types when nothing about the form is asked of them: seven things in one breath.
const runOn = "peter always burns the sausages, anna is afraid of pigeons, we met in 2012 at uni, jonas ran 4 marathons, sofie hates geese since lake garda, emil proposed to ida on preikestolen, we rent the same house in skagen every july";
const listed = ["Peter always burns the sausages.", "Anna is afraid of pigeons.", "The group met in 2012 at uni.", "Jonas ran 4 marathons.",
  "Sofie hates geese since Lake Garda.", "Emil proposed to Ida on Preikestolen.", "The group rents the same house in Skagen every July."];
const runOnPlan = { title: "Sausages and geese", final: 7, categories: [
  { name: "One", about: "", who: "", facts: [1, 2] }, { name: "Two", about: "", who: "", facts: [3] }, { name: "Three", about: "", who: "", facts: [4] },
  { name: "Four", about: "", who: "", facts: [5] }, { name: "Five", about: "", who: "", facts: [6] }] };

test("text that runs on is listed as facts by the AI before a board is written from it", async () => {
  const bodies = [];
  const writer = ownBoardWriter(bodies, runOnPlan);
  const fetcher = (url, requestOptions) => JSON.parse(requestOptions.body).text.format.name === "own_facts"
    ? (bodies.push(JSON.parse(requestOptions.body)), reply({ facts: listed })) : writer(url, requestOptions);
  const response = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: runOn }), { ...settings, fetcher });
  assert.equal(response.status, 200);
  const { built } = await response.json();
  // The reading comes first, sees the text as it was typed and never searches the web.
  assert.equal(bodies[0].text.format.name, "own_facts");
  assert.deepEqual(JSON.parse(bodies[0].input), { material: runOn });
  assert.equal(bodies[0].tools, undefined);
  assert.equal(bodies.filter((body) => body.text.format.name === "own_facts").length, 1);
  // The plan and the writers work from the facts it listed, and still have the text itself as background.
  const plans = bodies.filter((body) => body.text.format.name === "board_plan").map((body) => JSON.parse(body.input));
  assert.ok(plans.length >= 1 && plans.every(({ facts }) => facts.map(({ fact }) => fact).join("|") === listed.join("|")));
  const written = bodies.filter((body) => body.text.format.name === "board_category").map((body) => JSON.parse(body.input));
  assert.deepEqual(written.map(({ facts }) => facts.map(({ fact }) => fact)).sort(), [[listed[0], listed[1]], [listed[2]], [listed[3]], [listed[4]], [listed[5]]].sort());
  assert.ok(written.every(({ material, kept }) => material === runOn && kept === listed[6]));
  assert.equal(built, 7);

  // Facts written one by one are read as they are: nothing is asked of the AI before the plan.
  const tidy = [];
  await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: ownMaterial }), { ...settings, fetcher: ownBoardWriter(tidy) });
  assert.ok(tidy.length > 0 && tidy.every((body) => body.text.format.name !== "own_facts"));
});

test("without a reading the text is used as it was typed, and a passage may carry several clues", async () => {
  const bodies = [];
  const plan = { title: "One breath", final: 0, categories: [{ name: "One", about: "", who: "", facts: [1] },
    ...["Two", "Three", "Four", "Five"].map((name) => ({ name, about: "", who: "", facts: [] }))] };
  const writer = async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    bodies.push(body);
    const name = body.text.format.name;
    if (name === "own_facts") return new Response("no", { status: 500 });
    if (name === "board_plan") return reply(plan);
    if (name === "board_frame") return reply({ title: samples.board.title, final: samples.board.final });
    const sent = JSON.parse(body.input);
    const category = samples.board.categories[["One", "Two", "Three", "Four", "Five"].indexOf(sent.name)];
    // The one passage tells several things, and the category that has it builds three clues on it.
    return reply({ name: sent.name, items: category.items.map((item, row) => ({ ...item, fact: sent.facts.length && row < 3 ? 1 : 0 })) });
  };
  const response = await handleGenerate(request({ format: "board", topic: "", notes: "", difficulty: "mixed", material: runOn }), { ...settings, fetcher: writer });
  assert.equal(response.status, 200);
  const { game, built } = await response.json();
  assert.equal(game.categories.length, 5);
  assert.equal(built, 3);
  const plans = bodies.filter((body) => body.text.format.name === "board_plan").map((body) => JSON.parse(body.input));
  assert.ok(plans.every(({ facts }) => facts.length === 1 && facts[0].fact === runOn));
});

test("a reading is kept only when it found more to ask about than the full stops did", () => {
  const passages = ["one long passage"];
  assert.deepEqual(readFacts({ facts: listed }, passages), listed);
  assert.deepEqual(readFacts({ facts: ["  Peter burns the sausages. ", 4, "", "!!!", "x".repeat(301), "Anna fears pigeons."] }, passages),
    ["Peter burns the sausages.", "Anna fears pigeons."]);
  assert.equal(readFacts({ facts: ["Only one."] }, passages), passages);
  assert.equal(readFacts(null, passages), passages);
  assert.equal(readFacts({ facts: "Peter" }, passages), passages);
  assert.equal(readFacts({ facts: Array.from({ length: 80 }, (_, index) => `Fact number ${index + 1}.`) }, passages).length, 60);
});

test("a quiz from the host's facts gives up a general-knowledge question before one of the host's", async () => {
  // Two facts, one for each half: each half builds its first question on its fact and the rest is general knowledge.
  const fetcher = async (_url, requestOptions) => {
    const body = JSON.parse(requestOptions.body);
    const part = body.text.format.name.includes("_first_") ? 0 : 1;
    const sent = JSON.parse(body.input);
    return reply({ ...(part === 0 ? { title: samples.quiz.title } : {}),
      items: halfItems("quiz", samples.quiz, part).map((item, index) => ({ ...item, fact: sent.facts[index]?.number ?? 0 })) });
  };
  const response = await handleGenerate(request({ format: "quiz", topic: "", notes: "", difficulty: "mixed",
    material: "Maja missed her flight.\nJonas ran four marathons." }), { ...settings, fetcher });
  assert.equal(response.status, 200);
  const { game, built } = await response.json();
  assert.equal(game.items.length, 10);
  // The harder half used to give up its first question whatever it was built on, and that was the host's own.
  assert.equal(built, 2);
});
