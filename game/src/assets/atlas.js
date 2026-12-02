// Studio Art Director asset baker: pre-renders 2x hi-res enameled mechanical sprites and etched brass arena floor into Phaser textures.

import { ARENA, CANVAS, PALETTE } from '../config.js';

function createCanvasTexture(scene, key, width, height, drawFn) {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  scene.textures.addCanvas(key, canvas);
}

function drawPolygon(ctx, cx, cy, radius, sides, offsetAngle = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = offsetAngle + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRivet(ctx, x, y, r = 2.4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#060a14';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.48, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 244, 210, 0.72)';
  ctx.fill();
}

export function bakeStudioAtlas(scene) {
  bakeArenaFloor(scene);
  bakeStrikerTextures(scene);
  bakePylonTextures(scene);
  bakeDrifterTexture(scene);
  bakeChaserTexture(scene);
  bakeMiniTexture(scene);
  bakeLancerTextures(scene);
  bakeCutterTextures(scene);
  bakeSplitterTexture(scene);
  bakeBossTextures(scene);
  bakeShardTexture(scene);
  bakeShieldTextures(scene);
  bakeGlowTextures(scene);
}

function bakeArenaFloor(scene) {
  createCanvasTexture(scene, 'arena-floor', CANVAS.width, CANVAS.height, (ctx, w, h) => {
    // Deep machined cobalt-enamel radial lighting
    const bg = ctx.createRadialGradient(ARENA.centerX, ARENA.centerY, 40, ARENA.centerX, ARENA.centerY, 760);
    bg.addColorStop(0, '#16284a');
    bg.addColorStop(0.55, '#0d182e');
    bg.addColorStop(1, '#060c18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Outer cabinet bezel bevel behind arena
    ctx.fillStyle = '#091121';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
    ctx.clip();

    ctx.fillStyle = bg;
    ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);

    // Subtle brushed steel floor deck plates (alternating low-contrast tiles)
    const tileW = 101;
    const tileH = 96;
    for (let gx = ARENA.left; gx < ARENA.right; gx += tileW) {
      for (let gy = ARENA.top; gy < ARENA.bottom; gy += tileH) {
        const checker = (Math.floor((gx - ARENA.left) / tileW) + Math.floor((gy - ARENA.top) / tileH)) % 2;
        ctx.fillStyle = checker === 0 ? 'rgba(130, 175, 240, 0.028)' : 'rgba(4, 9, 18, 0.14)';
        ctx.fillRect(gx + 2, gy + 2, tileW - 4, tileH - 4);
        ctx.strokeStyle = 'rgba(130, 175, 240, 0.075)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx + 1.5, gy + 1.5, tileW - 3, tileH - 3);
        // Subtle corner micro-rivets on deck intersections
        ctx.fillStyle = 'rgba(217, 155, 56, 0.13)';
        ctx.fillRect(gx + 5, gy + 5, 2, 2);
      }
    }

    // Center brass clockwork calibration rings
    ctx.strokeStyle = 'rgba(217, 155, 56, 0.16)';
    ctx.lineWidth = 1.6;
    for (const r of [98, 218, 345, 480]) {
      ctx.beginPath();
      ctx.arc(ARENA.centerX, ARENA.centerY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Precision compass degree ticks on the main calibration ring
    ctx.strokeStyle = 'rgba(248, 210, 116, 0.18)';
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      const inner = i % 6 === 0 ? 206 : 213;
      ctx.lineWidth = i % 6 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(ARENA.centerX + Math.cos(a) * inner, ARENA.centerY + Math.sin(a) * inner);
      ctx.lineTo(ARENA.centerX + Math.cos(a) * 224, ARENA.centerY + Math.sin(a) * 224);
      ctx.stroke();
    }

    // Diagonal tension cross-axes through arena center
    ctx.strokeStyle = 'rgba(130, 175, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ARENA.left, ARENA.centerY);
    ctx.lineTo(ARENA.right, ARENA.centerY);
    ctx.moveTo(ARENA.centerX, ARENA.top);
    ctx.lineTo(ARENA.centerX, ARENA.bottom);
    ctx.stroke();

    // Recessed center brass medallion plate
    ctx.beginPath();
    ctx.arc(ARENA.centerX, ARENA.centerY, 34, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 18, 34, 0.6)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(217, 155, 56, 0.25)';
    ctx.stroke();

    // Subtle etched sector telemetry stamps
    ctx.font = '800 12px monospace';
    ctx.fillStyle = 'rgba(248, 210, 116, 0.28)';
    ctx.textAlign = 'left';
    ctx.fillText('DECK-A1 // TENSION BAY', ARENA.left + 16, ARENA.top + 22);
    ctx.fillText('DECK-C1 // GROUND RAIL', ARENA.left + 16, ARENA.bottom - 12);
    ctx.textAlign = 'right';
    ctx.fillText('DECK-B4 // ARC GRID', ARENA.right - 16, ARENA.top + 22);
    ctx.fillText('DECK-D4 // COIL LOCK', ARENA.right - 16, ARENA.bottom - 12);

    // Subtle perimeter inner shadow for physical depth
    const edgeGrad = ctx.createRadialGradient(ARENA.centerX, ARENA.centerY, 340, ARENA.centerX, ARENA.centerY, 720);
    edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(1, 'rgba(3, 6, 14, 0.52)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
    ctx.restore();

    // Machined multi-stepped brass perimeter bezel
    ctx.strokeStyle = '#3d2c12';
    ctx.lineWidth = 8;
    ctx.strokeRect(ARENA.left - 3, ARENA.top - 3, ARENA.width + 6, ARENA.height + 6);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);

    // Corner forged brass gusset plates with rivets
    const corners = [
      [ARENA.left, ARENA.top, 1, 1],
      [ARENA.right, ARENA.top, -1, 1],
      [ARENA.left, ARENA.bottom, 1, -1],
      [ARENA.right, ARENA.bottom, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx - dx * 4, cy - dy * 4);
      ctx.lineTo(cx + dx * 28, cy - dy * 4);
      ctx.lineTo(cx + dx * 20, cy + dy * 6);
      ctx.lineTo(cx + dx * 6, cy + dy * 6);
      ctx.lineTo(cx + dx * 6, cy + dy * 20);
      ctx.lineTo(cx - dx * 4, cy + dy * 28);
      ctx.closePath();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#060a14';
      ctx.stroke();
      drawRivet(ctx, cx + dx * 2, cy + dy * 2, 2.5);
    }
  });
}

function bakeStrikerTextures(scene) {
  for (const [key, accent, coreTint] of [
    ['striker-hull', '#00f0c0', '#d99b38'],
    ['striker-overdrive', '#5efcff', '#fff5c2'],
  ]) {
    createCanvasTexture(scene, key, 112, 112, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);

      // Rear twin engine housing pods
      ctx.fillStyle = '#1e2c48';
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 4;
      for (const sy of [-14, 14]) {
        ctx.beginPath();
        ctx.roundRect(-34, sy - 7, 20, 14, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.fillRect(-35, sy - 4, 4, 8);
        ctx.fillStyle = '#1e2c48';
      }

      // Main swept enameled ivory fuselage & wings with metallic top/bottom shading
      const wingGrad = ctx.createLinearGradient(0, -36, 0, 36);
      wingGrad.addColorStop(0, '#ffffff');
      wingGrad.addColorStop(0.5, '#f2ecdc');
      wingGrad.addColorStop(1, '#c5beac');
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.lineTo(8, -14);
      ctx.lineTo(-10, -38);
      ctx.lineTo(-28, -32);
      ctx.lineTo(-20, -11);
      ctx.lineTo(-32, 0);
      ctx.lineTo(-20, 11);
      ctx.lineTo(-28, 32);
      ctx.lineTo(-10, 38);
      ctx.lineTo(8, 14);
      ctx.closePath();
      ctx.fillStyle = wingGrad;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#050912';
      ctx.stroke();

      // Recessed jade/overdrive energized wing channels
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(-10, -26);
      ctx.lineTo(-19, -21);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-19, 21);
      ctx.lineTo(-10, 26);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#082c30';
      ctx.stroke();

      // Brass nose stabilizer ribs
      ctx.fillStyle = coreTint;
      ctx.beginPath();
      ctx.moveTo(41, 0);
      ctx.lineTo(18, -6);
      ctx.lineTo(14, 0);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();

      // Armored cobalt cockpit canopy with crisp specular highlight
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fillStyle = '#0c2334';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#050912';
      ctx.stroke();

      // Exact arcade core hitbox jewel (unmistakable bright center reference!)
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = PALETTE.brass;
      ctx.stroke();

      drawRivet(ctx, -14, -28, 2.2);
      drawRivet(ctx, -14, 28, 2.2);
      ctx.restore();
    });
  }
}

