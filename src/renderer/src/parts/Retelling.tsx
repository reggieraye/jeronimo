import { useEffect, useState } from 'react';
import type { Block } from '../../../shared/types';
import { useMicrophone, usePlayer } from '../sound';
import { Prose } from '../text';

type RetellingBlock = Extract<Block, { type: 'retelling' }>;

/** One telling: a button that begins and ends it, and a bar that fills as the time passes. It ends by itself when the time is up. */
function Telling({ minutes, waiting, onBusy }: { minutes: number; waiting: boolean; onBusy: (busy: boolean) => void }) {
  const length = minutes * 60_000;
  /** Held only as long as this page is open. */
  const [recording, setRecording] = useState<Uint8Array | null>(null);
  const [began, setBegan] = useState<number | null>(null);
  const [passed, setPassed] = useState(0);
  const [problem, setProblem] = useState('');
  const { play, stop, playing } = usePlayer();
  const microphone = useMicrophone((wav, silent) => {
    setBegan(null);
    onBusy(false);
    if (silent) return setProblem(silent);
    setRecording(wav);
  }, length);

  useEffect(() => {
    if (began === null) return;
    const timer = setInterval(() => setPassed(Math.min(1, (Date.now() - began) / length)), 250);
    return () => clearInterval(timer);
  }, [began, length]);

  const begin = async () => {
    stop();
    setProblem('');
    if (!(await microphone.open())) return setProblem('Jeronimo cannot use the microphone. Allow it in the Privacy and Security settings of this computer, then try again.');
    setPassed(0);
    setBegan(Date.now());
    onBusy(true);
    microphone.press();
  };

  return (
    <div className="telling">
      <p className="t-label">{minutes === 1 ? '1 minute' : `${minutes} minutes`}</p>
      <div className="bar" role="img" aria-label="Time passed">
        <div style={{ width: `${passed * 100}%` }} />
      </div>
      <div className="talk-tools">
        {began !== null ? (
          <button type="button" className="action" onClick={microphone.release}>
            Finish
          </button>
        ) : (
          <button type="button" className={recording ? 'tool' : 'action'} disabled={waiting} onClick={() => void begin()}>
            {recording ? 'Tell it again' : 'Begin'}
          </button>
        )}
        {recording && began === null && (
          <button type="button" className="tool" disabled={waiting} onClick={() => (playing ? stop() : void play('telling', recording).catch(() => setProblem('The recording could not be played.')))}>
            {playing ? 'Stop' : 'Listen'}
          </button>
        )}
      </div>
      {problem && <p className="t-gloss">{problem}</p>}
    </div>
  );
}

/** The same story told again in less time, which trains fluency. Nothing is corrected, and no service is called. */
export function Retelling({ block }: { block: RetellingBlock }) {
  const [busy, setBusy] = useState<number | null>(null);
  return (
    <div className="block">
      <p className="t-instruction">
        <Prose>{block.instruction}</Prose>
      </p>
      {block.minutes.map((minutes, i) => (
        <Telling key={i} minutes={minutes} waiting={busy !== null && busy !== i} onBusy={(now) => setBusy(now ? i : null)} />
      ))}
      <p className="t-gloss">Only you hear these recordings. They are not corrected, sent, or kept.</p>
    </div>
  );
}
