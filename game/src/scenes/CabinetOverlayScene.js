// Phaser 4 CabinetOverlayScene: 13-Unit Composite Bestiary & 4-Mode Cabinet Title, Pause, and Forensic Game Over.

import { ARENA, CANVAS, GAME_MODES, PALETTE, SCREEN } from '../config.js';
import { BESTIARY_GALLERY, ENEMY_CATALOG, ENEMY_KIND, isBossKind } from '../sim/enemy-roster.js';

const FONT_MONO = 'monospace';
const FONT_DISP = '"Trebuchet MS", sans-serif';

export function createCabinetOverlaySceneClass() {
  const Phaser = window.Phaser;

  return class CabinetOverlayScene extends Phaser.Scene {
    constructor() {
      super({ key: 'CabinetOverlayScene' });
      this.runtime = null;
      this.modeCards = [];
    }

    txt(x, y, str, size, color, { font = FONT_MONO, bold = 'bold', stroke = 0 } = {}) {
      const style = { fontFamily: font, fontSize: `${size}px`, fontStyle: bold, color };
      if (stroke) { style.stroke = '#050912'; style.strokeThickness = stroke; }
      return this.add.text(x, y, str, style).setOrigin(0.5);
    }

    create() {
      this.runtime = this.registry.get('runtime');
      this.buildTitleCabinetOverlay();
      this.buildPauseOverlay();
      this.buildForensicGameOverOverlay();
      this.syncOverlays();
    }

    buildTitleCabinetOverlay() {
      this.titleContainer = this.add.container(0, 0).setDepth(20);
      const scrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x050a15, 0.56);

      const cardW = 1140;
      const cardH = 590;
      const cardX = CANVAS.width * 0.5 - cardW * 0.5;
      const cardY = ARENA.centerY - cardH * 0.5;

      const gfx = this.add.graphics();
      gfx.fillStyle(0x0b1427, 0.94).fillRoundedRect(cardX, cardY, cardW, cardH, 16);
      gfx.lineStyle(3, PALETTE.brassHex, 1).strokeRoundedRect(cardX, cardY, cardW, cardH, 16);
      gfx.lineStyle(1.4, PALETTE.brassBrightHex, 0.25).strokeRoundedRect(cardX + 10, cardY + 10, cardW - 20, cardH - 20, 11);

      gfx.lineStyle(8, PALETTE.wireWarmHex, 0.34).lineBetween(cardX + 120, cardY + 72, cardX + cardW - 120, cardY + 52);
      gfx.lineStyle(2.8, PALETTE.wireHotHex, 0.98).lineBetween(cardX + 120, cardY + 72, cardX + cardW - 120, cardY + 52);

      this.titleContainer.add([
        scrim, gfx,
        this.add.image(cardX + 120, cardY + 72, 'striker-hull').setScale(0.6).setRotation(-0.04),
        this.add.image(cardX + cardW - 120, cardY + 52, 'pylon-claws').setScale(0.56),
        this.add.image(cardX + cardW - 120, cardY + 52, 'pylon-base').setScale(0.6),
        this.txt(CANVAS.width * 0.5, cardY + 62, 'SNAPWIRE', 72, PALETTE.ivory, { font: FONT_DISP, bold: '900', stroke: 8 }),
        this.txt(CANVAS.width * 0.5, cardY + 114, '10-SECOND RULE, 100-ROUND MASTERY  ·  10 FOES  ·  3 BOSSES  ·  4 MODES  ·  ×12 CHAINS', 14, PALETTE.brassBright),
      ]);

      // 3-step 10-second rule strip
      const ruleW = 344;
      const ruleH = 74;
      const ruleGap = 18;
      const ruleStartX = CANVAS.width * 0.5 - (ruleW * 3 + ruleGap * 2) * 0.5;
      const ruleY = cardY + 136;
      const steps = [
        ['1. MOVE & GRAZE  [WASD / ARROWS]', 'Dodge red beams & skim close for OVERDRIVE', PALETTE.playerBodyHex, PALETTE.playerBody],
        ['2. PIN & STRETCH  [HOLD CLICK / SPACE]', 'Pin pylon & sweep taut wire to LOCK foes', PALETTE.wireWarmHex, PALETTE.wireWarm],
        ['3. SNAP TO CHAIN  [RELEASE / R-CLICK]', 'Detonate 2–6+ locked foes for ×2–×12 + CLOSE ×1.5', PALETTE.overdriveHex, PALETTE.overdrive],
      ];
      steps.forEach(([head, sub, hex, css], i) => {
        const bx = ruleStartX + i * (ruleW + ruleGap);
        gfx.fillStyle(0x13223e, 0.92).fillRoundedRect(bx, ruleY, ruleW, ruleH, 9);
        gfx.lineStyle(1.8, hex, 0.9).strokeRoundedRect(bx, ruleY, ruleW, ruleH, 9);
        this.titleContainer.add([
          this.txt(bx + ruleW * 0.5, ruleY + 22, head, 13, css),
          this.txt(bx + ruleW * 0.5, ruleY + 48, sub, 13, PALETTE.ivorySoft, { font: FONT_DISP, bold: 'normal' }),
        ]);
      });

      // Live Composite Bestiary Showcase: ALL 10 Escalating Foes + 3 Clockwork Bosses
      this.titleContainer.add(this.txt(CANVAS.width * 0.5, cardY + 232, 'ESCALATING ARCADE ROSTER — 10 ENEMY ARCHETYPES & 3 CLOCKWORK BOSSES', 13, PALETTE.brassBright));

      const cellW = 79;
      const cellGap = 5;
      const galStartX = CANVAS.width * 0.5 - (BESTIARY_GALLERY.length * cellW + (BESTIARY_GALLERY.length - 1) * cellGap) * 0.5;
      const galY = cardY + 248;
      const cellH = 114;

      BESTIARY_GALLERY.forEach((kind, idx) => {
        const spec = ENEMY_CATALOG[kind];
        const boss = isBossKind(kind);
        const cx = galStartX + idx * (cellW + cellGap);
        const ix = cx + cellW * 0.5;
        const iy = galY + 42;
        gfx.fillStyle(boss ? 0x2c1124 : 0x12203a, 0.95).fillRoundedRect(cx, galY, cellW, cellH, 8);
        gfx.lineStyle(1.6, boss ? PALETTE.threatHex : 0x45608c, 0.92).strokeRoundedRect(cx, galY, cellW, cellH, 8);

        // Composite multi-layer units so Lancer, Saw-Cutter, and Iron Warden display complete silhouettes!
        const icons = [];
        if (kind === ENEMY_KIND.LANCER) {
          icons.push(
            this.add.image(ix, iy, 'enemy-lancer-prong').setScale(0.4).setOrigin(0.45, 0.72).setRotation(-0.18),
            this.add.image(ix, iy, 'enemy-lancer-prong').setScale(0.4, -0.4).setOrigin(0.45, 0.72).setRotation(0.18),
            this.add.image(ix, iy, 'enemy-lancer-body').setScale(0.4),
          );
        } else if (kind === ENEMY_KIND.CUTTER) {
          icons.push(
            this.add.image(ix, iy, 'enemy-cutter-blade').setScale(0.41),
            this.add.image(ix, iy, 'enemy-cutter-hub').setScale(0.41),
          );
        } else if (kind === ENEMY_KIND.BOSS_WARDEN) {
          icons.push(
            this.add.image(ix, iy, 'boss-gear').setScale(0.21),
            this.add.image(ix, iy, 'boss-hull').setScale(0.21),
          );
        } else {
          icons.push(this.add.image(ix, iy, spec.texture).setScale(boss ? 0.21 : 0.42));
        }

        this.titleContainer.add([
          ...icons,
          this.txt(ix, galY + 84, `W${spec.waveIntro}`, 11, boss ? PALETTE.threatBright : PALETTE.brassBright),
          this.txt(ix, galY + 100, spec.short, 10, PALETTE.ivory),
        ]);
      });

      // 4 Playable Arcade Modes bar
      const modeY = cardY + 382;
      const modeW = 256;
      const modeH = 68;
      const modeGap = 16;
      const modeStartX = CANVAS.width * 0.5 - (modeW * 4 + modeGap * 3) * 0.5;

      GAME_MODES.forEach((mode, idx) => {
        const mx = modeStartX + idx * (modeW + modeGap);
        const rect = this.add.rectangle(mx + modeW * 0.5, modeY + modeH * 0.5, modeW, modeH, 0x13223e)
          .setStrokeStyle(2, 0x4c6794)
          .setInteractive({ useHandCursor: true });
        rect.on('pointerdown', () => this.runtime.input && this.runtime.input.selectMode(idx));
        const mName = this.txt(mx + modeW * 0.5, modeY + 23, `[${idx + 1}] ${mode.name}`, 13, PALETTE.ivory);
        const mTag = this.txt(mx + modeW * 0.5, modeY + 46, mode.tag, 11, PALETTE.ivorySoft, { bold: 'normal' });
        this.modeCards.push({ rect, mName });
        this.titleContainer.add([rect, mName, mTag]);
      });

      const btnY = cardY + 506;
      this.playBtn = this.add.rectangle(CANVAS.width * 0.5, btnY, 470, 58, PALETTE.brassBrightHex)
        .setStrokeStyle(3, PALETTE.ivoryHex)
        .setInteractive({ useHandCursor: true });
      this.playBtn.on('pointerdown', () => this.runtime.input && this.runtime.input.triggerStart());

      this.titleContainer.add([
        this.playBtn,
        this.txt(CANVAS.width * 0.5, btnY, 'PRESS SPACE OR CLICK TO PLAY', 23, '#08101f', { font: FONT_DISP, bold: '900' }),
        this.txt(CANVAS.width * 0.5, cardY + 560, '[1–4] SELECT MODE   ·   [R] 0 ms INSTANT RESTART   ·   [P] PAUSE   ·   [M] MUTE AUDIO', 12, PALETTE.ivorySoft),
      ]);
    }

    buildPauseOverlay() {
      this.pauseContainer = this.add.container(0, 0).setDepth(22).setVisible(false);
      this.pauseContainer.add([
        this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x050912, 0.72),
        this.txt(CANVAS.width * 0.5, ARENA.centerY - 24, 'PAUSED', 58, PALETTE.brassBright, { font: FONT_DISP, bold: '900', stroke: 6 }),
        this.txt(CANVAS.width * 0.5, ARENA.centerY + 34, 'PRESS [P] OR [ESC] TO RESUME   ·   [R] 0 ms INSTANT RESTART', 18, PALETTE.ivory),
      ]);
    }

    buildForensicGameOverOverlay() {
      this.gameOverScrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x050912, 0.45).setDepth(24).setVisible(false);
      this.gameOverCard = this.add.container(0, 0).setDepth(25).setVisible(false);

      const cardW = 610;
      const cardH = 564;
      const cx = cardW * 0.5;
      const cellW = (cardW - 68) * 0.5;

      const gfx = this.add.graphics();
      gfx.fillStyle(0x0b1427, 0.95).fillRoundedRect(0, 0, cardW, cardH, 16);
      gfx.lineStyle(3, PALETTE.threatHex, 1).strokeRoundedRect(0, 0, cardW, cardH, 16);
      gfx.fillStyle(PALETTE.threatHex, 0.2).fillRoundedRect(26, 204, cardW - 52, 86, 9);
      gfx.lineStyle(1.8, PALETTE.threatHex, 0.95).strokeRoundedRect(26, 204, cardW - 52, 86, 9);
      for (let i = 0; i < 4; i += 1) {
        gfx.fillStyle(0x13223e, 0.92).fillRoundedRect(26 + (i % 2) * (cellW + 16), 304 + Math.floor(i / 2) * 52, cellW, 44, 7);
      }
      gfx.fillStyle(0x0e1930, 0.95).fillRoundedRect(26, 416, cardW - 52, 56, 8);
      gfx.lineStyle(1.4, PALETTE.brassHex, 0.72).strokeRoundedRect(26, 416, cardW - 52, 56, 8);
      this.gameOverCard.add(gfx);

      this.goRankBadge = this.add.rectangle(cx + 168, 46, 114, 48, PALETTE.brassBrightHex).setStrokeStyle(2.5, PALETTE.ivoryHex);
      this.goRankText = this.txt(cx + 168, 46, 'RANK S', 22, '#08101f', { font: FONT_DISP, bold: '900' });
      this.newBestBg = this.add.rectangle(cx, 92, 224, 24, PALETTE.brassBrightHex);
      this.newBestText = this.txt(cx, 92, '★ NEW HIGH SCORE ★', 12, '#08101f');
      this.finalScoreText = this.txt(cx, 164, '0', 56, PALETTE.ivory, { font: FONT_DISP, bold: '900', stroke: 5 });
      this.deathTitleText = this.txt(cx, 222, 'WHY YOU DIED', 14, '#ffffff');
      this.deathDetailText = this.txt(cx, 247, '', 13, PALETTE.ivory, { font: FONT_DISP, bold: 'normal' });
      this.deathTipText = this.txt(cx, 272, '', 12, PALETTE.brassBright);

      this.gameOverCard.add([
        this.txt(cx - 58, 44, 'GAME OVER', 52, PALETTE.threatBright, { font: FONT_DISP, bold: '900', stroke: 6 }),
        this.goRankBadge, this.goRankText, this.newBestBg, this.newBestText,
        this.txt(cx, 122, 'FINAL SCORE', 13, PALETTE.brassBright),
        this.finalScoreText, this.deathTitleText, this.deathDetailText, this.deathTipText,
      ]);

      this.statValues = ['WAVE REACHED', 'MAX CHAIN', 'RISK BONUS', 'FOES SNAPPED & GRAZES'].map((label, idx) => {
        const sx = 26 + (idx % 2) * (cellW + 16) + cellW * 0.5;
        const sy = 304 + Math.floor(idx / 2) * 52;
        const vTxt = this.txt(sx, sy + 32, '-', 15, PALETTE.wireHot);
        this.gameOverCard.add([this.txt(sx, sy + 13, label, 11, PALETTE.ivorySoft), vTxt]);
        return vTxt;
      });

      this.ledgerLine = this.txt(cx, 453, '', 13, PALETTE.ivory);
      const restartBtn = this.add.rectangle(cx, 514, cardW - 64, 52, PALETTE.playerBodyHex)
        .setStrokeStyle(2.5, PALETTE.ivoryHex)
        .setInteractive({ useHandCursor: true });
      restartBtn.on('pointerdown', () => this.runtime.input && this.runtime.input.triggerRestart());

      this.gameOverCard.add([
        this.txt(cx, 430, 'WAVE-BY-WAVE SCORE LEDGER', 11, PALETTE.brassBright),
        this.ledgerLine, restartBtn,
        this.txt(cx, 514, 'PRESS [SPACE] / [R] / CLICK · 0 ms INSTANT RESTART', 18, '#07121e', { font: FONT_DISP, bold: '900' }),
      ]);
    }

    update() {
      this.syncOverlays();
    }

    syncOverlays() {
      const { state } = this.runtime.world;
      const onTitle = state.screen === SCREEN.TITLE;
      this.titleContainer.setVisible(onTitle);
      if (onTitle) {
        this.playBtn.setAlpha(0.9 + Math.sin(state.time * 5) * 0.1);
        this.modeCards.forEach(({ rect, mName }, idx) => {
          const active = idx === state.modeIndex;
          rect.setFillStyle(active ? 0x1d355e : 0x12203a).setStrokeStyle(active ? 2.6 : 1.6, active ? PALETTE.brassBrightHex : 0x45608c);
          mName.setColor(active ? PALETTE.brassBright : PALETTE.ivory);
        });
      }

      this.pauseContainer.setVisible(state.screen === SCREEN.PAUSED);

      const isOver = state.screen === SCREEN.GAME_OVER;
      this.gameOverScrim.setVisible(isOver);
      this.gameOverCard.setVisible(isOver);
      if (isOver) {
        const cardW = 610;
        const cardH = 564;
        const deathOnLeft = state.deathCause && state.deathCause.x < ARENA.centerX;
        const cardX = state.deathCause ? (deathOnLeft ? ARENA.right - cardW - 22 : ARENA.left + 22) : CANVAS.width * 0.5 - cardW * 0.5;
        this.gameOverCard.setPosition(cardX, ARENA.centerY - cardH * 0.5);

        this.goRankText.setText(`RANK ${state.scoring.rankGrade}`);
        const showBest = state.scoring.isNewBest && state.scoring.score > 0;
        this.newBestBg.setVisible(showBest);
        this.newBestText.setVisible(showBest);
        this.finalScoreText.setText(state.scoring.score.toLocaleString('en-US'));

        const dc = state.deathCause;
        this.deathTitleText.setText(dc ? `ELIMINATED BY: ${dc.label} · WAVE ${String(dc.wave).padStart(2, '0')}` : 'HULL DESTROYED');
        this.deathDetailText.setText(dc ? dc.reasonLine : '');
        this.deathTipText.setText(dc ? dc.counterTip : '');

        const gz = state.scoring.grazeCount;
        this.statValues[0].setText(`WAVE ${String(state.wave).padStart(2, '0')} / 15`);
        this.statValues[1].setText(`×${state.scoring.maxChain} (${state.scoring.bestSnapKills} SNAP)`);
        this.statValues[2].setText(`+${state.scoring.riskBonusPoints.toLocaleString('en-US')}`);
        this.statValues[3].setText(`${state.scoring.totalKills} FOES · ${gz} ${gz === 1 ? 'GRAZE' : 'GRAZES'}`);

        const ledger = state.scoring.waveLedger.slice(-5).map((w) => `W${w.wave}: +${w.earned.toLocaleString('en-US')}`);
        this.ledgerLine.setText(ledger.length > 0 ? ledger.join('  ·  ') : `WAVE ${state.wave}: ${state.scoring.score.toLocaleString('en-US')} PTS`);
      }
    }
  };
}
