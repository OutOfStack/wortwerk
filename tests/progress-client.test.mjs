import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { WORDS, VOCABULARY_VERSION, meaningCue } from '../public/vocabulary.js';
import * as levels from '../shared/levels.ts';
import * as grammar from '../shared/grammar-progress.ts';
import { RULES } from '../public/grammar.js';
import { articleQuestion } from '../public/grammar-extra.js';
import { THEORY, genderTip, retryHint, ruleTip } from '../public/grammar-theory.js';
import { GRAMMAR_EN } from '../public/grammar-translations.js';
import { topicIcon } from '../public/topic-icons.js';
import { pickScene, scenePrompt, SCENES } from '../public/scenes.js';
import * as wordReviews from '../shared/word-reviews.ts';
import * as learning from '../shared/browser.ts';
import { UNITS, UNIT_SIZES, UNIT_WORDS_ASKED, germanKey, acceptsSentence } from '../public/units.js';
import { LESSONS } from '../public/practice.js';

const source = (await readFile('public/app.js', 'utf8')).replace(/^import [^;]+ from '\.\/(vocabulary|learning|grammar|grammar-theory|grammar-translations|topic-icons|scenes|units|practice)\.js';\r?\n/gm, '');
const empty = () => ({ xp: 0, xpVersion: 2, vocabularyVersion: VOCABULARY_VERSION, knownWordIds: [], answered: 0, correct: 0, wordMastery: {}, grammarVersion: 3, grammarProgress: {}, streak: 1, sound: true, activity: [0,0,0,0,0,0,0] });
const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', email: 'alice@example.test' };
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const settle = () => new Promise(resolve => setImmediate(resolve));

test('expanded vocabulary retains legacy progress identities and has valid unique entries', async () => {
  const legacy = JSON.parse(await readFile('tests/legacy-word-ids.json', 'utf8'));
  for (const { id, de } of legacy) assert.equal(WORDS.find(word => word.id === id)?.de, de);
  assert.equal(new Set(WORDS.map(word => word.id)).size, WORDS.length);
  assert.equal(new Set(WORDS.map(word => word.de)).size, WORDS.length);
  assert.ok(WORDS.length >= 1583, 'keep the original catalogue when appending words');
  assert.ok(WORDS.slice(1000).every((word, i) => word.id === 1000 + i), 'new words append new IDs');
  for (const word of WORDS) {
    assert.ok(Number.isInteger(word.id) && word.id >= 0);
    assert.ok(['A1', 'A2'].includes(word.level));
    assert.ok(['noun', 'verb', 'adjective', 'adverb', 'conjunction', 'preposition', 'pronoun', 'numeral'].includes(word.pos));
    for (const text of [word.de, word.en, word.topic]) assert.ok(text.trim() && text === text.normalize('NFC').trim(), word.de);
    if (word.pos === 'noun') assert.match(word.de, /^(der|die|das) \p{Lu}\S*$/u, word.de);
    else assert.ok(!word.nounForm && !word.head && !/^(der|die|das) /.test(word.de), word.de);
  }
});

test('all nouns get consistent article questions and retry hints, including nouns outside the grammar deck', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const wordForm = app.evaluate('wordForm');
  for (const word of WORDS.filter(word => word.pos === 'noun')) {
    const [article, noun] = word.de.split(' ');
    const card = wordForm(word, 5);
    const [prompt, answer, distractors] = articleQuestion(word);
    assert.equal(card.prompt, `___ ${noun}`, word.de);
    assert.equal(card.answer, article, word.de);
    assert.equal(answer.toLowerCase(), article, prompt);
    assert.equal(new Set([answer, ...distractors].map(germanKey)).size, 4, prompt);
    assert.equal(prompt, `${card.prompt} (the ${card.hint})`, word.de);
    const hint = retryHint('articles', prompt, answer, 'article');
    assert.equal(Boolean(hint), Boolean(genderTip(noun, article)), word.de);
    assert.doesNotMatch(hint, /\b(der|die|das|den)\b/i, prompt);
    if (word.nounForm === 'plural') {
      assert.match(card.hint, /plural/, word.de);
      assert.match(hint, /plural/, word.de);
    }
    if (['male', 'female'].includes(word.nounForm)) {
      assert.ok(card.hint.startsWith(word.nounForm + ' '), word.de);
      assert.match(hint, /who/, word.de);
    }
    if (word.head) assert.match(hint, /last noun/, word.de);
    if (card.hint !== word.en) {
      for (const step of [1, 2, 3, 4, 6]) assert.equal(wordForm(word, step).prompt, card.hint, word.de);
    }
  }
});

test('every word has four distinct choices of the same part of speech and one correct meaning', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  for (const word of WORDS) {
    const question = app.evaluate(`wordForm(WORDS.find(word=>word.id===${word.id}),0)`);
    assert.equal(question.kind, 'choice', word.de);
    assert.equal(question.opts.length, 4, word.de);
    assert.equal(question.opts.filter(option => option === word.en).length, 1, word.de);
    const meanings = question.opts.flatMap(option => option.split(' / ').map(value => value.toLowerCase()));
    assert.equal(new Set(meanings).size, meanings.length, word.de);
    for (const option of question.opts) {
      assert.ok(WORDS.some(other => other.en === option && other.pos === word.pos), `${word.de}: ${option}`);
    }
  }
});

test('distractors prefer the topic and level, including verbs inside themed topics', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  for (const de of ['der Apfel', 'umsteigen', 'schwimmen', 'groß']) {
    const word = WORDS.find(word => word.de === de);
    const opts = app.evaluate(`wordChoices(WORDS.find(word=>word.id===${word.id}))`);
    for (const option of opts) {
      assert.ok(WORDS.some(other => other.en === option && other.pos === word.pos && other.topic === word.topic && other.level === word.level));
    }
  }
  const sparse = app.evaluate("wordForm({id:9999,de:'ich',en:'I',pos:'interjection',topic:'Sparse',level:'A1'},0)");
  assert.equal(sparse.kind, 'type', 'never pad a small category with unrelated word types');
});

test('shuffling preserves entries and choices vary without changing the source pool', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate('const pool=[1,2,3,4]; const originalRandom=Math.random; Math.random=()=>0;');
  assert.equal(JSON.stringify(app.evaluate('shuffle(pool)')), '[2,3,4,1]');
  assert.equal(JSON.stringify(app.evaluate('pool')), '[1,2,3,4]');
  const first = JSON.stringify(app.evaluate('wordChoices(WORDS[0])'));
  app.evaluate('Math.random=()=>0.99');
  assert.notEqual(JSON.stringify(app.evaluate('wordChoices(WORDS[0])')), first);
  app.evaluate('Math.random=originalRandom');
});

test('six correct recalls retire a word, incorrect and duplicate answers do not advance it', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate('state=structuredClone(defaultState)');
  const prepare = "session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'type',answer:WORDS[2].de,word:WORDS[2]}}";
  for (let i=0;i<5;i++) {
    app.evaluate(prepare + ";answer('KASE');answer('KASE')");
    assert.equal(app.evaluate('wordCorrect(WORDS[2])'), i+1);
  }
  assert.equal(app.evaluate('pendingWords([WORDS[2]]).length'), 1);
  app.evaluate(prepare + ";answer('Brot')");
  assert.equal(app.evaluate('wordCorrect(WORDS[2])'), 5);
  app.evaluate(prepare + ";answer('kaese')");
  assert.equal(app.evaluate('wordCorrect(WORDS[2])'), 6);
  assert.equal(app.evaluate('pendingWords([WORDS[2]]).length'), 0);
  assert.equal(JSON.parse(app.storage.get('wortwerk-guest-progress')).wordCorrectCounts['2'], 6);
  assert.match(app.elements.get('#feedback').innerHTML, /Learned!/);
  app.evaluate('startWords([WORDS[2]])');
  assert.equal(app.evaluate('session'), null);
  assert.match(app.elements.get('#content').innerHTML, /All words complete/);
});

test('saved learned words are excluded after account reload and short rounds keep their selection', async () => {
  // Counts of 7 and 8 were saved under the earlier eight-answer target.
  const progress = { ...empty(), wordCorrectCounts: { '0': 8, '1': 4, '2': 7 } };
  const app = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress, revision: 4 }));
  await settle();
  assert.equal(app.evaluate('wordCorrect(WORDS[0])'), 6);
  assert.equal(app.evaluate('wordCorrect(WORDS[2])'), 6);
  app.evaluate('startWords([WORDS[0],WORDS[1],WORDS[2]])');
  assert.equal(app.evaluate('session.items.length'), 1);
  assert.equal(app.evaluate('session.items[0].id'), 1);
  assert.equal(app.evaluate('session.current.kind'), 'type');
  app.evaluate('finishSession()');
  app.elements.get('#again').onclick();
  assert.equal(app.evaluate('session.items.length'), 1);
  assert.equal(app.evaluate('session.items[0].id'), 1);
});

test('I know this works in every vocabulary mode without rewarding or recording an answer', async () => {
  for (const count of [0, 1, 2]) {
    const app = boot(async () => response({ user: null }), { ...empty(), wordCorrectCounts: { '0': count } });
    await settle();
    app.evaluate('startWords([WORDS[0]])');
    assert.match(app.elements.get('#content').innerHTML, /I know this/);
    app.elements.get('#knowWord').onclick();
    app.evaluate("markWordKnown();answer(session.current.answer)");
    assert.equal(app.evaluate('state.xp'), 0);
    assert.equal(app.evaluate('state.answered'), 0);
    assert.equal(app.evaluate('state.correct'), 0);
    assert.equal(app.evaluate('state.activity.reduce((a,b)=>a+b,0)'), 0);
    assert.equal(app.evaluate('wordCorrect(WORDS[0])'), count);
    assert.equal(app.evaluate('pendingWords([WORDS[0]]).length'), 0);
    assert.equal(app.evaluate('session.skipped'), 1);
    const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
    assert.deepEqual(saved.knownWordIds, ['0']);
    assert.equal(saved.vocabularyVersion, VOCABULARY_VERSION);
    app.elements.get('#next').onclick();
    assert.match(app.elements.get('#content').innerHTML, /1 marked known/);
    assert.doesNotMatch(app.elements.get('#content').innerHTML, /NaN|Infinity/);
    const reloaded = boot(async () => response({ user: null }), saved);
    await settle();
    assert.equal(reloaded.evaluate('pendingWords([WORDS[0]]).length'), 0);
    reloaded.evaluate("restoreWord('0')");
    assert.equal(reloaded.evaluate('pendingWords([WORDS[0]]).length'), 1);
    assert.equal(reloaded.evaluate('wordCorrect(WORDS[0])'), count);
    assert.deepEqual(JSON.parse(reloaded.storage.get('wortwerk-guest-progress')).knownWordIds, []);
  }
});

test('known words are account-specific and restoration saves to the account', async () => {
  const posts = [];
  const progress = { ...empty(), knownWordIds: ['0', '999'], wordCorrectCounts: { '0': 3 } };
  const app = boot(async (path, init) => {
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); return response({ saved: true, revision: 5 }); }
    return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress, revision: 4 });
  }, { ...empty(), knownWordIds: ['1'] });
  await settle();
  assert.equal(app.evaluate('isWordKnown(WORDS[1])'), false, 'guest exclusions never leak into an account');
  assert.equal(app.evaluate('pendingWords([WORDS[0],WORDS[999]]).length'), 0);
  app.evaluate('renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /Words marked known \(2\)/);
  assert.match(app.elements.get('#content').innerHTML, /data-restore-word="999"/);
  app.evaluate("restoreWord('0')");
  await settle();
  assert.deepEqual(posts[0].progress.knownWordIds, ['999']);
  assert.equal(posts[0].progress.wordCorrectCounts['0'], 3);
  assert.equal(app.evaluate('pendingWords([WORDS[0]]).length'), 1);
});

test('mixed rounds exclude marked-known words from accuracy and reject marking after an answer', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('startWords([WORDS[0],WORDS[1]]);markWordKnown()');
  app.elements.get('#next').onclick();
  app.evaluate('answer(session.current.answer);markWordKnown()');
  assert.equal(app.evaluate('state.knownWordIds.length'), 1);
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /1\/1 correct<\/strong> · \+1 XP/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /%/, 'round summaries use plain counts');
  assert.equal(app.evaluate('state.xp'), 1);
});

test('vocabulary accepts optional articles, case and alternative umlaut spellings; grammar still checks articles', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("session={type:'words',current:{kind:'type',answer:'der Käse',word:{de:'der Käse',en:'cheese'}}}");
  for (const value of ['käse', 'KASE', 'kaese', 'DER KÄSE', '  der   kase  ', 'Ka\u0308se']) {
    assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), true, value);
  }
  for (const value of ['', 'der', 'kaffee', 'kas']) assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), false, value);
  app.evaluate("session.current.answer='die Straße'");
  assert.equal(app.evaluate("matchesAnswer('STRASSE')"), true);
  app.evaluate("session.current.answer='gemütlich'");
  assert.equal(app.evaluate("matchesAnswer('gemutlich')"), true);
  assert.equal(app.evaluate("matchesAnswer('gemuetlich')"), true);
  app.evaluate("session={type:'grammar',current:{answer:'der'}}");
  assert.equal(app.evaluate("matchesAnswer('der')"), true);
  assert.equal(app.evaluate("matchesAnswer('die')"), false);
  assert.equal(app.evaluate("matchesAnswer('das')"), false);
  assert.equal(app.evaluate("matchesAnswer('')"), false);
});

test('vocabulary feedback always shows the full German word and translation', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  for (const kind of ['type', 'letters', 'choice']) {
    app.evaluate(`session={type:'words',current:{kind:${JSON.stringify(kind)},answer:'Käse',word:{de:'der Käse',en:'cheese'}}}`);
    for (const correct of [true, false]) {
      const feedback = app.evaluate(`answerFeedback(${correct})`);
      assert.match(feedback, /der Käse/);
      assert.match(feedback, /cheese/);
    }
  }
});
function boot(fetch, guestProgress = { ...empty(), xp: 555 }, windowExtras = {}, stored = {}, options = {}) {
  const elements = new Map();
  const element = () => ({
    children: [], label: '', innerHTML: '', classList: { add() {}, remove() {}, toggle() {} },
    style: { setProperty() {} }, setAttribute() {}, replaceChildren() {}, prepend() {},
    get textContent() { return this.label; },
    set textContent(value) { this.label = value; this.innerHTML = ''; this.children = []; },
    append(child) { this.children.push(child); },
  });
  const storage = options.storage ?? new Map([['wortwerk-progress', JSON.stringify({ ...empty(), xp: 99999 })], ['wortwerk-guest-progress', JSON.stringify(guestProgress)], ...Object.entries(stored)]);
  const context = vm.createContext({
    structuredClone, TextEncoder, setTimeout, clearTimeout, fetch, crypto: 'crypto' in options ? options.crypto : { randomUUID }, confirm: options.confirm,
    ...learning, RULES, THEORY, genderTip, retryHint, ruleTip, meaningCue, GRAMMAR_EN, topicIcon, pickScene, scenePrompt, SCENES, VOCABULARY_VERSION,
    UNITS, UNIT_SIZES, UNIT_WORDS_ASKED, germanKey, acceptsSentence, LESSONS,
    document: { querySelector: s => { if (!elements.has(s)) elements.set(s, element()); return elements.get(s); }, querySelectorAll: () => [], createElement: element },
    localStorage: { get length() { return storage.size; }, key: i => [...storage.keys()][i], getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    window: { addEventListener() {}, Audio: recordingPlayer().Audio, ...windowExtras }, location: { assign() {} },
  });
  vm.runInContext(`const WORDS=${JSON.stringify(WORDS)};\n${source}`, context);
  return { evaluate: code => vm.runInContext(code, context), elements, storage };
}

test('deletion removes only matching offline copies, drafts and unfinished rounds', async () => {
  const app = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: null, revision: 0 }));
  await settle();
  app.elements.get('#helpBtn').onclick();
  assert.match(app.elements.get('#content').innerHTML, /href="\/sign-in\?delete">Delete account/);
  const mine = JSON.stringify({ account: user, dirty: true });
  const other = JSON.stringify({ account: { id: 'other' }, dirty: true });
  const pointer = 'wortwerk-account-draft:first';
  const keep = new Map([
    ['wortwerk-guest-progress', app.storage.get('wortwerk-guest-progress')],
    ['wortwerk-session:guest', 'guest'], ['wortwerk-session:other', 'other'],
    ['wortwerk-account-draft:other', other],
  ]);
  for (const [key, value] of keep) app.storage.set(key, value);
  for (const key of [pointer, 'wortwerk-account-draft:second', 'wortwerk-account-progress', 'wortwerk-session:' + user.id]) {
    app.storage.set(key, mine);
  }
  const tab = new Map([['wortwerk-active-draft', pointer]]);
  const browser = { localStorage: app.evaluate('localStorage'), sessionStorage: { getItem: k => tab.get(k), removeItem: k => tab.delete(k) } };
  assert.equal(learning.clearAccountData(user.id, browser), true);
  assert.equal(tab.size, 0);
  for (const [key, value] of keep) assert.equal(app.storage.get(key), value);
  assert.deepEqual([...app.storage.keys()].filter(k => k.startsWith('wortwerk-account-')), ['wortwerk-account-draft:other']);
  assert.equal(app.storage.has('wortwerk-session:' + user.id), false);
});

test('large progress saves avoid the browser keepalive body limit', async () => {
  const posts = [];
  const app = boot(async (path, init) => {
    if (init?.method !== 'POST') return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 0 });
    posts.push(init);
    return response({ saved: true, revision: posts.length });
  });
  await settle();
  await app.evaluate('save();flushProgress()');
  await app.evaluate("state.answerLog=Array.from({length:LOG_LIMIT},(_,i)=>logEntry(Date.now(),'g','sein',true,0,String(i).padStart(8,'0')));save();flushProgress()");
  assert.ok(Buffer.byteLength(posts[1].body) > 65536);
  assert.deepEqual(posts.map(post => post.keepalive), [true, false]);
});

test('account progress never imports guest or legacy browser progress', async () => {
  const app = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: null, revision: 0 }));
  await settle();
  assert.equal(app.evaluate('state.xp'), 0);
  assert.equal(app.evaluate('ready'), true);
});

test('failed cloud load blocks exercises instead of overwriting saved progress', async () => {
  let posts = 0;
  const app = boot(async (path, init) => { if (init?.method === 'POST') posts++; return path === '/api/auth/me' ? response({ user }) : response({ error: 'Unavailable' }, 503); });
  await settle();
  assert.equal(app.evaluate('ready'), false);
  app.evaluate('go("words")');
  assert.match(app.elements.get('#content').innerHTML, /Unable to load/);
  assert.equal(posts, 0);
});

test('saves are serialized and preserve the newest answer during an in-flight save', async () => {
  const posts = [];
  let release;
  const app = boot(async (path, init) => {
    if (init?.method !== 'POST') return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 3 });
    posts.push(JSON.parse(init.body));
    if (posts.length === 1) return await new Promise(resolve => { release = () => resolve(response({ saved: true, revision: 4 })); });
    return response({ saved: true, revision: 5 });
  });
  await settle();
  app.evaluate('state.xp=10; save(); state.xp=20; save();');
  assert.equal(posts.length, 1);
  release();
  await app.evaluate('flushProgress()');
  assert.equal(posts.length, 2);
  assert.equal(posts[0].revision, 3);
  assert.equal(posts[1].revision, 4);
  assert.equal(posts[1].progress.xp, 20);
  assert.equal(app.evaluate('dirty'), false);
});

test('an account-switch conflict preserves unsaved work and stops further writes', async () => {
  let posts = 0;
  const app = boot(async (path, init) => {
    if (init?.method === 'POST') { posts++; return response({ error: 'Account changed. Reload.' }, 409); }
    return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 1 });
  });
  await settle();
  app.evaluate('state.xp=10;save()');
  await app.evaluate('flushProgress()');
  assert.equal(app.evaluate('dirty'), true);
  assert.equal(app.evaluate('syncBlocked'), true);
  assert.equal(app.evaluate('state.xp'), 10);
  assert.match(app.elements.get('#syncStatus').textContent, /unsaved progress remains/);
  assert.equal(app.elements.get('#syncStatus').children.length, 0);
  await app.evaluate('flushProgress()');
  assert.equal(posts, 1);
});

const deviceCopy = (progress, extra = {}) => ({ 'wortwerk-account-progress': JSON.stringify({ account: user, revision: 3, dirty: false, state: progress, ...extra }) });
const drafts = app => [...app.storage.entries()].filter(([key]) => key.startsWith('wortwerk-account-draft:')).map(([,value]) => JSON.parse(value));
const offline = () => Promise.reject(new TypeError('Failed to fetch'));

test('signed-in progress opens offline from the device copy and keeps unsent answers on the device', async () => {
  const app = boot(offline, undefined, {}, deviceCopy({ ...empty(), xp: 40 }));
  await settle();
  assert.equal(app.evaluate('ready'), true);
  assert.equal(app.evaluate('account.id'), user.id);
  assert.equal(app.evaluate('state.xp'), 40);
  assert.match(app.elements.get('#syncStatus').textContent, /offline/);
  app.evaluate('state.xp=50;save()');
  await app.evaluate('flushProgress()');
  const [copy] = drafts(app);
  assert.equal(copy.dirty, true);
  assert.equal(copy.state.xp, 50);
  assert.equal(app.evaluate('syncBlocked'), false);
  assert.match(app.elements.get('#syncStatus').textContent, /on this device/);
});

test('an offline launch without a device copy explains instead of loading guest progress', async () => {
  const app = boot(offline);
  await settle();
  assert.equal(app.evaluate('ready'), false);
  assert.match(app.elements.get('#syncStatus').textContent, /offline/);
});

