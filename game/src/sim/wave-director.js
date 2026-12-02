// 15-wave escalating arcade director + endless scaling, 3 distinct bosses, and Boss Rush / Overdrive mode rules.

import { ARENA } from '../config.js';
import { createEnemyUnit } from './enemy-ai.js';
import { ENEMY_KIND } from './enemy-roster.js';

export function isBossWave(wave) {
  return wave > 0 && wave % 5 === 0;
}

export function bossKindForWave(wave) {
  const cycle = Math.floor((wave - 1) / 5) % 3;
  if (cycle === 0) return ENEMY_KIND.BOSS_WARDEN;
  if (cycle === 1) return ENEMY_KIND.BOSS_SERAPH;
  return ENEMY_KIND.BOSS_HYDRA;
}

export function waveTitle(wave) {
  if (isBossWave(wave)) {
    const kind = bossKindForWave(wave);
    if (kind === ENEMY_KIND.BOSS_WARDEN) return 'BOSS · IRON WARDEN';
    if (kind === ENEMY_KIND.BOSS_SERAPH) return 'BOSS · VOLT SERAPH';
    return 'BOSS · KILN HYDRA';
  }
  const names = [
    'FIRST TENSION',
    'FANG PACK HERDING',
    'PRISM TELEGRAPH',
    'WIRE CUTTERS',
    'IRON WARDEN',
    'MITOSIS SWARM',
    'AEGIS PHALANX',
    'WEAVER TRIP-GRID',
    'MAGNET BLASTS',
    'VOLT SERAPH',
    'STORM HOPPERS',
    'SIEGE MORTARS',
    'VOLTAIC GAUNTLET',
    'CRUCIBLE OVERLOAD',
    'KILN HYDRA',
  ];
  return names[(wave - 1) % names.length];
}

function safeEdgePoint(rng, player, margin = 60) {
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
    if (Math.hypot(x - player.x, y - player.y) > 220) return { x, y };
  }
  return { x: ARENA.right - margin, y: ARENA.top + margin };
}

export function spawnWaveUnits(wave, player, rng, modeId = 'arcade') {
  const units = [];

  if (isBossWave(wave)) {
    const bossKind = bossKindForWave(wave);
    units.push(createEnemyUnit(bossKind, ARENA.centerX + 115, ARENA.centerY - 24, wave, rng));
    const escorts = 2 + Math.min(4, Math.floor(wave / 5));
    for (let i = 0; i < escorts; i += 1) {
      const pos = safeEdgePoint(rng, player);
      const kind = i % 2 === 0 ? ENEMY_KIND.DRIFTER : ENEMY_KIND.CHASER;
      units.push(createEnemyUnit(kind, pos.x, pos.y, wave, rng));
    }
    return units;
  }

  const rushBonus = modeId === 'overdrive' ? 2 : 0;
  const drifters = wave === 1 ? 5 : Math.min(7, 3 + Math.floor(wave * 0.45)) + (rushBonus > 0 ? 1 : 0);
  const chasers = wave >= 2 ? Math.min(5, 1 + Math.floor(wave * 0.5)) : 0;
  const lancers = wave >= 3 ? Math.min(3, Math.floor((wave - 1) * 0.45)) : 0;
  const cutters = wave >= 4 ? Math.min(3, Math.floor((wave - 2) * 0.42)) : 0;
  const splitters = wave >= 6 ? Math.min(3, Math.floor((wave - 4) * 0.45)) : 0;
  const aegis = wave >= 7 ? Math.min(2, Math.floor((wave - 5) * 0.4)) : 0;
  const weavers = wave >= 8 ? 2 : 0;
  const mines = wave >= 9 ? Math.min(3, 1 + Math.floor((wave - 8) * 0.4)) : 0;
  const hoppers = wave >= 11 ? 2 : 0;
  const mortars = wave >= 12 ? 2 : 0;

  // Sweeping Drifter arc invites immediate multi-target Snapwire herding
  const arcX = player.x < ARENA.centerX ? ARENA.centerX + 210 : ARENA.centerX - 210;
  for (let i = 0; i < drifters; i += 1) {
    const t = drifters > 1 ? i / (drifters - 1) : 0.5;
    const a = -0.95 + t * 1.9;
    const x = Math.max(ARENA.left + 68, Math.min(ARENA.right - 68, arcX + Math.cos(a) * 185));
    const y = Math.max(ARENA.top + 68, Math.min(ARENA.bottom - 68, ARENA.centerY + Math.sin(a) * 190));
    units.push(createEnemyUnit(ENEMY_KIND.DRIFTER, x, y, wave, rng));
  }

  const batches = [
    [ENEMY_KIND.CHASER, chasers],
    [ENEMY_KIND.LANCER, lancers],
    [ENEMY_KIND.CUTTER, cutters],
    [ENEMY_KIND.SPLITTER, splitters],
    [ENEMY_KIND.AEGIS, aegis],
    [ENEMY_KIND.WEAVER, weavers],
    [ENEMY_KIND.MINE, mines],
    [ENEMY_KIND.HOPPER, hoppers],
    [ENEMY_KIND.MORTAR, mortars],
  ];

  for (const [kind, count] of batches) {
    for (let i = 0; i < count; i += 1) {
      const pos = safeEdgePoint(rng, player, 72);
      units.push(createEnemyUnit(kind, pos.x, pos.y, wave, rng));
    }
  }

  return units;
}
