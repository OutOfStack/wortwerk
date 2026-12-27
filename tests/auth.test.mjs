import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { readFile, readdir } from 'node:fs/promises';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { WORDS } from '../public/vocabulary.js';
import { RULE_IDS, ruleTarget, GRAMMAR_VERSION } from '../shared/grammar-progress.ts';
import { VOCABULARY_VERSION } from '../public/vocabulary.js';
import { cardFromLegacy } from '../shared/word-reviews.ts';
import { landed, noteSend } from '../shared/sync.ts';

const origin = 'https://wortwerk.test';
const password = 'Blue-Coffee9!';
// Loading fills missing review records and lesson scores.
const loaded = saved => ({ wordCards: {}, grammarReviews: {}, lessonBest: {}, ...saved });
const progress = { xp: 1, xpVersion: 2, vocabularyVersion: VOCABULARY_VERSION, knownWordIds: [], answered: 1, correct: 1, wordMastery: { '0': 35 }, grammarVersion: GRAMMAR_VERSION, grammarProgress: {}, streak: 1, sound: true, activity: [1,0,0,0,0,0,0] };

async function withAccounts(options, run) {
  const output = await build({ entryPoints: ['tests/auth-worker.ts'], bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022' });
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, script: output.outputFiles[0].text, compatibilityDate: '2026-05-15',
    compatibilityFlags: ['nodejs_compat'], d1Databases: ['DB'], cf: false, ...options,
  }));
  try {
    const db = await mf.getD1Database('DB');
    for (const path of (await readdir('drizzle')).filter(p => p.endsWith('.sql')).sort()) {
      const sql = await readFile(`drizzle/${path}`, 'utf8');
      await db.batch(sql.replaceAll('--> statement-breakpoint', '').split(';').map(s => s.trim()).filter(Boolean).map(s => db.prepare(s)));
    }
    let ip = 1;
    async function call(path, data, cookie, extra = {}) {
      const response = await mf.dispatchFetch(origin + path, {
        method: data === undefined ? 'GET' : 'POST',
        headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': `192.0.2.${ip++}`, ...(cookie ? { cookie } : {}), ...extra },
        ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      });
      const result = await response.json();
      return { response, result, cookie: response.headers.get('set-cookie')?.split(';')[0] };
    }
    const register = (email, p = password, extra = {}) => call('/api/auth/register', { email, password: p, confirmPassword: p }, undefined, extra);
    await run({ db, call, register });
  } finally { await mf.dispose(); }
}

