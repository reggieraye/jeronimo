import { useEffect, useState } from 'react';
import { COURSE_TEXTS, FULL_MINUTES, REVIEW_MINUTES, STRICTNESS, STUDY_MODES, type CourseText, type Enrollment, type KeyStatus, type LoadedPack, type Preferences, type Profile, type Strictness, type StudyMode } from '../../../shared/types';
import { bridge } from '../bridge';
import { BackupFolder } from './BackupFolder';
import { KeyFields } from './KeyFields';
import { LanguageEditor } from './LanguageEditor';
import { Dropdown } from '../parts/Dropdown';
import { Logotype } from '../parts/Logotype';
import { chooseMicrophone, chosenMicrophone, microphones } from '../sound';

const STRICTNESS_NAMES: Record<Strictness, string> = { lenient: 'Lenient', standard: 'Standard', strict: 'Strict' };
const STRICTNESS_MEANS: Record<Strictness, string> = {
  lenient: 'Small errors in spelling and accents are accepted.',
  standard: 'Every error is marked, but only errors of meaning or grammar lower the grade.',
  strict: 'Every error lowers the grade, including errors in accents and punctuation.',
};

const STUDY_MODE_NAMES: Record<StudyMode, string> = {
  break: 'Full sessions',
  term: 'Review sessions',
};

const COURSE_TEXT_NAMES: Record<CourseText, string> = {
  gradual: 'Gradually the language I am learning',
  english: 'English throughout',
};

/** Which microphone the app listens to. It is offered only on a computer that has more than one. */
function MicrophoneSetting() {
  const [found, setFound] = useState<{ id: string; name: string }[]>([]);
  const [chosen, setChosen] = useState(chosenMicrophone);
  useEffect(() => {
    void microphones().then(setFound);
  }, []);
  if (found.length < 2) return null;
  const options = [{ value: '', label: 'The one this computer uses' }, ...found.map((m) => ({ value: m.id, label: m.name }))];
  return (
    <section className="settings-group">
      <h2 className="t-rule-heading">Microphone</h2>
      <div className="setting">
        <div className="labeled">
          <span className="t-label">Microphone</span>
          <Dropdown
            label="Microphone"
            value={found.some((m) => m.id === chosen) ? chosen : ''}
            options={options}
            onChange={(id) => {
              chooseMicrophone(id);
              setChosen(id);
            }}
            stretch
          />
        </div>
      </div>
    </section>
  );
}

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

