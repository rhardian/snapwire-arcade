// Phaser 4 ArenaScene: WebGL sprite pooling, articulated animations, additive glow, telegraphs, Snapwire plasma, and death highlight.

import { ARENA, CANVAS, PALETTE, PLAYER_CFG, SCREEN, SIM } from '../config.js';
import { ENEMY_KIND } from '../sim/enemies.js';
import { WIRE_STATE } from '../sim/wire.js';
import { stepAttractAutopilot } from '../systems/shots.js';

export function createArenaSceneClass() {
  const Phaser = window.Phaser;

  return class ArenaScene extends Phaser.Scene {
    constructor() {
      super({ key: 'ArenaScene' });
      this.runtime = null;
      this.accumulator = 0;
      this.enemySprites = new Map();
      this.relaySprites = new Map();
      this.shardPool = [];
      this.sparkPool = [];
      this.glowPool = [];
      this.popupPool = [];
      this.shotNotified = false;
    }

    create() {
      this.runtime = this.registry.get('runtime');

      // Baked etched brass & cobalt-steel arena plate
      this.add.image(CANVAS.width * 0.5, CANVAS.height * 0.5, 'arena-floor').setDepth(0);

      // Layered Phaser graphics objects for crisp vector telegraphs, plasma filaments, rings, and reticles
      this.telegraphGfx = this.add.graphics().setDepth(2);
      this.wireGfx = this.add.graphics().setDepth(3);
      this.fxGfx = this.add.graphics().setDepth(6);
      this.deathGfx = this.add.graphics().setDepth(9);

      // Additive glow orb pool (player aura, pylon glow, tagged enemies, boss eye)
      for (let i = 0; i < 36; i += 1) {
        const orb = this.add.image(0, 0, 'glow-orb')
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(4)
          .setVisible(false);
        this.glowPool.push(orb);
      }

      // Shard sprite pool
      for (let i = 0; i < 40; i += 1) {
        const shard = this.add.image(0, 0, 'flux-shard').setScale(0.5).setDepth(5).setVisible(false);
        this.shardPool.push(shard);
      }

      // Spark particle sprite pool (additive WebGL diamond sparks)
      for (let i = 0; i < 160; i += 1) {
        const spark = this.add.image(0, 0, 'spark-diamond')
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(6)
          .setVisible(false);
        this.sparkPool.push(spark);
      }

      // Floating score/graze text popup pool
      for (let i = 0; i < 24; i += 1) {
        const txt = this.add.text(0, 0, '', {
          fontFamily: '"Trebuchet MS", monospace',
          fontSize: '20px',
          fontStyle: '900',
          color: '#fff5c2',
          stroke: '#050912',
          strokeThickness: 6,
        }).setOrigin(0.5).setDepth(8).setVisible(false);
        this.popupPool.push(txt);
      }

      // Pylon anchor articulated layers (rotating brass claws + octagonal core)
      this.pylonClaws = this.add.image(0, 0, 'pylon-claws').setScale(0.6).setDepth(5).setVisible(false);
      this.pylonBase = this.add.image(0, 0, 'pylon-base').setScale(0.58).setDepth(5.2).setVisible(false);

      // Player Striker craft sprite
      this.playerSprite = this.add.image(ARENA.centerX, ARENA.centerY, 'striker-hull').setScale(0.6).setDepth(5.6);

      // Diegetic Snapwire tag pill
      this.wireTagBg = this.add.graphics().setDepth(7.5);
      this.wireTagText = this.add.text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff5c2',
      }).setOrigin(0.5).setDepth(7.6).setVisible(false);

      // Death-cause callout badge on frozen arena
      this.deathTagBg = this.add.graphics().setDepth(9.1);
      this.deathTagText = this.add.text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5).setDepth(9.2).setVisible(false);

      // Render immediately so ?shot= scenes appear crisp on frame 1
      this.syncVisuals();
      this.events.once('postrender', () => {
        if (this.runtime.shotName && !this.shotNotified) {
          this.shotNotified = true;
          document.documentElement.dataset.shotReady = this.runtime.shotName;
        }
      });
    }

    update(_time, deltaMs) {
      const { world, input, shotName } = this.runtime;
      if (shotName) {
        if (!this.shotNotified) {
          this.syncVisuals();
          this.shotNotified = true;
          document.documentElement.dataset.shotReady = shotName;
        }
        return;
      }

      const rawDelta = Math.min(SIM.maxDelta, Math.max(0, deltaMs / 1000));
      this.accumulator += rawDelta;
      const frameInput = input.sampleFrame(world.state.player.x, world.state.player.y);
      let consumedDiscrete = false;

      while (this.accumulator >= SIM.fixedStep) {
        const stepInput = consumedDiscrete
          ? {
              ...frameInput,
              castPressed: false,
              snapPressed: false,
              startPressed: false,
              restartPressed: false,
              pausePressed: false,
              mutePressed: false,
            }
          : frameInput;
        consumedDiscrete = true;

        if (world.state.screen === SCREEN.TITLE) {
          if (stepInput.startPressed) {
            world.step(SIM.fixedStep, stepInput);
          } else {
            stepAttractAutopilot(world, SIM.fixedStep);
            world.state.screen = SCREEN.TITLE;
          }
        } else {
          world.step(SIM.fixedStep, stepInput);
        }

        this.accumulator -= SIM.fixedStep;
      }

      this.syncVisuals();
    }

    syncVisuals() {
      const { state } = this.runtime.world;

      // Micro camera shake during live impacts
      if (state.fx.shakeTime > 0 && state.screen === SCREEN.PLAYING) {
        const mag = state.fx.shakeMagnitude * (state.fx.shakeTime / 0.22);
        this.cameras.main.setScroll(
          Math.sin(state.time * 130) * mag,
          Math.cos(state.time * 113) * mag,
        );
      } else {
        this.cameras.main.setScroll(0, 0);
      }

      this.telegraphGfx.clear();
      this.wireGfx.clear();
      this.fxGfx.clear();
      this.deathGfx.clear();
      this.wireTagBg.clear();
      this.deathTagBg.clear();
      this.wireTagText.setVisible(false);
      this.deathTagText.setVisible(false);

      let glowIndex = 0;
      const pushGlow = (x, y, scale, tint, alpha) => {
        if (glowIndex >= this.glowPool.length) return;
        const orb = this.glowPool[glowIndex++];
        orb.setPosition(x, y).setScale(scale).setTint(tint).setAlpha(alpha).setVisible(true);
      };

      this.drawTelegraphsAndBeams(state);
      this.drawSnapwireAndFlash(state, pushGlow);
      this.syncShards(state, pushGlow);
      this.syncEnemies(state, pushGlow);
      this.syncPylon(state, pushGlow);
      this.syncPlayer(state, pushGlow);
      this.syncRingsAndSparks(state);
      this.syncPopups(state);
      this.drawAimAndDeathReticle(state);

      for (let i = glowIndex; i < this.glowPool.length; i += 1) {
        this.glowPool[i].setVisible(false);
      }
    }

    drawTelegraphsAndBeams(state) {
      const g = this.telegraphGfx;
      for (const enemy of state.enemies) {
        if (enemy.spawnTimer > 0) continue;
        if (enemy.kind !== ENEMY_KIND.LANCER && enemy.kind !== ENEMY_KIND.BOSS) continue;
        if (enemy.beamState !== 'telegraph' && enemy.beamState !== 'fire') continue;

        const angles = enemy.kind === ENEMY_KIND.BOSS ? [enemy.beamAngle, enemy.beamAngle + Math.PI] : [enemy.beamAngle];
        for (const angle of angles) {
          const clampedEnd = clipRayToArena(enemy.x, enemy.y, angle);
          if (enemy.beamState === 'telegraph') {
            const maxT = enemy.kind === ENEMY_KIND.BOSS ? 1.05 : 0.88;
            const urgency = 1 - Math.min(1, enemy.beamTimer / maxT);
            const corridorW = (enemy.kind === ENEMY_KIND.BOSS ? 26 : 18) * (1.25 - urgency * 0.45);
            g.lineStyle(corridorW, PALETTE.threatHex, 0.14 + urgency * 0.22);
            g.lineBetween(enemy.x, enemy.y, clampedEnd.x, clampedEnd.y);

            // Animated marching dashes along laser corridor
            drawDashedLine(g, enemy.x, enemy.y, clampedEnd.x, clampedEnd.y, 16, 10, (state.time * 150) % 26, 2.8, PALETTE.threatHex, 0.95);

            // Stark warning beacon circle along ray
            const wx = enemy.x + Math.cos(angle) * 140;
            const wy = enemy.y + Math.sin(angle) * 140;
            if (wx > ARENA.left + 16 && wx < ARENA.right - 16 && wy > ARENA.top + 16 && wy < ARENA.bottom - 16) {
              g.fillStyle(PALETTE.threatHex, 0.96);
              g.fillCircle(wx, wy, 11);
              g.lineStyle(2, 0xffffff, 0.95);
              g.strokeCircle(wx, wy, 11);
              g.lineStyle(2.8, 0xffffff, 1);
              g.lineBetween(wx, wy - 5, wx, wy + 1);
              g.fillStyle(0xffffff, 1);
              g.fillCircle(wx, wy + 5, 1.8);
            }
          } else {
            const width = enemy.kind === ENEMY_KIND.BOSS ? 28 : 20;
            g.lineStyle(width + 14, PALETTE.threatHex, 0.34);
            g.lineBetween(enemy.x, enemy.y, clampedEnd.x, clampedEnd.y);
            g.lineStyle(width, PALETTE.threatHex, 0.96);
            g.lineBetween(enemy.x, enemy.y, clampedEnd.x, clampedEnd.y);
            g.lineStyle(width * 0.4, 0xfff5f8, 1);
            g.lineBetween(enemy.x, enemy.y, clampedEnd.x, clampedEnd.y);
          }
        }
      }
    }

    drawSnapwireAndFlash(state, pushGlow) {
      const g = this.wireGfx;
      const wire = state.wire;

      // Lingering high-energy snap detonation flash ribbon with smooth rounded caps
      if (wire.lastSnapFlash) {
        const f = wire.lastSnapFlash;
        const alpha = Math.max(0, f.timer / f.maxTimer);
        const tint = f.overdrive ? PALETTE.overdriveHex : PALETTE.wireWarmHex;
        const outerW = f.width * (1.2 - alpha * 0.2);
        const innerW = Math.max(4, f.width * 0.34 * alpha);
        g.lineStyle(outerW, tint, alpha * 0.5);
        g.lineBetween(f.ax, f.ay, f.bx, f.by);
        g.fillStyle(tint, alpha * 0.5);
        g.fillCircle(f.ax, f.ay, outerW * 0.5);
        g.fillCircle(f.bx, f.by, outerW * 0.5);

        g.lineStyle(innerW, 0xffffff, alpha * 0.92);
        g.lineBetween(f.ax, f.ay, f.bx, f.by);
        g.fillStyle(0xffffff, alpha * 0.92);
        g.fillCircle(f.ax, f.ay, innerW * 0.5);
        g.fillCircle(f.bx, f.by, innerW * 0.5);
      }

      if (wire.phase === WIRE_STATE.IDLE) return;

      const ax = state.player.x;
      const ay = state.player.y;
      const bx = wire.anchorX;
      const by = wire.anchorY;
      const dx = bx - ax;
      const dy = by - ay;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) return;

      const nx = -dy / dist;
      const ny = dx / dist;
      const tagged = wire.taggedIds.size;
      const hot = tagged >= 2 || wire.tension > 0.6;
      const mainHex = wire.overdriveReady ? PALETTE.overdriveHex : (hot ? PALETTE.wireWarmHex : PALETTE.wireColdHex);

      // Soft outer energy blast preview corridor
      g.lineStyle(wire.overdriveReady ? 56 : 28, mainHex, wire.overdriveReady ? 0.16 : (tagged > 0 ? 0.2 : 0.11));
      g.lineBetween(ax, ay, bx, by);

      // Dual jagged electric arc strands crackling between Striker and Pylon
      const segments = Math.max(10, Math.min(30, Math.floor(dist / 22)));
      const amp = (wire.overdriveReady ? 10 : 5) + tagged * 1.6;
      for (const strand of [1, -0.6]) {
        g.lineStyle(strand > 0 ? 4.2 : 2.2, strand > 0 ? mainHex : PALETTE.wireHotHex, strand > 0 ? 0.95 : 0.78);
        g.beginPath();
        for (let i = 0; i <= segments; i += 1) {
          const t = i / segments;
          const env = Math.sin(t * Math.PI);
          const jag = (i === 0 || i === segments)
            ? 0
            : Math.sin(t * 31 * strand + state.time * 48) * amp * env * strand;
          const px = ax + dx * t + nx * jag;
          const py = ay + dy * t + ny * jag;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }

      // White-hot taut inner filament
      g.lineStyle(hot || wire.overdriveReady ? 3.2 : 2.2, PALETTE.wireHotHex, 1);
      g.lineBetween(ax, ay, bx, by);

      // Midpoint additive energy bloom
      pushGlow((ax + bx) * 0.5, (ay + by) * 0.5, 0.9 + tagged * 0.18, mainHex, 0.32);

      // Crisp diegetic lock-on badge near wire midpoint
      if (tagged > 0) {
        const mx = Math.max(ARENA.left + 110, Math.min(ARENA.right - 110, (ax + bx) * 0.5 + nx * -30));
        const my = Math.max(ARENA.top + 36, Math.min(ARENA.bottom - 36, (ay + by) * 0.5 + ny * -30));
        const label = wire.overdriveReady ? `OVERDRIVE LOCK ×${tagged}` : `LOCKED ×${tagged} · SNAP!`;
        this.wireTagText.setText(label).setPosition(mx, my).setVisible(true);
        const bw = this.wireTagText.width + 20;
        this.wireTagBg.fillStyle(0x09101f, 0.9);
        this.wireTagBg.fillRoundedRect(mx - bw * 0.5, my - 13, bw, 26, 6);
        this.wireTagBg.lineStyle(2, mainHex, 0.95);
        this.wireTagBg.strokeRoundedRect(mx - bw * 0.5, my - 13, bw, 26, 6);
      }
    }

    syncEnemies(state, pushGlow) {
      const aliveIds = new Set();

      for (const enemy of state.enemies) {
        aliveIds.add(enemy.id);
        let entry = this.enemySprites.get(enemy.id);
        if (!entry) {
          entry = this.createEnemyVisual(enemy);
          this.enemySprites.set(enemy.id, entry);
        }

        const spawning = enemy.spawnTimer > 0;
        const alpha = spawning ? 0.35 + (1 - enemy.spawnTimer / 0.52) * 0.5 : 1;

        if (spawning) {
          const progress = 1 - enemy.spawnTimer / 0.52;
          this.fxGfx.lineStyle(2.4, PALETTE.threatBrightHex, 0.75);
          this.fxGfx.strokeCircle(enemy.x, enemy.y, enemy.radius * (1.9 - progress * 0.9));
        }

        const flashTint = enemy.hitFlash > 0 ? 0xffffff : null;

        if (enemy.kind === ENEMY_KIND.LANCER) {
          const charging = enemy.beamState === 'telegraph' || enemy.beamState === 'fire';
          const spread = charging ? 0.28 + Math.sin(state.time * 28) * 0.05 : 0.05;
          entry.body.setPosition(enemy.x, enemy.y).setRotation(enemy.angle).setAlpha(alpha);
          entry.topProng.setPosition(enemy.x, enemy.y).setRotation(enemy.angle - spread).setAlpha(alpha);
          entry.botProng.setPosition(enemy.x, enemy.y).setRotation(enemy.angle + spread).setAlpha(alpha);
          if (flashTint) {
            entry.body.setTintFill(flashTint);
          } else {
            entry.body.clearTint();
          }
          if (charging) pushGlow(enemy.x, enemy.y, 0.85, PALETTE.lancerHex, 0.5);
        } else if (enemy.kind === ENEMY_KIND.CUTTER) {
          entry.blade.setPosition(enemy.x, enemy.y).setRotation(enemy.spin).setAlpha(alpha);
          entry.hub.setPosition(enemy.x, enemy.y).setRotation(-enemy.spin * 0.35).setAlpha(alpha);
          if (flashTint) entry.blade.setTintFill(flashTint);
          else entry.blade.clearTint();
        } else if (enemy.kind === ENEMY_KIND.BOSS) {
          entry.gear.setPosition(enemy.x, enemy.y).setRotation(enemy.spin).setAlpha(alpha);
          entry.hull.setPosition(enemy.x, enemy.y).setRotation(-enemy.spin * 0.5).setAlpha(alpha);
          if (flashTint) entry.hull.setTintFill(flashTint);
          else entry.hull.clearTint();
          pushGlow(enemy.x, enemy.y, 1.8, PALETTE.threatHex, 0.34);

          // Segmented HP armor ring drawn crisply between gear and hull
          for (let i = 0; i < enemy.maxHp; i += 1) {
            const startA = (i / enemy.maxHp) * Math.PI * 2 - Math.PI * 0.5 + 0.1;
            const endA = ((i + 1) / enemy.maxHp) * Math.PI * 2 - Math.PI * 0.5 - 0.1;
            this.fxGfx.lineStyle(9, i < enemy.hp ? PALETTE.threatHex : 0x263452, i < enemy.hp ? 0.96 : 0.45);
            this.fxGfx.beginPath();
            this.fxGfx.arc(enemy.x, enemy.y, 52, startA, endA, false);
            this.fxGfx.strokePath();
          }

          this.syncBossRelays(enemy, state.time, pushGlow);
        } else {
          entry.main.setPosition(enemy.x, enemy.y).setAlpha(alpha);
          if (enemy.kind === ENEMY_KIND.DRIFTER || enemy.kind === ENEMY_KIND.SPLITTER) {
            entry.main.setRotation(enemy.spin * 0.45);
          } else {
            entry.main.setRotation(enemy.angle);
          }
          if (flashTint) entry.main.setTintFill(flashTint);
          else entry.main.clearTint();
        }

        // Unmistakable golden lock-on bracket + additive glow when tagged on Snapwire
        if (enemy.tagged) {
          drawLockBracket(this.fxGfx, enemy.x, enemy.y, enemy.radius + 10, state.time, PALETTE.wireHotHex);
          pushGlow(enemy.x, enemy.y, 0.92, PALETTE.wireWarmHex, 0.45);
        }
      }

      // Clean up dead enemy sprites
      for (const [id, entry] of this.enemySprites.entries()) {
        if (!aliveIds.has(id)) {
          for (const part of Object.values(entry)) {
            if (part && typeof part.destroy === 'function') part.destroy();
          }
          this.enemySprites.delete(id);
        }
      }

      // Hide boss relays if no boss present
      if (!state.enemies.some((e) => e.kind === ENEMY_KIND.BOSS)) {
        for (const sprite of this.relaySprites.values()) {
          sprite.setVisible(false);
        }
      }
    }

    syncBossRelays(boss, time, pushGlow) {
      if (!boss.relays) return;
      for (const relay of boss.relays) {
        // Conduit tether connecting boss core to relay node
        drawDashedLine(
          this.telegraphGfx,
          boss.x,
          boss.y,
          relay.x,
          relay.y,
          8,
          6,
          (time * 40) % 14,
          relay.alive ? 2.6 : 1.4,
          relay.alive ? (relay.tagged ? PALETTE.wireHotHex : PALETTE.brassBrightHex) : 0x5c759e,
          relay.alive ? 0.72 : 0.3,
        );

        let sprite = this.relaySprites.get(relay.id);
        if (!sprite) {
          sprite = this.add.image(relay.x, relay.y, 'boss-relay').setScale(0.64).setDepth(5.4);
          this.relaySprites.set(relay.id, sprite);
        }
        sprite
          .setVisible(true)
          .setPosition(relay.x, relay.y)
          .setTexture(relay.alive ? 'boss-relay' : 'boss-relay-broken')
          .setRotation(relay.alive ? time * 2.1 : 0);

        if (relay.alive) {
          pushGlow(relay.x, relay.y, relay.tagged ? 0.98 : 0.65, relay.tagged ? PALETTE.wireHotHex : PALETTE.brassBrightHex, relay.tagged ? 0.56 : 0.28);
          if (relay.tagged) {
            drawLockBracket(this.fxGfx, relay.x, relay.y, relay.radius + 10, time, PALETTE.wireHotHex);
          }
        }
      }
    }

    createEnemyVisual(enemy) {
      if (enemy.kind === ENEMY_KIND.LANCER) {
        const topProng = this.add.image(enemy.x, enemy.y, 'enemy-lancer-prong').setScale(0.58).setOrigin(0.45, 0.72).setDepth(5.1);
        const botProng = this.add.image(enemy.x, enemy.y, 'enemy-lancer-prong').setScale(0.58, -0.58).setOrigin(0.45, 0.72).setDepth(5.1);
        const body = this.add.image(enemy.x, enemy.y, 'enemy-lancer-body').setScale(0.58).setDepth(5.2);
        return { topProng, botProng, body };
      }
      if (enemy.kind === ENEMY_KIND.CUTTER) {
        const blade = this.add.image(enemy.x, enemy.y, 'enemy-cutter-blade').setScale(0.6).setDepth(5.1);
        const hub = this.add.image(enemy.x, enemy.y, 'enemy-cutter-hub').setScale(0.6).setDepth(5.2);
        return { blade, hub };
      }
      if (enemy.kind === ENEMY_KIND.BOSS) {
        const gear = this.add.image(enemy.x, enemy.y, 'boss-gear').setScale(0.62).setDepth(4.9);
        const hull = this.add.image(enemy.x, enemy.y, 'boss-hull').setScale(0.62).setDepth(5.2);
        return { gear, hull };
      }
      const keyMap = {
        [ENEMY_KIND.DRIFTER]: 'enemy-drifter',
        [ENEMY_KIND.CHASER]: 'enemy-chaser',
        [ENEMY_KIND.SPLITTER]: 'enemy-splitter',
        [ENEMY_KIND.MINI]: 'enemy-mini',
      };
      const main = this.add.image(enemy.x, enemy.y, keyMap[enemy.kind] || 'enemy-drifter').setScale(0.6).setDepth(5.1);
      return { main };
    }

    syncPylon(state, pushGlow) {
      const wire = state.wire;
      const visible = wire.phase !== WIRE_STATE.IDLE;
      this.pylonClaws.setVisible(visible);
      this.pylonBase.setVisible(visible);
      if (!visible) return;

      this.pylonClaws
        .setPosition(wire.anchorX, wire.anchorY)
        .setRotation(wire.phase === WIRE_STATE.PINNED ? state.time * 1.4 : state.time * 10);
      this.pylonBase.setPosition(wire.anchorX, wire.anchorY);

      const pulse = 24 + Math.sin(state.time * 12) * 4 + wire.tension * 10;
      this.fxGfx.lineStyle(2.2, wire.overdriveReady ? PALETTE.overdriveHex : PALETTE.brassBrightHex, 0.56);
      this.fxGfx.strokeCircle(wire.anchorX, wire.anchorY, pulse);
      pushGlow(wire.anchorX, wire.anchorY, 0.88 + wire.tension * 0.35, wire.overdriveReady ? PALETTE.overdriveHex : PALETTE.wireWarmHex, 0.44);
    }

    syncPlayer(state, pushGlow) {
      const p = state.player;
      const alive = state.screen !== SCREEN.GAME_OVER || p.lives > 0;
      this.playerSprite.setVisible(alive);
      if (!alive) return;

      const od = state.wire.overdriveReady;
      const blink = p.invuln > 0 && Math.floor(state.time * 18) % 2 === 0;

      // Subtle afterimage trail dots
      for (let i = 1; i < p.trail.length; i += 1) {
        const t = 1 - i / p.trail.length;
        this.fxGfx.fillStyle(od ? PALETTE.overdriveHex : PALETTE.playerBodyHex, t * 0.24);
        this.fxGfx.fillCircle(p.trail[i].x, p.trail[i].y, 6.2 * t);
      }

      // Graze halo dashed ring showing exact close-call risk boundary
      drawDashedCircle(
        this.fxGfx,
        p.x,
        p.y,
        PLAYER_CFG.grazeRadius,
        24,
        state.time * 0.5,
        od ? 2.2 : 1.5,
        od ? PALETTE.overdriveHex : PALETTE.playerBodyHex,
        od ? 0.52 : 0.28,
      );

      // Animated luminous dual thruster cones behind Striker (true local interpolation!)
      const flicker = 15 + Math.sin(state.time * 45) * 4.5;
      const cos = Math.cos(p.angle);
      const sin = Math.sin(p.angle);
      for (const side of [-8, 8]) {
        const bx = p.x - cos * 18 - sin * side;
        const by = p.y - sin * 18 + cos * side;
        const tx = p.x - cos * (18 + flicker) - sin * (side * 0.6);
        const ty = p.y - sin * (18 + flicker) + cos * (side * 0.6);
        const mx = bx + (tx - bx) * 0.55;
        const my = by + (ty - by) * 0.55;
        this.fxGfx.lineStyle(5.5, od ? PALETTE.overdriveHex : PALETTE.playerBodyHex, blink ? 0.35 : 0.88);
        this.fxGfx.lineBetween(bx, by, tx, ty);
        this.fxGfx.lineStyle(2.4, 0xffffff, blink ? 0.35 : 0.96);
        this.fxGfx.lineBetween(bx, by, mx, my);
      }

      this.playerSprite
        .setTexture(od ? 'striker-overdrive' : 'striker-hull')
        .setPosition(p.x, p.y)
        .setRotation(p.angle)
        .setAlpha(blink ? 0.4 : 1);

      pushGlow(p.x, p.y, od ? 1.15 : 0.85, od ? PALETTE.overdriveHex : PALETTE.playerBodyHex, od ? 0.46 : 0.28);
    }

    syncShards(state, pushGlow) {
      let idx = 0;
      for (const s of state.shards) {
        if (idx >= this.shardPool.length) break;
        const sprite = this.shardPool[idx++];
        const lifeRatio = Math.max(0, s.life / s.maxLife);
        sprite
          .setPosition(s.x, s.y)
          .setRotation(Math.sin(state.time * 6 + s.x) * 0.28)
          .setScale(0.48 + Math.sin(state.time * 8 + s.y) * 0.04)
          .setVisible(true);

        // Visible countdown decay ring inviting daring pickup dashes
        this.fxGfx.lineStyle(1.8, PALETTE.shardHex, 0.58);
        this.fxGfx.beginPath();
        this.fxGfx.arc(s.x, s.y, s.radius + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * lifeRatio, false);
        this.fxGfx.strokePath();

        if (idx <= 8) pushGlow(s.x, s.y, 0.42, PALETTE.shardHex, 0.26);
      }
      for (let i = idx; i < this.shardPool.length; i += 1) {
        this.shardPool[i].setVisible(false);
      }
    }

    syncRingsAndSparks(state) {
      for (const r of state.fx.rings) {
        const alpha = Math.max(0, r.life / r.maxLife);
        this.fxGfx.lineStyle(Math.max(1, r.lineWidth * alpha), r.tint, alpha * 0.88);
        this.fxGfx.strokeCircle(r.x, r.y, r.radius);
      }

      let sparkIdx = 0;
      for (const p of state.fx.particles) {
        if (sparkIdx >= this.sparkPool.length) break;
        const sp = this.sparkPool[sparkIdx++];
        const alpha = Math.max(0, p.life / p.maxLife);
        sp.setPosition(p.x, p.y)
          .setScale(p.size * (0.45 + alpha * 0.65))
          .setRotation(Math.atan2(p.vy, p.vx) + Math.PI * 0.5)
          .setTint(p.tint)
          .setAlpha(alpha)
          .setVisible(true);
      }
      for (let i = sparkIdx; i < this.sparkPool.length; i += 1) {
        this.sparkPool[i].setVisible(false);
      }
    }

    syncPopups(state) {
      let idx = 0;
      for (const pop of state.fx.popups) {
        if (idx >= this.popupPool.length) break;
        const txt = this.popupPool[idx++];
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
        txt.setText(pop.text)
          .setPosition(pop.x, pop.y)
          .setScale(pop.scale)
          .setColor(pop.color)
          .setAlpha(alpha)
          .setVisible(true);
      }
      for (let i = idx; i < this.popupPool.length; i += 1) {
        this.popupPool[i].setVisible(false);
      }
    }

    drawAimAndDeathReticle(state) {
      // Tactical brass aim reticle when ready to pin
      if (state.screen === SCREEN.PLAYING && state.wire.phase === WIRE_STATE.IDLE) {
        const x = state.aimX;
        const y = state.aimY;
        if (x > ARENA.left && x < ARENA.right && y > ARENA.top && y < ARENA.bottom) {
          const tint = state.wire.severCooldown > 0 ? PALETTE.threatHex : PALETTE.brassBrightHex;
          this.fxGfx.lineStyle(2, tint, 0.82);
          this.fxGfx.strokeCircle(x, y, 12);
          this.fxGfx.lineBetween(x - 18, y, x - 7, y);
          this.fxGfx.lineBetween(x + 7, y, x + 18, y);
          this.fxGfx.lineBetween(x, y - 18, x, y - 7);
          this.fxGfx.lineBetween(x, y + 7, x, y + 18);
        }
      }

      // Explicit cause-of-death targeting reticle frozen on Game Over
      if (state.screen === SCREEN.GAME_OVER && state.deathCause) {
        const d = state.deathCause;
        const g = this.deathGfx;
        if (d.beam && d.beam.isBeam) {
          g.lineStyle(16, PALETTE.threatHex, 0.55);
          g.lineBetween(d.beam.ax, d.beam.ay, d.beam.bx, d.beam.by);
        }
        const pulse = d.radius + 12 + Math.sin(state.time * 8) * 3;
        g.lineStyle(4.5, PALETTE.threatHex, 0.98);
        g.strokeCircle(d.x, d.y, pulse);
        drawDashedCircle(g, d.x, d.y, pulse + 10, 20, state.time * 0.7, 2.4, 0xffffff, 0.9);

        const tagText = `FATAL HIT: ${d.label}`;
        this.deathTagText.setText(tagText);
        const tw = this.deathTagText.width + 22;
        const tx = Math.max(ARENA.left + tw * 0.5 + 12, Math.min(ARENA.right - tw * 0.5 - 12, d.x));
        const ty = d.y > ARENA.centerY ? d.y - pulse - 30 : d.y + pulse + 30;
        this.deathTagBg.fillStyle(0x5b0c22, 0.95);
        this.deathTagBg.fillRoundedRect(tx - tw * 0.5, ty - 15, tw, 30, 6);
        this.deathTagBg.lineStyle(2, PALETTE.threatBrightHex, 1);
        this.deathTagBg.strokeRoundedRect(tx - tw * 0.5, ty - 15, tw, 30, 6);
        this.deathTagText.setPosition(tx, ty).setVisible(true);
      }
    }
  };
}

