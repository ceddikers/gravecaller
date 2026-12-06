'use strict';
// The void tears Vorn's swords come out of (plan 16, section 1). The user (2026-12-07): "make the void opening for the
// sword be super intense and cool, put a lot of work into those". So a tear isn't just a red eye that opens. It goes:
//   crack   a white-hot hairline splits across the air from the middle out, and branches (the air is breaking)
//   rip     it tears open past its full width and settles back: jagged lips, a white flash streak along it, and a
//           shockwave ring; the light round it dims, as if the tear drinks it
//   open    inside is a deep void that turns: embers spiral down into it, further than it looks. Motes and dust are
//           pulled in from round it, red lightning crawls off the lips, the lower lip drips blood, the upper lip burns
//           with black flame, and the lips are lined white-hot with little teeth
//   shut    the lips slam shut: a ring that falls in on itself, a snap of light, feathers and ash thrown out, and a
//           red scar left in the air that flickers out
// Everything is drawn in art pixels; only the light round it is soft. Loaded after demon-arsenal.js (it replaces how
// DmArms opens, steps and draws its tears).

const VT = {
  void: packRGB(2, 0, 3, 255), void2: packRGB(9, 1, 8, 255), void3: packRGB(22, 3, 14, 255),
  red: packRGB(255, 42, 58, 255), deep: packRGB(110, 10, 24, 255), dim: packRGB(122, 14, 28, 255),
  hot: packRGB(255, 208, 196, 255), white: packRGB(255, 246, 240, 255), pale: packRGB(255, 150, 140, 255),
  blood: packRGB(150, 8, 22, 255), clot: packRGB(70, 4, 12, 255),
};
const vtA = (c, a) => ((c & 0x00ffffff) | (Math.round(clamp(a, 0, 1) * 255) << 24)) >>> 0;
const vtBack = x => { const c1 = 2.1, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const VT_N = 22;

// a new tear: as before (p, ang, len, open, shut), and big: a size for the larger ones
DmArms.prototype.tear = function (p, o = {}) {
  const len = o.len || 46, open = o.open || 0.24, shut = o.shut || 0.9, big = o.big || 1;
  const hl = len * ART_S * 0.5 / 1.6 * big, q = {
    x: p.x, y: p.y, u: p.u || 0, ang: o.ang === undefined ? rand(-0.5, 0.5) : o.ang, len, open, shut, t: 0, life: shut + 0.14 + 0.5, k: 0,
    hl, w: clamp(hl * 0.62, 4, 16), crackAt: open * 0.42,
    jagU: [...Array(VT_N + 1)].map(() => rand(-0.4, 0.4)), jagL: [...Array(VT_N + 1)].map(() => rand(-0.4, 0.4)),
    zig: [...Array(VT_N + 1)].map(() => Math.round(rand(-1.2, 1.2))),
    br: [...Array(4)].map(() => ({ a: rand(-0.75, 0.75), len: rand(3, 7), ang: rand(0.5, 1.2) * (Math.random() < 0.5 ? -1 : 1), zz: rand(-1, 1) })),
    emb: [...Array(16)].map(() => ({ th: rand(TAU), r: rand(0.1, 1), sp: rand(2.5, 5.5), big: Math.random() < 0.25 })),
    motes: [], arcs: [], drips: [], flash: 0, wave: -1, fall: -1, scar: -1, ripped: false, snapped: false,
  };
  this.tears.push(q);
  return q;
};

// width of the opening at a sample (i of VT_N), above (up) or below the line, in art pixels
DmArms.prototype.tearW = function (q, i, up) {
  const a = -1 + 2 * i / VT_N, base = Math.pow(Math.max(0, 1 - a * a), 0.6), j = (up ? q.jagU : q.jagL)[i];
  const fl = 1 + j * 0.55 * (0.85 + 0.15 * Math.sin(q.t * 24 + i * 1.7));
  return base * q.w * q.k * fl * (up ? 1 : 1.15);
};

DmArms.prototype.stepTears = function (dt) {
  const T = this.T;
  for (const q of this.tears) {
    q.t += dt;
    // how open it is: nothing while it cracks, then torn open past full and settling, then slammed shut
    const ko = q.t < q.crackAt ? 0 : vtBack(clamp((q.t - q.crackAt) / (q.open - q.crackAt), 0, 1));
    const ks = q.t < q.shut ? 1 : 1 - Math.pow(clamp((q.t - q.shut) / 0.14, 0, 1), 2);
    q.k = Math.max(0, ko * ks);
    const c = Math.cos(q.ang), s = Math.sin(q.ang), hl = q.hl;
    if (!q.ripped && q.t >= q.crackAt) {
      q.ripped = true; q.flash = 1; q.wave = 0;
      if (T.real) dmShake(T, 1.5, 0.12);
      for (let i = 0; i < 4; i++) this.arc(q);
    }
    if (!q.snapped && q.t >= q.shut + 0.14) {
      q.snapped = true; q.fall = 0; q.scar = 0; q.flash = 0.7;
      if (T.real) dmSnd(T, 'dmTearShut', 0.7);
      T.fx.burst(q.x, q.y, q.u, 8, 0.6);
      if (T.aura) for (let i = 0; i < 5; i++) { const a = rand(TAU); T.aura.f.push({ x: q.x + rand(-6, 6), y: q.y + rand(-3, 3), u: Math.max(6, q.u + rand(-4, 4)), vx: Math.cos(a) * rand(60, 140), vy: Math.sin(a) * rand(30, 70), drag: 2.5, t: 0, life: rand(1.2, 2), a: rand(TAU), spin: rand(-8, 8), seed: rand(9) }); T.aura.a.push({ x: q.x, y: q.y, u: q.u, vx: rand(-40, 40), vy: rand(-20, 20), vu: rand(40, 120), t: 0, life: rand(0.6, 1.1), seed: rand(9) }); }
    }
    q.flash = Math.max(0, q.flash - dt / 0.16);
    if (q.wave >= 0) q.wave += dt; if (q.fall >= 0) q.fall += dt; if (q.scar >= 0) q.scar += dt;
    // the air pulled in from round it (art pixels from its middle)
    if (q.t < q.shut) {
      const n = Math.random() < dt * 70 ? 1 : 0;
      for (let i = 0; i < n; i++) { const a = rand(TAU), r = rand(1.5, 2.5) * hl; q.motes.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.65, v: rand(10, 30), t: 0, red: Math.random() < 0.5 }); }
    }
    for (const m of q.motes) { m.t += dt; m.v += 520 * dt; const d = Math.hypot(m.x, m.y) || 1; m.px = m.x; m.py = m.y; m.x -= m.x / d * m.v * dt; m.y -= m.y / d * m.v * dt; if (d < 2) m.t = 9; }
    q.motes = q.motes.filter(m => m.t < 1.2);
    // red lightning crawling off the lips
    if (q.k > 0.5 && Math.random() < dt * 14) this.arc(q);
    for (const a of q.arcs) a.t += dt;
    q.arcs = q.arcs.filter(a => a.t < a.life);
    // blood off the lower lip
    if (q.k > 0.6 && q.t < q.shut && Math.random() < dt * 12) { const i = Math.floor(rand(4, VT_N - 4)), a = (-1 + 2 * i / VT_N) * hl, b = this.tearW(q, i, false); q.drips.push({ x: c * a - s * b, y: s * a + c * b, vy: rand(4, 14), vx: rand(-3, 3), t: 0, life: rand(0.45, 0.7) }); }
    for (const d of q.drips) { d.t += dt; d.vy += 240 * dt; d.py = d.y; d.x += d.vx * dt; d.y += d.vy * dt; }
    q.drips = q.drips.filter(d => d.t < d.life);
    // the void turns: embers spiral down into it
    for (const e of q.emb) { e.th += e.sp * dt; e.r -= dt * 0.55; if (e.r < 0.05) { e.r = 1; e.th = rand(TAU); } }
    // black flame off the upper lip
    if (q.k > 0.3 && Math.random() < dt * 45) { const a = rand(-0.8, 0.8) * q.len * 0.5; T.fx.flame(q.x + Math.cos(q.ang) * a, q.y, q.u + rand(0, 4), 0.55); }
  }
  this.tears = this.tears.filter(q => q.t < q.life);
};
// one arc of lightning, from a point on a lip outward
DmArms.prototype.arc = function (q) {
  const i = Math.floor(rand(2, VT_N - 1)), up = Math.random() < 0.5, a = (-1 + 2 * i / VT_N) * q.hl, b = (up ? -1 : 1) * this.tearW(q, i, up);
  const c = Math.cos(q.ang), s = Math.sin(q.ang), nx = -s * (up ? -1 : 1), ny = c * (up ? -1 : 1);
  let x = c * a - s * b, y = s * a + c * b, d = Math.atan2(ny, nx) + rand(-0.6, 0.6);
  const pts = [[x, y]];
  for (let k = 0; k < 3 + Math.floor(rand(3)); k++) { d += rand(-0.9, 0.9); const L = rand(2, 4); x += Math.cos(d) * L; y += Math.sin(d) * L; pts.push([x, y]); }
  q.arcs.push({ pts, t: 0, life: rand(0.06, 0.12) });
};

