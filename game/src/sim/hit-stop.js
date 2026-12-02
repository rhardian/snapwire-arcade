// Impact freeze-frame hit-stop and directional camera micro-shake state.

export const createHitStopState = () => ({ remaining: 0, lastFreezeFrames: 0, shakeTime: 0, shakeMagnitude: 0, lastEventNote: 'READY' });

export function applyHitStop(hs, seconds, note = '') {
  if (seconds > hs.remaining) { hs.remaining = seconds; hs.lastFreezeFrames = Math.max(1, Math.round(seconds * 60)); }
  if (note) hs.lastEventNote = note;
}

export function applyCameraShake(hs, mag, dur) {
  hs.shakeMagnitude = Math.max(hs.shakeMagnitude, mag);
  hs.shakeTime = Math.max(hs.shakeTime, dur);
}

export function stepHitStop(hs, dt) {
  if (hs.shakeTime > 0) { hs.shakeTime = Math.max(0, hs.shakeTime - dt); if (hs.shakeTime === 0) hs.shakeMagnitude = 0; }
  if (hs.remaining > 0) { hs.remaining = Math.max(0, hs.remaining - dt); return true; }
  return false;
}
