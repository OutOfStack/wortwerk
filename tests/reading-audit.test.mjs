import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANKS } from '../shared/practice.ts';
import { WORDS } from '../public/vocabulary.js';
import { READING_FORMS, READING_SENSES } from '../public/reading-forms.js';
import { readingCoverage, readingUnits, readingCard, knownKeys } from '../shared/reading.ts';
import { logEntry } from '../shared/answer-log.ts';
import { familiarity, practiceChoices } from '../shared/practice-selection.ts';
const all = new Set(WORDS.map(word => word.id));
const passage = id => BANKS.reading.find(entry => entry.id === id);
const score = (text, words) => familiarity(text, new Set(words));

test('NFC and NFD spellings have the same coverage', () => {
  assert.equal(score('Äpfel'.normalize('NFD'), ['apfel']), score('Äpfel', ['apfel']));
});

test('a learned sich treffen card covers the reviewed treffen sich construction', () => {
  assert.equal(score('Amir und Jo treffen sich.', ['und', 'sich treffen']), 1);
});

test('transitive treffen alone does not stand in for the reflexive construction', () => {
  assert.ok(score('Amir und Jo treffen sich.', ['und', 'treffen']) < 1);
});

test('reviewed hyphenated place names do not leave unknown fragments', () => {
  assert.equal(score('Mia kommt aus Ost-Berlin nach West-Berlin.', ['kommen', 'aus', 'nach']), 1);
});

test('the reviewed Reichstag name follows the existing proper-name policy', () => {
  assert.equal(score('Über dem Reichstag ist Berlin.', ['über', 'sein']), 1);
});

test('unknown hyphenated words are not discarded just because part is a place name', () => {
  assert.ok(score('Mia kommt aus Fantasie-Berlin.', ['kommen', 'aus']) < 1);
});

test('line wrapping does not break a reviewed separable verb', () => {
  assert.equal(score('Anna steht\nauf.', ['aufstehen']), 1);
});

test('semicolon boundaries preserve the reviewed separable verb', () => {
  assert.equal(score('Ben fährt ab; Mia bleibt.', ['abfahren', 'bleiben']), 1);
});

test('coordinated clauses preserve both separable verbs', () => {
  assert.equal(score('Anna steht auf und ruft Ben an.', ['aufstehen', 'und', 'anrufen']), 1);
});

test('a preposition is not mistaken for a separable prefix', () => {
  assert.ok(score('Anna steht auf dem Tisch.', ['aufstehen', 'tisch']) < 1);
  assert.equal(score('Anna steht auf dem Tisch.', ['stehen', 'auf', 'tisch']), 1);
});

test('prefix matching does not cross a sentence boundary', () => {
  assert.ok(score('Anna steht. Ben hört auf.', ['aufstehen', 'hören']) < 1);
});

// Each mapping must be backed by an actual learnable card.
for (const [surface, lemma] of [
  ['angenommen', 'annehmen'], ['klingelt', 'klingeln'], ['klingt', 'klingen'],
  ['absagt', 'absagen'], ['übernimmt', 'übernehmen'], ['steckt', 'stecken'],
  ['entstand', 'entstehen'], ['Löcher', 'loch'], ['Staaten', 'staat'],
  ['Bundesländer', 'bundesland'], ['Amtssprachen', 'amtssprache'],
  ['Straßenschildern', 'strassenschild'], ['Arbeitstagen', 'arbeitstag'],
  ['dualen', 'dual'], ['Landessprachen', 'landessprache'], ['Aprikosen', 'aprikose'],
]) {
  test(`reviewed form ${surface} counts only with learned ${lemma}`, () => {
    assert.ok(knownKeys(all).has(lemma));
    assert.equal(score(surface, [lemma]), 1);
    assert.equal(score(surface, []), 0);
  });
}

