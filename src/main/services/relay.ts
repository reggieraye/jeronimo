import type { KeyChoice, Service } from '../../shared/types';
import type { Fetch } from './http';
import { ServiceError } from './types';

// A learner with no keys of their own is served through the relay, which holds
// the keys of the person who pays. The adapters do not know. Their requests are
// turned toward the relay here, and the key they would have sent stays behind.

export interface Relay {
  /** The address of the relay, with no slash at its end. */
  url: string;
  /** A name for this copy of the app, made at random. It says nothing about the learner. */
  installation: string;
}

/** The providers the relay has keys for. */
export const RELAYED: Record<Service, KeyChoice> = {
  languageModel: { provider: 'anthropic', key: 'relay' },
  textToSpeech: { provider: 'azure', key: 'relay', region: 'relay' },
  speechToText: { provider: 'azure', key: 'relay', region: 'relay' },
  pronunciation: { provider: 'azure', key: 'relay', region: 'relay' },
};

const UPSTREAMS: [RegExp, string][] = [
  [/^https:\/\/api\.anthropic\.com(\/.*)$/, 'anthropic'],
  [/^https:\/\/relay\.tts\.speech\.microsoft\.com(\/.*)$/, 'azure-tts'],
  [/^https:\/\/relay\.stt\.speech\.microsoft\.com(\/.*)$/, 'azure-stt'],
  [/^https:\/\/relay\.api\.cognitive\.microsoft\.com(\/.*)$/, 'azure-api'],
];

const SECRET = ['x-api-key', 'ocp-apim-subscription-key', 'xi-api-key', 'authorization'];

const REFUSALS: Record<string, string> = {
  ended: 'The free period is over. To go on, enter keys of your own in Settings.',
  limit: 'This month’s free allowance is used up. To go on now, enter keys of your own in Settings.',
  budget: 'The free allowance for all learners is used up. To go on, enter keys of your own in Settings.',
};

export function relayFetch({ url, installation }: Relay, fetcher: Fetch): Fetch {
  return async (address, init = {}) => {
    const found = UPSTREAMS.flatMap(([pattern, name]) => {
      const path = pattern.exec(String(address))?.[1];
      return path ? [{ name, path }] : [];
    })[0];
    if (!found) throw new ServiceError('failed', 'That service cannot be used without a key of your own.');
    const headers = new Headers(init.headers);
    for (const name of SECRET) headers.delete(name);
    headers.set('x-jeronimo-upstream', found.name);
    headers.set('x-jeronimo-path', found.path);
    headers.set('x-jeronimo-installation', installation);
    const response = await fetcher(`${url}/api/p`, { ...init, headers });
    if (response.status === 402 || response.status === 503) {
      const { reason } = (await response.json().catch(() => ({}))) as { reason?: string };
      throw new ServiceError(reason === 'ended' ? 'noKey' : 'limit', REFUSALS[reason ?? ''] ?? 'The free service is not available now. To go on, enter keys of your own in Settings.');
    }
    return response;
  };
}
