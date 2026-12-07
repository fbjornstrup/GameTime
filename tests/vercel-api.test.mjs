import assert from "node:assert/strict";
import test from "node:test";
import vercelFunction from "../api/generate.js";

function request(init) {
  return new Request("https://one-more.example/api/generate", init);
}

test("the Vercel function serves the same endpoint and leaves Surprise me available without a key", async (t) => {
  const { OPENAI_API_KEY, OPENAI_MODEL } = process.env;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  t.after(() => {
    if (OPENAI_API_KEY !== undefined) process.env.OPENAI_API_KEY = OPENAI_API_KEY;
    if (OPENAI_MODEL !== undefined) process.env.OPENAI_MODEL = OPENAI_MODEL;
  });

  const response = await vercelFunction.fetch(request({
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ format: "quiz", topic: "Movie night", notes: "", difficulty: "mixed" }),
  }));
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /Surprise me still works/);

  assert.equal((await vercelFunction.fetch(request({ method: "GET" }))).status, 405);
});
