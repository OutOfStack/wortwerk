import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS } from '../public/vocabulary.js';
import { SCENES, SCENE_MIN_WORDS, SCENE_WORDS_SHOWN, firstPerson, pickScene, scenePrompt } from '../public/scenes.js';

const word = de => WORDS.find(entry => entry.de === de);
const fixed = value => () => value;

test('every scene uses real vocabulary and has several goals for later visits', () => {
  assert.equal(new Set(SCENES.map(scene => scene.id)).size, SCENES.length);
  for (const scene of SCENES) {
    for (const de of scene.words) assert.ok(word(de), `${scene.id}: ${de} is not in vocabulary.js`);
    assert.equal(new Set(scene.words).size, scene.words.length, `${scene.id} lists a word twice`);
    assert.ok(scene.words.length >= 15, `${scene.id} needs enough words to fit varied rounds`);
    assert.ok(scene.goals.length >= 3, scene.id);
    assert.ok(Number.isInteger(scene.minutes) && scene.minutes <= 5, scene.id);
    for (const goal of scene.goals) assert.match(goal, /^[a-z].*[^.]$/, `${scene.id}: goals read after “Your goal is to”`);
  }
});

test('a round fits the scene sharing the most words, and needs at least two', () => {
  assert.equal(pickScene([word('der Kaffee'), word('der Zug')]), null, 'one word per scene is not enough');
  assert.equal(pickScene([]), null);
  const cafe = pickScene([word('der Kaffee'), word('die Milch'), word('der Zug')], [], fixed(0));
  assert.equal(cafe.scene.id, 'cafe');
  assert.equal(cafe.goal, cafe.scene.goals[0]);
  assert.deepEqual(cafe.words.map(w => w.de).sort(), ['der Kaffee', 'die Milch']);
  const trains = pickScene([word('der Zug'), word('das Gleis'), word('umsteigen'), word('der Kaffee'), word('die Milch')], [], fixed(0));
  assert.equal(trains.scene.id, 'tickets');
  assert.equal(SCENE_MIN_WORDS, 2);
});

test('missed words break ties and come first, with at most three words shown', () => {
  // die Rechnung and bezahlen fit both the café and the restaurant; der Kaffee and die Suppe each fit one.
  const round = ['die Rechnung', 'bezahlen', 'der Kaffee', 'die Suppe'].map(word);
  assert.equal(pickScene(round, [word('die Suppe')], fixed(0.5)).scene.id, 'restaurant');
  assert.equal(pickScene(round, [word('der Kaffee')], fixed(0.5)).scene.id, 'cafe');
  const many = ['der Kaffee', 'der Tee', 'die Milch', 'der Zucker', 'der Kuchen', 'das Brötchen'].map(word);
  const pick = pickScene(many, [word('das Brötchen')], Math.random);
  assert.equal(pick.words.length, SCENE_WORDS_SHOWN);
  assert.equal(pick.words[0].de, 'das Brötchen');
  assert.equal(new Set(pick.words).size, pick.words.length);
  const repeated = pickScene([word('der Kaffee'), word('der Kaffee')]);
  assert.equal(repeated, null, 'the same word twice is still one word');
});

test('the prompt states the role, level, goal and words, and asks for a closing correction', () => {
  const a1 = pickScene([word('der Kaffee'), word('die Milch')], [], fixed(0));
  const prompt = scenePrompt(a1);
  assert.equal(a1.level, 'A1');
  assert.match(prompt, /^Play a German café worker\. I’m learning German at A1 level\. My goal is to order a coffee to go and find out whether I can pay by card\./);
  assert.equal(firstPerson('return shoes that are too small, even though you’ve lost your receipt'), 'return shoes that are too small, even though I’ve lost my receipt');
  for (const scene of SCENES) for (const goal of scene.goals) assert.doesNotMatch(firstPerson(goal), /\byou|\byour/i, `${scene.id}: ${goal}`);
  assert.match(prompt, /der Kaffee, die Milch|die Milch, der Kaffee/);
  assert.match(prompt, /don’t say them before I do/);
  assert.match(prompt, /one useful correction/);
  assert.match(prompt, /new goal in the same situation/);
  assert.match(prompt, /Start by greeting me in German\.$/);
  const a2 = pickScene([word('die Verspätung'), word('der Zug')], [], fixed(0));
  assert.equal(a2.level, 'A2', 'an A2 word in the scene raises the stated level');
  for (const scene of SCENES) assert.match(scenePrompt({ scene, goal: scene.goals[0], words: [word(scene.words[0])], level: 'A1' }), /^Play (a|my) /, scene.id);
});
