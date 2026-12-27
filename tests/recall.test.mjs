import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';
import { RULES } from '../public/grammar.js';
import { WORDS } from '../public/vocabulary.js';
import { logEntry, mergeLogs } from '../shared/answer-log.ts';
import { CLUES, COMPOUNDS, CONTRASTS, PICTURES, grammarNumber, grammarQuestion, offlineMedia, personalChallenges, recallDeck, recallLabel, soundFile } from '../shared/recall.ts';

const now = Date.UTC(2026, 11, 24, 12);
const fortnight = 14 * 86400000;
const attempt = (kind, item, ok = false, detail = 0, at = now) => logEntry(at, kind, item, ok, detail);
const challenges = (log, known = []) => personalChallenges(log, known, now);
const inOrder = items => [...items];
const reversed = items => [...items].reverse();
const worker = await readFile('public/sw.js', 'utf8');

test('grammar log numbers identify every exact prompt and answer in either bank', () => {
  for (const { id, qs, extra } of RULES) {
    for (const [bank, first] of [[qs, 1], [extra, 1001]]) {
      bank.forEach(([prompt, answer, wrong], i) => {
        assert.ok(Array.isArray(wrong) && wrong.length && !wrong.includes(answer), prompt);
        const n = first + i;
        assert.equal(grammarNumber(id, [prompt, answer]), n, prompt);
        assert.deepEqual(grammarQuestion(id, n).slice(0, 2), [prompt, answer]);
        assert.ok(recallLabel('fix:' + id + ':' + n));
      });
    }
    for (const n of [0, qs.length + 1, 1000, 1001 + extra.length]) {
      assert.equal(grammarQuestion(id, n), undefined);
      assert.equal(recallLabel('fix:' + id + ':' + n), undefined);
    }
    assert.equal(grammarNumber(id, [qs[0][0], 'wrong answer']), 0);
  }
  assert.equal(grammarNumber('unknown', RULES[0].qs[0]), 0);
});

test('the classic worker installs before media, caches the app first and resumes missing downloads', async () => {
  const cached = new Set();
  const requested = [];
  const origin = 'https://wortwerk.test';
  const cache = {
    keys: async () => [...cached].map(path => new Request(origin + path)),
    async add(url) {
      requested.push(url.pathname);
      if (url.pathname === '/pictures/0-1.svg' && !cached.has('/pictures/0-2.svg')) throw new Error('offline');
      cached.add(url.pathname);
    },
  };
  const handlers = {};
  vm.runInNewContext(worker, {
    self: { addEventListener(name, fn) { handlers[name] = fn; }, skipWaiting() {} },
    location: { origin }, URL, caches: { open: async () => cache },
  });
  const dispatch = (name, data) => {
    let task;
    handlers[name]({ data, waitUntil(promise) { task = promise; } });
    return task;
  };
  await dispatch('install');
  assert.equal(requested.length, 0);
  const media = offlineMedia();
  await dispatch('message', { shell: ['/', '/app.js', '/api/progress'], media });
  assert.deepEqual(requested.slice(0, 3), ['/', '/app.js', '/icon-192.png']);
  assert.equal(cached.has('/api/progress'), false);
  assert.equal(cached.has('/pictures/0-1.svg'), false);
  requested.length = 0;
  await dispatch('message', { shell: [], media });
  assert.deepEqual(requested, ['/pictures/0-1.svg']);
  for (const id of PICTURES.flat()) {
    for (const view of [1, 2]) assert.ok(cached.has(`/pictures/${id}-${view}.svg`));
  }
  const names = CONTRASTS.flatMap(pair => pair.words.map(soundFile));
  for (let n = 1; n <= 6; n++) {
    names.push('cafe-' + n);
    assert.ok(cached.has(`/audio/cafe-${n}.mp3`));
  }
  assert.deepEqual((await readdir('public/audio/phase2')).sort(), names.map(name => name + '.mp3').sort());
  assert.equal(media.filter(path => path.startsWith('/audio/phase2/')).length, names.length);
  for (const name of names) {
    const path = '/audio/phase2/' + name + '.mp3';
    assert.ok(cached.has(path), path);
    const clip = await readFile('public' + path);
    assert.ok(clip.length > 1000, path);
    if (name.startsWith('cafe-')) assert.notDeepEqual(clip, await readFile('public/audio/' + name + '.mp3'));
  }
});

