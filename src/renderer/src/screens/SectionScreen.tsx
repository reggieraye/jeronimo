import { useEffect, useRef, useState } from 'react';
import type { LoadedPack, PartKind, Section } from '../../../shared/types';
import { paletteVars } from '../theme';
import { PackContext } from '../text';
import { PageView } from '../parts/pages';

const PART_NAMES: Record<PartKind, string> = {
  art: '',
  grammar: 'Grammar',
  items: 'New items',
  reading: 'Reading',
  listening: 'Listening',
  speaking: 'Speaking',
  debrief: 'Debrief',
  test: 'Test',
};

interface Position {
  part: number;
  page: number;
}

const later = (a: Position, b: Position): Position => (a.part > b.part || (a.part === b.part && a.page > b.page) ? a : b);

export function SectionScreen({ pack, section, onHome }: { pack: LoadedPack; section: Section; onHome: () => void }) {
  const [at, setAt] = useState<Position>({ part: 0, page: 0 });
  const [furthest, setFurthest] = useState<Position>({ part: 0, page: 0 });
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [at]);

  const go = (next: Position) => {
    setAt(next);
    setFurthest((f) => later(f, next));
  };

  const part = section.parts[at.part]!;
  const page = part.pages[at.page]!;
  const lastPage = at.page === part.pages.length - 1;
  const lastPart = at.part === section.parts.length - 1;

  const forward = () => {
    if (!lastPage) go({ part: at.part, page: at.page + 1 });
    else if (!lastPart) go({ part: at.part + 1, page: 0 });
    else onHome();
  };

  // Back always leads somewhere: the page before, the end of the part before, or out of the section.
  const back = () => {
    if (at.page > 0) go({ part: at.part, page: at.page - 1 });
    else if (at.part > 0) go({ part: at.part - 1, page: section.parts[at.part - 1]!.pages.length - 1 });
    else onHome();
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
          <div className="main-top">{PART_NAMES[part.kind] && <p className="t-part-heading">{PART_NAMES[part.kind]}</p>}</div>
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