test('a stale legacy draft is not uploaded after reload; choosing the account copy makes no write', async () => {
  const posts = [];
  let accepts = false, failLoad = false;
  const app = boot(async (path, init) => {
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); return response({ saved: true, revision: 8 }); }
    if (path === '/api/auth/me') return response({ user });
    return failLoad ? response({}, 503) : response({ userId: user.id, progress: { ...empty(), xp: 900 }, revision: 7 });
  }, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }), { confirm: () => accepts });
  await settle();
  assert.equal(app.evaluate('state.xp'), 60);
  assert.equal(app.evaluate('revision'), 3);
  assert.equal(app.evaluate('syncBlocked'), true);
  assert.match(app.elements.get('#syncStatus').textContent, /not overwritten/);
  const accountButton = () => app.elements.get('#syncStatus').children.find(button => button.textContent === 'Use account progress');
  assert.deepEqual(app.elements.get('#syncStatus').children.map(button => button.textContent), ['Download local copy', 'Use account progress', 'Keep this device’s progress']);
  await accountButton().onclick();
  assert.equal(app.evaluate('state.xp'), 60, 'cancelling does not clear local work');
  accepts = true;
  failLoad = true;
  await accountButton().onclick();
  assert.equal(app.evaluate('state.xp'), 60, 'a failed download of account progress does not clear local work');
  assert.equal(JSON.parse(app.storage.get('wortwerk-account-progress')).dirty, true);
  failLoad = false;
  await accountButton().onclick();
  assert.equal(app.evaluate('state.xp'), 900);
  assert.equal(app.evaluate('revision'), 7);
  assert.equal(app.evaluate('dirty'), false);
  assert.equal(app.storage.has('wortwerk-account-progress'), false);
  assert.equal(posts.length, 0);
});

test('a live 409 retains both snapshots, even after reloading the losing tab', async () => {
  const posts = [];
  let saved = { userId: user.id, progress: { ...empty(), xp: 40 }, revision: 3 };
  const fetch = async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    const post = JSON.parse(init.body);
    posts.push(post);
    return response({ error: 'Progress changed in another tab or device.' }, 409);
  };
  const first = boot(fetch);
  await settle();
  saved = { ...saved, revision: 9, progress: { ...empty(), xp: 900 } };
  first.evaluate('state.xp=45;save()');
  await first.evaluate('flushProgress()');
  assert.match(first.elements.get('#syncStatus').textContent, /not overwritten/);
  assert.equal(drafts(first)[0].revision, 3);
  assert.equal(drafts(first)[0].state.xp, 45);
  const reloaded = boot(fetch, undefined, {}, {}, { storage: first.storage });
  await settle();
  assert.equal(reloaded.evaluate('state.xp'), 45);
  assert.equal(reloaded.evaluate('revision'), 3);
  assert.equal(reloaded.evaluate('dirty'), true);
  assert.deepEqual(posts.map(post => post.revision), [3]);
  assert.equal(saved.progress.xp, 900);
});

test('offline answers do not overwrite newer progress after reconnecting', async () => {
  const posts = [];
  let online = false;
  const app = boot(async (path, init) => {
    if (!online) throw new TypeError('Failed to fetch');
    if (init?.method !== 'POST') return response({ userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 });
    posts.push(JSON.parse(init.body));
    return response({ error: 'Progress changed in another tab or device.' }, 409);
  }, undefined, {}, deviceCopy({ ...empty(), xp: 40 }));
  await settle();
  app.evaluate('state.xp=45;save()');
  await app.evaluate('flushProgress()');
  online = true;
  await app.evaluate('reconnect()');
  assert.deepEqual(posts.map(post => post.revision), [3]);
  assert.equal(app.evaluate('dirty'), true);
  assert.equal(app.evaluate('revision'), 3);
  assert.equal(drafts(app)[0].state.xp, 45);
  assert.equal(JSON.parse(app.storage.get('wortwerk-account-cache')).state.xp, 900);
  assert.match(app.elements.get('#syncStatus').textContent, /not overwritten/);
});

test('unsent answers reopen and sync normally when the account revision has not changed', async () => {
  const offlineTab = boot(offline, undefined, {}, deviceCopy({ ...empty(), xp: 40 }));
  await settle();
  offlineTab.evaluate('state.xp=50;save()');
  await offlineTab.evaluate('flushProgress()');
  const posts = [];
  const reopened = boot(async (path, init) => {
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); return response({ saved: true, revision: 4 }); }
    return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: { ...empty(), xp: 40 }, revision: 3 });
  }, undefined, {}, {}, { storage: offlineTab.storage });
  await settle();
  assert.deepEqual(posts.map(post => [post.revision, post.progress.xp]), [[3, 50]]);
  assert.equal(reopened.evaluate('dirty'), false);
  assert.equal(drafts(reopened).length, 0);
});

test('saving from another tab does not erase the first tab’s pending work', async () => {
  let saved = { userId: user.id, progress: empty(), revision: 3 };
  const fetch = async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    const post = JSON.parse(init.body);
    if (post.progress.xp === 45) return offline();
    saved = { ...saved, progress: post.progress, revision: 4 };
    return response({ saved: true, revision: 4 });
  };
  const left = boot(fetch);
  const right = boot(fetch, undefined, {}, {}, { storage: left.storage });
  await settle();
  left.evaluate('state.xp=45;save()');
  await left.evaluate('flushProgress()');
  right.evaluate('state.xp=50;save()');
  await right.evaluate('flushProgress()');
  assert.equal(saved.progress.xp, 50);
  assert.deepEqual(drafts(left).map(copy => [copy.revision, copy.state.xp]), [[3, 45]]);
});

test('a failed account write never imports a draft belonging to another account', async () => {
  const posts = [];
  const other = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', email: 'bob@example.test' };
  const app = boot(async (path, init) => {
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); return response({ error: 'Cannot save.' }, 503); }
    return response(path === '/api/auth/me' ? { user: other } : { userId: other.id, progress: { ...empty(), xp: 90 }, revision: 3 });
  }, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }));
  await settle();
  assert.equal(app.evaluate('state.xp'), 90);
  assert.equal(posts.length, 0);
  app.evaluate('state.xp=91;save()');
  await app.evaluate('flushProgress()');
  assert.equal(posts[0].userId, other.id);
  assert.equal(JSON.parse(app.storage.get('wortwerk-account-progress')).state.xp, 60);
  assert.equal(drafts(app)[0].state.xp, 91);
});

// Web Locks stand-in shared by simulated tabs: a lock stays held until the test releases it.
const lockManager = (beforeGrant = () => {}) => {
  const held = new Set();
  return { held, request(name, options, callback) {
    if (held.has(name)) return Promise.resolve(options.ifAvailable ? callback(null) : new Promise(() => {}));
    beforeGrant(name); held.add(name); callback({ name }); return new Promise(() => {});
  } };
};
const conflictButton = (app, label) => app.elements.get('#syncStatus').children.find(button => button.textContent === label);

test('a draft fingerprint from the JavaScript client still matches only its own save', () => {
  const progress = {
    xp: 123, xpVersion: 2, vocabularyVersion: 3, knownWordIds: [], answered: 0, correct: 0,
    wordMastery: {}, wordCorrectCounts: {}, grammarVersion: 6, grammarProgress: {}, grammarReviews: {},
    wordCards: {}, lessonBest: {}, streak: 1, sound: true, activity: [0, 0, 0, 0, 0, 0, 0],
  };
  const sent = { revision: 3, hashes: ['1hxbd8m.12en32n'] };
  assert.deepEqual(learning.noteSend(null, 3, progress), sent);
  assert.equal(learning.landed(sent, { revision: 4, progress }), true);
  assert.equal(learning.landed(sent, { revision: 5, progress }), false);
  assert.equal(learning.landed(sent, { revision: 4, progress: { ...progress, xp: 124 } }), false);
});

test('a v5 draft resumes after a lost response and only sends later answers at the upgraded revision', async () => {
  const saved = { ...learning.defaultState, vocabularyVersion: 3, grammarVersion: 5, xp: 45 };
  const sent = { revision: 3, hashes: ['wewsmq.hcflv4'] };
  assert.deepEqual(learning.noteSend(null, 3, saved), sent);
  const latest = { userId: user.id, revision: 4, progress: learning.upgradeProgress(saved), storedHash: sent.hashes[0] };
  for (const xp of [45, 46]) {
    const posts = [];
    const app = boot(async (path, init) => {
      if (path === '/api/auth/me') return response({ user });
      if (init?.method !== 'POST') return response(latest);
      posts.push(JSON.parse(init.body));
      return response({ saved: true, revision: 5 });
    }, undefined, {}, {
      'wortwerk-account-draft:v5': JSON.stringify({ account: user, revision: 3, dirty: true, state: { ...saved, xp }, sent }),
    });
    await settle();
    await app.evaluate('flushProgress()');
    assert.equal(app.evaluate('conflict'), false);
    assert.equal(drafts(app).length, 0);
    assert.deepEqual(posts, xp === 45 ? [] : [{ userId: user.id, revision: 4, progress: { ...latest.progress, xp } }]);
  }
});

test('a save that lands after the tab closed is not reported as a conflict on the next launch', async () => {
  for (const extra of [false, true]) {
    let saved = { userId: user.id, progress: empty(), revision: 3 };
    const posts = [];
    const fetch = async (path, init) => {
      if (path === '/api/auth/me') return response({ user });
      if (init?.method !== 'POST') return response(saved);
      const post = JSON.parse(init.body);
      posts.push(post);
      if (post.revision !== saved.revision) return response({ error: 'Progress changed in another tab or device.' }, 409);
      saved = { ...saved, progress: post.progress, revision: saved.revision + 1 };
      // The first save reaches the server, but the tab closes before the response arrives.
      return posts.length === 1 ? new Promise(() => {}) : response({ saved: true, revision: saved.revision });
    };
    const closed = boot(fetch);
    await settle();
    closed.evaluate('state.xp=45;save()');
    if (extra) closed.evaluate('state.xp=46;save()');
    await settle();
    const reopened = boot(fetch, undefined, {}, {}, { storage: closed.storage });
    await settle();
    await reopened.evaluate('flushProgress()');
    assert.equal(reopened.evaluate('conflict'), false);
    assert.equal(reopened.evaluate('dirty'), false);
    assert.equal(saved.progress.xp, extra ? 46 : 45, 'answers given during the lost response are still sent');
    assert.equal(drafts(reopened).length, 0);
    assert.equal(posts.length, extra ? 2 : 1, 'progress the account already has is not sent again');
    assert.equal(saved.revision, extra ? 5 : 4);
  }
});

test('a save whose response was lost is recognised when the retry is refused', async () => {
  let saved = { userId: user.id, progress: empty(), revision: 3 };
  let drop = true;
  const fetch = async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    const post = JSON.parse(init.body);
    if (post.revision !== saved.revision) return response({ error: 'Progress changed in another tab or device.' }, 409);
    saved = { ...saved, progress: post.progress, revision: saved.revision + 1 };
    if (drop) { drop = false; throw new TypeError('Failed to fetch'); }
    return response({ saved: true, revision: saved.revision });
  };
  const app = boot(fetch);
  await settle();
  app.evaluate('state.xp=45;save()');
  await app.evaluate('flushProgress()');
  app.evaluate('state.xp=46;save()');
  await app.evaluate('flushProgress()');
  assert.equal(app.evaluate('conflict'), false);
  assert.equal(app.evaluate('dirty'), false);
  assert.equal(saved.revision, 5);
  assert.equal(saved.progress.xp, 46);
});

test('a new tab leaves a draft alone while the tab that owns it is still open', async () => {
  const locks = lockManager();
  const saved = { userId: user.id, progress: empty(), revision: 3 };
  const posts = [];
  const fetch = async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); throw new TypeError('Failed to fetch'); }
    return response(saved);
  };
  const owner = boot(fetch, undefined, { navigator: { locks } });
  await settle();
  owner.evaluate('state.xp=45;save()');
  await owner.evaluate('flushProgress()');
  const second = boot(fetch, undefined, { navigator: { locks } }, {}, { storage: owner.storage });
  await settle();
  assert.equal(second.evaluate('state.xp'), 0);
  assert.equal(second.evaluate('dirty'), false);
  // Once the owner closes, its lock is gone and the next tab takes over the unsent work.
  locks.held.delete(owner.evaluate('localDraftKey'));
  const third = boot(fetch, undefined, { navigator: { locks } }, {}, { storage: owner.storage });
  await settle();
  assert.equal(third.evaluate('state.xp'), 45);
  assert.equal(third.evaluate('dirty'), true);
});

test('keeping this device’s progress replaces the newer account copy', async () => {
  let saved = { userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 };
  const posts = [];
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    const post = JSON.parse(init.body);
    posts.push(post);
    if (post.revision !== saved.revision) return response({ error: 'Progress changed in another tab or device.' }, 409);
    saved = { ...saved, progress: post.progress, revision: saved.revision + 1 };
    return response({ saved: true, revision: saved.revision });
  }, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }), { confirm: () => true });
  await settle();
  assert.equal(app.evaluate('conflict'), true);
  await conflictButton(app, 'Keep this device’s progress').onclick();
  assert.deepEqual(posts.map(post => [post.revision, post.progress.xp]), [[9, 60]]);
  assert.equal(saved.progress.xp, 60);
  assert.equal(app.evaluate('conflict'), false);
  assert.equal(app.evaluate('dirty'), false);
  assert.equal(drafts(app).length, 0);
});

test('choosing account progress also clears other unsent copies so the conflict does not return', async () => {
  const stale = (xp, key) => ({ [`wortwerk-account-draft:${key}`]: JSON.stringify({ account: user, revision: 3, dirty: true, state: { ...empty(), xp } }) });
  const fetch = async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 });
  const app = boot(fetch, undefined, {}, { ...stale(50, 'a'), ...stale(60, 'b') }, { confirm: () => true });
  await settle();
  assert.equal(app.evaluate('conflict'), true);
  app.evaluate('startGuidedRound()');
  assert.ok(app.evaluate('savedSession()'));
  await conflictButton(app, 'Use account progress').onclick();
  assert.equal(app.evaluate('savedSession()'), null, 'discarded answers cannot return through resume');
  assert.equal(app.evaluate('state.xp'), 900);
  assert.equal(drafts(app).length, 0);
  const reopened = boot(fetch, undefined, {}, {}, { storage: app.storage });
  await settle();
  assert.equal(reopened.evaluate('conflict'), false);
});

test('a conflict choice made before newer answers arrived asks again instead of doing nothing', async () => {
  let release;
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method === 'POST') return response({ error: 'Progress changed in another tab or device.' }, 409);
    if (release === undefined) return response({ userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 });
    return await new Promise(resolve => { release = () => resolve(response({ userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 })); });
  }, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }), { confirm: () => true });
  await settle();
  release = null;
  const choice = conflictButton(app, 'Use account progress').onclick();
  await settle();
  app.evaluate('state.xp=61;save()');
  release();
  await choice;
  assert.equal(app.evaluate('state.xp'), 61);
  assert.match(app.elements.get('#syncStatus').textContent, /Choose again/);
});

test('a lost save recognised on retry clears the offline notice once everything is saved', async () => {
  let saved = { userId: user.id, progress: empty(), revision: 3 };
  let drop = true, online = false;
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') { if (!online) throw new TypeError('Failed to fetch'); return response({ user }); }
    if (init?.method !== 'POST') return response(saved);
    const post = JSON.parse(init.body);
    if (post.revision !== saved.revision) return response({ error: 'Progress changed in another tab or device.' }, 409);
    saved = { ...saved, progress: post.progress, revision: saved.revision + 1 };
    if (drop) { drop = false; throw new TypeError('Failed to fetch'); }
    return response({ saved: true, revision: saved.revision });
  }, undefined, {}, deviceCopy(empty()));
  await settle();
  assert.equal(app.evaluate('offlineStart'), true);
  app.evaluate('state.xp=45;save()');
  await app.evaluate('flushProgress()');
  assert.match(app.elements.get('#syncStatus').textContent, /offline/);
  online = true;
  await app.evaluate('reconnect()');
  assert.equal(app.evaluate('offlineStart'), false);
  assert.equal(app.evaluate('dirty'), false);
  assert.equal(app.elements.get('#syncStatus').textContent, '');
  assert.equal(app.elements.get('#syncStatus').children.length, 0);
});

test('the two conflict choices cannot run at the same time', async () => {
  const pending = [];
  let hold = false;
  const posts = [];
  const saved = { userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 };
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method === 'POST') { posts.push(JSON.parse(init.body)); return response({ error: 'Progress changed in another tab or device.' }, 409); }
    return hold ? await new Promise(resolve => pending.push(() => resolve(response(saved)))) : response(saved);
  }, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }), { confirm: () => true });
  await settle();
  hold = true;
  const first = conflictButton(app, 'Use account progress').onclick();
  const second = conflictButton(app, 'Keep this device’s progress').onclick();
  await settle();
  pending.forEach(release => release());
  await Promise.all([first, second]);
  await settle();
  assert.equal(app.evaluate('state.xp'), 900);
  assert.equal(app.evaluate('dirty'), false);
  assert.equal(drafts(app).length, 0, 'the account copy is not written back as unsent work');
  assert.equal(posts.length, 0);
});

test('keeping this device’s progress leaves other unsent copies alone if the save is refused again', async () => {
  const stale = (xp, key) => ({ [`wortwerk-account-draft:${key}`]: JSON.stringify({ account: user, revision: 3, dirty: true, state: { ...empty(), xp } }) });
  let saved = { userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 };
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    // Another device saves first, so this keep attempt is refused.
    saved = { ...saved, progress: { ...empty(), xp: 950 }, revision: 10 };
    return response({ error: 'Progress changed in another tab or device.' }, 409);
  }, undefined, {}, { ...stale(50, 'a'), ...stale(60, 'b') }, { confirm: () => true });
  await settle();
  assert.equal(app.evaluate('state.xp'), 50);
  await conflictButton(app, 'Keep this device’s progress').onclick();
  assert.equal(app.evaluate('conflict'), true);
  assert.ok(drafts(app).some(copy => copy.state.xp === 60), 'the other closed tab’s work is kept until a choice succeeds');
});

test('retrying a failed load still restores the drafts this page claimed', async () => {
  const locks = lockManager();
  let fail = true;
  const app = boot(async path => {
    if (path === '/api/auth/me') return response({ user });
    if (fail) { fail = false; return response({ error: 'Unavailable' }, 503); }
    return response({ userId: user.id, progress: { ...empty(), xp: 40 }, revision: 3 });
  }, undefined, { navigator: { locks } }, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }));
  await settle();
  assert.equal(app.evaluate('ready'), false);
  await app.evaluate('loadAccount()');
  assert.equal(app.evaluate('ready'), true);
  assert.equal(app.evaluate('state.xp'), 60);
  assert.equal(app.evaluate('dirty'), true);
});

test('a draft removed while its lock was being acquired is not restored', async () => {
  let storage;
  const locks = lockManager(name => { if (name.startsWith('wortwerk-account-draft:old')) storage.delete(name); });
  storage = new Map([['wortwerk-account-draft:old', JSON.stringify({ account: user, revision: 3, dirty: true, state: { ...empty(), xp: 60 } })]]);
  const app = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: { ...empty(), xp: 70 }, revision: 4 }),
    undefined, { navigator: { locks } }, {}, { storage });
  await settle();
  assert.equal(app.evaluate('state.xp'), 70);
  assert.equal(app.evaluate('conflict'), false);
  assert.equal(app.evaluate('dirty'), false);
});

test('a failed Web Locks claim opens the app but leaves the draft for a later launch', async () => {
  for (const request of [() => Promise.reject(new Error('SecurityError')), () => { throw new Error('SecurityError'); }]) {
    const app = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: { ...empty(), xp: 40 }, revision: 3 }),
      undefined, { navigator: { locks: { request } } }, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }));
    await settle();
    await settle();
    assert.equal(app.evaluate('ready'), true);
    assert.equal(app.evaluate('state.xp'), 40);
    assert.equal(app.evaluate('dirty'), false);
    assert.equal(JSON.parse(app.storage.get('wortwerk-account-progress')).state.xp, 60);
  }
});

test('an offline launch does not take unsent work that another open tab owns as saved progress', async () => {
  const locks = lockManager();
  locks.held.add('wortwerk-account-progress');
  const app = boot(offline, undefined, { navigator: { locks } }, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }));
  await settle();
  await settle();
  assert.equal(app.evaluate('ready'), false);
  assert.match(app.elements.get('#syncStatus').textContent, /another tab/);
});

test('a kept copy that is saved later, after a Retry, still clears the other unsent copies', async () => {
  const stale = (xp, key) => ({ [`wortwerk-account-draft:${key}`]: JSON.stringify({ account: user, revision: 3, dirty: true, state: { ...empty(), xp } }) });
  let saved = { userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 };
  let online = false;
  const app = boot(async (path, init) => {
    if (path === '/api/auth/me') return response({ user });
    if (init?.method !== 'POST') return response(saved);
    if (!online) throw new TypeError('Failed to fetch');
    const post = JSON.parse(init.body);
    saved = { ...saved, progress: post.progress, revision: saved.revision + 1 };
    return response({ saved: true, revision: saved.revision });
  }, undefined, {}, { ...stale(50, 'a'), ...stale(60, 'b') }, { confirm: () => true });
  await settle();
  await conflictButton(app, 'Keep this device’s progress').onclick();
  assert.ok(drafts(app).some(copy => copy.state.xp === 60), 'kept while the choice has not been saved');
  online = true;
  assert.equal(await app.evaluate('flushProgress()'), true);
  assert.equal(saved.progress.xp, 50);
  assert.equal(drafts(app).length, 0);
});

