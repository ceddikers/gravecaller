'use strict';
// Vorn's aura (docs/plan/16, section 4). The user (2026-12-07): "a red black aura too similar to rourke or twins but his
// own design". The twins' aura is smoke pouring up; Rourke's is wisps. His is CUT:
// - black tongues rise off him (shoulders, blade, and from form 2 the back arms and wings), near black with red only on
//   the edge and low in the heart (the black-flame recipe the user approved);
// - every second or so a thin red slash flicks through it, and the tongues it crosses are sheared: the part above the
//   cut slides off along the slash and fades fast. As if his own aura keeps being cut by a sword no one sees;
// - black feathers come loose off the wings and fall, turning (form 2 on);
// - red ash rises off the cracks in his skin (form 2 on).
// Form 1 is thin, at the shoulders and the blade; form 2 heavy; form 3 the slashes come faster and the tongues lean
// sideways as if a wind blows off him. It burns harder while he is lit up for a move (m.hot). Pixel art: whole pixels,
// quarter steps of see-through; only the light is soft.

const DM_AURA = {
  core: ['#050104', '#0c0306'], edge: ['#4a0810', '#8c1420', '#e0303c', '#ff9a8a'],
  slash: ['#ff2a3a', '#ffd0c4'], feather: ['#07050c', '#1b1530', '#3e3866'], glow: '#c01a2a',
  // tongues a second, slashes a second, feathers a second, ash a second; by form
  rate: [0, [26, 0.8, 0, 0], [56, 1.1, 5, 12], [72, 1.7, 7, 18]],
};
const dmAuPack = (h, a = 1) => { const q = hexRGB(h); return packRGB(q[0], q[1], q[2], Math.round(a * 4) / 4 * 255); };
const dmAuPx = (x, y, u = 0) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];

