import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { LEVELS, type LevelName } from '../../../shared/levels';
import { PLACEMENT_PARTS, partOf, testProgress, TRANSLATIONS_ASKED, wordList } from '../../../shared/placement';
import type { LoadedPack, PackPlacement, PlacementAnswer, PlacementPart, PlacementResult, PlacementStart, PlacementStep, PlacementText, PlacementView, Profile } from '../../../shared/types';
import { bridge } from '../bridge';
import { HoldButton, hasSpoken, Speaking, TalkProvider, useSectionTalk } from '../parts/conversation';
import { Logotype } from '../parts/Logotype';
import { useMicrophone, usePlayer } from '../sound';
import { Letters } from '../parts/Letters';

/** The letters of the language being tested that a keyboard lacks. */
const LettersOffered = createContext<string | undefined>(undefined);
import { Prose, Target } from '../text';
import { paletteVars } from '../theme';

const PART_NAMES: Record<PlacementPart, string> = { reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: 'Speaking' };

const levelIndex = (level: LevelName) => LEVELS.findIndex((l) => l.name === level);

/** What every page of the test is given. */
interface StepProps {
  pack: LoadedPack;
  placement: PackPlacement;
  profileId: number;
  view: PlacementView;
  busy: boolean;
  onAnswer: (answer: PlacementAnswer) => void;
  onView: (view: PlacementView) => void;
  onLeave: () => void;
}

/** One page of the test: what is asked, with Leave and Continue at the foot. */
function Page({ children, onContinue, ready = true, busy, onLeave }: { children: ReactNode; onContinue: () => void; ready?: boolean; busy: boolean; onLeave: () => void }) {
  const letters = useContext(LettersOffered);
  return (
    <>
      <div className="stage">{children}</div>
      <div className="footer">
        <button type="button" className="quiet" onClick={onLeave}>
          Leave
        </button>
        <Letters letters={letters} />
        <button type="button" className="action" disabled={busy || !ready} onClick={onContinue}>
          Continue
        </button>
      </div>
    </>
  );
}

/** A recording that may be played only so many times. */
function Recording({ profileId, code, text, turn, plays, quiet = false, before, onPlaying, onEnded }: { profileId: number; code: string; text: string; turn: number; plays: number; quiet?: boolean; before?: () => Promise<boolean>; onPlaying?: (playing: boolean) => void; onEnded?: () => void }) {
  const { play } = usePlayer();
  const [state, setState] = useState<'still' | 'loading' | 'playing'>('still');
  const [left, setLeft] = useState(plays);
  const [problem, setProblem] = useState('');

  const start = async () => {
    setProblem('');
    setState('loading');
    try {
      if (before && !(await before())) return;
      const spoken = await bridge().speak(profileId, code, text, turn);
      if ('problem' in spoken) return setProblem(spoken.problem);
      setState('playing');
      onPlaying?.(true);
      await play(spoken.url);
      setLeft((n) => n - 1);
      onEnded?.();
    } catch {
      setProblem('The recording could not be played.');
    } finally {
      setState('still');
      onPlaying?.(false);
    }
  };

  return (
    <>
      <button type="button" className={`${quiet ? 'tool' : 'action'}${state === 'loading' ? ' loading' : ''}`} aria-busy={state === 'loading'} disabled={state !== 'still' || left === 0} onClick={() => void start()}>
        {state === 'loading' ? 'Loading' : state === 'playing' ? 'Playing' : left === plays ? 'Play' : left > 0 ? 'Play again' : 'Played'}
      </button>
      {problem && <p className="t-gloss">{problem}</p>}
    </>
  );
}

function Questions({ text, name, chosen, onChoose }: { text: PlacementText; name: string; chosen: (number | null)[]; onChoose: (question: number, option: number) => void }) {
  return (
    <>
      {text.questions.map((q, i) => (
        <fieldset key={i} className="question">
          <legend className="t-body">{q.question}</legend>
          {q.options.map((option, j) => (
            <label key={j} className="option">
              <input type="radio" name={`${name} ${i}`} checked={chosen[i] === j} onChange={() => onChoose(i, j)} />
              <span className="t-body">{option}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </>
  );
}

function Words({ placement, busy, onAnswer, onLeave }: StepProps) {
  const [words] = useState(() => wordList(placement));
  const [marked, setMarked] = useState<string[]>([]);
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'words', words: marked })}>
      <div className="block">
        <p className="t-instruction">Mark the words whose meaning you know. Some of the words do not exist.</p>
        <div className="word-grid">
          {words.map((word) => (
            <label key={word} className="option">
              <input type="checkbox" checked={marked.includes(word)} onChange={() => setMarked((m) => (m.includes(word) ? m.filter((w) => w !== word) : [...m, word]))} />
              <span className="t-target">{word}</span>
            </label>
          ))}
        </div>
      </div>
    </Page>
  );
}

const UNANSWERED = 'Leave a question unanswered if you do not know the answer.';

function Passage({ placement, level, busy, onAnswer, onLeave }: StepProps & { level: LevelName }) {
  const passage = placement.passages[level];
  const [chosen, setChosen] = useState<(number | null)[]>(passage.questions.map(() => null));
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'passage', level, chosen })}>
      <div className="block">
        <p className="t-instruction">Read the text, and answer the questions.</p>
        {level === 'A1' && <p className="t-gloss">{UNANSWERED}</p>}
        <div className="test-text">
          {passage.text.map((paragraph, i) => (
            <p key={i} className="t-target">
              <Target plain>{paragraph}</Target>
            </p>
          ))}
        </div>
        <Questions text={passage} name={`passage ${level}`} chosen={chosen} onChoose={(q, o) => setChosen((c) => c.map((x, i) => (i === q ? o : x)))} />
      </div>
    </Page>
  );
}

