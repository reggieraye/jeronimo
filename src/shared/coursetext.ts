import { LEVELS, type LevelName } from './levels';
import type { CourseText, Section } from './types';

// The course text passes gradually from English into the language being
// learned. A section file says both versions wherever its level calls for it,
// as { "target": ..., "english": ... }. Short instructions that the app itself
// repeats are listed in the pack's phrases.json.

type Version = 'target' | 'english';

const isBoth = (value: object): value is Record<Version, unknown> => 'target' in value && 'english' in value && Object.keys(value).length === 2;

/** A section as it is stored, with one of its two versions chosen throughout. A rule keeps the heading of the version in the language as its id. */
export function inVersion(stored: unknown, version: Version): Section {
  const choose = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(choose);
    if (typeof value !== 'object' || value === null) return value;
    if (isBoth(value)) return value[version];
    const chosen = Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, choose(inner)]));
    const { type, heading } = value as { type?: unknown; heading?: unknown };
    if (type === 'rule' && typeof heading === 'object' && heading !== null && isBoth(heading)) chosen['id'] = heading.target;
    return chosen;
  };
  return choose(stored) as Section;
}

const from = (level: string, first: LevelName): boolean => LEVELS.findIndex((l) => l.name === level) >= LEVELS.findIndex((l) => l.name === first);

/** Short instructions that are repeated often change to the language at A2. One the pack does not list stays in English. */
export function instructionIn(phrases: Record<string, string>, english: string, level: string, text: CourseText): string {
  return text === 'gradual' && from(level, 'A2') ? (phrases[english] ?? english) : english;
}

/** The explanations given with corrections change to the language at B2. Returns the language to explain in. */
export function explanationsIn(language: string, level: string, text: CourseText): string {
  return text === 'gradual' && from(level, 'B2') ? language : 'English';
}
