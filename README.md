# Wortwerk

An early German A1–A2 practice app with English instructions.

## What is implemented

- German → English and English → German multiple-choice vocabulary exercises.
- English → German typed recall, letter-building and noun-article (der/die/das) exercises.
- 1,583 vocabulary entries across 28 topics and 25 grammar topics with 20–80 exercises per round,
  drawn from a bank of 2,698 grammar exercises.
- Randomized multiple-choice answers use the same part of speech, preferring the same topic and level.
- Vocabulary rounds have 10 words.
- Per-word progress: six correct answers learn a word, one step each; typed spaced checks then bring it
  back on an FSRS schedule (90% desired retention), so intervals grow with each right answer.
- Match pairs: boards of five German–English pairs from words already met.
- Word order: build whole sentences from shuffled words.
- “I know this” hides a word without awarding XP; restore it under Progress → Words marked known.
- Vocabulary accepts optional articles (a typed article must be right), capitalization, ae/oe/ue/ss
  spellings, one slipped letter in longer words, and a word with the same meaning (die Fahrkarte or
  das Ticket for “ticket”); the card's own word gets the credit.
- Typed grammar, units and listening accept ae/oe/ue and ss, but never a plain vowel for an umlaut
  (Apfel is not Äpfel). A wrong typed grammar answer gets one hinted retry; only the first try counts.
- Feedback after a wrong answer says what went wrong (article, umlaut, ending or form) next to the
  completed German sentence and its English translation.
- Grammar completion at a topic-specific rolling target of at least 87.5%, with saved exercise positions.
- Grammar theory, translated examples, tables and common mistakes.
- XP-based levels (1 XP chosen, 2 XP typed, bonuses for learning a word and passing a topic) with 27 ranks named after materials, Holz 1 → Diamant 3, capped at 474,743 XP.
- Help & settings behind the top-bar button (read-aloud, default grammar answer mode, and how
  scoring, XP, levels, shortcuts, pronunciation and streaks work). The tab bar keeps four tabs.
- Email/password registration, sign-in, sign-out and account-specific progress in Cloudflare D1.
- Grammar answers by choosing or typing; feedback shows the completed sentence.
- Keyboard shortcuts: 1–9 answer, Enter continues, typed letters and Backspace
  in letter-building. Letter tiles also have Undo and Clear.
- Today's practice: one planned round of due checks, words in progress and limited new words, plus
  three grammar items (a due review of a passed topic, or the next exercises of the current topic).
  Today lists exactly what the round holds, and unfinished rounds resume after a reload or Exit.
- Six optional practical units (café, shopping, introductions, directions, appointments, talking about
  yesterday) and listen-and-type dictation, each with its own record.
- Today also offers six café listening questions, a nine-item sentence workshop and four A1–A2
  readings about neighbours, Berlin, Switzerland and Sunday breakfast. These optional rounds earn
  XP and log activity without changing vocabulary or grammar progress. See the [practice roadmap](docs/practice-roadmap.md).
- Progress leads with words in progress, retained words, delayed checks, what needs attention (with a
  weak-word round) and this week from the answer log; XP, rank and streak come last.
- End-of-round review of mistakes first, then targeted retry of missed words and sentences. Grammar retries earn XP without changing assessment history or the saved exercise position.
- Conversation suggestions after vocabulary rounds and units. When at least two of the round's words fit an everyday scene (café, restaurant, market, clothes shop, returns, train tickets, directions, doctor, hotel, neighbour, weekend plans), the summary shows a goal and a **Copy practice prompt** button. The learner pastes the prompt into a text or voice chat with an AI assistant. On devices with the Web Share API, a share button also appears. The chat runs outside Wortwerk, so it earns no XP and changes no saved progress. Scenes and their word lists are in `public/scenes.js`.
- Vocabulary topics with single-colour Lucide icons (ISC licence, `public/topic-icons.js`).
- Daily streak (one missed day a week is forgiven) and a last-7-days chart based on local calendar days.
- Web app manifest with 192/512 px and maskable PNG icons, so installed launch screens stay sharp.
- A responsive interface for phones and desktops; answer feedback stays in view.

