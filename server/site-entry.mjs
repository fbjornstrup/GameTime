import site from "../worker/index.js";
import { handleGenerate } from "./generate.mjs";

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/api/generate") {
      return handleGenerate(request, { apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL });
    }
    return site.fetch(request, env);
  },
};
