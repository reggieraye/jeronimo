import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Profile } from '../shared/types';
import { RECORDING } from './recordings';
import type { Store } from './store';

// Export, restore, and backup. An export is a folder of plain JSON files, one
// per table, with a description of every field, so that another program or
// another person can read everything a learner has done. Service keys are not
// in the database and so are never part of an export.

export const EXPORT_FORMAT = 1;

interface TableDescription {
  holds: string;
  fields: Record<string, string>;
}

/**
 * Every table and every field, in plain words. A test checks this against the
 * database, so a field cannot be added without being described here.
 */
export const TABLES: Record<string, TableDescription> = {
  profile: {
    holds: 'One row: the learner.',
    fields: {
      id: 'Number of the profile on the computer that made this export. A restore assigns a new one.',
      name: 'The name the learner gave.',
      explanation_language: 'The language grammar is explained in. English ("en") in this release.',
      daily_minutes: 'Length of a full session, in minutes.',
      review_minutes: 'Length of a review session, in minutes.',
      monthly_limit: 'Monthly spending limit on outside services, in US dollars.',
      created_at: 'When the profile was created (ISO 8601, UTC).',
      pass_mark: 'Share of a test that must be right to pass, as a whole percentage.',
      strictness: 'How strictly open answers are graded: lenient, standard, or strict.',
      backup_folder: 'Folder that receives a backup after each session, or null.',
      course_text: 'gradual: the course text passes into the language being learned, level by level. english: it stays in English.',
      study_mode: 'break: full sessions with new material. term: short review-only sessions.',
    },
  },
  learner_parameter: {
    holds: 'One row per setting that carries across languages, such as fitted scheduler weights.',
    fields: {
      profile_id: 'The profile this belongs to.',
      key: 'Name of the parameter, for example responseBaselineMs or schedulerWeights.',
      value: 'The value, as JSON.',
    },
  },
  enrollment: {
    holds: 'One row per language the learner has added.',
    fields: {
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack, for example "de".',
      added_at: 'When the language was added (ISO 8601, UTC).',
      variant: 'The regional variant the learner prefers, or null.',
      position: 'Order in which the learner added the language, from 0.',
      place:
        'The learner’s place in the course, or null before it was set. "level:B1" is the start of a level, "section:ID" is a section, and "after:ID" is whatever follows a section that was finished.',
      stage: 'Course stage: 0 sound and script, 1 core, 2 expansion, 3 polish.',
      intensity: 'Multiplier on the length of a session for this language. 1 is normal.',
    },
  },
  item_state: {
    holds: 'One row per item and skill: what the scheduler currently believes about the learner’s memory of it.',
    fields: {
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      item_id: 'The item, as named in the pack’s items.json or in personal_item.',
      skill: 'recognition, production, or spontaneous. The last is use in conversation without prompting.',
      state: 'FSRS state: 0 new, 1 learning, 2 review, 3 relearning.',
      stability: 'FSRS stability: days until the chance of recall falls to 90%.',
      difficulty: 'FSRS difficulty, from 1 (easy) to 10 (hard). 0 before the first review.',
      due: 'When the item was scheduled to come due (ISO 8601, UTC).',
      last_review: 'When the item was last reviewed, or null if never.',
      reps: 'Number of reviews so far.',
      lapses: 'Number of times the item was forgotten after having been learned.',
      scheduled_days: 'Length in days of the interval set at the last review.',
      learning_steps: 'FSRS learning-step counter. Always 0, because short-term steps are not used.',
      introduced_at: 'When the item entered the learner’s reviews (ISO 8601, UTC).',
    },
  },
  review_log: {
    holds: 'One row per review, in order. The fields are those FSRS tools expect, so the history can be imported elsewhere.',
    fields: {
      id: 'Number of the review, in the order reviews were made.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      item_id: 'The item reviewed.',
      skill: 'recognition, production, or spontaneous.',
      reviewed_at: 'When the review was made (ISO 8601, UTC).',
      prompt: 'What the learner was shown.',
      answer: 'What the learner typed.',
      correct: '1 if the answer was accepted, 0 if not.',
      rating: 'FSRS rating: 1 again, 2 hard, 3 good, 4 easy.',
      response_ms: 'Time taken to answer, in milliseconds.',
      state: 'FSRS state of the item before this review.',
      due: 'When the item was next scheduled to come due after this review.',
      stability: 'FSRS stability after this review.',
      difficulty: 'FSRS difficulty after this review.',
      scheduled_days: 'Length in days of the interval set by this review.',
    },
  },
  section_progress: {
    holds: 'One row per section the learner has opened.',
    fields: {
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      section_id: 'The section, as named in the pack.',
      part: 'Furthest part reached, from 0 (the plate) to 7 (the test).',
      page: 'Furthest page reached within that part, from 0.',
      completed_at: 'When the section was finished, or null.',
      test_score: 'Score on the section test, from 0 to 1, or null.',
    },
  },
  attempt: {
    holds: 'One row per answer to an exercise, a dictation, or a test. An answer given again is a new row.',
    fields: {
      id: 'Number of the attempt.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      section_id: 'The section the answer belongs to, or null.',
      attempted_at: 'When the answer was given (ISO 8601, UTC).',
      prompt: 'What the learner was asked.',
      answer: 'What the learner wrote or said.',
      recording: 'File name of the audio recording, or null.',
      grade: 'Grade from 0 to 1, or null if not yet graded.',
      place: 'Where in the section the answer belongs: the part, then the page, the block, and the prompt, each counted from 0.',
      errors: 'The errors found, as JSON: the kind of each, what was wrong, its correction, and an explanation. Null if not yet graded.',
      rubric_scores: 'For a composition, scores from 0 to 4 against each line of the rubric, as JSON. Otherwise null.',
      corrected: 'The corrected version of the answer, or null.',
      disputed: '1 if the learner disputed the grade. A disputed answer does not count toward a test score.',
    },
  },
  personal_item: {
    holds: 'One row per review item made from one of the learner’s own errors.',
    fields: {
      id: 'Number of the item, in the order items were made.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      item_id: 'The name by which item_state and review_log refer to it.',
      section_id: 'The section the error was made in, or null for an error made in writing in a placement test.',
      created_at: 'When it was made (ISO 8601, UTC).',
      instruction: 'What the review asks the learner to do.',
      prompt: 'What the review shows.',
      answer: 'What the review accepts.',
      sentence: 'The whole sentence, put right.',
    },
  },
  placement: {
    holds: 'One row per placement test, including any left in the middle.',
    fields: {
      id: 'Number of the test.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      started_at: 'When the test was begun (ISO 8601, UTC).',
      finished_at: 'When its result was made, or null.',
      evidence: 'Every answer given, as JSON, by kind of task and by level. Answers with a choice are counted from 0.',
      grades: 'The translations and the message as they were graded, as JSON, or null.',
      result: 'The level and the feedback for each skill, and the level at which the learner begins, as JSON. Null until the test is finished.',
    },
  },
  conversation: {
    holds: 'One row per conversation.',
    fields: {
      id: 'Number of the conversation.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      section_id: 'The section it belongs to. For the conversation in a placement test, the word placement and the time the test began.',
      feedback: 'What was made of it, as JSON: the items used, the items not used, and the sentences added to the reviews. Null until it is corrected.',
      scenario: 'The scenario brief given to the conversation partner.',
      persona: 'Name of the persona the partner played.',
      started_at: 'When the conversation began (ISO 8601, UTC).',
      ended_at: 'When it ended, or null.',
      cost: 'What the conversation cost in outside services, in US dollars.',
    },
  },
  turn: {
    holds: 'One row per turn of a conversation.',
    fields: {
      id: 'Number of the turn.',
      profile_id: 'The profile this belongs to.',
      conversation_id: 'The conversation this turn belongs to.',
      position: 'Order of the turn within the conversation, from 0.',
      speaker: 'learner or partner.',
      text: 'What was said. For the learner, what the speech service heard.',
      pronunciation: 'For the learner, the pronunciation score from 0 to 100 and the words that fell short, as JSON. Null if not scored.',
      recording: 'File name of the audio recording, or null.',
    },
  },
  error: {
    holds: 'One row per error found in a conversation. Errors in exercises and tests are kept with their answers, in attempt.',
    fields: {
      id: 'Number of the error.',
      profile_id: 'The profile this belongs to.',
      language: 'Language code of the pack.',
      logged_at: 'When the error was logged (ISO 8601, UTC).',
      type: 'grammar, word choice, pronunciation, or register.',
      tag: 'The error tendency this belongs to, or null.',
      passage: 'The passage in which the error occurred.',
      correction: 'The corrected passage.',
      section_id: 'The section it links back to, or null.',
      turn_position: 'Which turn of the conversation it was made in, from 0.',
      explanation: 'The rule, in a sentence.',
      rule: 'The heading of the grammar rule in that section that it breaks, or null.',
      conversation_id: 'The conversation it came from, or null.',
    },
  },
  spend_log: {
    holds: 'One row per quantity billed in a call to an outside service. A call to a language model has two: input and output.',
    fields: {
      id: 'Number of the entry.',
      profile_id: 'The profile this belongs to.',
      spent_at: 'When the call was made (ISO 8601, UTC).',
      service: 'languageModel, textToSpeech, speechToText, or pronunciation.',
      provider: 'The company that answered, for example anthropic or azure.',
      units: 'How much was used.',
      unit: 'What the units are, for example characters or seconds.',
      cost: 'Cost in US dollars at the provider’s list price.',
      paid_by: '"relay" when the app’s originator paid for the call during the free period. Null when the learner’s own key was used.',
    },
  },
};

