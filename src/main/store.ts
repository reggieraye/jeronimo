import { DatabaseSync } from 'node:sqlite';
import type { NewProfile, Profile } from '../shared/types';

// Learner data lives in one local SQLite file. Phase 1 holds only profiles and
// their languages; the full data model arrives with the engine in phase 2.
// Service keys are never stored here, because this file is exported and backed up.

const SCHEMA_VERSION = 1;

export class Store {
  private db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys = ON');
    const row = this.db.prepare('PRAGMA user_version').get() as { user_version: number };
    if (row.user_version < 1) {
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
        PRAGMA user_version = ${SCHEMA_VERSION};
      `);
    }
  }

  close(): void {
    this.db.close();
  }

  private languages(profileId: number): string[] {
    const rows = this.db
      .prepare('SELECT language FROM enrollment WHERE profile_id = ? ORDER BY added_at, language')
      .all(profileId) as { language: string }[];
    return rows.map((r) => r.language);
  }

  profiles(): Profile[] {
    const rows = this.db
      .prepare('SELECT id, name, daily_minutes, monthly_limit FROM profile ORDER BY id')
      .all() as { id: number; name: string; daily_minutes: number; monthly_limit: number }[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      dailyMinutes: r.daily_minutes,
      monthlyLimit: r.monthly_limit,
      languages: this.languages(r.id),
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
    const now = new Date().toISOString();
    const result = this.db
      .prepare('INSERT INTO profile (name, daily_minutes, monthly_limit, created_at) VALUES (?, ?, ?, ?)')
      .run(name, Math.round(input.dailyMinutes), input.monthlyLimit, now);
    const id = Number(result.lastInsertRowid);
    this.setLanguages(id, input.languages);
    this.setCurrent(id);
    return this.profile(id);
  }

  setLanguages(id: number, languages: string[]): Profile {
    const now = new Date().toISOString();
    const keep = new Set(languages);
    for (const existing of this.languages(id)) {
      if (!keep.has(existing)) {
        this.db.prepare('DELETE FROM enrollment WHERE profile_id = ? AND language = ?').run(id, existing);
      }
    }
    const insert = this.db.prepare('INSERT OR IGNORE INTO enrollment (profile_id, language, added_at) VALUES (?, ?, ?)');
    for (const language of languages) insert.run(id, language, now);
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
