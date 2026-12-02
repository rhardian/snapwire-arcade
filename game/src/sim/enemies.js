// Escalating enemy state machines with articulated telegraph motion and explicit death-cause labels.

import { ARENA } from '../config.js';
import { WIRE_STATE, pointToSegmentDistanceSq } from './wire.js';

export const ENEMY_KIND = Object.freeze({
  DRIFTER: 'drifter',
  CHASER: 'chaser',
  LANCER: 'lancer',
  CUTTER: 'cutter',
  SPLITTER: 'splitter',
  MINI: 'mini',
  BOSS: 'boss',
});

const ARCHETYPES = Object.freeze({
  drifter: { label: 'CINDER DRIFTER', radius: 18, speed: 122, score: 120, hp: 1, armored: false },
  chaser: { label: 'FANG CHASER', radius: 17, speed: 188, score: 180, hp: 1, armored: false },
  lancer: { label: 'PRISM LANCER', beamLabel: 'PRISM LANCER BEAM', radius: 20, speed: 98, score: 260, hp: 1, armored: false },
  cutter: { label: 'SAW-CUTTER', radius: 21, speed: 162, score: 320, hp: 1, armored: true },
  splitter: { label: 'SPLITTER POD', radius: 23, speed: 108, score: 300, hp: 1, armored: false },
  mini: { label: 'SPLIT DART', radius: 12, speed: 235, score: 90, hp: 1, armored: false },
  boss: { label: 'IRON WARDEN', beamLabel: 'IRON WARDEN SWEEP', radius: 58, speed: 62, score: 5000, hp: 4, armored: true },
});

let nextEnemyId = 1;

export function resetEnemyIds() {
  nextEnemyId = 1;
}

export function createEnemy(kind, x, y, wave, rng, extra = {}) {
  const spec = ARCHETYPES[kind];
  const speedScale = 1 + Math.min(0.65, (wave - 1) * 0.065);
  const angle = extra.angle ?? rng.range(0, Math.PI * 2);
  const maxHp = kind === ENEMY_KIND.BOSS ? 4 + Math.floor((wave - 1) / 5) * 2 : spec.hp;

  return {
    id: nextEnemyId++,
    kind,
    label: spec.label,
    beamLabel: spec.beamLabel ?? spec.label,
    x,
    y,
    vx: Math.cos(angle) * spec.speed * speedScale,
    vy: Math.sin(angle) * spec.speed * speedScale,
    radius: spec.radius,
    baseSpeed: spec.speed * speedScale,
    score: spec.score,
    hp: maxHp,
    maxHp,
    armored: spec.armored,
    angle,
    spin: rng.range(0, Math.PI * 2),
    phase: rng.range(0, Math.PI * 2),
    tagged: false,
    tagTimer: 0,
    grazeCooldown: 0,
    hitFlash: 0,
    spawnTimer: extra.immediate ? 0 : 0.52,
    beamState: 'idle',
    beamTimer: kind === ENEMY_KIND.LANCER ? rng.range(1.15, 2.3) : rng.range(1.8, 2.6),
    beamAngle: 0,
    beamLength: 1400,
    beamGrazed: false,
    relays: kind === ENEMY_KIND.BOSS ? buildBossRelays(3) : null,
    relayOrbit: 124,
    relayAngle: 0,
    relayRegenTimer: 0,
  };
}

function buildBossRelays(count) {
  const relays = [];
  for (let i = 0; i < count; i += 1) {
    relays.push({
      id: `relay-${i}`,
      offsetAngle: (i / count) * Math.PI * 2,
      alive: true,
      tagged: false,
      x: ARENA.centerX,
      y: ARENA.centerY,
      radius: 18,
    });
  }
  return relays;
}

