import { fileURLToPath } from "node:url";
import { build } from "vite";

await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL("../dist/server/", import.meta.url)),
    emptyOutDir: false,
    target: "es2022",
    lib: {
      entry: fileURLToPath(new URL("../server/site-entry.mjs", import.meta.url)),
      formats: ["es"],
      fileName: () => "index.js",
    },
  },
});
