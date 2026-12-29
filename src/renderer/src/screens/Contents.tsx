import { useEffect, useMemo, useRef, useState } from 'react';
import { outline } from '../../../shared/course';
import { artworks, buildIndex, search } from '../../../shared/search';
import type { LoadedPack, Position, Section } from '../../../shared/types';
import { paletteVars } from '../theme';
import { artUrl } from './Landing';
import { Logotype } from '../parts/Logotype';
import { SearchField, SearchResults } from '../parts/Search';

/** The mark on a section or unit that is behind the learner. */
function Check({ label }: { label: string }) {
  return (
    <svg className="check" viewBox="0 0 20 20" role="img" aria-label={label}>
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/**
 * The contents of a course: its levels, their units, and each unit's sections.
 * A section behind the learner, finished or placed out of, carries a check. The
 * section to study next carries the Continue button, which says Begin until the learner has opened a section. Sections further on are
 * faint, and any that is written can be opened.
 *
 * Only the level the learner is studying is laid out. Every other level is one line,
 * which opens to show its units and sections, so that the learner's place is easy to find.
 *
 * The course is searched from one line under its name. While something is typed there, what was found stands in place of the levels.
 */
export function Contents({
  pack,
  sections,
  current,
  behind,
  placed,
  opened,
  note,
  due,
  reviewMinutes,
  explainReviews,
  onReview,
  onOpen,
  onArtwork,
  onHome,
  onSettings,
}: {
  pack: LoadedPack;
  /** The sections in the version of the course text the learner reads. */
  sections: Section[];
  /** The id of the section to study next, or null when there is none. */
  current: string | null;
  /** The sections before the learner's place. */
  behind: string[];
  /** False before the learner has a place. Nothing is then ahead, and every written section is full color. */
  placed: boolean;
  /** False until the learner has opened a section of this course. The button at the place then says Begin. */
  opened: boolean;
  /** A remark about the course, shown under its name. */
  note?: string;
  /** Reviews still waiting today. */
  due: number;
  reviewMinutes: number;
  /** True until the learner has done a review and knows what one is. */
  explainReviews: boolean;
  onReview: () => void;
  /** Opens a section. A result of a search opens it at the page the result is on. */
  onOpen: (sectionId: string, at?: Position) => void;
  /** Opens the page of the course's artwork. */
  onArtwork: () => void;
  onHome: () => void;
  onSettings: () => void;
}) {
  const levels = outline(pack);
  const here = useRef<HTMLLIElement>(null);
  // The level being studied is open. With no place in the course yet, the first level is.
  const studied = levels.find((l) => l.units.some((u) => u.sections.some((s) => s.id !== null && s.id === current)))?.level ?? levels[0]?.level;
  const [open, setOpen] = useState<string[]>(studied ? [studied] : []);
  const [query, setQuery] = useState('');
  const index = useMemo(() => buildIndex(pack, sections), [pack, sections]);
  const found = useMemo(() => (query.trim().length < 2 ? null : search(index, query, pack.glosses)), [index, query, pack.glosses]);
  // A few plates from along the course stand under the levels, and lead to all of its artwork.
  const plates = useMemo(() => {
    const all = artworks(index).filter((work) => !work.inLine);
    return all.length < 5 ? all : [0, 1, 2, 3, 4].map((n) => all[Math.floor((n * (all.length - 1)) / 4)]!);
  }, [index]);
  const toggle = (level: string) => setOpen((now) => (now.includes(level) ? now.filter((l) => l !== level) : [...now, level]));

  // A long course opens at the learner's place in it, unless reviews are waiting: that line is at the head of the page.
  useEffect(() => {
    if (due === 0 && found === null) here.current?.scrollIntoView({ block: 'center' });
    // Leaving a search returns to the learner's place as well.
  }, [due, found === null]);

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
          <div className="column contents">
            <div className="contents-head">
              <h1 className="t-section-title">{pack.manifest.name}</h1>
              {sections.length > 0 && <SearchField value={query} onChange={setQuery} />}
            </div>
            {/* What there is to say about the course, and the day's reviews, stand between the search and the levels. */}
            {found === null && (note || due > 0) && (
            <div className="contents-notes">
              {note && <p className="t-body">{note}</p>}
              {due > 0 && (
                <div className="contents-due">
                  {/* Reviews come before new material, so while any are due theirs is the one dark button on the page. */}
                  <div className="contents-due-line">
                    <p className="t-body">
                      {due} {due === 1 ? 'review' : 'reviews'}, about {reviewMinutes} {reviewMinutes === 1 ? 'minute' : 'minutes'}.
                    </p>
                    <button className="action" onClick={onReview}>
                      Review
                    </button>
                  </div>
                  {explainReviews && (
                    <p className="t-gloss">Reviews bring back words from your sections, and sentences in which you made an error, shortly before you would forget them.</p>
                  )}
                </div>
              )}
            </div>
            )}
            {found !== null && (
              <SearchResults pack={pack} groups={found} ahead={(id) => placed && id !== current && !behind.includes(id)} onOpen={onOpen} />
            )}
            {found === null && (
            <div className="contents-levels">
            {levels.map((level) => {
              const shown = open.includes(level.level);
              const written = level.units.flatMap((u) => u.sections).filter((s) => s.id !== null);
              return (
              <section key={level.level} className={`contents-level${shown ? ' open' : ''}`}>
                <h2 className="t-rule-heading">
                  <button className="contents-level-head" onClick={() => toggle(level.level)} aria-expanded={shown}>
                    <span>Level {level.level}</span>
                    <span className="contents-level-marks">
                      {written.length > 0 && written.every((s) => behind.includes(s.id!)) && <Check label="Level completed" />}
                      <svg className={`chevron${shown ? ' up' : ''}`} viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </span>
                  </button>
                </h2>
                {shown && (
                <div className="contents-units">
                {level.units.map((unit) => (
                  <div key={unit.number} className="contents-unit">
                    <div className="contents-unit-head">
                      <h3 className="t-unit">
                        Unit {unit.number}: {unit.title}
                      </h3>
                      {unit.sections.every((s) => s.id !== null && behind.includes(s.id)) && <Check label="Unit completed" />}
                    </div>
                    <ol className="contents-sections">
                      {unit.sections.map((section) => {
                        if (section.id !== null && section.id === current) {
                          const id = section.id;
                          return (
                            <li key={section.title} ref={here} className="contents-row">
                              <span className="t-body">
                                {section.title}
                                {section.draft && <span className="t-gloss"> Draft</span>}
                              </span>
                              <button className={due > 0 ? 'tool' : 'action'} onClick={() => onOpen(id)}>
                                {opened ? 'Continue' : 'Begin'}
                              </button>
                            </li>
                          );
                        }
                        if (section.id !== null) {
                          const id = section.id;
                          const passed = behind.includes(id);
                          return (
                            <li key={section.title} className="contents-row">
                              <button className={`t-body contents-link${passed || !placed ? '' : ' ahead'}`} onClick={() => onOpen(id)}>
                                {section.title}
                                {section.draft && <span className="t-gloss"> Draft</span>}
                              </button>
                              {passed && <Check label="Completed" />}
                            </li>
                          );
                        }
                        return (
                          <li key={section.title} className="contents-row">
                            <span className="t-body ahead">{section.title}</span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
                </div>
                )}
              </section>
              );
            })}
            </div>
            )}
            {found === null && plates.length > 0 && (
              <button className="contents-art" onClick={onArtwork}>
                <span className="quiet">Course art</span>
                <span className="contents-art-row">
                  {plates.map((work) => (
                    <img key={work.art} src={artUrl(pack, work.art!, 320)} alt="" />
                  ))}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
