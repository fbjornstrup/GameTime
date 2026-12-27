import assert from "node:assert/strict";
import test from "node:test";
import {
  bingoDraft, bingoFormat, bingoLines, bingoNames, bingoYear, cardFromLink, cardLink, cardNames, freeCell, hasCardLink, keepCard, makeCard, maxCards,
  maxSquare, readPredictions, readyPredictions, rewrite, squareCount, squareOf, tick, validCard, wrapText,
} from "../src/bingo.mjs";
import { loadLocale } from "../src/i18n/index.mjs";
import { languages } from "../src/i18n/languages.mjs";
import { savedDraft } from "../src/storage.mjs";
import { handleGenerate, requestCost } from "../server/generate.mjs";

const letters = (count, start = "Square") => Array.from({ length: count }, (_, index) => `${start} ${index + 1}`);
const card = { year: bingoYear, language: "en", names: ["Emma", "Jonas"], squares: letters(squareCount), marks: [] };

test("every language has a full card of ready-made predictions, whatever the friends are called", async () => {
  const english = (await loadLocale("en")).bingo;
  for (const { code } of languages) {
    const { bingo, ui } = await loadLocale(code);
    assert.equal(bingo.length, english.length, code);
    assert.equal(new Set(bingo.map((line) => line.toLowerCase())).size, bingo.length, code);
    bingo.forEach((line, index) => {
      assert.equal(line.split("{name}").length, english[index].split("{name}").length, `${code}: ${line}`);
      assert.ok(line.trim() === line && !/[.。!?]$/.test(line), line);
    });
    // Even with the longest name there is, and with none at all.
    for (const names of [["A".repeat(24)], [], ["Emma", "Jonas", "Sofie"]]) {
      const made = makeCard({ own: [], ready: readyPredictions(bingo, names, ui["bingo.someone"]), names, language: code });
      assert.ok(validCard(made), `${code} ${names}`);
      assert.ok(!made.squares.join().includes("{"), code);
      if (!names.length) assert.equal(made.squares.filter((square) => square.startsWith(ui["bingo.someone"])).length, squareCount / 2, code);
      if (names.length === 3) for (const name of names) assert.ok(made.squares.some((square) => square.includes(name)), `${code}: ${name}`);
    }
    // The name of the game and its texts for search engines say the year, so a new year cannot be forgotten in one.
    for (const key of ["format.bingo.name", "seo.bingo.title", "seo.bingo.description"]) assert.ok(ui[key].includes(String(bingoYear)), `${code} ${key}`);
  }
});

test("the host's own predictions are kept word for word, then the AI's, then ready-made ones", () => {
  const { own } = readPredictions("  Jonas runs   a marathon \n\nWe go to Lisbon\njonas runs a marathon");
  assert.deepEqual(own, ["Jonas runs a marathon", "We go to Lisbon"]);
  const made = makeCard({ own, written: ["we go to lisbon", "Emma adopts a cat", 7, "x".repeat(maxSquare + 1), " "], ready: letters(30), names: [], language: "en" });
  assert.ok(validCard(made));
  for (const line of [...own, "Emma adopts a cat"]) assert.ok(made.squares.includes(line), line);
  assert.equal(made.squares.filter((line) => line.startsWith("Square")).length, squareCount - 3);
  assert.equal(readPredictions("x".repeat(maxSquare + 1)).error, "long");
  assert.equal(readPredictions(letters(25).join("\n")).error, "many");
  assert.equal(readPredictions(letters(24).join("\n")).error, "");
  // One person can make a card alone, and nobody has to be named.
  assert.deepEqual([bingoNames("Emma"), bingoNames(" ")], [{ names: ["Emma"], error: "" }, { names: [], error: "" }]);
  assert.equal(bingoNames("Emma, emma").error, "duplicate");
});