function Heard({ pack, placement, profileId, level, busy, onAnswer, onLeave }: StepProps & { level: LevelName }) {
  const recording = placement.recordings[level];
  const [chosen, setChosen] = useState<(number | null)[]>(recording.questions.map(() => null));
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'recording', level, chosen })}>
      <div className="block">
        <p className="t-instruction">Listen to the recording, and answer the questions. You can play it twice.</p>
        {level === 'A1' && <p className="t-gloss">{UNANSWERED}</p>}
        <Recording profileId={profileId} code={pack.manifest.code} text={recording.text.join('\n\n')} turn={levelIndex(level)} plays={2} />
        <Questions text={recording} name={`recording ${level}`} chosen={chosen} onChoose={(q, o) => setChosen((c) => c.map((x, i) => (i === q ? o : x)))} />
      </div>
    </Page>
  );
}

const plainField = { className: 'field', spellCheck: false, autoComplete: 'off', autoCapitalize: 'off' } as const;

function Dictation({ pack, placement, profileId, level, busy, onAnswer, onLeave }: StepProps & { level: LevelName }) {
  const [text, setText] = useState('');
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'dictation', level, text })}>
      <div className="block">
        <p className="t-instruction">Write down the sentence. You can play it twice.</p>
        <Recording profileId={profileId} code={pack.manifest.code} text={placement.dictation[level]} turn={levelIndex(level)} plays={2} />
        <input {...plainField} aria-label="The sentence" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    </Page>
  );
}

function Translation({ pack, placement, level, busy, onAnswer, onLeave }: StepProps & { level: LevelName }) {
  const asked = placement.translations[level].slice(0, TRANSLATIONS_ASKED);
  const [texts, setTexts] = useState<string[]>(asked.map(() => ''));
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'translation', level, texts })}>
      <div className="block">
        <p className="t-instruction">Translate into {pack.manifest.name}.</p>
        {level === 'A1' && <p className="t-gloss">Leave blank what you cannot translate.</p>}
        <div className="prompts">
          {asked.map(({ prompt }, i) => (
            <label key={i} className="labeled">
              <span className="t-prompt">{prompt}</span>
              <input {...plainField} value={texts[i]} onChange={(e) => setTexts((t) => t.map((x, j) => (j === i ? e.target.value : x)))} />
            </label>
          ))}
        </div>
      </div>
    </Page>
  );
}

function Message({ placement, busy, onAnswer, onLeave }: StepProps) {
  const [text, setText] = useState('');
  return (
    <Page busy={busy} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'message', text })}>
      <div className="block">
        <p className="t-instruction">{placement.message}</p>
        <textarea {...plainField} aria-label="Your message" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    </Page>
  );
}

const NO_MICROPHONE = 'Jeronimo cannot use the microphone. Allow it in the Privacy and Security settings of this computer, then try again.';

function Repeat({ pack, placement, profileId, view, level, index, busy, onAnswer, onView, onLeave }: StepProps & { level: LevelName; index: number }) {
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const microphone = useMicrophone((wav, silent) => {
    if (silent) return setProblem(silent);
    setSending(true);
    setProblem('');
    void bridge()
      .repeatPlacement(profileId, view.id, level, index, wav)
      .then((r) => ('problem' in r ? setProblem(r.problem) : onView(r.ok)))
      .catch(() => setProblem('The sentence could not be sent. Try again.'))
      .finally(() => setSending(false));
  });
  const ready = async () => {
    const granted = await microphone.open();
    setProblem(granted ? '' : NO_MICROPHONE);
    return granted;
  };
  return (
    <Page
      busy={busy || sending || playing || microphone.recording}
      onLeave={onLeave}
      onContinue={() => onAnswer({ kind: 'repeat', level, index, said: { heard: '', pronunciation: null, weak: [] } })}
    >
      <div className="block">
        <p className="t-instruction">Play the sentence, and then repeat it aloud. You can play it twice.</p>
        {level === 'A1' && index === 0 && <p className="t-gloss">If you cannot repeat all of a sentence, say what you remember. If you cannot say any of it, press Continue.</p>}
        {heard && (
          <HoldButton ready={!sending && !busy && !playing} recording={microphone.recording} label={sending ? 'One moment' : 'Hold to speak'} onPress={microphone.press} onRelease={microphone.release} />
        )}
        <Recording
          profileId={profileId}
          code={pack.manifest.code}
          text={placement.repeats[level][index]!}
          turn={levelIndex(level) + index}
          plays={2}
          quiet={heard}
          before={ready}
          onPlaying={setPlaying}
          onEnded={() => setHeard(true)}
        />
        {problem && <p className="t-gloss">{problem}</p>}
      </div>
    </Page>
  );
}

