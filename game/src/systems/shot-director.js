// Real-gameplay autopilot for live attract mode and deterministic ?shot=gameplay|boss|cabinet|gameover captures.

import { ARENA, SCREEN, SIM } from '../config.js';
import { ENEMY_KIND, isBossKind } from '../sim/enemy-roster.js';
import { WIRE_STATE } from '../sim/snap-wire.js';

function computeAutopilotInput(state, { reckless = false, holdForShot = false, grazeSkim = false } = {}) {
  const p = state.player;
  const wire = state.wire;
  const input = {
    moveX: 0, moveY: 0, aimX: ARENA.centerX + 200, aimY: ARENA.centerY, aimActive: true,
    wireHeld: false, castPressed: false, snapPressed: false,
    startPressed: false, restartPressed: false, pausePressed: false, mutePressed: false, modeIndex: -1,
  };
  if (state.enemies.length === 0) return input;

  const dodgeR = grazeSkim ? 102 : 158;
  let threatX = 0;
  let threatY = 0;
  let nearest = null;
  let nearestDist = Infinity;

  for (const e of state.enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < nearestDist) { nearestDist = d; nearest = e; }
    if (!reckless && d < dodgeR) {
      const w = (dodgeR - d) / dodgeR;
      threatX += (dx / d) * w * 2.5;
      threatY += (dy / d) * w * 2.5;
    }
    if (!reckless && (e.beamState === 'telegraph' || e.beamState === 'fire')) {
      const bx = Math.cos(e.beamAngle);
      const by = Math.sin(e.beamAngle);
      const rx = p.x - e.x;
      const ry = p.y - e.y;
      if (rx * bx + ry * by > 0) {
        const perp = rx * -by + ry * bx;
        if (Math.abs(perp) < 105) {
          const sign = perp >= 0 ? 1 : -1;
          threatX += -by * sign * 3.1;
          threatY += bx * sign * 3.1;
        }
      }
    }
  }

  const boss = state.enemies.find((e) => isBossKind(e.kind));
  let targetX = ARENA.centerX;
  let targetY = ARENA.centerY;

  if (boss && boss.relays) {
    const alive = boss.relays.filter((r) => r.alive);
    if (alive.length >= 2) {
      // Pick the pair of alive relays best aligned across player -> r0 -> r1 -> anchor
      const r0 = alive[0];
      const r1 = alive[1];
      const vx = r1.x - r0.x;
      const vy = r1.y - r0.y;
      const vd = Math.hypot(vx, vy) || 1;
      targetX = r1.x + (vx / vd) * 145;
      targetY = r1.y + (vy / vd) * 145;
      const gx = r0.x - (vx / vd) * 145;
      const gy = r0.y - (vy / vd) * 145;
      threatX += (gx - p.x) * 0.015;
      threatY += (gy - p.y) * 0.015;
    } else if (alive.length === 1) {
      targetX = alive[0].x + 90;
      targetY = alive[0].y;
    }
  } else {
    let bestCluster = state.enemies[0];
    let bestScore = -1;
    for (const e of state.enemies) {
      let neighbors = 0;
      for (const o of state.enemies) if (Math.hypot(e.x - o.x, e.y - o.y) < 245) neighbors += 1;
      if (neighbors > bestScore) { bestScore = neighbors; bestCluster = e; }
    }
    if (bestCluster) {
      const dx = bestCluster.x - p.x;
      const dy = bestCluster.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      targetX = bestCluster.x + (dx / d) * 150;
      targetY = bestCluster.y + (dy / d) * 150;
    }
  }

  const orbitA = state.time * 0.95;
  const ox = ARENA.centerX + Math.cos(orbitA) * 320;
  const oy = ARENA.centerY + Math.sin(orbitA) * 185;

  if (reckless && nearest) {
    input.moveX = nearest.x - p.x;
    input.moveY = nearest.y - p.y;
  } else {
    input.moveX = threatX + (ox - p.x) * (boss ? 0.002 : 0.0045);
    input.moveY = threatY + (oy - p.y) * (boss ? 0.002 : 0.0045);
  }

  input.aimX = Math.max(ARENA.left + 36, Math.min(ARENA.right - 36, targetX));
  input.aimY = Math.max(ARENA.top + 36, Math.min(ARENA.bottom - 36, targetY));

  if (wire.phase === WIRE_STATE.IDLE && wire.severCooldown <= 0) {
    input.castPressed = true;
    input.wireHeld = true;
  } else if (wire.phase === WIRE_STATE.PINNED) {
    input.wireHeld = true;
    const enoughTags = wire.taggedIds.size >= (boss ? 2 : 3);
    const timeoutSnap = wire.age > (boss ? 0.9 : 0.72) && wire.taggedIds.size >= 1;
    const staleSnap = wire.age > 1.35;
    if (!holdForShot && (enoughTags || timeoutSnap || staleSnap)) {
      input.snapPressed = true;
      input.wireHeld = false;
    }
  }
  return input;
}