test("five in a row is bingo, with the middle as a gift", () => {
  const marked = (...marks) => marks.reduce(tick, card);
  assert.deepEqual(bingoLines([]), []);
  assert.equal(bingoLines(marked(0, 1, 2, 3).marks).length, 0);
  assert.deepEqual(bingoLines(marked(0, 1, 2, 3, 4).marks), [[0, 1, 2, 3, 4]]);
  assert.deepEqual(bingoLines(marked(10, 11, 13, 14).marks), [[10, 11, 12, 13, 14]]);
  assert.deepEqual(bingoLines(marked(4, 8, 16, 20).marks), [[4, 8, 12, 16, 20]]);
  assert.equal(bingoLines(Array.from({ length: 25 }, (_, cell) => cell)).length, 12);
  assert.deepEqual(marked(3, 3).marks, []);
  assert.equal(tick(card, freeCell), card);
  assert.deepEqual([squareOf(11), squareOf(13), squareOf(24)], [11, 12, 23]);
});

test("a card survives its link, and a link that is cut off or made up opens nothing", async () => {
  const { bingo } = await loadLocale("ja");
  for (const sent of [{ ...card, marks: [0, 24] }, { ...card, language: "ja", names: ["さくら"], squares: bingo.slice(0, 24).map((line) => line.replace("{name}", "さくら")) }]) {
    const link = await cardLink(sent);
    assert.match(link, /^#card=z[\w-]+$/);
    assert.ok(hasCardLink(link) && link.length < 1500, String(link.length));
    assert.deepEqual(await cardFromLink(link), sent);
    for (const bad of [link.slice(0, -9), `${link.slice(0, 40)}`, "#card=", "#card=z!!", `#card=z${"A".repeat(9000)}`, "#other", ""]) assert.equal(await cardFromLink(bad), null, bad.slice(0, 30));
  }
  // A plain card, from a browser that cannot compress, and one whose contents are not a card.
  const plain = (value) => `#card=j${Buffer.from(JSON.stringify(value)).toString("base64url")}`;
  const fields = [card.year, card.language, card.names, card.squares, []];
  assert.deepEqual(await cardFromLink(plain(fields)), card);
  for (const [place, value] of [[0, "2027"], [1, "xx"], [2, ["x".repeat(25)]], [3, card.squares.slice(1)], [3, [...card.squares.slice(1), "x".repeat(61)]], [4, [12]], [4, [1, 1]], [4, null]]) {
    assert.equal(await cardFromLink(plain(fields.map((field, index) => index === place ? value : field))), null, `${place}`);
  }
  // A little text that unpacks into a mountain is given up on.
  const bomb = new Uint8Array(await new Response(new Blob(["[" + " ".repeat(2_000_000)]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  assert.equal(await cardFromLink(`#card=z${Buffer.from(bomb).toString("base64url")}`), null);
});

test("a device keeps its cards and their ticks when others arrive", () => {
  const mine = { ...card, marks: [1, 2] };
  const family = { ...card, squares: letters(squareCount, "Family") };
  assert.deepEqual(keepCard([mine], family), [family, mine]);
  // The same card again brings its ticks and takes none away.
  assert.deepEqual(keepCard([family, mine], { ...card, marks: [2, 3] }), [{ ...card, marks: [1, 2, 3] }, family]);
  const many = Array.from({ length: maxCards + 3 }, (_, index) => ({ ...card, squares: letters(squareCount, `Card ${index}`) }));
  assert.equal(many.reduce(keepCard, []).length, maxCards);
  assert.equal(rewrite(mine, 0, "  A new   one ").squares[0], "A new one");
  assert.equal(rewrite(mine, 0, "  "), mine);
  // What a device saved is read with care: one bad card does not cost the others.
  assert.deepEqual(savedDraft(bingoFormat, { own: 4, notes: "Hi", cards: [mine, { ...mine, marks: [12] }, null] }), { own: "", notes: "Hi", cards: [mine] });
  assert.deepEqual(bingoDraft(undefined), { own: "", notes: "", cards: [] });
  assert.equal(cardNames(card), "Emma and Jonas");
  assert.equal(cardNames({ ...card, names: letters(7, "Friend") }), "Friend 1, Friend 2, Friend 3, Friend 4 +3");
});

test("a square's text is broken to fit the picture", () => {
  const measure = (text) => text.length;
  assert.deepEqual(wrapText("We plan a trip and go", 9, measure, "en"), ["We plan a", "trip and", "go"]);
  assert.deepEqual(wrapText("Geburtstagsparty bei uns", 10, measure, "de"), ["Geburtsta-", "gsparty", "bei uns"]);
  assert.deepEqual(wrapText("旅行に本当に行く", 4, measure, "ja"), ["旅行に", "本当に", "行く"]);
  for (const line of wrapText("「もっと集まろう」と全員が言う", 6, measure, "ja")) assert.ok(line.length <= 6 && !/^」|「$/.test(line), line);
});

const ask = (body, options) => handleGenerate(new Request("http://localhost/api/generate", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ format: bingoFormat, ...body }),
}), { apiKey: "test-key", timeoutMs: 50, ...options });
const reply = (value) => Response.json({ status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify(value) }] }] });

