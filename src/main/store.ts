import { DatabaseSync } from 'node:sqlite';
import { STRICTNESS, type Enrollment, type NewProfile, type Preferences, type Profile, type Strictness } from '../shared/types';

// Learner data lives in one local SQLite file. Phase 1 holds only profiles,
// their preferences and their languages; the full data model arrives with the
// engine in phase 2. Service keys are never stored here, because this file is
// exported and backed up.

const DEFAULTS: Preferences = {
  dailyMinutes: 60,
  monthlyLimit: 25,
  passMark: 85,
  strictness: 'standard',
  backupFolder: null,
};

interface ProfileRow {
  id: number;
  name: string;
  daily_minutes: number;
  monthly_limit: number;
  pass_mark: number;
  strictness: string;
  backup_folder: string | null;
}

function checked(p: Preferences): Preferences {
  const whole = (n: number, low: number, high: number, name: string) => {
    if (!Number.isFinite(n) || n < low || n > high) throw new Error(`${name} must be between ${low} and ${high}`);
    return Math.round(n);
  };
  if (!Number.isFinite(p.monthlyLimit) || p.monthlyLimit < 0) throw new Error('The spending limit cannot be negative');
  if (!STRICTNESS.includes(p.strictness)) throw new Error('Unknown grading strictness');
  return {
    dailyMinutes: whole(p.dailyMinutes, 5, 600, 'Minutes a day'),
    monthlyLimit: p.monthlyLimit,
    passMark: whole(p.passMark, 50, 100, 'The passing threshold'),
    strictness: p.strictness,
    backupFolder: p.backupFolder?.trim() || null,
  };
}

export class Store {
  private db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys = ON');
    const version = (this.db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;

    if (version < 1) {
      this.db.exec(`
        CREATE TABLE profile (
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          explanation_language TEXT NOT NULL DEFAULT 'en',
          daily_minutes INTEGER NOT NULL,
          monthly_limit REAL NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE enrollment (
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          added_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, language)
        );
        CREATE TABLE app_state (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
        PRAGMA user_version = 1;
      `);
    }

    if (version < 2) {
      // Adds the passing threshold, grading strictness, and backup folder to a
      // profile, and a variant and a position to each of its languages.
      this.db.exec(`
        ALTER TABLE profile ADD COLUMN pass_mark INTEGER NOT NULL DEFAULT 85;
        ALTER TABLE profile ADD COLUMN strictness TEXT NOT NULL DEFAULT 'standard';
        ALTER TABLE profile ADD COLUMN backup_folder TEXT;
        ALTER TABLE enrollment ADD COLUMN variant TEXT;
        ALTER TABLE enrollment ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
      `);
      const rows = this.db
        .prepare('SELECT profile_id, language FROM enrollment ORDER BY profile_id, added_at, language')
        .all() as { profile_id: number; language: string }[];
      const place = this.db.prepare('UPDATE enrollment SET position = ? WHERE profile_id = ? AND language = ?');
      const next = new Map<number, number>();
      for (const row of rows) {
        const position = next.get(row.profile_id) ?? 0;
        place.run(position, row.profile_id, row.language);
        next.set(row.profile_id, position + 1);
      }
      this.db.exec('PRAGMA user_version = 2');
    }
  }

  close(): void {
    this.db.close();
  }

  private enrollments(profileId: number): Enrollment[] {
    const rows = this.db
      .prepare('SELECT language, variant FROM enrollment WHERE profile_id = ? ORDER BY position, language')
      .all(profileId) as { language: string; variant: string | null }[];
    return rows.map((r) => ({ code: r.language, variant: r.variant }));
  }

  profiles(): Profile[] {
    const rows = this.db
      .prepare('SELECT id, name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder FROM profile ORDER BY id')
      .all() as unknown as ProfileRow[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      dailyMinutes: r.daily_minutes,
      monthlyLimit: r.monthly_limit,
      passMark: r.pass_mark,
      strictness: r.strictness as Strictness,
      backupFolder: r.backup_folder,
      enrollments: this.enrollments(r.id),
    }));
  }

  profile(id: number): Profile {
    const found = this.profiles().find((p) => p.id === id);
    if (!found) throw new Error(`No profile ${id}`);
    return found;
  }

  createProfile(input: NewProfile): Profile {
    const name = input.name.trim();
    if (!name) throw new Error('A profile needs a name');
    const p = checked({
      dailyMinutes: input.dailyMinutes ?? DEFAULTS.dailyMinutes,
      monthlyLimit: input.monthlyLimit ?? DEFAULTS.monthlyLimit,
      passMark: input.passMark ?? DEFAULTS.passMark,
      strictness: input.strictness ?? DEFAULTS.strictness,
      backupFolder: input.backupFolder ?? DEFAULTS.backupFolder,
    });
    const result = this.db
      .prepare(
        'INSERT INTO profile (name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(name, p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, new Date().toISOString());
    const id = Number(result.lastInsertRowid);
    this.setEnrollments(id, input.enrollments);
    this.setCurrent(id);
    return this.profile(id);
  }

  updatePreferences(id: number, changes: Partial<Preferences>): Profile {
    const now = this.profile(id);
    const p = checked({
      dailyMinutes: changes.dailyMinutes ?? now.dailyMinutes,
      monthlyLimit: changes.monthlyLimit ?? now.monthlyLimit,
      passMark: changes.passMark ?? now.passMark,
      strictness: changes.strictness ?? now.strictness,
      backupFolder: changes.backupFolder === undefined ? now.backupFolder : changes.backupFolder,
    });
    this.db
      .prepare('UPDATE profile SET daily_minutes = ?, monthly_limit = ?, pass_mark = ?, strictness = ?, backup_folder = ? WHERE id = ?')
      .run(p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, id);
    return this.profile(id);
  }

  /** Replaces a profile's languages. The order given is the order they are shown in. */
  setEnrollments(id: number, enrollments: Enrollment[]): Profile {
    const now = new Date().toISOString();
    const keep = new Set(enrollments.map((e) => e.code));
    for (const existing of this.enrollments(id)) {
      if (!keep.has(existing.code)) {
        this.db.prepare('DELETE FROM enrollment WHERE profile_id = ? AND language = ?').run(id, existing.code);
      }
    }
    const upsert = this.db.prepare(
      `INSERT INTO enrollment (profile_id, language, variant, position, added_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(profile_id, language) DO UPDATE SET variant = excluded.variant, position = excluded.position`,
    );
    enrollments.forEach((e, position) => upsert.run(id, e.code, e.variant, position, now));
    return this.profile(id);
  }

  current(): number | null {
    const row = this.db.prepare("SELECT value FROM app_state WHERE key = 'current_profile'").get() as
      | { value: string }
      | undefined;
    if (!row) return null;
    const id = Number(row.value);
    return this.profiles().some((p) => p.id === id) ? id : null;
  }

  setCurrent(id: number): void {
    this.db
      .prepare("INSERT INTO app_state (key, value) VALUES ('current_profile', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .run(String(id));
  }
}
