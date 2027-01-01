import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULES } from '../public/grammar.js';
import { WORDS } from '../public/vocabulary.js';
import { THEORY, GENDER_CUES, genderTip, retryHint, ruleTip } from '../public/grammar-theory.js';
import { RULE_IDS, ruleTarget, recordGrammarAnswer, grammarStatus, exerciseDeck, GRAMMAR_VERSION } from '../shared/grammar-progress.ts';
import { upgradeProgress } from '../shared/levels.ts';

test('every grammar rule has its configured number of distinct exercises with one answer option', () => {
  assert.deepEqual(RULES.map(rule => rule.id), RULE_IDS);
  assert.equal(RULES.length, 25);
  assert.equal(RULES.reduce((count, rule) => count + rule.qs.length, 0), 1548);
  for (const rule of RULES) {
    assert.equal(rule.qs.length, ruleTarget(rule.id).size, rule.id);
    assert.equal(new Set(rule.qs.map(([prompt]) => prompt)).size, ruleTarget(rule.id).size, rule.id);
    for (const [prompt, answer, distractors] of rule.qs) {
      assert.ok(prompt && answer);
      assert.ok(distractors.length >= 1, prompt);
      assert.equal(new Set([answer, ...distractors]).size, distractors.length + 1, prompt);
      const normalized = [answer, ...distractors].map(value => value.toLowerCase().trim().replace(/[.!?]/g, '').replace(/\s+/g, ' '));
      assert.equal(new Set(normalized).size, normalized.length, `Case-insensitive answer collision: ${prompt}`);
    }
    const theory = THEORY[rule.id];
    assert.ok(theory.explanation && theory.choose.trim() && theory.note && theory.examples.length >= 2, rule.id);
    assert.ok(theory.examples.every(([de, en]) => de.trim() && en.trim()), rule.id);
    assert.ok(theory.rows.length && theory.rows.every(row => row.length === theory.headers.length && row.every(cell => cell.trim())), rule.id);
    assert.ok(theory.tips?.length >= 2, `${rule.id}: shortcuts`);
  }
  assert.ok(RULES.find(rule => rule.id === 'perfect').qs.some(([prompt, answer]) => prompt.includes('nach Berlin gefahren') && answer === 'bin'));
  assert.ok(RULES.find(rule => rule.id === 'dative').qs.some(([prompt, answer]) => prompt.includes('mit ___ Frau') && answer === 'der'));
  assert.ok(RULES.find(rule => rule.id === 'dative').qs.some(([prompt, answer]) => prompt.includes('helfe ___ Kind') && answer === 'dem'));
});

test('imperatives distinguish du, ihr and Sie and preserve irregular and separable forms', () => {
  const rule = RULES.find(rule => rule.id === 'imperativ');
  assert.ok(rule, 'Der Imperativ is available for practice');
  assert.equal(rule.level, 'A1');
  for (const [cue, answer] of [
    ['du, short form; machen', 'Mach'], ['ihr; machen', 'Macht'], ['Sie; machen', 'Machen'],
    ['du; warten', 'Warte'], ['du; lesen', 'Lies'], ['du; nehmen', 'Nimm'],
    ['du, short form; fahren', 'Fahr'], ['du; sein', 'Sei'], ['ihr; sein', 'Seid'], ['Sie; sein', 'Seien'],
    ['du, short form; aufstehen', 'Steh'],
  ]) {
    const question = rule.qs.find(([prompt]) => prompt.includes(`(${cue})`));
    assert.ok(question, cue);
    assert.equal(question[1], answer, cue);
  }
  assert.ok(rule.qs.some(([prompt]) => prompt.includes(' auf!')));
  assert.ok(rule.qs.some(([prompt]) => prompt.includes('nicht')));
  assert.ok(rule.qs.some(([prompt]) => prompt.includes('bitte')));
});