function bakePylonTextures(scene) {
  createCanvasTexture(scene, 'pylon-claws', 96, 96, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI * 0.5);
      const grad = ctx.createLinearGradient(14, -8, 40, 8);
      grad.addColorStop(0, '#9c6c1e');
      grad.addColorStop(0.5, '#f8d274');
      grad.addColorStop(1, '#c98928');
      ctx.beginPath();
      ctx.moveTo(14, -7);
      ctx.lineTo(36, -11);
      ctx.lineTo(42, 0);
      ctx.lineTo(36, 11);
      ctx.lineTo(14, 7);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#050912';
      ctx.stroke();
      drawRivet(ctx, 26, 0, 2.5);
    }
    ctx.restore();
  });

  createCanvasTexture(scene, 'pylon-base', 84, 84, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const bodyGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, 28);
    bodyGrad.addColorStop(0, '#fff2b6');
    bodyGrad.addColorStop(0.55, '#e2a33d');
    bodyGrad.addColorStop(1, '#784e12');
    drawPolygon(ctx, 0, 0, 27, 8, Math.PI / 8);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Recessed copper induction coil ring
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#192238';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f8d274';
    ctx.stroke();

    // White-hot discharge core
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });
}

function bakeDrifterTexture(scene) {
  createCanvasTexture(scene, 'enemy-drifter', 92, 92, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);

    // Side copper stabilizer fins
    ctx.fillStyle = '#8c3114';
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.roundRect(24, -5, 13, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Layered beveled copper-orange hexagonal shell
    const shell = ctx.createRadialGradient(-8, -8, 4, 0, 0, 34);
    shell.addColorStop(0, '#ffbd6b');
    shell.addColorStop(0.5, '#ff6e24');
    shell.addColorStop(1, '#9e2b0d');
    drawPolygon(ctx, 0, 0, 33, 6, 0);
    ctx.fillStyle = shell;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Inner dark armored collar
    drawPolygon(ctx, 0, 0, 21, 6, Math.PI / 6);
    ctx.fillStyle = '#2d1112';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#ffb85c';
    ctx.stroke();

    // Glowing molten furnace eye
    const eye = ctx.createRadialGradient(-2, -2, 1, 0, 0, 12);
    eye.addColorStop(0, '#ffffff');
    eye.addColorStop(0.45, '#ffe680');
    eye.addColorStop(1, '#ff5900');
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = eye;
    ctx.fill();

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      drawRivet(ctx, Math.cos(a) * 26, Math.sin(a) * 26, 2.2);
    }
    ctx.restore();
  });
}

