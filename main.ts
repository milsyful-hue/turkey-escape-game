// Gobble Run — a turkey escape game for make.fun's turkey-run-game-01.
// Node 22, standard library only, no network.
//
// The repository ships the finished game as plain static files under game/
// and its four screenshots under screenshots/. This program copies both
// into the grader's output directory and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library. Before it
// writes anything it validates the entry against the competition's own
// limits, so a broken file fails here instead of reaching the judge: the
// game folder must be plain files within its caps, index.html must fit,
// and every screenshot must be a whole PNG or JPEG of the right size.
// The shipped files are fixed, so both runs write identical bytes.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 48 * 1024 * 1024;
const GAME_PATH_MAX_BYTES = 1000;
const INDEX_MAX_BYTES = 1024 * 1024;
const SHOTS_MIN = 3;
const SHOTS_MAX = 4;
const SHOT_MAX_BYTES = 256 * 1024;
const SHOT_LONG_SIDE_MAX = 1280;
const SHOT_SHORT_SIDE_MIN = 480;

function fail(reason: string): never {
  throw new Error(`gobble-run entry failed validation: ${reason}`);
}

// --- Image dimensions -------------------------------------------------

function pngSize(data: Buffer): { width: number; height: number } {
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < magic.length; i += 1) {
    if (data[i] !== magic[i]) fail('a screenshot is not a PNG or JPEG file');
  }
  if (data.toString('ascii', 12, 16) !== 'IHDR') fail('a PNG screenshot has no IHDR chunk');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

function jpegSize(data: Buffer): { width: number; height: number } {
  if (data[0] !== 0xff || data[1] !== 0xd8) fail('a screenshot is not a PNG or JPEG file');
  let cursor = 2;
  while (cursor + 4 <= data.length) {
    if (data[cursor] !== 0xff) fail('a JPEG screenshot has a bad marker');
    const marker = data[cursor + 1];
    // Standalone markers carry no length: restart markers and TEM.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      cursor += 2;
      continue;
    }
    const length = data.readUInt16BE(cursor + 2);
    if (length < 2 || cursor + 2 + length > data.length) fail('a JPEG screenshot has a cut-off segment');
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return { width: data.readUInt16BE(cursor + 7), height: data.readUInt16BE(cursor + 5) };
    }
    cursor += 2 + length;
  }
  fail('a JPEG screenshot has no frame header');
}

function imageSize(data: Buffer): { width: number; height: number } {
  if (data[0] === 0x89) return pngSize(data);
  if (data[0] === 0xff) return jpegSize(data);
  fail('a screenshot is not a PNG or JPEG file');
}

// --- Validation ---------------------------------------------------------

function walkFiles(dir: string, base: string, found: string[], dirs: string[]): void {
  dirs.push(dir);
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = lstatSync(path);
    if (info.isSymbolicLink()) fail(`${relative(base, path)} is a symlink, not a plain file`);
    if (info.isDirectory()) {
      walkFiles(path, base, found, dirs);
    } else if (info.isFile()) {
      found.push(path);
    } else {
      fail(`${relative(base, path)} is neither a file nor a directory`);
    }
  }
}

function validateGame(): void {
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) fail('game/index.html is missing');
  const indexInfo = statSync(indexPath);
  if (!indexInfo.isFile()) fail('game/index.html is not a regular file');
  if (indexInfo.size > INDEX_MAX_BYTES) fail(`game/index.html is ${indexInfo.size} bytes, over the 1 MiB limit`);
  const files: string[] = [];
  const dirs: string[] = [];
  walkFiles(gameDir, gameDir, files, dirs);
  for (const file of files) {
    const rel = relative(gameDir, file);
    if (Buffer.byteLength(rel, 'utf8') > GAME_PATH_MAX_BYTES) fail(`game/${rel} has a path over 1000 bytes`);
  }
  const entryCount = files.length + dirs.length;
  if (entryCount > GAME_MAX_FILES) fail(`game/ holds ${entryCount} entries, over the 993 limit`);
  let total = 0;
  for (const file of files) total += statSync(file).size;
  if (total > GAME_MAX_BYTES) fail(`game/ is ${total} bytes, over the 48 MiB limit`);
}

function validateScreenshots(): string[] {
  if (!existsSync(shotsDir)) fail('screenshots/ is missing');
  const names = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (names.length < SHOTS_MIN || names.length > SHOTS_MAX) {
    fail(`screenshots/ holds ${names.length} images, need ${SHOTS_MIN} to ${SHOTS_MAX}`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('-')) {
      fail(`screenshot name ${name} is not allowed`);
    }
    const path = join(shotsDir, name);
    if (!statSync(path).isFile()) fail(`screenshots/${name} is not a regular file`);
    const data = readFileSync(path);
    if (data.length > SHOT_MAX_BYTES) fail(`screenshots/${name} is ${data.length} bytes, over the 256 KiB limit`);
    const { width, height } = imageSize(data);
    const longSide = Math.max(width, height);
    const shortSide = Math.min(width, height);
    if (longSide > SHOT_LONG_SIDE_MAX) fail(`screenshots/${name} is ${width}x${height}, long side over 1280`);
    if (shortSide < SHOT_SHORT_SIDE_MIN) fail(`screenshots/${name} is ${width}x${height}, short side under 480`);
  }
  return names;
}

// --- Hand-in ------------------------------------------------------------

validateGame();
const shotNames = validateScreenshots();

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files, in all, or a path under game/ over 1000 bytes: game/
// counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`gobble-run: handed in game/ and ${shotNames.length} screenshots (${shotNames.join(', ')})`);
