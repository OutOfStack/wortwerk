import { LESSONS } from '../public/practice.js';
import { LISTENING } from '../public/practice-listening.js';
import { SENTENCES } from '../public/practice-sentences.js';

export const BANKS = {
  cafe: [...LESSONS.cafe.items, ...LISTENING],
  sentences: [...LESSONS.sentences.items, ...SENTENCES],
  reading: Object.entries(LESSONS).flatMap(([id, lesson]) => 'text' in lesson ? [{ id, ...lesson }] : []),
};

export type Bank = keyof typeof BANKS;
export type PracticeEntry = typeof BANKS[Bank][number];
type Question = typeof BANKS.cafe[number] | typeof BANKS.sentences[number] | typeof BANKS.reading[number]['items'][number];

export const EXERCISES = new Map<string, { item: Question; bank: Bank | 'transcript'; type: string }>();
for (const item of BANKS.cafe) {
  EXERCISES.set(item.id, { item, bank: 'cafe', type: 'Listen · ' + item.type });
  // A transcript answer identifies the same prompt but never counts as listening.
  EXERCISES.set('read:' + item.id, { item, bank: 'transcript', type: 'Read instead' });
}
for (const item of BANKS.sentences) {
  const type = item.gaps ? 'Paragraph gaps' : item.error ? 'Find the mistake' : item.options ? 'Choose by meaning' : 'Rewrite';
  EXERCISES.set(item.id, { item, bank: 'sentences', type });
}
for (const passage of BANKS.reading) {
  for (const item of passage.items) {
    const type = item.options ? 'Reading · comprehension' : 'Reading · response';
    EXERCISES.set(item.id, { item, bank: 'reading', type });
  }
}