export function Settings({
  packs,
  profile,
  onProfile,
  onHome,
  onSwitchProfile,
  onPlacement,
  onScores,
  onRemoved,
}: {
  packs: LoadedPack[];
  profile: Profile;
  onProfile: (profile: Profile) => void;
  onHome: () => void;
  onSwitchProfile: () => void;
  /** Opens the placement test of a language. */
  onPlacement: (code: string) => void;
  onScores: () => void;
  /** Called when the learner has removed this profile. */
  onRemoved: () => void;
}) {
  const [status, setStatus] = useState<KeyStatus>();
  const [exported, setExported] = useState('');
  const [spent, setSpent] = useState(0);
  const [withWork, setWithWork] = useState<string[]>([]);
  const [taken, setTaken] = useState<string[]>([]);
  // Removing a profile takes two presses. The second is asked for in the button itself.
  const [removing, setRemoving] = useState(false);
  const remove = async () => {
    if (!removing) return setRemoving(true);
    await bridge().removeProfile(profile.id);
    onRemoved();
  };

  // Asked again whenever the languages change, since a removal empties one.
  useEffect(() => {
    void bridge().languagesWithWork(profile.id).then(setWithWork).catch(() => {});
  }, [profile.id, profile.enrollments]);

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
    void bridge().spending(profile.id).then(setSpent);
    void bridge().placementsTaken(profile.id).then(setTaken);
  }, [profile.id]);

  const setEnrollments = async (enrollments: Enrollment[]) => onProfile(await bridge().setEnrollments(profile.id, enrollments));
  const update = async (changes: Partial<Preferences>) => onProfile(await bridge().updatePreferences(profile.id, changes));

  // Every language the learner has added is listed, so that the list agrees with the languages above it. One with no test yet says so.
  const tested = profile.enrollments.flatMap((e) => packs.filter((p) => p.manifest.code === e.code));

  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <button className="mark" onClick={onHome}>
            <Logotype />
          </button>
          <button className="quiet" onClick={onSwitchProfile}>
            {profile.name}
          </button>
        </div>
        <div className="page-center from-top">
          <div className="column settings">
            <h1 className="t-section-title">Settings</h1>

            <section className="settings-group">
              <h2 className="t-rule-heading">Languages</h2>
              <LanguageEditor
                packs={packs}
                enrollments={profile.enrollments}
                onChange={(e) => void setEnrollments(e)}
                confirmRemoval
                withWork={withWork}
                onDownload={() => void download()}
              />
              <div className="setting">
                <div className="labeled">
                  <span className="t-label">Language of the course text</span>
                  <Dropdown label="Language of the course text" value={profile.courseText} options={COURSE_TEXTS.map((text) => ({ value: text, label: COURSE_TEXT_NAMES[text] }))} onChange={(courseText) => void update({ courseText })} stretch />
                </div>
                <p className="t-gloss">
                  {profile.courseText === 'gradual'
                    ? 'Everything is explained in English at A1. Short instructions change at A2, all instructions and definitions at B1, and grammar and corrections at B2.'
                    : 'Instructions, definitions, grammar, and corrections are in English at every level.'}
                </p>
              </div>
            </section>

            {tested.length > 0 && (
              <section className="settings-group">
                <h2 className="t-rule-heading">Placement tests</h2>
                <div>
                  {tested.map(({ manifest, placement }) => (
                    <div key={manifest.code} className="row">
                      <p className="t-body">{manifest.name}</p>
                      {placement ? (
                        <button className="quiet" onClick={() => onPlacement(manifest.code)}>
                          {taken.includes(manifest.code) ? 'Retake the test' : 'Take the test'}
                        </button>
                      ) : (
                        <p className="t-gloss placement-none">Not written yet</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="settings-group">
              <h2 className="t-rule-heading">Sessions</h2>
              <div className="setting">
              <div className="labeled">
                <span className="t-label">Study pattern</span>
                <Dropdown label="Study pattern" value={profile.studyMode} options={STUDY_MODES.map((mode) => ({ value: mode, label: STUDY_MODE_NAMES[mode] }))} onChange={(studyMode) => void update({ studyMode })} stretch />
              </div>
              <p className="t-gloss">
                {profile.studyMode === 'term'
                  ? 'A review session brings back what you are closest to forgetting, and adds nothing new. It is meant for times when you cannot study regularly.'
                  : 'A full session begins with reviews, for about a quarter of its length, and then goes on to new material.'}
              </p>
              </div>
              <div className="setting">
              {profile.studyMode === 'term' ? (
                <NumberSetting
                  key="review"
                  label="Minutes a day"
                  unit="minutes"
                  value={profile.reviewMinutes}
                  min={REVIEW_MINUTES[0]}
                  max={REVIEW_MINUTES[1]}
                  onCommit={(reviewMinutes) => void update({ reviewMinutes })}
                />
              ) : (
                <NumberSetting
                  key="full"
                  label="Minutes a day"
                  unit="minutes"
                  value={profile.dailyMinutes}
                  min={FULL_MINUTES[0]}
                  max={FULL_MINUTES[1]}
                  onCommit={(dailyMinutes) => void update({ dailyMinutes })}
                />
              )}
              <p className="t-gloss">
                From {(profile.studyMode === 'term' ? REVIEW_MINUTES : FULL_MINUTES).join(' to ')} minutes.
              </p>
              </div>
            </section>

            <MicrophoneSetting />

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
              <div className="labeled">
                <span className="t-label">Grading</span>
                <Dropdown label="Grading" value={profile.strictness} options={STRICTNESS.map((level) => ({ value: level, label: STRICTNESS_NAMES[level] }))} onChange={(strictness) => void update({ strictness })} stretch />
              </div>
              <p className="t-gloss">
                {STRICTNESS_MEANS[profile.strictness]}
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
                <div style={{ width: `${profile.monthlyLimit > 0 ? Math.min(100, (spent / profile.monthlyLimit) * 100) : 0}%` }} />
              </div>
              <p className="t-gloss">
                ${spent.toFixed(2)} spent this month, counted at each provider’s list price. Free allowances are not deducted. At the
                limit, the paid services stop until you raise it or the month ends.
              </p>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Service keys</h2>
              <p className="t-gloss">
                Paste a key, and it is checked and stored at once. Keys are encrypted on this computer and never exported or backed up.
              </p>
              <KeyFields
                status={status}
                onAccept={async (service, choice) => setStatus(await bridge().saveKeys(profile.id, { [service]: choice }))}
              />
            </section>

            <section className="settings-group">
              <h2 className="t-rule-heading">Your data</h2>
              <p className="t-gloss">
                Because of the way Jeronimo is built, all of your data lives on your computer, and only you have access to it. If you lose your computer without having set up a backup, no one will
                have your data, not even you. Note, however, that what you write and say is sent to the services whose keys are entered above.
              </p>
              <div className="row">
                <p className="t-body">Scores for each course</p>
                <button className="quiet" onClick={onScores}>
                  Open
                </button>
              </div>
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
              <div className="setting">
              <div className="row">
                <p className="t-body">Remove this profile</p>
                <button className="quiet" onClick={() => void remove()} onBlur={() => setRemoving(false)}>
                  {removing ? 'Confirm removal' : 'Remove'}
                </button>
              </div>
              <p className="t-gloss">Removing {profile.name} deletes its coursework, keys, and recordings from this computer. A backup or a download made earlier is kept.</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
