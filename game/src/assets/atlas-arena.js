// Voltaic Foundry switchboard arena baker: riveted steel floor, copper conduits, corner Tesla pylons, brass rails.

import { ARENA, CANVAS, PALETTE } from '../config.js';

function drawBolt(ctx, x, y, r = 2.6) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#050912'; ctx.fill();
  ctx.beginPath(); ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.45, 0, Math.PI * 2); ctx.fillStyle = '#f8dea0'; ctx.fill();
}

function drawCornerTeslaCoil(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
    else ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
  }
  ctx.closePath();
  ctx.fillStyle = '#0b1324'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(224,162,62,0.55)'; ctx.stroke();

  for (const [rad, col] of [[22, '#9a5b22'], [15, '#e0a23e'], [8, '#ffe082']]) {
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fillStyle = '#9cfcff'; ctx.fill();
  ctx.restore();
}

export function bakeArenaFloorTexture(scene) {
  if (scene.textures.exists('arena-floor')) return;
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#08101f';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
  ctx.clip();

  const spot = ctx.createRadialGradient(ARENA.centerX, ARENA.centerY, 45, ARENA.centerX, ARENA.centerY, 740);
  spot.addColorStop(0, '#1b3054'); spot.addColorStop(0.55, '#111f3a'); spot.addColorStop(1, '#091122');
  ctx.fillStyle = spot;
  ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);

  const tileW = 102;
  const tileH = 90;
  for (let gx = ARENA.left; gx < ARENA.right; gx += tileW) {
    for (let gy = ARENA.top; gy < ARENA.bottom; gy += tileH) {
      const even = (Math.floor((gx - ARENA.left) / tileW) + Math.floor((gy - ARENA.top) / tileH)) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(165,200,255,0.036)' : 'rgba(5,10,20,0.16)';
      ctx.fillRect(gx + 2, gy + 2, tileW - 4, tileH - 4);
      ctx.strokeStyle = 'rgba(138,178,236,0.09)'; ctx.lineWidth = 1;
      ctx.strokeRect(gx + 1.5, gy + 1.5, tileW - 3, tileH - 3);
      ctx.fillStyle = 'rgba(224,162,62,0.18)';
      ctx.fillRect(gx + 6, gy + 6, 2.5, 2.5);
    }
  }

  const coils = [
    [ARENA.left + 44, ARENA.top + 44], [ARENA.right - 44, ARENA.top + 44],
    [ARENA.left + 44, ARENA.bottom - 44], [ARENA.right - 44, ARENA.bottom - 44],
  ];
  for (const [cx, cy] of coils) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ARENA.centerX, ARENA.centerY);
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(7,13,26,0.55)'; ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(217,107,56,0.28)'; ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(224,162,62,0.15)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ARENA.left, ARENA.centerY); ctx.lineTo(ARENA.right, ARENA.centerY);
  ctx.moveTo(ARENA.centerX, ARENA.top); ctx.lineTo(ARENA.centerX, ARENA.bottom);
  ctx.stroke();

  ctx.beginPath(); ctx.arc(ARENA.centerX, ARENA.centerY, 198, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,19,36,0.34)'; ctx.fill();
  ctx.strokeStyle = 'rgba(224,162,62,0.28)'; ctx.lineWidth = 2.4; ctx.stroke();

  for (const rad of [86, 198, 326, 465]) {
    ctx.beginPath(); ctx.arc(ARENA.centerX, ARENA.centerY, rad, 0, Math.PI * 2);
    ctx.lineWidth = rad === 198 ? 2.2 : 1.3;
    ctx.strokeStyle = rad === 198 ? 'rgba(255,224,130,0.25)' : 'rgba(224,162,62,0.16)';
    ctx.stroke();
  }

  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const maj = i % 5 === 0;
    const r0 = maj ? 184 : 191;
    ctx.beginPath();
    ctx.moveTo(ARENA.centerX + Math.cos(a) * r0, ARENA.centerY + Math.sin(a) * r0);
    ctx.lineTo(ARENA.centerX + Math.cos(a) * 204, ARENA.centerY + Math.sin(a) * 204);
    ctx.lineWidth = maj ? 2.2 : 1;
    ctx.strokeStyle = maj ? 'rgba(255,224,130,0.32)' : 'rgba(224,162,62,0.16)';
    ctx.stroke();
  }

  ctx.beginPath(); ctx.arc(ARENA.centerX, ARENA.centerY, 40, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(9,16,30,0.72)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(224,162,62,0.38)'; ctx.stroke();

  ctx.fillStyle = 'rgba(224,162,62,0.14)';
  for (let sx = ARENA.left + 96; sx < ARENA.right - 96; sx += 26) {
    ctx.fillRect(sx, ARENA.top + 3, 12, 4);
    ctx.fillRect(sx, ARENA.bottom - 7, 12, 4);
  }
  for (const [cx, cy] of coils) drawCornerTeslaCoil(ctx, cx, cy);

  const vig = ctx.createRadialGradient(ARENA.centerX, ARENA.centerY, 340, ARENA.centerX, ARENA.centerY, 710);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(3,6,14,0.56)');
  ctx.fillStyle = vig;
  ctx.fillRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);
  ctx.restore();

  ctx.strokeStyle = '#3b2810'; ctx.lineWidth = 9;
  ctx.strokeRect(ARENA.left - 3, ARENA.top - 3, ARENA.width + 6, ARENA.height + 6);
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2.8;
  ctx.strokeRect(ARENA.left, ARENA.top, ARENA.width, ARENA.height);

  for (const [cx, cy, dx, dy] of [[ARENA.left, ARENA.top, 1, 1], [ARENA.right, ARENA.top, -1, 1], [ARENA.left, ARENA.bottom, 1, -1], [ARENA.right, ARENA.bottom, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx - dx * 5, cy - dy * 5); ctx.lineTo(cx + dx * 32, cy - dy * 5);
    ctx.lineTo(cx + dx * 22, cy + dy * 7); ctx.lineTo(cx + dx * 7, cy + dy * 7);
    ctx.lineTo(cx + dx * 7, cy + dy * 22); ctx.lineTo(cx - dx * 5, cy + dy * 32);
    ctx.closePath();
    ctx.fillStyle = PALETTE.brassBright; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = '#050912'; ctx.stroke();
    drawBolt(ctx, cx + dx * 2, cy + dy * 2, 2.8);
  }

  scene.textures.addCanvas('arena-floor', canvas);
}
