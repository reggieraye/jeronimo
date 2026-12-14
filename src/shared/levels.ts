/**
 * Where each level ends along a progress bar, as a share of the study hours to
 * C1. The levels are not equal steps: each takes more hours than the one before
 * (roughly 95, 190, 375, 550, and 750 guided hours, after Cambridge's
 * estimates), so the bands are unequal in width.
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

/**
 * Places a count of mastered items on the bar. `planned` gives, for each level
 * in order, how many items the finished course holds by the end of that level.
 */
export function barPosition(mastered: number, planned: { name: string; items: number }[]): number {
  let startCount = 0;
  let startAt = 0;
  for (const level of LEVELS) {
    const endCount = planned.find((p) => p.name === level.name)?.items;
    if (endCount === undefined || endCount <= startCount) continue;
    if (mastered < endCount) {
      return startAt + ((mastered - startCount) / (endCount - startCount)) * (level.ends - startAt);
    }
    startCount = endCount;
    startAt = level.ends;
  }
  return planned.length > 0 && mastered >= startCount && startCount > 0 ? startAt : 0;
}
