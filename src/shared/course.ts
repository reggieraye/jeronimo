import { LEVELS, type LevelName } from './levels';
import { isReviewTest, type LoadedPack, type PackManifest } from './types';

// A course is divided into levels, each level into units, and each unit into
// sections. The pack's manifest lists them in order; these helpers read that list.

/** The files of the sections written so far, in course order. */
export function sectionFiles(manifest: PackManifest): string[] {
  return (manifest.course ?? []).flatMap((level) => level.units.flatMap((unit) => unit.sections.flatMap((s) => (s.file ? [s.file] : []))));
}

export interface OutlineSection {
  title: string;
  /** The id of the section, or null while it is still to be written. */
  id: string | null;
  draft: boolean;
  /** True for the review test that closes a unit. */
  review: boolean;
}
export interface OutlineUnit {
  /** Counted from 1 within the level. */
  number: number;
  title: string;
  sections: OutlineSection[];
}
export interface OutlineLevel {
  level: string;
  units: OutlineUnit[];
}

/** The course as the contents page shows it. A written section takes the title in its own file. */
export function outline(pack: LoadedPack): OutlineLevel[] {
  let next = 0;
  return (pack.manifest.course ?? []).map((level) => ({
    level: level.level,
    units: level.units.map((unit, index) => ({
      number: index + 1,
      title: unit.title,
      sections: unit.sections.map((ref) => {
        const section = ref.file ? pack.sections[next++] : undefined;
        return { title: section?.title ?? ref.title, id: section?.id ?? null, draft: ref.draft ?? false, review: section ? isReviewTest(section) : false };
      }),
    })),
  }));
}

export interface Place {
  level: string;
  unit: number;
  unitTitle: string;
  /** How many units the level has. */
  units: number;
  /** Where the lesson stands in its unit, from 1, and how many lessons the unit has. The review test is not a lesson, and stands at 0. */
  lesson: number;
  lessons: number;
}

/** The level and unit a section belongs to. */
export function locate(pack: LoadedPack, sectionId: string): Place | null {
  for (const level of outline(pack)) {
    for (const unit of level.units) {
      const index = unit.sections.findIndex((s) => s.id === sectionId);
      if (index >= 0) {
        const lessons = unit.sections.filter((s) => !s.review);
        const lesson = lessons.findIndex((s) => s.id === sectionId) + 1;
        return { level: level.level, unit: unit.number, unitTitle: unit.title, units: level.units.length, lesson, lessons: lessons.length };
      }
    }
  }
  return null;
}

/** True for the section that closes a whole course: the last one of the last level, with every section before it written. */
export function closesCourse(pack: LoadedPack, sectionId: string): boolean {
  const levels = outline(pack);
  const last = levels.at(-1);
  const sections = levels.flatMap((l) => l.units.flatMap((u) => u.sections));
  return last?.level === LEVELS.at(-1)!.name && sections.every((s) => s.id !== null) && sections.at(-1)?.id === sectionId;
}

/** "Level A1, Unit 2", as it is written wherever the app says where a section sits. */
export function placeName(place: Place): string {
  return `Level ${place.level}, Unit ${place.unit}`;
}

// ---------- The learner's place ----------

/**
 * The learner's one place in a course, as it is stored: "level:B1" for the start
 * of a level, "section:ID" for a section, or "after:ID" for whatever follows a
 * section that was finished. None of them names a section still to be written,
 * so a place stays good while a course is being written around it.
 */
export const startOf = (level: LevelName): string => `level:${level}`;
export const placeAt = (sectionId: string): string => `section:${sectionId}`;
export const placeAfter = (sectionId: string): string => `after:${sectionId}`;

export interface Standing {
  level: LevelName;
  /** How far along the bar, from 0 to 1. A level is a fifth of it, and each section an equal share of that fifth. */
  bar: number;
  /** How much of the bar the next section takes up. */
  share: number;
  /** The section to study next, or null while it is still to be written. */
  next: string | null;
  /** The written sections before the place, finished or skipped. */
  behind: string[];
  /** True once the place is past the end of the last level. */
  complete: boolean;
}

/** Everything the app shows about progress, worked out from the place. */
export function standing(pack: LoadedPack, place: string): Standing {
  const written = outline(pack);
  const levels = LEVELS.map(({ name }) => (written.find((l) => l.level === name)?.units ?? []).flatMap((u) => u.sections.map((s) => s.id)));
  const [kind, id] = [place.slice(0, place.indexOf(':')), place.slice(place.indexOf(':') + 1)];

  // A place that names something no longer in the pack falls back to the start of the course.
  let level = Math.max(0, kind === 'level' ? LEVELS.findIndex((l) => l.name === id) : levels.findIndex((ids) => ids.includes(id)));
  let at = kind === 'level' ? 0 : Math.max(0, levels[level]!.indexOf(id));
  if (kind === 'after' && levels[level]!.includes(id)) at += 1;
  if (at > 0 && at >= levels[level]!.length) {
    level += 1;
    at = 0;
  }
  const complete = level >= LEVELS.length;
  const here = levels[level] ?? [];
  const isWritten = (s: string | null): s is string => s !== null;
  return {
    level: LEVELS[Math.min(level, LEVELS.length - 1)]!.name,
    bar: complete ? 1 : (level + (here.length > 0 ? at / here.length : 0)) / LEVELS.length,
    share: here.length > 0 ? 1 / here.length / LEVELS.length : 0,
    // Sections still to be written are passed over, but a level is never passed over for want of its sections.
    next: here.slice(at).find(isWritten) ?? null,
    behind: [...levels.slice(0, level).flat(), ...here.slice(0, at)].filter(isWritten),
    complete,
  };
}
