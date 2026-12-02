// Phaser 4 ArenaScene: Sunlit Workshop renderer with inked Snapwire plasma, 0.78x bold automatons, crimson telegraphs & death forensics.

import { ARENA, CANVAS, PALETTE, PLAYER_CFG, SCREEN, SIM } from '../config.js';
import { getBossBeamAngles } from '../sim/boss-ai.js';
import { ENEMY_KIND, isBossKind } from '../sim/enemy-roster.js';
import { WIRE_STATE } from '../sim/snap-wire.js';
import { stepAttractAutopilot } from '../systems/shot-director.js';

const KEY_MAP = {
  [ENEMY_KIND.DRIFTER]: 'enemy-drifter',
  [ENEMY_KIND.CHASER]: 'enemy-chaser',
  [ENEMY_KIND.SPLITTER]: 'enemy-splitter',
  [ENEMY_KIND.AEGIS]: 'enemy-aegis',
  [ENEMY_KIND.WEAVER]: 'enemy-weaver',
  [ENEMY_KIND.MINE]: 'enemy-mine',
  [ENEMY_KIND.HOPPER]: 'enemy-hopper',
  [ENEMY_KIND.MORTAR]: 'enemy-mortar',
  [ENEMY_KIND.MINI]: 'enemy-mini',
};

