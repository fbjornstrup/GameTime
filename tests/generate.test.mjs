import assert from "node:assert/strict";
import test from "node:test";
import { handleGenerate } from "../server/generate.mjs";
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

test("all formats return complete validated drafts", async () => {
  for (const format of ["board", "quiz", "connection", "likely", "never"]) {
    const response = await handleGenerate(request({ ...input, format }), {
      ...settings,
      fetcher: format === "board" ? boardWriter() : async () => reply(samples[format]),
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
  for (const [model, expected] of [["", "gpt-6-luna"], [undefined, "gpt-6-luna"], ["gpt-custom", "gpt-custom"]]) {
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

const deck = (title, prompts) => ({ title, items: prompts.map((prompt) => ({ prompt })) });

test("a game is written in the language the players chose", async () => {
  for (const { code, english: name } of languages) {
    const response = await handleGenerate(request({ ...input, language: code }), {
      ...settings,
      fetcher: async (_url, requestOptions) => {
        const { instructions } = JSON.parse(requestOptions.body);
        assert.equal(instructions.includes(`idiomatic ${name}`), code !== "en", code);
        return reply(samples.quiz);
      },
    });
    assert.equal(response.status, 200, code);
  }
});

test("a request without a language is written in English, and an unknown language is refused", async () => {
  let calls = 0;
  const fetcher = async (_url, requestOptions) => {
    calls++;
    assert.doesNotMatch(JSON.parse(requestOptions.body).instructions, /idiomatic/);
    return reply(samples.quiz);
  };
  assert.equal((await handleGenerate(request(input), { ...settings, fetcher })).status, 200);
  for (const language of ["klingon", "EN", "", null, ["da"], 7]) {
    const response = await handleGenerate(request({ ...input, language }), { ...settings, fetcher });
    assert.equal(response.status, 400, JSON.stringify(language));
    assert.equal((await response.json()).code, "settings");
  }
  assert.equal(calls, 1);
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
  const wholeBoard = data.format === "board" && !data.replace && !options.draft;
  const response = await handleGenerate(request(data), {
    ...settings,
    ...options,
    fetcher: wholeBoard ? boardWriter(samples.board, bodies) : async (_url, requestOptions) => {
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
  const { response, bodies } = await sent({ ...input, format: "board", topic: "", topics, notes: "Jamie ordered five desserts." });
  assert.deepEqual(await response.json(), { game: samples.board });
  const categories = partsAsked(bodies, "board_category");
  const [frame, ...others] = partsAsked(bodies, "board_frame");
  assert.equal(categories.length, 5);
  assert.equal(others.length, 0);
  // The topics are dealt out in turn, every category leans a different way, and all parts know the group's notes.
  assert.deepEqual(categories.map((part) => part.input.topic), ["History", "Our trip to Lisbon", "History", "Our trip to Lisbon", "History"]);
  assert.equal(new Set(categories.map((part) => part.input.side)).size, 5);
  assert.deepEqual(frame.input.topics, topics);
  for (const part of [...categories, frame]) {
    assert.equal(part.input.notes, "Jamie ordered five desserts.");
    assert.equal(part.input.difficulty, "mixed");
    assert.match(part.instructions, /Today's date is/);
    assert.match(part.instructions, /in a few words and have exactly one correct answer/);
  }
  assert.equal(categories[0].text.format.schema.properties.items.minItems, 5);
  assert.deepEqual(frame.text.format.schema.properties.final.required, ["category", "question", "answer"]);
  assert.match(categories[0].instructions, /one category of a Jeopardy game/);
  assert.match(frame.instructions, /final clue/);

  // The same game asked twice leans other ways.
  const sides = async (seed) => partsAsked((await sent({ ...input, format: "board" }, { random: sequence(seed) })).bodies, "board_category")
    .map((part) => part.input.side);
  assert.deepEqual(await sides(1), await sides(1));
  assert.notDeepEqual(await sides(1), await sides(2));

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

test("the final clue can be rewritten on its own, and an older board keeps its sixteen questions", async () => {
  const final = { category: "Last one", question: "Which film closes the night?", answer: "The credits" };
  const rewrite = (game, index) => sent({ ...input, format: "board", replace: { game, index, instruction: "" } }, { draft: final });
  const { response, body } = await rewrite(samples.board, 25);
  assert.deepEqual(await response.json(), { item: final });
  assert.equal(body.text.format.name, "board_final");
  assert.deepEqual(body.text.format.schema.required, ["category", "question", "answer"]);
  assert.match(body.instructions, /final clue of a Jeopardy game/);
  assert.equal((await rewrite(samples.board, 26)).response.status, 400);

  const item = { question: "Which snack pops?", answer: "Popcorn" };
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
  for (const data of [input, { ...input, format: "connection" }, { ...input, format: "never" },
    { format: "truth-dare", choice: "dare", difficulty: "mixed", notes: "", used: [] }]) {
    assert.equal(await brief(data, 1), await brief(data, 1), data.format);
    assert.notEqual(await brief(data, 1), await brief(data, 2), data.format);
    assert.match(await brief(data, 1), /For variety/, data.format);
  }
  // Truth or Dare still sends nothing but the turn itself as input.
  const turn = { format: "truth-dare", choice: "truth", difficulty: "easy", notes: "", used: [] };
  assert.deepEqual(Object.keys((await sent(turn)).input), ["choice", "vibe", "notes", "used"]);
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

test("a trivia game that repeats an answer is written once more, and is never refused for it", async () => {
  const repeated = structuredClone(samples.connection);
  repeated.items[5].answer = ` the ${repeated.items[0].answer.toUpperCase()}! `;
  const calls = [];
  const play = (second) => handleGenerate(request({ ...input, format: "connection" }), {
    ...settings,
    timeoutMs: 5_000,
    fetcher: async (_url, requestOptions) => {
      calls.push(JSON.parse(JSON.parse(requestOptions.body).input));
      return reply(calls.length % 2 ? repeated : second);
    },
  });
  assert.deepEqual(await (await play(samples.connection)).json(), { game: samples.connection });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].previousDraft, repeated);
  assert.match(calls[1].revision, /no answer is used twice/);
  // A second try that is still repetitive, or broken, is no reason to send the host away empty-handed.
  assert.deepEqual(await (await play(repeated)).json(), { game: repeated });
  assert.deepEqual(await (await play({ title: "Broken" })).json(), { game: repeated });
});