test('new topics cover plural patterns, pronoun roles and case-sensitive endings', () => {
  const answerFor = (id, prompt) => {
    const found = RULES.find(rule => rule.id === id).qs.find(([text]) => text === prompt);
    assert.ok(found, `${id}: ${prompt}`);
    return found[1];
  };
  assert.equal(answerFor('plural', 'Choose the plural of “das Buch”.'), 'Bücher');
  assert.equal(answerFor('plural', 'Choose the plural of “das Fenster”.'), 'Fenster');
  assert.equal(answerFor('indefinite', 'Das ist ___ Tisch. (a / an)'), 'ein');
  assert.equal(answerFor('indefinite', 'Ich sehe ___ Tisch. (a / an)'), 'einen');
  assert.equal(answerFor('personal', 'Use a subject pronoun for “das Buch”: ___ ist hier.'), 'es');
  assert.equal(answerFor('personal', 'Use a subject pronoun for “I am addressing an adult formally”: ___ sind hier.'), 'Sie');
  assert.equal(answerFor('possessive', 'Wo ist ___ Buch? (my)'), 'mein');
  assert.equal(answerFor('possessive', 'Wem gehört das Buch? — Das ist ___. (mine)'), 'meins');
  assert.equal(answerFor('possessive', 'Wem gehört der Koffer? — Das ist ___. (ours)'), 'unserer');
  assert.equal(answerFor('possessive', 'Das ist ___ Wohnung. (your (several friends))'), 'eure');
  assert.equal(answerFor('possessive', 'Wessen Wörterbuch ist das? — Das ist ___. (yours (formal))'), 'Ihres');
  assert.equal(answerFor('nominative', 'Das ist ___ Tisch. (the; after sein)'), 'der');
  assert.equal(answerFor('demonstrative', 'Ich nehme ___ Tisch. (this)'), 'diesen');
  assert.equal(answerFor('demonstrative', 'Ich bin mit ___ Tasche zufrieden. (this)'), 'dieser');
  assert.equal(answerFor('local', 'Die Vase steht auf ___ Tisch. (Wo?)'), 'dem');
  assert.equal(answerFor('local', 'Ich lege das Handy auf ___ Tisch. (Wohin? New position.)'), 'den');
  assert.equal(answerFor('wquestions', '___ besucht Anna? — Den Bruder.'), 'Wen');
  assert.equal(answerFor('wquestions', '___ hilft Anna? — Der Schwester.'), 'Wem');
  assert.equal(answerFor('prepositions', 'Anna lernt ___ einem Jahr Deutsch. (for a year, continuing now)'), 'seit');
});

test('every topic requires a full window and rounds its 87.5% passing target up', () => {
  for (const id of RULE_IDS) {
    const { size, target } = ruleTarget(id);
    assert.equal(target, Math.ceil(size * 7 / 8));
    let perfect;
    for (let i = 0; i < size - 1; i++) perfect = recordGrammarAnswer(perfect, true, id);
    assert.equal(perfect.passed, false, id);
    assert.equal(recordGrammarAnswer(perfect, true, id).passed, true, id);
    for (const correct of [target - 1, target]) {
      let attempt;
      for (let i = 0; i < size; i++) attempt = recordGrammarAnswer(attempt, i < correct, id);
      assert.equal(attempt.passed, correct === target, id);
      assert.equal(grammarStatus(attempt, id).correct, correct);
      assert.equal(grammarStatus(attempt, id).next, 0);
    }
  }
});

test('sein exercises use varied subjects and situations instead of repeated templates', () => {
  const exercises = RULES.find(rule => rule.id === 'sein').qs;
  const subjects = exercises.map(([prompt]) => prompt.split(' ___ ')[0]);
  const situations = exercises.map(([prompt]) => prompt.split(' ___ ')[1]);
  assert.ok(new Set(subjects).size >= 20);
  assert.equal(new Set(situations).size, exercises.length);
});

test('rolling windows replace the oldest answer and retain passed status at every topic size', () => {
  for (const id of RULE_IDS) {
    const { size, target } = ruleTarget(id);
    let progress;
    for (let i = 0; i < size; i++) progress = recordGrammarAnswer(progress, i > size - target, id);
    assert.equal(grammarStatus(progress, id).correct, target - 1);
    progress = recordGrammarAnswer(progress, true, id);
    assert.equal(grammarStatus(progress, id).correct, target);
    assert.equal(grammarStatus(progress, id).next, 1);
    assert.equal(progress.passed, true);
    for (let i = 0; i < size; i++) progress = recordGrammarAnswer(progress, false, id);
    assert.equal(progress.answers.length, size);
    assert.equal(grammarStatus(progress, id).correct, 0);
    assert.equal(progress.passed, true);
    assert.equal(progress.attempts, size * 2 + 1);
    assert.equal(grammarStatus(progress, id).next, 1);

    let notPassed = { answers: [...Array(target - 1).fill(true), ...Array(size - target + 1).fill(false)], attempts: size, passed: false };
    notPassed = recordGrammarAnswer(notPassed, true, id);
    assert.equal(grammarStatus(notPassed, id).correct, target - 1, 'replacing correct with correct does not increase the score');
    notPassed = recordGrammarAnswer(notPassed, false, id);
    assert.equal(grammarStatus(notPassed, id).correct, target - 2);
  }
});

