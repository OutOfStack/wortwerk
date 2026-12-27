import { z } from 'zod';
import { failure, getUser, guardMutation, HttpError, json, readJson } from './auth';
import { WORDS, VOCABULARY_VERSION } from '../public/vocabulary';
import { upgradeProgress, XP_VERSION } from '../shared/levels';
import { progressDigest } from '../shared/sync';
import { GRAMMAR_VERSION, ruleTarget, REVIEWS_COMPLETE, REVIEW_RECENT } from '../shared/grammar-progress';
import { isRuleId, PREVIOUS_RULE_SIZES } from '../shared/grammar-config';
import { LOG_ID, LOG_KINDS, LOG_LIMIT } from '../shared/answer-log';
import { MAX_INTERVAL_DAYS } from '../shared/word-reviews';
import { UNIT_IDS, UNIT_SIZES } from '../public/units';
import { LESSONS } from '../public/practice';
import { EXERCISES } from '../shared/practice';
import { grammarQuestion, recallLabel } from '../shared/recall';

const score = z.number().int().min(0).max(100);
const counter = z.number().int().min(0).max(1_000_000_000);
const wordIds = new Set(WORDS.map(word => String(word.id)));
const wordId = z.string().refine(id => wordIds.has(id));
const ruleId = z.string().refine((key): boolean => isRuleId(key));
const ruleProgress = z.object({
  // Accept old 80-answer histories on read; upgradeProgress trims them by topic.
  answers: z.array(z.boolean()).max(80),
  attempts: counter,
  passed: z.boolean(),
}).strict().refine(data => data.answers.length <= data.attempts);
const grammarProgress = z.record(ruleId, ruleProgress);
const currentGrammarProgress = grammarProgress.superRefine((entries, context) => {
  for (const [id, entry] of Object.entries(entries)) {
    if (!isRuleId(id)) continue; // The key schema reports unknown IDs.
    const { size, target } = ruleTarget(id);
    const correct = entry.answers.filter(Boolean).length;
    // Expanded topics may still carry a shorter history or a pass earned before
    // expansion. New answers fill that history naturally; never invent outcomes.
    const previousSize = PREVIOUS_RULE_SIZES[id];
    if (entry.answers.length < Math.min(entry.attempts, previousSize)
      || entry.answers.length > Math.min(entry.attempts, size)
      || (entry.passed && entry.attempts < previousSize)
      || (!entry.passed && entry.answers.length === size && correct >= target)) {
      context.addIssue({ code: 'custom', path: [id], message: 'Invalid grammar window or completion state.' });
    }
  }
});
const consistent = (data: { correct: number; answered: number }) => data.correct <= data.answered;
// FSRS card per learned word: [due day, stability, difficulty, last review day, reviews, lapses].
const wordCard = z.tuple([counter, z.number().positive().max(36_500), z.number().min(1).max(10), counter, counter, counter])
  .refine(([due, , , last, reps, lapses]) => reps > lapses && last <= due && due - last <= MAX_INTERVAL_DAYS);
// Review of a passed grammar topic: [due day, step, recent answers as 1s and 0s].
const grammarReview = z.tuple([counter, z.number().int().min(0).max(REVIEWS_COMPLETE), z.string().regex(new RegExp(`^[01]{0,${REVIEW_RECENT}}$`))]);
// One answer: [id, minute, kind, item, correct, detail]; see shared/answer-log.ts.
const logEntry = z.tuple([z.string().regex(LOG_ID), counter, z.enum(LOG_KINDS),
  z.union([z.number().int().min(0).max(1_000_000), z.string().min(1).max(40)]), z.union([z.literal(0), z.literal(1)]), z.number().int().min(0).max(100_000)])
  .refine(([, , kind, item, , detail]) => {
    if (kind === 'w' || kind === 'c') return typeof item === 'number' && wordIds.has(String(item)) && (kind === 'c' || detail <= 6);
    if (detail !== 0) return (kind === 'g' || kind === 'r' || kind === 's') && typeof item === 'string' && !!grammarQuestion(item, detail);
    if (kind === 'd') return item === 0;
    if (typeof item !== 'string') return false;
    if (kind === 'u') return UNIT_IDS.includes(item);
    if (kind === 'x') return EXERCISES.has(item) || !!recallLabel(item) || ['match', 'order', 'retry', 'cafe-reading'].includes(item) || Object.hasOwn(LESSONS, item);
    return isRuleId(item);
  });
const answerLog = z.array(logEntry).max(LOG_LIMIT).refine(entries => new Set(entries.map(entry => entry[0])).size === entries.length);
// Optional practice scores: [correct, answered, completed rounds] for units and dictation.
const practiceKey = z.string().refine(key => key === 'dictation' || (key.startsWith('unit:') && UNIT_IDS.includes(key.slice(5))));
const practiceScore = z.tuple([counter, counter, counter]).refine(([correct, answered]) => correct <= answered);
const lessonBest = z.record(z.string(), counter).refine(scores => Object.entries(scores).every(([id, score]) =>
  Object.hasOwn(LESSONS, id) ? score <= LESSONS[id as keyof typeof LESSONS].items.length : score <= (UNIT_SIZES.get(id) ?? -1)));
// Answers per local calendar day (YYYY-MM-DD); the client keeps the latest 60 days.
const activityLog = z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), counter)
  .refine(log => Object.keys(log).length <= 60);
