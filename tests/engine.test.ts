import { describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPacks } from '../src/main/packs';
import { withOneGermanSection } from './fixture';
import { Store } from '../src/main/store';
import { Engine } from '../src/main/engine';
import { backupProfile, BACKUPS_KEPT, exportProfile, restoreProfile, TABLES } from '../src/main/export';
import { scores } from '../src/main/scores';
import { matches } from '../src/shared/answers';
import { describeProgress, LEVEL_TICKS, levelAt } from '../src/shared/levels';
import type { StudyMode } from '../src/shared/types';

const packs = withOneGermanSection(loadPacks(join(__dirname, '..', 'packs')));
const german = packs.find((p) => p.manifest.code === 'de')!;
const SECTION = german.sections[0]!.id;
const DAY = 24 * 60 * 60 * 1000;
const START = new Date('2027-06-01T12:00:00Z');
const day = (n: number) => new Date(START.getTime() + n * DAY);

function setUp(mode: StudyMode = 'break') {
  const store = new Store(':memory:');
  const engine = new Engine(store, () => packs);
  const profile = store.createProfile({ name: 'Learner', enrollments: [{ code: 'de', variant: 'de' }], studyMode: mode });
  engine.beginAtLevel(profile.id, 'de', 'A1');
  return { store, engine, id: profile.id };
}

/** The first accepted answer for a card, as a learner who knows it would type it. */
function rightAnswer(itemId: string, skill: 'recognition' | 'production'): string {
  return german.items.find((i) => i.id === itemId)!.cards[skill]!.answers[0]!;
}

/** Studies once a day for `days` days, answering everything due correctly at an ordinary pace. */
function study(engine: Engine, id: number, days: number, from = 0) {
  const perDay: number[] = [];
  for (let d = from; d < from + days; d += 1) {
    const { cards } = engine.reviewSession(id, 'de', day(d));
    for (const card of cards) engine.answer(id, 'de', card.itemId, card.skill, rightAnswer(card.itemId, card.skill), 6000, true, day(d));
    perDay.push(cards.length);
  }
  return perDay;
}

describe('releasing items', () => {
  it('releases a section’s items once the vocabulary part is passed, and not before', () => {
    const { store, engine, id } = setUp();
    engine.saveProgress(id, 'de', SECTION, { part: 2, page: 0 }, false, START);
    expect(store.itemStates(id, 'de')).toHaveLength(0);
    engine.saveProgress(id, 'de', SECTION, { part: 3, page: 0 }, false, START);
    const cards = german.items.reduce((n, item) => n + Object.keys(item.cards).length, 0);
    expect(store.itemStates(id, 'de')).toHaveLength(cards);
    // Saving again adds nothing and never moves the learner back.
    engine.saveProgress(id, 'de', SECTION, { part: 1, page: 0 }, false, START);
    expect(store.itemStates(id, 'de')).toHaveLength(cards);
    expect(engine.study(id, 'de', START).position).toEqual({ part: 3, page: 0 });
  });

  it('holds an item back until the items it depends on are released', () => {
    const { store, engine, id } = setUp();
    engine.introduce(id, 'de', SECTION, START);
    const released = new Set(store.itemStates(id, 'de').map((s) => s.item_id));
    for (const item of german.items) for (const needed of item.requires ?? []) expect(released.has(needed)).toBe(true);
  });

  it('moves to the next section when one is finished', () => {
    const { engine, id } = setUp();
    expect(engine.study(id, 'de', START)).toMatchObject({ next: SECTION, behind: [], begun: false, opened: false, welcome: SECTION });
    engine.saveProgress(id, 'de', SECTION, { part: 7, page: 2 }, true, START);
    expect(engine.study(id, 'de', START)).toMatchObject({ next: null, behind: [SECTION], level: 'A1', begun: true, opened: true, welcome: SECTION });
  });
});

