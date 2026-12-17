import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { Engine } from '../src/main/engine';
import { loadPacks } from '../src/main/packs';
import { Store } from '../src/main/store';
import { answerPlaces } from '../src/shared/places';
import { explanationsIn, instructionIn, inVersion } from '../src/shared/coursetext';
import { tokenize } from '../src/shared/tokens';
import type { Block, Section } from '../src/shared/types';

const packs = loadPacks(join(__dirname, '..', 'packs'));
const spanish = packs.find((p) => p.manifest.code === 'es')!;
const ID = 'imperfect-subjunctive';
const inSpanish = spanish.sections.find((s) => s.id === ID)!;
const inEnglish = spanish.sectionsInEnglish.find((s) => s.id === ID)!;
const NOW = new Date('2027-06-15T12:00:00Z');
const blocks = (s: Section): Block[] => s.parts.flatMap((p) => p.pages.flatMap((page) => page.blocks));

describe('the language of the course text', () => {
  it('changes by level, unless the learner keeps English throughout', () => {
    const phrases = { 'Fill in the gap.': 'Completa la oración.' };
    expect(['A1', 'A2', 'C1'].map((l) => instructionIn(phrases, 'Fill in the gap.', l, 'gradual'))).toEqual(['Fill in the gap.', 'Completa la oración.', 'Completa la oración.']);
    expect(instructionIn(phrases, 'Fill in the gap.', 'C1', 'english')).toBe('Fill in the gap.');
    expect(instructionIn(phrases, 'Not listed.', 'C1', 'gradual')).toBe('Not listed.');
    expect(['B1', 'B2'].map((l) => explanationsIn('Spanish', l, 'gradual'))).toEqual(['English', 'Spanish']);
    expect(explanationsIn('Spanish', 'C1', 'english')).toBe('English');
  });

  it('leaves a section with only one version as it is', () => {
    const stored = { id: 'x', parts: [{ examples: [{ target: 'Hola.', gloss: 'Hello.' }] }] };
    expect(inVersion(stored, 'english')).toEqual(stored);
  });

  it('ties an error to its rule whichever version is read', () => {
    const rules = (s: Section) => blocks(s).flatMap((b) => (b.type === 'rule' ? [b] : []));
    expect(rules(inSpanish).map((r) => r.heading)).toEqual(rules(inEnglish).map((r) => r.id));
    expect(rules(inSpanish)[0]!.heading).not.toBe(rules(inEnglish)[0]!.heading);
  });

  it('keeps every question and its place the same in both versions, so that answers carry over', () => {
    const asked = (s: Section) => answerPlaces(s).map((p) => [p.place, p.prompt, p.answers]);
    expect(asked(inSpanish)).toEqual(asked(inEnglish));
  });

  it('is kept with the profile, and reaches the reviews', () => {
    const store = new Store(':memory:');
    const engine = new Engine(store, () => packs);
    const { id, courseText } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'es', variant: 'mx' }] });
    expect(courseText).toBe('gradual');
    engine.beginAtLevel(id, 'es', 'B2');
    expect(engine.study(id, 'es', NOW).next).toBe(ID);
    engine.introduce(id, 'es', ID, NOW);
    const instructions = () => new Set(engine.reviewSession(id, 'es', NOW).cards.map((c) => c.instruction));
    expect(instructions()).toContain('Completa la oración.');
    for (const i of instructions()) expect(Object.keys(spanish.phrases)).not.toContain(i);
    expect(store.updatePreferences(id, { courseText: 'english' }).courseText).toBe('english');
    expect(instructions()).toContain('Fill in the gap.');
  });
});

describe('the first section of Spanish B2', () => {
  it('teaches about forty items, every one of which is shown in the vocabulary or in the grammar', () => {
    const entries = blocks(inSpanish).flatMap((b) => (b.type === 'items' ? b.entries : []));
    const items = spanish.items.filter((i) => i.section === ID);
    expect(entries.length).toBeGreaterThanOrEqual(40);
    const headwords = new Set(entries.map((e) => e.headword));
    for (const item of items) if (item.type !== 'construction') expect(headwords.has(item.cards.production!.answers[0]!), item.id).toBe(true);
  });

  it('glosses the words of its readings that are above the first levels', () => {
    const basic = new Set(
      'a al allá alguien amigo ahora antes año apenas aquel aguado brugger buena bueno cada canadiense canadá carácter catalina ciudad comer como con conocía conocían contentos contentas de del días día durante el él ella ellas en ese esos esposa es estaban estado estados estadounidense están explicación fred fueron fue gente gran grande ha habían había hacer han hay hombre hombres hoy iban joven kenneth kilómetros la las le les llegan llegaron lo los lugar meses mexicano méxico michoacán millones mismo mucho muchos muertos muy más nada nadie ni ninguna niña no norah norte noviembre o otra otros para parte pelón pero piden ponían por porque propia que quedaron queridos quien quería región río sabía se siempre sigue siendo sin su supieron sus tan tenía texas tiempo toda todos toronto trabajaba un una unas unidos universidad urquhart ver vez vivir vivía vivían y yabebirí paso enero desde hasta'.split(' '),
    );
    const missing = new Set<string>();
    for (const block of blocks(inSpanish)) {
      if (block.type !== 'reading') continue;
      for (const token of tokenize([block.title, ...block.paragraphs].join(' '))) {
        const word = token.text.toLowerCase();
        if (token.word && !basic.has(word) && !spanish.glosses[word]) missing.add(word);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
