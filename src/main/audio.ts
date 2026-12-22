import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LoadedPack, Voice } from '../shared/types';
import type { Services } from './services';
import { RELAYED } from './services/relay';
import { ServiceError, type TextToSpeech, type VoiceOffer } from './services/types';

/**
 * Speech, made once and kept. The same words in the same voice are never paid
 * for twice, and play without a connection afterward. The files hold course
 * content and nothing about the learner, so every profile shares them.
 */
export class Speech {
  private making = new Map<string, Promise<string>>();
  /** The voice found for a speaker without a chosen one, kept so that the provider is asked once. */
  private stands = new Map<string, Promise<{ voice: string; relayed: boolean }>>();

  constructor(
    private folder: string,
    private services: Services,
    /** Recordings that came with the app. */
    private shipped?: string,
  ) {}

  /** Where a recording is kept, or null if it has not been made. */
  private find(name: string): string | null {
    return [this.folder, this.shipped].flatMap((folder) => (folder ? [join(folder, name)] : [])).find((path) => existsSync(path)) ?? null;
  }

  /** The file for a name this class gave out, or null. Names are hashes, so no other file can be asked for. */
  file(name: string): Buffer | null {
    if (!/^[0-9a-f]{64}\.mp3$/.test(name)) return null;
    const path = this.find(name);
    return path ? readFileSync(path) : null;
  }

  /** Reads `text` in a voice and returns the name of the file. */
  async speak(profileId: number, voice: Voice, text: string): Promise<string> {
    const provider = await this.services.provider(profileId, 'textToSpeech');
    // Audio already made plays even after the key is gone, whichever provider made it.
    const candidates = [...new Set([...(provider ? [provider] : []), 'elevenlabs', 'azure'])];
    const nameFor = (p: string) => {
      const identity = [p, voice.ids[p] ?? `${voice.locale} ${voice.gender}`, voice.locale, text];
      return `${createHash('sha256').update(JSON.stringify(identity)).digest('hex')}.mp3`;
    };
    for (const p of candidates) if (this.find(nameFor(p))) return nameFor(p);
    if (!provider) throw new ServiceError('noKey', 'The recording will be available when a text to speech key has been entered in Settings.');

    const name = nameFor(provider);
    let making = this.making.get(name);
    if (!making) {
      making = this.make(profileId, provider, voice, text, name).finally(() => this.making.delete(name));
      this.making.set(name, making);
    }
    return making;
  }

  private async make(profileId: number, provider: string, voice: Voice, text: string, name: string): Promise<string> {
    const audio = await this.say(profileId, provider, voice, text);
    mkdirSync(this.folder, { recursive: true });
    // Written whole under another name first, so a file cut short is never taken for a finished one.
    const temporary = join(this.folder, `.${randomUUID()}`);
    writeFileSync(temporary, audio);
    renameSync(temporary, join(this.folder, name));
    return name;
  }

  /** Speaks without keeping the result, for words that will not be said again. */
  async say(profileId: number, provider: string, voice: Voice, text: string): Promise<Buffer> {
    const speak = (id: string) => (tts: TextToSpeech) => tts.speak({ text, voice: id, locale: voice.locale, format: 'mp3' as const });
    const chosen = voice.ids[provider];
    if (chosen) return this.services.call(profileId, 'textToSpeech', speak(chosen));
    const key = `${provider} ${voice.locale} ${voice.gender}`;
    let stand = this.stands.get(key);
    if (!stand) {
      stand = this.standIn(profileId, provider, voice);
      this.stands.set(key, stand);
      stand.catch(() => this.stands.delete(key));
    }
    const found = await stand;
    return found.relayed
      ? this.services.relayed(profileId, 'textToSpeech', speak(found.voice))
      : this.services.call(profileId, 'textToSpeech', speak(found.voice));
  }

  /**
   * The voice for a speaker whom the learner's provider has no chosen voice for. It is the provider's
   * best-known voice of the speaker's own accent. A provider asked for one accent may offer voices of
   * another, as ElevenLabs does for Swiss German. The speaker then keeps the voice chosen by ear at
   * the relay's provider, while the relay answers. Failing both, it is the provider's first voice.
   */
  private async standIn(profileId: number, provider: string, voice: Voice): Promise<{ voice: string; relayed: boolean }> {
    const offers = await this.services.offers(profileId, voice.locale);
    const pick = (from: VoiceOffer[]) => from.find((o) => o.gender.toLowerCase() === voice.gender) ?? from[0];
    const own = pick(offers.filter((o) => o.locale === voice.locale));
    if (own) return { voice: own.voice, relayed: false };
    const atRelay = voice.ids[RELAYED.textToSpeech.provider];
    if (atRelay && provider !== RELAYED.textToSpeech.provider && this.services.sponsoring()) return { voice: atRelay, relayed: true };
    const any = pick(offers);
    if (!any) throw new ServiceError('failed', `No voice with an accent from ${voice.accent} was found.`);
    return { voice: any.voice, relayed: false };
  }
}

/** The speakers of the variant the learner has chosen, or of the pack's first variant. */
export function speakers(pack: LoadedPack, variant: string | null): Voice[] {
  const wanted = variant ?? pack.manifest.variants?.[0]?.id;
  const chosen = pack.voices.filter((v) => v.variant === wanted);
  return chosen.length > 0 ? chosen : pack.voices;
}

/**
 * The speaker who reads a line. The turn picks one, so that a learner hears several.
 * A line that says its speaker is a woman or a man is read by one. The pack lists
 * the patterns that say so, and the first one found in the line decides.
 */
export function speakerFor(pack: LoadedPack, variant: string | null, text: string, turn: number): Voice | undefined {
  const voices = speakers(pack, variant);
  let found: { gender: string; at: number } | null = null;
  for (const [gender, patterns] of Object.entries(pack.manifest.speakerCues ?? {})) {
    for (const pattern of patterns ?? []) {
      const at = text.search(new RegExp(pattern, 'u'));
      if (at >= 0 && (!found || at < found.at)) found = { gender, at };
    }
  }
  const fitting = voices.filter((v) => v.gender === found?.gender);
  const group = fitting.length > 0 ? fitting : voices;
  return group[turn % group.length];
}

/**
 * The voice of a conversation partner. A learner who has chosen another variant
 * talks with a speaker of that variant, a man or a woman as the partner was.
 */
export function partnerVoice(pack: LoadedPack, variant: string | null, persona: string): Voice | undefined {
  const written = pack.voices.find((v) => v.name === persona);
  const group = speakers(pack, variant);
  return group.find((v) => v.name === persona) ?? group.find((v) => v.gender === written?.gender) ?? group[0];
}
