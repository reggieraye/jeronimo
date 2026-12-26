import { DatabaseSync } from 'node:sqlite';
import {
  COURSE_TEXTS,
  FULL_MINUTES,
  REVIEW_MINUTES,
  STRICTNESS,
  STUDY_MODES,
  type CourseText,
  type Enrollment,
  type NewProfile,
  type Position,
  type Preferences,
  type Profile,
  type Strictness,
  type StudyMode,
  type TrackedSkill,
} from '../shared/types';

// Learner data lives in one local SQLite file. Every table and field is
// described in export.ts, and that description is written out with each export.
// Service keys are never stored here, because this file is exported and backed up.

const DEFAULTS: Preferences = {
  courseText: 'gradual',
  studyMode: 'break',
  dailyMinutes: 60,
  reviewMinutes: 10,
  monthlyLimit: 25,
  passMark: 85,
  strictness: 'standard',
  backupFolder: null,
};

/** One placement test. The answers are kept as they are given, so that a test left in the middle can be taken up again. */
export interface PlacementRow {
  id: number;
  language: string;
  started_at: string;
  finished_at: string | null;
  evidence: string;
  grades: string | null;
  result: string | null;
}

interface ProfileRow {
  id: number;
  name: string;
  daily_minutes: number;
  monthly_limit: number;
  pass_mark: number;
  strictness: string;
  backup_folder: string | null;
  study_mode: string;
  course_text: string;
  review_minutes: number;
}

/** One item in one skill, as the scheduler last left it. */
export interface ItemStateRow {
  item_id: string;
  skill: TrackedSkill;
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
  skill: TrackedSkill;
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

export interface AttemptRow {
  id: number;
  place: string;
  prompt: string;
  answer: string;
  attempted_at: string;
  grade: number | null;
  rubric_scores: string | null;
  corrected: string | null;
  errors: string | null;
  disputed: number;
}

export interface SpendRow {
  spent_at: string;
  service: string;
  provider: string;
  units: number;
  unit: string;
  cost: number;
  /** 'relay' when the app's originator paid, and null when the learner did. */
  paid_by?: string | null;
}

export interface ConversationRow {
  id: number;
  profile_id: number;
  language: string;
  section_id: string;
  scenario: string;
  persona: string;
  started_at: string;
  ended_at: string | null;
  cost: number;
  feedback: string | null;
}

export interface TurnRow {
  position: number;
  speaker: 'learner' | 'partner';
  text: string;
  recording: string | null;
  pronunciation: string | null;
}

export interface ErrorRow {
  type: string;
  passage: string;
  correction: string;
  explanation: string | null;
  rule: string | null;
  turn_position: number | null;
}

/** A review item made from one of the learner's own errors. */
export interface PersonalItemRow {
  item_id: string;
  section_id: string | null;
  created_at: string;
  instruction: string;
  prompt: string;
  answer: string;
  sentence: string;
}

function checked(p: Preferences): Preferences {
  const whole = (n: number, low: number, high: number, name: string) => {
    if (!Number.isFinite(n) || n < low || n > high) throw new Error(`${name} must be between ${low} and ${high}`);
    return Math.round(n);
  };
  if (!Number.isFinite(p.monthlyLimit) || p.monthlyLimit < 0) throw new Error('The spending limit cannot be negative');
  if (!STRICTNESS.includes(p.strictness)) throw new Error('Unknown grading strictness');
  if (!STUDY_MODES.includes(p.studyMode)) throw new Error('Unknown study pattern');
  if (!COURSE_TEXTS.includes(p.courseText)) throw new Error('Unknown language of the course text');
  return {
    courseText: p.courseText,
    studyMode: p.studyMode,
    dailyMinutes: whole(p.dailyMinutes, ...FULL_MINUTES, 'The length of a full session'),
    reviewMinutes: whole(p.reviewMinutes, ...REVIEW_MINUTES, 'The length of a review session'),
    monthlyLimit: p.monthlyLimit,
    passMark: whole(p.passMark, 50, 100, 'The passing threshold'),
    strictness: p.strictness,
    backupFolder: p.backupFolder?.trim() || null,
  };
}

/** The tables that hold a learner's work in one language. Removing the language empties them of it. */
const WORK_TABLES = ['item_state', 'review_log', 'section_progress', 'attempt', 'personal_item', 'error', 'conversation', 'placement'];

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

