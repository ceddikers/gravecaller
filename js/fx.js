'use strict';
// Particles, slash arcs, shock rings, floating text, afterimages, screen shake.

const glowCache = {};
// Soft additive light blob. Cached per colour.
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
  parts: [], arcs: [], rings: [], texts: [], ghosts: [],
  shakeAmt: 0,

  clear() { this.parts = []; this.arcs = []; this.rings = []; this.texts = []; this.ghosts = []; },

  spark(x, y, o) {
    if (this.parts.length > 1400) return;
    const p = Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.4, size: 6, color: '#ffffff', drag: 3, grav: 0 }, o);
    p.max = p.life;
    this.parts.push(p);
  },

  burst(x, y, n, color, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), sp = rand(o.min || 60, o.speed || 300);
      this.spark(x, y, {
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7,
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

  arc(x, y, ang, span, r, color, o = {}) {
    const life = o.life || 0.2;
    this.arcs.push({ x, y, ang, span, r, color, life, max: life, width: o.width || 22, z: o.z === undefined ? 30 : o.z });
  },

  ring(x, y, r0, r1, color, life = 0.4, width = 6) {
    this.rings.push({ x, y, r0, r1, color, life, max: life, width });
  },

  text(x, y, str, color = '#ffffff', size = 20) {
    this.texts.push({ x: x + rand(-10, 10), y, str: String(str), color, size, life: 0.8, max: 0.8 });
  },

  ghost(snapshot) { snapshot.life = snapshot.max = 0.25; this.ghosts.push(snapshot); },

  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); },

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
    for (const a of this.arcs) a.life -= dt;
    this.arcs = this.arcs.filter(a => a.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter(r => r.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 50 * dt; }
    this.texts = this.texts.filter(t => t.life > 0);
    for (const g of this.ghosts) g.life -= dt;
    this.ghosts = this.ghosts.filter(g => g.life > 0);
    this.shakeAmt = Math.max(0, this.shakeAmt - 60 * dt);
  },

  // Drawn on the floor, under characters.
  drawGround(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      const rad = lerp(r.r0, r.r1, easeOut(k));
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k * 0.6);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.62, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  },

  // Drawn over characters.
  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      const k = p.life / p.max;
      glow(ctx, p.x, p.y - p.z, p.size * (0.5 + k), p.color, Math.min(1, k * 1.6));
    }
    for (const a of this.arcs) {
      const k = a.life / a.max;
      const r = a.r * (1.08 - k * 0.12);
      ctx.save();
      ctx.translate(a.x, a.y - a.z);
      ctx.scale(1, 0.72);
      ctx.lineCap = 'round';
      const n = 14;
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? a.color : '#ffffff';
        ctx.globalAlpha = k * (pass === 0 ? 0.85 : 0.9);
        for (let i = 0; i < n; i++) {
          const t0 = a.ang - a.span / 2 + a.span * (i / n);
          const t1 = a.ang - a.span / 2 + a.span * ((i + 1.15) / n);
          const w = Math.sin(Math.PI * (i + 0.5) / n) * a.width * (pass === 0 ? 1 : 0.3) * (0.4 + k * 0.6);
          ctx.lineWidth = Math.max(0.5, w);
          ctx.beginPath();
          ctx.arc(0, 0, r, t0, t1);
          ctx.stroke();
        }
      }
      ctx.restore();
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
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, t.y);
    }
    ctx.restore();
  },
};
