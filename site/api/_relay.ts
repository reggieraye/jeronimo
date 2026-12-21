// The relay. It holds the keys of the person who pays, so that they are never
// inside the app. It passes a request on to one of a few addresses, counts
// what it cost, and refuses once a limit is reached or the free period is over.
// It keeps nothing that a learner writes or says, and writes none of it to a log.

/** The free period ends at this moment. The app carries the same date. */
export const ENDS = '2027-02-01T05:00:00Z';

export interface Settings {
  anthropicKey: string;
  azureKey: string;
  azureRegion: string;
  /** Dollars one installation may use in a calendar month. */
  installLimit: number;
  /** Dollars the whole free period may cost. */
  budget: number;
}

/** Sums that outlive one request. */
export interface Ledger {
  get(names: string[]): Promise<number[]>;
  add(amounts: Record<string, number>): Promise<void>;
}

interface Route {
  host: (s: Settings) => string;
  /** The requests allowed, as "METHOD /path". Nothing else is passed on. */
  allowed: string[];
  key: (s: Settings) => Record<string, string>;
}

const azure = (kind: string, allowed: string[]): Route => ({
  host: (s) => `https://${s.azureRegion}.${kind}.microsoft.com`,
  allowed,
  key: (s) => ({ 'ocp-apim-subscription-key': s.azureKey }),
});

const ROUTES: Record<string, Route> = {
  anthropic: { host: () => 'https://api.anthropic.com', allowed: ['POST /v1/messages', 'GET /v1/models'], key: (s) => ({ 'x-api-key': s.anthropicKey }) },
  'azure-tts': azure('tts.speech', ['POST /cognitiveservices/v1', 'GET /cognitiveservices/voices/list']),
  'azure-stt': azure('stt.speech', ['POST /speech/recognition/conversation/cognitiveservices/v1']),
  'azure-api': azure('api.cognitive', ['POST /sts/v1.0/issueToken']),
};

/** Headers of the app's request that the provider needs. Everything else stays behind. */
const PASSED = ['content-type', 'accept', 'anthropic-version', 'pronunciation-assessment', 'x-microsoft-outputformat', 'user-agent'];

// List prices in US dollars, as in the app's own meter.
const CLAUDE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };
const AZURE = { per1000Characters: 0.015, perHour: 1, pronunciationPerHour: 1.3 };
/** The models the app uses. The key is not lent for any other. */
const MODELS = ['claude-opus-5-5'];
const LARGEST_BODY = 4_000_000;

const refuse = (status: number, reason: string, more: object = {}) => Response.json({ reason, ...more }, { status });

/** What one answered request cost. */
function costOf(route: string, request: Request, sent: Uint8Array, status: number, reply: Uint8Array): number {
  if (status >= 400) return 0;
  if (route === 'anthropic') {
    try {
      const { usage } = JSON.parse(new TextDecoder().decode(reply)) as { usage?: Record<string, number | null> };
      if (!usage) return 0;
      const n = (name: string) => usage[name] ?? 0;
      return (n('input_tokens') * CLAUDE.input + n('output_tokens') * CLAUDE.output + n('cache_read_input_tokens') * CLAUDE.cacheRead + n('cache_creation_input_tokens') * CLAUDE.cacheWrite) / 1_000_000;
    } catch {
      return 0;
    }
  }
  if (route === 'azure-tts') return (sent.length * AZURE.per1000Characters) / 1000;
  if (route === 'azure-stt') {
    // Sound arrives as 16 kHz, 16-bit, mono: 32,000 bytes to the second.
    const hours = sent.length / 32_000 / 3600;
    return hours * (request.headers.has('pronunciation-assessment') ? AZURE.pronunciationPerHour : AZURE.perHour);
  }
  return 0;
}

