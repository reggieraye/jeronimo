import { useEffect, useRef, useState } from 'react';
import type { LoadedPack, ReviewCard, ReviewResult, ReviewSession } from '../../../shared/types';
import { bridge } from '../bridge';
import { paletteVars } from '../theme';
import { Corrected } from '../parts/Corrected';
import { Logotype } from '../parts/Logotype';

interface Queued extends ReviewCard {
  /** A card missed earlier in this session. It is shown again until it is right, without changing the schedule. */
  again?: boolean;
}

/**
 * One review per screen. A right answer shows a check for a moment and moves on. A wrong one shows
 * the accepted answer at once, and the card returns later in the session.
 */
export function ReviewScreen({
  pack,
  profileId,
  session,
  onDone,
  onBack,
  onLeave,
}: {
  pack: LoadedPack;
  profileId: number;
  session: ReviewSession;
  onDone: () => void;
  /** Leaves the reviews for the contents of the course. Answers already given are kept, and the rest stay due. */
  onBack: () => void;
  /** Leaves the language. */
  onLeave: () => void;
}) {
  const [queue, setQueue] = useState<Queued[]>(session.cards);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [missed, setMissed] = useState<ReviewResult | null>(null);
  const [busy, setBusy] = useState(false);
  // A right answer shows a check for a moment, so that the learner knows it was right, and then the next card comes.
  const [right, setRight] = useState(false);
  const began = useRef(Date.now());
  const shown = useRef(Date.now());
  const field = useRef<HTMLInputElement>(null);

  const card = queue[index];

  useEffect(() => {
    shown.current = Date.now();
    field.current?.focus();
  }, [index]);

  useEffect(() => {
    if (!card) onDone();
  }, [card, onDone]);

  if (!card) return <div className="theme" style={paletteVars(pack.manifest.palette)} />;

  const advance = (current: Queued[]) => {
    // When the session's time is up, new cards stop; only cards missed today remain.
    const timeUp = Date.now() - began.current > session.minutes * 60_000;
    let next = index + 1;
    while (timeUp && next < current.length && !current[next]!.again) next += 1;
    setMissed(null);
    setRight(false);
    setAnswer('');
    setIndex(next);
  };

  const submit = async () => {
    if (busy || right) return;
    if (missed) return advance(queue);
    if (!answer.trim()) return;
    setBusy(true);
    try {
      const result = await bridge().answerReview(
        profileId,
        pack.manifest.code,
        card.itemId,
        card.skill,
        answer,
        Date.now() - shown.current,
        !card.again,
      );
      if (result.correct) {
        setRight(true);
        setTimeout(() => advance(queue), 700);
      }
      else {
        const longer = [...queue, { ...card, again: true }];
        setQueue(longer);
        setMissed(result);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="theme section" style={paletteVars(pack.manifest.palette)}>
      <nav className="rail" aria-label="Review">
        <button className="mark" onClick={onLeave}>
          <Logotype />
        </button>
        <p className="t-rail-title">Review</p>
        <div className="rail-rule" />
        <div className="rail-spacer" />
        <div className="bar" role="img" aria-label="Review progress">
          <div style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
      </nav>

      <form
        className="main"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="stage" key={index}>
          <div className="block">
            <p className="t-instruction">{card.instruction}</p>
            <p className="t-prompt">{card.prompt}</p>
            <div className="review-answer">
            <input
              ref={field}
              className="field"
              aria-label="Your answer"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={missed !== null || right}
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
            />
            {right && (
              <svg className="check" viewBox="0 0 20 20" role="img" aria-label="Right">
                <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            )}
            </div>
            {missed && (
              <div className="correction">
                <p className="t-label">Answer</p>
                <Corrected given={answer} corrected={missed.expected} />
              </div>
            )}
          </div>
        </div>
        <div className="footer">
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
          <button type="submit" className="action" disabled={busy || right || (!missed && !answer.trim())}>
            Continue
          </button>
        </div>
      </form>
    </div>
  );
}