test('offline launches keep working after a legacy unsent copy moves into a draft', async () => {
  const first = boot(offline, undefined, {}, deviceCopy({ ...empty(), xp: 60 }, { dirty: true }));
  await settle();
  first.evaluate('state.xp=61;save()');
  await first.evaluate('flushProgress()');
  assert.equal(first.storage.has('wortwerk-account-progress'), false, 'the legacy copy has moved into a draft');
  const again = boot(offline, undefined, {}, {}, { storage: first.storage });
  await settle();
  assert.equal(again.evaluate('ready'), true);
  assert.equal(again.evaluate('account.id'), user.id);
  assert.equal(again.evaluate('state.xp'), 61);
  assert.equal(again.evaluate('dirty'), true);
});

test('drafts are still kept on the device where crypto.randomUUID is unavailable', async () => {
  const app = boot(offline, undefined, {}, deviceCopy({ ...empty(), xp: 40 }), { crypto: undefined });
  await settle();
  app.evaluate('state.xp=50;save()');
  await app.evaluate('flushProgress()');
  assert.equal(drafts(app)[0].state.xp, 50);
  assert.equal(app.evaluate('draftSaved'), true);
});

test('reconnecting without offline answers picks up progress saved on another device', async () => {
  let online = false;
  const app = boot(async () => {
    if (!online) throw new TypeError('Failed to fetch');
    return response({ userId: user.id, progress: { ...empty(), xp: 900 }, revision: 9 });
  }, undefined, {}, deviceCopy({ ...empty(), xp: 40 }));
  await settle();
  online = true;
  await app.evaluate('reconnect()');
  assert.equal(app.evaluate('state.xp'), 900);
  assert.equal(app.evaluate('revision'), 9);
  assert.equal(app.elements.get('#syncStatus').textContent, '');
});

test('signing out forgets the device copy of account progress', async () => {
  const app = boot(async (path, init) => init?.method === 'POST' ? response({}) : response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 1 }));
  await settle();
  assert.ok(app.storage.has('wortwerk-account-cache'));
  await app.evaluate('signOut()');
  assert.equal(app.storage.has('wortwerk-account-cache'), false);
});

test('typed answers earn 2 XP, chosen answers 1, and mistakes or double submissions earn nothing', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("state=structuredClone(defaultState);session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'type',answer:WORDS[2].de,word:WORDS[2]}}");
  app.evaluate("answer('kaese');answer('kaese')");
  assert.equal(app.evaluate('state.xp'), 2, 'typed vocabulary');
  app.evaluate('finishSession()');
  assert.match(app.elements.get('#content').innerHTML, /1\/1 correct<\/strong> · \+2 XP/);
  app.evaluate("session.locked=false;answer('Brot')");
  assert.equal(app.evaluate('state.xp'), 2);
  app.evaluate("session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'letters',answer:'Käse',word:WORDS[2]}};answer('Käse')");
  assert.equal(app.evaluate('state.xp'), 3, 'letter building counts as choosing');
  app.evaluate("session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'choice',answer:'cheese',word:WORDS[2]}};answer('cheese')");
  assert.equal(app.evaluate('state.xp'), 4);
  app.evaluate("startRule('sein');answer('bin');answer('bin')");
  assert.equal(app.evaluate('state.xp'), 5, 'chosen grammar');
  app.evaluate("session.locked=false;answer('bist')");
  assert.equal(app.evaluate('state.xp'), 5);
  app.evaluate("session.locked=false;session.current.kind='type';answer('BIN')");
  assert.equal(app.evaluate('state.xp'), 7, 'typed grammar');
  app.evaluate('finishSession()');
  assert.match(app.elements.get('#content').innerHTML, /correct<\/strong> · \+3 XP/);
  assert.equal(JSON.parse(app.storage.get('wortwerk-guest-progress')).xpVersion, 2);
});

test('a fitting vocabulary round offers a conversation prompt that leaves progress untouched', async () => {
  let copied = null, shared = null, failCopy = false;
  const clipboard = { writeText: async text => { if (failCopy) throw new Error('denied'); copied = text; } };
  const app = boot(async () => response({ user: null }), undefined, { navigator: { clipboard } });
  await settle();
  const round = de => `[${de.map(word => `WORDS.find(w=>w.de===${JSON.stringify(word)})`).join(',')}]`;
  const finish = (words, missed = []) => app.evaluate(`session={type:'words',pool:WORDS,items:${round(words)},index:${words.length},roundCorrect:1,roundAnswered:${words.length},missed:[],missedItems:${round(missed)}};finishSession()`);
  finish(['der Kaffee', 'die Milch', 'der Zug'], ['die Milch']);
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /Optional · try a conversation · 3 minutes/);
  assert.match(html, /Order at a café/);
  assert.match(html, /Words from this round: <span lang="de" class="g-die">die Milch<\/span>, <span lang="de" class="g-der">der Kaffee<\/span>/, 'missed words come first');
  assert.match(html, /Copy practice prompt/);
  assert.doesNotMatch(html, /sharePrompt/, 'no share button without the Web Share API');
  assert.ok(html.indexOf('class="conversation"') < html.indexOf('session-actions'), 'the card sits above the pinned round actions');
  const saved = app.storage.get('wortwerk-guest-progress'), before = app.evaluate('JSON.stringify(state)');
  await app.elements.get('#copyPrompt').onclick();
  assert.match(copied, /^Play a German café worker\. I’m learning German at A1 level\. My goal is to /);
  assert.match(copied, /die Milch, der Kaffee/);
  assert.equal(app.elements.get('#promptStatus').textContent, 'Copied. Paste it into a chat to start.');
  assert.equal(app.evaluate('JSON.stringify(state)'), before, 'copying changes no progress');
  assert.equal(app.storage.get('wortwerk-guest-progress'), saved);
  failCopy = true;
  await app.elements.get('#copyPrompt').onclick();
  assert.equal(app.elements.get('#promptText').open, true, 'a failed copy opens the prompt for manual copying');
  assert.match(app.elements.get('#promptStatus').textContent, /Couldn’t copy/);

  finish(['der Kaffee', 'der Zug']);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Try a conversation/, 'one word per scene is not a fit');
  app.evaluate("session={type:'grammar',rule:RULES[0],items:RULES[0].qs,index:0,roundCorrect:0,answered:0,missed:[],missedItems:[]};finishSession()");
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Try a conversation/, 'grammar rounds have no scene yet');

  const phone = boot(async () => response({ user: null }), undefined, { navigator: { clipboard, share: async data => { shared = data; } } });
  await settle();
  phone.evaluate(`session={type:'words',pool:WORDS,items:${round(['das Gleis', 'umsteigen'])},index:2,roundCorrect:2,roundAnswered:2,missed:[],missedItems:[]};finishSession()`);
  assert.match(phone.elements.get('#content').innerHTML, /Buy a train ticket[\s\S]*Share prompt/);
  await phone.elements.get('#sharePrompt').onclick();
  assert.match(shared.text, /^Play a ticket clerk at a German train station\. I’m learning German at A2 level\./);
});

test('sidebar promotes at the threshold and shows remaining progress in the new level', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate('state.xp=30;updateChrome()');
  assert.equal(app.elements.get('#levelNumber').textContent, 2);
  assert.equal(app.elements.get('#rankName').textContent, 'Holz 2');
  assert.equal(app.elements.get('#rankProgress').textContent, '0 / 42 XP · Level 2');
  app.evaluate('state.xp=75;renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /Practice rank · Level 3/);
  assert.match(app.elements.get('#content').innerHTML, /56 XP to/);
  assert.match(app.elements.get('#content').innerHTML, /Level 27 · Diamant 3 <small lang="en">diamond/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /military|Marshal|Cadet|Level 28/);
  app.evaluate('state.xp=600000;updateChrome();renderProgress()');
  assert.equal(app.elements.get('#rankProgress').textContent, '600,000 XP · Top level');
  assert.match(app.elements.get('#content').innerHTML, /Top level reached/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /XP to <strong>|null|NaN/);
  app.evaluate('renderHelp()');
  const help = app.elements.get('#content').innerHTML;
  for (const text of ['Typing the answer</th><td>2 XP', 'building from letters</th><td>1 XP', '474,743 XP', 'Level 27 is the top level']) assert.ok(help.includes(text), text);
});

test('old guest and account XP upgrades once while retaining learning progress', async () => {
  const legacy = { ...empty(), xp: 508, wordCorrectCounts: { '0': 8 }, ruleMastery: { sein: 85 } };
  delete legacy.xpVersion;
  const guest = boot(async () => response({ user: null }), legacy);
  await settle();
  assert.equal(guest.evaluate('state.xp'), 50);
  const saved = JSON.parse(guest.storage.get('wortwerk-guest-progress'));
  assert.equal(saved.xpVersion, 2);
  assert.deepEqual(saved.wordCorrectCounts, legacy.wordCorrectCounts);
  assert.deepEqual(saved.grammarProgress, {});
  assert.equal(saved.grammarVersion, grammar.GRAMMAR_VERSION);
  assert.equal('ruleMastery' in saved, false, 'old percentages cannot reconstruct answer history');
  const reloaded = boot(async () => response({ user: null }), saved);
  await settle();
  assert.equal(reloaded.evaluate('state.xp'), 50);
  const account = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: legacy, revision: 4 }));
  await settle();
  assert.equal(account.evaluate('state.xp'), 50);
  assert.equal(account.evaluate('state.xpVersion'), 2);
});


test('grammar resumes immediately after the saved answer, including a reload before Continue', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("state=structuredClone(defaultState);startRule('sein');answer(session.current.answer);answer(session.current.answer)");
  const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
  assert.equal(saved.grammarProgress.sein.attempts, 1);
  assert.deepEqual(saved.grammarProgress.sein.answers, [true]);
  assert.equal(saved.xp, 1);
  const reloaded = boot(async () => response({ user: null }), saved);
  await settle();
  reloaded.evaluate("startRule('sein')");
  assert.equal(reloaded.evaluate('session.index'), 1);
  assert.match(reloaded.elements.get('#content').innerHTML, /aria-label="Topic score: 1 correct, 0 incorrect, 31 not answered/);
  reloaded.evaluate("answer('wrong')");
  const accountProgress = JSON.parse(reloaded.storage.get('wortwerk-guest-progress'));
  const accountApp = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: accountProgress, revision: 4 }));
  await settle();
  accountApp.evaluate("startRule('sein')");
  assert.equal(accountApp.evaluate('session.index'), 2);
  assert.equal(accountApp.evaluate("ruleStatus('sein').correct"), 1);
});

test('every grammar topic renders its exercise, theory and visual progress', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  for (const rule of RULES) {
    app.evaluate(`startRule(${JSON.stringify(rule.id)})`);
    const html = app.elements.get('#content').innerHTML;
    assert.ok(html.includes(`1/${Math.min(10, rule.qs.length)}</strong>`), rule.id);
    assert.ok(html.includes('Theory &amp; examples'), rule.id);
    assert.ok(html.includes('class="grammar-pass"'), rule.id);
    assert.ok(html.includes('class="grammar-unanswered" style="width:100%"'), rule.id);
    assert.doesNotMatch(html, /Topic:|This set:|Pass with|Round \d|answers recorded|Keys 1/, rule.id);
  }
  app.evaluate('renderGrammar()');
  assert.equal((app.elements.get('#content').innerHTML.match(/<article class="rule">/g) || []).length, RULES.filter(rule => rule.level === 'A1').length);
});

test('a grammar visit ends after a set of 10 and the next visit continues in place', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("state=structuredClone(defaultState);startRule('present')");
  for (let i = 0; i < 10; i++) {
    assert.match(app.elements.get('#content').innerHTML, new RegExp(`>${i + 1}/10</strong>`));
    app.evaluate(i === 3 ? "answer('wrong')" : 'answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /Set complete\./);
  assert.match(html, /9\/10 correct<\/strong> · \+9 XP/);
  assert.match(html, /9 correct · 10 answered · 80 in a round/);
  assert.match(html, /Pass with 70 correct in a full round/);
  assert.match(html, /Practise 1 mistake again/);
  assert.equal(app.evaluate("ruleStatus('present').attempts"), 10);
  app.elements.get('#again').onclick();
  assert.equal(app.evaluate('session.index'), 10, 'the next set starts at exercise 11');
  assert.match(app.elements.get('#content').innerHTML, />1\/10<\/strong>/);
  app.evaluate("state.grammarProgress.present={answers:Array(75).fill(true),attempts:75,passed:false};startRule('present')");
  assert.match(app.elements.get('#content').innerHTML, />1\/5<\/strong>/, 'the last set of a round is shorter');
});

test('grammar feedback and Continue appear before the supporting rule and theory', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("startRule('accusative');answer(session.current.answer)");
  const html = app.elements.get('#content').innerHTML;
  assert.ok(html.indexOf('id="feedback"') < html.indexOf('class="mastery-note"'));
  assert.ok(html.indexOf('id="next"') < html.indexOf('class="rule-theory"'));
});

test('shorter cycles carry their score and can pass on the first answer of a later cycle', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("state=structuredClone(defaultState);startRule('sein')");
  for (let i = 0; i < 32; i++) {
    app.evaluate(i < 5 ? "answer('wrong')" : 'answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  assert.equal(app.evaluate("ruleStatus('sein').passed"), false);
  assert.equal(app.evaluate("ruleStatus('sein').correct"), 27);
  assert.match(app.elements.get('#content').innerHTML, /27 correct · 32 answered/);
  app.elements.get('#again').onclick();
  assert.equal(app.evaluate('session.index'), 0);
  assert.equal(app.evaluate("ruleStatus('sein').correct"), 27);
  app.evaluate('answer(session.current.answer)');
  assert.equal(app.evaluate("ruleStatus('sein').correct"), 28);
  assert.equal(app.evaluate("ruleStatus('sein').passed"), true);
  assert.equal(app.evaluate('state.xp'), 28 + levels.XP_REWARDS.rulePassed, 'passing a topic adds a one-time bonus');
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /Rule passed!/);
  assert.equal(app.elements.get('#totalMastery').textContent, '0 words learned · 1 grammar rules passed');
  app.evaluate('renderGrammar()');
  assert.match(app.elements.get('#content').innerHTML, /<article class="rule passed"><div><span class="eyebrow">A1 · <span class="passed-badge">✓ Passed<\/span>/);
  assert.match(app.elements.get('#content').innerHTML, /aria-label="Topic score: 28 correct, 4 incorrect, 0 not answered/);
  assert.equal(app.evaluate('currentRule().id'), 'present');
});

test('vocabulary rounds add English-to-German recognition and noun gender practice', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  const cheese = WORDS.find(word => word.de === 'der Käse');
  const reverse = app.evaluate(`wordForm(WORDS.find(word=>word.id===${cheese.id}),1)`);
  assert.equal(reverse.kind, 'choice');
  assert.equal(reverse.prompt, 'cheese');
  assert.equal(reverse.opts.length, 4);
  assert.equal(reverse.opts.filter(option => option === 'der Käse').length, 1);
  for (const option of reverse.opts) assert.ok(WORDS.some(word => word.de === option && word.pos === 'noun'), option);
  const gender = app.evaluate(`wordForm(WORDS.find(word=>word.id===${cheese.id}),5)`);
  assert.deepEqual({ ...gender, opts: [...gender.opts] }, { label: 'Choose the article', prompt: '___ Käse', promptLang: 'de', hint: 'cheese', answer: 'der', kind: 'choice', opts: ['der', 'die', 'das'], optsLang: 'de' });
  const verb = WORDS.find(word => word.de === 'kommen');
  assert.equal(app.evaluate(`wordForm(WORDS.find(word=>word.id===${verb.id}),5).kind`), 'letters', 'only nouns get article practice');
  assert.equal(app.evaluate(`wordForm(WORDS.find(word=>word.id===${verb.id}),7).kind`), 'type');
  assert.equal(app.evaluate(`wordForm(WORDS.find(word=>word.id===${verb.id}),3).kind`), 'type', 'typing waits until two recognition choices');
});

test('streaks follow calendar days and the log keeps the latest 60 days', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  assert.equal(app.evaluate('currentStreak()'), 0, 'a stored streak without recent practice is not shown');
  app.evaluate("state.streak=4;state.activityLog={[dayKey(daysAgo(1))]:3};recordActivity()");
  assert.equal(app.evaluate('state.streak'), 5);
  app.evaluate('recordActivity()');
  assert.equal(app.evaluate('state.streak'), 5, 'further answers today do not extend the streak');
  assert.equal(app.evaluate('answersOn(daysAgo(0))'), 2);
  app.evaluate("state.activityLog={[dayKey(daysAgo(2))]:1};state.streak=9;delete state.streakFreezeDay");
  assert.equal(app.evaluate('currentStreak()'), 9, 'a single missed day keeps the streak visible');
  app.evaluate('recordActivity()');
  assert.equal(app.evaluate('state.streak'), 10, 'one missed day a week is forgiven');
  assert.equal(app.evaluate('state.streakFreezeDay'), app.evaluate('dayKey(daysAgo(1))'));
  app.evaluate("state.activityLog={[dayKey(daysAgo(2))]:1};state.streak=9;state.streakFreezeDay=dayKey(daysAgo(6))");
  assert.equal(app.evaluate('currentStreak()'), 0, 'a second missed day within a week ends the streak');
  app.evaluate('recordActivity()');
  assert.equal(app.evaluate('state.streak'), 1, 'a second missed day within a week restarts the streak');
  app.evaluate("state.activityLog={[dayKey(daysAgo(2))]:1};state.streak=9;state.streakFreezeDay=dayKey(daysAgo(8));recordActivity()");
  assert.equal(app.evaluate('state.streak'), 10, 'the allowance returns a week after the last forgiven day');
  app.evaluate("state.activityLog={[dayKey(daysAgo(3))]:1};state.streak=9;delete state.streakFreezeDay;recordActivity()");
  assert.equal(app.evaluate('state.streak'), 1, 'two missed days in a row restart the streak');
  app.evaluate('state.activityLog=Object.fromEntries([...Array(70).keys()].map(i=>[dayKey(daysAgo(i+1)),1]));recordActivity()');
  assert.equal(app.evaluate('Object.keys(state.activityLog).length'), 60);
  assert.equal(app.evaluate('answersOn(daysAgo(0))'), 1);
  app.evaluate('renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /Last 7 days/);
});

test('grammar feedback completes the sentence and typed grammar answers keep articles', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  const complete = (prompt, answer) => app.evaluate(`completedSentence(${JSON.stringify(prompt)},${JSON.stringify(answer)})`);
  assert.match(complete('Ich ___ müde.', 'bin'), /Ich <mark>bin<\/mark> müde\./);
  assert.match(complete('Das ist ___ Tasche. (your (several friends))', 'eure'), /Das ist <mark>eure<\/mark> Tasche\.<\/span>$/);
  assert.match(complete('Use a subject pronoun for “Paul”: ___ ist hier.', 'er'), />\s*<mark>Er<\/mark> ist hier\./);
  assert.equal(complete('Choose the plural of “das Buch”.', 'Bücher'), '');
  app.evaluate("session={type:'grammar',current:{kind:'type',answer:'dem',prompt:'Ich helfe ___ Kind.'}}");
  for (const value of ['dem', ' DEM ']) assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), true, value);
  for (const value of ['den', 'Kind', '']) assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), false, value);
  app.evaluate("session.current.answer='Bücher'");
  assert.equal(app.evaluate("matchesAnswer('buecher')"), true);
  app.evaluate("session.current.answer='heißt'");
  assert.equal(app.evaluate("matchesAnswer('heisst')"), true);
  assert.equal(app.evaluate("canType(['Ich ___ müde.','bin',['bist','ist']])"), true);
  assert.equal(app.evaluate("canType(['Choose…','Heute trinkt Anna Tee.',['a','b']])"), false);
  assert.equal(app.evaluate("canType(['Countable?','Zählbar',['Unzählbar']])"), false);
});

test('shuffled first grammar rounds preserve scores and resume after a recorded answer', async () => {
  for (const id of ['present', 'reflexive', 'local', 'countable']) {
    const app = boot(async () => response({ user: null }), { ...empty(), grammarProgress: { [id]: { answers: [true, false, true], attempts: 3, passed: true } } });
    await settle();
    app.evaluate(`startRule('${id}')`);
    const rule = RULES.find(rule => rule.id === id);
    const deck = grammar.exerciseDeck(rule, 0);
    assert.equal(app.evaluate('session.current.prompt'), deck[3][0]);
    app.evaluate('answer(session.current.answer)');
    const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
    assert.deepEqual(saved.grammarProgress[id], { answers: [true, false, true, true], attempts: 4, passed: true });
    const restored = boot(async () => response({ user: null }), saved);
    await settle();
    restored.evaluate(`startRule('${id}')`);
    assert.equal(restored.evaluate('session.current.prompt'), deck[4][0]);
  }
});

test('later grammar rounds draw a stable mix from the larger bank', async () => {
  const app = boot(async () => response({ user: null }), { ...empty(), grammarProgress: { sein: { answers: Array(32).fill(true), attempts: 32, passed: true } } });
  await settle();
  app.evaluate("startRule('sein')");
  assert.equal(app.evaluate('session.cycle'), 1);
  assert.equal(app.evaluate('session.index'), 0);
  const first = app.evaluate('JSON.stringify(session.items.map(q=>q[0]))');
  assert.notEqual(first, JSON.stringify(RULES[0].qs.map(q => q[0])));
  assert.match(app.elements.get('#content').innerHTML, /sein — to be</);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Round 2/);
  app.evaluate("startRule('sein')");
  assert.equal(app.evaluate('JSON.stringify(session.items.map(q=>q[0]))'), first, 'a reload resumes the same round');
  app.evaluate("answer('wrong')");
  assert.equal(app.evaluate('session.missed.length'), 1);
});

