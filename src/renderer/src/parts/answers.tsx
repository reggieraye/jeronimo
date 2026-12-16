import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { answerPlaces } from '../../../shared/places';
import type { AnswerError, Attempt, Section, SectionAnswers } from '../../../shared/types';
import { bridge } from '../bridge';
import { Prose } from '../text';
import { Corrected } from './Corrected';

// What the learner has written in a section, and the grades that came back.

export interface Answers {
  /** What stands in the field at a place. */
  value(place: string): string;
  write(place: string, text: string): void;
  /** The graded or waiting answer at a place, unless the learner has since changed it. */
  attempt(place: string): Attempt | undefined;
  /** Sends the answers at these places to be graded. */
  submit(places: string[]): Promise<void>;
  dispute(attempt: Attempt): void;
  speak: (text: string, turn: number) => ReturnType<ReturnType<typeof bridge>['speak']>;
  saved: SectionAnswers;
  busy: boolean;
  /** True while the learner is taking the test, so that its answers can be written and no grades show. */
  taking: boolean;
  submitTest(): Promise<void>;
  retakeTest(): void;
}

const AnswersContext = createContext<Answers | null>(null);
export const AnswersProvider = AnswersContext.Provider;

export function useAnswers(): Answers {
  const found = useContext(AnswersContext);
  if (!found) throw new Error('No answers are open');
  return found;
}

export function useSectionAnswers(profileId: number, code: string, section: Section): Answers {
  const [saved, setSaved] = useState<SectionAnswers>({ attempts: [], test: null });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [retaking, setRetaking] = useState(false);

  const places = useMemo(() => new Map(answerPlaces(section).map((p) => [p.place, p])), [section]);
  const testPlaces = useMemo(() => [...places.values()].filter((p) => p.test).map((p) => p.place), [places]);
  const taking = retaking || saved.test === null;

  // Answers kept from before are shown at once. Any still waiting are sent to be graded.
  useEffect(() => {
    let open = true;
    void (async () => {
      const before = await bridge().answers(profileId, code, section.id);
      if (!open) return;
      setSaved(before);
      if (!before.attempts.some((a) => a.grade === null)) return;
      const after = await bridge().gradeWaiting(profileId, code, section.id);
      if (open) setSaved(after);
    })();
    return () => {
      open = false;
    };
  }, [profileId, code, section.id]);

  const send = useCallback(
    async (given: Record<string, string>) => {
      setBusy(true);
      try {
        setSaved(await bridge().submitAnswers(profileId, code, section.id, given));
        setDrafts((now) => Object.fromEntries(Object.entries(now).filter(([place, text]) => given[place] !== text)));
      } finally {
        setBusy(false);
      }
    },
    [profileId, code, section.id],
  );

  const speak = useCallback((text: string, turn: number) => bridge().speak(profileId, code, text, turn), [profileId, code]);

  const kept = (place: string) => {
    if (taking && places.get(place)?.test) return undefined;
    return saved.attempts.find((a) => a.place === place);
  };
  const value = (place: string) => drafts[place] ?? kept(place)?.answer ?? '';

  return {
    value,
    write: (place, text) => setDrafts((now) => ({ ...now, [place]: text })),
    attempt: (place) => {
      const found = kept(place);
      return found && value(place).trim() === found.answer ? found : undefined;
    },
    submit: (wanted) => send(Object.fromEntries(wanted.map((place) => [place, value(place)]))),
    dispute: (attempt) => void bridge().disputeGrade(profileId, code, section.id, attempt.id).then(setSaved),
    speak,
    saved,
    busy,
    taking,
    submitTest: async () => {
      await send(Object.fromEntries(testPlaces.map((place) => [place, value(place)])));
      setRetaking(false);
    },
    retakeTest: () => {
      setDrafts((now) => Object.fromEntries(Object.entries(now).filter(([place]) => !testPlaces.includes(place))));
      setRetaking(true);
    },
  };
}

const KIND_NAMES: Record<AnswerError['kind'], string> = {
  meaning: 'Meaning',
  grammar: 'Grammar',
  'word choice': 'Word choice',
  spelling: 'Spelling',
  accent: 'Accent',
  punctuation: 'Punctuation',
};

/** What stands under an answer once it is graded: a check, or the correction and its reasons. */
export function Feedback({ attempt }: { attempt: Attempt | undefined }): ReactNode {
  const { dispute } = useAnswers();
  if (!attempt) return null;
  if (attempt.grade === null) return <p className="t-gloss">This answer is waiting to be graded.</p>;
  if (attempt.grade === 1 && attempt.errors.length === 0) {
    return (
      <svg className="check" viewBox="0 0 20 20" role="img" aria-label="Right">
        <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  const kinds = [...new Set(attempt.errors.map((e) => KIND_NAMES[e.kind]))];
  return (
    <div className="correction">
      <p className="t-label">{kinds.length > 0 ? kinds.join(', ') : 'Answer'}</p>
      {attempt.corrected && <Corrected given={attempt.answer} corrected={attempt.corrected} />}
      {attempt.errors.map((e, i) => (
        <p key={i} className="t-gloss">
          <Prose>{e.explanation}</Prose>
        </p>
      ))}
      {attempt.disputed ? (
        <p className="t-gloss">You disputed this grade, so it does not count toward a score.</p>
      ) : (
        attempt.errors.length > 0 &&
        attempt.grade < 1 && (
          <button type="button" className="quiet" onClick={() => dispute(attempt)}>
            Dispute this grade
          </button>
        )
      )}
    </div>
  );
}
