import type { LoadedPack } from '../src/shared/types';

/**
 * The packs with German cut down to one written section, "The Gender of Nouns".
 * Tests of the engine need a small course that does not change when a section is written.
 */
export function withOneGermanSection(packs: LoadedPack[], id = 'nouns-and-gender'): LoadedPack[] {
  return packs.map((pack) => {
    if (pack.manifest.code !== 'de') return pack;
    const small = structuredClone(pack);
    const file = `sections/${id}.json`;
    for (const level of small.manifest.course ?? []) {
      // A review test is left out altogether, so that the course keeps the length the tests count on.
      for (const unit of level.units) {
        unit.sections = unit.sections.filter((s) => !s.file?.endsWith('-review.json')).map((s) => (s.file && s.file !== file ? { title: s.title } : s));
      }
    }
    small.sections = small.sections.filter((s) => s.id === id);
    small.sectionsInEnglish = small.sectionsInEnglish.filter((s) => s.id === id);
    small.items = small.items.filter((i) => i.section === id);
    return small;
  });
}