test('grammar migration preserves current XP and word counts without fabricating answer history', () => {
  const old = { xp: 157, xpVersion: 2, ruleMastery: { sein: 95 }, wordCorrectCounts: { 0: 8 } };
  const upgraded = upgradeProgress(old);
  assert.equal(upgraded.xp, 157);
  assert.equal(upgraded.grammarVersion, GRAMMAR_VERSION);
  assert.deepEqual(upgraded.grammarProgress, {});
  assert.deepEqual(upgraded.wordCorrectCounts, old.wordCorrectCounts);
  assert.equal('ruleMastery' in upgraded, false);
  assert.deepEqual(old.ruleMastery, { sein: 95 }, 'migration does not mutate its input');
  assert.deepEqual(upgradeProgress(upgraded), upgraded);
});


test('old 80-answer windows shrink without losing XP, attempts or earned completion', () => {
  const old = { xp: 99, xpVersion: 2, grammarVersion: 1, grammarProgress: {
    sein: { answers: [...Array(48).fill(true), ...Array(32).fill(false)], attempts: 95, passed: true },
    indefinite: { answers: [...Array(45).fill(false), ...Array(35).fill(true)], attempts: 80, passed: false },
  } };
  const upgraded = upgradeProgress(old);
  assert.equal(upgraded.xp, 99);
  assert.equal(upgraded.grammarProgress.sein.answers.length, 32);
  assert.equal(upgraded.grammarProgress.sein.attempts, 95);
  assert.equal(upgraded.grammarProgress.sein.passed, true);
  assert.equal(grammarStatus(upgraded.grammarProgress.sein, 'sein').next, 31);
  assert.equal(upgraded.grammarProgress.indefinite.answers.length, 40);
  assert.equal(upgraded.grammarProgress.indefinite.passed, true, 'the retained 35 of 40 qualifies');
  assert.deepEqual(upgradeProgress(upgraded), upgraded);
  assert.equal(old.grammarProgress.sein.answers.length, 80);
});

test('new topics cover direction, separation, reflexive cases, participles and contextual countability', () => {
  const answerFor = (id, prompt) => RULES.find(rule => rule.id === id).qs.find(([text]) => text === prompt)?.[1];
  assert.equal(answerFor('localadverbs', 'Ich bin im Haus. Komm zu mir ___. (in, toward the speaker)'), 'herein');
  assert.equal(answerFor('separable', 'Ich sage, dass ich um sieben Uhr ___. (aufstehen)'), 'aufstehe');
  assert.equal(answerFor('separable', 'Paul ___ abends ___. (fernsehen)'), 'sieht … fern');
  assert.equal(answerFor('reflexive', 'Wir erinnern ___ an den Termin. (reflexive)'), 'uns');
  assert.equal(answerFor('reflexive', 'Ich wasche ___ die Hände. (my own hands)'), 'mir');
  assert.equal(answerFor('participle', 'Choose the Partizip II of “anrufen”.'), 'angerufen');
  assert.equal(answerFor('participle', 'Choose the Partizip II of “studieren”.'), 'studiert');
  assert.equal(answerFor('countable', 'Ich habe ___ Bücher. (a lot)'), 'viele');
  assert.equal(answerFor('countable', 'Ich habe ___ Wasser. (a lot)'), 'viel');
  assert.equal(answerFor('separable', 'Ich weiß, dass du abends ___. (fernsehen)'), 'fernsiehst');
  assert.equal(answerFor('reflexive', 'Ihr ärgert ___ über den Regen. (reflexive)'), 'euch');
  assert.equal(answerFor('reflexive', 'Du merkst ___ die Adresse. (you memorize it)'), 'dir');
  assert.equal(answerFor('participle', 'Ich bin nach Berlin ___. (fahren, Perfekt)'), 'gefahren');
  assert.equal(answerFor('participle', 'Ich habe Medizin ___. (studieren, Perfekt)'), 'studiert');
});

test('expanded topics retain short histories and earned passes while unpassed histories fill to 80', () => {
  const old = { xp: 123, xpVersion: 2, grammarVersion: 2, grammarProgress: {
    present: { answers: Array(48).fill(true), attempts: 48, passed: true },
    perfect: { answers: [...Array(6).fill(false), ...Array(34).fill(true)], attempts: 120, passed: false },
  } };
  const upgraded = upgradeProgress(old);
  assert.equal(upgraded.grammarVersion, GRAMMAR_VERSION);
  assert.equal(upgraded.xp, old.xp);
  assert.deepEqual(upgraded.grammarProgress, old.grammarProgress);
  assert.deepEqual(upgradeProgress(upgraded), upgraded);
  let growing = upgraded.grammarProgress.perfect;
  for (let i = 0; i < 39; i++) growing = recordGrammarAnswer(growing, true, 'perfect');
  assert.equal(growing.answers.length, 79);
  assert.equal(growing.passed, false, 'even 73 correct needs a complete window');
  growing = recordGrammarAnswer(growing, true, 'perfect');
  assert.equal(growing.answers.length, 80);
  assert.equal(growing.passed, true);
  assert.equal(growing.attempts, 160);
  assert.equal(recordGrammarAnswer(growing, true, 'perfect').answers.filter(Boolean).length, 75);
  assert.equal(recordGrammarAnswer(upgraded.grammarProgress.present, false, 'present').passed, true);
});