function Talk({ pack, placement, profileId, view, busy, onAnswer, onLeave }: StepProps) {
  const talk = useSectionTalk(profileId, pack.manifest.code, view.conversation);
  return (
    <Page busy={busy} ready={hasSpoken(talk.latest)} onLeave={onLeave} onContinue={() => onAnswer({ kind: 'talk' })}>
      <TalkProvider value={talk}>
        <Speaking block={{ type: 'speaking', ...placement.conversation, items: [] }} pack={pack} test />
      </TalkProvider>
    </Page>
  );
}

function StepPage({ step, ...props }: StepProps & { step: Exclude<PlacementStep, { kind: 'result' }> }) {
  switch (step.kind) {
    case 'words':
      return <Words {...props} />;
    case 'passage':
      return <Passage {...props} level={step.level} />;
    case 'recording':
      return <Heard {...props} level={step.level} />;
    case 'dictation':
      return <Dictation {...props} level={step.level} />;
    case 'translation':
      return <Translation {...props} level={step.level} />;
    case 'message':
      return <Message {...props} />;
    case 'repeat':
      return <Repeat {...props} level={step.level} index={step.index} />;
    case 'talk':
      return <Talk {...props} />;
  }
}

/** The recordings wanted on this page and the next, so that Play answers at once. */
function upcoming(placement: PackPlacement, step: PlacementStep): [string, number][] {
  const at = 'level' in step ? levelIndex(step.level) : 0;
  const near = LEVELS.map((l) => l.name).slice(at, at + 2);
  const recording = (l: LevelName): [string, number] => [placement.recordings[l].text.join('\n\n'), levelIndex(l)];
  const dictation = (l: LevelName): [string, number] => [placement.dictation[l], levelIndex(l)];
  const repeats = (l: LevelName) => placement.repeats[l].map((s, i): [string, number] => [s, levelIndex(l) + i]);
  switch (step.kind) {
    case 'passage':
      return [recording('A1')];
    case 'recording':
      return [...near.map(recording), dictation('A1')];
    case 'dictation':
      return near.map(dictation);
    case 'message':
      return repeats('A1');
    case 'repeat':
      return near.flatMap(repeats);
    default:
      return [];
  }
}

/** The level and the feedback for each skill, and where the learner begins. */
export function PlacementResults({ result, onDone }: { result: PlacementResult; onDone: () => void }) {
  return (
    <>
      <div className="stage">
        <h1 className="t-section-title">Your Levels</h1>
        {PLACEMENT_PARTS.map((part) => (
          <div key={part} className="block">
            <h2 className="t-rule-heading">
              {PART_NAMES[part]}: Level {result.levels[part]}
            </h2>
            <p className="t-body">
              <Prose>{result.feedback[part]}</Prose>
            </p>
          </div>
        ))}
        <div className="block">
          <p className="t-body">You begin at Level {result.begins}.</p>
          <p className="t-gloss">
            The level of each skill is the one to study next. The course begins at the level of your weakest skill, but never more than one level below the next weakest. You can begin at any other
            section by opening it from the contents.
          </p>
        </div>
      </div>
      <div className="footer">
        <span />
        <button type="button" className="action" onClick={onDone}>
          Continue
        </button>
      </div>
    </>
  );
}

