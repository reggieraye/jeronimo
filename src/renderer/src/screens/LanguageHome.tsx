import type { LoadedPack } from '../../../shared/types';
import { paletteVars } from '../theme';

/** Shown for a language whose pack has no sections to open yet. */
export function LanguageHome({ pack, onHome }: { pack: LoadedPack; onHome: () => void }) {
  return (
    <div className="theme" style={paletteVars(pack.manifest.palette)}>
      <div className="page">
        <div className="page-top">
          <button className="t-logotype" onClick={onHome}>
            Jeronimo
          </button>
        </div>
        <div className="page-center" style={{ gap: 24 }}>
          <h1 className="t-section-title">{pack.manifest.name}</h1>
          <p className="t-body" style={{ maxWidth: '52ch', textAlign: 'center' }}>
            {pack.manifest.note ?? 'This pack has no sections yet.'}
          </p>
        </div>
      </div>
    </div>
  );
}
