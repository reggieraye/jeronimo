import { matches } from '../shared/answers';
import { locate } from '../shared/course';
import { explanationsIn } from '../shared/coursetext';
import { answerPlaces, type AnswerPlace } from '../shared/places';
import type { AnswerError, Attempt, LoadedPack, Section, SectionAnswers, TestResult } from '../shared/types';
import type { Engine } from './engine';
import { readAnswers, settle, type Grade } from './grading';
import type { Services } from './services';
import { ServiceError } from './services/types';
import type { AttemptRow, Store } from './store';

/** A composition counts for as much as this many short answers. */
export const COMPOSITION_WEIGHT = 3;

/**
 * Keeps and grades the learner's answers. An answer is always stored first. If
 * it cannot be graded now, for want of a key or a connection, it waits.
 */
export class Assessor {
  /** Sections being graded, so that one answer is never sent twice. */
  private grading = new Map<string, Promise<string | undefined>>();

  constructor(
    private store: Store,
    private packs: () => LoadedPack[],
    private services: Services,
    private engine: Engine,
  ) {}

  private find(code: string, sectionId: string): { pack: LoadedPack; section: Section; places: Map<string, AnswerPlace> } {
    const pack = this.packs().find((p) => p.manifest.code === code);
    const section = pack?.sections.find((s) => s.id === sectionId);
    if (!pack || !section) throw new Error(`No section "${sectionId}" in "${code}"`);
    return { pack, section, places: new Map(answerPlaces(section).map((p) => [p.place, p])) };
  }

  answers(profileId: number, code: string, sectionId: string): SectionAnswers {
    const { places, section } = this.find(code, sectionId);
    // An answer to a prompt that has since left the pack is kept in the database and not shown.
    const rows = this.store.attempts(profileId, code, sectionId).filter((r) => places.get(r.place)?.prompt === r.prompt);
    const attempts = rows.map(
      (r): Attempt => ({
        id: r.id,
        place: r.place,
        answer: r.answer,
        grade: r.grade,
        corrected: r.corrected,
        errors: r.errors ? (JSON.parse(r.errors) as AnswerError[]) : [],
        disputed: r.disputed === 1,
      }),
    );
    return { attempts, test: this.test(profileId, attempts, places, section.passMark ?? 0) };
  }

  /** The score is the share of the test that is right, leaving out disputed answers. */
  private test(profileId: number, attempts: Attempt[], places: Map<string, AnswerPlace>, least: number): TestResult | null {
    const taken = attempts.filter((a) => places.get(a.place)!.test);
    if (taken.length === 0) return null;
    const counted = taken.filter((a) => !a.disputed);
    if (counted.some((a) => a.grade === null)) return { score: null, passed: null };
    let earned = 0;
    let possible = 0;
    for (const attempt of counted) {
      const weight = places.get(attempt.place)!.long ? COMPOSITION_WEIGHT : 1;
      earned += weight * attempt.grade!;
      possible += weight;
    }
    const score = possible === 0 ? 1 : earned / possible;
    // Compared as the whole percentage the learner is shown. A section may ask for more than the learner's own threshold, never for less.
    return { score, passed: Math.round(score * 100) >= Math.max(least, this.store.profile(profileId).passMark) };
  }

  /** Stores the answers given, by place, and then grades whatever is waiting. */
  async submit(profileId: number, code: string, sectionId: string, given: Record<string, string>, now: Date): Promise<SectionAnswers> {
    const { places } = this.find(code, sectionId);
    for (const [place, answer] of Object.entries(given)) {
      const asked = places.get(place);
      if (!asked) throw new Error(`No question at "${place}"`);
      this.store.addAttempt(profileId, code, sectionId, { place, prompt: asked.prompt, answer: answer.trim(), attempted_at: now.toISOString() });
    }
    return this.gradeWaiting(profileId, code, sectionId, now);
  }

  async gradeWaiting(profileId: number, code: string, sectionId: string, now: Date): Promise<SectionAnswers> {
    const key = `${profileId} ${code} ${sectionId}`;
    // A request made while another is running waits its turn, then picks up anything stored in between.
    const before = this.grading.get(key);
    const run = (async () => {
      await before;
      return this.grade(profileId, code, sectionId, now);
    })();
    this.grading.set(key, run);
    try {
      const problem = await run;
      return { ...this.answers(profileId, code, sectionId), ...(problem ? { problem } : {}) };
    } finally {
      if (this.grading.get(key) === run) this.grading.delete(key);
    }
  }

