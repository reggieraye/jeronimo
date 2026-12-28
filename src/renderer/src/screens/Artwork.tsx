import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buildIndex, searchArtworks, type Hit } from '../../../shared/search';
import type { LoadedPack, Position } from '../../../shared/types';
import { Logotype } from '../parts/Logotype';
import { SearchField } from '../parts/Search';
import { paletteVars } from '../theme';
import { artUrl } from './Landing';

/**
 * The artwork of a course: every work in its lessons, from every level, under the level and unit it belongs to.
 * A click on a work enlarges it, with its caption and the lesson it is in.
 */
export function Artwork({
  pack,
  onOpen,
  onContents,
  onHome,
  onSettings,
}: {
  pack: LoadedPack;
  /** Opens the lesson a work is in, at the page it is on. */
  onOpen: (sectionId: string, at: Position) => void;
  onContents: () => void;
  onHome: () => void;
  onSettings: () => void;
}) {
  const index = useMemo(() => buildIndex(pack), [pack]);
  const [query, setQuery] = useState('');
  const [one, setOne] = useState<Hit | null>(null);
  /** The level shown, or none for every level. */
  const [level, setLevel] = useState<string | null>(null);
  /** Plates open a lesson. Pictures in lessons are the small ones in line. */
  const [kind, setKind] = useState<'all' | 'plates' | 'in-line'>('all');
  const works = useMemo(
    () =>
      searchArtworks(index, query).filter(
        (work) => (level === null || work.place.startsWith(`Level ${level},`)) && (kind === 'all' || (kind === 'in-line') === (work.inLine === true)),
      ),
    [index, query, level, kind],
  );
  const choice = (label: string, chosen: boolean, choose: () => void) => (
    <button key={label} className="narrow-choice" aria-pressed={chosen} onClick={choose}>
      {label}
    </button>
  );
  const page = useRef<HTMLDivElement>(null);
  const left = useRef(0);

  // Closing an enlarged work returns to where it stands on the page.
  useLayoutEffect(() => {
    page.current?.scrollTo({ top: one ? 0 : left.current });
  }, [one]);
  const enlarge = (work: Hit) => {
    left.current = page.current?.scrollTop ?? 0;
    setOne(work);
  };

  const groups: { name: string; works: Hit[] }[] = [];
  for (const work of works) {
    const name = `${work.place}: ${work.unitTitle}`;
    if (groups.at(-1)?.name === name) groups.at(-1)!.works.push(work);
    else groups.push({ name, works: [work] });
  }
  const record = one ? pack.art.find((a) => a.id === one.art) : undefined;

  return (
    <div className="theme" style={paletteVars(pack.manifest.palette)}>
      <div className="page" ref={page}>
        <div className="page-top">
          <button className="mark" onClick={onHome}>
            <Logotype />
          </button>
          <button className="quiet" onClick={onSettings}>
            Settings
          </button>
        </div>
        <div className="page-center from-top">
          {one && record && (
            <div className="column artwork">
              <button className="quiet artwork-back" onClick={() => setOne(null)}>
                Course art
              </button>
              <figure className="artwork-one">
                <img className={one.inLine ? 'in-line' : undefined} src={artUrl(pack, record.id)} alt={record.caption[0]} />
                <figcaption className="labeled">
                  <span className="t-gloss">{record.caption[0]}</span>
                  <span className="t-gloss">{record.caption[1]}</span>
                </figcaption>
                <button className="quiet" onClick={() => onOpen(one.sectionId, one.position)}>
                  {one.lesson}. {one.place}.
                </button>
              </figure>
            </div>
          )}
          {/* The list stays on the page under an enlarged work, so that its pictures keep their places for the return. */}
            <div className="column artwork" hidden={one !== null}>
              <div className="contents-head">
                <button className="quiet artwork-back" onClick={onContents}>
                  {pack.manifest.name}
                </button>
                <h1 className="t-section-title">Course Art</h1>
                <SearchField value={query} onChange={setQuery} label="Search the artwork" />
                <div className="narrow">
                  <div>
                    {choice('All levels', level === null, () => setLevel(null))}
                    {pack.manifest.course.map((c) => choice(c.level, level === c.level, () => setLevel(c.level)))}
                  </div>
                  <div>
                    {choice('All artwork', kind === 'all', () => setKind('all'))}
                    {choice('Plates', kind === 'plates', () => setKind('plates'))}
                    {choice('Pictures in lessons', kind === 'in-line', () => setKind('in-line'))}
                  </div>
                </div>
              </div>
              {groups.length === 0 && <p className="t-gloss">Nothing was found.</p>}
              {groups.map((group) => (
                <section key={group.name} className="search-group">
                  <h2 className="t-label ruled">{group.name}</h2>
                  <div className="artwork-works">
                    {group.works.map((work) => (
                      <button key={work.art} className="artwork-work" onClick={() => enlarge(work)}>
                        <img className={work.inLine ? 'in-line' : undefined} src={artUrl(pack, work.art!, 640)} alt="" />
                        <span className="t-gloss">{work.main}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
        </div>
      </div>
    </div>
  );
}
