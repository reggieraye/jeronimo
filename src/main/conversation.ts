import { randomUUID } from 'node:crypto';
import { locate } from '../shared/course';
import { explanationsIn } from '../shared/coursetext';
import { levelFrom, repeatScores } from '../shared/placement';
import type { Conversation, ConversationError, LoadedPack, Outcome, PartnerTurn, PlacementEvidence, Section, SpokenAttempt, Voice } from '../shared/types';
import { partnerVoice, type Speech } from './audio';
import type { Engine } from './engine';
import { correct, GAP, itemName, nextWords, type FoundError, type Said, type Setting, type Stage } from './partner';
import type { Recordings } from './recordings';
import type { Services } from './services';
import { ServiceError, type PronunciationScore } from './services/types';
import { wavSeconds } from './services/wav';
import type { ConversationRow, ErrorRow, PersonalItemRow, Store } from './store';

/** A word scored below this, out of 100, is marked. */
export const WEAK_WORD = 60;
/** The longest stretch whose pronunciation every provider will score. */
const SCORED_SECONDS = 30;
/** A press this short is a slip of the finger. */
const SHORTEST_SECONDS = 0.4;
/** How many turns are scored at the same time when a conversation ends. */
const AT_ONCE = 4;

/**
 * When the partner starts to wind down: after four and a half minutes of the
 * learner's own speech, or sixteen turns, whichever comes first. With the
 * partner's share that is about ten minutes. Two turns later the partner says
 * goodbye.
 */
const ENOUGH_SECONDS = 270;
export const ENOUGH_TURNS = 16;
const TURNS_TO_CLOSE = 2;
/** The conversation in a placement test is about two minutes long. */
const TEST_SECONDS = 60;
export const TEST_TURNS = 4;

const TEST = 'placement ';
/** The name a placement test's conversation is kept under, where another has the id of its section. */
export const testConversation = (startedAt: string): string => `${TEST}${startedAt}`;

interface Feedback {
  used: string[];
  unused: string[];
  reviews: string[];
}

interface Pronunciation {
  score: number;
  weak: { word: string; explanation: string }[];
}

/**
 * Holds conversations and corrects them. Every turn is written down as it is
 * spoken, so nothing is lost if a service fails or the app is closed. The
 * feedback is made once, after the conversation has ended.
 */
export class Conversations {
  private correcting = new Map<number, Promise<string | undefined>>();

  constructor(
    private store: Store,
    private packs: () => LoadedPack[],
    private services: Services,
    private speech: Speech,
    private recordings: Recordings,
    private engine: Engine,
  ) {}

  private setting(profileId: number, code: string, sectionId: string): Setting & { voice: Voice; section?: Section } {
    const pack = this.packs().find((p) => p.manifest.code === code);
    if (pack && sectionId.startsWith(TEST)) return this.testSetting(profileId, pack, sectionId);
    const section = pack?.sections.find((s) => s.id === sectionId);
    const scenario = section?.parts.flatMap((p) => p.pages.flatMap((page) => page.blocks)).find((b) => b.type === 'speaking');
    if (!pack || !section || !scenario) throw new Error(`No conversation in "${sectionId}"`);
    const { enrollments, courseText } = this.store.profile(profileId);
    const variant = enrollments.find((e) => e.code === code)?.variant ?? null;
    const voice = partnerVoice(pack, variant, scenario.persona);
    if (!voice) throw new Error(`No voice for "${scenario.persona}"`);
    const level = locate(pack, sectionId)?.level ?? 'A1';
    return {
      language: pack.manifest.name,
      level,
      explainIn: explanationsIn(pack.manifest.name, level, courseText),
      persona: voice.name,
      accent: voice.accent,
      scenario,
      items: pack.items.filter((i) => scenario.items.includes(i.id)),
      voice,
      section,
    };
  }

  private testSetting(profileId: number, pack: LoadedPack, name: string): Setting & { voice: Voice } {
    const { code } = pack.manifest;
    const test = this.store.placements(profileId, code).find((t) => testConversation(t.started_at) === name);
    if (!pack.placement || !test) throw new Error(`No conversation in "${name}"`);
    const scenario = pack.placement.conversation;
    const variant = this.store.profile(profileId).enrollments.find((e) => e.code === code)?.variant ?? null;
    const voice = partnerVoice(pack, variant, scenario.persona);
    if (!voice) throw new Error(`No voice for "${scenario.persona}"`);
    const level = levelFrom(repeatScores(pack.placement, JSON.parse(test.evidence) as PlacementEvidence));
    return { language: pack.manifest.name, level, persona: voice.name, accent: voice.accent, scenario, items: [], voice, interview: true };
  }

