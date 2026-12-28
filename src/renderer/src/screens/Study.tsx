import { useCallback, useEffect, useState } from 'react';
import { closesCourse, locate, placeName } from '../../../shared/course';
import type { LoadedPack, Position, Profile, ReviewSession, StudyState } from '../../../shared/types';
import { bridge } from '../bridge';
import { paletteVars } from '../theme';
import { Artwork } from './Artwork';
import { Contents } from './Contents';
import { Farewell } from './Farewell';
import { Placement } from './Placement';
import { ReviewScreen } from './ReviewScreen';
import { SectionScreen } from './SectionScreen';

const REVIEW_ONLY = 'You are in review-only sessions, which add no new material.';
const HOW_TO_CHANGE = 'To go on to new sections, change the study pattern in Settings.';

type Stage =
  | { name: 'loading' }
  | { name: 'placement'; placed: boolean }
  | { name: 'review'; session: ReviewSession; state: StudyState }
  | { name: 'contents'; state: StudyState }
  | { name: 'artwork'; state: StudyState }
  | { name: 'farewell' }
  | { name: 'section'; id: string; position: Position; openAt?: Position; state: StudyState };

/** Where the learner stands, as it is written wherever the app says so. */
function placeOfLearner(pack: LoadedPack, state: StudyState): string {
  const at = state.next === null ? null : locate(pack, state.next);
  return at ? placeName(at) : `Level ${state.level}`;
}

/** A remark at the head of the contents, where there is something to say. */
function remark(pack: LoadedPack, state: StudyState, term: boolean): string | undefined {
  if (term) return state.due > 0 ? `${REVIEW_ONLY} ${HOW_TO_CHANGE}` : `${REVIEW_ONLY} Nothing more is due for review today. ${HOW_TO_CHANGE}`;
  if (pack.sections.length === 0) return pack.manifest.note ?? 'This course has not been written yet.';
  if (!state.placed) return 'Open the section where you want to begin.';
  if (state.complete) return 'You have finished this course.';
  if (state.next === null) return `Your place is in Level ${state.level}. The next section there has not been written yet.`;
  return undefined;
}

/**
 * One sitting with one language. A learner with no place in the course yet is
 * offered the placement test. After that, a language always opens at the contents of the
 * course. The day's reviews are begun from one line there, and never by themselves. The
 * learner continues with the next section from there too. Finishing a section returns to the contents.
 */
export function Study({
  pack,
  profile,
  placement = false,
  onHome,
  onSettings,
}: {
  pack: LoadedPack;
  profile: Profile;
  /** True when the learner has asked for the placement test in Settings. */
  placement?: boolean;
  onHome: () => void;
  onSettings: () => void;
}) {
  const [stage, setStage] = useState<Stage>({ name: 'loading' });
  const code = pack.manifest.code;

  const showContents = useCallback(async () => {
    setStage({ name: 'contents', state: await bridge().study(profile.id, code) });
  }, [profile.id, code]);

  const startReview = useCallback(
    async (state: StudyState) => {
      setStage({ name: 'review', session: await bridge().reviewSession(profile.id, code), state });
    },
    [profile.id, code],
  );

  useEffect(() => {
    void (async () => {
      const state = await bridge().study(profile.id, code);
      if (pack.placement && (placement || !state.placed)) setStage({ name: 'placement', placed: state.placed });
      else setStage({ name: 'contents', state });
    })();
  }, [profile.id, code, pack.placement, placement]);

  switch (stage.name) {
    case 'loading':
      return <div className="theme" style={paletteVars(pack.manifest.palette)} />;

    case 'placement':
      return <Placement pack={pack} profile={profile} placed={stage.placed} onDone={() => void showContents()} onChoose={() => void showContents()} onLeave={onHome} />;

    case 'review':
      return (
        <ReviewScreen
          pack={pack}
          profileId={profile.id}
          session={stage.session}
          place={stage.state.next === null ? null : locate(pack, stage.state.next)}
          level={stage.state.level}
          onDone={() => void showContents()}
          onBack={() => void showContents()}
          onLeave={onHome}
        />
      );

    case 'contents': {
      const { state } = stage;
      const read = profile.courseText === 'english' ? pack.sectionsInEnglish : pack.sections;
      // A review-only session offers no new section, though finished ones can still be reread. With no section
      // finished there is nothing to review, so the language can still be begun.
      const term = state.mode === 'term' && state.begun;
      const next = term ? null : state.next;
      return (
        <Contents
          pack={pack}
          sections={read}
          current={next}
          behind={state.behind}
          placed={state.placed}
          opened={state.opened}
          note={remark(pack, state, term)}
          due={state.due}
          reviewMinutes={state.reviewMinutes}
          explainReviews={!state.reviewed}
          onReview={() => void startReview(state)}
          onOpen={(id, at) => {
            // Continue opens the lesson at the first page of the part the learner left, so that they see where they are
            // before they go on. Their furthest place is kept, and going on to it is not counted twice.
            const resumed = id === state.next && !at ? { part: state.position.part, page: 0 } : at;
            setStage({ name: 'section', id, position: id === state.next ? state.position : { part: 0, page: 0 }, ...(resumed ? { openAt: resumed } : {}), state });
          }}
          onArtwork={() => setStage({ name: 'artwork', state })}
          onHome={onHome}
          onSettings={onSettings}
        />
      );
    }

    case 'farewell':
      return <Farewell pack={pack} onContents={() => void showContents()} onHome={onHome} onSettings={onSettings} />;

    case 'artwork': {
      const { state } = stage;
      return (
        <Artwork
          pack={pack}
          onOpen={(id, at) => setStage({ name: 'section', id, position: id === state.next ? state.position : { part: 0, page: 0 }, openAt: at, state })}
          onContents={() => void showContents()}
          onHome={onHome}
          onSettings={onSettings}
        />
      );
    }

    case 'section': {
      const sections = profile.courseText === 'english' ? pack.sectionsInEnglish : pack.sections;
      const section = sections.find((s) => s.id === stage.id)!;
      return (
        <SectionScreen
          key={`${section.id}-${stage.openAt?.part ?? ''}-${stage.openAt?.page ?? ''}`}
          pack={pack}
          profile={profile}
          section={section}
          start={stage.position}
          openAt={stage.openAt}
          welcome={stage.state.welcome === section.id || (stage.state.welcome === null && !stage.state.opened)}
          onPosition={(position, finished) => bridge().saveProgress(profile.id, code, section.id, position, finished)}
          elsewhere={stage.state.placed && section.id !== stage.state.next ? placeOfLearner(pack, stage.state) : undefined}
          onBeginHere={section.id === stage.state.next ? undefined : () => bridge().beginAtSection(profile.id, code, section.id)}
          ahead={(id) => stage.state.placed && id !== stage.state.next && !stage.state.behind.includes(id)}
          onOpenSection={(id, at) => setStage({ name: 'section', id, position: id === stage.state.next ? stage.state.position : { part: 0, page: 0 }, openAt: at, state: stage.state })}
          onContents={() => void showContents()}
          onFinished={closesCourse(pack, section.id) ? () => setStage({ name: 'farewell' }) : undefined}
          onHome={onHome}
        />
      );
    }
  }
}
