import { describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lock, Trial, unlock } from '../src/main/trial';
import { matches } from '../src/shared/answers';

const keys = { languageModel: { provider: 'anthropic', key: 'sk-secret' } };

describe('a trial', () => {
  it('opens with its code however it is typed, and with no other', () => {
    const locked = lock(keys, 'Blue Heron 42');
    expect(locked.toString('latin1')).not.toContain('sk-secret');
    expect(unlock(locked, 'blue-heron 42')).toEqual(keys);
    expect(unlock(locked, 'blue heron 43')).toBeNull();
    expect(unlock(Buffer.alloc(10), 'blue heron 42')).toBeNull();
  });

  it('is offered only where its keys are', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'trial-')), 'trial.bin');
    expect(new Trial(path).offered()).toBe(false);
    expect(new Trial(path).open('x')).toBeNull();
    writeFileSync(path, lock(keys, 'x1'));
    expect(existsSync(path)).toBe(true);
    expect(new Trial(path).open('')).toBeNull();
    expect(new Trial(path).open('X1')).toEqual(keys);
  });

  it('takes a curly apostrophe for a straight one in an answer', () => {
    expect(matches('J’ai faim', ["J'ai faim"], true)).toBe(true);
  });
});
