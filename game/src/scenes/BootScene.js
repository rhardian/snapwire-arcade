// Phaser 4 BootScene: bakes foundry arena & 13-unit studio atlas, builds pure arcade simulation, launches parallel scenes.

import { bakeArenaFloorTexture } from '../assets/atlas-arena.js';
import { bakeUnitSprites } from '../assets/atlas-units.js';
import { createArcadeAudio } from '../audio/arcade-synth.js';
import { createArcadeWorld } from '../sim/arcade-world.js';
import { createInputBuffer } from '../sim/input-buffer.js';
import { stageShotScene } from '../systems/shot-director.js';

export function createBootSceneClass() {
  const Phaser = window.Phaser;

  return class BootScene extends Phaser.Scene {
    constructor() {
      super({ key: 'BootScene' });
    }

    create() {
      bakeArenaFloorTexture(this);
      bakeUnitSprites(this);

      const params = new URLSearchParams(window.location.search);
      const shotName = params.get('shot');
      const parsedSeed = Number(params.get('seed'));
      const seed = Number.isInteger(parsedSeed) && parsedSeed > 0 ? parsedSeed : 42;

      const audio = shotName ? null : createArcadeAudio();
      const world = createArcadeWorld({
        seed,
        persistScore: !shotName,
        audio,
      });

      if (shotName) {
        stageShotScene(shotName, world, seed);
      }

      const input = shotName ? null : createInputBuffer(this.game.canvas);

      this.registry.set('runtime', {
        world,
        audio,
        input,
        shotName,
        seed,
      });

      this.scene.start('ArenaScene');
      this.scene.launch('HudScene');
      this.scene.launch('CabinetOverlayScene');
    }
  };
}