- Pronunciation through the browser's built-in speech synthesis (German voice).
- English translation of every grammar exercise, shown after answering.

This is a prototype, not a complete A1/A2 curriculum.

## Pronunciation

**Listen and understand** plays six German MP3s generated with OpenAI Sound and served from
`public/audio/`. No speech generation service or API key is needed at runtime. Play slowly runs at
75% speed. If a clip cannot play, the app tries a German device voice. **Read instead** reveals the
German prompt and records the exercise as reading. The English translation follows the answer.

Speaker buttons read German aloud with the Web Speech API (`speechSynthesis`):
no API key, server or audio files. They appear next to German prompts, answer
feedback, known words, mistake reviews and theory examples.
English prompts never get a button, so listening cannot reveal a typed answer.
After each answer the word (with its article) or the completed sentence is read
automatically; the 🔊/🔇 button in the top bar toggles this and is saved as the
existing `sound` progress field. Isolated grammar forms are not read out of
context.

The app prefers a de-DE voice whose name suggests higher quality (online,
natural or Google voices), then any de-DE voice, then other German variants.
Quality depends on the device. Speech controls are hidden when the browser has
no speech synthesis or lists voices but none in German.

## Translation

After a grammar answer, the feedback shows the completed sentence in English.
It appears only after answering, so the translation cannot hint at the answer.
Translations are bundled in `public/grammar-translations.js`; single-word items
(articles, plurals, comparatives, participles) use the vocabulary meaning.
Nothing is sent to a translation service.

## XP and practice ranks

A correct answer earns **1 XP** when it is chosen from options or built from
given letters, and **2 XP** when it is typed (vocabulary recall or grammar in
Type mode). A typed vocabulary answer with one slipped letter earns 1 XP.
Learning a word adds a **5 XP** bonus and passing a grammar topic **20 XP**.
Wrong answers and “I know this” earn nothing. A word is learned after six correct
answers, two of which are typed, so a new word earns up to 13 XP including the
bonus; each spaced check earns up to 2 XP more. Match pairs and word order earn
XP without changing word or topic progress. `XP_VERSION` stays at 2: stored totals are not changed, and old open tabs
simply keep awarding 1 XP until they reload.

Level 1 starts at 0 XP. Reaching Level 2 takes 30 XP; each subsequent step costs
40% more than the previous one, rounded to a whole XP: 30, 42, 59, 83, 116, and
so on. Total thresholds begin at 0, 30, 72, 131, 214 and 330 XP. XP carries over
on promotion. The ladder ends at **Level 27 (474,743 XP)**: after that, no next
requirement is shown and total XP keeps counting.

The 27 ranks are nine materials — Holz, Stein, Kupfer, Bronze, Eisen, Silber,
Gold, Platin, Diamant — with three steps each, shown with their English meaning
on the Progress page.

With the current content, learning every word (1,583 × 13 = 20,579 XP) plus one
perfect grammar round of every topic with its pass bonus (2,048 XP choosing, up to
3,380 XP typing) reaches Level 17 (Silber 2) or Level 18 (Silber 3). Passing every
word's 3-, 7- and 21-day checks adds up to 9,498 XP, reaching Level 19 (Gold 1).
Grammar topics, match pairs and word order can be repeated for further XP.

The Help page (sidebar → Help) explains XP, levels, scoring, typing rules,
keyboard shortcuts, pronunciation, streaks and saving, so practice screens stay
free of that text.
Ranks measure practice, not CEFR proficiency; A1/A2 labels describe content only.

Historical XP is converted once at 10:1, rounded down, and marked `xpVersion: 2`.
Account progress upgrades on read and is persisted with the next save; guest
progress upgrades in browser storage. Word counts, mastery, and answer history
are preserved. Old open tabs must reload before saving under the new XP rules.

## Vocabulary coverage and known words