/** Tables in the order they must be restored, so that a row never arrives before the row it refers to. */
const ORDER = [
  'profile',
  'learner_parameter',
  'enrollment',
  'personal_item',
  'item_state',
  'review_log',
  'section_progress',
  'attempt',
  'placement',
  'conversation',
  'turn',
  'error',
  'spend_log',
] as const;

type Row = Record<string, string | number | null>;

function readme(): string {
  const lines = [
    'Jeronimo export',
    '',
    'Everything one learner has done, in open formats. Each table is one JSON file holding a list of rows.',
    'fields.json describes every table and field. Times are ISO 8601 in UTC.',
    'The review history uses the standard fields of the FSRS scheduler, so other spaced-repetition tools can read it.',
    'Service keys are never part of an export.',
    '',
  ];
  for (const table of ORDER) lines.push(`${table}.json: ${TABLES[table]!.holds}`);
  return lines.join('\n') + '\n';
}

/**
 * Writes one learner's data into `folder`, which is created if need be. With
 * `recordings`, the folder where the app keeps them, the learner's are copied too.
 */
export function exportProfile(store: Store, profileId: number, folder: string, now: Date, recordings?: string): void {
  store.profile(profileId);
  mkdirSync(folder, { recursive: true });
  for (const table of ORDER) {
    const key = table === 'profile' ? 'id' : 'profile_id';
    const rows = store.raw.prepare(`SELECT * FROM ${table} WHERE ${key} = ? ORDER BY rowid`).all(profileId);
    writeFileSync(join(folder, `${table}.json`), JSON.stringify(rows, null, 2) + '\n');
  }
  writeFileSync(join(folder, 'fields.json'), JSON.stringify(TABLES, null, 2) + '\n');
  writeFileSync(join(folder, 'export.json'), JSON.stringify({ format: EXPORT_FORMAT, exportedAt: now.toISOString() }, null, 2) + '\n');
  writeFileSync(join(folder, 'README.txt'), readme());
  if (recordings) copyMissing(store.recordings(profileId), recordings, join(folder, 'recordings'));
}

