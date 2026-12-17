import { describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { partnerVoice, Speech } from '../src/main/audio';
import { Conversations, ENOUGH_TURNS } from '../src/main/conversation';
import { Engine } from '../src/main/engine';
import { backupProfile, exportProfile, restoreProfile } from '../src/main/export';
import { loadPacks } from '../src/main/packs';
import { Recordings } from '../src/main/recordings';
import { Services } from '../src/main/services';
import type { Fetch } from '../src/main/services/http';
import { toWav } from '../src/main/services/wav';
import { Store } from '../src/main/store';
import type { KeyChoice, Service } from '../src/shared/types';

vi.spyOn(console, 'error').mockImplementation(() => {});

const packs = loadPacks(join(__dirname, '..', 'packs'));
const spanish = packs.find((p) => p.manifest.code === 'es')!;
const SECTION = spanish.sections.find((s) => s.id === 'object-pronouns')!.id;
const NOW = new Date('2027-06-15T12:00:00Z');
const azure = { provider: 'azure', key: 'k', region: 'eastus' };
const KEYS: Record<Service, KeyChoice> = { languageModel: { provider: 'anthropic', key: 'k' }, textToSpeech: azure, speechToText: azure, pronunciation: azure };
const speech = (seconds: number) => toWav(Buffer.alloc(32000 * seconds));

const ERROR = {
  turn: 1,
  kind: 'grammar',
  wrong: 'Lo presté',
  correction: 'Le presté mi coche a Juan.',
  explanation: 'The indirect object is *le*.',
  rule: 'Direct and indirect objects',
  gap: '___ presté mi coche a Juan.',
  answer: 'Le',
  english: 'I lent my car to Juan.',
};

function setUp(options: { keys?: Partial<typeof KEYS>; errors?: object[]; heard?: string; used?: string[] } = {}) {
  const asked: Record<string, any>[] = [];
  const state = { failModel: false, scored: 0, goodbye: false };
  const fetcher = (async (address: unknown, init: RequestInit = {}) => {
    const url = String(address);
    const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
    if (url.includes('anthropic')) {
      if (state.failModel) return json({}, 400);
      const body = JSON.parse(String(init.body));
      asked.push(body);
      const correcting = 'errors' in body.output_config.format.schema.properties;
      const value = correcting ? { errors: options.errors ?? [ERROR], used: options.used ?? ['es.chunk.pedirselo'] } : { say: '¿Y qué pasó?', goodbye: state.goodbye };
      return json({ content: [{ type: 'text', text: JSON.stringify(value) }], stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 10 } });
    }
    if (url.includes('.tts.')) return new Response('sound');
    const heard = options.heard ?? 'Lo presté mi coche a Juan.';
    if ((init.headers as Record<string, string>)['Pronunciation-Assessment']) {
      state.scored += 1;
      const Words = [
        { Word: 'coche', AccuracyScore: 95, ErrorType: 'None', Phonemes: [] },
        { Word: 'Juan', AccuracyScore: 20, ErrorType: 'Mispronunciation', Phonemes: [{ Phoneme: 'x', AccuracyScore: 5 }] },
      ];
      return json({ RecognitionStatus: 'Success', NBest: [{ PronScore: 71.6, Words }] });
    }
    return json({ RecognitionStatus: 'Success', NBest: [{ Display: heard }] });
  }) as Fetch;
  const store = new Store(':memory:');
  const { id } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'es', variant: 'mx' }] });
  const keys: Partial<Record<Service, KeyChoice>> = options.keys ?? KEYS;
  const services = new Services(store, { key: async (_i, s) => keys[s] ?? null }, fetcher, () => NOW);
  const folder = mkdtempSync(join(tmpdir(), 'jeronimo-talk-'));
  const recordings = new Recordings(join(folder, 'recordings'));
  const engine = new Engine(store, () => packs);
  engine.beginAtSection(id, 'es', SECTION, NOW);
  const talk = new Conversations(store, () => packs, services, new Speech(join(folder, 'audio'), services), recordings, engine);
  const begin = async () => {
    const first = await talk.start(id, 'es', SECTION, NOW);
    if ('problem' in first) throw new Error(first.problem);
    return first.ok.conversation;
  };
  return { store, id, talk, engine, recordings, asked, state, folder, begin };
}