    if (version < 4) {
      // Says where in a section an answer belongs and what was wrong with it,
      // and which provider each paid call went to.
      this.db.exec(`
        ALTER TABLE attempt ADD COLUMN place TEXT;
        ALTER TABLE attempt ADD COLUMN errors TEXT;
        ALTER TABLE spend_log ADD COLUMN provider TEXT;
        CREATE INDEX attempt_place ON attempt (profile_id, language, section_id, place);
        CREATE INDEX spend_log_time ON spend_log (profile_id, spent_at);
        PRAGMA user_version = 4;
      `);
    }

    if (version < 5) {
      // What conversation needs: where each one belongs, what was made of it,
      // and the review items drawn from the learner's own errors.
      this.db.exec(`
        ALTER TABLE conversation ADD COLUMN section_id TEXT;
        ALTER TABLE conversation ADD COLUMN feedback TEXT;
        ALTER TABLE turn ADD COLUMN pronunciation TEXT;
        ALTER TABLE error ADD COLUMN turn_position INTEGER;
        ALTER TABLE error ADD COLUMN explanation TEXT;
        ALTER TABLE error ADD COLUMN rule TEXT;
        CREATE TABLE personal_item (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          item_id TEXT NOT NULL,
          section_id TEXT,
          created_at TEXT NOT NULL,
          instruction TEXT NOT NULL,
          prompt TEXT NOT NULL,
          answer TEXT NOT NULL,
          sentence TEXT NOT NULL
        );
        CREATE INDEX personal_item_language ON personal_item (profile_id, language);
        PRAGMA user_version = 5;
      `);
    }

    if (version < 6) {
      // The learner's one place in each course, and the test that first sets it.
      this.db.exec(`
        ALTER TABLE enrollment ADD COLUMN place TEXT;
        CREATE TABLE placement (
          id INTEGER PRIMARY KEY,
          profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
          language TEXT NOT NULL,
          started_at TEXT NOT NULL,
          finished_at TEXT,
          evidence TEXT NOT NULL,
          grades TEXT,
          result TEXT
        );
        CREATE INDEX placement_language ON placement (profile_id, language);
        PRAGMA user_version = 6;
      `);
    }

    if (version < 7) {
      this.db.exec(`
        ALTER TABLE profile ADD COLUMN course_text TEXT NOT NULL DEFAULT 'gradual';
        PRAGMA user_version = 7;
      `);
    }

    if (version < 8) {
      this.db.exec(`
        ALTER TABLE profile ADD COLUMN review_minutes INTEGER NOT NULL DEFAULT 10;
        PRAGMA user_version = 8;
      `);
    }

