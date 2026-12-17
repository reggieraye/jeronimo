import { useEffect, useState } from 'react';
import { bridge } from '../bridge';

/** One field for a class that has been given a code. A code that is right fills in all four keys. Nothing is shown in an app with no trial. */
export function TrialCode({ accepted, onAccept }: { accepted: boolean; onAccept: (code: string) => void | Promise<void> }) {
  const [offered, setOffered] = useState(false);
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => void bridge().trialOffered().then(setOffered), []);
  if (!offered) return null;

  const attempt = async () => {
    if (!code.trim() || accepted) return;
    if (await bridge().tryTrial(code)) {
      setNote('');
      await onAccept(code);
    } else setNote('That code is not right.');
  };

  return (
    <div className="setting">
      <label className="labeled">
        <span className="t-label">Class code</span>
        <div className="key-field">
          <input
            className="field"
            autoComplete="off"
            spellCheck={false}
            readOnly={accepted}
            placeholder="Enter the code you were given"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onBlur={() => void attempt()}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              void attempt();
            }}
          />
          {accepted && (
            <svg className="check" viewBox="0 0 20 20" role="img" aria-label="The code is right">
              <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
        </div>
      </label>
      <p className="t-gloss" role="status">
        {note || (accepted ? 'All four keys are filled in. Press Finish.' : 'The code fills in all four keys, so you need none of your own.')}
      </p>
    </div>
  );
}
