import type { LoadedPack } from '../../../shared/types';
import { paletteVars } from '../theme';
import { sampleProgress } from '../sample';

export function artUrl(pack: LoadedPack, artId: string): string | undefined {
  const record = pack.art.find((a) => a.id === artId);
  return record ? `pack://${pack.manifest.code}/${record.file}` : undefined;
}

function Tile({ pack, onOpen }: { pack: LoadedPack; onOpen: () => void }) {
  const { manifest } = pack;
  const art = pack.art.find((a) => a.id === manifest.tile.art);
  const progress = sampleProgress(manifest.code);
  const [x, y] = manifest.tile.focus;
  return (
    <button className="tile" style={paletteVars(manifest.palette)} onClick={onOpen}>
      <div className="tile-band t-language-name">{manifest.name}</div>
      <div className="tile-art">
        {art && <img src={artUrl(pack, art.id)} alt={art.caption[0]} style={{ objectPosition: `${x}% ${y}%` }} />}
        {art && (
          <div className="caption">
            <p className="t-gloss">{art.caption[0]}</p>
            <p className="t-gloss">{art.caption[1]}</p>
          </div>
        )}
      </div>
      <div className="tile-progress" role="img" aria-label={`${manifest.name} progress`}>
        <div className="bar">
          <div style={{ width: `${progress.level * 100}%` }} />
        </div>
        <div className="retention">
          <div style={{ width: `${progress.level * progress.retention * 100}%` }} />
        </div>
      </div>
    </button>
  );
}

export function Landing({
  packs,
  onOpen,
  onSettings,
}: {
  packs: LoadedPack[];
  onOpen: (code: string) => void;
  onSettings: () => void;
}) {
  return (
    <div className="theme">
      <div className="page">
        <div className="page-top" style={{ justifyContent: 'flex-end' }}>
          <button className="quiet" onClick={onSettings}>
            Settings
          </button>
        </div>
        <div className="page-center">
          <h1 className="t-logotype landing-mark">Jeronimo</h1>
          <div className="tiles">
            {packs.map((pack) => (
              <Tile key={pack.manifest.code} pack={pack} onOpen={() => onOpen(pack.manifest.code)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
