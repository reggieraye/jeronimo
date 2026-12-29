import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Block, Conversation, ConversationError, ConversationTurn, LoadedPack, PartnerTurn } from '../../../shared/types';
import { bridge } from '../bridge';
import { useMicrophone, usePlayer } from '../sound';
import { InstructionContext, Prose, Target } from '../text';
import { Character } from './Character';
import { Heard } from './Heard';

// The conversation part of a section and the feedback that follows it.

export interface Talk {
  profileId: number;
  code: string;
  sectionId: string;
  /** The latest conversation in this section. */
  latest: Conversation | null;
  /** Reads the latest conversation again. */
  refresh: () => Promise<void>;
  /** Ends the conversation if it is still open, and makes its feedback. */
  finish: () => Promise<void>;
  finishing: boolean;
}

const TalkContext = createContext<Talk | null>(null);
export const TalkProvider = TalkContext.Provider;

function useTalk(): Talk {
  const found = useContext(TalkContext);
  if (!found) throw new Error('No conversation is open');
  return found;
}

export const hasSpoken = (c: Conversation | null): boolean => c?.turns.some((t) => t.speaker === 'learner') ?? false;

/** The conversation of a section, or of a placement test, by the name it is kept under. */
export function useSectionTalk(profileId: number, code: string, sectionId: string): Talk {
  const [latest, setLatest] = useState<Conversation | null>(null);
  const [finishing, setFinishing] = useState(false);

  const refresh = useCallback(async () => setLatest(await bridge().conversation(profileId, code, sectionId)), [profileId, code, sectionId]);
  useEffect(() => void refresh(), [refresh]);

  const finish = useCallback(async () => {
    const now = await bridge().conversation(profileId, code, sectionId);
    if (!now || now.state === 'ready' || !hasSpoken(now)) return setLatest(now);
    setFinishing(true);
    try {
      setLatest(await bridge().endConversation(profileId, now.id));
    } finally {
      setFinishing(false);
    }
  }, [profileId, code, sectionId]);

  return { profileId, code, sectionId, latest, refresh, finish, finishing };
}

type SpeakingBlock = Extract<Block, { type: 'speaking' }>;

/** A button held down while speaking. The space bar does the same. */
export function HoldButton({ ready, recording, onPress, onRelease, label, quiet }: { ready: boolean; recording: boolean; onPress: () => void; onRelease: () => void; label: string; quiet?: boolean }) {
  return (
    <button
      type="button"
      className={`${quiet ? 'tool' : 'action'}${ready || recording ? '' : ' loading'}`}
      disabled={!ready && !recording}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) onPress();
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') onRelease();
      }}
      onBlur={() => recording && onRelease()}
    >
      {recording ? 'Release when you have finished' : label}
    </button>
  );
}

