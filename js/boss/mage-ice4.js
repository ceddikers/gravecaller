'use strict';
// The Archmage's ice, pass 4 (docs/plan/18 section 5d). The user: "make the ice forming come out naturally ... make it
// a natural spell creating the ice and make it look like its polished", "many things should involve ice being created,
// and ice being shattered", "mage hand looks bad, fix it so it feels part of the game", the orb "could look better",
// the beam "should move forward from the boss ... and leave the ice path", and "the same care ... into everything".
//
// - Crystals: a frost rune is written on the floor and draws the cold in (the spell is the cause); then the ice grows
//   up out of it, tip first, its fresh top white as it freezes; it settles into polished faces (a lit face, a shadowed
//   face, a specular strip, an inner facet, a glint that runs up the ridge once). No shaking, no pop.
// - Breaking: a crack runs up the crystal, then it breaks into real faceted shards that tumble, bounce, slide and melt.
//   Every shatter() throws some of these shards too.
// - The hand is cut crystal: faceted segments (a lit side and a shadow side), joints, knuckles, crystal nails; it
//   freezes into being from the wrist to the fingertips and breaks into shards when it is done.
// - The orb: a dark glass sphere, a turning crystal in it, snow wound inside, a rim of light, shards circling it; its
//   shell shatters when it bursts. It frosts the floor under it.
// - The frost beam travels: its head runs out from the hand, dips to skim the floor, and the path behind it freezes
//   and ice grows up out of it; the path then breaks from the near end outward.
// - Everything else redone the same way: cuts are solid bands of ice that break up from the tail and leave crystals on
//   the floor; sigils are written by a pen of light with real runes and ticks; columns, rings, sparks, motes and the
//   stone all drawn with the same palette and care.

const MG_RUNES = [
  ['111', '010', '111', '010', '010'], ['101', '111', '101', '001', '001'], ['110', '101', '110', '100', '111'],
  ['010', '111', '010', '101', '010'], ['111', '001', '011', '001', '111'], ['100', '110', '111', '010', '010'],
  ['011', '100', '010', '001', '110'], ['101', '010', '101', '010', '101'],
];
const MG_LT = [-0.7071, -0.7071];
const MG_STONE = { ink: [8, 8, 14], deep: [34, 34, 46], glac: [58, 60, 76], ice: [86, 88, 106], frost: [118, 120, 138], snow: [150, 152, 170], light: [150, 205, 255] };   // chips of the floor                                   // the light comes from the upper left

