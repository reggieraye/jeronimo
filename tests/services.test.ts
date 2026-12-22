import { describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Assessor } from '../src/main/assess';
import { speakerFor, speakers, Speech } from '../src/main/audio';
import type { GradingSet } from '../src/main/checks';
import { Engine } from '../src/main/engine';
import { readAnswers, settle, type Reading } from '../src/main/grading';
import { loadPacks } from '../src/main/packs';
import { withOneGermanSection } from './fixture';
import { ADAPTERS, Services } from '../src/main/services';
import { Claude } from '../src/main/services/anthropic';
import { AzurePronunciation, AzureSpeech } from '../src/main/services/azure';
import { ElevenLabsListening, ElevenLabsSpeech } from '../src/main/services/elevenlabs';
import { Gemini } from '../src/main/services/gemini';
import { LingolixPronunciation } from '../src/main/services/lingolix';
import { request, type Fetch } from '../src/main/services/http';
import { ServiceError } from '../src/main/services/types';
import { toWav, wavSeconds } from '../src/main/services/wav';
import { Store } from '../src/main/store';
import { answerPlaces } from '../src/shared/places';
import { PROVIDERS } from '../src/shared/providers';
import { SERVICES, type ErrorKind, type KeyChoice, type Service } from '../src/shared/types';

vi.spyOn(console, 'error').mockImplementation(() => {});

const root = join(__dirname, '..', 'packs');
const packs = withOneGermanSection(loadPacks(root));
const german = packs.find((p) => p.manifest.code === 'de')!;
const section = german.sections[0]!;
const places = answerPlaces(section);
const NOW = new Date('2027-06-15T12:00:00Z');

interface Call {
  url: string;
  init: RequestInit;
}
/** Stands in for the network. Each call is answered by `reply` and remembered. */
function network(reply: (call: Call, count: number) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetcher = (async (url: unknown, init: RequestInit = {}) => {
    const call = { url: String(url), init };
    calls.push(call);
    return reply(call, calls.length);
  }) as Fetch;
  return { calls, fetcher, body: (i = 0) => JSON.parse(String(calls[i]!.init.body)) as Record<string, any> };
}
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });

const claudeSays = (value: unknown, usage = { input_tokens: 1000, output_tokens: 500 }) =>
  json({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(value) }], stop_reason: 'end_turn', usage });

const found = (kinds: ErrorKind[], meaningClear = true): Reading => ({
  corrected: 'Put right.',
  meaningClear,
  errors: kinds.map((kind) => ({ kind, wrong: 'x', correction: 'y', explanation: 'A rule.' })),
  rubric: null,
});

function setUp(fetcher: Fetch, keys: Partial<Record<Service, KeyChoice>> = { languageModel: { provider: 'anthropic', key: 'k' } }) {
  const store = new Store(':memory:');
  const { id } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'de', variant: 'de' }] });
  const services = new Services(store, { key: async (_id, service) => keys[service] ?? null }, fetcher, () => NOW);
  const engine = new Engine(store, () => packs);
  engine.beginAtLevel(id, 'de', 'A1');
  return { store, id, services, engine, keys, assessor: new Assessor(store, () => packs, services, engine) };
}

