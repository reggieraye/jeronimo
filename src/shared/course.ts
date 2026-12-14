import type { LoadedPack, PackManifest } from './types';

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
        return { title: section?.title ?? ref.title, id: section?.id ?? null };
      }),
    })),
  }));
}

export interface Place {
  level: string;
  unit: number;
  unitTitle: string;
}

/** The level and unit a section belongs to. */
export function locate(pack: LoadedPack, sectionId: string): Place | null {
  for (const level of outline(pack)) {
    for (const unit of level.units) {
      if (unit.sections.some((s) => s.id === sectionId)) return { level: level.level, unit: unit.number, unitTitle: unit.title };
    }
  }
  return null;
}

/** "Level A1, Unit 2", as it is written wherever the app says where a section sits. */
export function placeName(place: Place): string {
  return `Level ${place.level}, Unit ${place.unit}`;
}
