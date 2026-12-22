import { useEffect, useState, type ReactNode } from 'react';
import { usePlayer } from '../sound';
import { useAnswers } from './answers';

/**
 * Makes the recordings of a list of words while the learner reads the list, one after another,
 * so that a click on a word plays it at once. Each word keeps the voice it has when clicked.
 */
export function HeardAhead({ texts }: { texts: string[] }) {
  const { speak } = useAnswers();
  const list = texts.join('\n');
  useEffect(() => {
    let left = false;
    void (async () => {
      for (const [turn, text] of list.split('\n').entries()) {
        if (left) return;
        await speak(text, turn).catch(() => {});
      }
    })();
    return () => {
      left = true;
    };
  }, [list, speak]);
  return null;
}

/** A word of the vocabulary, which is said when it is clicked. The recording is made the first time and kept. */
export function Heard({ text, turn, children }: { text: string; turn: number; children: ReactNode }) {
  const { speak } = useAnswers();
  const { play, playing } = usePlayer();
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');

  const hear = async () => {
    if (loading || playing !== null) return;
    setProblem('');
    setLoading(true);
    const spoken = await speak(text, turn).catch(() => ({ problem: 'The recording could not be made.' }));
    setLoading(false);
    if ('problem' in spoken) setProblem(spoken.problem);
    else await play(spoken.url).catch(() => setProblem('The recording could not be played.'));
  };

  return (
    <>
      <button type="button" className={`heard${loading ? ' loading' : ''}`} aria-label={`Hear ${text}`} onClick={() => void hear()}>
        {children}
      </button>
      {problem && <span className="t-gloss heard-problem">{problem}</span>}
    </>
  );
}
