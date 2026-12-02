// Phaser 4 BootScene: bakes studio sprite atlas textures and initializes decoupled simulation & parallel scenes.

import { bakeStudioAtlas } from '../assets/atlas.js';
import { createArcadeAudio } from '../audio/synth.js';
import { createWorld } from '../sim/world.js';
import { createInputController } from '../systems/input.js';
import { stageShotScene } from '../systems/shots.js';

export function createBootSceneClass() {
  const Phaser = window.Phaser;

  return class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BootScene' });
    }

    create() {
      bakeStudioAtlas(this);

      const params = new URLSearchParams(window.location.search);
      const shotName = params.get('shot');
      const parsedSeed = Number(params.get('seed'));
      const seed = Number.isInteger(parsedSeed) && parsedSeed > 0 ? parsedSeed : 42;

      const audio = shotName ? null : createArcadeAudio();
      const world = createWorld({
        seed,
        persistScore: !shotName,
        audio,
      });

      if (shotName) {
        stageShotScene(shotName, world, seed);
      }

      const input = shotName ? null : createInputController(this.game.canvas);

      const runtime = {
        world,
        audio,
        input,
        shotName,
        seed,
      };
      this.registry.set('runtime', runtime);

      this.scene.start('ArenaScene');
      this.scene.launch('OverlayScene');
    }
  };
}
