# Backlog

**The first 1B batch and 1C selection are ready for personal use.** Three independent AI reviewers checked the German and audio. Get a human review before wider publication. Measure recall on fresh items after a week before expanding the banks. Account work can proceed independently.

## Practice and content

- **[G4. German-language review](practice-roadmap.md#g4-check-the-full-bank).** Have a German speaker check the revised article and comparative prompts, the Perfekt exceptions and the sentence rewrite hints for alternative valid answers.
- **[Phase 1B.1. Before wider publication](practice-roadmap.md#phase-1b-content-expansion).** Have a German speaker check the new scripts, recordings, levels, prompts and alternative answers alongside G4.
- **[Phase 1C. Evaluate selection](practice-roadmap.md#phase-1c-exercise-selection).** Check the adaptive thresholds and how often fresh items return. The [reading audit](practice.md#reading-coverage) now reports 7/20 texts at 95% familiarity with all 1,624 cards learned. With visible vocabulary help, 20/20 reach 95% supported coverage. Check the new cards, sense mappings and glosses with learners, particularly short A2 and Culture texts. Keep reviewing actual comprehension independently of these estimates.
- **[Phase 1B.2. Second content batch](practice-roadmap.md#1b2-second-content-batch).** After the one-week recall check, add 50 listening questions, 150 sentence exercises and 20 readings to reach **100 listening questions, 250 sentence exercises and 40 readings** in total.
- **[Phase 2. Evaluate recall](practice-roadmap.md#phase-2-recognise-and-recall).** Test the second illustrations and alternate café speakers with learners. Have a German speaker check the five sound contrasts. Use the results to refine ambiguous images and decide which additional vocabulary and sentences to record.
- **[Phase 3. Everyday missions](practice-roadmap.md#phase-3-complete-a-mission).** Build on the six practical units with scene descriptions, a café tray, shopping lists and directions. Start with one café mission and vary the order on a return visit.
- **[Phase 4. Explore and revisit](practice-roadmap.md#phase-4-explore-and-revisit).** Try a city map, cultural postcards, weekly mixed practice and achievements backed by actual history.
- **Vocabulary levels.** The Goethe word-list alignment pass is complete. Review borderline A2 entries such as *der Lebenslauf* and *obwohl*. Preserve permanent word IDs if levels change.

## Accounts and platform

- **Google rollout.** [Set the web client ID](cloudflare.md#google-sign-in) and check the real account chooser, cancellation, linking and sign-out on the authorised origins before release. Local regression tests use signed test credentials.
- **Email verification and password reset.** Define recovery for password accounts and how it interacts with linked sign-in methods.
- **Account data export.** Include saved progress and explain how to handle unsynced drafts.

## Speaking and conversation

- **Extend the conversation brief.** Vocabulary and unit summaries already offer a scene prompt to copy or share. Consider a Today entry point and a brief built from due words, weak grammar topics and recent mistakes. Keep external chat outside scoring. A read-only WebMCP tool could expose the same brief. See [conversation practice](conversation-practice.md).
- **Speaking practice.** Try browser recognition on familiar vocabulary with an off switch and a clear notice if the browser may send audio to its provider. Keep pronunciation and grammar assessment out of this experiment.
- **In-app conversation.** First check whether leaving the app prevents learners from using the brief. If it does, trial a branching café conversation. For model-backed role-play or writing correction, plan a per-account usage cap, reporting and review of flagged replies. Keep word and grammar progress independent. A remote MCP connection with learner-authorised progress access would need a separate OAuth and permissions design.

## Habits and measurement

- **Longer-term history.** The [answer log](progress.md#progress-and-the-answer-log) already supports delayed recall and weekly comparisons. Decide whether cross-account retention measures such as day 1, 7 and 30 returns justify a server-side `activity_days` table keyed by learner-local day. Consider a separate, deduplicated `review_events` table only if replay beyond the snapshot’s 60-day or 3,000-answer limit becomes necessary.
- **Streak flexibility.** One missed day per week is already forgiven. Explore one-time repair after a lost streak and an optional weekend or rest mode.
- **Optional reminders.** Consider PWA push or a native shell for at most one reminder a day at the learner’s chosen time.

## Already available

| Area | Verified behaviour |
| --- | --- |
| [First load](../app/page.tsx) | A single loading message appears until the account and progress are ready. The streak and navigation stay hidden during startup. |
| [Account deletion](cloudflare.md#account-deletion) | Confirm with a password or a fresh Google-only sign-in. Deletion removes the account, all sessions, saved progress and this browser’s account drafts while keeping guest progress. Disconnecting or deleting a linked account requests Google consent revocation. |
| [Privacy policy](../app/privacy/page.tsx) and [terms of service](../app/terms/page.tsx) | Public pages at `/privacy` and `/terms` are linked from the homepage, sign-in and Help & settings. |
| [Google sign-in](cloudflare.md#google-sign-in) | Optional Google sign-in and password sign-in share one account. A matching email prompts for the existing password before linking. Google-only learners can add a password before disconnecting Google. |
| [Shared TypeScript](../shared/browser.ts) | The browser, Worker and tests share typed progress and scoring code. Browser storage and rendering remain in `public/app.js`. |
| [Draft recovery](progress.md#offline-progress-and-sync-conflicts) | A v5 save with a lost response is recognised after the v6 upgrade only when the original snapshot and next revision match. |
| [Learning history](../shared/answer-log.ts) | The saved progress snapshot includes an answer log with unique entry IDs and deduplication. |
| [Today’s practice](practice.md#todays-practice) | One main action and at most one suggested challenge. More practice holds optional activities. Round details keeps mistakes and word steps accessible. Correct words wait until at least tomorrow. Resuming a guided round checks the latest word and grammar schedules. |
| [Word checks](../shared/word-reviews.ts) | After four or more successful checks, words reaching a one-year interval become optional practice. |
| [Vocabulary additions](practice.md#adding-vocabulary) | CI checks new noun forms, article prompts, retry hints, compound heads and spelling exceptions across the catalogue. |
| [Grammar reviews](../shared/grammar-progress.ts) | Only passed topics enter three-question checks. A perfect 120-day set or a successful confirmation ends automatic checks. Manual practice stays available. |
| [Article feedback](practice.md#recognise-and-recall) | Grammar, vocabulary, picture practice and personal challenges share noun-specific clues. When no clue applies, learners see the correction alone. |
| [Typed practice](../public/app.js) | Grammar accepts ae/oe/ue for umlauts and rejects plain vowels. A second try leaves the first score intact, even when no hint applies. |
| [Word order](../public/app.js) | The heading identifies a sentence, question or command. Questions and commands show `?` or `!` from the start, then attach it to the last word. Statements stay unpunctuated on the board. |
| [Practical units](../public/units.js) and [conversation prompts](../public/scenes.js) | Units show best scores until a perfect round moves them to **Show completed** for replay. Matching scenes offer a prompt after a round. |
| [Phase 1A](practice-roadmap.md#phase-1a-exercise-mechanics) | Six prerecorded café questions, nine sentence exercises and four readings are available alongside device-voice dictation. Today shows best scores and marks perfect rounds complete. |
| [Phase 1B.1](practice-roadmap.md#phase-1b-content-expansion) | 50 local recordings, 100 sentence exercises and 20 readings including the pilot. The 16 reply tasks use the spoken question to distinguish plausible options. Each cultural reading links to a checked source. |
| [Phase 1C](practice-roadmap.md#phase-1c-exercise-selection) | Short practice offers adaptive or explicit levels, topic filters, recent misses and resumable selections. Selection and first-attempt counts use up to 60 days of history. Reading before answering counts as reading. Reviewing the transcript afterwards preserves the listening result. |
| [Phase 2](practice.md#recognise-and-recall) | 250 nouns with [500 reviewed illustrations](picture-review.tsv) named by vocabulary ID, five sound pairs, alternate café voices, 16 riddles with all three clues visible up front and 16 compounds. Illustrations prompt word steps 2 and 4. Optional picture rounds cover eight distinct nouns. All vocabulary uses a German device voice. Four personal challenges depend on recent answers. Offline setup caches the app first and resumes missing media on subsequent visits. |
| [G1](practice-roadmap.md#g1-correct-the-guidance) and [G2](practice-roadmap.md#g2-explain-the-decision) | First pass through all 25 grammar topics. Updated rules and examples accompany a **How to choose** guide on each card. |
| [G3](practice-roadmap.md#g3-improve-retry-hints) and [G4 checks](practice-roadmap.md#g4-check-the-full-bank) | Grammar feedback distinguishes helpers from participles, shows modal forms for the intended meaning and explains plural vowel and ending changes. Retry hints cover typed grammar where applicable and 29 sentence rewrites. Regression tests check for answer leaks, mismatched instructions and scoring changes. |
