import { takeAllowance } from "../server/allowance.mjs";
import { handleGenerate } from "../server/generate.mjs";

// Vercel Function for POST /api/generate. The game logic lives in server/generate.mjs,
// which the local dev server and the Sites worker (server/site-entry.mjs) share. Only here,
// where the live site's requests arrive, does each one take its share of the AI allowance.
export default {
  fetch(request) {
    return handleGenerate(request, {
      apiKey: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL, allow: takeAllowance,
    });
  },
};
