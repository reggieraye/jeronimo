import { useState, type ReactNode } from 'react';
import type { LoadedPack } from '../../../shared/types';
import { applyTypeChoice, OCHRE, paletteVars, readTypeChoice, TYPE_CHOICES, type TypeChoice } from '../theme';

interface Level {
  name: string;
  sample: (cyrillic: boolean) => ReactNode;
}

// One line per role in the type system, each shown as it appears in use.
const LEVELS: Level[] = [
  { name: 'Title · 40', sample: () => <p className="t-section-title">The Gender of Nouns</p> },
  { name: 'Heading · 26 strong', sample: () => <p className="t-rule-heading">The indefinite article</p> },
  {
    name: 'Passage · 26 plain',
    sample: (c) => <p className="t-passage">{c ? 'Тише едешь, дальше будешь.' : 'Eigener Herd ist Goldes wert.'}</p>,
  },
  {
    name: 'Explanation · 20',
    sample: () => (
      <p className="t-body">
        The word for <em>a</em> or <em>an</em> is <span className="strong">ein</span> before a masculine or neuter noun.
      </p>
    ),
  },
  { name: 'Instruction · 20', sample: () => <p className="t-instruction">Translate into German.</p> },
  {
    name: 'The language · 20',
    sample: (c) => <p className="t-target">{c ? 'Это дом. Дом маленький.' : 'Das Haus ist klein, aber die Fenster sind groß.'}</p>,
  },
  { name: 'Its English · 20 quiet', sample: () => <p className="t-translation">The house is small, but the windows are big.</p> },
  { name: 'Prompt · 20 quiet', sample: () => <p className="t-prompt">Die Wände sind weiß.</p> },
  { name: 'Note · 15 quiet', sample: () => <p className="t-gloss">Adapted from the Brothers Grimm (1812) · Anna · Standard German</p> },
  { name: 'Label · 15 sans strong', sample: () => <p className="t-label">Masculine · Several · Minutes a day</p> },
  {
    name: 'Outline · 20 and 15',
    sample: () => (
      <div style={{ maxWidth: 240 }}>
        <p className="t-rail-title" style={{ marginBottom: 8 }}>
          The Gender of Nouns
        </p>
        <div className="rail-item t-rail">Plate: Saint Jerome in his study</div>
        <div className="rail-item t-rail here">Grammar: gender and the article</div>
        <div className="rail-item t-rail ahead">Vocabulary: things in a room</div>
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
          <h1 className="t-section-title">Font Specimen</h1>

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
