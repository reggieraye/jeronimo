import { useEffect, useState } from 'react';
import type { KeyEntry, LoadedPack, NewProfile, Profile } from '../../shared/types';
import { bridge } from './bridge';
import { Landing } from './screens/Landing';
import { LanguageHome } from './screens/LanguageHome';
import { FirstRun } from './screens/FirstRun';
import { Profiles } from './screens/Profiles';
import { Settings } from './screens/Settings';
import { Specimen } from './screens/Specimen';
import { SectionScreen } from './screens/SectionScreen';

type Route =
  | { name: 'loading' }
  | { name: 'firstRun' }
  | { name: 'profiles' }
  | { name: 'landing' }
  | { name: 'settings' }
  | { name: 'specimen' }
  | { name: 'language'; code: string };

export function App() {
  const [route, setRoute] = useState<Route>({ name: 'loading' });
  const [packs, setPacks] = useState<LoadedPack[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      const [loadedPacks, state] = await Promise.all([bridge().packs(), bridge().profiles()]);
      setPacks(loadedPacks);
      setProfiles(state.profiles);
      setProfileId(state.current);
      if (state.profiles.length === 0) setRoute({ name: 'firstRun' });
      else if (state.current === null) setRoute({ name: 'profiles' });
      else setRoute({ name: 'landing' });
    })();
  }, []);

  const profile = profiles.find((p) => p.id === profileId);

  const finishSetup = async (input: NewProfile, keys: KeyEntry) => {
    const created = await bridge().createProfile(input);
    const entered = Object.fromEntries(Object.entries(keys).filter(([, value]) => value?.trim())) as KeyEntry;
    if (Object.keys(entered).length > 0) await bridge().saveKeys(created.id, entered);
    setProfiles((all) => [...all, created]);
    setProfileId(created.id);
    setRoute({ name: 'landing' });
  };

  const chooseProfile = async (id: number) => {
    await bridge().selectProfile(id);
    setProfileId(id);
    setRoute({ name: 'landing' });
  };

  const home = () => setRoute({ name: 'landing' });

  switch (route.name) {
    case 'loading':
      return <div className="theme" />;

    case 'firstRun':
      return (
        <FirstRun packs={packs} onDone={finishSetup} onCancel={profiles.length > 0 ? () => setRoute({ name: 'profiles' }) : undefined} />
      );

    case 'profiles':
      return <Profiles profiles={profiles} onChoose={(id) => void chooseProfile(id)} onNew={() => setRoute({ name: 'firstRun' })} />;

    case 'specimen':
      return <Specimen packs={packs} onBack={() => setRoute({ name: 'settings' })} />;
  }

  if (!profile) return <div className="theme" />;

  switch (route.name) {
    case 'landing':
      return (
        <Landing
          packs={profile.enrollments.flatMap((e) => packs.filter((p) => p.manifest.code === e.code))}
          onOpen={(code) => setRoute({ name: 'language', code })}
          onSettings={() => setRoute({ name: 'settings' })}
        />
      );

    case 'settings':
      return (
        <Settings
          packs={packs}
          profile={profile}
          onProfile={(updated) => setProfiles((all) => all.map((p) => (p.id === updated.id ? updated : p)))}
          onHome={home}
          onSpecimen={() => setRoute({ name: 'specimen' })}
          onSwitchProfile={() => setRoute({ name: 'profiles' })}
        />
      );

    case 'language': {
      const pack = packs.find((p) => p.manifest.code === route.code);
      if (!pack) return <div className="theme" />;
      const section = pack.sections[0];
      return section ? <SectionScreen pack={pack} section={section} onHome={home} /> : <LanguageHome pack={pack} onHome={home} />;
    }
  }
}
