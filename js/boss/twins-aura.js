'use strict';
// Hale and Hollow's auras, and the axe really smashing the stones (a concept, tools/ only).
//
// THE AURAS (after Artorias: a dark smoke that pours up off the whole body, thickest at the shoulders and the weapon,
// trailing behind when he moves). Each brother sheds tongues of near-black smoke with his own colour only on the edge and
// low in the heart (the black-flame recipe the user approved), a few motes, and a soft light of the same colour:
// - Hale: RUST. Smoke edged in rust red going to ember orange; motes smoulder off the axe head.
// - Hollow: VERDIGRIS (what copper rots to, rust's other colour). Smoke edged in green going to pale jade.
// It burns harder while a warning is up. Pixel art: whole pixels, quarter steps; only the light is soft.
//
// THE SMASH (TwFX.impact calls TwSmash.hit): the stones give way where the axe lands.
// - a crater: a dark pit with a lit far wall and a broken lip, embers of his colour glowing in it, cooling in steps;
// - slabs of flagstone flipped up round it that fall back and lie tilted;
// - lumps of stone thrown out that tumble, bounce once and lie;
// - a flash of light at the moment of contact, and his aura bursting up out of the crack.

const TW_AURA = {
  hale: { core: ['#0b0504', '#1a0907'], edge: ['#52160a', '#962e10', '#e0622a', '#ffbc78'], lamp: [255, 140, 80], glow: '#c04a1c' },
  hollow: { core: ['#030907', '#07130e'], edge: ['#0f3a28', '#1f744e', '#4cb882', '#c0f4d0'], lamp: [130, 235, 175], glow: '#2a9a64' },
};
const twPx = (x, y, u = 0) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
const twOff = T => !T || (typeof TwStage !== 'undefined' && TwStage.mid && T.y < TwStage.mid.y - 1200);

