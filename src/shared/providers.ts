import type { Service } from './types';

/** A company whose service the learner can pay for and plug in with their own key. */
export interface Provider {
  id: string;
  name: string;
  /** Shown in parentheses after the name. */
  remark?: 'recommended' | 'free' | 'recommended, free';
  /** The page where a key is bought or created. */
  url: string;
}

/**
 * At most five providers for each service, best suited first. The first is the
 * default. "Free" means the provider has a free allowance large enough for one
 * learner's daily study.
 */
export const PROVIDERS: Record<Service, Provider[]> = {
  languageModel: [
    { id: 'anthropic', name: 'Claude', remark: 'recommended', url: 'https://console.anthropic.com/settings/keys' },
    { id: 'google', name: 'Gemini', remark: 'free', url: 'https://aistudio.google.com/apikey' },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
    { id: 'mistral', name: 'Mistral', url: 'https://console.mistral.ai/api-keys' },
  ],
  textToSpeech: [
    { id: 'elevenlabs', name: 'ElevenLabs', remark: 'recommended', url: 'https://elevenlabs.io/app/settings/api-keys' },
    { id: 'azure', name: 'Azure Speech', remark: 'free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech' },
    { id: 'google', name: 'Google Cloud', url: 'https://cloud.google.com/text-to-speech' },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
  ],
  speechToText: [
    { id: 'elevenlabs', name: 'ElevenLabs Scribe', remark: 'recommended', url: 'https://elevenlabs.io/app/settings/api-keys' },
    { id: 'azure', name: 'Azure Speech', remark: 'free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech' },
    { id: 'deepgram', name: 'Deepgram', url: 'https://console.deepgram.com' },
    { id: 'openai', name: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
    { id: 'google', name: 'Google Cloud', url: 'https://cloud.google.com/speech-to-text' },
  ],
  pronunciation: [
    { id: 'azure', name: 'Azure Speech', remark: 'recommended, free', url: 'https://azure.microsoft.com/products/ai-services/ai-speech' },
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

export function providerLabel(provider: Provider): string {
  return provider.remark ? `${provider.name} (${provider.remark})` : provider.name;
}
