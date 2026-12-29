// Types shared by the main process, the preload bridge, and the interface.
// A language pack is a folder of plain files; these types describe those files.

import type { LevelName } from './levels';
import type { Sponsorship } from './sponsorship';

/** The colors of one language. One ink predominates; `contrast` is the
 *  complementary color, used only where contrast is needed. */
export interface Palette {
  ink: string;
  paper: string;
  rule: string;
  tint: string;
  track: string;
  text: string;
  muted: string;
  onInk: string;
  contrast: string;
}

export interface ArtRecord {
  id: string;
  file: string;
  /** Two lines: what it is; the book or collection it comes from. */
  caption: [string, string];
  maker: string;
  year: string;
  source: string;
  publicDomainBasis: string;
  /** Reggie approves each image one at a time. */
  approved: boolean;
}

export interface GlossEntry {
  gloss: string;
  /** Dictionary form, used for the outside dictionary link. */
  lemma?: string;
}

/** Active: has sections to study. Dormant: set aside by choice. Planned: selectable, with its course still to be written. */
export type PackStatus = 'active' | 'dormant' | 'planned';

export interface PackManifest {
  code: string;
  name: string;
  status: PackStatus;
  script: string;
  explanationLanguage: string;
  license: string;
  palette: Palette;
  /** The painting on the landing tile. A pack may wait for its painting; the tile then shows the paper tint. */
  tile?: { art: string; focus: [number, number] };
  /** Outside dictionary opened on a click. Nothing of it is copied in. */
  dictionary?: { name: string; urlTemplate: string };
  /** The letters and marks of the language that an English keyboard has no key for, in lower case, in the order of the alphabet. Offered as buttons where an answer is written. */
  letters?: string;
  /** Regional variants a learner can prefer. The first is the default. */
  variants?: { id: string; name: string }[];
  /** Patterns that show a speaker is a woman or a man, such as a sentence that gives the speaker's name. A line that matches is read by a speaker of that sex. */
  speakerCues?: { female?: string[]; male?: string[] };
  /** One sentence shown when the pack has no sections to open. */
  note?: string;
  /**
   * The greeting of the welcome that opens the lesson a learner begins at. `hello` and `english` hold {name}, which the
   * learner's name takes, and `from` names where the course's art comes from. The rest of the welcome is the app's own.
   */
  welcome?: { hello: string; english: string; from: string };
  /** Congratulations and good luck in the language, which close the message at the end of the course. */
  farewell?: string;
  /** The whole course in order: levels, their units, and each unit's sections. */
  course: CourseLevel[];
}

/** One of the levels A1 to C1, with its units in order. */
export interface CourseLevel {
  level: string;
  units: CourseUnit[];
}

/** About five sections on related grammar. Its title is in title case. */
export interface CourseUnit {
  title: string;
  sections: CourseSectionRef[];
}

/** A section's place in the course. A section still to be written has a title and no file. */
export interface CourseSectionRef {
  title: string;
  file?: string;
  /** Written, but not yet approved. */
  draft?: boolean;
}

