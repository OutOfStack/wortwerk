# Cloudflare deployment and accounts

[Wortwerk](../README.md) · [Local setup](../README.md#local-development) · [Saved progress](progress.md)

## Deploy a separate installation

Follow the [deployment steps](../README.md#deploy-to-your-own-cloudflare-account) using your own
D1 database. `pnpm run deploy` builds the app once. The [deploy script](../scripts/deploy-cloudflare.mjs)
checks that the built Worker and database match the current configuration, runs a deployment dry run,
applies pending migrations and deploys the same build. Never commit API tokens.

The first migration creates progress storage. The next adds accounts, sessions, rate limits and progress
revisions. The third adds Google identities and replay protection. Apply migrations in order and avoid running applied migrations manually.

Open the HTTPS URL printed by `cf`. Verify registration, sign-in and saved progress after a reload.
Check CPU usage for login and registration in production. The local emulator cannot verify those limits.

## Workers Builds

When Cloudflare is connected directly to this repository, its build service
handles deployment authentication. No GitHub Actions secrets are required.

Keep the database ID for your deployment and the binding name `DB`.
[cloudflare.config.ts](../cloudflare.config.ts) reads the Worker settings and D1 binding from
[wrangler.jsonc](../wrangler.jsonc). Keep that file valid JSON. The Cloudflare Vite plugin 2
builds the Worker and assets into `.cloudflare/output/v1/`.

- Use Node 26 from [`.node-version`](../.node-version). Remove any older `NODE_VERSION` override.
- Use `pnpm build` as the build command.
- Use `pnpm run deploy:prebuilt` as the production deploy command.
- Build from the repository root on the `main` production branch.

Replace any existing Wrangler deploy command in the Cloudflare dashboard. The build token needs
permission to modify D1. The `cf` CLI applies SQL files from `drizzle` to the configured database ID
and reuses Wrangler's migration history. Remote migration failure stops deployment.

Run `pnpm run deploy:prebuilt --dry-run` after building to validate the bundle without applying
migrations or publishing. For local development, `pnpm run db:migrate:local`, `pnpm dev`, and
`pnpm start` share `.wrangler/state`. Keep that directory to preserve local accounts and progress.

## Accounts

Accounts use email/password or Google with server-validated session cookies.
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

### Google sign-in

Google is optional. Without a configured client ID, the page skips the Google script
and offers email/password and guest practice.

1. In Google Cloud, configure the consent screen and create a **Web application** OAuth client
   for [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
   Add each exact **Authorised JavaScript origin**, including your production HTTPS origin
   and `http://localhost:5173` for development. Open the app on the matching host and port.
   The button uses a popup and JavaScript callback. No redirect endpoint, API key or client secret is needed.
2. Run `pnpm run db:migrate:local`. Set the public `GOOGLE_CLIENT_ID` in the shell that
   runs `pnpm dev`. For production, set it in the **Workers Builds build variables** or the
   shell running `pnpm build`. [The Cloudflare config](../cloudflare.config.ts) copies it
   into a Worker text binding. Rebuild when it changes. Check the binding with
   `pnpm run deploy:prebuilt --dry-run` and apply migration 0002 before serving the new Worker.
   Keep the client configured for Google-only learners on subsequent deployments.
3. On `/sign-in`, check cancellation, first sign-in and returning after sign-out.
   Try a matching password account and confirm that both sign-in methods open the same progress.
   Check account switching on a shared device and confirm guest progress stays separate.

When Google returns a matching email for an unlinked password account, Wortwerk asks
for that account’s password. **Link Google and sign in** attaches the verified Google
subject to the existing learner. Cancelling leaves the account unchanged. An existing
Google link takes precedence over a changed email and cannot be transferred by matching emails.
Learners can also open **Help and settings → Sign-in methods**. Linking requires the
same verified email and the current password. A Google-only learner must confirm their
Google identity and add a password before disconnecting Google with that password.
After a Google email change, the linked subject still verifies the learner. The original
Wortwerk email remains the username for password sign-in.

### Account deletion

**Help and settings → Delete account** requires explicit confirmation and a fresh password
check, or a Google credential scoped to deletion for Google-only accounts. Password deletion
works without a configured Google client. D1 removes the user, sessions and progress in one
transaction. The browser clears that account’s local progress, drafts and unfinished round.
Offline copies on other devices need to be cleared there. Guest data stays separate.

Disconnecting or deleting a linked account also requests [Google consent revocation](https://developers.google.com/identity/gsi/web/guides/revoke)
using the linked subject. If Google is unreachable, the page links to Google Account connections.

### Google credential verification

The browser holds the ID token in memory during sign-in. The Worker
[verifies it](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
against Google’s public keys, the configured audience, issuer, expiry, verified email and
a short-lived nonce tied to the browser, session and action. Same-origin JSON checks apply.
D1 stores a unique nullable `auth_users.google_sub` and short-lived hashes of redeemed nonces.
An empty `password_hash` disables password login until a password is set. The migration
leaves existing hashes, sessions, learner IDs, progress revisions and device drafts intact.
Wortwerk never persists Google tokens or requests access or refresh tokens.
The Worker tests use locally signed tokens and a simulated Google key endpoint.

### Password hashing and CPU limits

Keep the configured hashing cost. If hashing exceeds your plan’s CPU allowance, use a suitable Workers
plan or move authentication to another runtime. See
[Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and
[OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## Diagnose signup failures

Workers Logs are enabled in [cloudflare.config.ts](../cloudflare.config.ts) with 100% invocation sampling.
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