{
  const P = MgFx.prototype, clear = P.clear, step = P.step, ground = P.ground, over = P.over, shine = P.shine, shat = P.shatter, slash = P.slash, hand = P.hand;
  P.clear = function () { clear.call(this); this.xtals = []; this.shards = []; };

  // ---- a crystal (replaces the old spike; same options): strain is now how long its rune draws the cold in
  P.spike = function (x, y, o = {}) {
    const k = MG_VFX, a = o.lean != null ? o.lean : rand(TAU), m = o.tilt ?? rand(0.05, 0.3), sd = o.strain ?? 0.3;
    const q = { x, y, t: -(o.delay || 0), h: (o.h || 60) * k, w: (o.w || 14) * k, lx: Math.cos(a) * m, ly: Math.sin(a) * m, sd: sd < 0.07 ? 0 : sd, grow: Math.max(0.09, (o.grow || 0.11) * 1.15), hold: o.hold ?? 0.9, end: o.end || 'shatter', pal: this.pal(), seed: rand(1000) | 0, mo: 0 };
    if (this.xtals.length > 220) return q;
    this.xtals.push(q); return q;
  };
  // real shards as well as the chips
  P.shatter = function (p, n = 14, k = 1, o = {}) {
    shat.call(this, p, Math.ceil(n * 0.7), k, o);
    const pal = o.pal || this.pal(), m = Math.round(n * MG_VFX * 0.3);
    for (let i = 0; i < m; i++) this.shard({ x: p.x, y: p.y, u: (p.u || 0) + rand(0, o.hgt || 20) }, rand(2, 5) * (o.big || 1), k, pal);
  };
  P.shard = function (p, z, k = 1, pal = this.pal(), dir = null) {
    const a = dir != null ? dir + rand(-0.9, 0.9) : rand(TAU), v = rand(50, 220) * k;
    this.shards.push({ x: p.x, y: p.y, u: p.u || 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vu: rand(60, 300) * k, rot: rand(TAU), vr: rand(-14, 14), tum: rand(TAU), vt: rand(-16, 16), z, t: 0, life: rand(0.9, 1.6), pal, j: [rand(-0.5, 0.5), rand(-0.5, 0.5), rand(0.7, 1)] });
  };
  // a crystal bursts up out of the floor: chips of floor and ice thrown up, snow blasted up, a quick ring, a flash
  P.erupt = function (s) {
    const k = clamp(s.h / (60 * MG_VFX), 0.5, 2.2), n = Math.round(3 + 4 * k);
    for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(40, 150) * k; this.shards.push({ x: s.x + Math.cos(a) * s.w * 0.4, y: s.y + Math.sin(a) * s.w * 0.3, u: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vu: rand(220, 420) * Math.sqrt(k), rot: rand(TAU), vr: rand(-18, 18), tum: rand(TAU), vt: rand(-20, 20), z: rand(1.5, 3.2) * Math.sqrt(k), t: 0, life: rand(0.6, 1.0), pal: i % 3 ? MG_STONE : s.pal, j: [rand(-0.5, 0.5), rand(-0.5, 0.5), rand(0.7, 1)] }); }
    for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(30, 110); this.chunks.push({ x: s.x, y: s.y, u: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vu: rand(160, 340), t: 0, life: rand(0.4, 0.7), s: rand() < 0.5 ? 2 : 1, pal: MG_STONE }); }
    for (let i = 0; i < 3 + n; i++) this.snow.push({ x: s.x + rand(-4, 4), y: s.y + rand(-3, 3), u: rand(0, s.h * 0.4), vx: rand(-50, 50), vy: rand(-30, 30), vu: rand(160, 360) * k, t: 0, life: rand(0.35, 0.6), big: rand() < 0.5 });
    this.nova(s.x, s.y, 2, s.w * 1.4 / MG_VFX, 0.22, { w: 4, pal: s.pal });
    this.crack(s.x, s.y, s.w * 1.5, 5, s.grow + s.hold + 0.8);
    this.flashes.push({ x: s.x, y: s.y, u: 10, r: 60 + s.h, a: 0.6, t: 0, life: 0.18, col: s.pal.light });
    if (s.h > 95 && typeof Cam !== 'undefined') Cam.shake(1.5, 0.15);
  };
  // a crystal breaks: big shards from its body, chips, a puff of snow
  P.xbreak = function (s) {
    const n = 4 + Math.round(s.h / 18);
    for (let i = 0; i < n; i++) { const f = rand(0.05, 0.95); this.shard({ x: s.x + s.lx * s.h * f, y: s.y + s.ly * s.h * f, u: s.h * f }, s.w * ART_S * rand(0.28, 0.55) * (1.1 - f * 0.5), 0.9, s.pal, Math.atan2(s.ly, s.lx)); }
    shat.call(this, { x: s.x, y: s.y, u: s.h * 0.3 }, 4 + s.h / 20, 0.9, { pal: s.pal, hgt: s.h * 0.5 });
    for (let i = 0; i < 6; i++) this.snow.push({ x: s.x + rand(-8, 8), y: s.y + rand(-6, 6), u: rand(0, s.h * 0.8), vx: rand(-50, 50), vy: rand(-30, 30), vu: rand(-10, 40), t: 0, life: rand(0.5, 0.9), big: rand() < 0.4 });
    this.mist({ x: s.x, y: s.y, u: 10 }, s.w * 1.6, 2, 0.8);
  };
  // hands start on a frost rune when they rise out of the floor
  P.hand = function (keys, o = {}) {
    const q = hand.call(this, keys, o), k0 = keys[0];
    if (k0.u < 10) { this.frost(k0.x, k0.y, (k0.s || 60) * 0.9, { grow: 0.3, hold: q.life, ferns: 6 }); this.sigil(k0.x, k0.y, (k0.s || 60) * 0.35, (k0.s || 60) * 0.6, 0.25, Math.max(0.5, q.life - 0.3), { spin: 0.8 }); }
    return q;
  };
  // cuts carry their colours, and the big ones leave crystals frozen on the floor along their arc
  P.slash = function (x, y, u, a0, a1, r, o = {}) {
    slash.call(this, x, y, u, a0, a1, r, o);
    const q = this.slashes[this.slashes.length - 1]; if (q) { q.pal = this.pal(); q.seed = rand(100) | 0; }
    if ((o.w || 20) >= 24 && this.xtals.length < 160) {
      const sw = o.sweep || 0.12;
      for (let i = 0; i < 5; i++) { const f = (i + 0.5) / 5, a = lerp(a0, a1, f), rr = r * rand(0.78, 0.95); this.spike(x + Math.cos(a) * rr, y + Math.sin(a) * rr, { delay: sw * f + 0.03, strain: 0, grow: 0.07, h: rand(20, 34), w: 8, lean: a, tilt: 0.5, hold: rand(0.22, 0.4) }); }
    }
  };
  P.sigil = (s => function (...a) { const q = s.apply(this, a); q.pal = this.pal(); return q; })(P.sigil);
  // the frost beam travels when asked (travel seconds), dipping to skim the floor (dip: the share of its length)
  P.fbeam = function (x0, y0, u0, x1, y1, o = {}) { const q = { x0, y0, u0, x1, y1, u1: o.u1 ?? 8, t: 0, life: o.life || 0.8, w: (o.w || 7) * MG_VFX, pal: this.pal(), seed: rand(100), grow: o.grow || 0.07, travel: o.travel || 0, dip: o.dip || 0, lin: !!o.lin, keep: o.keep || 0, sp: 0 }; this.fbeams.push(q); return q; };

  // ---- each step
  P.step = function (dt) {
    // things that end this step (before the older steps drop them)
    for (const q of this.orbs) if (q.t < q.life && q.t + dt >= q.life) { const p = { x: q.x, y: q.y, u: q.u }; for (let i = 0; i < 14; i++) this.shard(p, rand(3, 6), 1.3, q.pal); shat.call(this, p, 12, 1.2, { pal: q.pal }); }
    step.call(this, dt);
    for (const s of this.xtals) {
      const t0 = s.t; s.t += dt;
      if (t0 < 0 && s.t >= 0) this.frost(s.x, s.y, s.w * 1.9, { grow: s.sd + 0.12, hold: s.grow + s.hold, ferns: 5 });
      // the rune draws the cold in
      if (s.t > 0 && s.t < s.sd && (s.mo += dt) > 0.045) { s.mo = 0; const a = rand(TAU), r = s.w * rand(1.6, 2.6); this.motes.push({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r, u: rand(0, 18), to: { x: s.x, y: s.y, u: 2 }, vx: 0, vy: 0, vu: 0, t: 0, life: 0.35 }); }
      if (t0 < s.sd && s.t >= s.sd) this.erupt(s);
      const end = s.sd + s.grow + s.hold;
      if (s.end === 'shatter' && t0 < end && s.t >= end) this.xbreak(s);
    }
    this.xtals = this.xtals.filter(s => s.t < s.sd + s.grow + s.hold + (s.end === 'sink' ? 0.4 : 0));
    for (const c of this.shards) {
      c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.u += c.vu * dt; c.vu -= 900 * dt; c.rot += c.vr * dt; c.tum += c.vt * dt;
      if (c.u < 0) { c.u = 0; if (!c.down) { c.down = true; c.vu = -c.vu * 0.28; c.vx *= 0.45; c.vy *= 0.45; c.vr *= 0.4; c.vt *= 0.3; } else { c.vu = 0; const f = 1 - Math.min(1, dt * 6); c.vx *= f; c.vy *= f; c.vr *= f; c.vt *= f; } }
    }
    this.shards = this.shards.filter(c => c.t < c.life);
    // hands: they break when they are done
    for (const h of this.hands) {
      const k = mgHandAt(h);
      if (k.a >= 0.97) h.peak = true;
      if (h.peak && !h.broke && k.a < 0.9) { h.broke = true; this.handBreak(h, k); }
    }
    // the orb frosts the floor under it and drops snow
    for (const q of this.orbs) if ((q.fz = (q.fz || 0) + dt) > 0.16) { q.fz = 0; this.frost(q.x, q.y, q.r * 1.2, { grow: 0.2, hold: 0.8, fade: 0.6, ferns: 3 }); this.snow.push({ x: q.x + rand(-q.r, q.r), y: q.y + rand(-q.r, q.r) * 0.5, u: q.u - q.r * 0.6, vx: rand(-10, 10), vy: 0, vu: rand(-90, -50), t: 0, life: 0.8, big: rand() < 0.3 }); }
    // the beam's head throws spray as it runs
    for (const q of this.fbeams) if (q.travel && q.t < q.travel && (q.sp += dt) > 0.025) {
      q.sp = 0; const f = mgBeamHead(q), p = mgBeamAt(q, f), a = Math.atan2(q.y1 - q.y0, q.x1 - q.x0);
      for (let i = 0; i < 3; i++) this.snow.push({ x: p.x, y: p.y, u: p.u, vx: Math.cos(a + rand(-1.4, 1.4)) * rand(60, 160), vy: Math.sin(a + rand(-1.4, 1.4)) * rand(50, 130), vu: rand(0, 90), t: 0, life: 0.45, big: rand() < 0.4 });
      this.chunks.push({ x: p.x, y: p.y, u: p.u, vx: Math.cos(a + rand(-1.2, 1.2)) * rand(60, 180), vy: Math.sin(a + rand(-1.2, 1.2)) * rand(40, 140), vu: rand(40, 160), t: 0, life: 0.6, s: rand() < 0.5 ? 2 : 1, pal: q.pal });
    }
  };
  P.handBreak = function (h, k) {
    const up = [Math.sin(k.rot), -Math.cos(k.rot)], sd = [Math.cos(k.rot) * h.mir, Math.sin(k.rot) * h.mir], S = k.s;
    for (let i = 0; i < 22; i++) {
      const f = rand(-0.5, 1.1), w = rand(-0.5, 0.5), ox = up[0] * f * S + sd[0] * w * S, oy = up[1] * f * S + sd[1] * w * S;
      this.shard({ x: k.x + ox, y: k.y, u: Math.max(2, k.u - oy) }, rand(2.5, 5.5) * S / 80, 0.8, h.pal, Math.atan2(oy, ox));
    }
    shat.call(this, { x: k.x, y: k.y, u: k.u }, 10, 0.8, { pal: h.pal, hgt: S * 0.6 });
    for (let i = 0; i < 14; i++) this.snow.push({ x: k.x + rand(-S, S) * 0.5, y: k.y + rand(-10, 10), u: k.u + rand(-S, S) * 0.5, vx: rand(-40, 40), vy: rand(-20, 20), vu: rand(-20, 40), t: 0, life: rand(0.5, 1), big: rand() < 0.4 });
  };

  P.shine = function (add) {
    // the beams' light follows the head (the older light lit the whole lane at once)
    const FB = this.fbeams; this.fbeams = [];
    shine.call(this, add);
    this.fbeams = FB;
    for (const q of FB) { const a = 1 - smooth(q.t / q.life), hd = mgBeamHead(q); for (let i = 0; i <= 4; i++) { const p = mgBeamAt(q, hd * i / 4); add(p.x, p.y, Math.max(10, p.u), 150, q.pal.light, a * 0.45); } }
    let n = 0; for (const s of this.xtals) if (s.t > s.sd && n++ < 14) add(s.x, s.y, s.h * 0.5, 90 + s.h, s.pal.light, 0.35);
    for (const s of this.xtals) if (s.t > 0 && s.t < s.sd && n++ < 22) add(s.x, s.y, 4, 70, s.pal.light, 0.4 * s.t / s.sd);
  };
  P.ground = function (g) {
    ground.call(this, g);
    const T = this.T, L = PixLayer.begin(g);
    for (const s of this.xtals) if (s.sd > 0 && s.t > 0 && s.t < s.sd + 0.3) mgRuneSeedDraw(L, s);
    for (const s of this.shards) if (s.u < 1) mgShardDraw(L, s);
    for (const s of this.xtals) if (T && s.y < T.y - 8) mgXtalDraw(L, s);
    L.end();
  };
  P.over = function (g) {
    const T = this.T, L = PixLayer.begin(g);
    for (const s of this.xtals) if (!T || s.y >= T.y - 8) mgXtalDraw(L, s);
    L.end();
    // rings, sparks and motes are drawn here, our way, after the rest
    const R = this.rings, S = this.sparks, M = this.motes, FB = this.fbeams;
    this.rings = []; this.sparks = []; this.motes = []; this.fbeams = [];
    over.call(this, g);
    this.rings = R; this.sparks = S; this.motes = M; this.fbeams = FB;
    const L2 = PixLayer.begin(g);
    for (const q of FB) mgFrostBeamDraw(L2, q);
    for (const s of this.shards) if (s.u >= 1) mgShardDraw(L2, s);
    for (const q of R) mgRingDraw(L2, q);
    for (const s of S) mgSparkDraw(L2, s);
    M.forEach((m, i) => mgMoteDraw(L2, m, i));
    L2.end();
    if (FB.length) { g.save(); g.globalCompositeOperation = 'lighter'; const pc = this.pal() === MG_ICE2 ? '#2aa6c8' : '#6c9cd8'; for (const q of FB) { const a = 1 - smooth(q.t / q.life), hd = mgBeamHead(q); for (let i = 0; i <= 6; i++) { const p = mgBeamAt(q, hd * i / 6); glow(g, scrX(p.x, p.y), scrY(p.x, p.y, p.u), q.w * 3, pc, 0.22 * a); } } g.restore(); }
  };
}

