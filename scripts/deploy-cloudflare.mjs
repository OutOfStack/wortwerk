import './worker-env.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { database, workerName } from '../cloudflare.config.ts';

const cli = fileURLToPath(new URL('./bin/cf', import.meta.resolve('cf/package.json')));
const cf = (...args) => execFileSync(process.execPath, [cli, ...args], { stdio: 'inherit' });
const id = database.database_id;
if (!id || id === '00000000-0000-4000-8000-000000000000') {
  throw new Error('Create your D1 database and set its database_id in wrangler.jsonc before deploying. See README.md.');
}
const migrate = ['d1', 'migrations', 'apply', id, '--dir', database.migrations_dir];
const mode = process.argv.slice(2).join(' ');
if (mode === '--local') {
  cf(...migrate, '--local', '--persist-to', '.wrangler/state');
} else if (mode === '--prebuilt' || mode === '--prebuilt --dry-run') {
  // Never migrate a database for a stale build targeting a different Worker or binding.
  const worker = JSON.parse(readFileSync('.cloudflare/output/v1/workers/default/worker.config.json', 'utf8'));
  const binding = worker.env?.[database.binding];
  if (worker.name !== workerName || binding?.type !== 'd1' || binding.id !== id) {
    throw new Error('Worker or D1 target changed. Run pnpm build again before deploying.');
  }
  cf('deploy', '--prebuilt', '--dry-run');
  if (mode === '--prebuilt') {
    // cf targets the remote database by default.
    cf(...migrate);
    cf('deploy', '--prebuilt');
  }
} else {
  throw new Error('Expected --local or --prebuilt [--dry-run].');
}