test('vocabulary overview shows a single-colour icon for every topic and no word search', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate('renderWords()');
  const html = app.elements.get('#content').innerHTML;
  assert.doesNotMatch(html, /wordQuery|Find a word/);
  for (const topic of new Set(WORDS.map(word => word.topic))) {
    const card = html.match(new RegExp(`data-topic="${topic}"><span class="lesson-icon topic-icon">(.*?)</span>`))?.[1];
    assert.match(card ?? '', /^<svg [^>]*stroke="currentColor"[^>]*aria-hidden="true">/, topic);
  }
});

test('pronunciation uses a German browser voice, auto-plays answers and hides without audio support', async () => {
  const silent = boot(async () => response({ user: null }), empty(), { Audio: undefined });
  await settle();
  silent.evaluate("session={type:'words',current:{kind:'type',answer:'Käse',word:{de:'der Käse',en:'cheese'}}}");
  assert.doesNotMatch(silent.evaluate('answerFeedback(true)'), /data-speak/);
  assert.equal(silent.elements.get('#soundBtn').hidden, true);

  const spoken = [];
  class SpeechSynthesisUtterance { constructor(text) { this.text = text; } }
  const speechSynthesis = {
    getVoices: () => [{ lang: 'en-US', name: 'English' }, { lang: 'de-AT', name: 'Austrian' }, { lang: 'de-DE', name: 'Google Deutsch' }],
    cancel() {}, speak: utterance => spoken.push(utterance), addEventListener() {},
  };
  const app = boot(async () => response({ user: null }), empty(), { speechSynthesis, SpeechSynthesisUtterance });
  await settle();
  assert.equal(app.elements.get('#soundBtn').hidden, false);
  app.evaluate("state=structuredClone(defaultState);session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'type',answer:WORDS[2].de,word:WORDS[2]}};answer('kaese')");
  assert.equal(spoken.at(-1).text, 'der Käse', 'the full word with its article is read after answering');
  assert.equal(spoken.at(-1).lang, 'de-DE');
  assert.equal(spoken.at(-1).voice.name, 'Google Deutsch');
  assert.match(app.elements.get('#feedback').innerHTML, /data-speak="der Käse"/);
  app.evaluate("state.sound=false;session.locked=false;answer('kaese')");
  assert.equal(spoken.length, 1, 'auto-play follows the sound setting');
  app.elements.get('#soundBtn').onclick();
  assert.equal(app.evaluate('state.sound'), true);
  assert.equal(app.evaluate("grammarSpeech('Ich weiß, dass ___. (ich / bin / müde)','ich müde bin')"), 'Ich weiß, dass ich müde bin.');
  assert.equal(app.evaluate("grammarSpeech('Use a subject pronoun for “Paul”: ___ ist hier.','er')"), 'Er ist hier.');
  assert.equal(app.evaluate("grammarSpeech('Choose the correct statement: heute / ich / lerne / Deutsch','Heute lerne ich Deutsch.')"), 'Heute lerne ich Deutsch.');
  assert.equal(app.evaluate("grammarSpeech('Choose the plural of “das Buch”.','Bücher')"), '', 'isolated forms are not read out of context');
  assert.doesNotMatch(app.evaluate("promptBox('cheese','','')"), /data-speak/, 'English prompts never reveal the German answer');
});

test('separable verbs use two gaps so the infinitive cue cannot reveal the prefix', async () => {
  const separable = RULES.find(rule => rule.id === 'separable');
  const all = [...separable.qs, ...separable.extra];
  assert.ok(all.every(([prompt, answer]) => !/\((\w+)\)$/.test(prompt) || !/^(auf|an|ein|aus|ab|mit|zu|vor|zurück|fern)$/.test(answer)), 'no single-prefix answers with a German infinitive cue');
  const found = all.find(([prompt]) => prompt === 'Paul ___ morgen ___. (ankommen)');
  assert.deepEqual([found[1], found[2]], ['kommt … an', ['an … kommt', 'ankommt … an', 'ankommt … —']]);
  assert.ok(all.every(([prompt]) => !/___ .* (auf|an|ein|aus|ab|mit|zu|vor|zurück|fern)\. \(/.test(prompt)), 'the sentence never prints the prefix already');
  for (const [, answer, options] of all.filter(([, answer]) => answer.includes(' … '))) {
    const [verb, prefix] = answer.split(' … ');
    assert.ok(options.every(option => option.split(' … ').some(part => part === verb || part === prefix + verb)), 'all options keep the same conjugated verb');
  }
  const modal = RULES.find(rule => rule.id === 'modal');
  assert.ok([...modal.qs, ...modal.extra].every(([prompt]) => !/\((können|müssen|wollen|dürfen|sollen|möchten)\)/.test(prompt)), 'modal cues are English');
  const app = boot(async () => response({ user: null }));
  await settle();
  const complete = (prompt, answer) => app.evaluate(`completedSentence(${JSON.stringify(prompt)},${JSON.stringify(answer)})`);
  assert.match(complete('Ich ___ morgen ___. (ankommen)', 'komme … an'), />Ich <mark>komme<\/mark> morgen <mark>an<\/mark>\.</);
  assert.match(complete('Ich ___ morgen ___. (ankommen)', 'ankomme … —'), />Ich <mark>ankomme<\/mark> morgen\.</);
  assert.equal(app.evaluate("grammarSpeech('Wir ___ abends ___. (fernsehen)','sehen … fern')"), 'Wir sehen abends fern.');
  assert.equal(app.evaluate("canType(['Ich ___ morgen ___. (ankommen)','komme … an',['ankomme … —']])"), false);
});

test('a wrong article shows the gender clue for that noun, in grammar and vocabulary practice', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  app.evaluate("const q=RULES.find(r=>r.id==='articles').qs.find(([prompt])=>prompt.startsWith('___ Küche '));session={type:'grammar',rule:RULES.find(r=>r.id==='articles'),current:{kind:'choice',prompt:q[0],answer:q[1]}}");
  assert.match(app.evaluate('answerFeedback(false)'), /Tip: Most nouns ending in ‑e → die\./);
  assert.doesNotMatch(app.evaluate('answerFeedback(true)'), /Tip:/);
  app.evaluate("const cherry=session.rule.extra.find(([prompt])=>prompt.startsWith('___ Kirsche '));session.current={kind:'choice',prompt:cherry[0],answer:cherry[1]}");
  assert.match(app.evaluate('answerFeedback(false)'), /Tip: Most nouns ending in ‑e → die\./);
  app.evaluate("const w=WORDS.find(word=>word.de==='das Wohnzimmer');session={type:'words',current:{...wordForm(w,5),word:w}}");
  assert.match(app.evaluate('answerFeedback(false)'), /Tip: Wohn·zimmer: a compound noun/);
  const theory = app.evaluate("ruleTheory(RULES.find(r=>r.id==='accusative'))");
  assert.match(theory, /<h4>How to choose<\/h4>/);
  assert.match(theory, /<h4>Shortcuts<\/h4>/);
  assert.match(theory, /end in ‑n:/, 'suffix hyphens do not break');
  app.evaluate("session.current.label='Choose the German word'");
  assert.doesNotMatch(app.evaluate('answerFeedback(false)'), /Tip:/);
});

test('article feedback shows the Brötchen clue once, with no generic diagnosis or rule', async () => {
  const app = await recallGuest();
  const tip = genderTip('Brötchen', 'das');
  app.evaluate(`startRule('articles');
    const roll=session.rule.extra.find(([prompt])=>prompt.startsWith('___ Brötchen '));
    session.items=[roll];renderCurrent();answer('Der')`);
  const feedback = () => app.elements.get('#feedback').innerHTML;
  assert.match(feedback(), /Brötchen.*bread roll.*Tip: Diminutives/);
  assert.equal(feedback().split(tip).length, 2);
  assert.doesNotMatch(feedback(), /What went wrong/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /ruleNote/);
  assert.match(app.elements.get('#content').innerHTML, /Theory &amp; examples/);
  app.evaluate(`beginSession({type:'recall',mode:'fixes',items:[{id:'fix:articles:'+grammarNumber('articles',roll)}],
    index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[]});answer('Der')`);
  assert.ok(feedback().includes(tip));
  assert.ok(app.evaluate('session.missed[0]').includes(tip));
  assert.doesNotMatch(feedback(), /What went wrong|undefined/);
  app.evaluate("const bread=WORDS.find(w=>w.de==='das Brötchen');session={type:'words',current:{word:bread,kind:'type'}}");
  assert.ok(app.evaluate("mistakeNote('der Brötchen')").includes(tip));
  assert.equal(app.evaluate("mistakeNote('Brötchens')"), '');
});

test('an article with no clue still allows a typed retry and shows just the correction', async () => {
  const app = await recallGuest();
  app.evaluate("startRule('articles');setGrammarInput('type');answer('die')");
  const feedback = () => app.elements.get('#feedback').innerHTML;
  assert.match(feedback(), /try once more<\/strong><br><span class="word-progress">/);
  assert.doesNotMatch(feedback(), /Apfel|id="next"/);
  app.evaluate("answer('das')");
  assert.match(feedback(), /Apfel.*apple.*Continue/);
  assert.doesNotMatch(feedback(), /Tip:|What went wrong|undefined/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /ruleNote/);
  assert.deepEqual([...app.evaluate('state.grammarProgress.articles.answers')], [false]);
});

test('every grammar exercise shows its English meaning after the answer', async () => {
  const app = boot(async () => response({ user: null }));
  await settle();
  const english = (prompt, answer) => app.evaluate(`grammarEnglish(${JSON.stringify(prompt)},${JSON.stringify(answer)})`);
  const missing = RULES.flatMap(rule => [...rule.qs, ...rule.extra].filter(([prompt, answer]) => !english(prompt, answer)).map(([prompt]) => `${rule.id}: ${prompt}`));
  assert.deepEqual(missing, []);
  assert.equal(english('Ich ___ neu in dieser Stadt.', 'bin'), 'I am new in this city.');
  assert.equal(english('Choose the superlative with “am” of “groß”.', 'am größten'), 'big', 'single words use vocabulary meanings');
  app.evaluate("session={type:'grammar',rule:RULES.find(r=>r.id==='sein'),current:{kind:'choice',prompt:'Ich ___ neu in dieser Stadt.',answer:'bin'}}");
  const feedback = app.evaluate('answerFeedback(true)');
  assert.match(feedback, /<span class="translation" lang="en">I am new in this city\.<\/span>/);
  assert.doesNotMatch(feedback, /translate\.google|data-translate/);
  assert.match(app.evaluate("mistakeNote('ist')"), /ich bin.*er \/ sie \/ es/);
});

test('Today leads with guided practice, no stat tiles, and the exact advertised selection', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /id="guidedStart"/);
  assert.doesNotMatch(html, /class="stats"|answer accuracy|%/, 'lifetime totals live on Progress');
  assert.match(html, /13 items, about 4 minutes\./);
  assert.match(html, /<li>10 new A1 words<\/li><li>3 grammar exercises · sein — to be<\/li>/);
  app.elements.get('#guidedStart').onclick();
  assert.equal(app.evaluate('session.guided'), true);
  assert.equal(app.evaluate('session.items.length'), 13, 'the round holds exactly what Today lists');
  assert.equal(app.evaluate("session.items.slice(0,10).every(word=>word.level==='A1'&&!word.rule)"), true);
  assert.equal(app.evaluate('new Set(session.items.slice(0,10).map(word=>word.id)).size'), 10);
  assert.equal(app.evaluate("session.items.slice(10).every(item=>item.rule.id==='sein'&&item.assess)"), true, 'grammar closes the round');
});

test('guided rounds balance revisits and new words, exclude complete words, and handle exhaustion', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('state.wordMastery=Object.fromEntries(WORDS.slice(0,6).map(word=>[word.id,0]));state.wordCorrectCounts={6:8};state.knownWordIds=["7"];startGuidedRound()');
  const words = "session.items.filter(item=>!item.rule)";
  assert.equal(app.evaluate(`${words}.filter(wasPractised).length`), 6, 'even words answered incorrectly are revisited');
  assert.equal(app.evaluate(`${words}.some(word=>word.id===6||word.id===7)`), false);
  assert.equal(app.evaluate(`${words}.filter(word=>!wasPractised(word)).length`), 4);
  assert.equal(app.evaluate(`${words}.filter(word=>!wasPractised(word)).every(word=>word.level==='A1')`), true);
  app.evaluate('state.knownWordIds=WORDS.slice(2).map(word=>String(word.id));startGuidedRound()');
  assert.equal(app.evaluate(`${words}.length`), 2, 'a small pool produces a short round');
  app.evaluate('clearSession();state.knownWordIds=WORDS.map(word=>String(word.id));renderToday()');
  assert.match(app.elements.get('#content').innerHTML, /3 items, about 2 minutes/);
  app.elements.get('#guidedStart').onclick();
  assert.equal(app.evaluate('session.items.every(item=>item.rule)'), true, 'a finished vocabulary pool still leaves grammar to practise');
});

test('grammar bars update correct, incorrect and unanswered portions without visible counters', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("startRule('sein')");
  assert.match(app.elements.get('#content').innerHTML, /aria-label="Topic score: 0 correct, 0 incorrect, 32 not answered/);
  app.evaluate('answer(session.current.answer)');
  const score = app.elements.get('#grammarProgress').innerHTML;
  assert.match(score, /class="grammar-correct" style="width:3.125%"/);
  assert.match(score, /class="grammar-unanswered" style="width:96.875%"/);
  assert.match(score, /class="grammar-pass" style="left:87.5%"/);
  assert.match(app.evaluate("ruleScore(ruleStatus('sein'))"), /^1 correct · 1 answered · 32 in a round/);
  assert.doesNotMatch(score, /Topic:|This set:|Pass with/);
  app.elements.get('#next').onclick();
  app.evaluate("answer('wrong')");
  assert.match(app.elements.get('#grammarProgress').innerHTML, /aria-label="Topic score: 1 correct, 1 incorrect, 30 not answered/);
  assert.match(app.elements.get('#grammarProgress').innerHTML, /class="grammar-incorrect" style="width:3.125%"/);
  assert.match(app.elements.get('#grammarProgress').innerHTML, /class="grammar-unanswered" style="width:93.75%"/);
  app.evaluate("state.grammarProgress.sein={answers:Array(32).fill(false),attempts:64,passed:true};renderGrammar()");
  assert.match(app.elements.get('#content').innerHTML, /aria-label="Topic score: 0 correct, 32 incorrect, 0 not answered/);
  assert.match(app.elements.get('#content').innerHTML, /✓ Passed/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Next: exercise|\d+ correct ·|Start rule|Continue rule|Practise again/);
  app.evaluate("startRule('sein');answer(session.current.answer)");
  assert.match(app.elements.get('#grammarProgress').innerHTML, /aria-label="Topic score: 1 correct, 31 incorrect, 0 not answered/);
});

test('grammar gym shows only the selected level and keeps passed topics last', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("state.grammarProgress.sein={answers:Array(32).fill(true),attempts:32,passed:true};renderGrammar()");
  const html = app.elements.get('#content').innerHTML;
  assert.doesNotMatch(html, /All rules|data-level="all"|data-rule="perfect"/);
  assert.match(html, /filter active" data-level="A1"/);
  const ids = [...html.matchAll(/data-rule="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids, [...RULES.filter(rule => rule.level === 'A1' && rule.id !== 'sein').map(rule => rule.id), 'sein']);
  assert.match(html, /<button class="rule-start"[^>]*data-rule="imperativ"[^>]*aria-label="Start Der Imperativ"/);
  app.evaluate("renderGrammar('A2')");
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /data-rule="sein"|data-rule="imperativ"/);
  assert.match(app.elements.get('#content').innerHTML, /filter active" data-level="A2"/);
});

test('word retries contain only missed words and narrow to remaining mistakes', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('startWordRound(WORDS.slice(0,3),WORDS,{guided:true})');
  for (let i=0;i<3;i++) {
    app.evaluate(i<2?"answer('wrong')":'answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  assert.match(app.elements.get('#content').innerHTML, /Practise 2 mistakes again/);
  app.elements.get('#retryMistakes').onclick();
  assert.equal(JSON.stringify(app.evaluate('session.items.map(word=>word.id)')), '[0,1]');
  assert.equal(app.evaluate('session.guided'), true);
  app.evaluate('answer(session.current.answer);answer(session.current.answer)');
  app.elements.get('#next').onclick();
  app.evaluate("answer('wrong')");
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /Practise 1 mistake again/);
  app.elements.get('#retryMistakes').onclick();
  assert.equal(JSON.stringify(app.evaluate('session.items.map(word=>word.id)')), '[1]');
  app.evaluate('answer(session.current.answer)');
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /Mistakes revisited!/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /id="retryMistakes"/);
  const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
  assert.deepEqual(saved.wordCorrectCounts, {'0':1,'1':1,'2':1});
  assert.equal(saved.xp, 3);
  assert.equal(saved.answered, 6);
  app.elements.get('#done').onclick();
  assert.equal(app.evaluate('currentView'), 'today');
});

test('grammar retries preserve the assessment and saved position while awarding normal XP', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("startRule('sein')");
  for (let i=0;i<32;i++) {
    app.evaluate(i<5?"answer('wrong')":'answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  const before = JSON.stringify(app.evaluate('state.grammarProgress.sein'));
  assert.match(app.elements.get('#content').innerHTML, /Practise 5 mistakes again/);
  app.elements.get('#retryMistakes').onclick();
  assert.equal(app.evaluate('session.items.length'), 5);
  const assessmentBar = app.elements.get('#content').innerHTML.match(/<div id="grammarProgress"[^>]*>(.*?)<\/div>\s*<div class="input-toggle"/s)?.[1];
  assert.equal(app.evaluate('session.items.every((q,i)=>q===RULES[0].qs[i])'), true);
  for (let i=0;i<5;i++) {
    app.evaluate(i===0?"answer('wrong')":'answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  assert.equal(JSON.stringify(app.evaluate('state.grammarProgress.sein')), before);
  assert.equal(app.elements.get('#grammarProgress').innerHTML, assessmentBar, 'retries do not move the topic assessment bar');
  app.elements.get('#retryMistakes').onclick();
  assert.equal(app.evaluate('session.items.length'), 1);
  app.evaluate('answer(session.current.answer);answer(session.current.answer)');
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /Mistakes revisited!/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /id="retryMistakes"|Rule passed!/);
  const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
  assert.equal(JSON.stringify(saved.grammarProgress.sein), before);
  assert.equal(saved.xp, 32);
  assert.equal(saved.answered, 38);
  app.elements.get('#again').onclick();
  assert.equal(app.evaluate('session.cycle'), 1);
  assert.equal(app.evaluate('session.index'), 0);
  assert.equal(app.evaluate("ruleStatus('sein').passed"), false);
  const reloaded = boot(async () => response({ user: null }), saved);
  await settle();
  reloaded.evaluate("startRule('sein')");
  assert.equal(reloaded.evaluate('session.cycle'), 1);
  assert.equal(reloaded.evaluate('session.index'), 0);
});

test('perfect rounds do not offer a mistake retry and known words stay excluded on retry', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('startWordRound([WORDS[0]],WORDS);answer(session.current.answer)');
  app.elements.get('#next').onclick();
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /id="retryMistakes"/);
  app.evaluate("startWordRound([WORDS[1]],WORDS);answer('wrong')");
  app.elements.get('#next').onclick();
  app.elements.get('#retryMistakes').onclick();
  app.elements.get('#knowWord').onclick();
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /1 marked known/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /id="retryMistakes"|NaN|Infinity/);
  assert.equal(app.evaluate('pendingWords([WORDS[1]]).length'), 0);
});

test('word order builds grammar sentences, accepts listed alternatives and leaves topic scores alone', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const pool = app.evaluate('orderSentences()');
  assert.ok(pool.length > 500);
  for (const { sentence, rule } of pool) {
    const size = sentence.split(' ').length;
    assert.ok(size >= 4 && size <= 9, sentence);
    assert.match(sentence, /^[A-ZÄÖÜ].*[.!?]$/);
    assert.equal(rule.level, 'A1', 'unstarted A2 topics stay out');
  }
  app.evaluate('startOrder();session.items=session.items.slice(0,2)');
  assert.match(app.elements.get('#content').innerHTML, /Tap the words in order\.<\/p>/);
  const { opts, answer } = app.evaluate('session.current');
  assert.notEqual(opts.join(' '), answer.slice(0, -1), 'tiles never start solved');
  assert.deepEqual([...opts].sort(), answer.slice(0, -1).split(' ').sort());
  app.evaluate('answer(session.current.answer)');
  assert.equal(app.evaluate('state.xp'), levels.XP_REWARDS.choice);
  app.elements.get('#next').onclick();
  app.evaluate('answer("falsch")');
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /1\/2 correct/);
  assert.equal(app.evaluate('JSON.stringify([state.grammarProgress,state.wordCorrectCounts])'), '[{},{}]');
  app.elements.get('#retryMistakes').onclick();
  assert.equal(app.evaluate('session.type+session.retry+session.items.length'), 'ordertrue1');
  app.evaluate("session.pool=[{rule:RULES[0],sentence:'Heute lerne ich Deutsch.'},{rule:RULES[0],sentence:'Ich lerne heute Deutsch.'}];session.items=[session.pool[0]];session.index=0;renderOrderQuestion()");
  assert.equal(app.evaluate("matchesAnswer('ich lerne Heute Deutsch')"), true, 'another order from the sentence bank counts');
  assert.equal(app.evaluate("matchesAnswer('Deutsch lerne ich Heute')"), false);
});

test('word order shows question and command punctuation before the first tile and after undo', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const build = app.evaluate(`sentence=>{
    const tiles=sentence.split(' ').map((_,i)=>({dataset:{i}}));
    document.querySelectorAll=selector=>selector==='[data-letter]'?tiles:[];
    const item={rule:RULES[0],sentence};
    startOrderRound([item],[item]);
    const mark=$('#built').children[0]?.textContent;
    sentence.slice(0,-1).split(' ').forEach(word=>tiles[session.current.opts.indexOf(word)].onclick());
    return [mark,$('#built').textContent];
  }`);
  assert.deepEqual([...build('Tom hat ein Fahrrad.')], [undefined, 'Tom hat ein Fahrrad']);
  assert.deepEqual([...build('Kauf dir ein Fahrrad!')], ['!', 'Kauf dir ein Fahrrad!']);
  assert.deepEqual([...build('Hat Tom ein Fahrrad?')], ['?', 'Hat Tom ein Fahrrad?']);
  const built = app.elements.get('#built');
  assert.equal(built.children.length, 0);
  app.elements.get('#undoLetter').onclick();
  assert.equal(built.textContent, 'Hat Tom ein');
  assert.equal(built.children[0].textContent, '?');
  app.elements.get('#clearLetters').onclick();
  assert.equal(built.textContent, '');
  assert.equal(built.children[0].textContent, '?');
});