// ---- drawing: crystals
// the rune a crystal grows out of: six arms of frost with barbs, a ring written round, brightening as the cold comes in
function mgRuneSeedDraw(L, s) {
  const P = s.pal, [X, Y] = mgScr(s.x, s.y), k = clamp(s.t / s.sd, 0, 1), out = clamp((s.t - s.sd) / 0.3, 0, 1), a = (0.5 + 0.5 * k) * (1 - out), R = s.w * ART_S * 1.05;
  const g = smooth(Math.min(1, k * 1.6));
  for (let i = 0; i < 6; i++) {
    const t = i / 6 * TAU + s.seed, c = Math.cos(t), sn = Math.sin(t) * TILT, len = R * g;
    for (let j = 1; j <= len; j++) {
      const x = Math.round(X + c * j), y = Math.round(Y + sn * j);
      L.dot(x, y, mgI(j < len * 0.4 ? P.snow : P.frost, a));
      if (j === Math.round(len * 0.55)) for (const sd of [-1, 1]) { const b = t + sd * 0.9; for (let m = 1; m <= 2; m++) L.dot(Math.round(x + Math.cos(b) * m), Math.round(y + Math.sin(b) * TILT * m), mgI(P.frost, a * 0.75)); }
    }
  }
  const n = Math.ceil(R * 1.25 * TAU);
  for (let i = 0; i < n * k; i++) { const t = i / n * TAU + s.seed; if (i % 4 !== 3) L.dot(Math.round(X + Math.cos(t) * R * 1.25), Math.round(Y + Math.sin(t) * R * 1.25 * TILT), mgI(P.ice, a)); }
  L.oval(X, Y, 1.2, 1, mgI(P.snow, a));
}
// a crystal: grown tip-first out of its rune, then polished faces; a crack runs up it before it breaks
function mgXtalDraw(L, s) {
  if (s.t <= s.sd) return;
  const P = s.pal, gt = s.t - s.sd, p = clamp(gt / s.grow, 0, 1), end = s.sd + s.grow + s.hold;
  // it shoots up (most of the way in the first 40%), past its height, and settles back
  let g = p < 0.4 ? 1.14 * (1 - Math.pow(1 - p / 0.4, 2.2)) : 1 + 0.14 * Math.cos((p - 0.4) / 0.6 * Math.PI / 2) * (1 - (p - 0.4) / 0.6);
  if (s.end === 'sink' && s.t > end) g = 1 - smooth((s.t - end) / 0.4);
  if (g < 0.03) return;
  // the same crystal pushed up through the floor: what shows is its top, so it is thin at the floor until most is out
  const h = s.h * g, [X, Y] = mgScr(s.x, s.y), W = s.w * ART_S * clamp(Math.min(1, g) * 1.15, 0.22, 1) / 2;
  // the floor broken open round it, dark, for a while after it comes up
  if (gt < 0.5) { const o = 1 - gt / 0.5; L.oval(X, Y + 1, W * (1.5 + 0.6 * o), W * (0.6 + 0.2 * o), mgI(P.ink, 0.75 * (o > 0.4 ? 1 : 0.75))); }
  const [TX, TY] = mgScr(s.x + s.lx * h, s.y + s.ly * h, h);
  const lb = [X - W, Y], fb = [X + W * 0.15, Y + W * 0.45], rb = [X + W, Y - W * 0.05], tp = [TX, TY];
  const at = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], ln = (a, b, col) => L.line(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), col);
  // the crust round its foot, under it
  L.oval(X, Y + 1, W * 1.6, W * 0.55, mgI(P.glac, 0.5));
  L.oval(X - W * 0.3, Y + 0.5, W * 0.9, W * 0.3, mgI(P.ice, 0.5));
  // outline, then the faces
  L.poly([[lb[0] - 1, lb[1]], [fb[0], fb[1] + 1], [rb[0] + 1, rb[1]], [tp[0], tp[1] - 1.5]], mgI(P.ink, 0.75));
  L.poly([lb, fb, tp], mgI(P.ice));
  L.poly([fb, rb, tp], mgI(P.glac));
  L.poly([fb, rb, at(rb, tp, 0.28), at(fb, tp, 0.28)], mgI(P.deep));
  // the top of the lit face catches more light
  L.poly([at(lb, tp, 0.6), at(fb, tp, 0.6), tp], mgI(P.frost));
  // an inner facet seen through the ice
  if (h > 10) ln(at(at(lb, fb, 0.6), tp, 0.08), at(at(lb, fb, 0.6), tp, 0.72), mgI(P.glac, 0.75));
  // polish: the specular strip just inside the lit edge, the ridge, the far edge reflecting
  if (h > 8) ln([lerp(lb[0], tp[0], 0.22) + 1, lerp(lb[1], tp[1], 0.22)], [lerp(lb[0], tp[0], 0.68) + 1, lerp(lb[1], tp[1], 0.68)], mgI(P.snow));
  ln(fb, tp, mgI(P.snow));
  ln([lb[0] + 0.5, lb[1] - 0.5], tp, mgI(P.frost, 0.75));
  if (h > 14) ln([lerp(rb[0], tp[0], 0.08) - 1, lerp(rb[1], tp[1], 0.08)], [lerp(rb[0], tp[0], 0.45) - 1, lerp(rb[1], tp[1], 0.45)], mgI(P.ice, 0.75));
  // streaks beside it while it shoots up
  if (p < 0.45) { const a = 1 - p / 0.45; for (const [dx, f0] of [[-W - 2, 0.15], [W + 2, 0.35], [-W * 0.3, 0.9]]) { const x = Math.round(lerp(X, tp[0], f0) + dx), y0 = Math.round(lerp(Y, tp[1], f0)), len = Math.round(h * 0.45 * a); for (let j = 0; j < len; j++) L.dot(x, y0 + j - Math.round(h * 0.15), mgI(j < len * 0.3 ? P.snow : P.frost, a * (1 - j / len))); } }
  // freezing: the newest ice at the top is still white
  if (p < 1) L.poly([at(lb, tp, 0.66), at(fb, tp, 0.66), at(rb, tp, 0.66), tp], mgI(P.snow, 0.85 * (1 - p)));
  // little crystals round the foot once it has grown
  if (p > 0.6) for (let i = 0; i < 3; i++) {
    const side = i === 1 ? 0.2 : i === 0 ? -1.1 : 1.15, x = X + side * W, y = Y + (i === 1 ? W * 0.5 : 0), hh = W * (0.7 + hash2(i, s.seed) * 0.6) * smooth((p - 0.6) / 0.4), lean = (side) * 1.2;
    L.poly([[x - 1.5, y], [x + 1.5, y], [x + lean, y - hh]], mgI(i === 2 ? P.glac : P.ice));
    L.line(Math.round(x - 1), Math.round(y), Math.round(x + lean), Math.round(y - hh), mgI(P.snow, 0.75));
  }
  // a glint runs up the ridge once it has formed
  const gl = (gt - s.grow) / 0.28;
  if (gl > 0 && gl < 1 && h > 12) { const q = at(fb, tp, gl), x = Math.round(q[0]), y = Math.round(q[1]); L.dot(x, y, mgI(P.snow)); L.dot(x - 1, y, mgI(P.snow, 0.75)); L.dot(x + 1, y, mgI(P.snow, 0.75)); L.dot(x, y - 1, mgI(P.snow, 0.75)); L.dot(x, y + 1, mgI(P.snow, 0.75)); }
  // the crack before it breaks: a white seam running up, dark on its shadow side
  if (s.end === 'shatter') {
    const c = clamp((s.t - (end - 0.13)) / 0.13, 0, 1);
    if (c > 0) { let x = (fb[0] + lb[0]) / 2, y = fb[1] - 1; const n = Math.round(h * c); for (let j = 0; j < n; j++) { const f = j / h, cx = lerp((fb[0] + lb[0]) / 2, tp[0], f) + (hash2(j >> 1, s.seed, 4) - 0.5) * 3 * (1 - f), cy = lerp(fb[1] - 1, tp[1], f); x = Math.round(cx); y = Math.round(cy); L.dot(x, y, mgI(P.snow)); L.dot(x + 1, y, mgI(P.ink, 0.75)); } }
  }
}
// a shard: a faceted triangle turning in the air; its face goes lit or dark as it tumbles, a glint as it turns edge-on
function mgShardDraw(L, c) {
  const P = c.pal, [X, Y] = mgScr(c.x, c.y, c.u), k = c.t / c.life, a = k > 0.75 ? 0.5 : 1, ct = Math.cos(c.tum), sq = Math.abs(ct) * 0.8 + 0.2;
  const z = c.z * (k > 0.6 && c.down ? 1 - (k - 0.6) * 1.2 : 1);
  if (z < 0.8) { L.dot(X, Y, mgI(P.frost, a)); return; }
  const pts = [0, 2.1 + c.j[0], 4.2 + c.j[1]].map((t, i) => { const r = z * (i ? 0.75 : c.j[2] + 0.2), x = Math.cos(t + c.rot) * r, y = Math.sin(t + c.rot) * r * sq; return [X + x, Y + y]; });
  const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
  L.poly(pts.map(p => [p[0] + Math.sign(p[0] - cx) * 0.9, p[1] + Math.sign(p[1] - cy) * 0.9]), mgI(P.ink, 0.75 * a));
  L.poly(pts, mgI(ct > 0 ? P.ice : P.glac, a));
  // the edge that faces the light
  let best = 0, bd = -9;
  for (let i = 0; i < 3; i++) { const p0 = pts[i], p1 = pts[(i + 1) % 3], nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0], d = (nx * MG_LT[0] + ny * MG_LT[1]) / (Math.hypot(nx, ny) || 1); if (d > bd) { bd = d; best = i; } }
  const e0 = pts[best], e1 = pts[(best + 1) % 3];
  L.line(Math.round(e0[0]), Math.round(e0[1]), Math.round(e1[0]), Math.round(e1[1]), mgI(ct > 0 ? P.snow : P.frost, a));
  if (Math.abs(ct) < 0.2 && !c.down) L.dot(Math.round(cx), Math.round(cy), mgI(P.snow, a));
}

