import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { SERVICES, type KeyChoice, type KeyEntry, type KeyStatus, type Service } from '../shared/types';

// Service keys stay on this machine, encrypted by the operating system's
// keychain. They are kept out of the database so they are never exported,
// backed up or committed.

export interface Cipher {
  available(): Promise<boolean>;
  encrypt(plain: string): Promise<Buffer>;
  decrypt(data: Buffer): Promise<string>;
}

// A key saved before providers could be chosen is a bare string, and belongs to the provider used then.
type KeyFile = Record<string, Partial<Record<Service, KeyChoice | string>>>;

const OLD_PROVIDERS: Record<Service, string> = {
  languageModel: 'anthropic',
  textToSpeech: 'elevenlabs',
  speechToText: 'elevenlabs',
  pronunciation: 'azure',
};

/** A key as it was pasted, without stray spaces, and with its region written the way Azure writes it. */
export function tidyKey({ provider, key, region }: KeyChoice): KeyChoice {
  const place = region?.toLowerCase().replace(/\s+/g, '');
  return { provider, key: key.trim(), ...(place ? { region: place } : {}) };
}

export class KeyVault {
  /** Saves wait for one another, so that two keys entered together are both kept. */
  private saving: Promise<unknown> = Promise.resolve();

  constructor(
    private path: string,
    private cipher: Cipher,
  ) {}

  private async read(): Promise<KeyFile> {
    if (!existsSync(this.path)) return {};
    try {
      return JSON.parse(await this.cipher.decrypt(readFileSync(this.path))) as KeyFile;
    } catch {
      return {};
    }
  }

  async status(profileId: number): Promise<KeyStatus> {
    const mine = (await this.read())[String(profileId)] ?? {};
    return Object.fromEntries(
      SERVICES.map((s) => {
        const stored = mine[s];
        if (!stored) return [s, null];
        return [s, typeof stored === 'string' ? OLD_PROVIDERS[s] : stored.provider];
      }),
    ) as KeyStatus;
  }

  /** The provider and key stored for a service. This never leaves the main process. */
  async key(profileId: number, service: Service): Promise<KeyChoice | null> {
    const stored = (await this.read())[String(profileId)]?.[service];
    if (!stored) return null;
    return typeof stored === 'string' ? { provider: OLD_PROVIDERS[service], key: stored } : stored;
  }

  /** Saves the keys given. An empty string removes that key; a missing one is left alone. */
  save(profileId: number, keys: KeyEntry): Promise<KeyStatus> {
    const saved = this.saving.then(() => this.write(profileId, keys));
    this.saving = saved.catch(() => {});
    return saved;
  }

  /** Forgets every key of a profile that has been removed. */
  forget(profileId: number): Promise<void> {
    const done = this.saving.then(async () => {
      const all = await this.read();
      if (!(String(profileId) in all)) return;
      delete all[String(profileId)];
      writeFileSync(this.path, await this.cipher.encrypt(JSON.stringify(all)), { mode: 0o600 });
    });
    this.saving = done.catch(() => {});
    return done;
  }

  private async write(profileId: number, keys: KeyEntry): Promise<KeyStatus> {
    if (!(await this.cipher.available())) throw new Error('This computer cannot encrypt keys, so none were saved');
    const all = await this.read();
    const mine = { ...(all[String(profileId)] ?? {}) };
    for (const service of SERVICES) {
      const value = keys[service];
      if (value === undefined) continue;
      if (value.key.trim()) mine[service] = tidyKey(value);
      else delete mine[service];
    }
    all[String(profileId)] = mine;
    writeFileSync(this.path, await this.cipher.encrypt(JSON.stringify(all)), { mode: 0o600 });
    return this.status(profileId);
  }
}
