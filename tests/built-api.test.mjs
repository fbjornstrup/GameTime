import assert from "node:assert/strict";
import test from "node:test";

test("the packaged server handles generation and falls back to samples when AI is unconfigured", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const response = await worker.fetch(new Request("https://roundcraft.example/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ format: "quiz", topic: "Movie night", notes: "", difficulty: "mixed" }),
  }), {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /Surprise me still works/);
});
