import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Speech } from '../src/main/audio';
import { Conversations, TEST_TURNS, testConversation } from '../src/main/conversation';
import { Engine } from '../src/main/engine';
import { exportProfile, restoreProfile } from '../src/main/export';
import { loadPacks } from '../src/main/packs';
import { Placements } from '../src/main/placement';
import { Recordings } from '../src/main/recordings';
import { scores } from '../src/main/scores';
import { Services } from '../src/main/services';
import type { Fetch } from '../src/main/services/http';
import { toWav } from '../src/main/services/wav';
import { Store } from '../src/main/store';
import { LEVELS, type LevelName } from '../src/shared/levels';
import { beginsAt, emptyEvidence, kept, ladder, levelFrom, listeningScores, nextStep, readingScores, repeatScores, testProgress, together, withAnswer, wordList, wordScores } from '../src/shared/placement';
import type { KeyChoice, PackPlacement, PlacementAnswer, PlacementEvidence, PlacementStep, PlacementView, Service } from '../src/shared/types';
import { validatePack } from '../src/shared/validate';

vi.spyOn(console, 'error').mockImplementation(() => {});

const packs = loadPacks(join(__dirname, '..', 'packs'));
const spanish = packs.find((p) => p.manifest.code === 'es')!;
const test = spanish.placement!;
const NAMES = LEVELS.map((l) => l.name);
const NOW = new Date('2027-06-15T12:00:00Z');

/** What a learner who knows everything below `level` would answer, and nothing from it on. */
function answerAs(p: PackPlacement, step: PlacementStep, level: LevelName | 'all'): PlacementAnswer {
  const knows = (l: LevelName) => level === 'all' || NAMES.indexOf(l) < NAMES.indexOf(level);
  switch (step.kind) {
    case 'words':
      return { kind: 'words', words: NAMES.filter(knows).flatMap((l) => p.words[l]) };
    case 'passage':
    case 'recording': {
      const { questions } = p[step.kind === 'passage' ? 'passages' : 'recordings'][step.level];
      return { kind: step.kind, level: step.level, chosen: questions.map((q) => (knows(step.level) ? q.answer : (q.answer + 1) % 4)) };
    }
    case 'dictation':
      return { kind: 'dictation', level: step.level, text: knows(step.level) ? p.dictation[step.level] : 'no sé' };
    case 'translation':
      return { kind: 'translation', level: step.level, texts: p.translations[step.level].map((t) => (knows(step.level) ? t.answers[0]! : '')) };
    case 'message':
      return { kind: 'message', text: 'Quiero visitar tu ciudad. Yo recuerdo el mar muy bonito.' };
    case 'repeat':
      return { kind: 'repeat', level: step.level, index: step.index, said: { heard: knows(step.level) ? p.repeats[step.level][step.index]! : '', pronunciation: 80, weak: [] } };
    case 'talk':
      return { kind: 'talk' };
    case 'result':
      throw new Error('The test is over');
  }
}

function takeAs(p: PackPlacement, level: LevelName | 'all'): { steps: PlacementStep[]; evidence: PlacementEvidence } {
  let evidence = emptyEvidence();
  const steps: PlacementStep[] = [];
  for (let step = nextStep(p, evidence); step.kind !== 'result'; step = nextStep(p, evidence)) {
    steps.push(step);
    expect(steps.length).toBeLessThan(60);
    evidence = withAnswer(p, evidence, answerAs(p, step, level));
  }
  return { steps, evidence };
}

