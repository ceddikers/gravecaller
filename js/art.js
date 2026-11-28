'use strict';
// Everything is drawn in code: dark silhouettes with glowing eyes, blades and auras.

// Player. `p` needs x, y, z, fx (facing, 1 or -1), walk (phase), wAng (blade angle), wLen.
function drawPlayer(ctx, p, alpha = 1, ghost = false) {
  const col = ghost ? '#2b46ff' : '#0a0a13';
  ctx.save();
  ctx.translate(p.x, p.y - (p.z || 0));
  ctx.globalAlpha = alpha;
  if (ghost) ctx.globalCompositeOperation = 'lighter';

  ctx.save();
  ctx.scale(p.fx, 1);
  const sw = Math.sin(p.walk) * 7;
  // legs
  ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -22); ctx.lineTo(-4 + sw, 0);
  ctx.moveTo(4, -22); ctx.lineTo(4 - sw, 0);
  ctx.stroke();
  // coat, trailing behind
  const wave = Math.sin(p.walk * 0.7 + 1) * 3;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-8, -47); ctx.lineTo(8, -47);
  ctx.lineTo(10, -22);
  ctx.lineTo(4, -14);
  ctx.lineTo(-10, -12 + wave * 0.5);
  ctx.lineTo(-22 - Math.abs(sw) * 0.6, -10 + wave);
  ctx.lineTo(-13, -30);
  ctx.closePath();
  ctx.fill();
  // collar and head
  ctx.beginPath(); ctx.arc(1, -54, 8, 0, TAU); ctx.fill();
  ctx.beginPath(); // swept hair
  ctx.moveTo(-6, -58); ctx.lineTo(-13, -62); ctx.lineTo(-5, -63); ctx.lineTo(-9, -68); ctx.lineTo(2, -64); ctx.lineTo(8, -60);
  ctx.closePath(); ctx.fill();
  if (!ghost) {
    // rim light on the shoulders and coat edge
    ctx.strokeStyle = 'rgba(110,150,255,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, -47); ctx.lineTo(8, -47); ctx.lineTo(10, -22);
    ctx.moveTo(-13, -30); ctx.lineTo(-22 - Math.abs(sw) * 0.6, -10 + wave);
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 5, -55, 7, '#6fd0ff', 0.9);
    ctx.fillStyle = '#e8f8ff';
    ctx.fillRect(4, -56, 3, 1.6);
  }
  ctx.restore();

  // blade, drawn in world orientation so it follows the aim
  const hx = Math.cos(p.wAng) * 8, hy = -34 + Math.sin(p.wAng) * 5;
  const len = p.wLen || 46;
  const tx = hx + Math.cos(p.wAng) * len, ty = hy + Math.sin(p.wAng) * len * 0.8;
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = ghost ? 'rgba(60,90,255,0.5)' : 'rgba(70,120,255,0.55)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  if (!ghost) {
    ctx.strokeStyle = '#dbe8ff'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  }
  ctx.restore();
}

