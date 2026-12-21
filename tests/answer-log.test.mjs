import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logId, logEntry, appendLog, mergeLogs, entriesBetween, tally, LOG_DAYS, LOG_LIMIT, LOG_ID } from '../public/answer-log.js';

const MINUTE = 60_000, DAY = 86_400_000, now = Date.UTC(2026, 11, 22, 12);

test('entries are compact and their IDs are valid', () => {
  const entry = logEntry(now, 'w', 12, true, 3, 'abcd1234');
  assert.deepEqual(entry, ['abcd1234', now / MINUTE, 'w', 12, 1, 3]);
  assert.equal(logEntry(now, 'g', 'sein', false)[4], 0);
  for (let i = 0; i < 50; i++) assert.match(logId(), LOG_ID);
});

test('appending is idempotent and the log is bounded by age and size', () => {
  const entry = logEntry(now, 'c', 1, true, 9, 'aaaaaaaa');
  const once = appendLog([], entry);
  assert.deepEqual(appendLog(once, entry), once, 'a retried append adds nothing');
  const old = logEntry(now - (LOG_DAYS + 1) * DAY, 'w', 2, true, 0, 'bbbbbbbb');
  assert.deepEqual(appendLog([old], entry), [entry], `entries older than ${LOG_DAYS} days drop out`);
  const many = Array.from({ length: LOG_LIMIT }, (_, i) => logEntry(now - DAY + i * MINUTE / 10, 'x', 'match', true, 0, `m${String(i).padStart(7, '0')}`));
  const full = appendLog(many, entry);
  assert.equal(full.length, LOG_LIMIT);
  assert.equal(full.at(-1), entry);
  assert.equal(full[0], many[1], 'the oldest entry makes room');
});

test('merging two copies of one account keeps every answer once, in time order', () => {
  const a = [logEntry(now, 'w', 1, true, 0, 'aaaaaaaa'), logEntry(now + MINUTE, 'w', 2, false, 0, 'cccccccc')];
  const b = [logEntry(now, 'w', 1, true, 0, 'aaaaaaaa'), logEntry(now + 30_000, 'g', 'sein', true, 0, 'bbbbbbbb')];
  const merged = mergeLogs(a, b, now);
  assert.deepEqual(merged.map(entry => entry[0]), ['aaaaaaaa', 'bbbbbbbb', 'cccccccc']);
  assert.deepEqual(mergeLogs(merged, a, now), merged, 'merging again changes nothing');
  assert.deepEqual(mergeLogs(undefined, undefined, now), []);
});

test('ranges and tallies read only what was logged', () => {
  const log = [
    logEntry(now - 8 * DAY, 'c', 1, true, 10, 'aaaaaaaa'),
    logEntry(now - DAY, 'c', 2, false, 3, 'bbbbbbbb'),
    logEntry(now - DAY, 'g', 'sein', true, 0, 'cccccccc'),
    logEntry(now, 'c', 3, true, 8, 'dddddddd'),
  ];
  const week = entriesBetween(log, now - 7 * DAY, now + MINUTE, ['c']);
  assert.deepEqual(week.map(entry => entry[0]), ['bbbbbbbb', 'dddddddd']);
  assert.deepEqual(tally(week), { correct: 1, answered: 2 });
  assert.equal(entriesBetween(log, now - 7 * DAY, now).length, 2, 'the end is exclusive');
  assert.deepEqual(tally(entriesBetween(undefined, 0, now)), { correct: 0, answered: 0 });
});
