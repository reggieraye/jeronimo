import { describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/main/store';
import { KeyVault, type Cipher } from '../src/main/keys';

describe('profile store', () => {
  it('keeps profiles separate and remembers the current one', () => {
    const store = new Store(':memory:');
    expect(store.profiles()).toEqual([]);
    expect(store.current()).toBeNull();

    const first = store.createProfile({ name: ' First ', languages: ['de', 'es'], dailyMinutes: 60, monthlyLimit: 25 });
    const second = store.createProfile({ name: 'Second', languages: ['es'], dailyMinutes: 30, monthlyLimit: 10 });
    expect(first.name).toBe('First');
    expect(first.languages).toEqual(['de', 'es']);
    expect(second.languages).toEqual(['es']);
    expect(store.current()).toBe(second.id);

    store.setCurrent(first.id);
    expect(store.current()).toBe(first.id);

    expect(store.setLanguages(first.id, ['es', 'ru']).languages.sort()).toEqual(['es', 'ru']);
    expect(store.profile(second.id).languages).toEqual(['es']);
    store.close();
  });

  it('refuses a profile with no name', () => {
    const store = new Store(':memory:');
    expect(() => store.createProfile({ name: '  ', languages: [], dailyMinutes: 60, monthlyLimit: 25 })).toThrow();
    store.close();
  });

  it('reopens an existing file without losing anything', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'test.sqlite');
    const a = new Store(path);
    a.createProfile({ name: 'Kept', languages: ['de'], dailyMinutes: 60, monthlyLimit: 25 });
    a.close();
    const b = new Store(path);
    expect(b.profiles().map((p) => p.name)).toEqual(['Kept']);
    b.close();
  });
});

describe('key vault', () => {
  // A stand-in for the operating system keychain, so the test needs no Electron.
  const cipher: Cipher = {
    available: async () => true,
    encrypt: async (plain) => Buffer.from(plain, 'utf8').reverse(),
    decrypt: async (data) => Buffer.from(data).reverse().toString('utf8'),
  };

  it('stores keys per profile and reports only whether each exists', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin');
    const vault = new KeyVault(path, cipher);
    expect((await vault.status(1)).languageModel).toBe(false);

    const status = await vault.save(1, { languageModel: ' secret ', textToSpeech: '' });
    expect(status).toEqual({ languageModel: true, textToSpeech: false, speechToText: false, pronunciation: false });
    expect((await vault.status(2)).languageModel).toBe(false);
    expect(JSON.stringify(status)).not.toContain('secret');

    expect((await new KeyVault(path, cipher).status(1)).languageModel).toBe(true);
    expect((await vault.save(1, { languageModel: '' })).languageModel).toBe(false);
  });

  it('saves nothing when the computer cannot encrypt', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'jeronimo-')), 'keys.bin');
    const vault = new KeyVault(path, { ...cipher, available: async () => false });
    await expect(vault.save(1, { languageModel: 'x' })).rejects.toThrow();
  });
});
