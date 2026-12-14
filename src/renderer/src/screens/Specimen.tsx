import { useState, type ReactNode } from 'react';
import type { LoadedPack, Palette } from '../../../shared/types';
import { applyTypeChoice, OCHRE, OCHRE_SCALE, paletteVars, readTypeChoice, TYPE_CHOICES, type TypeChoice } from '../theme';

interface Level {
  name: string;
  usedFor: string;
  sample: (cyrillic: boolean) => ReactNode;
}

const LEVELS: Level[] = [
  {
    name: 'Logotype',
    usedFor: 'The name Jeronimo. Pinyon Script stands in for the final mark.',
    sample: () => <span className="t-logotype" style={{ fontSize: 56 }}>Jeronimo</span>,
  },
  {
    name: 'Section title',
    usedFor: 'The name of a section or a setup page. 40 px, roman.',
    sample: () => <p className="t-section-title">Every noun has a gender</p>,
  },
  {
    name: 'Language name',
    usedFor: 'The name of a language on its tile. 28 px, roman.',
    sample: (c) => <p className="t-language-name">{c ? 'Russian' : 'German'}</p>,
  },
  {
    name: 'Part heading',
    usedFor: 'The eight parts of a section. 17 px small capitals, widely spaced, in the ink.',
    sample: () => <p className="t-part-heading">Grammar</p>,
  },
  {
    name: 'Rule heading',
    usedFor: 'The name of one grammar rule. 22 px italic: the only italic.',
    sample: () => <p className="t-rule-heading">The indefinite article</p>,
  },
  {
    name: 'Body',
    usedFor: 'Explanation in English. 18 px on a 28 px line, about 66 characters wide.',
    sample: () => (
      <p className="t-body">
        Every German noun is masculine, feminine or neuter. The gender seldom follows from the meaning, so it is learned with the noun.
      </p>
    ),
  },
  {
    name: 'Target display',
    usedFor: 'Headwords and paradigm cells. 26 px. Added to the spec’s seven levels.',
    sample: (c) =>
      c ? (
        <p className="t-target-display">стол, столы́</p>
      ) : (
        <p className="t-target-display">
          <span className="strong">der</span> Tisch, <span className="strong">die</span> Tische
        </p>
      ),
  },
  {
    name: 'Target text',
    usedFor: 'Anything in the language being learned. 20 px, full-strength ink.',
    sample: (c) => (
      <p className="t-target">
        {c ? 'Это дом. Дом маленький. Здесь мать и семь детей.' : 'Das ist ein Haus. Das Haus ist klein. Die Tür ist offen, aber die Fenster sind groß.'}
      </p>
    ),
  },
  {
    name: 'Gloss',
    usedFor: 'Translations and notes. 14 px serif, or 13 px sans.',
    sample: (c) => <p className="t-gloss">{c ? 'This is a house. The house is small.' : 'cupboard, wardrobe · The table is old.'}</p>,
  },
  {
    name: 'Label',
    usedFor: 'Rail headings, table headings, field names, credits. 17 px small capitals with weight, over a hairline.',
    sample: () => <p className="t-label ruled" style={{ maxWidth: 220 }}>Masculine · Several</p>,
  },
  {
    name: 'Rail item',
    usedFor: 'The parts listed in the rail. 15 px. The current part takes the ink and weight, not size.',
    sample: () => (
      <div style={{ maxWidth: 208 }}>
        <div className="rail-item t-rail">Plate: Saint Jerome in his study</div>
        <div className="rail-item t-rail now">Grammar: every German noun has one of three genders, shown by its article</div>
      </div>
    ),
  },
  {
    name: 'Action',
    usedFor: 'The one button that moves forward, and quiet links.',
    sample: () => (
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        <span className="action">Continue</span>
        <span className="quiet">Settings</span>
      </div>
    ),
  },
];

const PALETTE_NAMES: { key: keyof Palette; name: string }[] = [
  { key: 'paper', name: 'Paper' },
  { key: 'tint', name: 'Tint' },
  { key: 'rule', name: 'Rule' },
  { key: 'ink', name: 'Ink' },
  { key: 'contrast', name: 'Contrast' },
];

export function Specimen({ packs, onBack }: { packs: LoadedPack[]; onBack: () => void }) {
  const [choice, setChoice] = useState<TypeChoice>(readTypeChoice());
  const [themeCode, setThemeCode] = useState('ochre');

  const pack = packs.find((p) => p.manifest.code === themeCode);
  const palette = pack?.manifest.palette ?? OCHRE;
  const cyrillic = pack?.manifest.script === 'Cyrillic';

  const choose = (next: TypeChoice) => {
    applyTypeChoice(next);
    setChoice(next);
  };

  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <button className="t-logotype" onClick={onBack}>
            Jeronimo
          </button>
          <button className="quiet" onClick={onBack}>
            Settings
          </button>
        </div>

        <div className="specimen">
          <h1 className="t-section-title">Font specimen</h1>

          <div className="settings-group">
            <h2 className="t-label ruled">Typeface</h2>
            <div className="specimen-controls">
              {TYPE_CHOICES.map((option) => (
                <label key={option.id} className="t-body">
                  <input type="radio" name="type" checked={choice === option.id} onChange={() => choose(option.id)} />
                  {option.label}
                </label>
              ))}
            </div>
            <p className="t-gloss">The choice applies to the whole app until you change it, so you can read a section under each.</p>
          </div>

          <div className="settings-group">
            <h2 className="t-label ruled">Paper and ink</h2>
            <div className="specimen-controls">
              {[{ code: 'ochre', name: 'Outside a language' }, ...packs.map((p) => ({ code: p.manifest.code, name: p.manifest.name }))].map(
                (option) => (
                  <label key={option.code} className="t-body">
                    <input type="radio" name="theme" checked={themeCode === option.code} onChange={() => setThemeCode(option.code)} />
                    {option.name}
                  </label>
                ),
              )}
            </div>
          </div>

          <div className="theme specimen-sheet" style={{ ...paletteVars(palette), minHeight: 0 }}>
            <table className="specimen-table">
              <thead>
                <tr>
                  <th className="t-label">Level</th>
                  <th className="t-label">Used only for</th>
                  <th className="t-label">Specimen</th>
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((level) => (
                  <tr key={level.name}>
                    <td className="t-body">{level.name}</td>
                    <td className="t-gloss">{level.usedFor}</td>
                    <td>{level.sample(cyrillic)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="settings-group" style={{ marginTop: 36 }}>
              <h2 className="t-label ruled">{pack ? `${pack.manifest.name} palette` : 'Ochre, from wheat to goldenrod'}</h2>
              <div className="swatches">
                {(pack
                  ? PALETTE_NAMES.map(({ key, name }) => ({ name, hex: palette[key] }))
                  : OCHRE_SCALE
                ).map((swatch, index) => (
                  <div key={swatch.name} style={{ background: swatch.hex, color: index >= 3 ? palette.onInk : palette.text }}>
                    <span className="t-body">{swatch.name}</span>
                    <span className="t-gloss" style={{ color: 'inherit' }}>
                      {swatch.hex.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
