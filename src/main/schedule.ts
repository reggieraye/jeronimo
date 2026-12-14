import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type FSRS, type Grade } from 'ts-fsrs';
import type { StudyMode } from '../shared/types';
import type { ItemStateRow } from './store';

// The scheduler is FSRS, the open-source algorithm used in Anki. This file is
// the only place that touches the library, so it can be replaced or upgraded
// without changing the engine.

/** The recall probability at which a review falls due. Lower in term, so the review load drops. */
export const TARGET_RETENTION: Record<StudyMode, number> = { break: 0.9, term: 0.8 };

/** An item counts toward the progress bar once it would be recalled for this many days. */
export const MASTERED_STABILITY_DAYS = 30;

export { Rating };
export type { Grade };

const schedulers = new Map<string, FSRS>();

/** `weights` are the learner's fitted scheduler weights, when there are any; they carry across languages. */
function scheduler(retention: number, weights?: number[]): FSRS {
  const key = `${retention}:${weights?.join(',') ?? ''}`;
  let found = schedulers.get(key);
  if (!found) {
    // Fuzz is off so that the same history always gives the same schedule.
    // Short-term steps are off: a missed card returns within the session instead.
    found = fsrs(generatorParameters({ request_retention: retention, enable_fuzz: false, enable_short_term: false, ...(weights ? { w: weights } : {}) }));
    schedulers.set(key, found);
  }
  return found;
}

function toCard(row: ItemStateRow): Card {
  if (!row.last_review) return createEmptyCard(new Date(row.introduced_at));
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: 0,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    last_review: new Date(row.last_review),
  } as Card;
}

/** The chance the learner would recall this item now. An item never reviewed counts as 0. */
export function retrievability(row: ItemStateRow, now: Date, weights?: number[]): number {
  if (!row.last_review) return 0;
  return scheduler(0.9, weights).retrievability(toCard(row), now);
}

/** The item's state after a review with the given rating. */
export function review(row: ItemStateRow, rating: Grade, now: Date, mode: StudyMode, weights?: number[]): ItemStateRow {
  const { card } = scheduler(TARGET_RETENTION[mode], weights).next(toCard(row), now, rating);
  return {
    ...row,
    state: card.state,
    stability: card.stability,
    difficulty: card.difficulty,
    due: card.due.toISOString(),
    last_review: now.toISOString(),
    reps: card.reps,
    lapses: card.lapses,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
  };
}