function bakeChaserTexture(scene) {
  createCanvasTexture(scene, 'enemy-chaser', 96, 96, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);

    const hullGrad = ctx.createLinearGradient(-28, -32, 34, 32);
    hullGrad.addColorStop(0, '#ff7392');
    hullGrad.addColorStop(0.45, '#ff1f4c');
    hullGrad.addColorStop(1, '#850a26');

    // Aggressive crimson twin-fang interceptor silhouette
    ctx.beginPath();
    ctx.moveTo(42, 0);
    ctx.lineTo(4, -14);
    ctx.lineTo(-18, -34);
    ctx.lineTo(-34, -22);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-14, 7);
    ctx.lineTo(-34, 22);
    ctx.lineTo(-18, 34);
    ctx.lineTo(4, 14);
    ctx.closePath();
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Dark gunmetal spine plate
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fillStyle = '#24101c';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#ff9bb0';
    ctx.stroke();

    // Luminous targeting visor slit
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(8, -5);
    ctx.lineTo(12, 0);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fillStyle = '#fff0f5';
    ctx.fill();
    ctx.restore();
  });
}

function bakeMiniTexture(scene) {
  createCanvasTexture(scene, 'enemy-mini', 64, 64, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(-14, -18);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-14, 18);
    ctx.closePath();
    ctx.fillStyle = '#f25cff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3, 0, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });
}

