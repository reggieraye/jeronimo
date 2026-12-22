import { useEffect, useRef, useState } from 'react';
import { locate } from '../../../shared/course';
import { answerPlaces } from '../../../shared/places';
import type { LoadedPack, Position, Profile, Section } from '../../../shared/types';
import { paletteVars } from '../theme';
import { instructionIn } from '../../../shared/coursetext';
import { InstructionContext, PackContext } from '../text';
import { AnswersProvider, useSectionAnswers } from '../parts/answers';
import { hasSpoken, TalkProvider, useSectionTalk } from '../parts/conversation';
import { usePreparedRecordings } from '../parts/Listening';
import { PageView } from '../parts/pages';
import { Logotype } from '../parts/Logotype';

/** Ties short words such as "the" and "of" to the word after them, so that no line ends on one. */
const kept = (title: string) => title.replace(/(?<!\p{L})(\p{L}{1,3}) /gu, '$1\u00a0');

const later = (a: Position, b: Position): Position => (a.part > b.part || (a.part === b.part && a.page > b.page) ? a : b);

export function SectionScreen({
  pack,
  profile,
  section,
  start = { part: 0, page: 0 },
  onPosition,
  elsewhere,
  onBeginHere,
  onContents,
  onHome,
}: {
  pack: LoadedPack;
  profile: Profile;
  section: Section;
  /** The furthest place the learner reached before. */
  start?: Position;
  /** Called with the furthest place reached, and with `finished` true when the last page is passed. */
  onPosition?: (position: Position, finished: boolean) => void | Promise<void>;
  /** Where the learner's place is, when it is in another section: "Level B2, Unit 1". Missing when it is here, or not yet set. */
  elsewhere?: string;
  /** Moves the learner's place to this section. Missing when the place is here already. */
  onBeginHere?: () => Promise<void>;
  /** Returns to the contents of the course. */
  onContents: () => void;
  onHome: () => void;
}) {
  // A saved place is checked against the section, in case the pack has changed since.
  const part0 = Math.min(Math.max(start.part, 0), section.parts.length - 1);
  const safeStart = { part: part0, page: Math.min(Math.max(start.page, 0), section.parts[part0]!.pages.length - 1) };
  const [at, setAt] = useState<Position>(safeStart);
  const [furthest, setFurthest] = useState<Position>(safeStart);
  const [moved, setMoved] = useState(false);
  const [menu, setMenu] = useState(() => localStorage.getItem('menu') !== 'closed');
  const toggleMenu = () => {
    localStorage.setItem('menu', menu ? 'closed' : 'open');
    setMenu(!menu);
  };
  const main = useRef<HTMLDivElement>(null);
  const answers = useSectionAnswers(profile.id, pack.manifest.code, section);
  const talk = useSectionTalk(profile.id, pack.manifest.code, section.id);
  usePreparedRecordings(section, at.part, answers.speak);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [at]);

  // Only going on from the furthest page counts as progress. A part opened from the menu is read without being reached.
  const go = (next: Position, onward = false) => {
    const counts = onward && at.part === furthest.part && at.page === furthest.page;
    setAt(next);
    const reached = counts ? later(furthest, next) : furthest;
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
  const atEnd = lastPage && lastPart;
  // A test not yet taken, or not passed, is taken before the section can be finished. One that cannot be graded yet does not hold the learner back.
  const mustTake = atEnd && !answers.busy && (answers.taking || answers.saved.test?.passed === false);
  // The page before the result is where the test is handed in, and its button says so.
  const handsIn = lastPart && part.kind === 'test' && at.page === part.pages.length - 2 && answers.taking;
  // A test with nothing written in it was only looked at. It is not graded, and its answers are not shown.
  const written = () => answerPlaces(section).some((p) => p.test && answers.value(p.place).trim() !== '');

  const forward = async () => {
    // With no place in the course yet, going on from the first page is how one is chosen.
    if (onBeginHere && !elsewhere && !moved) {
      await onBeginHere();
      setMoved(true);
    }
    if (mustTake) {
      answers.retakeTest();
      go({ part: at.part, page: 0 });
    } else if (!lastPage) {
      go({ part: at.part, page: at.page + 1 }, true);
      // The last page of the test shows the result, so reaching it hands the test in.
      if (handsIn && written()) void answers.submitTest();
    } else if (!lastPart) go({ part: at.part + 1, page: 0 }, true);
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

  // Reading a section elsewhere in the course leaves the place where it is, unless the learner moves it.
  const beginHere = elsewhere && onBeginHere && (
    <div>
      <p className="t-gloss">{moved ? 'Your place in the course is now here.' : `Your place in the course is ${elsewhere}.`}</p>
      {!moved && (
        <button className="quiet" onClick={() => void onBeginHere().then(() => setMoved(true))}>
          Move my place here
        </button>
      )}
    </div>
  );

  // A part the learner has gone past carries a check at the right edge of the menu.
  // The conversation and its feedback carry one only when a conversation was held.
  const passed = (index: number) => index < furthest.part && (!['speaking', 'debrief'].includes(section.parts[index]!.kind) || hasSpoken(talk.latest));
  const done = (
    <svg className="check" viewBox="0 0 20 20" role="img" aria-label="Completed">
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );

  // Progress is a bar, never a count of parts.
  const total = section.parts.reduce((sum, p) => sum + p.pages.length, 0);
  const pagesDone = section.parts.slice(0, furthest.part).reduce((sum, p) => sum + p.pages.length, 0) + furthest.page;

  return (
    <PackContext.Provider value={pack}>
      <InstructionContext.Provider value={(english) => instructionIn(pack.phrases, english, place?.level ?? 'A1', profile.courseText)}>
      <div className={`theme section${menu ? '' : ' menu-closed'}`} style={paletteVars(pack.manifest.palette)}>
        <nav className="rail" aria-label="Section">
          <div className="rail-top">
            {menu && (
              <button className="mark" onClick={onHome}>
                <Logotype />
              </button>
            )}
            <button className="rail-toggle" onClick={toggleMenu} aria-label={menu ? 'Close the menu' : 'Open the menu'} aria-expanded={menu}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="2.5" y="3.5" width="15" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 3.5v13" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
          {menu && (
          <>
          <button className="t-rail rail-place" onClick={onContents}>
            {place ? (
              <>
                <span>Level {place.level}</span>
                <span>
                  Unit {place.unit} of {place.units}
                </span>
                <span>{place.lesson > 0 ? `Lesson ${place.lesson} of ${place.lessons}` : 'Review test'}</span>
              </>
            ) : (
              'Contents'
            )}
          </button>
          <div className="rail-rule" />
          <p className="t-rail-title rail-title">{kept(section.title)}</p>
          {section.parts.map((p, index) => {
            // The part being read carries weight; parts already met are plain; parts ahead are faint, and can be opened all the same.
            if (index === at.part) {
              return (
                <div key={p.kind} className="rail-item t-rail here" aria-current="step">
                  {kept(p.title)}
                  {passed(index) && done}
                </div>
              );
            }
            if (index <= furthest.part) {
              return (
                <button key={p.kind} className="rail-item t-rail" onClick={() => go({ part: index, page: 0 })}>
                  {kept(p.title)}
                  {passed(index) && done}
                </button>
              );
            }
            return (
              <button key={p.kind} className="rail-item t-rail ahead" onClick={() => go({ part: index, page: 0 })}>
                {kept(p.title)}
              </button>
            );
          })}

          <div className="rail-spacer" />
          <div className="bar" role="img" aria-label="Section progress">
            <div style={{ width: `${(pagesDone / total) * 100}%` }} />
          </div>
          </>
          )}
        </nav>

        <div className="main" ref={main}>
          <div className="stage" key={`${at.part}-${at.page}`}>
            <AnswersProvider value={answers}>
              <TalkProvider value={talk}>
                <PageView page={page} at={at.page} kind={part.kind} pack={pack} section={section} underTitle={beginHere} />
              </TalkProvider>
            </AnswersProvider>
          </div>
          <div className="footer">
            <button className="quiet" onClick={back}>
              Back
            </button>
            <button className="action" onClick={() => void forward()} disabled={atEnd && answers.busy}>
              {mustTake ? (answers.saved.test ? 'Take the test again' : 'Take the test') : atEnd ? 'Finish' : handsIn ? 'Finish the test' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
      </InstructionContext.Provider>
    </PackContext.Provider>
  );
}
