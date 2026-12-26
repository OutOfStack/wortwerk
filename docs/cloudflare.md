# Cloudflare deployment and accounts

[Wortwerk](../README.md) · [Local setup](../README.md#local-development) · [Saved progress](progress.md)

## Deploy a separate installation

Follow the [deployment steps](../README.md#deploy-to-your-own-cloudflare-account) using your own
D1 database. The [deploy script](../scripts/deploy-cloudflare.mjs) checks the database ID, builds,
applies pending migrations and deploys. Never commit API tokens. The script does not change billing plans.

The first migration creates progress storage. The next adds accounts, sessions, rate limits and progress
revisions. Apply migrations in order and avoid running applied migrations manually.

Open the HTTPS URL printed by Wrangler. Verify registration, sign-in and saved progress after a reload.
Check CPU usage for login and registration in production. The local emulator cannot verify those limits.

## Workers Builds

When Cloudflare is connected directly to this repository, its build service
handles deployment authentication. No GitHub Actions secrets are required.

Keep the database ID for your deployment and the binding name `DB`.
Database bindings are declared only in [wrangler.jsonc](../wrangler.jsonc). The Vite plugin
merges arrays, so repeating the binding in `vite.config.ts` creates duplicates.

- Build command: `pnpm build`
- Deploy command: `pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.jsonc && pnpm exec wrangler deploy`
- Root directory: the repository root
- Production branch: `main`

Migrations run before the Worker is deployed. The explicit root configuration
on the migration command makes its `drizzle` directory resolve correctly.
The deployment command uses the Vite-generated Worker configuration.
The build token also needs permission to modify D1 if the generated token does
not already include it.

## Accounts

Accounts use email/password and server-validated session cookies.
Passwords require 8–128 characters, an uppercase letter, a lowercase letter,
a number and a non-whitespace symbol. Password managers and paste are supported.
Passwords are salted and hashed with scrypt (N=16384, r=8, p=5).
Sessions use random opaque tokens stored as hashes, with seven-day expiry,
HttpOnly/Secure/SameSite cookies and server-side revocation on sign-out.
Mutating endpoints reject cross-origin requests. Login and registration have
database-backed limits by normalized email and Cloudflare-provided client IP.

Progress is isolated by the authenticated user's ID. Guest progress stays
device-local and is not automatically imported into an account. Saves reject
stale revisions and account changes. The app displays save errors. Sessions are not stored in browser local storage.

Email currently serves as the login identifier. Mailbox verification and
self-service password-reset emails are not implemented. Historical progress
from the former ChatGPT-hosted app is not automatically linked to new accounts.

Development uses the same email/password flow with a local D1 database. HTTP session
cookies are permitted only on localhost/loopback. Deployment requires HTTPS.

The authentication suite runs in Cloudflare's local Workers runtime with D1.
It exercises password policy, normalized emails, failed login, session cookies,
expiry/revocation, CSRF rejection, forged identity headers, account isolation,
stale progress revisions and persistent rate limits.

### Password hashing and CPU limits

Keep the configured hashing cost. If hashing exceeds your plan’s CPU allowance, use a suitable Workers
plan or move authentication to another runtime. See
[Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and
[OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## Diagnose signup failures

Workers Logs are enabled in [wrangler.jsonc](../wrangler.jsonc) with 100% invocation sampling.
The build regenerates `dist/server/wrangler.json`, so edit only the root configuration.
Changes take effect on deployment and cannot recover earlier logs.

In Cloudflare, open **Workers & Pages → wortwerk → Observability → Logs**, retry
signup once, and inspect the `/api/auth/register` invocation.

- `exceededCpu` / “Worker exceeded CPU time limit” means password hashing may exceed
  the plan's CPU allowance. Check the invocation CPU time. A `limits.cpu_ms`
  setting cannot raise the free plan's allowance. Keep the password hash cost
  intact and decide on a suitable Workers plan or another authentication runtime.
- `D1_ERROR` / `no such table` indicates a database problem. Check the deployment's migration step and ensure
  the `DB` binding points to the intended database. Apply pending migrations with the command under
  [Workers Builds](#workers-builds). Keep the existing database.
- For `Wortwerk request failed`, inspect the accompanying server error message.
- HTTP 429 means the signup/login rate limit was reached. Wait 15 minutes.

Existing server error logs omit request bodies. Do not add passwords, session
cookies, or tokens to logs. See [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
and [CPU limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time).
