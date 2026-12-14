import type { LoadedPack } from '../../../shared/types';

export function LanguageChoices({
  packs,
  chosen,
  onChange,
}: {
  packs: LoadedPack[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}) {
  const toggle = (code: string) =>
    onChange(chosen.includes(code) ? chosen.filter((c) => c !== code) : [...chosen, code]);
  return (
    <div>
      {packs.map(({ manifest }) => (
        <label key={manifest.code} className="choice">
          <input type="checkbox" checked={chosen.includes(manifest.code)} onChange={() => toggle(manifest.code)} />
          <span className="swatch" style={{ background: manifest.palette.ink }} />
          <span className="t-body" style={{ flex: 1 }}>
            {manifest.name}
          </span>
          {manifest.status === 'dormant' && <span className="t-gloss">Dormant: the tile appears, with nothing to study yet</span>}
        </label>
      ))}
    </div>
  );
}
