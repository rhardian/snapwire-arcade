// Studio Art Director sprite baker: 2x bold hand-inked clockwork automatons (10 foes + 3 bosses) for sunlit workshop contrast.

const INK = '#1a120e';

function bake(scene, key, w, h, fn) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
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
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

function paint(ctx, fill, lw = 5.4, stroke = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0 && stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function circle(ctx, x, y, r, fill, lw = 0, stroke = INK) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  paint(ctx, fill, lw, stroke);
}

function rivet(ctx, x, y, r = 2.8) {
  circle(ctx, x, y, r, INK);
  circle(ctx, x - r * 0.2, y - r * 0.2, r * 0.45, '#fff3cf');
}

function eye(ctx, x, y, r, inner = '#ffffff', mid = '#ffe478', outer = '#e62229', angry = false) {
  circle(ctx, x, y, r, rGrad(ctx, x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r, [[0, inner], [0.55, mid], [1, outer]]), 3.2, INK);
  // Crisp comic pupil glint
  circle(ctx, x + r * 0.22, y - r * 0.22, r * 0.25, '#ffffff');
  if (angry) {
    trace(ctx, [[x - r * 0.9, y - r * 1.15], [x + r * 0.95, y - r * 0.45]], false);
    paint(ctx, null, 4.2, INK);
  }
}

export function bakeUnitSprites(scene) {
  bakePlayerAndPylon(scene);
  bakeCommonEnemies(scene);
  bakeAdvancedEnemies(scene);
  bakeBossSuites(scene);
  bakeHudAndVfxTextures(scene);
}

function bakePlayerAndPylon(scene) {
  for (const [key, teal, bright, trim] of [
    ['striker-hull', '#009e86', '#28f0cb', '#e09a26'],
    ['striker-overdrive', '#0094db', '#6be8ff', '#ffdf6b'],
  ]) {
    bake(scene, key, 140, 140, (ctx, w, h) => {
      ctx.translate(w * 0.5, h * 0.5);
      // Twin brass-bound jet thrusters
      for (const sy of [-20, 20]) {
        ctx.beginPath(); ctx.roundRect(-48, sy - 9, 28, 18, 5);
        paint(ctx, '#2f241d', 5);
        ctx.fillStyle = bright; ctx.fillRect(-49, sy - 5, 6, 10);
      }
      // Enamel ivory-cream swept delta fuselage
      trace(ctx, [[60, 0], [16, -20], [-10, -50], [-36, -42], [-24, -14], [-42, 0], [-24, 14], [-36, 42], [-10, 50], [16, 20]]);
      paint(ctx, lGrad(ctx, 0, -50, 0, 50, [[0, '#fffdf5'], [0.48, '#f5ebd3'], [1, '#cbb997']]), 6);
      // Vibrant teal enamel wings
      trace(ctx, [[38, 0], [-10, -36], [-24, -28], [-8, 0], [-24, 28], [-10, 36]]);
      paint(ctx, lGrad(ctx, -24, -36, 38, 36, [[0, bright], [0.55, teal], [1, '#005c50']]), 4);
      // Forged brass prow
      trace(ctx, [[56, 0], [24, -10], [18, 0], [24, 10]]);
      paint(ctx, trim, 3.5);
      // Pilot glass canopy + gleaming white hitbox core
      trace(ctx, [[24, 0], [-4, -14], [-18, 0], [-4, 14]]);
      paint(ctx, '#1c2c3d', 4);
      circle(ctx, 0, 0, 11, '#ffffff', 4, trim);
      rivet(ctx, -18, -36, 3);
      rivet(ctx, -18, 36, 3);
    });
  }

  bake(scene, 'pylon-claws', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI * 0.5);
      trace(ctx, [[16, -9], [44, -14], [54, 0], [44, 14], [16, 9]]);
      paint(ctx, lGrad(ctx, 16, -12, 52, 12, [[0, '#8f5910'], [0.5, '#ffdf78'], [1, '#c47b16']]), 5);
      rivet(ctx, 32, 0, 3);
    }
  });

  bake(scene, 'pylon-base', 100, 100, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 34, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -8, -8, 4, 0, 0, 36, [[0, '#fff7cc'], [0.55, '#e09a26'], [1, '#7a490c']]), 5.5);
    circle(ctx, 0, 0, 21, '#261b14', 4, '#ffdf78');
    circle(ctx, 0, 0, 11, '#ffffff', 2.5, '#f59e0b');
  });
}

