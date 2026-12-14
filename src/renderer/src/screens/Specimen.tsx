import { useState, type ReactNode } from 'react';
import type { LoadedPack } from '../../../shared/types';
import { applyTypeChoice, OCHRE, paletteVars, readTypeChoice, TYPE_CHOICES, type TypeChoice } from '../theme';

interface Level {
  name: string;
  sample: (cyrillic: boolean) => ReactNode;
}

// One line per level of the hierarchy, each shown as it appears in use.
const LEVELS: Level[] = [
  { name: 'Section title', sample: () => <p className="t-section-title">Every noun has a gender</p> },
  { name: 'Heading', sample: () => <p className="t-rule-heading">The indefinite article</p> },
  {
    name: 'Explanation',
    sample: () => (
      <p className="t-body">
        The word for <em>a</em> or <em>an</em> is <span className="strong">ein</span> before a masculine or neuter noun.
      </p>
    ),
  },
  {
    name: 'The language',
    sample: (c) => <p className="t-target">{c ? 'Это дом. Дом маленький.' : 'Das Haus ist klein, aber die Fenster sind groß.'}</p>,
  },
  { name: 'Its English', sample: () => <p className="t-translation">The house is small, but the windows are big.</p> },
  { name: 'Note', sample: () => <p className="t-gloss">Retold for this pack after the Brothers Grimm, 1812</p> },
  { name: 'Label', sample: () => <p className="t-label">Masculine · Several · Minutes a day</p> },
  {
    name: 'Outline',
    sample: () => (
      <div style={{ maxWidth: 240 }}>
        <div className="rail-item t-rail">Plate: Saint Jerome in his study</div>
        <div className="rail-item t-rail here">Grammar: gender and the article</div>
        <div className="rail-item t-rail ahead">New items: things in a room</div>
      </div>
    ),
  },
];

export function Specimen({ packs, onBack }: { packs: LoadedPack[]; onBack: () => void }) {
  const [choice, setChoice] = useState<TypeChoice>(readTypeChoice());
  const [themeCode, setThemeCode] = useState('ochre');

  const pack = packs.find((p) => p.manifest.code === themeCode);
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

          <div className="specimen-controls">
            {TYPE_CHOICES.map((option) => (
              <label key={option.id} className="t-body">
                <input type="radio" name="type" checked={choice === option.id} onChange={() => choose(option.id)} />
                {option.label}
              </label>
            ))}
          </div>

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

          <div className="theme specimen-sheet" style={{ ...paletteVars(pack?.manifest.palette ?? OCHRE), minHeight: 0 }}>
            <table className="specimen-table">
              <tbody>
                {LEVELS.map((level) => (
                  <tr key={level.name}>
                    <td className="t-gloss">{level.name}</td>
                    <td>{level.sample(cyrillic)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