export const PART_KINDS = [
  'art',
  'items',
  'grammar',
  'reading',
  'listening',
  'speaking',
  'debrief',
  'test',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export interface TableData {
  columns: string[];
  rows: { label?: string; cells: string[] }[];
}

export interface ExercisePrompt {
  prompt: string;
  /** True when the prompt is in the language being learned, so that the answer is in English. */
  target?: boolean;
  /** Answers known to be right. They are accepted at once, with no call to a language model. */
  answers?: string[];
  /** Items that return to the learner's reviews when a test answer is wrong. */
  items?: string[];
}

/** One element of a page. Text fields marked "prose" may cite a form of the language as *form* and mention a word as _word_. */
export type Block =
  | { type: 'art'; art: string }
  /** `id` is the heading in the language, by which an error is tied to the rule whichever version is read. */
  /** `aside` marks words to the learner that teach no rule, such as the welcome that opens a course. No error is tied to them. */
  | { type: 'rule'; id?: string; heading: string; body: string[]; table?: TableData; examples?: { target: string; gloss: string }[]; aside?: boolean }
  | {
      type: 'exercise';
      instruction: string;
      prompts: ExercisePrompt[];
      /** The answer is a short composition, graded against a rubric. */
      long?: boolean;
      /** Nothing but the listed answers is right, so the exercise is checked without a language model. */
      fixed?: boolean;
      /** False where a gloss on a prompt would give the answer away. The prompts are then drawn without glosses. */
      glosses?: boolean;
    }
  /** From B1 the gloss is a definition in the language, and the English is shown on hover. */
  /** `picture` names a small picture in line from the art records. It stands over the list. */
  /** A list marked `silent` is never said aloud: its words are shown, and a click on one plays nothing. It is for words taught for recognition only. */
  | { type: 'items'; heading?: string; picture?: string; silent?: boolean; entries: { headword: string; gloss: string; example: string; exampleGloss: string; english?: string }[] }
  /** An authentic text with no paragraphs is a short passage to learn by heart, given whole in its title. */
  /** `picture` names a small picture in line from the art records. It stands before the text. `source` is one short line, in which [a name](https://…) is a link. `provenance` keeps the full record of editions and checks, and is not shown. */
  | { type: 'reading'; channel: 'graded' | 'authentic'; title: string; picture?: string; paragraphs: string[]; translation?: string; source: string; provenance?: string }
  /** `text` is read aloud whole. Each sentence of `dictation` is then read for the learner to write down. In a test `text` may be empty, and the block is a dictation alone. */
  | { type: 'listening'; title: string; instruction: string; text: string[]; dictation: string[] }
  | {
      type: 'speaking';
      /** The partner, by name, from the pack's voices. */
      persona: string;
      /** Tells the learner what to do. */
      scenario: string;
      /** Tells the language model who the partner is, where the two are, and what happens. In English. */
      brief: string;
      /** Items the conversation is built to call for. */
      items: string[];
    }
  /** Telling sounds apart. The learner may hear both words of a pair, then hears one and chooses which it was. `says` counts from 0. */
  | { type: 'sounds'; instruction: string; pairs: { options: [string, string]; says: number }[] }
  /** Saying words, or whole sentences. The learner sees and hears each one, says it, and is told whether it was clear. A sentence has no gloss. */
  | { type: 'say'; instruction: string; words: { word: string; gloss?: string }[] }
  /** The learner tells a story more than once, in less time each time, to gain fluency. `minutes` gives the length of each telling, two at most. */
  | { type: 'retelling'; instruction: string; minutes: number[] }
  /** The learner's latest conversation in this section, corrected. */
  | { type: 'debrief' }
  /** The end of the test, where the learner's own errors are listed. */
  | { type: 'fixlist'; heading: string };

/** One screen. Blocks that belong together share a page, which scrolls if it must. */
export interface Page {
  blocks: Block[];
}

export interface Part {
  kind: PartKind;
  /** The name shown in the section outline, at the level of a table of contents. */
  title: string;
  pages: Page[];
}

export interface Section {
  id: string;
  title: string;
  /** The eight parts of a lesson, or the one part, a test, of the review test that closes a unit. */
  parts: Part[];
  /** The least percentage that passes this section's test, when it is stricter than the learner's own threshold. */
  passMark?: number;
}

/** True for the review test that closes a unit: a section with a test and nothing else. */
export const isReviewTest = (section: Section): boolean => section.parts.length === 1 && section.parts[0]!.kind === 'test';

/** The two skills reviewed on screen. */
export const SKILLS = ['recognition', 'production'] as const;
export type Skill = (typeof SKILLS)[number];
/** Spontaneous production is never asked for on a card. It is observed in conversation. */
export type TrackedSkill = Skill | 'spontaneous';

export const ITEM_TYPES = ['sound', 'script', 'word', 'chunk', 'construction'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

/** One side of an item as it is reviewed: what is shown, and what is accepted in reply. */
export interface ItemCard {
  instruction: string;
  prompt: string;
  /** True when the prompt is in the language being learned. */
  promptIsTarget?: boolean;
  answers: string[];
}

/** One learnable unit. A noun is one item with its article and its plural. */
export interface Item {
  id: string;
  type: ItemType;
  level: string;
  /** Frequency rank: 1 is the most frequent. */
  rank: number;
  /** The section that introduces it. */
  section: string;
  requires?: string[];
  cards: Partial<Record<Skill, ItemCard>>;
}

/** A persona who speaks the language, and the voice each text-to-speech provider uses for it. */
export interface Voice {
  name: string;
  /** The regional variant it belongs to, as listed in the manifest. */
  variant: string;
  /** Where the accent is from, as shown to the learner. */
  accent: string;
  /** Language and region, for example es-MX. */
  locale: string;
  gender: 'female' | 'male';
  /** By provider. Where a provider has none, its best-known voice for the locale is used. */
  ids: Record<string, string>;
  /** The picture shown while this persona speaks. */
  figure?: Figure;
}

/** An ellipse on a figure: its center, its two radii, and its tilt in degrees. All but the tilt are percentages of the picture. */
export interface Spot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  tilt?: number;
}

/** A bust cut square from a plate, and where its eyes and mouth are, so that it can blink and speak. */
export interface Figure {
  art: string;
  /** Two, or one for a face in profile. */
  eyes: Spot[];
  mouth: Spot;
}

/** A question in English with four answers to choose from. `answer` counts from 0. */
export interface ChoiceQuestion {
  question: string;
  options: string[];
  answer: number;
}

/** A text to read or to hear, and what is asked about it. */
export interface PlacementText {
  text: string[];
  questions: ChoiceQuestion[];
}

/** The placement test of a language: the same kinds of task at each of the five levels. */
export interface PackPlacement {
  words: Record<LevelName, string[]>;
  /** Words that do not exist, mixed in with the real ones. */
  invented: string[];
  passages: Record<LevelName, PlacementText>;
  recordings: Record<LevelName, PlacementText>;
  /** One sentence to write down. */
  dictation: Record<LevelName, string>;
  /** Sentences to translate from English. */
  translations: Record<LevelName, { prompt: string; answers: string[] }[]>;
  /** Tells the learner what short message to write. */
  message: string;
  /** Sentences to hear once and repeat, longer at each level. */
  repeats: Record<LevelName, string[]>;
  conversation: { persona: string; scenario: string; brief: string };
}

export interface LoadedPack {
  manifest: PackManifest;
  /** Missing while the language has no placement test. */
  placement?: PackPlacement;
  voices: Voice[];
  items: Item[];
  art: ArtRecord[];
  glosses: Record<string, GlossEntry>;
  /** Short instructions the app repeats, in English and in the language. */
  phrases: Record<string, string>;
  sections: Section[];
  /** The same sections, in the same order, with all of their course text in English. */
  sectionsInEnglish: Section[];
}

export interface Enrollment {
  code: string;
  variant: string | null;
}

export const STRICTNESS = ['lenient', 'standard', 'strict'] as const;
export type Strictness = (typeof STRICTNESS)[number];

/** Break: full sessions, with reviews first and then new material. Term: short review sessions, which protect what is known and add nothing. */
export const STUDY_MODES = ['break', 'term'] as const;
export type StudyMode = (typeof STUDY_MODES)[number];

/** gradual: the course text passes into the language being learned, level by level. english: it stays in English. */
export const COURSE_TEXTS = ['gradual', 'english'] as const;
export type CourseText = (typeof COURSE_TEXTS)[number];

/** The shortest and the longest of each kind of session, in minutes. A shorter full session leaves no time for new material, and a longer one adds more than can be reviewed. */
export const FULL_MINUTES = [20, 120] as const;
export const REVIEW_MINUTES = [5, 20] as const;

export interface Preferences {
  courseText: CourseText;
  studyMode: StudyMode;
  /** The length of a full session. */
  dailyMinutes: number;
  /** The length of a review session. */
  reviewMinutes: number;
  /** In US dollars. */
  monthlyLimit: number;
  /** The share of a test that must be right to pass, as a whole percentage. */
  passMark: number;
  strictness: Strictness;
  backupFolder: string | null;
}

export interface Profile extends Preferences {
  id: number;
  name: string;
  /** In the order the learner added them. */
  enrollments: Enrollment[];
}

export interface NewProfile extends Partial<Preferences> {
  name: string;
  enrollments: Enrollment[];
}

export interface Position {
  part: number;
  page: number;
}

/** What opening a language should lead to. */
export interface StudyState {
  mode: StudyMode;
  /** Reviews waiting now. None are offered on the day of a placement test. */
  due: number;
  /** About how long today's reviews take. */
  reviewMinutes: number;
  /** True once the learner has answered a review in this language, and so knows what one is. */
  reviewed: boolean;
  /** False until the learner has been placed, has begun at A1, or has chosen a section. */
  placed: boolean;
  /** The level the learner's place is in. */
  level: LevelName;
  /** The section at the learner's place, or null when there is none to study. */
  next: string | null;
  /** Where the learner left off in that section. */
  position: Position;
  /** The ids of the written sections before the place, finished or skipped. */
  behind: string[];
  /** True once the place is past the end of the course. */
  complete: boolean;
  /** True once the learner has finished any section, so that a review-only session has something to review. */
  begun: boolean;
  /** True once the learner has opened any section of the course. Until then the button at the place says Begin. */
  opened: boolean;
  /** The lesson the learner began the course at, which opens with the welcome. Null until a place is set or a lesson is opened. */
  welcome: string | null;
}

export type PlacementPart = 'reading' | 'listening' | 'writing' | 'speaking';
export type PlacementLevels = Record<PlacementPart, LevelName>;

export type PlacementStep =
  | { kind: 'words' }
  | { kind: 'passage' | 'recording' | 'dictation' | 'translation'; level: LevelName }
  | { kind: 'message' }
  | { kind: 'repeat'; level: LevelName; index: number }
  | { kind: 'talk' }
  | { kind: 'result' };

/** A sentence the learner repeated, as it was heard. */
export interface Repeated {
  heard: string;
  /** From 0 to 100, or null where it could not be scored. */
  pronunciation: number | null;
  weak: string[];
}

export type PlacementAnswer =
  | { kind: 'words'; words: string[] }
  | { kind: 'passage' | 'recording'; level: LevelName; chosen: (number | null)[] }
  | { kind: 'dictation'; level: LevelName; text: string }
  | { kind: 'translation'; level: LevelName; texts: string[] }
  | { kind: 'message'; text: string }
  | { kind: 'repeat'; level: LevelName; index: number; said: Repeated }
  | { kind: 'talk' };

/** Everything the learner has answered in one test. A level not reached is missing. */
export interface PlacementEvidence {
  words: string[] | null;
  passages: Partial<Record<LevelName, (number | null)[]>>;
  recordings: Partial<Record<LevelName, (number | null)[]>>;
  dictation: Partial<Record<LevelName, string>>;
  translations: Partial<Record<LevelName, string[]>>;
  message: string | null;
  repeats: Partial<Record<LevelName, Repeated[]>>;
  talked: boolean;
}

export interface PlacementResult {
  levels: PlacementLevels;
  feedback: Record<PlacementPart, string>;
  /** The level at which the learner begins. */
  begins: LevelName;
}

export interface PlacementView {
  id: number;
  /** The name under which the conversation of this test is kept. */
  conversation: string;
  step: PlacementStep;
  /** Null until the test is over and has been graded. */
  result: PlacementResult | null;
  /** Why the result is still to be made, in words for the learner. */
  problem?: string;
}

/** What the first page of the test needs to know. */
export interface PlacementStart {
  /** False while any of the four service keys is missing. */
  ready: boolean;
  /** True when a test was left in the middle. */
  unfinished: boolean;
}

export interface ReviewCard {
  itemId: string;
  skill: Skill;
  instruction: string;
  prompt: string;
  promptIsTarget: boolean;
}

export interface ReviewSession {
  cards: ReviewCard[];
  /** The session stops offering cards after this many minutes. */
  minutes: number;
}

export interface ReviewResult {
  correct: boolean;
  /** The accepted answer, shown when the learner's answer was wrong. */
  expected: string;
}

export const SERVICES = ['languageModel', 'textToSpeech', 'speechToText', 'pronunciation'] as const;
export type Service = (typeof SERVICES)[number];
/** The provider whose key is stored for each service, or null where none is. */
export type KeyStatus = Record<Service, string | null>;
/** A key together with the provider it belongs to. */
export interface KeyChoice {
  provider: string;
  key: string;
  /** Azure keys belong to one region. */
  region?: string;
}
export type KeyEntry = Partial<Record<Service, KeyChoice>>;
/** What came of trying a key with its provider. */
export interface KeyTrial {
  /** True when the provider turned the key away, so it is not worth storing. */
  refused: boolean;
  /** What went wrong, in words for the learner. Missing when the key was accepted. */
  problem?: string;
}

export const ERROR_KINDS = ['meaning', 'grammar', 'word choice', 'spelling', 'accent', 'punctuation'] as const;
export type ErrorKind = (typeof ERROR_KINDS)[number];

/** One error in an answer. */
export interface AnswerError {
  kind: ErrorKind;
  wrong: string;
  correction: string;
  explanation: string;
}

/** An answer as the learner gave it, with its grade once it has one. */
export interface Attempt {
  id: number;
  /** Where in the section it belongs. See shared/places.ts. */
  place: string;
  answer: string;
  /** From 0 to 1, or null while it waits to be graded. */
  grade: number | null;
  /** The whole answer put right, or null where nothing needed it. */
  corrected: string | null;
  errors: AnswerError[];
  disputed: boolean;
}

/** The learner's answers in one section, the latest for each place. */
export interface SectionAnswers {
  attempts: Attempt[];
  /** Null until the test has been taken. */
  test: TestResult | null;
  /** Why some answers are still waiting to be graded, in words for the learner. */
  problem?: string;
}

export interface TestResult {
  /** From 0 to 1, or null while an answer waits to be graded. */
  score: number | null;
  passed: boolean | null;
}

export const CONVERSATION_ERROR_KINDS = ['grammar', 'word choice', 'register', 'pronunciation'] as const;
export type ConversationErrorKind = (typeof CONVERSATION_ERROR_KINDS)[number];

export interface ConversationError {
  kind: ConversationErrorKind;
  /** The words at fault, as they stand in the turn. */
  wrong: string;
  /** The whole sentence put right, or for pronunciation the word itself. */
  correction: string;
  explanation: string;
  /** The heading of the grammar rule in this section that it breaks, or null. */
  rule: string | null;
}

export interface ConversationTurn {
  speaker: 'learner' | 'partner';
  text: string;
  /** Address of the recording, or null for a turn with none. */
  url: string | null;
  /** From 0 to 100, or null where it was not scored. */
  pronunciation: number | null;
  errors: ConversationError[];
}

/** open: still going on. waiting: ended, with its feedback still to be made. ready: corrected. */
export type ConversationState = 'open' | 'waiting' | 'ready';

export interface Conversation {
  id: number;
  persona: string;
  state: ConversationState;
  turns: ConversationTurn[];
  /** The section's items used correctly and without prompting, by the name the learner knows them by. */
  used: string[];
  /** Items the conversation called for that were not used. */
  unused: string[];
  /** Sentences added to the reviews, put right. */
  reviews: string[];
  /** In US dollars. */
  cost: number;
  /** Why the feedback is still to be made, in words for the learner. */
  problem?: string;
}

/** What the partner said. */
export interface PartnerTurn {
  conversation: number;
  text: string;
  /** Null when the words could not be spoken. */
  url: string | null;
  /** What was understood of the learner's turn. */
  heard?: string;
}

export interface SpokenAttempt {
  score: number;
  /** Words that were mispronounced or left out. */
  weak: string[];
}

/** Anything that depends on an outside service: the result, or the reason there is none. */
export type Outcome<T> = { ok: T } | { problem: string };

/** One language's scores, shown only on the Scores page. */
export interface LanguageScores {
  code: string;
  /** From 0 to 1, or null until enough sections have been tested. */
  course: number | null;
  units: { level: string; number: number; title: string; score: number }[];
  /** From the latest placement test, or null where none has been taken. */
  placement: { at: string; levels: PlacementLevels } | null;
  /** One entry for each conversation, oldest first, from 0 to 100. */
  pronunciation: { at: string; score: number }[];
}

/** A passage read aloud, or the reason it could not be. */
export type Spoken = { url: string; speaker: string; accent: string } | { problem: string };

/** What the preload bridge exposes to the interface. */
export interface Bridge {
  /** Every language, without its lessons, words, and glosses. */
  packs(): Promise<LoadedPack[]>;
  /** One language whole, for the course itself. */
  pack(code: string): Promise<LoadedPack | null>;
  profiles(): Promise<{ profiles: Profile[]; current: number | null }>;
  createProfile(input: NewProfile): Promise<Profile>;
  selectProfile(id: number): Promise<void>;
  /** Removes a profile with its coursework, its keys, and its recordings. Nothing of it can be brought back. */
  removeProfile(id: number): Promise<void>;
  /** The codes of the languages in which the learner has finished a placement test. */
  placementsTaken(id: number): Promise<string[]>;
  setEnrollments(id: number, enrollments: Enrollment[]): Promise<Profile>;
  updatePreferences(id: number, changes: Partial<Preferences>): Promise<Profile>;
  /** Opens the system folder chooser. Resolves to null if the learner cancels. */
  chooseFolder(): Promise<string | null>;
  study(id: number, code: string): Promise<StudyState>;
  /** Tile positions, from 0 to 1, by language code. */
  progress(id: number): Promise<Record<string, number>>;
  saveProgress(id: number, code: string, sectionId: string, position: Position, finished: boolean): Promise<void>;
  /** Moves the learner's place to the start of a level. */
  beginAtLevel(id: number, code: string, level: LevelName): Promise<void>;
  /** Moves the learner's place to a section. Nothing is deleted. */
  beginAtSection(id: number, code: string, sectionId: string): Promise<void>;
  placementStart(id: number, code: string): Promise<PlacementStart>;
  /** Takes up the test that was left in the middle, or begins a new one. */
  openPlacement(id: number, code: string): Promise<PlacementView>;
  answerPlacement(id: number, test: number, answer: PlacementAnswer): Promise<PlacementView>;
  /** Hears a repeated sentence, as wav at 16 kHz. */
  repeatPlacement(id: number, test: number, level: LevelName, index: number, audio: Uint8Array): Promise<Outcome<PlacementView>>;
  /** Grades a finished test and moves the learner's place. Asking again tries again if that failed. */
  finishPlacement(id: number, test: number): Promise<PlacementView>;
  reviewSession(id: number, code: string): Promise<ReviewSession>;
  /** Checks an answer. With `record` false the answer is checked but the schedule is left alone. */
  answerReview(id: number, code: string, itemId: string, skill: Skill, answer: string, responseMs: number, record: boolean): Promise<ReviewResult>;
  /** Writes a backup if the learner has chosen a backup folder. */
  endSession(id: number): Promise<void>;
  /** Asks for a folder and writes the learner's data there. Resolves to the folder written, or null. */
  exportData(id: number): Promise<string | null>;
  /** The codes of the languages in which the learner has progress that removing the language would delete. */
  languagesWithWork(id: number): Promise<string[]>;
  /** Asks for an exported folder and restores it as a profile. Resolves to null if the learner cancels. */
  restoreData(): Promise<Profile | null>;
  keyStatus(id: number): Promise<KeyStatus>;
  saveKeys(id: number, keys: KeyEntry): Promise<KeyStatus>;
  /** Where a learner without keys stands, or null in a copy of the app with no relay. With no learner yet, says only whether the free period is running. */
  sponsorship(id: number | null): Promise<Sponsorship | null>;
  /** Records that the learner has read that the free period is over. */
  sponsorshipTold(id: number): Promise<void>;
  /** Asks the provider whether it accepts a key. Nothing is stored. */
  tryKey(service: Service, choice: KeyChoice): Promise<KeyTrial>;
  /** Scores by language, leaving out languages that have none. */
  scores(id: number): Promise<LanguageScores[]>;
  /** Dollars spent this calendar month. */
  spending(id: number): Promise<number>;
  /** Reads a passage aloud. Audio is made once and kept. `turn` picks among the speakers. */
  speak(id: number, code: string, text: string, turn: number): Promise<Spoken>;
  answers(id: number, code: string, sectionId: string): Promise<SectionAnswers>;
  /** Keeps the answers given, by place, and grades them. */
  submitAnswers(id: number, code: string, sectionId: string, answers: Record<string, string>): Promise<SectionAnswers>;
  /** Grades any answers in the section that are still waiting. */
  gradeWaiting(id: number, code: string, sectionId: string): Promise<SectionAnswers>;
  /** The latest conversation in a section, or null. */
  conversation(id: number, code: string, sectionId: string): Promise<Conversation | null>;
  startConversation(id: number, code: string, sectionId: string): Promise<Outcome<PartnerTurn>>;
  /** Sends what the learner said, as wav at 16 kHz, and resolves to the partner's reply. */
  say(id: number, conversation: number, audio: Uint8Array): Promise<Outcome<PartnerTurn>>;
  /** Ends a conversation and corrects it. Asking again tries again if the feedback could not be made. */
  endConversation(id: number, conversation: number): Promise<Conversation>;
  /** Scores one sentence said aloud. */
  trySentence(id: number, code: string, sentence: string, audio: Uint8Array): Promise<Outcome<SpokenAttempt>>;
  /** Asks the system for the microphone if need be. Resolves to false if it was refused. */
  microphone(): Promise<boolean>;
  /** Sets a grade aside. The answer no longer counts toward the score. */
  disputeGrade(id: number, code: string, sectionId: string, attemptId: number): Promise<SectionAnswers>;
  openExternal(url: string): Promise<void>;
}
