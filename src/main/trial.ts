import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS } from '../shared/levels';
import type { LoadedPack } from '../shared/types';
import { speakers, Speech } from './audio';
import type { Services } from './services';

// Recordings that are made once and travel with the app, so that the placement
// test and the listening pages play at once and cost nothing.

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
      // A word is read by the same speaker wherever it is heard.
      if (block.type === 'sounds') block.pairs.forEach((pair, i) => pair.options.forEach((word) => lines.push([word, i])));
      if (block.type === 'say') block.words.forEach(({ word }, i) => lines.push([word, i]));
      if (block.type !== 'listening') continue;
      if (block.text.length > 0) lines.push([block.text.join('\n\n'), 0]);
      block.dictation.forEach((s, i) => lines.push([s, i + 1]));
    }
  }
  return lines;
}

/** Makes every recording in the languages named, with the keys of the profile given. */
export async function prepareRecordings(folder: string, profileId: number, services: Services, packs: LoadedPack[]): Promise<string> {
  mkdirSync(folder, { recursive: true });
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
  return `${made} recordings ready, ${failed.length} failed.\n${failed.join('\n')}`;
}