    if (version < 9) {
      this.db.exec(`
        ALTER TABLE spend_log ADD COLUMN paid_by TEXT;
        PRAGMA user_version = 9;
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
      .prepare('SELECT id, name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder, study_mode, course_text, review_minutes FROM profile ORDER BY id')
      .all() as unknown as ProfileRow[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      courseText: r.course_text as CourseText,
      studyMode: r.study_mode as StudyMode,
      // A length chosen before the limits were set is brought within them.
      dailyMinutes: Math.min(FULL_MINUTES[1], Math.max(FULL_MINUTES[0], r.daily_minutes)),
      reviewMinutes: r.review_minutes,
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
      courseText: input.courseText ?? DEFAULTS.courseText,
      studyMode: input.studyMode ?? DEFAULTS.studyMode,
      dailyMinutes: input.dailyMinutes ?? DEFAULTS.dailyMinutes,
      reviewMinutes: input.reviewMinutes ?? DEFAULTS.reviewMinutes,
      monthlyLimit: input.monthlyLimit ?? DEFAULTS.monthlyLimit,
      passMark: input.passMark ?? DEFAULTS.passMark,
      strictness: input.strictness ?? DEFAULTS.strictness,
      backupFolder: input.backupFolder ?? DEFAULTS.backupFolder,
    });
    const result = this.db
      .prepare(
        'INSERT INTO profile (name, daily_minutes, monthly_limit, pass_mark, strictness, backup_folder, study_mode, course_text, review_minutes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(name, p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, p.studyMode, p.courseText, p.reviewMinutes, new Date().toISOString());
    const id = Number(result.lastInsertRowid);
    this.setEnrollments(id, input.enrollments);
    this.setCurrent(id);
    return this.profile(id);
  }

  updatePreferences(id: number, changes: Partial<Preferences>): Profile {
    const now = this.profile(id);
    const p = checked({
      courseText: changes.courseText ?? now.courseText,
      studyMode: changes.studyMode ?? now.studyMode,
      dailyMinutes: changes.dailyMinutes ?? now.dailyMinutes,
      reviewMinutes: changes.reviewMinutes ?? now.reviewMinutes,
      monthlyLimit: changes.monthlyLimit ?? now.monthlyLimit,
      passMark: changes.passMark ?? now.passMark,
      strictness: changes.strictness ?? now.strictness,
      backupFolder: changes.backupFolder === undefined ? now.backupFolder : changes.backupFolder,
    });
    this.db
      .prepare(
        'UPDATE profile SET daily_minutes = ?, monthly_limit = ?, pass_mark = ?, strictness = ?, backup_folder = ?, study_mode = ?, course_text = ?, review_minutes = ? WHERE id = ?',
      )
      .run(p.dailyMinutes, p.monthlyLimit, p.passMark, p.strictness, p.backupFolder, p.studyMode, p.courseText, p.reviewMinutes, id);
    return this.profile(id);
  }

  /** The languages in which the learner has done anything that removing the language would delete. */
  languagesWithWork(id: number): string[] {
    const found = new Set<string>();
    for (const table of WORK_TABLES) {
      const rows = this.db.prepare(`SELECT DISTINCT language FROM ${table} WHERE profile_id = ?`).all(id) as { language: string }[];
      for (const row of rows) found.add(row.language);
    }
    return [...found].sort();
  }

  /** Replaces a profile's languages. The order given is the order they are shown in. */
  setEnrollments(id: number, enrollments: Enrollment[]): Profile {
    const now = new Date().toISOString();
    const keep = new Set(enrollments.map((e) => e.code));
    for (const existing of this.enrollments(id)) {
      if (!keep.has(existing.code)) {
        // The lesson the learner began at goes with the rest.
        this.db.prepare('DELETE FROM app_state WHERE key = ?').run(`welcome:${id}:${existing.code}`);
        for (const table of ['enrollment', ...WORK_TABLES]) {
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

  /** Removes a profile and everything the learner did under it. The rows of every other table go with it. */
  deleteProfile(id: number): void {
    this.db.prepare('DELETE FROM profile WHERE id = ?').run(id);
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
  introduceItem(profileId: number, language: string, itemId: string, skill: TrackedSkill, now: string): void {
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

  /** The learner's place in a course, in the form described in shared/course.ts, or null before it has been set. */
  place(profileId: number, language: string): string | null {
    const row = this.db.prepare('SELECT place FROM enrollment WHERE profile_id = ? AND language = ?').get(profileId, language);
    return (row as { place: string | null } | undefined)?.place ?? null;
  }

  setPlace(profileId: number, language: string, place: string): void {
    this.db.prepare('UPDATE enrollment SET place = ? WHERE profile_id = ? AND language = ?').run(place, profileId, language);
  }

  /** Opens a finished section at its beginning again. Its answers, its score, and the date it was finished all stay. */
  reopenSection(profileId: number, language: string, sectionId: string): void {
    this.db
      .prepare('UPDATE section_progress SET part = 0, page = 0 WHERE profile_id = ? AND language = ? AND section_id = ? AND completed_at IS NOT NULL')
      .run(profileId, language, sectionId);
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

  /** Sets the score of a section's test, from 0 to 1, or clears it while an answer waits to be graded. */
  saveTestScore(profileId: number, language: string, sectionId: string, score: number | null): void {
    this.db
      .prepare('UPDATE section_progress SET test_score = ? WHERE profile_id = ? AND language = ? AND section_id = ?')
      .run(score, profileId, language, sectionId);
  }

  // ---------- Answers and spending ----------

  addAttempt(profileId: number, language: string, sectionId: string, a: Pick<AttemptRow, 'place' | 'prompt' | 'answer' | 'attempted_at'>): number {
    const result = this.db
      .prepare('INSERT INTO attempt (profile_id, language, section_id, place, prompt, answer, attempted_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(profileId, language, sectionId, a.place, a.prompt, a.answer, a.attempted_at);
    return Number(result.lastInsertRowid);
  }

  gradeAttempt(id: number, g: Pick<AttemptRow, 'grade' | 'rubric_scores' | 'corrected' | 'errors'>): void {
    this.db
      .prepare('UPDATE attempt SET grade = ?, rubric_scores = ?, corrected = ?, errors = ? WHERE id = ?')
      .run(g.grade, g.rubric_scores, g.corrected, g.errors, id);
  }

  disputeAttempt(profileId: number, id: number): void {
    this.db.prepare('UPDATE attempt SET disputed = 1 WHERE id = ? AND profile_id = ? AND grade IS NOT NULL').run(id, profileId);
  }

  /** The latest answer at each place in a section. */
  attempts(profileId: number, language: string, sectionId: string): AttemptRow[] {
    return this.db
      .prepare(
        `SELECT id, place, prompt, answer, attempted_at, grade, rubric_scores, corrected, errors, disputed FROM attempt
         WHERE id IN (SELECT MAX(id) FROM attempt WHERE profile_id = ? AND language = ? AND section_id = ? AND place IS NOT NULL GROUP BY place)
         ORDER BY id`,
      )
      .all(profileId, language, sectionId) as unknown as AttemptRow[];
  }

  logSpending(profileId: number, s: SpendRow): void {
    this.db
      .prepare('INSERT INTO spend_log (profile_id, spent_at, service, provider, units, unit, cost, paid_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(profileId, s.spent_at, s.service, s.provider, s.units, s.unit, s.cost, s.paid_by ?? null);
  }

  spentSince(profileId: number, since: string): number {
    const row = this.db.prepare('SELECT COALESCE(SUM(cost), 0) AS total FROM spend_log WHERE profile_id = ? AND spent_at >= ?').get(profileId, since);
    return (row as { total: number }).total;
  }

  /** Everything the relay has paid for this learner. */
  spentByRelay(profileId: number): number {
    const row = this.db.prepare("SELECT COALESCE(SUM(cost), 0) AS total FROM spend_log WHERE profile_id = ? AND paid_by = 'relay'").get(profileId);
    return (row as { total: number }).total;
  }

  /** A fact about this copy of the app, and not about any learner. */
  appState(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM app_state WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  setAppState(key: string, value: string): void {
    this.db.prepare('INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
  }

  // ---------- Conversation ----------

  addConversation(profileId: number, language: string, c: Pick<ConversationRow, 'section_id' | 'scenario' | 'persona' | 'started_at'>): number {
    const result = this.db
      .prepare('INSERT INTO conversation (profile_id, language, section_id, scenario, persona, started_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(profileId, language, c.section_id, c.scenario, c.persona, c.started_at);
    return Number(result.lastInsertRowid);
  }

  /** A conversation of this learner's, and of nobody else's. */
  conversation(profileId: number, id: number): ConversationRow {
    const row = this.db.prepare('SELECT * FROM conversation WHERE id = ? AND profile_id = ?').get(id, profileId);
    if (!row) throw new Error(`No conversation ${id}`);
    return row as unknown as ConversationRow;
  }

  /** The latest conversation in a section in which the learner said something, or else the latest begun. */
  latestConversation(profileId: number, language: string, sectionId: string): ConversationRow | null {
    const row = this.db
      .prepare(
        `SELECT * FROM conversation c WHERE profile_id = ? AND language = ? AND section_id = ?
         ORDER BY EXISTS (SELECT 1 FROM turn WHERE conversation_id = c.id AND speaker = 'learner') DESC, id DESC LIMIT 1`,
      )
      .get(profileId, language, sectionId);
    return (row as unknown as ConversationRow) ?? null;
  }

  endConversation(id: number, endedAt: string): void {
    this.db.prepare('UPDATE conversation SET ended_at = COALESCE(ended_at, ?) WHERE id = ?').run(endedAt, id);
  }

  addConversationCost(id: number, cost: number): void {
    this.db.prepare('UPDATE conversation SET cost = cost + ? WHERE id = ?').run(cost, id);
  }

  addTurn(profileId: number, conversationId: number, t: Pick<TurnRow, 'speaker' | 'text' | 'recording'>): void {
    this.db
      .prepare(
        `INSERT INTO turn (profile_id, conversation_id, position, speaker, text, recording)
         VALUES (?, ?, (SELECT COUNT(*) FROM turn WHERE conversation_id = ?), ?, ?, ?)`,
      )
      .run(profileId, conversationId, conversationId, t.speaker, t.text, t.recording);
  }

  turns(conversationId: number): TurnRow[] {
    return this.db
      .prepare('SELECT position, speaker, text, recording, pronunciation FROM turn WHERE conversation_id = ? ORDER BY position')
      .all(conversationId) as unknown as TurnRow[];
  }

  savePronunciation(conversationId: number, position: number, pronunciation: string): void {
    this.db.prepare('UPDATE turn SET pronunciation = ? WHERE conversation_id = ? AND position = ?').run(pronunciation, conversationId, position);
  }

  errors(conversationId: number): ErrorRow[] {
    return this.db
      .prepare('SELECT type, passage, correction, explanation, rule, turn_position FROM error WHERE conversation_id = ? ORDER BY id')
      .all(conversationId) as unknown as ErrorRow[];
  }

  /** Writes the feedback on a conversation, its errors, and its review items all together or not at all. */
  saveFeedback(conversation: ConversationRow, feedback: string, errors: ErrorRow[], items: PersonalItemRow[], now: string): void {
    const { id, profile_id: profileId, language, section_id: sectionId } = conversation;
    this.db.exec('BEGIN');
    try {
      const addError = this.db.prepare(
        `INSERT INTO error (profile_id, language, logged_at, type, passage, correction, explanation, rule, turn_position, section_id, conversation_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      for (const e of errors) addError.run(profileId, language, now, e.type, e.passage, e.correction, e.explanation, e.rule, e.turn_position, sectionId, id);
      this.addPersonalItems(profileId, language, items, now);
      this.db.prepare('UPDATE conversation SET feedback = ? WHERE id = ?').run(feedback, id);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private addPersonalItems(profileId: number, language: string, items: PersonalItemRow[], now: string): void {
    const addItem = this.db.prepare(
      `INSERT INTO personal_item (profile_id, language, item_id, section_id, created_at, instruction, prompt, answer, sentence)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const i of items) {
      addItem.run(profileId, language, i.item_id, i.section_id, i.created_at, i.instruction, i.prompt, i.answer, i.sentence);
      this.introduceItem(profileId, language, i.item_id, 'production', now);
    }
  }

  // ---------- The placement test ----------

  addPlacement(profileId: number, language: string, startedAt: string, evidence: string): number {
    const result = this.db
      .prepare('INSERT INTO placement (profile_id, language, started_at, evidence) VALUES (?, ?, ?, ?)')
      .run(profileId, language, startedAt, evidence);
    return Number(result.lastInsertRowid);
  }

  /** A test of this learner's, and of nobody else's. */
  placement(profileId: number, id: number): PlacementRow {
    const row = this.db.prepare('SELECT * FROM placement WHERE id = ? AND profile_id = ?').get(id, profileId);
    if (!row) throw new Error(`No placement test ${id}`);
    return row as unknown as PlacementRow;
  }

  /** The languages in which the learner has finished a placement test. */
  placedLanguages(profileId: number): string[] {
    const rows = this.db.prepare('SELECT DISTINCT language FROM placement WHERE profile_id = ? AND finished_at IS NOT NULL').all(profileId);
    return rows.map((row) => (row as { language: string }).language);
  }

  /** Every test taken in a language, oldest first. */
  placements(profileId: number, language: string): PlacementRow[] {
    return this.db.prepare('SELECT * FROM placement WHERE profile_id = ? AND language = ? ORDER BY id').all(profileId, language) as unknown as PlacementRow[];
  }

  savePlacement(id: number, column: 'evidence' | 'grades', value: string): void {
    this.db.prepare(`UPDATE placement SET ${column} = ? WHERE id = ?`).run(value, id);
  }

  /** Writes the result of a test, the learner's new place, and the review items drawn from its errors, all together or not at all. */
  finishPlacement(profileId: number, test: PlacementRow, result: string, place: string, items: PersonalItemRow[], now: string): void {
    this.db.exec('BEGIN');
    try {
      this.db.prepare('UPDATE placement SET result = ?, finished_at = ? WHERE id = ?').run(result, now, test.id);
      this.setPlace(profileId, test.language, place);
      this.addPersonalItems(profileId, test.language, items, now);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  personalItems(profileId: number, language: string): PersonalItemRow[] {
    return this.db
      .prepare(
        'SELECT item_id, section_id, created_at, instruction, prompt, answer, sentence FROM personal_item WHERE profile_id = ? AND language = ? ORDER BY id',
      )
      .all(profileId, language) as unknown as PersonalItemRow[];
  }

  /** The pronunciation of every turn that was scored, oldest first. */
  pronunciations(profileId: number, language: string): { conversation_id: number; started_at: string; pronunciation: string }[] {
    return this.db
      .prepare(
        `SELECT t.conversation_id, c.started_at, t.pronunciation FROM turn t JOIN conversation c ON c.id = t.conversation_id
         WHERE c.profile_id = ? AND c.language = ? AND t.pronunciation IS NOT NULL ORDER BY c.id, t.position`,
      )
      .all(profileId, language) as unknown as { conversation_id: number; started_at: string; pronunciation: string }[];
  }

  /** The names of every recording kept for one learner, or for all of them. */
  recordings(profileId?: number): string[] {
    const rows =
      profileId === undefined
        ? this.db.prepare('SELECT recording FROM turn WHERE recording IS NOT NULL').all()
        : this.db.prepare('SELECT recording FROM turn WHERE recording IS NOT NULL AND profile_id = ?').all(profileId);
    return (rows as { recording: string }[]).map((r) => r.recording);
  }
}
