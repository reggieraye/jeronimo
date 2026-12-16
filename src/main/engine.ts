import { barPosition } from '../shared/levels';
import { matches } from '../shared/answers';
import type { Item, LoadedPack, Position, ReviewCard, ReviewResult, ReviewSession, Skill, StudyState, TrackedSkill } from '../shared/types';
import { MASTERED_STABILITY_DAYS, Rating, retrievability, review, TARGET_RETENTION, type Grade } from './schedule';
import type { ItemStateRow, Store } from './store';

// The engine decides what the learner sees next: which items are released,
// which reviews are due, and how an answer changes the schedule. It holds no
// state of its own; everything is in the store and the language packs. Every
// method takes the current time, so tests can run months of study in a moment.

/** A maintenance session is ten minutes, reviews only. */
export const MAINTENANCE_MINUTES = 10;
/** About 75 reviews fit in ten minutes at eight seconds each. */
export const MAINTENANCE_REVIEWS = 75;
/** In a full session a quarter of the time goes to reviews: 15 minutes of 60. */
export const REVIEW_SHARE = 0.25;
/** The response time, in milliseconds, against which an answer counts as slow or quick. */
export const DEFAULT_RESPONSE_BASELINE_MS = 8000;
/** An item made from the learner's own error is ranked among the common words, so a short session does not pass it over. */
const PERSONAL_RANK = 300;

interface Due {
  item: Item;
  skill: Skill;
  state: ItemStateRow;
  retrievability: number;
}

export class Engine {
  constructor(
    private store: Store,
    private packs: () => LoadedPack[],
  ) {}

  private pack(code: string): LoadedPack {
    const found = this.packs().find((p) => p.manifest.code === code);
    if (!found) throw new Error(`No language pack "${code}"`);
    return found;
  }

  private weights(profileId: number): number[] | undefined {
    return this.store.parameter<number[] | undefined>(profileId, 'schedulerWeights', undefined);
  }

