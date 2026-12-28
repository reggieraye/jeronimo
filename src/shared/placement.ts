import { LEVELS, type LevelName } from './levels';
import type { PackPlacement, PlacementAnswer, PlacementEvidence, PlacementLevels, PlacementPart, PlacementStep } from './types';

// The rules of the placement test: what is asked next, when a part has gone
// far enough, and how the answers become a level. Nothing here calls a service.

const NAMES = LEVELS.map((l) => l.name);

/** The share of a level's tasks that must be right for the level to count as known. */
export const KNOWN = 0.7;

/** Every word of the vocabulary page, real and invented, in an order that gives nothing away but is always the same. */
export function wordList(placement: PackPlacement): string[] {
  const order = (word: string) => [...word].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  const words = [...NAMES.flatMap((l) => placement.words[l]), ...placement.invented];
  return words.sort((a, b) => order(a) - order(b) || a.localeCompare(b));
}

const tidy = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    // An accent on a Latin letter is left out of account. In Cyrillic the same step would turn й into и and ї into і,
    // which are different letters and different sounds, so Cyrillic keeps its marks. Russian ё is the exception,
    // because Russians themselves write е for it.
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    // Arabic is written without its vowel marks, and a learner who adds them is not wrong.
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .normalize('NFC')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    // Chinese writes no spaces, so each character is counted as a word. A whole sentence would otherwise be one word, and one wrong character would lose all of it.
    .replace(/\p{Script=Han}/gu, ' $& ')
    .trim()
    .split(' ')
    .filter(Boolean);

/** True when two words differ by at most one letter added, dropped, or changed. */
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/**
 * The share of a sentence that was kept, in order, when it was written down or
 * repeated. Accents and capitals are left out of account, and so is a slip of
 * one letter in a long word when `slips` is set, since this measures listening
 * and memory for the language, and not spelling.
 */
export function kept(sentence: string, given: string, slips = false): number {
  const a = tidy(sentence);
  const b = tidy(given);
  const same = slips ? near : (x: string, y: string) => x === y;
  let row = new Array<number>(b.length + 1).fill(0);
  for (const word of a) {
    const next = [0];
    for (let j = 1; j <= b.length; j += 1) next.push(same(word, b[j - 1]!) ? row[j - 1]! + 1 : Math.max(row[j]!, next[j - 1]!));
    row = next;
  }
  return a.length === 0 ? 0 : row[b.length]! / a.length;
}

const mean = (list: number[]) => (list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length);

type Scores = (number | null | undefined)[];
/** The score at each level that was tried. Null is a task left blank. */
type Tried = Partial<Record<LevelName, number | null>>;

/** How many sentences are translated at each level. */
export const TRANSLATIONS_ASKED = 1;

/**
 * Where each part of the test begins: one level below the first whose words
 * the learner does not know. A learner who knows the words of B2 is not asked
 * to read a note at A1.
 */
export function startsAt(p: PackPlacement, e: PlacementEvidence): number {
  return Math.max(0, NAMES.indexOf(levelFrom(wordScores(p, e.words ?? []))) - 1);
}

/**
 * The next level to try in a series of tasks, or null when the series is over.
 * It begins at `start`. If the lowest level tried was missed, it goes down. It
 * then goes up, until a task is left blank or two levels in a row are missed.
 */
function nextLevel(tried: Tried, start: number): LevelName | null {
  const levels = NAMES.flatMap((l, i) => (l in tried ? [i] : []));
  if (levels.length === 0) return NAMES[start]!;
  const known = (i: number) => (tried[NAMES[i]!] ?? 0) >= KNOWN;
  const [low, high] = [levels[0]!, levels.at(-1)!];
  if (!known(low) && low > 0) return NAMES[low - 1]!;
  if (high === NAMES.length - 1 || tried[NAMES[high]!] === null) return null;
  if (!known(high) && levels.includes(high - 1) && !known(high - 1)) return null;
  return NAMES[high + 1]!;
}

/** A score for every level. One below the lowest that was tried counts as known, and one above the highest as not. */
export function ladder(tried: Tried): number[] {
  const low = NAMES.findIndex((l) => l in tried);
  return NAMES.map((l, i) => (l in tried ? (tried[l] ?? 0) : low >= 0 && i < low ? 1 : 0));
}

/**
 * The level at which a learner should study: the first whose tasks they cannot
 * yet do. One level missed between two that were done is taken for a slip.
 */
export function levelFrom(scores: Scores): LevelName {
  const known = (i: number) => (scores[i] ?? 0) >= KNOWN;
  const first = NAMES.findIndex((_, i) => !known(i) && !known(i + 1));
  return NAMES[first < 0 ? NAMES.length - 1 : first]!;
}

/** Brings together a level from sentences and a level from free writing or speech. The middle is taken, and where there is no middle the free one leads. */
export function together(sentences: LevelName, free: LevelName | null): LevelName {
  if (free === null) return sentences;
  const [a, b] = [NAMES.indexOf(sentences), NAMES.indexOf(free)];
  const middle = (a + b) / 2;
  return NAMES[b > a ? Math.ceil(middle) : Math.floor(middle)]!;
}

/** Where a learner begins: at the weakest skill, but never more than one level below the next weakest. */
export function beginsAt(levels: PlacementLevels): LevelName {
  const [weakest, next] = Object.values(levels)
    .map((l) => NAMES.indexOf(l))
    .sort((a, b) => a - b);
  return NAMES[Math.max(weakest!, next! - 1)]!;
}

// ---------- Scores for each kind of task, easiest level first ----------

const tried = <T>(given: Partial<Record<LevelName, T>>, score: (level: LevelName, answer: T) => number | null | undefined): Tried =>
  Object.fromEntries(NAMES.flatMap((l) => (given[l] === undefined ? [] : [[l, score(l, given[l]!)]])).filter(([, s]) => s !== undefined));