export function updateEnemy(enemy, player, wire, dt) {
  const result = { severedWire: false, severPoint: null };
  enemy.phase += dt * 3.1;
  if (enemy.grazeCooldown > 0) enemy.grazeCooldown = Math.max(0, enemy.grazeCooldown - dt);
  if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

  if (enemy.spawnTimer > 0) {
    enemy.spawnTimer = Math.max(0, enemy.spawnTimer - dt);
    return result;
  }

  const slowFactor = enemy.tagged ? 0.72 : 1.0;

  if (enemy.kind === ENEMY_KIND.DRIFTER) {
    const sway = Math.sin(enemy.phase * 0.9) * 1.35 * dt;
    const cos = Math.cos(sway);
    const sin = Math.sin(sway);
    const nvx = enemy.vx * cos - enemy.vy * sin;
    const nvy = enemy.vx * sin + enemy.vy * cos;
    enemy.vx = nvx;
    enemy.vy = nvy;
    enemy.x += enemy.vx * slowFactor * dt;
    enemy.y += enemy.vy * slowFactor * dt;
    bounceInArena(enemy);
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
    enemy.spin += dt * 1.4;
  } else if (enemy.kind === ENEMY_KIND.CHASER || enemy.kind === ENEMY_KIND.MINI) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const turnRate = enemy.kind === ENEMY_KIND.MINI ? 5.2 : 3.2;
    enemy.vx += ((dx / dist) * enemy.baseSpeed - enemy.vx) * Math.min(1, turnRate * dt);
    enemy.vy += ((dy / dist) * enemy.baseSpeed - enemy.vy) * Math.min(1, turnRate * dt);
    enemy.x += enemy.vx * slowFactor * dt;
    enemy.y += enemy.vy * slowFactor * dt;
    clampEnemyInArena(enemy);
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.kind === ENEMY_KIND.LANCER) {
    updateLancer(enemy, player, dt, slowFactor);
  } else if (enemy.kind === ENEMY_KIND.CUTTER) {
    updateCutter(enemy, player, wire, dt, slowFactor, result);
  } else if (enemy.kind === ENEMY_KIND.SPLITTER) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    enemy.vx += ((dx / dist) * enemy.baseSpeed - enemy.vx) * Math.min(1, 1.8 * dt);
    enemy.vy += ((dy / dist) * enemy.baseSpeed - enemy.vy) * Math.min(1, 1.8 * dt);
    enemy.x += enemy.vx * slowFactor * dt;
    enemy.y += enemy.vy * slowFactor * dt;
    bounceInArena(enemy);
    enemy.spin -= dt * 1.8;
  } else if (enemy.kind === ENEMY_KIND.BOSS) {
    updateBoss(enemy, player, dt);
  }

  return result;
}

function updateLancer(enemy, player, dt, slowFactor) {
  enemy.beamTimer -= dt;
  if (enemy.beamState === 'idle') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pull = dist > 315 ? 1 : -0.6;
    const perpX = -dy / dist;
    const perpY = dx / dist;
    enemy.vx = ((dx / dist) * pull * 0.55 + perpX * 0.75) * enemy.baseSpeed;
    enemy.vy = ((dy / dist) * pull * 0.55 + perpY * 0.75) * enemy.baseSpeed;
    enemy.x += enemy.vx * slowFactor * dt;
    enemy.y += enemy.vy * slowFactor * dt;
    clampEnemyInArena(enemy);
    enemy.angle = Math.atan2(dy, dx);
    if (enemy.beamTimer <= 0) {
      enemy.beamState = 'telegraph';
      enemy.beamTimer = 0.88;
      enemy.beamAngle = Math.atan2(dy, dx);
      enemy.beamGrazed = false;
    }
  } else if (enemy.beamState === 'telegraph') {
    if (enemy.beamTimer > 0.36) {
      const targetAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      enemy.beamAngle = stepAngle(enemy.beamAngle, targetAngle, dt * 1.35);
    }
    enemy.angle = enemy.beamAngle;
    if (enemy.beamTimer <= 0) {
      enemy.beamState = 'fire';
      enemy.beamTimer = 0.34;
    }
  } else if (enemy.beamState === 'fire') {
    enemy.angle = enemy.beamAngle;
    if (enemy.beamTimer <= 0) {
      enemy.beamState = 'recover';
      enemy.beamTimer = 0.75;
    }
  } else if (enemy.beamTimer <= 0) {
    enemy.beamState = 'idle';
    enemy.beamTimer = 2.0;
  }
}

