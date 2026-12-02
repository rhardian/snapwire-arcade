// Pure simulation visual feedback state: spark particles, shockwave rings, popups, hitstop, and camera shake.

export function createEffectsState() {
  return {
    particles: [],
    rings: [],
    popups: [],
    shakeTime: 0,
    shakeMagnitude: 0,
    hitstop: 0,
    bannerText: '',
    bannerSubtext: '',
    bannerTimer: 0,
  };
}

export function triggerShake(fx, magnitude, duration) {
  fx.shakeMagnitude = Math.max(fx.shakeMagnitude, magnitude);
  fx.shakeTime = Math.max(fx.shakeTime, duration);
}

export function showBanner(fx, text, subtext = '', duration = 1.65) {
  fx.bannerText = text;
  fx.bannerSubtext = subtext;
  fx.bannerTimer = duration;
}

export function spawnBurst(fx, x, y, tintHex, count, rng, speedMin = 85, speedMax = 350) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const speed = rng.range(speedMin, speedMax);
    const life = rng.range(0.24, 0.58);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: rng.range(0.32, 0.72),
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
    const perpAngle = Math.atan2(by - ay, bx - ax)
      + (rng.next() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5)
      + rng.range(-0.55, 0.55);
    const speed = rng.range(80, 310);
    const life = rng.range(0.18, 0.45);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(perpAngle) * speed,
      vy: Math.sin(perpAngle) * speed,
      size: rng.range(0.28, 0.64),
      tint: tintHex,
      life,
      maxLife: life,
      drag: 0.9,
    });
  }
}

export function spawnRing(fx, x, y, tintHex, maxRadius = 68, duration = 0.36, lineWidth = 3.5) {
  fx.rings.push({
    x,
    y,
    tint: tintHex,
    radius: 8,
    maxRadius,
    life: duration,
    maxLife: duration,
    lineWidth,
  });
}

let nextPopupId = 1;

export function spawnPopup(fx, x, y, text, colorCss, scale = 1.0, duration = 0.95) {
  fx.popups.push({
    id: nextPopupId++,
    x,
    y,
    vy: -58,
    text,
    color: colorCss,
    scale,
    life: duration,
    maxLife: duration,
  });
}

export function stepEffects(fx, dt) {
  if (fx.shakeTime > 0) {
    fx.shakeTime = Math.max(0, fx.shakeTime - dt);
    if (fx.shakeTime === 0) fx.shakeMagnitude = 0;
  }
  if (fx.bannerTimer > 0) {
    fx.bannerTimer = Math.max(0, fx.bannerTimer - dt);
  }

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
    r.radius = 8 + (r.maxRadius - 8) * (1 - Math.pow(1 - progress, 3));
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
