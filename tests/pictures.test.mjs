import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { WORDS } from '../public/vocabulary.js';
import { PICTURES } from '../shared/recall.ts';

test('each picture noun has distinct, unlabelled local illustrations for recognition and recall', async () => {
  const rows = (await readFile('docs/picture-review.tsv', 'utf8')).trim().split(/\r?\n/).slice(1);
  const reviewed = new Map(rows.map(row => {
    const [file, noun, batch, sha256] = row.split('\t');
    assert.ok(batch, file);
    return [file, { noun, sha256 }];
  }));
  assert.equal(reviewed.size, rows.length);
  const files = (await readdir('public/pictures')).filter(name => name.endsWith('.svg'));
  assert.deepEqual(new Set(files), new Set(reviewed.keys()));
  const seen = new Set();
  for (const id of PICTURES.flat()) {
    const word = WORDS.find(w => w.id === id);
    assert.equal(word?.pos, 'noun', String(id));
    assert.notEqual(word.nounForm, 'plural');
    for (const view of [1, 2]) {
      const file = `${id}-${view}.svg`;
      const path = 'public/pictures/' + file;
      const source = (await readFile(path, 'utf8')).replaceAll('\r\n', '\n');
      const sha256 = createHash('sha256').update(source).digest('hex');
      assert.deepEqual(reviewed.get(file), { noun: word.de, sha256 }, `Missing or stale visual review for ${file}`);
      reviewed.delete(file);
      const svg = source.replace(/<!--[\s\S]*?-->/g, '').trim();
      assert.match(svg, /^<svg\b[^>]*viewBox="0 0 256 192"[^>]*>[\s\S]*<path\b[\s\S]*<\/svg>$/, path);
      assert.doesNotMatch(svg, /<(text|image|script|foreignObject)\b|href="(?!#)/i, path);
      for (const [, ref] of svg.matchAll(/href="#([^"]+)"/g)) assert.ok(svg.includes(`id="${ref}"`), path);
      assert.ok(!seen.has(svg), `Duplicate illustration: ${path}`);
      seen.add(svg);
    }
  }
  assert.equal(reviewed.size, 0, 'all reviewed images must be used in practice');
});
