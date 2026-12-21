import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { Assessor } from '../src/main/assess';
import { Engine } from '../src/main/engine';
import { loadPacks } from '../src/main/packs';
import { Services } from '../src/main/services';
import type { Fetch } from '../src/main/services/http';
import { Store } from '../src/main/store';
import { answerPlaces } from '../src/shared/places';
import { isReviewTest } from '../src/shared/types';

const packs = loadPacks(join(__dirname, '..', 'packs'));
const german = packs.find((p) => p.manifest.code === 'de')!;
const review = german.sections.find((s) => s.id === 'unit-a1-1-review')!;
const NOW = new Date('2027-06-15T12:00:00Z');

function setUp() {
  const store = new Store(':memory:');
  const { id } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'de', variant: 'de' }] });
  const noNetwork = (async () => new Response('', { status: 500 })) as Fetch;
  const services = new Services(store, { key: async () => null }, noNetwork, () => NOW);
  const engine = new Engine(store, () => packs);
  engine.beginAtSection(id, 'de', review.id, NOW);
  return { store, id, engine, assessor: new Assessor(store, () => packs, services, engine) };
}

describe('the review test that closes a unit', () => {
  const sentences = answerPlaces(review);
  const answers = (wrong: number) => Object.fromEntries(sentences.map((p, i) => [p.place, i < wrong ? 'Das ist falsch.' : p.answers[0]!]));

  it('is a section with a test and nothing else, and every sentence of its dictation counts', () => {
    expect(isReviewTest(review)).toBe(true);
    expect(sentences).toHaveLength(10);
    expect(sentences.every((p) => p.test && p.fixed)).toBe(true);
  });

  it('is graded with no service, and asks for 90% however low the learner has set the threshold', async () => {
    const s = setUp();
    s.store.updatePreferences(s.id, { passMark: 50 });
    const failed = await s.assessor.submit(s.id, 'de', review.id, answers(2), NOW);
    expect(failed.test).toMatchObject({ score: 0.8, passed: false });
    expect(s.engine.study(s.id, 'de', NOW).next).toBe(review.id);
  });

  it('moves the learner on to the next unit when it is passed', async () => {
    const s = setUp();
    const passed = await s.assessor.submit(s.id, 'de', review.id, answers(1), NOW);
    expect(passed.test).toMatchObject({ score: 0.9, passed: true });
    expect(s.engine.study(s.id, 'de', NOW).next).toBe('nouns-and-gender');
  });
});
