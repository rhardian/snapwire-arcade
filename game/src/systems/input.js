// Same-frame keyboard, mouse, and mobile touch input controller bound to Phaser's scaled canvas.

import { ARENA, CANVAS } from '../config.js';

const PREVENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'Space',
]);

export function createInputController(canvas) {
  const held = new Set();
  const pointer = {
    x: ARENA.centerX + 200,
    y: ARENA.centerY - 40,
    leftDown: false,
    active: false,
    touchSteer: false,
  };

  let queuedCast = false;
  let queuedSnap = false;
  let queuedStart = false;
  let queuedRestart = false;
  let queuedPause = false;
  let queuedMute = false;
  let spaceHeld = false;

  function mapClientToGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    pointer.x = Math.max(0, Math.min(CANVAS.width, nx * CANVAS.width));
    pointer.y = Math.max(0, Math.min(CANVAS.height, ny * CANVAS.height));
    pointer.active = true;
  }

  function onKeyDown(event) {
    const code = event.code;
    if (PREVENT_KEYS.has(code)) event.preventDefault();
    const firstPress = !held.has(code);
    held.add(code);
    if (!firstPress) return;

    if (code === 'Space') {
      spaceHeld = true;
      queuedCast = true;
      queuedStart = true;
    } else if (code === 'Enter') {
      queuedStart = true;
    } else if (code === 'KeyR') {
      queuedRestart = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      queuedPause = true;
    } else if (code === 'KeyM') {
      queuedMute = true;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      queuedSnap = true;
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    held.delete(code);
    if (code === 'Space' && spaceHeld) {
      spaceHeld = false;
      queuedSnap = true;
    }
  }

  function onPointerMove(event) {
    mapClientToGame(event.clientX, event.clientY);
  }

  function onPointerDown(event) {
    mapClientToGame(event.clientX, event.clientY);
    if (event.pointerType === 'touch') {
      pointer.touchSteer = true;
      pointer.leftDown = true;
      queuedCast = true;
      queuedStart = true;
      return;
    }
    if (event.button === 0) {
      pointer.leftDown = true;
      queuedCast = true;
      queuedStart = true;
    } else if (event.button === 2) {
      queuedSnap = true;
    }
  }

  function onPointerUp(event) {
    mapClientToGame(event.clientX, event.clientY);
    if (event.pointerType === 'touch') {
      pointer.touchSteer = false;
      if (pointer.leftDown) {
        pointer.leftDown = false;
        queuedSnap = true;
      }
      return;
    }
    if (event.button === 0 && pointer.leftDown) {
      pointer.leftDown = false;
      queuedSnap = true;
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    held.clear();
    pointer.leftDown = false;
    pointer.touchSteer = false;
    spaceHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function triggerStart() {
    queuedStart = true;
  }

  function triggerRestart() {
    queuedRestart = true;
  }

  function sampleFrame(playerX = ARENA.centerX, playerY = ARENA.centerY) {
    let moveX = 0;
    let moveY = 0;
    if (held.has('KeyA') || held.has('ArrowLeft')) moveX -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) moveX += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) moveY -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) moveY += 1;

    // On mobile touch drag, gently glide toward touch offset while stretching the wire
    if (moveX === 0 && moveY === 0 && pointer.touchSteer) {
      const dx = pointer.x - playerX;
      const dy = pointer.y - playerY;
      if (Math.hypot(dx, dy) > 28) {
        moveX = dx;
        moveY = dy;
      }
    }

    const snapshot = {
      moveX,
      moveY,
      aimX: pointer.x,
      aimY: pointer.y,
      aimActive: pointer.active,
      wireHeld: pointer.leftDown || spaceHeld,
      castPressed: queuedCast,
      snapPressed: queuedSnap,
      startPressed: queuedStart,
      restartPressed: queuedRestart,
      pausePressed: queuedPause,
      mutePressed: queuedMute,
    };

    queuedCast = false;
    queuedSnap = false;
    queuedStart = false;
    queuedRestart = false;
    queuedPause = false;
    queuedMute = false;
    return snapshot;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return { sampleFrame, triggerStart, triggerRestart, destroy };
}
