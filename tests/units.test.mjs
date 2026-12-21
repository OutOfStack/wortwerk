import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, UNIT_IDS, UNIT_WORDS_ASKED, germanKey, sentenceKey, acceptsSentence } from '../public/units.js';
import { WORDS } from '../public/vocabulary.js';
import { SCENES } from '../public/scenes.js';
import { topicIcon } from '../public/topic-icons.js';

test('the first units cover the planned everyday situations with stable IDs', () => {
  assert.deepEqual(UNIT_IDS, ['cafe', 'shopping', 'introductions', 'directions', 'appointments', 'yesterday']);
  assert.equal(new Set(UNIT_IDS).size, UNIT_IDS.length);
  for (const unit of UNITS) {
    assert.match(unit.id, /^[a-z]+$/);
    assert.ok(unit.title && unit.can, unit.id);
    assert.match(topicIcon(unit.icon), /^<svg/, `${unit.id} has a topic icon`);
    if (unit.scene) assert.ok(SCENES.some(scene => scene.id === unit.scene), `${unit.id} scene`);
  }
});

test('unit words exist in the vocabulary and each unit has every kind of exercise', () => {
  const known = new Set(WORDS.map(word => word.de));
  for (const unit of UNITS) {
    assert.ok(unit.words.length >= UNIT_WORDS_ASKED, unit.id);
    for (const de of unit.words) assert.ok(known.has(de), `${unit.id}: ${de}`);
    assert.ok(unit.cloze.length >= 2 && unit.build.length >= 2 && unit.talk.length >= 2, unit.id);
    for (const item of unit.cloze) {
      assert.equal(item.de.split('___').length, 2, `${unit.id}: one gap in ${item.de}`);
      assert.ok(item.en && item.why, item.de);
      assert.equal(new Set([item.answer, ...item.options].map(germanKey)).size, item.options.length + 1, `${item.de}: distinct options`);
      assert.ok(item.options.length >= 2);
    }
    for (const item of [...unit.build, ...unit.talk]) {
      assert.ok(item.accept.length >= 2, `${unit.id}: alternatives for ${item.accept[0]}`);
      assert.equal(new Set(item.accept.map(sentenceKey)).size, item.accept.length, `${unit.id}: no duplicate forms in ${item.accept[0]}`);
      for (const form of item.accept) assert.match(form, /^[A-ZÄÖÜ0-9].*[.?!]$/, `${unit.id}: ${form} is a full sentence`);
    }
    for (const item of unit.talk) assert.ok(item.npc && item.npcEn && item.task, unit.id);
  }
});

test('sentence answers forgive form but not grammar', () => {
  const accept = ['Ich möchte einen Kaffee, bitte.', 'Einen Kaffee, bitte.'];
  for (const value of ['ich möchte einen kaffee', 'Ich moechte einen Kaffee bitte!', 'einen   Kaffee', 'Bitte einen Kaffee.']) {
    assert.equal(acceptsSentence(accept, value), true, value);
  }
  for (const value of ['Ich mochte einen Kaffee.', 'Ich möchte ein Kaffee.', 'Einen Kaffee Tee', '']) {
    assert.equal(acceptsSentence(accept, value), false, value);
  }
});

test('typed German accepts ae/oe/ue and ss but never a plain vowel for an umlaut', () => {
  assert.equal(germanKey('Äpfel'), germanKey('aepfel'));
  assert.notEqual(germanKey('Äpfel'), germanKey('Apfel'));
  assert.equal(germanKey('Straße'), germanKey('strasse'));
  assert.equal(germanKey('Käse'), germanKey('Käse'), 'decomposed umlauts count');
  assert.equal(germanKey('  Wie   geht’s? '), 'wie geht s');
});
