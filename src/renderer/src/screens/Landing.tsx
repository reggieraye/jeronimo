import type { LoadedPack } from '../../../shared/types';
import { paletteVars } from '../theme';
import { BAND_TICKS, describeProgress, sampleProgress } from '../sample';

export function artUrl(pack: LoadedPack, artId: string): string | undefined {
  const record = pack.art.find((a) => a.id === artId);
  return record ? `pack://${pack.manifest.code}/${record.file}` : undefined;
}

function Tile({ pack, onOpen }: { pack: LoadedPack; onOpen: () => void }) {
  const { manifest } = pack;
  const art = pack.art.find((a) => a.id === manifest.tile?.art);
  const [x, y] = manifest.tile?.focus ?? [50, 50];
  const progress = sampleProgress(manifest.code);
  return (
    <button className="tile" style={paletteVars(manifest.palette)} onClick={onOpen}>
      <div className="tile-band t-language-name">{manifest.name}</div>
      <div className="tile-art">
        {art && <img src={artUrl(pack, art.id)} alt={art.caption[0]} style={{ objectPosition: `${x}% ${y}%` }} />}
      </div>
      <div className="bar" role="img" aria-label={`${manifest.name}: ${describeProgress(progress)}`} title={describeProgress(progress)}>
        <div style={{ width: `${progress * 100}%` }} />
        {BAND_TICKS.map((at) => (
          <span key={at} className="tick" style={{ left: `${at * 100}%` }} />
        ))}
      </div>
    </button>
  );
}

/** One tile per language, in the order given: the order the learner added them. */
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
        <div className="page-top">
          <h1 className="t-logotype landing-mark">Jeronimo</h1>
          <button className="quiet" onClick={onSettings}>
            Settings
          </button>
        </div>
        <div className="page-center">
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