function drawLockBracket(g, cx, cy, size, time, colorHex) {
  const r = size + Math.sin(time * 22) * 2;
  const c = 8;
  g.lineStyle(3, colorHex, 1);
  // Top-left
  g.lineBetween(cx - r, cy - r + c, cx - r, cy - r);
  g.lineBetween(cx - r, cy - r, cx - r + c, cy - r);
  // Top-right
  g.lineBetween(cx + r - c, cy - r, cx + r, cy - r);
  g.lineBetween(cx + r, cy - r, cx + r, cy - r + c);
  // Bottom-right
  g.lineBetween(cx + r, cy + r - c, cx + r, cy + r);
  g.lineBetween(cx + r, cy + r, cx + r - c, cy + r);
  // Bottom-left
  g.lineBetween(cx - r + c, cy + r, cx - r, cy + r);
  g.lineBetween(cx - r, cy + r, cx - r, cy + r - c);
}

function drawDashedLine(g, x1, y1, x2, y2, dashLen, gapLen, offset, width, colorHex, alpha) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const total = Math.hypot(dx, dy);
  if (total < 1) return;
  const ux = dx / total;
  const uy = dy / total;
  const step = dashLen + gapLen;
  g.lineStyle(width, colorHex, alpha);
  for (let d = -offset; d < total; d += step) {
    const start = Math.max(0, d);
    const end = Math.min(total, d + dashLen);
    if (end > start) {
      g.lineBetween(x1 + ux * start, y1 + uy * start, x1 + ux * end, y1 + uy * end);
    }
  }
}

function drawDashedCircle(g, cx, cy, radius, segments, rotOffset, width, colorHex, alpha) {
  g.lineStyle(width, colorHex, alpha);
  const arcStep = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i += 2) {
    const a0 = rotOffset + i * arcStep;
    const a1 = a0 + arcStep * 0.9;
    g.beginPath();
    g.arc(cx, cy, radius, a0, a1, false);
    g.strokePath();
  }
}

function clipRayToArena(ox, oy, angle) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let tMin = 1500;
  if (dx > 0.0001) tMin = Math.min(tMin, (ARENA.right - 2 - ox) / dx);
  else if (dx < -0.0001) tMin = Math.min(tMin, (ARENA.left + 2 - ox) / dx);
  if (dy > 0.0001) tMin = Math.min(tMin, (ARENA.bottom - 2 - oy) / dy);
  else if (dy < -0.0001) tMin = Math.min(tMin, (ARENA.top + 2 - oy) / dy);
  const dist = Math.max(0, tMin);
  return { x: ox + dx * dist, y: oy + dy * dist };
}