test('reviewed meanings use card identity and do not transfer unrelated senses', () => {
  const known = (id, text, ...ids) =>
    readingCoverage({ id, text, gloss: [] }, new Set(ids)).familiarity;
  assert.equal(known('picnic', 'Morgen', 153), 0);
  assert.equal(known('picnic', 'Morgen', 275), 1);
  assert.equal(known('sunday', 'Sie isst', 963, 1299), 0);
  assert.equal(known('sunday', 'Sie isst', 959, 74), 1);
  assert.equal(known('park', 'treffen sich', 1091), 0);
  assert.equal(known('park', 'treffen sich', 777), 1);
  assert.equal(known('cinema', 'sich treffen', 777), 1);
  assert.equal(known('parcel', 'Ihr', 962), 0);
  assert.equal(known('scarf', 'seine', 838), 0);
  assert.equal(known('training', 'Praxis', 531), 0);
  assert.equal(known('cinema', 'Karten läuft möchten', 1289, 768, 846), 0);
});

test('geben and spatial auf do not qualify the river or platform readings at 95%', () => {
  for (const id of ['swiss', 'dumplings', 'river', 'signs', 'unity']) {
    assert.equal(readingCoverage(passage(id), new Set([848])).matched, 0, id);
  }
  assert.equal(readingCoverage(passage('platform'), new Set([934])).matched, 0);
  assert.deepEqual(readingUnits('Es gibt Brot. Es gab Wasser.'), ['es gibt', 'brot', 'es gab', 'wasser']);
  assert.equal(score('Ben gibt Mia Brot.', ['geben', 'brot']), 1);
  assert.equal(score('Auf dem Tisch.', ['auf', 'tisch']), 1);
  for (const id of ['river', 'platform']) {
    assert.equal(practiceChoices([passage(id)], 'reading', [], all)[0].reason, 'fallback', id);
  }
});

test('the picnic gloss helps only with zum Glück, leaving Zum Geburtstag unassisted', () => {
  const picnic = passage('picnic');
  assert.equal(readingCoverage(picnic, new Set([1062])).matched, 0, 'wie means as here, not how');
  const withoutZu = new Set(all);
  withoutZu.delete(950);
  const { unknown, assisted } = readingCoverage(picnic, withoutZu);
  assert.ok(unknown.includes('zum'));
  assert.ok(!assisted.includes('zum'));
  assert.ok(assisted.includes('zum glück'));
  assert.equal(readingCoverage(picnic, all).supportedCoverage, 1);
});

test('each gloss and sense refers to actual units, and each form maps to a catalogue key', () => {
  const keys = knownKeys(all);
  for (const [form, key] of Object.entries(READING_FORMS)) {
    assert.ok(keys.has(key), form);
    assert.equal(score(form, [key]), 1, form);
  }
  for (const id of Object.keys(READING_SENSES)) assert.ok(passage(id), id);
  for (const p of BANKS.reading) {
    const units = readingUnits(p.text), seen = new Set();
    const typed = p.items.find(item => !item.options).answer.toLowerCase();
    for (const [de, en, ...targets] of p.gloss) {
      assert.ok(!de.toLowerCase().split(/[^\p{L}]+/u).includes(typed), p.id + ' reveals ' + typed);
      assert.ok(de.trim() && en.trim() && targets.length, p.id);
      for (const target of targets) {
        assert.ok(units.includes(target) && !seen.has(target), p.id + ' ' + target);
        seen.add(target);
      }
    }
    for (const [unit, card] of Object.entries(READING_SENSES[p.id] ?? {})) {
      assert.ok(units.includes(unit) && (card === null || all.has(card)), p.id + ' ' + unit);
    }
    for (const unit of units) {
      const card = readingCard(p.id, unit);
      if (card !== null) assert.ok(all.has(card), p.id + ' ' + unit);
    }
  }
});

