// Pure deterministic fixed-timestep SNAPWIRE game simulation decoupled from Phaser rendering.

import { ARENA, PALETTE, PLAYER_CFG, SCREEN, SIM, WIRE_CFG } from '../config.js';
import { createRng } from '../rng.js';
import { ENEMY_KIND, createEnemy, resetEnemyIds, updateEnemy } from './enemies.js';
import { createEffectsState, showBanner, spawnBurst, spawnLineSparks, spawnPopup, spawnRing, stepEffects, triggerShake } from './particles.js';
import { addPoints, awardGraze, awardShard, awardSnapKills, awardWaveClear, breakChain, createScoreState, loadHighScore, saveHighScore, stepScoreTimers } from './scoring.js';
import { isBossWave, spawnWaveEnemies, waveTitle } from './waves.js';
import { WIRE_STATE, addOverdrive, createWireState, launchAnchor, pointToSegmentDistanceSq, severWire, stepWire, triggerSnap } from './wire.js';

export function createWorld({ seed = 1, persistScore = true, audio = null } = {}) {
  let baseSeed = seed;
  let rng = createRng(baseSeed);

  const state = {
    screen: SCREEN.TITLE,
    time: 0,
    wave: 1,
    credits: 1,
    waveDelay: 0,
    player: createPlayer(),
    wire: createWireState(),
    enemies: [],
    shards: [],
    scoring: createScoreState(persistScore ? loadHighScore() : 0),
    fx: createEffectsState(),
    deathCause: null,
    aimX: ARENA.centerX + 210,
    aimY: ARENA.centerY - 40,
  };

  function createPlayer() {
    return {
      x: ARENA.centerX - 180,
      y: ARENA.centerY + 40,
      vx: 0,
      vy: 0,
      angle: 0,
      lives: PLAYER_CFG.maxLives,
      invuln: 0,
      trail: [],
    };
  }

  function resetRun(nextSeed = baseSeed, startPlaying = true) {
    baseSeed = nextSeed;
    rng = createRng(baseSeed);
    resetEnemyIds();

    const preservedHigh = state.scoring.highScore;
    state.screen = startPlaying ? SCREEN.PLAYING : SCREEN.TITLE;
    state.time = 0;
    state.wave = 1;
    state.waveDelay = 0;
    state.player = createPlayer();
    state.wire = createWireState();
    state.enemies = [];
    state.shards = [];
    state.scoring = createScoreState(preservedHigh);
    state.fx = createEffectsState();
    state.deathCause = null;
    state.aimX = ARENA.centerX + 220;
    state.aimY = ARENA.centerY - 40;

    beginWave(1);
    if (audio) audio.updateWireHum(false, 0, 0);
  }

  function beginWave(waveNum) {
    state.wave = waveNum;
    state.enemies = spawnWaveEnemies(waveNum, state.player, rng);
    showBanner(state.fx, `WAVE ${String(waveNum).padStart(2, '0')}`, waveTitle(waveNum), isBossWave(waveNum) ? 2.1 : 1.45);
    if (audio && isBossWave(waveNum)) audio.playBossWarning();
  }

  function spawnShardsAt(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const sp = rng.range(55, 165);
      state.shards.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 6.5,
        maxLife: 6.5,
        radius: 9,
      });
    }
  }

  function step(dt, input, { attractMode = false } = {}) {
    state.time += dt;
    state.aimX = input.aimX ?? state.aimX;
    state.aimY = input.aimY ?? state.aimY;

    if (input.mutePressed && audio) {
      audio.toggleMute();
    }

    if (!attractMode) {
      if (state.screen === SCREEN.TITLE && input.startPressed) {
        resetRun((Date.now() & 0xfffffff) || 1, true);
        return;
      }
      if (state.screen === SCREEN.GAME_OVER && (input.restartPressed || input.startPressed)) {
        resetRun((baseSeed + 7919) >>> 0, true);
        return;
      }
      if (state.screen === SCREEN.PLAYING && input.restartPressed) {
        resetRun((baseSeed + 7919) >>> 0, true);
        return;
      }
      if (input.pausePressed && (state.screen === SCREEN.PLAYING || state.screen === SCREEN.PAUSED)) {
        state.screen = state.screen === SCREEN.PAUSED ? SCREEN.PLAYING : SCREEN.PAUSED;
        if (state.screen === SCREEN.PAUSED && audio) audio.updateWireHum(false, 0, 0);
        return;
      }
      if (state.screen !== SCREEN.PLAYING) {
        stepEffects(state.fx, dt * 0.4);
        return;
      }
    }

    if (state.fx.hitstop > 0) {
      state.fx.hitstop = Math.max(0, state.fx.hitstop - dt);
      stepEffects(state.fx, dt * 0.35);
      return;
    }

    stepPlayer(dt, input);
    stepWireActions(dt, input);
    stepEnemiesAndTagging(dt, attractMode);
    stepShards(dt);
    stepScoreTimers(state.scoring, dt);
    stepEffects(state.fx, dt);

    if (audio && !attractMode) {
      audio.updateWireHum(state.wire.phase !== WIRE_STATE.IDLE, state.wire.tension, state.wire.taggedIds.size);
    }

    if (state.enemies.length === 0) {
      if (state.waveDelay <= 0) {
        if (!attractMode) {
          const bonus = awardWaveClear(state.scoring, state.wave);
          spawnPopup(state.fx, ARENA.centerX, ARENA.centerY - 40, `WAVE CLEAR +${bonus}`, PALETTE.brassBright, 1.35, 1.3);
          if (audio) audio.playWaveClear();
          if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
        }
        state.waveDelay = 1.05;
      } else {
        state.waveDelay -= dt;
        if (state.waveDelay <= 0) {
          beginWave(state.wave + 1);
        }
      }
    }
  }

  function stepPlayer(dt, input) {
    const p = state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    let mx = input.moveX || 0;
    let my = input.moveY || 0;
    const mag = Math.hypot(mx, my);
    if (mag > 0) {
      mx /= mag;
      my /= mag;
    }

    const speed = PLAYER_CFG.speed * (state.wire.phase !== WIRE_STATE.IDLE ? PLAYER_CFG.wireSpeedFactor : 1);
    p.vx = mx * speed;
    p.vy = my * speed;
    p.x = Math.max(ARENA.left + 26, Math.min(ARENA.right - 26, p.x + p.vx * dt));
    p.y = Math.max(ARENA.top + 26, Math.min(ARENA.bottom - 26, p.y + p.vy * dt));

    if (input.aimActive) {
      p.angle = Math.atan2(state.aimY - p.y, state.aimX - p.x);
    } else if (mag > 0) {
      p.angle = Math.atan2(my, mx);
    }

    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();
  }

  function stepWireActions(dt, input) {
    const p = state.player;
    const wire = state.wire;

    if (input.castPressed && wire.phase === WIRE_STATE.IDLE) {
      const targetX = input.aimActive ? state.aimX : p.x + Math.cos(p.angle) * 260;
      const targetY = input.aimActive ? state.aimY : p.y + Math.sin(p.angle) * 260;
      if (launchAnchor(wire, p.x, p.y, targetX, targetY)) {
        spawnRing(state.fx, p.x, p.y, PALETTE.wireColdHex, 38, 0.22, 2.5);
      }
    }

    const wireEvents = stepWire(wire, p, dt);
    if (wireEvents.pinned) {
      spawnRing(state.fx, wire.anchorX, wire.anchorY, PALETTE.brassBrightHex, 60, 0.34, 3.2);
      spawnBurst(state.fx, wire.anchorX, wire.anchorY, PALETTE.brassBrightHex, 12, rng, 65, 200);
      if (audio) audio.playAnchorPin();
    }

    if (input.snapPressed && wire.phase !== WIRE_STATE.IDLE) {
      executeSnap();
    }
  }

  function executeSnap() {
    const snap = triggerSnap(state.wire, state.player);
    if (!snap) return;

    const hitRadiusBonus = snap.width * 0.5;
    const victims = [];
    let bossDamaged = false;
    let bossKilled = false;

    for (const enemy of state.enemies) {
      if (enemy.spawnTimer > 0) continue;

      if (enemy.kind === ENEMY_KIND.BOSS && enemy.relays) {
        const hitRelays = [];
        for (const relay of enemy.relays) {
          if (!relay.alive) continue;
          const seg = pointToSegmentDistanceSq(relay.x, relay.y, snap.ax, snap.ay, snap.bx, snap.by);
          if (relay.tagged || seg.distSq <= (relay.radius + hitRadiusBonus) * (relay.radius + hitRadiusBonus)) {
            hitRelays.push(relay);
          }
        }
        if (hitRelays.length > 0) {
          for (const relay of hitRelays) {
            relay.alive = false;
            relay.tagged = false;
            spawnBurst(state.fx, relay.x, relay.y, PALETTE.brassBrightHex, 16, rng);
            spawnRing(state.fx, relay.x, relay.y, PALETTE.wireHotHex, 58, 0.34, 3.5);
          }
          const multiRelayDamage = hitRelays.length >= 2 || snap.overdrive ? hitRelays.length : 1;
          enemy.hp -= multiRelayDamage;
          enemy.hitFlash = 0.24;
          enemy.relayRegenTimer = 2.6;
          bossDamaged = true;
          const relayPts = 450 * hitRelays.length * state.scoring.chain;
          addPoints(state.scoring, relayPts);
          spawnPopup(
            state.fx,
            enemy.x,
            enemy.y - 76,
            hitRelays.length >= 2 ? `RELAY SHATTER +${relayPts}` : `NODE BREAK +${relayPts}`,
            PALETTE.wireHot,
            1.25,
            1.05,
          );
          if (enemy.hp <= 0) {
            bossKilled = true;
            victims.push(enemy);
          }
        }
        continue;
      }

      const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, snap.ax, snap.ay, snap.bx, snap.by);
      const maxR = enemy.radius + hitRadiusBonus;
      if (snap.taggedSnapshot.has(enemy.id) || seg.distSq <= maxR * maxR) {
        victims.push(enemy);
      }
    }

    const killed = [];
    for (const enemy of victims) {
      if (enemy.kind === ENEMY_KIND.CUTTER && victims.length < 2 && !snap.overdrive) {
        enemy.hitFlash = 0.22;
        enemy.tagged = false;
        spawnBurst(state.fx, enemy.x, enemy.y, PALETTE.ivoryHex, 8, rng, 90, 210);
        spawnPopup(state.fx, enemy.x, enemy.y - 26, 'ARMORED · NEED 2× SNAP', PALETTE.ivorySoft, 0.85, 0.85);
        continue;
      }
      killed.push(enemy);
    }

    spawnLineSparks(
      state.fx,
      snap.ax,
      snap.ay,
      snap.bx,
      snap.by,
      snap.overdrive ? PALETTE.overdriveHex : PALETTE.wireWarmHex,
      snap.overdrive ? 36 : 22,
      rng,
    );

    if (killed.length > 0) {
      let baseSum = 0;
      let sumX = 0;
      let sumY = 0;
      const spawnedMinis = [];

      for (const victim of killed) {
        baseSum += victim.score;
        sumX += victim.x;
        sumY += victim.y;
        const burstTint = victim.kind === ENEMY_KIND.BOSS ? PALETTE.brassBrightHex : PALETTE.wireWarmHex;
        spawnBurst(state.fx, victim.x, victim.y, burstTint, victim.kind === ENEMY_KIND.BOSS ? 48 : 18, rng);
        spawnRing(state.fx, victim.x, victim.y, PALETTE.wireHotHex, victim.kind === ENEMY_KIND.BOSS ? 155 : 64, 0.34, 3.2);
        spawnShardsAt(victim.x, victim.y, victim.kind === ENEMY_KIND.BOSS ? 8 : Math.min(3, 1 + Math.floor(killed.length / 2)));

        if (victim.kind === ENEMY_KIND.SPLITTER && killed.length < 3 && !snap.overdrive) {
          spawnedMinis.push(
            createEnemy(ENEMY_KIND.MINI, victim.x - 16, victim.y - 12, state.wave, rng, { immediate: true }),
            createEnemy(ENEMY_KIND.MINI, victim.x + 16, victim.y + 12, state.wave, rng, { immediate: true }),
          );
        }
      }

      const killedSet = new Set(killed.map((e) => e.id));
      state.enemies = state.enemies.filter((e) => !killedSet.has(e.id));
      if (spawnedMinis.length > 0) state.enemies.push(...spawnedMinis);

      const outcome = awardSnapKills(state.scoring, baseSum, killed.length, snap.tensionBonus, snap.overdrive);
      if (!snap.overdrive) {
        addOverdrive(state.wire, killed.length * WIRE_CFG.snapChargePerKill);
      }

      const midX = sumX / killed.length;
      const midY = sumY / killed.length;
      const badge = killed.length >= 2
        ? `${outcome.label} ×${outcome.chain}  +${outcome.points.toLocaleString('en-US')}`
        : `+${outcome.points.toLocaleString('en-US')}`;
      spawnPopup(state.fx, midX, midY - 14, badge, snap.overdrive ? PALETTE.overdrive : PALETTE.wireHot, killed.length >= 3 ? 1.32 : 1.08, 1.1);

      state.fx.hitstop = bossKilled ? SIM.hitstopBoss : SIM.hitstopSnap;
      triggerShake(state.fx, Math.min(15, 4 + killed.length * 2.2 + (snap.overdrive ? 4 : 0)), 0.2);
      if (audio) audio.playSnap(killed.length, snap.overdrive);
      if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
    } else if (bossDamaged) {
      state.fx.hitstop = SIM.hitstopSnap;
      triggerShake(state.fx, 8, 0.22);
      if (audio) audio.playSnap(2, snap.overdrive);
    } else {
      triggerShake(state.fx, 2.5, 0.09);
      if (audio) audio.playSnap(0, false);
    }
  }

  function stepEnemiesAndTagging(dt, attractMode) {
    const p = state.player;
    const wire = state.wire;
    const wireActive = wire.phase !== WIRE_STATE.IDLE;

    for (const enemy of state.enemies) {
      const outcome = updateEnemy(enemy, p, wire, dt);
      if (outcome.severedWire && wireActive) {
        const pt = outcome.severPoint ?? severWire(wire);
        severWire(wire);
        breakChain(state.scoring);
        spawnBurst(state.fx, pt.x, pt.y, PALETTE.threatHex, 20, rng, 110, 320);
        spawnRing(state.fx, pt.x, pt.y, PALETTE.threatHex, 74, 0.35, 3.5);
        spawnPopup(state.fx, pt.x, pt.y - 18, 'WIRE SEVERED!', PALETTE.threatBright, 1.15, 0.95);
        triggerShake(state.fx, 9, 0.22);
        if (audio && !attractMode) audio.playSever();
      }

      if (enemy.spawnTimer > 0) continue;

      if (wireActive) {
        if (enemy.kind === ENEMY_KIND.BOSS && enemy.relays) {
          for (const relay of enemy.relays) {
            if (!relay.alive) {
              relay.tagged = false;
              continue;
            }
            const seg = pointToSegmentDistanceSq(relay.x, relay.y, p.x, p.y, wire.anchorX, wire.anchorY);
            const wasTagged = relay.tagged;
            relay.tagged = seg.distSq <= (relay.radius + WIRE_CFG.tagWidth) * (relay.radius + WIRE_CFG.tagWidth);
            if (relay.tagged && !wasTagged) {
              wire.taggedIds.add(relay.id);
              spawnBurst(state.fx, relay.x, relay.y, PALETTE.wireHotHex, 7, rng, 40, 145);
              if (audio && !attractMode) audio.playTag(wire.taggedIds.size);
            } else if (!relay.tagged) {
              wire.taggedIds.delete(relay.id);
            }
          }
        } else {
          const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, p.x, p.y, wire.anchorX, wire.anchorY);
          const tagDist = enemy.radius + WIRE_CFG.tagWidth;
          if (seg.distSq <= tagDist * tagDist) {
            if (!enemy.tagged) {
              enemy.tagged = true;
              wire.taggedIds.add(enemy.id);
              spawnBurst(state.fx, enemy.x, enemy.y, PALETTE.wireWarmHex, 7, rng, 45, 145);
              if (audio && !attractMode) audio.playTag(wire.taggedIds.size);
            }
            enemy.tagTimer = 0.22;
          } else if (enemy.tagged) {
            enemy.tagTimer -= dt;
            if (enemy.tagTimer <= 0) {
              enemy.tagged = false;
              wire.taggedIds.delete(enemy.id);
            }
          }
        }
      } else {
        enemy.tagged = false;
        if (enemy.relays) {
          for (const relay of enemy.relays) relay.tagged = false;
        }
      }

      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      const lethalDist = enemy.radius + PLAYER_CFG.hitboxRadius;
      const grazeDist = enemy.radius + PLAYER_CFG.grazeRadius;

      if (!attractMode && dist <= lethalDist) {
        damagePlayer(enemy.label, enemy.x, enemy.y, enemy.radius + 14);
        if (state.screen === SCREEN.GAME_OVER) return;
      } else if (!attractMode && dist <= grazeDist && enemy.grazeCooldown <= 0 && p.invuln <= 0) {
        enemy.grazeCooldown = 0.55;
        const pts = awardGraze(state.scoring);
        addOverdrive(state.wire, WIRE_CFG.grazeCharge);
        spawnBurst(state.fx, (p.x + enemy.x) * 0.5, (p.y + enemy.y) * 0.5, PALETTE.overdriveHex, 8, rng, 65, 185);
        spawnPopup(state.fx, p.x, p.y - 28, `GRAZE +${pts}`, PALETTE.overdrive, 0.9, 0.72);
        if (audio) audio.playGraze();
      }

      if (!attractMode && (enemy.kind === ENEMY_KIND.LANCER || enemy.kind === ENEMY_KIND.BOSS) && enemy.beamState === 'fire') {
        const beamAngles = enemy.kind === ENEMY_KIND.BOSS ? [enemy.beamAngle, enemy.beamAngle + Math.PI] : [enemy.beamAngle];
        for (const bAngle of beamAngles) {
          const ex = enemy.x + Math.cos(bAngle) * enemy.beamLength;
          const ey = enemy.y + Math.sin(bAngle) * enemy.beamLength;
          const seg = pointToSegmentDistanceSq(p.x, p.y, enemy.x, enemy.y, ex, ey);
          const beamHalfWidth = enemy.kind === ENEMY_KIND.BOSS ? 13 : 9;
          const hitR = beamHalfWidth + PLAYER_CFG.hitboxRadius;
          const beamGrazeR = beamHalfWidth + PLAYER_CFG.grazeRadius;

          if (seg.distSq <= hitR * hitR) {
            damagePlayer(enemy.beamLabel, seg.cx, seg.cy, 34, {
              isBeam: true,
              ax: enemy.x,
              ay: enemy.y,
              bx: ex,
              by: ey,
            });
            if (state.screen === SCREEN.GAME_OVER) return;
          } else if (seg.distSq <= beamGrazeR * beamGrazeR && !enemy.beamGrazed && p.invuln <= 0) {
            enemy.beamGrazed = true;
            const pts = awardGraze(state.scoring);
            addOverdrive(state.wire, WIRE_CFG.grazeCharge * 1.4);
            spawnPopup(state.fx, p.x, p.y - 30, `BEAM GRAZE +${pts}`, PALETTE.overdrive, 0.96, 0.8);
            if (audio) audio.playGraze();
          }
        }
      }
    }
  }

  function stepShards(dt) {
    const p = state.player;
    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.shards.splice(i, 1);
        continue;
      }
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 180) {
        const pull = (1 - dist / 180) * 940;
        s.vx += (dx / dist) * pull * dt;
        s.vy += (dy / dist) * pull * dt;
      }
      s.vx *= Math.pow(0.92, dt * 60);
      s.vy *= Math.pow(0.92, dt * 60);
      s.x = Math.max(ARENA.left + 18, Math.min(ARENA.right - 18, s.x + s.vx * dt));
      s.y = Math.max(ARENA.top + 18, Math.min(ARENA.bottom - 18, s.y + s.vy * dt));

      if (dist <= PLAYER_CFG.visualRadius + s.radius + 6) {
        const pts = awardShard(state.scoring);
        addOverdrive(state.wire, 5);
        spawnBurst(state.fx, s.x, s.y, PALETTE.shardHex, 6, rng, 40, 120);
        spawnPopup(state.fx, s.x, s.y - 12, `+${pts}`, PALETTE.shard, 0.82, 0.6);
        if (audio) audio.playShard();
        state.shards.splice(i, 1);
      }
    }
  }

  function damagePlayer(causeLabel, hazardX, hazardY, hazardRadius, beamInfo = null) {
    const p = state.player;
    if (p.invuln > 0) return;

    p.lives -= 1;
    breakChain(state.scoring);
    state.wire.phase = WIRE_STATE.IDLE;
    state.wire.taggedIds.clear();
    triggerShake(state.fx, 14, 0.32);
    spawnBurst(state.fx, p.x, p.y, PALETTE.threatHex, 30, rng, 95, 370);
    spawnRing(state.fx, p.x, p.y, PALETTE.threatHex, 115, 0.45, 4.5);

    if (p.lives <= 0) {
      state.screen = SCREEN.GAME_OVER;
      state.deathCause = {
        label: causeLabel,
        wave: state.wave,
        x: hazardX,
        y: hazardY,
        radius: hazardRadius,
        playerX: p.x,
        playerY: p.y,
        beam: beamInfo,
      };
      if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
      if (audio) {
        audio.updateWireHum(false, 0, 0);
        audio.playGameOver();
      }
      return;
    }

    p.invuln = PLAYER_CFG.invulnDuration;
    state.fx.hitstop = SIM.hitstopHurt;
    spawnPopup(state.fx, p.x, p.y - 34, `HIT · ${causeLabel}`, PALETTE.threatBright, 1.15, 1.25);

    for (const enemy of state.enemies) {
      if (enemy.kind === ENEMY_KIND.BOSS) continue;
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 195) {
        enemy.x = Math.max(ARENA.left + 32, Math.min(ARENA.right - 32, p.x + (dx / d) * 200));
        enemy.y = Math.max(ARENA.top + 32, Math.min(ARENA.bottom - 32, p.y + (dy / d) * 200));
      }
    }
    if (audio) audio.playHurt();
  }

  resetRun(baseSeed, false);

  return {
    state,
    resetRun,
    beginWave,
    step,
    executeSnap,
    damagePlayer,
    spawnShardsAt,
  };
}