describe('sixty days of reviews', () => {
  it('spaces reviews at the intervals the scheduler sets for a target retention of 90%', () => {
    const { store, engine, id } = setUp('break');
    engine.introduce(id, 'de', SECTION, START);
    const perDay = study(engine, id, 60);

    const log = store.reviewLog(id, 'de').filter((r) => r.item_id === 'de.noun.tisch' && r.skill === 'production');
    const intervals = log.map((r) => r.scheduled_days);
    const days = log.map((r) => Math.round((new Date(r.reviewed_at).getTime() - START.getTime()) / DAY));

    // With every answer right: reviewed on days 0, 3, and 17, and next due on day 74.
    expect(intervals).toEqual([3, 14, 57]);
    expect(days).toEqual([0, 3, 17]);
    // Each interval is the item's stability to within a day, as the memory model says it should be at 90%.
    for (const r of log) expect(Math.abs(r.scheduled_days - r.stability)).toBeLessThanOrEqual(1);

    const cards = store.itemStates(id, 'de').length;
    expect(perDay[0]).toBe(cards);
    expect(perDay.reduce((a, b) => a + b, 0)).toBe(cards * 3);
    // Most days nothing is due.
    expect(perDay.filter((n) => n === 0).length).toBeGreaterThan(50);

    console.log('\nSixty days, every answer right, target retention 90% (der Tisch, production):');
    console.table(log.map((r, i) => ({ review: i + 1, day: days[i], 'next interval (days)': r.scheduled_days, 'stability (days)': Number(r.stability.toFixed(1)) })));
  });

  it('lengthens the intervals in term, when the target retention is 80%', () => {
    const { store, engine, id } = setUp('term');
    engine.introduce(id, 'de', SECTION, START);
    study(engine, id, 60);
    const intervals = store
      .reviewLog(id, 'de')
      .filter((r) => r.item_id === 'de.noun.tisch' && r.skill === 'production')
      .map((r) => r.scheduled_days);
    expect(intervals).toEqual([8, 75]);
    console.log('\nThe same item in term, target retention 80%: intervals of', intervals.join(' and '), 'days.');
  });

  it('brings a forgotten item back within two days and counts the lapse', () => {
    const { store, engine, id } = setUp();
    engine.introduce(id, 'de', SECTION, START);
    study(engine, id, 4);
    const before = store.itemStates(id, 'de').find((s) => s.item_id === 'de.noun.tisch' && s.skill === 'production')!;
    const result = engine.answer(id, 'de', 'de.noun.tisch', 'production', 'die Tisch', 6000, true, day(17));
    expect(result).toEqual({ correct: false, expected: 'der Tisch, die Tische' });
    const after = store.itemStates(id, 'de').find((s) => s.item_id === 'de.noun.tisch' && s.skill === 'production')!;
    expect(after.lapses).toBe(1);
    expect(after.stability).toBeLessThan(before.stability);
    // A lapse after a 14-day interval brings the item back within two days.
    expect(after.scheduled_days).toBeLessThanOrEqual(2);
    const back = (d: number) => engine.reviewSession(id, 'de', day(d)).cards.some((c) => c.itemId === 'de.noun.tisch' && c.skill === 'production');
    expect(back(17 + after.scheduled_days)).toBe(true);
  });

  it('checks an answer without rescheduling when asked not to record it', () => {
    const { store, engine, id } = setUp();
    engine.introduce(id, 'de', SECTION, START);
    expect(engine.answer(id, 'de', 'de.noun.buch', 'recognition', 'Book', 3000, false, START).correct).toBe(true);
    expect(store.reviewLog(id, 'de')).toHaveLength(0);
  });

  it('rates a slow right answer as hard, which shortens the next interval', () => {
    const { store, engine, id } = setUp();
    engine.introduce(id, 'de', SECTION, START);
    engine.answer(id, 'de', 'de.noun.buch', 'production', 'das Buch, die Bücher', 6000, true, START);
    engine.answer(id, 'de', 'de.noun.bett', 'production', 'das Bett, die Betten', 30000, true, START);
    const log = store.reviewLog(id, 'de');
    expect(log.map((r) => r.rating)).toEqual([3, 2]);
    expect(log[1]!.scheduled_days).toBeLessThan(log[0]!.scheduled_days);
  });
});