test('matching pairs reviews met words with distinct meanings and leaves word counts alone', async () => {
  const counts = Object.fromEntries(WORDS.slice(0, 30).map(word => [word.id, 2]));
  const app = boot(async () => response({ user: null }), { ...empty(), wordCorrectCounts: counts });
  await settle();
  app.evaluate("startGuidedRound();exitSession();startMatch();var tile=(side,id)=>({dataset:{side,id:String(id)},classList:{add(){},remove(){}},disabled:false})");
  const boards = JSON.parse(app.evaluate('JSON.stringify(session.items)'));
  assert.deepEqual(boards.map(board => board.length), [5, 5, 5]);
  assert.ok(boards.flat().every(word => counts[word.id]), 'words already met come first');
  const meanings = boards.flat().flatMap(word => word.en.toLowerCase().split(' / '));
  assert.equal(new Set(meanings).size, meanings.length);
  const [first, second, ...rest] = boards[0];
  app.evaluate(`pickMatch(tile('de',${first.id}));pickMatch(tile('en',${second.id}))`);
  assert.equal(app.evaluate('state.answered+","+state.correct+","+session.missed.length'), '1,0,1');
  app.evaluate(`pickMatch(tile('en',${first.id}));pickMatch(tile('de',${first.id}))`);
  assert.equal(app.evaluate('state.correct'), 1, 'either column can be tapped first');
  assert.equal(app.evaluate('state.xp'), levels.XP_REWARDS.choice);
  for (const word of [second, ...rest]) app.evaluate(`pickMatch(tile('de',${word.id}));pickMatch(tile('en',${word.id}))`);
  assert.match(app.elements.get('#feedback').innerHTML, /All matched/);
  assert.equal(app.evaluate('JSON.stringify(state.wordCorrectCounts)'), JSON.stringify(counts));
  app.evaluate('finishSession()');
  assert.equal(app.evaluate('savedSession().type'), 'guided', 'matching leaves the paused round in place');
});

test('learned words return as typed spaced checks that move only when due', async () => {
  const app = boot(async () => response({ user: null }), { ...empty(), wordCorrectCounts: { '2': 5 } });
  await settle();
  const today = app.evaluate('dayNumber()');
  const card = () => JSON.stringify(app.evaluate("state.wordCards['2']"));
  const prepare = "session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,current:{kind:'type',answer:WORDS[2].de,word:WORDS[2]}}";
  app.evaluate(prepare + ";answer('käse')");
  assert.equal(app.evaluate('state.xp'), levels.XP_REWARDS.typed + levels.XP_REWARDS.wordLearned);
  const first = wordReviews.firstCheck(today);
  assert.equal(card(), JSON.stringify(first), 'learning a word is its first successful FSRS review');
  assert.equal(first[0], today + 3);
  assert.match(app.elements.get('#feedback').innerHTML, /Learned! \+5 XP/);
  assert.doesNotMatch(app.elements.get('#feedback').innerHTML, /next check/);
  app.evaluate('renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /next check in 3 days/);
  assert.equal(app.evaluate('guidedWords().some(word=>word.id===2)'), false, 'a check waits until it is due');

  const due = [today, first[1], first[2], today - 3, 1, 0];
  app.evaluate(`state.wordCards['2']=${JSON.stringify(due)};startGuidedRound()`);
  assert.equal(app.evaluate('session.items[0].id'), 2, 'due checks come first');
  assert.equal(app.evaluate('session.current.kind'), 'type');
  assert.match(app.elements.get('#content').innerHTML, /Today’s practice · Type the German/);
  app.evaluate("answer('käse')");
  const passed = wordReviews.reviewWord(due, today, true);
  assert.equal(card(), JSON.stringify(passed), 'a right check is rated Good');
  assert.ok(passed[0] - today > 3, 'a passed check waits longer than the last interval');
  assert.deepEqual([...app.evaluate('state.answerLog.at(-1)').slice(2)], ['c', 2, 1, 3], 'the log records a check three days after the last review');
  app.evaluate(prepare + ";answer('käse')");
  assert.equal(card(), JSON.stringify(passed), 'extra practice before the due day changes nothing');

  const strong = [today, 40, 5, today - 40, 4, 0];
  app.evaluate(`state.wordCards['2']=${JSON.stringify(strong)};renderProgress()`);
  assert.match(app.elements.get('#content').innerHTML, /6\/6 · Retained · check due/);
  app.evaluate(`${prepare};answer('Brot')`);
  const missed = wordReviews.reviewWord(strong, today, false);
  assert.equal(card(), JSON.stringify(missed), 'a wrong check is rated Again');
  assert.equal(missed[5], 1, 'the lapse is counted');
  assert.ok(missed[0] - today <= 7 && missed[1] < wordReviews.RETAINED_STABILITY, 'a missed check comes back soon and the word is no longer retained');
  assert.equal(app.evaluate('wordCorrect(WORDS[2])'), 6, 'a miss keeps the word learned');
});

test('words learned before spaced checks get first checks spread over two weeks', async () => {
  const wordCorrectCounts = Object.fromEntries(WORDS.slice(0, 30).map(word => [String(word.id), 6]));
  const app = boot(async () => response({ user: null }), { ...empty(), wordCorrectCounts, knownWordIds: ['1'] });
  await settle();
  const today = app.evaluate('dayNumber()');
  const dues = [...app.evaluate('Object.values(state.wordCards).map(card=>card[0])')];
  assert.equal(dues.length, 29, 'words marked known get no checks');
  assert.ok(dues.every(due => due > today && due <= today + 14));
  assert.equal(new Set(dues).size, 14);
  assert.ok(app.evaluate('Object.values(state.wordCards).every(card=>card[3]===dayNumber())'));
  assert.equal(app.evaluate('guidedWords().filter(isCheckDue).length'), 0);
  assert.equal(app.evaluate('state.answerLog.length'), 0, 'no review history is invented');
  assert.match(app.elements.get('#totalMastery').textContent, /^30 words learned/);
});

test('version 2 checks move to FSRS cards with their due days and steps kept', async () => {
  const today = Math.floor(Date.now() / 86_400_000);
  const legacy = { ...empty(), vocabularyVersion: 2, wordCorrectCounts: { '0': 6, '1': 6, '2': 6 }, wordReviews: { '0': [today - 2, 0], '1': [today + 5, 2], '2': [today + 30, 3] } };
  const app = boot(async () => response({ user: null }), legacy);
  await settle();
  const cards = app.evaluate('state.wordCards');
  for (const [id, entry] of Object.entries(legacy.wordReviews)) assert.deepEqual([...cards[id]], wordReviews.cardFromLegacy(entry), id);
  assert.equal(cards['0'][0], today - 2, 'an overdue check stays due');
  assert.equal(app.evaluate('isCheckDue(WORDS[0])'), true);
  assert.equal(app.evaluate('isRetained(state.wordCards[2])'), true, 'a word past its 21-day check stays retained');
  assert.equal(app.evaluate('isRetained(state.wordCards[1])'), false);
  const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
  assert.equal(saved.vocabularyVersion, VOCABULARY_VERSION);
  assert.equal('wordReviews' in saved, false);
  assert.deepEqual(saved.answerLog ?? [], [], 'no review history is invented');
});

test('typed vocabulary forgives one slipped letter but not endings, other words or grammar', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const slip = value => app.evaluate(`isSlip(${JSON.stringify(value)})`);
  app.evaluate("session={type:'words',current:{kind:'type',answer:'die Kartoffel'}}");
  for (const value of ['Kartofel', 'Kratoffel', 'Karttoffel', 'die Kartuffel']) assert.equal(slip(value), true, value);
  for (const value of ['Kartoffl', 'Kartoffe', 'Kartoffeln', 'Katofel', 'Kartoffel']) assert.equal(slip(value), false, value);
  app.evaluate("session.current.answer='der Tisch'");
  assert.equal(slip('Tsich'), true);
  assert.equal(slip('Fisch'), false, 'a slip that spells another listed word is a different answer');
  app.evaluate("session.current.answer='der Käse'");
  assert.equal(slip('Kase'), false, 'short words must be exact');
  app.evaluate("session={type:'words',current:{kind:'choice',answer:'die Kartoffel'}}");
  assert.equal(slip('Kartofel'), false);
  app.evaluate("session={type:'grammar',current:{kind:'type',answer:'fährst'}}");
  assert.equal(slip('fäharst'), false, 'grammar answers stay exact');

  const word = WORDS.find(entry => entry.de === 'die Kartoffel');
  app.evaluate(`state=structuredClone(defaultState);session={type:'words',pool:[WORDS[${word.id}]],items:[WORDS[${word.id}]],index:0,roundCorrect:0,current:{kind:'type',answer:WORDS[${word.id}].de,word:WORDS[${word.id}]}};answer('Kartofel')`);
  assert.equal(app.evaluate('state.xp'), levels.XP_REWARDS.choice, 'a slip earns recognition XP');
  assert.equal(app.evaluate(`wordCorrect(WORDS[${word.id}])`), 1);
  assert.equal(app.elements.get('#feedback').className, 'feedback good');
  assert.match(app.elements.get('#feedback').innerHTML, /Almost — mind the spelling.*die Kartoffel/s);
});

test('fully learned vocabulary and grammar still fit the progress size limit', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate(`for(const word of WORDS){state.wordCorrectCounts[word.id]=6;state.wordMastery[word.id]=100;state.wordCards[word.id]=[dayNumber()+365,365,10,dayNumber(),1000,999]}
    state.answerLog=Array.from({length:LOG_LIMIT},(_,i)=>['z'+String(i).padStart(7,'0'),Math.floor(Date.now()/60000),'g',RULE_IDS.reduce((a,b)=>a.length>b.length?a:b),1,0]);
    for(const id of RULE_IDS)state.grammarReviews[id]=[dayNumber()+120,3,'1'.repeat(REVIEW_RECENT)];
    state.practice={dictation:[1000000000,1000000000,1000000000],...Object.fromEntries(UNITS.map(unit=>['unit:'+unit.id,[1000000000,1000000000,1000000000]]))};
    state.knownWordIds=WORDS.map(word=>String(word.id));
    for(const id of RULE_IDS)state.grammarProgress[id]={answers:Array(ruleTarget(id).size).fill(true),attempts:1000000000,passed:true};
    for(let i=0;i<60;i++)state.activityLog[dayKey(daysAgo(i))]=1000000000;
    Object.assign(state,{xp:1000000000,answered:1000000000,correct:1000000000,streak:1000000000,streakFreezeDay:'2026-10-28'})`);
  const body = JSON.stringify({ userId: user.id, revision: 1000000000, progress: app.evaluate('state') });
  assert.ok(Buffer.byteLength(body) < 524_288, `${Buffer.byteLength(body)} bytes`);
});

test('a synced grammar result supersedes a paused check without losing pending vocabulary', async () => {
  const app = await recallGuest();
  app.evaluate(`const today=dayNumber(),size=ruleTarget('sein').size;
    state.grammarProgress.sein={answers:Array(size).fill(true),attempts:size,passed:true};
    state.grammarReviews.sein=[today,3,'111111111'];
    state.knownWordIds=WORDS.slice(1).map(word=>String(word.id));
    startGuidedRound();exitSession()`);
  assert.equal(app.evaluate('remaining(savedSession())'), 4);
  app.evaluate("state.grammarReviews.sein=[today+120,4,'111111111110']");
  assert.equal(app.evaluate('remaining(savedSession())'), 1);
  app.evaluate('resumeSession()');
  submitRecall(app);
  assert.deepEqual([...app.evaluate('state.grammarReviews.sein')], [app.evaluate('today')+120, 4, '111111111110']);
  assert.equal(app.evaluate('savedSession()'), null);
  assert.equal(app.evaluate("state.answerLog.some(e=>e[2]==='r')"), false);
});

test('resuming a guided round keeps its answered prefix and drops words no longer due', async () => {
  const app = await recallGuest();
  app.evaluate(`state.wordCorrectCounts={0:4};
    startGuidedRound({checks:[],practise:[WORDS[1],WORDS[0],WORDS[2],WORDS[3],WORDS[4]],fresh:[],grammar:null})`);
  submitRecall(app);
  app.evaluate(`exitSession();
    state.wordCorrectCounts[0]=5;logAnswer('w',0,true,4);
    state.knownWordIds=['2'];
    state.wordCorrectCounts[3]=6;state.wordCards[3]=firstCheck(dayNumber());
    resumeSession()`);
  assert.deepEqual([...app.evaluate('session.items.map(w=>w.id)')], [1,4]);
  assert.equal(app.evaluate('session.index'), 1);
  assert.equal(app.evaluate('session.current.word.id'), 4);
  submitRecall(app);
  assert.equal(app.evaluate('wordCorrect(WORDS[0])'), 5);
  assert.equal(app.evaluate('state.wordCards[0]'), undefined);
  assert.match(app.elements.get('#content').innerHTML, /2\/2 correct/);
});

test('a resumed grammar review schedules the whole set and leaves the assessment untouched', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const today = app.evaluate('dayNumber()');
  app.evaluate(`const size=ruleTarget('sein').size;
    state.grammarProgress.sein={answers:Array(size).fill(true),attempts:size,passed:true};
    state.grammarReviews.sein=[dayNumber(),0,''];
    state.knownWordIds=WORDS.map(word=>String(word.id));
    startGuidedRound()`);
  const original = app.evaluate('JSON.stringify(state.grammarProgress.sein)');
  assert.equal(app.evaluate('session.items.length'), 3);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Grammar review|No reviews yet|review due|id="grammarProgress"/);
  assert.match(app.elements.get('#content').innerHTML, /Question 1 of 3/);
  app.evaluate("answer('xyz');exitSession();resumeSession()");
  for (let i = 0; i < 2; i++) {
    assert.equal(app.evaluate('state.grammarReviews.sein[0]'), today);
    app.evaluate('answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  assert.deepEqual([...app.evaluate('state.grammarReviews.sein')], [today + 21, 1, '011']);
  assert.match(app.elements.get('#content').innerHTML, /2\/3 correct/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /21 days/);
  app.evaluate('renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /2 of 3 right · In 21 days/);
  app.evaluate('state.grammarReviews.sein[0]=dayNumber();startGuidedRound()');
  for (let i = 0; i < 3; i++) {
    app.evaluate("answer('xyz')");
    app.elements.get('#next').onclick();
  }
  assert.deepEqual([...app.evaluate('state.grammarReviews.sein')], [today + 3, 0, '011000']);
  assert.equal(app.evaluate('JSON.stringify(state.grammarProgress.sein)'), original);
  assert.equal(app.evaluate('state.answerLog.filter(entry=>entry[2]==="r").length'), 6);
});

test('a perfect 120-day review ends automatic reviews across upgrades, reloads and manual practice', async () => {
  const guest = async () => response({ user: null });
  const app = boot(guest, { ...empty(), grammarVersion: 7,
    grammarProgress: { sein: { answers: Array(32).fill(true), attempts: 32, passed: true } },
    grammarReviews: { sein: [1000, 3, '111111111'] }, knownWordIds: WORDS.map(w => String(w.id)),
  });
  await settle();
  assert.deepEqual([...app.evaluate('state.grammarReviews.sein')], [1000, 3, '111111111']);
  app.evaluate('startGuidedRound()');
  assert.equal(app.evaluate('session.current.review'), true);
  for (let i = 0; i < 3; i++) submitRecall(app);
  assert.equal(app.evaluate('state.grammarReviews.sein[1]'), grammar.REVIEWS_COMPLETE);
  const reopened = boot(guest, JSON.parse(app.storage.get('wortwerk-guest-progress')));
  await settle();
  assert.equal(reopened.evaluate('grammarPart().review'), false);
  assert.match(reopened.evaluate('grammarReviews()'), /Reviews complete/);
  reopened.evaluate("startRule('sein');answer('wrong');exitSession();scheduleLearnedWords()");
  assert.equal(reopened.evaluate("ruleStatus('sein').passed"), true);
  assert.equal(reopened.evaluate('state.grammarReviews.sein[1]'), grammar.REVIEWS_COMPLETE);
});

test('grammar checks advance, confirm a 2/3 final result once, and reset on a failed set', () => {
  const { firstReview, finishReviewSet, REVIEWS_COMPLETE } = grammar;
  const pass = [true, false, true];
  let review = firstReview(0);
  assert.deepEqual(review, [7, 0, '']);
  for (const [step, gap] of [21, 60, 120, 120].entries()) {
    const day = review[0];
    assert.deepEqual(finishReviewSet(review, [true, false, false], day), [day + 3, 0, '']);
    review = finishReviewSet(review, pass, day);
    assert.deepEqual(review, [day + gap, step + 1, '']);
  }
  assert.deepEqual(finishReviewSet(review, pass, review[0]), [review[0], REVIEWS_COMPLETE, '']);
  assert.deepEqual(finishReviewSet(review, [false, false, false], review[0]), [review[0] + 3, 0, '']);
  assert.deepEqual(finishReviewSet(review, [true], review[0]), review);
});

test('a blank typed answer or empty build is ignored instead of graded wrong', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const word = WORDS.find(entry => entry.de === 'der Käse');
  app.evaluate(`state.wordCorrectCounts[${word.id}]=6;state.wordCards={${word.id}:[dayNumber(),7,5,dayNumber()-7,2,0]};startWordRound([WORDS[${word.id}]],WORDS,{guided:true})`);
  assert.equal(app.evaluate('session.current.kind'), 'type', 'a learned word comes back as a typed check');
  app.evaluate("answer('   ')");
  assert.equal(app.evaluate('Boolean(session.locked)'), false);
  assert.equal(app.evaluate('state.answered'), 0);
  assert.equal(JSON.stringify(app.evaluate(`state.wordCards[${word.id}]`)), JSON.stringify(app.evaluate('[dayNumber(),7,5,dayNumber()-7,2,0]')), 'the check keeps its schedule');
  app.evaluate("session.current={...session.current,kind:'letters'};answer('')");
  assert.equal(app.evaluate('state.answered'), 0);
});

test('the grammar rule note appears after a mistake and stays folded after a correct answer', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("startRule('accusative')");
  assert.match(app.elements.get('#content').innerHTML, /class="mastery-note" id="ruleNote" hidden/);
  app.evaluate('answer(session.current.answer)');
  assert.equal(app.elements.get('#ruleNote').hidden, true);
  assert.match(app.elements.get('#content').innerHTML, /Theory &amp; examples/);
  app.elements.get('#next').onclick();
  app.evaluate("answer('wrong')");
  assert.equal(app.elements.get('#ruleNote').hidden, false);
});

test('first-use tips do not recur and the summary counts newly learned words', async () => {
  const app = await recallGuest();
  const html = () => app.elements.get('#content').innerHTML;
  app.evaluate('state.wordCorrectCounts={0:3};startWordRound([WORDS[0]],WORDS)');
  assert.match(html(), /Article optional/);
  submitRecall(app);
  app.evaluate('startWordRound([WORDS[0]],WORDS)');
  assert.doesNotMatch(html(), /Article optional|answerHint|Skips this word/);
  submitRecall(app);
  app.evaluate('startWordRound([WORDS[0]],WORDS)');
  submitRecall(app);
  assert.match(html(), /1 word learned/);
  assert.match(html(), /<details class="round-details"><summary>Round details/);
  assert.doesNotMatch(html(), /Saved on this device|id="retryMistakes"/);
  app.evaluate("startExtra('cafe')");
  assert.doesNotMatch(html(), /AI-generated/);
  app.evaluate("go('help')");
  assert.match(html(), /AI-generated/);
});

test('round summaries list the words that moved and Progress only names a strongest rule with a real record', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('startWordRound([WORDS[0]],WORDS);answer(session.current.answer)');
  app.elements.get('#next').onclick();
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /What moved/);
  assert.match(html, /0\/6 → 1\/6 correct/);
  app.evaluate("startRule('sein');answer(session.current.answer);renderProgress()");
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Strongest rule/, 'one answer is not a strength');
  assert.match(app.elements.get('#content').innerHTML, /id="resetBtn"/);
  app.evaluate("state.grammarProgress.sein={answers:Array(12).fill(true),attempts:12,passed:false};renderProgress()");
  assert.match(app.elements.get('#content').innerHTML, /Strongest rule/);
});

