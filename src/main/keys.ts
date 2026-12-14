import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { SERVICES, type KeyEntry, type KeyStatus, type Service } from '../shared/types';

// Service keys stay on this machine, encrypted by the operating system's
// keychain. They are kept out of the database so they are never exported,
// backed up or committed.

export interface Cipher {
  available(): Promise<boolean>;
  encrypt(plain: string): Promise<Buffer>;
  decrypt(data: Buffer): Promise<string>;
}

type KeyFile = Record<string, Partial<Record<Service, string>>>;

export class KeyVault {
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
    return Object.fromEntries(SERVICES.map((s) => [s, Boolean(mine[s])])) as KeyStatus;
  }

  /** Saves the keys given. An empty string removes that key; a missing one is left alone. */
  async save(profileId: number, keys: KeyEntry): Promise<KeyStatus> {
    if (!(await this.cipher.available())) throw new Error('This computer cannot encrypt keys, so none were saved');
    const all = await this.read();
    const mine = { ...(all[String(profileId)] ?? {}) };
    for (const service of SERVICES) {
      const value = keys[service];
      if (value === undefined) continue;
      if (value.trim()) mine[service] = value.trim();
      else delete mine[service];
    }
    all[String(profileId)] = mine;
    writeFileSync(this.path, await this.cipher.encrypt(JSON.stringify(all)), { mode: 0o600 });
    return this.status(profileId);
  }
}