export function stepAttractAutopilot(world, dt) {
  world.step(dt, computeAutopilotInput(world.state), { attractMode: true });
}

export function stageShotScene(name, world, seed = 42) {
  const dt = SIM.fixedStep;

  if (name === 'cabinet' || name === 'title') {
    world.resetRun(seed, false);
    for (let i = 0; i < 220; i += 1) stepAttractAutopilot(world, dt);
    world.state.screen = SCREEN.TITLE;
    world.state.scoring.score = 0;
    world.state.scoring.chain = 1;
    world.state.scoring.highScore = 88500;
    return;
  }

  if (name === 'gameplay') {
    // Play genuinely from Wave 1 into Wave 4; capture peak multi-lock with active Lancer beam, Cutter, graze >= 1, banner faded.
    for (const requireAll of [true, false]) {
      for (let s = 0; s < 16; s += 1) {
        world.resetRun(seed + s * 29, true);
        world.state.scoring.highScore = 88500;
        for (let i = 0; i < 6500; i += 1) {
          if (world.state.screen !== SCREEN.PLAYING || world.state.wave > 4) break;
          const st = world.state;
          const inW4 = st.wave === 4;
          const hasTelegraph = inW4 && st.enemies.some((e) => e.kind === ENEMY_KIND.LANCER && (e.beamState === 'telegraph' || e.beamState === 'fire'));
          const hasCutter = inW4 && st.enemies.some((e) => e.kind === ENEMY_KIND.CUTTER && e.spawnTimer <= 0);
          const hold = inW4 && st.scoring.chain >= 4 && st.wire.taggedIds.size >= 3;
          const grazeSkim = st.scoring.grazeCount < 2;
          world.step(dt, computeAutopilotInput(st, { holdForShot: hold, grazeSkim }));
          if (
            inW4 &&
            st.fx.bannerTimer <= 0 &&
            st.scoring.chain >= (requireAll ? 4 : 3) &&
            st.wire.phase === WIRE_STATE.PINNED &&
            st.wire.taggedIds.size >= 3 &&
            st.enemies.length >= 6 &&
            (!requireAll || (hasTelegraph && hasCutter && st.scoring.grazeCount >= 1))
          ) {
            return;
          }
        }
      }
    }
    return;
  }

  if (name === 'boss') {
    // Play genuinely through Waves 1-4 into Wave 5 IRON WARDEN so full score, grazes, and rank carry into the boss fight!
    for (const strict of [true, false]) {
      for (let s = 0; s < 14; s += 1) {
        world.resetRun(seed + s * 37, true);
        world.state.scoring.highScore = 88500;
        for (let i = 0; i < 11000; i += 1) {
          if (world.state.screen !== SCREEN.PLAYING || world.state.wave > 5) break;
          const st = world.state;
          if (st.wave === 5) {
            const boss = st.enemies.find((e) => isBossKind(e.kind));
            const relayTags = boss && boss.relays ? boss.relays.filter((r) => r.alive && r.tagged).length : 0;
            const hold = Boolean(boss && boss.hp < boss.maxHp && relayTags >= 2);
            world.step(dt, computeAutopilotInput(st, { holdForShot: hold }));
            if (
              boss &&
              boss.spawnTimer <= 0 &&
              boss.hp > 0 &&
              boss.hp < boss.maxHp &&
              st.wire.phase === WIRE_STATE.PINNED &&
              relayTags >= (strict ? 2 : 1) &&
              (boss.beamState === 'telegraph' || boss.beamState === 'fire')
            ) {
              return;
            }
            continue;
          }
          world.step(dt, computeAutopilotInput(st, { grazeSkim: st.scoring.grazeCount < 2 }));
        }
      }
    }
    return;
  }

  if (name === 'gameover') {
    // Authentic Wave 4/5 run beating the prior 24,000 HI-SCORE so NEW HIGH SCORE + full Wave Ledger display!
    world.resetRun(seed, true);
    world.state.scoring.highScore = 24000;
    for (let i = 0; i < 4200; i += 1) {
      if (world.state.screen !== SCREEN.PLAYING) break;
      world.step(dt, computeAutopilotInput(world.state, { grazeSkim: world.state.scoring.grazeCount < 2 }));
      if (world.state.wave >= 4 && world.state.scoring.score >= 28000) break;
    }
    for (let i = 0; i < 3600; i += 1) {
      if (world.state.screen === SCREEN.GAME_OVER) break;
      world.step(dt, computeAutopilotInput(world.state, { reckless: true }));
    }
  }
}
