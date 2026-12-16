// The listening services take wav at 16 kHz, 16-bit, and mono.

const BYTES_PER_SECOND = 32_000;
const HEADER = 44;

/** Wraps raw 16 kHz, 16-bit, mono samples in a wav header. */
export function toWav(samples: Buffer): Buffer {
  const header = Buffer.alloc(HEADER);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16_000, 24);
  header.writeUInt32LE(BYTES_PER_SECOND, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}

export function wavSeconds(wav: Buffer): number {
  return Math.max(0, wav.length - HEADER) / BYTES_PER_SECOND;
}