export function Speaking({ block, pack, test = false }: { block: SpeakingBlock; pack: LoadedPack; /** In a placement test the conversation is short and is held once. */ test?: boolean }) {
  const minutes = test ? 'two' : 'ten';
  const talk = useTalk();
  const { profileId, code, sectionId, latest, refresh } = talk;
  const face = useRef<HTMLDivElement>(null);
  const { play, stop, playing } = usePlayer((loudness) => face.current?.style.setProperty('--open', loudness.toFixed(3)));
  const [thinking, setThinking] = useState(false);
  const [last, setLast] = useState<PartnerTurn | null>(null);
  const [problem, setProblem] = useState('');
  const [written, setWritten] = useState(false);
  const [canHear, setCanHear] = useState(false);

  const open = latest?.state === 'open' ? latest : null;
  // Ended by the partner, and still to be corrected.
  const over = latest?.state === 'waiting' && hasSpoken(latest);
  // A conversation left in the middle is taken up where it stopped.
  const earlier = open?.turns.filter((t) => t.speaker === 'partner').at(-1);
  const said = last ?? (open && earlier ? { conversation: open.id, text: earlier.text, url: earlier.url } : null);
  const persona = latest && (open || over) ? latest.persona : block.persona;
  const voice = pack.voices.find((v) => v.name === persona);
  // A speaker with no picture of their own borrows the one drawn for this section.
  const figure = voice?.figure ?? pack.voices.find((v) => v.name === block.persona)?.figure;

  const receive = async (step: Promise<{ ok: PartnerTurn } | { problem: string }>) => {
    setThinking(true);
    setProblem('');
    try {
      const result = await step;
      if ('problem' in result) {
        setProblem(result.problem);
        return;
      }
      setLast(result.ok);
      await refresh();
      if (!result.ok.url) setWritten(true);
      else void play(result.ok.url).catch(() => setWritten(true));
    } catch {
      setProblem('Something went wrong. Your conversation so far is kept.');
    } finally {
      setThinking(false);
    }
  };

  const microphone = useMicrophone((wav, silent) => {
    if (silent) setProblem(silent);
    else if (said) void receive(bridge().say(profileId, said.conversation, wav));
  });

  const listen = async () => {
    const granted = await microphone.open();
    setCanHear(granted);
    if (!granted) setProblem('Jeronimo cannot use the microphone. Allow it in the Privacy and Security settings of this computer, then try again.');
    return granted;
  };

  const begin = async () => {
    setProblem('');
    if (!(await listen())) return;
    setLast(null);
    setWritten(false);
    await receive(bridge().startConversation(profileId, code, sectionId));
  };

  const press = () => {
    stop();
    microphone.press();
  };

  return (
    <div className="block">
      {figure ? <Character pack={pack} figure={figure} element={face} /> : null}
      <p className="t-instruction">
        <Prose>{block.scenario}</Prose>
      </p>
      {over && (
        <>
          <p className="t-body">
            {latest!.persona} has said goodbye. {test ? 'Press Continue to finish the test.' : 'Press Continue to go on.'}
          </p>
          {!test && (
            <button type="button" className="tool" disabled={thinking} onClick={() => void begin()}>
              Begin a new conversation
            </button>
          )}
        </>
      )}
      {!open && !over && (
        <>
          <button type="button" className={`action${thinking ? ' loading' : ''}`} disabled={thinking} onClick={() => void begin()}>
            {thinking ? 'One moment' : hasSpoken(latest) ? 'Begin a new conversation' : 'Begin'}
          </button>
          <p className="t-gloss">Allow about {minutes} minutes.{!test && ' Nothing is corrected until the conversation is over.'}</p>
        </>
      )}
      {open && !canHear && (
        <button type="button" className="action" onClick={() => void listen()}>
          Take up the conversation
        </button>
      )}
      {open && canHear && (
        <>
          <HoldButton
            ready={!thinking}
            recording={microphone.recording}
            label={thinking ? 'One moment' : 'Hold to speak'}
            onPress={press}
            onRelease={microphone.release}
          />
          <p className="t-gloss">{persona} will bring the conversation to a close after about {minutes} minutes. To stop sooner, press Continue.</p>
        </>
      )}
      {problem && <p className="t-gloss">{problem}</p>}
      {open && said && (
        <>
          <div className="talk-tools">
            {said.url && (
              <button type="button" className="tool" disabled={thinking} onClick={() => (playing ? stop() : void play(said.url!).catch(() => setWritten(true)))}>
                {playing ? 'Stop' : 'Hear it again'}
              </button>
            )}
            <button type="button" className="tool" onClick={() => setWritten(!written)}>
              {written ? 'Hide the words' : 'Show the words'}
            </button>
          </div>
          {written && (
            <p className="t-target">
              <Target>{said.text}</Target>
            </p>
          )}
        </>
      )}
    </div>
  );
}

const KIND_NAMES: Record<ConversationError['kind'], string> = {
  grammar: 'Grammar',
  'word choice': 'Word choice',
  register: 'Register',
  pronunciation: 'Pronunciation',
};

/** What was said, with a line under each error. */
function Marked({ turn }: { turn: ConversationTurn }) {
  const spans: { from: number; to: number }[] = [];
  const lower = turn.text.toLowerCase();
  for (const { wrong } of turn.errors) {
    if (!wrong) continue;
    let from = lower.indexOf(wrong.toLowerCase());
    while (from >= 0 && spans.some((s) => from < s.to && from + wrong.length > s.from)) from = lower.indexOf(wrong.toLowerCase(), from + 1);
    if (from >= 0) spans.push({ from, to: from + wrong.length });
  }
  spans.sort((a, b) => a.from - b.from);
  let at = 0;
  return (
    <p className="t-target">
      {spans.map((s, i) => {
        const before = turn.text.slice(at, s.from);
        at = s.to;
        return (
          <span key={i}>
            <Target plain>{before}</Target>
            <span className="wrong">{turn.text.slice(s.from, s.to)}</span>
          </span>
        );
      })}
      <Target plain>{turn.text.slice(at)}</Target>
    </p>
  );
}

function ErrorNote({ error }: { error: ConversationError }) {
  return (
    <div className="correction">
      <p className="t-label">{KIND_NAMES[error.kind]}</p>
      <p className="t-target">
        {/* A word that was said wrongly is said rightly when it is clicked. */}
        {error.kind === 'pronunciation' ? (
          <Heard text={error.correction} turn={0}>
            <Target plain>{error.correction}</Target>
          </Heard>
        ) : (
          <Target plain>{error.correction}</Target>
        )}
      </p>
      <p className="t-gloss">
        <Prose>{error.explanation}</Prose>
      </p>
    </div>
  );
}

