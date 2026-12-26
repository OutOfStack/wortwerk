import { fileURLToPath } from 'node:url';

const localPath = path => fileURLToPath(new URL(`../.wrangler/${path}`, import.meta.url));

// Keep local tooling state in the checkout without changing the caller's HOME.
process.env.CLOUDFLARE_CF_FETCH_ENABLED ??= 'false';
process.env.MINIFLARE_REGISTRY_PATH ??= localPath('registry');
