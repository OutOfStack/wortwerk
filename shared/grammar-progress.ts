import { RULE_IDS, ruleTarget } from './grammar-config.ts';
export { RULE_IDS, ruleTarget } from './grammar-config.ts';
// Version 8 adds a final confirmation and a completed state to the existing review tuple.
export const GRAMMAR_VERSION = 8;
// The last interval is only needed after 2/3 on the first 120-day review.
export const GRAMMAR_REVIEW_DAYS = [7, 21, 60, 120, 120];
export const REVIEWS_COMPLETE = GRAMMAR_REVIEW_DAYS.length;
export const REVIEW_SET = 3;
export const REVIEW_RETRY_DAYS = 3;
export const REVIEW_RECENT = 12;

export type RuleProgress = { answers: boolean[]; attempts: number; passed: boolean };
export type GrammarReview = [due: number, step: number, recent: string];
type GrammarData = {
  grammarProgress: Record<string, RuleProgress>;
  grammarReviews: Record<string, GrammarReview>;
  lessonBest: Record<string, number>;
};
type GrammarHistory = Partial<GrammarData> & { grammarVersion?: number; ruleMastery?: Record<string, number> };
type CurrentGrammar = GrammarData & { grammarVersion: typeof GRAMMAR_VERSION };

export function grammarStatus(progress: RuleProgress | undefined, id: string) {
  const { size, target } = ruleTarget(id);
  const answers = progress?.answers || [];
  const correct = answers.filter(Boolean).length;
  const attempts = progress?.attempts || 0;
  return {
    size, target, correct, answered: answers.length, attempts,
    next: attempts % size,
    passed: Boolean(progress?.passed),
  };
}

// Deterministic so a reload mid-cycle resumes the same exercise.
function seededOrder(length: number, seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  const random = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = [...Array(length).keys()];
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

// Break template answer sequences in affected first rounds. Keep later-cycle
// seeds unchanged so their saved positions still point to the same exercise.
export function exerciseDeck<T>(rule: { id: string; qs: T[]; extra?: T[] }, cycle: number): T[] {
  if (!cycle && !['present', 'reflexive', 'local', 'countable'].includes(rule.id)) return rule.qs;
  const pool = cycle ? [...rule.qs, ...(rule.extra || [])] : rule.qs;
  return seededOrder(pool.length, `${rule.id}:${cycle}`).slice(0, rule.qs.length).map(index => pool[index]);
}

export function recordGrammarAnswer(progress: RuleProgress | undefined, correct: boolean, id: string): RuleProgress {
  const { size, target } = ruleTarget(id);
  const answers = [...(progress?.answers || []), correct].slice(-size);
  return {
    answers,
    attempts: (progress?.attempts || 0) + 1,
    // Passing is an achievement; optional later practice cannot revoke it.
    passed: Boolean(progress?.passed) || (answers.length === size && answers.filter(Boolean).length >= target),
  };
}

// A review record is [due day, step, recent review answers as a string of 1s and 0s, newest last].
export function firstReview(today: number): GrammarReview { return [today + GRAMMAR_REVIEW_DAYS[0], 0, '']; }

// One review answer joins the recent record; the schedule waits for the whole set.
export function recordReviewAnswer(entry: GrammarReview, correct: boolean): GrammarReview {
  const [due, step, recent] = entry;
  return [due, step, (recent + (correct ? '1' : '0')).slice(-REVIEW_RECENT)];
}

// The last step records the completion day instead of a due day. Keep the record
// so a reload can distinguish a finished topic from a legacy pass without reviews.
export function finishReviewSet(entry: GrammarReview, answers: readonly boolean[], today: number): GrammarReview {
  const [, step, recent] = entry;
  if (step === REVIEWS_COMPLETE || answers.length !== REVIEW_SET) return entry;
  const correct = answers.filter(Boolean).length;
  if (correct < 2) return [today + REVIEW_RETRY_DAYS, 0, recent];
  const next = step + 1;
  if (next === REVIEWS_COMPLETE || (next === REVIEWS_COMPLETE - 1 && correct === REVIEW_SET)) {
    return [today, REVIEWS_COMPLETE, recent];
  }
  return [today + GRAMMAR_REVIEW_DAYS[next], next, recent];
}

export function reviewStrength(entry: GrammarReview | undefined) {
  const recent = entry?.[2] || '';
  return { correct: [...recent].filter(mark => mark === '1').length, answered: recent.length };
}

export function upgradeGrammar<T extends GrammarHistory>(progress: T): Omit<T, keyof GrammarHistory> & CurrentGrammar {
  const grammarProgress = Object.fromEntries(Object.entries(progress.grammarProgress || {}).filter(([id]) => RULE_IDS.includes(id)).map(([id, entry]) => {
    const { size, target } = ruleTarget(id);
    const answers = entry.answers.slice(-size);
    return [id, { ...entry, answers, passed: entry.passed || (answers.length === size && answers.filter(Boolean).length >= target) }];
  }));
  // v7 steps 0–3 retain their due dates. Older logs cannot prove a successful 120-day set.
  const grammarReviews = Object.fromEntries(Object.entries(progress.grammarReviews || {}).filter(([id]) => grammarProgress[id]?.passed));
  // Old lesson logs have no round boundaries, so only new full rounds set a best score.
  const upgraded = { ...progress, grammarVersion: GRAMMAR_VERSION, grammarProgress, grammarReviews, lessonBest: progress.lessonBest ?? {} } as const;
  // The old weighted percentage has no individual answer history to migrate.
  delete upgraded.ruleMastery;
  return upgraded;
}