The catalog contains 1,583 independently curated everyday entries (731 A1, 852 A2),
including noun articles, English meanings, topics and parts of speech, aligned with
the Goethe A1/A2 word lists. IDs 0–999 are the earlier catalog; later entries are
appended from 1000 (currently up to 1582). Topics include education, technology,
nature, colors, numbers (cardinal and ordinal), pronouns, prepositions, animals, feelings, question
words and services (post office and authorities). A1/A2 tags are learning guidance, not an official
word-by-word exam classification or a corpus frequency ranking.

For comparison, the [official Goethe A2 vocabulary guide](https://www.goethe.de/pro/relaunch/prf/vi/Goethe-Zertifikat_A2_Wortliste.pdf)
describes roughly 1,300 lexical items that candidates should at least understand.
This catalog is a practice foundation, not the complete official exam list.
The [A2 exam](https://www.goethe.de/ins/de/en/prf/prf/gzsd2.html) also assesses
listening, reading, writing and speaking.

“I know this” is available in every vocabulary exercise. It excludes
the word from future practice, saves immediately, and does not change XP, correct
answer counts, accuracy or activity. Skipped words are excluded from round
accuracy. Progress → Words marked known lets you restore a word with its earlier
practice count intact. Guest exclusions remain on the device; signed-in exclusions
belong to the account and sync through D1.

`vocabularyVersion` prevents older open tabs from overwriting newer fields:
version 1 added `knownWordIds`, version 2 added fixed-step spaced checks (`wordReviews`), and
version 3 schedules checks with FSRS (`wordCards`) and adds the answer log (`answerLog`) and
optional practice scores (`practice`). Older progress is upgraded when it loads, on the device and on
the server; tabs running older versions must reload before saving. The progress request limit is
512 KiB to accommodate all word records and cards, known IDs, all grammar histories and reviews, the
full answer log and the activity log together.

Each word cycles through its six correct answers as: German → English choice,
English → German choice, letter building, typed recall, typed recall, and article
choice for nouns (letter building otherwise), so typing waits until the fourth
answer. Counts saved under the earlier eight-answer target are read as at most six,
so those words count as learned.

Learned words return as typed spaced checks scheduled by
[FSRS](https://github.com/open-spaced-repetition/ts-fsrs) with its default weights, a desired
retention of 90% and a one-year maximum interval. A check is graded only on its typed answer,
so the rating is binary: right is Good, wrong is Again. Learning the word is its first Good review,
so the first check comes 3 days later; each right check stretches the interval, and a miss brings the
word back within days at lower stability. The learning ladder itself is unchanged. Days are local
calendar days, so scheduling needs no clock or network. A word counts as **retained** once FSRS
expects it to last 30 days.

Each card is saved as `[due day, stability, difficulty, last review day, reviews, lapses]`. Version 2
checks (`[due day, step]`) become cards with the same due day, so checks due today stay due. Their
stability is the interval that step was waiting out (3, 7, 21 or 60 days), so a word past its
21-day check stays retained. No review events are invented: the answer log starts empty.

ts-fsrs 5.4.2 is vendored as `public/ts-fsrs.js` (MIT licence, one dependency-free module). Its
header records the npm tarball and integrity hash, and `tests/word-reviews.test.mjs` checks the file
against a SHA-256 hash, so updates are deliberate.

## Today's practice

Today leads with one round, described exactly: “13 items, about 4 minutes” with chips for its due
checks, words in progress, new words and grammar.

- Due checks come first, oldest first: up to 7 while other words are waiting, or a full round of 10
  otherwise. Checks that don't fit are listed as waiting for the next round.
- Words in progress follow: those last answered wrong first, then the ones seen longest ago. Words
  started in topic rounds join this backlog; none are dropped.
- New words (A1 before A2) only join while fewer than 15 words are in progress, so each word comes
  back often enough to be learned. Marking a word known or learning it makes room.
- Three grammar items close the round: a due review of a passed topic, or the next exercises of the
  topic in progress, which count toward its assessment exactly as in topic practice.

The current round is saved on the device under the guest or account it belongs to. After Exit, a
reload or an offline restart, Today offers **Resume** after the last answered question; answers
already given are never counted twice. A finished round, or one older than three days, is forgotten.
Starting another round replaces the saved one. Match pairs always starts fresh and leaves it in place.
Today also offers the current grammar topic and labels everything else as optional.

## Units and listening

Units (`public/units.js`) combine known words and grammar in an everyday situation: recall three of
the unit's words, fill gaps in context, write two sentences from English, and answer three lines of
a short scripted conversation. Answers are checked against curated German; `accept` lists the other
valid ways to say each sentence, and case, punctuation and an extra or missing “bitte” don't matter.
No AI or speech recognition is involved.

Listening reads familiar words (those you have started) and short sentences, preferring started grammar
topics with the device's German voice, at normal or slow speed, and you type what you hear. Nothing
is shown before the answer is checked. Without a German voice, listening is shown as unavailable.

Both are optional practice: they earn XP and keep their own record (`practice`: correct, answered,
completed rounds). Only finished rounds enter this record. Word steps, checks and topic scores stay unchanged.

## Progress and the answer log

Progress leads with counts you can act on: words in progress, retained words, and delayed checks
(answered at least 7 days after the word's last review) right first time over the last 30 days. Under
**Needs attention** it lists words missed in the last 14 days with a weak-word round, grammar topics
behind their pass rate, and passed topics whose reviews are slipping. **This week** counts words
learned, spaced checks, delayed recall and grammar topics compared with the week before.

These views read the answer log (`public/answer-log.js`): one entry per graded answer
`[id, minute, kind, item, correct, detail]`, appended as it happens and kept for 60 days (3,000
entries at most). Each entry has a random ID, so retries and merges never add it twice. The log is
part of the saved progress, so it follows the same rules: guest answers stay on the device, account
answers stay with that account, and guest answers are never imported into an account. Choosing
“Keep this device's progress” in a sync conflict merges both copies of that account's log. The log
starts with this version; earlier answers are not reconstructed, and views say when the log began.

## Offline progress and sync conflicts

Signed-in practice can continue offline after an online visit. Unsent progress
stays on this browser and syncs when the saved account revision still matches
the one the practice started from. If a different tab or device has already
saved progress, Wortwerk keeps the account version unchanged and shows the
unsent local version in the conflicting tab, even after a reload.

A save whose response never arrived (the tab closed or the connection dropped)
is not a conflict: each draft remembers a digest of what it sent, and finding
exactly that progress one revision later counts as its own save. Each open tab
holds a Web Lock on its draft, so a newly opened tab only takes over drafts
that closed tabs left behind.

**Download local copy** exports the unsent snapshot as JSON for safekeeping.
**Use account progress** loads the newest saved copy and, after confirmation
and a successful load, removes the unsent snapshots of this account from this
browser. **Keep this device's progress** replaces the account copy with the
local one after confirmation. The two histories are not merged automatically.
Refresh any older open tabs after updating to this version so they use the new
sync behavior.

## Streaks and activity

`activityLog` stores answers per local calendar day (`YYYY-MM-DD`) for the latest
60 days. The first answer of a day extends the streak if the previous day had
practice. One missed day per week is forgiven: if only the previous day was
missed and no day was forgiven in the preceding seven days, the streak continues
and `streakFreezeDay` records the forgiven day. Otherwise it restarts, and the
streak shows as 0 once a missed day can no longer be forgiven. Older progress without a log starts a fresh streak. The legacy
weekday `activity` array is still written for compatibility but no longer drives
the chart. Marking a word known is not counted as activity.

## Grammar completion

Scores are plain counts with no percentages: how many answers were correct, how
many have been answered and how many a round has (for example “12 correct · 15
answered · 32 in a round”), plus the number of correct answers needed to pass.
Once a round is full, the counts cover the latest answers. Practice shows the
current set alongside the topic counts. Passing thresholds are unchanged.

Each visit is a set of up to 10 exercises (fewer at the end of a round, or when
the topic passes). The next visit continues at the saved position in the round.

After a round, **Practise mistakes again** starts a round containing only missed
items. Further retries narrow to the remaining mistakes. Vocabulary retries follow
the normal per-word progression; grammar retries are extra practice and do not
advance the saved topic position or change the assessment window. Both earn normal
XP and count as activity. Retry lists last for the current session.

Answer cues avoid revealing the answer. Separable-verb gaps use two slots, written
as “komme … an”, with “—” for an empty slot, so the infinitive cue (ankommen)
cannot give away the prefix. Modal verbs and present-tense questions use English
cues because the German infinitive equals the wir / sie form.

Topics include verb conjugation, causal clauses, plural forms, indefinite articles,
personal and possessive pronouns, nominative, demonstratives, prepositions, local
prepositions, W-questions, local adverbs, separable and reflexive verbs,
Partizip II, countable/uncountable nouns and the imperative. Komparativ and Superlativ remain
a combined topic. The Partizip II topic focuses on formation alongside the
existing Perfekt topic. Existing conjugation and weil/dass rules keep their
progress IDs rather than creating duplicate rules.

The first article round uses everyday A1 nouns (der Mann, die Frau, das Kind,
das Mädchen…); later article rounds draw from every other A1 noun in the
vocabulary as well.

Broad topics have 80 exercises per round for repeated practice across forms and
contexts; narrower topics keep 20–48 exercises. Each topic’s window equals its
round size.

Word order practice builds whole sentences from shuffled words, drawn from A1
topics and any topic already started. It earns XP and leaves topic scores
unchanged.

Exercises spread their vocabulary instead of repeating one sentence frame: the
present-tense round uses about 60 different A1 verbs (each at most twice), modal
verbs pair each of 80 activities with one subject, and the accusative, dative,
Perfekt, word-order, dass/weil, possessive, demonstrative, Wo/Wohin, separable and
reflexive rounds use each verb, object or clause only once or twice. Every weil
clause has its own main clause that it actually explains. The later-round bank
adds -t/-d and -s/-z spelling patterns (du arbeitest, du tanzt) to present tense.

The first round keeps the curated order. Later rounds draw a deterministic,
shuffled selection of the same size from the curated exercises plus an extra
bank (`public/grammar-extra.js`, 1,150 exercises with more people, nouns, verbs,
questions and sentence patterns). The selection depends only on the topic and
round number, so reloading resumes the same exercise. Window sizes, passing
targets and saved histories are unchanged. The passing target is `ceil(count × 7 / 8)`:

| Exercises | Correct to pass |
| --- | --- |
| 20 | 18 |
| 24 | 21 |
| 32 | 28 |
| 40 | 35 |
| 48 | 42 |
| 80 | 70 |

Complete a full window before passing. After the last exercise, continuing returns
to exercise 1 without clearing the score: each new answer replaces the oldest.
A topic can pass partway through a later cycle. Passed status stays earned.

The recent outcomes, total attempts and passed status are saved for guests and
accounts. Leaving or reloading resumes at the next exercise. `grammarVersion: 3`
preserved recorded answers, attempts and earned passes when topics grew. Shorter
histories fill up naturally as new answers arrive; no outcomes are fabricated.
Unpassed topics require the full new window. Older 80-answer histories are trimmed
only for topics that still use a smaller window. XP and word
progress stay intact. Old percentage-only scores cannot reconstruct answer
histories, so those start fresh. Old tabs must reload before saving.

`grammarVersion: 4` adds reviews of passed topics (`grammarReviews`). A pass is permanent; a review
is a set of three exercises from the whole bank, first a week after passing, then after 21, 60 and
120 days while at least two of three are right (otherwise it returns in 3 days). Reviews keep their
own record of the latest 12 answers (“4 of 5 recent reviews right”) and never change the topic
score. Topics passed before this version get their first review spread over the next week.

A wrong typed grammar answer gets one more try with a hint that names the kind of slip (article,
umlaut, ending or form) without showing the answer. The first try is recorded as the assessment
answer, with its XP; the second try earns nothing and is logged separately.

Grammar reference checks: [Goethe-Institut grammar](https://www.goethe.de/ins/de/de/m/prf/grm.html),
[Goethe-Institut two-way prepositions](https://www.goethe.de/resources/files/pdf134/pdf-spickzettel-wechselprpositionen.pdf),
and [Lingolia possessives](https://deutsch.lingolia.com/en/grammar/pronouns/possessive-pronouns).
Exercises and explanations are written for this app.

## Authentication and deployment status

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
stale revisions and account changes; errors remain visible rather than silently
overwriting another device. Sessions are not stored in browser local storage.

Email currently serves as the login identifier; mailbox verification and
self-service password-reset emails are not implemented. Historical progress
from the former ChatGPT-hosted app is not automatically linked to new accounts.

Production runs at https://wortwerk.ftavlad.workers.dev/ on Cloudflare Workers
with D1. Workers Builds deploys GitHub's `main` branch after applying pending
migrations. The earlier missing authentication tables were resolved by running
the migrations; full account creation and saved progress still need production
verification. This repository now targets standalone Cloudflare deployment.

## Local development

Requirements: Node.js 22.13 or newer and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm exec wrangler d1 migrations apply DB --local --config wrangler.jsonc --persist-to .wrangler/state
pnpm dev
```

Development uses the same email/password flow with a local D1 database. HTTP session
cookies are permitted only on localhost/loopback; deployment requires HTTPS.

```sh
pnpm build
pnpm start
```

The first migration creates progress storage; the next adds accounts, sessions,
rate limits and progress revisions. Apply both in order. Do not re-run applied
migrations manually. Tooling state stays in ignored `.wrangler/` files.

## Tests

```sh
pnpm test
pnpm typecheck
pnpm lint
```

The authentication suite runs in Cloudflare's local Workers runtime with D1.
It exercises password policy, normalized emails, failed login, session cookies,
expiry/revocation, CSRF rejection, forged identity headers, account isolation,
stale progress revisions and persistent rate limits.

GitHub Actions runs lint, typecheck, tests, and a production build on pushes and
pull requests. You can also run **Build and tests** manually from the **Actions**
tab. The workflow uses Node.js 22 and the pnpm version in `package.json`, with
cached dependencies and a frozen lockfile. It needs no Cloudflare credentials.

## Deploy to your own Cloudflare account

1. Authenticate from your own terminal: `pnpm exec wrangler login`.
2. The owner's D1 database is already configured. For a separate installation,
   create one with `pnpm exec wrangler d1 create wortwerk`.
3. For a separate installation, put its database ID in `wrangler.jsonc`.
   Database IDs are configuration, not passwords. Never commit API tokens.
4. Run `pnpm deploy`. This builds, applies migrations, then deploys the Worker.
5. Open the HTTPS URL printed by Wrangler and create your account.

Deployment deliberately stops until a real database ID is configured. No
Cloudflare billing plan is enabled or upgraded by these scripts.

### Cloudflare GitHub integration (Workers Builds)

When Cloudflare is connected directly to this repository, its build service
handles deployment authentication. No GitHub Actions secrets are required.

Keep the existing database ID for this deployment and the binding name `DB`.
Database bindings are declared only in `wrangler.jsonc`: the Vite plugin
merges arrays, so repeating the binding in `vite.config.ts` creates duplicates.

Use these build settings:

- Build command: `pnpm build`
- Deploy command: `pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.jsonc && pnpm exec wrangler deploy`
- Root directory: the repository root
- Production branch: `main`

Migrations run before the Worker is deployed. The explicit root configuration
on the migration command makes its `drizzle` directory resolve correctly;
the deployment command uses the Vite-generated Worker configuration.
The build token also needs permission to modify D1 if the generated token does
not already include it.

Cloudflare's free CPU allowance is small (10 ms per request). Secure password
hashing is CPU-intensive, so free-tier login feasibility must be measured on
deployment; the local emulator does not enforce production CPU billing limits.
Do not reduce the hashing cost to fit the free plan. If it exceeds the allowance,
use an appropriate Workers plan or move authentication to another runtime.
See [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
and [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

### Diagnose signup failures

Workers Logs are enabled in the root `wrangler.jsonc`, including invocation logs
at 100% sampling. Commit and push this configuration to `main` and wait for a
successful Workers Builds deployment before retrying signup. Edit the root
configuration, not `dist/server/wrangler.json`, which the build regenerates.
Logging records new requests after deployment; it cannot recover earlier logs.

In Cloudflare, open **Workers & Pages → wortwerk → Observability → Logs**, retry
signup once, and inspect the `/api/auth/register` invocation:

- `exceededCpu` / “Worker exceeded CPU time limit”: password hashing may exceed
  the plan's CPU allowance. Check the invocation CPU time. A `limits.cpu_ms`
  setting cannot raise the free plan's allowance; keep the password hash cost
  intact and decide on a suitable Workers plan or another authentication runtime.
- `D1_ERROR` / `no such table`: check the deployment's migration step and ensure
  the `DB` binding points to the intended database. Use the migration command
  above to apply pending migrations; do not delete or recreate the database.
- `Wortwerk request failed`: inspect the accompanying server error message.
- HTTP 429: the signup/login rate limit was reached; wait 15 minutes.

Existing server error logs omit request bodies. Do not add passwords, session
cookies, or tokens to logs. See [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
and [CPU limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time).

## Source layout

- `public/app.js`: practice UI, exercise flow, spaced checks and client progress handling.
- `public/vocabulary.js`: shared vocabulary catalog with permanent word IDs and parts of speech.
- `public/levels.js`: XP rewards, rank thresholds and legacy XP conversion.
- `public/grammar.js`: the 1,548 first-round grammar exercises across 25 topics.
- `public/grammar-extra.js`: 1,150 further exercises mixed into later rounds.
- `public/grammar-config.js`: topic sizes and passing targets shared by client and server.
- `public/grammar-more.js`: local adverbs, separable/reflexive verbs, participles, countability and the imperative.
- `public/grammar-topics.js`: additional foundational topic exercises and explanations.
- `public/grammar-options.js`: distractor generation for plural and separable-verb answers.
- `public/grammar-theory.js`: the complete theory catalog.
- `public/grammar-translations.js`: English translations of grammar sentences.
- `public/grammar-progress.js`: rolling grammar scores, completion, migration and round selection.
- `public/topic-icons.js`: Lucide topic icons.
- `public/scenes.js`: conversation scenes, scene matching and the copied practice prompt.
- `public/practice.js`: short optional listening, sentence and reading lessons. Their IDs are valid
  items in the existing extra-practice (`x`) log entries. The progress shape is unchanged.
- `public/units.js`: practical units and the sentence comparison they use (shared with the server).
- `public/word-reviews.js`: FSRS scheduling of spaced checks and the upgrade from fixed steps.
- `public/ts-fsrs.js`: vendored ts-fsrs 5.4.2 (MIT), with provenance in its header.
- `public/answer-log.js`: the append-only answer log behind Progress.
- `public/styles.css`: interface styles.
- `app/page.tsx` and `app/sign-in/page.tsx`: app shell and account form.
- `app/api/auth/[action]/route.ts`: register, login, logout and current-user endpoints.
- `app/api/progress/route.ts`: authenticated progress endpoint.
- `lib/auth.ts`, `lib/auth-handlers.ts`, `lib/password.ts`: independent authentication.
- `lib/progress.ts`: validated, account-owned progress with revision checks.
- `db/` and `drizzle/`: database schema and migrations.
- `scripts/worker-env.mjs`: local Wrangler/Miniflare tooling paths.
- `scripts/deploy-cloudflare.mjs`: build, migration and deployment sequence.

Vocabulary IDs are permanent saved-progress keys. Add new entries with new IDs;
do not renumber or reuse existing IDs. The server validates progress against
this same catalog. Parts of speech describe the practised meaning, independently
of the topic (for example, `umsteigen` is a verb in Travel). Duplicate English
meanings are excluded from answer options; categories with fewer than four
distinct meanings fall back to typed recall.

## Next work

- Verify the complete production account/progress flow and monitor CPU usage.
- Add email verification and password-reset delivery if required.
- Expand and review the A1/A2 curriculum.

Larger planned changes are listed in [`docs/BACKLOG.md`](docs/BACKLOG.md).

No credentials, user progress data, installed dependencies or build output
are included in this repository. Third-party notices are retained with their
respective source files.