test('offline preloads can reuse first-visit static files without weakening page, font or API isolation', async () => {
  const origin = 'https://wortwerk.test', handlers = {};
  const cache = { match: async (req, options) => options?.ignoreVary ? 'cached asset' : req.url === origin + '/learning.js' ? 'fresh variant' : undefined };
  vm.runInNewContext(worker, {
    self: { addEventListener(name, fn) { handlers[name] = fn; } },
    location: { origin }, URL, caches: { open: async () => cache },
    fetch: async () => { throw new Error('offline'); },
  });
  const request = path => {
    let response;
    handlers.fetch({ request: { url: new URL(path, origin).href, method: 'GET' }, respondWith(task) { response = task; } });
    return response;
  };
  for (const path of ['/app.js', '/_next/static/site.css', '/pictures/117-1.svg', '/audio/phase2/schon.mp3']) {
    assert.equal(await request(path), 'cached asset');
  }
  assert.equal(await request('/learning.js'), 'fresh variant');
  assert.equal(request('/api/progress'), undefined);
  assert.equal(request('/api/private.js'), undefined);
  await assert.rejects(request('/'), /offline/);
  await assert.rejects(request('https://fonts.googleapis.com/font.css'), /offline/);
});

test('only real recall targets can become log items', () => {
  for (const { id, pos, nounForm } of WORDS) {
    assert.ok(recallLabel('miss:' + id));
    assert.equal(!!recallLabel('article:' + id), pos === 'noun' && nounForm !== 'plural');
  }
  for (const id of ['article:-1', 'miss:01', 'miss:1000000', 'fix:sein:01', 'fix:fake:1', 'fix:sein:1.2',
    'sound-schon-2', 'meaning-schoenx', 'pic-0-fake', 'pic-16-pick', 'clue-unknown', 'join-nope-article', '__proto__']) {
    assert.equal(recallLabel(id), undefined, id);
  }
  for (const item of CLUES) assert.ok(recallLabel(item.id));
  for (const item of COMPOUNDS) {
    assert.ok(recallLabel(item.id));
    assert.ok(recallLabel(item.id + '-article'));
  }
});

test('picture rounds ask about eight distinct nouns and rotate all 250 before repeating', () => {
  assert.deepEqual(PICTURES.slice(0, 2).map(group => group.map(id => WORDS.find(w => w.id === id).de)), [
    ['der Apfel', 'die Birne', 'die Orange', 'die Kartoffel'],
    ['das Fahrrad', 'der Bus', 'das Auto', 'der Zug'],
  ]);
  const log = [];
  const ids = PICTURES.flat();
  assert.equal(ids.length, 250);
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 0; i < ids.length; i += 8) {
    const deck = recallDeck('pictures', log, inOrder);
    assert.deepEqual(deck, ['pick','pick','article','article','build','build','type','type'].map(
      (step, j) => 'pic-' + ids[(i + j) % ids.length] + '-' + step
    ));
    assert.ok(deck.every(recallLabel));
    log.push(...deck.map(id => attempt('x', id, true)));
  }
  assert.deepEqual(recallDeck('pictures', log, reversed).slice(0, 2), ['pic-118-pick', 'pic-116-pick']);
});

test('clues and paired compound steps rotate past recent items, even after a miss', () => {
  const clueDeck = recallDeck('clues', [attempt('x', CLUES[0].id)], inOrder);
  assert.deepEqual(clueDeck, CLUES.slice(1, 6).map(item => item.id));
  const compoundDeck = recallDeck('compounds', [attempt('x', COMPOUNDS[0].id, true)], inOrder);
  assert.deepEqual(compoundDeck, COMPOUNDS.slice(1, 4).flatMap(({ id }) => [id, id + '-article']));
  assert.deepEqual(recallDeck('unknown', [], inOrder), []);
});

