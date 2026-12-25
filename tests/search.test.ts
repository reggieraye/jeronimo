import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { loadPack } from '../src/main/packs';
import { isReviewTest } from '../src/shared/types';
import { buildIndex, fold, search, type HitKind } from '../src/shared/search';

const pack = loadPack(join(__dirname, '..', 'packs', 'pl'));
const index = buildIndex(pack);
const find = (query: string) => search(index, query, pack.glosses);
const group = (query: string, kind: HitKind) => find(query).find((g) => g.kind === kind)?.hits ?? [];

describe('search within a course', () => {
  it('folds the letters of the language, so that a word can be typed without them', () => {
    expect(fold('Poszłam żółtą ŚCIEŻKĄ')).toBe('poszlam zolta sciezka');
  });

  it('finds a verb, the verbs built on it, and the rules that name it', () => {
    const words = group('jechać', 'vocabulary').map((h) => h.main);
    expect(words[0]).toBe('jechać');
    expect(words).toContain('przyjechać');
    expect(group('jechac', 'grammar').map((h) => h.main)).toContain('Iść and jechać');
  });

  it('shows the sentence of a reading that holds the word', () => {
    const readings = group('jechać', 'reading');
    expect(readings.length).toBeGreaterThan(0);
    expect(readings[0]!.second).toMatch(/\*\p{L}*jecha\p{L}*\*/u);
  });

  it('finds a grammar term among the lessons and the rules', () => {
    expect(group('conditional', 'lesson')[0]!.main).toBe('The Conditional');
    expect(group('conditional', 'grammar').length).toBeGreaterThan(2);
  });

  it('traces a form of a word to the place where the word is taught', () => {
    const [hit] = group('poszlam', 'vocabulary');
    expect(hit).toMatchObject({ main: 'poszłam', second: 'A form of *pójść*.' });
    expect(hit!.gloss).toContain('I went');
  });

  it('finds a word of the language by its English meaning', () => {
    expect(group('letter', 'vocabulary')[0]!.main).toMatch(/^list\b/);
  });

  it('finds artwork by its painter, and each work once', () => {
    const works = group('Matejko', 'artwork');
    expect(works.length).toBeGreaterThan(10);
    expect(new Set(works.map((h) => h.art)).size).toBe(works.length);
  });

  it('gives every result a section and a page that exist', () => {
    for (const entry of index.entries) {
      const section = pack.sections.find((s) => s.id === entry.hit.sectionId);
      expect(section?.parts[entry.hit.position.part]?.pages[entry.hit.position.page], entry.hit.main).toBeDefined();
    }
  });

  it('leaves the review tests out, and finds nothing for a letter alone', () => {
    const tests = pack.sections.filter(isReviewTest).map((s) => s.id);
    expect(tests.length).toBeGreaterThan(0);
    expect(index.entries.some((e) => tests.includes(e.hit.sectionId))).toBe(false);
    expect(find('j')).toEqual([]);
    expect(find('   ')).toEqual([]);
  });
});