  /** Runs one step of a conversation and adds what it cost to the conversation's total. */
  private async counted<T>(profileId: number, id: number, step: () => Promise<T>): Promise<T> {
    const before = this.services.spent(profileId);
    try {
      return await step();
    } finally {
      this.store.addConversationCost(id, Math.max(0, this.services.spent(profileId) - before));
    }
  }

  /** The partner speaks. Words that cannot be voiced are still given as text. */
  private async partnerSpeaks(profileId: number, id: number, setting: Setting & { voice: Voice }, now: Date): Promise<PartnerTurn> {
    const said: Said[] = this.store.turns(id);
    const { text, goodbye } = await this.services.call(profileId, 'languageModel', (model) => nextWords(model, setting, said, this.stage(id, setting.interview)));
    let recording: string | null = null;
    try {
      const provider = await this.services.provider(profileId, 'textToSpeech');
      if (provider) recording = this.recordings.keep(await this.speech.say(profileId, provider, setting.voice, text), 'mp3');
    } catch (error) {
      if (!(error instanceof ServiceError)) throw error;
    }
    this.store.addTurn(profileId, id, { speaker: 'partner', text, recording });
    // Only the partner's own goodbye ends a conversation here. It is corrected when the learner goes on.
    if (goodbye) this.store.endConversation(id, now.toISOString());
    return { conversation: id, text, url: recording && ownAddress(recording) };
  }

  private stage(id: number, test = false): Stage {
    const [enoughSeconds, enoughTurns] = test ? [TEST_SECONDS, TEST_TURNS] : [ENOUGH_SECONDS, ENOUGH_TURNS];
    let seconds = 0;
    let turns = 0;
    let since = -1;
    for (const turn of this.store.turns(id)) {
      if (turn.speaker !== 'learner') continue;
      turns += 1;
      const audio = turn.recording && this.recordings.file(turn.recording);
      if (audio) seconds += wavSeconds(audio);
      if (since >= 0 || seconds >= enoughSeconds || turns >= enoughTurns) since += 1;
    }
    return since < 0 ? 'open' : since < (test ? 1 : TURNS_TO_CLOSE) ? 'closing' : 'last';
  }

  async start(profileId: number, code: string, sectionId: string, now: Date): Promise<Outcome<PartnerTurn>> {
    const setting = this.setting(profileId, code, sectionId);
    // All four are needed before the first word, so that a conversation is never stranded halfway.
    for (const service of ['languageModel', 'textToSpeech', 'speechToText', 'pronunciation'] as const) {
      if (!(await this.services.provider(profileId, service))) {
        return { problem: 'Conversation needs a key for each of the four services. Enter them in Settings.' };
      }
    }
    const id = this.store.addConversation(profileId, code, {
      section_id: sectionId,
      scenario: setting.scenario.brief,
      persona: setting.persona,
      started_at: now.toISOString(),
    });
    return outcome(() => this.counted(profileId, id, () => this.partnerSpeaks(profileId, id, setting, now)));
  }

  /** Hears the learner, keeps the recording, and answers. */
  async say(profileId: number, id: number, audio: Buffer, now: Date): Promise<Outcome<PartnerTurn>> {
    const row = this.store.conversation(profileId, id);
    if (row.ended_at) throw new Error('That conversation has ended');
    if (wavSeconds(audio) < SHORTEST_SECONDS) return { problem: 'Hold the button down for as long as you speak.' };
    const setting = this.setting(profileId, row.language, row.section_id);
    return outcome(() =>
      this.counted(profileId, id, async () => {
        const heard = await this.services.call(profileId, 'speechToText', (stt) => stt.transcribe({ audio, locale: setting.voice.locale }));
        if (!heard) throw new ServiceError('failed', 'Nothing was heard. Try again, closer to the microphone.');
        this.store.addTurn(profileId, id, { speaker: 'learner', text: heard, recording: this.recordings.keep(audio, 'wav') });
        return { ...(await this.partnerSpeaks(profileId, id, setting, now)), heard };
      }),
    );
  }

