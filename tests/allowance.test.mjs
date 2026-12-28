import assert from "node:assert/strict";
import test from "node:test";
import { takeAllowance, visitorAddress } from "../server/allowance.mjs";
import { handleGenerate, requestCost } from "../server/generate.mjs";
import english from "../src/i18n/en.mjs";
import { samples } from "../src/samples.mjs";

const from = (address, data = {}) => new Request("http://localhost/api/generate", {
  method: "POST",
  headers: { "content-type": "application/json", ...(address ? { "x-forwarded-for": address } : {}) },
  body: JSON.stringify(data),
});

test("a visitor goes by their address, and by the block of it where a home has many", () => {
  const of = (address) => visitorAddress(from(address).headers);
  assert.equal(of("203.0.113.7"), "203.0.113.7");
  assert.equal(of("203.0.113.7, 10.0.0.1"), "203.0.113.7");
  assert.equal(of("::ffff:203.0.113.7"), "203.0.113.7");
  assert.equal(of("2001:db8:1:2:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
  assert.equal(of("2001:0db8:0001:0002::9"), of("2001:DB8:1:2:ffff::1"));
  assert.notEqual(of("2001:db8:1:3::1"), of("2001:db8:1:2::1"));
  assert.equal(of(""), null);
  assert.equal(of("x".repeat(80)), null);
});

test("the allowance is asked for the visitor's share, and only a clear no stops a game", async () => {
  const calls = [];
  const answering = (answer, status = 200) => async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return Response.json(answer, { status });
  };
  assert.equal(await takeAllowance(from("203.0.113.7"), 8, { fetcher: answering(true) }), true);
  assert.match(calls[0].url, /\/rest\/v1\/rpc\/take_ai_turn$/);
  assert.deepEqual(calls[0].body, { address: "203.0.113.7", cost: 8 });
  assert.equal(await takeAllowance(from("203.0.113.7"), 8, { fetcher: answering(false) }), false);
  // A database that is away, slow or without the function never stops a game.
  assert.equal(await takeAllowance(from("203.0.113.7"), 8, { fetcher: answering({ message: "no such function" }, 404) }), true);
  assert.equal(await takeAllowance(from("203.0.113.7"), 8, { fetcher: async () => { throw new TypeError("offline"); } }), true);
  const slow = (_url, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  const holding = setTimeout(() => {}, 1_000);
  assert.equal(await takeAllowance(from("203.0.113.7"), 8, { fetcher: slow, timeoutMs: 10 }), true);
  clearTimeout(holding);
  // Without an address there is nobody to count.
  const before = calls.length;
  assert.equal(await takeAllowance(from(null), 8, { fetcher: answering(false) }), true);
  assert.equal(calls.length, before);
});

test("a request costs about as many AI calls as it leads to", () => {
  assert.equal(requestCost("truth-dare"), 1);
  assert.equal(requestCost("likely"), 2);
  assert.equal(requestCost("board"), 8);
  assert.equal(requestCost("board", { replace: {} }), 2);
  assert.equal(requestCost("quiz"), 3);
  // A board from the host's own facts is planned first, and a whole category written anew is read a second time.
  assert.equal(requestCost("board", { material: "Maja missed her flight." }), 9);
  assert.equal(requestCost("quiz", { material: "Maja missed her flight." }), 3);
  assert.equal(requestCost("board", { replace: { category: 2 } }), 3);
  // Text that runs on without full stops is read by the AI first, which is one call more.
  const runOn = "peter always burns the sausages, anna is afraid of pigeons, we met in 2012 at uni, jonas ran 4 marathons, sofie hates geese since lake garda, emil proposed to ida on preikestolen";
  assert.equal(requestCost("board", { material: runOn }), 10);
  assert.equal(requestCost("quiz", { material: runOn }), 4);
  // A Top 10 round may search the web, and every search is paid for apiece: such a request counts as two.
  assert.equal(requestCost("top10"), 16);
  assert.equal(requestCost("top10", { rounds: 10 }), 30);
  assert.equal(requestCost("top10", { replace: {} }), 4);
});

test("a spent allowance is told as a busy AI, before the AI is asked", async () => {
  const asked = [];
  const fetcher = async () => { throw new Error("the AI was asked"); };
  const allow = async (_request, cost) => { asked.push(cost); return false; };
  const game = { format: "quiz", topic: "Movie night", difficulty: "mixed", notes: "" };
  for (const body of [game, { format: "quiz", check: { game: samples.quiz }, notes: "" }]) {
    const response = await handleGenerate(from("203.0.113.7", body), { apiKey: "test-key", fetcher, allow });
    assert.equal(response.status, 429);
    assert.equal((await response.json()).code, "busy");
  }
  assert.equal(asked[0], 3);
  assert.ok(asked[1] >= 2, "a check costs its parts");
  // The check of a Top 10 game reads every list against a source, so each of its five lists counts as two.
  const lists = { title: english.library.titles.top10, items: english.library.lists.slice(0, 5) };
  assert.equal((await handleGenerate(from("203.0.113.7", { format: "top10", check: { game: lists }, notes: "" }), { apiKey: "test-key", fetcher, allow })).status, 429);
  assert.equal(asked.pop(), 10);
  // A request that is refused anyway takes nothing.
  assert.equal((await handleGenerate(from("203.0.113.7", { ...game, topic: "" }), { apiKey: "test-key", fetcher, allow })).status, 400);
  assert.equal((await handleGenerate(from("203.0.113.7", game), { apiKey: "", fetcher, allow })).status, 503);
  assert.equal(asked.length, 2);
});
