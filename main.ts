// SNAPWIRE arcade game entry packager (Node 22, standard library only).
// Copies the static offline game/ bundle and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR)
// and emits a deterministic /output/dossier.json via vendor/makefun-game.ts.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function ensureReadableTree(targetDir: string): void {
  if (process.platform === 'win32') return;
  const stack = [targetDir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const stat = lstatSync(current);
    if (stat.isDirectory()) {
      chmodSync(current, 0o755);
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        stack.push(join(current, entry.name));
      }
    } else if (stat.isFile()) {
      chmodSync(current, 0o644);
    }
  }
}

function copyDeliverables(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true, mode: 0o755 });
  const gameDest = join(destRoot, 'game');
  const shotsDest = join(destRoot, 'screenshots');
  cpSync(join(srcRoot, 'game'), gameDest, { recursive: true });
  mkdirSync(shotsDest, { recursive: true, mode: 0o755 });
  const shotsSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDest, { recursive: true });
  }
  ensureReadableTree(destRoot);
}

function main(): void {
  copyDeliverables(ROOT_DIR, OUTPUT_DIR);
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
    const dossierPath = join(OUTPUT_DIR, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
    if (process.platform !== 'win32') chmodSync(dossierPath, 0o644);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`SNAPWIRE packager refused (${error.limit ?? 'rule'}): ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

main();
