// Real-gameplay autopilot staging for deterministic ?shot=gameplay|title|boss|gameover captures and live attract mode.

import { ARENA, SCREEN, SIM } from '../config.js';
import { ENEMY_KIND } from '../sim/enemies.js';
import { WIRE_STATE } from '../sim/wire.js';

function computeAutopilotInput(state, { reckless = false, holdForShot = false } = {}) {
  const p = state.player;
  const wire = state.wire;
  const input = {
    moveX: 0,
    moveY: 0,
    aimX: ARENA.centerX + 200,
    aimY: ARENA.centerY,
    aimActive: true,
    wireHeld: false,
    castPressed: false,
    snapPressed: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
  };

  if (state.enemies.length === 0) return input;

  let threatX = 0;
  let threatY = 0;
  let nearest = null;
  let nearestDist = Infinity;

  for (const e of state.enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
    if (!reckless && d < 170) {
      const weight = (170 - d) / 170;
      threatX += (dx / d) * weight * 2.25;
      threatY += (dy / d) * weight * 2.25;
    }
    if (!reckless && (e.beamState === 'telegraph' || e.beamState === 'fire')) {
      const bx = Math.cos(e.beamAngle);
      const by = Math.sin(e.beamAngle);
      const relX = p.x - e.x;
      const relY = p.y - e.y;
      if (relX * bx + relY * by > 0) {
        const perp = relX * -by + relY * bx;
        if (Math.abs(perp) < 98) {
          const pushSign = perp >= 0 ? 1 : -1;
          threatX += -by * pushSign * 2.9;
          threatY += bx * pushSign * 2.9;
        }
      }
    }
  }

  const boss = state.enemies.find((e) => e.kind === ENEMY_KIND.BOSS);
  let targetX = ARENA.centerX;
  let targetY = ARENA.centerY;

  if (boss && boss.relays) {
    const aliveRelays = boss.relays.filter((r) => r.alive);
    if (aliveRelays.length >= 2) {
      const r0 = aliveRelays[0];
      const r1 = aliveRelays[1];
      const vx = r1.x - r0.x;
      const vy = r1.y - r0.y;
      const vd = Math.hypot(vx, vy) || 1;
      targetX = r1.x + (vx / vd) * 115;
      targetY = r1.y + (vy / vd) * 115;
      const goalPx = r0.x - (vx / vd) * 125;
      const goalPy = r0.y - (vy / vd) * 125;
      threatX += (goalPx - p.x) * 0.008;
      threatY += (goalPy - p.y) * 0.008;
    } else if (aliveRelays.length === 1) {
      targetX = aliveRelays[0].x;
      targetY = aliveRelays[0].y;
    }
  } else {
    let bestCluster = state.enemies[0];
    let bestScore = -1;
    for (const e of state.enemies) {
      let neighbors = 0;
      for (const other of state.enemies) {
        if (Math.hypot(e.x - other.x, e.y - other.y) < 230) neighbors += 1;
      }
      if (neighbors > bestScore) {
        bestScore = neighbors;
        bestCluster = e;
      }
    }
    if (bestCluster) {
      const dx = bestCluster.x - p.x;
      const dy = bestCluster.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      targetX = bestCluster.x + (dx / d) * 135;
      targetY = bestCluster.y + (dy / d) * 135;
    }
  }

  const orbitAngle = state.time * 0.95;
  const desiredX = ARENA.centerX + Math.cos(orbitAngle) * 320;
  const desiredY = ARENA.centerY + Math.sin(orbitAngle) * 195;

  if (reckless && nearest) {
    input.moveX = nearest.x - p.x;
    input.moveY = nearest.y - p.y;
  } else {
    input.moveX = threatX + (desiredX - p.x) * 0.0045;
    input.moveY = threatY + (desiredY - p.y) * 0.0045;
  }

  input.aimX = Math.max(ARENA.left + 32, Math.min(ARENA.right - 32, targetX));
  input.aimY = Math.max(ARENA.top + 32, Math.min(ARENA.bottom - 32, targetY));

  if (wire.phase === WIRE_STATE.IDLE && wire.severCooldown <= 0) {
    input.castPressed = true;
    input.wireHeld = true;
  } else if (wire.phase === WIRE_STATE.PINNED) {
    input.wireHeld = true;
    const enoughTags = wire.taggedIds.size >= (boss ? 2 : 3);
    const timeoutSnap = wire.age > 0.72 && wire.taggedIds.size >= 1;
    const staleSnap = wire.age > 1.35;
    if (!holdForShot && (enoughTags || timeoutSnap || staleSnap)) {
      input.snapPressed = true;
      input.wireHeld = false;
    }
  }

  return input;
}

export function stepAttractAutopilot(world, dt) {
  const input = computeAutopilotInput(world.state, { reckless: false, holdForShot: false });
  world.step(dt, input, { attractMode: true });
}