test('long single German words step the prompt down a size and English prompts use the interface font', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  assert.match(app.evaluate("promptBox('die Sehenswürdigkeit','de')"), /class="prompt long-word"/);
  assert.match(app.evaluate("promptBox('hospital')"), /class="prompt prompt-en"/);
  assert.doesNotMatch(app.evaluate("promptBox('das Haus','de')"), /long|prompt-en/);
});

test('the typed answer field is described by the question it answers', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const describedBy = (setup) => {
    app.evaluate(setup);
    const html = app.elements.get('#content').innerHTML;
    const ids = html.match(/id="typed"[^>]*aria-describedby="([^"]+)"/)?.[1].split(' ') ?? [];
    assert.ok(ids.includes('prompt'), setup);
    assert.match(html, /\sid="prompt" class="prompt/, 'prompt is the visible question');
    for (const id of ids) assert.match(html, new RegExp(`\\sid="${id}"`), `${id} resolves after ${setup}`);
  };
  describedBy("startRule('sein');renderRuleQuestion('type')");
  describedBy("state.wordCorrectCounts={[WORDS[2].id]:WORD_TARGET};session={type:'words',pool:[WORDS[2]],items:[WORDS[2]],index:0,roundCorrect:0,moves:[]};renderWordQuestion()");
});

test('exiting a guided round returns to Today', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.elements.get('#guidedStart').onclick();
  app.elements.get('#quit').onclick();
  assert.equal(app.evaluate('currentView'), 'today');
});

const voice = () => {
  const spoken = [];
  class SpeechSynthesisUtterance { constructor(text) { this.text = text; } }
  const speechSynthesis = { getVoices: () => [{ lang: 'de-DE', name: 'Deutsch' }], cancel() {}, speak: utterance => spoken.push(utterance), addEventListener() {} };
  return { spoken, extras: { speechSynthesis, SpeechSynthesisUtterance } };
};

test('short lessons earn XP, show the evidence after answering and leave assessments alone', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const records = () => app.evaluate('JSON.stringify([state.wordMastery,state.wordCorrectCounts,state.wordCards,state.grammarProgress,state.grammarReviews,state.practice])');
  const before = records();
  let answers = 0, xp = 0;
  for (const [id, lesson] of Object.entries(LESSONS)) {
    assert.ok(app.elements.get('#content').innerHTML.includes(`data-start="${id}"`));
    app.evaluate(`startExtra('${id}')`);
    for (const item of lesson.items) {
      const question = app.elements.get('#content').innerHTML;
      if (item.clip) {
        assert.ok(!question.includes(item.de));
        assert.ok((await readFile(`public/audio/cafe-${item.clip}.mp3`)).length > 1000);
      }
      if (item.options) assert.equal(new Set([item.answer, ...item.options]).size, item.options.length + 1);
      if (item.evidence) {
        assert.ok(question.includes(lesson.text));
        assert.ok(!question.includes('<mark>'));
        assert.ok(lesson.text.includes(item.evidence));
      }
      if (item.error) {
        app.evaluate("session.current.selected='Ich'");
        assert.equal(app.evaluate("matchesAnswer('bin')"), false);
        app.evaluate("session.current.selected='habe'");
      }
      const expected = item.gaps ? item.gaps.join(' ') : item.answer;
      app.evaluate(`answer(${JSON.stringify(expected)});answer('twice')`);
      assert.equal(app.elements.get('#feedback').className, 'feedback good');
      if (item.clip) assert.ok(app.elements.get('#feedback').innerHTML.includes(item.de));
      if (item.evidence) assert.ok(app.elements.get('#passage').innerHTML.includes(`<mark>${item.evidence}</mark>`));
      answers++;
      xp += item.options || item.gaps ? 1 : 2;
      app.elements.get('#next').onclick();
    }
    assert.equal(app.evaluate('savedSession()'), null);
    app.elements.get('#done').onclick();
  }
  assert.equal(app.evaluate('state.answered'), answers);
  assert.equal(app.evaluate('state.xp'), xp);
  assert.equal(app.evaluate('state.answerLog.every(entry=>entry[2]==="x" && EXERCISES.has(entry[3]))'), true);
  assert.equal(records(), before);
});

test('selected questions resume in order for the same learner and retries leave first attempts alone', async () => {
  const guest = async () => response({ user: null });
  const app = boot(guest, { ...empty(), grammarVersion: 5, lessonBest: { cafe: 5 } });
  await settle();
  app.evaluate("startPractice({bank:'cafe',level:'A2',topic:'Shopping'})");
  const order = app.evaluate('JSON.stringify(session.items)');
  assert.equal(app.evaluate('session.items.length'), 6);
  app.evaluate("answer('wrong');exitSession()");
  const signedIn = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 1 }),
    undefined, {}, {}, { storage: app.storage });
  await settle();
  assert.equal(signedIn.evaluate('savedSession()'), null);
  assert.equal(signedIn.evaluate('practiceSummary()'), '');
  const reloaded = boot(guest, undefined, {}, {}, { storage: app.storage });
  await settle();
  reloaded.evaluate('resumeSession()');
  assert.equal(reloaded.evaluate('JSON.stringify(session.items)'), order);
  assert.equal(reloaded.evaluate('session.index'), 1);
  assert.equal(reloaded.evaluate('session.current.id'), JSON.parse(order)[1].id);
  for (let i = 1; i < 6; i++) {
    reloaded.evaluate('answer(session.current.answer)');
    reloaded.elements.get('#next').onclick();
  }
  const summary = reloaded.evaluate('practiceSummary()');
  assert.match(summary, /Listen · /);
  reloaded.evaluate('retryMistakes()');
  assert.equal(reloaded.evaluate('session.current.id'), JSON.parse(order)[0].id);
  reloaded.evaluate('answer(session.current.answer)');
  reloaded.elements.get('#next').onclick();
  assert.equal(reloaded.evaluate('practiceSummary()'), summary);
  assert.equal(reloaded.evaluate('state.lessonBest.cafe'), 5);
  reloaded.elements.get('#again').onclick();
  assert.equal(reloaded.evaluate("session.items.every(ref=>EXERCISES.get(ref.id).item.topic==='Shopping' && EXERCISES.get(ref.id).item.level==='A2')"), true);
});

test('selected reading saves individual answers and a complete passage score to the signed-in account', async () => {
  const posts = [];
  const app = boot(async (path, init) => {
    if (init?.method !== 'POST') return response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 0 });
    posts.push(JSON.parse(init.body));
    return response({ saved: true, revision: posts.length });
  });
  await settle();
  app.evaluate("startPractice({bank:'reading',level:'A1',topic:'Everyday'})");
  const lesson = app.evaluate('session.lesson');
  for (const item of LESSONS[lesson].items) {
    assert.equal(app.evaluate('session.current.id'), item.id);
    app.evaluate('answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  await app.evaluate('flushProgress()');
  const { userId, progress } = posts.at(-1);
  assert.equal(userId, user.id);
  assert.deepEqual(progress.answerLog.map(entry => entry[3]), LESSONS[lesson].items.map(item => item.id));
  assert.deepEqual(progress.lessonBest, { [lesson]: 3 });
  assert.equal(progress.xp, 4);
  assert.deepEqual(progress.wordCards, {});
  assert.deepEqual(progress.grammarProgress, {});
  assert.match(app.evaluate('practiceSummary()'), /Reading · comprehension.*2 of 2 right.*Reading · response.*1 of 1 right/);
});

test('Today shows the best full lesson score across resumes and reloads, excluding mistake retries', async () => {
  const guest = async () => response({ user: null });
  const app = boot(guest, { ...empty(), grammarVersion: 4 });
  await settle();
  const submit = value => {
    app.evaluate(`answer(${value})`);
    app.elements.get('#next').onclick();
  };
  app.evaluate("startExtra('neighbours')");
  submit('session.current.answer');
  app.evaluate('exitSession()');
  assert.equal(app.evaluate('state.lessonBest.neighbours'), undefined);
  app.evaluate('resumeSession()');
  submit('session.current.answer');
  submit("'wrong'");
  app.evaluate('retryMistakes()');
  submit('session.current.answer');
  app.elements.get('#done').onclick();
  assert.match(app.elements.get('#content').innerHTML, /Best 2\/3/);
  for (const last of ['session.current.answer', "'wrong'"]) {
    app.evaluate("startExtra('neighbours')");
    submit('session.current.answer');
    submit('session.current.answer');
    submit(last);
    app.elements.get('#done').onclick();
  }
  const saved = JSON.parse(app.storage.get('wortwerk-guest-progress'));
  assert.deepEqual(saved.lessonBest, { neighbours: 3 });
  const reloaded = boot(guest, saved);
  await settle();
  assert.match(reloaded.elements.get('#content').innerHTML, /New neighbours[^]*?✓ Completed · 3\/3/);
});

async function recallGuest(extras = {}, storage) {
  const app = boot(async () => response({ user: null }), empty(), extras, {}, { storage });
  await settle();
  // Keep the example decks in catalogue order without fixing random answer-log IDs.
  app.evaluate('shuffle=values=>[...values]');
  return app;
}

const assessmentSnapshot = app => app.evaluate('JSON.stringify([state.wordMastery,state.wordCorrectCounts,state.wordCards,state.grammarProgress,state.grammarReviews,state.practice])');
const submitRecall = (app, value = app.evaluate('session.current.answer')) => {
  app.evaluate(`answer(${JSON.stringify(value)})`);
  app.elements.get('#next').onclick();
};

test('every picture has four distinct choices including the target, then a different view for typing', async () => {
  const app = await recallGuest();
  app.evaluate("startRecall('pictures')");
  for (const id of learning.PICTURES.flat()) {
    const target = WORDS.find(w => w.id === id).de;
    app.evaluate(`session.items=[{id:'pic-${id}-pick'}];renderCurrent()`);
    const html = () => app.elements.get('#content').innerHTML;
    const options = [...html().matchAll(/data-answer="([^"]+)"/g)].map(match => match[1]);
    assert.equal(options.length, 4, target);
    assert.equal(new Set(options).size, 4, target);
    assert.ok(options.includes(target), target);
    assert.ok(html().includes('/pictures/' + id + '-1.svg'));
    app.evaluate(`session.items=[{id:'pic-${id}-type'}];renderCurrent()`);
    assert.ok(html().includes('/pictures/' + id + '-2.svg'));
    assert.equal(app.evaluate('session.current.answer'), target);
  }
});

test('picture cues advance regular word steps two and four and leave the other prompts alone', async () => {
  const app = await recallGuest();
  const html = () => app.elements.get('#content').innerHTML;
  app.evaluate("const apple=WORD_BY_ID.get(0);state.wordCorrectCounts={0:1};startWordRound([apple],WORDS)");
  assert.match(html(), /pictures\/0-1\.svg/);
  assert.equal(app.evaluate('session.current.kind'), 'choice');
  app.elements.get('#asText').onclick();
  assert.equal(app.evaluate('savedSession().textMode'), true);
  submitRecall(app);
  assert.equal(app.evaluate('wordCorrect(apple)'), 2);
  assert.equal(app.evaluate('state.answerLog.at(-1)[2]'), 'w');
  app.evaluate('startWordRound([apple],WORDS)');
  assert.doesNotMatch(html(), /pictureCue/);
  submitRecall(app);
  app.evaluate('startWordRound([apple],WORDS)');
  assert.match(html(), /pictures\/0-2\.svg[^]*aria-describedby="pictureCue answerHint"/);
  app.elements.get('#pictureCue img').onerror();
  assert.equal(app.elements.get('#pictureCue span').hidden, false);
  submitRecall(app, 'Apfel');
  assert.equal(app.evaluate('wordCorrect(apple)'), 4);
  app.evaluate('startWordRound([apple],WORDS)');
  assert.doesNotMatch(html(), /pictureCue/);
  app.evaluate('state.wordCorrectCounts[119]=3;startWordRound([WORD_BY_ID.get(119)],WORDS)');
  assert.equal(app.evaluate("matchesAnswer('die Rad')"), false);
  submitRecall(app, 'das Rad');
  assert.equal(app.evaluate('state.wordCorrectCounts[119]'), 4);
});

test('a picture article mistake uses the same clue as grammar', async () => {
  const app = await recallGuest();
  app.evaluate("startRecall('pictures');session.items=[{id:'pic-25-article'}];renderCurrent()");
  const tip = genderTip('Straße', 'die');
  assert.ok(tip && !app.elements.get('#content').innerHTML.includes(tip));
  app.evaluate("answer('der')");
  assert.ok(app.elements.get('#feedback').innerHTML.includes(tip));
  assert.ok(app.evaluate('session.missed[0]').includes(tip));
});

test('picture practice retains the cue on reload and retries only misses', async () => {
  const started = await recallGuest();
  const before = assessmentSnapshot(started);
  started.evaluate("startRecall('pictures')");
  assert.match(started.elements.get('#content').innerHTML, /pictures\/0-1\.svg/);
  started.elements.get('#asText').onclick();
  assert.equal(started.elements.get('#pictureCue img').hidden, true);
  assert.equal(started.evaluate('state.answered'), 0);
  const app = await recallGuest({}, started.storage);
  app.elements.get('#resumeRound').onclick();
  assert.match(app.elements.get('#content').innerHTML, /pictures\/0-1\.svg" hidden.*lang="en">apple</);
  app.elements.get('#asText').onclick();
  assert.equal(app.evaluate('session.index'), 0);
  submitRecall(app, 'der Apfel');
  submitRecall(app);
  assert.match(app.elements.get('#content').innerHTML, /___ Orange/);
  submitRecall(app, 'die');
  submitRecall(app);
  assert.equal(app.evaluate('session.current.kind'), 'letters');
  assert.equal(app.evaluate('session.current.opts.join("")'), 'Fahrrad');
  submitRecall(app, 'Fahrrad');
  submitRecall(app);
  assert.match(app.elements.get('#content').innerHTML, /pictures\/118-2\.svg/);
  app.evaluate("answer('die Auto');answer('das Auto')");
  assert.equal(app.evaluate('state.xp'), 6, 'a wrong article stays wrong after a duplicate submission');
  app.elements.get('#next').onclick();
  submitRecall(app, 'Zug');
  assert.match(app.elements.get('#content').innerHTML, /7\/8 correct<\/strong> · \+8 XP/);
  const summary = app.evaluate('practiceSummary()');
  assert.match(summary, /Picture vocabulary.*7 of 8 right/);
  app.elements.get('#retryMistakes').onclick();
  assert.equal(app.evaluate('session.items.length'), 1);
  assert.match(app.elements.get('#content').innerHTML, /pictures\/118-2\.svg/);
  submitRecall(app, 'Auto');
  assert.equal(app.evaluate('state.answerLog.at(-1)[3]'), 'retry');
  assert.equal(app.evaluate('practiceSummary()'), summary);
  assert.equal(app.evaluate('state.xp'), 10);
  assert.equal(app.evaluate('state.answered'), 9);
  assert.equal(assessmentSnapshot(app), before);
});

test('riddles show all three clues immediately, accept synonyms and count only one typed answer', async () => {
  const app = await recallGuest();
  app.evaluate("startRecall('clues')");
  const html = () => app.elements.get('#content').innerHTML;
  assert.match(html(), /Ich bin ein Tier.*Ich gebe Milch.*Ich mache „Muh“/);
  assert.doesNotMatch(html(), /nextClue|clueCount|free|die Kuh/);
  app.evaluate('session.items[0].shown=1;persistSession();exitSession();resumeSession()');
  assert.match(html(), /Ich mache „Muh“/, 'a partially revealed old round also shows every clue');
  assert.equal(app.evaluate('state.answered'), 0);
  app.evaluate("answer('Kuh');answer('Kuh')");
  assert.doesNotMatch(app.elements.get('#feedback').innerHTML, /clues? used/);
  app.elements.get('#next').onclick();
  submitRecall(app);
  app.evaluate("answer('der Hausschluessel')");
  assert.match(app.elements.get('#feedback').innerHTML, /Richtig!/);
  assert.equal(app.evaluate('state.answerLog.at(-1)[3]'), 'clue-schluessel');
  assert.equal(app.evaluate('state.xp'), 6);
  assert.equal(app.evaluate('state.answered'), 3);
});

test('compound spelling withholds the article until the second answer', async () => {
  const app = await recallGuest();
  app.evaluate("startRecall('compounds')");
  assert.match(app.elements.get('#content').innerHTML, /Sonne \+ Brille/);
  app.evaluate("answer('Sonnenbrille')");
  const feedback = app.elements.get('#feedback').innerHTML;
  assert.match(feedback, /Richtig!.*Sonnenbrille/);
  assert.doesNotMatch(feedback, /\bdie\b|g-die|last noun/);
  app.elements.get('#next').onclick();
  assert.match(app.elements.get('#content').innerHTML, /___ Sonnenbrille/);
  app.evaluate("answer('die')");
  assert.match(app.elements.get('#feedback').innerHTML, /linking -n-.*die Brille/);
  assert.equal(app.evaluate('state.answerLog.map(e=>e[3]).join()'), 'join-sonnenbrille,join-sonnenbrille-article');
  assert.equal(app.evaluate('state.xp'), 2);
});

test('personal challenges use actual vocabulary misses and practised nouns without advancing ladders', async () => {
  const app = await recallGuest();
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Personal challenges/);
  app.evaluate("startWordRound(WORDS.filter(w=>w.pos==='noun'&&w.nounForm!=='plural').slice(0,10),WORDS)");
  for (let i = 0; i < 10; i++) submitRecall(app, i < 5 ? 'xyz' : undefined);
  app.evaluate("go('today')");
  const [main, more] = app.elements.get('#content').innerHTML.split('<details class="more-practice">');
  assert.match(main, /Revisit five missed words/);
  assert.doesNotMatch(main, /Recall ten articles|Use your German/);
  assert.match(more, /Recall ten articles/);
  const before = assessmentSnapshot(app);
  const expected = app.evaluate('state.answerLog.slice(0,5).map(e=>e[3]).sort().join()');
  app.evaluate("startRecall('missed')");
  assert.equal(app.evaluate("session.items.map(ref=>ref.id.split(':')[1]).sort().join()"), expected);
  for (let i = 0; i < 5; i++) submitRecall(app);
  app.elements.get('#done').onclick();
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Revisit five missed words/);
  app.evaluate("startRecall('articles')");
  assert.equal(app.evaluate('session.items.length'), 10);
  for (let i = 0; i < 10; i++) submitRecall(app);
  assert.equal(app.evaluate('session.roundCorrect'), 10);
  assert.equal(assessmentSnapshot(app), before);
});

test('Recall ten articles explains a missed article with the grammar cue only after answering', async () => {
  const app = await recallGuest();
  const tip = genderTip('Rechnung', 'die');
  assert.ok(tip);
  app.evaluate(`const target=WORDS.find(w=>w.de==='die Rechnung');
    const nouns=WORDS.filter(w=>w.pos==='noun'&&w.nounForm!=='plural'&&w!==target).slice(0,9);
    state.answerLog=[...nouns,target].map(w=>logEntry(Date.now(),'w',w.id,true));
    startRecall('articles')`);
  assert.equal(app.evaluate('session.current.solution'), 'die Rechnung');
  assert.ok(!app.elements.get('#content').innerHTML.includes(tip));
  const before = assessmentSnapshot(app);
  submitRecall(app, 'der');
  assert.ok(app.elements.get('#feedback').innerHTML.includes(tip));
  for (let i = 1; i < 10; i++) submitRecall(app);
  assert.ok(app.elements.get('#content').innerHTML.includes(tip));
  app.evaluate('retryMistakes()');
  submitRecall(app, 'die');
  assert.ok(!app.elements.get('#feedback').innerHTML.includes(tip));
  app.evaluate(`const plain=WORDS.find(w=>w.pos==='noun'&&w.nounForm!=='plural'&&!genderTip(w.de.slice(4),w.de.slice(0,3)));
    session.items=[{id:'article:'+plain.id}];session.index=0;session.locked=false;renderCurrent();
    answer(session.current.answer==='der'?'die':'der')`);
  assert.doesNotMatch(app.elements.get('#feedback').innerHTML, /mistake-note|cover the article/);
  assert.doesNotMatch(app.evaluate('session.missed.at(-1)'), /mistake-note|cover the article/);
  assert.equal(assessmentSnapshot(app), before);
});

test('the grammar challenge replays three exact missed questions without touching topic scores', async () => {
  const app = await recallGuest();
  app.evaluate("startRule('sein')");
  const prompts = [];
  for (let i = 0; i < 3; i++) {
    prompts.push(app.evaluate('session.current.prompt'));
    submitRecall(app, 'wrong');
  }
  assert.equal(app.evaluate("state.answerLog.map(e=>e.slice(2).join(':')).join()"), 'g:sein:0:1,g:sein:0:2,g:sein:0:3');
  app.evaluate("go('today')");
  assert.match(app.elements.get('#content').innerHTML, /Correct three grammar mistakes/);
  const before = assessmentSnapshot(app);
  app.evaluate("startRecall('fixes')");
  for (const prompt of prompts.reverse()) {
    assert.equal(app.evaluate('session.current.prompt'), prompt);
    submitRecall(app);
  }
  assert.match(app.elements.get('#content').innerHTML, /3 grammar mistakes corrected out of three/);
  assert.equal(app.evaluate('state.xp'), 3);
  assert.equal(assessmentSnapshot(app), before);
  app.elements.get('#done').onclick();
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Correct three grammar mistakes/);
});

function recordingPlayer() {
  const played = [];
  class Audio {
    constructor(url) { this.url = url; }
    async play() { played.push(this); this.onplaying(); }
    pause() { this.paused = true; }
  }
  return { Audio, played };
}

