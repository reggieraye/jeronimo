import type { LoadedPack } from '../../../shared/types';
import { Logotype } from '../parts/Logotype';
import { paletteVars } from '../theme';
import { artUrl } from './Landing';

/**
 * The message that closes a course, shown once the learner has passed the last test of the last level.
 * The words are Reggie's, and the same in every course. The pack gives the last line, in the language,
 * and the painting of its tile stands below, whole.
 */
export function Farewell({ pack, onContents, onHome, onSettings }: { pack: LoadedPack; onContents: () => void; onHome: () => void; onSettings: () => void }) {
  const { name, farewell, tile } = pack.manifest;
  const record = pack.art.find((a) => a.id === tile?.art);
  return (
    <div className="theme" style={paletteVars(pack.manifest.palette)}>
      <div className="page">
        <div className="page-top">
          <button className="mark" onClick={onHome}>
            <Logotype />
          </button>
          <button className="quiet" onClick={onSettings}>
            Settings
          </button>
        </div>
        <div className="page-center from-top">
          <div className="column farewell">
            <div className="block">
              <p className="t-body">
                Congratulations on completing Level C1 of {name} — the last available level in Jeronimo! This is a signal achievement of which you should be most proud.
              </p>
              <p className="t-body">
                Due to Jeronimo’s data privacy policies, I don’t know if you’re the first or five-thousandth person to complete my {name} sequence. But would that even matter? With the skills you’ve gained, you should now be able to do entirely new things — build friendships, pursue business opportunities, embark on adventures, read books, or even date in ways that were never before possible. Worthy rewards all.
              </p>
              {farewell && <p className="t-body strong">{farewell}</p>}
            </div>
            {record && (
              <figure className="farewell-art">
                <img src={artUrl(pack, record.id)} alt={record.caption[0]} />
                <figcaption className="t-gloss">{record.caption[0]}</figcaption>
              </figure>
            )}
            <button className="quiet farewell-back" onClick={onContents}>
              {name}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
