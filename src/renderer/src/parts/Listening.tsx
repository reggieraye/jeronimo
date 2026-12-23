import { useCallback, useEffect, useRef, useState } from 'react';
import { placeOf } from '../../../shared/places';
import type { Block, PartKind, Section } from '../../../shared/types';
import { Target, Prose } from '../text';
import { Feedback, useAnswers, type Answers } from './answers';
import { TypingNote } from './TypingNote';

type ListeningBlock = Extract<Block, { type: 'listening' }>;

/** Everything read aloud in a block, each with the turn that picks its speaker. */
const readAloud = (block: ListeningBlock): [string, number][] => [
  [block.text.join('\n\n'), 0],
  ...block.dictation.map((sentence, i): [string, number] => [sentence, i + 1]),
];

/**
 * Has a section's recordings made before they are wanted, once the learner is a
 * part away from them, so that Play answers at once. Each is made only once ever.
 * If one cannot be made now, Play tries again and says why.
 */
export function usePreparedRecordings(section: Section, part: number, speak: Answers['speak']) {
  const asked = useRef(false);
  const first = section.parts.findIndex((p) => p.kind === 'listening');
  const near = first >= 0 && part >= first - 1 && part <= first;
  useEffect(() => {
    if (!near || asked.current) return;
    asked.current = true;
    const blocks = section.parts[first]!.pages.flatMap((page) => page.blocks).filter((b) => b.type === 'listening');
    for (const [text, turn] of blocks.flatMap(readAloud)) void speak(text, turn).catch(() => {});
  }, [near, first, section, speak]);
}

/** A text read aloud, then sentences to write down. Each recording is made once and afterward plays without a connection. */
export function Listening({ block, kind, page, index }: { block: ListeningBlock; kind: PartKind; page: number; index: number }) {
  const answers = useAnswers();
  // In a test the sentences are graded with the rest, at its end.
  const test = kind === 'test';
  const { speak } = answers;
  const audio = useRef<HTMLAudioElement | null>(null);
  /** Counts the recordings asked for, so that one which arrives late is not played over another. */
  const asked = useRef(0);
  const [playing, setPlaying] = useState<{ turn: number; ready: boolean } | null>(null);
  const [problem, setProblem] = useState('');

  const stop = useCallback(() => {
    asked.current += 1;
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }, []);
  useEffect(() => stop, [stop]);

  const play = async (text: string, turn: number) => {
    const again = playing?.turn === turn;
    stop();
    if (again) return;
    const request = asked.current;
    setProblem('');
    setPlaying({ turn, ready: false });
    try {
      const spoken = await speak(text, turn);
      if (request !== asked.current) return;
      if ('problem' in spoken) {
        setPlaying(null);
        setProblem(spoken.problem);
        return;
      }
      const element = new Audio(spoken.url);
      audio.current = element;
      element.onended = () => request === asked.current && setPlaying(null);
      await element.play();
      setPlaying({ turn, ready: true });
    } catch {
      if (request !== asked.current) return;
      setPlaying(null);
      setProblem('The recording could not be played.');
    }
  };

  const label = (turn: number) => (playing?.turn !== turn ? 'Play' : playing.ready ? 'Stop' : 'Loading');
  const loading = (turn: number) => (playing?.turn === turn && !playing.ready ? ' loading' : '');
  const places = block.dictation.map((_, i) => placeOf(kind, page, index, i));
  const toCheck = places.filter((place) => answers.value(place).trim() && !answers.attempt(place));

  return (
    <div className="block">
      <h2 className="t-rule-heading">
        {/* In a test a title gives nothing away. */}
        <Target plain={kind === 'test'}>{block.title}</Target>
      </h2>
      <p className="t-instruction">
        <Prose>{block.instruction}</Prose>
      </p>
      <TypingNote answers={block.dictation} />
      {block.text.length > 0 && (
      <div>
        <button type="button" className={`action${loading(0)}`} aria-busy={loading(0) !== ''} onClick={() => void play(block.text.join('\n\n'), 0)}>
          {label(0)}
        </button>
      </div>
      )}
      {problem && <p className="t-gloss">{problem}</p>}
      <div className="prompts">
        {block.dictation.map((sentence, i) => {
          const place = places[i]!;
          return (
            <div key={i} className="labeled">
              <div className="dictation">
                <button type="button" className={`tool${loading(i + 1)}`} aria-busy={loading(i + 1) !== ''} aria-label={`${label(i + 1)} sentence ${i + 1}`} onClick={() => void play(sentence, i + 1)}>
                  {label(i + 1)}
                </button>
                <input
                  className="field"
                  aria-label={`Sentence ${i + 1}`}
                  spellCheck={false}
                  autoComplete="off"
                  readOnly={test && !answers.taking}
                  value={answers.value(place)}
                  onChange={(e) => answers.write(place, e.target.value)}
                />
              </div>
              <Feedback attempt={answers.attempt(place)} />
            </div>
          );
        })}
      </div>
      {!test && (
        <button type="button" className="tool" disabled={answers.busy || toCheck.length === 0} onClick={() => void answers.submit(toCheck)}>
          Check answers
        </button>
      )}
    </div>
  );
}
