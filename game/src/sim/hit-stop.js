// Impact freeze-frame hit-stop, directional micro-shake, and live feel telemetry tracker.

export function createHitStopState() {
  return {
    remaining: 0,
    lastFreezeFrames: 0,
    shakeTime: 0,
    shakeMagnitude: 0,
    lastEventNote: '0f SAME-FRAME INPUT · READY TO PIN',
  };
}

export function applyHitStop(hitStop, seconds, note = '') {
  if (seconds > hitStop.remaining) {
    hitStop.remaining = seconds;
    hitStop.lastFreezeFrames = Math.max(1, Math.round(seconds * 60));
  }
  if (note) hitStop.lastEventNote = note;
}

export function applyCameraShake(hitStop, magnitude, duration) {
  hitStop.shakeMagnitude = Math.max(hitStop.shakeMagnitude, magnitude);
  hitStop.shakeTime = Math.max(hitStop.shakeTime, duration);
}

export function stepHitStop(hitStop, dt) {
  if (hitStop.shakeTime > 0) {
    hitStop.shakeTime = Math.max(0, hitStop.shakeTime - dt);
    if (hitStop.shakeTime === 0) hitStop.shakeMagnitude = 0;
  }
  if (hitStop.remaining > 0) {
    hitStop.remaining = Math.max(0, hitStop.remaining - dt);
    return true;
  }
  return false;
}
