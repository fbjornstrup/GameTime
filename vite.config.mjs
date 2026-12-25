import { join } from "node:path";
import { Readable } from "node:stream";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { handleGenerate } from "./server/generate.mjs";
import { sitePagesPlugin } from "./scripts/site-pages.mjs";

function gameApi({ apiKey, model }) {
  function register(server) {
    server.middlewares.use("/api/generate", async (req, res, next) => {
      // Stop the provider call when the browser gives up on the request.
      const client = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) client.abort();
      });
      try {
        const request = new Request("http://localhost/api/generate", {
          method: req.method,
          headers: req.headers,
          signal: client.signal,
          ...(req.method === "POST" ? { body: Readable.toWeb(req), duplex: "half" } : {}),
        });
        const reply = await handleGenerate(request, { apiKey, model });
        if (res.destroyed) return;
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        res.end(await reply.text());
      } catch (issue) {
        next(issue);
      }
    });
  }
  return { name: "roundcraft-game-api", configureServer: register, configurePreviewServer: register };
}

export default defineConfig(({ mode, command }) => {
  const localSettings = process.env.LOCALAPPDATA
    ? loadEnv(mode, join(process.env.LOCALAPPDATA, "Roundcraft"), "OPENAI_")
    : {};
  const env = { ...localSettings, ...loadEnv(mode, process.cwd(), "OPENAI_") };
  return {
    // The build a bug report was sent from: the commit the site was built at, where the host says which.
    define: {
      __BUILD__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local"),
      // A preview build and the dev server list the New Year's games whatever the date (src/seasons.mjs), so they
      // can be tried before their season. The live site goes by the calendar.
      __EARLY_SEASON__: JSON.stringify(command === "serve" || process.env.VERCEL_ENV === "preview"),
    },
    build: { outDir: "dist/client" },
    optimizeDeps: { include: ["react", "react-dom/client"] },
    server: {
      host: "127.0.0.1",
      port: 4173,
      strictPort: true,
      allowedHosts: ["terminal.local"],
      watch: { ignored: ["**/dist/**"] },
      warmup: { clientFiles: ["./src/main.jsx"] },
    },
    preview: { host: "127.0.0.1" },
    plugins: [react(), gameApi({ apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL }), sitePagesPlugin()],
  };
});
