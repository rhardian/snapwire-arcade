// Pure 120 Hz deterministic SNAPWIRE arcade world uniting all mechanics, 10 foes, 3 bosses, 4 modes, and 0 ms restart.

import { ARENA, GAME_MODES, PALETTE, PLAYER_CFG, SCREEN, SIM, WIRE_CFG } from '../config.js';
import { createRng } from '../rng.js';
import { getBossBeamAngles, stepBossUnit } from './boss-ai.js';
import { buildDeathForensics } from './death-forensics.js';
import { createEnemyUnit, isBlockedByAegisShield, resetEnemyIds, stepRegularEnemy } from './enemy-ai.js';
import { ENEMY_KIND, isBossKind } from './enemy-roster.js';
import { chargeOverdrive, computeNearestThreatTelemetry, evaluateCloseCallGraze, isPointBlankKill } from './graze-overdrive.js';
import { applyCameraShake, applyHitStop, createHitStopState, stepHitStop } from './hit-stop.js';
import { createParticlesState, showBanner, spawnBurst, spawnLineSparks, spawnPopup, spawnRing, stepParticles } from './particles.js';
import { addPoints, awardGraze, awardShard, awardSnapKills, breakChain, createRiskScoreState, loadHighScore, recordWaveCleared, saveHighScore, stepScoreTimers } from './risk-scoring.js';
import { WIRE_STATE, createWireState, detonateSnap, launchAnchor, pointToSegmentDistanceSq, severWire, stepWire } from './snap-wire.js';
import { isBossWave, spawnWaveUnits, waveTitle } from './wave-director.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createArcadeWorld({ seed = 42, persistScore = true, audio = null } = {}) {
  let baseSeed = seed;
  let rng = createRng(baseSeed);

  const createPlayer = (lives) => ({
    x: ARENA.centerX - 185, y: ARENA.centerY + 35, vx: 0, vy: 0, angle: 0, lives, maxLives: lives, invuln: 0, trail: [],
  });

  const state = {
    screen: SCREEN.TITLE, modeIndex: 0, time: 0, wave: 1, credits: 1, waveDelay: 0,
    player: createPlayer(PLAYER_CFG.maxLives), wire: createWireState(), enemies: [], hazards: [], shards: [],
    scoring: createRiskScoreState(persistScore ? loadHighScore() : 0),
    hitStop: createHitStopState(), fx: createParticlesState(), deathCause: null,
    threatInfo: { headline: 'SCANNING SECTOR', urgent: false, distancePx: 999 },
    aimX: ARENA.centerX + 210, aimY: ARENA.centerY - 30,
  };

  const currentMode = () => GAME_MODES[state.modeIndex] ?? GAME_MODES[0];

  function resetRun(nextSeed = baseSeed, startPlaying = true) {
    const mode = currentMode();
    baseSeed = mode.id === 'daily' ? 20261202 : nextSeed;
    rng = createRng(baseSeed);
    resetEnemyIds();

    const preservedHigh = state.scoring.highScore;
    state.screen = startPlaying ? SCREEN.PLAYING : SCREEN.TITLE;
    state.time = 0;
    state.wave = mode.startWave;
    state.waveDelay = 0;
    state.player = createPlayer(mode.lives);
    state.wire = createWireState();
    state.enemies = [];
    state.hazards = [];
    state.shards = [];
    state.scoring = createRiskScoreState(preservedHigh);
    state.hitStop = createHitStopState();
    state.fx = createParticlesState();
    state.deathCause = null;
    state.aimX = ARENA.centerX + 210;
    state.aimY = ARENA.centerY - 30;

    beginWave(mode.startWave);
    if (audio) audio.updateWireHum(false, 0, 0);
  }

  function beginWave(waveNum) {
    state.wave = waveNum;
    state.hazards = [];
    state.enemies = spawnWaveUnits(waveNum, state.player, rng, currentMode().id);
    showBanner(state.fx, `WAVE ${String(waveNum).padStart(2, '0')}`, waveTitle(waveNum), isBossWave(waveNum) ? 1.9 : 1.35);
    if (audio && isBossWave(waveNum)) audio.playBossWarning();
  }

  function spawnShardsAt(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const sp = rng.range(60, 170);
      state.shards.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 6.5, maxLife: 6.5, radius: 10 });
    }
  }

  function step(dt, input, { attractMode = false } = {}) {
    state.time += dt;
    state.aimX = input.aimX ?? state.aimX;
    state.aimY = input.aimY ?? state.aimY;
    if (input.mutePressed && audio) audio.toggleMute();

    if (!attractMode) {
      if (state.screen === SCREEN.TITLE && input.modeIndex >= 0 && input.modeIndex < GAME_MODES.length) state.modeIndex = input.modeIndex;
      if (state.screen === SCREEN.TITLE && input.startPressed) { resetRun((Date.now() & 0xfffffff) || 1, true); return; }
      if (state.screen === SCREEN.GAME_OVER && (input.restartPressed || input.startPressed)) { resetRun((baseSeed + 7919) >>> 0, true); return; }
      if (state.screen === SCREEN.PLAYING && input.restartPressed) { resetRun((baseSeed + 7919) >>> 0, true); return; }
      if (input.pausePressed && (state.screen === SCREEN.PLAYING || state.screen === SCREEN.PAUSED)) {
        state.screen = state.screen === SCREEN.PAUSED ? SCREEN.PLAYING : SCREEN.PAUSED;
        if (state.screen === SCREEN.PAUSED && audio) audio.updateWireHum(false, 0, 0);
        return;
      }
      if (state.screen !== SCREEN.PLAYING) { stepParticles(state.fx, dt * 0.4); return; }
    }

    if (stepHitStop(state.hitStop, dt)) { stepParticles(state.fx, dt * 0.35); return; }

    stepPlayer(dt, input);
    stepWireActions(dt, input);
    stepUnitsAndTagging(dt, attractMode);
    stepHazards(dt, attractMode);
    stepShards(dt);
    stepScoreTimers(state.scoring, dt);
    stepParticles(state.fx, dt);
    state.threatInfo = computeNearestThreatTelemetry(state);

    if (audio && !attractMode) audio.updateWireHum(state.wire.phase !== WIRE_STATE.IDLE, state.wire.tension, state.wire.taggedIds.size);

    if (state.enemies.length === 0) {
      if (state.waveDelay <= 0) {
        if (!attractMode) {
          const bonus = recordWaveCleared(state.scoring, state.wave);
          spawnPopup(state.fx, ARENA.centerX, ARENA.centerY - 40, `WAVE CLEAR +${bonus}`, PALETTE.brassBright, 1.35, 1.2);
          if (audio) audio.playWaveClear();
          if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
        }
        state.waveDelay = 0.95;
      } else {
        state.waveDelay -= dt;
        if (state.waveDelay <= 0) beginWave(state.wave + (currentMode().id === 'bossrush' ? 5 : 1));
      }
    }
  }

  function stepPlayer(dt, input) {
    const p = state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    let mx = input.moveX || 0;
    let my = input.moveY || 0;
    const mag = Math.hypot(mx, my);
    if (mag > 0) { mx /= mag; my /= mag; }

    const speed = PLAYER_CFG.speed * (state.wire.phase !== WIRE_STATE.IDLE ? PLAYER_CFG.wireSpeedFactor : 1);
    p.vx = mx * speed;
    p.vy = my * speed;
    p.x = clamp(p.x + p.vx * dt, ARENA.left + 30, ARENA.right - 30);
    p.y = clamp(p.y + p.vy * dt, ARENA.top + 30, ARENA.bottom - 30);
    if (input.aimActive) p.angle = Math.atan2(state.aimY - p.y, state.aimX - p.x);
    else if (mag > 0) p.angle = Math.atan2(my, mx);
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();
  }

  function stepWireActions(dt, input) {
    const p = state.player;
    const wire = state.wire;
    if (input.castPressed && wire.phase === WIRE_STATE.IDLE) {
      const tx = input.aimActive ? state.aimX : p.x + Math.cos(p.angle) * 265;
      const ty = input.aimActive ? state.aimY : p.y + Math.sin(p.angle) * 265;
      if (launchAnchor(wire, p.x, p.y, tx, ty)) spawnRing(state.fx, p.x, p.y, PALETTE.wireColdHex, 42, 0.22, 2.8);
    }

    const wireEv = stepWire(wire, p, dt);
    if (wireEv.pinned) {
      spawnRing(state.fx, wire.anchorX, wire.anchorY, PALETTE.brassBrightHex, 66, 0.34, 3.6);
      spawnBurst(state.fx, wire.anchorX, wire.anchorY, PALETTE.brassBrightHex, 14, rng, 70, 220);
      if (audio) audio.playAnchorPin();
    }
    if (input.snapPressed && wire.phase !== WIRE_STATE.IDLE) executeSnap();
  }

  function executeSnap() {
    const snap = detonateSnap(state.wire, state.player);
    if (!snap) return;

    const hitBonus = snap.width * 0.5;
    const victims = [];
    let bossDamaged = false;
    let bossKilled = false;

    for (const enemy of state.enemies) {
      if (enemy.spawnTimer > 0) continue;
      if (isBossKind(enemy.kind) && enemy.relays) {
        const hitRelays = enemy.relays.filter((r) => {
          if (!r.alive) return false;
          const seg = pointToSegmentDistanceSq(r.x, r.y, snap.ax, snap.ay, snap.bx, snap.by);
          return r.tagged || seg.distSq <= (r.radius + hitBonus) * (r.radius + hitBonus);
        });
        if (hitRelays.length > 0) {
          for (const r of hitRelays) {
            r.alive = false;
            r.tagged = false;
            spawnBurst(state.fx, r.x, r.y, PALETTE.brassBrightHex, 18, rng);
            spawnRing(state.fx, r.x, r.y, PALETTE.wireHotHex, 64, 0.36, 3.8);
          }
          enemy.hp -= (hitRelays.length >= 2 || snap.overdrive ? hitRelays.length : 1);
          enemy.hitFlash = 0.24;
          enemy.relayRegenTimer = 2.5;
          bossDamaged = true;
          const relayPts = 550 * hitRelays.length * state.scoring.chain;
          addPoints(state.scoring, relayPts);
          spawnPopup(state.fx, enemy.x, enemy.y - 84, hitRelays.length >= 2 ? `RELAY SHATTER ×${hitRelays.length} +${relayPts}` : `NODE BREAK +${relayPts}`, PALETTE.wireHot, 1.28, 1.1);
          if (enemy.hp <= 0) { bossKilled = true; victims.push(enemy); }
        }
        continue;
      }

      const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, snap.ax, snap.ay, snap.bx, snap.by);
      const maxR = enemy.radius + hitBonus;
      if (snap.taggedSnapshot.has(enemy.id) || seg.distSq <= maxR * maxR) victims.push(enemy);
    }

    const killed = [];
    for (const enemy of victims) {
      if (enemy.kind === ENEMY_KIND.CUTTER && victims.length < 2 && !snap.overdrive) {
        enemy.hitFlash = 0.22; enemy.tagged = false;
        spawnBurst(state.fx, enemy.x, enemy.y, PALETTE.ivoryHex, 8, rng, 90, 210);
        spawnPopup(state.fx, enemy.x, enemy.y - 30, 'ARMORED · NEED 2× SNAP', PALETTE.ivorySoft, 0.85, 0.85);
        continue;
      }
      if (!snap.overdrive && victims.length < 3 && isBlockedByAegisShield(enemy, snap.ax, snap.ay, snap.bx, snap.by)) {
        enemy.hitFlash = 0.22; enemy.tagged = false;
        spawnBurst(state.fx, enemy.x, enemy.y, PALETTE.brassBrightHex, 10, rng, 90, 220);
        spawnPopup(state.fx, enemy.x, enemy.y - 30, 'SHIELDED · FLANK REAR!', PALETTE.brassBright, 0.88, 0.9);
        continue;
      }
      killed.push(enemy);
    }

    // Magnet Mines chain-detonate adjacent non-boss enemies
    for (const v of [...killed]) {
      if (v.kind !== ENEMY_KIND.MINE) continue;
      spawnRing(state.fx, v.x, v.y, PALETTE.overdriveHex, 165, 0.44, 5);
      for (const other of state.enemies) {
        if (other.id !== v.id && !isBossKind(other.kind) && !killed.includes(other) && Math.hypot(other.x - v.x, other.y - v.y) <= 165) {
          killed.push(other);
        }
      }
    }

    spawnLineSparks(state.fx, snap.ax, snap.ay, snap.bx, snap.by, snap.overdrive ? PALETTE.overdriveHex : PALETTE.wireWarmHex, snap.overdrive ? 42 : 26, rng);

    if (killed.length > 0) {
      let baseSum = 0; let sumX = 0; let sumY = 0; let pointBlankCount = 0;
      const minis = [];
      for (const victim of killed) {
        baseSum += victim.score; sumX += victim.x; sumY += victim.y;
        if (isPointBlankKill(state.player, victim)) pointBlankCount += 1;
        spawnBurst(state.fx, victim.x, victim.y, isBossKind(victim.kind) ? PALETTE.brassBrightHex : PALETTE.wireWarmHex, isBossKind(victim.kind) ? 54 : 20, rng);
        spawnRing(state.fx, victim.x, victim.y, PALETTE.wireHotHex, isBossKind(victim.kind) ? 175 : 70, 0.36, 3.5);
        spawnShardsAt(victim.x, victim.y, isBossKind(victim.kind) ? 9 : Math.min(3, 1 + Math.floor(killed.length / 2)));
        if (victim.kind === ENEMY_KIND.SPLITTER && killed.length < 3 && !snap.overdrive) {
          minis.push(
            createEnemyUnit(ENEMY_KIND.MINI, victim.x - 18, victim.y - 14, state.wave, rng, { immediate: true }),
            createEnemyUnit(ENEMY_KIND.MINI, victim.x + 18, victim.y + 14, state.wave, rng, { immediate: true }),
          );
        }
      }

      const killedSet = new Set(killed.map((e) => e.id));
      state.enemies = state.enemies.filter((e) => !killedSet.has(e.id));
      if (minis.length > 0) state.enemies.push(...minis);

      const out = awardSnapKills(state.scoring, baseSum, killed.length, snap.tensionBonus, snap.overdrive, pointBlankCount);
      if (!snap.overdrive) chargeOverdrive(state.wire, killed.length * WIRE_CFG.snapChargePerKill, currentMode().id);

      const pbTag = out.pointBlank ? ' · CLOSE ×1.5' : '';
      const badge = killed.length >= 2 ? `${out.label} ×${out.chain}${pbTag}  +${out.points.toLocaleString('en-US')}` : `+${out.points.toLocaleString('en-US')}`;
      spawnPopup(state.fx, sumX / killed.length, sumY / killed.length - 16, badge, snap.overdrive ? PALETTE.overdrive : PALETTE.wireHot, killed.length >= 3 ? 1.32 : 1.1, 1.15);

      const freezeSec = bossKilled ? SIM.hitstopBoss : (killed.length >= 3 ? SIM.hitstopMulti : SIM.hitstopSnap);
      state.wire.lastSnapSummary = `${out.label} (${killed.length} KILLED · +${out.points.toLocaleString('en-US')} · HIT-STOP ${Math.round(freezeSec * 60)}f)`;
      applyHitStop(state.hitStop, freezeSec, state.wire.lastSnapSummary);
      applyCameraShake(state.hitStop, Math.min(16, 4.5 + killed.length * 2.4 + (snap.overdrive ? 4 : 0)), 0.22);
      if (audio) audio.playSnap(killed.length, snap.overdrive);
      if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
    } else if (bossDamaged) {
      applyHitStop(state.hitStop, SIM.hitstopSnap, 'BOSS RELAY SHATTER · HIT-STOP 4f');
      applyCameraShake(state.hitStop, 9, 0.22);
      if (audio) audio.playSnap(2, snap.overdrive);
    } else {
      applyCameraShake(state.hitStop, 2.5, 0.09);
      if (audio) audio.playSnap(0, false);
    }
  }

  function stepUnitsAndTagging(dt, attractMode) {
    const p = state.player;
    const wire = state.wire;
    const wireActive = wire.phase !== WIRE_STATE.IDLE;

    const weavers = state.enemies.filter((e) => e.kind === ENEMY_KIND.WEAVER && e.spawnTimer <= 0);
    if (!attractMode && weavers.length >= 2) {
      const [a, b] = weavers;
      const seg = pointToSegmentDistanceSq(p.x, p.y, a.x, a.y, b.x, b.y);
      const hitR = 6 + PLAYER_CFG.hitboxRadius;
      if (seg.distSq <= hitR * hitR) {
        damagePlayer(ENEMY_KIND.WEAVER, 'WEAVER TRIP-LASER', seg.cx, seg.cy, 28, { isBeam: true, ax: a.x, ay: a.y, bx: b.x, by: b.y });
        if (state.screen === SCREEN.GAME_OVER) return;
      }
    }

    for (const enemy of state.enemies) {
      if (isBossKind(enemy.kind)) {
        stepBossUnit(enemy, p, dt);
      } else {
        const outcome = stepRegularEnemy(enemy, p, wire, dt, rng, state.hazards);
        if (outcome.severedWire && wireActive) {
          const pt = outcome.severPoint ?? severWire(wire);
          severWire(wire);
          breakChain(state.scoring);
          spawnBurst(state.fx, pt.x, pt.y, PALETTE.threatHex, 22, rng, 110, 340);
          spawnRing(state.fx, pt.x, pt.y, PALETTE.threatHex, 78, 0.36, 3.8);
          spawnPopup(state.fx, pt.x, pt.y - 20, 'WIRE SEVERED!', PALETTE.threatBright, 1.18, 0.95);
          applyCameraShake(state.hitStop, 10, 0.24);
          if (audio && !attractMode) audio.playSever();
        }
      }
      if (enemy.spawnTimer > 0) continue;

      if (wireActive) {
        if (isBossKind(enemy.kind) && enemy.relays) {
          for (const r of enemy.relays) {
            if (!r.alive) { r.tagged = false; continue; }
            const seg = pointToSegmentDistanceSq(r.x, r.y, p.x, p.y, wire.anchorX, wire.anchorY);
            const was = r.tagged;
            r.tagged = seg.distSq <= (r.radius + WIRE_CFG.tagWidth) * (r.radius + WIRE_CFG.tagWidth);
            if (r.tagged && !was) {
              wire.taggedIds.add(r.id);
              spawnBurst(state.fx, r.x, r.y, PALETTE.wireHotHex, 7, rng, 40, 150);
              if (audio && !attractMode) audio.playTag(wire.taggedIds.size);
            } else if (!r.tagged) wire.taggedIds.delete(r.id);
          }
        } else {
          const seg = pointToSegmentDistanceSq(enemy.x, enemy.y, p.x, p.y, wire.anchorX, wire.anchorY);
          const tagD = enemy.radius + WIRE_CFG.tagWidth;
          if (seg.distSq <= tagD * tagD) {
            if (!enemy.tagged) {
              enemy.tagged = true;
              wire.taggedIds.add(enemy.id);
              spawnBurst(state.fx, enemy.x, enemy.y, PALETTE.wireWarmHex, 7, rng, 45, 150);
              if (audio && !attractMode) audio.playTag(wire.taggedIds.size);
            }
            enemy.tagTimer = 0.24;
          } else if (enemy.tagged) {
            enemy.tagTimer -= dt;
            if (enemy.tagTimer <= 0) { enemy.tagged = false; wire.taggedIds.delete(enemy.id); }
          }
        }
      } else {
        enemy.tagged = false;
        if (enemy.relays) for (const r of enemy.relays) r.tagged = false;
      }

      if (attractMode) continue;

      const dist = Math.hypot(p.x - enemy.x, p.y - enemy.y);
      if (dist <= enemy.radius + PLAYER_CFG.hitboxRadius) {
        damagePlayer(enemy.kind, enemy.label, enemy.x, enemy.y, enemy.radius + 14);
        if (state.screen === SCREEN.GAME_OVER) return;
      } else if (evaluateCloseCallGraze(p, enemy)) {
        enemy.grazeCooldown = 0.55;
        const pts = awardGraze(state.scoring);
        chargeOverdrive(state.wire, WIRE_CFG.grazeCharge, currentMode().id);
        spawnBurst(state.fx, (p.x + enemy.x) * 0.5, (p.y + enemy.y) * 0.5, PALETTE.overdriveHex, 9, rng, 65, 195);
        spawnPopup(state.fx, p.x, p.y - 32, `GRAZE +${pts}`, PALETTE.overdrive, 0.94, 0.78);
        if (audio) audio.playGraze();
      }

      if ((enemy.kind === ENEMY_KIND.LANCER || isBossKind(enemy.kind)) && enemy.beamState === 'fire') {
        for (const bAngle of (isBossKind(enemy.kind) ? getBossBeamAngles(enemy) : [enemy.beamAngle])) {
          const ex = enemy.x + Math.cos(bAngle) * enemy.beamLength;
          const ey = enemy.y + Math.sin(bAngle) * enemy.beamLength;
          const seg = pointToSegmentDistanceSq(p.x, p.y, enemy.x, enemy.y, ex, ey);
          const half = isBossKind(enemy.kind) ? 14 : 10;
          const hitR = half + PLAYER_CFG.hitboxRadius;
          const grazeR = half + PLAYER_CFG.grazeRadius;
          if (seg.distSq <= hitR * hitR) {
            damagePlayer(enemy.kind, enemy.beamLabel, seg.cx, seg.cy, 36, { isBeam: true, ax: enemy.x, ay: enemy.y, bx: ex, by: ey });
            if (state.screen === SCREEN.GAME_OVER) return;
          } else if (seg.distSq <= grazeR * grazeR && !enemy.beamGrazed && p.invuln <= 0) {
            enemy.beamGrazed = true;
            const pts = awardGraze(state.scoring);
            chargeOverdrive(state.wire, WIRE_CFG.grazeCharge * 1.4, currentMode().id);
            spawnPopup(state.fx, p.x, p.y - 32, `BEAM GRAZE +${pts}`, PALETTE.overdrive, 0.98, 0.84);
            if (audio) audio.playGraze();
          }
        }
      }
    }
  }

  function stepHazards(dt, attractMode) {
    const p = state.player;
    for (let i = state.hazards.length - 1; i >= 0; i -= 1) {
      const h = state.hazards[i];
      if (h.activeBlast > 0) {
        h.activeBlast -= dt;
        if (h.activeBlast <= 0) state.hazards.splice(i, 1);
        continue;
      }
      h.timer -= dt;
      if (h.timer <= 0) {
        h.activeBlast = 0.22;
        spawnBurst(state.fx, h.x, h.y, PALETTE.threatHex, 18, rng, 90, 260);
        spawnRing(state.fx, h.x, h.y, PALETTE.threatHex, h.radius + 20, 0.3, 4);
        if (!attractMode && Math.hypot(p.x - h.x, p.y - h.y) <= h.radius + PLAYER_CFG.hitboxRadius) {
          damagePlayer(ENEMY_KIND.MORTAR, h.label, h.x, h.y, h.radius);
          if (state.screen === SCREEN.GAME_OVER) return;
        }
      }
    }
  }

  function stepShards(dt) {
    const p = state.player;
    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      s.life -= dt;
      if (s.life <= 0) { state.shards.splice(i, 1); continue; }
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 185) {
        const pull = (1 - dist / 185) * 960;
        s.vx += (dx / dist) * pull * dt;
        s.vy += (dy / dist) * pull * dt;
      }
      const damp = Math.pow(0.92, dt * 60);
      s.vx *= damp; s.vy *= damp;
      s.x = clamp(s.x + s.vx * dt, ARENA.left + 20, ARENA.right - 20);
      s.y = clamp(s.y + s.vy * dt, ARENA.top + 20, ARENA.bottom - 20);
      if (dist <= PLAYER_CFG.visualRadius + s.radius + 6) {
        const pts = awardShard(state.scoring);
        chargeOverdrive(state.wire, 5, currentMode().id);
        spawnBurst(state.fx, s.x, s.y, PALETTE.shardHex, 6, rng, 45, 130);
        spawnPopup(state.fx, s.x, s.y - 14, `+${pts}`, PALETTE.shard, 0.85, 0.65);
        if (audio) audio.playShard();
        state.shards.splice(i, 1);
      }
    }
  }

  function damagePlayer(enemyKind, causeLabel, hazardX, hazardY, hazardRadius, beamInfo = null) {
    const p = state.player;
    if (p.invuln > 0) return;
    p.lives -= 1;
    const lostChain = breakChain(state.scoring);
    state.wire.phase = WIRE_STATE.IDLE;
    state.wire.taggedIds.clear();
    applyCameraShake(state.hitStop, 15, 0.34);
    spawnBurst(state.fx, p.x, p.y, PALETTE.threatHex, 32, rng, 95, 390);
    spawnRing(state.fx, p.x, p.y, PALETTE.threatHex, 120, 0.45, 5);

    if (p.lives <= 0) {
      state.screen = SCREEN.GAME_OVER;
      state.deathCause = buildDeathForensics({
        enemyKind, label: causeLabel, wave: state.wave, hazardX, hazardY, hazardRadius,
        playerX: p.x, playerY: p.y, chainLost: lostChain, beamInfo,
      });
      if (persistScore && state.scoring.isNewBest) saveHighScore(state.scoring.highScore);
      if (audio) { audio.updateWireHum(false, 0, 0); audio.playGameOver(); }
      return;
    }

    p.invuln = PLAYER_CFG.invulnDuration;
    applyHitStop(state.hitStop, SIM.hitstopHurt, `HULL HIT BY ${causeLabel} · HIT-STOP 7f`);
    spawnPopup(state.fx, p.x, p.y - 38, `HIT · ${causeLabel}`, PALETTE.threatBright, 1.18, 1.25);

    for (const enemy of state.enemies) {
      if (isBossKind(enemy.kind)) continue;
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 200) {
        enemy.x = clamp(p.x + (dx / d) * 205, ARENA.left + 36, ARENA.right - 36);
        enemy.y = clamp(p.y + (dy / d) * 205, ARENA.top + 36, ARENA.bottom - 36);
      }
    }
    if (audio) audio.playHurt();
  }

  resetRun(baseSeed, false);
  return { state, resetRun, beginWave, step, executeSnap, damagePlayer, spawnShardsAt };
}
