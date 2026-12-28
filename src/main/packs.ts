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

/**
 * Reads one pack. With `whole` false it is read without its lessons, words, and glosses, which are nearly all of its
 * size. That is enough for the pages outside a course: the tiles, the list of languages, Settings, and Scores.
 */
export function loadPack(dir: string, whole = true): LoadedPack {
  const manifest = readJson<PackManifest>(join(dir, 'pack.json'));
  const artPath = join(dir, 'art', 'art.json');
  const glossPath = join(dir, 'glosses.json');
  const voicesPath = join(dir, 'voices.json');
  const itemsPath = join(dir, 'items.json');
  const phrasesPath = join(dir, 'phrases.json');
  const stored = whole ? sectionFiles(manifest).map((file) => readJson<unknown>(join(dir, file))) : [];
  const placementPath = join(dir, 'placement.json');
  return {
    manifest,
    ...(existsSync(placementPath) ? { placement: readJson<PackPlacement>(placementPath) } : {}),
    voices: existsSync(voicesPath) ? readJson<Voice[]>(voicesPath) : [],
    items: whole && existsSync(itemsPath) ? readJson<Item[]>(itemsPath) : [],
    art: existsSync(artPath) ? readJson<ArtRecord[]>(artPath) : [],
    glosses: whole && existsSync(glossPath) ? readJson<Record<string, GlossEntry>>(glossPath) : {},
    phrases: existsSync(phrasesPath) ? readJson<Record<string, string>>(phrasesPath) : {},
    sections: stored.map((s) => inVersion(s, 'target')),
    sectionsInEnglish: stored.map((s) => inVersion(s, 'english')),
  };
}

/** Every folder under `root` that holds a pack.json is a language. */
function languages(root: string): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => statSync(join(root, name)).isDirectory() && existsSync(join(root, name, 'pack.json')))
    .sort();
}

export function loadPacks(root: string): LoadedPack[] {
  return languages(root).map((name) => loadPack(join(root, name)));
}

/**
 * The packs as the app holds them. Every language is known from the start, without its lessons. A language is read
 * whole the first time it is wanted, and kept. So the app starts in the same time however many courses it carries,
 * and holds in memory only the courses its learners study.
 */
export class PackShelf {
  private readonly folders: Map<string, string>;
  private readonly known: LoadedPack[];
  private readonly read = new Map<string, LoadedPack>();

  constructor(root: string) {
    const all = languages(root).map((name) => ({ dir: join(root, name), pack: loadPack(join(root, name), false) }));
    this.known = all.map((entry) => entry.pack);
    this.folders = new Map(all.map((entry) => [entry.pack.manifest.code, entry.dir]));
  }

  /** Every language, without its lessons, words, and glosses. */
  light(): LoadedPack[] {
    return this.known;
  }

  /** One language whole, or nothing where there is no such language. */
  whole(code: string): LoadedPack | undefined {
    const dir = this.folders.get(code);
    if (!dir) return undefined;
    if (!this.read.has(code)) this.read.set(code, loadPack(dir));
    return this.read.get(code);
  }

  /** The named languages whole, in the order of the shelf. */
  wholeOf(codes: Iterable<string>): LoadedPack[] {
    const wanted = new Set(codes);
    return this.known.flatMap((pack) => (wanted.has(pack.manifest.code) ? [this.whole(pack.manifest.code)!] : []));
  }

  /** Every language whole. Only the checks that go through every course ask for this. */
  all(): LoadedPack[] {
    return this.wholeOf(this.folders.keys());
  }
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