const choices = (asked: PackPlacement['passages'], given: PlacementEvidence['passages']): Tried =>
  tried(given, (level, chosen) => (chosen.every((c) => c === null) ? null : mean(asked[level].questions.map((q, i) => (chosen[i] === q.answer ? 1 : 0)))));
const dictated = (p: PackPlacement, e: PlacementEvidence): Tried => tried(e.dictation, (level, text) => (text.trim() ? kept(p.dictation[level], text, true) : null));
/** A level counts once every sentence of it has been repeated. */
const repeated = (p: PackPlacement, e: PlacementEvidence): Tried =>
  tried(e.repeats, (level, list) => (list.length === p.repeats[level].length ? mean(list.map((r, i) => kept(p.repeats[level][i]!, r.heard))) : undefined));
/** Translations are graded later, all together, so here one counts if anything was written. */
const translated = (e: PlacementEvidence): Tried => tried(e.translations, (_level, texts) => (texts.some((t) => t.trim()) ? 1 : null));

/** The share of each level's words that are known. Claiming invented words lowers it, since some of the claims are then guesses. */
export function wordScores(p: PackPlacement, marked: string[]): number[] {
  const share = (words: string[]) => words.filter((w) => marked.includes(w)).length / words.length;
  const guessed = share(p.invented);
  return NAMES.map((l) => (guessed >= 1 ? 0 : Math.max(0, (share(p.words[l]) - guessed) / (1 - guessed))));
}

const both = (a: number[], b: number[]): number[] => NAMES.map((_, i) => (a[i]! + b[i]!) / 2);

export const readingScores = (p: PackPlacement, e: PlacementEvidence): number[] => both(wordScores(p, e.words ?? []), ladder(choices(p.passages, e.passages)));
export const listeningScores = (p: PackPlacement, e: PlacementEvidence): number[] => both(ladder(choices(p.recordings, e.recordings)), ladder(dictated(p, e)));
export const repeatScores = (p: PackPlacement, e: PlacementEvidence): number[] => ladder(repeated(p, e));

// ---------- What comes next ----------

export const emptyEvidence = (): PlacementEvidence => ({ words: null, passages: {}, recordings: {}, dictation: {}, translations: {}, message: null, repeats: {}, talked: false });

export function nextStep(p: PackPlacement, e: PlacementEvidence): PlacementStep {
  if (e.words === null) return { kind: 'words' };

  const start = startsAt(p, e);
  const series = [
    ['passage', choices(p.passages, e.passages)],
    ['recording', choices(p.recordings, e.recordings)],
    ['dictation', dictated(p, e)],
    ['translation', translated(e)],
  ] as const;
  for (const [kind, scores] of series) {
    const level = nextLevel(scores, start);
    if (level) return { kind, level };
  }

  // Someone who could not write a sentence is not asked for five, nor someone who could not repeat one for a conversation.
  const wrote = Object.values(e.translations).some((texts) => texts.some((t) => t.trim()));
  if (wrote && e.message === null) return { kind: 'message' };
  const spoken = repeated(p, e);
  const level = nextLevel(spoken, start);
  if (level) return { kind: 'repeat', level, index: e.repeats[level]?.length ?? 0 };
  if (Object.values(spoken).some((s) => (s ?? 0) >= KNOWN) && !e.talked) return { kind: 'talk' };
  return { kind: 'result' };
}

/** Adds an answer to the evidence. An answer to anything but the present step is ignored, as when a button is pressed twice. */
export function withAnswer(p: PackPlacement, e: PlacementEvidence, answer: PlacementAnswer): PlacementEvidence {
  const step = nextStep(p, e);
  if (step.kind !== answer.kind || ('level' in step && 'level' in answer && step.level !== answer.level)) return e;
  switch (answer.kind) {
    case 'words':
      return { ...e, words: answer.words };
    case 'passage':
      return { ...e, passages: { ...e.passages, [answer.level]: answer.chosen } };
    case 'recording':
      return { ...e, recordings: { ...e.recordings, [answer.level]: answer.chosen } };
    case 'dictation':
      return { ...e, dictation: { ...e.dictation, [answer.level]: answer.text } };
    case 'translation':
      return { ...e, translations: { ...e.translations, [answer.level]: answer.texts } };
    case 'message':
      return { ...e, message: answer.text };
    case 'repeat':
      if (step.kind !== 'repeat' || step.index !== answer.index) return e;
      return { ...e, repeats: { ...e.repeats, [answer.level]: [...(e.repeats[answer.level] ?? []), answer.said] } };
    case 'talk':
      return { ...e, talked: true };
  }
}

export const PLACEMENT_PARTS = ['reading', 'listening', 'writing', 'speaking'] as const satisfies readonly PlacementPart[];

const PART_OF: Record<PlacementStep['kind'], PlacementPart | null> = {
  words: 'reading',
  passage: 'reading',
  recording: 'listening',
  dictation: 'listening',
  translation: 'writing',
  message: 'writing',
  repeat: 'speaking',
  talk: 'speaking',
  result: null,
};
export const partOf = (step: PlacementStep): PlacementPart | null => PART_OF[step.kind];

/** How far along the test is, from 0 to 1. Each kind of task has its place on the bar, since a part may take few steps or several. */
export function testProgress(step: PlacementStep): number {
  const within: Record<PlacementStep['kind'], number> = { words: 0, passage: 0.5, recording: 0, dictation: 0.5, translation: 0, message: 0.6, repeat: 0, talk: 0.5, result: 0 };
  const part = partOf(step);
  return part === null ? 1 : (PLACEMENT_PARTS.indexOf(part) + within[step.kind]) / PLACEMENT_PARTS.length;
}
