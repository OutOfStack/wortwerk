import { WORDS } from '../public/vocabulary.js';
import { PICTURES } from '../public/picture-bank.js';
import { RULES } from '../public/grammar.js';
import { CLUES, COMPOUNDS } from './recall-content.ts';
import { entriesBetween, type LogEntry } from './answer-log.ts';
import { EXERCISES } from './practice.ts';

export { PICTURES };
const pictureSteps = ['pick', 'article', 'build', 'type'];
export const CONTRASTS = [
  { words: ['Kirche', 'Kirsche'], meanings: ['church', 'cherry'], tip: 'Kirche has the soft ch of ich. Kirsche has the sch of Schule.' },
  { words: ['Stadt', 'Staat'], meanings: ['city', 'state or nation'], tip: 'Stadt has a short a. Hold the a longer in Staat.' },
  { words: ['bieten', 'bitten'], meanings: ['to offer', 'to ask for something'], tip: 'The ie in bieten is long. The i in bitten is short and more relaxed.' },
  { words: ['schon', 'schön'], meanings: ['already', 'beautiful'], tip: 'Keep your lips round. In schön your tongue is further forward than in schon.' },
  { words: ['Ofen', 'offen'], meanings: ['oven', 'open'], tip: 'Ofen starts with a long, close o. In offen the o is short and more open.' },
];
export const soundFile = (word: string) => word.toLowerCase().replace('ö', 'oe');

// Fetch complete audio files for offline playback, even when the player only requests a byte range.
export function offlineMedia() {
  const voices = [...CONTRASTS.flatMap(pair => pair.words.map(soundFile)),
    ...Array.from({ length: 6 }, (_, i) => 'cafe-' + (i + 1))];
  return [
    '/icon-192.png', '/icon-512.png', '/favicon-wortwerk.svg',
    ...Array.from({ length: 50 }, (_, i) => `/audio/${i < 6 ? 'cafe' : 'listen'}-${i + 1}.mp3`),
    ...voices.map(name => `/audio/phase2/${name}.mp3`),
    ...PICTURES.flat().flatMap(id => [1, 2].map(view => `/pictures/${id}-${view}.svg`)),
  ];
}

const words = new Map(WORDS.map(word => [word.id, word]));
const rules = new Map(RULES.map(rule => [rule.id, rule]));

// One-based positions in the two permanent banks, independent of the shuffled exercise deck.
// Zero is an older topic-only record. Append new questions without moving existing entries.
export function grammarNumber(ruleId: string, q: string[]) {
  const rule = rules.get(ruleId);
  if (!rule) return 0;
  const same = (entry: string[]) => entry[0] === q[0] && entry[1] === q[1];
  const index = rule.qs.findIndex(same);
  if (index >= 0) return index + 1;
  const extra = rule.extra.findIndex(same);
  return extra < 0 ? 0 : 1001 + extra;
}

export function grammarQuestion(ruleId: string, number: number) {
  const rule = rules.get(ruleId);
  return number > 1000 ? rule?.extra[number - 1001] : rule?.qs[number - 1];
}

const labels = new Map<string, string>();
for (const id of PICTURES.flat()) {
  for (const step of pictureSteps) labels.set('pic-' + id + '-' + step, 'Picture vocabulary');
}
for (const { words } of CONTRASTS) {
  for (const word of words) {
    labels.set('sound-' + soundFile(word), 'Sound contrasts');
    labels.set('meaning-' + soundFile(word), 'Sound contrasts · text');
  }
}
for (const item of CLUES) labels.set(item.id, 'Guess the word');
for (const item of COMPOUNDS) {
  labels.set(item.id, 'Compounds · spelling');
  labels.set(item.id + '-article', 'Compounds · article');
}

// Resolve only real catalogue entries, both at the save boundary and when reopening a round.
export function recallLabel(id: string) {
  const known = labels.get(id);
  if (known) return known;
  const word = /^(miss|article):(0|[1-9]\d*)$/.exec(id);
  if (word) {
    const target = words.get(Number(word[2]));
    if (target && word[1] === 'miss') return 'Challenge · missed words';
    if (target?.pos === 'noun' && target.nounForm !== 'plural') return 'Challenge · articles';
  }
  const fix = /^fix:([a-z]+):([1-9]\d*)$/.exec(id);
  if (fix && grammarQuestion(fix[1], Number(fix[2]))) return 'Challenge · grammar';
}

// Use the latest attempt per item. A successful challenge retires a miss without changing
// the underlying ladder or assessment. Old topic-only logs cannot identify an exact prompt.
export function personalChallenges(log: LogEntry[] = [], knownIds: string[] = [], now = Date.now()) {
  const recent = entriesBetween(log, now - 14 * 86400000, now + 60000).reverse();
  const answers = new Map<string, number>();
  const nouns = new Set<string>();
  const known = new Set(knownIds);
  let listening = false;
  for (const [,, kind, item, ok, detail] of recent) {
    let key;
    if ((kind === 'w' || kind === 'c') && typeof item === 'number' && !known.has(String(item))) {
      key = 'miss:' + item;
      if (recallLabel('article:' + item)) nouns.add('article:' + item);
    } else if ((kind === 'g' || kind === 'r') && detail) {
      // A hinted second try doesn't show whether the learner can now answer unaided.
      key = 'fix:' + item + ':' + detail;
    } else if (kind === 'x' && typeof item === 'string') {
      if (EXERCISES.get(item)?.bank === 'cafe') listening = true;
      if (item.startsWith('fix:') || item.startsWith('miss:')) key = item;
    }
    if (key && !answers.has(key)) answers.set(key, ok);
  }
  const misses = [...answers].filter(([, ok]) => !ok).map(([id]) => id);
  const missed = misses.filter(id => id.startsWith('miss:') && !known.has(id.slice(5)) && recallLabel(id));
  const fixes = misses.filter(id => id.startsWith('fix:') && recallLabel(id));
  return {
    missed: missed.length >= 5 ? missed.slice(0, 5) : [],
    articles: nouns.size >= 10 ? [...nouns] : [],
    fixes: fixes.length >= 3 ? fixes.slice(0, 3) : [],
    listening,
  };
}

type Shuffle = <T>(items: T[]) => T[];
export function recallDeck(mode: string, log: LogEntry[] = [], shuffle: Shuffle) {
  const last = new Map<string, number>();
  log.forEach((entry, i) => {
    if (entry[2] !== 'x') return;
    const id = String(entry[3]);
    // A picture counts as seen regardless of which question we asked.
    last.set(id.startsWith('pic-') ? id.slice(0, id.lastIndexOf('-')) : id, i);
  });
  const fresh = (ids: string[]) => shuffle(ids).sort((a, b) => (last.get(a) ?? -1) - (last.get(b) ?? -1));
  if (mode === 'pictures') {
    const picks = fresh(PICTURES.flat().map(id => 'pic-' + id)).slice(0, 8);
    return picks.map((id, i) => id + '-' + pictureSteps[Math.floor(i / 2)]);
  }
  if (mode === 'clues') return fresh(CLUES.map(item => item.id)).slice(0, 5);
  if (mode === 'compounds') return fresh(COMPOUNDS.map(item => item.id)).slice(0, 3).flatMap(id => [id, id + '-article']);
  if (mode === 'sounds') return shuffle(CONTRASTS).map(pair => 'sound-' + soundFile(shuffle(pair.words)[0]));
  return [];
}

export { CLUES, COMPOUNDS };