describe('the rules of the test', () => {
  it('begins at the weakest skill, but never more than one level below the next weakest', () => {
    const skills = (reading: LevelName, listening: LevelName, writing: LevelName, speaking: LevelName) => beginsAt({ reading, listening, writing, speaking });
    expect(skills('C1', 'B2', 'B2', 'A2')).toBe('B1');
    expect(skills('B2', 'B1', 'B1', 'B1')).toBe('B1');
    expect(skills('A1', 'A1', 'A1', 'A1')).toBe('A1');
    expect(skills('C1', 'C1', 'C1', 'A1')).toBe('B2');
    expect(skills('C1', 'C1', 'A2', 'A2')).toBe('A2');
  });

  it('gives the first level not yet known, and forgives one slip', () => {
    expect(levelFrom([0, 0, 0, 0, 0])).toBe('A1');
    expect(levelFrom([1, 1, 0.5, 0, 0])).toBe('B1');
    expect(levelFrom([1, 0.5, 1, 0, 0])).toBe('B2');
    expect(levelFrom([1, 1, 1, 1, 0])).toBe('C1');
    expect(levelFrom([1, 1, 1, 1, 1])).toBe('C1');
  });

  it('brings sentences and free speech together, and lets free speech lead', () => {
    expect(together('B1', null)).toBe('B1');
    expect(together('A2', 'B2')).toBe('B1');
    expect(together('B1', 'B2')).toBe('B2');
    expect(together('B2', 'B1')).toBe('B1');
  });

  it('measures how much of a sentence was kept', () => {
    expect(kept('Hoy hace mucho calor.', 'hoy hace mucho calor')).toBe(1);
    expect(kept('Mañana está aquí', 'manana esta aqui')).toBe(1);
    expect(kept('Hoy hace mucho calor.', 'hoy mucho')).toBe(0.5);
    expect(kept('un mercado grande', 'un mercardo grande')).toBeCloseTo(2 / 3);
    expect(kept('un mercado grande', 'un mercardo grande', true)).toBe(1);
    // Cyrillic keeps its letters apart: й is not и, and ї is not і. Russian ё may be written е.
    expect(kept('мой дом', 'мои дом')).toBe(0.5);
    expect(kept('їжак їсть', 'іжак їсть')).toBe(0.5);
    expect(kept('ещё раз', 'еще раз')).toBe(1);
    // Arabic vowel marks are left out of account.
    expect(kept('كتب الولد', 'كَتَبَ الولدُ')).toBe(1);
    // Chinese is counted character by character, and its marks are left out.
    expect(kept('今天天气很好。', '今天天气很好')).toBe(1);
    expect(kept('今天天气很好。', '今天，天汽很好')).toBeCloseTo(5 / 6);
    expect(kept('Hoy hace mucho calor.', '')).toBe(0);
  });

  it('is not fooled by someone who marks every word', () => {
    expect(wordScores(test, wordList(test))).toEqual([0, 0, 0, 0, 0]);
    expect(wordScores(test, test.words.A1)).toEqual([1, 0, 0, 0, 0]);
  });

  it.each(['es', 'de'])('leads every learner through the %s test to an end in few steps', (code) => {
    const p = packs.find((x) => x.manifest.code === code)!.placement!;
    for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'all'] as const) {
      const { steps, evidence } = takeAs(p, level);
      // Each part begins near the learner's level, so nobody climbs all five.
      expect(steps.length, level).toBeLessThanOrEqual(22);
      const along = steps.map(testProgress);
      expect(along).toEqual([...along].sort((a, b) => a - b));
      const expected = level === 'all' ? 'C1' : level;
      expect(levelFrom(readingScores(p, evidence)), level).toBe(expected);
      expect(levelFrom(listeningScores(p, evidence)), level).toBe(expected);
      expect(levelFrom(repeatScores(p, evidence)), level).toBe(expected);
    }
    expect(new Set(takeAs(p, 'B2').steps.map((s) => s.kind)).size).toBe(8);
    // Someone who knows nothing is not asked for a message or a conversation.
    expect(takeAs(p, 'A1').steps.map((s) => s.kind)).not.toContain('message');
    expect(takeAs(p, 'A1').steps.map((s) => s.kind)).not.toContain('talk');
  });

  it('goes down when a part begins too high, and counts what was skipped as known', () => {
    // The words of B2 are marked, but nothing can be read above A1.
    let evidence = withAnswer(test, emptyEvidence(), { kind: 'words', words: [...test.words.A1, ...test.words.A2, ...test.words.B1, ...test.words.B2] });
    const asked: string[] = [];
    for (let step = nextStep(test, evidence); step.kind === 'passage'; step = nextStep(test, evidence)) {
      asked.push(step.level);
      const right = step.level === 'A1';
      evidence = withAnswer(test, evidence, { kind: 'passage', level: step.level, chosen: test.passages[step.level].questions.map((q) => (right ? q.answer : (q.answer + 1) % 4)) });
    }
    expect(asked).toEqual(['B2', 'B1', 'A2', 'A1']);
    expect(ladder({ B1: 1, B2: 0.5 })).toEqual([1, 1, 1, 0.5, 0]);
  });

  it('ignores an answer to a step that has passed', () => {
    const once = withAnswer(test, emptyEvidence(), { kind: 'words', words: [] });
    expect(withAnswer(test, once, { kind: 'words', words: ['perro'] })).toBe(once);
    expect(withAnswer(test, once, { kind: 'passage', level: 'B1', chosen: [0, 0] })).toBe(once);
  });

  it('reports a test that is not complete', () => {
    const broken = structuredClone(spanish);
    broken.placement!.passages.B1.questions[0]!.options.pop();
    broken.placement!.dictation.C1 = '';
    broken.placement!.repeats.C1 = ['Por más que le explicamos lo que había ocurrido, se negó a reconocer la culpa.'];
    broken.placement!.conversation.persona = 'Nobody';
    const problems = validatePack(broken).join('\n');
    expect(problems).toContain('four different answers');
    expect(problems).toContain('C1 needs a sentence for dictation');
    expect(problems).toContain('too long to repeat');
    expect(problems).toContain('not among the voices');
  });
});