test('extra exercise banks are valid, distinct from curated exercises and mixed into later rounds', () => {
  const normalized = value => value.toLowerCase().trim().replace(/[.!?]/g, '').replace(/\s+/g, ' ');
  for (const rule of RULES) {
    assert.ok(rule.extra.length >= 12, rule.id);
    const prompts = [...rule.qs, ...rule.extra].map(([prompt]) => prompt);
    assert.equal(new Set(prompts).size, prompts.length, `${rule.id}: duplicate prompt`);
    for (const [prompt, answer, distractors] of rule.extra) {
      assert.ok(prompt && answer && distractors.length >= 1, prompt);
      const options = [answer, ...distractors].map(normalized);
      assert.equal(new Set(options).size, options.length, `Answer collision: ${prompt}`);
    }
    assert.deepEqual(new Set(exerciseDeck(rule, 0)), new Set(rule.qs), 'first rounds keep all curated exercises');
    const size = ruleTarget(rule.id).size;
    for (const cycle of [0, 1, 2, 7]) {
      const deck = exerciseDeck(rule, cycle);
      assert.equal(deck.length, size, rule.id);
      assert.equal(new Set(deck.map(([prompt]) => prompt)).size, size, `${rule.id}: repeated exercise in a round`);
      assert.deepEqual(exerciseDeck(rule, cycle), deck, 'rounds are deterministic');
    }
    assert.ok([1, 2, 3].some(cycle => exerciseDeck(rule, cycle).some(exercise => rule.extra.includes(exercise))), rule.id);
  }
});

test('plural and separable options cannot be solved by umlauts or empty gaps', () => {
  const plural = RULES.find(rule => rule.id === 'plural');
  for (const [prompt, answer, others] of [...plural.qs, ...plural.extra]) {
    if (/[äöüÄÖÜ]/.test(answer)) assert.ok(others.some(option => /[äöüÄÖÜ]/.test(option)), prompt);
  }
  const separable = RULES.find(rule => rule.id === 'separable');
  for (const [prompt, answer, others] of [...separable.qs, ...separable.extra]) {
    if (!answer.includes(' … ')) continue;
    assert.ok(others.filter(option => !option.includes('—')).length >= 2, prompt);
  }
});

test('nominative identification varies subject position without a capitalization giveaway', () => {
  const exercises = RULES.find(rule => rule.id === 'nominative').qs.filter(([prompt]) => prompt.startsWith('Which phrase'));
  const startsWithSubject = ([prompt, answer]) => prompt.split('“')[1].toLowerCase().startsWith(answer.toLowerCase());
  assert.ok(exercises.some(startsWithSubject));
  assert.ok(exercises.some(exercise => !startsWithSubject(exercise)));
  for (const [prompt, answer, others] of exercises) {
    assert.ok(others.some(option => /^[A-ZÄÖÜ]/.test(option) === /^[A-ZÄÖÜ]/.test(answer)), prompt);
    assert.ok(prompt.toLowerCase().includes(answer.toLowerCase()), prompt);
  }
});

test('local preposition distractors draw from the full set of relationships', () => {
  const exercises = RULES.find(rule => rule.id === 'local').qs.filter(([, answer]) => ['in', 'auf', 'unter', 'neben', 'vor', 'hinter', 'über', 'an', 'zwischen'].includes(answer));
  const choices = new Set(exercises.flatMap(([, , others]) => others));
  assert.equal(choices.size, 9);
  for (const [prompt, answer, others] of exercises) {
    if (!['in', 'auf', 'unter'].includes(answer)) assert.ok(others.some(option => !['in', 'auf', 'unter'].includes(option)), prompt);
  }
});

test('affected first rounds break answer cycles and resume deterministically', () => {
  for (const id of ['present', 'reflexive', 'local', 'countable']) {
    const rule = RULES.find(rule => rule.id === id);
    const deck = exerciseDeck(rule, 0);
    assert.notDeepEqual(deck, rule.qs, id);
    const answers = deck.map(([, answer]) => answer);
    for (const period of [2, 6, 8]) {
      assert.ok(answers.slice(period, 24).some((answer, i) => answer !== answers[i]), `${id}: repeated answer cycle of ${period}`);
    }
    const progress = { answers: [true, false, true], attempts: 3, passed: false };
    const restored = JSON.parse(JSON.stringify(progress));
    assert.deepEqual(exerciseDeck(rule, 0)[grammarStatus(restored, id).next], deck[3]);
    assert.deepEqual(recordGrammarAnswer(restored, true, id).answers, [true, false, true, true]);
  }
});

