// Pure simulation VFX state: diamond sparks, shockwave rings, floating score/graze popups, and wave announcements.

export function createParticlesState() {
  return {
    particles: [],
    rings: [],
    popups: [],
    bannerText: '',
    bannerSubtext: '',
    bannerTimer: 0,
  };
}

export function showBanner(fx, text, subtext = '', duration = 1.4) {
  fx.bannerText = text;
  fx.bannerSubtext = subtext;
  fx.bannerTimer = duration;
}

export function spawnBurst(fx, x, y, tintHex, count, rng, speedMin = 90, speedMax = 370) {
  for (let i = 0; i < count; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const sp = rng.range(speedMin, speedMax);
    const life = rng.range(0.24, 0.56);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: rng.range(0.36, 0.78),
      tint: tintHex,
      life,
      maxLife: life,
      drag: 0.91,
    });
  }
}

export function spawnLineSparks(fx, ax, ay, bx, by, tintHex, count, rng) {
  for (let i = 0; i < count; i += 1) {
    const t = rng.next();
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    const perp = Math.atan2(by - ay, bx - ax)
      + (rng.next() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5)
      + rng.range(-0.55, 0.55);
    const sp = rng.range(85, 320);
    const life = rng.range(0.2, 0.48);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(perp) * sp,
      vy: Math.sin(perp) * sp,
      size: rng.range(0.34, 0.72),
      tint: tintHex,
      life,
      maxLife: life,
      drag: 0.9,
    });
  }
}

export function spawnRing(fx, x, y, tintHex, maxRadius = 74, duration = 0.38, lineWidth = 4) {
  fx.rings.push({ x, y, tint: tintHex, radius: 10, maxRadius, life: duration, maxLife: duration, lineWidth });
}

let nextPopupId = 1;

export function spawnPopup(fx, x, y, text, colorCss, scale = 1.0, duration = 1.05) {
  fx.popups.push({
    id: nextPopupId++,
    x,
    y,
    vy: -54,
    text,
    color: colorCss,
    scale,
    life: duration,
    maxLife: duration,
  });
}

export function stepParticles(fx, dt) {
  if (fx.bannerTimer > 0) fx.bannerTimer = Math.max(0, fx.bannerTimer - dt);

  for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
    const p = fx.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      fx.particles.splice(i, 1);
      continue;
    }
    const damp = Math.pow(p.drag, dt * 60);
    p.vx *= damp;
    p.vy *= damp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  for (let i = fx.rings.length - 1; i >= 0; i -= 1) {
    const r = fx.rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      fx.rings.splice(i, 1);
      continue;
    }
    const progress = 1 - r.life / r.maxLife;
    r.radius = 10 + (r.maxRadius - 10) * (1 - Math.pow(1 - progress, 3));
  }

  for (let i = fx.popups.length - 1; i >= 0; i -= 1) {
    const pop = fx.popups[i];
    pop.life -= dt;
    if (pop.life <= 0) {
      fx.popups.splice(i, 1);
      continue;
    }
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.95, dt * 60);
  }
}
