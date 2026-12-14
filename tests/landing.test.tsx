import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadPacks } from '../src/main/packs';
import { Landing } from '../src/renderer/src/screens/Landing';

describe('landing page', () => {
  // Deliberately not alphabetical: tiles follow the order the learner added the languages.
  const loaded = loadPacks(join(__dirname, '..', 'packs'));
  const packs = ['es', 'de', 'ru'].map((code) => loaded.find((p) => p.manifest.code === code)!);
  const html = renderToStaticMarkup(<Landing packs={packs} onOpen={() => {}} onSettings={() => {}} />);

  it('draws one tile per language pack, each in its own ink', () => {
    for (const pack of packs) {
      expect(html).toContain(`>${pack.manifest.name}</div>`);
      expect(html).toContain(`--ink:${pack.manifest.palette.ink}`);
      expect(html).toContain(`pack://${pack.manifest.code}/art/`);
    }
    expect(html.match(/class="tile"/g)).toHaveLength(packs.length);
  });

  it('keeps the tiles in the order given', () => {
    const order = packs.map((p) => html.indexOf(`>${p.manifest.name}</div>`));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((at) => at >= 0)).toBe(true);
  });

  it('shows no score, count, or percentage', () => {
    const text = html.replace(/<[^>]+>/g, ' ');
    expect(text).not.toMatch(/\d+\s*%|\bscore\b|\bstreak\b/i);
  });
});