export function stageShotScene(name, world, seed = 42) {
  const dt = SIM.fixedStep;

  if (name === 'title') {
    world.resetRun(seed, false);
    for (let i = 0; i < 240; i += 1) {
      stepAttractAutopilot(world, dt);
    }
    world.state.screen = SCREEN.TITLE;
    world.state.scoring.score = 0;
    world.state.scoring.highScore = 64800;
    return;
  }

  if (name === 'gameplay') {
    world.resetRun(seed, true);
    world.state.scoring.highScore = 82400;
    // Play genuinely through Waves 1-3 into Wave 4, then hold on the peak action frame:
    // rich enemy variety (Drifters, Chasers, Lancer telegraph, Saw-Cutters), hot Chain, Shards, and 3+ LOCKED targets!
    for (let i = 0; i < 9000; i += 1) {
      if (world.state.screen !== SCREEN.PLAYING || world.state.wave > 4) {
        world.resetRun(seed + i + 19, true);
        world.state.scoring.highScore = 82400;
      }
      const inWave4 = world.state.wave === 4;
      const hasTelegraph = inWave4 && world.state.enemies.some(
        (e) => e.kind === ENEMY_KIND.LANCER && (e.beamState === 'telegraph' || e.beamState === 'fire'),
      );
      // Once in Wave 4 with hot chain & rich field, sweep the wire until 3+ targets lock on
      const holdForShot = inWave4 && world.state.scoring.chain >= 2 && world.state.enemies.length >= 7 && world.state.wire.taggedIds.size >= 3;
      const input = computeAutopilotInput(world.state, { reckless: false, holdForShot });
      world.step(dt, input);

      if (
        inWave4 &&
        world.state.scoring.chain >= 2 &&
        world.state.wire.phase === WIRE_STATE.PINNED &&
        world.state.wire.taggedIds.size >= 3 &&
        world.state.enemies.length >= 7 &&
        (hasTelegraph || world.state.fx.popups.length > 0)
      ) {
        return;
      }
    }
    // Second pass: search fresh seeds specifically for a Wave 4 frame with 3+ locked & live telegraph
    for (let s = 1; s <= 12; s += 1) {
      world.resetRun(seed + s * 37, true);
      world.state.scoring.highScore = 82400;
      for (let i = 0; i < 4200; i += 1) {
        if (world.state.screen !== SCREEN.PLAYING || world.state.wave > 4) break;
        const inWave4 = world.state.wave === 4;
        const input = computeAutopilotInput(world.state, {
          holdForShot: inWave4 && world.state.wire.taggedIds.size >= 3,
        });
        world.step(dt, input);
        if (
          inWave4 &&
          world.state.wire.phase === WIRE_STATE.PINNED &&
          world.state.wire.taggedIds.size >= 3 &&
          world.state.enemies.length >= 6
        ) {
          return;
        }
      }
    }
    return;
  }

  if (name === 'boss') {
    world.resetRun(seed, true);
    world.state.scoring.highScore = 82400;
    // Play genuinely up to Wave 5 BOSS (Iron Warden), deal damage to show live battle,
    // and capture with 2+ live orbiting Relays LOCKED on the player's Snapwire and crimson sweep active!
    for (let s = 0; s < 10; s += 1) {
      world.resetRun(seed + s * 41, true);
      world.state.scoring.highScore = 82400;
      for (let i = 0; i < 5200; i += 1) {
        if (world.state.screen !== SCREEN.PLAYING || world.state.wave > 5) break;
        if (world.state.wave === 5) {
          const boss = world.state.enemies.find((e) => e.kind === ENEMY_KIND.BOSS);
          const relayTags = boss && boss.relays ? boss.relays.filter((r) => r.alive && r.tagged).length : 0;
          const holdForShot = Boolean(boss && boss.hp < boss.maxHp && relayTags >= 2);
          const input = computeAutopilotInput(world.state, { holdForShot });
          world.step(dt, input);
          if (
            boss &&
            boss.spawnTimer <= 0 &&
            boss.hp > 0 &&
            boss.hp < boss.maxHp &&
            world.state.wire.phase === WIRE_STATE.PINNED &&
            relayTags >= 2 &&
            (boss.beamState === 'telegraph' || boss.beamState === 'fire')
          ) {
            return;
          }
          continue;
        }
        const input = computeAutopilotInput(world.state);
        world.step(dt, input);
      }
    }
    // Fallback: stage directly in Wave 5 with 2 live relays locked on the wire & boss beam active
    world.resetRun(seed, true);
    world.state.scoring.highScore = 82400;
    world.beginWave(5);
    for (let i = 0; i < 1800; i += 1) {
      const boss = world.state.enemies.find((e) => e.kind === ENEMY_KIND.BOSS);
      const relayTags = boss && boss.relays ? boss.relays.filter((r) => r.alive && r.tagged).length : 0;
      const input = computeAutopilotInput(world.state, { holdForShot: relayTags >= 2 });
      world.step(dt, input);
      if (
        boss &&
        boss.spawnTimer <= 0 &&
        boss.hp > 0 &&
        world.state.wire.phase === WIRE_STATE.PINNED &&
        relayTags >= 2 &&
        (boss.beamState === 'telegraph' || boss.beamState === 'fire')
      ) {
        return;
      }
    }
    return;
  }

  if (name === 'gameover') {
    world.resetRun(seed, true);
    world.state.scoring.highScore = 42500;
    for (let i = 0; i < 2400; i += 1) {
      if (world.state.screen !== SCREEN.PLAYING) break;
      const input = computeAutopilotInput(world.state, { reckless: false });
      world.step(dt, input);
      if (world.state.wave >= 4 && world.state.scoring.score >= 18000) break;
    }
    for (let i = 0; i < 3600; i += 1) {
      if (world.state.screen === SCREEN.GAME_OVER) break;
      const input = computeAutopilotInput(world.state, { reckless: true });
      world.step(dt, input);
    }
  }
}
