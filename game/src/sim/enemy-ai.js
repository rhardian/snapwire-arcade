// Movement, readable telegraphs, wire-severing, Aegis flanking, Weaver trip-lasers, and Mortar reticles for 10 archetypes.

import { ARENA } from '../config.js';
import { ENEMY_CATALOG, ENEMY_KIND, isBossKind } from './enemy-roster.js';
import { WIRE_STATE, pointToSegmentDistanceSq } from './snap-wire.js';

let nextEnemyId = 1;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function resetEnemyIds() {
  nextEnemyId = 1;
}

export function createEnemyUnit(kind, x, y, wave, rng, extra = {}) {
  const spec = ENEMY_CATALOG[kind];
  const speedScale = 1 + Math.min(0.65, (wave - 1) * 0.055);
  const angle = extra.angle ?? rng.range(0, Math.PI * 2);
  const hp = isBossKind(kind) ? spec.hp + Math.floor(Math.max(0, wave - spec.waveIntro) / 15) * 2 : spec.hp;

  const relays = spec.relays
    ? Array.from({ length: spec.relays }, (_, idx) => ({
        id: `relay-${nextEnemyId}-${idx}`, offsetAngle: (idx / spec.relays) * Math.PI * 2,
        alive: true, tagged: false, x, y, radius: 21,
      }))
    : null;

  return {
    id: nextEnemyId++, kind, label: spec.name, beamLabel: spec.beamLabel ?? spec.name,
    x, y, vx: Math.cos(angle) * spec.speed * speedScale, vy: Math.sin(angle) * spec.speed * speedScale,
    radius: spec.radius, baseSpeed: spec.speed * speedScale, score: spec.score, hp, maxHp: hp,
    armored: Boolean(spec.armored), angle, spin: rng.range(0, Math.PI * 2), phase: rng.range(0, Math.PI * 2),
    tagged: false, tagTimer: 0, grazeCooldown: 0, hitFlash: 0, spawnTimer: extra.immediate ? 0 : 0.48,
    beamState: 'idle', beamTimer: kind === ENEMY_KIND.LANCER ? rng.range(1.0, 2.1) : rng.range(1.6, 2.4),
    beamAngle: 0, beamLength: 1440, beamGrazed: false, actionTimer: rng.range(1.8, 3.0), leapTarget: null,
    relays, relayOrbit: isBossKind(kind) ? 132 : 0, relayAngle: 0, relayRegenTimer: 0,
  };
}

export function isBlockedByAegisShield(enemy, snapAx, snapAy, snapBx, snapBy) {
  if (enemy.kind !== ENEMY_KIND.AEGIS) return false;
  const tx = (snapAx + snapBx) * 0.5 - enemy.x;
  const ty = (snapAy + snapBy) * 0.5 - enemy.y;
  const d = Math.hypot(tx, ty) || 1;
  return (tx / d) * Math.cos(enemy.angle) + (ty / d) * Math.sin(enemy.angle) > 0.35;
}

