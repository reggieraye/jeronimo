import { useState } from 'react';
import type { Enrollment, KeyEntry, LoadedPack, NewProfile } from '../../../shared/types';
import { BackupFolder } from './BackupFolder';
import { KeyFields } from './KeyFields';
import { LanguageEditor } from './LanguageEditor';

const STEPS = ['Profile', 'Languages', 'Preferences', 'Keys'] as const;
const LATER = 'This can be changed later in Settings.';

/** Four steps, each on its own screen: a profile, its languages, preferences, service keys. */
export function FirstRun({
  packs,
  onDone,
  onCancel,
}: {
  packs: LoadedPack[];
  onDone: (profile: NewProfile, keys: KeyEntry) => Promise<void>;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [name, setName] = useState('');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [dailyMinutes, setDailyMinutes] = useState('60');
  const [monthlyLimit, setMonthlyLimit] = useState('25');
  const [passMark, setPassMark] = useState('85');
  const [backupFolder, setBackupFolder] = useState<string | null>(null);
  const [keys, setKeys] = useState<KeyEntry>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const minutes = Number(dailyMinutes);
  const limit = Number(monthlyLimit);
  const pass = Number(passMark);
  const valid = [
    name.trim().length > 0,
    enrollments.length > 0,
    Number.isFinite(minutes) &&
      minutes >= 5 &&
      minutes <= 600 &&
      monthlyLimit.trim() !== '' &&
      Number.isFinite(limit) &&
      limit >= 0 &&
      Number.isFinite(pass) &&
      pass >= 50 &&
      pass <= 100,
    true,
  ];
  const ready = valid[step];

  const goTo = (target: number) => {
    setStep(target);
    setReached((r) => Math.max(r, target));
  };
  // A step label is a link once that step has been visited, as long as every step before it is complete.
  const canJump = (target: number) => target !== step && target <= reached && valid.slice(0, target).every(Boolean);

  const forward = async () => {
    if (step < STEPS.length - 1) return goTo(step + 1);
    setBusy(true);
    try {
      await onDone({ name: name.trim(), enrollments, dailyMinutes: minutes, monthlyLimit: limit, passMark: pass, backupFolder }, keys);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };

  return (
    <div className="theme">
      <form
        className="page"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && !busy) void forward();
        }}
      >
        <div className="page-top">
          <span className="t-logotype" style={{ fontSize: 40 }}>
            Jeronimo
          </span>
          {onCancel && (
            <button type="button" className="quiet" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
        <div className="page-center">
          <div className="steps">
            {STEPS.map((label, index) => (
              <button
                key={label}
                type="button"
                className={`t-label step${index === step ? ' now' : ''}`}
                disabled={!canJump(index)}
                aria-current={index === step ? 'step' : undefined}
                onClick={() => goTo(index)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="column">
            {step === 0 && (
              <>
                <h1 className="t-section-title">Who is learning?</h1>
                <p className="t-body">
                  Each learner gets their own private profile, stored on their own machine. Only you have access to your data.
                </p>
                <input
                  className="field"
                  autoFocus
                  placeholder="Full name, or just a username"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </>
            )}
            {step === 1 && (
              <>
                <h1 className="t-section-title">Which languages?</h1>
                <LanguageEditor packs={packs} enrollments={enrollments} onChange={setEnrollments} />
                <p className="t-gloss">{LATER}</p>
              </>
            )}
            {step === 2 && (
              <>
                <h1 className="t-section-title">Global preferences</h1>
                <label className="labeled">
                  <span className="t-label">Minutes a day</span>
                  <input className="field" inputMode="numeric" value={dailyMinutes} onChange={(e) => setDailyMinutes(e.target.value)} />
                </label>
                <label className="labeled">
                  <span className="t-label">Monthly spending limit on the AI tech that runs this app</span>
                  <span className="with-unit">
                    <input className="field" inputMode="decimal" value={monthlyLimit} onChange={(e) => setMonthlyLimit(e.target.value)} />
                    <span className="t-body">USD</span>
                  </span>
                </label>
                <label className="labeled">
                  <span className="t-label">Passing threshold for tests</span>
                  <span className="with-unit">
                    <input className="field" inputMode="numeric" value={passMark} onChange={(e) => setPassMark(e.target.value)} />
                    <span className="t-body">%</span>
                  </span>
                </label>
                <BackupFolder folder={backupFolder} onChange={setBackupFolder} />
                <p className="t-gloss">{LATER}</p>
              </>
            )}
            {step === 3 && (
              <>
                <h1 className="t-section-title">Service keys</h1>
                <p className="t-body">
                  Jeronimo needs outside services to run, and each has its own service key. The good news is that this keeps Jeronimo
                  free, with its source public, and means your data is never stored anywhere but this computer. The “bad” news is that
                  you have to set up and pay for these services yourself, and each has its own approach to your data.
                </p>
                <p className="t-body">
                  Reviews, readings, and drills work without keys. Conversation, grading, and new audio stay off until the keys are in.
                </p>
                <KeyFields values={keys} onChange={setKeys} />
                <p className="t-gloss">{LATER}</p>
              </>
            )}
            {problem && <p className="t-body">{problem}</p>}
            <div className="footer">
              {step > 0 ? (
                <button type="button" className="quiet" onClick={() => setStep(step - 1)}>
                  Back
                </button>
              ) : (
                <span />
              )}
              <button type="submit" className="action" disabled={!ready || busy}>
                {step === STEPS.length - 1 ? 'Finish' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