function updateCutter(enemy, player, wire, dt, slowFactor, result) {
  enemy.spin += dt * 10.2;
  const huntingWire = wire.phase === WIRE_STATE.PINNED && wire.length > 72;
  const targetX = huntingWire ? (player.x + wire.anchorX) * 0.5 : player.x;
  const targetY = huntingWire ? (player.y + wire.anchorY) * 0.5 : player.y;
  const dx = targetX - enemy.x;
  const dy = targetY - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const mult = huntingWire ? 1.15 : 0.92;
  enemy.vx += ((dx / dist) * enemy.baseSpeed * mult - enemy.vx) * Math.min(1, 3.6 * dt);
  enemy.vy += ((dy / dist) * enemy.baseSpeed * mult - enemy.vy) * Math.min(1, 3.6 * dt);
  enemy.x += enemy.vx * slowFactor * dt;
  enemy.y += enemy.vy * slowFactor * dt;
  clampEnemyInArena(enemy);

  if (huntingWire && wire.age > 0.32 && !enemy.tagged) {
    const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, player.x, player.y, wire.anchorX, wire.anchorY);
    if (seg.t > 0.14 && seg.t < 0.86 && seg.distSq <= (enemy.radius + 5) * (enemy.radius + 5)) {
      result.severedWire = true;
      result.severPoint = { x: seg.cx, y: seg.cy };
    }
  }
}

function updateBoss(boss, player, dt) {
  boss.spin += dt * 0.72;
  boss.relayAngle += dt * (boss.hp <= 2 ? 1.45 : 1.05);

  const goalX = ARENA.centerX + Math.cos(boss.phase * 0.25) * 185;
  const goalY = ARENA.centerY + Math.sin(boss.phase * 0.34) * 110;
  boss.x += (goalX - boss.x) * Math.min(1, 0.9 * dt);
  boss.y += (goalY - boss.y) * Math.min(1, 0.9 * dt);

  if (boss.relays) {
    let aliveCount = 0;
    for (const relay of boss.relays) {
      if (relay.alive) aliveCount += 1;
      const a = boss.relayAngle + relay.offsetAngle;
      relay.x = boss.x + Math.cos(a) * boss.relayOrbit;
      relay.y = boss.y + Math.sin(a) * boss.relayOrbit;
    }
    if (aliveCount === 0) {
      boss.relayRegenTimer -= dt;
      if (boss.relayRegenTimer <= 0) {
        for (const relay of boss.relays) {
          relay.alive = true;
          relay.tagged = false;
        }
      }
    }
  }

  boss.beamTimer -= dt;
  if (boss.beamState === 'idle') {
    if (boss.beamTimer <= 0) {
      boss.beamState = 'telegraph';
      boss.beamTimer = 1.05;
      boss.beamAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
      boss.beamGrazed = false;
    }
  } else if (boss.beamState === 'telegraph') {
    if (boss.beamTimer <= 0) {
      boss.beamState = 'fire';
      boss.beamTimer = 0.65;
    }
  } else if (boss.beamState === 'fire') {
    boss.beamAngle += dt * 0.52;
    if (boss.beamTimer <= 0) {
      boss.beamState = 'recover';
      boss.beamTimer = 1.2;
    }
  } else if (boss.beamTimer <= 0) {
    boss.beamState = 'idle';
    boss.beamTimer = 1.45;
  }
}

function bounceInArena(enemy) {
  const pad = enemy.radius + 8;
  if (enemy.x < ARENA.left + pad) {
    enemy.x = ARENA.left + pad;
    enemy.vx = Math.abs(enemy.vx);
  } else if (enemy.x > ARENA.right - pad) {
    enemy.x = ARENA.right - pad;
    enemy.vx = -Math.abs(enemy.vx);
  }
  if (enemy.y < ARENA.top + pad) {
    enemy.y = ARENA.top + pad;
    enemy.vy = Math.abs(enemy.vy);
  } else if (enemy.y > ARENA.bottom - pad) {
    enemy.y = ARENA.bottom - pad;
    enemy.vy = -Math.abs(enemy.vy);
  }
}

function clampEnemyInArena(enemy) {
  const pad = enemy.radius + 8;
  enemy.x = Math.max(ARENA.left + pad, Math.min(ARENA.right - pad, enemy.x));
  enemy.y = Math.max(ARENA.top + pad, Math.min(ARENA.bottom - pad, enemy.y));
}

function stepAngle(current, target, maxDelta) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}
