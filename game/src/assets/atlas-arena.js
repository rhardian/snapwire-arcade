// Sunlit Clockwork Drafting Workshop arena baker: warm sandstone-linen deck, brass gears, compass dial, mahogany rails.

import { ARENA, CANVAS, PALETTE } from '../config.js';

const arc = (ctx, x, y, r, fill, lw, stroke) => {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
};

function drawBolt(ctx, x, y, r = 3.2) {
  arc(ctx, x, y, r, PALETTE.ink);
  arc(ctx, x, y, r * 0.68, '#e8b44c');
  arc(ctx, x - r * 0.22, y - r * 0.22, r * 0.28, '#fff5cc');
}

function drawGear(ctx, cx, cy, rOut, rIn, teeth, fill, stroke = PALETTE.ink) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? rOut : rIn;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = stroke; ctx.stroke();
}

function drawCornerTurbine(ctx, cx, cy) {
  ctx.save(); ctx.translate(cx, cy);
  arc(ctx, 0, 0, 38, '#3b2b1e', 3, PALETTE.ink);
  drawGear(ctx, 0, 0, 31, 24, 12, '#d89b34');
  arc(ctx, 0, 0, 17, '#241a13', 2.4, '#ffdf85');
  const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 11);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#3ef5d4'); g.addColorStop(1, '#007a68');
  arc(ctx, 0, 0, 10, g, 2, PALETTE.ink);
  ctx.restore();
}

