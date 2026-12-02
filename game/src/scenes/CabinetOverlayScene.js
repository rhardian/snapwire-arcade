// Phaser 4 CabinetOverlayScene: Warm Parchment 2-Row Illustrated Automaton Bestiary, 4 Modes, Pause, and "THE TALLY" Forensic Game Over.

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

    txt(x, y, str, size, color, { font = FONT_MONO, bold = 'bold', ox = 0.5, oy = 0.5, stroke = 0, strokeCol = PALETTE.ink } = {}) {
      const style = { fontFamily: font, fontSize: `${size}px`, fontStyle: bold, color };
      if (stroke) { style.stroke = strokeCol; style.strokeThickness = stroke; }
      return this.add.text(x, y, str, style).setOrigin(ox, oy);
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
      const scrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x1a120e, 0.36);

      const cardW = 1146;
      const cardH = 620;
      const cardX = CANVAS.width * 0.5 - cardW * 0.5;
      const cardY = ARENA.centerY - cardH * 0.5;

      const gfx = this.add.graphics();
      // Drop shadow under parchment cabinet placard
      gfx.fillStyle(PALETTE.inkHex, 0.35).fillRoundedRect(cardX + 7, cardY + 8, cardW, cardH, 16);
      gfx.fillStyle(PALETTE.parchmentHex, 0.98).fillRoundedRect(cardX, cardY, cardW, cardH, 16);
      gfx.lineStyle(4, PALETTE.inkHex, 1).strokeRoundedRect(cardX, cardY, cardW, cardH, 16);
      gfx.lineStyle(2, PALETTE.brassHex, 0.7).strokeRoundedRect(cardX + 9, cardY + 9, cardW - 18, cardH - 18, 11);

      // Inked golden Snapwire spanning Striker & Pylon across top banner
      gfx.lineStyle(11, PALETTE.inkHex, 0.9).lineBetween(cardX + 118, cardY + 62, cardX + cardW - 118, cardY + 52);
      gfx.lineStyle(6, PALETTE.wireWarmHex, 1).lineBetween(cardX + 118, cardY + 62, cardX + cardW - 118, cardY + 52);
      gfx.lineStyle(2.4, 0xffffff, 1).lineBetween(cardX + 118, cardY + 62, cardX + cardW - 118, cardY + 52);

      this.titleContainer.add([
        scrim, gfx,
        this.add.image(cardX + 118, cardY + 62, 'striker-hull').setScale(0.68).setRotation(-0.04),
        this.add.image(cardX + cardW - 118, cardY + 52, 'pylon-claws').setScale(0.6),
        this.add.image(cardX + cardW - 118, cardY + 52, 'pylon-base').setScale(0.64),
        this.txt(CANVAS.width * 0.5, cardY + 56, 'SNAPWIRE', 70, PALETTE.brassBright, { font: FONT_DISP, bold: '900', stroke: 9 }),
        this.txt(CANVAS.width * 0.5, cardY + 104, 'PIN THE PYLON  ·  STRETCH ACROSS AUTOMATONS  ·  SNAP FOR ×12 CHAINS', 14, PALETTE.inkSoft),
      ]);

      // 3-step illustrated 10-second rule strip
      const ruleW = 350;
      const ruleH = 54;
      const ruleGap = 16;
      const ruleStartX = CANVAS.width * 0.5 - (ruleW * 3 + ruleGap * 2) * 0.5;
      const ruleY = cardY + 122;
      const steps = [
        ['1. MOVE & GRAZE  [WASD]', 'Skim foes & beams for OVERDRIVE', PALETTE.playerBodyHex],
        ['2. PIN & STRETCH  [HOLD CLICK / SPACE]', 'Sweep taut wire to LOCK targets', PALETTE.brassHex],
        ['3. SNAP TO CHAIN  [RELEASE / R-CLICK]', 'Detonate 2–6+ foes for ×2–×12', PALETTE.threatHex],
      ];
      steps.forEach(([head, sub, badgeHex], i) => {
        const bx = ruleStartX + i * (ruleW + ruleGap);
        gfx.fillStyle(PALETTE.parchmentMidHex, 1).fillRoundedRect(bx, ruleY, ruleW, ruleH, 8);
        gfx.lineStyle(2.4, PALETTE.inkHex, 1).strokeRoundedRect(bx, ruleY, ruleW, ruleH, 8);
        gfx.fillStyle(badgeHex, 1).fillRoundedRect(bx + 2, ruleY + 2, 7, ruleH - 4, 3);
        this.titleContainer.add([
          this.txt(bx + ruleW * 0.5 + 4, ruleY + 18, head, 12, PALETTE.ink),
          this.txt(bx + ruleW * 0.5 + 4, ruleY + 38, sub, 12, PALETTE.inkSoft, { font: FONT_DISP, bold: 'normal' }),
        ]);
      });

      // BIG 2-ROW COLLECTOR-CARD AUTOMATON BESTIARY (like classic cabinet fighter-select!)
      this.titleContainer.add(this.txt(CANVAS.width * 0.5, cardY + 194, 'WORKSHOP BESTIARY — 10 WIND-UP FOES & 3 CLOCKWORK DREADNOUGHT BOSSES', 13, PALETTE.brassDark));

      const row1 = BESTIARY_GALLERY.slice(0, 7);
      const row2 = BESTIARY_GALLERY.slice(7);
      const drawRow = (items, ry, cw, ch, gap) => {
        const sx = CANVAS.width * 0.5 - (items.length * cw + (items.length - 1) * gap) * 0.5;
        items.forEach((kind, idx) => {
          const spec = ENEMY_CATALOG[kind]; const boss = isBossKind(kind);
          const cx = sx + idx * (cw + gap); const ix = cx + cw * 0.5; const iy = ry + 39;
          gfx.fillStyle(boss ? 0xfbe1e4 : PALETTE.ivoryHex, 1).fillRoundedRect(cx, ry, cw, ch, 9);
          gfx.lineStyle(2.6, boss ? PALETTE.threatHex : PALETTE.inkHex, 1).strokeRoundedRect(cx, ry, cw, ch, 9);
          gfx.fillStyle(boss ? PALETTE.threatHex : PALETTE.woodDarkHex, 1).fillRoundedRect(cx + 3, ry + ch - 24, cw - 6, 21, 5);
          const icons = kind === ENEMY_KIND.LANCER
            ? [this.add.image(ix, iy, 'enemy-lancer-prong').setScale(0.52).setOrigin(0.45, 0.72).setRotation(-0.18),
               this.add.image(ix, iy, 'enemy-lancer-prong').setScale(0.52, -0.52).setOrigin(0.45, 0.72).setRotation(0.18),
               this.add.image(ix, iy, 'enemy-lancer-body').setScale(0.52)]
            : kind === ENEMY_KIND.CUTTER
              ? [this.add.image(ix, iy, 'enemy-cutter-blade').setScale(0.52), this.add.image(ix, iy, 'enemy-cutter-hub').setScale(0.52)]
              : kind === ENEMY_KIND.BOSS_WARDEN
                ? [this.add.image(ix, iy, 'boss-gear').setScale(0.26), this.add.image(ix, iy, 'boss-hull').setScale(0.26)]
                : [this.add.image(ix, iy, spec.texture).setScale(boss ? 0.27 : 0.54)];
          this.titleContainer.add([...icons, this.txt(cx + 22, ry + 13, `W${spec.waveIntro}`, 11, boss ? PALETTE.threat : PALETTE.brassDark), this.txt(ix, ry + ch - 13, boss ? spec.name : spec.short, 11, PALETTE.ivory)]);
        });
      };

      drawRow(row1, cardY + 208, 146, 102, 10);
      drawRow(row2, cardY + 320, 172, 102, 10);

      // 4 Playable Modes Selector Bar
      const modeY = cardY + 436;
      const modeW = 260;
      const modeH = 56;
      const modeGap = 14;
      const modeStartX = CANVAS.width * 0.5 - (modeW * 4 + modeGap * 3) * 0.5;

      GAME_MODES.forEach((mode, idx) => {
        const mx = modeStartX + idx * (modeW + modeGap);
        const rect = this.add.rectangle(mx + modeW * 0.5, modeY + modeH * 0.5, modeW, modeH, PALETTE.parchmentMidHex)
          .setStrokeStyle(2.6, PALETTE.inkHex)
          .setInteractive({ useHandCursor: true });
        rect.on('pointerdown', () => this.runtime.input && this.runtime.input.selectMode(idx));
        const mName = this.txt(mx + modeW * 0.5, modeY + 20, `[${idx + 1}] ${mode.name}`, 13, PALETTE.ink);
        const mTag = this.txt(mx + modeW * 0.5, modeY + 40, mode.tag, 11, PALETTE.inkSoft, { bold: 'normal' });
        this.modeCards.push({ rect, mName, mTag });
        this.titleContainer.add([rect, mName, mTag]);
      });

      const btnY = cardY + 540;
      this.playBtn = this.add.rectangle(CANVAS.width * 0.5, btnY, 480, 56, PALETTE.playerBodyHex)
        .setStrokeStyle(3.5, PALETTE.inkHex)
        .setInteractive({ useHandCursor: true });
      this.playBtn.on('pointerdown', () => this.runtime.input && this.runtime.input.triggerStart());

      this.titleContainer.add([
        this.playBtn,
        this.txt(CANVAS.width * 0.5, btnY, 'PRESS SPACE OR CLICK TO PLAY', 23, PALETTE.ivory, { font: FONT_DISP, bold: '900', stroke: 4 }),
        this.txt(CANVAS.width * 0.5, cardY + 592, '[1–4] MODE   ·   [R] INSTANT RESTART   ·   [P] PAUSE   ·   [M] MUTE AUDIO', 12, PALETTE.inkSoft),
      ]);
    }

    buildPauseOverlay() {
      this.pauseContainer = this.add.container(0, 0).setDepth(22).setVisible(false);
      const box = this.add.rectangle(CANVAS.width * 0.5, ARENA.centerY, 540, 176, PALETTE.parchmentHex).setStrokeStyle(4, PALETTE.inkHex);
      this.pauseContainer.add([
        this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x1a120e, 0.5),
        box,
        this.txt(CANVAS.width * 0.5, ARENA.centerY - 26, 'PAUSED', 54, PALETTE.ink, { font: FONT_DISP, bold: '900' }),
        this.txt(CANVAS.width * 0.5, ARENA.centerY + 34, '[P] / [ESC] RESUME   ·   [R] INSTANT RESTART', 16, PALETTE.inkSoft),
      ]);
    }

    buildForensicGameOverOverlay() {
      this.gameOverScrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x1a120e, 0.28).setDepth(24).setVisible(false);
      this.gameOverCard = this.add.container(0, 0).setDepth(25).setVisible(false);

      const cardW = 616;
      const cardH = 594;
      const cx = cardW * 0.5;
      const cellW = (cardW - 68) * 0.5;

      const gfx = this.add.graphics();
      gfx.fillStyle(PALETTE.inkHex, 0.35).fillRoundedRect(7, 8, cardW, cardH, 16);
      gfx.fillStyle(PALETTE.parchmentHex, 0.99).fillRoundedRect(0, 0, cardW, cardH, 16);
      gfx.lineStyle(4, PALETTE.inkHex, 1).strokeRoundedRect(0, 0, cardW, cardH, 16);
      gfx.lineStyle(2.5, PALETTE.threatHex, 1).strokeRoundedRect(7, 7, cardW - 14, cardH - 14, 11);

      // Forensic Cause of Death box
      gfx.fillStyle(0xfbe2e6, 1).fillRoundedRect(26, 198, cardW - 52, 86, 9);
      gfx.lineStyle(2.4, PALETTE.threatHex, 1).strokeRoundedRect(26, 198, cardW - 52, 86, 9);

      // 4 Stat cells
      for (let i = 0; i < 4; i += 1) {
        const bx = 26 + (i % 2) * (cellW + 16);
        const by = 296 + Math.floor(i / 2) * 52;
        gfx.fillStyle(PALETTE.parchmentMidHex, 1).fillRoundedRect(bx, by, cellW, 44, 7);
        gfx.lineStyle(2, PALETTE.inkHex, 0.7).strokeRoundedRect(bx, by, cellW, 44, 7);
      }

      // Visual Wave-by-Wave Score Chart Panel
      gfx.fillStyle(PALETTE.ivoryHex, 1).fillRoundedRect(26, 408, cardW - 52, 102, 9);
      gfx.lineStyle(2.2, PALETTE.inkHex, 0.85).strokeRoundedRect(26, 408, cardW - 52, 102, 9);

      this.chartGfx = this.add.graphics();
      this.gameOverCard.add([gfx, this.chartGfx]);

      // Circular/stamped GRADE seal (inspired by vintage arcade tallies!)
      this.goRankBadge = this.add.circle(cx + 188, 56, 36, PALETTE.brassBrightHex).setStrokeStyle(3.5, PALETTE.inkHex);
      this.goRankText = this.txt(cx + 188, 56, 'S', 34, PALETTE.ink, { font: FONT_DISP, bold: '900' });
      this.newBestBg = this.add.rectangle(cx - 28, 94, 214, 24, PALETTE.threatHex).setStrokeStyle(2, PALETTE.inkHex);
      this.newBestText = this.txt(cx - 28, 94, '★ NEW HIGH SCORE ★', 12, PALETTE.ivory);
      this.finalScoreText = this.txt(cx - 28, 152, '0', 58, PALETTE.ink, { font: FONT_DISP, bold: '900' });

      this.deathTitleText = this.txt(cx, 216, 'WHY YOU DIED', 14, PALETTE.threat);
      this.deathDetailText = this.txt(cx, 242, '', 13, PALETTE.ink, { font: FONT_DISP, bold: 'bold' });
      this.deathTipText = this.txt(cx, 266, '', 12, PALETTE.brassDark);

      this.gameOverCard.add([
        this.txt(cx - 56, 48, 'GAME OVER', 50, PALETTE.threat, { font: FONT_DISP, bold: '900', stroke: 5 }),
        this.goRankBadge, this.goRankText, this.txt(cx + 188, 28, 'GRADE', 9, PALETTE.inkSoft),
        this.newBestBg, this.newBestText,
        this.txt(cx - 28, 117, 'THE TALLY · FINAL SCORE', 12, PALETTE.inkSoft),
        this.finalScoreText, this.deathTitleText, this.deathDetailText, this.deathTipText,
      ]);

      this.statValues = ['WAVE REACHED', 'MAX CHAIN', 'RISK BONUS', 'FOES SNAPPED & GRAZES'].map((label, idx) => {
        const sx = 26 + (idx % 2) * (cellW + 16) + cellW * 0.5;
        const sy = 296 + Math.floor(idx / 2) * 52;
        const vTxt = this.txt(sx, sy + 31, '-', 15, PALETTE.ink);
        this.gameOverCard.add([this.txt(sx, sy + 12, label, 10, PALETTE.inkSoft), vTxt]);
        return vTxt;
      });

      this.chartLabels = [];
      for (let i = 0; i < 5; i += 1) {
        const lbl = this.txt(0, 0, '', 11, PALETTE.ink).setVisible(false);
        this.chartLabels.push(lbl);
        this.gameOverCard.add(lbl);
      }

      const restartBtn = this.add.rectangle(cx, 548, cardW - 64, 52, PALETTE.playerBodyHex)
        .setStrokeStyle(3.2, PALETTE.inkHex)
        .setInteractive({ useHandCursor: true });
      restartBtn.on('pointerdown', () => this.runtime.input && this.runtime.input.triggerRestart());

      this.gameOverCard.add([
        this.txt(cx, 422, 'SCORE PROGRESSION BY WAVE', 11, PALETTE.brassDark),
        restartBtn,
        this.txt(cx, 548, 'PRESS [SPACE] / [R] / CLICK · INSTANT RESTART', 18, PALETTE.ivory, { font: FONT_DISP, bold: '900', stroke: 3.5 }),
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
        this.playBtn.setScale(1 + Math.sin(state.time * 4.5) * 0.012);
        this.modeCards.forEach(({ rect, mName, mTag }, idx) => {
          const active = idx === state.modeIndex;
          rect.setFillStyle(active ? PALETTE.brassBrightHex : PALETTE.parchmentMidHex)
            .setStrokeStyle(active ? 3.2 : 2, PALETTE.inkHex);
          mName.setColor(PALETTE.ink);
          mTag.setColor(active ? PALETTE.ink : PALETTE.inkSoft);
        });
      }

      this.pauseContainer.setVisible(state.screen === SCREEN.PAUSED);

      const isOver = state.screen === SCREEN.GAME_OVER;
      this.gameOverScrim.setVisible(isOver);
      this.gameOverCard.setVisible(isOver);
      if (isOver) {
        const cardW = 616;
        const cardH = 594;
        const deathOnLeft = state.deathCause && state.deathCause.x < ARENA.centerX;
        const cardX = state.deathCause ? (deathOnLeft ? ARENA.right - cardW - 22 : ARENA.left + 22) : CANVAS.width * 0.5 - cardW * 0.5;
        this.gameOverCard.setPosition(cardX, ARENA.centerY - cardH * 0.5);

        this.goRankText.setText(state.scoring.rankGrade);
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

        // Draw visual Wave-by-Wave Score Progression Bars
        const entries = [...state.scoring.waveLedger.slice(-4)];
        const currentWaveEarned = Math.max(0, state.scoring.score - state.scoring.waveStartScore);
        if (currentWaveEarned > 0) entries.push({ wave: state.wave, earned: currentWaveEarned, current: true });

        this.chartGfx.clear();
        const maxEarned = Math.max(1000, ...entries.map((e) => e.earned));
        const chartLeft = 48;
        const chartW = cardW - 96;
        const baseLine = 488;
        const maxBarH = 44;
        this.chartGfx.lineStyle(2, PALETTE.inkHex, 0.35).lineBetween(chartLeft, baseLine, chartLeft + chartW, baseLine);

        const count = Math.max(1, entries.length);
        const slotW = chartW / count;
        this.chartLabels.forEach((lbl, idx) => {
          if (idx >= entries.length) { lbl.setVisible(false); return; }
          const e = entries[idx];
          const barW = Math.min(82, slotW - 18);
          const barH = Math.max(8, (e.earned / maxEarned) * maxBarH);
          const bx = chartLeft + idx * slotW + (slotW - barW) * 0.5;
          const by = baseLine - barH;
          this.chartGfx.fillStyle(e.current ? PALETTE.threatHex : PALETTE.brassHex, 1).fillRoundedRect(bx, by, barW, barH, 4);
          this.chartGfx.lineStyle(2, PALETTE.inkHex, 1).strokeRoundedRect(bx, by, barW, barH, 4);
          lbl.setText(`W${e.wave} +${(e.earned / 1000).toFixed(1)}k`).setPosition(bx + barW * 0.5, baseLine + 11).setVisible(true);
        });
      }
    }
  };
}
