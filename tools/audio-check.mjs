// Bharosa Vaani - check the recorded clips and write public/js/clips.js.
//
//   node tools/audio-check.mjs           list every clip, its words and its length
//   node tools/audio-check.mjs --write   also rewrite public/js/clips.js
//
// The app only plays a clip that is listed in public/js/clips.js, so after
// re-recording any file in public/audio/, run this with --write.
// To re-record: the exact words for each file are printed by this script
// (they come from public/js/config.js, so the two can never disagree).
// Needs ffprobe (part of ffmpeg) to measure lengths; without it, sizes only.

import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { clipList } from '../public/js/saytext.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const write = process.argv.includes('--write');

function seconds(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  const n = r.status === 0 ? Number(r.stdout.trim()) : NaN;
  return Number.isFinite(n) ? n : null;
}

const manifest = {};
let missing = 0;
let odd = 0;
let bytes = 0;
for (const clip of clipList()) {
  const file = join(root, 'audio', clip.file);
  if (!existsSync(file) || statSync(file).size < 1000) {
    missing++;
    console.log(`MISSING  ${clip.file}  "${clip.text}"`);
    continue;
  }
  bytes += statSync(file).size;
  // Without ffprobe, guess the length from the size (48 kbit/s = 6000 bytes a second).
  const length = seconds(file) ?? statSync(file).size / 6000;
  // A sane length: at least 0.4 s, and between 0.03 and 0.25 seconds per
  // character (a single short word may take up to 2 seconds).
  const perChar = length / clip.text.length;
  const ok = length >= 0.4 && perChar >= 0.03 && (perChar <= 0.25 || (clip.text.length < 10 && length <= 2));
  if (!ok) odd++;
  console.log(`${ok ? 'ok     ' : 'CHECK  '} ${length.toFixed(1).padStart(5)}s  ${clip.file}  "${clip.text}"`);
  (manifest[clip.lang] ??= {})[clip.id] = Math.round(length * 10) / 10;
}
console.log(`\n${clipList().length - missing} of ${clipList().length} clips present, ${(bytes / 1024 / 1024).toFixed(2)} MB, ${odd} with an unusual length.`);

if (write) {
  const out =
    '// Bharosa Vaani - the recorded clips that exist, with their length in seconds.\n' +
    '// WRITTEN BY tools/audio-check.mjs --write. Do not edit by hand.\n' +
    '// A sentence that is not listed here is spoken by the device voice instead.\n' +
    `export const CLIPS = ${JSON.stringify(manifest, null, 2)};\n`;
  writeFileSync(join(root, 'js', 'clips.js'), out);
  console.log('Wrote public/js/clips.js');
}
process.exitCode = missing || odd ? 1 : 0;
