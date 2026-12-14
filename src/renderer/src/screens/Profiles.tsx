import type { Profile } from '../../../shared/types';

export function Profiles({
  profiles,
  onChoose,
  onNew,
}: {
  profiles: Profile[];
  onChoose: (id: number) => void;
  onNew: () => void;
}) {
  return (
    <div className="theme">
      <div className="page">
        <div className="page-center">
          <h1 className="t-logotype" style={{ margin: 0, fontSize: 96 }}>Jeronimo</h1>
          <div className="column" style={{ maxWidth: 360, gap: 0 }}>
            {profiles.map((profile) => (
              <button key={profile.id} className="choice t-language-name" onClick={() => onChoose(profile.id)}>
                {profile.name}
              </button>
            ))}
            <button className="quiet" style={{ alignSelf: 'flex-start', marginTop: 16 }} onClick={onNew}>
              New profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
