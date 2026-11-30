import "./scripts/worker-env.mjs";
import os from "node:os";
import path from "node:path";
import vinext from "vinext";
import { defineConfig } from "vite";

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
// Keep Vite's dependency cache outside synced folders: Dropbox locks the temp
// folders the optimizer renames, which crashes `pnpm dev` with EBUSY.
// The path must end in node_modules/.vite, because vite-plugin-commonjs only
// skips pre-bundled deps whose path contains it.
const cacheDir = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), "wortwerk", "node_modules", ".vite");
export default defineConfig(async () => {
  // Import after worker-env sets the paths that Wrangler snapshots on load.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    cacheDir,
    server: {
      ...(isCodexSeatbeltSandbox ? { watch: { useFsEvents: false, usePolling: true } } : {}),
    },
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
      }),
    ],
  };
});
