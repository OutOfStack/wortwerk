import { WORDS } from '../public/vocabulary.js';
import { READING_ARTICLES, READING_FORMS, READING_NAMES, READING_SENSES } from '../public/reading-forms.js';

const forms: Readonly<Record<string, string>> = READING_FORMS;
const fold = (text: string) => text.normalize('NFC').toLowerCase().replace(/ß/g, 'ss');
const lemma = (unit: string) => Object.hasOwn(forms, unit) ? forms[unit] : fold(unit);

// Never silently choose the first of two cards with different meanings.
const keys = new Map<number, string>();
const cards = new Map<string, number | null>();
for (const word of WORDS) {
  const key = fold(word.de).replace(/^(der|die|das)\s+/, '');
  keys.set(word.id, key);
  cards.set(key, cards.has(key) ? null : word.id);
}

const senses: Record<string, Record<string, number | null>> = READING_SENSES;

export function readingCard(id: string, unit: string) {
  const overrides = senses[id];
  if (overrides && Object.hasOwn(overrides, unit)) return overrides[unit];
  // Every use in the current passages is third person, including sentence starts.
  if (unit === 'sie') return 959;
  return cards.get(lemma(unit)) ?? null;
}

// A prefix belongs to the reviewed verb only at a clause boundary. Leave
// "steht auf dem Tisch" and "ruft Mimi" intact. Keep intervening words.
const splitVerbs: Record<string, [string, string]> = {
  steht: ['auf', 'aufstehen'], fährt: ['ab', 'abfahren'], ruft: ['an', 'anrufen'],
  bringt: ['mit', 'mitbringen'], bringen: ['mit', 'mitbringen'], hat: ['dabei', 'dabeihaben'],
};

// Score these expressions as a whole so their meanings and glosses stay local.
const expressions: Record<string, string> = {
  'treffen sich': 'sich treffen', 'sich treffen': 'sich treffen',
  'öffnete sich': 'sich öffnen', 'sich öffnen': 'sich öffnen',
  'gibt es': 'es gibt', 'es gibt': 'es gibt', 'gab es': 'es gab', 'es gab': 'es gab',
  'zum glück': 'zum glück',
};

export function readingUnits(text: string) {
  const units: string[] = [];
  const tokens = text.normalize('NFC').toLowerCase()
    .replace(/(?<!\p{L})(?:ost|west)-berlin(?!\p{L})/gu, 'berlin')
    .match(/\p{L}+|[.!?,;:]/gu) ?? [];
  let verb = -1;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i], next = tokens[i + 1];
    if (/^[.!?,;:]$/.test(word)) {
      verb = -1;
      continue;
    }
    const coordinated = ['und', 'aber', 'oder'].includes(next) && Object.hasOwn(splitVerbs, tokens[i + 2]);
    const boundary = !next || /^[.!?,;:]$/.test(next) || coordinated;
    if (verb >= 0 && boundary && splitVerbs[units[verb]][0] === word) {
      units[verb] = splitVerbs[units[verb]][1];
      verb = -1;
      continue;
    }
    if (READING_NAMES.has(word) || READING_ARTICLES.has(word)) continue;
    const expression = expressions[word + ' ' + next];
    if (expression) {
      units.push(expression);
      i++;
      continue;
    }
    if (Object.hasOwn(splitVerbs, word)) verb = units.length;
    units.push(word);
  }
  return units;
}

// String-key scoring for unannotated prompts and isolated forms.
export function familiarity(text: string, known: ReadonlySet<string>) {
  const units = readingUnits(text);
  return units.filter(unit => known.has(lemma(unit))).length / (units.length || 1);
}

export function knownKeys(learned: ReadonlySet<number>) {
  const known = new Set<string>();
  for (const id of learned) {
    const key = keys.get(id);
    if (key) known.add(key);
  }
  return known;
}

type Reading = { id: string; text: string; gloss: readonly (readonly string[])[] };

export function readingCoverage(passage: Reading, learned: ReadonlySet<number>) {
  const help = new Set(passage.gloss.flatMap(([, , ...units]) => units));
  const units = readingUnits(passage.text);
  const unknown: string[] = [], assisted: string[] = [];
  for (const unit of units) {
    const card = readingCard(passage.id, unit);
    if (card !== null && learned.has(card)) continue;
    unknown.push(unit);
    if (help.has(unit)) assisted.push(unit);
  }
  const total = units.length, matched = total - unknown.length;
  return {
    total, matched, unknown, assisted,
    familiarity: matched / (total || 1),
    glossSupport: assisted.length / (total || 1),
    supportedCoverage: (matched + assisted.length) / (total || 1),
  };
}
