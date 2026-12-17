import type { Profile } from '../../../shared/types';
import { Logotype } from '../parts/Logotype';

export function Profiles({
  profiles,
  onChoose,
  onNew,
  onBack,
}: {
  profiles: Profile[];
  onChoose: (id: number) => void;
  onNew: () => void;
  /** Returns to where the learner came from. Absent when no profile is open yet. */
  onBack?: () => void;
}) {
  return (
    <div className="theme">
      <div className="page">
        <div className="page-center">
          <h1 className="mark">
            <Logotype size="largest" />
          </h1>
          <div className="column" style={{ maxWidth: 360, gap: 0 }}>
            {profiles.map((profile) => (
              <button key={profile.id} className="choice t-language-name" onClick={() => onChoose(profile.id)}>
                {profile.name}
              </button>
            ))}
            <div className="footer" style={{ marginTop: 'var(--space-text)' }}>
              {onBack ? (
                <button className="quiet" onClick={onBack}>
                  Back
                </button>
              ) : (
                <span />
              )}
              <button className="quiet" onClick={onNew}>
                New profile
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
