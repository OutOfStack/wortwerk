import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LESSONS } from '../public/practice.js';
import { BANKS, EXERCISES } from '../shared/practice.ts';
import { familiarity, practicePool, practiceResults, selectPractice } from '../shared/practice-selection.ts';
import { LOG_DAYS, logEntry } from '../shared/answer-log.ts';
import { WORDS } from '../public/vocabulary.js';
import { germanKey } from '../public/units.js';

const attempt = (id, correct = true, daysAgo = 0) => logEntry(Date.now() - daysAgo * 86400000, 'x', id, correct);

test('the three banks have permanent unique keys, complete feedback, distinct choices and local recordings', async () => {
  const { cafe, sentences, reading } = BANKS;
  assert.deepEqual([cafe.length, sentences.length, reading.length], [50, 100, 20]);
  for (const topic of ['Culture', 'Everyday']) assert.equal(practicePool('reading', '', topic).length, 10);
  const ids = new Set(Object.keys(LESSONS));
  for (const pool of Object.values(BANKS)) {
    assert.equal(new Set(pool.map(entry => entry.text || entry.de)).size, pool.length);
    for (const entry of pool) {
      assert.ok(entry.topic && ['A1', 'A2'].includes(entry.level));
      if (entry.text) {
        assert.ok(entry.gloss && entry.followUp);
        assert.equal(entry.items.length, 3);
        assert.deepEqual(entry.items.map(item => Boolean(item.options)), [true, true, false]);
        if (entry.topic === 'Culture') {
          assert.ok(entry.source && new URL(entry.url).protocol === 'https:');
          assert.match(entry.checked, /^\d{4}-\d\d-\d\d$/);
        }
      }
      for (const item of entry.items || [entry]) {
        assert.match(item.id, /^[a-z][a-z0-9-]{1,34}$/);
        assert.ok(!ids.has(item.id), item.id);
        ids.add(item.id);
        assert.equal(EXERCISES.get(item.id).item, item);
        assert.ok(item.task && item.en && item.why && (item.answer || item.gaps), item.id);
        if (entry.text) {
          assert.ok(item.evidence && entry.text.split(item.evidence).length === 2, item.id);
          if (!item.options) assert.ok(item.evidence.includes(item.answer), item.id);
        }
        if (item.options || item.gaps) {
          const options = item.gaps || [item.answer, ...item.options];
          assert.equal(new Set(options.map(germanKey)).size, options.length, item.id);
          assert.ok(options.every(option => option.trim()), item.id);
        }
        if (item.gaps) assert.equal(item.de.split('___').length - 1, item.gaps.length);
        if (item.error) assert.deepEqual(item.de.split(' ').filter(token => token === item.error), [item.error]);
        if (!item.options && !item.gaps && !item.error && !entry.text) {
          assert.ok(item.retryHint && !item.retryHint.includes(item.answer), item.id);
        }
      }
    }
  }
  for (const [i, item] of cafe.entries()) {
    assert.equal(item.clip, i + 1);
    assert.ok(['meaning', 'detail', 'reply'].includes(item.type));
    const file = 'public/audio/' + (item.clip <= 6 ? 'cafe-' : 'listen-') + item.clip + '.mp3';
    assert.ok((await readFile(file)).length > 1000, file);
  }
});

test('selection respects filters, mixes recent misses with new prompts, then reuses the oldest', () => {
  const pool = practicePool('sentences', 'A1', 'Transport');
  assert.ok(pool.every(item => item.level === 'A1' && item.topic === 'Transport'));
  const [a, b, c] = pool;
  const round = selectPractice(pool, 'sentences', [attempt(a.id, false), attempt(b.id), attempt(c.id, false, 15)]);
  assert.equal(new Set(round).size, 6);
  assert.ok(round.includes(a) && !round.includes(b) && !round.includes(c));
  assert.deepEqual(selectPractice(pool, 'sentences', pool.map(item => attempt(item.id))), pool.slice(0, 6));
  const short = practicePool('cafe', 'A2', 'Café');
  assert.deepEqual(selectPractice(short, 'cafe'), short);
});

