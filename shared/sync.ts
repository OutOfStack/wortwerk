import type { SavedProgress, StoredProgress } from '../lib/progress.ts';
import { VOCABULARY_VERSION } from '../public/vocabulary.js';
import { GRAMMAR_VERSION } from './grammar-progress.ts';
import { XP_VERSION } from './levels.ts';

export const defaultState = {
  xp: 0, xpVersion: XP_VERSION, answered: 0, correct: 0,
  wordMastery: {}, wordCorrectCounts: {}, wordCards: {}, vocabularyVersion: VOCABULARY_VERSION, knownWordIds: [],
  grammarVersion: GRAMMAR_VERSION, grammarProgress: {}, grammarReviews: {},
  answerLog: [], practice: {}, lessonBest: {}, streak: 1, sound: true,
  activity: [0, 0, 0, 0, 0, 0, 0], activityLog: {},
} satisfies SavedProgress;

type Sent = { revision: number; hashes: string[] };

function canonical(progress: StoredProgress | null) {
  return JSON.stringify(progress, (_, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
      : value);
}

// Keep the fingerprint compatible with drafts written before a reload or lost response.
export function progressDigest(progress: StoredProgress | null) {
  const text = canonical(progress);
  let a = 2166136261, b = 0x9747b28c;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ c, 0x5bd1e995);
    b ^= b >>> 15;
  }
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}

export function sameProgress(a: SavedProgress, b: SavedProgress | null) {
  return canonical({ ...defaultState, ...a }) === canonical({ ...defaultState, ...b });
}

export function noteSend(sent: Sent | null, revision: number, progress: SavedProgress): Sent {
  const hashes = sent?.revision === revision ? sent.hashes : [];
  const hash = progressDigest(progress);
  return { revision, hashes: hashes.includes(hash) ? hashes : [...hashes, hash].slice(-50) };
}

// Only an exact match one revision later can be this device's unacknowledged save.
export function landed(sent: Sent | null, data: { revision: number; progress: SavedProgress | null; storedHash?: string }) {
  return !!sent && data.revision === sent.revision + 1 && sent.hashes.includes(data.storedHash ?? progressDigest(data.progress));
}