// Wolf silhouette in side profile. Used for fanglings, ridgebacks, Ashfang and their shadows.
// o: x, y, z, fx, s (scale), phase, jaw (0..1), crouch (0..1), down, spikes, fang,
//    style ('foe' | 'boss' | 'shadow'), enraged, flash, alpha
function drawWolf(ctx, o) {
  const shadow = o.style === 'shadow';
  const body = o.flash > 0 ? '#ffffff' : shadow ? '#06061a' : '#0d0a0d';
  const rim = shadow ? 'rgba(150,130,255,0.95)'
    : o.style === 'boss' ? (o.enraged ? 'rgba(255,110,40,0.95)' : 'rgba(255,150,80,0.6)')
    : 'rgba(255,90,80,0.5)';
  const eye = shadow ? '#9db4ff' : o.enraged ? '#ffb040' : '#ff5038';

  ctx.save();
  ctx.translate(o.x, o.y - (o.z || 0));
  ctx.scale(o.fx * o.s, o.s);
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;

  const cr = o.crouch || 0;
  const by = o.down ? -11 : -22 + cr * 7;       // body height
  const hy = o.down ? by + 1 : by - 11 + cr * 5; // head height
  const ph = o.phase || 0;

  // legs
  ctx.strokeStyle = body; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const legX = [-20, -13, 10, 17];
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const sw = o.down ? (i < 2 ? -12 : 12) : Math.sin(ph + i * 1.7) * 8;
    ctx.moveTo(legX[i], by + 4);
    ctx.lineTo(legX[i] + sw * 0.3 - 2, by / 2 + 3);
    ctx.lineTo(legX[i] + sw, 0);
  }
  ctx.stroke();
  // tail
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-24, by - 2);
  ctx.quadraticCurveTo(-40, by - 14 + Math.sin(ph * 0.5) * 4, -48, by + (o.down ? 8 : 2));
  ctx.stroke();

  // torso and chest
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-8, by, 21, 10, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, by - 3, 14, 13, 0, 0, TAU); ctx.fill();

  // back spikes
  if (o.spikes) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const sx = -24 + i * 7.5;
      ctx.moveTo(sx - 3, by - 7);
      ctx.lineTo(sx - 1, by - 19 - (i % 2) * 5 - (i > 3 ? 4 : 0));
      ctx.lineTo(sx + 5, by - 8);
    }
    ctx.fill();
  }

  // head: neck, ear, snout
  const jaw = o.jaw || 0;
  ctx.beginPath();
  ctx.moveTo(10, by - 12);
  ctx.lineTo(21, hy - 9);
  ctx.lineTo(19, hy - 21);   // ear tip
  ctx.lineTo(27, hy - 11);
  ctx.lineTo(43, hy - 4 - jaw * 3);  // snout top
  ctx.lineTo(44, hy + 0 - jaw * 3);  // nose
  ctx.lineTo(28, hy + 3);
  ctx.lineTo(16, by + 4);
  ctx.closePath();
  ctx.fill();
  // lower jaw
  ctx.beginPath();
  ctx.moveTo(24, hy + 2);
  ctx.lineTo(41, hy + 3 + jaw * 9);
  ctx.lineTo(26, hy + 8 + jaw * 4);
  ctx.closePath();
  ctx.fill();
  // fang
  if (o.fang) {
    ctx.fillStyle = o.flash > 0 ? '#ffffff' : '#e9e6f2';
    ctx.beginPath();
    ctx.moveTo(35, hy - 0.5 - jaw * 2); ctx.lineTo(37, hy + 9 - jaw * 2); ctx.lineTo(40, hy - 1 - jaw * 3);
    ctx.closePath(); ctx.fill();
  }

  // rim light along the back and skull
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(-8, by, 21, 10, 0, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, by - 3, 14, 13, 0, Math.PI * 1.2, Math.PI * 1.75); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(19, hy - 21); ctx.lineTo(27, hy - 11); ctx.lineTo(43, hy - 4 - jaw * 3); ctx.stroke();

  // eye
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 30, hy - 5, 7, eye, 1);
  ctx.fillStyle = '#fff4e0';
  ctx.fillRect(29, hy - 6, 3.5, 1.5);
  // glowing cracks when enraged
  if (o.enraged) {
    ctx.strokeStyle = 'rgba(255,120,40,0.8)'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-18, by - 4); ctx.lineTo(-10, by + 2); ctx.lineTo(-4, by - 3); ctx.lineTo(4, by + 3);
    ctx.moveTo(8, by - 10); ctx.lineTo(13, by - 2); ctx.lineTo(18, by - 6);
    ctx.stroke();
  }
  ctx.restore();
}

// Pre-render the room floor and back wall once per room.
function buildArena(W, H, boss) {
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
  const tw = 84, th = 58;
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

// Ground telegraphs for enemy attacks. `k` is 0..1 wind-up progress.
function tellCircle(ctx, x, y, r, k, color = '255,50,40') {
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.62);
  ctx.fillStyle = `rgba(${color},0.13)`;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(${color},0.22)`;
  ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${color},0.8)`; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.restore();
}

function tellCone(ctx, x, y, ang, span, r, k, color = '255,50,40') {
  ctx.save();
  ctx.translate(x, y);
  for (const [rr, a] of [[r, 0.13], [r * k, 0.22]]) {
    ctx.fillStyle = `rgba(${color},${a})`;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rr, ang - span / 2, ang + span / 2); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = `rgba(${color},0.8)`; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, ang - span / 2, ang + span / 2); ctx.closePath(); ctx.stroke();
  ctx.restore();
}

function tellLine(ctx, x, y, ang, len, width, k, color = '255,50,40') {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = `rgba(${color},0.12)`; ctx.fillRect(0, -width / 2, len, width);
  ctx.fillStyle = `rgba(${color},0.2)`; ctx.fillRect(0, -width / 2, len * k, width);
  ctx.strokeStyle = `rgba(${color},0.75)`; ctx.lineWidth = 2;
  ctx.strokeRect(0, -width / 2, len, width);
  ctx.restore();
}
