'use strict';
// The Archmage's ice, pass 3 (docs/plan/18 section 5c): more pieces for the new moves (impact stars, glowing scrapes,
// ice tornadoes, a conjured greatsword, rings of orbiting shards, avalanche waves) and a re-VFX of the old ones (ice
// shed off every cut, stars where blows land, frozen pages, thicker sigils, frost trailing the stone).

{
  const P = MgFx.prototype, clear = P.clear, step = P.step, ground = P.ground, over = P.over, shine = P.shine, slash = P.slash;
  P.clear = function () { clear.call(this); this.stars = []; this.grooves = []; this.tornados = []; this.swords = []; this.orbits = []; this.waves = []; this.lastStar = -1; this.clock = 0; };

  // an impact star: a hot four-point flash along the blow, which splits into streaks (at most one every 55 ms)
  P.star = function (p, s = 1, ang = 0, delay = 0) {
    const at = this.clock + delay; if (at - this.lastStar < 0.055) return; this.lastStar = at;
    this.stars.push({ x: p.x, y: p.y, u: p.u || 20, s: s * MG_VFX, ang, t: -delay, life: 0.3, pal: this.pal() });
  };
  // a scrape in the floor: a dark groove with a lip that glows and cools in steps; it tears along from its start
  P.groove = function (x0, y0, x1, y1, o = {}) { this.grooves.push({ x0, y0, x1, y1, t: -(o.delay || 0), grow: o.grow || 0.18, life: o.life || 2.4, pal: this.pal(), seed: rand(100) }); };
  // an ice tornado that runs along a path(t) -> {x, y}
  P.tornado = function (path, o = {}) { const q = { path, t: -(o.delay || 0), life: o.life || 3, r: (o.r || 40) * MG_VFX, h: (o.h || 150) * MG_VFX, pal: this.pal(), seed: rand(100), fr: 0 }; const p = path(0); q.x = p.x; q.y = p.y; this.tornados.push(q); return q; };
  // a conjured greatsword of ice, keyed: [{t, x, y, u (the hilt), a (ground angle), p (pitch), len, w, al}]
  P.sword = function (keys) { const q = { keys, t: 0, life: keys[keys.length - 1].t, pal: this.pal() }; this.swords.push(q); return q; };
  // shards turning round a point c() -> {x, y, u}; r may be a function of time; fire(i) takes one out
  P.orbit = function (c, o = {}) { const q = { c, n: o.n || 10, r: o.r || 90, u: o.u ?? 60, spin: o.spin || 2.4, t: 0, life: o.life || 4, gone: new Set(), pal: this.pal(), grow: o.grow || 0.4 }; this.orbits.push(q); return q; };
  // a wave of snow and ice rolling over the floor: a front `span` wide along `ang`, from `from` to `to` in `dur`
  // seconds, with gaps (side offsets [s0, s1]) where it doesn't break
  P.wave = function (x, y, ang, span, from, to, dur, o = {}) { const q = { x, y, ang, span, from, to, dur, t: -(o.delay || 0), gaps: o.gaps || [], pal: this.pal(), seed: rand(100), fr: 0, h: o.h || 40 }; this.waves.push(q); return q; };

  // ---- each step
  P.step = function (dt) {
    step.call(this, dt);
    this.clock += dt;
    for (const L of [this.stars, this.grooves]) for (const q of L) q.t += dt;
    this.stars = this.stars.filter(q => q.t < q.life);
    this.grooves = this.grooves.filter(q => q.t < q.life);
    for (const q of this.tornados) {
      q.t += dt; if (q.t < 0) continue;
      const p = q.path(q.t); q.x = p.x; q.y = p.y;
      if ((q.fr += dt) > 0.09) { q.fr = 0; this.frost(q.x, q.y, q.r * 1.1 / MG_VFX * 1.2, { grow: 0.15, hold: 1.2, ferns: 3 }); this.shatter({ x: q.x, y: q.y }, 2, 0.6); this.blizzard(q.x, q.y, q.r, 6, { swirl: 260, life: 0.5 }); }
    }
    this.tornados = this.tornados.filter(q => q.t < q.life);
    for (const q of this.swords) q.t += dt;
    this.swords = this.swords.filter(q => q.t < q.life);
    for (const q of this.orbits) q.t += dt;
    this.orbits = this.orbits.filter(q => q.t < q.life);
    for (const q of this.waves) {
      q.t += dt; if (q.t < 0 || q.t > q.dur) continue;
      if ((q.fr += dt) > 0.05) {
        q.fr = 0; const d = lerp(q.from, q.to, q.t / q.dur), c = Math.cos(q.ang), s = Math.sin(q.ang);
        for (let w = -q.span / 2; w <= q.span / 2; w += 60) {
          if (q.gaps.some(([a, b]) => w > a && w < b)) continue;
          const x = q.x + c * d - s * w, y = q.y + s * d + c * w;
          this.frost(x, y, 46, { grow: 0.12, hold: 1.6, ferns: 3 });
          this.chunks.push({ x, y, u: rand(10, 40), vx: c * rand(120, 260), vy: s * rand(120, 260), vu: rand(60, 220), t: 0, life: 0.8, s: rand() < 0.5 ? 2 : 3, pal: q.pal });
          this.snow.push({ x, y, u: rand(0, 60), vx: c * rand(100, 220), vy: s * rand(100, 220), vu: rand(20, 120), t: 0, life: 0.6, big: rand() < 0.4 });
        }
      }
    }
    this.waves = this.waves.filter(q => q.t < q.dur + 0.2);
    // the stone trails snow as it flies
    for (const s of this.stones) if (s.t < s.air + s.back && rand() < 0.5) { const p = mgStonePos(s); if (p) this.snow.push({ x: p.x, y: p.y, u: p.u, vx: rand(-30, 30), vy: rand(-20, 20), vu: rand(-60, 0), t: 0, life: 0.7, big: rand() < 0.3 }); }
  };

  P.shine = function (add) {
    shine.call(this, add);
    for (const q of this.stars) if (q.t > 0) add(q.x, q.y, q.u, 160 * q.s, q.pal.light, 1.2 * (1 - q.t / q.life));
    for (const q of this.tornados) if (q.t > 0) add(q.x, q.y, 60, q.r * 5, q.pal.light, 0.7);
    for (const q of this.swords) { const k = mgSwordAt(q); for (let i = 1; i <= 3; i++) add(k.x + Math.cos(k.a) * Math.cos(k.p) * k.len * i / 3, k.y + Math.sin(k.a) * Math.cos(k.p) * k.len * i / 3, Math.max(10, k.u + Math.sin(k.p) * k.len * i / 3), 220, q.pal.light, k.al * 0.6); }
    for (const q of this.waves) if (q.t > 0 && q.t < q.dur) { const d = lerp(q.from, q.to, q.t / q.dur); for (const w of [-0.3, 0, 0.3]) add(q.x + Math.cos(q.ang) * d - Math.sin(q.ang) * w * q.span, q.y + Math.sin(q.ang) * d + Math.cos(q.ang) * w * q.span, 30, 260, q.pal.light, 0.6); }
  };

  P.ground = function (g) {
    ground.call(this, g);
    const L = PixLayer.begin(g);
    for (const q of this.grooves) if (q.t > 0) mgGrooveDraw(L, q);
    for (const q of this.tornados) if (q.t > 0) { const [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S; L.oval(X, Y, R * 1.2, R * 1.2 * TILT, mgI(MG_ICE1.ink, 0.5)); }
    for (const q of this.swords) { const k = mgSwordAt(q), tx = k.x + Math.cos(k.a) * Math.cos(k.p) * k.len * 0.6, ty = k.y + Math.sin(k.a) * Math.cos(k.p) * k.len * 0.6, [X, Y] = mgScr(tx, ty); if (k.al > 0.3) L.oval(X, Y, k.len * 0.3 * ART_S, k.len * 0.08 * ART_S, mgI(MG_ICE1.ink, 0.25)); }
    L.end();
  };
  P.over = function (g) {
    const L = PixLayer.begin(g);
    for (const q of this.tornados) if (q.t > 0) mgTornadoDraw(L, q);
    for (const q of this.waves) if (q.t > 0 && q.t < q.dur + 0.2) mgWaveDraw(L, q);
    for (const q of this.orbits) for (let i = 0; i < q.n; i++) if (!q.gone.has(i)) { const p = mgOrbitPos(q, i), b = mgOrbitPos(q, i, -0.04), g2 = Math.min(1, q.t / q.grow); if (g2 > 0.2) mgSpearDraw(L, { x0: b.x, y0: b.y, u0: b.u, x1: p.x, y1: p.y, u1: p.u, air: 1, t: 1, s: 0.7 * g2 * MG_VFX, arc: 0, pal: q.pal }); }
    for (const q of this.swords) mgSwordDraw(L, q);
    L.end();
    over.call(this, g);
    const L2 = PixLayer.begin(g);
    for (const q of this.stars) if (q.t > 0) mgStarDraw(L2, q);
    L2.end();
  };

  // ---- the old pieces, made better
  // every cut sheds ice off its edge, and a star flashes where it ends
  P.slash = function (x, y, u, a0, a1, r, o = {}) {
    slash.call(this, x, y, u, a0, a1, r, o);
    const sw = o.sweep || 0.1;
    for (let i = 0; i < 9; i++) { const f = (i + 0.5) / 9, a = lerp(a0, a1, f), p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, u }; this.after(sw * f, () => { this.chunks.push({ x: p.x, y: p.y, u: p.u, vx: Math.cos(a) * rand(80, 200), vy: Math.sin(a) * rand(60, 160), vu: rand(40, 180), t: 0, life: rand(0.5, 0.9), s: rand() < 0.4 ? 2 : 1, pal: this.pal() }); this.snow.push({ x: p.x, y: p.y, u: p.u, vx: Math.cos(a) * 60, vy: Math.sin(a) * 50, vu: rand(-20, 40), t: 0, life: 0.7, big: rand() < 0.4 }); }); }
    if ((o.w || 20) >= 14) this.after(sw, () => this.star({ x: x + Math.cos(a1) * r * 0.9, y: y + Math.sin(a1) * r * 0.9, u }, 0.8, a1 + Math.PI / 2));
  };
}
// a big landing gets a star in the middle too
{ const boom = mgBoom; mgBoom = function (T, p, r = 100, o = {}) { boom(T, p, r, o); T.fx.star({ ...p, u: 20 }, 1 + r / 120, rand(TAU)); T.fx.after(0.05, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(-0.3, 0.3); T.fx.groove(p.x + Math.cos(a) * r * 0.2, p.y + Math.sin(a) * r * 0.2, p.x + Math.cos(a) * r * 0.75, p.y + Math.sin(a) * r * 0.75, { grow: 0.12, life: 2 }); } }); }; }
// spears and icicles flash where they land
{
  const P = MgFx.prototype, step = P.step;
  P.step = function (dt) {
    for (const q of this.spears) if (q.t < q.air && q.t + dt >= q.air) this.star({ x: q.x1, y: q.y1, u: q.u1 + 10 }, 0.5 + q.s * 0.25, Math.atan2(q.y1 - q.y0, q.x1 - q.x0));
    for (const q of this.icicles) if (!q.hit && q.t + dt >= q.fall) this.star({ x: q.x, y: q.y, u: 14 }, 0.5 + q.s * 0.3, Math.PI / 2);
    step.call(this, dt);
  };
}
// sigils drawn twice as thick
{ const sig = mgSigilDraw; mgSigilDraw = function (L, q) { sig(L, q); sig(L, { ...q, x: q.x + 1 / ART_S }); }; }
// pages freeze as they fly: an ice edge, and a little frost behind them
{
  const page = mgPageDraw;
  mgPageDraw = function (L, p) {
    page(L, p); if (p.t < 0) return;
    const k = clamp(p.t / p.air, 0, 1), x = lerp(p.x0, p.x1, k), y = lerp(p.y0, p.y1, k), u = lerp(p.u0, p.u1, k) + Math.sin(k * Math.PI) * 10, [X, Y] = mgScr(x, y, u);
    L.dot(X - 2, Y - 7, mgI(MG_ICE1.snow, 0.75)); L.dot(X + 2, Y - 6, mgI(MG_ICE1.frost, 0.75)); L.dot(X + 3, Y - 3, mgI(MG_ICE1.ice, 0.75));
    for (let j = 1; j < 6; j++) { const kb = clamp((p.t - j * 0.02) / p.air, 0, 1), [BX, BY] = mgScr(lerp(p.x0, p.x1, kb), lerp(p.y0, p.y1, kb), lerp(p.u0, p.u1, kb) + Math.sin(kb * Math.PI) * 10); L.dot(BX, BY - 3, mgI(MG_ICE1.frost, 0.5 - j * 0.08)); }
  };
}

