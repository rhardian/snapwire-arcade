// SNAPWIRE Phaser 4.2.1 studio bootstrap: WebGL/Canvas auto, responsive FIT scaling, 4-scene orchestration.

import { CANVAS } from './config.js';
import { createArenaSceneClass } from './scenes/ArenaScene.js';
import { createBootSceneClass } from './scenes/BootScene.js';
import { createCabinetOverlaySceneClass } from './scenes/CabinetOverlayScene.js';
import { createHudSceneClass } from './scenes/HudScene.js';

function launchSnapwire() {
  const Phaser = window.Phaser;
  if (!Phaser) {
    throw new Error('SNAPWIRE: Phaser 4 runtime missing at ./vendor/phaser.min.js');
  }

  const gameConfig = {
    type: Phaser.AUTO,
    parent: 'stage-mount',
    width: CANVAS.width,
    height: CANVAS.height,
    backgroundColor: '#08101f',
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
    scene: [
      createBootSceneClass(),
      createArenaSceneClass(),
      createHudSceneClass(),
      createCabinetOverlaySceneClass(),
    ],
  };

  window.__SNAPWIRE_GAME__ = new Phaser.Game(gameConfig);
}

launchSnapwire();