// ---- the hand, cut from crystal
function mgHandDraw(L, h) {
  if (h.broke) return;
  const k = mgHandAt(h); if (k.a < 0.04) return;
  const P = h.pal, [X, Y] = mgScr(k.x, k.y, k.u), S = k.s * ART_S, m = h.mir;
  const up = [Math.sin(k.rot), -Math.cos(k.rot)], sd = [Math.cos(k.rot) * m, Math.sin(k.rot) * m];
  const at = (f, s) => [X + up[0] * f * S + sd[0] * s * S, Y + up[1] * f * S + sd[1] * s * S];
  const rev = h.peak ? 1.01 : k.a, A = 0.75;
  // the bones: four fingers and a thumb (as before)
  const bones = [], fing = [[-0.36, 0.62], [-0.12, 0.74], [0.12, 0.7], [0.34, 0.56]];
  fing.forEach(([s0, len], i) => {
    let ang = (s0 * 0.9) * (1 + k.spread * 0.8) * (1 - k.curl * 0.6), p = at(0.42, s0); const pts = [p];
    for (let j = 0; j < 3; j++) {
      const l = len / 3 * (j === 0 ? 1.15 : j === 1 ? 1 : 0.85) * S * (1 - k.curl * 0.25 * j), b = ang + k.curl * (0.55 + j * 0.35) * (s0 < 0 ? 1 : -0.4) + k.curl * 0.1;
      const dir = [up[0] * Math.cos(b) + sd[0] * Math.sin(b), up[1] * Math.cos(b) + sd[1] * Math.sin(b)], fold = 1 - k.curl * 0.35 * j;
      p = [p[0] + dir[0] * l * fold, p[1] + dir[1] * l * fold]; pts.push(p); ang = b;
    }
    bones.push({ pts, r: S * (0.1 - i * 0.007), f0: 0.5 });
  });
  { let ang = -1.05 - k.spread * 0.4 + k.curl * 0.9, p = at(-0.05, -0.5); const pts = [p]; for (let j = 0; j < 2; j++) { const l = 0.3 * S, dir = [up[0] * Math.cos(ang) + sd[0] * Math.sin(ang), up[1] * Math.cos(ang) + sd[1] * Math.sin(ang)]; p = [p[0] + dir[0] * l, p[1] + dir[1] * l]; pts.push(p); ang += 0.5 + k.curl * 0.4; } bones.push({ pts, r: S * 0.11, f0: 0.42 }); }
  // one faceted segment: outline, body, the lit half, a lit edge and a dark edge; f0..f1 is where it sits from the
  // forearm (0) to the fingertips (1), so it can freeze into being from the wrist out
  const seg = (p0, p1, r0, r1, f0, f1) => {
    if (f0 > rev) return null;
    let q1 = p1, rr1 = r1;
    if (f1 > rev) { const c = (rev - f0) / (f1 - f0); q1 = [lerp(p0[0], p1[0], c), lerp(p0[1], p1[1], c)]; rr1 = lerp(r0, r1, c); }
    const fresh = rev < 1 && rev - f1 < 0.18, dx = q1[0] - p0[0], dy = q1[1] - p0[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, sg = nx * MG_LT[0] + ny * MG_LT[1] > 0 ? 1 : -1, ax = nx * sg, ay = ny * sg;
    mgCap(L, p0[0], p0[1], q1[0], q1[1], r0 + 1.2, rr1 + 1.2, mgI(P.ink, A));
    mgCap(L, p0[0], p0[1], q1[0], q1[1], r0, rr1, mgI(fresh ? P.ice : P.glac, A));
    L.poly([[p0[0] + ax * r0, p0[1] + ay * r0], [q1[0] + ax * rr1, q1[1] + ay * rr1], [q1[0] - ax * rr1 * 0.1, q1[1] - ay * rr1 * 0.1], [p0[0] - ax * r0 * 0.1, p0[1] - ay * r0 * 0.1]], mgI(fresh ? P.frost : P.ice, A));
    L.line(Math.round(p0[0] + ax * (r0 - 0.6)), Math.round(p0[1] + ay * (r0 - 0.6)), Math.round(q1[0] + ax * (rr1 - 0.6)), Math.round(q1[1] + ay * (rr1 - 0.6)), mgI(fresh ? P.snow : P.frost));
    L.line(Math.round(p0[0] - ax * (r0 - 0.6)), Math.round(p0[1] - ay * (r0 - 0.6)), Math.round(q1[0] - ax * (rr1 - 0.6)), Math.round(q1[1] - ay * (rr1 - 0.6)), mgI(P.deep, A));
    return { q1, ax, ay, rr1, done: f1 <= rev };
  };
  // the forearm: one faceted column, thinning, and pieces of it drifting loose past its end
  const W0 = at(-0.38, 0), W1 = at(-1.0, 0), W2 = at(-1.45, 0);
  seg(W1, W0, S * 0.17, S * 0.3, 0, 0.3);
  if (rev > 0.05) for (let i = 0; i < 3; i++) {
    const f = (i + 0.5) / 3, dr = Math.sin(h.t * 2.2 + i * 2) * 1.5, x = lerp(W1[0], W2[0], f) + sd[0] * dr * 2, y = lerp(W1[1], W2[1], f) + sd[1] * dr * 2 + Math.sin(h.t * 3 + i) * 1.2, z = S * 0.12 * (1 - f * 0.5);
    L.poly([[x, y - z - 1], [x + z * 0.7 + 1, y], [x, y + z + 1], [x - z * 0.7 - 1, y]], mgI(P.ink, A));
    L.poly([[x, y - z], [x, y + z], [x - z * 0.7, y]], mgI(P.ice, A)); L.poly([[x, y - z], [x + z * 0.7, y], [x, y + z]], mgI(P.glac, A));
    L.dot(Math.round(x - 1), Math.round(y - z * 0.4), mgI(P.snow));
  }
  // the palm: facets turned to the light or away
  if (rev > 0.3) {
    const fresh = rev < 1 && rev < 0.55, palm = [at(0.46, -0.48), at(0.5, -0.16), at(0.5, 0.14), at(0.44, 0.44), at(0.0, 0.46), at(-0.38, 0.34), at(-0.42, -0.3), at(-0.05, -0.56)], cc = at(0.04, -0.02);
    L.poly(palm.map(p => { const vx = p[0] - cc[0], vy = p[1] - cc[1], l = Math.hypot(vx, vy) || 1; return [p[0] + vx / l * 1.3, p[1] + vy / l * 1.3]; }), mgI(P.ink, A));
    for (let i = 0; i < palm.length; i++) {
      const p0 = palm[i], p1 = palm[(i + 1) % palm.length], ex = p1[0] - p0[0], ey = p1[1] - p0[1], el = Math.hypot(ex, ey) || 1;
      let nx = ey / el, ny = -ex / el; const mx = (p0[0] + p1[0]) / 2 - cc[0], my = (p0[1] + p1[1]) / 2 - cc[1]; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      const lit = nx * MG_LT[0] + ny * MG_LT[1];
      L.poly([cc, p0, p1], mgI(fresh ? (lit > 0 ? P.frost : P.ice) : lit > 0.35 ? P.ice : lit > -0.25 ? P.glac : P.deep, A));
      if (lit > 0.35) L.line(Math.round(p0[0]), Math.round(p0[1]), Math.round(p1[0]), Math.round(p1[1]), mgI(P.frost));
    }
    // a rune on the back of the hand, faint
    const c = at(0.05, 0.0), rr = S * 0.16;
    for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + h.t * 0.6; if (i % 3) L.dot(Math.round(c[0] + Math.cos(t) * rr), Math.round(c[1] + Math.sin(t) * rr * 0.8), mgI(P.frost, 0.75)); }
    L.dot(Math.round(c[0]), Math.round(c[1]), mgI(P.snow, 0.75));
  }
  // fingers: three segments each with joints, a knuckle catch-light and a crystal nail
  for (const b of bones) {
    let last = null;
    for (let j = 0; j < b.pts.length - 1; j++) {
      const n = b.pts.length - 1, f0 = b.f0 + (1 - b.f0) * j / n, f1 = b.f0 + (1 - b.f0) * (j + 1) / n;
      const r0 = Math.max(1, b.r - j * 0.5), r1 = Math.max(1, b.r - (j + 1) * 0.55);
      const o = seg(b.pts[j], b.pts[j + 1], r0, r1, f0, f1); if (!o) break; last = o;
      if (j > 0) { const p = b.pts[j]; L.dot(Math.round(p[0] - o.ay), Math.round(p[1] + o.ax), mgI(P.deep, A)); L.dot(Math.round(p[0] + o.ay), Math.round(p[1] - o.ax), mgI(P.deep, A)); L.dot(Math.round(p[0] + o.ax * r0 * 0.5), Math.round(p[1] + o.ay * r0 * 0.5), mgI(P.snow)); }
      if (!o.done) break;
    }
    if (last && last.done) {
      const q = b.pts[b.pts.length - 1], p = b.pts[b.pts.length - 2], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, l = b.r * (h.claw ? 3.2 : 1.5), w = b.r * 0.85, hook = h.claw ? 0.35 : 0;
      const tip = [q[0] + ux * l - uy * l * hook, q[1] + uy * l + ux * l * hook], A1 = [q[0] - uy * w, q[1] + ux * w], B1 = [q[0] + uy * w, q[1] - ux * w];
      L.poly([[A1[0] - uy, A1[1] + ux], [B1[0] + uy, B1[1] - ux], [tip[0] + ux, tip[1] + uy]], mgI(P.ink, A));
      L.poly([A1, B1, tip], mgI(P.ice));
      const lt = (-uy) * MG_LT[0] + ux * MG_LT[1] > 0 ? A1 : B1;
      L.line(Math.round(lt[0]), Math.round(lt[1]), Math.round(tip[0]), Math.round(tip[1]), mgI(P.snow));
    }
  }
}

