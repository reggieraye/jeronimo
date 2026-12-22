import { describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/main/store';
import { KeyVault, type Cipher } from '../src/main/keys';

describe('profile store', () => {
  const es = { code: 'es', variant: 'mx' };
  const de = { code: 'de', variant: 'de' };
  const ru = { code: 'ru', variant: null };

  it('keeps profiles separate and remembers the current one', () => {
    const store = new Store(':memory:');
    expect(store.profiles()).toEqual([]);
    expect(store.current()).toBeNull();

    const first = store.createProfile({ name: ' First ', enrollments: [es, de] });
    const second = store.createProfile({ name: 'Second', enrollments: [de], dailyMinutes: 30, monthlyLimit: 10 });
    expect(first.name).toBe('First');
    expect(first).toMatchObject({ dailyMinutes: 60, monthlyLimit: 25, passMark: 85, strictness: 'standard', backupFolder: null });
    expect(second.enrollments).toEqual([de]);
    expect(store.current()).toBe(second.id);

    store.setCurrent(first.id);
    expect(store.current()).toBe(first.id);
    store.close();
  });

  it('keeps languages in the order the learner added them', () => {
    const store = new Store(':memory:');
    const profile = store.createProfile({ name: 'Order', enrollments: [es, de, ru] });
    expect(profile.enrollments).toEqual([es, de, ru]);

    const changed = store.setEnrollments(profile.id, [ru, { code: 'es', variant: 'ar' }]);
    expect(changed.enrollments).toEqual([ru, { code: 'es', variant: 'ar' }]);
    store.close();
  });

  it('says which languages hold progress, and removing one deletes it', () => {
    const store = new Store(':memory:');
    const profile = store.createProfile({ name: 'Work', enrollments: [es, de] });
    expect(store.languagesWithWork(profile.id)).toEqual([]);

    store.saveSectionProgress(profile.id, 'de', 'a-section', { part: 1, page: 0 }, null);
    expect(store.languagesWithWork(profile.id)).toEqual(['de']);

    store.setEnrollments(profile.id, [es]);
    expect(store.languagesWithWork(profile.id)).toEqual([]);
    expect(store.sectionProgress(profile.id, 'de')).toEqual([]);
    store.close();
  });

  it('saves preferences and refuses values out of range', () => {
    const store = new Store(':memory:');
    const profile = store.createProfile({ name: 'Prefs', enrollments: [es] });
    const updated = store.updatePreferences(profile.id, { passMark: 90, strictness: 'strict', backupFolder: '/tmp/backups' });
    expect(updated).toMatchObject({ passMark: 90, strictness: 'strict', backupFolder: '/tmp/backups', dailyMinutes: 60 });
    expect(() => store.updatePreferences(profile.id, { passMark: 20 })).toThrow();
    expect(() => store.updatePreferences(profile.id, { dailyMinutes: 0 })).toThrow();
    expect(() => store.updatePreferences(profile.id, { monthlyLimit: -1 })).toThrow();
    expect(store.profile(profile.id).passMark).toBe(90);
    store.close();
  });

  it('refuses a profile with no name', () => {
    const store = new Store(':memory:');
    expect(() => store.createProfile({ name: '  ', enrollments: [] })).toThrow();
    store.close();
  });

  it('reopens an existing file without losing anything', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'test.sqlite');
    const a = new Store(path);
    a.createProfile({ name: 'Kept', enrollments: [de] });
    a.close();
    const b = new Store(path);
    expect(b.profiles().map((p) => p.name)).toEqual(['Kept']);
    b.close();
  });

  it('upgrades a database made by the first version', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'old.sqlite');
    const old = new DatabaseSync(path);
    old.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, name TEXT NOT NULL, explanation_language TEXT NOT NULL DEFAULT 'en',
        daily_minutes INTEGER NOT NULL, monthly_limit REAL NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE enrollment (profile_id INTEGER NOT NULL REFERENCES profile(id) ON DELETE CASCADE, language TEXT NOT NULL,
        added_at TEXT NOT NULL, PRIMARY KEY (profile_id, language));
      CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      INSERT INTO profile VALUES (1, 'Early', 'en', 45, 20, '2026-12-14');
      INSERT INTO enrollment VALUES (1, 'ru', '2026-12-14'), (1, 'de', '2026-12-14'), (1, 'es', '2026-12-14');
      INSERT INTO app_state VALUES ('current_profile', '1');
      PRAGMA user_version = 1;
    `);
    old.close();

    const store = new Store(path);
    const profile = store.profile(1);
    expect(profile).toMatchObject({ name: 'Early', dailyMinutes: 45, monthlyLimit: 20, passMark: 85, strictness: 'standard' });
    expect(profile.enrollments.map((e) => e.code)).toEqual(['de', 'es', 'ru']);
    expect(store.current()).toBe(1);
    store.close();
  });
});

describe('key vault', () => {
  // A stand-in for the operating system keychain, so the test needs no Electron.
  const cipher: Cipher = {
    available: async () => true,
    encrypt: async (plain) => Buffer.from(plain, 'utf8').reverse(),
    decrypt: async (data) => Buffer.from(data).reverse().toString('utf8'),
  };

  it('stores keys per profile and reports only the provider of each', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin');
    const vault = new KeyVault(path, cipher);
    expect((await vault.status(1)).languageModel).toBeNull();

    const status = await vault.save(1, {
      languageModel: { provider: 'google', key: ' secret ' },
      textToSpeech: { provider: 'elevenlabs', key: '' },
    });
    expect(status).toEqual({ languageModel: 'google', textToSpeech: null, speechToText: null, pronunciation: null });
    expect((await vault.status(2)).languageModel).toBeNull();
    expect(JSON.stringify(status)).not.toContain('secret');

    expect((await new KeyVault(path, cipher).status(1)).languageModel).toBe('google');
    expect((await vault.save(1, { languageModel: { provider: 'google', key: '' } })).languageModel).toBeNull();
  });

  it('gives the main process the key with its region', async () => {
    const vault = new KeyVault(join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin'), cipher);
    await vault.save(1, { pronunciation: { provider: 'azure', key: ' k ', region: ' East US ' } });
    expect(await vault.key(1, 'pronunciation')).toEqual({ provider: 'azure', key: 'k', region: 'eastus' });
    expect(await vault.key(1, 'languageModel')).toBeNull();
  });

  it('keeps both of two keys saved at the same moment', async () => {
    const vault = new KeyVault(join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin'), cipher);
    await Promise.all([
      vault.save(1, { languageModel: { provider: 'anthropic', key: 'a' } }),
      vault.save(1, { pronunciation: { provider: 'lingolix', key: 'b' } }),
    ]);
    expect(await vault.status(1)).toMatchObject({ languageModel: 'anthropic', pronunciation: 'lingolix' });
  });

  it('saves nothing when the computer cannot encrypt', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin');
    const vault = new KeyVault(path, { ...cipher, available: async () => false });
    await expect(vault.save(1, { languageModel: { provider: 'anthropic', key: 'x' } })).rejects.toThrow();
  });
});
