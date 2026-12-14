import { useState } from 'react';
import type { KeyEntry, LoadedPack, NewProfile } from '../../../shared/types';
import { KeyFields } from './KeyFields';
import { LanguageChoices } from './LanguageChoices';

const STEPS = ['Profile', 'Languages', 'Preferences', 'Keys'] as const;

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
  const [name, setName] = useState('');
  const [languages, setLanguages] = useState(packs.map((p) => p.manifest.code));
  const [dailyMinutes, setDailyMinutes] = useState('60');
  const [monthlyLimit, setMonthlyLimit] = useState('25');
  const [keys, setKeys] = useState<KeyEntry>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const minutes = Number(dailyMinutes);
  const limit = Number(monthlyLimit);
  const ready = [
    name.trim().length > 0,
    languages.length > 0,
    Number.isFinite(minutes) && minutes >= 5 && minutes <= 600 && Number.isFinite(limit) && limit >= 0,
    true,
  ][step];

  const forward = async () => {
    if (step < STEPS.length - 1) return setStep(step + 1);
    setBusy(true);
    try {
      await onDone({ name: name.trim(), languages, dailyMinutes: minutes, monthlyLimit: limit }, keys);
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
              <span key={label} className={`t-label${index === step ? ' now' : ''}`}>
                {label}
              </span>
            ))}
          </div>

          <div className="column">
            {step === 0 && (
              <>
                <h1 className="t-section-title">Who is learning?</h1>
                <p className="t-body">Each learner has a separate, private profile. Nothing is compared between them.</p>
                <input className="field" autoFocus placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              </>
            )}
            {step === 1 && (
              <>
                <h1 className="t-section-title">Which languages?</h1>
                <LanguageChoices packs={packs} chosen={languages} onChange={setLanguages} />
              </>
            )}
            {step === 2 && (
              <>
                <h1 className="t-section-title">How much, and at what cost?</h1>
                <label className="labeled">
                  <span className="t-label">Minutes a day</span>
                  <input className="field" inputMode="numeric" value={dailyMinutes} onChange={(e) => setDailyMinutes(e.target.value)} />
                </label>
                <label className="labeled">
                  <span className="t-label">Monthly spending limit, in dollars</span>
                  <input className="field" inputMode="decimal" value={monthlyLimit} onChange={(e) => setMonthlyLimit(e.target.value)} />
                </label>
                <p className="t-gloss">Both can be changed later in Settings.</p>
              </>
            )}
            {step === 3 && (
              <>
                <h1 className="t-section-title">Service keys</h1>
                <p className="t-body">
                  Conversation and grading use outside services that you pay directly. Keys are encrypted on this computer and are never
                  exported or backed up. Leave any of them empty for now.
                </p>
                <KeyFields values={keys} onChange={setKeys} />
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