function bakeCommonEnemies(scene) {
  // 1. CINDER BEETLE (copper wind-up scarab with brass pincers & wind-up key!)
  bake(scene, 'enemy-drifter', 124, 124, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    // Brass wind-up key protruding from rear!
    ctx.beginPath(); ctx.roundRect(-56, -5, 22, 10, 3); paint(ctx, '#e5a93c', 4);
    circle(ctx, -50, -11, 8, '#ffdf78', 4);
    circle(ctx, -50, 11, 8, '#ffdf78', 4);
    // Snapping forward brass pincers
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(22, sy * 14); ctx.quadraticCurveTo(48, sy * 28, 52, sy * 9);
      ctx.lineTo(38, sy * 6); ctx.quadraticCurveTo(34, sy * 16, 18, sy * 9); ctx.closePath();
      paint(ctx, '#e5a93c', 4.5);
    }
    // Plump burnt-copper domed carapace
    circle(ctx, -2, 0, 36, rGrad(ctx, -12, -12, 4, 0, 0, 38, [[0, '#ffc773'], [0.48, '#eb5e1a'], [1, '#8c2208']]), 5.8);
    // Dark riveted armor band + angry furnace eye
    ctx.beginPath(); ctx.roundRect(-14, -34, 14, 68, 5); paint(ctx, '#381c14', 3.5);
    eye(ctx, 12, 0, 13, '#ffffff', '#ffea75', '#d91636', true);
    rivet(ctx, -22, -16, 2.8);
    rivet(ctx, -22, 16, 2.8);
  });

  // 2. FANG HORNET (crimson-and-cream striped clockwork wasp with buzzing wings)
  bake(scene, 'enemy-chaser', 124, 124, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    // Cream-ivory buzzing wings
    for (const sy of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(-10, sy * 28, 24, 12, sy * -0.45, 0, Math.PI * 2);
      paint(ctx, '#fff6df', 4.5);
    }
    // Sharp crimson wasp body
    trace(ctx, [[52, 0], [16, -18], [-22, -32], [-44, -14], [-54, 0], [-44, 14], [-22, 32], [16, 18]]);
    paint(ctx, lGrad(ctx, -40, -30, 44, 30, [[0, '#ff617b'], [0.45, '#d91636'], [1, '#78081e']]), 5.8);
    // Bold cream-gold danger stripes
    for (const sx of [-24, -8]) {
      ctx.beginPath(); ctx.roundRect(sx, -22, 8, 44, 3);
      paint(ctx, '#ffdf78', 3);
    }
    // Twin furious eyes
    eye(ctx, 20, -8, 6.5, '#ffffff', '#ffe875', '#ff2a4b', true);
    eye(ctx, 20, 8, 6.5, '#ffffff', '#ffe875', '#ff2a4b', true);
  });

  // 3. PRISM CYCLOPS (ruby optical sniper turret + hinged brass-and-crimson shutters)
  bake(scene, 'enemy-lancer-body', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, -10, 0, 28, 6);
    paint(ctx, '#2b1e36', 5.4);
    circle(ctx, 2, 0, 21, '#e09a26', 4.5);
    eye(ctx, 4, 0, 16, '#ffffff', '#ff8aa8', '#c8083a');
  });

  bake(scene, 'enemy-lancer-prong', 132, 84, (ctx, w, h) => {
    ctx.translate(w * 0.45, h * 0.52);
    trace(ctx, [[56, 6], [-4, -32], [-34, -18], [-20, 6]]);
    paint(ctx, lGrad(ctx, -24, -30, 54, 0, [[0, '#850d34'], [0.55, '#e81c52'], [1, '#ff9bb5']]), 5.2);
    trace(ctx, [[42, 0], [-4, -22]], false);
    paint(ctx, null, 3.5, '#fff0d6');
  });

  // 4. SAW-CHOMPER (gleaming 10-tooth steel buzzsaw + angry crimson-brass hub)
  bake(scene, 'enemy-cutter-blade', 136, 136, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    const pts = [];
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2 + (i % 2 === 0 ? 0.16 : 0);
      const r = i % 2 === 0 ? 59 : 36;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    trace(ctx, pts);
    paint(ctx, rGrad(ctx, -14, -14, 6, 0, 0, 60, [[0, '#ffffff'], [0.58, '#cfd8e3'], [1, '#647387']]), 5.4);
    for (let i = 0; i < 5; i += 1) circle(ctx, Math.cos((i / 5) * Math.PI * 2) * 30, Math.sin((i / 5) * Math.PI * 2) * 30, 4.8, '#261b14');
  });

  bake(scene, 'enemy-cutter-hub', 84, 84, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    circle(ctx, 0, 0, 28, rGrad(ctx, -6, -6, 3, 0, 0, 28, [[0, '#ff7d92'], [0.52, '#d91636'], [1, '#75081a']]), 5.2);
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.moveTo(0, -15); ctx.lineTo(0, 15);
    paint(ctx, null, 4, '#ffdf78');
    eye(ctx, 0, 0, 9.5, '#ffffff', '#ffea75', '#ff5900');
  });

  // 5. SPLIT-DOLL (plump royal-plum & gold hinged clockwork matryoshka + twin mini imps)
  bake(scene, 'enemy-splitter', 128, 128, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 50, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -14, -14, 4, 0, 0, 50, [[0, '#e394ff'], [0.52, '#9922c9'], [1, '#4a0c6b']]), 5.8);
    ctx.beginPath(); ctx.roundRect(-10, -50, 20, 100, 4); paint(ctx, '#e5a93c', 4.5);
    for (const sx of [-23, 23]) {
      circle(ctx, sx, 0, 14, '#240b33', 3.5, '#ffdf78');
      eye(ctx, sx, 0, 8.5, '#ffffff', '#ffe575', '#d916e8');
    }
  });

  bake(scene, 'enemy-mini', 76, 76, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[30, 0], [-18, -23], [-8, 0], [-18, 23]]);
    paint(ctx, '#b832e6', 5);
    eye(ctx, 5, 0, 7.5, '#ffffff', '#ffe5ff', '#7a12a8');
  });
}

