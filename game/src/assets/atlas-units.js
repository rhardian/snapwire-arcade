// Studio Art Director sprite baker: 2x bold ink-outlined clockwork & enameled units (10 foes + 3 bosses).

import { PALETTE } from '../config.js';

const INK = '#050912';

function bake(scene, key, w, h, fn) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.save();
  fn(ctx, w, h);
  ctx.restore();
  scene.textures.addCanvas(key, c);
}

function lGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

function rGrad(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

function trace(ctx, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (close) ctx.closePath();
}

function poly(ctx, cx, cy, r, sides, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rot + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function paint(ctx, fill, lw = 4.8, stroke = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0 && stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function circle(ctx, x, y, r, fill, lw = 0, stroke = INK) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  paint(ctx, fill, lw, stroke);
}

function rivet(ctx, x, y, r = 2.6) {
  circle(ctx, x, y, r, INK);
  circle(ctx, x - r * 0.25, y - r * 0.25, r * 0.45, '#fff3cf');
}

function eye(ctx, x, y, r, inner = '#ffffff', mid = '#ffe484', outer = '#ff3814') {
  const g = rGrad(ctx, x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r, [[0, inner], [0.5, mid], [1, outer]]);
  circle(ctx, x, y, r, g, 2.6, INK);
}

export function bakeUnitSprites(scene) {
  bakePlayerAndPylon(scene);
  bakeCommonEnemies(scene);
  bakeAdvancedEnemies(scene);
  bakeBossSuites(scene);
  bakeHudAndVfxTextures(scene);
}

function bakePlayerAndPylon(scene) {
  for (const [key, accent, trim] of [['striker-hull', '#00f2c3', '#e0a23e'], ['striker-overdrive', '#63fcff', '#fff7c8']]) {
    bake(scene, key, 132, 132, (ctx, w, h) => {
      ctx.translate(w * 0.5, h * 0.5);
      for (const sy of [-18, 18]) {
        ctx.beginPath();
        ctx.roundRect(-42, sy - 8, 24, 16, 4);
        paint(ctx, '#1b2b47', 4.5);
        ctx.fillStyle = accent;
        ctx.fillRect(-43, sy - 5, 5, 10);
      }
      const hullG = lGrad(ctx, 0, -46, 0, 46, [[0, '#ffffff'], [0.45, '#f5efe0'], [1, '#bcb39d']]);
      trace(ctx, [[56, 0], [12, -17], [-10, -46], [-34, -39], [-22, -13], [-38, 0], [-22, 13], [-34, 39], [-10, 46], [12, 17]]);
      paint(ctx, hullG, 5.5);
      trace(ctx, [[34, 0], [-10, -32], [-22, -25], [-7, 0], [-22, 25], [-10, 32]]);
      paint(ctx, accent, 3, '#072a2e');
      trace(ctx, [[50, 0], [22, -8], [16, 0], [22, 8]]);
      paint(ctx, trim, 0);
      trace(ctx, [[22, 0], [-4, -12], [-17, 0], [-4, 12]]);
      paint(ctx, '#0c2338', 3.5);
      circle(ctx, 0, 0, 10.5, '#ffffff', 3.5, PALETTE.brass);
      rivet(ctx, -16, -34);
      rivet(ctx, -16, 34);
    });
  }

  bake(scene, 'pylon-claws', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI * 0.5);
      trace(ctx, [[15, -8], [40, -13], [49, 0], [40, 13], [15, 8]]);
      paint(ctx, lGrad(ctx, 14, -10, 48, 10, [[0, '#966318'], [0.5, '#ffe082'], [1, '#c98624']]), 4);
      rivet(ctx, 29, 0, 2.8);
    }
  });

  bake(scene, 'pylon-base', 96, 96, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 32, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -8, -8, 4, 0, 0, 34, [[0, '#fff7cc'], [0.55, '#e6a53c'], [1, '#754910']]), 5);
    circle(ctx, 0, 0, 20, '#15223b', 3.5, '#ffe082');
    circle(ctx, 0, 0, 11, '#ffffff');
  });
}