  /** Ends a conversation and makes its feedback. Two requests at once make it only once. */
  async end(profileId: number, id: number, now: Date): Promise<Conversation> {
    this.store.conversation(profileId, id);
    this.store.endConversation(id, now.toISOString());
    let work = this.correcting.get(id);
    if (!work) {
      work = this.correct(profileId, id, now).finally(() => this.correcting.delete(id));
      this.correcting.set(id, work);
    }
    const problem = await work;
    return { ...this.view(this.store.conversation(profileId, id)), ...(problem ? { problem } : {}) };
  }

  private async correct(profileId: number, id: number, now: Date): Promise<string | undefined> {
    const row = this.store.conversation(profileId, id);
    const turns = this.store.turns(id);
    if (row.feedback || !turns.some((t) => t.speaker === 'learner')) return undefined;
    const setting = this.setting(profileId, row.language, row.section_id);
    const rules = (setting.section?.parts ?? []).flatMap((p) => p.pages.flatMap((page) => page.blocks.flatMap((b) => (b.type === 'rule' && !b.aside ? [b.heading] : []))));
    const result = await outcome(() =>
      this.counted(profileId, id, async () => {
        await this.scoreTurns(profileId, id, setting.voice.locale);
        return this.services.call(profileId, 'languageModel', (model) => correct(model, setting, turns, rules));
      }),
    );
    if ('problem' in result) return `${result.problem} The conversation is kept, and its feedback will be made the next time you open this page.`;

    const { errors, used } = result.ok;
    const named = (ids: string[]) => setting.items.filter((i) => ids.includes(i.id)).map(itemName);
    // A section opened away from the learner's place adds nothing to the reviews. The test does, whatever the place.
    const counts = setting.interview === true || this.engine.here(profileId, row.language) === row.section_id;
    const items = counts ? errors.map((e) => this.reviewItem(row, e, now)) : [];
    const feedback: Feedback = {
      used: named(used),
      unused: named(setting.items.map((i) => i.id).filter((i) => !used.includes(i))),
      reviews: [...new Set(items.map((i) => i.sentence))],
    };
    const known = new Set(this.store.personalItems(profileId, row.language).map((i) => i.prompt));
    const rows = [...errors.map(toRow), ...this.pronunciationErrors(id)];
    this.store.saveFeedback(
      row,
      JSON.stringify(feedback),
      rows.sort((a, b) => (a.turn_position ?? 0) - (b.turn_position ?? 0)),
      items.filter((item, i) => !known.has(item.prompt) && items.findIndex((other) => other.prompt === item.prompt) === i),
      now.toISOString(),
    );
    if (counts) this.engine.observe(profileId, row.language, used, turns.filter((t) => t.speaker === 'learner').map((t) => t.text).join(' '), now);
    return undefined;
  }

