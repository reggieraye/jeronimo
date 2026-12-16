import { request, type Fetch } from './http';
import { LINGOLIX, seconds } from './prices';
import { ServiceError, type Answer, type PronunciationScore, type PronunciationScoring } from './types';
import { wavSeconds } from './wav';

const ADDRESS = 'https://api.lingolix.com/api/pronunciation/v4/check';
const NAME = 'Lingolix';

interface Reply {
  overall: number;
  accuracy: number;
  fluency: number | null;
  completeness: number;
  /** False when the recording was silent or too noisy, and its scores mean nothing. */
  assessable: boolean;
  reason: string | null;
  words: {
    text: string;
    accuracy: number;
    is_scored: boolean;
    is_error: boolean;
    syllables: { expected_ipa: string; detected_ipa: string; accuracy: number; is_missing: boolean; is_extra: boolean; is_scored: boolean }[];
  }[];
}

const percent = (share: number) => Math.round(share * 1000) / 10;

/** Scores speech syllable by syllable, with the sounds expected and the sounds heard. */
export class LingolixPronunciation implements PronunciationScoring {
  readonly model = 'v4';

  constructor(
    private key: string,
    private fetcher: Fetch,
  ) {}

  async check(): Promise<void> {
    // There is no address for checking a key. A request with no recording is
    // refused with 401 for a bad key and 422 for a good one, and is never billed.
    const form = new FormData();
    form.set('language_code', 'en');
    const empty: Fetch = async (url, init) => {
      const response = await this.fetcher(url, init);
      return response.status === 422 ? new Response('{}') : response;
    };
    await request(empty, NAME, ADDRESS, { method: 'POST', headers: { authorization: `Bearer ${this.key}` }, body: form });
  }

  async score({ audio, reference, locale }: { audio: Buffer; reference: string; locale: string }): Promise<Answer<PronunciationScore>> {
    const length = wavSeconds(audio);
    if (length > 60) throw new ServiceError('failed', 'Pronunciation is scored on at most 60 seconds at a time.');
    const form = new FormData();
    form.set('language_code', locale.slice(0, 2));
    form.set('sentence', reference);
    form.set('speechdata', new Blob([new Uint8Array(audio)], { type: 'audio/wav' }), 'speech.wav');
    const response = await request(this.fetcher, NAME, ADDRESS, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.key}` },
      body: form,
    });
    const reply = (await response.json()) as Reply;
    const use = seconds(LINGOLIX.perHour, length);
    if (!reply.assessable) {
      throw new ServiceError('failed', reply.reason === 'noisy' ? 'The recording was too noisy to score.' : 'No speech was heard in the recording.', use);
    }
    return {
      use,
      value: {
        overall: percent(reply.overall),
        accuracy: percent(reply.accuracy),
        fluency: reply.fluency === null ? null : percent(reply.fluency),
        completeness: percent(reply.completeness),
        words: reply.words
          .filter((w) => w.is_scored)
          .map((w) => {
            const missing = w.syllables.length > 0 && w.syllables.every((s) => s.is_missing);
            const extra = w.syllables.length > 0 && w.syllables.every((s) => s.is_extra);
            return {
              word: w.text,
              score: percent(w.accuracy),
              error: missing ? ('omission' as const) : extra ? ('insertion' as const) : w.is_error ? ('mispronunciation' as const) : null,
              sounds: w.syllables.filter((s) => s.is_scored).map((s) => ({ sound: s.expected_ipa, heard: s.detected_ipa, score: percent(s.accuracy) })),
            };
          }),
      },
    };
  }
}
