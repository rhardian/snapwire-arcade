// 15-wave escalating arcade director + endless scaling, 3 distinct bosses, and Boss Rush / Overdrive mode rules.

import { ARENA } from '../config.js';
import { createEnemyUnit } from './enemy-ai.js';
import { ENEMY_KIND } from './enemy-roster.js';

const NAMES = [
  'FIRST TENSION', 'FANG PACK HERDING', 'PRISM TELEGRAPH', 'WIRE CUTTERS', 'IRON WARDEN',
  'MITOSIS SWARM', 'AEGIS PHALANX', 'WEAVER TRIP-GRID', 'MAGNET BLASTS', 'VOLT SERAPH',
  'STORM HOPPERS', 'SIEGE MORTARS', 'VOLTAIC GAUNTLET', 'CRUCIBLE OVERLOAD', 'KILN HYDRA',
];

export const isBossWave = (wave) => wave > 0 && wave % 5 === 0;

export function bossKindForWave(wave) {
  return [ENEMY_KIND.BOSS_WARDEN, ENEMY_KIND.BOSS_SERAPH, ENEMY_KIND.BOSS_HYDRA][Math.floor((wave - 1) / 5) % 3];
}

export function waveTitle(wave) {
  if (isBossWave(wave)) {
    const k = bossKindForWave(wave);
    return k === ENEMY_KIND.BOSS_WARDEN ? 'BOSS · IRON WARDEN' : (k === ENEMY_KIND.BOSS_SERAPH ? 'BOSS · VOLT SERAPH' : 'BOSS · KILN HYDRA');
  }
  return NAMES[(wave - 1) % NAMES.length];
}

function safeEdgePoint(rng, player, m = 60) {
  for (let i = 0; i < 12; i += 1) {
    const s = rng.int(0, 3);
    const x = s === 1 ? ARENA.right - m : (s === 3 ? ARENA.left + m : rng.range(ARENA.left + m, ARENA.right - m));
    const y = s === 0 ? ARENA.top + m : (s === 2 ? ARENA.bottom - m : rng.range(ARENA.top + m, ARENA.bottom - m));
    if (Math.hypot(x - player.x, y - player.y) > 220) return { x, y };
  }
  return { x: ARENA.right - m, y: ARENA.top + m };
}

export function spawnWaveUnits(wave, player, rng, modeId = 'arcade') {
  const units = [];
  if (isBossWave(wave)) {
    units.push(createEnemyUnit(bossKindForWave(wave), ARENA.centerX + 115, ARENA.centerY - 24, wave, rng));
    const escorts = 2 + Math.min(4, Math.floor(wave / 5));
    for (let i = 0; i < escorts; i += 1) {
      const p = safeEdgePoint(rng, player);
      units.push(createEnemyUnit(i % 2 === 0 ? ENEMY_KIND.DRIFTER : ENEMY_KIND.CHASER, p.x, p.y, wave, rng));
    }
    return units;
  }

  const rush = modeId === 'overdrive' ? 1 : 0;
  const drifters = (wave === 1 ? 5 : Math.min(7, 3 + Math.floor(wave * 0.45))) + rush;
  const arcX = player.x < ARENA.centerX ? ARENA.centerX + 210 : ARENA.centerX - 210;
  for (let i = 0; i < drifters; i += 1) {
    const a = -0.95 + (drifters > 1 ? i / (drifters - 1) : 0.5) * 1.9;
    const x = Math.max(ARENA.left + 68, Math.min(ARENA.right - 68, arcX + Math.cos(a) * 185));
    const y = Math.max(ARENA.top + 68, Math.min(ARENA.bottom - 68, ARENA.centerY + Math.sin(a) * 190));
    units.push(createEnemyUnit(ENEMY_KIND.DRIFTER, x, y, wave, rng));
  }

  const batches = [
    [ENEMY_KIND.CHASER, wave >= 2 ? Math.min(5, 1 + Math.floor(wave * 0.5)) : 0],
    [ENEMY_KIND.LANCER, wave >= 3 ? Math.min(3, Math.floor((wave - 1) * 0.45)) : 0],
    [ENEMY_KIND.CUTTER, wave >= 4 ? Math.min(3, Math.floor((wave - 2) * 0.42)) : 0],
    [ENEMY_KIND.SPLITTER, wave >= 6 ? Math.min(3, Math.floor((wave - 4) * 0.45)) : 0],
    [ENEMY_KIND.AEGIS, wave >= 7 ? Math.min(2, Math.floor((wave - 5) * 0.4)) : 0],
    [ENEMY_KIND.WEAVER, wave >= 8 ? 2 : 0],
    [ENEMY_KIND.MINE, wave >= 9 ? Math.min(3, 1 + Math.floor((wave - 8) * 0.4)) : 0],
    [ENEMY_KIND.HOPPER, wave >= 11 ? 2 : 0],
    [ENEMY_KIND.MORTAR, wave >= 12 ? 2 : 0],
  ];
  for (const [kind, count] of batches) {
    for (let i = 0; i < count; i += 1) {
      const p = safeEdgePoint(rng, player, 72);
      units.push(createEnemyUnit(kind, p.x, p.y, wave, rng));
    }
  }
  return units;
}
