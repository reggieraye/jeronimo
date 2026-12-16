/**
 * The levels in order. Each takes an equal fifth of a progress bar. They are not
 * equal in hours, but a bar cut evenly can be read at a glance, and it reads the
 * same way for a learner who begins at B2 as for one who begins at A1.
 */
export const LEVELS = [{ name: 'A1' }, { name: 'A2' }, { name: 'B1' }, { name: 'B2' }, { name: 'C1' }] as const;

/** A faint tick between each level and the next. */
export const LEVEL_TICKS = LEVELS.slice(1).map((_, i) => (i + 1) / LEVELS.length);

/** The level a position on the bar falls in, or null for a course not yet begun. */
export function levelAt(progress: number): string | null {
  if (progress <= 0) return null;
  // The small allowance keeps a level just completed from being lost to rounding.
  return LEVELS[Math.min(LEVELS.length - 1, Math.floor(progress * LEVELS.length + 1e-9))]!.name;
}

/** The bar in words, for a reader who cannot see it. */
export function describeProgress(progress: number): string {
  const level = levelAt(progress);
  if (level === null) return 'Not yet started';
  return progress >= 1 ? 'Level C1, completed' : `Level ${level}`;
}

/**
 * Places a count of mastered items on the bar. `planned` gives, for each level
 * in order, how many items the finished course holds by the end of that level.
 */
export function barPosition(mastered: number, planned: { name: string; items: number }[]): number {
  let before = 0;
  let position = 0;
  for (const [index, level] of LEVELS.entries()) {
    const after = planned.find((p) => p.name === level.name)?.items;
    if (after === undefined || after <= before) continue;
    position = (index + Math.min(1, (mastered - before) / (after - before))) / LEVELS.length;
    if (mastered < after) break;
    before = after;
  }
  return Math.max(0, position);
}
