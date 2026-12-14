import { useEffect, useState } from 'react';
import { STRICTNESS, STUDY_MODES, type Enrollment, type KeyEntry, type KeyStatus, type LoadedPack, type Preferences, type Profile, type Strictness, type StudyMode } from '../../../shared/types';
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

const STUDY_MODE_NAMES: Record<StudyMode, string> = {
  break: 'Full sessions, with new material',
  term: 'Review only, 10 minutes',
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
          className="field short"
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
  onSwitchProfile,
}: {
  packs: LoadedPack[];
  profile: Profile;
  onProfile: (profile: Profile) => void;
  onHome: () => void;
  onSwitchProfile: () => void;
}) {
  const [status, setStatus] = useState<KeyStatus>();
  const [keys, setKeys] = useState<KeyEntry>({});
  const [message, setMessage] = useState('');
  const [exported, setExported] = useState('');

  const download = async () => {
    try {
      const folder = await bridge().exportData(profile.id);
      if (folder) setExported(`Saved to ${folder}`);
    } catch (error) {
      setExported(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => {
    void bridge().keyStatus(profile.id).then(setStatus);
  }, [profile.id]);

  const saveKeys = async () => {
    const entered = Object.fromEntries(Object.entries(keys).filter(([, value]) => value?.key.trim())) as KeyEntry;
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

  const dirty = Object.values(keys).some((value) => value?.key.trim());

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
          <div className="column settings">
            <h1 className="t-section-title">Settings</h1>

            <section className="settings-group">
              <h2 className="t-rule-heading">Languages</h2>
              <LanguageEditor
                packs={packs}
                enrollments={profile.enrollments}
                onChange={(e) => void setEnrollments(e)}
                confirmRemoval
              />
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Sessions</h2>
              <div className="setting">
              <label className="labeled">
                <span className="t-label">Study pattern</span>
                <select className="select" value={profile.studyMode} onChange={(e) => void update({ studyMode: e.target.value as StudyMode })}>
                  {STUDY_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {STUDY_MODE_NAMES[mode]}
                    </option>
                  ))}
                </select>
              </label>
              {profile.studyMode === 'term' && (
                <p className="t-gloss">
                  Review-only sessions are meant for times when you cannot study regularly. They add no new material, and reviews
                  come due less often.
                </p>
              )}
              </div>
              <div className="setting">
              <NumberSetting
                label="Minutes a day"
                unit="minutes"
                value={profile.dailyMinutes}
                min={5}
                max={600}
                onCommit={(dailyMinutes) => void update({ dailyMinutes })}
              />
              <p className="t-gloss">
                Each part of a session is scaled to this length. {split(profile.dailyMinutes)} A shorter session covers the same
                course over more days. Reviews always come first.
              </p>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Difficulty</h2>
              <div className="setting">
              <NumberSetting
                label="Passing threshold for tests"
                unit="%"
                value={profile.passMark}
                min={50}
                max={100}
                onCommit={(passMark) => void update({ passMark })}
              />
              </div>
              <div className="setting">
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
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Spending</h2>
              <div className="setting">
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
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Service keys</h2>
              <KeyFields values={keys} status={status} onChange={setKeys} />
              <div className="row">
                <p className="t-gloss">{message || 'Keys are encrypted on this computer and never exported or backed up.'}</p>
                <button className="quiet" disabled={!dirty} onClick={() => void saveKeys()}>
                  Store keys
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Your data</h2>
              <div className="setting">
              <BackupFolder folder={profile.backupFolder} onChange={(backupFolder) => void update({ backupFolder })} />
              </div>
              <div className="setting">
              <div className="row">
                <p className="t-body">Download all of my coursework in an open format</p>
                <button className="quiet" onClick={() => void download()}>
                  Download
                </button>
              </div>
              <p className="t-gloss" style={{ overflowWrap: 'anywhere' }}>
                {exported || 'The download can be restored on another computer from the first screen of a new installation.'}
              </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