test('accounts, password policy, protected progress, rate limits and revocable sessions in Workers', () =>
  withAccounts({}, async ({ db, call, register }) => {
    assert.equal((await call('/api/auth/google-options', {})).result.action, null);
    assert.equal((await call('/api/auth/google', {})).response.status, 404);
    for (const [i, weak] of ['Aa1!', 'lowercase9!', 'UPPERCASE9!', 'NoNumber!!', 'NoSymbol99', 'Aa1!'.repeat(33)].entries()) {
      assert.equal((await register(`weak${i}@example.test`, weak)).response.status, 400, weak);
    }
    assert.equal((await call('/api/auth/register', { email: 'match@example.test', password, confirmPassword: 'different' })).response.status, 400);
    assert.equal((await register('bad-email')).response.status, 400);
    assert.equal((await register('evil@example.test', password, { origin: 'https://evil.test' })).response.status, 403);
    assert.equal((await register('null@example.test', password, { origin: 'null' })).response.status, 403);
    const a = await register(' Alice@Example.test ');
    assert.equal(a.response.status, 201, JSON.stringify(a.result));
    assert.equal(a.result.user.email, 'alice@example.test');
    assert.match(a.response.headers.get('set-cookie'), /HttpOnly/);
    assert.match(a.response.headers.get('set-cookie'), /Secure/);
    assert.match(a.response.headers.get('set-cookie'), /SameSite=Lax/);
    assert.match(a.cookie, /^__Host-wortwerk_session=/);
    assert.equal((await register('ALICE@example.test')).response.status, 409);
    assert.equal((await call('/api/auth/login', { email: 'alice@example.test', password: 'WrongPassword9!' })).response.status, 401);
    assert.equal((await call('/api/auth/login', { email: 'unknown@example.test', password })).result.error, 'Email or password is incorrect.');
    const stored = await db.prepare('SELECT password_hash FROM auth_users WHERE id = ?').bind(a.result.user.id).first();
    assert.match(stored.password_hash, /^scrypt\$16384\$8\$5\$/);
    assert.ok(!stored.password_hash.includes(password));
    assert.equal((await call('/api/progress', undefined)).response.status, 401);
    assert.equal((await call('/api/progress', undefined, undefined, { 'oai-authenticated-user-id': a.result.user.id, 'oai-authenticated-user-email': a.result.user.email })).response.status, 401);
    assert.equal((await call('/api/auth/me', undefined, a.cookie)).result.user.id, a.result.user.id);
    const save = { userId: a.result.user.id, revision: 0, progress };
    assert.equal((await call('/api/progress', save, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, loaded({ ...progress, wordCorrectCounts: {} }), 'older progress loads without losing existing scores');
    const countedProgress = { ...progress, wordCorrectCounts: { '0': 8, '1': 3 } };
    assert.equal((await call('/api/progress', { ...save, revision: 1, progress: countedProgress }, a.cookie)).response.status, 200);
    assert.equal((await call('/api/progress', { ...save, revision: 2, progress: { ...countedProgress, wordCorrectCounts: { '0': 9 } } }, a.cookie)).response.status, 400);
    assert.equal((await call('/api/progress', save, a.cookie)).response.status, 409, 'stale device must not overwrite');
    assert.equal((await call('/api/progress', { ...save, revision: 1, progress: { ...progress, xp: '<script>' } }, a.cookie)).response.status, 400);
    const b = await register('bob@example.test');
    assert.equal((await call('/api/progress', undefined, b.cookie)).result.progress, null);
    assert.equal((await call('/api/progress', { ...save, revision: 1 }, b.cookie)).response.status, 409, 'account switched in another tab');
    const login = await call('/api/auth/login', { email: 'ALICE@example.test', password });
    assert.equal(login.response.status, 200);
    assert.notEqual(login.cookie, a.cookie);
    assert.deepEqual((await call('/api/progress', undefined, login.cookie)).result.progress, loaded(countedProgress), 'per-word counts survive signing out and back in');
    const token = login.cookie.split('=')[1];
    assert.ok(await db.prepare('SELECT token_hash FROM auth_sessions WHERE token_hash = ?').bind(createHash('sha256').update(token).digest('hex')).first());
    assert.equal((await call('/api/auth/logout', {}, login.cookie, { origin: 'https://evil.test' })).response.status, 403);
    assert.equal((await call('/api/auth/logout', {}, login.cookie)).response.status, 200);
    assert.equal((await call('/api/progress', undefined, login.cookie)).response.status, 401);
    await db.prepare('UPDATE auth_sessions SET expires_at = 0 WHERE user_id = ?').bind(b.result.user.id).run();
    assert.equal((await call('/api/progress', undefined, b.cookie)).response.status, 401, 'expired session');
    assert.equal((await call('/api/progress', undefined, '__Host-wortwerk_session=' + 'f'.repeat(64))).response.status, 401);
    for (let i = 0; i < 10; i++) await call('/api/auth/login', { email: 'limited@example.test', password });
    assert.equal((await call('/api/auth/login', { email: 'limited@example.test', password })).response.status, 429);
    for (let i = 0; i < 5; i++) await register(`rate${i}@example.test`, 'weak', { 'cf-connecting-ip': '198.51.100.1' });
    assert.equal((await register('rate6@example.test', password, { 'cf-connecting-ip': '198.51.100.1' })).response.status, 429);

    const expandedProgress = {
      ...progress,
      wordMastery: Object.fromEntries(WORDS.map(word => [word.id, 100])),
      wordCorrectCounts: Object.fromEntries(WORDS.map(word => [word.id, 8])),
      knownWordIds: WORDS.map(word => String(word.id)),
      activityLog: Object.fromEntries([...Array(60).keys()].map(day => [new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10), 25])),
      streakFreezeDay: '2026-02-14',
    };
    assert.equal((await call('/api/progress', { ...save, revision: 2, progress: expandedProgress }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, loaded(expandedProgress), 'every new word can be saved and reloaded');
    for (const key of ['wordMastery', 'wordCorrectCounts']) {
      assert.equal((await call('/api/progress', { ...save, revision: 3, progress: { ...expandedProgress, [key]: { '999999': 1 } } }, a.cookie)).response.status, 400, 'unknown word IDs remain invalid');
    }
    for (const activityLog of [{ yesterday: 1 }, { '2026-01-01': -1 }, Object.fromEntries([...Array(61).keys()].map(day => [new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10), 1]))]) {
      assert.equal((await call('/api/progress', { ...save, revision: 3, progress: { ...expandedProgress, activityLog } }, a.cookie)).response.status, 400, 'activity logs are dated, non-negative and bounded');
    }
    assert.equal((await call('/api/progress', { ...save, revision: 3, progress: { ...expandedProgress, streakFreezeDay: 'yesterday' } }, a.cookie)).response.status, 400, 'the forgiven streak day is a date');

    const legacyProgress = { ...expandedProgress, xp: 508, ruleMastery: { sein: 90 } };
    delete legacyProgress.grammarVersion;
    delete legacyProgress.grammarProgress;
    delete legacyProgress.xpVersion;
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(legacyProgress), a.result.user.id).run();
    const upgraded = (await call('/api/progress', undefined, a.cookie)).result;
    assert.equal(upgraded.progress.xp, 50);
    assert.equal(upgraded.progress.xpVersion, 2);
    assert.equal(upgraded.progress.grammarVersion, GRAMMAR_VERSION);
    assert.deepEqual(upgraded.progress.grammarProgress, {});
    assert.equal('ruleMastery' in upgraded.progress, false);
    assert.deepEqual(upgraded.progress.wordCorrectCounts, expandedProgress.wordCorrectCounts);
    assert.equal((await call('/api/progress', { ...save, revision: 3, progress: legacyProgress }, a.cookie)).response.status, 409, 'outdated clients must reload instead of saving old XP rewards');
    assert.equal((await call('/api/progress', { ...save, revision: 3, progress: upgraded.progress }, a.cookie)).response.status, 200);
    assert.equal((await call('/api/progress', undefined, a.cookie)).result.progress.xp, 50, 'saved current XP must not be rescaled again');
    const oldGrammarClient = { ...upgraded.progress };
    delete oldGrammarClient.grammarVersion;
    delete oldGrammarClient.grammarProgress;
    oldGrammarClient.ruleMastery = { sein: 99 };
    assert.equal((await call('/api/progress', { ...save, revision: 4, progress: oldGrammarClient }, a.cookie)).response.status, 409, 'clients awarding 2 grammar XP must reload');

    const { size, target } = ruleTarget('sein');
    const answers = Array.from({ length: size }, (_, i) => i > size - target);
    const grammarProgress = { ...upgraded.progress, answered: size, correct: target - 1, grammarProgress: { sein: { answers, attempts: size, passed: false } } };
    for (const invalid of [
      { answers: [...answers, true], attempts: size + 1, passed: false },
      { answers, attempts: size - 1, passed: false },
      { answers: [true], attempts: 1, passed: true },
      { answers: Array(size).fill(true), attempts: size, passed: false },
      { answers: ['true'], attempts: 1, passed: false },
    ]) {
      assert.equal((await call('/api/progress', { ...save, revision: 4, progress: { ...grammarProgress, grammarProgress: { sein: invalid } } }, a.cookie)).response.status, 400);
    }
    assert.equal((await call('/api/progress', { ...save, revision: 4, progress: { ...grammarProgress, grammarProgress: { unknown: grammarProgress.grammarProgress.sein } } }, a.cookie)).response.status, 400);
    assert.equal((await call('/api/progress', { ...save, revision: 4, progress: grammarProgress }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress.grammarProgress, grammarProgress.grammarProgress, 'all outcomes and the exercise cursor survive a cloud reload');
    const passedProgress = { ...grammarProgress, answered: size + 1, correct: target, grammarProgress: { sein: { answers: [...answers.slice(1), true], attempts: size + 1, passed: true } } };
    assert.equal((await call('/api/progress', { ...save, revision: 5, progress: passedProgress }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress.grammarProgress, passedProgress.grammarProgress);
    const allRulesProgress = {
      ...passedProgress, answered: RULE_IDS.reduce((sum, id) => sum + ruleTarget(id).size, 0), correct: RULE_IDS.reduce((sum, id) => sum + ruleTarget(id).target, 0),
      knownWordIds: WORDS.map(word => String(word.id)),
      grammarProgress: Object.fromEntries(RULE_IDS.map(id => [id, {
        answers: Array.from({ length: ruleTarget(id).size }, (_, i) => i < ruleTarget(id).target), attempts: ruleTarget(id).size, passed: true,
      }])),
    };
    const allRulesPayload = { ...save, revision: 6, progress: allRulesProgress };
    assert.ok(Buffer.byteLength(JSON.stringify(allRulesPayload)) < 524_288, 'all grammar histories and vocabulary must fit the save limit');
    assert.equal((await call('/api/progress', allRulesPayload, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, loaded(allRulesProgress), 'all added topics retain their histories and passed status');
    const oldWindowProgress = { ...allRulesProgress, grammarVersion: 1, grammarProgress: {
      sein: { answers: Array(80).fill(true), attempts: 95, passed: true },
    } };
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(oldWindowProgress), a.result.user.id).run();
    const shortened = (await call('/api/progress', undefined, a.cookie)).result.progress;
    assert.equal(shortened.grammarVersion, GRAMMAR_VERSION);
    assert.equal(shortened.xp, oldWindowProgress.xp);
    assert.equal(shortened.grammarProgress.sein.answers.length, size);
    assert.equal(shortened.grammarProgress.sein.attempts, 95);
    assert.equal(shortened.grammarProgress.sein.passed, true);
    assert.equal((await call('/api/progress', { ...save, revision: 7, progress: oldWindowProgress }, a.cookie)).response.status, 409);
    assert.equal((await call('/api/progress', { ...save, revision: 7, progress: shortened }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, shortened);

    const smallerWindows = { ...allRulesProgress, grammarVersion: 2, grammarProgress: {
      present: { answers: Array(48).fill(true), attempts: 48, passed: true },
      perfect: { answers: [...Array(6).fill(false), ...Array(34).fill(true)], attempts: 120, passed: false },
    } };
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(smallerWindows), a.result.user.id).run();
    const expanded = (await call('/api/progress', undefined, a.cookie)).result.progress;
    assert.equal(expanded.grammarVersion, GRAMMAR_VERSION);
    assert.deepEqual(expanded.grammarProgress, smallerWindows.grammarProgress, 'expansion preserves real histories and past achievements');
    assert.equal((await call('/api/progress', { ...save, revision: 8, progress: smallerWindows }, a.cookie)).response.status, 409, 'old tabs must reload the larger exercise sets');
    assert.equal((await call('/api/progress', { ...save, revision: 8, progress: expanded }, a.cookie)).response.status, 200, 'short migrated histories can still be saved');
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, expanded);
    const growing = { ...expanded, grammarProgress: { ...expanded.grammarProgress, perfect: {
      ...expanded.grammarProgress.perfect, answers: [...expanded.grammarProgress.perfect.answers, true], attempts: 121,
    } } };
    assert.equal((await call('/api/progress', { ...save, revision: 9, progress: growing }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress, growing, 'partially filled larger windows survive a save and reload');

    for (const knownWordIds of [['10000'], ['0', '0'], [0], '0']) {
      assert.equal((await call('/api/progress', { ...save, revision: 10, progress: { ...growing, knownWordIds } }, a.cookie)).response.status, 400, 'known words must be unique valid string IDs');
    }
    const oldVocabulary = { ...growing };
    delete oldVocabulary.vocabularyVersion;
    delete oldVocabulary.knownWordIds;
    assert.equal((await call('/api/progress', { ...save, revision: 10, progress: oldVocabulary }, a.cookie)).response.status, 409, 'old tabs cannot erase exclusions');
    const restoredWord = { ...growing, knownWordIds: growing.knownWordIds.filter(id => id !== '999') };
    assert.equal((await call('/api/progress', { ...save, revision: 10, progress: restoredWord }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress.knownWordIds, restoredWord.knownWordIds);
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(oldVocabulary), a.result.user.id).run();
    const migratedVocabulary = (await call('/api/progress', undefined, a.cookie)).result.progress;
    assert.equal(migratedVocabulary.vocabularyVersion, VOCABULARY_VERSION);
    assert.deepEqual(migratedVocabulary.knownWordIds, []);
    assert.equal(migratedVocabulary.xp, growing.xp);

    // Version 3 saves FSRS cards; the fixed-step checks of version 2 are read and converted, never saved.
    const card = [20400, 8.5, 5.3, 20395, 2, 0];
    const reviewed = { ...restoredWord, wordCards: { '0': card } };
    for (const wordCards of [{ '0': [20400, 3] }, { '0': [20390, 8.5, 5.3, 20395, 2, 0] }, { '0': [20800, 8.5, 5.3, 20395, 2, 0] }, { '0': [20400, 8.5, 11, 20395, 2, 0] }, { '999999': card }]) {
      assert.equal((await call('/api/progress', { ...save, revision: 11, progress: { ...reviewed, wordCards } }, a.cookie)).response.status, 400, 'cards are complete, ordered and within a year');
    }
    assert.equal((await call('/api/progress', { ...save, revision: 11, progress: { ...reviewed, wordReviews: { '0': [20400, 3] } } }, a.cookie)).response.status, 400, 'current saves never carry old checks');
    for (const version of [1, 2]) assert.equal((await call('/api/progress', { ...save, revision: 11, progress: { ...reviewed, vocabularyVersion: version } }, a.cookie)).response.status, 409, 'tabs without FSRS checks must reload');
    assert.equal((await call('/api/progress', { ...save, revision: 11, progress: reviewed }, a.cookie)).response.status, 200);
    assert.deepEqual((await call('/api/progress', undefined, a.cookie)).result.progress.wordCards, reviewed.wordCards);
    const legacyChecks = { ...restoredWord, grammarVersion: 4, vocabularyVersion: 2, wordReviews: { '0': [20400, 3], '1': [20410, 0] } };
    delete legacyChecks.wordCards;
    delete legacyChecks.lessonBest;
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(legacyChecks), a.result.user.id).run();
    const upgradedReviews = (await call('/api/progress', undefined, a.cookie)).result.progress;
    assert.equal(upgradedReviews.vocabularyVersion, VOCABULARY_VERSION, 'version 2 progress still loads');
    assert.equal('wordReviews' in upgradedReviews, false);
    assert.deepEqual(upgradedReviews.wordCards, { '0': cardFromLegacy([20400, 3]), '1': cardFromLegacy([20410, 0]) }, 'due days survive the move to FSRS');
    assert.equal(upgradedReviews.wordCards['1'][0], 20410);
    assert.deepEqual(upgradedReviews.lessonBest, {});
    assert.equal((await call('/api/progress', { ...save, revision: 12, progress: { ...upgradedReviews, grammarVersion: 4 } }, a.cookie)).response.status, 409);

    // The answer log, grammar reviews and optional practice records are validated like the rest.
    const logged = { ...upgradedReviews, lessonBest: { neighbours: 3, 'unit:cafe': 9 }, answerLog: [['a1b2c3d4', 29_000_000, 'w', 0, 1, 2], ['a1b2c3d5', 29_000_001, 'g', 'sein', 0, 0],
      ['a1b2c3d6', 29_000_002, 'x', 'cafe', 1, 0], ['a1b2c3d7', 29_000_003, 'x', 'cafe-reading', 0, 0]],
      grammarReviews: {}, practice: { dictation: [5, 8, 1], 'unit:cafe': [9, 11, 1] } };
    const v3 = { ...logged, vocabularyVersion: 3, lessonBest: { neighbours: 3 } };
    await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(v3), a.result.user.id).run();
    const upgradedUnits = (await call('/api/progress', undefined, a.cookie)).result;
    assert.deepEqual(upgradedUnits.progress, logged);
    assert.equal(landed(noteSend(null, 11, v3), upgradedUnits), true, 'a lost v3 acknowledgement still matches');
    assert.equal((await call('/api/progress', { ...save, revision: 12, progress: v3 }, a.cookie)).response.status, 409);
    for (const grammarVersion of [5, 6, 7]) {
      if (grammarVersion === 6) logged.answerLog.push(
        ['a1b2c3d8', 29_000_004, 'x', 'sentence-100', 1, 0], ['a1b2c3d9', 29_000_005, 'x', 'read:listen-01', 0, 0],
        ['a1b2c3da', 29_000_006, 'x', 'market-1', 1, 0], ['a1b2c3db', 29_000_007, 'x', 'listen-50', 1, 0]);
      const oldLessons = { ...logged, grammarVersion };
      await db.prepare('UPDATE learner_progress SET payload = ? WHERE user_id = ?').bind(JSON.stringify(oldLessons), a.result.user.id).run();
      const upgradedLessons = (await call('/api/progress', undefined, a.cookie)).result;
      assert.deepEqual(upgradedLessons.progress, logged);
      const sent = noteSend(null, 11, oldLessons);
      assert.equal(upgradedLessons.storedHash, sent.hashes[0]);
      assert.equal(landed(sent, upgradedLessons), true, `the v${grammarVersion} save reached D1 before the upgrade`);
      assert.equal(landed(noteSend(null, 11, { ...oldLessons, xp: oldLessons.xp + 1 }), upgradedLessons), false);
      assert.equal(landed({ ...sent, revision: 10 }, upgradedLessons), false);
      assert.equal((await call('/api/progress', { ...save, revision: 12, progress: oldLessons }, a.cookie)).response.status, 409);
    }

    // v7 adds the exact grammar prompt (including extra-bank questions) and recall item IDs.
    const recall = ['pic-0-pick', 'pic-298-article', 'pic-5-build', 'pic-119-type', 'pic-1019-type', 'sound-schoen', 'meaning-schon',
      'clue-kuh', 'join-sonnenbrille', 'join-sonnenbrille-article', 'miss:16', 'article:0', 'fix:sein:1001'];
    logged.answerLog.push(['a1b2c3dc', 29_000_008, 'g', 'sein', 0, 32], ['a1b2c3dd', 29_000_009, 'r', 'sein', 0, 1001],
      ['a1b2c3de', 29_000_010, 's', 'sein', 1, 1001], ...recall.map((id, i) => ['recall' + (10 + i), 29_000_011 + i, 'x', id, 1, 0]));
    logged.grammarProgress = allRulesProgress.grammarProgress;
    logged.grammarReviews = { sein: [20400, 5, '111'], present: [20520, 4, '110'] };
    assert.equal((await call('/api/progress', { ...save, revision: 12, progress: logged }, a.cookie)).response.status, 200);
    const current = (await call('/api/progress', undefined, a.cookie)).result;
    assert.deepEqual(current.progress, logged, 'log and practice records survive a reload');
    assert.equal(current.storedHash, undefined);
    for (const invalid of [
      { lessonBest: { neighbours: 4 } },
      { lessonBest: { 'unit:cafe': 12 } },
      { lessonBest: { 'unit:unknown': 1 } },
      { lessonBest: { moon: 1 } },
      { answerLog: [logged.answerLog[0], logged.answerLog[0]] },
      { answerLog: [['short', 1, 'w', 0, 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'q', 0, 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'w', 999999, 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'g', 'cafe', 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'g', 'sein', 1, 33]] },
      { answerLog: [['a1b2c3d4', 1, 'r', 'sein', 1, 1000]] },
      { answerLog: [['a1b2c3d4', 1, 's', 'sein', 1, 1033]] },
      { answerLog: [['a1b2c3d4', 1, 'g', 'unknown', 1, 1]] },
      { answerLog: [['a1b2c3d4', 1, 'x', 'clue-kuh', 1, 1]] },
      ...['pic-16-pick', 'pic-0-fake', 'sound-never', 'meaning-never', 'clue-missing', 'join-unknown-article',
        'miss:999999', 'article:16', 'article:191', 'fix:sein:0', 'fix:sein:33', 'fix:unknown:1']
        .map(id => ({ answerLog: [['a1b2c3d4', 1, 'x', id, 1, 0]] })),
      { answerLog: [['a1b2c3d4', 1, 'u', 'cafe', 1, 1]] },
      { answerLog: [['a1b2c3d4', 1, 'x', 'unknown', 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'x', 'read:sentence-10', 1, 0]] },
      { answerLog: [['a1b2c3d4', 1, 'x', 'listen-51', 1, 0]] },
      { grammarProgress: {}, grammarReviews: { sein: [20400, 0, '10'] } },
      { wordCards: { '0': [20400, 0, 5, 20395, 1, 0] } },
      { wordCards: { '0': [20400, 3, 5, 20395, 1, 1] } },
      { practice: { 'unit:moon': [1, 1, 1] } },
      { practice: { dictation: [9, 8, 1] } },
      { grammarReviews: { sein: [20400, 6, ''] } },
      { grammarReviews: { sein: [20400, 0, '012'] } },
    ]) assert.equal((await call('/api/progress', { ...save, revision: 13, progress: { ...logged, ...invalid } }, a.cookie)).response.status, 400, JSON.stringify(invalid));
  }));

test('deletion requires fresh confirmation and removes only the current account, even without Google configured', () =>
  withAccounts({}, async ({ db, call, register }) => {
    const alice = await register('delete@example.test');
    const bob = await register('keep@example.test');
    const second = await call('/api/auth/login', { email: alice.result.user.email, password });
    const userId = alice.result.user.id;
    for (const learner of [alice, bob]) {
      const saved = await call('/api/progress', { userId: learner.result.user.id, revision: 0, progress }, learner.cookie);
      assert.equal(saved.response.status, 200);
    }
    const endpoint = '/api/auth/delete-account';
    const form = { userId, password, confirmDelete: true };
    assert.equal((await call('/api/auth/delete-options', {}, alice.cookie)).result.action, 'delete-account');
    assert.equal((await call(endpoint, form)).response.status, 403);
    assert.equal((await call(endpoint, form, bob.cookie)).response.status, 403);
    assert.equal((await call(endpoint, form, alice.cookie, { origin: 'https://other.test' })).response.status, 403);
    assert.equal((await call(endpoint, { ...form, confirmDelete: 'true' }, alice.cookie)).response.status, 400);
    assert.equal((await call(endpoint, { ...form, password: 'wrong' }, alice.cookie)).response.status, 401);
    assert.equal((await call('/api/progress', undefined, alice.cookie)).result.revision, 1);
    const deleted = await call(endpoint, form, alice.cookie);
    assert.equal(deleted.result.deleted, true);
    assert.match(deleted.response.headers.get('set-cookie'), /Max-Age=0/);
    for (const session of [alice, second]) {
      assert.equal((await call('/api/auth/me', undefined, session.cookie)).result.user, null);
    }
    assert.equal(await db.prepare('SELECT count(*) AS n FROM learner_progress WHERE user_id = ?').bind(userId).first('n'), 0);
    assert.equal((await call('/api/progress', undefined, bob.cookie)).result.revision, 1);
    const recreated = await register(alice.result.user.email);
    assert.equal(recreated.response.status, 201);
    assert.notEqual(recreated.result.user.id, userId);
    assert.equal((await call('/api/progress', undefined, recreated.cookie)).result.progress, null);
  }));

async function withGoogle(run) {
  const clientId = 'test-client.apps.googleusercontent.com';
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = { ...await exportJWK(publicKey), kid: 'test-key', alg: 'RS256' };
  const alice = { email: 'alice@example.test', sub: 'google-alice' };
  const bob = { email: 'bob@example.test', sub: 'google-bob' };
  const options = {
    bindings: { GOOGLE_CLIENT_ID: clientId },
    outboundService: request => {
      assert.equal(request.url, 'https://www.googleapis.com/oauth2/v3/certs');
      return Response.json({ keys: [jwk] });
    },
  };
  await withAccounts(options, async ({ db, call, register }) => {
    const start = (cookie, endpoint = 'google-options') => call('/api/auth/' + endpoint, {}, cookie);
    const login = email => call('/api/auth/login', { email, password });
    const signOut = async cookie => {
      assert.equal((await call('/api/auth/logout', {}, cookie)).response.status, 200);
      assert.equal((await call('/api/auth/me', undefined, cookie)).result.user, null);
    };
    async function prepare(claims, session, { key = privateKey, endpoint = 'google-options' } = {}) {
      const challenge = await start(session, endpoint);
      assert.equal(challenge.result.clientId, clientId);
      assert.match(challenge.response.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Max-Age=600; Secure/);
      const now = Math.floor(Date.now() / 1000);
      const credential = await new SignJWT({
        iss: 'https://accounts.google.com', aud: clientId, iat: now, exp: now + 3600,
        nonce: challenge.result.nonce, email_verified: true, ...claims,
      }).setProtectedHeader({ alg: 'RS256', kid: jwk.kid }).sign(key);
      const cookie = [session, challenge.cookie].filter(Boolean).join('; ');
      return { cookie, credential, action: challenge.result.action };
    }
    const finish = ({ cookie, credential, action }, data = {}, headers) =>
      call('/api/auth/' + action, { credential, ...data }, cookie, headers);
    await run({ alice, bob, db, call, register, start, login, signOut, prepare, finish });
  });
}

test('Google sign-in, explicit linking and account isolation in Workers', () =>
  withGoogle(async ({ alice, bob, db, call, register, start, login, signOut, prepare, finish }) => {
    // Dismissing the chooser or opening the page never creates a learner or session.
    assert.equal((await start()).result.action, 'google');
    assert.equal((await call('/api/auth/google-options', {}, undefined, { origin: 'https://evil.test' })).response.status, 403);
    const attempt = await prepare(bob);
    assert.equal((await finish(attempt, {}, { origin: 'https://evil.test' })).response.status, 403);
    assert.equal((await finish({ ...attempt, cookie: undefined })).response.status, 403);
    assert.equal((await finish({ ...attempt, credential: '' })).response.status, 400);
    assert.equal((await finish({ ...attempt, credential: 'invalid' })).response.status, 401);
    assert.equal((await finish(await prepare({ ...bob, nonce: 'another-tab' }))).response.status, 403);
    for (const claims of [
      { iss: 'https://example.test' }, { aud: 'other' }, { azp: 'other' }, { exp: 1 }, { iat: 1 },
      { sub: '' }, { email_verified: false }, { email_verified: 'true' }, { email: 'bad' },
    ]) assert.equal((await finish(await prepare({ ...bob, ...claims }))).response.status, 401);
    const otherKey = await generateKeyPair('RS256');
    assert.equal((await finish(await prepare(bob, undefined, { key: otherKey.privateKey }))).response.status, 401);
    assert.equal(await db.prepare('SELECT count(*) AS n FROM auth_users').first('n'), 0);

    const differentBrowser = await start();
    assert.equal((await finish({ ...attempt, cookie: differentBrowser.cookie })).response.status, 403);
    const first = await finish(attempt);
    assert.equal(first.response.status, 201);
    const bobId = first.result.user.id;
    assert.equal((await finish(await prepare({ ...bob, sub: 'other-google' }))).response.status, 409);
    assert.equal((await finish({ ...attempt, action: 'link-google' }, { userId: bobId, password })).response.status, 403);
    assert.equal((await call('/api/progress', undefined, first.cookie)).result.progress, null);
    assert.equal((await login(bob.email)).response.status, 401);
    const bobForm = { userId: bobId, password, confirmPassword: password };
    assert.equal((await call('/api/auth/unlink-google', bobForm, first.cookie)).response.status, 409);
    assert.equal((await finish(await prepare(alice, first.cookie), bobForm)).response.status, 403);
    const add = await prepare({ ...bob, email: 'renamed@example.test' }, first.cookie);
    assert.equal(add.action, 'add-password');
    assert.equal((await finish(add, { ...bobForm, password: 'bad' })).response.status, 400);
    assert.equal((await finish(add, { ...bobForm, confirmPassword: 'wrong' })).response.status, 400);
    const added = await finish(add, bobForm);
    assert.equal(added.response.status, 200);
    assert.equal(added.result.user.email, bob.email);
    assert.equal((await call('/api/auth/me', undefined, first.cookie)).result.user, null);
    await signOut(added.cookie);
    assert.equal((await finish(attempt)).response.status, 403, 'a signed-out token cannot be replayed');
    const bobLogin = await login(bob.email);
    assert.equal(bobLogin.result.user.id, bobId);
    await signOut(bobLogin.cookie);

    const existing = await register(alice.email);
    const aliceId = existing.result.user.id;
    const save = { userId: aliceId, revision: 0, progress };
    assert.equal((await call('/api/progress', save, existing.cookie)).response.status, 200);
    const before = (await call('/api/progress', undefined, existing.cookie)).result;
    const collision = await finish(await prepare({ ...alice, email: 'Alice@Example.test' }));
    assert.deepEqual(collision.result, { linkEmail: alice.email });
    assert.equal((await start(existing.cookie)).result.action, 'link-google', 'cancelling leaves the password account unchanged');
    assert.equal(collision.cookie, undefined);
    const form = { userId: aliceId, password };
    const link = await prepare(alice, existing.cookie);
    assert.equal(link.action, 'link-google');
    assert.equal((await finish({ ...link, action: 'google' })).response.status, 409);
    assert.equal((await finish(link, { ...form, userId: bobId })).response.status, 403);
    assert.equal((await finish(link, { ...form, password: 'wrong' })).response.status, 401);
    assert.equal((await finish(await prepare(bob, existing.cookie), form)).response.status, 409);
    assert.equal((await finish(await prepare({ ...alice, sub: bob.sub }, existing.cookie), form)).response.status, 409);
    const linked = await finish(link, form);
    assert.equal(linked.response.status, 200);
    assert.equal(linked.result.user.id, aliceId);
    await signOut(linked.cookie);

    // A changed Google email cannot switch ownership or overwrite the account email.
    const returning = await finish(await prepare({ ...alice, iss: 'accounts.google.com', email: bob.email }));
    assert.equal(returning.response.status, 200);
    assert.deepEqual(returning.result.user, existing.result.user);
    assert.deepEqual((await call('/api/progress', undefined, returning.cookie)).result, before);
    assert.equal((await start(returning.cookie)).result.action, 'unlink-google');
    assert.equal((await call('/api/auth/unlink-google', { ...form, password: 'wrong' }, returning.cookie)).response.status, 401);
    const disconnected = await call('/api/auth/unlink-google', form, returning.cookie);
    assert.equal(disconnected.response.status, 200);
    assert.equal(disconnected.result.revokeGoogle, alice.sub);
    await signOut(disconnected.cookie);
    const match = await prepare({ ...alice, email: 'Alice@Example.test' });
    assert.deepEqual((await finish(match)).result, { linkEmail: alice.email });
    assert.equal((await finish(match, { linkEmail: bob.email, password })).response.status, 409);
    assert.equal((await finish(match, { linkEmail: alice.email, password: 'wrong' })).response.status, 401);
    const merged = await finish(match, { linkEmail: alice.email, password });
    assert.deepEqual(merged.result, { user: existing.result.user });
    assert.deepEqual((await call('/api/progress', undefined, merged.cookie)).result, before);
    assert.equal(await db.prepare('SELECT count(*) AS n FROM auth_users').first('n'), 2);
    await signOut(merged.cookie);
    assert.equal((await finish(match)).response.status, 403);
    const byGoogle = await finish(await prepare(alice));
    assert.deepEqual(byGoogle.result.user, existing.result.user);
    await signOut(byGoogle.cookie);
    const passwordLogin = await login(alice.email);
    assert.deepEqual((await call('/api/progress', undefined, passwordLogin.cookie)).result, before);
    await signOut(passwordLogin.cookie);

    const switched = await finish(await prepare(bob));
    assert.equal(switched.result.user.id, bobId);
    assert.equal((await call('/api/progress', undefined, switched.cookie)).result.progress, null);
    assert.equal((await call('/api/progress', save, switched.cookie)).response.status, 409);
    await signOut(switched.cookie);
  }));

test('linked and Google-only deletion require the correct method, subject and purpose', () =>
  withGoogle(async ({ alice, bob, db, call, register, start, prepare, finish }) => {
    const account = await register(alice.email);
    const aliceId = account.result.user.id;
    const form = { userId: aliceId, password };
    const linked = await finish(await prepare(alice, account.cookie), form);
    const linkedDelete = await start(linked.cookie, 'delete-options');
    assert.equal(linkedDelete.result.action, 'delete-account');
    assert.equal(linkedDelete.result.nonce, undefined);
    const removed = await call('/api/auth/delete-account', { ...form, confirmDelete: true }, linked.cookie);
    assert.equal(removed.response.status, 200);
    assert.equal(removed.result.revokeGoogle, alice.sub);
    const bobId = (await finish(await prepare(bob))).result.user.id;
    const fresh = await finish(await prepare(alice));
    assert.equal(fresh.response.status, 201);
    assert.notEqual(fresh.result.user.id, aliceId);
    const deletion = { userId: fresh.result.user.id, confirmDelete: true };
    const forPassword = await prepare(alice, fresh.cookie);
    assert.equal((await finish({ ...forPassword, action: 'delete-account' }, deletion)).response.status, 403);
    const wrong = await prepare(bob, fresh.cookie, { endpoint: 'delete-options' });
    assert.equal((await finish(wrong, deletion)).response.status, 403);
    const remove = await prepare({ ...alice, email: bob.email }, fresh.cookie, { endpoint: 'delete-options' });
    assert.equal(remove.action, 'delete-account');
    assert.equal((await finish(remove, { ...deletion, confirmDelete: false })).response.status, 400);
    assert.deepEqual((await finish(remove, deletion)).result, { deleted: true, revokeGoogle: alice.sub });
    assert.equal((await finish(remove, deletion)).response.status, 403);
    assert.equal(await db.prepare('SELECT id FROM auth_users WHERE google_sub = ?').bind(bob.sub).first('id'), bobId);
  }));
