// Risk-reward proximity engine: close-call hull/beam grazing, point-blank execution bonus, and Overdrive charging.

import { PLAYER_CFG, WIRE_CFG } from '../config.js';

export function chargeOverdrive(wire, amount, modeId = 'arcade') {
  wire.overdriveCharge = Math.min(WIRE_CFG.overdriveMax, wire.overdriveCharge + amount * (modeId === 'overdrive' ? 2 : 1));
  wire.overdriveReady = wire.overdriveCharge >= WIRE_CFG.overdriveMax;
}

export const isPointBlankKill = (p, e) => Math.hypot(p.x - e.x, p.y - e.y) <= PLAYER_CFG.pointBlankRadius;

export function evaluateCloseCallGraze(p, e) {
  if (p.invuln > 0 || e.grazeCooldown > 0 || e.spawnTimer > 0) return false;
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  return d > e.radius + PLAYER_CFG.hitboxRadius && d <= e.radius + PLAYER_CFG.grazeRadius;
}

export function computeNearestThreatTelemetry(state) {
  const p = state.player;
  let urgentBeam = null; let nearest = null; let minD = Infinity;
  for (const e of state.enemies) {
    if (e.spawnTimer > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < minD) { minD = d; nearest = e; }
    if ((e.beamState === 'telegraph' || e.beamState === 'fire') && (!urgentBeam || e.beamTimer < urgentBeam.beamTimer)) urgentBeam = e;
  }
  if (urgentBeam) {
    const phase = urgentBeam.beamState === 'fire' ? `FIRING (${urgentBeam.beamTimer.toFixed(2)}s)` : `BEAM IN ${urgentBeam.beamTimer.toFixed(2)}s`;
    return { headline: `${urgentBeam.label} · ${phase}`, urgent: true, distancePx: Math.round(minD) };
  }
  if (nearest) return { headline: `${nearest.label} · ${Math.round(minD)} px${nearest.kind === 'cutter' ? ' (WIRE CUTTER!)' : ''}`, urgent: minD < 155, distancePx: Math.round(minD) };
  return { headline: 'SECTOR CLEAR', urgent: false, distancePx: 999 };
}
