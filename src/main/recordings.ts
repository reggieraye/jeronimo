import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// What was said in conversation, as files beside the database. The database
// holds their names. They are the learner's own and leave this computer only in
// an export or a backup.

/** A name this file gives out. Nothing else is ever opened. */
export const RECORDING = /^[0-9a-f-]{36}\.(wav|mp3)$/;

export class Recordings {
  constructor(readonly folder: string) {}

  keep(audio: Buffer, kind: 'wav' | 'mp3'): string {
    mkdirSync(this.folder, { recursive: true });
    const name = `${randomUUID()}.${kind}`;
    writeFileSync(join(this.folder, name), audio);
    return name;
  }

  file(name: string): Buffer | null {
    if (!RECORDING.test(name)) return null;
    const path = join(this.folder, name);
    return existsSync(path) ? readFileSync(path) : null;
  }

  /** Deletes recordings that no conversation refers to any longer, as when a language has been removed. */
  sweep(wanted: string[]): void {
    if (!existsSync(this.folder)) return;
    const keep = new Set(wanted);
    for (const name of readdirSync(this.folder)) if (RECORDING.test(name) && !keep.has(name)) rmSync(join(this.folder, name));
  }
}
