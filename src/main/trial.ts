import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS } from '../shared/levels';
import { SERVICES, type KeyEntry, type LoadedPack } from '../shared/types';
import { speakers, Speech } from './audio';
import type { KeyVault } from './keys';
import type { Services } from './services';

// A trial lets a class use the app without keys of its own. The keys travel
// with the app, locked with a code that is given out in person. Someone who has
// the code can get at the keys, so they are made for the trial, capped at the
// provider, and canceled when it is over. Neither file is ever committed.

/** Dollars a month that one learner on a trial may spend. */
export const TRIAL_LIMIT = 2;

/** Codes are read aloud and typed by hand, so capitals, spaces, and hyphens do not matter. */
const tidy = (code: string) => code.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const lockFor = (code: string, salt: Buffer) => scryptSync(tidy(code), salt, 32, { N: 2 ** 16, r: 8, p: 1, maxmem: 2 ** 27 });

export function lock(keys: KeyEntry, code: string): Buffer {
  const [salt, iv] = [randomBytes(16), randomBytes(12)];
  const cipher = createCipheriv('aes-256-gcm', lockFor(code, salt), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(keys), 'utf8'), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), body]);
}

/** The keys, or null if the code is wrong. */
export function unlock(locked: Buffer, code: string): KeyEntry | null {
  try {
    const decipher = createDecipheriv('aes-256-gcm', lockFor(code, locked.subarray(0, 16)), locked.subarray(16, 28));
    decipher.setAuthTag(locked.subarray(28, 44));
    return JSON.parse(Buffer.concat([decipher.update(locked.subarray(44)), decipher.final()]).toString('utf8')) as KeyEntry;
  } catch {
    return null;
  }
}

export class Trial {
  constructor(private path: string) {}

  offered(): boolean {
    return existsSync(this.path);
  }

  open(code: string): KeyEntry | null {
    return this.offered() && tidy(code) ? unlock(readFileSync(this.path), code) : null;
  }
}

/** Everything the app reads aloud in a pack, with the turn that picks its speaker. It must match what the pages ask for. */
export function readAloud(pack: LoadedPack): [string, number][] {
  const lines: [string, number][] = [];
  const { placement } = pack;
  if (placement) {
    LEVELS.forEach(({ name }, i) => {
      lines.push([placement.recordings[name].text.join('\n\n'), i], [placement.dictation[name], i]);
      placement.repeats[name].forEach((s, j) => lines.push([s, i + j]));
    });
  }
  for (const section of pack.sections) {
    for (const block of section.parts.flatMap((p) => p.pages.flatMap((page) => page.blocks))) {
      if (block.type !== 'listening') continue;
      lines.push([block.text.join('\n\n'), 0]);
      block.dictation.forEach((s, i) => lines.push([s, i + 1]));
    }
  }
  return lines;
}

/** Makes what a trial needs: the learner's own keys, locked, and every recording in the languages named. */
export async function prepareTrial(folder: string, code: string, profileId: number, vault: KeyVault, services: Services, packs: LoadedPack[]): Promise<string> {
  mkdirSync(folder, { recursive: true });
  const keys: KeyEntry = {};
  for (const service of SERVICES) {
    const key = await vault.key(profileId, service);
    if (!key) throw new Error(`No key is stored for ${service}`);
    keys[service] = key;
  }
  writeFileSync(join(folder, 'trial.bin'), lock(keys, code), { mode: 0o600 });
  const speech = new Speech(join(folder, 'audio'), services);
  let made = 0;
  const failed: string[] = [];
  for (const pack of packs) {
    const voices = speakers(pack, null);
    const lines = readAloud(pack);
    const work = async () => {
      for (let line = lines.shift(); line; line = lines.shift()) {
        try {
          await speech.speak(profileId, voices[line[1] % voices.length]!, line[0]);
          made += 1;
        } catch (error) {
          failed.push(`${line[0].slice(0, 40)}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    };
    await Promise.all([work(), work(), work()]);
  }
  return `Keys locked. ${made} recordings ready, ${failed.length} failed.\n${failed.join('\n')}`;
}