export function createArenaSceneClass() {
  const Phaser = window.Phaser;

  return class ArenaScene extends Phaser.Scene {
    constructor() {
      super({ key: 'ArenaScene' });
      this.runtime = null;
      this.accumulator = 0;
      this.enemySprites = new Map();
      this.relaySprites = new Map();
      this.shadowPool = [];
      this.shardPool = [];
      this.sparkPool = [];
      this.glowPool = [];
      this.popupPool = [];
      this.beamTagPool = [];
      this.shotNotified = false;
    }

    create() {
      this.runtime = this.registry.get('runtime');
      this.add.image(CANVAS.width * 0.5, CANVAS.height * 0.5, 'arena-floor').setDepth(0);

      this.telegraphGfx = this.add.graphics().setDepth(2);
      this.wireGfx = this.add.graphics().setDepth(3);
      this.fxGfx = this.add.graphics().setDepth(6);
      this.deathGfx = this.add.graphics().setDepth(9);

      for (let i = 0; i < 48; i += 1) this.shadowPool.push(this.add.image(0, 0, 'drop-shadow').setDepth(1.5).setVisible(false));
      for (let i = 0; i < 42; i += 1) this.glowPool.push(this.add.image(0, 0, 'glow-orb').setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setVisible(false));
      for (let i = 0; i < 44; i += 1) this.shardPool.push(this.add.image(0, 0, 'flux-shard').setScale(0.64).setDepth(5).setVisible(false));
      for (let i = 0; i < 180; i += 1) this.sparkPool.push(this.add.image(0, 0, 'spark-diamond').setDepth(6.2).setVisible(false));

      for (let i = 0; i < 24; i += 1) {
        this.popupPool.push(this.add.text(0, 0, '', {
          fontFamily: '"Trebuchet MS", sans-serif', fontSize: '24px', fontStyle: '900',
          color: '#fff8cf', stroke: PALETTE.ink, strokeThickness: 7,
        }).setOrigin(0.5).setDepth(8).setVisible(false));
      }

      for (let i = 0; i < 8; i += 1) {
        this.beamTagPool.push(this.add.text(0, 0, '', {
          fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
          color: '#fffaf0', backgroundColor: '#b8102c', padding: { x: 7, y: 3 },
        }).setOrigin(0.5).setDepth(7.4).setVisible(false));
      }

      this.pylonClaws = this.add.image(0, 0, 'pylon-claws').setScale(0.76).setDepth(5.2).setVisible(false);
      this.pylonBase = this.add.image(0, 0, 'pylon-base').setScale(0.74).setDepth(5.4).setVisible(false);
      this.playerSprite = this.add.image(ARENA.centerX, ARENA.centerY, 'striker-hull').setScale(0.76).setDepth(5.8);

      this.wireTagBg = this.add.graphics().setDepth(7.5);
      this.wireTagText = this.add.text(0, 0, '', { fontFamily: '"Trebuchet MS", monospace', fontSize: '15px', fontStyle: '900', color: PALETTE.ink }).setOrigin(0.5).setDepth(7.6).setVisible(false);

      this.deathTagBg = this.add.graphics().setDepth(9.1);
      this.deathTagText = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#fffaf0' }).setOrigin(0.5).setDepth(9.2).setVisible(false);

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

      this.accumulator += Math.min(SIM.maxDelta, Math.max(0, deltaMs / 1000));
      const frameInput = input.sampleFrame(world.state.player.x, world.state.player.y);
      let consumed = false;

      while (this.accumulator >= SIM.fixedStep) {
        const stepIn = consumed
          ? { ...frameInput, castPressed: false, snapPressed: false, startPressed: false, restartPressed: false, pausePressed: false, mutePressed: false, modeIndex: -1 }
          : frameInput;
        consumed = true;
        if (world.state.screen === SCREEN.TITLE) {
          if (stepIn.startPressed || stepIn.modeIndex >= 0) world.step(SIM.fixedStep, stepIn);
          else { stepAttractAutopilot(world, SIM.fixedStep); world.state.screen = SCREEN.TITLE; }
        } else {
          world.step(SIM.fixedStep, stepIn);
        }
        this.accumulator -= SIM.fixedStep;
      }
      this.syncVisuals();
    }

    syncVisuals() {
      const { state } = this.runtime.world;
      if (state.hitStop.shakeTime > 0 && state.screen === SCREEN.PLAYING) {
        const mag = state.hitStop.shakeMagnitude * (state.hitStop.shakeTime / 0.24);
        this.cameras.main.setScroll(Math.sin(state.time * 130) * mag, Math.cos(state.time * 113) * mag);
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

      let shadowIdx = 0;
      const pushShadow = (x, y, sx, sy, alpha = 0.72) => {
        if (shadowIdx < this.shadowPool.length) this.shadowPool[shadowIdx++].setPosition(x + 6, y + 14).setScale(sx, sy).setAlpha(alpha).setVisible(true);
      };

      let glowIdx = 0;
      const pushGlow = (x, y, scale, tint, alpha) => {
        if (glowIdx < this.glowPool.length) this.glowPool[glowIdx++].setPosition(x, y).setScale(scale).setTint(tint).setAlpha(alpha).setVisible(true);
      };

      let tagIdx = 0;
      const pushTag = (x, y, text) => {
        if (tagIdx >= this.beamTagPool.length) return;
        const cx = Math.max(ARENA.left + 76, Math.min(ARENA.right - 76, x));
        const cy = Math.max(ARENA.top + 28, Math.min(ARENA.bottom - 24, y));
        this.beamTagPool[tagIdx++].setText(text).setPosition(cx, cy).setVisible(true);
      };

      this.drawTelegraphsAndHazards(state, pushTag);
      this.drawSnapwireAndFlash(state, pushGlow);
      this.syncShards(state);
      this.syncEnemies(state, pushShadow, pushGlow, pushTag);
      this.syncPylon(state, pushShadow, pushGlow);
      this.syncPlayer(state, pushShadow, pushGlow);
      this.syncRingsAndSparks(state);
      this.syncPopups(state);
      this.drawAimAndDeathForensics(state);

      for (let i = shadowIdx; i < this.shadowPool.length; i += 1) this.shadowPool[i].setVisible(false);
      for (let i = glowIdx; i < this.glowPool.length; i += 1) this.glowPool[i].setVisible(false);
      for (let i = tagIdx; i < this.beamTagPool.length; i += 1) this.beamTagPool[i].setVisible(false);
    }

    drawTelegraphsAndHazards(state, pushTag) {
      const g = this.telegraphGfx;
      const weavers = state.enemies.filter((e) => e.kind === ENEMY_KIND.WEAVER && e.spawnTimer <= 0);
      if (weavers.length >= 2) {
        g.lineStyle(11, PALETTE.inkHex, 0.72).lineBetween(weavers[0].x, weavers[0].y, weavers[1].x, weavers[1].y);
        g.lineStyle(6, PALETTE.threatHex, 1).lineBetween(weavers[0].x, weavers[0].y, weavers[1].x, weavers[1].y);
        g.lineStyle(2, 0xffffff, 0.95).lineBetween(weavers[0].x, weavers[0].y, weavers[1].x, weavers[1].y);
      }

      for (const h of state.hazards) {
        if (h.activeBlast > 0) {
          g.fillStyle(PALETTE.threatHex, 0.5).fillCircle(h.x, h.y, h.radius);
          g.lineStyle(4.5, PALETTE.inkHex, 1).strokeCircle(h.x, h.y, h.radius);
        } else {
          const pct = 1 - Math.max(0, h.timer / h.maxTimer);
          g.fillStyle(PALETTE.threatHex, 0.16 + pct * 0.26).fillCircle(h.x, h.y, h.radius * pct);
          g.lineStyle(3.2, PALETTE.threatHex, 1).strokeCircle(h.x, h.y, h.radius);
          if (state.screen === SCREEN.PLAYING) pushTag(h.x, h.y - h.radius - 14, `BLAST ${h.timer.toFixed(2)}s`);
        }
      }

      for (const enemy of state.enemies) {
        if (enemy.spawnTimer > 0) continue;
        if (enemy.kind === ENEMY_KIND.HOPPER && enemy.leapTarget) {
          g.lineStyle(3, PALETTE.threatHex, 0.95).strokeCircle(enemy.leapTarget.x, enemy.leapTarget.y, 28);
          drawDashedLine(g, enemy.x, enemy.y, enemy.leapTarget.x, enemy.leapTarget.y, 10, 8, 0, 2.8, PALETTE.threatHex, 0.85);
        }
        if (enemy.kind !== ENEMY_KIND.LANCER && !isBossKind(enemy.kind)) continue;
        if (enemy.beamState !== 'telegraph' && enemy.beamState !== 'fire') continue;

        const boss = isBossKind(enemy.kind);
        const angles = boss ? getBossBeamAngles(enemy) : [enemy.beamAngle];
        angles.forEach((angle, idx) => {
          const end = clipRayToArena(enemy.x, enemy.y, angle);
          if (enemy.beamState === 'telegraph') {
            const urgency = 1 - Math.min(1, enemy.beamTimer / (boss ? 1.05 : 0.88));
            g.lineStyle((boss ? 28 : 22) * (1.2 - urgency * 0.35), PALETTE.threatHex, 0.22 + urgency * 0.22).lineBetween(enemy.x, enemy.y, end.x, end.y);
            drawDashedLine(g, enemy.x, enemy.y, end.x, end.y, 18, 10, (state.time * 160) % 28, 4.2, PALETTE.threatHex, 1);
            const wx = enemy.x + Math.cos(angle) * 148;
            const wy = enemy.y + Math.sin(angle) * 148;
            if (wx > ARENA.left + 26 && wx < ARENA.right - 26 && wy > ARENA.top + 26 && wy < ARENA.bottom - 26) {
              g.fillStyle(PALETTE.threatHex, 1).fillCircle(wx, wy, 13);
              g.lineStyle(3, PALETTE.inkHex, 1).strokeCircle(wx, wy, 13);
              g.lineStyle(3.2, 0xffffff, 1).lineBetween(wx, wy - 6, wx, wy + 1);
              g.fillStyle(0xffffff, 1).fillCircle(wx, wy + 6, 2);
              if (idx === 0 && state.screen === SCREEN.PLAYING) pushTag(wx, wy - 26, `BEAM ${enemy.beamTimer.toFixed(2)}s`);
            }
          } else {
            // Bold comic-inked crimson laser beam that seizes the eye on sunlit parchment!
            const w = boss ? 32 : 24;
            g.lineStyle(w + 10, PALETTE.inkHex, 0.88).lineBetween(enemy.x, enemy.y, end.x, end.y);
            g.lineStyle(w, PALETTE.threatBrightHex, 1).lineBetween(enemy.x, enemy.y, end.x, end.y);
            g.lineStyle(w * 0.42, 0xffffff, 1).lineBetween(enemy.x, enemy.y, end.x, end.y);
          }
        });
      }
    }

    drawSnapwireAndFlash(state, pushGlow) {
      const g = this.wireGfx;
      const wire = state.wire;

      if (wire.lastSnapFlash) {
        const f = wire.lastSnapFlash;
        const alpha = Math.max(0, f.timer / f.maxTimer);
        const tint = f.overdrive ? PALETTE.overdriveBrightHex : PALETTE.wireWarmHex;
        const outerW = f.width * (1.22 - alpha * 0.18);
        const innerW = Math.max(6, f.width * 0.4 * alpha);
        g.lineStyle(outerW + 8, PALETTE.inkHex, alpha * 0.55).lineBetween(f.ax, f.ay, f.bx, f.by);
        g.lineStyle(outerW, tint, alpha * 0.82).lineBetween(f.ax, f.ay, f.bx, f.by);
        g.fillStyle(tint, alpha * 0.82).fillCircle(f.ax, f.ay, outerW * 0.5).fillCircle(f.bx, f.by, outerW * 0.5);
        g.lineStyle(innerW, 0xffffff, alpha * 0.96).lineBetween(f.ax, f.ay, f.bx, f.by);
        g.fillStyle(0xffffff, alpha * 0.96).fillCircle(f.ax, f.ay, innerW * 0.5).fillCircle(f.bx, f.by, innerW * 0.5);
      }

      if (wire.phase === WIRE_STATE.IDLE) return;
      const ax = state.player.x; const ay = state.player.y;
      const bx = wire.anchorX; const by = wire.anchorY;
      const dx = bx - ax; const dy = by - ay;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) return;

      const nx = -dy / dist; const ny = dx / dist;
      const tagged = wire.taggedIds.size;
      const hot = tagged >= 2 || wire.tension > 0.55;
      const mainHex = wire.overdriveReady ? PALETTE.overdriveHex : (hot ? PALETTE.wireWarmHex : PALETTE.wireColdHex);

      // Soft snap corridor preview + crisp dark-ink plasma casing so golden arcs pop on bright sunlit floor!
      g.lineStyle(wire.overdriveReady ? 56 : 34, mainHex, wire.overdriveReady ? 0.2 : (tagged > 0 ? 0.18 : 0.11)).lineBetween(ax, ay, bx, by);
      g.lineStyle(13, PALETTE.inkHex, 0.84).lineBetween(ax, ay, bx, by);

      const segs = Math.max(10, Math.min(32, Math.floor(dist / 20)));
      const amp = (wire.overdriveReady ? 12 : 6.5) + tagged * 1.6;
      const drawArc = (strand, lw, col, alpha) => {
        g.lineStyle(lw, col, alpha).beginPath();
        for (let i = 0; i <= segs; i += 1) {
          const t = i / segs;
          const jag = (i === 0 || i === segs) ? 0 : Math.sin(t * 31 * strand + state.time * 48) * amp * Math.sin(t * Math.PI) * strand;
          const px = ax + dx * t + nx * jag; const py = ay + dy * t + ny * jag;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.strokePath();
      };
      for (const strand of [1, -0.62]) {
        drawArc(strand, strand > 0 ? 6.5 : 3.4, strand > 0 ? PALETTE.inkHex : mainHex, 0.95);
        drawArc(strand, strand > 0 ? 4.2 : 2.4, strand > 0 ? mainHex : PALETTE.wireHotHex, 1);
      }

      g.lineStyle(4.2, 0xffffff, 1).lineBetween(ax, ay, bx, by);
      pushGlow((ax + bx) * 0.5, (ay + by) * 0.5, 1.0 + tagged * 0.18, mainHex, 0.28);

      if (tagged > 0 && state.screen === SCREEN.PLAYING) {
        const mx = Math.max(ARENA.left + 160, Math.min(ARENA.right - 160, (ax + bx) * 0.5 + nx * -58));
        const my = Math.max(ARENA.top + 70, Math.min(ARENA.bottom - 38, (ay + by) * 0.5 + ny * -58));
        const rankTag = ['', 'SNAP', 'DOUBLE', 'TRIPLE', 'QUAD', 'MEGA'][Math.min(5, tagged)];
        const label = wire.overdriveReady ? `OVERDRIVE LOCK ×${tagged} · RELEASE!` : `LOCKED ×${tagged} (${rankTag}) · RELEASE TO SNAP!`;
        this.wireTagText.setText(label).setPosition(mx, my).setVisible(true);
        const bw = this.wireTagText.width + 26;
        this.wireTagBg.fillStyle(PALETTE.inkHex, 0.32).fillRoundedRect(mx - bw * 0.5 + 3, my - 12, bw, 30, 7);
        this.wireTagBg.fillStyle(wire.overdriveReady ? PALETTE.overdriveBrightHex : PALETTE.brassBrightHex, 1).fillRoundedRect(mx - bw * 0.5, my - 15, bw, 30, 7);
        this.wireTagBg.lineStyle(2.8, PALETTE.inkHex, 1).strokeRoundedRect(mx - bw * 0.5, my - 15, bw, 30, 7);
      }
    }

    syncEnemies(state, pushShadow, pushGlow, pushTag) {
      const aliveIds = new Set();
      for (const enemy of state.enemies) {
        aliveIds.add(enemy.id);
        let entry = this.enemySprites.get(enemy.id);
        if (!entry) {
          entry = this.createEnemyVisual(enemy);
          this.enemySprites.set(enemy.id, entry);
        }

        const spawning = enemy.spawnTimer > 0;
        const alpha = spawning ? 0.42 + (1 - enemy.spawnTimer / 0.48) * 0.5 : 1;
        if (spawning) {
          this.fxGfx.lineStyle(3, PALETTE.threatHex, 0.85).strokeCircle(enemy.x, enemy.y, enemy.radius * (1.9 - (1 - enemy.spawnTimer / 0.48) * 0.9));
        } else {
          const sh = isBossKind(enemy.kind) ? 1.8 : 0.82;
          pushShadow(enemy.x, enemy.y, sh, sh * 0.72, isBossKind(enemy.kind) ? 0.85 : 0.72);
        }

        const flash = enemy.hitFlash > 0;
        if (enemy.kind === ENEMY_KIND.LANCER) {
          const charging = enemy.beamState === 'telegraph' || enemy.beamState === 'fire';
          const spread = charging ? 0.32 + Math.sin(state.time * 28) * 0.05 : 0.06;
          entry.body.setPosition(enemy.x, enemy.y).setRotation(enemy.angle).setAlpha(alpha);
          entry.topProng.setPosition(enemy.x, enemy.y).setRotation(enemy.angle - spread).setAlpha(alpha);
          entry.botProng.setPosition(enemy.x, enemy.y).setRotation(enemy.angle + spread).setAlpha(alpha);
          if (flash) entry.body.setTintFill(0xffffff); else entry.body.clearTint();
          if (charging) pushGlow(enemy.x, enemy.y, 1.0, PALETTE.threatHex, 0.36);
        } else if (enemy.kind === ENEMY_KIND.CUTTER) {
          entry.blade.setPosition(enemy.x, enemy.y).setRotation(enemy.spin).setAlpha(alpha);
          entry.hub.setPosition(enemy.x, enemy.y).setRotation(-enemy.spin * 0.35).setAlpha(alpha);
          if (flash) entry.blade.setTintFill(0xffffff); else entry.blade.clearTint();
          if (state.screen === SCREEN.PLAYING && state.wire.phase === WIRE_STATE.PINNED && !enemy.tagged) {
            pushTag(enemy.x, enemy.y - 44, 'WIRE CUTTER!');
          }
        } else if (isBossKind(enemy.kind)) {
          if (entry.gear) entry.gear.setPosition(enemy.x, enemy.y).setRotation(enemy.spin).setAlpha(alpha);
          entry.hull.setPosition(enemy.x, enemy.y).setRotation(entry.gear ? -enemy.spin * 0.5 : enemy.spin * 0.45).setAlpha(alpha);
          if (flash) entry.hull.setTintFill(0xffffff); else entry.hull.clearTint();

          for (let i = 0; i < enemy.maxHp; i += 1) {
            const a0 = (i / enemy.maxHp) * Math.PI * 2 - Math.PI * 0.5 + 0.09;
            const a1 = ((i + 1) / enemy.maxHp) * Math.PI * 2 - Math.PI * 0.5 - 0.09;
            this.fxGfx.lineStyle(11, i < enemy.hp ? PALETTE.threatHex : 0x453528, i < enemy.hp ? 1 : 0.45)
              .beginPath().arc(enemy.x, enemy.y, 68, a0, a1, false).strokePath();
          }
          this.syncBossRelays(enemy, state.time, pushShadow);
        } else {
          const spinOnly = enemy.kind === ENEMY_KIND.SPLITTER || enemy.kind === ENEMY_KIND.MINE || enemy.kind === ENEMY_KIND.WEAVER;
          entry.main.setPosition(enemy.x, enemy.y).setRotation(spinOnly ? enemy.spin * 0.45 : enemy.angle).setAlpha(alpha);
          if (flash) entry.main.setTintFill(0xffffff); else entry.main.clearTint();
        }

        if (enemy.tagged) {
          drawLockBracket(this.fxGfx, enemy.x, enemy.y, enemy.radius + 14, state.time);
        }
      }

      for (const [id, entry] of this.enemySprites.entries()) {
        if (!aliveIds.has(id)) {
          for (const part of Object.values(entry)) if (part && part.destroy) part.destroy();
          this.enemySprites.delete(id);
        }
      }
      if (!state.enemies.some((e) => isBossKind(e.kind))) {
        for (const s of this.relaySprites.values()) s.setVisible(false);
      }
    }

    syncBossRelays(boss, time, pushShadow) {
      if (!boss.relays) return;
      for (const r of boss.relays) {
        drawDashedLine(
          this.telegraphGfx, boss.x, boss.y, r.x, r.y, 9, 6, (time * 45) % 15,
          r.alive ? 3.5 : 1.6, r.alive ? (r.tagged ? PALETTE.threatHex : PALETTE.inkHex) : 0x7c674f, r.alive ? 0.72 : 0.35,
        );
        let sprite = this.relaySprites.get(r.id);
        if (!sprite) {
          sprite = this.add.image(r.x, r.y, 'boss-relay').setScale(0.76).setDepth(5.5);
          this.relaySprites.set(r.id, sprite);
        }
        sprite.setVisible(true).setPosition(r.x, r.y).setTexture(r.alive ? 'boss-relay' : 'boss-relay-broken').setRotation(r.alive ? time * 2.1 : 0);
        if (r.alive) {
          pushShadow(r.x, r.y, 0.62, 0.44, 0.64);
          if (r.tagged) drawLockBracket(this.fxGfx, r.x, r.y, r.radius + 13, time);
        }
      }
    }

    createEnemyVisual(enemy) {
      if (enemy.kind === ENEMY_KIND.LANCER) {
        return {
          topProng: this.add.image(enemy.x, enemy.y, 'enemy-lancer-prong').setScale(0.76).setOrigin(0.45, 0.72).setDepth(5.1),
          botProng: this.add.image(enemy.x, enemy.y, 'enemy-lancer-prong').setScale(0.76, -0.76).setOrigin(0.45, 0.72).setDepth(5.1),
          body: this.add.image(enemy.x, enemy.y, 'enemy-lancer-body').setScale(0.76).setDepth(5.2),
        };
      }
      if (enemy.kind === ENEMY_KIND.CUTTER) {
        return {
          blade: this.add.image(enemy.x, enemy.y, 'enemy-cutter-blade').setScale(0.76).setDepth(5.1),
          hub: this.add.image(enemy.x, enemy.y, 'enemy-cutter-hub').setScale(0.76).setDepth(5.2),
        };
      }
      if (enemy.kind === ENEMY_KIND.BOSS_WARDEN) {
        return {
          gear: this.add.image(enemy.x, enemy.y, 'boss-gear').setScale(0.8).setDepth(4.9),
          hull: this.add.image(enemy.x, enemy.y, 'boss-hull').setScale(0.8).setDepth(5.2),
        };
      }
      if (enemy.kind === ENEMY_KIND.BOSS_SERAPH) return { hull: this.add.image(enemy.x, enemy.y, 'boss-seraph').setScale(0.8).setDepth(5.2) };
      if (enemy.kind === ENEMY_KIND.BOSS_HYDRA) return { hull: this.add.image(enemy.x, enemy.y, 'boss-hydra').setScale(0.8).setDepth(5.2) };
      return { main: this.add.image(enemy.x, enemy.y, KEY_MAP[enemy.kind] || 'enemy-drifter').setScale(0.76).setDepth(5.1) };
    }

    syncPylon(state, pushShadow, pushGlow) {
      const wire = state.wire;
      const visible = wire.phase !== WIRE_STATE.IDLE;
      this.pylonClaws.setVisible(visible);
      this.pylonBase.setVisible(visible);
      if (!visible) return;
      pushShadow(wire.anchorX, wire.anchorY, 0.76, 0.54, 0.72);
      this.pylonClaws.setPosition(wire.anchorX, wire.anchorY).setRotation(wire.phase === WIRE_STATE.PINNED ? state.time * 1.4 : state.time * 10);
      this.pylonBase.setPosition(wire.anchorX, wire.anchorY);
      this.fxGfx.lineStyle(3, wire.overdriveReady ? PALETTE.overdriveHex : PALETTE.inkHex, 0.65)
        .strokeCircle(wire.anchorX, wire.anchorY, 32 + Math.sin(state.time * 12) * 4 + wire.tension * 10);
      pushGlow(wire.anchorX, wire.anchorY, 0.9, wire.overdriveReady ? PALETTE.overdriveBrightHex : PALETTE.wireWarmHex, 0.35);
    }

    syncPlayer(state, pushShadow, pushGlow) {
      const p = state.player;
      const alive = state.screen !== SCREEN.GAME_OVER || p.lives > 0;
      this.playerSprite.setVisible(alive);
      if (!alive) return;

      const od = state.wire.overdriveReady;
      const blink = p.invuln > 0 && Math.floor(state.time * 18) % 2 === 0;
      pushShadow(p.x, p.y, 0.84, 0.58, blink ? 0.3 : 0.76);

      for (let i = 1; i < p.trail.length; i += 1) {
        const t = 1 - i / p.trail.length;
        this.fxGfx.fillStyle(od ? PALETTE.overdriveHex : PALETTE.playerBodyHex, t * 0.28).fillCircle(p.trail[i].x, p.trail[i].y, 8 * t);
      }

      drawDashedCircle(this.fxGfx, p.x, p.y, PLAYER_CFG.grazeRadius, 26, state.time * 0.5, od ? 2.6 : 2, od ? PALETTE.overdriveHex : PALETTE.playerBodyHex, od ? 0.68 : 0.45);

      const flicker = 19 + Math.sin(state.time * 45) * 5;
      const cos = Math.cos(p.angle); const sin = Math.sin(p.angle);
      for (const side of [-11, 11]) {
        const bx = p.x - cos * 25 - sin * side;
        const by = p.y - sin * 25 + cos * side;
        const tx = p.x - cos * (25 + flicker) - sin * (side * 0.6);
        const ty = p.y - sin * (25 + flicker) + cos * (side * 0.6);
        this.fxGfx.lineStyle(9, PALETTE.inkHex, blink ? 0.35 : 0.8).lineBetween(bx, by, tx, ty);
        this.fxGfx.lineStyle(5.5, od ? PALETTE.overdriveBrightHex : PALETTE.playerBrightHex, blink ? 0.35 : 1).lineBetween(bx, by, tx, ty);
        this.fxGfx.lineStyle(2.4, 0xffffff, blink ? 0.35 : 1).lineBetween(bx, by, bx + (tx - bx) * 0.55, by + (ty - by) * 0.55);
      }

      this.playerSprite.setTexture(od ? 'striker-overdrive' : 'striker-hull').setPosition(p.x, p.y).setRotation(p.angle).setAlpha(blink ? 0.4 : 1);
      pushGlow(p.x, p.y, od ? 1.1 : 0.8, od ? PALETTE.overdriveBrightHex : PALETTE.playerBrightHex, od ? 0.35 : 0.2);
    }

    syncShards(state) {
      let idx = 0;
      for (const s of state.shards) {
        if (idx >= this.shardPool.length) break;
        const ratio = Math.max(0, s.life / s.maxLife);
        this.shardPool[idx++].setPosition(s.x, s.y).setRotation(Math.sin(state.time * 6 + s.x) * 0.28).setScale(0.64 + Math.sin(state.time * 8 + s.y) * 0.05).setVisible(true);
        this.fxGfx.lineStyle(2.4, PALETTE.brassDark ? 0x8f5910 : PALETTE.brassHex, 0.72).beginPath().arc(s.x, s.y, s.radius + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio, false).strokePath();
      }
      for (let i = idx; i < this.shardPool.length; i += 1) this.shardPool[i].setVisible(false);
    }

    syncRingsAndSparks(state) {
      for (const r of state.fx.rings) {
        const a = Math.max(0, r.life / r.maxLife);
        this.fxGfx.lineStyle(Math.max(1.5, r.lineWidth * a + 2), PALETTE.inkHex, a * 0.45).strokeCircle(r.x, r.y, r.radius);
        this.fxGfx.lineStyle(Math.max(1, r.lineWidth * a), r.tint, a * 0.95).strokeCircle(r.x, r.y, r.radius);
      }
      let idx = 0;
      for (const p of state.fx.particles) {
        if (idx >= this.sparkPool.length) break;
        const a = Math.max(0, p.life / p.maxLife);
        this.sparkPool[idx++].setPosition(p.x, p.y).setScale(p.size * (0.55 + a * 0.7)).setRotation(Math.atan2(p.vy, p.vx) + Math.PI * 0.5).setTint(p.tint).setAlpha(a).setVisible(true);
      }
      for (let i = idx; i < this.sparkPool.length; i += 1) this.sparkPool[i].setVisible(false);
    }

    syncPopups(state) {
      let idx = 0;
      if (state.screen !== SCREEN.GAME_OVER) {
        for (const pop of state.fx.popups) {
          if (idx >= this.popupPool.length) break;
          this.popupPool[idx++].setText(pop.text).setPosition(pop.x, pop.y).setScale(pop.scale).setColor(pop.color).setAlpha(Math.min(1, (pop.life / pop.maxLife) * 1.6)).setVisible(true);
        }
      }
      for (let i = idx; i < this.popupPool.length; i += 1) this.popupPool[i].setVisible(false);
    }

    drawAimAndDeathForensics(state) {
      if (state.screen === SCREEN.PLAYING && state.wire.phase === WIRE_STATE.IDLE) {
        const { aimX: x, aimY: y } = state;
        if (x > ARENA.left && x < ARENA.right && y > ARENA.top && y < ARENA.bottom) {
          const g = this.fxGfx.lineStyle(2.6, state.wire.severCooldown > 0 ? PALETTE.threatHex : PALETTE.inkHex, 0.85);
          g.strokeCircle(x, y, 14).lineBetween(x - 20, y, x - 7, y).lineBetween(x + 7, y, x + 20, y).lineBetween(x, y - 20, x, y - 7).lineBetween(x, y + 7, x, y + 20);
        }
      }

      if (state.screen === SCREEN.GAME_OVER && state.deathCause) {
        const d = state.deathCause;
        const g = this.deathGfx;
        if (d.beam && d.beam.isBeam) {
          g.lineStyle(24, PALETTE.inkHex, 0.7).lineBetween(d.beam.ax, d.beam.ay, d.beam.bx, d.beam.by);
          g.lineStyle(16, PALETTE.threatHex, 0.82).lineBetween(d.beam.ax, d.beam.ay, d.beam.bx, d.beam.by);
        }
        g.fillStyle(0xffffff, 1).fillCircle(d.playerX, d.playerY, 8);
        g.lineStyle(3, PALETTE.inkHex, 1).strokeCircle(d.playerX, d.playerY, 8);
        g.lineStyle(4, PALETTE.threatHex, 1).lineBetween(d.x, d.y, d.playerX, d.playerY);

        const pulse = d.radius + 16 + Math.sin(state.time * 8) * 3;
        g.lineStyle(6, PALETTE.inkHex, 0.9).strokeCircle(d.x, d.y, pulse);
        g.lineStyle(4, PALETTE.threatBrightHex, 1).strokeCircle(d.x, d.y, pulse);
        drawDashedCircle(g, d.x, d.y, pulse + 12, 20, state.time * 0.7, 3, PALETTE.inkHex, 0.85);

        this.deathTagText.setText(`FATAL HIT: ${d.label}`);
        const tw = this.deathTagText.width + 26;
        const tx = Math.max(ARENA.left + tw * 0.5 + 14, Math.min(ARENA.right - tw * 0.5 - 14, d.x));
        const ty = d.y > ARENA.centerY ? d.y - pulse - 32 : d.y + pulse + 32;
        this.deathTagBg.fillStyle(PALETTE.threatHex, 1).fillRoundedRect(tx - tw * 0.5, ty - 16, tw, 32, 7);
        this.deathTagBg.lineStyle(2.8, PALETTE.inkHex, 1).strokeRoundedRect(tx - tw * 0.5, ty - 16, tw, 32, 7);
        this.deathTagText.setPosition(tx, ty).setVisible(true);
      }
    }
  };
}

function drawLockBracket(g, cx, cy, size, time) {
  const r = size + Math.sin(time * 22) * 2;
  const c = 11;
  for (const [lw, col] of [[6.2, PALETTE.inkHex], [3.2, PALETTE.brassBrightHex]]) {
    g.lineStyle(lw, col, 1);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        g.lineBetween(cx + sx * r, cy + sy * (r - c), cx + sx * r, cy + sy * r);
        g.lineBetween(cx + sx * (r - c), cy + sy * r, cx + sx * r, cy + sy * r);
      }
    }
  }
}

