import { request, type Fetch } from './http';
import { AZURE, characters, seconds } from './prices';
import {
  ServiceError,
  type Answer,
  type PronunciationScore,
  type PronunciationScoring,
  type SpeechRequest,
  type SpeechToText,
  type TextToSpeech,
  type VoiceOffer,
} from './types';
import { toWav, wavSeconds } from './wav';

const NAME = 'Azure Speech';

interface Recognition {
  RecognitionStatus: string;
  DisplayText?: string;
  NBest?: {
    Display?: string;
    AccuracyScore?: number;
    FluencyScore?: number;
    CompletenessScore?: number;
    PronScore?: number;
    Words?: {
      Word: string;
      AccuracyScore?: number;
      ErrorType?: string;
      Phonemes?: { Phoneme: string; AccuracyScore?: number }[];
    }[];
  }[];
}

const ERRORS: Record<string, 'mispronunciation' | 'omission' | 'insertion'> = {
  Mispronunciation: 'mispronunciation',
  Omission: 'omission',
  Insertion: 'insertion',
};

const escapeXml = (text: string) =>
  text.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

/** What the three Azure services share: a key that belongs to one region. */
abstract class Azure {
  constructor(
    protected key: string,
    protected region: string,
    protected fetcher: Fetch,
  ) {
    // The region becomes part of the address, so it can hold nothing but a region's name.
    if (!/^[a-z0-9]+$/.test(region)) {
      throw new ServiceError('badKey', 'An Azure key needs its region, for example eastus. Enter both in Settings.');
    }
  }

  async check(): Promise<void> {
    await request(this.fetcher, NAME, `https://${this.region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': this.key, 'content-type': 'application/x-www-form-urlencoded' },
      body: '',
    });
  }

  protected async recognize(audio: Buffer, locale: string, extra: Record<string, string> = {}): Promise<Recognition> {
    const query = new URLSearchParams({ language: locale, format: 'detailed', profanity: 'raw' });
    const address = `https://${this.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?${query}`;
    const response = await request(this.fetcher, NAME, address, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': this.key,
        'content-type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        accept: 'application/json',
        ...extra,
      },
      body: new Uint8Array(audio),
    });
    return (await response.json()) as Recognition;
  }
}

export class AzureSpeech extends Azure implements TextToSpeech {
  readonly model = 'neural';

  async offers(locale: string): Promise<VoiceOffer[]> {
    const response = await request(
      this.fetcher,
      NAME,
      `https://${this.region}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
      { headers: { 'Ocp-Apim-Subscription-Key': this.key } },
    );
    const voices = (await response.json()) as { ShortName: string; LocalName: string; Gender: string; Locale: string; LocaleName: string }[];
    return voices
      .filter((v) => v.Locale === locale)
      .map((v) => ({ voice: v.ShortName, name: v.LocalName, gender: v.Gender.toLowerCase(), accent: v.LocaleName, locale: v.Locale, previewUrl: null }));
  }

  async speak({ text, voice, locale, format }: SpeechRequest): Promise<Answer<Buffer>> {
    const response = await request(this.fetcher, NAME, `https://${this.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': this.key,
        'content-type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': format === 'mp3' ? 'audio-24khz-96kbitrate-mono-mp3' : 'raw-16khz-16bit-mono-pcm',
        'User-Agent': 'language-app',
      },
      body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${escapeXml(locale)}"><voice name="${escapeXml(voice)}">${escapeXml(text)}</voice></speak>`,
    });
    const audio = Buffer.from(await response.arrayBuffer());
    return { value: format === 'wav' ? toWav(audio) : audio, use: characters(AZURE.per1000Characters, text) };
  }
}

export class AzureListening extends Azure implements SpeechToText {
  readonly model = 'short audio';

  async transcribe({ audio, locale }: { audio: Buffer; locale: string }): Promise<Answer<string>> {
    const length = wavSeconds(audio);
    if (length > 60) throw new ServiceError('failed', 'Azure Speech accepts at most 60 seconds at a time.');
    const reply = await this.recognize(audio, locale);
    // Silence, or nothing recognizable, is an empty transcript and not an error.
    const text = reply.RecognitionStatus === 'Success' ? (reply.NBest?.[0]?.Display ?? reply.DisplayText ?? '') : '';
    return { value: text, use: seconds(AZURE.perHour, length) };
  }
}

export class AzurePronunciation extends Azure implements PronunciationScoring {
  readonly model = 'pronunciation assessment';

  async score({ audio, reference, locale }: { audio: Buffer; reference: string; locale: string }): Promise<Answer<PronunciationScore>> {
    const length = wavSeconds(audio);
    if (length > 30) throw new ServiceError('failed', 'Pronunciation is scored on at most 30 seconds at a time.');
    const wanted = {
      ReferenceText: reference,
      GradingSystem: 'HundredMark',
      Granularity: 'Phoneme',
      Dimension: 'Comprehensive',
      EnableMiscue: 'True',
    };
    const reply = await this.recognize(audio, locale, {
      'Pronunciation-Assessment': Buffer.from(JSON.stringify(wanted), 'utf8').toString('base64'),
    });
    const use = seconds(AZURE.pronunciationPerHour, length);
    const best = reply.NBest?.[0];
    if (reply.RecognitionStatus !== 'Success' || best?.PronScore === undefined) {
      throw new ServiceError('failed', 'No speech was heard in the recording.', use);
    }
    return {
      use,
      value: {
        overall: best.PronScore,
        accuracy: best.AccuracyScore ?? 0,
        fluency: best.FluencyScore ?? null,
        completeness: best.CompletenessScore ?? 0,
        words: (best.Words ?? []).map((w) => ({
          word: w.Word,
          score: w.AccuracyScore ?? 0,
          error: ERRORS[w.ErrorType ?? ''] ?? null,
          sounds: (w.Phonemes ?? []).map((p) => ({ sound: p.Phoneme, score: p.AccuracyScore ?? 0 })),
        })),
      },
    };
  }
}