describe('sessions', () => {
  it('gives a review session its own length and orders it by frequency and risk', () => {
    const { store, engine, id } = setUp('term');
    engine.introduce(id, 'de', SECTION, START);
    const session = engine.reviewSession(id, 'de', START);
    expect(session.minutes).toBe(10);
    // A shorter one holds fewer.
    store.updatePreferences(id, { reviewMinutes: 5 });
    expect(engine.study(id, 'de', START).reviewMinutes).toBeLessThanOrEqual(5);
    expect(() => store.updatePreferences(id, { reviewMinutes: 45 })).toThrow('review session');
    expect(() => store.updatePreferences(id, { dailyMinutes: 10 })).toThrow('full session');
    // Nothing has been reviewed, so every item is equally at risk and the most frequent comes first.
    const ranks = session.cards.map((c) => german.items.find((i) => i.id === c.itemId)!.rank);
    const firstPass = ranks.slice(0, german.items.length);
    expect(firstPass).toEqual([...firstPass].sort((a, b) => a - b));
  });

  it('gives a full session a quarter of the daily minutes for reviews', () => {
    const { store, engine, id } = setUp();
    store.updatePreferences(id, { dailyMinutes: 60 });
    expect(engine.reviewSession(id, 'de', START).minutes).toBe(15);
  });

  it('never shows both skills of one item back to back', () => {
    const { engine, id } = setUp();
    engine.introduce(id, 'de', SECTION, START);
    const { cards } = engine.reviewSession(id, 'de', START);
    for (let i = 1; i < cards.length; i += 1) expect(cards[i]!.itemId).not.toBe(cards[i - 1]!.itemId);
  });
});

describe('progress', () => {
  it('gives each level an equal part of the bar, and names the one the learner is in', () => {
    expect(LEVEL_TICKS).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect([0, 0.01, 0.2, 0.59, 0.6, 1].map(levelAt)).toEqual([null, 'A1', 'A2', 'B1', 'B2', 'C1']);
    expect(describeProgress(0)).toBe('Not yet started');
    expect(describeProgress(1)).toBe('Level C1, completed');
  });
});

/** German with a second section written in the same unit, and one in a unit of B1. */
function longerCourse() {
  const pack = structuredClone(german);
  const add = (id: string) => {
    pack.sections.push({ ...structuredClone(german.sections[0]!), id, title: id });
    return { title: id, file: `sections/${id}.json` };
  };
  pack.manifest.course[0]!.units[1]!.sections[1] = add('second');
  pack.manifest.course.push({ level: 'B1', units: [{ title: 'Later', sections: [add('third')] }] });
  pack.items.push({ ...structuredClone(german.items[0]!), id: 'de.third', section: 'third', requires: [german.items[0]!.id] });
  return pack;
}

