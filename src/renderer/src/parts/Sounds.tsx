import { useState, type ReactNode } from 'react';
import type { Block } from '../../../shared/types';
import { usePlayer } from '../sound';
import { useAnswers } from './answers';
import { DrillLine } from './conversation';

type SoundsBlock = Extract<Block, { type: 'sounds' }>;
type SayBlock = Extract<Block, { type: 'say' }>;

/** One pair: the learner may hear both words, then one is played, and the learner chooses which of the two it was. The answer shows at once, and the pair can be heard again. */
function Pair({ options, says, turn }: { options: [string, string]; says: number; turn: number }) {
  const { speak } = useAnswers();
  const { play, playing } = usePlayer();
  const [chosen, setChosen] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');

  const [loadingBoth, setLoadingBoth] = useState(false);

  /** Says the words given, one after another, in the voice of this pair. */
  const say = async (words: string[], busy: (on: boolean) => void) => {
    setProblem('');
    for (const word of words) {
      busy(true);
      const spoken = await speak(word, turn).catch(() => ({ problem: 'The recording could not be made.' }));
      busy(false);
      if ('problem' in spoken) return setProblem(spoken.problem);
      const played = await play(spoken.url).then(() => true, () => false);
      if (!played) return setProblem('The recording could not be played.');
    }
  };
  const hear = () => say([options[says]!], setLoading);
  const hearBoth = () => say([...options], setLoadingBoth);
  const busy = loading || loadingBoth || playing !== null;

  return (
    <div className="labeled">
      <div className="sound-pair">
        <button type="button" className={`tool${loadingBoth ? ' loading' : ''}`} disabled={busy} onClick={() => void hearBoth()}>
          {loadingBoth ? 'Loading' : 'Hear both'}
        </button>
        <button type="button" className={`tool${loading ? ' loading' : ''}`} disabled={busy} onClick={() => void hear()}>
          {loading ? 'Loading' : 'Play'}
        </button>
        {options.map((word, i) => (
          <label key={word} className="option">
            <input type="radio" checked={chosen === i} onChange={() => setChosen(i)} />
            <span className={`t-target${chosen !== null && i === says ? ' strong' : ''}`}>{word}</span>
          </label>
        ))}
        {chosen !== null && chosen === says && (
          <svg className="check" viewBox="0 0 20 20" role="img" aria-label="Right">
            <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        )}
      </div>
      {chosen !== null && chosen !== says && <p className="t-gloss">The word was {options[says]}. Play it again, and listen for the difference.</p>}
      {problem && <p className="t-gloss">{problem}</p>}
    </div>
  );
}

/** Pairs of words that differ in one sound, for training the ear. Nothing here is graded or kept. */
export function Sounds({ block }: { block: SoundsBlock }) {
  return (
    <div className="block">
      <p className="t-instruction">{block.instruction}</p>
      <div className="prompts close">
        {block.pairs.map((pair, i) => (
          <Pair key={i} options={pair.options} says={pair.says} turn={i} />
        ))}
      </div>
    </div>
  );
}

/** Words to hear and to say, one at a time. */
export function Say({ block }: { block: SayBlock }) {
  return (
    <div className="block">
      <p className="t-instruction">{block.instruction}</p>
      <div className="prompts">
        {block.words.map(({ word, gloss }, i) => (
          <DrillLine key={word} sentence={word} gloss={gloss} turn={i} />
        ))}
      </div>
    </div>
  );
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
