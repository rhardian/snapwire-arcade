// SNAPWIRE Phaser 4.2.1 game bootstrap: WebGL/Canvas auto renderer, responsive FIT scaling, and scene orchestration.

import { CANVAS } from './config.js';
import { createArenaSceneClass } from './scenes/ArenaScene.js';
import { createBootSceneClass } from './scenes/BootScene.js';
import { createOverlaySceneClass } from './scenes/OverlayScene.js';

function launchSnapwire() {
  const Phaser = window.Phaser;
  if (!Phaser) {
    throw new Error('SNAPWIRE: Phaser 4 runtime failed to load from ./vendor/phaser.min.js');
  }

  const BootScene = createBootSceneClass();
  const ArenaScene = createArenaSceneClass();
  const OverlayScene = createOverlaySceneClass();

  const gameConfig = {
    type: Phaser.AUTO,
    parent: 'stage-mount',
    width: CANVAS.width,
    height: CANVAS.height,
    backgroundColor: '#060c18',
    antialias: true,
    roundPixels: false,
    render: {
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.NO_CENTER,
      width: CANVAS.width,
      height: CANVAS.height,
    },
    scene: [BootScene, ArenaScene, OverlayScene],
  };

  window.__SNAPWIRE_GAME__ = new Phaser.Game(gameConfig);
}

launchSnapwire();