test('articles and picture nouns stay silent until a German voice is available', async () => {
  const { Audio, played } = recordingPlayer();
  const { extras, spoken } = voice();
  const voices = [];
  extras.speechSynthesis.getVoices = () => voices;
  const app = await recallGuest({ ...extras, Audio });
  app.evaluate("speak('die Milch');autoSpeak('die Kartoffel');speak('die')");
  voices.push({ lang: 'en-US', name: 'English' });
  app.evaluate("loadVoices();autoSpeak('die Milch');speak('die Kartoffel');speak('die')");
  assert.equal(spoken.length, 0);
  assert.equal(app.elements.get('#soundBtn').hidden, true);
  voices.push({ lang: 'de-DE', name: 'Deutsch' });
  app.evaluate("loadVoices();autoSpeak('die Kartoffel');state.sound=false;autoSpeak('die Milch');speak('die')");
  assert.equal(app.elements.get('#soundBtn').hidden, false);
  assert.deepEqual(spoken.map(u => [u.text, u.voice.name]), [['die Kartoffel', 'Deutsch'], ['die', 'Deutsch']]);
  assert.equal(played.length, 0);
});

test('every vocabulary entry and standalone article uses German TTS without loading clips', async () => {
  const { Audio, played } = recordingPlayer();
  const { extras, spoken } = voice();
  const app = await recallGuest({ ...extras, Audio });
  app.evaluate("for(const word of WORDS)autoSpeak(word.de);for(const article of ['der','die','das'])speak(article)");
  assert.deepEqual(spoken.map(u => u.text), [...WORDS.map(w => w.de), 'der', 'die', 'das']);
  assert.ok(spoken.every(u => u.voice.lang === 'de-DE' && u.lang === 'de-DE'));
  assert.equal(played.length, 0);
});

test('sound contrasts replay slowly and text alternatives stay separate on resume and in results', async () => {
  const { Audio, played } = recordingPlayer();
  const app = await recallGuest({ Audio });
  app.evaluate("startRecall('sounds')");
  assert.equal(played[0].url, '/audio/phase2/kirche.mp3');
  app.elements.get('#playSlow').onclick();
  assert.equal(played[0].paused, true);
  assert.equal(played[1].playbackRate, 0.75);
  submitRecall(app, 'Kirche');
  assert.match(app.elements.get('#feedback').innerHTML, /Kirche.*church.*Kirsche.*cherry/);
  app.elements.get('#readInstead').onclick();
  assert.equal(played.at(-1).paused, true);
  app.evaluate('exitSession();resumeSession()');
  assert.match(app.elements.get('#content').innerHTML, /Text practice.*city/);
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /id="playAudio"/);
  submitRecall(app, 'Stadt');
  assert.equal(app.evaluate("state.answerLog.map(e=>e[3]).join()"), 'sound-kirche,meaning-stadt');
  assert.match(app.evaluate('practiceSummary()'), /Sound contrasts.*1 of 1 right.*Sound contrasts · text.*1 of 1 right/);
});

test('reviewing the shopping transcript after grading keeps listening credit and resumes on the next question', async () => {
  const { Audio } = recordingPlayer();
  for (const answer of ['2 €', '4 €']) {
    const app = await recallGuest({ Audio });
    app.evaluate("startExtra('cafe',{bank:'cafe'},[{id:'listen-17'},{id:'listen-18'}])");
    app.evaluate(`answer('${answer}')`);
    const button = app.elements.get('#readInstead');
    const transcript = app.elements.get('#transcript');
    assert.equal(button.textContent, 'Show transcript');
    assert.equal(transcript.hidden, true);
    button.onclick();
    assert.equal(transcript.hidden, false);
    assert.equal(transcript.textContent, 'Der Käse kostet vier Euro, das Brot nur zwei.');
    assert.equal(button.textContent, 'Hide transcript');
    app.elements.get('#playSlow').onclick();
    assert.equal(transcript.hidden, false);
    button.onclick();
    assert.equal(transcript.hidden, true);
    assert.equal(app.evaluate('state.answerLog.at(-1)[3]'), 'listen-17');
    assert.equal(app.evaluate('state.answered'), 1);
    assert.equal(app.evaluate('savedSession().index'), 1);
    assert.equal(app.evaluate('session.items[0].reading'), undefined);
  }
});

test('the listening challenge requires recent audio practice and six attempts by ear', async () => {
  const { Audio } = recordingPlayer();
  const app = await recallGuest({ Audio });
  app.evaluate("startExtra('cafe')");
  app.elements.get('#readInstead').onclick();
  submitRecall(app);
  app.evaluate('exitSession()');
  assert.doesNotMatch(app.elements.get('#content').innerHTML, /Finish a listening round/);
  app.evaluate('resumeSession()');
  submitRecall(app);
  app.evaluate('exitSession()');
  assert.match(app.elements.get('#content').innerHTML, /Finish a listening round/);
  app.evaluate("startRecall('listening')");
  app.elements.get('#readInstead').onclick();
  for (let i = 0; i < 6; i++) submitRecall(app);
  assert.match(app.elements.get('#content').innerHTML, /Transcript used/);
  app.elements.get('#again').onclick();
  for (let i = 0; i < 6; i++) submitRecall(app);
  assert.match(app.elements.get('#content').innerHTML, /Listening challenge complete/);
  assert.equal(app.evaluate('state.lessonBest.cafe'), undefined);
});

test('a short retry cannot restart a three-question goal with just one item', async () => {
  const app = await recallGuest();
  app.evaluate("startRule('sein')");
  for (let i = 0; i < 3; i++) submitRecall(app, 'wrong');
  app.evaluate("startRecall('fixes')");
  submitRecall(app, 'wrong');
  submitRecall(app);
  submitRecall(app);
  app.elements.get('#retryMistakes').onclick();
  submitRecall(app);
  assert.equal(app.elements.get('#again').hidden, true);
  app.evaluate("startRecall('fixes')");
  assert.equal(app.evaluate('session'), null);
});

test('unheard prompts cannot count as listening, even via shortcuts or a blocked autoplay', async () => {
  class BlockedAudio {
    async play() { throw Object.assign(new Error(), { name: 'NotAllowedError' }); }
    pause() {}
  }
  for (const Audio of [undefined, BlockedAudio]) {
    const app = await recallGuest({ Audio });
    for (const start of ["startExtra('cafe')", "startRecall('sounds')"]) {
      app.evaluate(start);
      await settle();
      app.evaluate('answer(session.current.answer)');
      assert.equal(app.evaluate('session.roundAnswered'), 0);
      app.elements.get('#readInstead').onclick();
      submitRecall(app);
    }
    assert.equal(app.evaluate('state.answerLog.map(e=>e[3]).join()'), 'read:listen-01,meaning-kirche');
    app.evaluate('exitSession()');
    assert.doesNotMatch(app.elements.get('#content').innerHTML, /Finish a listening round/);
  }
  const { extras, spoken } = voice();
  const app = await recallGuest({ ...extras, Audio: undefined });
  app.evaluate("startRecall('sounds');answer('Kirche')");
  assert.equal(app.evaluate('state.answered'), 0);
  spoken.at(-1).onstart();
  submitRecall(app, 'Kirche');
  assert.equal(app.evaluate('state.answerLog[0][3]'), 'sound-kirche');
});

test('existing and newly claimed pages request offline media from the classic worker', async () => {
  const messages = [], registrations = [], events = {};
  const serviceWorker = {
    controller: { postMessage: message => messages.push(message) },
    addEventListener(name, fn) { events[name] = fn; },
    async register(...args) { registrations.push(args); },
  };
  const app = await recallGuest({ navigator: { serviceWorker } });
  assert.deepEqual(registrations, [['/sw.js']]);
  assert.equal(messages[0].shell.length, 0);
  assert.equal(messages[0].media.filter(path => path.startsWith('/pictures/')).length, 500);
  app.evaluate("globalThis.performance={getEntriesByType:()=>[{name:'/app.js'}]}");
  events.controllerchange();
  assert.deepEqual([...messages[1].shell], ['/', '/app.js']);
  assert.deepEqual(messages[1].media, messages[0].media);
});

test('a missing picture affects only its own prompt and valid equivalent nouns count', async () => {
  const app = await recallGuest();
  app.evaluate("startRecall('pictures')");
  app.elements.get('#pictureCue img').onerror();
  assert.equal(app.elements.get('#pictureCue span').hidden, false);
  assert.equal(app.elements.get('#asText').hidden, true);
  assert.ok(!app.evaluate('savedSession().textMode'));
  app.evaluate("session.items=[{id:'pic-118-type'},{id:'pic-119-type'}];renderCurrent()");
  submitRecall(app, 'der Wagen');
  submitRecall(app, 'das Rad');
  assert.equal(app.evaluate('state.correct'), 2);
});

test('café recordings replay slowly, stop on exit and resume at the next question with mistakes to retry', async () => {
  const { Audio, played } = recordingPlayer();
  const app = boot(async () => response({ user: null }), empty(), { Audio });
  await settle();
  app.evaluate("startExtra('cafe')");
  app.elements.get('#playSlow').onclick();
  assert.equal(played[0].url, '/audio/cafe-1.mp3');
  assert.equal(played[0].paused, true);
  assert.equal(played[1].playbackRate, 0.75);
  app.elements.get('#otherVoice').onclick();
  assert.equal(played.at(-1).url, '/audio/phase2/cafe-1.mp3');
  app.evaluate('exitSession();resumeSession()');
  assert.equal(played.at(-1).url, '/audio/phase2/cafe-1.mp3');
  assert.equal(app.evaluate('state.answered'), 0);
  app.elements.get('#readInstead').onclick();
  assert.equal(app.elements.get('#transcript').textContent, LESSONS.cafe.items[0].de);
  assert.equal(app.elements.get('#transcript').hidden, false);
  app.evaluate("answer('Coffee');exitSession();resumeSession()");
  assert.equal(app.evaluate('state.answerLog[0][3]'), 'read:listen-01');
  assert.equal(played.at(-1).url, '/audio/cafe-2.mp3');
  app.evaluate('exitSession()');
  assert.equal(played.at(-1).paused, true);
  app.evaluate('resumeSession();finishSession();retryMistakes()');
  assert.equal(played.at(-1).url, '/audio/cafe-1.mp3');
  assert.equal(app.evaluate('session.items.length'), 1);
  app.evaluate('answer(session.current.answer)');
  app.elements.get('#playSlow').onclick();
  app.elements.get('#next').onclick();
  assert.equal(played.at(-1).paused, true, 'the last replay stops at the summary');
});

test('failed replay never replaces the café transcript in reading mode', async () => {
  for (const name of ['NotAllowedError', 'NotSupportedError']) {
    class Audio { async play() { throw Object.assign(new Error(), { name }); } pause() {} }
    const app = boot(async () => response({ user: null }), empty(), { Audio });
    await settle();
    app.evaluate("startExtra('cafe')");
    app.elements.get('#readInstead').onclick();
    app.elements.get('#playSlow').onclick();
    await settle();
    assert.equal(app.elements.get('#transcript').textContent, LESSONS.cafe.items[0].de, name);
    assert.equal(app.elements.get('#transcript').hidden, false, name);
  }
});

test('a late speech error after leaving listening is ignored', async () => {
  const { extras, spoken } = voice();
  const app = await recallGuest({ ...extras, Audio: undefined });
  app.evaluate("startExtra('cafe');exitSession()");
  const status = app.elements.get('#audioStatus');
  const before = status.textContent;
  spoken.at(-1).onerror({ error: 'network' });
  assert.equal(status.textContent, before);
});

test('missing recordings fall back to German speech or offer reading without giving away the text', async () => {
  const { extras, spoken } = voice();
  class Audio { async play() { throw new Error('offline'); } pause() {} }
  for (const device of [extras, {}]) {
    const app = boot(async () => response({ user: null }), empty(), { ...device, Audio });
    await settle();
    app.evaluate("startExtra('cafe')");
    await settle();
    if (device === extras) assert.equal(spoken.at(-1).text, LESSONS.cafe.items[0].de);
    else assert.match(app.elements.get('#audioStatus').textContent, /Read instead/);
    assert.ok(!app.elements.get('#content').innerHTML.includes(LESSONS.cafe.items[0].de));
  }
});

test('Today spaces the six steps over local days and keeps the next step available after a miss', async () => {
  const app = await recallGuest();
  app.evaluate(`const target=WORDS[0],localDay=dayNumber;
    let today=localDay();
    dayNumber=date=>date?localDay(date):today;
    const targetReady=()=>planRound().practise.includes(target)`);
  for (const [i, gap] of [1, 1, 2, 3, 7].entries()) {
    app.evaluate(`state.wordCorrectCounts[0]=${i+1};
      state.answerLog=[logEntry(daysAgo(0).getTime(),'w',0,true,${i})];
      today=localDay()+${gap}-1`);
    if (gap) assert.equal(app.evaluate('targetReady()'), false, 'too early for step ' + (i + 2));
    assert.equal(app.evaluate('today++;targetReady()'), true);
  }
  app.evaluate("today=localDay();state.answerLog.push(logEntry(Date.now(),'w',0,false,5))");
  assert.equal(app.evaluate('targetReady()'), true);
  assert.equal(app.evaluate('state.answerLog=[];targetReady()'), true, 'legacy progress has no timestamps');
});

test('a correct first answer rests for the day while missed words can return', async () => {
  const app = await recallGuest();
  app.evaluate('startGuidedRound()');
  const first = app.evaluate('session.current.word.id');
  submitRecall(app);
  const second = app.evaluate('session.current.word.id');
  submitRecall(app, 'wrong');
  const next = app.evaluate('guidedWords().map(w=>w.id)');
  assert.ok(!next.includes(first));
  assert.ok(next.includes(second));
  app.evaluate(`startWords([WORD_BY_ID.get(${first})])`);
  assert.equal(app.evaluate('session.current.word.id'), first, 'manual practice is still available');
});

test('Today reserves two new words in a balanced round and lets retired words be practised voluntarily', async () => {
  const app = await recallGuest();
  app.evaluate(`for(const w of WORDS.slice(0,6))state.wordCorrectCounts[w.id]=1;
    for(const w of WORDS.slice(6,10)){state.wordCorrectCounts[w.id]=6;state.wordCards[w.id]=[dayNumber(),3,5,dayNumber()-3,1,0]}
    state.wordCards[9]=[dayNumber(),365,5,dayNumber()-365,5,0];
    const plan=planRound()`);
  assert.deepEqual([...app.evaluate('[plan.fresh.length,plan.practise.length,plan.checks.length]')], [2,5,3]);
  assert.equal(app.evaluate('new Set(guidedWords(plan)).size'), 10);
  assert.equal(app.evaluate('guidedWords(plan).includes(WORDS[9])'), false);
  app.evaluate('renderProgress()');
  app.elements.get('#graduatedWords').onclick();
  assert.equal(app.evaluate('session.current.word.id'), 9);
  const before = assessmentSnapshot(app);
  submitRecall(app, 'wrong');
  assert.equal(assessmentSnapshot(app), before);
});

test('Today prioritises misses, preserves a new word on busy days and keeps scheduling details in Progress', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate(`state.wordMastery=Object.fromEntries(WORDS.slice(0,20).map(w=>[w.id,17]));state.wordCorrectCounts=Object.fromEntries(WORDS.slice(0,20).map(w=>[w.id,1]));
    state.answerLog=[logEntry(Date.now(),'w',19,false,1,'bbbbbbbb')]`);
  assert.equal(app.evaluate('planRound().fresh.length'), 1);
  app.evaluate("state.answerLog.push(logEntry(Date.now(),'w',3,true,0,'aaaaaaaa'))");
  assert.equal(app.evaluate('planRound().fresh.length'), 0, 'work down a backlog once a new word has appeared today');
  assert.equal(app.evaluate('planRound().practise.length'), 10);
  assert.equal(app.evaluate('planRound().practise[0].id'), 19, 'the last missed word comes first');
  assert.equal(app.evaluate('planRound().practise.some(word=>word.id===3)'), false, 'a correct answer waits until at least tomorrow');
  // A large queue can use six slots, leaving the rest for learning.
  app.evaluate('for(const w of WORDS.slice(30,42)){state.wordCorrectCounts[w.id]=6;state.wordCards[w.id]=[dayNumber()-(w.id-30),3,5,dayNumber()-(w.id-30)-3,1,0]}');
  assert.equal(app.evaluate('planRound().checks.length'), 6);
  assert.equal(app.evaluate('planRound().checks[0].id'), 41, 'the most overdue check first');
  assert.equal(app.evaluate('planRound().practise.length'), 4);
  app.evaluate('renderProgress()');
  assert.match(app.elements.get('#content').innerHTML, /12 words ready for practice/);
  assert.match(app.elements.get('#content').innerHTML, /11 days overdue/);
  assert.doesNotMatch(app.evaluate('dueList()'), /lang="de"/, 'the queue does not reveal German answers');
  app.evaluate('renderToday()');
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /<li>10 familiar words<\/li>/);
  assert.doesNotMatch(html, /overdue|checks due|New words wait/);
  app.elements.get('#guidedStart').onclick();
  assert.equal(app.evaluate('session.items.length'), 13);
  assert.equal(app.evaluate('session.items[0].id'), 41);

  // With nothing in progress and no new words left, a whole round can be checks.
  app.evaluate('state.wordMastery={};state.wordCorrectCounts=Object.fromEntries(WORDS.slice(30,42).map(w=>[w.id,6]));state.knownWordIds=WORDS.filter(w=>w.id<30||w.id>=42).map(w=>String(w.id))');
  assert.equal(app.evaluate('planRound().checks.length'), 10);
  assert.equal(app.evaluate('dueChecks().length'), 12);
});

test('a mixed round and its grammar retry count every first attempt once', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('startGuidedRound()');
  for (let i = 0; i < 13; i++) {
    app.evaluate("answer(itemKind()==='grammar'?'xyz':session.current.answer)");
    app.elements.get('#next').onclick();
  }
  assert.match(app.elements.get('#content').innerHTML, /10\/13 correct/);
  app.evaluate('retryMistakes()');
  for (let i = 0; i < 3; i++) {
    app.evaluate('answer(session.current.answer)');
    app.elements.get('#next').onclick();
  }
  assert.match(app.elements.get('#content').innerHTML, /3\/3 correct/);
});

test('exiting during a grammar hint preserves the ten-question limit', async () => {
  const app = boot(async () => response({ user: null }), empty(), {}, { 'wortwerk-grammar-input': 'type' });
  await settle();
  app.evaluate("startRule('sein');answer('xyz');exitSession();go('today')");
  assert.match(app.elements.get('#content').innerHTML, /Resume .*9 left/);
  app.evaluate('resumeSession()');
  for (let i = 1; i < 10; i++) {
    app.evaluate('answer(session.current.answer)');
    if (i < 9) app.elements.get('#next').onclick();
  }
  assert.equal(app.evaluate('savedSession()'), null);
  assert.equal(app.evaluate('state.answered'), 10);
});

test('the sentence workshop accepts reviewed variants without relaxing word order or verb endings', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  for (const [id, valid, invalid] of [
    ['sentence-98', 'Spielt ihr gerne Tennis?', 'Spielen ihr gerne Tennis?'],
    ['sentence-100', 'Wenn ich Zeit habe, dann spiele ich Gitarre.', 'Wenn ich Zeit habe, dann ich spiele Gitarre.'],
  ]) {
    app.evaluate(`startExtra('sentences',{bank:'sentences'},[EXERCISES.get('${id}').item])`);
    assert.equal(app.evaluate(`matchesAnswer('${invalid}')`), false);
    app.evaluate(`answer('${valid}')`);
    assert.equal(app.evaluate('session.roundCorrect'), 1);
    assert.equal(app.evaluate('state.answerLog.at(-1)[3]'), id);
  }
  assert.equal(app.evaluate('state.xp'), 4);
});

test('sentence rewrites give a clue and grade only the first try, including the final item', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("startExtra('sentences')");
  const items = LESSONS.sentences.items;
  for (const [i, item] of items.entries()) {
    if (item.options || item.gaps || item.error) {
      if (item.error) app.evaluate("session.current.selected='habe'");
      app.evaluate('answer(session.current.answer)');
    } else {
      app.evaluate("answer('xyz')");
      const feedback = app.elements.get('#feedback');
      assert.equal(feedback.className, 'feedback hint');
      assert.ok(feedback.innerHTML.includes(item.retryHint));
      assert.ok(!feedback.innerHTML.includes(item.answer));
      assert.doesNotMatch(feedback.innerHTML, /gap|blank|translation|id="next"/);
      const xp = app.evaluate('state.xp');
      app.evaluate(i === items.length - 1 ? "answer('xyz')" : 'answer(session.current.answer)');
      assert.equal(app.evaluate('state.xp'), xp);
      assert.equal(app.evaluate('state.answered'), i + 1);
      assert.equal(app.evaluate('session.roundCorrect'), 4);
      assert.ok(feedback.innerHTML.includes(item.answer));
    }
    app.elements.get('#next').onclick();
  }
  assert.equal(app.evaluate('state.lessonBest.sentences'), 4);
  assert.equal(app.evaluate('session.missedItems.length'), 5);
  assert.equal(app.evaluate("state.answerLog.filter(entry=>entry[3]==='retry').length"), 5);
  assert.equal(app.evaluate('Object.keys(state.grammarProgress).length'), 0);
});