function List({ heading, items }: { heading: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="block">
      <p className="t-label ruled">{heading}</p>
      <ul className="plain-list">
        {items.map((item) => (
          <li key={item} className="t-target">
            <Target plain>{item}</Target>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One corrected sentence, to hear and to say. */
export function DrillLine({ sentence, turn, gloss }: { sentence: string; turn: number; /** The meaning of a single word, which is then judged as one. */ gloss?: string }) {
  const { profileId, code } = useTalk();
  const { play, stop, playing } = usePlayer();
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const microphone = useMicrophone((wav, silent) => {
    if (silent) return setResult(silent);
    setBusy(true);
    void bridge()
      .trySentence(profileId, code, sentence, wav)
      .then((r) => {
        if ('problem' in r) setResult(r.problem);
        else if (gloss !== undefined) setResult(r.ok.weak.length > 0 ? 'That was not clear yet. Hear it again, and say it once more.' : 'That was clear.');
        else setResult(r.ok.weak.length > 0 ? `Work on: ${r.ok.weak.join(', ')}.` : 'Every word was clear.');
      })
      .catch(() => setResult('The sentence could not be scored.'))
      .finally(() => setBusy(false));
  });
  const holding = useRef(false);
  const [loading, setLoading] = useState(false);

  const hear = async () => {
    if (playing) return stop();
    setLoading(true);
    const spoken = await bridge().speak(profileId, code, sentence, turn).catch(() => ({ problem: 'The recording could not be made.' }));
    setLoading(false);
    if ('problem' in spoken) setResult(spoken.problem);
    else await play(spoken.url).catch(() => setResult('The recording could not be played.'));
  };
  // The first press also asks for the microphone. If the button is let go while the computer asks, nothing is recorded.
  const press = async () => {
    holding.current = true;
    if (!(await microphone.open())) setResult('Jeronimo cannot use the microphone.');
    else if (holding.current) microphone.press();
  };
  const release = () => {
    holding.current = false;
    microphone.release();
  };

  return (
    <div className="labeled">
      <p className="t-target">
        {gloss === undefined ? <Target plain>{sentence}</Target> : <span className="strong">{sentence}</span>}
        {gloss !== undefined && <span className="t-translation"> {gloss}</span>}
      </p>
      <div className="talk-tools">
        <button type="button" className={`tool${loading ? ' loading' : ''}`} aria-busy={loading} disabled={loading} onClick={() => void hear()}>
          {loading ? 'Loading' : playing ? 'Stop' : 'Hear it'}
        </button>
        <HoldButton quiet ready={!busy} recording={microphone.recording} label={busy ? 'One moment' : 'Hold to speak'} onPress={() => void press()} onRelease={release} />
      </div>
      {result && <p className="t-gloss">{result}</p>}
    </div>
  );
}

/** The corrected conversation. Coming to this page ends the conversation and has it corrected. */
export function Debrief() {
  const instruction = useContext(InstructionContext);
  const { latest, finish, finishing } = useTalk();
  const { play, stop, playing } = usePlayer();
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void finish();
  }, [finish]);

  if (finishing) return <p className="t-body">Your conversation is being corrected. This takes about a minute.</p>;
  if (!latest || !hasSpoken(latest)) return <p className="t-body">Your feedback will appear here after the conversation.</p>;
  if (latest.state !== 'ready') return <p className="t-body">{latest.problem ?? 'The feedback has not been made yet.'}</p>;

  const errors = latest.turns.flatMap((t) => t.errors);
  const sentences = [...new Set(errors.filter((e) => e.kind !== 'pronunciation').map((e) => e.correction))];
  return (
    <>
      <div className="block">
        {errors.length === 0 && <p className="t-body">No errors were found in this conversation.</p>}
        <div className="transcript">
          {latest.turns.map((turn, i) => (
            <div key={i} style={{ display: 'contents' }}>
              <p className="t-gloss">{turn.speaker === 'learner' ? 'You' : latest.persona}</p>
              <div>
                <Marked turn={turn} />
                {turn.speaker === 'learner' && (
                  <div className="talk-tools">
                    {turn.url && (
                      <button type="button" className="tool" onClick={() => (playing === turn.url ? stop() : void play(turn.url!).catch(() => {}))}>
                        {playing === turn.url ? 'Stop' : 'Play'}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="corrections">
                {turn.errors.map((error, j) => (
                  <ErrorNote key={j} error={error} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <List heading="Used in the conversation" items={latest.used} />
      <List heading="Not used" items={latest.unused} />
      <List heading="Added to your reviews" items={latest.reviews} />
      {sentences.length > 0 && (
        <div className="block">
          <p className="t-instruction">{instruction('Say each corrected sentence aloud.')}</p>
          <div className="prompts">
            {sentences.map((sentence, i) => (
              <DrillLine key={sentence} sentence={sentence} turn={i} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** The learner's own errors against one grammar rule, shown where the rule is explained. */
export function RuleErrors({ rule }: { rule: string }) {
  const { latest } = useTalk();
  const errors = latest?.turns.flatMap((t) => t.errors).filter((e) => e.rule === rule) ?? [];
  if (errors.length === 0) return null;
  return (
    <div className="correction">
      <p className="t-label">From your conversation</p>
      {errors.map((e, i) => (
        <div key={i}>
          <p className="t-target">
            <Target plain>{e.correction}</Target>
          </p>
          <p className="t-gloss">You said “{e.wrong}.”</p>
        </div>
      ))}
    </div>
  );
}
