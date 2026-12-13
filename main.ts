// Tempest Covenant hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the
// vendored make.fun library. Before copying, it enforces the screenshot
// gate itself — 3 to 4 JPEG/PNG shots, long side at most 1280, short side
// at least 480, each at most 256 KiB — and refuses to hand in a violation,
// because a gate-failed entry is left unrated.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function jpegSize(buf: Buffer): { w: number; h: number } | null {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

function pngSize(buf: Buffer): { w: number; h: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((b, i) => buf[i] === b)) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function enforceScreenshotGate(dir: string): string[] {
  const problems: string[] = [];
  if (!existsSync(dir)) return ['screenshots/ is missing'];
  const shots = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (gate: 3 to 4)`);
  for (const name of shots) {
    const path = join(dir, name);
    const bytes = statSync(path).size;
    if (bytes > 262144) problems.push(`${name} is ${bytes} bytes (gate: at most 262144)`);
    const buf = readFileSync(path);
    const size = jpegSize(buf) ?? pngSize(buf);
    if (!size) { problems.push(`${name} is neither a whole JPEG nor PNG`); continue; }
    const long = Math.max(size.w, size.h);
    const short = Math.min(size.w, size.h);
    if (long > 1280) problems.push(`${name} long side ${long} (gate: at most 1280)`);
    if (short < 480) problems.push(`${name} short side ${short} (gate: at least 480)`);
  }
  return problems;
}

const gateProblems = enforceScreenshotGate(join(here, 'screenshots'));
if (gateProblems.length) {
  console.error('main.ts: screenshot gate refused this entry:\n' + gateProblems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