// ---- the orb: dark glass, a turning crystal inside, snow wound in it, a rim of light, shards circling
function mgOrbDraw(L, q) {
  const P = q.pal, [X, Y] = mgScr(q.x, q.y, q.u), R = Math.max(2, q.r * ART_S), t = q.t;
  const ring = front => {
    for (let i = 0; i < 5; i++) {
      const a = t * 1.7 + i / 5 * TAU, sn = Math.sin(a); if ((sn > 0) !== front) continue;
      const x = X + Math.cos(a) * R * 1.6, y = Y + sn * R * 0.42 - Math.cos(a * 2 + i) * R * 0.18, z = (2 + (i % 2)) * Math.max(0.8, R / 14), al = front ? 1 : 0.75;
      L.poly([[x, y - z * 1.6], [x + z * 0.8, y], [x, y + z * 1.1], [x - z * 0.8, y]], mgI(P.ink, 0.75 * al));
      L.poly([[x, y - z * 1.3], [x, y + z * 0.8], [x - z * 0.55, y]], mgI(P.frost, al));
      L.poly([[x, y - z * 1.3], [x + z * 0.55, y], [x, y + z * 0.8]], mgI(P.glac, al));
    }
  };
  ring(false);
  L.oval(X, Y, R + 1.5, R + 1.5, mgI(P.ink, 0.75));
  L.oval(X, Y, R, R, mgI(P.deep, 0.75));
  L.oval(X + R * 0.28, Y + R * 0.28, R * 0.72, R * 0.72, mgI(P.ink, 0.75));
  L.oval(X - R * 0.06, Y - R * 0.06, R * 0.74, R * 0.74, mgI(P.deep, 0.75));
  // snow wound round inside
  for (let b = 0; b < 3; b++) {
    const rr = R * (0.42 + b * 0.18), n = Math.ceil(rr * 5);
    for (let i = 0; i < n; i++) {
      if (hash2(i, b, 7) > 0.42) continue;
      const a = i / n * TAU + t * (b % 2 ? -1.6 : 2.3), x = X + Math.cos(a) * rr, y = Y + Math.sin(a) * rr * 0.42 + Math.cos(a) * rr * 0.16 * (b - 1);
      if (Math.hypot(x - X, y - Y) < R * 0.92) L.dot(Math.round(x), Math.round(y), mgI(Math.sin(a) > 0 ? P.ice : P.glac, 0.75));
    }
  }
  // the crystal: an octahedron turning
  const c = R * 0.48, rot = t * 1.4, top = [X, Y - c * 1.3], bot = [X, Y + c * 1.05];
  const eq = [0, 1, 2, 3].map(i => { const a = rot + i * Math.PI / 2; return { a, p: [X + Math.cos(a) * c, Y + Math.sin(a) * c * 0.34] }; });
  const lx = eq.reduce((m, e) => (e.p[0] < m.p[0] ? e : m)), rx = eq.reduce((m, e) => (e.p[0] > m.p[0] ? e : m));
  L.poly([[top[0], top[1] - 1.2], [rx.p[0] + 1.2, rx.p[1]], [bot[0], bot[1] + 1.2], [lx.p[0] - 1.2, lx.p[1]]], mgI(P.ink, 0.75));
  const faces = [];
  for (let i = 0; i < 4; i++) { const e0 = eq[i], e1 = eq[(i + 1) % 4], ma = (e0.a + e1.a) / 2 + (i === 3 ? Math.PI : 0); faces.push({ d: Math.sin(ma), fx: Math.cos(ma), e0, e1 }); }
  faces.sort((a, b) => a.d - b.d);
  for (const f of faces) if (f.d > -0.1) {
    L.poly([top, f.e0.p, f.e1.p], mgI(f.fx < -0.3 ? P.snow : f.fx < 0.3 ? P.frost : P.ice));
    L.poly([bot, f.e0.p, f.e1.p], mgI(f.fx < -0.3 ? P.ice : f.fx < 0.3 ? P.glac : P.deep));
  }
  L.line(Math.round(lx.p[0]), Math.round(lx.p[1]), Math.round(rx.p[0]), Math.round(rx.p[1]), mgI(P.snow, 0.75));
  // the rim of light up the upper left, and a catch-light
  for (let a = 3.5; a < 5.0; a += 0.6 / R) { L.dot(Math.round(X + Math.cos(a) * (R - 0.5)), Math.round(Y + Math.sin(a) * (R - 0.5)), mgI(P.snow)); L.dot(Math.round(X + Math.cos(a) * (R - 1.6)), Math.round(Y + Math.sin(a) * (R - 1.6)), mgI(P.frost, 0.75)); }
  L.row(Math.round(X - R * 0.5), Math.round(Y - R * 0.62), 2, mgI(P.snow)); L.dot(Math.round(X - R * 0.62), Math.round(Y - R * 0.45), mgI(P.snow));
  for (let a = 0.3; a < 1.4; a += 0.8 / R) L.dot(Math.round(X + Math.cos(a) * (R - 0.8)), Math.round(Y + Math.sin(a) * (R - 0.8)), mgI(P.glac));
  ring(true);
}