function drawDashedLine(g, x1, y1, x2, y2, dashLen, gapLen, offset, width, colorHex, alpha) {
  const dx = x2 - x1; const dy = y2 - y1;
  const total = Math.hypot(dx, dy);
  if (total < 1) return;
  const ux = dx / total; const uy = dy / total;
  g.lineStyle(width, colorHex, alpha);
  for (let d = -offset; d < total; d += dashLen + gapLen) {
    const s = Math.max(0, d); const e = Math.min(total, d + dashLen);
    if (e > s) g.lineBetween(x1 + ux * s, y1 + uy * s, x1 + ux * e, y1 + uy * e);
  }
}

function drawDashedCircle(g, cx, cy, radius, segments, rotOffset, width, colorHex, alpha) {
  g.lineStyle(width, colorHex, alpha);
  const step = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i += 2) {
    const a0 = rotOffset + i * step;
    g.beginPath().arc(cx, cy, radius, a0, a0 + step * 0.9, false).strokePath();
  }
}

function clipRayToArena(ox, oy, angle) {
  const dx = Math.cos(angle); const dy = Math.sin(angle);
  let tMin = 1500;
  if (dx > 1e-4) tMin = Math.min(tMin, (ARENA.right - 2 - ox) / dx);
  else if (dx < -1e-4) tMin = Math.min(tMin, (ARENA.left + 2 - ox) / dx);
  if (dy > 1e-4) tMin = Math.min(tMin, (ARENA.bottom - 2 - oy) / dy);
  else if (dy < -1e-4) tMin = Math.min(tMin, (ARENA.top + 2 - oy) / dy);
  const dist = Math.max(0, tMin);
  return { x: ox + dx * dist, y: oy + dy * dist };
}
