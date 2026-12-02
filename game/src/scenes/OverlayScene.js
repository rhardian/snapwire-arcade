// Phaser 4 parallel OverlayScene: studio arcade marquee HUD, boss armor gauge, Title attract card, Pause, and Game Over scorecard.

import { ARENA, CANVAS, HUD_BAR, PALETTE, PLAYER_CFG, SCORE_CFG, SCREEN, WIRE_CFG } from '../config.js';
import { ENEMY_KIND } from '../sim/enemies.js';
import { isBossWave } from '../sim/waves.js';

export function createOverlaySceneClass() {
  const Phaser = window.Phaser;

  return class OverlayScene extends Phaser.Scene {
    constructor() {
      super({ key: 'OverlayScene' });
      this.runtime = null;
      this.lifeIcons = [];
    }

    create() {
      this.runtime = this.registry.get('runtime');

      this.buildTopMarqueeHud();
      this.buildBossBar();
      this.buildWaveBanner();
      this.buildTitleOverlay();
      this.buildPauseOverlay();
      this.buildGameOverOverlay();

      this.refreshHud();
    }

    buildTopMarqueeHud() {
      this.hudGfx = this.add.graphics().setDepth(10);
      this.hudDynGfx = this.add.graphics().setDepth(11);

      // Static marquee bezel background
      this.hudGfx.fillStyle(0x0b1426, 0.98);
      this.hudGfx.fillRect(0, 0, CANVAS.width, HUD_BAR.height);
      this.hudGfx.fillStyle(PALETTE.brassHex, 1);
      this.hudGfx.fillRect(0, HUD_BAR.height - 3, CANVAS.width, 3);
      this.hudGfx.fillStyle(0x3a280e, 1);
      this.hudGfx.fillRect(0, HUD_BAR.height - 5, CANVAS.width, 2);

      // Top-left: LIVES + sculpted shield icons + CREDIT badge + OVERDRIVE meter
      this.add.text(26, 10, 'LIVES', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: PALETTE.brassBright,
      }).setDepth(12);

      for (let i = 0; i < PLAYER_CFG.maxLives; i += 1) {
        const icon = this.add.image(42 + i * 38, 49, 'life-shield-on').setScale(0.52).setDepth(12);
        this.lifeIcons.push(icon);
      }

      this.hudGfx.fillStyle(PALETTE.brassHex, 0.14);
      this.hudGfx.fillRoundedRect(166, 20, 118, 38, 7);
      this.hudGfx.lineStyle(1.8, PALETTE.brassHex, 0.9);
      this.hudGfx.strokeRoundedRect(166, 20, 118, 38, 7);
      this.creditText = this.add.text(225, 39, 'CREDIT 01', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.ivorySoft,
      }).setOrigin(0.5).setDepth(12);

      this.odLabel = this.add.text(302, 16, 'OVERDRIVE', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.ivorySoft,
      }).setDepth(12);

      // Top-center: Giant high-contrast SCORE + HI-SCORE
      this.add.text(CANVAS.width * 0.5, 8, 'SCORE', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.brassBright,
      }).setOrigin(0.5, 0).setDepth(12);

      this.scoreText = this.add.text(CANVAS.width * 0.5, 22, '000000', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '40px',
        fontStyle: '900',
        color: PALETTE.ivory,
        stroke: '#050912',
        strokeThickness: 4,
      }).setOrigin(0.5, 0).setDepth(12);

      this.hiScoreText = this.add.text(CANVAS.width * 0.5 + 102, 36, 'HI 000000', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.ivorySoft,
      }).setOrigin(0, 0.5).setDepth(12);

      // Top-right: WAVE plaque + CHAIN multiplier plaque
      this.waveText = this.add.text(999, 38, 'WAVE 01', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '23px',
        fontStyle: '900',
        color: PALETTE.ivory,
      }).setOrigin(0.5).setDepth(12);

      this.chainText = this.add.text(1170, 34, '×1 CHAIN', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '24px',
        fontStyle: '900',
        color: PALETTE.ivorySoft,
      }).setOrigin(0.5).setDepth(12);

      this.footerHint = this.add.text(ARENA.right - 8, CANVAS.height - 9, '[M] SOUND ON · [P] PAUSE · [R] RESTART', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#8aa0c2',
      }).setOrigin(1, 1).setAlpha(0.72).setDepth(12);
    }

    buildBossBar() {
      this.bossGfx = this.add.graphics().setDepth(13);
      const barW = 470;
      const barX = CANVAS.width * 0.5 - barW * 0.5;
      const barY = ARENA.top + 12;

      this.bossTitle = this.add.text(barX, barY, 'IRON WARDEN · BOSS', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: PALETTE.threatBright,
      }).setDepth(14).setVisible(false);

      this.bossTip = this.add.text(barX + barW, barY, 'SNAP 2+ ORBITING RELAYS TO SHATTER', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.brassBright,
      }).setOrigin(1, 0).setDepth(14).setVisible(false);
    }

    buildWaveBanner() {
      this.bannerMain = this.add.text(CANVAS.width * 0.5, ARENA.top + 86, '', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '34px',
        fontStyle: '900',
        color: PALETTE.brassBright,
        stroke: '#050912',
        strokeThickness: 7,
      }).setOrigin(0.5).setDepth(14).setVisible(false);

      this.bannerSub = this.add.text(CANVAS.width * 0.5, ARENA.top + 118, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.ivory,
        stroke: '#050912',
        strokeThickness: 5,
      }).setOrigin(0.5).setDepth(14).setVisible(false);
    }

    buildTitleOverlay() {
      this.titleContainer = this.add.container(0, 0).setDepth(20);

      const scrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x060b16, 0.44);
      const cardW = 810;
      const cardH = 496;
      const cardX = CANVAS.width * 0.5 - cardW * 0.5;
      const cardY = ARENA.centerY - cardH * 0.5;

      const cardGfx = this.add.graphics();
      cardGfx.fillStyle(0x0b1326, 0.91);
      cardGfx.fillRoundedRect(cardX, cardY, cardW, cardH, 16);
      cardGfx.lineStyle(3, PALETTE.brassHex, 1);
      cardGfx.strokeRoundedRect(cardX, cardY, cardW, cardH, 16);

      // Decorative forged brass inner frame corner highlights
      cardGfx.lineStyle(1.5, PALETTE.brassBrightHex, 0.28);
      cardGfx.strokeRoundedRect(cardX + 10, cardY + 10, cardW - 20, cardH - 20, 11);

      // Electric Snapwire slash linking Striker & Brass Pylon emblems across the title crest
      cardGfx.lineStyle(8, PALETTE.wireWarmHex, 0.36);
      cardGfx.lineBetween(cardX + 96, cardY + 112, cardX + cardW - 96, cardY + 72);
      cardGfx.lineStyle(2.8, PALETTE.wireHotHex, 0.96);
      cardGfx.lineBetween(cardX + 96, cardY + 112, cardX + cardW - 96, cardY + 72);

      const emblemStriker = this.add.image(cardX + 96, cardY + 112, 'striker-hull').setScale(0.58).setRotation(-0.08);
      const emblemPylon = this.add.image(cardX + cardW - 96, cardY + 72, 'pylon-base').setScale(0.58);

      const titleWord = this.add.text(CANVAS.width * 0.5, cardY + 94, 'SNAPWIRE', {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: '78px',
        fontStyle: '900',
        color: PALETTE.ivory,
        stroke: '#050912',
        strokeThickness: 8,
      }).setOrigin(0.5);

      const subtitle = this.add.text(CANVAS.width * 0.5, cardY + 148, 'STRETCH THE ARC  ·  HERD THE SWARM  ·  SNAP FOR MASSIVE CHAINS', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.brassBright,
      }).setOrigin(0.5);

      this.titleContainer.add([scrim, cardGfx, emblemStriker, emblemPylon, titleWord, subtitle]);

      // 3-step 10-second rule studio cards
      const rules = [
        { step: '1. MOVE & GRAZE', keys: 'WASD / ARROWS', desc: 'Dodge red beams & skim close to charge OVERDRIVE', hex: PALETTE.playerBodyHex, css: PALETTE.playerBody },
        { step: '2. PIN & STRETCH', keys: 'HOLD CLICK / SPACE', desc: 'Pin brass pylon & drag taut wire across enemies to LOCK', hex: PALETTE.wireWarmHex, css: PALETTE.wireWarm },
        { step: '3. SNAP TO CHAIN', keys: 'RELEASE / R-CLICK', desc: 'Detonate 2–6+ locked targets at once for ×2–×12 chains!', hex: PALETTE.overdriveHex, css: PALETTE.overdrive },
      ];
      const boxW = 234;
      const boxH = 150;
      const gap = 22;
      const startX = CANVAS.width * 0.5 - (boxW * 3 + gap * 2) * 0.5;
      const boxY = cardY + 184;

      rules.forEach((rule, idx) => {
        const bx = startX + idx * (boxW + gap);
        cardGfx.fillStyle(0x13213c, 0.9);
        cardGfx.fillRoundedRect(bx, boxY, boxW, boxH, 10);
        cardGfx.lineStyle(2, rule.hex, 0.92);
        cardGfx.strokeRoundedRect(bx, boxY, boxW, boxH, 10);

        cardGfx.fillStyle(0x060b16, 0.85);
        cardGfx.fillRoundedRect(bx + 16, boxY + 46, boxW - 32, 26, 5);

        const hTxt = this.add.text(bx + boxW * 0.5, boxY + 25, rule.step, {
          fontFamily: 'monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: rule.css,
        }).setOrigin(0.5);

        const kTxt = this.add.text(bx + boxW * 0.5, boxY + 59, rule.keys, {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: PALETTE.ivory,
        }).setOrigin(0.5);

        const dTxt = this.add.text(bx + boxW * 0.5, boxY + 110, rule.desc, {
          fontFamily: '"Trebuchet MS", sans-serif',
          fontSize: '14px',
          color: PALETTE.ivorySoft,
          align: 'center',
          wordWrap: { width: boxW - 26 },
        }).setOrigin(0.5);

        this.titleContainer.add([hTxt, kTxt, dTxt]);
      });

      // Interactive glowing PLAY CTA button
      const btnW = 430;
      const btnH = 58;
      const btnX = CANVAS.width * 0.5;
      const btnY = cardY + 398;
      this.playBtnBg = this.add.rectangle(btnX, btnY, btnW, btnH, PALETTE.brassBrightHex)
        .setStrokeStyle(3, PALETTE.ivoryHex)
        .setInteractive({ useHandCursor: true });
      this.playBtnBg.on('pointerdown', () => {
        if (this.runtime.input) this.runtime.input.triggerStart();
      });

      const playLabel = this.add.text(btnX, btnY, 'PRESS SPACE OR CLICK TO PLAY', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '22px',
        fontStyle: '900',
        color: '#08101f',
      }).setOrigin(0.5);

      const footer = this.add.text(CANVAS.width * 0.5, cardY + 462, '[R] INSTANT RESTART   ·   [P] PAUSE   ·   [M] MUTE AUDIO', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: PALETTE.ivorySoft,
      }).setOrigin(0.5);

      this.titleContainer.add([this.playBtnBg, playLabel, footer]);
    }

    buildPauseOverlay() {
      this.pauseContainer = this.add.container(0, 0).setDepth(22).setVisible(false);
      const scrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x050912, 0.72);
      const title = this.add.text(CANVAS.width * 0.5, ARENA.centerY - 24, 'PAUSED', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '58px',
        fontStyle: '900',
        color: PALETTE.brassBright,
        stroke: '#050912',
        strokeThickness: 6,
      }).setOrigin(0.5);
      const hint = this.add.text(CANVAS.width * 0.5, ARENA.centerY + 34, 'PRESS [P] OR [ESC] TO RESUME   ·   [R] INSTANT RESTART', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: PALETTE.ivory,
      }).setOrigin(0.5);
      this.pauseContainer.add([scrim, title, hint]);
    }

    buildGameOverOverlay() {
      this.gameOverScrim = this.add.rectangle(ARENA.centerX, ARENA.centerY, ARENA.width, ARENA.height, 0x050912, 0.48)
        .setDepth(24)
        .setVisible(false);
      this.gameOverCard = this.add.container(0, 0).setDepth(25).setVisible(false);

      const cardW = 548;
      const cardH = 478;
      const cx = cardW * 0.5;
      const gfx = this.add.graphics();
      gfx.fillStyle(0x0b1326, 0.94);
      gfx.fillRoundedRect(0, 0, cardW, cardH, 16);
      gfx.lineStyle(3, PALETTE.threatHex, 1);
      gfx.strokeRoundedRect(0, 0, cardW, cardH, 16);

      // Cause of death red plaque background
      gfx.fillStyle(PALETTE.threatHex, 0.22);
      gfx.fillRoundedRect(32, 232, cardW - 64, 42, 8);
      gfx.lineStyle(1.8, PALETTE.threatHex, 1);
      gfx.strokeRoundedRect(32, 232, cardW - 64, 42, 8);

      // 4 stat cells
      const cellW = (cardW - 80) * 0.5;
      for (let i = 0; i < 4; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        gfx.fillStyle(0x13213c, 0.88);
        gfx.fillRoundedRect(32 + col * (cellW + 16), 288 + row * 54, cellW, 44, 7);
      }

      // Add card graphics FIRST so all text & stat values render crisply on top!
      this.gameOverCard.add(gfx);

      const header = this.add.text(cx, 54, 'GAME OVER', {
        fontFamily: '"Trebuchet MS", sans-serif',
        fontSize: '54px',
        fontStyle: '900',
        color: PALETTE.threatBright,
        stroke: '#050912',
        strokeThickness: 6,
      }).setOrigin(0.5);

      this.newBestBg = this.add.rectangle(cx, 102, 224, 26, PALETTE.brassBrightHex);
      this.newBestText = this.add.text(cx, 102, '★ NEW HIGH SCORE ★', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#08101f',
      }).setOrigin(0.5);

      const scoreLabel = this.add.text(cx, 140, 'FINAL SCORE', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.brassBright,
      }).setOrigin(0.5);

      this.finalScoreText = this.add.text(cx, 186, '0', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '58px',
        fontStyle: '900',
        color: PALETTE.ivory,
        stroke: '#050912',
        strokeThickness: 5,
      }).setOrigin(0.5);

      this.deathCauseText = this.add.text(cx, 253, 'ELIMINATED BY: HAZARD', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      }).setOrigin(0.5);

      this.gameOverCard.add([
        header, this.newBestBg, this.newBestText,
        scoreLabel, this.finalScoreText, this.deathCauseText,
      ]);

      this.statValues = [];
      const statTitles = ['WAVE REACHED', 'MAX CHAIN', 'RISK BONUS', 'ENEMIES SNAPPED'];
      statTitles.forEach((label, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = 32 + col * (cellW + 16) + cellW * 0.5;
        const sy = 288 + row * 54;
        const lTxt = this.add.text(sx, sy + 13, label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: PALETTE.ivorySoft,
        }).setOrigin(0.5);
        const vTxt = this.add.text(sx, sy + 32, '-', {
          fontFamily: 'monospace',
          fontSize: '16px',
          fontStyle: 'bold',
          color: PALETTE.wireHot,
        }).setOrigin(0.5);
        this.statValues.push(vTxt);
        this.gameOverCard.add([lTxt, vTxt]);
      });

      const restartBtn = this.add.rectangle(cx, 430, cardW - 84, 50, PALETTE.playerBodyHex)
        .setStrokeStyle(2.5, PALETTE.ivoryHex)
        .setInteractive({ useHandCursor: true });
      restartBtn.on('pointerdown', () => {
        if (this.runtime.input) this.runtime.input.triggerRestart();
      });
      const restartLabel = this.add.text(cx, 430, 'PRESS [SPACE] / [R] / CLICK · INSTANT RESTART', {
        fontFamily: '"Trebuchet MS", monospace',
        fontSize: '18px',
        fontStyle: '900',
        color: '#07121e',
      }).setOrigin(0.5);

      this.gameOverCard.add([restartBtn, restartLabel]);
    }

    update() {
      this.refreshHud();
    }

    refreshHud() {
      const { world, audio } = this.runtime;
      const state = world.state;

      // Update sculpted life shield pips
      for (let i = 0; i < this.lifeIcons.length; i += 1) {
        this.lifeIcons[i].setTexture(i < state.player.lives ? 'life-shield-on' : 'life-shield-off');
      }

      this.creditText.setText(`CREDIT ${String(state.credits).padStart(2, '0')}`);
      const shownScore = state.screen === SCREEN.TITLE ? 0 : state.scoring.score;
      this.scoreText.setText(String(shownScore).padStart(6, '0'));
      this.hiScoreText
        .setText(`HI ${String(state.scoring.highScore).padStart(6, '0')}`)
        .setColor(state.scoring.isNewBest ? PALETTE.wireWarm : PALETTE.ivorySoft);

      // Dynamic HUD plaques & progress meters
      const g = this.hudDynGfx;
      g.clear();

      // Overdrive capacitor gauge
      const odRatio = state.wire.overdriveCharge / WIRE_CFG.overdriveMax;
      const odReady = state.wire.overdriveReady;
      this.odLabel
        .setText(odReady ? 'OVERDRIVE READY!' : 'OVERDRIVE')
        .setColor(odReady ? PALETTE.overdrive : PALETTE.ivorySoft);
      g.fillStyle(0xffffff, 0.08);
      g.fillRoundedRect(302, 34, 152, 18, 5);
      if (odRatio > 0) {
        g.fillStyle(odReady ? PALETTE.overdriveHex : PALETTE.wireWarmHex, 1);
        g.fillRoundedRect(304, 36, Math.max(8, 148 * odRatio), 14, 4);
      }
      g.lineStyle(1.6, odReady ? PALETTE.overdriveHex : PALETTE.brassHex, odReady ? 1 : 0.65);
      g.strokeRoundedRect(302, 34, 152, 18, 5);

      // Wave plaque
      const bossWave = isBossWave(state.wave);
      g.fillStyle(bossWave ? PALETTE.threatHex : PALETTE.brassHex, bossWave ? 0.24 : 0.14);
      g.fillRoundedRect(922, 14, 154, 48, 8);
      g.lineStyle(2, bossWave ? PALETTE.threatHex : PALETTE.brassHex, 1);
      g.strokeRoundedRect(922, 14, 154, 48, 8);
      this.waveText
        .setText(`WAVE ${String(state.wave).padStart(2, '0')}`)
        .setColor(bossWave ? PALETTE.threatBright : PALETTE.ivory);

      // Chain plaque + decay meter
      const chainHot = state.scoring.chain > 1;
      g.fillStyle(chainHot ? PALETTE.wireWarmHex : 0xffffff, chainHot ? 0.22 : 0.06);
      g.fillRoundedRect(1088, 14, 164, 48, 8);
      g.lineStyle(2, chainHot ? PALETTE.wireWarmHex : 0x5c7094, 0.9);
      g.strokeRoundedRect(1088, 14, 164, 48, 8);
      this.chainText
        .setText(`×${state.scoring.chain} CHAIN`)
        .setColor(chainHot ? PALETTE.wireHot : PALETTE.ivorySoft);
      if (chainHot) {
        const ratio = Math.max(0, state.scoring.chainTimer / SCORE_CFG.chainDecaySeconds);
        g.fillStyle(0xffffff, 0.16);
        g.fillRect(1102, 52, 136, 4);
        g.fillStyle(PALETTE.wireWarmHex, 1);
        g.fillRect(1102, 52, 136 * ratio, 4);
      }

      const muted = audio ? audio.isMuted() : false;
      this.footerHint
        .setVisible(state.screen === SCREEN.PLAYING)
        .setText(muted ? '[M] SOUND OFF · [P] PAUSE · [R] RESTART' : '[M] SOUND ON · [P] PAUSE · [R] RESTART');

      // Boss health bar
      this.bossGfx.clear();
      const boss = state.screen === SCREEN.PLAYING ? state.enemies.find((e) => e.kind === ENEMY_KIND.BOSS) : null;
      this.bossTitle.setVisible(Boolean(boss));
      this.bossTip.setVisible(Boolean(boss));
      if (boss) {
        const barW = 470;
        const barX = CANVAS.width * 0.5 - barW * 0.5;
        const barY = ARENA.top + 12;
        this.bossGfx.fillStyle(0x09101f, 0.88);
        this.bossGfx.fillRoundedRect(barX - 16, barY - 6, barW + 32, 44, 8);
        this.bossGfx.lineStyle(1.8, PALETTE.threatHex, 1);
        this.bossGfx.strokeRoundedRect(barX - 16, barY - 6, barW + 32, 44, 8);

        const segGap = 6;
        const segW = (barW - segGap * (boss.maxHp - 1)) / boss.maxHp;
        for (let i = 0; i < boss.maxHp; i += 1) {
          this.bossGfx.fillStyle(i < boss.hp ? PALETTE.threatHex : 0xffffff, i < boss.hp ? 1 : 0.14);
          this.bossGfx.fillRoundedRect(barX + i * (segW + segGap), barY + 19, segW, 13, 3);
        }
      }

      // Wave banner
      const showBanner = state.screen === SCREEN.PLAYING && state.fx.bannerTimer > 0;
      this.bannerMain.setVisible(showBanner);
      this.bannerSub.setVisible(showBanner && Boolean(state.fx.bannerSubtext));
      if (showBanner) {
        const alpha = Math.min(1, state.fx.bannerTimer * 1.4);
        this.bannerMain.setText(state.fx.bannerText).setAlpha(alpha);
        this.bannerSub.setText(state.fx.bannerSubtext).setAlpha(alpha);
      }

      // Screen overlays
      this.titleContainer.setVisible(state.screen === SCREEN.TITLE);
      if (state.screen === SCREEN.TITLE) {
        this.playBtnBg.setAlpha(0.88 + Math.sin(state.time * 5) * 0.12);
      }

      this.pauseContainer.setVisible(state.screen === SCREEN.PAUSED);

      const isOver = state.screen === SCREEN.GAME_OVER;
      this.gameOverScrim.setVisible(isOver);
      this.gameOverCard.setVisible(isOver);
      if (isOver) {
        const cardW = 548;
        const cardH = 478;
        const deathOnLeft = state.deathCause && state.deathCause.x < ARENA.centerX;
        const cardX = state.deathCause
          ? (deathOnLeft ? ARENA.right - cardW - 32 : ARENA.left + 32)
          : CANVAS.width * 0.5 - cardW * 0.5;
        const cardY = ARENA.centerY - cardH * 0.5;
        this.gameOverCard.setPosition(cardX, cardY);

        const showBest = state.scoring.isNewBest && state.scoring.score > 0;
        this.newBestBg.setVisible(showBest);
        this.newBestText.setVisible(showBest);
        this.finalScoreText.setText(state.scoring.score.toLocaleString('en-US'));

        const cause = state.deathCause
          ? `${state.deathCause.label} · WAVE ${String(state.deathCause.wave).padStart(2, '0')}`
          : 'HULL DESTROYED';
        this.deathCauseText.setText(`ELIMINATED BY: ${cause}`);

        this.statValues[0].setText(`WAVE ${String(state.wave).padStart(2, '0')}`);
        this.statValues[1].setText(`×${state.scoring.maxChain} (${state.scoring.bestSnapKills} SNAP)`);
        this.statValues[2].setText(`+${state.scoring.riskBonusPoints.toLocaleString('en-US')}`);
        const gz = state.scoring.grazeCount;
        this.statValues[3].setText(`${state.scoring.totalKills}  ·  ${gz} ${gz === 1 ? 'GRAZE' : 'GRAZES'}`);
      }
    }
  };
}