/** Copies the named files that are not there already. A recording never changes, so one copy is enough. */
function copyMissing(names: string[], from: string, to: string): void {
  const wanted = names.filter((name) => RECORDING.test(name) && existsSync(join(from, name)) && !existsSync(join(to, name)));
  if (wanted.length === 0) return;
  mkdirSync(to, { recursive: true });
  for (const name of wanted) copyFileSync(join(from, name), join(to, name));
}

/** Restores an exported folder as a new profile and returns it. Nothing is written unless the whole export is sound. */
export function restoreProfile(store: Store, folder: string, recordings?: string): Profile {
  const metaPath = join(folder, 'export.json');
  if (!existsSync(metaPath)) throw new Error('That folder is not a Jeronimo export');
  const meta = JSON.parse(readFileSync(metaPath, 'utf8')) as { format: number };
  if (meta.format !== EXPORT_FORMAT) throw new Error('That export was made by a newer version of Jeronimo');

  const data = new Map<string, Row[]>();
  for (const table of ORDER) {
    const path = join(folder, `${table}.json`);
    data.set(table, existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Row[]) : []);
  }
  const profiles = data.get('profile')!;
  if (profiles.length !== 1) throw new Error('That export does not hold exactly one profile');

  const db = store.raw;
  let newId = 0;
  db.exec('BEGIN');
  try {
    const conversations = new Map<number, number>();
    for (const table of ORDER) {
      const known = Object.keys(TABLES[table]!.fields);
      for (const source of data.get(table)!) {
        const row: Row = {};
        for (const field of known) if (field in source) row[field] = source[field] ?? null;
        const oldId = row['id'];
        // Row numbers are assigned afresh; references to them are carried over below.
        delete row['id'];
        if (table !== 'profile') row['profile_id'] = newId;
        if ('conversation_id' in row && row['conversation_id'] !== null) {
          row['conversation_id'] = conversations.get(Number(row['conversation_id'])) ?? null;
        }
        const fields = Object.keys(row);
        const result = db
          .prepare(`INSERT INTO ${table} (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
          .run(...fields.map((f) => row[f]!));
        if (table === 'profile') newId = Number(result.lastInsertRowid);
        if (table === 'conversation' && typeof oldId === 'number') conversations.set(oldId, Number(result.lastInsertRowid));
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  if (recordings) {
    // An export holds its recordings. A dated backup shares one folder of them with its neighbors.
    const source = [join(folder, 'recordings'), join(folder, '..', 'recordings')].find((path) => existsSync(path));
    if (source) copyMissing(store.recordings(newId), source, recordings);
  }
  store.setCurrent(newId);
  return store.profile(newId);
}

/** How many dated backups are kept for each learner. */
export const BACKUPS_KEPT = 10;

/**
 * Writes a dated snapshot into the learner's backup folder and removes the
 * oldest beyond the number kept. The snapshot is written under a temporary
 * name and renamed when complete, so a sync client never uploads half of one.
 * The live database itself never sits in the backup folder.
 */
export function backupProfile(store: Store, profileId: number, now: Date, recordings?: string): string | null {
  const profile = store.profile(profileId);
  if (!profile.backupFolder) return null;
  const safeName = profile.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'learner';
  const home = join(profile.backupFolder, 'Jeronimo backups', `${safeName}-${profileId}`);
  mkdirSync(home, { recursive: true });

  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const target = join(home, stamp);
  const temporary = join(home, `.writing-${stamp}`);
  rmSync(temporary, { recursive: true, force: true });
  exportProfile(store, profileId, temporary, now);
  rmSync(target, { recursive: true, force: true });
  renameSync(temporary, target);

  if (recordings) copyMissing(store.recordings(profileId), recordings, join(home, 'recordings'));

  const snapshots = readdirSync(home)
    .filter((name) => /^\d{4}-/.test(name) && statSync(join(home, name)).isDirectory())
    .sort();
  for (const old of snapshots.slice(0, Math.max(0, snapshots.length - BACKUPS_KEPT))) {
    rmSync(join(home, old), { recursive: true, force: true });
  }
  return target;
}