function bakeCommonEnemies(scene) {
  // 1. CINDER DRIFTER (copper scarab with brass pincers)
  bake(scene, 'enemy-drifter', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(22, sy * 12);
      ctx.quadraticCurveTo(44, sy * 24, 48, sy * 8);
      ctx.lineTo(36, sy * 6);
      ctx.quadraticCurveTo(32, sy * 14, 18, sy * 8);
      ctx.closePath();
      paint(ctx, '#e0a23e', 4);
    }
    poly(ctx, -4, 0, 36, 6);
    paint(ctx, rGrad(ctx, -10, -10, 4, 0, 0, 38, [[0, '#ffcb7a'], [0.5, '#ff6a1f'], [1, '#8f240a']]), 5);
    poly(ctx, -2, 0, 22, 6, Math.PI / 6);
    paint(ctx, '#2a1214', 2.8, '#ffbe61');
    eye(ctx, 4, 0, 11.5, '#ffffff', '#ffea80', '#ff4d00');
    rivet(ctx, -24, -14, 2.4);
    rivet(ctx, -24, 14, 2.4);
  });

  // 2. FANG CHASER (crimson dart-wasp with ivory chevrons)
  bake(scene, 'enemy-chaser', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[48, 0], [8, -16], [-18, -42], [-38, -28], [-16, -9], [-30, 0], [-16, 9], [-38, 28], [-18, 42], [8, 16]]);
    paint(ctx, lGrad(ctx, -32, -38, 42, 38, [[0, '#ff809b'], [0.45, '#ff1c49'], [1, '#7a0822']]), 5);
    for (const sy of [-1, 1]) {
      trace(ctx, [[-6, sy * 22], [-16, sy * 31], [-24, sy * 25], [-14, sy * 16]]);
      paint(ctx, '#fff0d6', 0);
    }
    trace(ctx, [[30, 0], [-8, -12], [-16, 0], [-8, 12]]);
    paint(ctx, '#1e0b16', 2.6, '#ff9bb0');
    eye(ctx, 11, -5, 4.5, '#ffffff', '#ffe57f', '#ff1c49');
    eye(ctx, 11, 5, 4.5, '#ffffff', '#ffe57f', '#ff1c49');
  });

  // 3. PRISM LANCER (ruby sniper turret + articulated rails)
  bake(scene, 'enemy-lancer-body', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, -12, 0, 26, 6);
    paint(ctx, '#241838', 4.5);
    eye(ctx, 2, 0, 16, '#ffffff', '#ff94b8', '#d9074c');
  });

  bake(scene, 'enemy-lancer-prong', 124, 76, (ctx, w, h) => {
    ctx.translate(w * 0.45, h * 0.52);
    trace(ctx, [[52, 5], [-4, -29], [-32, -16], [-18, 5]]);
    paint(ctx, lGrad(ctx, -22, -28, 52, 0, [[0, '#7c0f38'], [0.55, '#ff266e'], [1, '#ffb8d0']]), 4.5);
    trace(ctx, [[40, 0], [-4, -21]], false);
    paint(ctx, null, 3, 'rgba(255, 242, 248, 0.85)');
  });

  // 4. SAW-CUTTER (10-tooth buzzsaw + crimson hub)
  bake(scene, 'enemy-cutter-blade', 128, 128, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    const pts = [];
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2 + (i % 2 === 0 ? 0.16 : 0);
      const r = i % 2 === 0 ? 55 : 34;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    trace(ctx, pts);
    paint(ctx, rGrad(ctx, -12, -12, 6, 0, 0, 56, [[0, '#ffffff'], [0.6, '#c8d6eb'], [1, '#586782']]), 4.8);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, Math.cos(a) * 28, Math.sin(a) * 28, 4.2, '#151e33');
    }
  });

  bake(scene, 'enemy-cutter-hub', 76, 76, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    circle(ctx, 0, 0, 25, rGrad(ctx, -6, -6, 3, 0, 0, 26, [[0, '#ff8ca1'], [0.55, '#ff1c42'], [1, '#75081c']]), 4.5);
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13);
    paint(ctx, null, 3.5, '#ffe082');
    eye(ctx, 0, 0, 7.5, '#ffffff', '#fff2b0', '#ff8c00');
  });

  // 5. SPLITTER POD + MINI DART
  bake(scene, 'enemy-splitter', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 48, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -12, -12, 4, 0, 0, 48, [[0, '#f8a8ff'], [0.55, '#b825e8'], [1, '#4a0b6b']]), 5.2);
    ctx.beginPath();
    ctx.roundRect(-9, -48, 18, 96, 4);
    paint(ctx, PALETTE.brass, 3.5);
    for (const sx of [-21, 21]) {
      circle(ctx, sx, 0, 13, '#1b0829', 3, '#ffe082');
      eye(ctx, sx, 0, 7.5, '#ffffff', '#ffd6ff', '#e83cff');
    }
  });

  bake(scene, 'enemy-mini', 72, 72, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[28, 0], [-16, -21], [-7, 0], [-16, 21]]);
    paint(ctx, '#f25cff', 4.5);
    eye(ctx, 4, 0, 6.5, '#ffffff', '#ffe5ff', '#b825e8');
  });
}

