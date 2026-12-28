// Run from the project root with node scripts/audit-reading.mjs [--json].
import { BANKS } from '../shared/practice.ts';
import { readingCoverage } from '../shared/reading.ts';
import { WORDS } from '../public/vocabulary.js';

const learned = new Set(WORDS.map(word => word.id));
const rows = BANKS.reading.map(({ id, level, topic, text, gloss }) => ({
  id, level, topic, ...readingCoverage({ id, text, gloss }, learned),
}));
const sum = field => rows.reduce((count, row) => count + row[field], 0);
const passes = (field, threshold) => rows.filter(row => row[field] >= threshold).map(row => row.id);
const summary = {
  cards: learned.size, texts: rows.length, total: sum('total'), matched: sum('matched'),
  assisted: rows.reduce((count, row) => count + row.assisted.length, 0),
  at95: passes('familiarity', 0.95), at98: passes('familiarity', 0.98),
  supportedAt95: passes('supportedCoverage', 0.95), supportedAt98: passes('supportedCoverage', 0.98),
};
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ summary, rows }, null, 2));
} else {
  const percent = number => (100 * number).toFixed(2) + '%';
  console.table(rows.map(row => ({
    id: row.id, level: row.level, known: row.matched + '/' + row.total,
    familiarity: percent(row.familiarity), helpOnly: row.assisted.length,
    withHelp: percent(row.supportedCoverage), unknown: row.unknown.join(', '),
    unsupported: row.unknown.filter(unit => !row.assisted.includes(unit)).join(', '),
  })));
  console.log(summary);
}
