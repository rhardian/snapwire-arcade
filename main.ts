// SNAPWIRE arcade game entry packager (Node 22, standard library only).
// Copies the static offline game/ bundle and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR)
// with world-readable modes (never touching /output itself) and emits /output/dossier.json.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

function copyTreeReadable(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeReadable(srcPath, destPath);
    } else if (entry.isFile()) {
      writeFileSync(destPath, readFileSync(srcPath), { mode: 0o644 });
    }
  }
}

function copyDeliverables(srcRoot: string, destRoot: string): void {
  if (!existsSync(destRoot)) {
    mkdirSync(destRoot, { recursive: true, mode: 0o755 });
  }
  copyTreeReadable(join(srcRoot, 'game'), join(destRoot, 'game'));
  const shotsSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotsSrc)) {
    copyTreeReadable(shotsSrc, join(destRoot, 'screenshots'));
  } else {
    mkdirSync(join(destRoot, 'screenshots'), { recursive: true, mode: 0o755 });
  }
}

function main(): void {
  copyDeliverables(ROOT_DIR, OUTPUT_DIR);
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
    const dossierPath = join(OUTPUT_DIR, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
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
