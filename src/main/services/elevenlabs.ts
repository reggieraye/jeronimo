import { request, type Fetch } from './http';
import { characters, ELEVENLABS, seconds } from './prices';
import { ServiceError, type Answer, type SpeechRequest, type SpeechToText, type TextToSpeech, type VoiceOffer } from './types';
import { toWav, wavSeconds } from './wav';

const HOST = 'https://api.elevenlabs.io/v1';
const NAME = 'ElevenLabs';

interface SharedVoice {
  voice_id: string;
  public_owner_id: string;
  name: string;
  gender: string;
  accent: string;
  locale: string | null;
  preview_url: string | null;
}

/** A key may be limited to listening alone. Being refused the list of models then says nothing against it. */
async function check(fetcher: Fetch, key: string): Promise<void> {
  const limited: Fetch = async (url, init) => {
    const response = await fetcher(url, init);
    if (response.status !== 401 && response.status !== 403) return response;
    const said = await response.text();
    if (/missing_permissions|insufficient_permissions/.test(said)) return new Response('[]', { status: 200 });
    return new Response(said, { status: response.status });
  };
  await request(limited, NAME, `${HOST}/models`, { headers: { 'xi-api-key': key } });
}

/**
 * A voice is written "owner/voice", because a voice from the shared library has
 * to be added to the learner's account before it can speak. That is done once,
 * the first time the voice is wanted.
 */
export class ElevenLabsSpeech implements TextToSpeech {
  readonly model = 'eleven_flash_v2_5';

  constructor(
    private key: string,
    private fetcher: Fetch,
  ) {}

  /** Asks for voices and not only whether the key is good, since a key can be made without leave to see them. */
  async check(): Promise<void> {
    await request(this.fetcher, NAME, `${HOST}/shared-voices?page_size=1`, { headers: { 'xi-api-key': this.key } });
  }

  async offers(locale: string): Promise<VoiceOffer[]> {
    const query = new URLSearchParams({ language: locale.slice(0, 2), locale, sort: 'cloned_by_count', page_size: '30' });
    const response = await request(this.fetcher, NAME, `${HOST}/shared-voices?${query}`, { headers: { 'xi-api-key': this.key } });
    const { voices } = (await response.json()) as { voices: SharedVoice[] };
    return voices.map((v) => ({
      voice: `${v.public_owner_id}/${v.voice_id}`,
      name: v.name,
      gender: v.gender,
      accent: v.accent,
      locale: v.locale,
      previewUrl: v.preview_url,
    }));
  }

  async speak({ text, voice, locale, format }: SpeechRequest): Promise<Answer<Buffer>> {
    const [owner, id] = voice.split('/');
    if (!owner || !id) throw new ServiceError('failed', `The voice "${voice}" is not written as owner/voice.`);
    const say = (voiceId: string, signal?: AbortSignal | null) =>
      this.fetcher(`${HOST}/text-to-speech/${voiceId}?output_format=${format === 'mp3' ? 'mp3_44100_128' : 'pcm_16000'}`, {
        method: 'POST',
        signal: signal ?? null,
        headers: { 'content-type': 'application/json', 'xi-api-key': this.key },
        body: JSON.stringify({ text, model_id: this.model, language_code: locale.slice(0, 2), apply_text_normalization: 'on' }),
      });
    let spokenBy = id;
    let added = false;
    const sayOrAdd: Fetch = async (_address, init) => {
      const response = await say(spokenBy, init?.signal);
      if (response.status !== 404 || added) return response;
      added = true;
      const reply = await request(this.fetcher, NAME, `${HOST}/voices/add/${owner}/${id}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'xi-api-key': this.key },
        body: JSON.stringify({ new_name: `Jeronimo ${locale} ${id.slice(0, 6)}` }),
      });
      spokenBy = ((await reply.json()) as { voice_id: string }).voice_id;
      return say(spokenBy, init?.signal);
    };
    const response = await request(sayOrAdd, NAME, HOST, {});
    const audio = Buffer.from(await response.arrayBuffer());
    return { value: format === 'wav' ? toWav(audio) : audio, use: characters(ELEVENLABS.per1000Characters, text) };
  }
}

export class ElevenLabsListening implements SpeechToText {
  readonly model = 'scribe_v3';

  constructor(
    private key: string,
    private fetcher: Fetch,
  ) {}

  check(): Promise<void> {
    return check(this.fetcher, this.key);
  }

  async transcribe({ audio, locale }: { audio: Buffer; locale: string }): Promise<Answer<string>> {
    const form = new FormData();
    form.set('model_id', this.model);
    form.set('language_code', locale.slice(0, 2));
    form.set('tag_audio_events', 'false');
    form.set('file', new Blob([new Uint8Array(audio)], { type: 'audio/wav' }), 'speech.wav');
    const response = await request(this.fetcher, NAME, `${HOST}/speech-to-text`, {
      method: 'POST',
      headers: { 'xi-api-key': this.key },
      body: form,
    });
    const { text } = (await response.json()) as { text: string };
    return { value: text.trim(), use: seconds(ELEVENLABS.perHour, wavSeconds(audio)) };
  }
}