test('countability uses sentence context and quantity hints shared by both noun types', () => {
  const rule = RULES.find(rule => rule.id === 'countable');
  const exercises = [...rule.qs, ...rule.extra];
  assert.ok(exercises.every(([prompt]) => !/individual|substance|portions|as a whole/.test(prompt)));
  for (const [hint, answers] of [['a lot', ['viel', 'viele']], ['a little / a few', ['wenig', 'wenige']], ['some', ['etwas', 'einige']]]) {
    for (const answer of answers) assert.ok(exercises.some(([prompt, correct]) => prompt.endsWith(`(${hint})`) && correct === answer));
  }
  const firstSet = exerciseDeck(rule, 0).slice(0, 10);
  assert.ok(firstSet.some(([, answer]) => answer === 'Zählbar'));
  assert.ok(firstSet.some(([, answer]) => answer === 'Unzählbar'));
});

test('sentence-initial choices do not reveal the answer through capitalization', () => {
  for (const rule of RULES) {
    for (const [prompt, answer, distractors] of [...rule.qs, ...rule.extra]) {
      if (!prompt.startsWith('___')) continue;
      const upper = value => value[0] === value[0].toUpperCase();
      assert.ok(distractors.every(option => upper(option) === upper(answer)), `${rule.id}: ${prompt}`);
    }
  }
});

test('word order mixes structures immediately and requires checking beyond the opening', () => {
  const rule = RULES.find(rule => rule.id === 'wordorder');
  assert.equal(rule.qs.length, 80);
  for (const set of [rule.qs.slice(0, 10), rule.qs.slice(10, 20)]) {
    assert.ok(set.some(([prompt]) => prompt.includes('yes/no question')));
    assert.ok(set.some(([prompt]) => prompt.includes('starting with “Wann”')));
    assert.ok(set.some(([, answer]) => /^(Ich|Du|Wir|Ihr|Anna|Paul|Die Kinder) /.test(answer)));
    assert.ok(set.some(([, answer, distractors]) => distractors.some(wrong => wrong.split(' ').slice(0, 2).join(' ') === answer.split(' ').slice(0, 2).join(' '))));
  }
  const find = prompt => rule.qs.find(([text]) => text === prompt)?.[1];
  assert.equal(find('Choose the statement starting with “Morgen”: du / möchtest / Brot / kaufen'), 'Morgen möchtest du Brot kaufen.');
  assert.equal(find('Choose the yes/no question: Anna / trinkt / jetzt / Tee'), 'Trinkt Anna jetzt Tee?');
});

test('the article drill starts with everyday nouns and keeps further common nouns for later rounds', () => {
  const rule = RULES.find(rule => rule.id === 'articles');
  const noun = ([prompt]) => prompt.replace(/^___ /, '').replace(/ \(.*\)$/, '');
  const entry = q => q[1].toLowerCase() + ' ' + noun(q);
  // Level corrections must not change the first round: it keeps its original 80 nouns.
  assert.equal(rule.qs.length, 80);
  assert.ok(rule.qs.every(q => nounByName.get(entry(q)).id < 1194), 'the first round never takes newly added nouns');
  for (const [de, article] of [['Mann', 'der'], ['Frau', 'die'], ['Kind', 'das'], ['Mädchen', 'das'], ['Hund', 'der'], ['Katze', 'die']]) {
    assert.equal(rule.qs.find(exercise => noun(exercise) === de)?.[1], article, de);
  }
  // Positions of the original A1 nouns stay fixed so unfinished rounds resume in place.
  assert.deepEqual(rule.qs.slice(0, 22).map(noun), WORDS.filter(word => word.pos === 'noun').slice(0, 22).map(word => word.de.split(' ').slice(1).join(' ')));
  const later = rule.extra.map(noun);
  assert.ok(later.length >= 300);
  assert.ok(['Schwester', 'Bruder', 'Fahrrad', 'Wohnung', 'Baum'].every(de => later.includes(de)));
  const entries = [...rule.qs, ...rule.extra].map(entry);
  assert.equal(new Set(entries).size, entries.length, 'no article and noun pair repeats between rounds');
});

