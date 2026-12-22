import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadPacks } from '../src/main/packs';
import { Landing } from '../src/renderer/src/screens/Landing';
import { LanguageEditor, RemovalNote } from '../src/renderer/src/screens/LanguageEditor';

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

describe('removing a language', () => {
  const loaded = loadPacks(join(__dirname, '..', 'packs'));

  it('says what will be lost, and offers the download', () => {
    const html = renderToStaticMarkup(<RemovalNote name="Polish" onDownload={() => {}} />);
    expect(html).toContain('Removing Polish deletes your progress in it. Download your data first if you want to keep it.');
    expect(html).toContain('>Download</button>');
  });

  it('says nothing until the learner asks to remove a language', () => {
    const html = renderToStaticMarkup(<LanguageEditor packs={loaded} enrollments={[{ code: 'pl', variant: 'pl' }]} onChange={() => {}} confirmRemoval withWork={['pl']} onDownload={() => {}} />);
    expect(html).toContain('>Remove</button>');
    expect(html).not.toContain('deletes your progress');
  });
});
