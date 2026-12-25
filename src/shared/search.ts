import { outline } from './course';
import type { LoadedPack, Position, Section } from './types';

// Search within one course. The index is built in memory from the pack when the
// contents are opened, and nothing leaves the computer.

export const HIT_KINDS = ['vocabulary', 'lesson', 'grammar', 'reading', 'heart', 'artwork'] as const;
export type HitKind = (typeof HIT_KINDS)[number];

export interface Hit {
  kind: HitKind;
  /** The line that names the result. In vocabulary it is a word of the language, and elsewhere it is prose or a title. */
  main: string;
  /** What a word means, beside it. */
  gloss?: string;
  /** A second line: the sentence of a reading that holds the word, or what a form is a form of. */
  second?: string;
  /** The art record, for a result that is a picture. */
  art?: string;
  /** True for a small picture in line, which is drawn without its paper. */
  inLine?: boolean;
  sectionId: string;
  /** The lesson's title, and where it stands: "Level A2, Unit 1". */
  lesson: string;
  place: string;
  unitTitle: string;
  position: Position;
}

interface Entry {
  hit: Hit;
  /** The words of each field, folded. A field earlier in the list counts for more. */
  fields: string[][];
  /** The text an excerpt is cut from, sentence by sentence. */
  text?: string[];
  order: number;
}

export interface SearchIndex {
  entries: Entry[];
  /** A form of a word, folded, with the form as written and its dictionary form. */
  forms: Map<string, { form: string; lemma: string }[]>;
}

/** Lower case, with marks taken off the letters, so that "poszlam" finds "poszłam". */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ø/g, 'o')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

const words = (text: string): string[] => fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** The marks of prose and of links, taken out. */
const plain = (text: string): string => text.replace(/\[([^\]]+)\]\((?:[^()\s]|\([^()\s]*\))+\)/g, '$1').replace(/[*_]/g, '');

/** What a word means, without the remarks on its use that follow in the list of words. */
const meaning = (gloss: string): string => gloss.split(/(?<=[.!?])\s+(?=\p{Lu})/u)[0]!.replace(/\.$/, '');

/** How well a word answers one word of the query: 0 the same word, 1 it begins with it, 2 it holds it, and -1 not at all. A short query is not looked for inside words. */
function wordRank(word: string, query: string): number {
  if (word === query) return 0;
  if (word.startsWith(query)) return 1;
  return query.length >= 4 && word.includes(query) ? 2 : -1;
}

/**
 * The rank of an entry for a query, the lower the better, or null when a word of the query is nowhere in it.
 * `near` says how early in its field the word stands, which sets a word that means "letter" before one whose note mentions a letter.
 */
function rank(entry: Entry, query: string[]): { rank: number; near: number } | null {
  let total = 0;
  let near = 0;
  for (const q of query) {
    let best = -1;
    let place = 0;
    entry.fields.forEach((field, index) => {
      field.forEach((word, position) => {
        const r = wordRank(word, q);
        if (r >= 0 && (best < 0 || index * 3 + r < best)) {
          best = index * 3 + r;
          place = position;
        }
      });
    });
    if (best < 0) return null;
    total += best;
    near += place;
  }
  return { rank: total, near };
}

