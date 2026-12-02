// Distinct state machines for all 3 escalating SNAPWIRE bosses: Iron Warden (W5), Volt Seraph (W10), and Kiln Hydra (W15).

import { ARENA } from '../config.js';
import { ENEMY_KIND } from './enemy-roster.js';

export function getBossBeamAngles(boss) {
  if (boss.kind === ENEMY_KIND.BOSS_SERAPH) return [boss.beamAngle, boss.beamAngle + Math.PI * 0.5, boss.beamAngle + Math.PI, boss.beamAngle + Math.PI * 1.5];
  if (boss.kind === ENEMY_KIND.BOSS_HYDRA) return [boss.beamAngle, boss.beamAngle + (Math.PI * 2) / 3, boss.beamAngle + (Math.PI * 4) / 3];
  return [boss.beamAngle, boss.beamAngle + Math.PI];
}

export function stepBossUnit(boss, player, dt) {
  boss.phase += dt * 3.1;
  if (boss.grazeCooldown > 0) boss.grazeCooldown = Math.max(0, boss.grazeCooldown - dt);
  if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.spawnTimer > 0) { boss.spawnTimer = Math.max(0, boss.spawnTimer - dt); return; }

  const enraged = boss.hp <= Math.ceil(boss.maxHp * 0.45);
  boss.spin += dt * (enraged ? 1.15 : 0.72);
  boss.relayAngle += dt * (enraged ? 1.48 : 1.05);

  const rx = boss.kind === ENEMY_KIND.BOSS_SERAPH ? 225 : 185;
  const ry = boss.kind === ENEMY_KIND.BOSS_HYDRA ? 130 : 102;
  boss.x += (ARENA.centerX + Math.cos(boss.phase * 0.25) * rx - boss.x) * Math.min(1, 0.95 * dt);
  boss.y += (ARENA.centerY + Math.sin(boss.phase * 0.34) * ry - boss.y) * Math.min(1, 0.95 * dt);

  if (boss.relays) {
    let alive = 0;
    for (const r of boss.relays) {
      if (r.alive) alive += 1;
      const a = boss.relayAngle + r.offsetAngle;
      r.x = boss.x + Math.cos(a) * boss.relayOrbit;
      r.y = boss.y + Math.sin(a) * boss.relayOrbit;
    }
    if (alive === 0) {
      boss.relayRegenTimer -= dt;
      if (boss.relayRegenTimer <= 0) for (const r of boss.relays) { r.alive = true; r.tagged = false; }
    }
  }

  boss.beamTimer -= dt;
  if (boss.beamState === 'idle') {
    if (boss.beamTimer <= 0) {
      boss.beamState = 'telegraph'; boss.beamTimer = enraged ? 0.92 : 1.05;
      boss.beamAngle = Math.atan2(player.y - boss.y, player.x - boss.x); boss.beamGrazed = false;
    }
  } else if (boss.beamState === 'telegraph') {
    if (boss.beamTimer <= 0) { boss.beamState = 'fire'; boss.beamTimer = 0.68; }
  } else if (boss.beamState === 'fire') {
    boss.beamAngle += dt * (enraged ? 0.68 : 0.5);
    if (boss.beamTimer <= 0) { boss.beamState = 'recover'; boss.beamTimer = enraged ? 0.95 : 1.25; }
  } else if (boss.beamTimer <= 0) {
    boss.beamState = 'idle'; boss.beamTimer = enraged ? 1.1 : 1.45;
  }
}
