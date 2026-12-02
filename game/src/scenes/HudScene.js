// Phaser 4 parallel HudScene: Cream-Parchment Arcade Marquee HUD, Wide Boss Integrity Bar, and Sleek Bottom Keycap Rail.

import { ARENA, CANVAS, HUD_BAR, PALETTE, PLAYER_CFG, RAIL_BAR, SCORE_CFG, SCREEN, WIRE_CFG } from '../config.js';
import { ENEMY_CATALOG, isBossKind } from '../sim/enemy-roster.js';
import { WIRE_STATE } from '../sim/snap-wire.js';
import { isBossWave } from '../sim/wave-director.js';

const FONT_MONO = 'monospace';
const FONT_DISP = '"Trebuchet MS", sans-serif';
const BOSS_BAR_W = 680;

export function createHudSceneClass() {
  const Phaser = window.Phaser;

  return class HudScene extends Phaser.Scene {
    constructor() {
      super({ key: 'HudScene' });
      this.runtime = null;
      this.lifeIcons = [];
    }

    txt(x, y, str, size, color, { font = FONT_MONO, bold = 'bold', ox = 0, oy = 0, depth = 12, stroke = 0, strokeCol = PALETTE.ink } = {}) {
      const style = { fontFamily: font, fontSize: `${size}px`, fontStyle: bold, color };
      if (stroke) { style.stroke = strokeCol; style.strokeThickness = stroke; }
      return this.add.text(x, y, str, style).setOrigin(ox, oy).setDepth(depth);
    }

    create() {
      this.runtime = this.registry.get('runtime');
      this.buildTopMarquee();
      this.buildBottomCabinetRail();
      this.buildBossBarAndBanner();
      this.refreshHud();
    }

    buildTopMarquee() {
      this.staticGfx = this.add.graphics().setDepth(10);
      this.dynGfx = this.add.graphics().setDepth(11);

      // Warm cream-parchment top bezel with thick espresso ink border & brass trim
      this.staticGfx.fillStyle(PALETTE.parchmentHex, 1).fillRect(0, 0, CANVAS.width, HUD_BAR.height);
      this.staticGfx.fillStyle(PALETTE.brassHex, 1).fillRect(0, HUD_BAR.height - 6, CANVAS.width, 3);
      this.staticGfx.fillStyle(PALETTE.inkHex, 1).fillRect(0, HUD_BAR.height - 3, CANVAS.width, 3);

      // Left: LIVES + CREDIT + OVERDRIVE
      this.txt(24, 9, 'LIVES', 12, PALETTE.inkSoft);
      for (let i = 0; i < 4; i += 1) {
        this.lifeIcons.push(this.add.image(40 + i * 35, 46, 'life-shield-on').setScale(0.54).setDepth(12));
      }

      this.staticGfx.fillStyle(PALETTE.parchmentMidHex, 1).fillRoundedRect(162, 18, 108, 38, 7);
      this.staticGfx.lineStyle(2.4, PALETTE.inkHex, 1).strokeRoundedRect(162, 18, 108, 38, 7);
      this.creditText = this.txt(216, 37, 'CREDIT 01', 13, PALETTE.ink, { ox: 0.5, oy: 0.5 });

      this.odLabel = this.txt(286, 13, 'OVERDRIVE 0%', 12, PALETTE.inkSoft);

      // Center: Giant Dark-Ink SCORE + HI + Stamped RANK Medal
      this.txt(CANVAS.width * 0.5 - 38, 6, 'SCORE', 12, PALETTE.brassDark, { ox: 0.5 });
      this.scoreText = this.txt(CANVAS.width * 0.5 - 38, 18, '000000', 44, PALETTE.ink, { font: FONT_DISP, bold: '900', ox: 0.5 });
      this.hiText = this.txt(CANVAS.width * 0.5 + 72, 19, 'HI 000000', 13, PALETTE.inkSoft);
      this.rankText = this.txt(CANVAS.width * 0.5 + 114, 48, 'RANK D', 14, PALETTE.ivory, { ox: 0.5, oy: 0.5, depth: 13 });

      // Right: WAVE Plaque + CHAIN Multiplier Plaque
      this.waveText = this.txt(984, 37, 'WAVE 01 / 15', 21, PALETTE.ink, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5 });
      this.chainText = this.txt(1168, 32, '×1 CHAIN', 24, PALETTE.inkSoft, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5 });
    }

    buildBottomCabinetRail() {
      const y = RAIL_BAR.top;
      const h = RAIL_BAR.height;
      this.staticGfx.fillStyle(PALETTE.woodDarkHex, 1).fillRect(0, y, CANVAS.width, h);
      this.staticGfx.fillStyle(PALETTE.brassHex, 1).fillRect(0, y, CANVAS.width, 2);

      this.railLeft = this.txt(24, y + 20, '', 12, PALETTE.brassBright, { oy: 0.5 });
      this.railMid = this.txt(590, y + 20, '', 12, PALETTE.parchment, { ox: 0.5, oy: 0.5 });
      this.railRight = this.txt(CANVAS.width - 24, y + 20, '', 12, PALETTE.ivorySoft, { ox: 1, oy: 0.5 });
    }

    buildBossBarAndBanner() {
      this.bossGfx = this.add.graphics().setDepth(13);
      const barX = CANVAS.width * 0.5 - BOSS_BAR_W * 0.5;
      const barY = ARENA.top + 10;

      this.bossTitle = this.txt(barX, barY, '', 13, PALETTE.threat, { depth: 14 }).setVisible(false);
      this.bossTip = this.txt(barX + BOSS_BAR_W, barY, '', 12, PALETTE.inkSoft, { ox: 1, depth: 14 }).setVisible(false);
      this.bannerMain = this.txt(CANVAS.width * 0.5, ARENA.top + 88, '', 38, PALETTE.brassBright, { font: FONT_DISP, bold: '900', ox: 0.5, oy: 0.5, depth: 14, stroke: 7 }).setVisible(false);
      this.bannerSub = this.txt(CANVAS.width * 0.5, ARENA.top + 122, '', 17, PALETTE.ivory, { ox: 0.5, oy: 0.5, depth: 14, stroke: 5 }).setVisible(false);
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
      this.hiText.setText(`HI ${String(state.scoring.highScore).padStart(6, '0')}`).setColor(state.scoring.isNewBest && !onTitle ? PALETTE.threat : PALETTE.inkSoft);

      const rank = onTitle ? 'D' : state.scoring.rankGrade;
      this.rankText.setText(`RANK ${rank}`);

      const g = this.dynGfx;
      g.clear();

      const rankBg = rank.startsWith('S') ? PALETTE.threatHex : (rank === 'A' ? PALETTE.brassHex : PALETTE.woodDarkHex);
      g.fillStyle(rankBg, 1).fillRoundedRect(CANVAS.width * 0.5 + 72, 37, 84, 22, 5).lineStyle(2, PALETTE.inkHex, 1).strokeRoundedRect(CANVAS.width * 0.5 + 72, 37, 84, 22, 5);
      const odCharge = onTitle ? 0 : state.wire.overdriveCharge; const odReady = !onTitle && state.wire.overdriveReady; const odRatio = odCharge / WIRE_CFG.overdriveMax;
      this.odLabel.setText(odReady ? 'OVERDRIVE READY!' : `OVERDRIVE ${Math.round(odCharge)}%`).setColor(odReady ? PALETTE.overdrive : PALETTE.inkSoft);
      g.fillStyle(PALETTE.woodDarkHex, 1).fillRoundedRect(286, 33, 154, 20, 5);
      if (odRatio > 0) g.fillStyle(odReady ? PALETTE.overdriveBrightHex : PALETTE.wireWarmHex, 1).fillRoundedRect(289, 36, Math.max(8, 148 * odRatio), 14, 3);
      g.lineStyle(2.2, PALETTE.inkHex, 1).strokeRoundedRect(286, 33, 154, 20, 5);
      const bossWave = !onTitle && isBossWave(state.wave);
      g.fillStyle(bossWave ? PALETTE.threatHex : PALETTE.parchmentMidHex, 1).fillRoundedRect(898, 13, 172, 48, 8).lineStyle(2.6, PALETTE.inkHex, 1).strokeRoundedRect(898, 13, 172, 48, 8);
      this.waveText.setText(bossWave ? `WAVE ${String(state.wave).padStart(2, '0')} · BOSS` : `WAVE ${String(onTitle ? 1 : state.wave).padStart(2, '0')} / 15`).setFontSize(bossWave ? '19px' : '21px').setColor(bossWave ? PALETTE.ivory : PALETTE.ink);
      const chainVal = onTitle ? 1 : state.scoring.chain; const chainHot = chainVal > 1;
      g.fillStyle(chainHot ? PALETTE.wireWarmHex : PALETTE.parchmentMidHex, 1).fillRoundedRect(1082, 13, 172, 48, 8).lineStyle(2.6, PALETTE.inkHex, 1).strokeRoundedRect(1082, 13, 172, 48, 8);
      this.chainText.setText(`×${chainVal} CHAIN`).setColor(PALETTE.ink);
      if (chainHot) {
        const ratio = Math.max(0, state.scoring.chainTimer / SCORE_CFG.chainDecaySeconds);
        g.fillStyle(PALETTE.woodDarkHex, 0.45).fillRect(1096, 50, 144, 5).fillStyle(PALETTE.inkHex, 1).fillRect(1096, 50, 144 * ratio, 5);
      }

      // Sleek Bottom Cabinet Rail (natural arcade feel + clean keycaps, zero rubric clutter!)
      const wire = state.wire;
      const sc = state.scoring;
      if (!onTitle && wire.phase !== WIRE_STATE.IDLE) {
        this.railLeft.setText(`WIRE ${Math.round(wire.length)} px · ×${wire.tensionMult.toFixed(1)} · ${wire.taggedIds.size} LOCKED`);
      } else {
        this.railLeft.setText(onTitle ? 'PIN PYLON · STRETCH WIRE · RELEASE TO SNAP' : (wire.lastSnapSummary || 'HOLD CLICK / SPACE TO PIN PYLON'));
      }
      this.railMid.setText(onTitle ? '10 FOES · 3 BOSSES · 4 MODES' : `RISK +${sc.riskBonusPoints.toLocaleString('en-US')} · GRAZES ${sc.grazeCount} · CLOSE ×1.5 (${sc.pointBlankKills})`);
      const muted = audio ? audio.isMuted() : false;
      this.railRight.setText(`[WASD] MOVE · [CLICK/SPACE] SNAP · [R] RESTART · [P] PAUSE · [M] ${muted ? 'MUTE' : 'SFX'}`);

      // Cream-Parchment Wide Boss Integrity Bar
      this.bossGfx.clear();
      const boss = state.screen === SCREEN.PLAYING ? state.enemies.find((e) => isBossKind(e.kind)) : null;
      this.bossTitle.setVisible(Boolean(boss)); this.bossTip.setVisible(Boolean(boss));
      if (boss) {
        const spec = ENEMY_CATALOG[boss.kind]; const barX = CANVAS.width * 0.5 - BOSS_BAR_W * 0.5; const barY = ARENA.top + 10;
        this.bossTitle.setText(`${spec.name} · WAVE ${String(state.wave).padStart(2, '0')} BOSS`);
        this.bossTip.setText('SNAP 2+ ORBITING RELAYS TO SHATTER HULL');
        this.bossGfx.fillStyle(PALETTE.parchmentHex, 0.96).fillRoundedRect(barX - 18, barY - 6, BOSS_BAR_W + 36, 48, 8);
        this.bossGfx.lineStyle(3, PALETTE.inkHex, 1).strokeRoundedRect(barX - 18, barY - 6, BOSS_BAR_W + 36, 48, 8);
        const segW = (BOSS_BAR_W - 8 * (boss.maxHp - 1)) / boss.maxHp;
        for (let i = 0; i < boss.maxHp; i += 1) {
          this.bossGfx.fillStyle(i < boss.hp ? PALETTE.threatHex : PALETTE.parchmentDeepHex, 1).fillRoundedRect(barX + i * (segW + 8), barY + 20, segW, 14, 3);
          this.bossGfx.lineStyle(2, PALETTE.inkHex, 1).strokeRoundedRect(barX + i * (segW + 8), barY + 20, segW, 14, 3);
        }
      }
      const showBanner = state.screen === SCREEN.PLAYING && state.fx.bannerTimer > 0 && !boss;
      this.bannerMain.setVisible(showBanner); this.bannerSub.setVisible(showBanner && Boolean(state.fx.bannerSubtext));
      if (showBanner) {
        const a = Math.min(1, state.fx.bannerTimer * 1.4);
        this.bannerMain.setText(state.fx.bannerText).setAlpha(a); this.bannerSub.setText(state.fx.bannerSubtext).setAlpha(a);
      }
    }
  };
}