const azure = { provider: 'azure', key: 'k', region: 'eastus' };
const KEYS: Record<Service, KeyChoice> = { languageModel: { provider: 'anthropic', key: 'k' }, textToSpeech: azure, speechToText: azure, pronunciation: azure };

function setUp(keys: Partial<Record<Service, KeyChoice>> = KEYS) {
  const state = { failJudge: false, heard: 'Hoy hace mucho calor.', message: 'B1', conversation: 'B1', graded: 0, judged: [] as string[], systems: [] as string[] };
  const feedback = { reading: 'R.', listening: 'L.', writing: 'W.', speaking: 'S.' };
  const fetcher = (async (address: unknown, init: RequestInit = {}) => {
    const url = String(address);
    const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
    if (url.includes('anthropic')) {
      const body = JSON.parse(String(init.body));
      const wanted = body.output_config.format.schema.properties;
      state.systems.push(body.system);
      const says = (value: unknown) => json({ content: [{ type: 'text', text: JSON.stringify(value) }], stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 10 } });
      if ('feedback' in wanted) {
        if (state.failJudge) return json({}, 400);
        state.judged.push(body.messages[0].content);
        return says({ ...('message' in wanted ? { message: state.message } : {}), ...('conversation' in wanted ? { conversation: state.conversation } : {}), feedback });
      }
      if ('answers' in wanted) {
        state.graded += 1;
        const asked = JSON.parse(body.messages[0].content) as { number: number; answer: string }[];
        const long = 'rubric' in wanted.answers.items.properties;
        return says({
          answers: asked.map((a) => ({
            number: a.number,
            errors: long
              ? [{ kind: 'grammar', wrong: 'Yo recuerdo el mar', correction: 'Recuerdo que el mar era', explanation: 'A rule.' }]
              : [{ kind: 'grammar', wrong: 'x', correction: 'y', explanation: 'A rule.' }],
            corrected: long ? 'Quiero visitar tu ciudad. Recuerdo que el mar era muy bonito.' : 'Tengo dos hermanas.',
            meaningClear: true,
            ...(long ? { rubric: { task: 3, grammar: 2, vocabulary: 2 } } : {}),
          })),
        });
      }
      if ('errors' in wanted) {
        return says({
          errors: [{ turn: 1, kind: 'grammar', wrong: 'hace', correction: 'Hoy hizo mucho calor.', explanation: 'A rule.', rule: '', gap: 'Hoy ___ mucho calor.', answer: 'hizo', english: 'It was hot today.' }],
          used: [],
        });
      }
      return says({ say: '¿Qué hiciste ayer?', goodbye: false });
    }
    if (url.includes('.tts.')) return new Response('sound');
    if ((init.headers as Record<string, string>)['Pronunciation-Assessment']) {
      return json({ RecognitionStatus: 'Success', NBest: [{ PronScore: 80, Words: [{ Word: 'calor', AccuracyScore: 30, ErrorType: 'Mispronunciation', Phonemes: [] }] }] });
    }
    return json({ RecognitionStatus: 'Success', NBest: [{ Display: state.heard }] });
  }) as Fetch;
  const store = new Store(':memory:');
  const { id } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'es', variant: 'mx' }] });
  const services = new Services(store, { key: async (_i, s) => keys[s] ?? null }, fetcher, () => NOW);
  const folder = mkdtempSync(join(tmpdir(), 'jeronimo-placement-'));
  const engine = new Engine(store, () => packs);
  const talk = new Conversations(store, () => packs, services, new Speech(join(folder, 'audio'), services), new Recordings(join(folder, 'recordings')), engine);
  const placements = new Placements(store, () => packs, services, talk);
  /** Answers every step as a learner of the given level, up to the conversation or the end. */
  const take = (level: LevelName | 'all', change: (a: PlacementAnswer) => PlacementAnswer = (a) => a): PlacementView => {
    let view = placements.open(id, 'es', NOW);
    while (view.step.kind !== 'result' && view.step.kind !== 'talk') view = placements.answer(id, view.id, change(answerAs(test, view.step, level)));
    return view;
  };
  return { store, id, engine, talk, placements, state, folder, take };
}
const speech = (seconds: number) => toWav(Buffer.alloc(32000 * seconds));