  /** Scores the learner's turns a few at a time. A turn that was scored before is not paid for again. */
  private async scoreTurns(profileId: number, id: number, locale: string): Promise<void> {
    const waiting = this.store.turns(id).filter((t) => t.speaker === 'learner' && t.recording && !t.pronunciation);
    const work = async () => {
      for (let turn = waiting.shift(); turn; turn = waiting.shift()) {
        const audio = this.recordings.file(turn.recording!);
        if (!audio || wavSeconds(audio) > SCORED_SECONDS) continue;
        const { text: reference, position } = turn;
        try {
          const score = await this.services.call(profileId, 'pronunciation', (p) => p.score({ audio, reference, locale }));
          this.store.savePronunciation(id, position, JSON.stringify(summary(score)));
        } catch (error) {
          // A turn too faint or noisy to score does not hold up the rest. A key or a connection that fails does.
          if (!(error instanceof ServiceError) || error.kind !== 'failed') throw error;
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
  }

  private pronunciationErrors(id: number): ErrorRow[] {
    return this.store.turns(id).flatMap((turn) => {
      const { weak } = turn.pronunciation ? (JSON.parse(turn.pronunciation) as Pronunciation) : { weak: [] };
      return weak.map(({ word, explanation }) => ({
        type: 'pronunciation',
        passage: word,
        correction: word,
        explanation,
        rule: null,
        turn_position: turn.position,
      }));
    });
  }

  /** A card made from an error: the corrected sentence with a gap. If the gap is unusable, the whole sentence is asked for. */
  private reviewItem(row: ConversationRow, e: FoundError, now: Date): PersonalItemRow {
    const gapped = e.gap.split(GAP).length === 2 && e.answer !== '';
    return {
      item_id: `own.${randomUUID()}`,
      section_id: row.section_id,
      created_at: now.toISOString(),
      instruction: gapped ? 'Fill in the gap.' : 'Write the sentence correctly.',
      prompt: gapped ? `${e.gap} (${e.english})` : e.wrong,
      answer: gapped ? e.answer : e.correction,
      sentence: gapped ? e.gap.replace(GAP, e.answer) : e.correction,
    };
  }

  latest(profileId: number, code: string, sectionId: string): Conversation | null {
    const row = this.store.latestConversation(profileId, code, sectionId);
    return row && this.view(row);
  }

  private view(row: ConversationRow): Conversation {
    const errors = this.store.errors(row.id);
    const feedback = row.feedback ? (JSON.parse(row.feedback) as Feedback) : { used: [], unused: [], reviews: [] };
    return {
      id: row.id,
      persona: row.persona,
      state: row.feedback ? 'ready' : row.ended_at ? 'waiting' : 'open',
      turns: this.store.turns(row.id).map((t) => ({
        speaker: t.speaker,
        text: t.text,
        url: t.recording && ownAddress(t.recording),
        pronunciation: t.pronunciation ? (JSON.parse(t.pronunciation) as Pronunciation).score : null,
        errors: errors
          .filter((e) => e.turn_position === t.position)
          .map((e) => ({
            kind: e.type as ConversationError['kind'],
            wrong: e.passage,
            correction: e.correction,
            explanation: e.explanation ?? '',
            rule: e.rule,
          })),
      })),
      ...feedback,
      cost: row.cost,
    };
  }

  /** Scores one sentence said aloud, as in the drill that closes the feedback. The recording is not kept. */
  async trySentence(profileId: number, code: string, sentence: string, audio: Buffer): Promise<Outcome<SpokenAttempt>> {
    if (wavSeconds(audio) < SHORTEST_SECONDS) return { problem: 'Hold the button down for as long as you speak.' };
    const pack = this.packs().find((p) => p.manifest.code === code);
    const variant = this.store.profile(profileId).enrollments.find((e) => e.code === code)?.variant ?? null;
    const voice = pack && partnerVoice(pack, variant, '');
    if (!voice) throw new Error(`No voice for "${code}"`);
    return outcome(async () => {
      const score = await this.services.call(profileId, 'pronunciation', (p) => p.score({ audio, reference: sentence, locale: voice.locale }));
      const { score: overall, weak } = summary(score);
      return { score: overall, weak: weak.map((w) => w.word) };
    });
  }
}

const ownAddress = (name: string) => `audio://own/${name}`;

const toRow = (e: FoundError): ErrorRow => ({
  type: e.kind,
  passage: e.wrong,
  correction: e.correction,
  explanation: e.explanation,
  rule: e.rule,
  turn_position: e.turn,
});

/** The score of a turn and the words that fell short, each with the sound that was furthest off. */
export function summary(score: PronunciationScore): Pronunciation {
  const weak = score.words
    .filter((w) => w.error === 'omission' || (w.error !== 'insertion' && w.score < WEAK_WORD))
    .map((w) => {
      const word = w.word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
      if (w.error === 'omission') return { word, explanation: 'This word could not be heard.' };
      const worst = [...w.sounds].sort((a, b) => a.score - b.score)[0];
      if (!worst?.sound || !worst.heard || worst.heard === worst.sound) return { word, explanation: 'This word was hard to make out.' };
      return { word, explanation: `Expected [${worst.sound}], and heard [${worst.heard}].` };
    })
    .filter((w) => w.word);
  return { score: Math.round(score.overall), weak };
}

async function outcome<T>(step: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: await step() };
  } catch (error) {
    if (error instanceof ServiceError) return { problem: error.message };
    throw error;
  }
}
