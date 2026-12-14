// Types shared by the main process, the preload bridge, and the interface.
// A language pack is a folder of plain files; these types describe those files.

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
  /** Regional variants a learner can prefer. The first is the default. */
  variants?: { id: string; name: string }[];
  /** One sentence shown when the pack has no sections to open. */
  note?: string;
  sections: string[];
}

export const PART_KINDS = [
  'art',
  'grammar',
  'items',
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

/** One element of a page. Text fields marked "prose" may cite a form of the language as *form* and mention a word as _word_. */
export type Block =
  | { type: 'art'; art: string }
  | { type: 'rule'; heading: string; body: string[]; table?: TableData; examples?: { target: string; gloss: string }[] }
  | { type: 'exercise'; instruction: string; prompts: { prompt: string; target?: boolean }[]; long?: boolean }
  | { type: 'items'; entries: { headword: string; gloss: string; example: string; exampleGloss: string }[] }
  | { type: 'reading'; channel: 'graded' | 'authentic'; title: string; paragraphs: string[]; translation?: string; source: string }
  | { type: 'listening'; title: string; instruction: string }
  | { type: 'speaking'; persona: string; accent: string; scenario: string }
  | {
      type: 'debrief';
      turns: { speaker: string; text: string; error?: { wrong: string; correction: string; tag: string } }[];
      reviewItems: string[];
    }
  | { type: 'fixlist'; heading: string; items: string[] };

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
  parts: Part[];
}

export interface LoadedPack {
  manifest: PackManifest;
  art: ArtRecord[];
  glosses: Record<string, GlossEntry>;
  sections: Section[];
}

export interface Enrollment {
  code: string;
  variant: string | null;
}

export const STRICTNESS = ['lenient', 'standard', 'strict'] as const;
export type Strictness = (typeof STRICTNESS)[number];

export interface Preferences {
  dailyMinutes: number;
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

export const SERVICES = ['languageModel', 'textToSpeech', 'speechToText', 'pronunciation'] as const;
export type Service = (typeof SERVICES)[number];
export type KeyStatus = Record<Service, boolean>;
export type KeyEntry = Partial<Record<Service, string>>;

/** What the preload bridge exposes to the interface. */
export interface Bridge {
  packs(): Promise<LoadedPack[]>;
  profiles(): Promise<{ profiles: Profile[]; current: number | null }>;
  createProfile(input: NewProfile): Promise<Profile>;
  selectProfile(id: number): Promise<void>;
  setEnrollments(id: number, enrollments: Enrollment[]): Promise<Profile>;
  updatePreferences(id: number, changes: Partial<Preferences>): Promise<Profile>;
  /** Opens the system folder chooser. Resolves to null if the learner cancels. */
  chooseFolder(): Promise<string | null>;
  keyStatus(id: number): Promise<KeyStatus>;
  saveKeys(id: number, keys: KeyEntry): Promise<KeyStatus>;
  openExternal(url: string): Promise<void>;
}