const TwAura = {
  of(T) { return T.aura || (T.aura = { p: [], e: [], acc: 0, eacc: 0, n: 0 }); },
  // where the smoke comes off him, and how much from each place
  points(T) {
    const R = T.rig, J = R.J; if (!J || !J.chest || !J.aR) return [];
    const out = [[J.aR[0], 3], [J.aL[0], 3], [J.chest, 2.2], [J.head, 1.4], [J.O, 1.2], [J.aR[1], 0.9], [J.aL[1], 0.9]];
    if (R.feet && R.feet.ft) for (const f of R.feet.ft) out.push([f, 0.5]);
    if (T.who === 'hale' && !R.noAxe && J.axe) { out.push([R.axeAt(J.axe.L / AU - 6), 2], [R.axeAt(J.axe.L / AU * 0.6), 0.8]); }
    if (T.who === 'hollow') { out.push([J.aR[2], 1.2]); if (R.hook && !R.noHook) out.push([R.hook[R.hook.length - 1], 1.4]); }
    return out;
  },
  pickPoint(L) { let s = 0; for (const [, w] of L) s += w; let r = Math.random() * s; for (const [q, w] of L) { if ((r -= w) <= 0) return q; } return L[L.length - 1][0]; },
  // one tongue of smoke, in the world (so it trails behind him as he moves)
  spawn(T, q, o = {}) {
    const S = this.of(T), vx = (T.vxs || 0) * 0.45, vy = (T.vys || 0) * 0.45, run = clamp(Math.hypot(T.vxs || 0, T.vys || 0) / 400, 0, 1);
    // (it leaves from the edge of him, out from his middle, so it shows round his outline)
    const dx = q.x - T.x, dy = q.y - T.y, dl = Math.hypot(dx, dy), ox = dl > 2 ? dx / dl : Math.cos(rand(TAU)), oy = dl > 2 ? dy / dl : Math.sin(rand(TAU)), push = o.vx === undefined ? rand(6, 14) : 0;
    S.p.push({ x: q.x + ox * push + rand(-3, 3), y: q.y + oy * push + rand(-3, 3), u: (q.u || 0) + rand(-2, 3), vx: vx + ox * rand(12, 34) + rand(-10, 10) + (o.vx || 0), vy: vy + oy * rand(8, 22) + rand(-8, 8) + (o.vy || 0), vu: rand(30, 56) * (o.up || 1),
      life: rand(0.8, 1.2) * (o.life || 1) * (1 - run * 0.5), t: 0, w: o.w || (Math.random() < 0.35 ? 5 : Math.random() < 0.6 ? 4 : 3), tr: [], next: 0, seed: rand(9),
      front: o.front !== undefined ? o.front : (q.y > T.y + 6 || Math.random() < 0.15), lit: o.lit || 0 });
  },
  ember(T, q, o = {}) {
    const S = this.of(T);
    S.e.push({ x: q.x + rand(-4, 4), y: q.y + rand(-3, 3), u: (q.u || 0) + rand(0, 4), vx: rand(-20, 20) + (o.vx || 0), vy: rand(-14, 14) + (o.vy || 0), vu: rand(40, 90) * (o.up || 1), t: 0, life: rand(0.5, 1.0), seed: rand(9) });
  },
  // the aura flaring out of something he hit (or out of him)
  burst(T, x, y, n = 14, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), v = rand(40, 130) * (o.out || 1);
      this.spawn(T, { x, y, u: rand(0, 6) }, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, up: rand(1.3, 2.1), w: 4, life: rand(0.6, 0.9), front: Math.sin(a) > 0, lit: 1 });
    }
    for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(30, 120); this.ember(T, { x, y, u: 4 }, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, up: rand(1.6, 3) }); }
  },
  step(T, dt) {
    const S = this.of(T);
    if (twOff(T) || T.alpha < 1) { S.p.length = 0; S.e.length = 0; S.warm = 0; return; }
    // (already burning when he comes on: a second of it run at once)
    if (!S.warm) { S.warm = 1; for (let i = 0; i < 30; i++) this.step(T, 1 / 30); }
    const lit = T.litOn ? 1 : 0, L = this.points(T);
    if (L.length) {
      S.acc += dt * twV(36 + lit * 26, 0.3); while (S.acc >= 1) { S.acc -= 1; this.spawn(T, this.pickPoint(L), { lit }); }
      S.eacc += dt * twV(5 + lit * 12, 0.8);
      while (S.eacc >= 1) { S.eacc -= 1; const R = T.rig, J = R.J; const q = T.who === 'hale' && !R.noAxe && J.axe && Math.random() < 0.65 ? R.axeAt(J.axe.L / AU - rand(2, 14), rand(-4, 8)) : this.pickPoint(L); this.ember(T, q); }
    }
    for (const q of S.p) {
      q.t += dt;
      // it rises faster as it goes, curls side to side, and loses what it took from his movement
      const d = Math.exp(-1.8 * dt);
      q.vx = q.vx * d + Math.sin(q.t * 5 + q.seed) * 70 * dt; q.vy = q.vy * d + Math.cos(q.t * 5 + q.seed * 1.3) * 26 * dt; q.vu = q.vu * Math.exp(-0.8 * dt) + 34 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.u += q.vu * dt;
      if (q.t >= q.next) { q.next = q.t + 0.04; q.tr.push({ x: q.x, y: q.y, u: q.u }); if (q.tr.length > 14) q.tr.shift(); }
    }
    S.p = S.p.filter(q => q.t < q.life);
    for (const q of S.e) { q.t += dt; q.vx *= Math.exp(-2 * dt); q.vy *= Math.exp(-2 * dt); q.vu = q.vu * Math.exp(-1.2 * dt) + 10 * dt; q.x += (q.vx + Math.sin(q.t * 9 + q.seed) * 12) * dt; q.y += q.vy * dt; q.u += q.vu * dt; }
    S.e = S.e.filter(q => q.t < q.life);
  },
  // behind him (front=false) and in front of him (front=true)
  draw(g, T, front) {
    const S = T.aura; if (!S || twOff(T)) return;
    const A = TW_AURA[T.who];
    // the light he gives off: soft, and only behind him
    if (!front) {
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(g, scrX(T.x, T.y), scrY(T.x, T.y, (T.z || 0) + 40), 62, A.glow, 0.18 + (T.litOn ? 0.08 : 0));
      glow(g, scrX(T.x, T.y), scrY(T.x, T.y, 2), 40, A.glow, 0.08);
      g.restore();
    }
    const mine = S.p.filter(q => q.front === front && q.tr.length);
    if (mine.length) {
      // the smoke itself: near black, thick at its root and thin at its tip
      const shapes = mine.map(q => {
        const P = [...q.tr, q].map(p => twPx(p.x, p.y, p.u)), f = q.t / q.life, n = P.length;
        const W = j => Math.max(1, Math.round(q.w * (1 - f * 0.45) * (1 - (j / (n - 1)) * 0.65)));
        return { q, P, f, n, W };
      });
      const L = PixLayer.begin(g);
      for (const { P, f, n, W } of shapes) {
        let a = f < 0.45 ? 0.75 : f < 0.75 ? 0.5 : 0.25; if (front) a = Math.max(0.25, a - 0.25);
        const C0 = twPack(A.core[0], a), C1 = twPack(A.core[1], a);
        for (let j = 1; j < n; j++) { const w = W(j), h = (w - 1) >> 1; for (let o = 0; o < w; o++) L.line(P[j - 1][0] + o - h, P[j - 1][1], P[j][0] + o - h, P[j][1], o === 0 || o === w - 1 ? C0 : C1); }
      }
      L.end();
      // its colour: on the edge, and low in the heart while it is young
      const E = A.edge.map(h => twPack(h)), L2 = PixLayer.begin(g);
      for (const { q, P, f, n, W } of shapes) {
        const gl = Math.sin(Math.PI * Math.min(1, f * 1.15 + 0.08)) * (front ? 0.65 : 1) * (q.lit ? 1.15 : 1);
        for (let j = 1; j < n; j++) {
          const k = (j - 1) / (n - 1), w = W(j), h = (w - 1) >> 1, lv = Math.floor(gl * (1 - k * 0.8) * (q.lit ? 3.5 : 3.0));
          if (lv >= 1) L2.line(P[j - 1][0] - h - 1, P[j - 1][1], P[j][0] - h - 1, P[j][1], E[Math.min(3, lv) - 1]);
          if (lv >= 3) L2.line(P[j - 1][0] + w - h, P[j - 1][1], P[j][0] + w - h, P[j][1], E[Math.min(3, lv) - 2]);
          if (k < 0.3 && lv >= 3 && w >= 2) L2.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], E[Math.min(3, lv)]);
        }
        if (f < 0.3) { const [x, y] = P[n - 1]; L2.dot(x, y, E[2]); }
      }
      L2.end('lighter');
    }
    // the motes (in front of him only, so they read over his dark coat)
    if (front && S.e.length) {
      const E = A.edge.map(h => twPack(h)), L3 = PixLayer.begin(g);
      for (const q of S.e) { const f = q.t / q.life, [x, y] = twPx(q.x, q.y, q.u); if (f < 0.85 || Math.floor(q.t * 20) % 2) L3.dot(x, y, E[f < 0.3 ? 3 : f < 0.65 ? 2 : 1]); }
      L3.end('lighter');
    }
  },
};