test('conjugation and sentence fixes stay correct', () => {
  const all = RULES.flatMap(rule => [...rule.qs, ...rule.extra]);
  assert.ok(all.every(([prompt]) => !/rasiern|informiern|konzentriern/.test(prompt)));
  const find = (id, prompt) => [...RULES.find(rule => rule.id === id).qs, ...RULES.find(rule => rule.id === id).extra].find(([text]) => text === prompt)?.[1];
  assert.equal(find('reflexive', 'Wir rasieren ___ jeden Morgen. (reflexive)'), 'uns');
  assert.equal(find('reflexive', 'Ich ärgere ___ über den Lärm. (reflexive)'), 'mich');
  assert.equal(find('reflexive', 'Lena und ich kümmern ___ um die Katze. (reflexive)'), 'uns');
  assert.equal(find('wordorder', 'Choose the question starting with “Wann”: Anna / möchte / Tee / trinken'), 'Wann möchte Anna Tee trinken?');
  assert.equal(find('modal', '___ ich hier rauchen? (be allowed to)'), 'Darf');
  assert.equal(find('perfect', 'Die Kinder ___ in den Park gelaufen. (Perfekt)') ?? find('perfect', 'Mein Bruder ___ in den Park gelaufen. (Perfekt)'), 'ist');
  assert.equal(find('because', 'Ich komme später, weil ___. (ich / muss / noch arbeiten)'), 'ich noch arbeiten muss');
});

test('grammar sentences vary their verbs and objects instead of repeating a few', () => {
  const rule = id => RULES.find(r => r.id === id).qs;
  const most = (items, pick) => Math.max(...Object.values(items.reduce((count, item) => { const k = pick(item); count[k] = (count[k] || 0) + 1; return count; }, {})));
  assert.ok(most(rule('present'), ([prompt]) => prompt.match(/ (\S+)___/)[1]) <= 2, 'present: each verb stem at most twice');
  assert.ok(new Set(rule('present').map(([prompt]) => prompt.match(/ (\S+)___/)[1])).size >= 55, 'present: at least 55 different verbs');
  assert.equal(new Set(rule('modal').map(([prompt]) => prompt.replace(/^.*?___ /, ''))).size, 80, 'modal: every activity is different');
  assert.ok(most(rule('accusative'), ([prompt]) => prompt.split(' ___ ')[0]) <= 2, 'accusative: frames are not reused');
  assert.ok(most(rule('local'), ([prompt]) => prompt.split(/ (in|auf|unter|neben|vor|hinter|über|an|zwischen|___) /)[0]) <= 2, 'local: objects change with the place');
  assert.ok(most(rule('reflexive'), ([prompt]) => prompt.split(' ')[1]) <= 3, 'reflexive: verbs are spread out');
  assert.equal(new Set(rule('separable').map(([prompt]) => prompt.match(/\((\p{L}+(?: \p{L}+)*)\)$/u)[1])).size >= 30, true, 'separable: 20 verbs with their meanings');
});

const nouns = WORDS.filter(word => word.pos === 'noun');
const nounByName = new Map(nouns.map(word => [word.de, word]));

function checkNoun({ id, de, nounForm, head, genderException }) {
  const [article, noun] = de.split(' ');
  // The original catalogue predates nounForm. New nouns must declare the intended use.
  if (id >= 1583 || nounForm !== undefined) {
    assert.ok(['singular', 'plural', 'male', 'female', 'femaleRole', 'diminutive'].includes(nounForm),
      `${de}: specify nounForm (see docs/practice.md)`);
  }
  if (nounForm === 'plural' || nounForm === 'female') assert.equal(article, 'die', de);
  if (nounForm === 'male') assert.equal(article, 'der', de);
  if (nounForm === 'femaleRole') assert.match(de, /^die .+in$/, de);
  if (nounForm === 'diminutive') assert.match(de, /^das .+(chen|lein)$/, de);
  // The broad -e rule already explains its many exceptions. Check narrower patterns individually.
  const cue = GENDER_CUES.find(([pattern,,,, form]) => !form && pattern.source !== 'e$' && pattern.test(noun));
  const exception = !head && (!nounForm || nounForm === 'singular') && cue && cue[1] !== article;
  if (exception) assert.equal(genderException, true, `${de}: check the article against “${cue[2]}”. Confirm a real exception with genderException: true`);
  else assert.equal(genderException, undefined, `${de}: unexpected genderException`);
  if (head !== undefined) {
    assert.ok(!nounForm || nounForm === 'singular', `${de}: use one article clue`);
    assert.ok(head && noun.length > head.length && noun.endsWith(head.toLowerCase()), `${de}: invalid head ${head}`);
    const last = nounByName.get(`${article} ${head}`);
    assert.ok(last && last.nounForm !== 'plural', `${de}: expected singular head ${article} ${head} in the vocabulary`);
  }
}

