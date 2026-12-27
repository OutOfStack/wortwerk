import { readFileSync } from "node:fs";
import { bindings, defineConfig } from "cf/config";

// Keep the Worker and the migration CLI on the same D1 database.
const config = JSON.parse(readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8"));
export const database = config.d1_databases?.find((db: { binding: string }) => db.binding === "DB");
if (!database) throw new Error("Missing DB binding in wrangler.jsonc.");
export const workerName = config.name;

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();

export default defineConfig({
  worker: {
    name: workerName,
    entrypoint: config.main,
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    env: {
      ...(googleClientId ? { GOOGLE_CLIENT_ID: bindings.text(googleClientId) } : {}),
      [database.binding]: bindings.d1({ id: database.database_id, name: database.database_name }),
    },
    observability: {
      logs: { enabled: true, headSamplingRate: 1, invocationLogs: true, persist: true },
      traces: { enabled: false },
    },
  },
});