// ---- the travelling frost beam
function mgBeamHead(q) { return q.travel ? (q.lin ? Math.min(1, q.t / q.travel) : 1 - Math.pow(1 - Math.min(1, q.t / q.travel), 1.4)) : smooth(Math.min(1, q.t / q.grow)); }
function mgBeamAt(q, f) { const u = q.dip ? lerp(q.u0, q.u1, smooth(Math.min(1, f / q.dip))) : lerp(q.u0, q.u1, f); return { x: lerp(q.x0, q.x1, f), y: lerp(q.y0, q.y1, f), u }; }
function mgFrostBeamDraw(L, q) {
  const P = q.pal, hd = mgBeamHead(q), s = Math.floor(q.seed), W = q.w * ART_S;
  const kp = q.travel || q.keep || 0, tk = kp ? clamp((q.t - kp) / Math.max(0.1, q.life - kp), 0, 1) : q.t / q.life;
  const thin = 1 - smooth(clamp((tk - 0.3) / 0.7, 0, 1));
  const scr = f => { const p = mgBeamAt(q, f); return mgScr(p.x, p.y, p.u); };
  const [X0, Y0] = scr(0), [X1, Y1] = scr(1), n = Math.ceil((Math.hypot(X1 - X0, Y1 - Y0) + Math.abs(q.u0 - q.u1) * ART_S) * (q.dip && q.dip < 0.15 ? 4 : 1.3));
  let prev = scr(0);
  for (let i = 1; i <= n * hd; i++) {
    const f = i / n, cur = scr(f), dx = cur[0] - prev[0], dy = cur[1] - prev[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; prev = cur;
    if (tk > 0.4 && hash2(i >> 3, s) < (tk - 0.4) * 2.4 * (0.4 + f)) continue;
    const near = q.travel && hd < 1 ? clamp(1 - (hd - f) / 0.06, 0, 1) : 0;
    const hw = Math.max(1, W * thin * (0.8 + 0.2 * Math.sin(f * 30 - q.t * 30)) * (1 + near * 0.35) + (hash2(i >> 1, s, 3) - 0.5) * 2);
    for (let j = -Math.ceil(hw) - 1; j <= hw + 1; j++) {
      const a = Math.abs(j) / (hw + 1), col = a > 0.95 ? P.ink : a < 0.22 ? P.snow : a < 0.48 ? P.frost : a < 0.76 ? P.ice : P.glac;
      L.dot(Math.round(cur[0] + nx * j), Math.round(cur[1] + ny * j), mgI(col, a > 0.95 ? 0.5 : 1));
    }
  }
  // the head: a point of ice driving the beam, while it runs
  if (q.travel && q.t < q.travel + 0.06) {
    const [HX, HY] = scr(hd), [BX, BY] = scr(Math.max(0, hd - 0.03)), dx = HX - BX, dy = HY - BY, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, l = W * 3.2, w = W * 1.5;
    const tip = [HX + ux * l, HY + uy * l], A1 = [HX - uy * w, HY + ux * w], B1 = [HX + uy * w, HY - ux * w], back = [HX - ux * l * 0.4, HY - uy * l * 0.4];
    L.poly([[tip[0] + ux * 1.5, tip[1] + uy * 1.5], [A1[0] - uy, A1[1] + ux], [back[0] - ux, back[1] - uy], [B1[0] + uy, B1[1] - ux]], mgI(P.ink, 0.75));
    L.poly([tip, A1, back], mgI(P.frost));
    L.poly([tip, back, B1], mgI(P.ice));
    L.line(Math.round(back[0]), Math.round(back[1]), Math.round(tip[0]), Math.round(tip[1]), mgI(P.snow));
    for (let i = 0; i < 10; i++) { const a = Math.atan2(uy, ux) + (hash2(i, Math.floor(q.t * 30)) - 0.5) * 2.4, r = l * (0.5 + hash2(i, 3, Math.floor(q.t * 30)) * 0.9); L.dot(Math.round(HX + Math.cos(a) * r), Math.round(HY + Math.sin(a) * r), mgI(P.snow, 0.75)); }
  }
  // its mouth: a ring of frost where it leaves the hand
  for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, r = W * 1.6 * thin + 2; if (i % 3) L.dot(Math.round(X0 + Math.cos(t) * r), Math.round(Y0 + Math.sin(t) * r), mgI(P.snow, 0.75 * thin)); }
}