function bakeAdvancedEnemies(scene) {
  // 6. AEGIS BULL (brass shield front + exposed rear core)
  bake(scene, 'enemy-aegis', 124, 124, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, -8, 0, 34, 6);
    paint(ctx, '#d9214c', 5);
    eye(ctx, -20, 0, 10, '#ffffff', '#ffea80', '#ff6a1f');
    ctx.beginPath();
    ctx.arc(4, 0, 44, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.arc(4, 0, 30, Math.PI * 0.48, -Math.PI * 0.48, true);
    ctx.closePath();
    paint(ctx, lGrad(ctx, 0, -44, 0, 44, [[0, '#fff2ba'], [0.5, '#e0a23e'], [1, '#7a5216']]), 4.5);
    rivet(ctx, 32, -22, 2.8);
    rivet(ctx, 32, 22, 2.8);
    rivet(ctx, 40, 0, 2.8);
  });

  // 7. VOLT WEAVER (crimson spider laying trip-lasers)
  bake(scene, 'enemy-weaver', 116, 116, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.lineCap = 'round';
    for (const a of [-0.9, -2.2, 0.9, 2.2]) {
      trace(ctx, [[0, 0], [Math.cos(a) * 44, Math.sin(a) * 44]], false);
      paint(ctx, null, 9, INK);
      paint(ctx, null, 4, '#e0a23e');
    }
    poly(ctx, 0, 0, 30, 8, Math.PI / 8);
    paint(ctx, '#ff285a', 4.5);
    eye(ctx, 0, 0, 12, '#ffffff', '#ff9db3', '#b30833');
  });

  // 8. MAGNET MINE (spiked depth charge)
  bake(scene, 'enemy-mine', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      trace(ctx, [[26, -6], [44, 0], [26, 6]]);
      paint(ctx, '#ffe082', 3.5);
      ctx.restore();
    }
    circle(ctx, 0, 0, 30, rGrad(ctx, -8, -8, 4, 0, 0, 32, [[0, '#4f658f'], [0.55, '#1e2c48'], [1, '#0c1324']]), 5);
    eye(ctx, 0, 0, 12.5, '#ffffff', '#ff7d96', '#ff1c42');
  });

  // 9. STORM HOPPER (coiled-leg leap frog)
  bake(scene, 'enemy-hopper', 112, 112, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(-36, sy * 14 - 8, 28, 16, 6);
      paint(ctx, '#ff3864', 4.5);
    }
    ctx.beginPath();
    ctx.ellipse(4, 0, 32, 26, 0, 0, Math.PI * 2);
    paint(ctx, '#ff5238', 4.5);
    eye(ctx, 18, -12, 8, '#ffffff', '#fff08a', '#ff244c');
    eye(ctx, 18, 12, 8, '#ffffff', '#fff08a', '#ff244c');
  });

  // 10. SIEGE MORTAR (tracked lobbing cannon)
  bake(scene, 'enemy-mortar', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (const sy of [-30, 16]) {
      ctx.beginPath();
      ctx.roundRect(-36, sy, 72, 15, 5);
      paint(ctx, '#243452', 4.5);
    }
    poly(ctx, 0, 0, 32, 8, Math.PI / 8);
    paint(ctx, '#c97b24', 4.5);
    circle(ctx, 0, 0, 18, '#0c1220', 4, '#ffe082');
    eye(ctx, 0, 0, 10, '#ffffff', '#ff8c66', '#ff1c42');
  });
}

