import { outline } from '../shared/course';
import type { LanguageScores, LoadedPack, PlacementResult } from '../shared/types';
import type { Store } from './store';

/** A course has a score once this many of its sections have been tested. Fewer say little about the whole. */
export const SECTIONS_FOR_COURSE_SCORE = 3;

const mean = (list: number[]): number => list.reduce((sum, n) => sum + n, 0) / list.length;

/**
 * What the learner's tests and conversations add up to, for each language that
 * has any. A unit's score is the average of its section tests, and a course's is
 * the average of all of them. A test taken again counts as it last stood.
 */
export function scores(store: Store, packs: LoadedPack[], profileId: number): LanguageScores[] {
  return store.profile(profileId).enrollments.flatMap(({ code }): LanguageScores[] => {
    const pack = packs.find((p) => p.manifest.code === code);
    if (!pack) return [];
    const tests = new Map(
      store.sectionProgress(profileId, code).flatMap((row): [string, number][] => (row.test_score === null ? [] : [[row.section_id, row.test_score]])),
    );
    const units = outline(pack).flatMap((level) =>
      level.units.flatMap((unit) => {
        const marks = unit.sections.flatMap((s) => (s.id !== null && tests.has(s.id) ? [tests.get(s.id)!] : []));
        return marks.length > 0 ? [{ level: level.level, number: unit.number, title: unit.title, score: mean(marks), marks }] : [];
      }),
    );
    const all = units.flatMap((u) => u.marks);

    const conversations = new Map<number, { at: string; turns: number[] }>();
    for (const turn of store.pronunciations(profileId, code)) {
      const entry = conversations.get(turn.conversation_id) ?? { at: turn.started_at, turns: [] };
      entry.turns.push((JSON.parse(turn.pronunciation) as { score: number }).score);
      conversations.set(turn.conversation_id, entry);
    }
    const pronunciation = [...conversations.values()].map(({ at, turns }) => ({ at, score: Math.round(mean(turns)) }));

    const test = store.placements(profileId, code).findLast((t) => t.result !== null);
    const placement = test ? { at: test.finished_at!, levels: (JSON.parse(test.result!) as PlacementResult).levels } : null;

    if (all.length === 0 && pronunciation.length === 0 && !placement) return [];
    return [
      {
        code,
        course: all.length >= SECTIONS_FOR_COURSE_SCORE ? mean(all) : null,
        units: units.map(({ marks: _marks, ...unit }) => unit),
        placement,
        pronunciation,
      },
    ];
  });
}
