// Phase 1 only: sample progress so the tile bars can be judged. The engine
// replaces this in phase 2 with values computed from the learner's own reviews.
// A language not listed here shows an empty bar.

export interface TileProgress {
  /** Highest level reached, as a share of the way from zero to C1. */
  level: number;
  /** Current retention, as a share of that level. */
  retention: number;
}

const SAMPLE: Record<string, TileProgress> = {
  es: { level: 0.68, retention: 0.86 },
  de: { level: 0.06, retention: 1 },
};

export function sampleProgress(code: string): TileProgress {
  return SAMPLE[code] ?? { level: 0, retention: 0 };
}