function bakeAdvancedEnemies(scene) {
  // 6. AEGIS RAM (curved riveted brass front shield + vulnerable rear furnace)
  bake(scene, 'enemy-aegis', 132, 132, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, -10, 0, 36, 6);
    paint(ctx, '#c8193b', 5.5);
    eye(ctx, -22, 0, 11, '#ffffff', '#ffea75', '#ff5900');
    ctx.beginPath();
    ctx.arc(4, 0, 47, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.arc(4, 0, 31, Math.PI * 0.48, -Math.PI * 0.48, true);
    ctx.closePath();
    paint(ctx, lGrad(ctx, 0, -47, 0, 47, [[0, '#fff4bf'], [0.5, '#e09a26'], [1, '#7a4b0c']]), 5.2);
    rivet(ctx, 34, -24, 3.2); rivet(ctx, 34, 24, 3.2); rivet(ctx, 42, 0, 3.2);
  });

  // 7. VOLT WEAVER (4-legged brass & crimson clockwork spider)
  bake(scene, 'enemy-weaver', 124, 124, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.lineCap = 'round';
    for (const a of [-0.9, -2.2, 0.9, 2.2]) {
      trace(ctx, [[0, 0], [Math.cos(a) * 48, Math.sin(a) * 48]], false);
      paint(ctx, null, 11, INK);
      paint(ctx, null, 5, '#e5a93c');
    }
    poly(ctx, 0, 0, 32, 8, Math.PI / 8);
    paint(ctx, '#d91636', 5.2);
    eye(ctx, 0, 0, 13, '#ffffff', '#ff99ad', '#8c0622');
  });

  // 8. MAGNET MINE (iron-slate spiked depth charge)
  bake(scene, 'enemy-mine', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 8; i += 1) {
      ctx.save(); ctx.rotate((i / 8) * Math.PI * 2);
      trace(ctx, [[27, -7], [47, 0], [27, 7]]);
      paint(ctx, '#ffdf78', 4);
      ctx.restore();
    }
    circle(ctx, 0, 0, 32, rGrad(ctx, -8, -8, 4, 0, 0, 34, [[0, '#5a6e85'], [0.55, '#2b3847'], [1, '#141b24']]), 5.5);
    eye(ctx, 0, 0, 13.5, '#ffffff', '#ff7d96', '#d91636');
  });

  // 9. STORM HOPPER (coiled-leg vermilion clockwork frog)
  bake(scene, 'enemy-hopper', 120, 120, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (const sy of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(-40, sy * 16 - 9, 30, 18, 7);
      paint(ctx, '#e5a93c', 5);
    }
    ctx.beginPath(); ctx.ellipse(4, 0, 35, 28, 0, 0, Math.PI * 2);
    paint(ctx, '#eb3b28', 5.5);
    eye(ctx, 19, -13, 9, '#ffffff', '#fff08a', '#d91636', true);
    eye(ctx, 19, 13, 9, '#ffffff', '#fff08a', '#d91636', true);
  });

  // 10. SIEGE MORTAR (tracked brass-and-iron lobbing cannon)
  bake(scene, 'enemy-mortar', 128, 128, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (const sy of [-33, 17]) {
      ctx.beginPath(); ctx.roundRect(-40, sy, 80, 16, 5);
      paint(ctx, '#332822', 5);
    }
    poly(ctx, 0, 0, 35, 8, Math.PI / 8);
    paint(ctx, '#d48622', 5.2);
    circle(ctx, 0, 0, 20, '#1c1512', 4.5, '#ffdf78');
    eye(ctx, 0, 0, 11, '#ffffff', '#ff8c66', '#d91636');
  });
}

