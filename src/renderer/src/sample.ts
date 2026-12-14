// Phase 1 only: sample progress so the tile bars can be judged. The engine
// replaces this in phase 2 with a value computed from the learner's own reviews.
// A language not listed here shows an empty bar.

/** Highest level reached, as a share of the way from zero to C1. */
const SAMPLE: Record<string, number> = {
  es: 0.68,
  de: 0.06,
};

export function sampleProgress(code: string): number {
  return SAMPLE[code] ?? 0;
}

/**
 * Where each level ends along the bar, as a share of the study hours to C1.
 * The levels are not equal steps: each takes more hours than the one before
 * (roughly 95, 190, 375, 550, and 750 guided hours, after Cambridge's
 * estimates), so the bands are unequal in width. Phase 2 reads these from each
 * pack's level boundaries.
 */
export const LEVELS = [
  { name: 'A1', ends: 0.13 },
  { name: 'A2', ends: 0.25 },
  { name: 'B1', ends: 0.5 },
  { name: 'B2', ends: 0.73 },
  { name: 'C1', ends: 1 },
] as const;

/** A faint tick where the A band ends and where the B band ends. */
export const BAND_TICKS = [0.25, 0.73];

/** A sentence for the bar's tooltip, such as "78% of the way to B2 proficiency". */
export function describeProgress(progress: number): string {
  if (progress <= 0) return 'Not yet started';
  let starts = 0;
  for (const level of LEVELS) {
    if (progress < level.ends) {
      const share = Math.round(((progress - starts) / (level.ends - starts)) * 100);
      return `${share}% of the way to ${level.name} proficiency`;
    }
    starts = level.ends;
  }
  return 'C1 proficiency reached';
}