test("the AI is asked for the squares the host left empty, in the players' language", async () => {
  let sent;
  const response = await ask({ names: ["Emma", "Jonas"], own: ["Jonas runs a marathon"], notes: "Emma is always late", language: "da" }, {
    fetcher: async (_url, { body }) => {
      sent = JSON.parse(body);
      return reply({ squares: ["“Emma køber en kaktus.”", "  Vi   tager til Rom ", "x".repeat(61), "", "Gruppen siger..."] });
    },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { squares: ["Emma køber en kaktus", "Vi tager til Rom", "Gruppen siger..."] });
  assert.deepEqual(JSON.parse(sent.input), { names: ["Emma", "Jonas"], notes: "Emma is always late", taken: ["Jonas runs a marathon"] });
  assert.equal(sent.text.format.schema.properties.squares.minItems, squareCount - 1 + 4);
  assert.match(sent.instructions, /natural, idiomatic Danish/);
  assert.match(sent.instructions, new RegExp(String(bingoYear)));
  assert.equal(requestCost(bingoFormat), 1);
});

test("a request that is not a card, a used-up allowance and an AI in trouble are each answered as what they are", async () => {
  const never = { fetcher: async () => assert.fail("the AI was asked") };
  for (const bad of [{ names: "Emma" }, { names: ["Emma", "emma"] }, { names: ["x".repeat(25)] }, { own: letters(24) }, { own: ["x".repeat(61)] }, { notes: "x".repeat(601) }, { language: "xx" }, { names: [3] }]) {
    assert.equal((await ask(bad, never)).status, 400, JSON.stringify(bad).slice(0, 40));
  }
  const code = async (response) => [response.status, (await response.json()).code];
  assert.deepEqual(await code(await ask({}, { ...never, apiKey: "" })), [503, "key"]);
  assert.deepEqual(await code(await ask({}, { ...never, allow: async () => false })), [429, "busy"]);
  assert.deepEqual(await code(await ask({}, { fetcher: async () => new Response("", { status: 500 }) })), [502, "unavailable"]);
  assert.deepEqual(await code(await ask({}, { fetcher: async () => reply({ squares: [""] }) })), [502, "incomplete-game"]);
  assert.deepEqual(await code(await ask({}, { fetcher: async () => { throw new TypeError("offline"); } })), [502, "failed"]);
  // Node does not wait for a time limit alone, so something else keeps the test going until it rings.
  const waiting = setInterval(() => {}, 1_000);
  try {
    assert.deepEqual(await code(await ask({}, { fetcher: (_url, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))) })), [504, "timeout"]);
  } finally {
    clearInterval(waiting);
  }
});
