import { useEffect, useState } from 'react';
import type { KeyEntry, LoadedPack, NewProfile, Profile } from '../../shared/types';
import { bridge } from './bridge';
import { FreePeriodOver } from './screens/FreePeriodOver';
import { Landing } from './screens/Landing';
import { FirstRun } from './screens/FirstRun';
import { Profiles } from './screens/Profiles';
import { Scores } from './screens/Scores';
import { Settings } from './screens/Settings';
import { Study } from './screens/Study';
import { paletteVars } from './theme';

type Route =
  | { name: 'loading' }
  | { name: 'firstRun' }
  | { name: 'profiles' }
  | { name: 'landing' }
  | { name: 'freePeriodOver'; spent: number }
  | { name: 'settings' }
  | { name: 'scores' }
  | { name: 'language'; code: string; placement?: boolean };

export function App() {
  const [route, setRoute] = useState<Route>({ name: 'loading' });
  // Every language is held without its lessons. A course is fetched whole when the learner opens it, and kept.
  const [packs, setPacks] = useState<LoadedPack[]>([]);
  const [courses, setCourses] = useState<Record<string, LoadedPack>>({});
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});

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

  // The tile bars are read afresh whenever the landing page comes up.
  useEffect(() => {
    if (route.name === 'landing' && profileId !== null) void bridge().progress(profileId).then(setProgress);
  }, [route.name, profileId, profile?.enrollments]);

  const opened = route.name === 'language' ? route.code : null;
  useEffect(() => {
    if (opened === null || courses[opened]) return;
    void bridge()
      .pack(opened)
      .then((pack) => pack && setCourses((all) => ({ ...all, [opened]: pack })));
  }, [opened, courses]);

  const finishSetup = async (input: NewProfile, keys: KeyEntry) => {
    const created = await bridge().createProfile(input);
    const entered = Object.fromEntries(Object.entries(keys).filter(([, value]) => value?.key.trim())) as KeyEntry;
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

  // A learner who has relied on the free period is told once, when it is over, what it cost and what to do.
  useEffect(() => {
    if (route.name !== 'landing' || profileId === null) return;
    void bridge()
      .sponsorship(profileId)
      .then((s) => s && s.ended && s.relying && !s.told && s.spent > 0 && setRoute({ name: 'freePeriodOver', spent: s.spent }));
  }, [route.name, profileId]);

  /** Leaving a language ends the session, which is when the backup is written. */
  const endSession = () => {
    if (profileId !== null) void bridge().endSession(profileId);
    home();
  };

  const settingsFromCourse = () => {
    if (profileId !== null) void bridge().endSession(profileId);
    setRoute({ name: 'settings' });
  };

  const restored = (restoredProfile: Profile) => {
    setProfiles((all) => [...all, restoredProfile]);
    setProfileId(restoredProfile.id);
    setRoute({ name: 'landing' });
  };

  switch (route.name) {
    case 'loading':
      return <div className="theme" />;

    case 'firstRun':
      return (
        <FirstRun
          packs={packs}
          onDone={finishSetup}
          onRestored={restored}
          onCancel={profiles.length > 0 ? () => setRoute({ name: 'profiles' }) : undefined}
        />
      );

    case 'profiles':
      return (
        <Profiles
          profiles={profiles}
          onChoose={(id) => void chooseProfile(id)}
          onNew={() => setRoute({ name: 'firstRun' })}
          onBack={profile ? () => setRoute({ name: 'settings' }) : undefined}
        />
      );
  }

  if (!profile) return <div className="theme" />;

  switch (route.name) {
    case 'landing':
      return (
        <Landing
          packs={profile.enrollments.flatMap((e) => packs.filter((p) => p.manifest.code === e.code))}
          progress={progress}
          onOpen={(code) => setRoute({ name: 'language', code })}
          onSettings={() => setRoute({ name: 'settings' })}
        />
      );

    case 'freePeriodOver': {
      const read = (next: Route) => {
        void bridge().sponsorshipTold(profile.id);
        setRoute(next);
      };
      return <FreePeriodOver spent={route.spent} onSettings={() => read({ name: 'settings' })} onLater={() => read({ name: 'landing' })} />;
    }

    case 'settings':
      return (
        <Settings
          packs={packs}
          profile={profile}
          onProfile={(updated) => setProfiles((all) => all.map((p) => (p.id === updated.id ? updated : p)))}
          onHome={home}
          onSwitchProfile={() => setRoute({ name: 'profiles' })}
          onPlacement={(code) => setRoute({ name: 'language', code, placement: true })}
          onScores={() => setRoute({ name: 'scores' })}
          onRemoved={() => {
            const left = profiles.filter((p) => p.id !== profile.id);
            setProfiles(left);
            setProfileId(null);
            setRoute(left.length === 0 ? { name: 'firstRun' } : { name: 'profiles' });
          }}
        />
      );

    case 'scores':
      return <Scores packs={packs} profile={profile} onBack={() => setRoute({ name: 'settings' })} onHome={home} />;

    case 'language': {
      const pack = courses[route.code];
      // The course is being read from disk. The page waits in the colors of the language.
      if (!pack) {
        const palette = packs.find((p) => p.manifest.code === route.code)?.manifest.palette;
        return <div className="theme" style={palette ? paletteVars(palette) : undefined} />;
      }
      return <Study key={pack.manifest.code} pack={pack} profile={profile} placement={route.placement} onHome={endSession} onSettings={settingsFromCourse} />;
    }
  }
}
