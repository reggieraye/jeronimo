import { describe, expect, it, vi } from 'vitest';
import { ENDS, fromEnvironment, relay, status, type Ledger, type Settings } from '../site/api/_relay';
import { Services } from '../src/main/services';
import type { Fetch } from '../src/main/services/http';
import { relayFetch } from '../src/main/services/relay';
import { ServiceError } from '../src/main/services/types';
import { Store } from '../src/main/store';
import { SPONSORSHIP_ENDS } from '../src/shared/sponsorship';

vi.spyOn(console, 'error').mockImplementation(() => {});

const settings: Settings = { anthropicKey: 'sk-real', azureKey: 'az-real', azureRegion: 'eastus', installLimit: 1, budget: 5 };
const ID = '0b0e7a52-6c0e-4f0e-9d4f-2f1f6d1c9a11';
const NOW = new Date('2027-01-10T12:00:00Z');

function ledger(start: Record<string, number> = {}): Ledger & { sums: Record<string, number> } {
  const sums = { ...start };
  return { sums, get: async (names) => names.map((n) => sums[n] ?? 0), add: async (amounts) => void Object.entries(amounts).forEach(([n, a]) => (sums[n] = (sums[n] ?? 0) + a)) };
}

/** The provider, as the relay sees it. */
function upstream() {
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  const send = (async (url: unknown, init: RequestInit = {}) => {
    calls.push({ url: String(url), headers: init.headers as Record<string, string>, body: typeof init.body === 'string' ? init.body : init.body ? new TextDecoder().decode(init.body as Uint8Array) : '' });
    if (String(url).includes('anthropic')) {
      return Response.json({ content: [{ type: 'text', text: '{"ok":true}' }], stop_reason: 'end_turn', usage: { input_tokens: 100_000, output_tokens: 10_000 } });
    }
    return new Response('sound', { headers: { 'content-type': 'audio/mpeg' } });
  }) as typeof fetch;
  return { calls, send };
}

const ask = (upstreamName: string, path: string, init: RequestInit = {}, installation = ID) =>
  new Request('https://relay.example/api/p', { method: 'POST', ...init, headers: { 'x-jeronimo-upstream': upstreamName, 'x-jeronimo-path': path, 'x-jeronimo-installation': installation, ...(init.headers as object) } });
const message = (more: object = {}) => ({ body: JSON.stringify({ model: 'claude-opus-5-5', max_tokens: 16000, messages: [], ...more }), headers: { 'content-type': 'application/json', 'x-api-key': 'relay' } });

describe('the relay', () => {
  it('passes a request on with the real key, and counts what it cost', async () => {
    const [up, book] = [upstream(), ledger()];
    const answer = await relay(ask('anthropic', '/v1/messages', message()), settings, book, up.send, NOW);
    expect(answer.status).toBe(200);
    expect(up.calls[0]).toMatchObject({ url: 'https://api.anthropic.com/v1/messages', headers: { 'x-api-key': 'sk-real', 'content-type': 'application/json' } });
    // 100,000 tokens in at $4 a million, and 10,000 out at $20.
    expect(book.sums['spent:total']).toBeCloseTo(0.6);
    expect(book.sums[`spent:2027-01:${ID}`]).toBeCloseTo(0.6);
  });

  it('sends sound to the region it was given, and counts it by its length', async () => {
    const [up, book] = [upstream(), ledger()];
    const sound = new Uint8Array(32_000 * 36);
    await relay(ask('azure-stt', '/speech/recognition/conversation/cognitiveservices/v1?language=es-MX', { body: sound, headers: { 'Pronunciation-Assessment': 'abc' } }), settings, book, up.send, NOW);
    expect(up.calls[0]!.url).toBe('https://eastus.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=es-MX');
    expect(up.calls[0]!.headers).toMatchObject({ 'ocp-apim-subscription-key': 'az-real', 'pronunciation-assessment': 'abc' });
    expect(book.sums['spent:total']).toBeCloseTo(0.013);
  });

  it('lends the key for nothing but what the app does', async () => {
    const up = upstream();
    const refused = async (request: Request) => (await relay(request, settings, ledger(), up.send, NOW)).status;
    expect(await refused(ask('anthropic', '/v1/messages/batches', message()))).toBe(403);
    expect(await refused(ask('anthropic', '/v1/messages', message({ model: 'another-model' })))).toBe(403);
    expect(await refused(ask('anthropic', '/v1/messages', message({ stream: true })))).toBe(403);
    expect(await refused(ask('anthropic', '/v1/../v1/messages', message()))).toBe(403);
    expect(await refused(ask('elsewhere', '/v1/messages', message()))).toBe(400);
    expect(await refused(ask('anthropic', '/v1/messages', message(), 'not-an-id'))).toBe(400);
    expect(up.calls).toHaveLength(0);
  });

  it('refuses at each limit, and when the free period is over', async () => {
    const up = upstream();
    const reason = async (book: Ledger, now = NOW) => ((await (await relay(ask('anthropic', '/v1/messages', message()), settings, book, up.send, now)).json()) as { reason: string }).reason;
    expect(await reason(ledger({ [`spent:2027-01:${ID}`]: 1 }))).toBe('limit');
    expect(await reason(ledger({ 'spent:total': 5 }))).toBe('budget');
    expect(await reason(ledger(), new Date(ENDS))).toBe('ended');
    expect(up.calls).toHaveLength(0);
    // A new month gives each installation its allowance again.
    expect((await relay(ask('anthropic', '/v1/messages', message()), settings, ledger({ [`spent:2026-12:${ID}`]: 1 }), up.send, NOW)).status).toBe(200);
  });

  it('answers nothing until it has been set up, and reports its total', async () => {
    expect(fromEnvironment({ ANTHROPIC_KEY: 'k' })).toBeNull();
    expect(fromEnvironment({ ANTHROPIC_KEY: 'k', AZURE_SPEECH_KEY: 'k', AZURE_SPEECH_REGION: 'eastus', KV_REST_API_URL: 'https://x', KV_REST_API_TOKEN: 't' })?.settings).toMatchObject({ installLimit: 15, budget: 300 });
    expect(await (await status(settings, ledger({ 'spent:total': 1.234 }), NOW)).json()).toMatchObject({ spent: 1.23, ended: false });
    expect(new Date(ENDS)).toEqual(SPONSORSHIP_ENDS);
  });
});