// ---- cuts: a solid band of ice, bright on its edge, breaking up from its tail
function mgSlashDraw(L, q) {
  const P = q.pal || MG_ICE1, head = Math.min(1, q.t / q.sweep), fade = 1 - smooth(clamp((q.t - q.sweep) / (q.life - q.sweep), 0, 1)), sd = q.seed || 0;
  const n = Math.max(10, Math.ceil(Math.abs(q.a1 - q.a0) * q.r * ART_S * 1.2));
  const pt = (a, r, u) => mgScr(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, u);
  for (let i = 0; i <= n * head; i++) {
    const f = i / n, behind = head - f;
    if (behind > 0.2 && hash2(i, sd, 2) < (behind - 0.2) * 1.4 + (1 - fade) * 0.9) continue;
    const a = lerp(q.a0, q.a1, f), th = Math.pow(Math.sin(Math.PI * f), 0.7) * q.w * (0.3 + 0.7 * fade), u = q.u + Math.sin(f * Math.PI) * q.tilt;
    if (th < 0.6) continue;
    const al = fade > 0.45 ? 1 : 0.75, o = pt(a, q.r + 1.6 / ART_S, u);
    L.dot(o[0], o[1], mgI(P.ink, 0.5 * al));
    for (const [r0, r1, col, aa] of [[0.62, 1, P.glac, 0.75], [0.36, 0.62, P.ice, 1], [0.12, 0.36, P.frost, 1], [0, 0.12, P.snow, 1]]) {
      const A1 = pt(a, q.r - th * r1, u), B1 = pt(a, q.r - th * r0, u);
      L.line(A1[0], A1[1], B1[0], B1[1], mgI(col, aa * al));
    }
  }
  if (head < 1 || q.t < q.sweep + 0.05) { const a = lerp(q.a0, q.a1, head), [X, Y] = pt(a, q.r, q.u); L.dot(X, Y, mgI(P.snow)); L.dot(X - 1, Y, mgI(P.frost)); L.dot(X + 1, Y, mgI(P.frost)); L.dot(X, Y - 1, mgI(P.frost)); L.dot(X, Y + 1, mgI(P.frost)); }
}

// ---- sigils: a pen of light writes the rings, ticks and runes; when written, light runs round it
function mgSigilDraw(L, q) {
  const P = q.pal || MG_ICE1, [X, Y] = mgScr(q.x, q.y), w = smooth(clamp(q.t / q.write, 0, 1)), out = clamp((q.t - q.end) / 0.4, 0, 1), lit = 0.5 + 0.5 * clamp(q.t / q.end, 0, 1), a = (1 - out) * lit;
  if (a <= 0.1) return;
  const sp = q.t * q.spin * 0.2, sd = Math.floor(q.seed);
  const circ = (r, col, al, th = 1) => { const R = r * ART_S, n = Math.ceil(R * TAU * 1.1); for (let i = 0; i < n * w; i++) { const t = i / n * TAU + sp, c = Math.cos(t), s = Math.sin(t); for (let k = 0; k < th; k++) L.dot(Math.round(X + c * (R - k)), Math.round(Y + s * (R - k) * TILT), mgI(k ? P.ice : col, al)); } };
  const R1 = q.r1 * ART_S, gap = q.r1 - q.r0;
  circ(q.r1, P.frost, a, 2);
  circ(q.r1 - 6, P.ice, a * 0.75);
  circ(q.r0, P.frost, a);
  // ticks between the two outer rings
  const nt = Math.max(12, Math.round(R1 / 2.2));
  for (let i = 0; i < nt * w; i++) { const t = i / nt * TAU + sp, c = Math.cos(t), s = Math.sin(t), r0 = R1 - 1.5, r1 = (q.r1 - 6) * ART_S + 1; L.line(Math.round(X + c * r0), Math.round(Y + s * r0 * TILT), Math.round(X + c * r1), Math.round(Y + s * r1 * TILT), mgI(P.glac, a)); }
  // runes in a ring: little pixel glyphs, upright
  const rm = gap > 16 ? (q.r1 - 6 + q.r0) / 2 * ART_S : (q.r1 - 11) * ART_S, nr = Math.max(6, Math.round(rm * TAU / 9));
  if (rm > 6) for (let i = 0; i < nr * w; i++) {
    const t = i / nr * TAU - q.t * q.spin * 0.25, cx = Math.round(X + Math.cos(t) * rm), cy = Math.round(Y + Math.sin(t) * rm * TILT), G = MG_RUNES[(i + sd) % MG_RUNES.length], fresh = w < 1 && i > nr * w - 2;
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) if (G[yy][xx] === '1') L.dot(cx - 1 + xx, cy - 2 + yy, mgI(fresh ? P.snow : P.frost, a));
  }
  // a star of lines inside a wide one
  if (q.r0 > 20) { const R0 = q.r0 * ART_S * 0.92, v = [0, 1, 2, 3, 4, 5].map(i => { const t = i / 6 * TAU - sp; return [X + Math.cos(t) * R0, Y + Math.sin(t) * R0 * TILT]; }); for (let i = 0; i < 6 * w; i++) { const p0 = v[i], p1 = v[(i + 2) % 6]; L.line(Math.round(p0[0]), Math.round(p0[1]), Math.round(p1[0]), Math.round(p1[1]), mgI(P.glac, a)); } }
  // the pen while it writes; then a light running round the outer ring
  if (w < 1) { const t = w * TAU + sp, x = Math.round(X + Math.cos(t) * R1), y = Math.round(Y + Math.sin(t) * R1 * TILT); L.dot(x, y, mgI(P.snow)); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.dot(x + dx, y + dy, mgI(P.frost)); }
  else { const t0 = (q.t - q.write) * 2.4 + sp; for (let i = 0; i < 10; i++) { const t = t0 - i * 0.05; L.dot(Math.round(X + Math.cos(t) * R1), Math.round(Y + Math.sin(t) * R1 * TILT), mgI(i < 3 ? P.snow : P.frost, a * (1 - i / 12))); } }
}