describe('a conversation', () => {
  it('needs all four keys before it begins', async () => {
    const { pronunciation: _left, ...three } = KEYS;
    const s = setUp({ keys: three });
    expect(await s.talk.start(s.id, 'es', SECTION, NOW)).toMatchObject({ problem: expect.stringContaining('four services') });
    expect(s.talk.latest(s.id, 'es', SECTION)).toBeNull();
  });

  it('lets the partner speak first, then answers what was heard, and keeps every turn', async () => {
    const s = setUp();
    const c = await s.begin();
    const reply = await s.talk.say(s.id, c, speech(2), NOW);
    expect(reply).toMatchObject({ ok: { heard: 'Lo presté mi coche a Juan.', text: '¿Y qué pasó?' } });
    const latest = s.talk.latest(s.id, 'es', SECTION)!;
    expect(latest.state).toBe('open');
    expect(latest.turns.map((t) => t.speaker)).toEqual(['partner', 'learner', 'partner']);
    for (const t of latest.turns) expect(s.recordings.file(t.url!.split('/').pop()!)).not.toBeNull();
    expect(latest.cost).toBeGreaterThan(0);
    // The partner is never told to correct, and reads the conversation in order.
    expect(s.asked[1]!.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(s.asked[0]!.system).toContain('Never correct');
  });

  it('takes a slip of the finger for what it is', async () => {
    const s = setUp();
    const c = await s.begin();
    expect(await s.talk.say(s.id, c, speech(0.1), NOW)).toHaveProperty('problem');
    expect(s.talk.latest(s.id, 'es', SECTION)!.turns).toHaveLength(1);
  });

  it('goes on after a reply that failed, with nothing lost', async () => {
    const s = setUp();
    const c = await s.begin();
    s.state.failModel = true;
    expect(await s.talk.say(s.id, c, speech(2), NOW)).toHaveProperty('problem');
    s.state.failModel = false;
    expect(await s.talk.say(s.id, c, speech(2), NOW)).toHaveProperty('ok');
    expect(s.asked.at(-1)!.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('winds down after enough has been said, and ends with the partner’s goodbye', async () => {
    const s = setUp();
    const c = await s.begin();
    const direction = () => /\[.*\]/s.exec(s.asked.at(-1)!.messages.at(-1).content)?.[0] ?? '';
    for (let i = 1; i < ENOUGH_TURNS; i += 1) await s.talk.say(s.id, c, speech(1), NOW);
    expect(direction()).toBe('');
    await s.talk.say(s.id, c, speech(1), NOW);
    expect(direction()).toContain('wind down');
    await s.talk.say(s.id, c, speech(1), NOW);
    expect(s.talk.latest(s.id, 'es', SECTION)!.state).toBe('open');
    await s.talk.say(s.id, c, speech(1), NOW);
    expect(direction()).toContain('Say goodbye now');
    expect(s.talk.latest(s.id, 'es', SECTION)!.state).toBe('waiting');
    await expect(s.talk.say(s.id, c, speech(1), NOW)).rejects.toThrow('ended');
    expect((await s.talk.end(s.id, c, NOW)).state).toBe('ready');
  });

  it('goes by the time spoken as well as by turns, and by a goodbye said early', async () => {
    const long = setUp();
    const c = await long.begin();
    for (let i = 0; i < 5; i += 1) await long.talk.say(long.id, c, speech(55), NOW);
    expect(long.asked.at(-1)!.messages.at(-1).content).toContain('wind down');

    const early = setUp();
    early.state.goodbye = true;
    const d = await early.begin();
    expect(early.talk.latest(early.id, 'es', SECTION)!.state).toBe('open');
    await early.talk.say(early.id, d, speech(1), NOW);
    expect(early.talk.latest(early.id, 'es', SECTION)!.state).toBe('waiting');
  });

  it('speaks with the accent the learner chose', () => {
    expect(partnerVoice(spanish, 'mx', 'Lucía')!.name).toBe('Lucía');
    expect(partnerVoice(spanish, 'es', 'Lucía')).toMatchObject({ accent: 'Spain', gender: 'female' });
  });
});

describe('the feedback', () => {
  it('marks errors where they were made, with pronunciation among them', async () => {
    const s = setUp();
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    const done = await s.talk.end(s.id, c, NOW);
    expect(done.state).toBe('ready');
    const turn = done.turns[1]!;
    expect(turn.pronunciation).toBe(72);
    expect(turn.errors.map((e) => e.kind).sort()).toEqual(['grammar', 'pronunciation']);
    expect(turn.errors.find((e) => e.kind === 'grammar')!.rule).toBe('Direct and indirect objects');
    expect(done.used).toEqual(['se lo pedí']);
    expect(done.unused).not.toContain('se lo pedí');
    expect(done.reviews).toEqual(['Le presté mi coche a Juan.']);
  });

  it('adds nothing to the reviews from a section away from the learner’s place', async () => {
    const s = setUp();
    s.engine.beginAtLevel(s.id, 'es', 'A1');
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    const done = await s.talk.end(s.id, c, NOW);
    expect(done.turns[1]!.errors).not.toHaveLength(0);
    expect(done.reviews).toEqual([]);
    expect(s.store.itemStates(s.id, 'es')).toEqual([]);
  });

  it('turns an error into a review that can be answered, and that comes back when missed', async () => {
    const s = setUp();
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    await s.talk.end(s.id, c, NOW);
    const { cards } = s.engine.reviewSession(s.id, 'es', NOW);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ instruction: 'Completa la oración.', prompt: '___ presté mi coche a Juan. (I lent my car to Juan.)' });
    expect(s.engine.answer(s.id, 'es', cards[0]!.itemId, 'production', 'Lo', 3000, true, NOW)).toEqual({ correct: false, expected: 'Le' });
    const later = new Date(NOW.getTime() + 3 * 864e5);
    expect(s.engine.reviewSession(s.id, 'es', later).cards).toHaveLength(1);
    // The same error made again does not make the same card twice.
    const again = await s.begin();
    await s.talk.say(s.id, again, speech(2), NOW);
    await s.talk.end(s.id, again, NOW);
    expect(s.store.personalItems(s.id, 'es')).toHaveLength(1);
  });

  it('counts unprompted use as spontaneous production, which no card asks for', async () => {
    const s = setUp({ errors: [] });
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    await s.talk.end(s.id, c, NOW);
    const states = s.store.itemStates(s.id, 'es');
    expect(states).toHaveLength(1);
    expect(states[0]).toMatchObject({ item_id: 'es.chunk.pedirselo', skill: 'spontaneous', reps: 1 });
    expect(s.engine.reviewSession(s.id, 'es', new Date(NOW.getTime() + 400 * 864e5)).cards).toEqual([]);
  });

  it('drops errors that point nowhere, and asks for the sentence when a gap is unusable', async () => {
    const s = setUp({ errors: [{ ...ERROR, turn: 0 }, { ...ERROR, turn: 9 }, { ...ERROR, gap: 'no gap here' }] });
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    await s.talk.end(s.id, c, NOW);
    expect(s.store.personalItems(s.id, 'es')).toMatchObject([{ instruction: 'Write the sentence correctly.', answer: ERROR.correction }]);
  });

  it('is made once, waits when a service fails, and does not pay twice for the scores', async () => {
    const s = setUp();
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    s.state.failModel = true;
    const waiting = await s.talk.end(s.id, c, NOW);
    expect(waiting).toMatchObject({ state: 'waiting', problem: expect.stringContaining('kept') });
    s.state.failModel = false;
    const [a, b] = await Promise.all([s.talk.end(s.id, c, NOW), s.talk.end(s.id, c, NOW)]);
    expect([a.state, b.state]).toEqual(['ready', 'ready']);
    expect(s.state.scored).toBe(1);
    expect(s.store.errors(c)).toHaveLength(2);
  });

  it('keeps one learner’s conversation from another', async () => {
    const s = setUp();
    const c = await s.begin();
    const other = s.store.createProfile({ name: 'Other', enrollments: [{ code: 'es', variant: 'mx' }] });
    await expect(s.talk.say(other.id, c, speech(2), NOW)).rejects.toThrow();
    expect(s.talk.latest(other.id, 'es', SECTION)).toBeNull();
  });
});

describe('recordings', () => {
  it('travel with an export and with a backup, and come back with either', async () => {
    const s = setUp();
    const c = await s.begin();
    await s.talk.say(s.id, c, speech(2), NOW);
    await s.talk.end(s.id, c, NOW);
    const out = join(s.folder, 'export');
    exportProfile(s.store, s.id, out, NOW, s.recordings.folder);
    s.store.updatePreferences(s.id, { backupFolder: join(s.folder, 'cloud') });
    const snapshot = backupProfile(s.store, s.id, NOW, s.recordings.folder)!;
    for (const source of [out, snapshot]) {
      const fresh = new Store(':memory:');
      const place = mkdtempSync(join(tmpdir(), 'jeronimo-fresh-'));
      const restored = restoreProfile(fresh, source, place);
      expect(readdirSync(place).sort()).toEqual(s.store.recordings(s.id).sort());
      expect(fresh.personalItems(restored.id, 'es')).toEqual(s.store.personalItems(s.id, 'es'));
      const engine = new Engine(fresh, () => packs);
      expect(engine.reviewSession(restored.id, 'es', NOW).cards).toEqual(s.engine.reviewSession(s.id, 'es', NOW).cards);
    }
  });

  it('are deleted with the language they belong to, and no other file is ever opened', async () => {
    const s = setUp();
    await s.begin();
    expect(readdirSync(s.recordings.folder)).toHaveLength(1);
    s.store.setEnrollments(s.id, []);
    s.recordings.sweep(s.store.recordings());
    expect(readdirSync(s.recordings.folder)).toEqual([]);
    expect(s.recordings.file('../../package.json')).toBeNull();
    expect(existsSync(s.recordings.folder)).toBe(true);
  });
});
