// Snapwire tether physics: anchor launch, taut segment geometry, tagging, tension, and snap detonation.

import { ARENA, WIRE_CFG } from '../config.js';

export const WIRE_STATE = Object.freeze({
  IDLE: 'idle',
  FLYING: 'flying',
  PINNED: 'pinned',
});

export function pointToSegmentDistanceSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    const ex = px - ax;
    const ey = py - ay;
    return { distSq: ex * ex + ey * ey, t: 0, cx: ax, cy: ay };
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  const ex = px - cx;
  const ey = py - cy;
  return { distSq: ex * ex + ey * ey, t, cx, cy };
}

export function createWireState() {
  return {
    phase: WIRE_STATE.IDLE,
    anchorX: ARENA.centerX,
    anchorY: ARENA.centerY,
    targetX: ARENA.centerX,
    targetY: ARENA.centerY,
    length: 0,
    tension: 0,
    age: 0,
    severCooldown: 0,
    overdriveCharge: 0,
    overdriveReady: false,
    taggedIds: new Set(),
    lastSnapFlash: null,
  };
}

export function clampToArena(x, y, margin = 24) {
  return {
    x: Math.max(ARENA.left + margin, Math.min(ARENA.right - margin, x)),
    y: Math.max(ARENA.top + margin, Math.min(ARENA.bottom - margin, y)),
  };
}

export function launchAnchor(wire, playerX, playerY, aimX, aimY) {
  if (wire.severCooldown > 0) return false;
  const clamped = clampToArena(aimX, aimY, 26);
  const dx = clamped.x - playerX;
  const dy = clamped.y - playerY;
  const dist = Math.hypot(dx, dy);
  let targetX = clamped.x;
  let targetY = clamped.y;
  if (dist < 72) {
    const angle = dist > 1 ? Math.atan2(dy, dx) : 0;
    const pushed = clampToArena(playerX + Math.cos(angle) * 215, playerY + Math.sin(angle) * 215, 26);
    targetX = pushed.x;
    targetY = pushed.y;
  }
  wire.phase = WIRE_STATE.FLYING;
  wire.anchorX = playerX;
  wire.anchorY = playerY;
  wire.targetX = targetX;
  wire.targetY = targetY;
  wire.age = 0;
  wire.taggedIds.clear();
  return true;
}

export function addOverdrive(wire, amount) {
  wire.overdriveCharge = Math.min(WIRE_CFG.overdriveMax, wire.overdriveCharge + amount);
  wire.overdriveReady = wire.overdriveCharge >= WIRE_CFG.overdriveMax;
}

export function stepWire(wire, player, dt) {
  const events = { pinned: false };
  if (wire.severCooldown > 0) {
    wire.severCooldown = Math.max(0, wire.severCooldown - dt);
  }
  if (wire.lastSnapFlash) {
    wire.lastSnapFlash.timer -= dt;
    if (wire.lastSnapFlash.timer <= 0) wire.lastSnapFlash = null;
  }
  if (wire.phase === WIRE_STATE.IDLE) {
    wire.length = 0;
    wire.tension = 0;
    return events;
  }

  wire.age += dt;
  if (wire.phase === WIRE_STATE.FLYING) {
    const dx = wire.targetX - wire.anchorX;
    const dy = wire.targetY - wire.anchorY;
    const dist = Math.hypot(dx, dy);
    const travel = WIRE_CFG.anchorSpeed * dt;
    if (dist <= travel || dist <= 2) {
      wire.anchorX = wire.targetX;
      wire.anchorY = wire.targetY;
      wire.phase = WIRE_STATE.PINNED;
      events.pinned = true;
    } else {
      wire.anchorX += (dx / dist) * travel;
      wire.anchorY += (dy / dist) * travel;
    }
  }

  wire.length = Math.hypot(wire.anchorX - player.x, wire.anchorY - player.y);
  const lengthRatio = Math.min(1, Math.max(0, (wire.length - WIRE_CFG.minSnapLength) / WIRE_CFG.optimalLength));
  const tagBoost = Math.min(0.45, wire.taggedIds.size * 0.11);
  wire.tension = Math.min(1, lengthRatio * 0.75 + tagBoost);
  return events;
}

export function severWire(wire) {
  const point = { x: wire.anchorX, y: wire.anchorY };
  wire.phase = WIRE_STATE.IDLE;
  wire.length = 0;
  wire.tension = 0;
  wire.taggedIds.clear();
  wire.severCooldown = WIRE_CFG.severCooldown;
  return point;
}

export function triggerSnap(wire, player) {
  if (wire.phase === WIRE_STATE.IDLE) return null;
  const ax = player.x;
  const ay = player.y;
  const bx = wire.anchorX;
  const by = wire.anchorY;
  const length = Math.hypot(bx - ax, by - ay);
  const overdrive = wire.overdriveReady && length >= WIRE_CFG.minSnapLength;
  const width = overdrive ? WIRE_CFG.overdriveRibbonWidth : WIRE_CFG.snapRibbonWidth;
  const tensionBonus = 1 + Math.min(1.0, Math.max(0, (length - 80) / WIRE_CFG.optimalLength));
  const taggedSnapshot = new Set(wire.taggedIds);

  if (overdrive) {
    wire.overdriveCharge = 0;
    wire.overdriveReady = false;
  }

  wire.phase = WIRE_STATE.IDLE;
  wire.length = 0;
  wire.tension = 0;
  wire.taggedIds.clear();

  if (length < WIRE_CFG.minSnapLength && taggedSnapshot.size === 0) {
    return null;
  }

  wire.lastSnapFlash = {
    ax,
    ay,
    bx,
    by,
    width,
    overdrive,
    timer: WIRE_CFG.snapFlashDuration,
    maxTimer: WIRE_CFG.snapFlashDuration,
  };

  return {
    ax,
    ay,
    bx,
    by,
    length,
    width,
    overdrive,
    tensionBonus,
    taggedSnapshot,
  };
}