// ---------------------------------------------------------------- the stones giving way
const TW_STONE = { pit: '#0e0a09', wallD: '#221e1b', wallL: '#56504a', lip: '#857e75', top: '#9c958a', gap: '#181412', slab: '#6c665f', slabL: '#8f887e', side: '#2c2825', line: '#120f0d' };
const TwSmash = {
  craters: [], slabs: [], rocks: [], flashes: [], rifts: [],
  clear() { this.craters = []; this.slabs = []; this.rocks = []; this.flashes = []; this.rifts = []; },
  hit(x, y, p = 1, who = 'hale') {
    const S = typeof TwStage !== 'undefined' ? TwStage : null, T = S && S[who];
    this.flashes.push({ x, y, t: 0, life: 0.34, r: twV(26 + p * 14, 0.4), who });
    if (p >= 0.8) this.crater(x, y, twV(13 + p * 10, 0.25), who, p);
    // flagstones flipped up round the crater, tipping on their inner edge
    const ns = twN(p >= 1.6 ? 5 : p >= 1.1 ? 4 : p >= 0.8 ? 2 : 0, 0.3), a0 = rand(TAU);
    for (let i = 0; i < ns; i++) {
      const a = a0 + i / ns * TAU + rand(-0.3, 0.3), d = twV(13 + p * 10, 0.25) * rand(1.0, 1.25);
      this.slabs.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, a, w: rand(16, 24) + p * 3, d: rand(12, 17) + p * 2, t: -rand(0, 0.04), life: 3.6, top: rand(0.75, 1.05) + p * 0.15, rest: rand(0.18, 0.42) });
    }
    // lumps of stone thrown out
    const nr = twN(3 + p * 3.5, 0.7);
    for (let i = 0; i < nr; i++) {
      const a = rand(TAU), v = rand(90, 170 + p * 50);
      this.rocks.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 5, u: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vu: rand(220, 330 + p * 40), a: rand(TAU), w: rand(-14, 14), s: Math.random() < 0.35 ? 3 : 2, t: 0, down: 0, bounced: 0, life: rand(2.2, 3) });
    }
    // his colour pours up out of the break
    if (T && !twOff(T)) TwAura.burst(T, x, y, twN(8 + p * 6), { out: twV(0.6 + p * 0.3, 0.3) });
  },
  // the pit's pixels, worked out once: a dark floor, a far wall lit and a near wall in shadow, a broken lip with gaps
  crater(x, y, r, who, p) {
    const rx = r * ART_S, ry = rx * TILT, seed = rand(99), px = [], spokes = 6 + Math.floor(rand(3));
    for (let j = Math.floor(-ry * 1.4); j <= Math.ceil(ry * 1.4); j++) for (let i = Math.floor(-rx * 1.4); i <= Math.ceil(rx * 1.4); i++) {
      const a = Math.atan2(j / ry, i / rx), d = Math.hypot(i / rx, j / ry) + (hash2(i + 99, j + 99, seed) - 0.5) * 0.16 + Math.sin(a * 5 + seed) * 0.07 + Math.sin(a * 3 - seed) * 0.05;
      if (d > 1.12) continue;
      const sec = (a + Math.PI) / TAU * spokes + seed, gap = Math.abs(sec - Math.round(sec)) < 0.045;
      let k;
      if (d < 0.5) k = 'pit';
      else if (d < 0.78) k = j < 0 ? 'wallL' : 'wallD';
      else if (d < 0.86) k = gap ? 'gap' : j < 0 ? 'wallD' : 'top';
      else k = gap ? 'gap' : (d > 1.04 ? 'line' : 'lip');
      px.push([i, j, k, d < 0.66 && hash2(i, j, seed + 7) > 0.62 ? 1 : 0]);
    }
    this.craters.push({ x, y, px, t: 0, life: 4.2, who, p });
  },
  // a gash torn open along a line (Quarter the Yard): a dark trench as wide as w, its edges ragged, lit on the far wall,
  // embers of his colour in the bottom; it opens from (x, y) outward at speed and cools behind the front, like a crater
  rift(x, y, ang, len, w, who = 'hale', o = {}) {
    const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca, st = 0.5 / ART_S, seed = rand(99), seen = new Set(), px = [];
    const [X0, Y0] = twPx(x, y), from = o.from || 0, gap = o.gap;
    const hwAt = d => w / 2 * (0.62 + 0.22 * Math.sin(d * 0.05 + seed) + 0.16 * Math.sin(d * 0.13 - seed * 2)) * Math.min(1, (d - from) / 30 + 0.3) * Math.min(1, (len - d) / 50 + 0.15);
    for (let d = from; d <= len; d += st) {
      if (gap && d > gap[0] && d < gap[1]) continue;
      const hw = hwAt(d), cx = x + ca * d, cy = y + sa * d;
      for (let q = -hw * 1.15; q <= hw * 1.15; q += st) {
        const [X, Y] = twPx(cx + nx * q, cy + ny * q), i = X - X0, j = Y - Y0, key = i * 8192 + j;
        if (seen.has(key)) continue; seen.add(key);
        const r = Math.abs(q) / hw + (hash2(i + 55, j + 55, seed) - 0.5) * 0.14, far = (ny * q) < 0;
        let k;
        if (r < 0.42) k = 'pit'; else if (r < 0.74) k = far ? 'wallL' : 'wallD'; else if (r < 0.98) k = 'lip'; else if (r < 1.1) k = 'line'; else continue;
        px.push([i, j, k, d, r < 0.36 && hash2(i, j, seed + 7) > 0.55 ? 1 : 0, r, far]);
      }
    }
    // (o.life: how long it stays open; then it grinds shut from both edges in 0.6 s)
    const life = o.life || 4;
    this.rifts.push({ x, y, px, t: 0, life: life + 0.6, shut: life, who, speed: o.speed || 1500, ang, len, from, gap, hw: w * 0.42 });
  },
  // the open trench a point is in, if any (Quarter the Yard: they can't be crossed until they shut), with which side
  // of it the point is on and how far in it is; r is the body's own size
  riftAt(x, y, r = 0) {
    for (const c of this.rifts) {
      if (c.t > c.shut + 0.3) continue;
      const ca = Math.cos(c.ang), sa = Math.sin(c.ang), dx = x - c.x, dy = y - c.y, d = dx * ca + dy * sa, q = -dx * sa + dy * ca;
      if (d < c.from || d > Math.min(c.len, c.t * c.speed) || (c.gap && d > c.gap[0] && d < c.gap[1])) continue;
      const hw = c.hw + r; if (Math.abs(q) < hw) return { c, q, hw, nx: -sa, ny: ca };
    }
    return null;
  },
  step(dt) {
    for (const c of this.craters) c.t += dt; this.craters = this.craters.filter(c => c.t < c.life);
    for (const c of this.rifts) c.t += dt; this.rifts = this.rifts.filter(c => c.t < c.life);
    for (const s of this.slabs) s.t += dt; this.slabs = this.slabs.filter(s => s.t < s.life);
    for (const f of this.flashes) f.t += dt; this.flashes = this.flashes.filter(f => f.t < f.life);
    for (const r of this.rocks) {
      r.t += dt;
      if (r.down) continue;
      r.vu -= 980 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.u += r.vu * dt; r.a += r.w * dt;
      if (r.u <= 0 && r.vu < 0) {
        r.u = 0;
        if (!r.bounced && r.vu < -150) { r.bounced = 1; r.vu *= -0.28; r.vx *= 0.5; r.vy *= 0.5; r.w *= 0.5; FX.dust(r.x, r.y, 1, null, { speed: 25, size: 5 }); }
        else { r.down = r.t; FX.dust(r.x, r.y, 1, null, { speed: 20, size: 5 }); }
      }
    }
    this.rocks = this.rocks.filter(r => r.t < r.life);
  },
  // how far a slab is tipped up: flung to its top, falls back hard, lies a little open
  tilt(s) {
    const t = s.t; if (t <= 0) return 0;
    if (t < 0.07) return s.top * smooth(t / 0.07);
    if (t < 0.3) { const k = (t - 0.07) / 0.23; return lerp(s.top, s.rest, k * k); }
    if (t < 0.38) return s.rest + Math.sin((t - 0.3) / 0.08 * Math.PI) * 0.08;
    return s.rest;
  },
  fade(t, life, tail = 1.4) { const k = (life - t) / tail; return k >= 1 ? 1 : Math.max(0.25, Math.ceil(k * 4) / 4); },
  under(g) {
    if (!this.craters.length && !this.slabs.length && !this.rifts.length) return;
    const L = PixLayer.begin(g);
    for (const c of this.rifts) {
      const [X, Y] = twPx(c.x, c.y), reach = c.t * c.speed;
      const C = {}; for (const k in TW_STONE) C[k] = twPack(TW_STONE[k], k === 'line' ? 0.75 : 1);
      // open: as cut; shutting: the walls close in from both edges (each pixel's kind worked out again against the narrower width)
      const sk = c.t > c.shut ? Math.min(1, (c.t - c.shut) / 0.6) : 0, lim = 1.1 * (1 - sk * sk * (3 - 2 * sk));
      for (const [i, j, k, d, , r, far] of c.px) {
        if (d > reach) continue;
        if (!sk) { L.dot(X + i, Y + j, C[k]); continue; }
        if (r >= lim) continue;
        const q = r / lim, kk = q < 0.42 ? 'pit' : q < 0.74 ? (far ? 'wallL' : 'wallD') : q < 0.98 ? 'lip' : 'line';
        L.dot(X + i, Y + j, C[kk]);
      }
    }
    for (const c of this.craters) {
      const [X, Y] = twPx(c.x, c.y), a = this.fade(c.t, c.life);
      const C = {}; for (const k in TW_STONE) C[k] = twPack(TW_STONE[k], k === 'line' || k === 'gap' ? a * 0.75 : a);
      for (const [i, j, k] of c.px) L.dot(X + i, Y + j, C[k]);
    }
    for (const s of this.slabs) this.drawSlab(L, s);
    L.end();
    // embers of his colour glowing down in the pit, cooling in steps
    const hotR = this.rifts.filter(c => c.t < 2.2);
    if (hotR.length) {
      const L2 = PixLayer.begin(g);
      for (const c of hotR) {
        const E = TW_AURA[c.who].edge.map(h => twPack(h)), [X, Y] = twPx(c.x, c.y);
        for (const [i, j, k, d, e] of c.px) {
          if (!e) continue; const age = c.t - d / c.speed; if (age < 0) continue;
          const st = age < 0.15 ? 3 : age < 0.45 ? 2 : age < 0.9 ? 1 : 0; if (st) L2.dot(X + i, Y + j, E[st - 1 + (st === 3 ? 0 : 0)] || E[0]);
        }
      }
      L2.end('lighter');
    }
    const hot = this.craters.filter(c => c.t < 1.2);
    if (hot.length) {
      const L2 = PixLayer.begin(g);
      for (const c of hot) {
        const E = TW_AURA[c.who].edge.map(h => twPack(h)), [X, Y] = twPx(c.x, c.y), st = c.t < 0.15 ? 3 : c.t < 0.45 ? 2 : c.t < 0.8 ? 1 : 0;
        for (const [i, j, , e] of c.px) if (e) L2.dot(X + i, Y + j, E[Math.max(0, st - (Math.abs(i) + Math.abs(j) * 2 > 9 ? 1 : 0))]);
      }
      L2.end('lighter');
    }
  },
  drawSlab(L, s) {
    const tl = this.tilt(s); if (s.t <= 0) return;
    const a = this.fade(s.t, s.life, s.tail || 1.4), nx = Math.cos(s.a), ny = Math.sin(s.a), tx = -ny, ty = nx;
    // the hinge (inner edge) stays on the floor; the outer edge rises
    const hx = s.x - nx * s.d / 2, hy = s.y - ny * s.d / 2, out = s.d * Math.cos(tl), up = s.d * Math.sin(tl);
    const c = (k, m, u) => twPx(hx + nx * k + tx * m, hy + ny * k + ty * m, u);
    const i0 = c(0, -s.w / 2, 0), i1 = c(0, s.w / 2, 0), o1 = c(out, s.w / 2, up), o0 = c(out, -s.w / 2, up);
    const th = 2;   // (its thickness, in art pixels, under the raised edge)
    L.poly([[i0[0], i0[1] + 1], [i1[0], i1[1] + 1], [o1[0], o1[1] + th], [o0[0], o0[1] + th]], twPack(TW_STONE.side, a));
    L.poly([i0, i1, o1, o0], twPack(tl > 0.5 && ny > 0 ? TW_STONE.slab : TW_STONE.slabL, a));
    L.line(o0[0], o0[1], o1[0], o1[1], twPack(TW_STONE.top, a));
    L.line(o0[0], o0[1] + th, o1[0], o1[1] + th, twPack(TW_STONE.line, a));
    L.line(i0[0], i0[1], o0[0], o0[1], twPack(TW_STONE.line, a * 0.75)); L.line(i1[0], i1[1], o1[0], o1[1], twPack(TW_STONE.line, a * 0.75));
  },
  over(g) {
    if (this.rocks.length) {
      const L = PixLayer.begin(g);
      for (const r of this.rocks) {
        const a = r.down ? this.fade(r.t, r.life, 0.8) : 1, [X, Y] = twPx(r.x, r.y, r.u), s = r.s;
        if (r.u > 1) { const [sx, sy] = twPx(r.x, r.y, 0); L.row(sx - 1, sy, s, twPack('#0c0908', 0.5)); }
        // a small tumbling lump: outline, a lit face that turns as it spins, a dark face
        const k = Math.floor(((r.a % TAU) + TAU) % TAU / TAU * 4);
        L.row(X - 1, Y - 1, s + 2, twPack(TW_STONE.line, a)); for (let j = 0; j < s; j++) L.row(X - 1, Y + j, s + 2, twPack(TW_STONE.line, a)); L.row(X - 1, Y + s, s + 2, twPack(TW_STONE.line, a));
        for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) L.dot(X + i, Y + j, twPack((i + j + k) % 4 < 2 ? TW_STONE.top : TW_STONE.slab, a));
        L.dot(X + ((k & 1) ? s - 1 : 0), Y + s - 1, twPack(TW_STONE.side, a));
      }
      L.end();
    }
    // the flash where iron meets stone, and his colour after it (light, so soft)
    if (this.flashes.length) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const f of this.flashes) {
        const k = f.t / f.life, X = scrX(f.x, f.y), Y = scrY(f.x, f.y, 6);
        if (f.t < 0.1) glow(g, X, Y, f.r * 0.8, '#fff0d8', (1 - f.t / 0.1) * 0.5);
        glow(g, X, Y, f.r * (1.4 + k * 0.8), TW_AURA[f.who].glow, (1 - k) * 0.4);
      }
      g.restore();
    }
  },
};
