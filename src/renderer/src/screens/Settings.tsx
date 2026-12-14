import { useEffect, useState } from 'react';
import { STRICTNESS, type Enrollment, type KeyEntry, type KeyStatus, type LoadedPack, type Preferences, type Profile, type Strictness } from '../../../shared/types';
import { bridge } from '../bridge';
import { BackupFolder } from './BackupFolder';
import { KeyFields } from './KeyFields';
import { LanguageEditor } from './LanguageEditor';

const STRICTNESS_NAMES: Record<Strictness, string> = { lenient: 'Lenient', standard: 'Standard', strict: 'Strict' };
const STRICTNESS_MEANS: Record<Strictness, string> = {
  lenient: 'Small errors in spelling and accents are accepted.',
  standard: 'Every error is marked, but only errors of meaning or grammar lower the grade.',
  strict: 'Every error lowers the grade, including errors in accents and punctuation.',
};

/** A number that is saved when the learner leaves the field, if it is within range. */
function NumberSetting({
  label,
  unit,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Number(text);
    if (text.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) {
      if (n !== value) onCommit(n);
    } else setText(String(value));
  };
  return (
    <label className="labeled">
      <span className="t-label">{label}</span>
      <span className="with-unit">
        <input
          className="field"
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        {unit && <span className="t-body">{unit}</span>}
      </span>
    </label>
  );
}

/** How a session of the given length is divided, in the proportions the spec sets for the core stage. */
function split(minutes: number): string {
  const share = (part: number) => Math.round((minutes * part) / 60);
  return `At ${minutes} minutes, about ${share(15)} go to reviews, ${share(20)} to grammar and new items, ${share(12)} to reading and listening, and ${share(13)} to speaking.`;
}

export function Settings({
  packs,
  profile,
  onProfile,
  onHome,
  onSpecimen,
  onSwitchProfile,
}: {
  packs: LoadedPack[];
  profile: Profile;
  onProfile: (profile: Profile) => void;
  onHome: () => void;
  onSpecimen: () => void;
  onSwitchProfile: () => void;
}) {
  const [status, setStatus] = useState<KeyStatus>();
  const [keys, setKeys] = useState<KeyEntry>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    void bridge().keyStatus(profile.id).then(setStatus);
  }, [profile.id]);

  const saveKeys = async () => {
    const entered = Object.fromEntries(Object.entries(keys).filter(([, value]) => value?.trim())) as KeyEntry;
    try {
      setStatus(await bridge().saveKeys(profile.id, entered));
      setKeys({});
      setMessage('Keys stored.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  };

  const setEnrollments = async (enrollments: Enrollment[]) => onProfile(await bridge().setEnrollments(profile.id, enrollments));
  const update = async (changes: Partial<Preferences>) => onProfile(await bridge().updatePreferences(profile.id, changes));

  const dirty = Object.values(keys).some((value) => value?.trim());

  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <button className="t-logotype" onClick={onHome}>
            Jeronimo
          </button>
          <button className="quiet" onClick={onSwitchProfile}>
            {profile.name}
          </button>
        </div>
        <div className="page-center" style={{ justifyContent: 'flex-start', paddingTop: 24 }}>
          <div className="column" style={{ gap: 44 }}>
            <h1 className="t-section-title">Settings</h1>

            <section className="settings-group">
              <h2 className="t-label ruled">Languages</h2>
              <LanguageEditor
                packs={packs}
                enrollments={profile.enrollments}
                onChange={(e) => void setEnrollments(e)}
                confirmRemoval
              />
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Session length</h2>
              <NumberSetting
                label="Minutes a day"
                value={profile.dailyMinutes}
                min={5}
                max={600}
                onCommit={(dailyMinutes) => void update({ dailyMinutes })}
              />
              <p className="t-gloss">
                Each part of a session is scaled to this length. {split(profile.dailyMinutes)} A shorter session covers the same
                course over more days. Reviews always come first.
              </p>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Difficulty</h2>
              <NumberSetting
                label="Passing threshold for tests"
                unit="%"
                value={profile.passMark}
                min={50}
                max={100}
                onCommit={(passMark) => void update({ passMark })}
              />
              <label className="labeled">
                <span className="t-label">Grading</span>
                <select
                  className="select"
                  value={profile.strictness}
                  onChange={(e) => void update({ strictness: e.target.value as Strictness })}
                >
                  {STRICTNESS.map((level) => (
                    <option key={level} value={level}>
                      {STRICTNESS_NAMES[level]}
                    </option>
                  ))}
                </select>
              </label>
              <p className="t-gloss">
                {STRICTNESS_MEANS[profile.strictness]} Both settings are saved now and take effect when tests are graded, in phase 3
                of the build.
              </p>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Spending</h2>
              <NumberSetting
                label="Monthly spending limit on the AI tech that runs this app"
                unit="USD"
                value={profile.monthlyLimit}
                min={0}
                max={100000}
                onCommit={(monthlyLimit) => void update({ monthlyLimit })}
              />
              <div className="bar" role="img" aria-label="Spending this month">
                <div style={{ width: '0%' }} />
              </div>
              <p className="t-gloss">$0.00 spent this month. Spending is counted once service keys have been entered.</p>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Service keys</h2>
              <KeyFields values={keys} status={status} onChange={setKeys} />
              <div className="row">
                <p className="t-gloss">{message || 'Keys are encrypted on this computer and never exported or backed up.'}</p>
                <button className="quiet" disabled={!dirty} onClick={() => void saveKeys()}>
                  Store keys
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Your data</h2>
              <BackupFolder folder={profile.backupFolder} onChange={(backupFolder) => void update({ backupFolder })} />
              <div className="row">
                <p className="t-body">Download all of my coursework in an open format</p>
                <button className="quiet" disabled>
                  Download
                </button>
              </div>
              <p className="t-gloss">Downloads will be available in the next phase of the build.</p>
            </section>

            <button className="quiet" style={{ alignSelf: 'flex-start' }} onClick={onSpecimen}>
              Font specimen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
