// Phaser 4 parallel HudScene: Top Cabinet Marquee HUD, Wide Boss Integrity Bar, and 3-Card Bottom Telemetry Strip.

import { ARENA, CANVAS, HUD_BAR, PALETTE, PLAYER_CFG, SCORE_CFG, SCREEN, TELEMETRY_BAR, WIRE_CFG } from '../config.js';
import { ENEMY_CATALOG, isBossKind } from '../sim/enemy-roster.js';
import { WIRE_STATE } from '../sim/snap-wire.js';
import { isBossWave } from '../sim/wave-director.js';

const FONT_MONO = 'monospace';
const FONT_DISP = '"Trebuchet MS", monospace';
const BOSS_BAR_W = 680;

export function createHudSceneClass() {
  const Phaser = window.Phaser;

  return class HudScene extends Phaser.Scene {
    constructor() {
      super({ key: 'HudScene' });
      this.runtime = null;
      this.lifeIcons = [];
    }

    txt(x, y, str, size, color, { font = FONT_MONO, bold = 'bold', ox = 0, oy = 0, depth = 12, stroke = 0 } = {}) {
      const style = { fontFamily: font, fontSize: `${size}px`, fontStyle: bold, color };
      if (stroke) { style.stroke = '#050912'; style.strokeThickness = stroke; }
      return this.add.text(x, y, str, style).setOrigin(ox, oy).setDepth(depth);
    }

    create() {
      this.runtime = this.registry.get('runtime');
      this.buildTopMarquee();
      this.buildBottomTelemetryDeck();
      this.buildBossBarAndBanner();
      this.refreshHud();
    }

    buildTopMarquee() {
      this.staticGfx = this.add.graphics().setDepth(10);
      this.dynGfx = this.add.graphics().setDepth(11);

      this.staticGfx.fillStyle(0x0b1426, 0.98).fillRect(0, 0, CANVAS.width, HUD_BAR.height);
      this.staticGfx.fillStyle(PALETTE.brassHex, 1).fillRect(0, HUD_BAR.height - 3, CANVAS.width, 3);
      this.staticGfx.fillStyle(0x3a260d, 1).fillRect(0, HUD_BAR.height - 5, CANVAS.width, 2);

      this.txt(24, 10, 'LIVES', 13, PALETTE.brassBright);
      for (let i = 0; i < 4; i += 1) {
        this.lifeIcons.push(this.add.image(40 + i * 36, 48, 'life-shield-on').setScale(0.52).setDepth(12));
      }

      this.staticGfx.fillStyle(PALETTE.brassHex, 0.14).fillRoundedRect(162, 19, 114, 38, 7);
      this.staticGfx.lineStyle(1.8, PALETTE.brassHex, 0.9).strokeRoundedRect(162, 19, 114, 38, 7);
      this.creditText = this.txt(219, 38, 'CREDIT 01', 13, PALETTE.ivorySoft, { ox: 0.5, oy: 0.5 });
      this.odLabel = this.txt(292, 15, 'OVERDRIVE', 12, PALETTE.ivorySoft);

      this.txt(CANVAS.width * 0.5 - 32, 7, 'SCORE', 12, PALETTE.brassBright, { ox: 0.5 });
      this.scoreText = this.txt(CANVAS.width * 0.5 - 32, 20, '000000', 42, PALETTE.ivory, { font: FONT_DISP, bold: '900', ox: 0.5, stroke: 4 });
      this.hiText = this.txt(CANVAS.width * 0.5 + 72, 24, 'HI 000000', 13, PALETTE.ivorySoft);
      this.rankText = this.txt(CANVAS.width * 0.5 + 72, 46, 'RANK D', 15, PALETTE.brassBright);

      this.waveText = this.txt(988, 38, 'WAVE 01', 21, PALETTE.ivory, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5 });
      this.chainText = this.txt(1168, 33, '×1 CHAIN', 24, PALETTE.ivorySoft, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5 });
    }

    buildBottomTelemetryDeck() {
      const y = TELEMETRY_BAR.top;
      const h = TELEMETRY_BAR.height;
      const gap = 14;
      const padX = 28;
      const cardW = (CANVAS.width - padX * 2 - gap * 2) / 3;

      this.staticGfx.fillStyle(0x091122, 0.98).fillRect(0, y - 4, CANVAS.width, h + 10);
      this.staticGfx.fillStyle(PALETTE.brassHex, 0.72).fillRect(0, y - 4, CANVAS.width, 2);

      const cards = [
        ['THE SNAP · RULE & HIT-STOP', PALETTE.wireWarmHex, PALETTE.brassBright],
        ['RISK SCORING · PAYS FOR DANGER', PALETTE.playerBodyHex, PALETTE.playerBody],
        ['NEAREST THREAT · 0f SAME-FRAME FEEL', PALETTE.threatHex, PALETTE.threatBright],
      ];

      this.telemetryCards = cards.map(([title, accent, css], i) => {
        const cx = padX + i * (cardW + gap);
        this.staticGfx.fillStyle(0x101c34, 0.95).fillRoundedRect(cx, y + 4, cardW, h - 10, 7);
        this.staticGfx.lineStyle(1.6, accent, 0.78).strokeRoundedRect(cx, y + 4, cardW, h - 10, 7);
        this.staticGfx.fillStyle(accent, 1).fillRoundedRect(cx + 2, y + 7, 4, h - 16, 2);
        this.txt(cx + 15, y + 10, title, 11, css);
        return {
          line1: this.txt(cx + 15, y + 26, '', 14, PALETTE.ivory, { font: FONT_DISP }),
          line2: this.txt(cx + 15, y + 45, '', 11, PALETTE.ivorySoft, { bold: 'normal' }),
        };
      });
    }

    buildBossBarAndBanner() {
      this.bossGfx = this.add.graphics().setDepth(13);
      const barX = CANVAS.width * 0.5 - BOSS_BAR_W * 0.5;
      const barY = ARENA.top + 8;

      this.bossTitle = this.txt(barX, barY, '', 13, PALETTE.threatBright, { depth: 14 }).setVisible(false);
      this.bossTip = this.txt(barX + BOSS_BAR_W, barY, '', 12, PALETTE.brassBright, { ox: 1, depth: 14 }).setVisible(false);
      this.bannerMain = this.txt(CANVAS.width * 0.5, ARENA.top + 82, '', 34, PALETTE.brassBright, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5, depth: 14, stroke: 7 }).setVisible(false);
      this.bannerSub = this.txt(CANVAS.width * 0.5, ARENA.top + 114, '', 16, PALETTE.ivory, { ox: 0.5, oy: 0.5, depth: 14, stroke: 5 }).setVisible(false);
    }

    update() {
      this.refreshHud();
    }

    refreshHud() {
      const { world, audio } = this.runtime;
      const state = world.state;
      const onTitle = state.screen === SCREEN.TITLE;

      const maxLives = state.player.maxLives || PLAYER_CFG.maxLives;
      for (let i = 0; i < this.lifeIcons.length; i += 1) {
        this.lifeIcons[i].setVisible(i < maxLives).setTexture(i < state.player.lives ? 'life-shield-on' : 'life-shield-off');
      }

      this.creditText.setText(`CREDIT ${String(state.credits).padStart(2, '0')}`);
      this.scoreText.setText(String(onTitle ? 0 : state.scoring.score).padStart(6, '0'));
      this.hiText.setText(`HI ${String(state.scoring.highScore).padStart(6, '0')}`).setColor(state.scoring.isNewBest && !onTitle ? PALETTE.wireWarm : PALETTE.ivorySoft);
      this.rankText.setText(`RANK ${onTitle ? 'D' : state.scoring.rankGrade}`);

      const g = this.dynGfx;
      g.clear();

      // Overdrive meter
      const odCharge = onTitle ? 0 : state.wire.overdriveCharge;
      const odReady = !onTitle && state.wire.overdriveReady;
      const odRatio = odCharge / WIRE_CFG.overdriveMax;
      this.odLabel.setText(odReady ? 'OVERDRIVE READY!' : `OVERDRIVE ${Math.round(odCharge)}%`).setColor(odReady ? PALETTE.overdrive : PALETTE.ivorySoft);
      g.fillStyle(0xffffff, 0.08).fillRoundedRect(292, 34, 152, 18, 5);
      if (odRatio > 0) g.fillStyle(odReady ? PALETTE.overdriveHex : PALETTE.wireWarmHex, 1).fillRoundedRect(294, 36, Math.max(8, 148 * odRatio), 14, 4);
      g.lineStyle(1.6, odReady ? PALETTE.overdriveHex : PALETTE.brassHex, odReady ? 1 : 0.68).strokeRoundedRect(292, 34, 152, 18, 5);

      // Wave plaque
      const bossWave = !onTitle && isBossWave(state.wave);
      g.fillStyle(bossWave ? PALETTE.threatHex : PALETTE.brassHex, bossWave ? 0.25 : 0.14).fillRoundedRect(904, 13, 168, 50, 8);
      g.lineStyle(2, bossWave ? PALETTE.threatHex : PALETTE.brassHex, 1).strokeRoundedRect(904, 13, 168, 50, 8);
      this.waveText
        .setText(bossWave ? `WAVE ${String(state.wave).padStart(2, '0')} · BOSS` : `WAVE ${String(onTitle ? 1 : state.wave).padStart(2, '0')} / 15`)
        .setFontSize(bossWave ? '19px' : '21px')
        .setColor(bossWave ? PALETTE.threatBright : PALETTE.ivory);

      // Chain plaque (clean x1 on Title)
      const chainVal = onTitle ? 1 : state.scoring.chain;
      const chainHot = chainVal > 1;
      g.fillStyle(chainHot ? PALETTE.wireWarmHex : 0xffffff, chainHot ? 0.24 : 0.06).fillRoundedRect(1084, 13, 168, 50, 8);
      g.lineStyle(2, chainHot ? PALETTE.wireWarmHex : 0x5c7094, 0.92).strokeRoundedRect(1084, 13, 168, 50, 8);
      this.chainText.setText(`×${chainVal} CHAIN`).setColor(chainHot ? PALETTE.wireHot : PALETTE.ivorySoft);
      if (chainHot) {
        const ratio = Math.max(0, state.scoring.chainTimer / SCORE_CFG.chainDecaySeconds);
        g.fillStyle(0xffffff, 0.16).fillRect(1098, 52, 140, 5);
        g.fillStyle(PALETTE.wireWarmHex, 1).fillRect(1098, 52, 140 * ratio, 5);
      }

      // Live 3-card Bottom Telemetry Deck
      const wire = state.wire;
      const sc = state.scoring;
      if (!onTitle && wire.phase !== WIRE_STATE.IDLE) {
        this.telemetryCards[0].line1.setText(`WIRE ${Math.round(wire.length)} px · ×${wire.tensionMult.toFixed(1)} TENSION · ${wire.taggedIds.size} LOCKED`);
        this.telemetryCards[0].line2.setText(wire.lastSnapSummary ? `LAST: ${wire.lastSnapSummary}` : 'RELEASE CLICK / SPACE TO DETONATE ALL LOCKED FOES');
      } else {
        this.telemetryCards[0].line1.setText(onTitle ? 'HOLD CLICK / SPACE TO PIN BRASS PYLON' : (wire.lastSnapSummary || 'HOLD CLICK / SPACE TO PIN BRASS PYLON'));
        this.telemetryCards[0].line2.setText(`HIT-STOP ${state.hitStop.lastFreezeFrames}f · STRETCH ACROSS FOES → RELEASE TO SNAP`);
      }

      this.telemetryCards[1].line1.setText(`RISK BONUS +${sc.riskBonusPoints.toLocaleString('en-US')}  ·  MAX ×${sc.maxChain} CHAIN`);
      this.telemetryCards[1].line2.setText(`GRAZES ${sc.grazeCount} (+${sc.grazePoints.toLocaleString('en-US')}) · CLOSE-KILL ×1.5 (${sc.pointBlankKills}) · SHARDS ${sc.shardsCollected}`);

      const muted = audio ? audio.isMuted() : false;
      this.telemetryCards[2].line1.setText(state.threatInfo.headline).setColor(state.threatInfo.urgent ? PALETTE.threatBright : PALETTE.ivory);
      this.telemetryCards[2].line2.setText(`120 Hz · 0f INPUT · [R] 0ms RESTART · [P] PAUSE · [M] ${muted ? 'MUTE' : 'SFX'}`);

      // Wide Boss Integrity Bar (680 px — zero text collision)
      this.bossGfx.clear();
      const boss = state.screen === SCREEN.PLAYING ? state.enemies.find((e) => isBossKind(e.kind)) : null;
      this.bossTitle.setVisible(Boolean(boss));
      this.bossTip.setVisible(Boolean(boss));
      if (boss) {
        const spec = ENEMY_CATALOG[boss.kind];
        const barX = CANVAS.width * 0.5 - BOSS_BAR_W * 0.5;
        const barY = ARENA.top + 8;
        this.bossTitle.setText(`${spec.name} · WAVE ${String(state.wave).padStart(2, '0')} BOSS`);
        this.bossTip.setText('SNAP 2+ ORBITING RELAYS TO SHATTER HULL');

        this.bossGfx.fillStyle(0x08101f, 0.92).fillRoundedRect(barX - 18, barY - 6, BOSS_BAR_W + 36, 46, 8);
        this.bossGfx.lineStyle(2, PALETTE.threatHex, 1).strokeRoundedRect(barX - 18, barY - 6, BOSS_BAR_W + 36, 46, 8);

        const segGap = 8;
        const segW = (BOSS_BAR_W - segGap * (boss.maxHp - 1)) / boss.maxHp;
        for (let i = 0; i < boss.maxHp; i += 1) {
          this.bossGfx.fillStyle(i < boss.hp ? PALETTE.threatHex : 0xffffff, i < boss.hp ? 1 : 0.14);
          this.bossGfx.fillRoundedRect(barX + i * (segW + segGap), barY + 20, segW, 14, 3);
        }
      }

      const showBanner = state.screen === SCREEN.PLAYING && state.fx.bannerTimer > 0 && !boss;
      this.bannerMain.setVisible(showBanner);
      this.bannerSub.setVisible(showBanner && Boolean(state.fx.bannerSubtext));
      if (showBanner) {
        const alpha = Math.min(1, state.fx.bannerTimer * 1.4);
        this.bannerMain.setText(state.fx.bannerText).setAlpha(alpha);
        this.bannerSub.setText(state.fx.bannerSubtext).setAlpha(alpha);
      }
    }
  };
}