function bakeBossSuites(scene) {
  // BOSS 1: IRON WARDEN
  bake(scene, 'boss-gear', 310, 310, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    const pts = [];
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      const r = i % 2 === 0 ? 142 : 120;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    trace(ctx, pts);
    paint(ctx, rGrad(ctx, -28, -28, 30, 0, 0, 144, [[0, '#fff0b3'], [0.56, '#d99526'], [1, '#6e400a']]), 7);
    circle(ctx, 0, 0, 106, '#29221d', 5);
    for (let i = 0; i < 8; i += 1) rivet(ctx, Math.cos((i / 8) * Math.PI * 2) * 114, Math.sin((i / 8) * Math.PI * 2) * 114, 4.5);
  });

  bake(scene, 'boss-hull', 204, 204, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 74, 8, Math.PI / 8);
    paint(ctx, rGrad(ctx, -18, -18, 8, 0, 0, 76, [[0, '#4f6278'], [0.55, '#243140'], [1, '#121821']]), 6, '#ffdf78');
    circle(ctx, 0, 0, 44, '#1a120e', 4.5, '#d91636');
    eye(ctx, 0, 0, 33, '#ffffff', '#ff94a8', '#c80832', true);
  });

  // BOSS 2: VOLT SERAPH
  bake(scene, 'boss-seraph', 290, 290, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 6; i += 1) {
      ctx.save(); ctx.rotate((i / 6) * Math.PI * 2);
      trace(ctx, [[24, 0], [132, -28], [116, 0], [132, 28]]);
      paint(ctx, i % 2 === 0 ? '#d9164d' : '#e8a82e', 5.5);
      ctx.restore();
    }
    poly(ctx, 0, 0, 58, 6);
    paint(ctx, '#241a38', 5.5, '#ffdf78');
    eye(ctx, 0, 0, 30, '#ffffff', '#8af5ff', '#d9164d');
  });

  // BOSS 3: KILN HYDRA
  bake(scene, 'boss-hydra', 290, 290, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 3; i += 1) {
      ctx.save(); ctx.rotate((i / 3) * Math.PI * 2 - Math.PI * 0.5);
      trace(ctx, [[126, 0], [56, -38], [28, 0], [56, 38]]);
      paint(ctx, '#e6391e', 6);
      eye(ctx, 78, 0, 13, '#ffffff', '#ffea75', '#c80d22');
      ctx.restore();
    }
    poly(ctx, 0, 0, 60, 9);
    paint(ctx, '#331c16', 5.5, '#f2a42e');
    eye(ctx, 0, 0, 28, '#ffffff', '#ffcb6b', '#d91636');
  });

  // Orbiting Golden Relay Node (bold ink outline so it pops on sunlit deck!)
  bake(scene, 'boss-relay', 100, 100, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 38, 4);
    paint(ctx, rGrad(ctx, -8, -8, 3, 0, 0, 40, [[0, '#ffffff'], [0.45, '#ffdc6b'], [1, '#b86c0e']]), 5.5);
    poly(ctx, 0, 0, 20, 4, Math.PI / 4);
    paint(ctx, '#241a14', 3.5, '#fff4bd');
    circle(ctx, 0, 0, 9.5, '#ffffff');
  });

  bake(scene, 'boss-relay-broken', 76, 76, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    poly(ctx, 0, 0, 25, 4);
    ctx.setLineDash([6, 5]);
    paint(ctx, 'rgba(60, 44, 28, 0.25)', 3.5, 'rgba(72, 48, 24, 0.65)');
  });
}

