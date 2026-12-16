import { providerName } from '../../shared/providers';
import type { KeyChoice, KeyTrial, Service } from '../../shared/types';
import { tidyKey, type KeyVault } from '../keys';
import type { Store } from '../store';
import { Claude } from './anthropic';
import { AzureListening, AzurePronunciation, AzureSpeech } from './azure';
import { ElevenLabsListening, ElevenLabsSpeech } from './elevenlabs';
import { Gemini } from './gemini';
import { LingolixPronunciation } from './lingolix';
import type { Fetch } from './http';
import { ServiceError, type Answer, type LanguageModel, type PronunciationScoring, type SpeechToText, type TextToSpeech, type Use } from './types';

interface Kinds {
  languageModel: LanguageModel;
  textToSpeech: TextToSpeech;
  speechToText: SpeechToText;
  pronunciation: PronunciationScoring;
}

type Maker<K extends Service> = (key: KeyChoice, fetcher: Fetch, now: () => Date) => Kinds[K];

/** Every adapter written so far. shared/providers.ts marks the same ones as available, and a test holds the two together. */
export const ADAPTERS: { [K in Service]: Record<string, Maker<K>> } = {
  languageModel: {
    anthropic: (k, f) => new Claude(k.key, f),
    google: (k, f, now) => new Gemini(k.key, f, now),
  },
  textToSpeech: {
    elevenlabs: (k, f) => new ElevenLabsSpeech(k.key, f),
    azure: (k, f) => new AzureSpeech(k.key, k.region ?? '', f),
  },
  speechToText: {
    elevenlabs: (k, f) => new ElevenLabsListening(k.key, f),
    azure: (k, f) => new AzureListening(k.key, k.region ?? '', f),
  },
  pronunciation: {
    lingolix: (k, f) => new LingolixPronunciation(k.key, f),
    azure: (k, f) => new AzurePronunciation(k.key, k.region ?? '', f),
  },
};

const SERVICE_WORDS: Record<Service, string> = {
  languageModel: 'language model',
  textToSpeech: 'text to speech',
  speechToText: 'speech to text',
  pronunciation: 'pronunciation scoring',
};

/** The first moment of the calendar month, by the learner's own clock. */
export function monthStart(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/**
 * Hands out the learner's chosen services, and stands between them and the
 * provider. No paid call is made once the month's spending has reached the
 * learner's limit, and every call made is written to the spend log.
 */
export class Services {
  constructor(
    private store: Store,
    private vault: Pick<KeyVault, 'key'>,
    private fetcher: Fetch,
    private now: () => Date = () => new Date(),
  ) {}

  /** The provider chosen for a service, or null where no key is stored. */
  async provider(profileId: number, service: Service): Promise<string | null> {
    return (await this.vault.key(profileId, service))?.provider ?? null;
  }

  private async open<K extends Service>(profileId: number, service: K): Promise<Kinds[K]> {
    const choice = await this.vault.key(profileId, service);
    if (!choice) throw new ServiceError('noKey', `A ${SERVICE_WORDS[service]} key has not been entered in Settings.`);
    const make = ADAPTERS[service][choice.provider];
    if (!make) {
      throw new ServiceError('noKey', `${providerName(service, choice.provider)} cannot be used yet. Choose another provider in Settings.`);
    }
    return make(choice, this.fetcher, this.now);
  }

  /** Dollars spent this calendar month. */
  spent(profileId: number): number {
    return this.store.spentSince(profileId, monthStart(this.now()).toISOString());
  }

  private record(profileId: number, service: Service, provider: string, use: Use[]): void {
    for (const entry of use) this.store.logSpending(profileId, { service, provider, spent_at: this.now().toISOString(), ...entry });
  }

  /** Makes one paid call, within the limit and on the meter. */
  async call<K extends Service, T>(profileId: number, service: K, make: (service: Kinds[K]) => Promise<Answer<T>>): Promise<T> {
    const opened = await this.open(profileId, service);
    if (this.spent(profileId) >= this.store.profile(profileId).monthlyLimit) {
      throw new ServiceError('limit', 'Your monthly spending limit has been reached. You can raise it in Settings.');
    }
    const provider = (await this.provider(profileId, service))!;
    try {
      const { value, use } = await make(opened);
      this.record(profileId, service, provider, use);
      return value;
    } catch (error) {
      // A call that failed may still have been charged for.
      if (error instanceof ServiceError) this.record(profileId, service, provider, error.use);
      throw error;
    }
  }

  /** The voices a provider offers for a locale. Free, so it is neither limited nor metered. */
  async offers(profileId: number, locale: string) {
    return (await this.open(profileId, 'textToSpeech')).offers(locale);
  }

  async model(profileId: number, service: Service): Promise<string> {
    return (await this.open(profileId, service)).model;
  }

  /** Asks a provider whether it accepts a key, before the key is stored. */
  async tryKey(service: Service, choice: KeyChoice): Promise<KeyTrial> {
    try {
      const make = ADAPTERS[service][choice.provider];
      if (!make) throw new ServiceError('badKey', `${providerName(service, choice.provider)} cannot be used yet.`);
      await make(tidyKey(choice), this.fetcher, this.now).check();
      return { refused: false };
    } catch (error) {
      if (!(error instanceof ServiceError)) return { refused: false, problem: 'The key could not be checked.' };
      // The learner is looking at the key already, so there is no need to send them to it.
      return { refused: error.kind === 'badKey', problem: error.message.replace(' Check it in Settings.', '') };
    }
  }
}
