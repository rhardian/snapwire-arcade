// Core Snapwire tether geometry: anchor pinning, taut segment distance, tension multiplier, severing, and detonation.

import { ARENA, WIRE_CFG } from '../config.js';

export const WIRE_STATE = Object.freeze({ IDLE: 'idle', FLYING: 'flying', PINNED: 'pinned' });

export function pointToSegmentDistanceSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-4) return { distSq: (px - ax) ** 2 + (py - ay) ** 2, t: 0, cx: ax, cy: ay };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return { distSq: (px - cx) ** 2 + (py - cy) ** 2, t, cx, cy };
}

export function createWireState() {
  return {
    phase: WIRE_STATE.IDLE, anchorX: ARENA.centerX, anchorY: ARENA.centerY, targetX: ARENA.centerX, targetY: ARENA.centerY,
    length: 0, tension: 0, tensionMult: 1.0, age: 0, severCooldown: 0,
    overdriveCharge: 0, overdriveReady: false, taggedIds: new Set(), lastSnapFlash: null, lastSnapSummary: null,
  };
}

export function clampInsideArena(x, y, margin = 28) {
  return { x: Math.max(ARENA.left + margin, Math.min(ARENA.right - margin, x)), y: Math.max(ARENA.top + margin, Math.min(ARENA.bottom - margin, y)) };
}

export function launchAnchor(wire, px, py, aimX, aimY) {
  if (wire.severCooldown > 0) return false;
  let tgt = clampInsideArena(aimX, aimY, 28);
  const dx = tgt.x - px;
  const dy = tgt.y - py;
  const dist = Math.hypot(dx, dy);
  if (dist < 76) {
    const a = dist > 1 ? Math.atan2(dy, dx) : 0;
    tgt = clampInsideArena(px + Math.cos(a) * 230, py + Math.sin(a) * 230, 28);
  }
  wire.phase = WIRE_STATE.FLYING;
  wire.anchorX = px; wire.anchorY = py;
  wire.targetX = tgt.x; wire.targetY = tgt.y;
  wire.age = 0; wire.taggedIds.clear();
  return true;
}

export function stepWire(wire, player, dt) {
  const ev = { pinned: false };
  if (wire.severCooldown > 0) wire.severCooldown = Math.max(0, wire.severCooldown - dt);
  if (wire.lastSnapFlash) {
    wire.lastSnapFlash.timer -= dt;
    if (wire.lastSnapFlash.timer <= 0) wire.lastSnapFlash = null;
  }
  if (wire.phase === WIRE_STATE.IDLE) { wire.length = 0; wire.tension = 0; wire.tensionMult = 1.0; return ev; }

  wire.age += dt;
  if (wire.phase === WIRE_STATE.FLYING) {
    const dx = wire.targetX - wire.anchorX;
    const dy = wire.targetY - wire.anchorY;
    const dist = Math.hypot(dx, dy);
    const travel = WIRE_CFG.anchorSpeed * dt;
    if (dist <= travel || dist <= 2) {
      wire.anchorX = wire.targetX; wire.anchorY = wire.targetY;
      wire.phase = WIRE_STATE.PINNED; ev.pinned = true;
    } else {
      wire.anchorX += (dx / dist) * travel;
      wire.anchorY += (dy / dist) * travel;
    }
  }

  wire.length = Math.hypot(wire.anchorX - player.x, wire.anchorY - player.y);
  const ratio = Math.min(1, Math.max(0, (wire.length - WIRE_CFG.minSnapLength) / WIRE_CFG.optimalLength));
  wire.tension = Math.min(1, ratio * 0.72 + Math.min(0.45, wire.taggedIds.size * 0.11));
  wire.tensionMult = Number((1 + Math.min(1.2, ratio * 1.2)).toFixed(2));
  return ev;
}

export function severWire(wire) {
  const pt = { x: wire.anchorX, y: wire.anchorY };
  wire.phase = WIRE_STATE.IDLE; wire.length = 0; wire.tension = 0; wire.tensionMult = 1.0;
  wire.taggedIds.clear(); wire.severCooldown = WIRE_CFG.severCooldown;
  return pt;
}

export function detonateSnap(wire, player) {
  if (wire.phase === WIRE_STATE.IDLE) return null;
  const ax = player.x; const ay = player.y;
  const bx = wire.anchorX; const by = wire.anchorY;
  const length = Math.hypot(bx - ax, by - ay);
  const overdrive = wire.overdriveReady && length >= WIRE_CFG.minSnapLength;
  const width = overdrive ? WIRE_CFG.overdriveRibbonWidth : WIRE_CFG.snapRibbonWidth;
  const tensionBonus = 1 + Math.min(1.2, Math.max(0, (length - 70) / WIRE_CFG.optimalLength) * 1.2);
  const taggedSnapshot = new Set(wire.taggedIds);

  if (overdrive) { wire.overdriveCharge = 0; wire.overdriveReady = false; }
  wire.phase = WIRE_STATE.IDLE; wire.length = 0; wire.tension = 0; wire.tensionMult = 1.0;
  wire.taggedIds.clear();

  if (length < WIRE_CFG.minSnapLength && taggedSnapshot.size === 0) return null;
  wire.lastSnapFlash = { ax, ay, bx, by, width, overdrive, timer: WIRE_CFG.snapFlashDuration, maxTimer: WIRE_CFG.snapFlashDuration };
  return { ax, ay, bx, by, length, width, overdrive, tensionBonus, taggedSnapshot };
}