export function bakeArenaFloorTexture(scene) {
  if (scene.textures.exists('arena-floor')) return;
  const c = document.createElement('canvas'); c.width = CANVAS.width; c.height = CANVAS.height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#231812'; ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  ctx.save(); ctx.beginPath(); ctx.rect(ARENA.left, ARENA.top, ARENA.width, ARENA.height); ctx.clip();

  const sun = ctx.createRadialGradient(ARENA.centerX - 80, ARENA.centerY - 60, 40, ARENA.centerX, ARENA.centerY, 760);
  sun.addColorStop(0, '#f4ebd4'); sun.addColorStop(0.58, '#e6d7b7'); sun.addColorStop(1, '#ceb992');
  ctx.fillStyle = sun; ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);

  for (let gx = ARENA.left; gx < ARENA.right; gx += 102) {
    for (let gy = ARENA.top; gy < ARENA.bottom; gy += 95) {
      const even = (Math.floor((gx - ARENA.left) / 102) + Math.floor((gy - ARENA.top) / 95)) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(255,251,240,0.24)' : 'rgba(130,96,56,0.065)';
      ctx.fillRect(gx + 2, gy + 2, 98, 91);
      ctx.strokeStyle = 'rgba(72,48,24,0.11)'; ctx.lineWidth = 1.2; ctx.strokeRect(gx + 1, gy + 1, 100, 93);
      arc(ctx, gx + 7, gy + 7, 1.8, 'rgba(122,78,22,0.28)');
    }
  }

  ctx.fillStyle = 'rgba(255,250,232,0.18)';
  for (const [x0, w0] of [[ARENA.left + 80, 150], [ARENA.left + 380, 110], [ARENA.left + 720, 175]]) {
    ctx.beginPath(); ctx.moveTo(x0, ARENA.top); ctx.lineTo(x0 + w0, ARENA.top);
    ctx.lineTo(x0 + w0 - 210, ARENA.bottom); ctx.lineTo(x0 - 210, ARENA.bottom); ctx.closePath(); ctx.fill();
  }

  const coils = [[ARENA.left + 52, ARENA.top + 52], [ARENA.right - 52, ARENA.top + 52], [ARENA.left + 52, ARENA.bottom - 52], [ARENA.right - 52, ARENA.bottom - 52]];
  for (const [cx, cy] of coils) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ARENA.centerX, ARENA.centerY);
    for (const [lw, col] of [[14, 'rgba(64,42,22,0.16)'], [4, 'rgba(196,110,36,0.34)'], [1.2, 'rgba(255,236,175,0.45)']]) {
      ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(72,48,24,0.16)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(ARENA.left, ARENA.centerY); ctx.lineTo(ARENA.right, ARENA.centerY);
  ctx.moveTo(ARENA.centerX, ARENA.top); ctx.lineTo(ARENA.centerX, ARENA.bottom); ctx.stroke();

  arc(ctx, ARENA.centerX, ARENA.centerY, 206, 'rgba(186,154,102,0.18)', 3, 'rgba(116,76,26,0.42)');
  for (const [rad, lw, col] of [[92, 1.8, 'rgba(116,76,26,0.28)'], [194, 1.5, 'rgba(116,76,26,0.34)'], [330, 1.4, 'rgba(116,76,26,0.18)'], [470, 1.2, 'rgba(116,76,26,0.13)']]) {
    arc(ctx, ARENA.centerX, ARENA.centerY, rad, null, lw, col);
  }

  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2; const maj = i % 5 === 0; const r0 = maj ? 186 : 194;
    ctx.beginPath();
    ctx.moveTo(ARENA.centerX + Math.cos(a) * r0, ARENA.centerY + Math.sin(a) * r0);
    ctx.lineTo(ARENA.centerX + Math.cos(a) * 206, ARENA.centerY + Math.sin(a) * 206);
    ctx.lineWidth = maj ? 2.6 : 1.2; ctx.strokeStyle = maj ? 'rgba(92,58,20,0.48)' : 'rgba(92,58,20,0.22)'; ctx.stroke();
  }

  drawGear(ctx, ARENA.centerX, ARENA.centerY, 44, 38, 16, 'rgba(206,152,62,0.24)', 'rgba(92,58,20,0.36)');
  arc(ctx, ARENA.centerX, ARENA.centerY, 22, 'rgba(244,235,212,0.72)', 2, 'rgba(92,58,20,0.42)');

  ctx.fillStyle = 'rgba(168,74,24,0.24)';
  for (let sx = ARENA.left + 104; sx < ARENA.right - 104; sx += 28) {
    ctx.fillRect(sx, ARENA.top + 4, 14, 5); ctx.fillRect(sx, ARENA.bottom - 9, 14, 5);
  }
  for (const [cx, cy] of coils) drawCornerTurbine(ctx, cx, cy);

  const sTop = ctx.createLinearGradient(0, ARENA.top, 0, ARENA.top + 22);
  sTop.addColorStop(0, 'rgba(34,20,10,0.34)'); sTop.addColorStop(1, 'rgba(34,20,10,0)');
  ctx.fillStyle = sTop; ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, 22);
  const sBot = ctx.createLinearGradient(0, ARENA.bottom - 20, 0, ARENA.bottom);
  sBot.addColorStop(0, 'rgba(34,20,10,0)'); sBot.addColorStop(1, 'rgba(34,20,10,0.28)');
  ctx.fillStyle = sBot; ctx.fillRect(ARENA.left, ARENA.bottom - 20, ARENA.width, 20);
  ctx.restore();

  for (const [lw, col, pad] of [[10, PALETTE.ink, 3], [4, '#d4922a', 1], [1.2, '#fff0b8', -1]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.strokeRect(ARENA.left - pad, ARENA.top - pad, ARENA.width + pad * 2, ARENA.height + pad * 2);
  }

  for (const [cx, cy, dx, dy] of [[ARENA.left, ARENA.top, 1, 1], [ARENA.right, ARENA.top, -1, 1], [ARENA.left, ARENA.bottom, 1, -1], [ARENA.right, ARENA.bottom, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx - dx * 6, cy - dy * 6); ctx.lineTo(cx + dx * 38, cy - dy * 6);
    ctx.lineTo(cx + dx * 26, cy + dy * 8); ctx.lineTo(cx + dx * 8, cy + dy * 8);
    ctx.lineTo(cx + dx * 8, cy + dy * 26); ctx.lineTo(cx - dx * 6, cy + dy * 38); ctx.closePath();
    ctx.fillStyle = '#e5a93c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PALETTE.ink; ctx.stroke();
    drawBolt(ctx, cx + dx * 3, cy + dy * 3, 3.4);
  }

  scene.textures.addCanvas('arena-floor', c);
}
