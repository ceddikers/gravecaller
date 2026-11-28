'use strict';
// Arena floors, walls, torches and portals.

// Pre-render the room floor and back wall once per room. W and Hg are ground units; the floor is
// drawn at its projected height (Hg x TILT), one canvas pixel per world unit across.
function buildArena(W, Hg, boss) {
  const H = Math.round(Hg * TILT);
  const padX = 120, wallH = 170, padB = 90;
  const c = document.createElement('canvas');
  c.width = W + padX * 2; c.height = H + wallH + padB;
  const g = c.getContext('2d');
  g.fillStyle = '#030306'; g.fillRect(0, 0, c.width, c.height);
  g.translate(padX, wallH);

  // floor
  const fl = g.createLinearGradient(0, 0, 0, H);
  fl.addColorStop(0, '#34313f'); fl.addColorStop(1, '#22202c');
  g.fillStyle = fl; g.fillRect(0, 0, W, H);
  const tw = 84, th = Math.round(84 * TILT);
  for (let y = 0; y < H; y += th) {
    const off = (Math.floor(y / th) % 2) * tw / 2;
    for (let x = -tw; x < W; x += tw) {
      const v = Math.random();
      g.fillStyle = v < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.10)';
      g.fillRect(Math.max(0, x + off), y, Math.min(tw, W - (x + off)), th);
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5;
      g.strokeRect(x + off + 0.5, y + 0.5, tw, th);
    }
  }
  // cracks
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    let x = rand(W), y = rand(H);
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += rand(-40, 40); y += rand(-22, 22); g.lineTo(x, y); }
    g.stroke();
  }
  // rune circle in the middle
  g.save();
  g.translate(W / 2, H / 2);
  g.strokeStyle = boss ? 'rgba(255,90,40,0.28)' : 'rgba(90,140,255,0.20)';
  for (const [r, lw] of [[250, 3], [232, 1], [150, 2]]) {
    g.lineWidth = lw; g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, 0, TAU); g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    g.beginPath();
    g.moveTo(Math.cos(a) * 150, Math.sin(a) * 93); g.lineTo(Math.cos(a) * 232, Math.sin(a) * 144);
    g.stroke();
  }
  g.restore();
  // dark edges
  for (const [x0, x1] of [[0, 90], [W, W - 90]]) {
    const eg = g.createLinearGradient(x0, 0, x1, 0);
    eg.addColorStop(0, 'rgba(0,0,0,0.75)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eg; g.fillRect(Math.min(x0, x1), 0, 90, H);
  }
  const bg = g.createLinearGradient(0, H - 80, 0, H);
  bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(0,0,0,0.8)');
  g.fillStyle = bg; g.fillRect(0, H - 80, W, 80);

  // back wall with pillars
  const wg = g.createLinearGradient(0, -wallH, 0, 0);
  wg.addColorStop(0, '#0b0a12'); wg.addColorStop(1, '#2a2636');
  g.fillStyle = wg; g.fillRect(-padX, -wallH, W + padX * 2, wallH);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = -wallH + 20; y < 0; y += 30) g.fillRect(-padX, y, W + padX * 2, 2);
  const torches = [];
  for (let x = 100; x < W; x += 200) {
    g.fillStyle = '#0c0b12'; g.fillRect(x - 20, -wallH, 40, wallH);
    g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x - 20, -wallH, 4, wallH);
    g.fillStyle = '#15131c'; g.fillRect(x - 27, -14, 54, 14);
    g.fillStyle = '#2a2530'; g.fillRect(x - 5, -80, 10, 16);
    torches.push({ x, y: -86 });
  }
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-padX, -6, W + padX * 2, 6);
  return { c, ox: padX, oy: wallH, torches };
}

function drawArena(ctx, room, boss) {
  const a = room.arena;
  ctx.drawImage(a.c, -a.ox, -a.oy);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const col = boss ? '#ff6a2a' : '#4a7dff';
  for (const t of a.torches) {
    const f = 0.75 + Math.sin(G.time * 9 + t.x) * 0.12 + Math.sin(G.time * 23 + t.x * 2) * 0.08;
    glow(ctx, t.x, t.y, 130 * f, col, 0.3);
    glow(ctx, t.x, t.y, 22 * f, col, 0.9);
    glow(ctx, t.x, t.y + 150, 220, col, 0.10);
  }
  ctx.restore();
}

// Swirling gate. Used in rooms and on the hub screen.
function drawPortal(ctx, x, y, r, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 0, 0, r * 2.2, color, 0.35);
  for (let i = 0; i < 5; i++) {
    const k = 1 - i / 5;
    ctx.strokeStyle = color; ctx.globalAlpha = 0.35 + i * 0.12;
    ctx.lineWidth = 3 + k * 5;
    ctx.beginPath();
    const a = t * (1.2 + i * 0.5) * (i % 2 ? 1 : -1);
    ctx.ellipse(0, 0, r * k * 0.62, r * k, 0, a, a + 4.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  glow(ctx, 0, 0, r * 0.5, '#ffffff', 0.5);
  ctx.restore();
}