describe('a learner without keys', () => {
  /** The app and the relay joined, with the provider behind them. */
  function setUp(now: Date, own = false) {
    const [up, book] = [upstream(), ledger()];
    const throughRelay = (async (url: unknown, init: RequestInit = {}) => {
      expect(String(url)).toBe('https://relay.example/api/p');
      return relay(new Request(String(url), init), settings, book, up.send, now);
    }) as Fetch;
    const store = new Store(':memory:');
    const { id } = store.createProfile({ name: 'Learner', enrollments: [] });
    const services = new Services(store, { key: async () => (own ? { provider: 'anthropic', key: 'mine' } : null) }, own ? up.send : throughRelay, () => now, { url: 'https://relay.example', installation: ID });
    const askModel = () => services.call(id, 'languageModel', (model) => model.ask({ system: 's', user: 'u', schema: {} }));
    return { up, book, store, id, services, askModel };
  }

  it('is served through the relay, which never sees a key from the app', async () => {
    const s = setUp(NOW);
    expect(await s.services.provider(s.id, 'languageModel')).toBe('anthropic');
    expect(await s.services.provider(s.id, 'pronunciation')).toBe('azure');
    expect(await s.askModel()).toEqual({ ok: true });
    expect(s.up.calls[0]!.headers['x-api-key']).toBe('sk-real');
    expect(s.store.spentByRelay(s.id)).toBeCloseTo(0.6);
  });

  it('uses their own key once they have one, and nothing passes through the relay', async () => {
    const s = setUp(NOW, true);
    await s.askModel();
    expect(s.up.calls[0]!.url).toBe('https://api.anthropic.com/v1/messages');
    expect(s.up.calls[0]!.headers['x-api-key']).toBe('mine');
    expect(s.store.spentByRelay(s.id)).toBe(0);
    expect(s.book.sums).toEqual({});
  });

  it('is told to enter keys when the allowance is used up, and has no service once the period is over', async () => {
    const s = setUp(NOW);
    await s.askModel();
    await s.askModel();
    const failure = await s.askModel().catch((e: ServiceError) => e);
    expect(failure).toMatchObject({ kind: 'limit', message: expect.stringContaining('keys of your own') });
    const after = setUp(new Date('2027-02-02T12:00:00Z'));
    expect(await after.services.provider(after.id, 'languageModel')).toBeNull();
    expect(await after.askModel().catch((e: ServiceError) => e.kind)).toBe('noKey');
  });

  it('turns only known addresses toward the relay', async () => {
    const through = relayFetch({ url: 'https://relay.example', installation: ID }, (async () => new Response('{}')) as Fetch);
    await expect(through('https://api.elevenlabs.io/v1/models')).rejects.toBeInstanceOf(ServiceError);
  });
});
