// Types shared by the main process, the preload bridge and the interface.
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

export type PackStatus = 'active' | 'dormant';

export interface PackManifest {
  code: string;
  name: string;
  status: PackStatus;
  script: string;
  explanationLanguage: string;
  license: string;
  palette: Palette;
  tile: { art: string; focus: [number, number] };
  /** Outside dictionary opened on a click. Nothing of it is copied in. */
  dictionary?: { name: string; urlTemplate: string };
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

export type Page =
  | { type: 'art'; art: string }
  | { type: 'rule'; heading: string; body: string[]; table?: TableData; examples?: { target: string; gloss: string }[] }
  | { type: 'exercise'; instruction: string; prompts: { prompt: string; target?: boolean }[]; long?: boolean }
  | { type: 'item'; headword: string; gloss: string; example: string; exampleGloss: string }
  | { type: 'reading'; channel: 'graded' | 'authentic'; title: string; paragraphs: string[]; translation?: string; source: string }
  | { type: 'listening'; title: string; instruction: string }
  | { type: 'speaking'; persona: string; accent: string; scenario: string }
  | {
      type: 'debrief';
      turns: { speaker: string; text: string; error?: { wrong: string; correction: string; tag: string } }[];
      reviewItems: string[];
    }
  | { type: 'fixlist'; heading: string; items: string[] };

export interface Part {
  kind: PartKind;
  /** Short name, used for finished and upcoming parts in the rail. */
  short: string;
  /** Full descriptive phrase, used while the part is current. */
  phrase: string;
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

export interface Profile {
  id: number;
  name: string;
  languages: string[];
  dailyMinutes: number;
  monthlyLimit: number;
}

export interface NewProfile {
  name: string;
  languages: string[];
  dailyMinutes: number;
  monthlyLimit: number;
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
  setLanguages(id: number, languages: string[]): Promise<Profile>;
  keyStatus(id: number): Promise<KeyStatus>;
  saveKeys(id: number, keys: KeyEntry): Promise<KeyStatus>;
  openExternal(url: string): Promise<void>;
}