const DmAura = {
  of(T) { return T.aura || (T.aura = { p: [], f: [], a: [], s: [], acc: 0, sacc: 0, facc: 0, aacc: 0 }); },
  // where it comes off him, and how much from each place
  points(T) {
    const J = T.rig.J; if (!J || !J.chest || !J.aR) return [];
    const form = (T.m && T.m.form) || 1, out = [[J.aR[0], 3], [J.aL[0], 3], [J.chest, 1.6], [J.head, 1], [J.aR[1], 0.8], [J.aL[1], 0.8]];
    if (!T.noSword) { const h = T.hand('R'), p = T.tip('R'); for (const k of [0.35, 0.7, 1]) out.push([{ x: lerp(h.x, p.x, k), y: lerp(h.y, p.y, k), u: lerp(h.u, p.u, k) }, 0.9]); }
    if (form >= 2) {
      for (const k of ['bR', 'bL']) if (J[k]) out.push([J[k][0], 1.4], [J[k][2], 0.8]);
      for (const sd of [-1, 1]) for (const w of [14, 28, 40]) out.push([this.wing(T, sd, w), 1.1]);
    }
    return out;
  },
  // a point on a wing, w out from his spine (roughly where the feathers are: the rig has no wing joints)
  wing(T, sd, w) {
    const J = T.rig.J, sp = (T.m && T.m.spread !== undefined ? T.m.spread : 0.55), A = AU;
    return { x: J.chest.x + (J.cF.x * -7 + J.cS.x * sd * w * (0.4 + sp * 0.7) + J.cU.x * (8 - w * 0.2)) * A, y: J.chest.y + (J.cF.y * -7 + J.cS.y * sd * w * (0.4 + sp * 0.7) + J.cU.y * (8 - w * 0.2)) * A, u: J.chest.u + (J.cF.u * -7 + J.cS.u * sd * w * (0.4 + sp * 0.7) + J.cU.u * (8 - w * 0.2) + rand(-6, 10)) * A };
  },
  pick(L) { let s = 0; for (const [, w] of L) s += w; let r = Math.random() * s; for (const [q, w] of L) { if ((r -= w) <= 0) return q; } return L[L.length - 1][0]; },
  spawn(T, q, o = {}) {
    const S = this.of(T), dx = q.x - T.x, dy = q.y - T.y, dl = Math.hypot(dx, dy), ox = dl > 2 ? dx / dl : Math.cos(rand(TAU)), oy = dl > 2 ? dy / dl : Math.sin(rand(TAU));
    const form = (T.m && T.m.form) || 1, wind = form >= 3 ? 1 : 0, wa = T.ang + Math.PI;
    S.p.push({ x: q.x + ox * rand(4, 10) + rand(-3, 3), y: q.y + oy * rand(4, 10) + rand(-3, 3), u: (q.u || 0) + rand(-2, 3),
      vx: ox * rand(10, 30) + rand(-8, 8) + Math.cos(wa) * wind * rand(40, 90), vy: oy * rand(8, 20) + rand(-6, 6) + Math.sin(wa) * wind * rand(20, 50), vu: rand(44, 74),
      life: rand(0.7, 1.1) * (o.life || 1), t: 0, w: o.w || (Math.random() < 0.35 ? 6 : Math.random() < 0.6 ? 5 : 4), tr: [], next: 0, seed: rand(9), front: q.y > T.y + 6 || Math.random() < 0.15, lit: o.lit || 0 });
  },
  // the slash through his aura: a line in (x, u), through a point near his chest, at a slant. Every tongue it crosses
  // is cut in two at the line: the lower part stays, the upper part slides off along the slash and fades
  cut(T) {
    const S = this.of(T), J = T.rig.J; if (!J || !J.chest) return;
    // (off to one side of him or over his shoulders, never across his face: it is the trail of a sword going past)
    const side = Math.random() < 0.5 ? 1 : -1, high = Math.random() < 0.35;
    const cx = T.x + (high ? rand(-14, 14) : side * rand(26, 40)), cu = high ? J.head.u + rand(14, 26) : J.chest.u + rand(-30, 24);
    const sl = high ? rand(-0.35, 0.35) : side * rand(0.9, 1.8) * (Math.random() < 0.5 ? 1 : -1), dir = Math.random() < 0.5 ? 1 : -1, len = rand(44, 70);
    S.s.push({ x: cx, y: T.y - 6, u: cu, sl, dir, len, bow: rand(5, 9) * (Math.random() < 0.5 ? 1 : -1), t: 0, life: 0.26 });
    const above = p => p.u > cu + (p.x - cx) * sl;
    const add = [];
    for (const q of S.p) {
      if (q.half || Math.abs(q.x - cx) > len * 0.6) continue;
      const pts = [...q.tr, q], k = pts.findIndex(above);
      if (k <= 0 || k >= pts.length) continue;
      // the cut-off part: its own tongue now, sliding along the slash
      const up = pts.slice(k), n = Math.hypot(1, sl), sx = (dir / n) * rand(70, 120), su = (dir * sl / n) * rand(70, 120);
      add.push({ ...q, x: q.x, y: q.y, u: q.u, tr: up.slice(0, -1).map(p => ({ ...p })), vx: q.vx * 0.3 + sx, vu: q.vu * 0.3 + su, vy: q.vy * 0.3, t: q.t, life: q.t + rand(0.2, 0.32), half: true, lit: 1 });
      // the part that stays ends at the cut
      const keep = pts.slice(0, k), last = keep[keep.length - 1];
      q.tr = keep.slice(0, -1); Object.assign(q, { x: last.x, y: last.y, u: last.u }); q.life = Math.min(q.life, q.t + 0.5); q.lit = 1;
    }
    S.p.push(...add);
  },
  step(T, dt) {
    const S = this.of(T);
    if (T.alpha < 0.3 || !T.rig || !T.rig.J) { S.p.length = 0; S.f.length = 0; S.a.length = 0; S.s.length = 0; return; }
    if (!S.warm) { S.warm = 1; for (let i = 0; i < 30; i++) this.step(T, 1 / 30); }
    const form = (T.m && T.m.form) || 1, R = DM_AURA.rate[Math.min(3, form)], hot = clamp((T.m && T.m.hot) || 0, 0, 1), k = (1 + hot * 0.8) * T.alpha, L = this.points(T);
    if (L.length) {
      S.acc += dt * R[0] * k; while (S.acc >= 1) { S.acc -= 1; this.spawn(T, this.pick(L), { lit: hot > 0.5 ? 1 : 0 }); }
      S.sacc += dt * R[1] * (1 + hot) * rand(0.6, 1.4); while (S.sacc >= 1) { S.sacc -= 1; this.cut(T); }
      if (form >= 2 && T.m && T.m.wing > 0.3) {
        S.facc += dt * R[2] * (1 + Math.abs(T.m.flap || 0) * 6);
        while (S.facc >= 1) { S.facc -= 1; const sd = Math.random() < 0.5 ? -1 : 1, q = this.wing(T, sd, rand(16, 46)); S.f.push({ x: q.x, y: q.y, u: q.u, vx: rand(-20, 20), vy: rand(-10, 10), t: 0, life: rand(2.2, 3.2), a: rand(TAU), spin: rand(-5, 5), seed: rand(9) }); }
      }
      if (form >= 2) {
        S.aacc += dt * R[3] * k;
        while (S.aacc >= 1) { S.aacc -= 1; const J = T.rig.J, src = [J.chest, J.aR[1], J.aL[1], J.aR[2], J.aL[2]][Math.floor(rand(5))]; S.a.push({ x: src.x + rand(-4, 4), y: src.y + rand(-3, 3), u: src.u + rand(-4, 4), vx: rand(-14, 14), vy: rand(-8, 8), vu: rand(40, 80), t: 0, life: rand(0.8, 1.4), seed: rand(9) }); }
      }
    }
    for (const q of S.p) {
      q.t += dt;
      const d = Math.exp(-1.8 * dt);
      q.vx = q.vx * d + Math.sin(q.t * 5 + q.seed) * 60 * dt; q.vy = q.vy * d + Math.cos(q.t * 5 + q.seed * 1.3) * 22 * dt; q.vu = q.vu * Math.exp(-0.8 * dt) + 32 * dt;
      if (q.half) { q.vx *= Math.exp(-3 * dt); q.vu *= Math.exp(-3 * dt); for (const p of q.tr) { p.x += q.vx * dt; p.u += q.vu * dt; } }
      q.x += q.vx * dt; q.y += q.vy * dt; q.u += q.vu * dt;
      if (!q.half && q.t >= q.next) { q.next = q.t + 0.04; q.tr.push({ x: q.x, y: q.y, u: q.u }); if (q.tr.length > 14) q.tr.shift(); }
    }
    S.p = S.p.filter(q => q.t < q.life);
    // feathers: fall slowly, swaying, turning; lie a moment on the floor and go
    for (const q of S.f) {
      q.t += dt;
      if (q.u > 0) { q.x += (q.vx + Math.sin(q.t * 2.2 + q.seed) * 30) * dt; q.y += q.vy * dt; q.u = Math.max(0, q.u - (22 + Math.cos(q.t * 2.2 + q.seed) * 10) * dt); q.a += q.spin * dt * (0.6 + 0.4 * Math.sin(q.t * 3 + q.seed)); }
    }
    S.f = S.f.filter(q => q.t < q.life);
    for (const q of S.a) { q.t += dt; q.vx *= Math.exp(-2 * dt); q.vy *= Math.exp(-2 * dt); q.vu = q.vu * Math.exp(-1 * dt) + 10 * dt; q.x += (q.vx + Math.sin(q.t * 8 + q.seed) * 10) * dt; q.y += q.vy * dt; q.u += q.vu * dt; }
    S.a = S.a.filter(q => q.t < q.life);
    for (const q of S.s) q.t += dt;
    S.s = S.s.filter(q => q.t < q.life);
  },
  // a burst of it out of him (the transformations, a big landing)
  burst(T, n = 20, o = {}) {
    const L = this.points(T); if (!L.length) return;
    for (let i = 0; i < n; i++) { const q = this.pick(L); this.spawn(T, q, { lit: 1, w: 4, life: rand(0.8, 1.2) }); const p = this.of(T).p; const z = p[p.length - 1]; const a = rand(TAU), v = rand(60, 160) * (o.out || 1); z.vx += Math.cos(a) * v; z.vy += Math.sin(a) * v * 0.6; z.vu *= rand(1.2, 2); }
    for (let i = 0; i < (o.cuts || 2); i++) this.cut(T);
  },
  // the slashes: a short curved trail, thick in the middle and thin at its ends, that sweeps in from one end and draws
  // away after itself, like the trail of a blade going past. Behind him, so it never crosses his face
  drawSlashes(g, S) {
    const C = DM_AURA.slash.map(h => dmAuPack(h)), E = DM_AURA.edge.map(h => dmAuPack(h)), L = PixLayer.begin(g), N = 16;
    for (const s of S.s) {
      const f = s.t / s.life, head = Math.min(1, s.t / 0.07), tail = clamp((s.t - 0.09) / (s.life - 0.09), 0, 1), n = Math.hypot(1, s.sl);
      const pt = k => { const a = (k - 0.5) * s.len * s.dir, b = Math.sin(k * Math.PI) * s.bow; return dmAuPx(s.x + a / n - b * s.sl / n, s.y, s.u + a * s.sl / n + b / n); };
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const k = i / N; if (k > head || k < tail) { prev = null; continue; }
        const p = pt(k);
        if (prev) {
          const mid = Math.sin(k * Math.PI), w = mid > 0.55 && f < 0.6 ? 2 : 1;
          L.line(prev[0], prev[1], p[0], p[1], mid > 0.7 && f < 0.4 ? C[1] : mid > 0.3 ? C[0] : E[2]);
          if (w > 1) L.line(prev[0], prev[1] + 1, p[0], p[1] + 1, E[2]);
        }
        prev = p;
      }
    }
    L.end('lighter');
  },
  draw(g, T, front) {
    const S = T.aura; if (!S || T.alpha < 0.3) return;
    const A = DM_AURA, form = (T.m && T.m.form) || 1;
    if (!front) {
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(g, scrX(T.x, T.y), scrY(T.x, T.y, (T.z || 0) + 50), 60 + form * 10, A.glow, (0.1 + form * 0.05) * T.alpha);
      g.restore();
    }
    if (!front && S.s.length) this.drawSlashes(g, S);
    const mine = S.p.filter(q => q.front === front && q.tr.length);
    if (mine.length) {
      const shapes = mine.map(q => {
        const P = [...q.tr, q].map(p => dmAuPx(p.x, p.y, p.u)), f = q.t / q.life, n = P.length;
        const W = j => Math.max(1, Math.round(q.w * (1 - f * 0.45) * (1 - (j / Math.max(1, n - 1)) * 0.65)));
        return { q, P, f, n, W };
      });
      const L = PixLayer.begin(g);
      for (const { P, f, n, W, q } of shapes) {
        let a = f < 0.45 ? 0.75 : f < 0.75 ? 0.5 : 0.25; if (front) a = Math.max(0.25, a - 0.25); if (q.half) a = Math.min(a, 0.5);
        const C0 = dmAuPack(A.core[0], a), C1 = dmAuPack(A.core[1], a);
        for (let j = 1; j < n; j++) { const w = W(j), h = (w - 1) >> 1; for (let o = 0; o < w; o++) L.line(P[j - 1][0] + o - h, P[j - 1][1], P[j][0] + o - h, P[j][1], o === 0 || o === w - 1 ? C0 : C1); }
      }
      L.end();
      const E = A.edge.map(h => dmAuPack(h)), L2 = PixLayer.begin(g);
      for (const { q, P, f, n, W } of shapes) {
        const gl = Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.08)) * (front ? 0.8 : 1) * (q.lit ? 1.2 : 1);
        for (let j = 1; j < n; j++) {
          const k = (j - 1) / Math.max(1, n - 1), w = W(j), h = (w - 1) >> 1, lv = Math.floor(gl * (1 - k * 0.7) * (q.lit ? 4 : 3.4));
          if (lv >= 1) L2.line(P[j - 1][0] - h - 1, P[j - 1][1], P[j][0] - h - 1, P[j][1], E[Math.min(3, lv) - 1]);
          if (lv >= 3) L2.line(P[j - 1][0] + w - h, P[j - 1][1], P[j][0] + w - h, P[j][1], E[Math.min(3, lv) - 2]);
          if (k < 0.3 && lv >= 3 && w >= 2) L2.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], E[Math.min(3, lv)]);
        }
        // a cut end glows hot for a moment
        if (q.half && f < 0.9) { const [x, y] = P[0]; L2.dot(x, y, E[3]); L2.dot(x + 1, y, E[2]); }
      }
      L2.end('lighter');
    }
    if (front) {
      // ash: red motes rising, going out in steps
      if (S.a.length) {
        const E = A.edge.map(h => dmAuPack(h)), L3 = PixLayer.begin(g);
        for (const q of S.a) { const f = q.t / q.life, [x, y] = dmAuPx(q.x, q.y, q.u); if (f < 0.85 || Math.floor(q.t * 20) % 2) L3.dot(x, y, E[f < 0.3 ? 3 : f < 0.65 ? 2 : 1]); }
        L3.end('lighter');
      }
    }
    // feathers: a quill line with a dark vane on each side, turning as it falls (behind or in front by where it is)
    const fs = S.f.filter(q => (q.y > T.y) === front);
    if (fs.length) {
      const C = A.feather.map(h => dmAuPack(h)), L4 = PixLayer.begin(g);
      for (const q of fs) {
        const [x, y] = dmAuPx(q.x, q.y, q.u), c = Math.cos(q.a), s = Math.sin(q.a), len = 5, fade = q.t > q.life - 0.4 && Math.floor(q.t * 16) % 2;
        if (fade) continue;
        const x2 = Math.round(x + c * len), y2 = Math.round(y + s * len * 0.7);
        L4.line(x + Math.round(-s), y + Math.round(c), x2, y2, C[0]); L4.line(x - Math.round(-s), y - Math.round(c), x2, y2, C[1]);
        L4.line(x, y, x2, y2, C[2]);
      }
      L4.end();
    }
  },
};

// ---------------------------------------------------------------- on his body, in the fight and in the viewers
{
  const up0 = DmBody.prototype.update, draw0 = DmBody.prototype.draw;
  DmBody.prototype.update = function (dt) { up0.call(this, dt); if (!this.noAura) DmAura.step(this, dt); };
  DmBody.prototype.draw = function (g, o = {}) {
    const on = !this.noAura && !o.noAura && this.alpha > 0.3;
    if (on) DmAura.draw(g, this, false);
    draw0.call(this, g, o);
    if (on) DmAura.draw(g, this, true);
  };
}
