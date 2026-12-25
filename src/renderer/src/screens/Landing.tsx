import type { LoadedPack } from '../../../shared/types';
import { paletteVars } from '../theme';
import { describeProgress, LEVEL_TICKS } from '../../../shared/levels';
import { Logotype } from '../parts/Logotype';

/** The address of a work of art. With a width, it is the address of a small copy that many pixels wide. */
export function artUrl(pack: LoadedPack, artId: string, width?: number): string | undefined {
  const record = pack.art.find((a) => a.id === artId);
  return record ? `pack://${pack.manifest.code}/${record.file}${width ? `?w=${width}` : ''}` : undefined;
}

function Tile({ pack, progress, onOpen }: { pack: LoadedPack; progress: number; onOpen: () => void }) {
  const { manifest } = pack;
  const art = pack.art.find((a) => a.id === manifest.tile?.art);
  const [x, y] = manifest.tile?.focus ?? [50, 50];
  return (
    <button className="tile" style={paletteVars(manifest.palette)} onClick={onOpen}>
      <div className="tile-band t-language-name">{manifest.name}</div>
      <div className="tile-art">
        {art && <img src={artUrl(pack, art.id)} alt={art.caption[0]} style={{ objectPosition: `${x}% ${y}%` }} />}
      </div>
      <div className="bar" role="img" aria-label={`${manifest.name}: ${describeProgress(progress)}`}>
        <div style={{ width: `${progress * 100}%` }} />
        {LEVEL_TICKS.map((at) => (
          <span key={at} className="tick" style={{ left: `${at * 100}%` }} />
        ))}
      </div>
    </button>
  );
}

/** One tile per language, in the order given: the order the learner added them. */
export function Landing({
  packs,
  progress = {},
  onOpen,
  onSettings,
}: {
  packs: LoadedPack[];
  /** Bar positions from 0 to 1, by language code. */
  progress?: Record<string, number>;
  onOpen: (code: string) => void;
  onSettings: () => void;
}) {
  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <h1 className="mark">
            <Logotype />
          </h1>
          <button className="quiet" onClick={onSettings}>
            Settings
          </button>
        </div>
        <div className="page-center">
          <div className={packs.length > 3 ? 'tiles rows' : 'tiles'}>
            {packs.map((pack) => (
              <Tile key={pack.manifest.code} pack={pack} progress={progress[pack.manifest.code] ?? 0} onOpen={() => onOpen(pack.manifest.code)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