DmArms.prototype.drawTears = function (g, front = true) {
  const T = this.T, mine = this.tears.filter(q => (q.y > T.y + 4) === front);
  if (!mine.length) return;
  // soft light round it (under the void, so the void stays black)
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const q of mine) {
    const X = scrX(q.x, q.y), Y = scrY(q.x, q.y, q.u), r = q.len * 0.7;
    if (q.k > 0) glow(g, X, Y, r, '#c01a2a', 0.26 * Math.min(1.2, q.k));
    if (q.flash > 0) glow(g, X, Y, r * 1.3, '#ff6a6a', 0.3 * q.flash);
    if (q.t < q.crackAt) glow(g, X, Y, r * 0.6, '#ffd0c4', 0.25 * q.t / q.crackAt);
  }
  g.restore();
  const L = PixLayer.begin(g), Lx = [];
  for (const q of mine) {
    const [cx, cy] = dmAuPx(q.x, q.y, q.u), c = Math.cos(q.ang), s = Math.sin(q.ang), hl = q.hl;
    const P = (a, b) => [Math.round(cx + c * a - s * b), Math.round(cy + s * a + c * b)];
    const live = q.t < q.shut + 0.14;
    // the light round it dims, as if the tear drinks it (dithered)
    if (live && q.k > 0.05) {
      const RX = hl * 1.5, RY = q.w * 2.4 + 5, a0 = 0.32 * Math.min(1, q.k);
      for (let y = -RY; y <= RY; y++) for (let x = -RX; x <= RX; x++) {
        const e = (x * x) / (RX * RX) + (y * y) / (RY * RY); if (e > 1 || ((x + y) & 1)) continue;
        const [X, Y] = P(x, y); L.dot(X, Y, vtA(VT.void, a0 * (1 - e)));
      }
    }
    // the void: three depths, and embers spiralling down into it
    if (live && q.k > 0.08) {
      const ring = (f, col) => {
        const pts = [];
        for (let i = 0; i <= VT_N; i++) pts.push(P((-1 + 2 * i / VT_N) * hl, -this.tearW(q, i, true) * f));
        for (let i = VT_N; i >= 0; i--) pts.push(P((-1 + 2 * i / VT_N) * hl, this.tearW(q, i, false) * f));
        L.poly(pts, col); return pts;
      };
      const outer = ring(1, VT.void3); ring(0.82, VT.void2); ring(0.6, VT.void);
      const mid = this.tearW(q, VT_N / 2, true);
      for (const e of q.emb) {
        const a = Math.cos(e.th) * e.r * hl * 0.8, b = Math.sin(e.th) * e.r * mid * 0.75, i = Math.round((a / hl + 1) * VT_N / 2);
        if (i < 0 || i > VT_N || Math.abs(b) > this.tearW(q, i, b < 0) * 0.85) continue;
        const [X, Y] = P(a, b); L.dot(X, Y, e.r > 0.55 ? VT.dim : e.big ? VT.pale : VT.red);
      }
      // the lips: white-hot just after the rip, red after; a dark red beyond them, white-hot lining and teeth inside
      const fresh = q.t - q.crackAt < 0.1, lip = fresh ? VT.white : VT.red;
      for (const up of [true, false]) {
        const sg = up ? -1 : 1;
        for (let i = 0; i < VT_N; i++) {
          const a0 = (-1 + 2 * i / VT_N) * hl, a1 = (-1 + 2 * (i + 1) / VT_N) * hl, w0 = this.tearW(q, i, up), w1 = this.tearW(q, i + 1, up);
          const A = P(a0, sg * w0), B = P(a1, sg * w1), A2 = P(a0, sg * (w0 + 1)), B2 = P(a1, sg * (w1 + 1));
          if (w0 > 1.2) L.line(A2[0], A2[1], B2[0], B2[1], VT.deep);
          L.line(A[0], A[1], B[0], B[1], lip);
          const mid = Math.abs(-1 + 2 * i / VT_N) < 0.65;
          if (up && mid && w0 > 2.4) { const C = P(a0, sg * (w0 - 1)), D = P(a1, sg * (w1 - 1)); L.line(C[0], C[1], D[0], D[1], VT.hot); }
          if (w0 > 3 && (up ? q.jagU : q.jagL)[i] > 0.3) { const C = P(a0, sg * w0), D = P(a0 + rand(-0.4, 0.4), sg * (w0 - 2.2)); L.line(C[0], C[1], D[0], D[1], VT.pale); }
        }
      }
      void outer;
    }
    // blood dropping off the lower lip
    for (const d of q.drips) { const X = Math.round(cx + d.x), Y = Math.round(cy + d.y); L.dot(X, Y, VT.blood); L.dot(X, Y - 1, VT.clot); if (d.vy > 60) L.dot(X, Y - 2, vtA(VT.clot, 0.6)); }
    Lx.push([q, cx, cy, c, s, P]);
  }
  L.end();
  // the light: cracks, lightning, motes, the flash, the rings, the scar
  const G2 = PixLayer.begin(g);
  for (const [q, cx, cy, c, s, P] of Lx) {
    const hl = q.hl;
    // the crack: a jagged hairline out from the middle, and branches off it
    if (q.t < q.crackAt + 0.05) {
      const k = smooth(clamp(q.t / q.crackAt, 0, 1)), n = VT_N;
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const a = -1 + 2 * i / n; if (Math.abs(a) > k) { prev = null; continue; }
        const p = P(a * hl, q.zig[i]); if (prev) G2.line(prev[0], prev[1], p[0], p[1], Math.abs(a) > k - 0.15 ? VT.hot : VT.white); prev = p;
      }
      for (const b of q.br) if (Math.abs(b.a) < k * 0.9) {
        const o = P(b.a * hl, 0), L2 = b.len * smooth(clamp((k - Math.abs(b.a)) * 3, 0, 1)), ang = q.ang + b.ang;
        const m = [Math.round(o[0] + Math.cos(ang) * L2 * 0.5 + b.zz), Math.round(o[1] + Math.sin(ang) * L2 * 0.5)], e = [Math.round(o[0] + Math.cos(ang) * L2), Math.round(o[1] + Math.sin(ang) * L2)];
        G2.line(o[0], o[1], m[0], m[1], VT.pale); G2.line(m[0], m[1], e[0], e[1], VT.red);
      }
    }
    // lightning
    for (const a of q.arcs) {
      const col = a.t < a.life * 0.3 ? VT.hot : VT.red;
      for (let i = 0; i < a.pts.length - 1; i++) G2.line(Math.round(cx + a.pts[i][0]), Math.round(cy + a.pts[i][1]), Math.round(cx + a.pts[i + 1][0]), Math.round(cy + a.pts[i + 1][1]), col);
    }
    // the air pulled in: short streaks toward it
    for (const m of q.motes) if (m.px !== undefined) G2.line(Math.round(cx + m.px), Math.round(cy + m.py), Math.round(cx + m.x), Math.round(cy + m.y), vtA(m.red ? VT.red : VT.pale, Math.min(1, m.t * 4) * 0.8));
    // the flash: a streak of light along the tear, far past its ends
    if (q.flash > 0) {
      const f = q.flash, ext = hl * (1.6 + 2.6 * (1 - f));
      const A = P(-ext, 0), B = P(ext, 0); G2.line(A[0], A[1], B[0], B[1], vtA(VT.white, f));
      const A1 = P(-ext * 0.7, -1), B1 = P(ext * 0.7, -1), A2 = P(-ext * 0.7, 1), B2 = P(ext * 0.7, 1);
      G2.line(A1[0], A1[1], B1[0], B1[1], vtA(VT.red, f)); G2.line(A2[0], A2[1], B2[0], B2[1], vtA(VT.red, f));
      const C1 = P(0, -ext * 0.35), C2 = P(0, ext * 0.35); G2.line(C1[0], C1[1], C2[0], C2[1], vtA(VT.pale, f * 0.7));
    }
    // a shockwave out when it rips; a ring falling in when it shuts
    const oval = (r, ry, col, a) => { for (let i = 0; i < 56; i++) { const t = i / 56 * TAU; G2.dot(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * ry), vtA(col, a)); } };
    if (q.wave >= 0 && q.wave < 0.3) { const k = q.wave / 0.3, e = 1 - Math.pow(1 - k, 2); oval(hl * (0.8 + 2.2 * e), (q.w + 2) * (1 + 3 * e), VT.red, 1 - k); oval(hl * (0.6 + 1.6 * e), (q.w + 1) * (1 + 2.2 * e), VT.pale, (1 - k) * 0.6); }
    if (q.fall >= 0 && q.fall < 0.18) { const k = q.fall / 0.18; oval(hl * 1.8 * (1 - k * k), (q.w + 4) * (1 - k * k), VT.hot, 1 - k * 0.5); }
    // the scar: a red line left in the air that flickers out
    if (q.scar >= 0 && q.scar < 0.45) {
      const k = q.scar / 0.45; if (Math.floor(q.scar * 34) % 3 !== 2) {
        let prev = null;
        for (let i = 0; i <= VT_N; i++) { const a = -1 + 2 * i / VT_N; if (Math.abs(a) > 1 - k * 0.8) { prev = null; continue; } const p = P(a * hl, q.zig[i]); if (prev) G2.line(prev[0], prev[1], p[0], p[1], k < 0.35 ? VT.red : VT.deep); prev = p; }
      }
    }
  }
  G2.end('lighter');
};

// the tears are a little bigger now, stay open a moment longer, and every one makes its sound
{
  const call0 = DmArms.prototype.call;
  DmArms.prototype.call = function (id, p, d, o = {}) {
    const w = call0.call(this, id, p, d, o), q = this.tears[this.tears.length - 1];
    if (q && (o.emerge === undefined || o.emerge > 0.01)) {
      const big = o.bigTear || 2.4; q.hl *= big; q.w = clamp(q.hl * 0.46, 4, 16); q.shut += 0.12; q.life += 0.12;
      if (this.T.real) dmSnd(this.T, 'dmTear');
    }
    return w;
  };
}