export function stepRegularEnemy(enemy, player, wire, dt, rng, hazards) {
  const result = { severedWire: false, severPoint: null };
  enemy.phase += dt * 3.1;
  if (enemy.grazeCooldown > 0) enemy.grazeCooldown = Math.max(0, enemy.grazeCooldown - dt);
  if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
  if (enemy.spawnTimer > 0) { enemy.spawnTimer = Math.max(0, enemy.spawnTimer - dt); return result; }

  const slow = enemy.tagged ? 0.72 : 1.0;

  if (enemy.kind === ENEMY_KIND.DRIFTER || enemy.kind === ENEMY_KIND.MINE) {
    const sway = Math.sin(enemy.phase * 0.9) * (enemy.kind === ENEMY_KIND.MINE ? 0.6 : 1.35) * dt;
    const c = Math.cos(sway);
    const s = Math.sin(sway);
    const nvx = enemy.vx * c - enemy.vy * s;
    enemy.vy = enemy.vx * s + enemy.vy * c;
    enemy.vx = nvx;
    enemy.x += enemy.vx * slow * dt;
    enemy.y += enemy.vy * slow * dt;
    bounceInArena(enemy);
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
    enemy.spin += dt * 1.4;
  } else if (enemy.kind === ENEMY_KIND.CHASER || enemy.kind === ENEMY_KIND.MINI || enemy.kind === ENEMY_KIND.AEGIS) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const turn = enemy.kind === ENEMY_KIND.MINI ? 5.2 : (enemy.kind === ENEMY_KIND.AEGIS ? 2.1 : 3.2);
    enemy.vx += ((dx / d) * enemy.baseSpeed - enemy.vx) * Math.min(1, turn * dt);
    enemy.vy += ((dy / d) * enemy.baseSpeed - enemy.vy) * Math.min(1, turn * dt);
    enemy.x += enemy.vx * slow * dt;
    enemy.y += enemy.vy * slow * dt;
    clampInArena(enemy);
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.kind === ENEMY_KIND.LANCER) {
    stepLancer(enemy, player, dt, slow);
  } else if (enemy.kind === ENEMY_KIND.CUTTER) {
    stepCutter(enemy, player, wire, dt, slow, result);
  } else if (enemy.kind === ENEMY_KIND.SPLITTER || enemy.kind === ENEMY_KIND.WEAVER) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const perp = enemy.kind === ENEMY_KIND.WEAVER ? 0.65 : 0;
    const gx = (dx / d) * (1 - perp) + (-dy / d) * perp;
    const gy = (dy / d) * (1 - perp) + (dx / d) * perp;
    enemy.vx += (gx * enemy.baseSpeed - enemy.vx) * Math.min(1, 2.0 * dt);
    enemy.vy += (gy * enemy.baseSpeed - enemy.vy) * Math.min(1, 2.0 * dt);
    enemy.x += enemy.vx * slow * dt;
    enemy.y += enemy.vy * slow * dt;
    bounceInArena(enemy);
    enemy.spin -= dt * 1.7;
  } else if (enemy.kind === ENEMY_KIND.HOPPER) {
    stepHopper(enemy, player, dt, slow);
  } else if (enemy.kind === ENEMY_KIND.MORTAR) {
    stepMortar(enemy, player, dt, slow, rng, hazards);
  }
  return result;
}

function stepLancer(enemy, player, dt, slow) {
  enemy.beamTimer -= dt;
  if (enemy.beamState === 'idle') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = d > 320 ? 1 : -0.6;
    enemy.vx = ((dx / d) * pull * 0.55 + (-dy / d) * 0.75) * enemy.baseSpeed;
    enemy.vy = ((dy / d) * pull * 0.55 + (dx / d) * 0.75) * enemy.baseSpeed;
    enemy.x += enemy.vx * slow * dt;
    enemy.y += enemy.vy * slow * dt;
    clampInArena(enemy);
    enemy.angle = Math.atan2(dy, dx);
    if (enemy.beamTimer <= 0) {
      enemy.beamState = 'telegraph'; enemy.beamTimer = 0.88; enemy.beamAngle = Math.atan2(dy, dx); enemy.beamGrazed = false;
    }
  } else if (enemy.beamState === 'telegraph') {
    if (enemy.beamTimer > 0.36) enemy.beamAngle = stepAngle(enemy.beamAngle, Math.atan2(player.y - enemy.y, player.x - enemy.x), dt * 1.35);
    enemy.angle = enemy.beamAngle;
    if (enemy.beamTimer <= 0) { enemy.beamState = 'fire'; enemy.beamTimer = 0.36; }
  } else if (enemy.beamState === 'fire') {
    enemy.angle = enemy.beamAngle;
    if (enemy.beamTimer <= 0) { enemy.beamState = 'recover'; enemy.beamTimer = 0.72; }
  } else if (enemy.beamTimer <= 0) {
    enemy.beamState = 'idle'; enemy.beamTimer = 1.9;
  }
}