test('typed grammar only gives applicable hints and never supplies the answer', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const canType = app.evaluate('canType');
  const hint = app.evaluate(`(rule, [prompt, answer], value) => {
    session = { type:'grammar', rule, current:{ prompt, answer, kind:'type' } };
    return hintFor(value);
  }`);
  for (const rule of RULES) {
    for (const q of [...rule.qs, ...rule.extra]) {
      const [prompt, answer, options] = q;
      if (!canType(q)) continue;
      for (const wrong of [...options, 'xyz', answer.normalize('NFD').replaceAll('\u0308', '')]) {
        if (germanKey(wrong) === germanKey(answer)) continue;
        const clue = hint(rule, q, wrong);
        if (rule.id === 'articles' && !genderTip(prompt.split(' ')[1], answer)) {
          assert.equal(clue, '', prompt);
          continue;
        }
        assert.ok(clue.trim() && !clue.startsWith('Read both sides') && !clue.startsWith('Check what the task'), prompt);
        assert.ok(!(` ${germanKey(clue)} `).includes(` ${germanKey(answer)} `), `${prompt} → ${answer}: ${clue}`);
        if (!prompt.includes('___')) assert.doesNotMatch(clue, /gap|blank|missing part/i, prompt);
      }
    }
  }
});

test('leaving during a typed retry resumes after the miss with one grade and no extra XP', async () => {
  const app = boot(async () => response({ user: null }), empty(), {}, { 'wortwerk-grammar-input': 'type' });
  await settle();
  app.evaluate("startRule('plural')");
  const question = app.elements.get('#content').innerHTML;
  assert.match(question, /Type the plural/);
  assert.doesNotMatch(question, /Type the missing part/);
  app.evaluate("answer('Apfel')");
  assert.match(app.elements.get('#feedback').innerHTML, /vowel/i);
  assert.doesNotMatch(app.elements.get('#feedback').innerHTML, /Äpfel|translation|gap/i);
  app.evaluate('exitSession();resumeSession()');
  assert.equal(app.evaluate('session.index'), 1);
  assert.equal(app.evaluate('session.current.prompt'), RULES.find(r => r.id === 'plural').qs[1][0]);
  assert.equal(app.evaluate('session.current.firstTry'), undefined);
  assert.equal(app.evaluate('state.xp'), 0);
  assert.deepEqual([...app.evaluate('state.grammarProgress.plural.answers')], [false]);
  assert.equal(app.evaluate('state.answerLog.length'), 1);
});

test('a wrong typed grammar answer gets one hinted retry; only the first try counts', async () => {
  const app = boot(async () => response({ user: null }), empty(), {}, { 'wortwerk-grammar-input': 'type' });
  await settle();
  app.evaluate("startRule('sein')");
  assert.equal(app.evaluate('session.current.kind'), 'type');
  const answer = app.evaluate('session.current.answer');
  app.evaluate("answer('xyz')");
  const hint = app.elements.get('#feedback');
  assert.equal(hint.className, 'feedback hint');
  assert.match(hint.innerHTML, /try once more/);
  assert.doesNotMatch(hint.innerHTML, new RegExp(`\\b${answer}\\b|lang="de"|id="next"`), 'the hint never shows the form');
  assert.notEqual(app.elements.get('#ruleNote')?.hidden, false, 'the rule may give away the answer');
  assert.deepEqual([app.evaluate('state.answered'), app.evaluate('state.correct'), app.evaluate('state.xp')], [1, 0, 0]);
  assert.deepEqual([...app.evaluate("state.grammarProgress.sein.answers")], [false], 'the first try is recorded as a miss');
  assert.equal(JSON.parse(app.storage.get('wortwerk-session:guest')).index, 1, 'a reload resumes after this item');
  app.evaluate('answer(session.current.answer)');
  assert.equal(app.elements.get('#feedback').className, 'feedback good');
  assert.match(app.elements.get('#feedback').innerHTML, /Corrected.*Only the first try counts/s);
  assert.deepEqual([app.evaluate('state.answered'), app.evaluate('state.correct'), app.evaluate('state.xp')], [1, 0, 0], 'the second try earns nothing');
  assert.equal(app.evaluate("ruleStatus('sein').attempts"), 1);
  assert.deepEqual([...app.evaluate('state.answerLog.map(entry=>entry[2]+entry[4])')], ['g0', 's1']);
  app.elements.get('#next').onclick();
  app.evaluate("answer('xyz')");
  app.evaluate("answer('xyz')");
  assert.equal(app.elements.get('#feedback').className, 'feedback bad');
  assert.match(app.elements.get('#feedback').innerHTML, new RegExp(app.evaluate('session.current.answer')), 'the form is shown after the second try');
  assert.equal(app.evaluate("ruleStatus('sein').attempts"), 2);
  // Choosing is never retried.
  app.elements.get('#next').onclick();
  app.evaluate("setGrammarInput('choice');answer('xyz')");
  assert.equal(app.elements.get('#feedback').className, 'feedback bad');
});

test('typed vocabulary equivalents respect the person or number specified by the prompt', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate(`WORDS.push(
    {id:WORDS.length, de:'die Erwachsene', en:'adult', pos:'noun', nounForm:'female'},
    {id:WORDS.length+1, de:'das Möbel', en:'furniture', pos:'noun', nounForm:'singular'}
  )`);
  const accepts = app.evaluate(`(de, value) => {
    const word=WORDS.find(w=>w.de===de);
    session={type:'words',current:{...wordForm(word,4),word}};
    return matchesAnswer(value);
  }`);
  assert.equal(accepts('der Erwachsene', 'die Erwachsene'), false);
  assert.equal(accepts('die Erwachsene', 'der Erwachsene'), false);
  assert.equal(accepts('die Erwachsene', 'Erwachsene'), true);
  assert.equal(accepts('die Möbel', 'das Möbel'), false);
  assert.equal(accepts('das Möbel', 'die Möbel'), false);
});

test('grammar hints distinguish feminine articles, dropped vowels and umlauts', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const clue = app.evaluate(`(id, text, value) => {
    const rule=RULES.find(r=>r.id===id);
    const [prompt,answer]=rule.qs.find(([p])=>p.includes(text));
    session={type:'grammar',rule,current:{prompt,answer,kind:'type'}};
    return hintFor(value);
  }`);
  assert.match(clue('indefinite', 'Wir kaufen ___ Tasche', 'ein'), /gender.*changes from its subject form/);
  assert.match(clue('comparative', 'comparative of “teuer”', 'teuerer'), /drops out/);
  assert.notEqual(app.evaluate("mistakeKind('teuerer','teurer')"), 'umlaut');
  assert.notEqual(app.evaluate("mistakeKind('baun','bauen')"), 'umlaut');
  assert.equal(app.evaluate("mistakeKind('geubt','geübt')"), 'umlaut');
  assert.match(clue('plural', 'der Apfel', 'Apfel'), /umlaut/);
});

test('typed vocabulary checks a typed article and credits only the word the card practises', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const card = WORDS.find(word => word.de === 'die Fahrkarte'), ticket = WORDS.find(word => word.de === 'das Ticket');
  app.evaluate(`state=structuredClone(defaultState);session={type:'words',pool:[WORDS[${card.id}]],items:[WORDS[${card.id}]],index:0,roundCorrect:0,roundAnswered:0,missed:[],missedItems:[],current:{kind:'type',answer:WORDS[${card.id}].de,word:WORDS[${card.id}]}}`);
  const grade = value => app.evaluate(`JSON.stringify(gradeAnswer(${JSON.stringify(value)}))`);
  for (const value of ['Fahrkarte', 'die Fahrkarte', 'Ticket', 'das Ticket']) assert.equal(JSON.parse(grade(value)).ok, true, value);
  for (const value of ['der Fahrkarte', 'die Ticket', 'der Fahrkate']) assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), false, `${value}: a wrong article is never forgiven`);
  assert.equal(JSON.parse(grade('die Fahrkate')).slip, true);
  app.evaluate("answer('das Ticket')");
  assert.equal(app.evaluate(`wordCorrect(WORDS[${card.id}])`), 1);
  assert.equal(app.evaluate(`wordCorrect(WORDS[${ticket.id}])`), 0, 'the other word’s ladder does not move');
  assert.match(app.elements.get('#feedback').innerHTML, /You typed <span lang="de" class="g-das">das Ticket<\/span>, which also means “ticket”/);
  // Other shared meanings: a word whose meanings cover the prompt answers it, not the reverse.
  const accepts = (de, value) => app.evaluate(`session.current={kind:'type',answer:${JSON.stringify(de)},word:WORDS.find(w=>w.de===${JSON.stringify(de)})};gradeAnswer(${JSON.stringify(value)}).ok`);
  for (const [de, value] of [['schwierig', 'schwer'], ['der Bleistift', 'Stift'], ['weil', 'denn'], ['bereits', 'schon'], ['deshalb', 'deswegen']]) assert.equal(accepts(de, value), true, `${value} for ${de}`);
  assert.equal(accepts('schwer', 'schwierig'), false, 'schwierig does not mean heavy');
  assert.equal(app.evaluate("promptClue(WORDS.find(w=>w.de==='bevor'))"), 'Part of speech: conjunction', 'before asks for the conjunction');
  assert.equal(app.evaluate("promptClue(WORDS.find(w=>w.de==='die Fahrkarte'))"), '');
});

test('typed grammar, units and listening accept ae/oe/ue but not a plain vowel for an umlaut', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate("session={type:'grammar',rule:RULES.find(r=>r.id==='plural'),current:{kind:'type',answer:'Äpfel'}}");
  for (const value of ['Äpfel', 'aepfel', 'ÄPFEL.']) assert.equal(app.evaluate(`matchesAnswer(${JSON.stringify(value)})`), true, value);
  assert.equal(app.evaluate("matchesAnswer('Apfel')"), false, 'Apfel is a different form');
  assert.match(app.evaluate("mistakeNote('Apfel')"), /umlaut ä.*ae/);
  app.evaluate("session.current.answer='schon'");
  assert.match(app.evaluate("mistakeNote('schön')"), /plain o.*oe.*ö/);
  app.evaluate("session.current.answer='lernen'");
  assert.equal(app.evaluate("mistakeNote('lernt')"), '');
  app.evaluate("session.current.answer='heißt'");
  assert.equal(app.evaluate("matchesAnswer('heisst')"), true);
  app.evaluate("session={type:'dictation',current:{kind:'type',answer:'der Käse',vocab:true,strict:true,word:WORDS[2]}}");
  assert.equal(app.evaluate("matchesAnswer('Kaese')"), true);
  assert.equal(app.evaluate("matchesAnswer('Kase')"), false, 'listening hears the umlaut');
  assert.equal(app.evaluate("matchesAnswer('die Käse')"), false);
});

test('an unfinished round resumes after the last answer, even after a reload', async () => {
  const first = boot(async () => response({ user: null }), empty());
  await settle();
  first.evaluate('startGuidedRound()');
  const ids = first.evaluate('JSON.stringify(session.items.map(item=>item.id??item.rule.id))');
  first.evaluate('answer(session.current.answer)');
  const answered = first.evaluate('state.answered');
  const reloaded = boot(async () => response({ user: null }), undefined, {}, {}, { storage: first.storage });
  await settle();
  assert.match(reloaded.elements.get('#content').innerHTML, /Resume Today’s practice · 12 left/);
  assert.match(reloaded.elements.get('#content').innerHTML, /id="resumeRound".*id="guidedStart"/s, 'offer resume before replacing the round');
  reloaded.elements.get('#resumeRound').onclick();
  assert.equal(reloaded.evaluate('session.index'), 1);
  assert.equal(reloaded.evaluate('JSON.stringify(session.items.map(item=>item.id??item.rule.id))'), ids);
  assert.equal(reloaded.evaluate('state.answered'), answered, 'nothing is counted twice');
  reloaded.evaluate('exitSession()');
  assert.ok(reloaded.storage.has('wortwerk-session:guest'), 'Exit keeps the round to resume');
  reloaded.evaluate('resumeSession();session.index=session.items.length;renderCurrent()');
  assert.equal(reloaded.storage.has('wortwerk-session:guest'), false, 'a finished round is forgotten');
  // Another account never sees this round.
  const account = boot(async path => response(path === '/api/auth/me' ? { user } : { userId: user.id, progress: empty(), revision: 1 }), undefined, {}, {}, { storage: first.storage });
  await settle();
  assert.equal(account.evaluate('savedSession()'), null);
});

test('listening becomes available only when a German voice loads', async () => {
  let changed;
  const voices = [];
  const speechSynthesis = { getVoices: () => voices, cancel() {}, addEventListener(name, fn) { if (name === 'voiceschanged') changed = fn; } };
  const app = boot(async () => response({ user: null }), empty(), { speechSynthesis, SpeechSynthesisUtterance: class {} });
  await settle();
  assert.match(app.elements.get('#content').innerHTML, /Needs a German voice/);
  voices.push({ lang: 'de-DE', name: 'Deutsch' });
  changed();
  assert.match(app.elements.get('#content').innerHTML, /data-start="dictation"/);
});

test('a perfect full unit keeps its completion badge across replays, retries and reloads', async () => {
  const guest = async () => response({ user: null });
  const app = boot(guest, { ...empty(), vocabularyVersion: 3, lessonBest: { cafe: 5 }, practice: {
    'unit:cafe': [8, 11, 1], 'unit:shopping': [21, 22, 2], 'unit:directions': [19, 22, 2],
  } });
  await settle();
  const units = app.elements.get('#content').innerHTML.split('Use your German')[1].split('Recognise and recall')[0];
  assert.match(units, /Best 8\/11/);
  assert.doesNotMatch(units, /\d+ rounds?\b|19 of 22/);
  assert.match(units, /data-unit="cafe"[^]*Practised[^]*<details class="completed-units">[^]*data-unit="shopping"/);
  assert.equal(app.evaluate("state.lessonBest['unit:shopping']"), 11, 'one miss in two rounds proves a perfect round');
  assert.equal(app.evaluate("state.lessonBest['unit:directions']"), undefined, 'ambiguous totals cannot prove a perfect round');
  app.evaluate("startUnit('cafe')");
  for (let i = 0; i < 11; i++) submitRecall(app);
  assert.match(app.elements.get('#content').innerHTML, /✓ Completed · At the café/);
  assert.deepEqual([...app.evaluate("state.practice['unit:cafe']")], [19, 22, 2]);
  app.evaluate("startUnit('cafe')");
  for (let i = 0; i < 11; i++) submitRecall(app, i === 0 ? 'wrong' : undefined);
  app.evaluate('retryMistakes()');
  submitRecall(app);
  const reopened = boot(guest, JSON.parse(app.storage.get('wortwerk-guest-progress')));
  await settle();
  const updated = reopened.elements.get('#content').innerHTML.split('<details class="completed-units">');
  assert.doesNotMatch(updated[0], /data-unit="cafe"/);
  assert.match(updated[1], /completed \(2\)[^]*data-unit="cafe"[^]*<strong class="lesson-complete">✓ Completed<\/strong>/);
  assert.equal(reopened.evaluate('state.lessonBest.cafe'), 5, 'fixed café listening is separate');
  reopened.evaluate('renderProgress()');
  assert.match(reopened.elements.get('#content').innerHTML, /2 of 6<\/strong><small>units completed/);
});

test('units and listening keep their own record and never move word steps or topic scores', async () => {
  const { spoken, extras } = voice();
  const app = boot(async () => response({ user: null }), { ...empty(), wordCorrectCounts: { 0: 2, 1: 6 }, wordMastery: { 0: 33, 1: 100 } }, extras);
  await settle();
  const untouched = () => app.evaluate('JSON.stringify([state.wordCorrectCounts,state.wordMastery,state.wordCards,state.grammarProgress,state.grammarReviews,state.knownWordIds])');
  const before = untouched();
  app.evaluate("startUnit('cafe')");
  assert.equal(app.evaluate('session.current.strict'), true);
  const items = app.evaluate('session.items.length');
  assert.equal(items, 3 + 3 + 2 + 3);
  for (let i = 0; i < items; i++) {
    const item = app.evaluate('session.items[session.index]');
    if (item.accept) assert.ok(!app.elements.get('#content').innerHTML.includes(item.accept[0]), 'no model answer before answering');
    app.evaluate(i === 4 ? "answer('xyz')" : 'answer(session.current.answer)');
    if (i === items - 1) assert.deepEqual([...app.evaluate("state.practice['unit:cafe']")], [10, 11, 1], 'saved before Continue');
    app.elements.get('#next').onclick();
  }
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /Round finished · At the café/);
  assert.match(html, /10\/11 correct/);
  assert.doesNotMatch(html, /Optional practice: your word steps, checks and topic scores are unchanged/);
  assert.deepEqual([...app.evaluate("state.practice['unit:cafe']")], [10, 11, 1]);
  assert.equal(untouched(), before);
  assert.ok(app.evaluate('state.xp') > 0);
  assert.deepEqual([...new Set(app.evaluate('state.answerLog.map(entry=>entry[2])'))], ['u']);
  // A reply in another valid form is accepted.
  app.evaluate("startUnit('cafe');session.index=8;renderCurrent()");
  app.evaluate("answer('ich hätte gerne einen kaffee zum mitnehmen')");
  assert.equal(app.elements.get('#feedback').className, 'feedback good');
  assert.match(app.elements.get('#feedback').innerHTML, /Your way works/);

  app.evaluate('startDictation()');
  const first = app.evaluate('session.items[0]');
  assert.equal(spoken.at(-1).text, first.de, 'the item is read aloud');
  assert.ok(!app.elements.get('#content').innerHTML.includes(first.de), 'the text stays hidden until it is checked');
  app.elements.get('#playSlow').onclick();
  assert.equal(spoken.at(-1).rate, 0.6);
  const count = app.evaluate('session.items.length');
  assert.ok(count > 0);
  for (let i = 0; i < count; i++) { app.evaluate('answer(session.current.answer)'); app.elements.get('#next').onclick(); }
  assert.match(app.elements.get('#content').innerHTML, /Listening complete/);
  assert.deepEqual([...app.evaluate('state.practice.dictation')], [count, count, 1]);
  assert.equal(untouched(), before);

  const silent = boot(async () => response({ user: null }), empty());
  await settle();
  assert.match(silent.elements.get('#content').innerHTML, /Needs a German voice on this device/);
  silent.evaluate('startDictation()');
  assert.equal(silent.evaluate('session'), null, 'without a voice, listening does not start');
});

test('Progress lists what needs attention and a week built only from logged answers', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.evaluate('renderProgress()');
  let html = app.elements.get('#content').innerHTML;
  assert.match(html, /No answers logged yet\. Weekly figures start with your next answer\./);
  assert.match(html, /Nothing needs attention/);
  assert.match(html, /<strong>—<\/strong><small>delayed checks right first time<\/small>/, 'no delayed-recall figure without real checks');
  app.evaluate(`state.wordMastery={0:0,1:83};state.wordCorrectCounts={1:6,2:6,3:6};state.answerLog=[
    logEntry(Date.now()-3*86400000,'c',2,true,9,'cccccccc'),logEntry(Date.now()-2*86400000,'c',3,false,3,'dddddddd'),
    logEntry(Date.now()-3600000,'w',0,false,0,'aaaaaaaa'),logEntry(Date.now()-3600000,'w',1,true,5,'bbbbbbbb')];renderProgress()`);
  html = app.elements.get('#content').innerHTML;
  assert.match(html, /2 words missed in the last 14 days/, 'a missed check counts too');
  assert.match(html, /Practise 2 weak words</);
  assert.match(html, /1 word learned<\/strong> <span>reached step 6 of 6/);
  assert.match(html, /1 of 2 spaced checks right<\/strong> <span>1 of 1 after 7\+ days away/);
  assert.match(html, /<strong>1 of 1<\/strong><small>delayed checks right first time/);
  assert.match(html, /The answer log started on/);
  assert.ok(html.indexOf('Needs attention') < html.indexOf('rank-card'), 'XP and rank come last');
  app.elements.get('#weakWords').onclick();
  assert.equal(app.evaluate('session.weak'), true);
  assert.deepEqual([...app.evaluate('session.items.map(word=>word.id)')], [0, 3]);
  assert.match(app.elements.get('#content').innerHTML, /Weak words · Choose the English meaning/);
});

test('Help and settings sit in the top bar and the tab bar keeps four destinations', async () => {
  const page = await readFile('app/page.tsx', 'utf8');
  assert.deepEqual([...page.matchAll(/view: "(\w+)"/g)].map(match => match[1]), ['today', 'words', 'grammar', 'progress']);
  assert.match(page, /id="helpBtn"[^>]*aria-label="Help and settings"/);
  const css = await readFile('public/styles.css', 'utf8');
  assert.match(css, /\.app-shell:has\(\.practice-wrap\) \.topbar\{display:none\}/, 'practice hides the global header');
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  app.elements.get('#helpBtn').onclick();
  const html = app.elements.get('#content').innerHTML;
  assert.match(html, /Help &amp; settings/);
  assert.ok(html.includes('href="/privacy">Privacy policy</a>'));
  assert.ok(html.includes('href="/terms">Terms of service</a>'));
  assert.match(html, /id="soundSetting"/);
  assert.match(html, /data-default-input="type"/);
  app.evaluate("startRule('sein')");
  const practice = app.elements.get('#content').innerHTML;
  assert.match(practice, /id="quit">Exit</);
  assert.match(practice, /role="progressbar" aria-label="This round"/);
  assert.match(practice, /<span class="meter-label">Topic score<\/span>/, 'the topic meter is labelled apart from the round meter');
});

test('reading help renders just its labels and translations without awarding progress', async () => {
  const app = boot(async () => response({ user: null }), empty());
  await settle();
  const snapshot = () => app.evaluate('JSON.stringify([state.xp,state.knownWordIds,state.wordCards,state.wordCorrectCounts,state.grammarProgress,state.practice])');
  const before = snapshot();
  for (const [id, lesson] of Object.entries(LESSONS)) {
    if (!lesson.text) continue;
    app.evaluate(`startExtra('${id}')`);
    const html = app.elements.get('#content').innerHTML;
    for (const [de, en] of lesson.gloss) assert.ok(html.includes(de + ' · ' + en), id);
    assert.doesNotMatch(html, /tickets · karten/);
  }
  assert.equal(snapshot(), before);
});
