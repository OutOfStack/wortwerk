# Wortwerk

[Practise German](https://wortwerk.outofstack.dev) in short A1–A2 rounds with English instructions.
Start as a guest to keep progress on this device, or sign in to sync across devices.
Guest progress stays separate when you sign in.
[Google sign-in](docs/cloudflare.md#google-sign-in) is optional. If the email matches a Wortwerk account,
confirm its password once to use either sign-in method with the same progress.
Choose **Help and settings → Delete account** to permanently remove your account and saved progress.
Guest progress stays on this device.

![Wortwerk’s Today screen showing a four-minute German practice plan, a seven-day streak and six everyday lessons](docs/wortwerk-today.png)

## What is implemented

- **Today** leads with one mixed round or your saved round. Find other activities under **More practice**.
- **Words** covers 1,583 entries across 28 topics. Build, type and recall words, then revisit them with spaced repetition.
- **Grammar** offers 2,698 exercises across 25 topics. Each has a **How to choose** guide, examples and English feedback.
- **Short practice** offers 50 recorded listening questions, 100 sentence exercises and 20 readings. Choose a level and topic or let recent answers guide the difficulty. Six everyday units and dictation are also available.
- **[Recognise and recall](docs/practice.md#recognise-and-recall)** covers 250 nouns with [500 illustrations](public/pictures/CREDITS.md), similar-sounding words, German clues and compound nouns. Personal challenges draw on your last 14 days of practice.
- **Progress** highlights words and topics that need attention and shows weekly activity, streaks and XP.

Wortwerk is a practice supplement for beginners. It covers part of the A1–A2 curriculum.

## Local development

Use Node.js 26 and pnpm 11.25.0. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm run db:migrate:local
pnpm dev
```

Open [localhost:5173](http://localhost:5173). Development uses a local D1 database in `.wrangler/state`.
Run `pnpm build` followed by `pnpm start` to preview the build at [127.0.0.1:8787](http://127.0.0.1:8787)
with the same local D1 database.

Edit scoring, review scheduling, practice selection and progress upgrades in [shared/](shared/).
The Worker and Node tests import the TypeScript sources directly. Vite uses esbuild to turn
[the browser entry point](shared/browser.ts) into `public/learning.js` during development and
production builds. This generated file stays out of Git. The browser caches it for offline use.

## Tests

```sh
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm run deploy:prebuilt --dry-run
```

[GitHub Actions](.github/workflows/ci.yml) runs these checks on pushes and pull requests.
The `tsc` command uses TypeScript 7.1 via `@typescript/native`. ESLint still needs the TypeScript 6
API, so the `typescript` alias supplies Microsoft's compatibility package.
The account tests use a local Workers runtime and D1. No Cloudflare credentials are needed.

## Deploy to your own Cloudflare account

Run `pnpm exec cf auth login`, then `pnpm exec cf d1 create --name wortwerk`.
Replace the existing `database_id` in [wrangler.jsonc](wrangler.jsonc) with your own D1 ID.
Keep the binding name `DB`. Run `pnpm run deploy` to build, check the bundle, apply remote migrations
and deploy the Worker.

See the [Cloudflare guide](docs/cloudflare.md) for Workers Builds, account setup and signup troubleshooting.

## Documentation

- [Practice](docs/practice.md) covers daily rounds, vocabulary, grammar, listening and scoring.
- [Saved progress](docs/progress.md) covers the answer log, offline sync, conflicts and upgrades.
- [Product](PRODUCT.md) and [design](DESIGN.md) explain the intended audience and interface.
- [Source layout](AGENTS.md#module-map) maps the UI, shared modules, database and tests.
- [Practice roadmap](docs/practice-roadmap.md) and [backlog](docs/BACKLOG.md) track planned work.

### Progress version history

| Field | Changes |
| --- | --- |
| `xpVersion` | v2 converted legacy XP at 10:1. |
| `vocabularyVersion` | v1 added known words, v2 added scheduled checks, v3 introduced FSRS, the answer log and optional practice scores, v4 preserves best unit scores and perfect completions. |
| `grammarVersion` | v3 resized assessment windows, v4 added reviews of passed topics, v5 added best scores for short lessons, v6 identified individual practice questions, v7 identified recall activities and exact grammar questions, and v8 ends automatic grammar reviews after successful long-term checks. |
