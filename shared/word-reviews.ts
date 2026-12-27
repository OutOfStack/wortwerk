// Spaced checks for learned words, scheduled by FSRS (the vendored ts-fsrs in ts-fsrs.js) with its
// default weights and a desired retention of 90%. A check is graded only on its typed answer, so the
// rating is binary: right is Good and wrong is Again. Hard and Easy are never used.
// Days are whole local calendar days (see dayNumber in app.js); FSRS sees each one as noon UTC of that
// day, so intervals come out in whole days and no clock or network is needed offline.
import { fsrs, generatorParameters, createEmptyCard, Rating, State } from '../public/ts-fsrs.js';

export type WordCard = [due: number, stability: number, difficulty: number, last: number, reviews: number, lapses: number];
type LegacyReview = [due: number, step: number];
type WordHistory = {
  wordReviews?: Record<string, LegacyReview>;
  wordCards?: Record<string, WordCard>;
};
type ScheduledCard = {
  scheduled_days: number;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
};

export const DESIRED_RETENTION = 0.9;
// At the one-year interval, reliable words can leave scheduled practice.
export const MAX_INTERVAL_DAYS = 365;
// A word counts as retained once FSRS expects it to last a month at 90% recall. Under the old fixed
// schedule a word became "known" after passing its 21-day check, which maps to a stability of 60 days;
// one failed check drops stability below this line again, as a miss used to reset the old schedule.
export const RETAINED_STABILITY = 30;
// The fixed schedule used before FSRS: checks 3, 7 and 21 days apart, then every 60 days.
export const LEGACY_REVIEW_DAYS = [3, 7, 21, 60];

const scheduler = fsrs(generatorParameters({
  request_retention: DESIRED_RETENTION, maximum_interval: MAX_INTERVAL_DAYS, enable_short_term: false, enable_fuzz: false,
}));
const DAY = 86_400_000;
const asDate = (day: number) => new Date(day * DAY + DAY / 2);
const rounded = (value: number) => Math.round(value * 100) / 100;

// A saved card is [due day, stability in days, difficulty 1–10, last review day, reviews, lapses].
// ts-fsrs keeps Good one day beyond Hard, which can step past maximum_interval, so the cap is applied here.
function save(card: ScheduledCard, today: number): WordCard {
  return [today + Math.min(card.scheduled_days, MAX_INTERVAL_DAYS), Math.max(0.01, rounded(card.stability)), rounded(card.difficulty), today, card.reps, card.lapses];
}
function restore([due, stability, difficulty, last, reps, lapses]: WordCard) {
  return { due: asDate(due), stability, difficulty, elapsed_days: 0, scheduled_days: due - last, learning_steps: 0, reps, lapses, state: State.Review, last_review: asDate(last) };
}

// The sixth correct answer that completes the learning ladder is the word's first successful recall.
export function firstCheck(today: number) {
  return save(scheduler.next(createEmptyCard(asDate(today)), asDate(today), Rating.Good).card, today);
}

// A due check: the answer moves the card. Reviews before the due day never reach this.
export function reviewWord(saved: WordCard, today: number, recalled: boolean) {
  const day = Math.max(today, saved[3]);
  return save(scheduler.next(restore(saved), asDate(day), recalled ? Rating.Good : Rating.Again).card, day);
}

export const INITIAL_DIFFICULTY = firstCheck(0)[2];
// FSRS counts the last learning step as the first success. Require four more successful checks.
export const isGraduated = (saved: WordCard | undefined) =>
  !!saved && saved[0] - saved[3] >= MAX_INTERVAL_DAYS && saved[4] - saved[5] >= 5;
export const isDue = (saved: WordCard | undefined, today: number) => !!saved && !isGraduated(saved) && saved[0] <= today;
export const isRetained = (saved: WordCard | undefined) => !!saved && saved[1] >= RETAINED_STABILITY;

// Old checks were [due day, step]. The due day is kept exactly. Stability is the interval the step was
// waiting out, because FSRS defines stability as the interval at which recall falls to 90%. The last
// review day is estimated from that interval. No review events are invented for the answer log.
export function cardFromLegacy([due, step]: LegacyReview): WordCard {
  const interval = LEGACY_REVIEW_DAYS[Math.min(step, LEGACY_REVIEW_DAYS.length - 1)];
  return [due, interval, INITIAL_DIFFICULTY, Math.max(0, due - interval), step + 1, 0];
}

// Moves the old wordReviews into wordCards once. A card that already exists wins.
export function upgradeWordReviews<T extends WordHistory>(progress: T) {
  const { wordReviews, ...rest } = progress;
  const wordCards = { ...(progress.wordCards || {}) };
  for (const [id, entry] of Object.entries(wordReviews || {})) wordCards[id] ??= cardFromLegacy(entry);
  return { ...rest, wordCards };
}
