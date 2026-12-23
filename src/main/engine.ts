import { locate, placeAfter, placeAt, standing, startOf, type Standing } from '../shared/course';
import { instructionIn } from '../shared/coursetext';
import type { LevelName } from '../shared/levels';
import { matches } from '../shared/answers';
import type { Item, LoadedPack, Position, ReviewCard, ReviewResult, ReviewSession, Section, Skill, StudyState, TrackedSkill } from '../shared/types';
import { Rating, retrievability, review, TARGET_RETENTION, type Grade } from './schedule';
import type { ItemStateRow, Store } from './store';

// The engine decides what the learner sees next: which items are released,
// which reviews are due, and how an answer changes the schedule. It holds no
// state of its own; everything is in the store and the language packs. Every
// method takes the current time, so tests can run months of study in a moment.

/** How long one review takes, for telling the learner how long today's will be. */
const SECONDS_A_REVIEW = 8;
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

const fullReviewMinutes = (dailyMinutes: number) => Math.max(5, Math.round(dailyMinutes * REVIEW_SHARE));

/** The later of the vocabulary and the grammar. A section's items hold both words and constructions, so they are reviewed once both have been taught. */
const vocabularyPart = (section: Section) => Math.max(...['items', 'grammar'].map((kind) => section.parts.findIndex((p) => p.kind === kind)));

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

  /** Where the learner stands in a course, or null before a place has been set. */
  private standing(profileId: number, code: string): Standing | null {
    const place = this.store.place(profileId, code);
    return place === null ? null : standing(this.pack(code), place);
  }

  /** The section at the learner's place. It is the only one that adds to the reviews or moves the place. */
  here(profileId: number, code: string): string | null {
    return this.standing(profileId, code)?.next ?? null;
  }

  beginAtLevel(profileId: number, code: string, level: LevelName): void {
    this.store.setPlace(profileId, code, startOf(level));
  }

  /** Moves the place to a section, earlier or later. Nothing is deleted. A section finished before is opened from its beginning. */
  beginAtSection(profileId: number, code: string, sectionId: string, now: Date): void {
    const section = this.section(code, sectionId);
    const row = this.store.sectionProgress(profileId, code).find((r) => r.section_id === sectionId);
    this.store.setPlace(profileId, code, placeAt(sectionId));
    if (row?.completed_at) this.store.reopenSection(profileId, code, sectionId);
    // Items already met, while the section was only being looked at, are released now.
    else if (row && row.part > vocabularyPart(section)) this.introduce(profileId, code, sectionId, now);
  }

  /** Moves the place on when the section at it has been passed. Passing any other section moves nothing. */
  passed(profileId: number, code: string, sectionId: string): void {
    if (this.here(profileId, code) === sectionId) this.store.setPlace(profileId, code, placeAfter(sectionId));
  }

  private section(code: string, sectionId: string): Section {
    const found = this.pack(code).sections.find((s) => s.id === sectionId);
    if (!found) throw new Error(`No section "${sectionId}"`);
    return found;
  }

  /**
   * Releases a section's items into the learner's reviews. An item waits until
   * every item it depends on has been released. Anything taught before the
   * learner's place counts as known, though it is not itself added.
   */
  introduce(profileId: number, code: string, sectionId: string, now: Date): number {
    const pack = this.pack(code);
    const behind = this.standing(profileId, code)?.behind ?? [];
    // Use in conversation is recorded under a skill of its own and does not mean that an item has been released.
    const released = this.store.itemStates(profileId, code).filter((s) => s.skill !== 'spontaneous');
    const known = new Set([...released.map((s) => s.item_id), ...pack.items.filter((i) => i.section !== sectionId && behind.includes(i.section)).map((i) => i.id)]);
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
    const pack = this.pack(code);
    const here = this.standing(profileId, code)?.level ?? 'A1';
    const own = this.store.personalItems(profileId, code).map(
      (row): Item => ({
        id: row.item_id,
        type: 'construction',
        level: locate(pack, row.section_id ?? '')?.level ?? here,
        rank: PERSONAL_RANK,
        section: row.section_id ?? '',
        cards: { production: { instruction: row.instruction, prompt: row.prompt, answers: [row.answer] } },
      }),
    );
    return [...pack.items, ...own];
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
   * items closest to being forgotten first. A review session takes as
   * many as fit in it, ordered by how frequent the item is and how close it is to being lost.
   */
  reviewSession(profileId: number, code: string, now: Date): ReviewSession {
    const profile = this.store.profile(profileId);
    const due = this.due(profileId, code, now);
    let chosen: Due[];
    let minutes: number;
    if (profile.studyMode === 'term') {
      const priority = (d: Due) => (1 - d.retrievability) / Math.log2(d.item.rank + 2);
      chosen = due.sort((a, b) => priority(b) - priority(a)).slice(0, Math.floor((profile.reviewMinutes * 60) / SECONDS_A_REVIEW));
      minutes = profile.reviewMinutes;
    } else {
      chosen = due.sort((a, b) => a.retrievability - b.retrievability || a.item.rank - b.item.rank);
      minutes = fullReviewMinutes(profile.dailyMinutes);
    }
    // Keep the two skills of one item apart, so the first does not give away the second.
    const first = chosen.filter((d, i) => chosen.findIndex((o) => o.item.id === d.item.id) === i);
    const second = chosen.filter((d) => !first.includes(d));
    const cards: ReviewCard[] = [...first, ...second].map((d) => {
      const card = d.item.cards[d.skill]!;
      const instruction = instructionIn(this.pack(code).phrases, card.instruction, d.item.level, profile.courseText);
      return { itemId: d.item.id, skill: d.skill, instruction, prompt: card.prompt, promptIsTarget: Boolean(card.promptIsTarget) };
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

  /**
   * Records how far the learner has read in a section. In the section at the
   * learner's place, the items are released once the vocabulary part is passed,
   * and finishing moves the place on. Any other section can be read freely.
   */
  saveProgress(profileId: number, code: string, sectionId: string, position: Position, finished: boolean, now: Date): void {
    const section = this.section(code, sectionId);
    // The first lesson a learner goes on in is the one they began at, and it keeps the welcome.
    const key = `welcome:${profileId}:${code}`;
    if (this.store.appState(key) === null && this.store.sectionProgress(profileId, code).length === 0) this.store.setAppState(key, sectionId);
    this.store.saveSectionProgress(profileId, code, sectionId, position, finished ? now.toISOString() : null);
    if (this.here(profileId, code) !== sectionId) return;
    if (finished || position.part > vocabularyPart(section)) this.introduce(profileId, code, sectionId, now);
    if (finished) this.passed(profileId, code, sectionId);
  }

  /**
   * The lesson that opens with the welcome: the one the learner began the course at. Until a lesson has been
   * opened it is the lesson at the learner's place. A learner who began before the welcome was kept has it in
   * the first lesson of the course.
   */
  private welcome(profileId: number, code: string, opened: boolean, next: string | null): string | null {
    const kept = this.store.appState(`welcome:${profileId}:${code}`);
    if (kept !== null) return kept;
    if (!opened) return next;
    return this.pack(code).sections[0]?.id ?? null;
  }

  /** What opening a language should lead to. */
  study(profileId: number, code: string, now: Date): StudyState {
    const rows = this.store.sectionProgress(profileId, code);
    const at = this.standing(profileId, code);
    const row = rows.find((r) => r.section_id === at?.next);
    const { studyMode, dailyMinutes, reviewMinutes } = this.store.profile(profileId);
    // Someone who has just spent twenty minutes on a test goes straight on to the course.
    const testedToday = this.store.placements(profileId, code).some((t) => t.finished_at && new Date(t.finished_at).toDateString() === now.toDateString());
    const due = testedToday ? 0 : this.due(profileId, code, now).length;
    const longest = studyMode === 'term' ? reviewMinutes : fullReviewMinutes(dailyMinutes);
    return {
      mode: studyMode,
      due,
      reviewMinutes: Math.min(longest, Math.ceil((due * SECONDS_A_REVIEW) / 60)),
      reviewed: this.store.itemStates(profileId, code).some((s) => s.skill !== 'spontaneous' && s.last_review !== null),
      placed: at !== null,
      level: at?.level ?? 'A1',
      next: at?.next ?? null,
      position: { part: row?.part ?? 0, page: row?.page ?? 0 },
      behind: at?.behind ?? [],
      complete: at?.complete ?? false,
      begun: rows.some((r) => r.completed_at),
      opened: rows.length > 0,
      welcome: this.welcome(profileId, code, rows.length > 0, at?.next ?? null),
    };
  }

  /**
   * The position of a language's progress bar, from 0 to 1. It is the learner's
   * place in the course, and moves on page by page through the section there.
   */
  progress(profileId: number, code: string): number {
    const at = this.standing(profileId, code);
    const row = this.store.sectionProgress(profileId, code).find((r) => r.section_id === at?.next);
    if (!at?.next || !row) return at?.bar ?? 0;
    const { parts } = this.section(code, at.next);
    const pages = (list: typeof parts) => list.reduce((sum, p) => sum + p.pages.length, 0);
    return at.bar + (at.share * (pages(parts.slice(0, row.part)) + row.page)) / pages(parts);
  }
}
