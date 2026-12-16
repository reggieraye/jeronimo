import { useCallback, useEffect, useState } from 'react';
import type { LoadedPack, Position, Profile, ReviewSession, StudyState } from '../../../shared/types';
import { bridge } from '../bridge';
import { paletteVars } from '../theme';
import { Contents } from './Contents';
import { ReviewScreen } from './ReviewScreen';
import { SectionScreen } from './SectionScreen';

const REVIEW_ONLY = 'You are in review-only sessions, which add no new material.';
const HOW_TO_CHANGE = 'To go on to new sections, change the study pattern in Settings.';

type Stage =
  | { name: 'loading' }
  | { name: 'review'; session: ReviewSession }
  | { name: 'contents'; state: StudyState }
  | { name: 'section'; id: string; position: Position };

/**
 * One sitting with one language. Reviews come first. Then the contents of the
 * course, where the learner continues with the next section. Finishing a
 * section returns to the contents.
 */
export function Study({ pack, profile, onHome }: { pack: LoadedPack; profile: Profile; onHome: () => void }) {
  const [stage, setStage] = useState<Stage>({ name: 'loading' });
  const code = pack.manifest.code;

  const showContents = useCallback(async () => {
    setStage({ name: 'contents', state: await bridge().study(profile.id, code) });
  }, [profile.id, code]);

  const startReview = useCallback(async () => {
    setStage({ name: 'review', session: await bridge().reviewSession(profile.id, code) });
  }, [profile.id, code]);

  useEffect(() => {
    void (async () => {
      const state = await bridge().study(profile.id, code);
      if (state.due > 0) await startReview();
      else setStage({ name: 'contents', state });
    })();
  }, [profile.id, code, startReview]);

  switch (stage.name) {
    case 'loading':
      return <div className="theme" style={paletteVars(pack.manifest.palette)} />;

    case 'review':
      return <ReviewScreen pack={pack} profileId={profile.id} session={stage.session} onDone={() => void showContents()} onBack={() => void showContents()} onLeave={onHome} />;

    case 'contents': {
      const { state } = stage;
      // A review-only session offers no new section, though finished ones can still be reread. With no section
      // finished there is nothing to review, so the language can still be begun.
      const term = state.mode === 'term' && state.finished.length > 0;
      const next = term || state.sectionIndex === null ? null : pack.sections[state.sectionIndex]!;
      const note = term
        ? state.due > 0
          ? `${REVIEW_ONLY} ${HOW_TO_CHANGE}`
          : `${REVIEW_ONLY} Nothing more is due for review today. ${HOW_TO_CHANGE}`
        : pack.sections.length === 0
          ? (pack.manifest.note ?? 'This course has not been written yet.')
          : next === null
            ? 'You have finished every section written so far.'
            : undefined;
      return (
        <Contents
          pack={pack}
          current={next?.id ?? null}
          finished={state.finished}
          note={note}
          due={state.due}
          onReview={() => void startReview()}
          onOpen={(id) => setStage({ name: 'section', id, position: id === next?.id ? state.position : { part: 0, page: 0 } })}
          onHome={onHome}
        />
      );
    }

    case 'section': {
      const section = pack.sections.find((s) => s.id === stage.id)!;
      return (
        <SectionScreen
          key={section.id}
          pack={pack}
          profile={profile}
          section={section}
          start={stage.position}
          onPosition={(position, finished) => bridge().saveProgress(profile.id, code, section.id, position, finished)}
          onContents={() => void showContents()}
          onHome={onHome}
        />
      );
    }
  }
}
