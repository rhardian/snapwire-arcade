// Same-frame 0f keyboard, mouse, and mobile touch input buffer with mode switching and zero-drop discrete triggers.

import { ARENA, CANVAS } from '../config.js';

const PREVENT = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space']);

export function createInputBuffer(canvas) {
  const held = new Set();
  const ptr = { x: ARENA.centerX + 210, y: ARENA.centerY - 30, down: false, active: false, touch: false };
  let qCast = false; let qSnap = false; let qStart = false; let qRestart = false; let qPause = false; let qMute = false;
  let qMode = -1; let spaceHeld = false;

  const mapPtr = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    ptr.x = Math.max(0, Math.min(CANVAS.width, ((cx - r.left) / r.width) * CANVAS.width));
    ptr.y = Math.max(0, Math.min(CANVAS.height, ((cy - r.top) / r.height) * CANVAS.height));
    ptr.active = true;
  };

  const onKeyDown = (e) => {
    const c = e.code;
    if (PREVENT.has(c)) e.preventDefault();
    const fresh = !held.has(c);
    held.add(c);
    if (!fresh) return;
    if (c === 'Space') { spaceHeld = true; qCast = true; qStart = true; }
    else if (c === 'Enter') qStart = true;
    else if (c === 'KeyR') qRestart = true;
    else if (c === 'KeyP' || c === 'Escape') qPause = true;
    else if (c === 'KeyM') qMute = true;
    else if (c === 'ShiftLeft' || c === 'ShiftRight') qSnap = true;
    else if (c >= 'Digit1' && c <= 'Digit4') qMode = Number(c[5]) - 1;
  };

  const onKeyUp = (e) => {
    held.delete(e.code);
    if (e.code === 'Space' && spaceHeld) { spaceHeld = false; qSnap = true; }
  };

  const onPointerMove = (e) => mapPtr(e.clientX, e.clientY);
  const onPointerDown = (e) => {
    mapPtr(e.clientX, e.clientY);
    if (e.pointerType === 'touch') { ptr.touch = true; ptr.down = true; qCast = true; qStart = true; return; }
    if (e.button === 0) { ptr.down = true; qCast = true; }
    else if (e.button === 2) qSnap = true;
  };

  const onPointerUp = (e) => {
    mapPtr(e.clientX, e.clientY);
    if (e.pointerType === 'touch') { ptr.touch = false; if (ptr.down) { ptr.down = false; qSnap = true; } return; }
    if (e.button === 0 && ptr.down) { ptr.down = false; qSnap = true; }
  };

  const onContext = (e) => e.preventDefault();
  const onBlur = () => { held.clear(); ptr.down = false; ptr.touch = false; spaceHeld = false; };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContext);

  return {
    sampleFrame(px = ARENA.centerX, py = ARENA.centerY) {
      let mx = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      let my = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      if (mx === 0 && my === 0 && ptr.touch && Math.hypot(ptr.x - px, ptr.y - py) > 28) { mx = ptr.x - px; my = ptr.y - py; }
      const frame = {
        moveX: mx, moveY: my, aimX: ptr.x, aimY: ptr.y, aimActive: ptr.active,
        wireHeld: ptr.down || spaceHeld, castPressed: qCast, snapPressed: qSnap,
        startPressed: qStart, restartPressed: qRestart, pausePressed: qPause, mutePressed: qMute, modeIndex: qMode,
      };
      qCast = qSnap = qStart = qRestart = qPause = qMute = false;
      qMode = -1;
      return frame;
    },
    triggerStart: () => { qStart = true; },
    triggerRestart: () => { qRestart = true; },
    selectMode: (idx) => { qMode = idx; },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContext);
    },
  };
}