const sentences = (paragraphs: string[]): string[] => paragraphs.flatMap((p) => p.split(/\n+|(?<=[.!?…])\s+(?=[\p{Lu}„"«—–])/u)).map((s) => s.trim()).filter(Boolean);

export function buildIndex(pack: LoadedPack, sections: Section[] = pack.sections): SearchIndex {
  const entries: Entry[] = [];
  const places = new Map<string, { place: string; unitTitle: string; review: boolean }>();
  for (const level of outline(pack)) {
    for (const unit of level.units) {
      for (const s of unit.sections) if (s.id) places.set(s.id, { place: `Level ${level.level}, Unit ${unit.number}`, unitTitle: unit.title, review: s.review });
    }
  }
  const art = new Map(pack.art.map((a) => [a.id, a]));
  const seenArt = new Set<string>();
  let order = 0;

  sections.forEach((section, at) => {
    const where = places.get(section.id);
    if (!where || where.review) return;
    const english = pack.sectionsInEnglish[at];
    const base = { sectionId: section.id, lesson: section.title, place: where.place, unitTitle: where.unitTitle };
    const add = (hit: Omit<Hit, keyof typeof base>, fields: string[], text?: string[]) =>
      entries.push({ hit: { ...base, ...hit }, fields: fields.map(words), ...(text ? { text } : {}), order: order++ });
    const picture = (id: string | undefined, position: Position, inLine = true) => {
      const record = id ? art.get(id) : undefined;
      if (!record || seenArt.has(record.id)) return;
      seenArt.add(record.id);
      add({ kind: 'artwork', main: record.caption[0], art: record.id, ...(inLine ? { inLine } : {}), position }, [record.caption[0], `${record.maker} ${record.year} ${record.caption[1]}`]);
    };

    add({ kind: 'lesson', main: section.title, position: { part: 0, page: 0 } }, [`${section.title} ${english?.title ?? ''}`, where.unitTitle]);

    section.parts.forEach((part, p) => {
      part.pages.forEach((page, g) => {
        const position = { part: p, page: g };
        page.blocks.forEach((block, b) => {
          const other = english?.parts[p]?.pages[g]?.blocks[b];
          if (block.type === 'art') picture(block.art, position, false);
          else if (block.type === 'items') {
            picture(block.picture, position);
            for (const entry of block.entries) {
              const means = meaning(entry.english ?? entry.gloss);
              add({ kind: 'vocabulary', main: entry.headword, gloss: means, position }, [entry.headword, `${meaning(entry.gloss)} ${entry.english ?? ''}`]);
            }
          } else if (block.type === 'rule' && !block.aside) {
            const inEnglish = other?.type === 'rule' ? other.heading : '';
            add({ kind: 'grammar', main: block.heading, position }, [`${plain(block.heading)} ${plain(inEnglish)}`]);
          } else if (block.type === 'reading') {
            picture(block.picture, position);
            const source = plain(block.source);
            if (block.paragraphs.length === 0) {
              add({ kind: 'heart', main: block.title.split('\n')[0]!, second: source, position }, [block.title, source], sentences([block.title]));
            } else {
              add({ kind: 'reading', main: block.title, position }, [block.title, `${block.paragraphs.join(' ')} ${source}`], sentences(block.paragraphs));
            }
          }
        });
      });
    });
  });

  const forms = new Map<string, { form: string; lemma: string }[]>();
  for (const [form, entry] of Object.entries(pack.glosses)) {
    if (!entry.lemma || fold(entry.lemma) === fold(form)) continue;
    const key = fold(form);
    forms.set(key, [...(forms.get(key) ?? []), { form, lemma: entry.lemma }]);
  }
  return { entries, forms };
}

export interface HitGroup {
  kind: HitKind;
  hits: Hit[];
}

/** A sentence that holds a word of the query, with that word marked as *word*. */
function excerpt(text: string[], query: string[]): string | undefined {
  for (const sentence of text) {
    const marked = sentence.replace(/[\p{L}\p{N}]+/gu, (word) => (query.some((q) => wordRank(fold(word), q) >= 0) ? `*${word}*` : word));
    if (marked !== sentence) return marked;
  }
  return undefined;
}

/** Everything in the course that answers the query, in groups, best first within a group and then in course order. */
export function search(index: SearchIndex, typed: string, glosses: Record<string, { gloss: string }> = {}): HitGroup[] {
  const query = words(typed);
  if (query.length === 0 || query.join('').length < 2) return [];
  const found = index.entries
    .flatMap((entry) => {
      const ranked = rank(entry, query);
      return ranked ? [{ entry, ...ranked }] : [];
    })
    .sort((a, b) => a.rank - b.rank || (a.entry.hit.kind === 'vocabulary' ? a.near - b.near : 0) || a.entry.order - b.entry.order);

  const groups = new Map<HitKind, Hit[]>(HIT_KINDS.map((kind) => [kind, []]));
  for (const { entry } of found) {
    const second = entry.hit.kind === 'reading' && entry.text ? excerpt(entry.text, query) : entry.hit.second;
    groups.get(entry.hit.kind)!.push({ ...entry.hit, ...(second ? { second } : {}) });
  }

  // A form of a word leads to the place where its dictionary form is taught.
  if (query.length === 1) {
    for (const { form, lemma } of index.forms.get(query[0]!) ?? []) {
      const teaches = (kind: HitKind) => index.entries.find((e) => e.hit.kind === kind && e.fields[0]!.includes(fold(lemma)));
      const taught = teaches('vocabulary') ?? teaches('grammar');
      if (!taught || groups.get('vocabulary')!.some((h) => h.main === form)) continue;
      groups.get('vocabulary')!.unshift({ ...taught.hit, kind: 'vocabulary', main: form, gloss: glosses[form]?.gloss ?? taught.hit.gloss ?? '', second: `A form of *${lemma}*.` });
    }
  }
  return HIT_KINDS.map((kind) => ({ kind, hits: groups.get(kind)! })).filter((g) => g.hits.length > 0);
}

/** Every work of art in the lessons of a course, in course order, each once. */
export function artworks(index: SearchIndex): Hit[] {
  return index.entries.filter((e) => e.hit.kind === 'artwork').map((e) => e.hit);
}

/** The works whose caption, maker, year, or collection answers what was typed. All of them, when nothing was. */
export function searchArtworks(index: SearchIndex, typed: string): Hit[] {
  const query = words(typed);
  const all = index.entries.filter((e) => e.hit.kind === 'artwork');
  return (query.length === 0 ? all : all.filter((e) => rank(e, query) !== null)).map((e) => e.hit);
}