function bakeHudAndVfxTextures(scene) {
  bake(scene, 'flux-shard', 64, 64, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[0, -25], [18, 0], [0, 25], [-18, 0]]);
    paint(ctx, lGrad(ctx, -14, -24, 14, 24, [[0, '#fffce0'], [0.48, '#ffbf24'], [1, '#c4640c']]), 4.8);
    trace(ctx, [[0, -17], [8, -1], [0, 4], [-8, -1]]);
    paint(ctx, '#ffffff', 0);
  });

  for (const [key, on] of [['life-shield-on', true], ['life-shield-off', false]]) {
    bake(scene, key, 64, 68, (ctx, w, h) => {
      ctx.translate(w * 0.5, h * 0.5);
      trace(ctx, [[0, -28], [24, -14], [19, 15], [0, 28], [-19, 15], [-24, -14]]);
      if (on) {
        paint(ctx, lGrad(ctx, 0, -28, 0, 28, [[0, '#5ef5d8'], [0.55, '#00a88f'], [1, '#065c50']]), 4.5, INK);
        trace(ctx, [[0, -14], [10, -3], [0, 14], [-10, -3]]);
        paint(ctx, '#ffffff', 0);
      } else {
        paint(ctx, 'rgba(72, 52, 32, 0.14)', 3.5, 'rgba(72, 52, 32, 0.42)');
      }
    });
  }

  bake(scene, 'drop-shadow', 100, 66, (ctx, w, h) => {
    ctx.fillStyle = rGrad(ctx, w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48, [
      [0, 'rgba(26, 16, 8, 0.46)'], [0.65, 'rgba(26, 16, 8, 0.18)'], [1, 'rgba(26, 16, 8, 0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });

  bake(scene, 'glow-orb', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = rGrad(ctx, w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.5, [
      [0, 'rgba(255, 245, 200, 0.85)'], [0.42, 'rgba(255, 210, 90, 0.32)'], [1, 'rgba(255, 200, 60, 0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });

  bake(scene, 'spark-diamond', 26, 26, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5);
    trace(ctx, [[0, -11], [6.5, 0], [0, 11], [-6.5, 0]]);
    paint(ctx, '#ffffff', 2.4, INK);
  });
}