  /**
   * Releases a section's items into the learner's reviews. An item waits until
   * every item it depends on has been released.
   */
  introduce(profileId: number, code: string, sectionId: string, now: Date): number {
    const pack = this.pack(code);
    const known = new Set(this.store.itemStates(profileId, code).map((s) => s.item_id));
    let added = 0;
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const item of pack.items) {
        if (item.section !== sectionId || known.has(item.id)) continue;
        if ((item.requires ?? []).some((id) => !known.has(id))) continue;
        for (const skill of Object.keys(item.cards) as Skill[]) {
          this.store.introduceItem(profileId, code, item.id, skill, now.toISOString());
        }
        known.add(item.id);
        added += 1;
        progressed = true;
      }
    }
    return added;
  }

  /** Everything the learner reviews: the pack's items, and those made from their own errors. */
  private items(profileId: number, code: string): Item[] {
    const own = this.store.personalItems(profileId, code).map(
      (row): Item => ({
        id: row.item_id,
        type: 'construction',
        level: 'A1',
        rank: PERSONAL_RANK,
        section: row.section_id ?? '',
        cards: { production: { instruction: row.instruction, prompt: row.prompt, answers: [row.answer] } },
      }),
    );
    return [...this.pack(code).items, ...own];
  }

  /**
   * Records that the learner used items correctly in conversation without being
   * asked to. This is the one way spontaneous production is learned about.
   */
  observe(profileId: number, code: string, itemIds: string[], sentence: string, now: Date): void {
    for (const itemId of itemIds) this.store.introduceItem(profileId, code, itemId, 'spontaneous', now.toISOString());
    for (const state of this.store.itemStates(profileId, code)) {
      if (state.skill === 'spontaneous' && itemIds.includes(state.item_id)) this.reschedule(profileId, code, state, Rating.Good, 'Conversation', sentence, 0, now);
    }
  }

  /** Every review that is due now: never reviewed, or likely enough to be forgotten. */
  private due(profileId: number, code: string, now: Date): Due[] {
    const target = TARGET_RETENTION[this.store.profile(profileId).studyMode];
    const weights = this.weights(profileId);
    const byId = new Map(this.items(profileId, code).map((item) => [item.id, item]));
    const due: Due[] = [];
    for (const state of this.store.itemStates(profileId, code)) {
      const { skill } = state;
      const item = byId.get(state.item_id);
      if (skill === 'spontaneous' || !item?.cards[skill]) continue;
      const r = retrievability(state, now, weights);
      if (r <= target) due.push({ item, skill, state, retrievability: r });
    }
    return due;
  }

  /**
   * The reviews for one session. A full session takes everything due, the
   * items closest to being forgotten first. A maintenance session takes at most
   * 75, ordered by how frequent the item is and how close it is to being lost.
   */
  reviewSession(profileId: number, code: string, now: Date): ReviewSession {
    const profile = this.store.profile(profileId);
    const due = this.due(profileId, code, now);
    let chosen: Due[];
    let minutes: number;
    if (profile.studyMode === 'term') {
      const priority = (d: Due) => (1 - d.retrievability) / Math.log2(d.item.rank + 2);
      chosen = due.sort((a, b) => priority(b) - priority(a)).slice(0, MAINTENANCE_REVIEWS);
      minutes = MAINTENANCE_MINUTES;
    } else {
      chosen = due.sort((a, b) => a.retrievability - b.retrievability || a.item.rank - b.item.rank);
      minutes = Math.max(5, Math.round(profile.dailyMinutes * REVIEW_SHARE));
    }
    // Keep the two skills of one item apart, so the first does not give away the second.
    const first = chosen.filter((d, i) => chosen.findIndex((o) => o.item.id === d.item.id) === i);
    const second = chosen.filter((d) => !first.includes(d));
    const cards: ReviewCard[] = [...first, ...second].map((d) => {
      const card = d.item.cards[d.skill]!;
      return { itemId: d.item.id, skill: d.skill, instruction: card.instruction, prompt: card.prompt, promptIsTarget: Boolean(card.promptIsTarget) };
    });
    return { cards, minutes };
  }

  /**
   * Checks an answer and, when `record` is true, reschedules the item and logs
   * the review. A wrong answer is rated Again. A right one is rated by how long
   * it took against the learner's baseline.
   */
  answer(
    profileId: number,
    code: string,
    itemId: string,
    skill: Skill,
    answer: string,
    responseMs: number,
    record: boolean,
    now: Date,
  ): ReviewResult {
    const item = this.items(profileId, code).find((i) => i.id === itemId);
    const card = item?.cards[skill];
    if (!item || !card) throw new Error(`No ${skill} card for item "${itemId}"`);
    const correct = matches(answer, card.answers, !card.promptIsTarget);
    const result: ReviewResult = { correct, expected: card.answers[0] ?? '' };
    if (!record) return result;

    const state = this.store.itemStates(profileId, code).find((s) => s.item_id === itemId && s.skill === skill);
    if (!state) throw new Error(`Item "${itemId}" has not been introduced`);

    const baseline = this.store.parameter(profileId, 'responseBaselineMs', DEFAULT_RESPONSE_BASELINE_MS);
    let rating: Grade = Rating.Good;
    if (!correct) rating = Rating.Again;
    else if (responseMs > baseline * 2.5) rating = Rating.Hard;
    else if (responseMs < baseline * 0.4) rating = Rating.Easy;

    this.reschedule(profileId, code, state, rating, card.prompt, answer, responseMs, now);
    return result;
  }

  /**
   * Returns items to the reviews after a test answer that used them was wrong.
   * Each counts as forgotten. An item not yet released, or never reviewed, is
   * left as it is, since it is already waiting.
   */
  miss(profileId: number, code: string, itemIds: string[], prompt: string, answer: string, now: Date): void {
    for (const state of this.store.itemStates(profileId, code)) {
      if (!itemIds.includes(state.item_id) || !state.last_review || state.skill !== 'production') continue;
      this.reschedule(profileId, code, state, Rating.Again, prompt, answer, 0, now);
    }
  }

  /** Sets an item's next review from a rating, and writes the review to the log. */
  private reschedule(
    profileId: number,
    code: string,
    state: ItemStateRow,
    rating: Grade,
    prompt: string,
    answer: string,
    responseMs: number,
    now: Date,
  ): void {
    const skill: TrackedSkill = state.skill;
    const next = review(state, rating, now, this.store.profile(profileId).studyMode, this.weights(profileId));
    this.store.saveItemState(profileId, code, next);
    this.store.logReview(profileId, code, {
      item_id: state.item_id,
      skill,
      reviewed_at: now.toISOString(),
      prompt,
      answer,
      correct: rating === Rating.Again ? 0 : 1,
      rating,
      response_ms: Math.round(responseMs),
      state: state.state,
      due: next.due,
      stability: next.stability,
      difficulty: next.difficulty,
      scheduled_days: next.scheduled_days,
    });
  }

  /** Records the furthest place reached in a section, and releases its items once the vocabulary part is passed. */
  saveProgress(profileId: number, code: string, sectionId: string, position: Position, finished: boolean, now: Date): void {
    const section = this.pack(code).sections.find((s) => s.id === sectionId);
    if (!section) throw new Error(`No section "${sectionId}"`);
    this.store.saveSectionProgress(profileId, code, sectionId, position, finished ? now.toISOString() : null);
    const vocabulary = section.parts.findIndex((p) => p.kind === 'items');
    if (finished || position.part > vocabulary) this.introduce(profileId, code, sectionId, now);
  }

  /** What opening a language should lead to. */
  study(profileId: number, code: string, now: Date): StudyState {
    const pack = this.pack(code);
    const rows = this.store.sectionProgress(profileId, code);
    const sectionIndex = pack.sections.findIndex((s) => !rows.find((r) => r.section_id === s.id)?.completed_at);
    const row = sectionIndex >= 0 ? rows.find((r) => r.section_id === pack.sections[sectionIndex]!.id) : undefined;
    return {
      mode: this.store.profile(profileId).studyMode,
      due: this.due(profileId, code, now).length,
      sectionIndex: sectionIndex >= 0 ? sectionIndex : null,
      position: { part: row?.part ?? 0, page: row?.page ?? 0 },
      finished: rows.filter((r) => r.completed_at).map((r) => r.section_id),
    };
  }

  /**
   * The position of a language's progress bar, from 0 to 1. An item counts once
   * its cued production would last 30 days (or its recognition, for an item
   * with no production card). The pack says how many items each level holds.
   */
  progress(profileId: number, code: string): number {
    const pack = this.pack(code);
    const states = this.store.itemStates(profileId, code);
    let mastered = 0;
    for (const item of pack.items) {
      const skill: Skill = item.cards.production ? 'production' : 'recognition';
      const state = states.find((s) => s.item_id === item.id && s.skill === skill);
      if (state && state.stability >= MASTERED_STABILITY_DAYS) mastered += 1;
    }
    return barPosition(mastered, pack.manifest.levels ?? []);
  }
}