// ---- a column of cold light: streaks round a hollow pillar, front bright, breaking up toward the top, flakes rising
function mgColumnDraw(L, q) {
  const P = MG_ICE1, k = q.t / q.life, [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S, H = q.h * ART_S * (0.6 + 0.4 * smooth(Math.min(1, k * 4))), a = 1 - smooth(k);
  for (let i = 0; i < 22; i++) {
    const t = i / 22 * TAU, front = Math.sin(t) > 0, x = Math.round(X + Math.cos(t) * R * 0.9), y = Math.round(Y + Math.sin(t) * R * TILT * 0.9), h = H * (0.45 + hash2(i, 7) * 0.55);
    for (let j = 0; j < h; j++) { const f = j / h; if (hash2(i, j >> 1, 3) < f * 0.55) continue; L.dot(x, y - j, mgI(f < 0.2 ? P.snow : f < 0.55 ? P.frost : P.ice, a * (1 - f * 0.6) * (front ? 1 : 0.5))); }
  }
  for (let i = 0; i < 16; i++) { const hf = (hash2(i, 3) + k * 1.4) % 1, x = Math.round(X + (hash2(i, 5) - 0.5) * R * 1.5), y = Math.round(Y - hf * H * 1.15); L.dot(x, y, mgI(P.snow, a * (1 - hf))); }
}
// rings: a band two pixels deep, bright in front, breaking into arcs as it fades
function mgRingDraw(L, q) {
  const P = q.col === 'dust' ? null : MG_ICE1, k = q.t / q.life, r = lerp(q.r0, q.r1, smooth(k)) * ART_S, [X, Y] = mgScr(q.x, q.y), n = Math.ceil(r * TAU * 1.2) + 8, s = Math.floor(q.r1);
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU; if (hash2(Math.floor(i / 6), s) < k * 0.9) continue;
    const c = Math.cos(t), sn = Math.sin(t), front = sn > 0, al = (1 - k) * (front ? 1 : 0.6);
    const top = P ? (q.col === 'pale' ? P.snow : P.frost) : MG_COL.dust, low = P ? P.ice : MG_COL.pageD;
    L.dot(Math.round(X + c * r), Math.round(Y + sn * r * TILT), mgI(top, al));
    L.dot(Math.round(X + c * (r - 1)), Math.round(Y + sn * (r - 1) * TILT), mgI(low, al * 0.75));
  }
}
// sparks: short streaks along their flight, white at the head
function mgSparkDraw(L, s) {
  const k = s.t / s.life, [X, Y] = mgScr(s.x, s.y, s.u), [BX, BY] = mgScr(s.x - s.vx * 0.018, s.y - s.vy * 0.018, s.u - s.vu * 0.018), a = k < 0.6 ? 1 : 0.5;
  L.line(BX, BY, X, Y, mgI(MG_ICE1.ice, a)); L.dot(X, Y, mgI(MG_ICE1.snow, a));
}
// motes: most a dot, some a little four-point twinkle that opens and closes
function mgMoteDraw(L, m, i) {
  const k = m.t / m.life, [X, Y] = mgScr(m.x, m.y, m.u), a = Math.sin(Math.PI * k);
  if (a < 0.15) return;
  L.dot(X, Y, mgI(k < 0.5 ? MG_ICE1.snow : MG_ICE1.frost, a));
  if (i % 4 === 0 && a > 0.55) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.dot(X + dx, Y + dy, mgI(MG_ICE1.ice, a * 0.75));
}
// the stone: a cut gem, lit facets, a ring of its light circling it
function mgStoneDraw(L, s) {
  const p = mgStonePos(s); if (!p) return;
  const P = MG_ICE1, [X, Y] = mgScr(p.x, p.y, p.u), r = Math.max(3, Math.round(s.r * 0.9)), t = s.t * 5;
  for (let i = 0; i < 2; i++) { const a = t + i * Math.PI, x = Math.round(X + Math.cos(a) * (r + 3)), y = Math.round(Y + Math.sin(a) * (r + 3) * 0.5); if (Math.sin(a) < 0) L.dot(x, y, mgI(P.frost)); }
  const top = [X, Y - r * 1.3], bot = [X, Y + r * 1.1], le = [X - r * 0.8, Y - r * 0.1], ri = [X + r * 0.8, Y - r * 0.1], mid = [X + r * 0.1, Y];
  L.poly([[top[0], top[1] - 1], [ri[0] + 1, ri[1]], [bot[0], bot[1] + 1], [le[0] - 1, le[1]]], mgI(P.ink, 0.75));
  L.poly([top, le, mid], mgI(P.snow)); L.poly([top, mid, ri], mgI(P.frost));
  L.poly([le, bot, mid], mgI(P.ice)); L.poly([mid, bot, ri], mgI(P.glac));
  L.line(Math.round(le[0]), Math.round(le[1]), Math.round(ri[0]), Math.round(ri[1]), mgI(P.snow, 0.75));
  for (let i = 0; i < 2; i++) { const a = t + i * Math.PI, x = Math.round(X + Math.cos(a) * (r + 3)), y = Math.round(Y + Math.sin(a) * (r + 3) * 0.5); if (Math.sin(a) >= 0) { L.dot(x, y, mgI(P.snow)); L.dot(x - 1, y, mgI(P.frost, 0.75)); } }
}
// the old flat beam (light from the gauntlet) drawn like the frost beam
function mgBeamDraw(L, q) { mgFrostBeamDraw(L, { ...q, u1: 6, pal: MG_ICE1, w: q.w * 1.2, seed: 7, grow: 0.06, travel: 0, dip: 0 }); }

// ---- the moves that change with it
// the lance: the beam runs out from the hand and skims the floor; the path freezes behind its head and ice grows up out
// of it, leaning the way the beam went; the path then breaks from the near end outward
Object.assign(MG_ACTS.lance1, {
  line: 'Points his left hand down; the gauntlet gathers cold and a beam strikes the floor and sweeps out along it, ice spikes forming where it hits. Icicles shoot up slanted behind it as it goes, then break from the near end outward.', dur: 3.2,
  ev: [
    [0.15, T => { const o = mgAhead(T, 26, -6); T.fx.warn(mgLane(o.x, o.y, T.dir, 720, 46), 1.0, 'lance'); T.fx.sigil(T.hand('L').x, T.hand('L').y, 10, 22, 0.5, 0.95, { spin: 2 }); }],
    [0.3, T => { T.fx.mote(T.hand('L'), 16, { gather: true, r: 60, life: 0.6 }); T.fx.blizzard(T.hand('L').x, T.hand('L').y, 40, 14, { swirl: 220, life: 0.5 }); }],
    [0.7, T => { T.fx.mote(T.hand('L'), 12, { gather: true, r: 40, life: 0.4 }); T.fx.flash(T.hand('L'), 200, 0.8, 0.5); }],
    [1.1, T => {
      // a beam from the hand dives to the floor and runs along it at an even pace; the frost line and icicles follow its head
      const h = T.hand('L'), e = mgAhead(T, 740, -6), tr = 0.95, n = 30, f0 = T.fx, dv = 0.07;
      // one straight beam from the hand to where it strikes the floor; the strike point sweeps out along the lane
      const bq = f0.fbeam(h.x, h.y, h.u, lerp(h.x, e.x, dv), lerp(h.y, e.y, dv), { w: 7, life: tr + 0.45, u1: 4, grow: 0.06, keep: tr });
      for (let k = 1; k <= 60; k++) { const fb = lerp(dv, 1, k / 60); f0.after(tr * fb, () => { bq.x1 = lerp(h.x, e.x, fb); bq.y1 = lerp(h.y, e.y, fb); }); }
      f0.flash(h, 240, 1, 0.4, 3); f0.nova(h.x, h.y, 2, 26, 0.3);
      const s0 = { x: lerp(h.x, e.x, dv), y: lerp(h.y, e.y, dv) };
      f0.after(tr * dv, () => { f0.nova(s0.x, s0.y, 4, 40, 0.35); f0.crack(s0.x, s0.y, 34, 6, 2.0); });
      const nx = -Math.sin(T.dir), ny = Math.cos(T.dir);
      for (let i = 0; i < n; i++) {
        const f = (i + 1) / n, fb = lerp(dv, 1, f), x = lerp(h.x, e.x, fb), y = lerp(h.y, e.y, fb), d = tr * fb;
        // the head: a moving light, chips kicked up, the floor cracking under it
        f0.after(d, () => {
          f0.flash({ x, y, u: 4 }, 90, 0.55, 0.22);
          f0.crack(x, y, 20, 3, 1.6 + (1 - f) * 0.4);
          if (i % 2 === 0) { f0.shatter({ x, y, u: 4 }, 3, 0.6); f0.spark({ x, y, u: 4 }, 4, 0.7); }
          if (i % 5 === 0) f0.mist({ x, y }, 22, 2, 0.9);
        });
        f0.frost(x, y, 46, { delay: d, grow: 0.08, hold: 1.5, ferns: 3 });
        // icicles erupt just behind the head, slanted forward along its path, in staggered pairs
        const side = (i % 2 ? 1 : -1) * rand(5, 13), hh = lerp(46, 84, f) * rand(0.85, 1.15);
        f0.spike(x + nx * side, y + ny * side, { delay: d + 0.07, strain: 0, grow: 0.09, h: hh, w: 13, lean: T.dir + rand(-0.12, 0.12), tilt: rand(0.55, 0.7), hold: 0.9 });
        if (i % 3 === 1) f0.spike(x - nx * side * 1.6, y - ny * side * 1.6, { delay: d + 0.11, strain: 0, grow: 0.09, h: hh * 0.6, w: 10, lean: T.dir + rand(-0.3, 0.3), tilt: rand(0.5, 0.65), hold: 0.85 });
      }
      f0.after(tr + 0.05, () => mgBoom(T, e, 80, { shake: 3 }));
    }],
  ],
});
// the orb: it is built of ice as it grows (shards drawn in to it), and its shell breaks when it bursts
MG_ACTS.orb1.ev.push(
  ...[0.4, 0.6, 0.8, 1.0].map(t => [t, T => { const q = T.orb; if (!q) return; for (let i = 0; i < 5; i++) { const a = rand(TAU), r = rand(60, 110); T.fx.motes.push({ x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r, u: q.u + rand(-30, 30), to: { x: q.x, y: q.y, u: q.u }, vx: 0, vy: 0, vu: 0, t: 0, life: 0.4 }); } }]),
);