describe('taking the test', () => {
  it('needs all four keys', async () => {
    const { pronunciation: _left, ...three } = KEYS;
    expect(await setUp(three).placements.start(1, 'es')).toEqual({ ready: false, unfinished: false });
    expect(await setUp().placements.start(1, 'es')).toEqual({ ready: true, unfinished: false });
  });

  it('is taken up where it was left', async () => {
    const s = setUp();
    const first = s.placements.open(s.id, 'es', NOW);
    s.placements.answer(s.id, first.id, { kind: 'words', words: test.words.A1 });
    expect(await s.placements.start(s.id, 'es')).toMatchObject({ unfinished: true });
    const again = s.placements.open(s.id, 'es', new Date('2027-06-16T12:00:00Z'));
    expect(again).toMatchObject({ id: first.id, step: { kind: 'passage', level: 'A1' } });
  });

  it('places a beginner at A1 with no message and no conversation', async () => {
    const s = setUp();
    const view = s.take('A1');
    expect(view.step.kind).toBe('result');
    const done = await s.placements.finish(s.id, view.id, NOW);
    expect(done.result).toMatchObject({ begins: 'A1', levels: { reading: 'A1', listening: 'A1', writing: 'A1', speaking: 'A1' } });
    expect(s.engine.study(s.id, 'es', NOW)).toMatchObject({ placed: true, level: 'A1', next: 'vowels-and-stress', due: 0 });
    // Nothing was written, so only the last reading of the results was paid for.
    expect(s.state.graded).toBe(0);
    expect(s.state.systems).toHaveLength(1);
  });

  it('hears a sentence repeated, and keeps what was said', async () => {
    const s = setUp();
    let view = s.placements.open(s.id, 'es', NOW);
    while (view.step.kind !== 'repeat') view = s.placements.answer(s.id, view.id, answerAs(test, view.step, 'A1'));
    expect(await s.placements.repeat(s.id, view.id, 'A1', 0, speech(0.1))).toHaveProperty('problem');
    expect(await s.placements.repeat(s.id, view.id, 'A1', 0, speech(2))).toMatchObject({ ok: { step: { kind: 'repeat', level: 'A1', index: 1 } } });
    const evidence = JSON.parse(s.store.placement(s.id, view.id).evidence) as PlacementEvidence;
    expect(evidence.repeats.A1).toEqual([{ heard: 'Hoy hace mucho calor.', pronunciation: 80, weak: ['calor'] }]);
    s.state.heard = '';
    expect(await s.placements.repeat(s.id, view.id, 'A1', 1, speech(2))).toHaveProperty('problem');
  });

  it('holds a short conversation, places the learner, and returns the errors as reviews', async () => {
    const s = setUp();
    const view = s.take('B2', (a) => (a.kind === 'translation' && a.level === 'B1' ? { ...a, texts: ['Cuando era niño, vivimos cerca del mar.'] } : a));
    expect(view.step.kind).toBe('talk');
    const first = await s.talk.start(s.id, 'es', view.conversation, NOW);
    if ('problem' in first) throw new Error(first.problem);
    expect(s.state.systems.at(-1)).toContain('about B2');
    let turns = 0;
    while (s.talk.latest(s.id, 'es', view.conversation)!.state === 'open') {
      expect(await s.talk.say(s.id, first.ok.conversation, speech(2), NOW)).toHaveProperty('ok');
      turns += 1;
    }
    expect(turns).toBe(TEST_TURNS + 1);
    s.placements.answer(s.id, view.id, { kind: 'talk' });

    s.state.failJudge = true;
    const failed = await s.placements.finish(s.id, view.id, NOW);
    expect(failed.result).toBeNull();
    expect(failed.problem).toContain('Your answers are kept');
    expect(s.engine.study(s.id, 'es', NOW).placed).toBe(false);

    s.state.failJudge = false;
    const graded = s.state.graded;
    const [done, twice] = await Promise.all([s.placements.finish(s.id, view.id, NOW), s.placements.finish(s.id, view.id, NOW)]);
    expect(twice).toEqual(done);
    // Writing graded before the failure is not paid for again, and two requests at once make one result.
    expect(s.state.graded).toBe(graded);
    expect(s.state.judged).toHaveLength(1);
    expect(done.result).toEqual({
      begins: 'B1',
      levels: { reading: 'B2', listening: 'B2', writing: 'B1', speaking: 'B1' },
      feedback: { reading: 'R.', listening: 'L.', writing: 'W.', speaking: 'S.' },
    });
    expect(s.store.personalItems(s.id, 'es').map((i) => [i.prompt, i.answer])).toEqual(
      expect.arrayContaining([
        ['When I was a child, we lived near the sea.', 'Tengo dos hermanas.'],
        ['Yo recuerdo el mar muy bonito.', 'Recuerdo que el mar era muy bonito.'],
        ['Hoy ___ mucho calor. (It was hot today.)', 'hizo'],
      ]),
    );
    // Nothing is asked of the learner on the day of the test. The reviews come the day after, and are explained.
    expect(s.engine.study(s.id, 'es', NOW)).toMatchObject({ level: 'B1', due: 0 });
    expect(s.engine.study(s.id, 'es', new Date(NOW.getTime() + 864e5))).toMatchObject({ due: 3, reviewMinutes: 1, reviewed: false });
    expect(scores(s.store, packs, s.id)[0]).toMatchObject({ placement: { at: NOW.toISOString(), levels: done.result!.levels } });

    // A test left in the middle and a finished one both survive an export.
    s.placements.open(s.id, 'es', new Date('2027-06-20T12:00:00Z'));
    const out = join(s.folder, 'export');
    exportProfile(s.store, s.id, out, NOW);
    const fresh = new Store(':memory:');
    const restored = restoreProfile(fresh, out);
    expect(fresh.place(restored.id, 'es')).toBe('level:B1');
    expect(fresh.placements(restored.id, 'es').map((t) => t.result !== null)).toEqual([true, false]);
    expect(fresh.latestConversation(restored.id, 'es', testConversation(NOW.toISOString()))).not.toBeNull();
  });

  it('forgets the tests of a language that is removed', () => {
    const s = setUp();
    s.placements.open(s.id, 'es', NOW);
    s.store.setEnrollments(s.id, []);
    expect(s.store.placements(s.id, 'es')).toEqual([]);
  });
});
