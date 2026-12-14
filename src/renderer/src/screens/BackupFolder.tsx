import { bridge } from '../bridge';

/** Where a copy of the learner's coursework is written after each session. */
export function BackupFolder({ folder, onChange }: { folder: string | null; onChange: (folder: string) => void }) {
  const choose = async () => {
    const chosen = await bridge().chooseFolder();
    if (chosen) onChange(chosen);
  };
  return (
    <div className="labeled">
      <span className="t-label">Backup folder</span>
      <div className="row">
        <p className="t-body" style={{ overflowWrap: 'anywhere' }}>
          {folder ?? 'Not chosen'}
        </p>
        <button type="button" className="quiet" onClick={() => void choose()}>
          {folder ? 'Change' : 'Choose a folder'}
        </button>
      </div>
      <p className="t-gloss">
        After each session a copy of your coursework is saved here. A folder that syncs to the cloud protects it if this computer is
        lost. Backups begin with the next phase of the build.
      </p>
    </div>
  );
}
