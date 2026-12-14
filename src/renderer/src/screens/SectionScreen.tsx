import { useEffect, useRef, useState } from 'react';
import { locate, placeName } from '../../../shared/course';
import type { LoadedPack, Position, Section } from '../../../shared/types';
import { paletteVars } from '../theme';
import { PackContext } from '../text';
import { PageView } from '../parts/pages';

const later = (a: Position, b: Position): Position => (a.part > b.part || (a.part === b.part && a.page > b.page) ? a : b);

export function SectionScreen({
  pack,
  section,
  start = { part: 0, page: 0 },
  onPosition,
  onContents,
  onHome,
}: {
  pack: LoadedPack;
  section: Section;
  /** The furthest place the learner reached before. */
  start?: Position;
  /** Called with the furthest place reached, and with `finished` true when the last page is passed. */
  onPosition?: (position: Position, finished: boolean) => void | Promise<void>;
  /** Returns to the contents of the course. */
  onContents: () => void;
  onHome: () => void;
}) {
  // A saved place is checked against the section, in case the pack has changed since.
  const part0 = Math.min(Math.max(start.part, 0), section.parts.length - 1);
  const safeStart = { part: part0, page: Math.min(Math.max(start.page, 0), section.parts[part0]!.pages.length - 1) };
  const [at, setAt] = useState<Position>(safeStart);
  const [furthest, setFurthest] = useState<Position>(safeStart);
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [at]);

  const go = (next: Position) => {
    setAt(next);
    const reached = later(furthest, next);
    if (reached !== furthest) {
      setFurthest(reached);
      onPosition?.(reached, false);
    }
  };

  const place = locate(pack, section.id);
  const part = section.parts[at.part]!;
  const page = part.pages[at.page]!;
  const lastPage = at.page === part.pages.length - 1;
  const lastPart = at.part === section.parts.length - 1;

  const forward = () => {
    if (!lastPage) go({ part: at.part, page: at.page + 1 });
    else if (!lastPart) go({ part: at.part + 1, page: 0 });
    else {
      // The contents are read afresh once the section is recorded as finished.
      void Promise.resolve(onPosition?.(at, true)).then(onContents);
    }
  };

  // Back always leads somewhere: the page before, the end of the part before, or out of the section.
  const back = () => {
    if (at.page > 0) go({ part: at.part, page: at.page - 1 });
    else if (at.part > 0) go({ part: at.part - 1, page: section.parts[at.part - 1]!.pages.length - 1 });
    else onContents();
  };

  // Progress is a bar, never a count of parts.
  const total = section.parts.reduce((sum, p) => sum + p.pages.length, 0);
  const done = section.parts.slice(0, furthest.part).reduce((sum, p) => sum + p.pages.length, 0) + furthest.page;

  return (
    <PackContext.Provider value={pack}>
      <div className="theme section" style={paletteVars(pack.manifest.palette)}>
        <nav className="rail" aria-label="Section">
          <button className="t-logotype" onClick={onHome}>
            Jeronimo
          </button>

          <button className="t-rail rail-place" onClick={onContents}>
            {place ? (
              <>
                {placeName(place)}:
                <br />
                {place.unitTitle}
              </>
            ) : (
              'Contents'
            )}
          </button>
          <p className="t-rail-title">{section.title}</p>
          {section.parts.map((p, index) => {
            // The part being read carries weight; parts already met are links; parts ahead are faint.
            if (index === at.part) {
              return (
                <div key={p.kind} className="rail-item t-rail here" aria-current="step">
                  {p.title}
                </div>
              );
            }
            if (index <= furthest.part) {
              return (
                <button key={p.kind} className="rail-item t-rail" onClick={() => go({ part: index, page: 0 })}>
                  {p.title}
                </button>
              );
            }
            return (
              <div key={p.kind} className="rail-item t-rail ahead">
                {p.title}
              </div>
            );
          })}

          <div className="rail-spacer" />
          <div className="bar" role="img" aria-label="Section progress">
            <div style={{ width: `${(done / total) * 100}%` }} />
          </div>
        </nav>

        <div className="main" ref={main}>
          <div className="stage" key={`${at.part}-${at.page}`}>
            <PageView page={page} pack={pack} section={section} />
          </div>
          <div className="footer">
            <button className="quiet" onClick={back}>
              Back
            </button>
            <button className="action" onClick={forward}>
              {lastPage && lastPart ? 'Finish' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </PackContext.Provider>
  );
}
