import "./scripts/worker-env.mjs";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";
import vinext from "vinext";
import { defineConfig, type ViteDevServer } from "vite";

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
// Keep Vite's dependency cache outside synced folders: Dropbox locks the temp
// folders the optimizer renames, which crashes `pnpm dev` with EBUSY.
// The path must end in node_modules/.vite, because vite-plugin-commonjs only
// skips pre-bundled deps whose path contains it.
const cacheDir = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "wortwerk", "node_modules", ".vite");
// Keep the catalogue and pinned FSRS module as separate, offline-cacheable browser imports.
const buildLearning = () => build({
  entryPoints: ["shared/browser.ts"],
  outfile: "public/learning.js",
  bundle: true,
  format: "esm",
  external: ["./public/*"],
});

export default defineConfig(async ({ isPreview }) => {
  if (!isPreview) await buildLearning();
  // Load the plugin after setting the local Miniflare registry path.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    cacheDir,
    server: {
      ...(isCodexSeatbeltSandbox ? { watch: { useFsEvents: false, usePolling: true } } : {}),
    },
    plugins: [
      {
        name: "wortwerk-learning",
        configureServer(server: ViteDevServer) {
          server.watcher.on("change", file => {
            if (path.resolve(path.dirname(file)) === path.resolve("shared")) {
              void buildLearning().catch(error => server.config.logger.error(error.message));
            }
          });
        },
      },
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        persistState: { path: ".wrangler/state" },
        // The app already supplies Cloudflare.Env and workers-types for clean installs.
        types: { generate: false },
        inspectorPort: false,
      }),
    ],
  };
});
