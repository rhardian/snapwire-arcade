// Risk-reward proximity engine: close-call hull/beam grazing, point-blank execution bonus, and Overdrive charging.

import { PLAYER_CFG, WIRE_CFG } from '../config.js';

export function chargeOverdrive(wire, amount, modeId = 'arcade') {
  const mult = modeId === 'overdrive' ? 2.0 : 1.0;
  wire.overdriveCharge = Math.min(WIRE_CFG.overdriveMax, wire.overdriveCharge + amount * mult);
  wire.overdriveReady = wire.overdriveCharge >= WIRE_CFG.overdriveMax;
}

export function isPointBlankKill(player, enemy) {
  return Math.hypot(player.x - enemy.x, player.y - enemy.y) <= PLAYER_CFG.pointBlankRadius;
}

export function evaluateCloseCallGraze(player, enemy) {
  if (player.invuln > 0 || enemy.grazeCooldown > 0 || enemy.spawnTimer > 0) return false;
  const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  const lethal = enemy.radius + PLAYER_CFG.hitboxRadius;
  const graze = enemy.radius + PLAYER_CFG.grazeRadius;
  return dist > lethal && dist <= graze;
}

export function computeNearestThreatTelemetry(state) {
  const p = state.player;
  let urgentBeam = null;
  let nearestEnemy = null;
  let nearestDist = Infinity;

  for (const e of state.enemies) {
    if (e.spawnTimer > 0) continue;
    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestEnemy = e;
    }
    if ((e.beamState === 'telegraph' || e.beamState === 'fire') && (!urgentBeam || e.beamTimer < urgentBeam.beamTimer)) {
      urgentBeam = e;
    }
  }

  if (urgentBeam) {
    const phaseText = urgentBeam.beamState === 'fire'
      ? `FIRING (${urgentBeam.beamTimer.toFixed(2)}s)`
      : `BEAM IN ${urgentBeam.beamTimer.toFixed(2)}s`;
    return {
      headline: `${urgentBeam.label} · ${phaseText}`,
      urgent: true,
      distancePx: Math.round(nearestDist),
    };
  }
  if (nearestEnemy) {
    const extra = nearestEnemy.kind === 'cutter' ? ' (WIRE CUTTER!)' : '';
    return {
      headline: `${nearestEnemy.label} · ${Math.round(nearestDist)} px${extra}`,
      urgent: nearestDist < 155,
      distancePx: Math.round(nearestDist),
    };
  }
  return {
    headline: 'SECTOR CLEAR · PREPARING NEXT WAVE',
    urgent: false,
    distancePx: 999,
  };
}