function stepCutter(enemy, player, wire, dt, slow, result) {
  enemy.spin += dt * 10.5;
  const hunting = wire.phase === WIRE_STATE.PINNED && wire.length > 74;
  const dx = (hunting ? (player.x + wire.anchorX) * 0.5 : player.x) - enemy.x;
  const dy = (hunting ? (player.y + wire.anchorY) * 0.5 : player.y) - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  const mult = hunting ? 1.15 : 0.92;
  enemy.vx += ((dx / d) * enemy.baseSpeed * mult - enemy.vx) * Math.min(1, 3.6 * dt);
  enemy.vy += ((dy / d) * enemy.baseSpeed * mult - enemy.vy) * Math.min(1, 3.6 * dt);
  enemy.x += enemy.vx * slow * dt;
  enemy.y += enemy.vy * slow * dt;
  clampInArena(enemy);

  if (hunting && wire.age > 0.34 && !enemy.tagged) {
    const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, player.x, player.y, wire.anchorX, wire.anchorY);
    if (seg.t > 0.14 && seg.t < 0.86 && seg.distSq <= (enemy.radius + 5) * (enemy.radius + 5)) {
      result.severedWire = true;
      result.severPoint = { x: seg.cx, y: seg.cy };
    }
  }
}

function stepHopper(enemy, player, dt, slow) {
  enemy.actionTimer -= dt;
  if (enemy.leapTarget) {
    if (enemy.actionTimer <= 0) {
      enemy.x = enemy.leapTarget.x; enemy.y = enemy.leapTarget.y; enemy.leapTarget = null; enemy.actionTimer = 2.2;
    }
    return;
  }
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  enemy.x += (dx / d) * enemy.baseSpeed * 0.45 * slow * dt;
  enemy.y += (dy / d) * enemy.baseSpeed * 0.45 * slow * dt;
  clampInArena(enemy);
  enemy.angle = Math.atan2(dy, dx);
  if (enemy.actionTimer <= 0) {
    const jump = Math.min(210, Math.max(110, d * 0.72));
    enemy.leapTarget = {
      x: clamp(enemy.x + (dx / d) * jump, ARENA.left + 44, ARENA.right - 44),
      y: clamp(enemy.y + (dy / d) * jump, ARENA.top + 44, ARENA.bottom - 44),
    };
    enemy.actionTimer = 0.72;
  }
}

function stepMortar(enemy, player, dt, slow, rng, hazards) {
  enemy.x += enemy.vx * 0.45 * slow * dt;
  enemy.y += enemy.vy * 0.45 * slow * dt;
  bounceInArena(enemy);
  enemy.actionTimer -= dt;
  if (enemy.actionTimer <= 0) {
    enemy.actionTimer = rng.range(2.6, 3.4);
    hazards.push({
      kind: 'mortar', label: 'MORTAR BLAST',
      x: clamp(player.x + rng.range(-52, 52), ARENA.left + 58, ARENA.right - 58),
      y: clamp(player.y + rng.range(-52, 52), ARENA.top + 58, ARENA.bottom - 58),
      radius: 56, timer: 0.95, maxTimer: 0.95, activeBlast: 0,
    });
  }
}

function bounceInArena(e) {
  const pad = e.radius + 10;
  if (e.x < ARENA.left + pad) { e.x = ARENA.left + pad; e.vx = Math.abs(e.vx); }
  else if (e.x > ARENA.right - pad) { e.x = ARENA.right - pad; e.vx = -Math.abs(e.vx); }
  if (e.y < ARENA.top + pad) { e.y = ARENA.top + pad; e.vy = Math.abs(e.vy); }
  else if (e.y > ARENA.bottom - pad) { e.y = ARENA.bottom - pad; e.vy = -Math.abs(e.vy); }
}

function clampInArena(e) {
  const pad = e.radius + 10;
  e.x = clamp(e.x, ARENA.left + pad, ARENA.right - pad);
  e.y = clamp(e.y, ARENA.top + pad, ARENA.bottom - pad);
}

function stepAngle(cur, tgt, maxD) {
  let diff = tgt - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= maxD ? tgt : cur + Math.sign(diff) * maxD;
}
