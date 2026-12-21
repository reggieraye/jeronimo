import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { loadPacks } from '../src/main/packs';
import { readAloud } from '../src/main/trial';
import { matches } from '../src/shared/answers';

describe('recordings that travel with the app', () => {
  it('cover the placement test and every listening page', () => {
    const spanish = loadPacks(join(__dirname, '..', 'packs')).find((p) => p.manifest.code === 'es')!;
    const lines = readAloud(spanish);
    expect(lines.length).toBeGreaterThan(30);
    expect(lines.map(([text]) => text)).toContain(spanish.placement!.dictation.B1);
  });

  it('takes a curly apostrophe for a straight one in an answer', () => {
    expect(matches('J’ai faim', ["J'ai faim"], true)).toBe(true);
  });
});