test('sound rounds draw one side of each contrast and distinguish text alternatives', () => {
  assert.deepEqual(CONTRASTS.map(pair => pair.words), [['Kirche', 'Kirsche'], ['Stadt', 'Staat'], ['bieten', 'bitten'], ['schon', 'schön'], ['Ofen', 'offen']]);
  const left = recallDeck('sounds', [], inOrder);
  const right = recallDeck('sounds', [], reversed);
  assert.deepEqual(left, ['sound-kirche', 'sound-stadt', 'sound-bieten', 'sound-schon', 'sound-ofen']);
  assert.deepEqual(right, ['sound-offen', 'sound-schoen', 'sound-bitten', 'sound-staat', 'sound-kirsche']);
  for (const { words, meanings, tip } of CONTRASTS) {
    assert.ok(tip && meanings.every(Boolean) && new Set(meanings).size === 2);
    for (const word of words) {
      const file = soundFile(word);
      assert.ok(recallLabel('sound-' + file) && recallLabel('meaning-' + file));
      assert.notEqual(recallLabel('sound-' + file), recallLabel('meaning-' + file));
    }
  }
});

test('personal challenges require recent evidence and a transcript cannot unlock listening', () => {
  const historical = [attempt('x', 'listen-01', true, 0, now - fortnight - 60000), attempt('x', 'listen-02', true, 0, now + 60000)];
  assert.deepEqual(challenges([...historical, attempt('x', 'read:listen-01'), attempt('x', 'cafe-reading'), attempt('g', 'sein')]),
    { missed: [], articles: [], fixes: [], listening: false });
  assert.equal(challenges([attempt('x', 'listen-01', false, 0, now - fortnight)]).listening, true);
});

test('five most recent distinct unresolved words can come from the ladder or a scheduled check', () => {
  const log = [0, 1, 2, 3].map(id => attempt('w', id));
  log.push(attempt('w', 3), attempt('c', 4, false, 6, now - fortnight - 60000));
  assert.deepEqual(challenges(log).missed, []);
  log.push(attempt('c', 4), attempt('w', 16));
  assert.deepEqual(challenges(log).missed, ['miss:16', 'miss:4', 'miss:3', 'miss:2', 'miss:1']);
  assert.deepEqual(challenges(log, ['16', '4']).missed, []);
  log.push(attempt('x', 'miss:4', true), attempt('c', 16, true));
  assert.deepEqual(challenges(log).missed, []);
  log.push(attempt('w', 4));
  assert.deepEqual(challenges(log).missed, ['miss:4', 'miss:3', 'miss:2', 'miss:1', 'miss:0']);
});

test('article challenges require ten distinct practised singular nouns, excluding marked-known words', () => {
  const log = Array.from({ length: 9 }, (_, i) => attempt('w', i, true));
  log.push(attempt('c', 2), attempt('w', 16), attempt('w', 191));
  assert.deepEqual(challenges(log).articles, []);
  log.push(attempt('c', 9));
  assert.deepEqual(challenges(log).articles, [9, 2, 8, 7, 6, 5, 4, 3, 1, 0].map(id => 'article:' + id));
  assert.deepEqual(challenges(log, ['9']).articles, []);
  log.push(attempt('w', 10), attempt('w', 11));
  assert.equal(challenges(log).articles.length, 12, 'the UI can sample ten from the full eligible pool');
});

test('grammar challenges select three distinct unresolved questions and honour later corrections', () => {
  const log = [attempt('g', 'sein', false, 1), attempt('r', 'sein', false, 1001), attempt('g', 'sein', false, 1),
    attempt('g', 'present'), attempt('g', 'unknown', false, 1), attempt('g', 'sein', false, 999)];
  assert.deepEqual(challenges(log).fixes, []);
  log.push(attempt('g', 'present', false, 1), attempt('g', 'sein', false, 2));
  assert.deepEqual(challenges(log).fixes, ['fix:sein:2', 'fix:present:1', 'fix:sein:1']);
  log.push(attempt('s', 'sein', true, 2));
  assert.equal(challenges(log).fixes[0], 'fix:sein:2', 'a hinted correction still needs an unaided try');
  log.push(attempt('g', 'sein', true, 2));
  assert.deepEqual(challenges(log).fixes, ['fix:present:1', 'fix:sein:1', 'fix:sein:1001']);
  log.push(attempt('x', 'fix:sein:1001', true));
  assert.deepEqual(challenges(log).fixes, []);
});

test('merging same-minute logs keeps a resolved grammar miss out of the challenge', () => {
  const log = [attempt('g', 'sein', false, 1), attempt('g', 'sein', false, 2),
    logEntry(now, 'g', 'sein', false, 3, 'zzzzzzzz'), logEntry(now, 'x', 'fix:sein:3', true, 0, 'aaaaaaaa')];
  assert.deepEqual(challenges(mergeLogs(log, [], now)).fixes, []);
});
