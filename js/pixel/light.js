'use strict';
// Light. Rooms are painted at full brightness and then darkened by a soft light map: a cool ambient
// colour plus every torch, brazier, spell, fire and soul as a pool of colour. Sprites are lit on
// their own, so they always read: darker away from light, a bright rim on the side a light is on,
// and a shadow thrown over the floor by the strongest one.

const Light = {
  list: [], amb: [0.4, 0.4, 0.6], floor: 0.34, c: null, g: null, grads: {}, Q: 4,

  // Called once a frame before anything is drawn.
  build(room) {
    const A = room.art, L = this.list = [], dim = clamp(Stage.dim, 0, 1), p = G.player, b = G.boss;
    const k = 1 - dim * 0.93;
    this.amb = RedGate.amb(A.amb.map(v => v * k));   // (a Red Gate's light is red and black: world/red.js)
    this.floor = lerp(0.68, 0.06, dim);
    // (sa, sr: its strength and reach without the flicker, which pick the light a shadow falls from)
    const add = (x, y, z, r, col, a, cast = false, sa = a, sr = r) => { if (a > 0.01) L.push({ x, y, z, sx: scrX(x, y), sy: scrY(x, y, z), r, col, a, cast, sa, sr }); };
    const v = room.floor && FloorArt.view(500);
    for (const t of torchList(room)) if (!v || FloorArt.near(t.x, t.y, v)) add(t.x, t.y, t.z, (t.r || 460) * (0.94 + flicker(G.time, t.x + t.y) * 0.08), RedGate.torch(t.col || A.light), t.lit * flicker(G.time, t.x + t.y), true, t.lit * 0.84, (t.r || 460) * 1.007);
    for (const s of shaftList(room)) add(s.x, s.y, 0, 300, hexRGB(A.shaft), 0.42 * s.a * k);
    if (room.portal) add(room.portal.x, room.portal.y, 60, 320, [90, 160, 255], 0.85, true);
    for (const d of room.doors || []) add(d.x, d.y, 60, 300, hexRGB(roadNow().glow), 0.8, true);
    if (room.goal && room.goal.lights && (!room.cleared || room.def.goal === 'rest' || room.def.goal === 'chase' || room.def.goal === 'hold')) room.goal.lights(add);
    if (typeof Run !== 'undefined') Run.shine(add);   // (the fallen hunter's light, grave lights, the Undertaker's lantern)
    if (p && !p.dead) add(p.x, p.y, (p.z || 0) + 30, 230, [190, 200, 255], 0.34 + dim * 0.4);
    if (b && b.state !== 'corpse') { const q = b.light(); add(b.x, b.y, 60, q.r, q.col, q.a); for (const v of b.rays || []) add(v.x, v.y, v.z + 30, 240, v.light, 0.9, true); }
    for (const a of G.allies) if (!a.temp) add(a.x, a.y, 20, 110, [120, 90, 255], 0.4);
    for (const v of Grave.waves) add(v.x, v.y, 20, 160 + v.t * GRAVE.speed, [120, 90, 255], 0.5);
    // some monsters carry their own light
    for (const e of G.enemies) if (e.kit && e.kit.lamp && !e.hidden) { const q = e.kit.lamp(e); add(e.x, e.y, 46, q.r, q.col, q.a, true); }
    for (const h of G.hazards) add(h.x, h.y, 8, h.r * 2.6, [255, 120, 40], Math.min(1, h.life) * (0.75 + Math.sin(G.time * 13 + h.x) * 0.12));
    for (const s of G.souls) add(s.x, s.y, 30, 130, [140, 100, 255], Math.min(1, s.life / 2) * 0.8);
    for (const pr of G.projectiles) add(pr.x, pr.y, 30, 240, pr.light || [130, 100, 255], 0.9, true);
    for (const s of FX.stars) add(s.x, s.y, s.z, 130 + s.size * 5, [200, 215, 255], s.life / s.max, true);
    for (const r of FX.rings) add(r.x, r.y, 10, Math.max(r.r0, r.r1) * 1.5, hexRGB(r.color), r.life / r.max * 0.5);
  },

  grad(col) {
    const key = col.map(v => Math.round(v / 8)).join();
    let c = this.grads[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 8; i++) { const t = i / 8, v = Math.pow(1 - t, 1.7) * (1 - t * 0.15); gr.addColorStop(t, `rgba(${col.map(Math.round).join()},${v.toFixed(3)})`); }
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      this.grads[key] = c;
    }
    return c;
  },

  // Multiplies the light map onto the scene drawn so far.
  apply(g) {
    if (!this.c) {
      this.c = document.createElement('canvas');
      this.c.width = Math.ceil(Lens.W / this.Q); this.c.height = Math.ceil(Lens.H / this.Q);
      this.g = this.c.getContext('2d', { alpha: false });
    }
    const q = this.g, M = g.getTransform(), k = 1 / this.Q;
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
    q.fillStyle = `rgb(${this.amb.map(v => Math.round(v * 255)).join()})`;
    q.fillRect(0, 0, this.c.width, this.c.height);
    q.globalCompositeOperation = 'lighter';
    q.setTransform(M.a * k, 0, 0, M.d * k, M.e * k, M.f * k);
    for (const l of this.list) {
      q.globalAlpha = Math.min(1, l.a);
      // a lamp up on a wall lights the wall around it and spills onto the floor below
      const low = l.z > 60 ? l.z * 0.55 : 0, ry = l.z > 60 ? 0.9 : 0.74;
      q.drawImage(this.grad(l.col), l.sx - l.r, l.sy + low - l.r * ry, l.r * 2, l.r * 2 * ry);
    }
    q.globalAlpha = 1;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.imageSmoothingEnabled = true;
    g.drawImage(this.c, 0, 0, this.c.width * this.Q, this.c.height * this.Q);
    g.restore();
  },

  // How a sprite standing at (x, y) is lit: shade 0..1, rims L and R, and the shadow it throws.
  at(x, y) {
    let v = this.floor, L = 0, R = 0, best = null, bk = 0, bs = 0;
    for (const l of this.list) {
      const dx = l.x - x, dy = l.y - y, d = Math.hypot(dx, dy), reach = l.r * (l.cast ? 1.25 : 1), k = 1 - d / reach;
      if (k <= 0) continue;
      const a = k * Math.min(1, l.a);
      v += a * 0.75;
      if (l.cast) {
        const side = clamp(dx / 60, -1, 1);
        L += a * Math.max(0, -side); R += a * Math.max(0, side);
        // the shadow falls from the strongest light as it burns steadily, so two flickering lamps of about the
        // same strength don't toss it from side to side (Quill, between his lantern and a pillar lamp)
        const s = Math.max(0, 1 - d / (l.sr * 1.25)) * Math.min(1, l.sa);
        if (s > bs) { bs = s; bk = a; best = l; }
      }
    }
    const out = { shade: clamp((1 - v) * 0.7, 0, 0.72), L: Math.min(0.5, L * 0.7), R: Math.min(0.5, R * 0.7), sx: 0, sy: 0, sh: 0 };
    if (best) {
      const dx = x - best.x, dy = y - best.y, d = Math.hypot(dx, dy) || 1, len = clamp(d / Math.max(60, best.z + 20), 0.25, 1) * 0.85;
      out.sx = dx / d * len; out.sy = dy / d * len * TILT;
      if (Math.abs(out.sy) < 0.2) out.sy = out.sy < 0 ? -0.2 : 0.2;
      out.sh = clamp(bk * 1.1, 0, 0.5);
    }
    return out;
  },
};
