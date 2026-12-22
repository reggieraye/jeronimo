// The four kinds of outside service, each behind an interface. The rest of the
// app knows only these; which company answers is the learner's choice. Adding a
// provider means adding one adapter here and nothing anywhere else.

/** What one call used and what it cost, as it is written to the spend log. */
export interface Use {
  units: number;
  unit: string;
  /** In US dollars, at the provider's list price. */
  cost: number;
}

export interface Answer<T> {
  value: T;
  use: Use[];
}

interface Service {
  /** The model or product used, recorded with cached audio. */
  readonly model: string;
  /** Confirms that the provider accepts the key. Costs nothing. Throws a ServiceError if it does not. */
  check(): Promise<void>;
}

export interface ModelRequest {
  system: string;
  /** What is asked. With `history`, the last thing said. */
  user: string;
  schema: object;
  /** Everything said before, oldest first, in a conversation that goes on. */
  history?: { from: 'user' | 'model'; text: string }[];
  /** Quick for a reply someone is waiting to hear. Careful, the default, for correction. */
  care?: 'quick' | 'careful';
}

export interface LanguageModel extends Service {
  /** Asks for a reply that fits a JSON schema, and returns it parsed. */
  ask(request: ModelRequest): Promise<Answer<unknown>>;
}

/** mp3 for playing. wav is 16 kHz, 16-bit, and mono, the form the listening services accept. */
export type AudioFormat = 'mp3' | 'wav';

export interface SpeechRequest {
  text: string;
  /** The provider's own name for the voice. */
  voice: string;
  /** Language and region, for example es-MX. */
  locale: string;
  format: AudioFormat;
}

/** A voice a provider offers, for choosing by ear. */
export interface VoiceOffer {
  voice: string;
  name: string;
  gender: string;
  accent: string;
  /** The locale the provider gives the voice, where it gives one. A provider asked for one accent may answer with voices of another. */
  locale?: string | null;
  previewUrl: string | null;
}

export interface TextToSpeech extends Service {
  speak(request: SpeechRequest): Promise<Answer<Buffer>>;
  /** Voices for a locale, best known first. */
  offers(locale: string): Promise<VoiceOffer[]>;
}

export interface SpeechToText extends Service {
  /** `audio` is wav as described above. */
  transcribe(request: { audio: Buffer; locale: string }): Promise<Answer<string>>;
}

/** Scores run from 0 to 100. */
export interface PronunciationScore {
  overall: number;
  accuracy: number;
  /** Null when too little was said to judge. */
  fluency: number | null;
  completeness: number;
  words: {
    word: string;
    score: number;
    error: 'mispronunciation' | 'omission' | 'insertion' | null;
    /** The sounds of the word, one by one or by syllable, as the provider divides them. */
    sounds: { sound: string; heard?: string; score: number }[];
  }[];
}

export interface PronunciationScoring extends Service {
  /** `audio` is wav as described above, at most 30 seconds, the least that any provider allows. `reference` is what the learner meant to say. */
  score(request: { audio: Buffer; reference: string; locale: string }): Promise<Answer<PronunciationScore>>;
}

export type ProblemKind =
  /** No key is stored for the service. */
  | 'noKey'
  /** The provider refused the key. */
  | 'badKey'
  /** The learner's monthly spending limit has been reached. */
  | 'limit'
  /** The provider could not be reached. */
  | 'offline'
  /** The provider answered with an error or with something unusable. */
  | 'failed';

/** Anything that keeps a service from answering. The message is written for the learner and never holds a key. */
export class ServiceError extends Error {
  constructor(
    readonly kind: ProblemKind,
    message: string,
    /** What the failed call cost, if the provider charged for it. */
    readonly use: Use[] = [],
  ) {
    super(message);
  }
}