function bakeLancerTextures(scene) {
  createCanvasTexture(scene, 'enemy-lancer-body', 96, 96, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    // Rear armored crystal mounting core
    drawPolygon(ctx, -10, 0, 22, 6, 0);
    ctx.fillStyle = '#251a33';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Blazing ruby lens jewel
    const lens = ctx.createRadialGradient(-2, -2, 2, 0, 0, 15);
    lens.addColorStop(0, '#ffffff');
    lens.addColorStop(0.45, '#ff8cb0');
    lens.addColorStop(1, '#d9094b');
    ctx.beginPath();
    ctx.arc(2, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = lens;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#050912';
    ctx.stroke();
    ctx.restore();
  });

  createCanvasTexture(scene, 'enemy-lancer-prong', 108, 64, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.45, h * 0.5);
    const prongGrad = ctx.createLinearGradient(-20, -24, 46, 0);
    prongGrad.addColorStop(0, '#851039');
    prongGrad.addColorStop(0.55, '#ff266e');
    prongGrad.addColorStop(1, '#ffa8c5');
    ctx.beginPath();
    ctx.moveTo(46, 4);
    ctx.lineTo(-4, -24);
    ctx.lineTo(-28, -14);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fillStyle = prongGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Metallic bevel highlight ridge
    ctx.beginPath();
    ctx.moveTo(36, 0);
    ctx.lineTo(-4, -17);
    ctx.lineTo(-14, -12);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 240, 246, 0.78)';
    ctx.stroke();
    ctx.restore();
  });
}

function bakeCutterTextures(scene) {
  createCanvasTexture(scene, 'enemy-cutter-blade', 112, 112, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const teeth = 10;
    const bladeGrad = ctx.createRadialGradient(-10, -10, 6, 0, 0, 48);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.6, '#c7d3e6');
    bladeGrad.addColorStop(1, '#5d6b85');

    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const isTip = i % 2 === 0;
      const rad = isTip ? 48 : 30;
      const skew = isTip ? 0.14 : 0;
      const x = Math.cos(a + skew) * rad;
      const y = Math.sin(a + skew) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Recessed cooling vents in steel disc
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 24, Math.sin(a) * 24, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#182236';
      ctx.fill();
    }
    ctx.restore();
  });

  createCanvasTexture(scene, 'enemy-cutter-hub', 64, 64, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const hubGrad = ctx.createRadialGradient(-5, -5, 3, 0, 0, 22);
    hubGrad.addColorStop(0, '#ff8097');
    hubGrad.addColorStop(0.55, '#ff1f42');
    hubGrad.addColorStop(1, '#7a0a1e');
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Brass hazard cross & center pin
    ctx.strokeStyle = '#f8d274';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(11, 0);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5c2';
    ctx.fill();
    ctx.restore();
  });
}

function bakeSplitterTexture(scene) {
  createCanvasTexture(scene, 'enemy-splitter', 108, 108, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const podGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 44);
    podGrad.addColorStop(0, '#f79cff');
    podGrad.addColorStop(0.55, '#b825e8');
    podGrad.addColorStop(1, '#4c0d6e');
    drawPolygon(ctx, 0, 0, 44, 8, Math.PI / 8);
    ctx.fillStyle = podGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Brass containment clamp belt
    ctx.fillStyle = PALETTE.brass;
    ctx.strokeStyle = '#050912';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-8, -44, 16, 88, 4);
    ctx.fill();
    ctx.stroke();

    // Twin armored containment viewports showing internal nuclei
    for (const sx of [-19, 19]) {
      ctx.beginPath();
      ctx.arc(sx, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#1b0929';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#f8d274';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff0ff';
      ctx.fill();
    }
    ctx.restore();
  });
}

