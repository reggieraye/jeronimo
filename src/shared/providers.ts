import type { Service } from './types';

/** A company whose service the learner can pay for and plug in with their own key. */
export interface Provider {
  id: string;
  name: string;
  /** Shown in parentheses after the name. */
  remark?: 'recommended' | 'free';
  /** The page where a key is bought or created. */
  url: string;
  /** True once the app can use this provider. The others are listed and cannot yet be chosen. */
  available?: boolean;
  /** True where a key belongs to one region, which must be entered with it. */
  needsRegion?: boolean;
}

/**
 * At most five providers for each service, best suited first. The first is the
 * default. "Free" means the provider has a free allowance large enough for one
 * learner's daily study.
 */
export const PROVIDERS: Record<Service, Provider[]> = {
  languageModel: [
    { id: 'anthropic', name: 'Claude', remark: 'recommended', url: 'https://console.anthropic.com/settings/keys', available: true },
    { id: 'google', name: 'Gemini', remark: 'free', url: 'https://aistudio.google.com/apikey', available: true },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
    { id: 'mistral', name: 'Mistral', url: 'https://console.mistral.ai/api-keys' },
  ],
  textToSpeech: [
    { id: 'elevenlabs', name: 'ElevenLabs', remark: 'recommended', url: 'https://elevenlabs.io/app/settings/api-keys', available: true },
    { id: 'azure', name: 'Azure Speech', remark: 'free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech', available: true, needsRegion: true },
    { id: 'google', name: 'Google Cloud', url: 'https://cloud.google.com/text-to-speech' },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
  ],
  speechToText: [
    { id: 'elevenlabs', name: 'ElevenLabs', remark: 'recommended', url: 'https://elevenlabs.io/app/settings/api-keys', available: true },
    { id: 'azure', name: 'Azure Speech', remark: 'free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech', available: true, needsRegion: true },
    { id: 'deepgram', name: 'Deepgram', url: 'https://console.deepgram.com' },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
    { id: 'google', name: 'Google Cloud', url: 'https://cloud.google.com/speech-to-text' },
  ],
  pronunciation: [
    { id: 'lingolix', name: 'Lingolix', remark: 'recommended', url: 'https://lingolix.com/en/api-portal/dashboard', available: true },
    { id: 'azure', name: 'Azure Speech', remark: 'free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech', available: true, needsRegion: true },
    { id: 'speechace', name: 'Speechace', url: 'https://www.speechace.com' },
    { id: 'speechsuper', name: 'SpeechSuper', url: 'https://www.speechsuper.com' },
  ],
};

/** The provider a service uses when the learner has not chosen one. */
export function defaultProvider(service: Service): Provider {
  const first = PROVIDERS[service][0];
  if (!first) throw new Error(`No provider is listed for ${service}`);
  return first;
}

export function providerName(service: Service, id: string): string {
  return PROVIDERS[service].find((p) => p.id === id)?.name ?? id;
}

export function providerLabel(provider: Provider): string {
  if (!provider.available) return `${provider.name} (not yet available)`;
  return provider.remark ? `${provider.name} (${provider.remark})` : provider.name;
}