// ---- drawing
function mgStarDraw(L, q) {
  const P = q.pal, k = q.t / q.life, [X, Y] = mgScr(q.x, q.y, q.u), Lm = 15 * q.s * ART_S, c = Math.cos(q.ang), s = Math.sin(q.ang);
  if (k < 0.35) {
    const g = smooth(k / 0.35), l = Lm * (0.4 + 0.6 * g);
    for (const [dx, dy, m] of [[c, s, 1], [-c, -s, 1], [-s, c, 0.5], [s, -c, 0.5]]) {
      const len = l * m;
      for (let j = 0; j < len; j++) { const f = j / len, x = Math.round(X + dx * j), y = Math.round(Y + dy * j); L.dot(x, y, mgI(f < 0.5 ? P.snow : P.frost)); if (f < 0.6) { L.dot(x - Math.round(dy), y + Math.round(dx), mgI(P.ice, 0.75)); L.dot(x + Math.round(dy), y - Math.round(dx), mgI(P.ice, 0.75)); } }
    }
    L.oval(X, Y, 2.5 * q.s, 2.5 * q.s, mgI(P.snow));
  } else {
    const f = (k - 0.35) / 0.65;
    for (let i = 0; i < 7; i++) { const a = q.ang + i / 7 * TAU + 0.2, r0 = Lm * (0.4 + f * 0.9), len = Lm * 0.5 * (1 - f); for (let j = 0; j < len; j++) L.dot(Math.round(X + Math.cos(a) * (r0 + j)), Math.round(Y + Math.sin(a) * (r0 + j) * 0.8), mgI(j < len * 0.4 ? P.snow : P.ice, 1 - f)); }
  }
}
function mgGrooveDraw(L, q) {
  const P = q.pal, [X0, Y0] = mgScr(q.x0, q.y0), [X1, Y1] = mgScr(q.x1, q.y1), g = smooth(Math.min(1, q.t / q.grow)), k = q.t / q.life, n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) * g);
  const col = k < 0.15 ? P.snow : k < 0.35 ? P.frost : k < 0.6 ? P.ice : P.glac, a = 1 - smooth(clamp((k - 0.7) / 0.3, 0, 1)), D = Math.hypot(X1 - X0, Y1 - Y0) || 1;
  for (let i = 0; i < n; i++) {
    const f = i / D, x = Math.round(X0 + (X1 - X0) * f + (hash2(i >> 2, q.seed | 0) - 0.5) * 1.5), y = Math.round(Y0 + (Y1 - Y0) * f);
    // it closes from its tips as it goes
    if (k > 0.6 && Math.abs(f - 0.5) > 0.5 - (1 - k) * 1.2) continue;
    L.dot(x, y, mgI(P.ink, a * 0.75)); L.dot(x, y + 1, mgI(P.ink, a * 0.5)); L.dot(x, y - 1, mgI(col, a));
  }
}
function mgTornadoDraw(L, q) {
  const P = q.pal, [X, Y] = mgScr(q.x, q.y), H = q.h * ART_S * Math.min(1, q.t / 0.4) * Math.min(1, (q.life - q.t) / 0.4), R = q.r * ART_S, s = q.seed | 0;
  // twisted bands of snow wound round a funnel: each row has three bands at their own turn, the silhouette inked
  for (let j = 0; j < H; j++) {
    const h = j / H, rr = R * (0.22 + 0.78 * Math.pow(h, 0.75)), sway = Math.sin(j * 0.045 + q.t * 3 + s) * 5 * h, cy = Y - j;
    const n = Math.max(6, Math.ceil(rr * 3.2));
    const ragL = hash2(j >> 1, s, 1) * 3, ragR = hash2(j >> 1, s, 2) * 3;
    if (hash2(j >> 2, s, 6) < 0.7) { L.dot(Math.round(X + sway - rr - 1 - ragL), cy, mgI(P.ink, 0.5)); L.dot(Math.round(X + sway + rr + 1 + ragR), cy, mgI(P.ink, 0.5)); }
    for (let k = 0; k < 4; k++) {
      const row = j + Math.floor(q.t * 30) * 0, hk = hash2(Math.floor(j / 3), k, s + Math.floor(q.t * 8));
      if (hk < 0.3) continue;
      const a0 = q.t * (11 - h * 5) + j * (0.12 + k * 0.05) + k * 1.57 + hk * 2;
      for (let i = 0; i < n * (0.06 + hk * 0.22); i++) {
        const a = a0 + i / n * TAU, c = Math.cos(a), sn = Math.sin(a), front = sn > 0;
        const col = front ? (Math.abs(c) < 0.35 ? P.snow : Math.abs(c) < 0.75 ? P.frost : P.ice) : P.glac;
        L.dot(Math.round(X + sway + c * rr * (0.85 + hk * 0.25)), Math.round(cy + sn * rr * 0.28), mgI(col, front ? (hk > 0.7 ? 1 : 0.75) : 0.5));
      }
    }
  }
  // the dark eye at the top and shards flung round its rim
  L.oval(X + Math.sin(H * 0.045 + q.t * 3 + s) * 5, Y - H, R * 0.9, R * 0.25, mgI(P.deep, 0.75));
  for (let i = 0; i < 8; i++) { const a = q.t * 6 + i / 8 * TAU, h = 0.3 + hash2(i, s) * 0.7, rr = R * (0.3 + h) * 1.15, x = Math.round(X + Math.cos(a) * rr), y = Math.round(Y - H * h + Math.sin(a) * rr * 0.28); if (Math.sin(a) > -0.2) { L.dot(x, y, mgI(P.snow)); L.dot(x + 1, y, mgI(P.ice)); L.dot(x, y + 1, mgI(P.glac)); } }
}
function mgSwordAt(q) {
  const K = q.keys; let i = 0; while (i < K.length - 2 && q.t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1] || a, f = b === a ? 0 : smooth(clamp((q.t - a.t) / (b.t - a.t), 0, 1)), o = {};
  for (const n of ['x', 'y', 'u', 'a', 'p', 'len', 'w', 'al']) o[n] = lerp(a[n] ?? 0, b[n] ?? a[n] ?? 0, f);
  return o;
}
function mgSwordDraw(L, q) {
  const k = mgSwordAt(q); if (k.al < 0.12) return;
  const P = q.pal, cp = Math.cos(k.p), at = f => mgScr(k.x + Math.cos(k.a) * cp * k.len * f, k.y + Math.sin(k.a) * cp * k.len * f, k.u + Math.sin(k.p) * k.len * f);
  const [HX, HY] = at(0), [TX, TY] = at(1), dx = TX - HX, dy = TY - HY, D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, nx = -uy, ny = ux;
  const W = k.w * ART_S / 2, a = k.al, G = at(0.1), S = at(0.86);
  const l0 = [G[0] + nx * W, G[1] + ny * W], r0 = [G[0] - nx * W, G[1] - ny * W], l1 = [S[0] + nx * W * 0.85, S[1] + ny * W * 0.85], r1 = [S[0] - nx * W * 0.85, S[1] - ny * W * 0.85], tp = [TX, TY], m0 = [G[0], G[1]], m1 = [S[0], S[1]];
  const grow = (pts, e) => pts.map(p => [p[0] + (p[0] - (HX + TX) / 2) * 0 + Math.sign(p[0] - G[0]) * 0, p[1]]).map((p, i) => p);
  // outline, then the two faces of the blade, an edge of white and a dark fuller with runes
  L.poly([[l0[0] + nx * 1.5, l0[1] + ny * 1.5], [l1[0] + nx * 1.5, l1[1] + ny * 1.5], [tp[0] + ux * 2, tp[1] + uy * 2], [r1[0] - nx * 1.5, r1[1] - ny * 1.5], [r0[0] - nx * 1.5, r0[1] - ny * 1.5]], mgI(P.ink, a * 0.75));
  L.poly([l0, l1, tp, m1, m0], mgI(P.frost, a));
  L.poly([m0, m1, tp, r1, r0], mgI(P.glac, a));
  L.poly([[lerp(l0[0], m0[0], 0.5), lerp(l0[1], m0[1], 0.5)], [lerp(l1[0], m1[0], 0.5), lerp(l1[1], m1[1], 0.5)], m1, m0], mgI(P.ice, a));
  L.line(Math.round(l0[0]), Math.round(l0[1]), Math.round(l1[0]), Math.round(l1[1]), mgI(P.snow, a)); L.line(Math.round(l1[0]), Math.round(l1[1]), Math.round(tp[0]), Math.round(tp[1]), mgI(P.snow, a));
  const F0 = at(0.14), F1 = at(0.7); L.line(Math.round(F0[0]), Math.round(F0[1]), Math.round(F1[0]), Math.round(F1[1]), mgI(P.deep, a));
  for (let i = 0; i < 8; i++) { const R = at(0.18 + i * 0.065); L.dot(Math.round(R[0] + nx), Math.round(R[1] + ny), mgI(P.snow, a * (i % 2 ? 0.75 : 1))); }
  // the guard and the grip
  const gw = W * 2.6; for (let j = -1; j <= 1; j++) L.line(Math.round(G[0] + nx * gw + ux * j), Math.round(G[1] + ny * gw + uy * j), Math.round(G[0] - nx * gw + ux * j), Math.round(G[1] - ny * gw + uy * j), mgI(j < 0 ? P.snow : j ? P.deep : P.ice, a));
  const B = at(-0.12); mgCap(L, HX, HY, B[0], B[1], 2.2, 2.6, mgI(P.deep, a)); L.oval(B[0], B[1], 3, 3, mgI(P.frost, a));
}
function mgOrbitPos(q, i, dt = 0) {
  const c = q.c(), t = q.t + dt, r = (typeof q.r === 'function' ? q.r(t) : q.r) * Math.min(1, t / q.grow + 0.3), a = i / q.n * TAU + t * q.spin;
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, u: (c.u || 0) + q.u + Math.sin(a * 2 + t) * 6 };
}
function mgWaveDraw(L, q) {
  const P = q.pal, k = Math.min(1, q.t / q.dur), d = lerp(q.from, q.to, k), c = Math.cos(q.ang), s = Math.sin(q.ang), fade = q.t > q.dur ? 1 - (q.t - q.dur) / 0.2 : 1, step = 1 / ART_S, sd = q.seed | 0;
  for (let w = -q.span / 2; w <= q.span / 2; w += step) {
    if (q.gaps.some(([a, b]) => w > a && w < b)) continue;
    const i = Math.round(w * ART_S), x = q.x + c * d - s * w, y = q.y + s * d + c * w, [X, Y] = mgScr(x, y);
    const h = Math.round((q.h * (0.6 + hash2(i >> 1, sd) * 0.5) + Math.sin(i * 0.3 + q.t * 14) * 4) * ART_S * fade);
    L.dot(X, Y - h - 1, mgI(P.ink, 0.5 * fade));
    for (let j = 0; j <= h; j++) { const f = j / h, col = f > 0.8 ? P.snow : f > 0.5 ? P.frost : f > 0.2 ? P.ice : P.glac; if (f < 0.5 && hash2(i, j, sd) < 0.3) continue; L.dot(X, Y - j, mgI(col, fade * (f > 0.2 ? 1 : 0.75))); }
  }
}
