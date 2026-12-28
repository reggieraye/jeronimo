// Makes the copy of the packs that goes into the app, in dist-packs/.
// The pictures in the repository are JPEG, and they are the masters. The app carries each as AVIF, with small copies
// for the pages that show many pictures at once. Everything else is copied as it is.
// It uses sips, so it runs on a Mac. A picture is made again only when its master is newer, or when this file has changed.
// After a change here, open the packaged app and run tools/drive/pictures.js, which counts the pictures that do not load.
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

/** The quality of the AVIF copies, from 0 to 100. Reggie judged 60 close to the JPEG and asked for a margin above it. */
const QUALITY = 75;
/** One small copy serves every page that shows many pictures. It is the width of a picture on the Course Art page, and `src/main/packs.ts` names the same number. */
const SMALL_WIDTHS = [640];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'packs');
const to = join(root, 'dist-packs');
const run = promisify(execFile);

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const isPicture = (file) => /\/art\/.*\.jpe?g$/i.test(file);
/** A change to this file changes how the copies are made, so they are all made again. */
const changed = statSync(fileURLToPath(import.meta.url)).mtimeMs;
const stale = (made, master) => !existsSync(made) || statSync(made).mtimeMs < Math.max(statSync(master).mtimeMs, changed);
/** sips writes a grayscale picture as a grayscale AVIF, which the app cannot read. Such a picture is first made a color one. */
const SRGB = '/System/Library/ColorSync/Profiles/sRGB Profile.icc';
const scratch = mkdtempSync(join(tmpdir(), 'stage-packs-'));

const wanted = new Set();
const jobs = [];
let recolored = 0;
for (const file of files(from)) {
  if (file.endsWith('.DS_Store')) continue;
  const copy = join(to, relative(from, file));
  if (!isPicture(file)) {
    wanted.add(copy);
    if (stale(copy, file)) cpSync(file, copy, { recursive: true });
    continue;
  }
  const avif = copy.replace(/\.jpe?g$/i, '.avif');
  wanted.add(avif);
  const job = async () => {
    mkdirSync(dirname(avif), { recursive: true });
    const { stdout } = await run('sips', ['-g', 'pixelWidth', '-g', 'space', file]);
    const width = Number(/pixelWidth: (\d+)/.exec(stdout)?.[1]);
    let source = file;
    if (/space: (\w+)/.exec(stdout)?.[1] !== 'RGB') {
      source = join(scratch, `${jobs.indexOf(job)}-${basename(file)}.png`);
      await run('sips', ['-m', SRGB, '-s', 'format', 'png', file, '--out', source]);
      recolored += 1;
    }
    if (stale(avif, file)) await run('sips', ['-s', 'format', 'avif', '-s', 'formatOptions', String(QUALITY), source, '--out', avif]);
    for (const w of SMALL_WIDTHS) {
      // A picture no wider than the width asked for is served whole.
      if (!(width > w)) continue;
      const small = join(dirname(avif), 'small', String(w), avif.slice(dirname(avif).length + 1));
      wanted.add(small);
      mkdirSync(dirname(small), { recursive: true });
      if (stale(small, file)) await run('sips', ['--resampleWidth', String(w), '-s', 'format', 'avif', '-s', 'formatOptions', String(QUALITY), source, '--out', small]);
    }
    if (source !== file) rmSync(source);
  };
  jobs.push(job);
}

// Several pictures at a time.
let next = 0;
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (next < jobs.length) await jobs[next++]();
  }),
);

// What is no longer in the packs leaves the copy.
if (existsSync(to)) for (const file of files(to)) if (!wanted.has(file)) rmSync(file);
rmSync(scratch, { recursive: true });
console.log(`${jobs.length} pictures as AVIF at quality ${QUALITY}, in dist-packs/. ${recolored} grayscale pictures were made color ones first.`);