// xpVersion is a protocol marker rather than learner data, so it is checked separately.
const progressFields = z.object({
  xp: counter, xpVersion: z.literal(XP_VERSION).optional(), answered: counter, correct: counter,
  wordMastery: z.record(wordId, score),
  wordCorrectCounts: z.record(wordId, z.number().int().min(0).max(8)).default({}),
  // Spaced checks per learned word: [due day as whole days since 1970, review step].
  // Version 2 only: upgradeProgress turns these into wordCards.
  wordReviews: z.record(wordId, z.tuple([counter, z.number().int().min(0).max(3)])).optional(),
  wordCards: z.record(wordId, wordCard).optional(),
  answerLog: answerLog.optional(),
  practice: z.record(practiceKey, practiceScore).optional(),
  lessonBest: lessonBest.optional(),
  grammarReviews: z.record(ruleId, grammarReview).optional(),
  vocabularyVersion: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(VOCABULARY_VERSION)]).optional(),
  knownWordIds: z.array(wordId).max(WORDS.length).refine(ids => new Set(ids).size === ids.length).optional(),
  ruleMastery: z.record(ruleId, score).optional(),
  grammarVersion: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7), z.literal(GRAMMAR_VERSION)]).optional(),
  grammarProgress: grammarProgress.optional(),
  streak: counter, sound: z.boolean(), activity: z.array(counter).length(7),
  activityLog: activityLog.optional(),
  // The last missed day forgiven for the streak (YYYY-MM-DD).
  streakFreezeDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).strict();
// Old stored progress is upgraded on read and persisted with its next save.
const storedProgressSchema = progressFields.refine(consistent);
const payloadSchema = z.object({ userId: z.string().uuid(), revision: counter,
  progress: progressFields.omit({ ruleMastery: true, wordReviews: true }).extend({
    grammarVersion: z.literal(GRAMMAR_VERSION), grammarProgress: currentGrammarProgress,
    vocabularyVersion: z.literal(VOCABULARY_VERSION),
  }).refine(consistent).refine(data => Object.keys(data.grammarReviews ?? {}).every(id => data.grammarProgress[id]?.passed)),
}).strict();

export type StoredProgress = z.output<typeof progressFields>;
export type SavedProgress = z.output<typeof payloadSchema>['progress'];

export async function progressGet(db: D1Database, request: Request) {
  try {
    const user = await getUser(db, request);
    if (!user) throw new HttpError(401, 'Please sign in to load your progress.');
    const row = await db.prepare('SELECT payload, revision FROM learner_progress WHERE user_id = ?')
      .bind(user.id).first<{ payload: string; revision: number }>();
    const stored = row ? storedProgressSchema.parse(JSON.parse(row.payload)) : null;
    // Older drafts may still be waiting for acknowledgement of their pre-upgrade snapshot.
    const storedHash = stored && (stored.grammarVersion !== GRAMMAR_VERSION || stored.vocabularyVersion !== VOCABULARY_VERSION)
      ? progressDigest(stored) : undefined;
    return json({ userId: user.id, progress: stored ? upgradeProgress(stored) : null, revision: row?.revision || 0, storedHash });
  } catch (error) { return failure(error); }
}

export async function progressPost(db: D1Database, request: Request) {
  try {
    guardMutation(request);
    const user = await getUser(db, request);
    if (!user) throw new HttpError(401, 'Please sign in to save your progress.');
    // FSRS cards for every word plus a full answer log fit well inside this.
    const body = await readJson(request, 524_288);
    const sent = (body as { progress?: { xpVersion?: unknown; grammarVersion?: unknown; vocabularyVersion?: unknown } } | null)?.progress;
    if (sent && typeof sent === 'object' && sent.xpVersion !== XP_VERSION) {
      throw new HttpError(409, 'The XP system has changed. Reload this page before saving progress.');
    }
    if (sent && typeof sent === 'object' && sent.grammarVersion !== GRAMMAR_VERSION) {
      throw new HttpError(409, 'Grammar practice has changed. Reload this page before saving progress.');
    }
    if (sent && typeof sent === 'object' && sent.vocabularyVersion !== VOCABULARY_VERSION) {
      throw new HttpError(409, 'Vocabulary practice has changed. Reload this page before saving progress.');
    }
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) throw new HttpError(400, 'Invalid progress data.');
    const { userId, revision, progress } = parsed.data;
    if (userId !== user.id) throw new HttpError(409, 'The signed-in account changed. Reload before continuing.');
    const payload = JSON.stringify(progress);
    const result = revision === 0
      // An in-flight first save must not recreate progress after account deletion.
      ? await db.prepare(`INSERT INTO learner_progress (user_id, payload, updated_at, revision)
          SELECT id, ?, ?, 1 FROM auth_users WHERE id = ?
          ON CONFLICT(user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at, revision = 1
          WHERE learner_progress.revision = 0`).bind(payload, Date.now(), user.id).run()
      : await db.prepare(`UPDATE learner_progress SET payload = ?, updated_at = ?, revision = revision + 1
          WHERE user_id = ? AND revision = ?`).bind(payload, Date.now(), user.id, revision).run();
    if (!result.meta.changes) throw new HttpError(409, 'Progress changed in another tab or device. Reload to use the latest saved progress.');
    return json({ saved: true, revision: revision + 1 });
  } catch (error) { return failure(error); }
}