test('gloss support is local, counts repeated unknowns and never double counts a learned word', () => {
  const text = 'Kaffee, Kaffee, Brot.', learned = new Set([1]);
  const p = { id: 'example', text, gloss: [['der Kaffee', 'coffee', 'kaffee']] };
  const without = readingCoverage({ ...p, gloss: [] }, learned);
  const withHelp = readingCoverage(p, learned);
  assert.equal(without.familiarity, 1 / 3);
  assert.equal(withHelp.familiarity, without.familiarity);
  assert.equal(without.supportedCoverage, 1 / 3);
  assert.equal(withHelp.glossSupport, 2 / 3);
  assert.equal(withHelp.supportedCoverage, 1);
  assert.deepEqual(withHelp.assisted, ['kaffee', 'kaffee']);
  assert.deepEqual(learned, new Set([1]));
  const full = readingCoverage(p, new Set([1, 4]));
  assert.equal(full.familiarity, 1);
  assert.equal(full.glossSupport, 0);
  assert.equal(full.supportedCoverage, 1);
  const empty = readingCoverage({ ...p, text: 'Anna, der, die, das.' }, all);
  assert.equal(empty.familiarity, 0);
  assert.equal(empty.supportedCoverage, 0);
});

test('all twenty texts have reviewed denominators, learned counts and help-only counts', () => {
  const expected = {
    neighbours: [25, 23, 2], berlin: [28, 26, 2], swiss: [22, 19, 3], sunday: [29, 28, 1],
    market: [19, 19, 0], platform: [26, 24, 2], scarf: [24, 23, 1], cat: [24, 23, 1],
    park: [25, 24, 0], cinema: [36, 33, 3], parcel: [35, 34, 1], picnic: [41, 37, 4],
    shift: [44, 43, 1], states: [16, 15, 1], dumplings: [23, 19, 3], river: [20, 18, 2],
    signs: [24, 21, 2], unity: [28, 23, 5], filter: [38, 32, 5], training: [43, 40, 3],
  };
  assert.deepEqual(new Set(BANKS.reading.map(p => p.id)), new Set(Object.keys(expected)));
  for (const p of BANKS.reading) {
    const full = readingCoverage(p, all);
    assert.deepEqual([full.total, full.matched, full.assisted.length], expected[p.id], p.id);
    const empty = readingCoverage(p, new Set());
    assert.equal(empty.familiarity, 0, p.id);
    const partial = readingCoverage(p, new Set([838, 839, 777, 959]));
    assert.equal(empty.total, full.total);
    assert.ok(partial.familiarity <= full.familiarity && partial.supportedCoverage <= full.supportedCoverage);
    assert.ok(full.supportedCoverage >= 0.95 && full.supportedCoverage <= 1, p.id);
  }
});

test('help can decide between peers but cannot lift a text into a higher familiarity band', () => {
  const candidate = (id, hits, total, help) => ({
    ...passage('market'), id, text: 'Brot '.repeat(hits) + 'Fremdwort '.repeat(total - hits),
    gloss: help ? [['Fremdwort', 'foreign word', 'fremdwort']] : [],
  });
  const choose = (...pool) => practiceChoices(pool, 'reading', [], new Set([1]))[0];
  const below = candidate('below', 35, 37, true);
  const threshold = candidate('threshold', 19, 20, false);
  const helped = candidate('helped', 19, 20, true);
  const easy = candidate('easy', 49, 50, false);
  assert.equal(choose(below).reason, 'fallback');
  const easier = { ...candidate('easier', 8, 10, false), level: 'A1' };
  const advanced = { ...below, level: 'A2' };
  assert.equal(choose(advanced, easier).entry, easier);
  assert.equal(choose(advanced).entry, advanced);
  assert.deepEqual(choose(below, threshold), { entry: threshold, reason: 'fresh-at-95' });
  assert.equal(choose(threshold, helped).entry, helped);
  assert.deepEqual(choose(helped, easy), { entry: easy, reason: 'fresh-at-98' });
});

test('review rotation still outranks fresh coverage and reuses the oldest after exhaustion', () => {
  const a = passage('filter'), b = passage('market'), c = passage('platform');
  const attempt = (p, ok) => logEntry(Date.now(), 'x', p.items[0].id, ok);
  const [miss] = practiceChoices([a, b, c], 'reading', [attempt(a, false), attempt(c, true)], all);
  assert.deepEqual(miss, { entry: a, reason: 'review-miss' });
  const [old] = practiceChoices([a, b], 'reading', [attempt(a, true), attempt(b, true)], all);
  assert.deepEqual(old, { entry: a, reason: 'oldest' });
});