test('new nouns need a reviewed form and compound heads must match their article', () => {
  for (const word of nouns) checkNoun(word);
  const sample = { id: WORDS.length, de: 'das Gartenhaus' };
  assert.throws(() => checkNoun(sample), /nounForm/);
  checkNoun({ ...sample, nounForm: 'singular', head: 'Haus' });
  assert.throws(() => checkNoun({ ...sample, nounForm: 'singular', head: 'Garten' }), /invalid head/);
  assert.throws(() => checkNoun({ ...sample, de: 'die Gartenhaus', nounForm: 'singular', head: 'Haus' }), /singular head/);
  assert.throws(() => checkNoun({ ...sample, nounForm: 'plural' }));
  assert.throws(() => checkNoun({ ...sample, nounForm: 'femaleRole' }));
  const unusual = { id: WORDS.length, de: 'der Sprung', nounForm: 'singular' };
  assert.throws(() => checkNoun(unusual), /check the article/);
  checkNoun({ ...unusual, genderException: true });
});

test('spelling clues hold up against the vocabulary and plural banks', () => {
  for (const [pattern, article, clue,, form] of GENDER_CUES) {
    const matches = nouns.filter(word => (!form || word.nounForm === form) && pattern.test(word.de.slice(4)));
    const correct = matches.filter(word => word.de.startsWith(article + ' ')).length;
    assert.ok(correct > matches.length / 2, `${clue}: ${correct}/${matches.length}`);
    if (form) assert.equal(correct, matches.length, clue);
    if (clue.startsWith('Usually')) assert.ok(correct >= matches.length * 0.9, clue);
  }
  const plural = RULES.find(rule => rule.id === 'plural');
  const feminine = [...plural.qs, ...plural.extra].filter(([prompt]) => prompt.startsWith('Choose the plural of “die '));
  assert.ok(feminine.filter(([, answer]) => answer.endsWith('n')).length > feminine.length / 2);
});

test('ambiguous prompts specify the intended person, number or comparison', () => {
  const articles = RULES.find(rule => rule.id === 'articles').extra;
  for (const noun of ['Verwandte', 'Erwachsene', 'Jugendliche', 'Beamte']) {
    assert.ok(articles.some(([prompt]) => prompt.startsWith(`___ ${noun} (the male `)), noun);
  }
  assert.ok(articles.some(([prompt]) => prompt.startsWith('___ Möbel ') && prompt.includes('plural')));
  assert.ok(RULES.find(rule => rule.id === 'comparative').extra.some(([prompt]) => prompt.startsWith('Sprich bitte') && prompt.includes('comparative')));
});

test('retry hints use the task, even when one topic tests several skills', () => {
  const clue = (id, part) => {
    const rule = RULES.find(rule => rule.id === id);
    const [prompt, answer] = [...rule.qs, ...rule.extra].find(([text]) => text.includes(part));
    return retryHint(id, prompt, answer, 'form');
  };
  assert.match(clue('perfect', 'eingeschlafen.'), /change of place or state/);
  assert.match(clue('perfect', 'geblieben.'), /exception/);
  assert.match(clue('perfect', '(kaufen, Perfekt)'), /participle/);
  assert.match(clue('participle', '“studieren”'), /-ieren/);
  assert.match(clue('participle', '“verlieren”'), /inseparable/);
  assert.match(clue('modal', 'Du ___ Gitarre'), /English cue.*‑st with du/);
  assert.match(clue('plural', 'die Stadt'), /stem vowel and add/);
  assert.match(clue('plural', 'die Mutter'), /keep the ending/);
  assert.match(clue('articles', 'Fahrkarte'), /last noun/);
  assert.match(clue('articles', 'Käse'), /exception/);
  assert.match(clue('local', '(Wo?'), /case/);
  assert.match(clue('local', '(under;'), /preposition/);
  assert.match(clue('nominative', 'Which phrase'), /whole phrase/);
  assert.match(clue('comparative', 'am ___'), /already there/);
  assert.match(clue('comparative', 'comparison word'), /linking word/);
  assert.match(clue('comparative', 'Sprich bitte'), /volume/);
  assert.match(clue('present', 'lern___'), /just the ending/);
  assert.match(clue('articles', 'Brötchen'), /diminutive/);
  assert.equal(clue('articles', 'Apfel'), '');
  assert.equal(retryHint('unknown', 'Rewrite the sentence.', 'test', 'form'), '');
});