describe('the learner’s place', () => {
  const pack = longerCourse();
  const open = () => {
    const store = new Store(':memory:');
    const engine = new Engine(store, () => [pack]);
    const { id } = store.createProfile({ name: 'Learner', enrollments: [{ code: 'de', variant: 'de' }] });
    return { store, engine, id, at: () => engine.study(id, 'de', START) };
  };
  const end = { part: 7, page: 2 };

  it('is not set until the learner has chosen a way in', () => {
    const s = open();
    expect(s.at()).toMatchObject({ placed: false, next: null, behind: [] });
    expect(s.engine.progress(s.id, 'de')).toBe(0);
    s.engine.beginAtLevel(s.id, 'de', 'A1');
    expect(s.at()).toMatchObject({ placed: true, next: SECTION, behind: [] });
  });

  it('puts everything before it behind the learner, and fills the bar up to it', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'B1');
    expect(s.at()).toMatchObject({ level: 'B1', next: 'third', behind: [SECTION, 'second'] });
    expect(s.engine.progress(s.id, 'de')).toBeCloseTo(0.4);
    // The fourth of the sixteen sections of A1. A review test is not counted.
    s.engine.beginAtSection(s.id, 'de', SECTION, START);
    expect(s.at()).toMatchObject({ level: 'A1', next: SECTION, behind: [] });
    expect(s.engine.progress(s.id, 'de')).toBeCloseTo((3 / 16) * 0.2);
  });

  it('fills the bar page by page through the section at the place', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'B1');
    const seen = [0, 2, 4, 7].map((part) => {
      s.engine.saveProgress(s.id, 'de', 'third', { part, page: 0 }, false, START);
      return s.engine.progress(s.id, 'de');
    });
    expect(seen[0]).toBeCloseTo(0.4);
    expect(seen).toEqual([...new Set(seen)].sort((a, b) => a - b));
    // Reading a section elsewhere in the course does not move it.
    s.engine.saveProgress(s.id, 'de', SECTION, { part: 5, page: 0 }, false, START);
    expect(s.engine.progress(s.id, 'de')).toBe(seen[3]);
  });

  it('never passes over a level that is still to be written', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'A2');
    expect(s.at()).toMatchObject({ level: 'A2', next: null, behind: [SECTION, 'second'], complete: false });
  });

  it('moves on when the section at it is finished, and when no other is', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'A1');
    s.engine.saveProgress(s.id, 'de', 'third', end, true, START);
    expect(s.at().next).toBe(SECTION);
    expect(s.store.itemStates(s.id, 'de')).toEqual([]);
    s.engine.saveProgress(s.id, 'de', SECTION, end, true, START);
    expect(s.at()).toMatchObject({ next: 'second', behind: [SECTION] });
  });

  it('moves back and forth with nothing lost', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'A1');
    s.engine.saveProgress(s.id, 'de', SECTION, end, true, START);
    s.store.saveTestScore(s.id, 'de', SECTION, 0.9);
    s.store.addAttempt(s.id, 'de', SECTION, { place: 'test.0.0.0', prompt: 'x', answer: 'y', attempted_at: START.toISOString() });
    const items = s.store.itemStates(s.id, 'de');
    expect(items.length).toBeGreaterThan(0);
    for (const target of ['third', SECTION, 'second', SECTION]) s.engine.beginAtSection(s.id, 'de', target, START);
    expect(s.store.itemStates(s.id, 'de')).toEqual(items);
    expect(s.store.attempts(s.id, 'de', SECTION)).toHaveLength(1);
    expect(s.store.sectionProgress(s.id, 'de')).toMatchObject([{ section_id: SECTION, test_score: 0.9, completed_at: START.toISOString() }]);
    // A section taken up again begins at its first page.
    expect(s.at()).toMatchObject({ next: SECTION, position: { part: 0, page: 0 }, behind: [] });
  });

  it('counts what was skipped as known, without adding it to the reviews', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'B1');
    s.engine.saveProgress(s.id, 'de', 'third', { part: 3, page: 0 }, false, START);
    expect(new Set(s.store.itemStates(s.id, 'de').map((i) => i.item_id))).toEqual(new Set(['de.third']));
  });

  it('releases the items of a section already read when the learner decides to begin there', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'B1');
    s.engine.saveProgress(s.id, 'de', SECTION, { part: 4, page: 0 }, false, START);
    expect(s.store.itemStates(s.id, 'de')).toEqual([]);
    s.engine.beginAtSection(s.id, 'de', SECTION, START);
    expect(s.store.itemStates(s.id, 'de').length).toBeGreaterThan(0);
  });

  it('is kept when the languages are put in another order, and forgotten when the language is removed', () => {
    const s = open();
    s.engine.beginAtLevel(s.id, 'de', 'B1');
    s.store.setEnrollments(s.id, [{ code: 'es', variant: null }, { code: 'de', variant: 'at' }]);
    expect(s.at().level).toBe('B1');
    s.store.setEnrollments(s.id, []);
    s.store.setEnrollments(s.id, [{ code: 'de', variant: 'de' }]);
    expect(s.at().placed).toBe(false);
  });
});

describe('checking answers', () => {
  it('requires the language exactly, capitals and umlauts included', () => {
    expect(matches('der Tisch, die Tische', ['der Tisch, die Tische'], true)).toBe(true);
    expect(matches('  der Tisch  die Tische. ', ['der Tisch, die Tische'], true)).toBe(true);
    expect(matches('der tisch, die tische', ['der Tisch, die Tische'], true)).toBe(false);
    // A colon and a dash cannot be heard in a dictation.
    expect(matches('Przypis to prosta rzecz, mówi czytelnikowi skąd to wiadomo', ['Przypis to prosta rzecz: mówi czytelnikowi, skąd to wiadomo.'], true)).toBe(true);
    expect(matches('To on, mój brat', ['To on — mój brat.'], true)).toBe(true);
    // Three periods and the single sign for them are the same pause.
    expect(matches('Strzelił i trafił... blisko', ['Strzelił i trafił… blisko.'], true)).toBe(true);
    // The joined letter of French, typed as two.
    expect(matches('Ma soeur a deux oeufs', ['Ma sœur a deux œufs.'], true)).toBe(true);
    // The spelling of 1990 drops the circumflex on i and u, except where it tells two words apart.
    expect(matches('Elle connait la chanson', ['Elle connaît la chanson.'], true)).toBe(true);
    expect(matches('Le diner coute cher en aout', ['Le dîner coûte cher en août.'], true)).toBe(true);
    expect(matches('Je suis sur', ['Je suis sûr.'], true)).toBe(false);
    // The word for a key has two spellings.
    expect(matches('Nous n’avons qu’une clef', ['Nous n’avons qu’une clé.'], true)).toBe(true);
    expect(matches('les clefs', ['les clés'], true)).toBe(true);
    expect(matches('Il a du partir', ['Il a dû partir.'], true)).toBe(false);
    expect(matches('Elle connait', ['Elle connaît'], true) && matches('la foret', ['la forêt'], true)).toBe(false);
    // Arabic marks, and vowel marks that a learner adds.
    expect(matches('أين المحطة', ['أين المحطة؟'], true)).toBe(true);
    expect(matches('كَتَبَ الولدُ رسالةً', ['كتب الولد رسالة'], true)).toBe(true);
    // Chinese marks, and spaces typed between characters.
    expect(matches('你好 我是学生', ['你好，我是学生。'], true)).toBe(true);
    expect(matches('我是老师', ['我是学生。'], true)).toBe(false);
    // Quotation marks of any kind are not part of an answer.
    expect(matches('"Mój mundur jest nowy."', ['„Mój mundur jest nowy”.'], true)).toBe(true);
    expect(matches('Mój mundur jest nowy', ['„Mój mundur jest nowy”.'], true)).toBe(true);
    expect(matches('das Buch, die Bucher', ['das Buch, die Bücher'], true)).toBe(false);
    expect(matches('die Tisch, die Tische', ['der Tisch, die Tische'], true)).toBe(false);
  });

  it('accepts English without regard to capitals or a leading article', () => {
    expect(matches('The Table', ['table'], false)).toBe(true);
    expect(matches('wardrobe', ['cupboard', 'wardrobe'], false)).toBe(true);
    expect(matches('chair', ['table'], false)).toBe(false);
    expect(matches('   ', ['table'], false)).toBe(false);
  });
});

