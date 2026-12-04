import { handleGenerate } from "../server/generate.mjs";

// Vercel Function for POST /api/generate. The game logic lives in server/generate.mjs,
// which the local dev server and the Sites worker (server/site-entry.mjs) share.
export default {
  fetch(request) {
    return handleGenerate(request, { apiKey: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL });
  },
};
