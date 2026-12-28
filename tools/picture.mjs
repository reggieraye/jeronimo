// The picture work of the authoring tools, for any computer: it uses sharp, which `npm install` brings.
// The tools written in Python call it, so that none of them needs a program that only a Mac has.
//
//   node tools/picture.mjs size <file>                  prints the width, the height, and the color space
//   node tools/picture.mjs trim <file> [...]            crops each picture in line to the edges of its ink
//   node tools/picture.mjs fit <longest side> <quality>  reads [[from, to], ...] as JSON on its input, and writes each
//                                                       picture as a JPEG no larger than the longest side
import { renameSync } from 'node:fs';
import sharp from 'sharp';

const [command, ...rest] = process.argv.slice(2);

/** A row or column holds ink when this share of it is dark. */
const SHARE = 0.012;

async function trim(path) {
  const { data, info } = await sharp(path).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const gray = (x, y) => {
    const at = (y * width + x) * channels;
    return channels >= 3 ? Math.floor((data[at] + data[at + 1] + data[at + 2]) / 3) : data[at];
  };
  // The paper is the tone that most of the picture has. Ink is well darker than it.
  const sample = [];
  for (let y = 0; y < height; y += 4) for (let x = 0; x < width; x += 4) sample.push(gray(x, y));
  sample.sort((a, b) => a - b);
  const dark = sample[Math.floor(sample.length * 0.7)] - 70;
  const columns = new Array(width).fill(0);
  const rows = new Array(height).fill(0);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (gray(x, y) < dark) {
        columns[x] += 1;
        rows[y] += 1;
      }
    }
  }
  const inked = (counts, of) => counts.flatMap((n, i) => (n / of >= SHARE ? [i] : []));
  const xs = inked(columns, height);
  const ys = inked(rows, width);
  if (xs.length === 0 || ys.length === 0) return console.log(`${path}: no ink found, left as it is`);
  const [left, right, top, bottom] = [xs[0], xs.at(-1) + 1, ys[0], ys.at(-1) + 1];
  if (left === 0 && top === 0 && right === width && bottom === height) return console.log(`${path}: already ends at its ink`);
  const trimmed = `${path}.trimmed`;
  await sharp(path).extract({ left, top, width: right - left, height: bottom - top }).jpeg({ quality: 92 }).toFile(trimmed);
  renameSync(trimmed, path);
  console.log(`${path}: ${width}x${height}, trimmed left ${left}, top ${top}, right ${width - right}, bottom ${height - bottom}`);
}

if (command === 'size') {
  const { width, height, space } = await sharp(rest[0]).metadata();
  console.log(`${width} ${height} ${space}`);
} else if (command === 'trim') {
  for (const path of rest) await trim(path);
} else if (command === 'fit') {
  const [side, quality] = rest.map(Number);
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  for (const [from, to] of JSON.parse(input)) {
    await sharp(from).resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true }).jpeg({ quality }).toFile(to);
  }
} else {
  console.error('usage: node tools/picture.mjs size <file> | trim <file> [...] | fit <longest side> <quality>');
  process.exit(2);
}