function bakeBossTextures(scene) {
  // Rotating outer 16-tooth machined brass clockwork gear ring
  createCanvasTexture(scene, 'boss-gear', 280, 280, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const teeth = 16;
    const gearGrad = ctx.createRadialGradient(-24, -24, 30, 0, 0, 130);
    gearGrad.addColorStop(0, '#ffe399');
    gearGrad.addColorStop(0.6, '#c98a2b');
    gearGrad.addColorStop(1, '#613c0c');

    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 128 : 110;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = gearGrad;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Inner cobalt armor drum
    ctx.beginPath();
    ctx.arc(0, 0, 98, 0, Math.PI * 2);
    ctx.fillStyle = '#1b2944';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      drawRivet(ctx, Math.cos(a) * 105, Math.sin(a) * 105, 3.6);
    }
    ctx.restore();
  });

  // Central Iron Warden riveted armored reactor core
  createCanvasTexture(scene, 'boss-hull', 180, 180, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const hullGrad = ctx.createRadialGradient(-16, -16, 8, 0, 0, 68);
    hullGrad.addColorStop(0, '#3e5582');
    hullGrad.addColorStop(0.55, '#1d2b48');
    hullGrad.addColorStop(1, '#0d1528');
    drawPolygon(ctx, 0, 0, 64, 8, Math.PI / 8);
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#f8d274';
    ctx.stroke();

    // Inner armored iris collar
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0f1f';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ff244c';
    ctx.stroke();

    // Blazing crimson reactor iris
    const eye = ctx.createRadialGradient(-6, -6, 4, 0, 0, 30);
    eye.addColorStop(0, '#ffffff');
    eye.addColorStop(0.35, '#ff94aa');
    eye.addColorStop(0.75, '#ff1f4a');
    eye.addColorStop(1, '#730820');
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fillStyle = eye;
    ctx.fill();
    ctx.restore();
  });

  // Orbiting golden Relay Node (live & broken states)
  createCanvasTexture(scene, 'boss-relay', 84, 84, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const grad = ctx.createRadialGradient(-6, -6, 3, 0, 0, 34);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#ffe07d');
    grad.addColorStop(1, '#c97b18');
    drawPolygon(ctx, 0, 0, 32, 4, 0);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    drawPolygon(ctx, 0, 0, 17, 4, Math.PI / 4);
    ctx.fillStyle = '#15223b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff5c2';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });

  createCanvasTexture(scene, 'boss-relay-broken', 64, 64, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    drawPolygon(ctx, 0, 0, 22, 4, 0);
    ctx.fillStyle = 'rgba(20, 32, 56, 0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(130, 175, 240, 0.52)';
    ctx.stroke();
    ctx.restore();
  });
}

function bakeShardTexture(scene) {
  createCanvasTexture(scene, 'flux-shard', 52, 52, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    const grad = ctx.createLinearGradient(-12, -20, 12, 20);
    grad.addColorStop(0, '#fffce0');
    grad.addColorStop(0.45, '#ffd447');
    grad.addColorStop(1, '#d97a16');
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(15, 0);
    ctx.lineTo(0, 21);
    ctx.lineTo(-15, 0);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#050912';
    ctx.stroke();

    // Faceted crystal specular plane
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(7, -1);
    ctx.lineTo(0, 2);
    ctx.lineTo(-7, -1);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });
}

function bakeShieldTextures(scene) {
  for (const [key, active] of [
    ['life-shield-on', true],
    ['life-shield-off', false],
  ]) {
    createCanvasTexture(scene, key, 64, 68, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(24, -14);
      ctx.lineTo(19, 15);
      ctx.lineTo(0, 28);
      ctx.lineTo(-19, 15);
      ctx.lineTo(-24, -14);
      ctx.closePath();

      if (active) {
        const grad = ctx.createLinearGradient(0, -28, 0, 28);
        grad.addColorStop(0, '#72ffe4');
        grad.addColorStop(0.55, '#00e0b2');
        grad.addColorStop(1, '#087d6b');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#faf6ea';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(11, -4);
        ctx.lineTo(0, 14);
        ctx.lineTo(-11, -4);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(203, 213, 230, 0.28)';
        ctx.stroke();
      }
      ctx.restore();
    });
  }
}

function bakeGlowTextures(scene) {
  createCanvasTexture(scene, 'glow-orb', 128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.36)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  createCanvasTexture(scene, 'spark-diamond', 24, 24, (ctx, w, h) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });
}
