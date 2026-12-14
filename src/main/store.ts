import { DatabaseSync } from 'node:sqlite';
import {
  STRICTNESS,
  STUDY_MODES,
  type Enrollment,
  type NewProfile,
  type Position,
  type Preferences,
  type Profile,
  type Skill,
  type Strictness,
  type StudyMode,
} from '../shared/types';

// Learner data lives in one local SQLite file. Every table and field is
// described in export.ts, and that description is written out with each export.
// Service keys are never stored here, because this file is exported and backed up.

const DEFAULTS: Preferences = {
  studyMode: 'break',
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
  study_mode: string;
}

/** One item in one skill, as the scheduler last left it. */
export interface ItemStateRow {
  item_id: string;
  skill: Skill;
  /** The scheduler's state: 0 new, 1 learning, 2 review, 3 relearning. */
  state: number;
  stability: number;
  difficulty: number;
  due: string;
  last_review: string | null;
  reps: number;
  lapses: number;
  scheduled_days: number;
  learning_steps: number;
  introduced_at: string;
}

export interface ReviewLogRow {
  item_id: string;
  skill: Skill;
  reviewed_at: string;
  prompt: string;
  answer: string;
  correct: number;
  rating: number;
  response_ms: number;
  state: number;
  due: string;
  stability: number;
  difficulty: number;
  scheduled_days: number;
}

export interface SectionProgressRow {
  section_id: string;
  part: number;
  page: number;
  completed_at: string | null;
  test_score: number | null;
}

