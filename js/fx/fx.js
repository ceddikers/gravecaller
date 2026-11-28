'use strict';
// Particles, slash arcs, shock rings, ground cracks, impact stars, floating numbers, afterimages.
// All positions are ground units (x, y) with a height z.

const glowCache = {};
// Soft additive light blob, cached per colour.
function glow(ctx, x, y, r, color, alpha = 1) {
  let c = glowCache[color];
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color);
    gr.addColorStop(0.35, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.9;
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    glowCache[color] = c;
  }
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prev;
}

const FX = {
  parts: [], arcs: [], rings: [], texts: [], stars: [], cracks: [], ghosts: [],
  lastStar: -1,

  clear() { this.parts = []; this.arcs = []; this.rings = []; this.texts = []; this.stars = []; this.cracks = []; this.ghosts = []; },

  spark(x, y, o) {
    if (this.parts.length > 1400) return;
    const p = Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.4, size: 6, color: '#ffffff', drag: 3, grav: 0, soft: false }, o);
    p.max = p.life;
    this.parts.push(p);
  },

  burst(x, y, n, color, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.ang !== undefined ? o.ang + rand(-(o.spread || 0.6), o.spread || 0.6) : rand(TAU);
      const sp = rand(o.min || 60, o.speed || 300);
      this.spark(x, y, {
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        z: o.z === undefined ? 24 : o.z, vz: rand(0, o.up || 120),
        life: rand(0.2, o.life || 0.5), size: rand(3, o.size || 8),
        color, grav: o.grav || 0, drag: o.drag || 3,
      });
    }
  },

  // Slow rising motes, used for shadow smoke and embers.
  smoke(x, y, color, o = {}) {
    this.spark(x + rand(-1, 1) * (o.spread || 10), y + rand(-4, 4), {
      z: o.z || rand(5, 40), vz: rand(30, o.up || 90), vx: rand(-15, 15), vy: 0,
      life: rand(0.4, o.life || 0.9), size: rand(4, o.size || 10), color, drag: 1,
    });
  },

  // Kicked-up dust: drawn with normal blending so it reads as matter, not light.
  dust(x, y, n, ang, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = ang === undefined || ang === null ? rand(TAU) : ang + rand(-0.9, 0.9);
      const sp = rand(30, o.speed || 160);
      this.spark(x + rand(-4, 4), y + rand(-3, 3), {
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: rand(0, 6), vz: rand(20, o.up || 70),
        life: rand(0.3, o.life || 0.6), size: rand(3, o.size || 7), drag: 4, grav: 60,
        color: o.color || 'rgba(120,112,128,0.45)', soft: true,
      });
    }
  },

  // A slash crescent lying on the ground at height z, matching a hit sector.
  arc(x, y, ang, span, r, color, o = {}) {
    const life = o.life || 0.2;
    this.arcs.push({ x, y, ang, span, r, color, life, max: life, width: o.width || 22, z: o.z === undefined ? 30 : o.z, alpha: o.alpha || 1 });
  },

  ring(x, y, r0, r1, color, life = 0.4, width = 6) {
    this.rings.push({ x, y, r0, r1, color, life, max: life, width });
  },

  // Cracks in the floor that stay for a moment after a slam.
  crack(x, y, r, life = 1.6) {
    const lines = [];
    const n = 7 + Math.floor(r / 30);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rand(-0.25, 0.25);
      let px = 0, py = 0;
      const pts = [[0, 0]];
      const len = r * rand(0.55, 1);
      for (let j = 0; j < 4; j++) {
        const d = len / 4;
        px += Math.cos(a + rand(-0.4, 0.4)) * d; py += Math.sin(a + rand(-0.4, 0.4)) * d;
        pts.push([px, py]);
      }
      lines.push(pts);
    }
    this.cracks.push({ x, y, lines, life, max: life });
  },

  text(x, y, str, color = '#ffffff', size = 20, z = 70) {
    this.texts.push({ x: x + rand(-10, 10), y, z, str: String(str), color, size, life: 0.8, max: 0.8 });
  },

  // Impact star at the contact point. At most one every 55 ms so a crowd hit stays readable.
  star(x, y, z, power = 1, ang = 0) {
    if (G.time - this.lastStar < 0.055) return;
    this.lastStar = G.time;
    this.stars.push({ x, y, z, size: 18 + power * 16, ang, life: 0.17, max: 0.17 });
  },

  update(dt) {
    for (const p of this.parts) {
      p.life -= dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vz -= p.grav * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.4; }
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const list of [this.arcs, this.rings, this.stars, this.cracks, this.ghosts]) for (const a of list) a.life -= dt;
    this.arcs = this.arcs.filter(a => a.life > 0);
    this.rings = this.rings.filter(r => r.life > 0);
    this.stars = this.stars.filter(s => s.life > 0);
    this.cracks = this.cracks.filter(c => c.life > 0);
    this.ghosts = this.ghosts.filter(g => g.life > 0);
    for (const t of this.texts) { t.life -= dt; t.z += 50 * dt; }
    this.texts = this.texts.filter(t => t.life > 0);
  },

  // Floor layer, under characters.
  drawGround(ctx) {
    for (const c of this.cracks) {
      const a = Math.min(1, c.life / c.max * 2);
      onGround(ctx, c.x, c.y, () => {
        ctx.strokeStyle = `rgba(0,0,0,${0.7 * a})`; ctx.lineWidth = 3;
        for (const pts of c.lines) {
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (const q of pts) ctx.lineTo(q[0], q[1]);
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(120,150,255,${0.35 * a * a})`; ctx.lineWidth = 1.2;
        for (const pts of c.lines) {
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (const q of pts) ctx.lineTo(q[0], q[1]);
          ctx.stroke();
        }
      });
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      const rad = lerp(r.r0, r.r1, easeOut(k));
      onGround(ctx, r.x, r.y, () => {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width * (1 - k * 0.6);
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.stroke();
      });
    }
    ctx.restore();
  },

  // tag: draw only afterimages captured with this tag (the showcase draws each style separately)
  drawGhosts(ctx, tag) {
    for (const g of this.ghosts) {
      if (g.tag !== tag) continue;
      ctx.globalAlpha = (g.life / g.max) * 0.55;
      ctx.drawImage(g.img, 0, 0, g.pw, g.ph, g.dx, g.dy, g.w, g.h);
    }
    ctx.globalAlpha = 1;
  },

  // Over characters.
  draw(ctx) {
    for (const p of this.parts) {
      if (!p.soft) continue;
      const k = p.life / p.max;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y * TILT - p.z, p.size * (1.4 - k * 0.6), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      if (p.soft) continue;
      const k = p.life / p.max;
      glow(ctx, p.x, p.y * TILT - p.z, p.size * (0.5 + k), p.color, Math.min(1, k * 1.6));
    }
    for (const a of this.arcs) {
      const k = a.life / a.max;
      const r = a.r * (1.06 - k * 0.1);
      onGround(ctx, a.x, a.y, () => {
        ctx.lineCap = 'round';
        const n = 14;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass === 0 ? a.color : '#ffffff';
          ctx.globalAlpha = k * a.alpha * (pass === 0 ? 0.85 : 0.9);
          for (let i = 0; i < n; i++) {
            const t0 = a.ang - a.span / 2 + a.span * (i / n);
            const t1 = a.ang - a.span / 2 + a.span * ((i + 1.15) / n);
            const w = Math.sin(Math.PI * (i + 0.5) / n) * a.width * (pass === 0 ? 1 : 0.3) * (0.4 + k * 0.6);
            ctx.lineWidth = Math.max(0.5, w);
            ctx.beginPath(); ctx.arc(0, 0, r, t0, t1); ctx.stroke();
          }
        }
      }, a.z);
    }
    for (const s of this.stars) {
      const k = s.life / s.max, sz = s.size * (0.6 + (1 - k) * 0.6);
      const x = s.x, y = s.y * TILT - s.z;
      ctx.globalAlpha = k;
      ctx.strokeStyle = '#dfe9ff'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) {
        const a = s.ang + i / 7 * TAU + 0.3;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * sz * 0.55, y + Math.sin(a) * sz * 0.55);
        ctx.lineTo(x + Math.cos(a) * sz * 1.25, y + Math.sin(a) * sz * 1.25);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = s.ang + i / 8 * TAU, r = i % 2 ? sz * 0.16 : sz * 0.62;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const k = t.life / t.max;
      const pop = 1 + Math.max(0, k - 0.8) * 3;
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.font = `800 ${Math.round(t.size * pop)}px "Segoe UI", "Trebuchet MS", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      const y = t.y * TILT - t.z;
      ctx.strokeText(t.str, t.x, y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, y);
    }
    ctx.restore();
  },
};
