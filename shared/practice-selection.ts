import { BANKS, EXERCISES, type Bank, type PracticeEntry } from './practice.ts';
import { LOG_DAYS, entriesBetween, type LogEntry } from './answer-log.ts';
import { recallLabel } from './recall.ts';
import { familiarity, knownKeys, readingCoverage } from './reading.ts';
export { familiarity, readingCoverage } from './reading.ts';

export function practicePool(bank: Bank, level?: string, topic?: string) {
  return BANKS[bank].filter(item => (!level || level === item.level) && (!topic || topic === item.topic));
}

// A returning learner's saved log may not have been trimmed since their last answer.
function practiceEntries(log: readonly LogEntry[] | undefined, now = Date.now()) {
  return entriesBetween(log, now - LOG_DAYS * 86400000, now + 60000, ['x']);
}

// Only first attempts have an exercise ID. Pre-v6 lesson scores can't identify a miss.
export function practiceResults(log?: readonly LogEntry[]) {
  const counts = new Map<string, { correct: number; answered: number }>();
  for (const [,,, id, ok] of practiceEntries(log)) {
    if (typeof id !== 'string') continue;
    const type = EXERCISES.get(id)?.type ?? recallLabel(id);
    if (!type) continue;
    const score = counts.get(type) || { correct: 0, answered: 0 };
    score.correct += ok;
    score.answered++;
    counts.set(type, score);
  }
  return counts;
}

// The caller shuffles the pool first, so ties vary. A passage is one indivisible pick.
export function practiceChoices(pool: readonly PracticeEntry[], bank: Bank, log: readonly LogEntry[] = [],
  learned: ReadonlySet<number> = new Set(), now = Date.now()) {
  const reading = bank === 'reading', size = reading ? 1 : 6;
  const last = new Map<string, { index: number; missed: boolean }>();
  const answers: number[] = [];
  const cutoff = Math.floor(now / 60000) - 14 * 1440;
  let index = 0;
  for (const [, minute,, id, ok] of practiceEntries(log, now)) {
    if (typeof id !== 'string') continue;
    const exercise = EXERCISES.get(id);
    if (!exercise) continue;
    const key = exercise.item.id;
    const previousMiss = last.get(key)?.missed ?? false;
    // Reading the transcript uses up a fresh prompt without grading listening.
    if (bank === 'cafe' && exercise.bank === 'transcript') {
      last.set(key, { index: ++index, missed: previousMiss });
    } else if (exercise.bank === bank) {
      answers.push(ok);
      last.set(key, { index: ++index, missed: !ok && minute >= cutoff && !previousMiss });
    }
  }
  const recent = answers.slice(-20);
  const accuracy = recent.length >= 5 ? recent.reduce((sum, ok) => sum + ok, 0) / recent.length : 0;
  const known = reading ? new Set<string>() : knownKeys(learned);
  const ranked = pool.map(entry => {
    const items = 'items' in entry ? entry.items : [entry];
    const attempts = items.map(item => last.get(item.id)).filter(a => a !== undefined);
    const seen = Math.max(-1, ...attempts.map(a => a.index));
    const missed = attempts.some(a => a.missed);
    const scores = 'text' in entry ? readingCoverage(entry, learned) : null;
    const coverage = scores?.familiarity ?? ('de' in entry && known.size ? familiarity(entry.de, known) : 0);
    return { entry, seen, missed, coverage, supported: scores?.supportedCoverage ?? coverage };
  });
  // Rotate recent misses oldest first so using a transcript gives other misses a turn.
  ranked.sort((a, b) => a.seen - b.seen || b.coverage - a.coverage || b.supported - a.supported);
  const misses = ranked.filter(r => r.missed && (!reading || r.seen < index));
  const picks = misses.slice(0, reading ? 1 : 2);
  const choices = picks.map(({ entry }) => ({ entry, reason: 'review-miss' }));
  const rest = ranked.filter(r => !picks.includes(r));
  // Prefer a fresh example over repeating an easier one. Explicit A2 pools always work.
  const harder = reading ? Number(accuracy >= 0.8) : accuracy >= 0.8 ? 3 : accuracy >= 0.6 ? 1 : 0;
  while (picks.length < size && rest.length) {
    const fresh = rest[0].seen === -1;
    let candidates = fresh ? rest.filter(r => r.seen === -1) : rest.slice(0, 1);
    let reason = fresh ? 'fresh' : 'oldest';
    if (reading && fresh) {
      const target = candidates[0].coverage >= 0.98 ? 0.98 : candidates[0].coverage >= 0.95 ? 0.95 : 0;
      reason = target === 0.98 ? 'fresh-at-98' : target === 0.95 ? 'fresh-at-95' : 'fallback';
      candidates = candidates.filter(r => r.coverage >= target);
      // Within a qualifying band prefer fewer unsupported words. Below 95%
      // retain the familiarity order, using help only to break ties.
      if (target) candidates.sort((a, b) => b.supported - a.supported);
    }
    const level = picks.filter(r => r.entry.level === 'A2').length < harder ? 'A2' : 'A1';
    const pick = candidates.find(r => r.entry.level === level) || candidates[0];
    picks.push(pick);
    choices.push({ entry: pick.entry, reason });
    rest.splice(rest.indexOf(pick), 1);
  }
  return choices;
}

export function selectPractice(...args: Parameters<typeof practiceChoices>) {
  return practiceChoices(...args).map(choice => choice.entry);
}
