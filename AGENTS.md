# AGENTS.md

Guidance for coding agents. Commands are in `package.json` scripts, and toolchain versions are in `package.json` and `.github/workflows/ci.yml`. Everything else lives in these docs:

- [README.md](README.md): features, XP/vocabulary/grammar rules, progress version history, [local setup](README.md#local-development), [tests](README.md#tests), [deployment](README.md#deploy-to-your-own-cloudflare-account).
- [PRODUCT.md](PRODUCT.md): users, purpose, positioning, constraints, brand commitments and product principles.
- [DESIGN.md](DESIGN.md): visual design system (colours, type, components).
- [docs/BACKLOG.md](docs/BACKLOG.md): planned larger changes (answer log, FSRS, grammar reviews).

## Module map

- [`app/`](app/): thin React/Vinext shell holding no app state. `page.tsx` renders the chrome (sidebar, topbar, `#content`) and loads `/app.js`. `api/auth/[action]/route.ts` dispatches on the last path segment, and `api/progress/route.ts` saves progress. Routes reach D1 through `env.DB` from `cloudflare:workers`.
- [`public/app.js`](public/app.js): the whole practice UI as imperative DOM code that re-renders `#content` from a global `state`. It also handles client progress, offline drafts and sync conflicts.
- [`public/sw.js`](public/sw.js): offline cache. It tries the network first and passes `/api/` calls straight through.
- [`shared/`](shared/) holds strict TypeScript for [XP and progress upgrades](shared/levels.ts), [grammar assessment and reviews](shared/grammar-progress.ts), [rule sizes and pass targets](shared/grammar-config.ts), [FSRS cards](shared/word-reviews.ts), the [answer log](shared/answer-log.ts), [exercise IDs](shared/practice.ts), [adaptive selection](shared/practice-selection.ts) and [save acknowledgements](shared/sync.ts). [`lib/progress.ts`](lib/progress.ts) validates saves. Vite compiles [`shared/browser.ts`](shared/browser.ts) to `public/learning.js` for the browser.
- [`vocabulary.js`](public/vocabulary.js) holds words, permanent IDs and `VOCABULARY_VERSION`. [`units.js`](public/units.js) uses permanent `practice` keys. [`ts-fsrs.js`](public/ts-fsrs.js) is vendored with its SHA-256 pinned in `tests/word-reviews.test.mjs`. Leave it unchanged.
- Grammar content in `public/`:
  - [`grammar.js`](public/grammar.js), [`grammar-topics.js`](public/grammar-topics.js) and [`grammar-more.js`](public/grammar-more.js): first-round exercises in curated order.
  - [`grammar-extra.js`](public/grammar-extra.js): exercises mixed into later rounds.
  - [`grammar-options.js`](public/grammar-options.js): distractors.
  - [`grammar-theory.js`](public/grammar-theory.js): theory cards, plus `GENDER_CUES` and `genderTip()`. More theory lives in `grammar-topics.js` and `grammar-more.js`.
  - [`grammar-translations.js`](public/grammar-translations.js): English sentence translations.
- [Recall and personal challenges](shared/recall.ts) use [clues and compounds](shared/recall-content.ts), [picture groups](public/picture-bank.js) and `public/audio/phase2/`. `public/sw.js` caches both views. Have an independent reviewer check every new or changed picture at phone and desktop sizes before updating its [review record](docs/picture-review.tsv). Grammar question positions in each topic's first and extra banks identify past mistakes from v7 onwards.
- Optional practice (including recall and challenges) must never change word ladders, checks or grammar assessments. It earns XP and counts toward activity. Units and dictation track completed rounds in `practice`.
- [`public/scenes.js`](public/scenes.js): client-only conversation scenes for the round summary. Scene word lists use exact `de` forms from `vocabulary.js`, which `tests/scenes.test.mjs` checks.
- [`lib/`](lib/): hand-rolled auth in `auth.ts`, `auth-handlers.ts` and `password.ts` (scrypt hashes, sessions stored as hashes, origin checks, D1 rate limits). [`progress.ts`](lib/progress.ts) stores one JSON snapshot per user, validated with zod, and rejects stale revisions and mismatched versions.
- [`db/schema.ts`](db/schema.ts) and [`drizzle/`](drizzle/): Drizzle schema and ordered migrations.
- [`cloudflare.config.ts`](cloudflare.config.ts) reads the Worker settings and binding from `wrangler.jsonc`. [`scripts/worker-env.mjs`](scripts/worker-env.mjs) configures the local Miniflare registry. [`scripts/deploy-cloudflare.mjs`](scripts/deploy-cloudflare.mjs) uses `cf` for D1 migrations and prebuilt deployments.
- [`tests/`](tests/):
  - `auth.test.mjs` runs `auth-worker.ts` in Miniflare against an in-memory D1 with the real migrations.
  - `progress-client.test.mjs` strips the imports from `app.js` and runs it in `node:vm`; call internals with `app.evaluate(...)`.
  - `legacy-word-ids.json` pins historical word IDs.
  - `word-reviews.test.mjs`, `answer-log.test.mjs`, `units.test.mjs` and `scenes.test.mjs` test the shared modules directly.

## Do

- Keep `shared/` and `public/*.js` dependency-free ES modules. Use explicit `.ts` imports for TypeScript sources so Node 26 can run them directly, and `.js` paths for browser imports. Edit the sources in `shared/` and leave the generated `public/learning.js` alone.
- When `app.js` gets a new import, add its module to the import-stripping regex in `tests/progress-client.test.mjs`.
- When the saved progress shape changes, bump `XP_VERSION`, `VOCABULARY_VERSION` or `GRAMMAR_VERSION`. Add an upgrade path in `upgradeProgress` / `upgradeGrammar`, keep accepting the older literal in `lib/progress.ts`, and record the change in the README version history.
- Add regression tests for changes to auth, account isolation, progress revisions, vocabulary, grammar progress, or XP and levels. To run a single test: `node --test --test-name-pattern "<name>" tests/<file>.test.mjs`.
- Run test, typecheck, lint and build before handing off work. Check visible changes on mobile and desktop.
- Match the surrounding style: `public/app.js` is compact one-space, often single-line code; TypeScript uses two spaces. No formatter is configured.
- Grammar theory must teach learners how to decide the answer, not just list forms:
  - Give every new or changed rule `tips`, the well-known hints, mnemonics and cheat sheets for it (DOGFU, ADUSO, TeKaMoLo…). `tests/grammar.test.mjs` requires at least two per rule; `articles` uses `GENDER_CUES` instead.
  - Keep tips accurate. Say "usually" for rules with exceptions and name the common exceptions.
  - When app data can verify a clue, measure it before calling it reliable.
  - When the exercise itself reveals a clue, consider showing it after a wrong answer, as `genderTip()` does.
- Write commit subjects in the imperative ("Fix duplicate D1 bindings in Cloudflare Vite deployment"). Keep commits focused. A PR explains the problem, the resulting behaviour, how it was validated and any migration impact, with screenshots for UI changes.
- Update docs/BACKLOG.md before finishing task if any relevent changes were introduced.

## Don't

- Don't commit or push unless the user explicitly asks or approves. Finishing a task is not approval, permission to commit does not cover pushing, and this includes empty commits that trigger deploys.
- Don't renumber, rename or reuse vocabulary IDs or grammar rule IDs: they are permanent progress keys.
- Don't rewrite applied migrations; add new ones.
- Don't declare the `DB` binding anywhere but `wrangler.jsonc`, and don't edit generated files under `.cloudflare/output/`.
- Don't lower the scrypt cost to fit the free-tier CPU limit.
- Don't commit credentials, and don't log passwords, cookies or tokens.
