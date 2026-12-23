import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Every section of every course is about the same size, so that a learner of any language has
// the same amount of work in a section. Each measure must lie within 20% of its norm. A harder
// language has more units in a level. Its sections are no larger.

const root = join(__dirname, '..', 'packs');

type Measure = 'vocabulary' | 'rules' | 'exercises' | 'reading' | 'dictation' | 'test' | 'pages';

/** The norm of each measure. A reading grows with the level, and a section has more words from B2. */
const NORMS: Record<Measure, (level: string) => number> = {
  /** Entries in the lists of words. */
  vocabulary: (level) => (level === 'B2' || level === 'C1' ? 40 : 28),
  /** Rules of grammar. Four or five are within the norm. */
  rules: () => 4.5,
  /** Prompts in the exercises of the grammar part. */
  exercises: () => 27.5,
  /** Words in the graded reading. */
  reading: (level) => ({ A1: 150, A2: 150, B1: 265, B2: 380 })[level] ?? 0,
  /** Sentences of dictation. */
  dictation: () => 5,
  /** Prompts in the test. */
  test: () => 16,
  /** Pages in the whole section. */
  pages: () => 19,
};
/** A section that teaches sounds has drills in place of rules and exercises, so only these are held. */
const OF_SOUNDS: Measure[] = ['vocabulary', 'dictation', 'pages'];

/**
 * Sections that do not yet keep to the norm, with the measures they miss. They were written
 * before the norm, most of them for a class, and each is to be brought into line. A section
 * that comes to keep the norm must be taken off this list, and the test says so.
 */
const NOT_YET: Record<string, Measure[]> = {
  'de/nouns-and-gender': ['exercises', 'reading'],
  'de/present-tense': ['exercises'],
  'de/modal-verbs': ['reading'],
  'es/preterite-and-imperfect': ['exercises', 'reading', 'test'],
  'es/object-pronouns': ['vocabulary', 'exercises', 'test', 'pages'],
  'es/present-subjunctive-es': ['test'],
  'es/imperfect-subjunctive': ['rules', 'test'],
  'es/unreal-conditions': ['test'],
  'es/past-conditions': ['test'],
  'es/wishes-and-regrets': ['test'],
  'es/reported-speech': ['test'],
  'es/future-perfect': ['test'],
  'es/supposition': ['test'],
  'es/perfect-infinitive': ['test'],
  'es/ways-to-guess': ['test'],
  'es/sequence-of-tenses': ['test'],
  'fr/passe-compose': ['reading', 'test'],
  'fr/present-subjunctive-fr': ['test'],
  'fr/unreal-conditions-fr': ['vocabulary', 'exercises', 'test'],
};

interface Block {
  type: string;
  aside?: boolean;
  channel?: string;
  entries?: unknown[];
  prompts?: unknown[];
  paragraphs?: unknown[];
  dictation?: unknown[];
}
interface Section {
  id: string;
  parts: { kind: string; pages: { blocks: Block[] }[] }[];
}

const text = (value: unknown): string => (typeof value === 'string' ? value : ((value as { english?: string; target?: string })?.target ?? ''));
const words = (s: string) => s.match(/\p{L}+/gu)?.length ?? 0;

function measure(section: Section): { sounds: boolean; sizes: Record<Measure, number> } {
  const sizes: Record<Measure, number> = { vocabulary: 0, rules: 0, exercises: 0, reading: 0, dictation: 0, test: 0, pages: 0 };
  let sounds = false;
  for (const part of section.parts) {
    sizes.pages += part.pages.length;
    for (const block of part.pages.flatMap((page) => page.blocks)) {
      if (block.type === 'sounds') sounds = true;
      if (block.type === 'items') sizes.vocabulary += block.entries?.length ?? 0;
      if (block.type === 'rule' && !block.aside && part.kind === 'grammar') sizes.rules += 1;
      if (block.type === 'exercise' && part.kind === 'grammar') sizes.exercises += block.prompts?.length ?? 0;
      if (block.type === 'exercise' && part.kind === 'test') sizes.test += block.prompts?.length ?? 0;
      if (block.type === 'listening') sizes.dictation += block.dictation?.length ?? 0;
      if (block.type === 'reading' && block.channel !== 'authentic' && block.paragraphs?.length) {
        sizes.reading = Math.max(sizes.reading, words(block.paragraphs.map(text).join(' ')));
      }
    }
  }
  return { sounds, sizes };
}

/** Every written section of every course, with its level. A review test is not a section. */
function sections(): { name: string; level: string; section: Section }[] {
  const found: { name: string; level: string; section: Section }[] = [];
  for (const code of readdirSync(root)) {
    const manifest = join(root, code, 'pack.json');
    if (!existsSync(manifest)) continue;
    const course = (JSON.parse(readFileSync(manifest, 'utf8')) as { course?: { level: string; units: { sections: { file?: string }[] }[] }[] }).course ?? [];
    for (const level of course) {
      for (const { file } of level.units.flatMap((unit) => unit.sections)) {
        if (!file || file.endsWith('-review.json')) continue;
        const section = JSON.parse(readFileSync(join(root, code, file), 'utf8')) as Section;
        found.push({ name: `${code}/${section.id}`, level: level.level, section });
      }
    }
  }
  return found;
}

/** The measures of a section that lie more than 20% from their norm. */
function misses(level: string, section: Section): string[] {
  const { sounds, sizes } = measure(section);
  const held = (Object.keys(NORMS) as Measure[]).filter((m) => !sounds || OF_SOUNDS.includes(m));
  return held.flatMap((m) => {
    const norm = NORMS[m](level);
    // The norm of a sounds section's vocabulary is 30, since it teaches the numbers as well.
    const wanted = sounds && m === 'vocabulary' ? 30 : norm;
    if (wanted === 0) return [];
    return Math.abs(sizes[m] - wanted) > wanted * 0.2 + 1e-9 ? [`${m} is ${sizes[m]}, and the norm is ${wanted}`] : [];
  });
}

describe('the size of a section', () => {
  const all = sections();

  it('is within 20% of the norm in every measure, in every language', () => {
    const faults = all.flatMap(({ name, level, section }) => {
      const allowed = NOT_YET[name] ?? [];
      return misses(level, section)
        .filter((miss) => !allowed.some((m) => miss.startsWith(m)))
        .map((miss) => `${name}: ${miss}`);
    });
    expect(faults).toEqual([]);
  });

  it('lists as not yet in line only sections that still miss the norm', () => {
    const stale = Object.entries(NOT_YET).flatMap(([name, measures]) => {
      const found = all.find((s) => s.name === name);
      if (!found) return [`${name} is not a section`];
      const missed = misses(found.level, found.section);
      return measures.filter((m) => !missed.some((miss) => miss.startsWith(m))).map((m) => `${name} now keeps the norm for ${m}`);
    });
    expect(stale).toEqual([]);
  });
});