describe('export, restore, and backup', () => {
  it('restores an export into a fresh install with nothing lost', () => {
    const { store, engine, id } = setUp();
    store.updatePreferences(id, { passMark: 90, strictness: 'strict', dailyMinutes: 45 });
    store.setParameter(id, 'responseBaselineMs', 7000);
    engine.saveProgress(id, 'de', SECTION, { part: 4, page: 0 }, false, START);
    study(engine, id, 30);
    engine.answer(id, 'de', 'de.noun.uhr', 'production', 'der Uhr', 5000, true, day(30));

    const folder = join(mkdtempSync(join(tmpdir(), 'jeronimo-export-')), 'export');
    exportProfile(store, id, folder, day(30));

    const fresh = new Store(':memory:');
    const restored = restoreProfile(fresh, folder);
    const original = store.profile(id);

    expect({ ...restored, id: 0 }).toEqual({ ...original, id: 0 });
    expect(fresh.current()).toBe(restored.id);
    expect(fresh.itemStates(restored.id, 'de')).toEqual(store.itemStates(id, 'de'));
    expect(fresh.reviewLog(restored.id, 'de')).toEqual(store.reviewLog(id, 'de'));
    expect(fresh.sectionProgress(restored.id, 'de')).toEqual(store.sectionProgress(id, 'de'));
    expect(fresh.parameter(restored.id, 'responseBaselineMs', 0)).toBe(7000);

    // Study carries on from the restored copy exactly as it would have from the original.
    const next = new Engine(fresh, () => packs);
    expect(next.reviewSession(restored.id, 'de', day(31))).toEqual(engine.reviewSession(id, 'de', day(31)));
    expect(next.study(restored.id, 'de', day(31))).toEqual(engine.study(id, 'de', day(31)));
  });

  it('removes a profile with all of its work, and leaves the others', () => {
    const { store, engine, id } = setUp();
    const other = store.createProfile({ name: 'Someone else', enrollments: [{ code: 'de', variant: null }] });
    engine.introduce(other.id, 'de', SECTION, START);
    engine.introduce(id, 'de', SECTION, START);
    store.deleteProfile(other.id);
    expect(store.profiles().map((p) => p.name)).toEqual(['Learner']);
    expect(store.itemStates(other.id, 'de')).toEqual([]);
    expect(store.itemStates(id, 'de').length).toBeGreaterThan(0);
    // The removed profile was the one open, so none is open now.
    expect(store.current()).toBeNull();
  });

  it('exports only the learner asked for', () => {
    const { store, engine, id } = setUp();
    const other = store.createProfile({ name: 'Someone else', enrollments: [{ code: 'de', variant: null }] });
    engine.introduce(other.id, 'de', SECTION, START);
    const folder = join(mkdtempSync(join(tmpdir(), 'jeronimo-export-')), 'export');
    exportProfile(store, id, folder, START);
    expect(readFileSync(join(folder, 'profile.json'), 'utf8')).not.toContain('Someone else');
    expect(JSON.parse(readFileSync(join(folder, 'item_state.json'), 'utf8'))).toEqual([]);
  });

  it('describes every table and field it writes', () => {
    const { store } = setUp();
    const tables = (store.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[])
      .map((t) => t.name)
      .filter((name) => name !== 'app_state');
    expect(tables.sort()).toEqual(Object.keys(TABLES).sort());
    for (const table of tables) {
      const columns = (store.raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
      expect(Object.keys(TABLES[table]!.fields).sort(), table).toEqual(columns.sort());
    }
  });

  it('refuses a folder that is not an export, and leaves the database untouched', () => {
    const fresh = new Store(':memory:');
    expect(() => restoreProfile(fresh, mkdtempSync(join(tmpdir(), 'jeronimo-empty-')))).toThrow();
    expect(fresh.profiles()).toEqual([]);
  });

  it('writes a dated backup after a session and keeps only the newest ten', () => {
    const { store, engine, id } = setUp();
    expect(backupProfile(store, id, START)).toBeNull();

    const folder = mkdtempSync(join(tmpdir(), 'jeronimo-backup-'));
    store.updatePreferences(id, { backupFolder: folder });
    engine.introduce(id, 'de', SECTION, START);
    let last = '';
    for (let d = 0; d < BACKUPS_KEPT + 3; d += 1) last = backupProfile(store, id, day(d))!;

    const home = join(folder, 'Jeronimo backups', `Learner-${id}`);
    const kept = readdirSync(home);
    expect(kept).toHaveLength(BACKUPS_KEPT);
    expect(kept.some((name) => name.startsWith('.'))).toBe(false);
    expect(existsSync(join(last, 'review_log.json'))).toBe(true);

    // A backup restores like any export.
    const fresh = new Store(':memory:');
    expect(fresh.itemStates(restoreProfile(fresh, last).id, 'de')).toEqual(store.itemStates(id, 'de'));
  });

  it('forgets a language’s study data when the language is removed', () => {
    const { store, engine, id } = setUp();
    engine.saveProgress(id, 'de', SECTION, { part: 4, page: 0 }, false, START);
    study(engine, id, 2);
    store.setEnrollments(id, []);
    expect(store.itemStates(id, 'de')).toEqual([]);
    expect(store.reviewLog(id, 'de')).toEqual([]);
    expect(store.sectionProgress(id, 'de')).toEqual([]);
  });
});

describe('scores', () => {
  it('scores units and pronunciation, and the whole course once three sections have been tested', () => {
    const { store, engine, id } = setUp();
    expect(scores(store, packs, id)).toEqual([]);
    engine.saveProgress(id, 'de', SECTION, { part: 7, page: 2 }, false, START);
    store.saveTestScore(id, 'de', SECTION, 0.8);
    for (const [n, marks] of [[0, [70, 80]], [5, [90]]] as [number, number[]][]) {
      const c = store.addConversation(id, 'de', { section_id: SECTION, scenario: '', persona: 'Anna', started_at: day(n).toISOString() });
      marks.forEach((score, i) => {
        store.addTurn(id, c, { speaker: 'learner', text: 'Ja.', recording: null });
        store.savePronunciation(c, i, JSON.stringify({ score, weak: [] }));
      });
    }
    const [german1] = scores(store, packs, id);
    expect(german1).toMatchObject({ code: 'de', course: null, units: [{ level: 'A1', number: 2, title: 'Nouns and Verbs', score: 0.8 }] });
    expect(german1!.pronunciation.map((p) => p.score)).toEqual([75, 90]);

    // The same course with two more sections written and tested.
    const longer = structuredClone(german);
    const refs = longer.manifest.course[0]!.units[1]!.sections;
    for (const n of [1, 2]) {
      refs[n]!.file = `sections/extra-${n}.json`;
      longer.sections.push({ ...structuredClone(german.sections[0]!), id: `extra-${n}` });
      store.saveSectionProgress(id, 'de', `extra-${n}`, { part: 7, page: 2 }, null);
      store.saveTestScore(id, 'de', `extra-${n}`, 0.8 + n / 10);
    }
    expect(scores(store, [longer], id)[0]!.course).toBeCloseTo(0.9);
  });
});
