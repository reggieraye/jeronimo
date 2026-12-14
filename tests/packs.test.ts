import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadPacks, resolvePackFile } from '../src/main/packs';
import { validatePack } from '../src/shared/validate';
import { tokenize } from '../src/shared/tokens';

const root = join(__dirname, '..', 'packs');
const packs = loadPacks(root);

describe('language packs', () => {
  it('finds the three launch languages as plain folders', () => {
    expect(packs.map((p) => p.manifest.code)).toEqual(['de', 'es', 'ru']);
  });

  it.each(packs.map((p) => [p.manifest.code, p] as const))('%s is well formed', (_code, pack) => {
    expect(validatePack(pack)).toEqual([]);
  });

  it.each(packs.map((p) => [p.manifest.code, p] as const))('%s has every art file it names', (code, pack) => {
    for (const art of pack.art) expect(existsSync(join(root, code, art.file)), art.file).toBe(true);
  });

  it('glosses every word of the German graded reading', () => {
    const german = packs.find((p) => p.manifest.code === 'de')!;
    const skip = new Set(['der', 'die', 'das', 'ein', 'eine', 'es']);
    const missing = new Set<string>();
    for (const part of german.sections[0]!.parts) {
      for (const page of part.pages) {
        if (page.type !== 'reading') continue;
        for (const text of [page.title, ...page.paragraphs]) {
          for (const token of tokenize(text)) {
            const word = token.text.toLowerCase();
            if (token.word && !skip.has(word) && !german.glosses[word]) missing.add(word);
          }
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('reports a pack that breaks the rules', () => {
    const broken = structuredClone(packs[0]!);
    broken.manifest.palette.paper = '#000000';
    broken.art[0]!.caption = ['Only one line', ''];
    broken.sections[0]!.parts.pop();
    const problems = validatePack(broken).join('\n');
    expect(problems).toContain('paper must not be black');
    expect(problems).toContain('caption must have two lines');
    expect(problems).toContain('parts must be exactly');
  });

  it('refuses a file path that leaves the packs folder', () => {
    expect(resolvePackFile(root, 'de/pack.json')).not.toBeNull();
    expect(resolvePackFile(root, '../package.json')).toBeNull();
    expect(resolvePackFile(root, 'de/../../package.json')).toBeNull();
  });
});

describe('tokenize', () => {
  it('separates words, punctuation and emphasis', () => {
    expect(tokenize('*der* Tisch, *die* Tische')).toEqual([
      { text: 'der', word: true, strong: true },
      { text: ' ', word: false, strong: false },
      { text: 'Tisch', word: true, strong: false },
      { text: ', ', word: false, strong: false },
      { text: 'die', word: true, strong: true },
      { text: ' ', word: false, strong: false },
      { text: 'Tische', word: true, strong: false },
    ]);
  });

  it('keeps umlauts, eszett and Cyrillic inside a word', () => {
    expect(tokenize('Geißlein Bücher стол').filter((t) => t.word).map((t) => t.text)).toEqual(['Geißlein', 'Bücher', 'стол']);
  });
});
