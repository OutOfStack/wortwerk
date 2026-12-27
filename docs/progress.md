# Saved progress

[Wortwerk](../README.md) · [Practice and scoring](practice.md) · [Accounts and deployment](cloudflare.md)

Guest progress stays in the browser. Account progress syncs to Cloudflare D1 under the
authenticated user’s ID. Signing in leaves guest history separate. [Server validation](../lib/progress.ts)
rejects stale revisions and account changes. A full snapshot can be up to 512 KiB.

## Progress and the answer log

Progress shows words in progress, retained words and delayed checks
(answered at least 7 days after the word's last review) right first time over the last 30 days. Under
**Needs attention** it lists words missed in the last 14 days with a weak-word round, grammar topics
behind their pass rate, and passed topics whose reviews are slipping. **This week** counts words
learned, spaced checks, delayed recall and grammar topics compared with the week before.

The [answer log](../shared/answer-log.ts) records each graded answer as
`[id, minute, kind, item, correct, detail]`. It retains up to 3,000 entries for 60 days.
Random entry IDs prevent double counting when saves are retried or logs are merged.
The log begins with recorded answers. Older activity cannot be reconstructed.

## Offline progress and sync conflicts

Signed-in practice can continue offline after an online visit. Pictures and audio download in the background once the app is cached. Later visits retry missing files. Unsent progress
stays on this browser and syncs when the saved account revision still matches
the one the practice started from. If a different tab or device has already
saved progress, Wortwerk keeps the account version unchanged and shows the
unsent local version in the conflicting tab, even after a reload.

Each draft remembers a digest of the submitted snapshot. If the connection drops, finding
exactly that progress one revision later counts as its own save. When the Worker
loads an older snapshot, it returns the original digest alongside the upgraded progress
so a lost response during an upgrade doesn't trigger a false conflict. Each open tab
holds a Web Lock on its draft, so a newly opened tab only takes over drafts
that closed tabs left behind.

- **Download local copy** exports the unsent snapshot as JSON.
- **Use account progress** loads the newest saved copy. After confirmation and a successful load,
  Wortwerk removes this account’s unsent snapshots from this browser.
- **Keep this device's progress** replaces the account snapshot with the local one after
  confirmation. Only the answer logs from the two copies of that account are merged.

## Streaks and activity

`activityLog` stores answers per local calendar day (`YYYY-MM-DD`) for the latest
60 days. The first answer of a day extends the streak if the previous day had
practice. One missed day per week is forgiven. If only the previous day was
missed and no day was forgiven in the preceding seven days, the streak continues
and `streakFreezeDay` records the forgiven day. Otherwise it restarts, and the
streak shows as 0 once a missed day can no longer be forgiven. Older progress without a log starts a fresh streak. The legacy
weekday `activity` array is still written for compatibility but no longer drives
the chart. Marking a word known is not counted as activity.

## Progress upgrades

[upgradeProgress](../shared/levels.ts) upgrades progress when read. Guests save locally.
Accounts persist the upgrade on their next save. Tabs with older progress versions must reload
before saving. Keep IDs stable for words, grammar topics, units and [short lessons](../public/practice.js).

### XP

`xpVersion: 2` divides legacy XP by ten and rounds down once. Word counts, mastery and answer
history are preserved. Changing rewards within v2 leaves stored totals intact.

### Vocabulary

- v1 added `knownWordIds`. Counts from the earlier eight-answer ladder are capped at six.
- v2 introduced fixed-step checks in `wordReviews`.
- v3 added FSRS cards (`wordCards`), `answerLog` and `practice`. Unit and dictation scores use
  `[correct, answered, completed rounds]`.
- v4 keeps each unit’s highest full-round score under `lessonBest["unit:<id>"]`, separate from
  short lessons. Old totals survive. A single round gives its exact score. Fewer mistakes than
  rounds proves that at least one was perfect. Otherwise mixed scores with an unknown best keep
  their aggregate until another full round is recorded. Older tabs must reload to save.

Each card is saved as `[due day, stability, difficulty, last review day, reviews, lapses]`. Version 2
checks (`[due day, step]`) become cards with the same due day, so checks due today stay due. Their
stability is the interval that step was waiting out (3, 7, 21 or 60 days), so a word past its
21-day check stays retained. No review events are invented. The answer log starts empty.

ts-fsrs 5.4.2 is vendored as `public/ts-fsrs.js` (MIT licence, one dependency-free module). Its
header records the npm tarball and integrity hash, and `tests/word-reviews.test.mjs` checks the file
against a SHA-256 hash, so updates are deliberate.

### Grammar and short lessons

`grammarVersion: 3` preserved answers, attempts and passes when topics grew. Longer histories
were trimmed to the topic window. Unpassed topics need a full window of answers. Older percentage-only
scores start with empty histories. XP and word progress carry over.

`grammarVersion: 4` added `grammarReviews` for passed topics. Previously passed topics get their
first review spread over the following week. [Review results](practice.md#grammar-completion)
stay separate from assessment scores.

`grammarVersion: 5` adds `lessonBest`, the highest number of correct answers in a full round for each
short lesson. A resumed round counts. Mistake retries and unfinished rounds leave the best score alone.
Older saves start with an empty record because the answer log cannot distinguish separate rounds.
Existing scores, reviews and XP carry over. Older tabs must reload to save.

`grammarVersion: 6` records each first attempt in short practice as an `x` entry with a permanent
[exercise ID](../shared/practice.ts). The bank maps IDs to exercise types. A listening transcript
uses `read:<exercise ID>`. Corrections and explicit mistake rounds use `retry` and stay out of
first-attempt counts. Old lesson IDs and `cafe-reading` remain in history without invented item results.
The existing guest and account snapshots carry these records. No database migration is needed.
Fixed lessons, complete readings and full units update `lessonBest`. The device keeps the selected IDs,
order and filters in its account-specific resume slot for three days.

`grammarVersion: 7` adds [recall and challenge IDs](../shared/recall.ts) to the existing `x` entries.
The `detail` field of grammar answers (`g`, `r`, `s`) identifies the exact question within a topic.
The first bank starts at 1 and the extra bank at 1001. These are permanent positions in the source
banks, independent of shuffled deck order. Append new questions without moving existing entries.
Zero stays valid for older topic-only records. Challenges skip those records and never reconstruct
past questions. Older saves upgrade on read without resetting XP, word cards or grammar scores.
No D1 migration is needed. Older tabs must reload before saving.

`grammarVersion: 8` retains each v7 review date, step and recent history. Steps 0 through 3 still
schedule the 7-, 21-, 60- and 120-day checks. Step 4 schedules a second 120-day check after 2/3.
Step 5 records completion, with the completion day in place of a due day. Keeping that record prevents
a completed topic from being scheduled again as a legacy pass. Existing histories cannot prove which
past checks were at 120 days, so the new stopping rule applies at the next eligible check.
No D1 schema migration is required. Older tabs must reload before saving.
