import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { sectionFiles } from '../shared/course';
import { inVersion } from '../shared/coursetext';
import type { ArtRecord, GlossEntry, Item, LoadedPack, PackManifest, PackPlacement, Voice } from '../shared/types';

// Reads language packs from disk. This file must not import Electron, so the
// tests can load the same packs in plain Node.

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export function loadPack(dir: string): LoadedPack {
  const manifest = readJson<PackManifest>(join(dir, 'pack.json'));
  const artPath = join(dir, 'art', 'art.json');
  const glossPath = join(dir, 'glosses.json');
  const voicesPath = join(dir, 'voices.json');
  const itemsPath = join(dir, 'items.json');
  const phrasesPath = join(dir, 'phrases.json');
  const stored = sectionFiles(manifest).map((file) => readJson<unknown>(join(dir, file)));
  const placementPath = join(dir, 'placement.json');
  return {
    manifest,
    ...(existsSync(placementPath) ? { placement: readJson<PackPlacement>(placementPath) } : {}),
    voices: existsSync(voicesPath) ? readJson<Voice[]>(voicesPath) : [],
    items: existsSync(itemsPath) ? readJson<Item[]>(itemsPath) : [],
    art: existsSync(artPath) ? readJson<ArtRecord[]>(artPath) : [],
    glosses: existsSync(glossPath) ? readJson<Record<string, GlossEntry>>(glossPath) : {},
    phrases: existsSync(phrasesPath) ? readJson<Record<string, string>>(phrasesPath) : {},
    sections: stored.map((s) => inVersion(s, 'target')),
    sectionsInEnglish: stored.map((s) => inVersion(s, 'english')),
  };
}

/** Every folder under `root` that holds a pack.json is a language. */
export function loadPacks(root: string): LoadedPack[] {
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => statSync(join(root, name)).isDirectory() && existsSync(join(root, name, 'pack.json')))
    .sort()
    .map((name) => loadPack(join(root, name)));
}

/** Resolves a file inside the packs folder, refusing any path that escapes it. */
/** The width of the one small copy the app carries of each picture. Narrower requests are served by it too. */
const SMALL_WIDTH = 640;

/**
 * The file of a picture, at the width asked for if there is one.
 * In the app the pictures are AVIF, with small copies beside them, made by `tools/stage-packs.mjs`.
 * In the repository they are JPEG. `small` says whether the file is already the small copy.
 */
export function resolvePicture(root: string, relative: string, width?: number): { file: string; small: boolean } | null {
  const avif = relative.replace(/\.jpe?g$/i, '.avif');
  if (width && width <= SMALL_WIDTH && avif !== relative) {
    const small = resolvePackFile(root, join(dirname(avif), 'small', String(SMALL_WIDTH), basename(avif)));
    if (small) return { file: small, small: true };
  }
  const file = resolvePackFile(root, relative) ?? (avif !== relative ? resolvePackFile(root, avif) : null);
  return file ? { file, small: false } : null;
}

export function resolvePackFile(root: string, relative: string): string | null {
  const base = resolve(root);
  const target = resolve(base, relative);
  if (target !== base && !target.startsWith(base + sep)) return null;
  return existsSync(target) ? target : null;
}