test('short rules apply to the missing part and stay absent without a useful pattern', () => {
  const tip = (id, part) => {
    const rule = RULES.find(rule => rule.id === id);
    const [prompt, answer] = [...rule.qs, ...rule.extra].find(([text]) => text.includes(part));
    return ruleTip(rule, prompt, answer);
  };
  assert.equal(tip('articles', 'Brötchen'), '');
  assert.equal(tip('sein', 'Ich ___'), '');
  assert.match(tip('present', 'Du arbeit___'), /extra e/);
  assert.match(tip('present', 'Du tanz___'), /just ‑t/);
  assert.match(tip('perfect', 'eingeschlafen.'), /change of place or state/);
  assert.match(tip('perfect', '(einkaufen, Perfekt)'), /separable prefix/);
  assert.match(tip('participle', '“studieren”'), /without ge-/);
  assert.match(tip('participle', '“verlieren”'), /Inseparable prefixes/);
  assert.match(tip('participle', '(verlieren, Perfekt)'), /Inseparable prefixes/);
  assert.match(tip('plural', 'der Apfel'), /same ending/);
  assert.match(tip('plural', 'das Hotel'), /borrowed/);
  assert.match(tip('plural', 'die Hand'), /Mutter and Tochter only take an umlaut.*Stadt, Nacht and Hand.*add ‑e/);
  assert.doesNotMatch(tip('plural', 'der Bus'), /Kuss|Küsse/);
  assert.match(tip('personal', 'Paul und ich'), /speaker/);
  assert.match(tip('wquestions', 'Drei.'), /wie viel \/ wie viele/);
  assert.match(tip('local', '(under;'), /unter dem Tisch/);
  assert.match(tip('prepositions', '___ halb acht'), /clock times/);
  assert.match(tip('prepositions', '___ fünf Uhr'), /endpoint/);
  assert.match(tip('prepositions', '___ das Haus herum'), /DOGFU/);
});

test('modal rules pair the English cue with the actual forms for every subject', () => {
  const rule = RULES.find(rule => rule.id === 'modal');
  for (const [prompt, answer] of [...rule.qs, ...rule.extra]) {
    const tip = ruleTip(rule, prompt, answer);
    const meaning = prompt.match(/\(([^)]+)\)$/)[1];
    assert.ok(tip.includes(`“${meaning}”`), prompt);
    assert.ok(tip.includes(` ${answer.toLowerCase()}`), prompt);
    if (/\bdu\b/i.test(prompt)) assert.ok(tip.includes(`du ${answer.toLowerCase()}`), prompt);
  }
});

test('gender tips explain articles from compounds and endings, and never contradict the answer', () => {
  assert.match(genderTip('Zeitung', 'die'), /^Usually ‑ung, .* → die\.$/);
  assert.equal(genderTip('Montag', 'der'), 'Weekdays, months and seasons → der.');
  assert.equal(genderTip('Wohnzimmer', 'das'), 'Wohn·zimmer: a compound noun takes the gender of its last part, das Zimmer.');
  assert.equal(genderTip('Mädchen', 'das'), 'Diminutives (small things): ‑chen, ‑lein → das.');
  assert.equal(genderTip('Name', 'der'), 'Exception: most nouns ending in ‑e are die, but this one is der.');
  assert.equal(genderTip('Schwein', 'das'), '', 'a false compound (Sch·wein) and a non-matching -in stay silent');
  assert.equal(genderTip('Beispiel', 'das'), '', 'Beispiel is not Bei + Spiel');
  for (const noun of ['Ausflug', 'Aufzug']) assert.doesNotMatch(genderTip(noun, 'der'), /compound/, noun);
  assert.equal(genderTip('Medizin', 'die'), '', 'a matching spelling alone cannot establish a female role');
  assert.equal(genderTip('Zeichen', 'das'), '', 'a matching spelling alone cannot establish a diminutive');
  assert.match(genderTip('Lehrerin', 'die'), /female roles/);
  assert.match(genderTip('Moment', 'der'), /^Exception: .*‑ment.*das.*der\.$/);
  assert.match(genderTip('Knie', 'das'), /^Exception: .*‑ie.*die.*das\.$/);
  let explained = 0;
  for (const { de, head } of nouns) {
    const [article, noun] = de.split(' ');
    const tip = genderTip(noun, article);
    assert.equal(tip.includes('·'), Boolean(head), de);
    if (tip && !tip.startsWith('Exception')) explained++;
    assert.equal(genderTip(noun, article[0].toUpperCase() + article.slice(1)), tip, `capitalized article for ${noun}`);
    assert.ok(!tip || tip.endsWith(`this one is ${article}.`) || tip.endsWith(`→ ${article}.`) || tip.includes(`last part, ${article} `), `${article} ${noun}: ${tip}`);
  }
  assert.ok(explained >= nouns.length * 0.4, 'clues explain at least 40% of nouns');
});
