import { ServiceError } from './types';

export type Fetch = typeof fetch;

const RETRIES = 2;
const TIMEOUT_MS = 120_000;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * One request to a provider. A busy or failing server is tried again twice. Any
 * other failure becomes a ServiceError in plain words. What the provider said
 * goes to the console, never the key.
 */
export async function request(
  fetcher: Fetch,
  provider: string,
  url: string,
  init: RequestInit,
  pause: (ms: number) => Promise<unknown> = wait,
): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetcher(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      if (error instanceof ServiceError) throw error;
      // A request that timed out may already have been charged for, so it is not sent again.
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new ServiceError('failed', `${provider} took too long to answer.`);
      }
      throw new ServiceError('offline', `${provider} could not be reached. Check your internet connection.`);
    }
    if (response.ok) return response;

    const busy = response.status === 429 || response.status >= 500;
    if (busy && attempt < RETRIES) {
      const asked = Number(response.headers.get('retry-after'));
      await pause(Number.isFinite(asked) && asked > 0 ? Math.min(asked, 20) * 1000 : 1000 * 2 ** attempt);
      continue;
    }

    const said = (await response.text().catch(() => '')).slice(0, 500);
    console.error(`${provider} answered ${response.status}: ${said}`);
    const permission = /missing the permission (\w+)/.exec(said)?.[1];
    if (permission || /missing_permissions|insufficient_permissions/.test(said)) {
      const name = permission ? ` (${permission})` : '';
      throw new ServiceError('badKey', `${provider} recognizes the key, but the key lacks a permission Jeronimo needs${name}. Turn it on at ${provider}, or make a key with full access.`);
    }
    if (response.status === 401) throw new ServiceError('badKey', `${provider} did not accept the key. Check it in Settings.`);
    if (response.status === 402) throw new ServiceError('failed', `${provider} reports that your allowance is used up or a payment is due.`);
    if (response.status === 403) throw new ServiceError('badKey', `${provider} does not allow this key or plan to do that.`);
    if (busy) throw new ServiceError('failed', `${provider} is busy. Try again in a few minutes.`);
    throw new ServiceError('failed', `${provider} could not handle the request (error ${response.status}).`);
  }
}