function checked(p: Preferences): Preferences {
  const whole = (n: number, low: number, high: number, name: string) => {
    if (!Number.isFinite(n) || n < low || n > high) throw new Error(`${name} must be between ${low} and ${high}`);
    return Math.round(n);
  };
  if (!Number.isFinite(p.monthlyLimit) || p.monthlyLimit < 0) throw new Error('The spending limit cannot be negative');
  if (!STRICTNESS.includes(p.strictness)) throw new Error('Unknown grading strictness');
  if (!STUDY_MODES.includes(p.studyMode)) throw new Error('Unknown study pattern');
  return {
    studyMode: p.studyMode,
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

    if (version < 3) {
      // The engine's tables. Those for attempts, conversations, errors, and
      // spending are created now so the data model is whole; later phases fill them.
      this.db.exec(`
        ALTER TABLE profile ADD COLUMN study_mode TEXT NOT NULL DEFAULT 'break';
        ALTER TABLE enrollment ADD COLUMN stage INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE enrollment ADD COLUMN intensity REAL NOT NULL DEFAULT 1;
        CREATE TABLE learner_parameter (
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          key TEXT NOT NULL,
          value TEXT NOT NULL,
          PRIMARY KEY (profile_id, key)
        );
        CREATE TABLE item_state (
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          item_id TEXT NOT NULL,
          skill TEXT NOT NULL,
          state INTEGER NOT NULL,
          stability REAL NOT NULL,
          difficulty REAL NOT NULL,
          due TEXT NOT NULL,
          last_review TEXT,
          reps INTEGER NOT NULL,
          lapses INTEGER NOT NULL,
          scheduled_days INTEGER NOT NULL,
          learning_steps INTEGER NOT NULL,
          introduced_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, language, item_id, skill)
        );
        CREATE TABLE review_log (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          item_id TEXT NOT NULL,
          skill TEXT NOT NULL,
          reviewed_at TEXT NOT NULL,
          prompt TEXT NOT NULL,
          answer TEXT NOT NULL,
          correct INTEGER NOT NULL,
          rating INTEGER NOT NULL,
          response_ms INTEGER NOT NULL,
          state INTEGER NOT NULL,
          due TEXT NOT NULL,
          stability REAL NOT NULL,
          difficulty REAL NOT NULL,
          scheduled_days INTEGER NOT NULL
        );
        CREATE INDEX review_log_item ON review_log (profile_id, language, item_id, skill);
        CREATE TABLE section_progress (
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          section_id TEXT NOT NULL,
          part INTEGER NOT NULL,
          page INTEGER NOT NULL,
          completed_at TEXT,
          test_score REAL,
          PRIMARY KEY (profile_id, language, section_id)
        );
        CREATE TABLE attempt (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          section_id TEXT,
          attempted_at TEXT NOT NULL,
          prompt TEXT NOT NULL,
          answer TEXT NOT NULL,
          recording TEXT,
          grade REAL,
          rubric_scores TEXT,
          corrected TEXT,
          disputed INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE conversation (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          scenario TEXT NOT NULL,
          persona TEXT NOT NULL,
          started_at TEXT NOT NULL,
          ended_at TEXT,
          cost REAL NOT NULL DEFAULT 0
        );
        CREATE TABLE turn (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          conversation_id INTEGER NOT NULL REFERENCES conversation(id) ON DELETE CASCADE,
          position INTEGER NOT NULL,
          speaker TEXT NOT NULL,
          text TEXT NOT NULL,
          recording TEXT
        );
        CREATE TABLE error (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          logged_at TEXT NOT NULL,
          type TEXT NOT NULL,
          tag TEXT,
          passage TEXT NOT NULL,
          correction TEXT NOT NULL,
          section_id TEXT,
          conversation_id INTEGER REFERENCES conversation(id) ON DELETE SET NULL
        );
        CREATE TABLE spend_log (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          spent_at TEXT NOT NULL,
          service TEXT NOT NULL,
          units REAL NOT NULL,
          unit TEXT NOT NULL,
          cost REAL NOT NULL
        );
        PRAGMA user_version = 3;
      `);
    }
  }

  /** The open database, for the export and restore code, which reads and writes whole tables. */
  get raw(): DatabaseSync {
    return this.db;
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
      .prepare('SELECT id, name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder, study_mode FROM profile ORDER BY id')
      .all() as unknown as ProfileRow[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      studyMode: r.study_mode as StudyMode,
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
      studyMode: input.studyMode ?? DEFAULTS.studyMode,
      dailyMinutes: input.dailyMinutes ?? DEFAULTS.dailyMinutes,
      monthlyLimit: input.monthlyLimit ?? DEFAULTS.monthlyLimit,
      passMark: input.passMark ?? DEFAULTS.passMark,
      strictness: input.strictness ?? DEFAULTS.strictness,
      backupFolder: input.backupFolder ?? DEFAULTS.backupFolder,
    });
    const result = this.db
      .prepare(
        'INSERT INTO profile (name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder, study_mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(name, p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, p.studyMode, new Date().toISOString());
    const id = Number(result.lastInsertRowid);
    this.setEnrollments(id, input.enrollments);
    this.setCurrent(id);
    return this.profile(id);
  }

  updatePreferences(id: number, changes: Partial<Preferences>): Profile {
    const now = this.profile(id);
    const p = checked({
      studyMode: changes.studyMode ?? now.studyMode,
      dailyMinutes: changes.dailyMinutes ?? now.dailyMinutes,
      monthlyLimit: changes.monthlyLimit ?? now.monthlyLimit,
      passMark: changes.passMark ?? now.passMark,
      strictness: changes.strictness ?? now.strictness,
      backupFolder: changes.backupFolder === undefined ? now.backupFolder : changes.backupFolder,
    });
    this.db
      .prepare(
        'UPDATE profile SET daily_minutes = ?, monthly_limit = ?, pass_mark = ?, strictness = ?, backup_folder = ?, study_mode = ? WHERE id = ?',
      )
      .run(p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, p.studyMode, id);
    return this.profile(id);
  }

  /** Replaces a profile's languages. The order given is the order they are shown in. */
  setEnrollments(id: number, enrollments: Enrollment[]): Profile {
    const now = new Date().toISOString();
    const keep = new Set(enrollments.map((e) => e.code));
    for (const existing of this.enrollments(id)) {
      if (!keep.has(existing.code)) {
        for (const table of ['enrollment', 'item_state', 'review_log', 'section_progress']) {
          this.db.prepare(`DELETE FROM ${table} WHERE profile_id = ? AND language = ?`).run(id, existing.code);
        }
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

  // ---------- The engine's data ----------

  /** A learner parameter shared across languages, such as the response-time baseline. */
  parameter<T>(profileId: number, key: string, fallback: T): T {
    const row = this.db.prepare('SELECT value FROM learner_parameter WHERE profile_id = ? AND key = ?').get(profileId, key) as
      | { value: string }
      | undefined;
    return row ? (JSON.parse(row.value) as T) : fallback;
  }

  setParameter(profileId: number, key: string, value: unknown): void {
    this.db
      .prepare(
        'INSERT INTO learner_parameter (profile_id, key, value) VALUES (?, ?, ?) ON CONFLICT(profile_id, key) DO UPDATE SET value = excluded.value',
      )
      .run(profileId, key, JSON.stringify(value));
  }

  itemStates(profileId: number, language: string): ItemStateRow[] {
    return this.db
      .prepare(
        `SELECT item_id, skill, state, stability, difficulty, due, last_review, reps, lapses, scheduled_days, learning_steps, introduced_at
         FROM item_state WHERE profile_id = ? AND language = ? ORDER BY item_id, skill`,
      )
      .all(profileId, language) as unknown as ItemStateRow[];
  }

  /** Adds an item in one skill to the learner's reviews. Does nothing if it is already there. */
  introduceItem(profileId: number, language: string, itemId: string, skill: Skill, now: string): void {
    this.db
      .prepare(
        `INSERT OR IGNORE INTO item_state
         (profile_id, language, item_id, skill, state, stability, difficulty, due, last_review, reps, lapses, scheduled_days, learning_steps, introduced_at)
         VALUES (?, ?, ?, ?, 0, 0, 0, ?, NULL, 0, 0, 0, 0, ?)`,
      )
      .run(profileId, language, itemId, skill, now, now);
  }

  saveItemState(profileId: number, language: string, s: ItemStateRow): void {
    this.db
      .prepare(
        `UPDATE item_state SET state = ?, stability = ?, difficulty = ?, due = ?, last_review = ?, reps = ?, lapses = ?, scheduled_days = ?, learning_steps = ?
         WHERE profile_id = ? AND language = ? AND item_id = ? AND skill = ?`,
      )
      .run(s.state, s.stability, s.difficulty, s.due, s.last_review, s.reps, s.lapses, s.scheduled_days, s.learning_steps, profileId, language, s.item_id, s.skill);
  }

  logReview(profileId: number, language: string, r: ReviewLogRow): void {
    this.db
      .prepare(
        `INSERT INTO review_log
         (profile_id, language, item_id, skill, reviewed_at, prompt, answer, correct, rating, response_ms, state, due, stability, difficulty, scheduled_days)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(profileId, language, r.item_id, r.skill, r.reviewed_at, r.prompt, r.answer, r.correct, r.rating, r.response_ms, r.state, r.due, r.stability, r.difficulty, r.scheduled_days);
  }

  reviewLog(profileId: number, language: string): ReviewLogRow[] {
    return this.db
      .prepare(
        `SELECT item_id, skill, reviewed_at, prompt, answer, correct, rating, response_ms, state, due, stability, difficulty, scheduled_days
         FROM review_log WHERE profile_id = ? AND language = ? ORDER BY id`,
      )
      .all(profileId, language) as unknown as ReviewLogRow[];
  }

  sectionProgress(profileId: number, language: string): SectionProgressRow[] {
    return this.db
      .prepare('SELECT section_id, part, page, completed_at, test_score FROM section_progress WHERE profile_id = ? AND language = ?')
      .all(profileId, language) as unknown as SectionProgressRow[];
  }

  /** Records the furthest place reached in a section. A place already passed is never moved back. */
  saveSectionProgress(profileId: number, language: string, sectionId: string, position: Position, completedAt: string | null): void {
    const existing = this.sectionProgress(profileId, language).find((r) => r.section_id === sectionId);
    const further =
      !existing || position.part > existing.part || (position.part === existing.part && position.page > existing.page);
    const part = further ? position.part : existing.part;
    const page = further ? position.page : existing.page;
    this.db
      .prepare(
        `INSERT INTO section_progress (profile_id, language, section_id, part, page, completed_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(profile_id, language, section_id) DO UPDATE SET part = excluded.part, page = excluded.page,
           completed_at = COALESCE(section_progress.completed_at, excluded.completed_at)`,
      )
      .run(profileId, language, sectionId, part, page, completedAt);
  }
}