  /** Grades every waiting answer it can. Returns the reason if any are left. */
  private async grade(profileId: number, code: string, sectionId: string, now: Date): Promise<string | undefined> {
    const { pack, places } = this.find(code, sectionId);
    const waiting = this.store
      .attempts(profileId, code, sectionId)
      .filter((r) => r.grade === null && places.get(r.place)?.prompt === r.prompt)
      .map((row) => ({ row, asked: places.get(row.place)! }));

    const open: typeof waiting = [];
    for (const entry of waiting) {
      const { row, asked } = entry;
      if (!row.answer) this.keep(profileId, code, row, asked, missed(asked), now);
      else if (matches(row.answer, asked.answers, asked.inTarget)) this.keep(profileId, code, row, asked, RIGHT, now);
      else if (asked.fixed) this.keep(profileId, code, row, asked, missed(asked), now);
      else open.push(entry);
    }

    const level = locate(pack, sectionId)?.level ?? 'A1';
    const { strictness, courseText } = this.store.profile(profileId);
    let problem: string | undefined;
    // Compositions have their own rubric, so each kind is one call.
    for (const group of [open.filter((e) => !e.asked.long), open.filter((e) => e.asked.long)]) {
      if (group.length === 0) continue;
      try {
        const readings = await this.services.call(profileId, 'languageModel', (model) =>
          readAnswers(
            model,
            pack.manifest.name,
            level,
            group.map(({ row, asked }) => ({
              instruction: asked.instruction,
              prompt: asked.prompt,
              answer: row.answer,
              samples: asked.answers,
              long: asked.long,
            })),
            explanationsIn(pack.manifest.name, level, courseText),
          ),
        );
        group.forEach(({ row, asked }, i) => this.keep(profileId, code, row, asked, settle(readings[i]!, strictness), now));
      } catch (error) {
        if (!(error instanceof ServiceError)) throw error;
        problem =
          error.kind === 'noKey'
            ? 'Your answers are kept, and will be graded when a language model key has been entered in Settings.'
            : `${error.message} Your answers are kept, and will be graded the next time you open this section.`;
      }
    }

    const { test } = this.answers(profileId, code, sectionId);
    if (test) this.store.saveTestScore(profileId, code, sectionId, test.score);
    // Only a test graded just now moves the learner on. One passed long ago does not, when its section is being studied again.
    if (test?.passed && waiting.some(({ asked }) => asked.test)) this.engine.passed(profileId, code, sectionId);
    return problem;
  }

  private keep(profileId: number, code: string, row: AttemptRow, asked: AnswerPlace, grade: Grade, now: Date): void {
    this.store.gradeAttempt(row.id, {
      grade: grade.grade,
      corrected: grade.corrected,
      errors: JSON.stringify(grade.errors),
      rubric_scores: grade.rubric ? JSON.stringify(grade.rubric) : null,
    });
    // What was missed on a test comes back in the reviews.
    if (asked.test && grade.grade < 1) this.engine.miss(profileId, code, asked.items, asked.prompt, row.answer, now);
  }

  /** Sets a grade aside at the learner's word. The answer, its grade, and the dispute are all kept. */
  dispute(profileId: number, code: string, sectionId: string, attemptId: number): SectionAnswers {
    this.store.disputeAttempt(profileId, attemptId);
    const answers = this.answers(profileId, code, sectionId);
    if (answers.test) this.store.saveTestScore(profileId, code, sectionId, answers.test.score);
    const disputed = answers.attempts.find((a) => a.id === attemptId);
    if (answers.test?.passed && disputed && this.find(code, sectionId).places.get(disputed.place)!.test) this.engine.passed(profileId, code, sectionId);
    return answers;
  }
}

const RIGHT: Grade = { grade: 1, corrected: null, errors: [], rubric: null };

/** The grade of an answer that is blank, or is not one of the only answers allowed. */
function missed(asked: AnswerPlace): Grade {
  return { grade: 0, corrected: asked.answers[0] ?? null, errors: [], rubric: null };
}