function bakeBossSuites(scene) {
  // BOSS 1: IRON WARDEN
  bake(scene, 'boss-gear', 300, 300, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    const pts = [];
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      const r = i % 2 === 0 ? 138 : 118;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    trace(ctx, pts);
    paint(ctx, rGrad(ctx, -26, -26, 30, 0, 0, 140, [[0, '#ffeba8'], [0.58, '#d4922c'], [1, '#633c0a']]), 6.5);
    circle(ctx, 0, 0, 104, '#192844', 4.5);
    for (let i = 0; i < 8; i += 1) rivet(ctx, Math.cos((i / 8) * Math.PI * 2) * 112, Math.sin((i / 8) * Math.PI * 2) * 112, 4);
  });

  bake(scene, 'boss-hull', 196, 196, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 70, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -18, -18, 8, 0, 0, 74, [[0, '#496394'], [0.55, '#1d2d4d'], [1, '#0c1528']]), 5.5, '#ffe082');
    circle(ctx, 0, 0, 42, '#090f1f', 4, '#ff234c');
    eye(ctx, 0, 0, 31, '#ffffff', '#ff99ae', '#d40d3a');
  });

  // BOSS 2: VOLT SERAPH
  bake(scene, 'boss-seraph', 280, 280, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i / 6) * Math.PI * 2);
      trace(ctx, [[24, 0], [128, -26], [114, 0], [128, 26]]);
      paint(ctx, i % 2 === 0 ? '#ff266e' : '#f2b749', 5);
      ctx.restore();
    }
    poly(ctx, 0, 0, 56, 6);
    paint(ctx, '#1b1636', 5, '#ffe082');
    eye(ctx, 0, 0, 28, '#ffffff', '#94f8ff', '#ff266e');
  });

  // BOSS 3: KILN HYDRA
  bake(scene, 'boss-hydra', 280, 280, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.rotate((i / 3) * Math.PI * 2 - Math.PI * 0.5);
      trace(ctx, [[122, 0], [54, -36], [28, 0], [54, 36]]);
      paint(ctx, '#ff4426', 5.5);
      eye(ctx, 76, 0, 12, '#ffffff', '#ffea80', '#d9122c');
      ctx.restore();
    }
    poly(ctx, 0, 0, 58, 9);
    paint(ctx, '#29151c', 5, '#ffaa3b');
    eye(ctx, 0, 0, 26, '#ffffff', '#ffcb6b', '#ff1c42');
  });

  bake(scene, 'boss-relay', 96, 96, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 36, 4);
    paint(ctx, rGrad(ctx, -8, -8, 3, 0, 0, 38, [[0, '#ffffff'], [0.45, '#ffe07d'], [1, '#c97b18']]), 5);
    poly(ctx, 0, 0, 19, 4, Math.PI / 4);
    paint(ctx, '#15223b', 3, '#fff5c2');
    circle(ctx, 0, 0, 9, '#ffffff');
  });

  bake(scene, 'boss-relay-broken', 72, 72, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 24, 4);
    ctx.setLineDash([6, 5]);
    paint(ctx, 'rgba(20, 32, 56, 0.72)', 3.2, 'rgba(130, 175, 240, 0.55)');
  });
}

function bakeHudAndVfxTextures(scene) {
  bake(scene, 'flux-shard', 60, 60, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[0, -24], [17, 0], [0, 24], [-17, 0]]);
    paint(ctx, lGrad(ctx, -14, -24, 14, 24, [[0, '#fffce0'], [0.45, '#ffd447'], [1, '#d97a16']]), 4);
    trace(ctx, [[0, -17], [8, -1], [0, 3], [-8, -1]]);
    paint(ctx, '#ffffff', 0);
  });

  for (const [key, on] of [['life-shield-on', true], ['life-shield-off', false]]) {
    bake(scene, key, 64, 68, (ctx, w, h) => {
      ctx.translate(w * 0.5, h * 0.5);
      trace(ctx, [[0, -28], [24, -14], [19, 15], [0, 28], [-19, 15], [-24, -14]]);
      if (on) {
        paint(ctx, lGrad(ctx, 0, -28, 0, 28, [[0, '#78ffe6'], [0.55, '#00e2b4'], [1, '#087c6b']]), 4, '#faf5e8');
        trace(ctx, [[0, -15], [11, -4], [0, 14], [-11, -4]]);
        paint(ctx, '#ffffff', 0);
      } else {
        paint(ctx, 'rgba(255,255,255,0.05)', 3.2, 'rgba(205,214,230,0.28)');
      }
    });
  }

  bake(scene, 'drop-shadow', 96, 64, (ctx, w, h) => {
    ctx.fillStyle = rGrad(ctx, w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48, [
      [0, 'rgba(3,6,14,0.62)'], [0.65, 'rgba(3,6,14,0.26)'], [1, 'rgba(3,6,14,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });

  bake(scene, 'glow-orb', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = rGrad(ctx, w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.5, [
      [0, 'rgba(255,255,255,0.92)'], [0.38, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });

  bake(scene, 'spark-diamond', 24, 24, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[0, -10], [6, 0], [0, 10], [-6, 0]]);
    paint(ctx, '#ffffff', 0);
  });
}
