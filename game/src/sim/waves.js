// Deterministic wave director with readable pattern escalation and boss encounters every 5 waves.

import { ARENA } from '../config.js';
import { ENEMY_KIND, createEnemy } from './enemies.js';

export function isBossWave(wave) {
  return wave > 0 && wave % 5 === 0;
}

export function waveTitle(wave) {
  if (isBossWave(wave)) return 'BOSS · IRON WARDEN';
  const titles = [
    'FIRST TENSION',
    'PACK HERDING',
    'PRISM TELEGRAPH',
    'WIRE CUTTERS',
    'IRON WARDEN',
    'SPLITTER SWARM',
    'CROSSFIRE GRID',
    'SAWTOOTH GAUNTLET',
    'OVERDRIVE CRUCIBLE',
  ];
  return titles[(wave - 1) % titles.length];
}

function safeEdgePoint(rng, player, margin = 54) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const side = rng.int(0, 3);
    let x = ARENA.left + margin;
    let y = ARENA.top + margin;
    if (side === 0) {
      x = rng.range(ARENA.left + margin, ARENA.right - margin);
      y = ARENA.top + margin;
    } else if (side === 1) {
      x = ARENA.right - margin;
      y = rng.range(ARENA.top + margin, ARENA.bottom - margin);
    } else if (side === 2) {
      x = rng.range(ARENA.left + margin, ARENA.right - margin);
      y = ARENA.bottom - margin;
    } else {
      x = ARENA.left + margin;
      y = rng.range(ARENA.top + margin, ARENA.bottom - margin);
    }
    if (Math.hypot(x - player.x, y - player.y) > 215) {
      return { x, y };
    }
  }
  return { x: ARENA.right - margin, y: ARENA.top + margin };
}

export function spawnWaveEnemies(wave, player, rng) {
  const spawned = [];

  if (isBossWave(wave)) {
    const boss = createEnemy(ENEMY_KIND.BOSS, ARENA.centerX + 110, ARENA.centerY - 30, wave, rng);
    spawned.push(boss);
    const escortCount = 2 + Math.min(4, Math.floor(wave / 5));
    for (let i = 0; i < escortCount; i += 1) {
      const pos = safeEdgePoint(rng, player);
      const kind = i % 2 === 0 ? ENEMY_KIND.DRIFTER : ENEMY_KIND.CHASER;
      spawned.push(createEnemy(kind, pos.x, pos.y, wave, rng));
    }
    return spawned;
  }

  const drifterCount = wave === 1 ? 5 : Math.min(7, 3 + Math.floor(wave * 0.6));
  const chaserCount = wave >= 2 ? Math.min(6, 1 + Math.floor(wave * 0.7)) : 0;
  const lancerCount = wave >= 3 ? Math.min(4, Math.floor((wave - 1) * 0.55)) : 0;
  const cutterCount = wave >= 4 ? Math.min(3, Math.floor((wave - 2) * 0.5)) : 0;
  const splitterCount = wave >= 6 ? Math.min(3, Math.floor((wave - 4) * 0.5)) : 0;

  const arcCenterX = player.x < ARENA.centerX ? ARENA.centerX + 210 : ARENA.centerX - 210;
  const arcCenterY = ARENA.centerY;
  for (let i = 0; i < drifterCount; i += 1) {
    const t = drifterCount > 1 ? i / (drifterCount - 1) : 0.5;
    const angle = -0.95 + t * 1.9;
    const x = Math.max(ARENA.left + 64, Math.min(ARENA.right - 64, arcCenterX + Math.cos(angle) * 185));
    const y = Math.max(ARENA.top + 64, Math.min(ARENA.bottom - 64, arcCenterY + Math.sin(angle) * 200));
    spawned.push(createEnemy(ENEMY_KIND.DRIFTER, x, y, wave, rng));
  }

  for (let i = 0; i < chaserCount; i += 1) {
    const pos = safeEdgePoint(rng, player);
    spawned.push(createEnemy(ENEMY_KIND.CHASER, pos.x, pos.y, wave, rng));
  }
  for (let i = 0; i < lancerCount; i += 1) {
    const pos = safeEdgePoint(rng, player, 74);
    spawned.push(createEnemy(ENEMY_KIND.LANCER, pos.x, pos.y, wave, rng));
  }
  for (let i = 0; i < cutterCount; i += 1) {
    const pos = safeEdgePoint(rng, player, 68);
    spawned.push(createEnemy(ENEMY_KIND.CUTTER, pos.x, pos.y, wave, rng));
  }
  for (let i = 0; i < splitterCount; i += 1) {
    const pos = safeEdgePoint(rng, player, 76);
    spawned.push(createEnemy(ENEMY_KIND.SPLITTER, pos.x, pos.y, wave, rng));
  }

  return spawned;
}
