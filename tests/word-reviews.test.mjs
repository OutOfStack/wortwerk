import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { firstCheck, reviewWord, cardFromLegacy, upgradeWordReviews, isDue, isRetained, INITIAL_DIFFICULTY, LEGACY_REVIEW_DAYS, RETAINED_STABILITY, MAX_INTERVAL_DAYS } from '../shared/word-reviews.ts';
import { upgradeProgress } from '../shared/levels.ts';
import { VOCABULARY_VERSION } from '../public/vocabulary.js';

// ts-fsrs 5.4.2 dist/index.mjs, after the provenance header. Changing the vendored code must be deliberate.
const VENDORED_SHA256 = '1abe7cddf9df183651d25790f76d0f784ccd5b1e23349cdf2efb542906983d55';

test('the vendored FSRS module is the recorded upstream build', async () => {
  const source = (await readFile('public/ts-fsrs.js', 'utf8')).replace(/\r\n/g, '\n');
  const marker = '/* eslint-disable */\n';
  assert.ok(source.startsWith('// Vendored from the npm package ts-fsrs@5.4.2'));
  assert.match(source, /MIT License/);
  const body = source.slice(source.indexOf(marker) + marker.length);
  assert.doesNotMatch(body, /sourceMappingURL|^import /m, 'one self-contained browser module');
  assert.equal(createHash('sha256').update(body).digest('hex'), VENDORED_SHA256);
});

test('a binary rating schedules with FSRS defaults at 90% retention', () => {
  const today = 20_000;
  const first = firstCheck(today);
  assert.deepEqual(first.slice(3), [today, 1, 0], 'learning the word is the first review');
  assert.equal(first[0], today + 3);
  assert.equal(first[2], INITIAL_DIFFICULTY);
  // Right answers stretch the interval; each is rated Good, never Easy.
  let card = first, gaps = [];
  for (let i = 0; i < 5; i++) {
    const next = reviewWord(card, card[0], true);
    gaps.push(next[0] - card[0]);
    card = next;
  }
  assert.ok(gaps.every((gap, i) => i === 0 || gap >= gaps[i - 1]) && gaps[1] > gaps[0], gaps.join(','));
  assert.ok(gaps.every(gap => gap <= MAX_INTERVAL_DAYS + 1), 'intervals stop at a year');
  assert.equal(card[4], 6);
  assert.equal(card[5], 0);
  assert.ok(isRetained(card));
  // A wrong answer is rated Again: a lapse, a short interval and lower stability.
  assert.ok(reviewWord([1, 0.001, 10, 0, 1, 0], 1, false)[1] > 0, 'rounded stability must remain valid for a save');
  const missed = reviewWord(card, card[0], false);
  assert.equal(missed[5], 1);
  assert.ok(missed[1] < card[1]);
  assert.ok(missed[0] - card[0] <= 14 && !isRetained(missed), 'a lapse comes back within two weeks and is no longer retained');
  assert.ok(missed[2] > card[2], 'difficulty rises after a miss');
  // Answering late uses the real elapsed time, and the schedule never passes a year.
  const late = reviewWord(first, today + 40, true);
  assert.ok(late[0] - (today + 40) > reviewWord(first, first[0], true)[0] - first[0]);
  let long = first;
  for (let i = 0; i < 30; i++) long = reviewWord(long, long[0], true);
  assert.ok(long[0] - long[3] <= MAX_INTERVAL_DAYS);
});

test('scheduled practice ends after four successful checks and a year-long interval', () => {
  let card = firstCheck(20_000);
  for (let i = 0; i < 4; i++) {
    assert.equal(isDue(card, card[0]), true);
    card = reviewWord(card, card[0], true);
  }
  assert.equal(card[0] - card[3], 365);
  assert.equal(isDue(card, card[0] + 1), false);
  const withMiss = [...card];
  withMiss[5] = 1;
  assert.equal(isDue(withMiss, card[0]), true, 'lapses are not successful checks');
});

test('the same inputs always give the same card, so devices agree offline', () => {
  const card = [20_010, 8.2, 5.1, 20_002, 3, 1];
  assert.deepEqual(reviewWord(card, 20_012, true), reviewWord([...card], 20_012, true));
  assert.equal(isDue(card, 20_009), false);
  assert.equal(isDue(card, 20_010), true);
  for (const value of reviewWord(card, 20_012, false)) assert.equal(Math.round(value * 100) / 100, value, 'saved values are rounded');
});

test('old fixed-step checks keep their due day and a meaningful strength', () => {
  for (const [step, interval] of LEGACY_REVIEW_DAYS.entries()) {
    const card = cardFromLegacy([20_100, step]);
    assert.deepEqual(card, [20_100, interval, INITIAL_DIFFICULTY, 20_100 - interval, step + 1, 0]);
  }
  assert.equal(cardFromLegacy([0, 0])[3], 0, 'a due day of zero still produces a valid last review day');
  assert.equal(isRetained(cardFromLegacy([20_100, 2])), false, 'waiting for the 21-day check: not yet retained');
  assert.equal(isRetained(cardFromLegacy([20_100, 3])), true, 'passed the 21-day check: retained');
  assert.ok(RETAINED_STABILITY > LEGACY_REVIEW_DAYS[2] && RETAINED_STABILITY <= LEGACY_REVIEW_DAYS[3]);
  const upgraded = upgradeWordReviews({ wordReviews: { 1: [20_100, 0] }, wordCards: { 2: [20_200, 9, 5, 20_190, 2, 0] } });
  assert.equal('wordReviews' in upgraded, false);
  assert.deepEqual(upgraded.wordCards, { 1: cardFromLegacy([20_100, 0]), 2: [20_200, 9, 5, 20_190, 2, 0] });
  const progress = upgradeProgress({ xp: 10, xpVersion: 2, vocabularyVersion: 2, wordCorrectCounts: { 1: 6 }, wordReviews: { 1: [20_100, 1] } });
  assert.equal(progress.vocabularyVersion, VOCABULARY_VERSION);
  assert.deepEqual(progress.wordCards, { 1: cardFromLegacy([20_100, 1]) });
  assert.equal(progress.answerLog, undefined, 'no history is invented');
  assert.deepEqual(upgradeProgress(progress).wordCards, progress.wordCards, 'upgrading twice changes nothing');
});
