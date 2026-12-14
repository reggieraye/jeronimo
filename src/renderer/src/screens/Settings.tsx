import { useEffect, useState } from 'react';
import type { KeyEntry, KeyStatus, LoadedPack, Profile } from '../../../shared/types';
import { bridge } from '../bridge';
import { KeyFields } from './KeyFields';
import { LanguageChoices } from './LanguageChoices';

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

  const setLanguages = async (languages: string[]) => {
    if (languages.length === 0) return;
    onProfile(await bridge().setLanguages(profile.id, languages));
  };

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
              <h2 className="t-label ruled">Languages</h2>
              <LanguageChoices packs={packs} chosen={profile.languages} onChange={(l) => void setLanguages(l)} />
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Spending this month</h2>
              <div className="bar" role="img" aria-label="Spending this month">
                <div style={{ width: '0%' }} />
              </div>
              <p className="t-body">$0.00 of ${profile.monthlyLimit.toFixed(2)}</p>
              <p className="t-gloss">The meter begins counting when the services are connected.</p>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Difficulty</h2>
              <p className="t-body">Pass mark 85%. {profile.dailyMinutes} minutes a day.</p>
              <p className="t-gloss">Grading strictness and session length become adjustable with the engine.</p>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Backup location</h2>
              <div className="row">
                <p className="t-body">Not chosen</p>
                <button className="quiet" disabled>
                  Choose a folder
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Your data</h2>
              <div className="row">
                <p className="t-body">Everything you have done, in open formats.</p>
                <button className="quiet" disabled>
                  Download
                </button>
              </div>
            </section>

            <section className="settings-group">
              <h2 className="t-label ruled">Type</h2>
              <div className="row">
                <p className="t-body">Every size and weight in use, and the palette.</p>
                <button className="quiet" onClick={onSpecimen}>
                  Font specimen
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
