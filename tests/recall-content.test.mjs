import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUES, COMPOUNDS } from '../shared/recall-content.ts';
import { germanKey } from '../public/units.js';
import { WORDS } from '../public/vocabulary.js';

const nouns = new Map(WORDS.filter(word => word.pos === 'noun').map(word => [word.de, word]));

test('recall items have distinct log IDs and use the catalogue’s German nouns', () => {
  const items = [...CLUES, ...COMPOUNDS];
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  for (const { id, de, en } of items) {
    assert.match(id, /^(clue|join)-[a-z]+$/);
    assert.ok(id.length <= 25 && en.trim(), id);
    if (de !== 'die Sonnenbrille') assert.ok(nouns.has(de), de);
  }
});

test('three distinct clues narrow each guess without spelling out the answer', () => {
  assert.deepEqual(CLUES.find(item => item.de === 'die Kuh').clues, ['Ich bin ein Tier.', 'Ich gebe Milch.', 'Ich mache „Muh“.']);
  const answers = new Set();
  for (const { de, clues, accept = [] } of CLUES) {
    assert.equal(clues.length, 3, de);
    assert.equal(new Set(clues).size, 3, de);
    for (const answer of [de, ...accept]) {
      assert.match(answer, /^(der|die|das) .+/);
      const bare = germanKey(answer.slice(4));
      assert.ok(!answers.has(bare), answer);
      answers.add(bare);
      for (const clue of clues) {
        assert.ok(clue.trim() && !germanKey(clue).includes(bare), clue);
      }
    }
  }
});

test('compound choices are distinct and the final noun supplies the article', () => {
  for (const { de, parts: [first, last], wrong, why } of COMPOUNDS) {
    assert.ok(nouns.has(first) && nouns.has(last), de);
    assert.equal(de.slice(0, 4), last.slice(0, 4), de);
    assert.ok(de.endsWith(last.slice(4).toLowerCase()), de);
    if (nouns.has(de)) assert.equal(nouns.get(de).head, last.slice(4));
    assert.ok(why.includes(last), why);
    assert.equal(new Set([de.slice(4), ...wrong].map(germanKey)).size, 3, de);
  }
});