test('accuracy gradually introduces harder items and transcript use affects freshness only', () => {
  const pool = BANKS.cafe;
  const harder = log => selectPractice(pool, 'cafe', log).filter(item => item.level === 'A2').length;
  assert.equal(harder([]), 0);
  assert.equal(harder(pool.slice(0, 5).map((item, i) => attempt(item.id, i < 3))), 1);
  assert.equal(harder(pool.slice(0, 5).map(item => attempt(item.id))), 3);
  const read = pool.slice(0, 6).map(item => attempt('read:' + item.id));
  assert.equal(harder(read), 0);
  assert.ok(selectPractice(pool, 'cafe', read).every(item => item.clip > 6));
  const counts = practiceResults([...read, attempt('cafe'), attempt('retry'), attempt('listen-01', false), attempt('cafe-reading')]);
  assert.equal(counts.size, 2);
  assert.deepEqual(counts.get('Read instead'), { correct: 6, answered: 6 });
  assert.deepEqual(counts.get('Listen · meaning'), { correct: 0, answered: 1 });
});

test('a transcript answer can neither create nor clear a listening miss', () => {
  const pool = BANKS.cafe;
  const id = 'listen-27';
  const returns = log => selectPractice(pool, 'cafe', log).some(item => item.id === id);
  assert.equal(returns([attempt('read:' + id, false)]), false);
  assert.equal(returns([attempt(id, false), attempt('read:' + id)]), true);
  assert.equal(returns([attempt(id, false), attempt('read:' + id), attempt(id)]), false);
});

test('reading two missed clips gives the third miss a turn in the next listening round', () => {
  const pool = BANKS.cafe;
  const missed = pool.slice(0, 3);
  const log = missed.map(item => attempt(item.id, false));
  const picked = selectPractice(pool, 'cafe', log).filter(item => missed.includes(item));
  assert.equal(picked.length, 2);
  log.push(...picked.map(item => attempt('read:' + item.id)));
  const waiting = missed.find(item => !picked.includes(item));
  assert.ok(selectPractice(pool, 'cafe', log).includes(waiting));
});

test('after a long break, expired answers affect neither stats nor selection before the next save', () => {
  const pool = BANKS.cafe;
  const expired = pool.slice(0, 6).map(item => attempt(item.id, true, LOG_DAYS + 1));
  assert.equal(practiceResults(expired).size, 0);
  assert.deepEqual(selectPractice(pool, 'cafe', expired), selectPractice(pool, 'cafe'));
});

test('familiarity matches inflections, keeps unknown words and prefers a 98% passage', () => {
  assert.equal(familiarity('Mia kauft einen Apfel.', new Set(['kaufen'])), 0.5);
  const known = new Set(WORDS.map(word => word.de.toLowerCase().replace(/^(der|die|das) /, '').replaceAll('ß', 'ss')));
  const pool = practicePool('reading', 'A1', 'Everyday');
  const [best] = selectPractice(pool, 'reading', [], known);
  assert.ok(familiarity(best.text, known) >= 0.98);
  const [next] = selectPractice(pool, 'reading', best.items.map(item => attempt(item.id)), known);
  assert.notEqual(best.id, next.id);
  assert.ok(familiarity(next.text, known) >= 0.95);
});

test('familiarity recognises the split verbs in the passages without mixing up their base verbs', () => {
  for (const [phrase, verb] of [
    ['Anna steht auf.', 'aufstehen'], ['Ben fährt ab.', 'abfahren'], ['Sara ruft Mia an.', 'anrufen'],
    ['Lena ruft Mimi.', 'rufen'], ['Amir bringt Wasser mit.', 'mitbringen'], ['Mia und Ben bringen Wasser mit.', 'mitbringen'],
  ]) {
    assert.equal(familiarity(phrase, new Set([verb, 'wasser', 'und'])), 1, phrase);
  }
  assert.equal(familiarity('Lena ruft Mimi an.', new Set(['rufen', 'an'])), 0);
});

test('missed reading questions return with the passage without trapping learners in a loop', () => {
  const pool = practicePool('reading', 'A1', 'Everyday'), log = [], seen = [];
  for (let i = 0; i < pool.length * 2; i++) {
    const [passage] = selectPractice(pool, 'reading', log);
    assert.notEqual(passage, seen.at(-1));
    seen.push(passage);
    log.push(...passage.items.map((item, index) => attempt(item.id, index !== 2)));
  }
  assert.equal(seen[2], seen[0]);
  assert.equal(new Set(seen).size, pool.length);
});