export async function relay(request: Request, settings: Settings, ledger: Ledger, send: typeof fetch = fetch, now: Date = new Date()): Promise<Response> {
  const name = request.headers.get('x-jeronimo-upstream') ?? '';
  const path = request.headers.get('x-jeronimo-path') ?? '';
  const installation = request.headers.get('x-jeronimo-installation') ?? '';
  const route = ROUTES[name];
  if (!route || !/^[0-9a-f-]{36}$/.test(installation)) return refuse(400, 'malformed');
  const [bare] = path.split('?');
  if (!path.startsWith('/') || path.includes('..') || !route.allowed.includes(`${request.method} ${bare}`)) return refuse(403, 'not allowed');

  if (now >= new Date(ENDS)) return refuse(402, 'ended');
  const month = now.toISOString().slice(0, 7);
  const mine = `spent:${month}:${installation}`;
  const [total = 0, used = 0] = await ledger.get(['spent:total', mine]);
  if (total >= settings.budget) return refuse(402, 'budget');
  if (used >= settings.installLimit) return refuse(402, 'limit');

  const sent = request.method === 'GET' ? new Uint8Array() : new Uint8Array(await request.arrayBuffer());
  if (sent.length > LARGEST_BODY) return refuse(413, 'too large');
  if (name === 'anthropic' && request.method === 'POST') {
    try {
      const asked = JSON.parse(new TextDecoder().decode(sent)) as { model?: string; max_tokens?: number; stream?: boolean };
      if (!MODELS.includes(asked.model ?? '') || (asked.max_tokens ?? 0) > 16_000 || asked.stream) return refuse(403, 'not allowed');
    } catch {
      return refuse(400, 'malformed');
    }
  }

  const headers: Record<string, string> = { ...route.key(settings) };
  for (const header of PASSED) {
    const value = request.headers.get(header);
    if (value) headers[header] = value;
  }
  let answer: Response;
  try {
    answer = await send(route.host(settings) + path, { method: request.method, headers, ...(request.method === 'GET' ? {} : { body: sent }) });
  } catch {
    return refuse(502, 'unreachable');
  }
  const reply = new Uint8Array(await answer.arrayBuffer());
  const cost = costOf(name, request, sent, answer.status, reply);
  if (cost > 0) await ledger.add({ 'spent:total': cost, [mine]: cost });

  const back = new Headers();
  for (const header of ['content-type', 'retry-after']) {
    const value = answer.headers.get(header);
    if (value) back.set(header, value);
  }
  return new Response(reply, { status: answer.status, headers: back });
}

/** What the person who pays can look up: the total so far, and how many installations have used the relay this month. */
export async function status(settings: Settings, ledger: Ledger, now: Date = new Date()): Promise<Response> {
  const [total = 0] = await ledger.get(['spent:total']);
  return Response.json({ ends: ENDS, ended: now >= new Date(ENDS), spent: Math.round(total * 100) / 100, budget: settings.budget, installLimit: settings.installLimit });
}

// ---------- Where it runs ----------

/** Upstash Redis, over its plain web interface, so that the relay takes no dependency. */
export function redisLedger(url: string, token: string, send: typeof fetch = fetch): Ledger {
  const run = async (commands: (string | number)[][]): Promise<{ result: string | null }[]> => {
    const response = await send(`${url}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(commands) });
    if (!response.ok) throw new Error(`The ledger answered ${response.status}`);
    return (await response.json()) as { result: string | null }[];
  };
  return {
    get: async (names) => (await run(names.map((n) => ['GET', n]))).map((r) => Number(r.result ?? 0)),
    add: async (amounts) => void (await run(Object.entries(amounts).map(([n, amount]) => ['INCRBYFLOAT', n, amount]))),
  };
}

/** Reads the settings the host was given. Returns null while any is missing, and the relay then answers nothing. */
export function fromEnvironment(env: Record<string, string | undefined>): { settings: Settings; ledger: Ledger } | null {
  const url = env['KV_REST_API_URL'] ?? env['UPSTASH_REDIS_REST_URL'];
  const token = env['KV_REST_API_TOKEN'] ?? env['UPSTASH_REDIS_REST_TOKEN'];
  const { ANTHROPIC_KEY: anthropicKey, AZURE_SPEECH_KEY: azureKey, AZURE_SPEECH_REGION: azureRegion } = env;
  if (!url || !token || !anthropicKey || !azureKey || !azureRegion || !/^[a-z0-9]+$/.test(azureRegion)) return null;
  return {
    settings: { anthropicKey, azureKey, azureRegion, installLimit: Number(env['INSTALL_LIMIT'] ?? 15), budget: Number(env['TOTAL_BUDGET'] ?? 300) },
    ledger: redisLedger(url, token),
  };
}