/** The test itself, from its first page to the levels at its end. */
function Test({ pack, placement, profileId, onDone, onLeave }: { pack: LoadedPack; placement: PackPlacement; profileId: number; onDone: () => void; onLeave: () => void }) {
  const code = pack.manifest.code;
  const [view, setView] = useState<PlacementView | null>(null);
  const [busy, setBusy] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  const step = view?.step;
  const key = JSON.stringify(step);

  useEffect(() => void bridge().openPlacement(profileId, code).then(setView), [profileId, code]);

  const finish = useCallback(async (id: number) => {
    setBusy(true);
    try {
      setView(await bridge().finishPlacement(profileId, id));
    } catch {
      setView((v) => v && { ...v, problem: 'Something went wrong. Your answers are kept.' });
    } finally {
      setBusy(false);
    }
  }, [profileId]);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
    if (!step) return;
    for (const [text, turn] of upcoming(placement, step)) void bridge().speak(profileId, code, text, turn).catch(() => {});
    if (step.kind === 'result') void finish(view.id);
    // The step is compared by what it says, since every answer brings a new object.
  }, [key]);

  const answer = async (given: PlacementAnswer) => {
    setBusy(true);
    try {
      setView(await bridge().answerPlacement(profileId, view!.id, given));
    } finally {
      setBusy(false);
    }
  };

  const part = step ? partOf(step) : null;
  const at = part ? PLACEMENT_PARTS.indexOf(part) : PLACEMENT_PARTS.length;
  return (
    <div className="theme section" style={paletteVars(pack.manifest.palette)}>
      <nav className="rail" aria-label="Placement test">
        <button className="mark" onClick={onLeave}>
          <Logotype />
        </button>
        <p className="t-rail-title">Placement Test</p>
        <div className="rail-rule" />
        {PLACEMENT_PARTS.map((p, i) => (
          <div key={p} className={`rail-item t-rail${i === at ? ' here' : i > at ? ' ahead' : ''}`} aria-current={i === at ? 'step' : undefined}>
            {PART_NAMES[p]}
          </div>
        ))}
        <div className="rail-spacer" />
        <div className="bar" role="img" aria-label="Test progress">
          <div style={{ width: `${(step ? testProgress(step) : 0) * 100}%` }} />
        </div>
      </nav>
      <div className="main" ref={main}>
        {view && step && step.kind !== 'result' && (
          <LettersOffered.Provider value={pack.manifest.letters}>
            <StepPage key={key} step={step} pack={pack} placement={placement} profileId={profileId} view={view} busy={busy} onAnswer={(a) => void answer(a)} onView={setView} onLeave={onLeave} />
          </LettersOffered.Provider>
        )}
        {view && step?.kind === 'result' && view.result && <PlacementResults result={view.result} onDone={onDone} />}
        {view && step?.kind === 'result' && !view.result && (
          <>
            <div className="stage">
              <div className="block">
                <p className="t-body">{view.problem && !busy ? view.problem : 'Your test is being graded. This takes about a minute.'}</p>
                {view.problem && !busy && (
                  <button type="button" className="action" onClick={() => void finish(view.id)}>
                    Try again
                  </button>
                )}
              </div>
            </div>
            <div className="footer">
              <button type="button" className="quiet" onClick={onLeave}>
                Leave
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The way into a course. The first page offers the test and, until the learner
 * has a place in the course, two other ways in as quiet links under it.
 */
export function Placement({
  pack,
  profile,
  placed,
  onDone,
  onChoose,
  onLeave,
}: {
  pack: LoadedPack;
  profile: Profile;
  /** True when the learner already has a place in the course, which the test will move. */
  placed: boolean;
  /** The learner has a place, and the contents can be shown. */
  onDone: () => void;
  /** Opens the contents, for the learner to choose a section from. */
  onChoose: () => void;
  onLeave: () => void;
}) {
  const code = pack.manifest.code;
  const [start, setStart] = useState<PlacementStart | null>(null);
  const [begun, setBegun] = useState(false);
  useEffect(() => void bridge().placementStart(profile.id, code).then(setStart), [profile.id, code]);

  if (begun) return <Test pack={pack} placement={pack.placement!} profileId={profile.id} onDone={onDone} onLeave={onLeave} />;
  return (
    <div className="theme" style={paletteVars(pack.manifest.palette)}>
      <div className="page">
        <div className="page-top">
          <button className="mark" onClick={onLeave}>
            <Logotype />
          </button>
        </div>
        <div className="page-center">
          {start && (
            <div className="column">
              <h1 className="t-section-title">{pack.manifest.name} Placement Test</h1>
              <p className="t-body">The test covers reading, listening, writing, and speaking. It takes about 15 minutes.</p>
              <p className="t-body">
                The result will determine your place in this course, although you can change it manually if you wish.
                {placed && ' Your existing answers, scores, and reviews are all kept.'}
              </p>
              {!start.ready && <p className="t-body">The test needs a key for each of the four services. Enter them in Settings.</p>}
              <div>
                <button className="action" disabled={!start.ready} onClick={() => setBegun(true)}>
                  {start.unfinished ? 'Continue the test' : 'Begin the test'}
                </button>
              </div>
              {!placed && (
                <div className="other-ways">
                  <button className="quiet" onClick={() => void bridge().beginAtLevel(profile.id, code, 'A1').then(onDone)}>
                    I am new to this language
                  </button>
                  <button className="quiet" onClick={onChoose}>
                    Choose where to begin
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
