// Forensic cause-of-death tracker: exact killing hazard, impact vector, safe-edge margin, and next-run tip.

import { ENEMY_CATALOG } from './enemy-roster.js';

export function buildDeathForensics({ enemyKind, label, wave, hazardX, hazardY, hazardRadius, playerX, playerY, chainLost, beamInfo = null }) {
  const spec = enemyKind ? ENEMY_CATALOG[enemyKind] : null;
  const dist = Math.hypot(playerX - hazardX, playerY - hazardY);
  const safeMarginPx = Math.max(4, Math.round(hazardRadius + 8 - Math.min(dist, hazardRadius)));
  const reasonLine = beamInfo?.isBeam
    ? `Crossed locked ${label} corridor (${safeMarginPx} px inside beam edge)`
    : `6 px core clipped ${label} (${safeMarginPx} px past outer safe edge)`;
  const counterTip = spec?.tip ? `NEXT RUN: ${spec.tip}` : 'NEXT RUN: Watch crimson telegraphs and release Snap early';
  return { label, wave, x: hazardX, y: hazardY, radius: hazardRadius, playerX, playerY, chainLost, beam: beamInfo, reasonLine, counterTip, safeMarginPx };
}