describe('providers', () => {
  it('offers as available exactly the providers that have an adapter', () => {
    for (const service of SERVICES) {
      const available = PROVIDERS[service].filter((p) => p.available).map((p) => p.id);
      expect(available.sort(), service).toEqual(Object.keys(ADAPTERS[service]).sort());
      expect(PROVIDERS[service][0]!.available, service).toBe(true);
    }
  });

  it('asks Claude for JSON, reads past its thinking, and counts the cost', async () => {
    const net = network(() => claudeSays({ ok: true }));
    const { value, use } = await new Claude('secret', net.fetcher).ask({ system: 's', user: 'u', schema: { type: 'object' } });
    expect(value).toEqual({ ok: true });
    expect(use.reduce((sum, u) => sum + u.cost, 0)).toBeCloseTo(0.004 + 0.01);
    expect(net.body().output_config.format).toEqual({ type: 'json_schema', schema: { type: 'object' } });
    expect((net.calls[0]!.init.headers as Record<string, string>)['x-api-key']).toBe('secret');
  });

  it('keeps the cost of a Claude answer that was cut short', async () => {
    const net = network(() => json({ content: [], stop_reason: 'max_tokens', usage: { input_tokens: 10, output_tokens: 16000 } }));
    const failure = await new Claude('k', net.fetcher).ask({ system: '', user: '', schema: {} }).catch((e: ServiceError) => e);
    expect(failure).toBeInstanceOf(ServiceError);
    expect((failure as ServiceError).use[1]!.units).toBe(16000);
  });

  it('asks Gemini for JSON and bills its thinking as output', async () => {
    const net = network(() =>
      json({
        candidates: [{ content: { parts: [{ text: 'hm', thought: true }, { text: '{"ok":1}' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 30 },
      }),
    );
    const { value, use } = await new Gemini('k', net.fetcher, () => NOW).ask({ system: 's', user: 'u', schema: {} });
    expect(value).toEqual({ ok: 1 });
    expect(use[1]).toMatchObject({ units: 50 });
    expect(use[1]!.cost).toBeCloseTo((50 * 7.5) / 1e6);
  });

  it('adds an ElevenLabs library voice to the account the first time it speaks', async () => {
    const net = network((call, n) => (n === 1 ? json({ detail: {} }, 404) : call.url.includes('/voices/add/') ? json({ voice_id: 'v' }) : new Response('sound')));
    const { value, use } = await new ElevenLabsSpeech('k', net.fetcher).speak({ text: 'Hola', voice: 'o/v', locale: 'es-MX', format: 'mp3' });
    expect(value.toString()).toBe('sound');
    expect(net.calls.map((c) => new URL(c.url).pathname)).toEqual(['/v1/text-to-speech/v', '/v1/voices/add/o/v', '/v1/text-to-speech/v']);
    expect(use).toEqual([{ units: 4, unit: 'characters', cost: 0.00016 }]);
  });

  it('sends ElevenLabs a recording and reads the transcript', async () => {
    const net = network(() => json({ text: ' Guten Tag. ' }));
    const audio = toWav(Buffer.alloc(32000 * 3));
    const { value, use } = await new ElevenLabsListening('k', net.fetcher).transcribe({ audio, locale: 'de-DE' });
    expect(value).toBe('Guten Tag.');
    expect((net.calls[0]!.init.body as FormData).get('language_code')).toBe('de');
    expect(use[0]!.units).toBe(3);
  });

  it('escapes text for Azure and refuses a region that is not one', async () => {
    const net = network(() => new Response('sound'));
    await new AzureSpeech('k', 'eastus', net.fetcher).speak({ text: 'a < b & c', voice: 'es-MX-DaliaNeural', locale: 'es-MX', format: 'mp3' });
    expect(String(net.calls[0]!.init.body)).toContain('a &lt; b &amp; c');
    expect(net.calls[0]!.url).toBe('https://eastus.tts.speech.microsoft.com/cognitiveservices/v1');
    expect(() => new AzureSpeech('k', 'evil.example/', net.fetcher)).toThrow(ServiceError);
    expect(() => new AzureSpeech('k', '', net.fetcher)).toThrow(/region/);
  });

  it('reads pronunciation scores sound by sound', async () => {
    const net = network(() =>
      json({
        RecognitionStatus: 'Success',
        NBest: [
          {
            PronScore: 81, AccuracyScore: 80, FluencyScore: 90, CompletenessScore: 100,
            Words: [{ Word: 'über', AccuracyScore: 60, ErrorType: 'Mispronunciation', Phonemes: [{ Phoneme: 'yː', AccuracyScore: 30 }] }],
          },
        ],
      }),
    );
    const { value } = await new AzurePronunciation('k', 'eastus', net.fetcher).score({ audio: toWav(Buffer.alloc(32000)), reference: 'über', locale: 'de-DE' });
    expect(value.words).toEqual([{ word: 'über', score: 60, error: 'mispronunciation', sounds: [{ sound: 'yː', score: 30 }] }]);
    const header = (net.calls[0]!.init.headers as Record<string, string>)['Pronunciation-Assessment']!;
    expect(JSON.parse(Buffer.from(header, 'base64').toString('utf8')).ReferenceText).toBe('über');
  });

  it('reads Lingolix scores by syllable, and gives none for silence', async () => {
    const syllable = { expected_ipa: 'yː', detected_ipa: 'uː', accuracy: 0.3, is_missing: false, is_extra: false, is_scored: true };
    const reply = {
      overall: 0.62, accuracy: 0.6, fluency: null, completeness: 1, assessable: true, reason: null,
      words: [{ text: 'über', accuracy: 0.3, is_scored: true, is_error: true, syllables: [syllable] }],
    };
    const net = network((_c, n) => json(n === 1 ? reply : { ...reply, assessable: false, reason: 'no_speech' }));
    const lingolix = new LingolixPronunciation('k', net.fetcher);
    const asked = { audio: toWav(Buffer.alloc(32000)), reference: 'über', locale: 'de-DE' };
    const { value } = await lingolix.score(asked);
    expect(value).toMatchObject({ overall: 62, fluency: null });
    expect(value.words).toEqual([{ word: 'über', score: 30, error: 'mispronunciation', sounds: [{ sound: 'yː', heard: 'uː', score: 30 }] }]);
    const form = net.calls[0]!.init.body as FormData;
    expect([form.get('language_code'), form.get('sentence')]).toEqual(['de', 'über']);
    await expect(lingolix.score(asked)).rejects.toThrow(/No speech/);
  });

  it('measures a wav by its length', () => {
    expect(wavSeconds(toWav(Buffer.alloc(16000)))).toBe(0.5);
  });

  it('tries a busy server again, and says plainly what went wrong', async () => {
    const pause = async () => {};
    const busy = network((_c, n) => (n < 3 ? json({}, 529) : json({ fine: true })));
    expect((await request(busy.fetcher, 'Claude', 'https://x.test', {}, pause)).ok).toBe(true);
    const kind = (fetcher: Fetch) => request(fetcher, 'Claude', 'https://x.test', {}, pause).then(() => 'none', (e: ServiceError) => e.kind);
    expect(await kind(network(() => json({}, 401)).fetcher)).toBe('badKey');
    expect(await kind(network(() => json({}, 400)).fetcher)).toBe('failed');
    expect(await kind(network(() => { throw new TypeError('fetch failed'); }).fetcher)).toBe('offline');
  });
});

describe('the spend meter', () => {
  it('counts each call and stops at the monthly limit', async () => {
    const net = network(() => claudeSays({}, { input_tokens: 0, output_tokens: 50_000 }));
    const { store, id, services } = setUp(net.fetcher);
    store.updatePreferences(id, { monthlyLimit: 1.5 });
    const ask = () => services.call(id, 'languageModel', (m) => m.ask({ system: '', user: '', schema: {} }));
    await ask();
    expect(services.spent(id)).toBeCloseTo(1);
    await ask();
    await expect(ask()).rejects.toMatchObject({ kind: 'limit' });
    expect(net.calls).toHaveLength(2);
  });

  it('starts again each month and keeps learners apart', () => {
    const { store, id, services } = setUp(network(() => json({})).fetcher);
    const spend = { service: 'languageModel', provider: 'anthropic', units: 1, unit: 'x', cost: 3 };
    store.logSpending(id, { ...spend, spent_at: '2027-05-20T12:00:00.000Z' });
    store.logSpending(id, { ...spend, spent_at: '2027-06-10T12:00:00.000Z' });
    const other = store.createProfile({ name: 'Other', enrollments: [] });
    expect(services.spent(id)).toBe(3);
    expect(services.spent(other.id)).toBe(0);
  });

  it('tells a refused key from one that could not be checked', async () => {
    const answer = (status: number) => setUp(network(() => json({ detail: 'no' }, status)).fetcher).services;
    const choice = { provider: 'lingolix', key: ' secret ' };
    expect(await answer(422).tryKey('pronunciation', choice)).toEqual({ refused: false });
    const refused = await answer(401).tryKey('pronunciation', choice);
    expect(refused.refused).toBe(true);
    expect(refused.problem).not.toContain('secret');
    const offline = setUp(network(() => { throw new TypeError('fetch failed'); }).fetcher).services;
    expect(await offline.tryKey('pronunciation', choice)).toMatchObject({ refused: false, problem: expect.stringContaining('could not be reached') });
    expect((await answer(200).tryKey('pronunciation', { provider: 'azure', key: 'k' })).refused).toBe(true);
  });

  it('names the permission an ElevenLabs key lacks', async () => {
    const lacking = { detail: { status: 'missing_permissions', message: 'The API key you used is missing the permission voices_read to execute this operation.' } };
    const { services } = setUp(network(() => json(lacking, 401)).fetcher);
    const trial = await services.tryKey('textToSpeech', { provider: 'elevenlabs', key: 'k' });
    expect(trial).toMatchObject({ refused: true, problem: expect.stringContaining('voices_read') });
    expect((await services.tryKey('speechToText', { provider: 'elevenlabs', key: 'k' })).refused).toBe(false);
  });
});

describe('cached audio', () => {
  const azure = { textToSpeech: { provider: 'azure', key: 'k', region: 'eastus' } };

  it('pays for a recording once, and plays it afterward with no key', async () => {
    const net = network(() => new Response('sound'));
    const { id, services, keys } = setUp(net.fetcher, { ...azure });
    const folder = join(mkdtempSync(join(tmpdir(), 'jeronimo-audio-')), 'audio');
    const speech = new Speech(folder, services);
    const voice = german.voices[0]!;
    const [a, b] = await Promise.all([speech.speak(id, voice, 'Guten Tag.'), speech.speak(id, voice, 'Guten Tag.')]);
    expect(a).toBe(b);
    delete keys.textToSpeech;
    expect(await speech.speak(id, voice, 'Guten Tag.')).toBe(a);
    expect(net.calls).toHaveLength(1);
    expect(readdirSync(folder)).toEqual([a]);
    expect(speech.file(a)!.toString()).toBe('sound');
    await expect(speech.speak(id, voice, 'Etwas Neues.')).rejects.toMatchObject({ kind: 'noKey' });
  });

  it('gives out no file but its own', () => {
    const speech = new Speech(root, setUp(network(() => json({})).fetcher).services);
    expect(speech.file('../package.json')).toBeNull();
    expect(speech.file('de/pack.json')).toBeNull();
  });

  it('uses the speakers of the variant the learner chose', () => {
    expect(new Set(speakers(german, 'at').map((v) => v.accent))).toEqual(new Set(['Austria']));
    expect(new Set(speakers(german, null).map((v) => v.accent))).toEqual(new Set(['Germany']));
    expect(speakers(german, 'de').length).toBeGreaterThanOrEqual(4);
  });

  it('has a woman read a line that says its speaker is a woman, and a man one that says he is a man', () => {
    for (let turn = 0; turn < 8; turn += 1) {
      expect(speakerFor(german, null, 'Guten Tag, ich heiße Anna.', turn)?.gender).toBe('female');
      expect(speakerFor(german, 'at', 'Ich heiße Paul und wohne in Wien.', turn)?.gender).toBe('male');
    }
    expect(new Set([0, 1, 2, 3].map((turn) => speakerFor(german, null, 'Ich komme aus München.', turn)?.gender))).toEqual(new Set(['female', 'male']));
    expect(speakerFor(german, null, 'Ich bin in Berlin.', 1)?.name).toBe(speakers(german, null)[1]?.name);
  });
});

describe('grading', () => {
  it('applies strictness after the errors are found', () => {
    const accent = found(['accent']);
    expect(settle(accent, 'lenient')).toMatchObject({ grade: 1, errors: [], corrected: null });
    expect(settle(accent, 'standard')).toMatchObject({ grade: 1, corrected: 'Put right.' });
    expect(settle(accent, 'standard').errors).toHaveLength(1);
    expect(settle(accent, 'strict').grade).toBe(0.5);
  });

  it('gives half for one error that leaves the meaning clear, and nothing for more', () => {
    expect(settle(found(['grammar']), 'standard').grade).toBe(0.5);
    expect(settle(found(['grammar', 'word choice']), 'standard').grade).toBe(0);
    expect(settle(found(['grammar'], false), 'standard').grade).toBe(0);
    expect(settle(found(['meaning']), 'standard').grade).toBe(0);
  });

  it('refuses a reply that leaves out an answer', async () => {
    const net = network(() => claudeSays({ answers: [{ number: 1, errors: [], corrected: 'a', meaningClear: true }] }));
    const open = { instruction: 'i', prompt: 'p', answer: 'a', samples: [], long: false };
    await expect(readAnswers(new Claude('k', net.fetcher), 'German', 'A1', [open, open])).rejects.toBeInstanceOf(ServiceError);
  });

  it.each(['es', 'de'])('has fifty answers graded by hand for %s, right and wrong', (code) => {
    const set = JSON.parse(readFileSync(join(root, code, 'grading.json'), 'utf8')) as GradingSet;
    expect(set.answers).toHaveLength(50);
    const right = set.answers.filter((a) => a.right).length;
    expect(right).toBeGreaterThan(15);
    expect(right).toBeLessThan(35);
    expect(new Set(set.answers.map((a) => `${a.prompt}|${a.answer}`)).size).toBe(50);
    for (const a of set.answers) if (!a.right) expect(a.note, a.answer).toBeTruthy();
  });
});

describe('answers in a section', () => {
  const test = places.filter((p) => p.test);
  const rightAnswers = () => Object.fromEntries(test.map((p) => [p.place, p.long ? 'Das ist ein Zimmer.' : p.answers[0]!]));
  const composition = (rubric: object) => ({ answers: [{ number: 1, errors: [], corrected: 'x', meaningClear: true, rubric }] });
  const submit = (s: ReturnType<typeof setUp>, given: Record<string, string>) => s.assessor.submit(s.id, 'de', section.id, given, NOW);

  it('checks listed answers and dictation with no service at all', async () => {
    const net = network(() => json({}, 500));
    const s = setUp(net.fetcher, {});
    const dictation = places.filter((p) => p.place.startsWith('listening'));
    const noun = places.find((p) => p.fixed && p.prompt === 'lamp')!;
    const result = await submit(s, { [noun.place]: 'der Lampe, die Lampen', [dictation[0]!.place]: 'Das Haus ist klein.' });
    expect(result.attempts.map((a) => a.grade)).toEqual([0, 1]);
    expect(result.attempts[0]!.corrected).toBe('die Lampe, die Lampen');
    expect(result.problem).toBeUndefined();
    expect(net.calls).toHaveLength(0);
  });

  it('keeps open answers until a key is entered, then grades them', async () => {
    const net = network(() => claudeSays(composition({ task: 4, grammar: 4, vocabulary: 4 })));
    const s = setUp(net.fetcher, {});
    s.engine.saveProgress(s.id, 'de', section.id, { part: 7, page: 2 }, false, NOW);
    const waiting = await submit(s, rightAnswers());
    expect(waiting.test).toEqual({ score: null, passed: null });
    expect(waiting.problem).toContain('language model key');

    s.keys.languageModel = { provider: 'anthropic', key: 'k' };
    const graded = await s.assessor.gradeWaiting(s.id, 'de', section.id, NOW);
    expect(graded.test).toEqual({ score: 1, passed: true });
    expect(s.store.sectionProgress(s.id, 'de')[0]!.test_score).toBe(1);
    // Only the composition needed the model.
    expect(net.calls).toHaveLength(1);
  });

  it('sends nothing twice when asked to grade twice at once', async () => {
    const net = network(() => claudeSays(composition({ task: 4, grammar: 3, vocabulary: 2 })));
    const s = setUp(net.fetcher);
    await Promise.all([submit(s, rightAnswers()), s.assessor.gradeWaiting(s.id, 'de', section.id, NOW)]);
    expect(net.calls).toHaveLength(1);
  });

  it('fails a test below the passing threshold and returns its items to the reviews', async () => {
    const net = network(() => claudeSays(composition({ task: 4, grammar: 4, vocabulary: 4 })));
    const s = setUp(net.fetcher);
    s.engine.saveProgress(s.id, 'de', section.id, { part: 7, page: 0 }, false, NOW);
    const earlier = new Date(NOW.getTime() - 864e5);
    s.engine.answer(s.id, 'de', 'de.noun.tür', 'production', 'die Tür, die Türen', 5000, true, earlier);
    s.engine.answer(s.id, 'de', 'de.noun.bild', 'production', 'das Bild, die Bilder', 5000, true, earlier);
    const before = s.store.itemStates(s.id, 'de');

    const door = test.find((p) => p.prompt === 'The door is open.')!;
    const walls = test.find((p) => p.prompt.startsWith('Die Wände'))!;
    const mirror = test.find((p) => p.prompt === 'The mirror is not small.')!;
    const clock = test.find((p) => p.prompt.startsWith('Die Uhr'))!;
    const result = await submit(s, { ...rightAnswers(), [door.place]: '', [walls.place]: '', [mirror.place]: '', [clock.place]: '' });
    expect(result.test!.score).toBeCloseTo(17 / 21);
    expect(result.test!.passed).toBe(false);

    const state = (rows: typeof before, item: string) => rows.find((r) => r.item_id === item && r.skill === 'production')!;
    const after = s.store.itemStates(s.id, 'de');
    expect(state(after, 'de.noun.tür').stability).toBeLessThan(state(before, 'de.noun.tür').stability);
    expect(state(after, 'de.noun.bild')).toEqual(state(before, 'de.noun.bild'));
  });

  it('moves the learner on when the test is passed, but not for a test passed long ago', async () => {
    const net = network(() => claudeSays(composition({ task: 4, grammar: 4, vocabulary: 4 })));
    const s = setUp(net.fetcher);
    await submit(s, rightAnswers());
    expect(s.store.place(s.id, 'de')).toBe(`after:${section.id}`);
    // The learner goes back to study the section again, and checks one exercise in it.
    s.engine.beginAtSection(s.id, 'de', section.id, NOW);
    const noun = places.find((p) => p.fixed && p.prompt === 'lamp')!;
    await submit(s, { [noun.place]: noun.answers[0]! });
    expect(s.store.place(s.id, 'de')).toBe(`section:${section.id}`);
  });

  it('leaves the place alone when the section is elsewhere in the course', async () => {
    const net = network(() => claudeSays(composition({ task: 4, grammar: 4, vocabulary: 4 })));
    const s = setUp(net.fetcher);
    s.engine.beginAtLevel(s.id, 'de', 'B2');
    expect((await submit(s, rightAnswers())).test!.passed).toBe(true);
    expect(s.store.place(s.id, 'de')).toBe('level:B2');
  });

  it('leaves a disputed answer out of the score and keeps the dispute', async () => {
    const wrong = { number: 1, errors: [{ kind: 'grammar', wrong: 'Der', correction: 'Die', explanation: 'Tür is feminine.' }], corrected: 'Die Tür ist offen.', meaningClear: true };
    const net = network((_c, n) => claudeSays(n === 1 ? { answers: [wrong] } : composition({ task: 4, grammar: 4, vocabulary: 4 })));
    const s = setUp(net.fetcher);
    const door = test.find((p) => p.prompt === 'The door is open.')!;
    const result = await submit(s, { ...rightAnswers(), [door.place]: 'Der Tür ist offen.' });
    expect(result.test!.score).toBeCloseTo(20.5 / 21);
    const attempt = result.attempts.find((a) => a.place === door.place)!;
    expect(attempt.errors[0]!.kind).toBe('grammar');
    const disputed = s.assessor.dispute(s.id, 'de', section.id, attempt.id);
    expect(disputed.test).toEqual({ score: 1, passed: true });
    expect(disputed.attempts.find((a) => a.id === attempt.id)).toMatchObject({ grade: 0.5, disputed: true });
  });

  it('keeps every answer when the service fails', async () => {
    const s = setUp(network(() => json({}, 401)).fetcher);
    const result = await submit(s, rightAnswers());
    expect(result.problem).toMatch(/did not accept the key.*kept/);
    expect(result.attempts).toHaveLength(test.length);
  });
});

describe('a speaker with no voice chosen at the learner’s provider', () => {
  const nina = german.voices.find((v) => v.name === 'Nina')!;
  const FREE = new Date('2027-01-10T12:00:00Z');
  const offer = (voice_id: string, locale: string | null, gender = 'female') => ({ voice_id, public_owner_id: 'o', name: voice_id, gender, accent: 'german', locale, preview_url: null });

  /** A learner with an ElevenLabs key of their own, and the relay beside it. */
  function speechWith(offers: unknown[], now: Date) {
    const net = network((call) => (call.url.includes('/shared-voices') ? json({ voices: offers }) : new Response(new Uint8Array([1, 2, 3]))));
    const store = new Store(':memory:');
    const { id } = store.createProfile({ name: 'Learner', enrollments: [] });
    const keys = { key: async (_id: number, s: Service) => (s === 'textToSpeech' ? { provider: 'elevenlabs', key: 'k' } : null) };
    const services = new Services(store, keys, net.fetcher, () => now, { url: 'https://relay.example', installation: 'i' });
    return { net, id, store, speech: new Speech(mkdtempSync(join(tmpdir(), 'jeronimo-')), services) };
  }
  const last = (s: ReturnType<typeof speechWith>) => s.net.calls.at(-1)!;

  it('speaks with the provider’s voice of the speaker’s own accent', async () => {
    const s = speechWith([offer('german', 'de-DE'), offer('swiss', 'de-CH')], FREE);
    await s.speech.say(s.id, 'elevenlabs', nina, 'Grüezi');
    expect(last(s).url).toContain('api.elevenlabs.io/v1/text-to-speech/swiss');
  });

  it('keeps the voice chosen by ear, through the relay, where the provider offers only another accent', async () => {
    const s = speechWith([offer('german', 'de-DE'), offer('other', null)], FREE);
    expect(nina.locale).toBe('de-CH');
    await s.speech.say(s.id, 'elevenlabs', nina, 'Grüezi');
    expect(last(s).url).toBe('https://relay.example/api/p');
    expect(new Headers(last(s).init.headers).get('x-jeronimo-upstream')).toBe('azure-tts');
    expect(String(last(s).init.body)).toContain(nina.ids.azure);
    expect(s.store.spentByRelay(s.id)).toBeGreaterThan(0);
    // The provider is asked for its voices once, however many words are said.
    await s.speech.say(s.id, 'elevenlabs', nina, 'Merci');
    expect(s.net.calls.filter((c) => c.url.includes('/shared-voices'))).toHaveLength(1);
  });

  it('falls back on the provider’s first voice once the relay no longer answers', async () => {
    const s = speechWith([offer('german', 'de-DE')], NOW);
    await s.speech.say(s.id, 'elevenlabs', nina, 'Grüezi');
    expect(last(s).url).toContain('api.elevenlabs.io/v1/text-to-speech/german');
  });
});
