'use strict';
// Hale and Hollow's effects (a concept, tools/ only). Their one idea is RUST AND BONE: iron that has done this work for
// years (rust-red under a bone-white edge) and a tarred rope that lights bone white. Everything comes from a cause:
// - the axe leaves a smear along the path its head really took, only while it moves fast;
// - iron that meets stone throws chips, a dust ring and a crack, and a rust-and-bone impact star; dragged, it sparks
//   and leaves a scar in the stones that wears away in steps;
// - the rope kicks up dust where it lifts off the stones, twangs where it goes tight, and sheds fibres when it parts;
// - a thrown hook leaves a short streak, and bites with sparks;
// - feet throw dust when they run, and landings ring.
// Pixel art throughout: whole pixels, a short ramp, see-through in quarters. Nothing pulses for show.

const TW_RUST = ['#1a0d0a', '#6b2a1c', '#c9b8a4', '#f6efe4'];      // outline, deep, light, edge
// How strong every effect is (the user, 2026-12-06: "add that polish to the entire kit please, with boosted vfx"):
// counts, sizes and rates scale with it. film.html ?vfx=1 shows them as they were
let TW_VFX = 2;
const twV = (n, k = 1) => n * (1 + (TW_VFX - 1) * k);
const twN = (n, k = 1) => Math.round(twV(n, k));
// his colour's sparks: embers of rust (Hale) or verdigris (Hollow)
const twEmbers = who => { const e = (typeof TW_AURA !== 'undefined' ? TW_AURA[who || 'hale'] : null); return e ? [e.edge[3], e.edge[2], e.edge[1]] : TW_SPARKS; };
const TW_SMEAR = [['#e9d8c0', 0.75], ['#8a3a22', 0.5], ['#1a0d0a', 0.25]];
const TW_STAR = ['#1a0d0a', '#8a3a22', '#e9d8c0', '#ffffff'];
const TW_CHIPS = ['#efe8dc', '#9a9288', '#55504a'];
const TW_SPARKS = ['#fff6e0', '#ffc070', '#b4501c'];
const TW_FIBRE = ['#f6efe4', '#c9b8a4', '#6b5a48'];
const TW_WOOD = ['#d8b080', '#8a5c34', '#3f2c1d'];
const twPack = (h, a = 1) => { const q = hexRGB(h); return packRGB(q[0], q[1], q[2], Math.round(a * 4) / 4 * 255); };

// a smear behind something fast: get() gives { a: the outer point, b: the inner point } each step, or null
class TwTrail {
  constructor(get, o = {}) { this.get = get; this.pts = []; this.o = { min: 260, keep: 0.12, edge: true, ...o }; }
  step(t) {
    const q = this.get(); if (!q) { this.pts = []; return; }
    const o = this.o.rel ? this.o.rel() : { x: 0, y: 0 };
    this.pts.push({ t, a: { ...q.a }, b: { ...q.b }, o });
    while (this.pts.length && t - this.pts[0].t > this.o.keep) this.pts.shift();
  }
  draw(L, t) {
    const P = this.pts, scr = p => [scrX(p.x, p.y) * ART_S, scrY(p.x, p.y, p.u) * ART_S];
    // (a rope leaves ghosts of itself, thin lines where it just was, not a filled smear)
    if (this.o.rope) {
      const st = Math.max(2, Math.floor(P.length / 3));
      for (let i = P.length - 1 - st; i >= 0; i -= st) {
        const q = P[i + 1], p = P[i], v = Math.hypot(q.a.x - p.a.x, q.a.y - p.a.y, q.a.u - p.a.u) / Math.max(1 / 120, q.t - p.t);
        if (v < this.o.min) continue;
        const age = (t - p.t) / this.o.keep, [x0, y0] = scr(p.a), [x1, y1] = scr(p.b);
        L.line(x0, y0, x1, y1, twPack('#e9e2d4', age < 0.5 ? 0.5 : 0.25));
      }
      return;
    }
    for (let i = 1; i < P.length; i++) {
      // (how fast it swings, not how fast whoever holds it is running)
      const p = P[i - 1], q = P[i], v = Math.hypot(q.a.x - p.a.x - (q.o.x - p.o.x), q.a.y - p.a.y - (q.o.y - p.o.y), q.a.u - p.a.u) / Math.max(1 / 120, q.t - p.t);
      if (v < this.o.min) continue;
      // newest bone, then rust, then a dark ghost; only the leading edge is white
      const age = (t - q.t) / this.o.keep, ci = age < 0.3 ? 0 : age < 0.6 ? 1 : 2;
      // (the faster the blade, the more of it smears: from its edge only, to half the haft)
      const f = this.o.grow ? 0.4 + 0.6 * clamp((v - this.o.min) / 520, 0, 1) : 1, mid = (a, b) => ({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), u: lerp(a.u, b.u, f) });
      L.poly([scr(p.a), scr(q.a), scr(mid(q.a, q.b)), scr(mid(p.a, p.b))], twPack(TW_SMEAR[ci][0], TW_SMEAR[ci][1]));
      if (this.o.edge && ci === 0) { const [x0, y0] = scr(p.a), [x1, y1] = scr(q.a); L.line(x0, y0, x1, y1, twPack('#ffffff')); }
    }
  }
}

const TwFX = {
  stars: [], scars: [], trails: [], q: [], cracks: [], bits: [], S: null, last: {}, t: 0,
  start(S) {
    this.S = S; this.stop = 0; if (typeof TwSmash !== 'undefined') TwSmash.clear(); this.land = null; this.hushT = 0; this.stars = []; this.scars = []; this.q = []; this.cracks = []; this.bits = []; this.t = 0; this.last = { imp: -9, step: {}, z: {}, head: null, rope: {} };
    const hale = S.hale.rig, hollow = S.hollow.rig;
    if (S.rope) S.rope.ghost = false;
    // every footfall: Hale's stamp throws grit (and shakes the yard when he runs); Hollow's long quiet stride hardly does
    hale.onStep = (ft, sp) => { FX.dust(ft.x, ft.y, sp > 200 ? 5 : 2, null, { speed: 50 + sp * 0.15, size: 7 }); if (sp > 260) { Cam.shake(0.8, 0.1); FX.bitBurst(ft.x, ft.y, 1, 2, { cols: TW_CHIPS, speed: 60, up: 80, life: 0.35 }); } };
    hollow.onStep = (ft, sp) => { if (sp > 160) FX.dust(ft.x, ft.y, 2, null, { speed: 40, size: 5 }); };
    this.trails = [
      // the axe: from the head to a little over half way down the haft
      new TwTrail(() => { const X = !hale.noAxe && hale.J && hale.J.axe; if (!X) return null; const L = X.L / AU; return { a: hale.axeAt(L), b: hale.axeAt(L * 0.5) }; }, { keep: twV(0.11, 0.4), grow: true, rel: () => ({ x: S.hale.x, y: S.hale.y }) }),
      // the hook on the end of the long rope, in flight: a thin streak
      new TwTrail(() => { const R = S.rope; if (!R || !R.on || !R.hook) return null; const e = R.P[R.N - 1], f = R.P[R.N - 3]; return { a: e, b: { x: lerp(e.x, f.x, 0.5), y: lerp(e.y, f.y, 0.5), u: lerp(e.u, f.u, 0.5) } }; }, { min: 420, keep: 0.09, edge: false }),
      // the hook in his hand, when he whips it round
      new TwTrail(() => { const H = !hollow.noHook && hollow.hook; if (!H || H.length < 3) return null; return { a: H[H.length - 1], b: H[H.length - 3] }; }, { min: 380, keep: 0.08, edge: false, rel: () => ({ x: S.hollow.x, y: S.hollow.y }) }),
    ];
    // a rope turned in great loops (Stripes): its belly smears like a skipping rope
    for (const [i, j] of [[5, 9], [9, 13], [13, 17], [17, 21], [21, 25]]) this.trails.push(new TwTrail(() => { const R = S.rope; if (!R || !R.on || !(R.script || R.ghost)) return null; return { a: R.P[i], b: R.P[j] }; }, { min: 300, keep: 0.12, edge: false, rope: true }));
    // anything thrown that the scene put in the room (the Relay's axe)
    for (const th of (G.room.things || [])) if (th instanceof TwFlyAxe) this.trails.push(new TwTrail(() => {
      const q = th.pose(TwScene.t); if (!q) return null; const L = 84 * TW_LOOK.axe * AU, b = { x: q.x - q.w.x * L * 0.62, y: q.y - q.w.y * L * 0.62, u: q.u - q.w.u * L * 0.62 };
      return { a: { x: b.x + q.w.x * L, y: b.y + q.w.y * L, u: b.u + q.w.u * L }, b: { x: b.x + q.w.x * L * 0.75, y: b.y + q.w.y * L * 0.75, u: b.u + q.w.u * L * 0.75 } };
    }, { min: 300, keep: 0.14 }));
  },

  // something to do a moment from now (a fissure running down a lane, a second rattle of chips)
  later(dt, fn) { this.q.push({ at: this.t + dt, fn }); },
  // what to do when the axe really meets the stones (the body follows its keys a moment late): run at the measured
  // landing, or after max seconds if none comes
  onLand(fn, max = 0.3) { this.land = { fn, at: this.t + max }; },
  // for a while, the axe meeting the stones is set down, not struck (a wind-up that dips low, the kneel of Whet, an
  // axe pulled out of the stones): a scrape of grit and a little dust, no crater
  hush(dur) { this.hushT = this.t + dur; },
  setDown(h) { FX.dust(h.x, h.y, 4, null, { speed: 50, size: 7 }); FX.bitBurst(h.x, h.y, 1, 4, { cols: TW_CHIPS, speed: 70, up: 70, life: 0.4 }); this.rubble(h.x, h.y, 8, 2); },
  // ---- the pieces
  // a split running away through the stones from (x, y) along ang: each step a burst of chips, dust, and a crack
  fissure(x, y, ang, len, o = {}) {
    const step = o.step || 60, speed = o.speed || 1100, ds = [];
    if (o.wide && typeof TwSmash !== 'undefined') TwSmash.rift(x, y, ang, len, o.wide * 0.55, o.who || 'hale', { from: o.from, gap: o.gap, speed, life: o.life });
    for (let d = o.from || 40; d <= len; d += step) ds.push(d);
    // (always right to the end)
    if (len > (o.from || 40) && (!ds.length || ds[ds.length - 1] < len - 8)) ds.push(len);
    ds.forEach((d, i) => {
      const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d, k = 1 - d / len * 0.6;
      this.later(d / speed, () => {
        FX.bitBurst(px, py, 2, Math.round(5 * k + 2), { cols: TW_CHIPS, speed: 90, up: 170 * k + 60, life: 0.55 });
        FX.dust(px, py, 3, ang, { speed: 80 });
        if (i % 3 === 2) this.crack(px, py, 12 * k + 8, 1.6);
        this.split({ x: px - Math.cos(ang) * step, y: py - Math.sin(ang) * step }, { x: px, y: py }, 2.4);
        this.rubble(px, py, 14, 2);
        // (wide: a lane, not a crack: flagstones thrown up along both edges, tipping outward, his colour out of the gap)
        if (o.wide && !(o.gap && d > o.gap[0] && d < o.gap[1])) {
          const nx = -Math.sin(ang), ny = Math.cos(ang), hw = o.wide / 2;
          for (const sd of [-1, 1]) {
            const e = hw * rand(0.55, 0.8), a = ang + sd * Math.PI / 2 + rand(-0.2, 0.2);
            TwSmash.slabs.push({ x: px + nx * sd * e, y: py + ny * sd * e, a, w: rand(18, 26), d: rand(13, 18), t: -rand(0, 0.04), life: o.life ? o.life + 0.5 - d / speed : 3.4, tail: o.life ? 0.5 : 1.4, top: rand(0.9, 1.2) * k + 0.2, rest: rand(0.2, 0.45) });
            FX.dust(px + nx * sd * hw, py + ny * sd * hw, 2, a, { speed: 120, size: 9, up: 40, life: 0.9 });
          }
          FX.bitBurst(px, py, 4, twN(4, 1), { cols: twEmbers(o.who), speed: 70, up: 260 * k + 80, life: 0.8 });
          const T = typeof TwStage !== 'undefined' && TwStage[o.who || 'hale'];
          if (T && i % 2 === 0 && !twOff(T)) TwAura.burst(T, px, py, twN(3), { out: 0.5 });
        }
      });
    });
  },
  // loose bits of stone left lying where something hit, worn away in steps
  rubble(x, y, r, n) { for (let i = 0; i < n; i++) { const a = rand(TAU), d = rand(0.3, 1) * r; this.bits.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.9, c: pick(TW_CHIPS), big: Math.random() < 0.3, life: rand(2, 3.2), max: 3.2 }); } },
  // a crack in the stones the game's own way (its jagged walk), but lit rust and bone, not blue
  crack(x, y, r, life = 1.8) { FX.crack(x, y, r, life); this.cracks.push(FX.cracks.pop()); },
  // a split running straight from a to b: a jagged line of crack
  split(a, b, life = 2.2) {
    const px = [], N = 5, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    let p0 = [0, 0];
    for (let j = 1; j <= N; j++) {
      const k = j / N, w = j < N ? rand(-1, 1) * len * 0.07 : 0, p1 = [dx * k + nx * w, dy * k + ny * w];
      const X0 = p0[0] * ART_S, Y0 = p0[1] * ART_S * TILT, ex = (p1[0] - p0[0]) * ART_S, ey = (p1[1] - p0[1]) * ART_S * TILT, m = Math.max(1, Math.ceil(Math.max(Math.abs(ex), Math.abs(ey)))), flat = Math.abs(ex) > Math.abs(ey);
      for (let i = 0; i < m; i++) { const q = i / m, d = (j - 1 + q) / N, X = Math.round(X0 + ex * q), Y = Math.round(Y0 + ey * q); px.push([X, Y, d * 0.6]); if (j > 1 && j < N) px.push([X + (flat ? 0 : 1), Y + (flat ? 1 : 0), d * 0.6 + 0.1]); }
      p0 = p1;
    }
    this.cracks.push({ x: a.x, y: a.y, px, life, max: life });
  },
  drawCrack(L, c) {
    const X = Math.round(scrX(c.x, c.y) * ART_S), Y = Math.round(scrY(c.x, c.y) * ART_S), a = c.life / c.max;
    const reach = Math.min(1, (c.max - c.life) / 0.07 + 0.2) * Math.min(1, a * 2);
    const lip = packRGB(232, 222, 204, 64), dark = packRGB(14, 8, 6, 225);
    const glow = a > 0.9 ? ['#fff1dc', '#d8945a'] : a > 0.78 ? ['#e8b080', '#8a3a22'] : a > 0.64 ? ['#9a4426', '#4a1a10'] : a > 0.5 ? ['#4a1a10', null] : null;
    const on = c.px.filter(p => p[2] <= reach);
    for (const [x, y] of on) L.dot(X + x + 1, Y + y + 1, lip);
    for (const [x, y] of on) L.dot(X + x, Y + y, dark);
    if (!glow) return;
    const [g0, g1] = glow.map(h => h && twPack(h));
    for (const [x, y, d] of on) { const g = d < 0.16 * a ? g0 : d < 0.48 * a ? g1 : 0; if (g) L.dot(X + x, Y + y, g); }
  },
  // a wink of light along an edge as a big move starts (the axe's edge, or the hook)
  // Hollow's hits (the audit found his rope moves read as nothing next to the axe): quick and nasty, not heavy. A hard
  // white star, a ring in his verdigris and a pale one after it, embers of his colour and rope fibres, grit kicked out
  // low and a flash in the stones when it is at the floor, his aura out of it, a small shake. o.ang throws it one way.
  sting(x, y, u = 4, p = 1, o = {}) {
    const E = twEmbers('hollow'), col = typeof TW_AURA !== 'undefined' ? TW_AURA.hollow.edge[2] : '#4cb882', dir = o.ang === undefined ? {} : { ang: o.ang, spread: 0.8 };
    this.star(x, y, u, 0.6 + p * 0.5, o.ang || 0.4);
    FX.ring(x, y, u, twV(26 + p * 22, 0.5), col, 0.3, 2 + p);
    this.later(0.05, () => FX.ring(x, y, u, twV(40 + p * 30, 0.5), '#d8ccb8', 0.38, 1.5));
    FX.bitBurst(x, y, u, twN(5 + p * 7), { cols: E, speed: 150 + p * 60, up: 160, life: 0.6, ...dir });
    FX.bitBurst(x, y, u, twN(4 + p * 6), { cols: TW_FIBRE, speed: 120, up: 120, life: 0.7, ...dir });
    if (u < 14) {
      FX.dust(x, y, twN(4 + p * 4), o.ang ?? null, { speed: 110 + p * 40, size: 7, up: 30, life: 0.6 });
      if (typeof TwSmash !== 'undefined') TwSmash.flashes.push({ x, y, t: 0, life: 0.26, r: twV(18 + p * 12, 0.4), who: 'hollow' });
      if (p >= 1) this.crack(x, y, 10 + p * 6, 1.4);
    }
    const T = typeof TwStage !== 'undefined' && TwStage.hollow; if (T && typeof TwAura !== 'undefined' && !twOff(T)) TwAura.burst(T, x, y, twN(4 + p * 4), { out: 0.6 + p * 0.3 });
    Cam.shake(1 + p * 1.6, 0.18);
  },
  glint(p) { this.stars.push({ x: p.x, y: p.y, z: p.u, size: 9, ang: 0.4, life: 0.2, max: 0.2 }); },
  star(x, y, z, power = 1, ang = 0) { this.stars.push({ x, y, z, size: 14 + power * 14, ang, life: 0.17, max: 0.17 }); },
  // iron into stone
  impact(x, y, p = 1, o = {}) {
    // (a scene's own blow and the axe's measured one are the same blow: once only)
    const L = this.last.ip; if (L && this.t - L.t < 0.2 && Math.hypot(L.x - x, L.y - y) < 140 && L.p >= p) return;
    this.last.ip = { x, y, p, t: this.t }; this.last.imp = this.t; const S0 = this.S;
    this.star(x, y, 4, p, o.ang || 0);
    // chips, and a few real lumps of stone that bounce and lie a while
    FX.bitBurst(x, y, 3, twN(10 + p * 12), { cols: o.cols || TW_CHIPS, speed: 150 + p * 90, up: 220 + p * 90, life: 0.7 });
    // (boosted) a shower of embers in his colour thrown high out of the blow, falling back as they cool
    if (p > 0.6) FX.bitBurst(x, y, 6, twN(6 + p * 8, 1.5) - 6, { cols: twEmbers(o.who), speed: 120 + p * 70, up: 300 + p * 80, life: 0.95 });
    // (the stones giving way: a crater, flipped slabs, thrown lumps, a flash, his aura out of the break: twins-aura.js)
    if (typeof TwSmash !== 'undefined') TwSmash.hit(x, y, p, o.who || 'hale');
    this.rubble(x, y, twV(14 + p * 16, 0.5), twN(5 + p * 5));
    // a plume of grit, low and heavy
    FX.dust(x, y, twN(10 + p * 10), null, { speed: 140 + p * 60, size: 9, up: 110, life: 0.9 });
    { const n = twN(14 + p * 6, 0.6); for (let i = 0; i < n; i++) FX.dust(x, y, 1, i / n * TAU + rand(-0.1, 0.1), { speed: twV(200 + p * 90, 0.3), size: 8, up: 26, life: 0.7 }); }
    // (boosted) a wall of heavy dust shoved out a moment later, slower and bigger, that hangs
    if (p > 0.8) this.later(0.05, () => { const n = twN(8 + p * 4, 1.5) - 8; for (let i = 0; i < n; i++) FX.dust(x, y, 1, i / n * TAU + rand(-0.15, 0.15), { speed: 110 + p * 40, size: 13, up: 40, life: 1.3 }); });
    this.later(0.12, () => FX.dust(x, y, Math.round(4 + p * 3), null, { speed: 30, size: 12, up: 30, life: 1.6 }));
    if (S0 && p > 0.9 && !o.quiet) this.later(0.4, () => this.breath(S0.hale));
    // a hard ring of dust and air, and a wider one in his colour (rings light the yard as they go)
    const col = typeof TW_AURA !== 'undefined' ? TW_AURA[o.who || 'hale'].edge[2] : '#c9784a';
    FX.ring(x, y, 6, twV(40 + p * 36, 0.4), '#d8ccb8', 0.34, 4 + p * 2);
    if (p > 0.9) FX.ring(x, y, 10, twV(70 + p * 46, 0.4), col, 0.46, 4 + p * 2.5);
    if (p > 1.2) this.later(0.08, () => FX.ring(x, y, 20, twV(90 + p * 50, 0.4), '#8a8278', 0.5, 2));
    // (boosted) a second, wider wave in his colour running on behind the first
    if (p > 0.6 && TW_VFX > 1) this.later(0.06, () => FX.ring(x, y, 14, twV(55 + p * 40, 0.9), col, 0.5, 2 + p));
    if (p > 0.8) this.crack(x, y, 20 + p * 20, 1.8);
    // (loud: a hard shake, a punch of the camera and a dead stop of a few frames on anything big)
    Cam.shake(3 + p * 4.5, 0.32); if (p > 0.8) Cam.punch(0.014 * p);
    if (!o.quiet) this.stop = Math.max(this.stop || 0, p >= 1.2 ? 0.085 : p >= 0.8 ? 0.05 : 0);
  },
  // one of them lights up to act: not a quiet wink but a roar. His aura bursts off him, a ring of his colour and a ring
  // of dust run out from his feet, grit jumps off the stones and the yard shakes a little
  roar(T) {
    const J = T.rig.J, c = J && J.chest; if (!c || T.y < this.S.mid.y - 1200) return;
    const col = typeof TW_AURA !== 'undefined' ? TW_AURA[T.who].edge[2] : '#c9784a';
    if (typeof TwAura !== 'undefined') {
      TwAura.burst(T, c.x, c.y, twN(T.who === 'hale' ? 16 : 12), { out: 1.3 }); TwAura.burst(T, T.x, T.y, twN(8), { out: 1.8 });
      // (boosted) his aura flares straight up off his shoulders and head, a column of it for a moment
      const J2 = T.rig.J; if (TW_VFX > 1 && J2.head) for (const q of [J2.head, J2.aR[0], J2.aL[0]]) for (let i = 0; i < twN(4, 1.5) - 4; i++) TwAura.spawn(T, q, { vx: rand(-14, 14), vy: rand(-8, 8), up: rand(2.2, 3.2), w: 4, life: rand(0.5, 0.75), lit: 1 });
    }
    FX.ring(T.x, T.y, 10, twV(76, 0.4), col, 0.42, 3); this.later(0.09, () => FX.ring(T.x, T.y, 16, twV(110, 0.4), '#d8ccb8', 0.55, 2));
    { const n = twN(14); for (let i = 0; i < n; i++) FX.dust(T.x, T.y, 1, i / n * TAU, { speed: 170, size: 7, up: 20, life: 0.6 }); }
    FX.bitBurst(T.x, T.y, 1, twN(T.who === 'hale' ? 10 : 6), { cols: TW_CHIPS, speed: 90, up: 200, life: 0.45 });
    if (TW_VFX > 1) FX.bitBurst(c.x, c.y, c.u, twN(6, 1.5) - 6, { cols: twEmbers(T.who), speed: 80, up: 160, life: 0.7 });
    Cam.shake(T.who === 'hale' ? 2.2 : 1.6, 0.22);
  },
  // Hollow's hook cracked like a whip: at the top of a fast flick, a white crack, a snap of air and a small jolt
  whip(p) {
    this.star(p.x, p.y, p.u, twV(0.75, 0.5), 0.8); FX.ring(p.x, p.y, 3, twV(46, 0.6), '#e9e2d4', 0.26, 2.5); FX.bitBurst(p.x, p.y, p.u, twN(6), { cols: TW_FIBRE, speed: 130, up: 110, life: 0.6 });
    if (TW_VFX > 1) { FX.ring(p.x, p.y, 4, twV(26, 0.8), twEmbers('hollow')[1], 0.3, 2); FX.bitBurst(p.x, p.y, p.u, twN(5, 1.5) - 5, { cols: twEmbers('hollow'), speed: 110, up: 90, life: 0.5 }); }
    for (let i = 0; i < twN(6); i++) FX.spark(p.x, p.y, { z: p.u, vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(-20, 60), life: rand(0.2, 0.35), size: 1, drag: 4, grav: 0, color: '#f6efe4' });
    Cam.shake(1.2, 0.12);
  },
  sparks(x, y, u, n, ang) { FX.bitBurst(x, y, u, twN(n), { cols: TW_SPARKS, speed: 220, up: 160, life: 0.42, ...(ang === undefined ? {} : { ang, spread: 0.9 }) }); },
  fibres(x, y, u, n = 14) { FX.bitBurst(x, y, u, twN(n), { cols: TW_FIBRE, speed: 150, up: 170, life: 0.85 }); },
  chips(x, y, u, n = 12, cols = TW_WOOD) { FX.bitBurst(x, y, u, twN(n), { cols, speed: 180, up: 220, life: 0.7 }); },
  // the rope going tight: a short ring and a bone flash where it seats
  twang(p, R) {
    FX.ring(p.x, p.y, 3, twV(30, 0.6), '#e9e2d4', 0.24, 2.5); this.star(p.x, p.y, p.u, twV(0.4, 0.6), 0); FX.bitBurst(p.x, p.y, p.u, twN(5), { cols: TW_FIBRE, speed: 90, up: 90, life: 0.5 });
    // the jolt shakes old dust out of the strands, all along it
    if (R && R.P) for (let i = 2; i < R.N - 1; i += 3) { const q = R.P[i]; FX.spark(q.x, q.y, { z: q.u, vx: rand(-15, 15), vy: rand(-10, 10), vz: rand(10, 40), life: rand(0.5, 0.9), size: rand(3, 6), drag: 3, grav: 30, color: 'rgba(150,140,128,0.4)', soft: true }); }
  },
  // Hale's breath after a big blow, hanging in the cold air in front of his hood
  breath(T) {
    const J = T && T.rig.J, h = J && J.head; if (!h || T.y < this.S.mid.y - 1200) return;
    const a = T.ang;
    for (let i = 0; i < 5; i++) FX.spark(h.x + Math.cos(a) * 8, h.y + Math.sin(a) * 8, { z: h.u - 6, vx: Math.cos(a) * rand(14, 30) + rand(-6, 6), vy: Math.sin(a) * rand(14, 30), vz: rand(4, 14), life: rand(0.7, 1.1), size: rand(3, 6), drag: 2, grav: -6, color: 'rgba(228,224,214,0.35)', soft: true });
  },
  // a hook biting something hard
  bite(p) { this.sting(p.x, p.y, p.u, 1.0); this.sparks(p.x, p.y, p.u, 10); this.star(p.x, p.y, p.u, twV(0.5, 0.5), 0.4); if (TW_VFX > 1) FX.ring(p.x, p.y, 3, twV(20, 0.8), twEmbers('hollow')[1], 0.24, 2); },
  // the long dust of a body dragged or skidding, and its heel scars
  scar(a, b, life = 2.6) { this.scars.push({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, life, max: life }); },
  // something hit: Hale rings like iron, Hollow's coat gives a puff of dust
  hit(T, src) {
    const J = T.rig.J, c = J && J.chest; if (!c) return;
    const a = src ? Math.atan2(c.y - src.y, c.x - src.x) : 0;
    if (T.who === 'hale') { this.sparks(c.x, c.y, c.u, 6, a); this.star(c.x, c.y, c.u, 0.4, a); }
    else for (let i = 0; i < 6; i++) FX.spark(c.x + rand(-4, 4), c.y, { z: c.u + rand(-6, 6), vx: Math.cos(a + rand(-0.8, 0.8)) * rand(40, 120), vy: Math.sin(a + rand(-0.8, 0.8)) * rand(40, 120), vz: rand(10, 60), life: rand(0.3, 0.6), size: rand(3, 6), drag: 4, grav: 40, color: 'rgba(120,112,128,0.45)', soft: true });
  },

  // ---- each step: what the bodies and the rope did
  step(dt, t) {
    const S = this.S; if (!S) return;
    this.t = t;
    if (typeof TwSmash !== 'undefined') TwSmash.step(dt);
    for (const e of this.q.filter(e => e.at <= t)) e.fn(); this.q = this.q.filter(e => e.at > t);
    if (this.land && t >= this.land.at) { const L = this.land; this.land = null; L.fn(null); }
    // a warning starts: the edge winks (Hale's axe, Hollow's hook)
    for (const T of [S.hale, S.hollow]) {
      const was = this.last['lit' + T.who] || 0;
      if (T.litOn && !was && t > 0.05) {
        if (T.who === 'hale' && !T.rig.noAxe && T.rig.J.axe) this.glint(T.rig.axeAt(T.rig.J.axe.L / AU - 6, 9));
        else if (T.who === 'hollow' && T.rig.hook && !T.rig.noHook) this.glint(T.rig.hook[T.rig.hook.length - 1]);
        if (t - (this.last['roar' + T.who] || -9) > 0.9) { this.last['roar' + T.who] = t; this.roar(T); }
      }
      this.last['lit' + T.who] = T.litOn;
    }
    for (const s of this.stars) s.life -= dt; this.stars = this.stars.filter(s => s.life > 0);
    for (const s of this.scars) s.life -= dt; this.scars = this.scars.filter(s => s.life > 0);
    for (const s of this.cracks) s.life -= dt; this.cracks = this.cracks.filter(s => s.life > 0);
    for (const s of this.bits) s.life -= dt; this.bits = this.bits.filter(s => s.life > 0);
    for (const tr of this.trails) tr.step(t);
    // the axe head: does it hit the stones, or scrape along them?
    const R = S.hale.rig, X = R.J && R.J.axe;
    if (X) {
      // (whichever is lower: the top of the head, or the middle of the edge, so a blow edge-first lands where the edge bites)
      const h1 = R.axeAt(X.L / AU - 4), h2 = R.axeAt(X.L / AU - 6 * twHeadK(), 25 * twHeadK()), h = h2.u < h1.u ? h2 : h1, q = this.last.head;
      if (q) {
        const vd = (q.u - h.u) / dt, vh = Math.hypot(h.x - q.x, h.y - q.y) / dt;
        if (q.u > 7 && h.u <= 7 && vd > 220 && t - this.last.imp > 0.3) { const L = this.land; this.land = null; if (L) { this.last.imp = t; L.fn(h); } else if (t < (this.hushT || 0)) { this.last.imp = t; this.setDown(h); } else { this.last.imp = t; this.impact(h.x, h.y, clamp(vd / 650, 0.5, 2.2)); } }
        else if (h.u < 7 && vh > 140) { if (Math.random() < 0.6) this.sparks(h.x, h.y, 2, 1); this.scar(q, h); }
      }
      this.last.head = { x: h.x, y: h.y, u: h.u };
    } else this.last.head = null;
    // holding a warning: rust flakes drift off the raised axe and grit shivers on the stones round his feet; Hollow's
    // rope sheds fibres from his hand
    if (S.hale.litOn && S.hale.y > S.mid.y - 1200) {
      const X2 = R.J && R.J.axe;
      if (X2 && Math.random() < dt * 9) { const p = R.axeAt(X2.L / AU - rand(2, 10), rand(-4, 8)); FX.bit(p.x, p.y, { z: p.u, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(0, 30), life: rand(0.5, 0.8), grav: 260, drag: 3, cols: ['#c9784a', '#8a3a22', '#4a1a10'] }); }
      if (Math.random() < dt * 8) { const f = pick(R.feet.ft); FX.bit(f.x + rand(-18, 18), f.y + rand(-10, 10), { z: 1, vx: rand(-10, 10), vy: rand(-6, 6), vz: rand(40, 80), life: 0.3, grav: 500, cols: TW_CHIPS }); }
    }
    if (S.hollow.litOn && S.hollow.y > S.mid.y - 1200 && Math.random() < dt * 7) { const h = S.hollow.rig.J.aR[2]; FX.bit(h.x, h.y, { z: h.u, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(10, 40), life: rand(0.5, 0.8), grav: 90, drag: 3, cols: TW_FIBRE }); }
    // a blade swung fast and low drags a wake of dust along the stones beneath it
    if (X) { const h = R.axeAt(X.L / AU - 6), w = this.last.wk; if (w) { const v = Math.hypot(h.x - w.x, h.y - w.y) / dt; if (h.u < 40 && v > 480 && Math.random() < 0.8) FX.dust(h.x, h.y, 2, Math.atan2(h.y - w.y, h.x - w.x), { speed: 90 + v * 0.1, size: 7, up: 30 }); } this.last.wk = { x: h.x, y: h.y }; } else this.last.wk = null;
    // (boosted) iron swung hard sheds embers of rust off its edge, and the flying hook sheds verdigris: a few a step,
    // left hanging behind the blade where it passed
    if (TW_VFX > 1 && typeof TwAura !== 'undefined') {
      if (X) { const e = R.axeAt(X.L / AU - 5, 20 * twHeadK()), w = this.last.em; if (w) { const v = Math.hypot(e.x - w.x - (S.hale.x - w.bx), e.y - w.y - (S.hale.y - w.by), e.u - w.u) / dt; if (v > 420 && Math.random() < (TW_VFX - 1) * 1.2) TwAura.ember(S.hale, e, { vx: (e.x - w.x) / dt * 0.05, vy: (e.y - w.y) / dt * 0.05, up: 0.6 }); } this.last.em = { x: e.x, y: e.y, u: e.u, bx: S.hale.x, by: S.hale.y }; } else this.last.em = null;
      const H2 = !S.hollow.rig.noHook && S.hollow.rig.hook, e2 = H2 && H2[H2.length - 1], w2 = this.last.hem;
      if (e2 && w2) { const v = Math.hypot(e2.x - w2.x, e2.y - w2.y, e2.u - w2.u) / dt; if (v > 380 && Math.random() < (TW_VFX - 1) * 1.1) TwAura.ember(S.hollow, e2, { up: 0.5 }); }
      this.last.hem = e2 ? { x: e2.x, y: e2.y, u: e2.u } : null;
    }
    // dragged on his heels: each foot ploughs a scar
    if (S.skid) { const F = S.hale.rig.feet.ft, was = this.last.feet || []; F.forEach((f, i) => { if (was[i]) this.scar(was[i], f, 3); }); this.last.feet = F.map(f => ({ x: f.x, y: f.y })); } else this.last.feet = null;
    // feet and landings
    for (const T of [S.hale, S.hollow]) {
      const k = T.who, z = T.z || 0, pz = this.last.z[k] || 0;
      if (pz > 8 && z <= 1) { FX.dust(T.x, T.y, twN(16)); FX.ring(T.x, T.y, 6, twV(56, 0.5), '#c9b8a4', 0.34, 3); { const n = twN(12); for (let i = 0; i < n; i++) FX.dust(T.x, T.y, 1, i / n * TAU, { speed: 160, size: 7, up: 18, life: 0.55 }); }
        if (TW_VFX > 1 && typeof TwAura !== 'undefined') { TwAura.burst(T, T.x, T.y, twN(6, 1.5) - 6, { out: 1.6 }); FX.ring(T.x, T.y, 8, twV(44, 0.8), TW_AURA[k].edge[2], 0.36, 2); } Cam.shake(3.4, 0.22); if (pz > 30) this.stop = Math.max(this.stop || 0, 0.04); }
      this.last.z[k] = z;
      const sp = this.last.pos && this.last.pos[k] ? Math.hypot(T.x - this.last.pos[k].x, T.y - this.last.pos[k].y) / dt : 0;
      if (sp > 200 && z < 2 && t - (this.last.step[k] || 0) > 0.11) {
        this.last.step[k] = t; const ft = T.rig.feet && T.rig.feet.ft, f = ft && ft[Math.floor(t * 9) % ft.length];
        if (f) FX.dust(f.x, f.y, twN(2), Math.atan2(this.last.pos[k].y - T.y, this.last.pos[k].x - T.x), { speed: 70 });
      }
    }
    this.last.pos = { hale: { x: S.hale.x, y: S.hale.y }, hollow: { x: S.hollow.x, y: S.hollow.y } };
    // the hook in Hollow's hand: at the top of a fast flick (it slows hard after going fast) it cracks
    { const H = !S.hollow.rig.noHook && S.hollow.rig.hook, e = H && H[H.length - 1], m = this.last.hk;
      if (e && m && S.hollow.y > S.mid.y - 1200) { const v = Math.hypot(e.x - m.x - (S.hollow.x - m.bx), e.y - m.y - (S.hollow.y - m.by), e.u - m.u) / dt; if ((m.v || 0) > 620 && v < m.v * 0.55 && t - (this.last.whip || -9) > 0.35) { this.last.whip = t; this.whip(e); } this.last.hk = { x: e.x, y: e.y, u: e.u, bx: S.hollow.x, by: S.hollow.y, v }; }
      else this.last.hk = e ? { x: e.x, y: e.y, u: e.u, bx: S.hollow.x, by: S.hollow.y, v: 0 } : null; }
    for (const k of ['rope', 'rope2']) this.ropeStep(S[k], k, dt, t);
  },
  // the rope: dust where it peels off the stones, a twang when it lights (goes tight under a pull), a few bone motes
  // while lit, and sparks where a flying hook stops dead
  ropeStep(R, k, dt, t) {
    const m = this.last.rope[k] = this.last.rope[k] || {};
    if (!R || !R.on) { m.u = null; m.end = null; m.lit = 0; return; }
    const P = R.P;
    if (m.u && m.u.length === P.length) for (let i = 1; i < P.length - 1; i += 2) {
      if (m.u[i] < 1.5 && P[i].u > 4 && Math.random() < 0.5) FX.dust(P[i].x, P[i].y, 1, null, { speed: 40 });
    }
    m.u = P.map(p => p.u);
    if (R.litGo > 0.5 && (m.lit || 0) <= 0.5) this.twang(P[0], R);
    // the bone white running down the strands: its front carries a bright point that throws a few motes
    m.front = R.lit > 0.02 && R.lit < 0.98 && R.litGo > 0.5 ? P[Math.min(R.N - 1, Math.round(R.lit * (R.N - 1)))] : null;
    if (m.front && Math.random() < 0.7) FX.bit(m.front.x, m.front.y, { z: m.front.u, vx: rand(-40, 40), vy: rand(-30, 30), vz: rand(40, 110), life: rand(0.25, 0.45), grav: 300, cols: TW_FIBRE });
    m.lit = R.litGo;
    if (R.lit > 0.3 && Math.random() < dt * 14) { const i = Math.floor(Math.random() * (P.length - 1) * Math.min(1, R.lit)), p = P[i]; FX.spark(p.x, p.y, { z: p.u, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(20, 50), life: 0.5, size: 1, drag: 2, grav: 0, color: '#e9e2d4' }); }
    const e = P[P.length - 1];
    if (m.end && R.hook) {
      const v = Math.hypot(e.x - m.end.x, e.y - m.end.y, e.u - m.end.u) / dt;
      const far = Math.hypot(e.x - P[0].x, e.y - P[0].y) > 90;   // (not the hook coming home into his hand)
      if ((m.v || 0) > 420 && v < 60 && far && t - (m.bit || -9) > 0.4) { m.bit = t; this.bite(e); }
      m.v = v;
    }
    m.end = { x: e.x, y: e.y, u: e.u };
  },

  // under the bodies: scars in the stones
  drawUnder(g) {
    if (typeof TwSmash !== 'undefined') TwSmash.under(g);
    if (!this.scars.length && !this.cracks.length && !this.bits.length) return;
    const L = PixLayer.begin(g);
    for (const c of this.cracks) this.drawCrack(L, c);
    for (const b of this.bits) {
      const q = Math.ceil(Math.min(1, b.life / 1.2) * 4) / 4, X = Math.round(scrX(b.x, b.y) * ART_S), Y = Math.round(scrY(b.x, b.y, 0) * ART_S), c = twPack(b.c, q), d = twPack('#141010', q * 0.75);
      L.dot(X, Y + 1, d); L.dot(X, Y, c); if (b.big) { L.dot(X + 1, Y, c); L.dot(X + 1, Y + 1, d); }
    }
    for (const s of this.scars) {
      const q = Math.ceil(s.life / s.max * 4) / 4, x0 = scrX(s.a.x, s.a.y) * ART_S, y0 = scrY(s.a.x, s.a.y, 0) * ART_S, x1 = scrX(s.b.x, s.b.y) * ART_S, y1 = scrY(s.b.x, s.b.y, 0) * ART_S;
      L.line(x0, y0, x1, y1, twPack('#120c0a', q)); L.line(x0, y0 + 1, x1, y1 + 1, twPack('#8a8278', q * 0.75));
    }
    L.end();
  },
  // over them: smears and stars
  drawOver(g) {
    const L = PixLayer.begin(g), t = TwScene.t;
    for (const tr of this.trails) tr.draw(L, t);
    L.end();
    // the bright front of the light running down the rope
    for (const k of ['rope', 'rope2']) { const f = this.last.rope && this.last.rope[k] && this.last.rope[k].front; if (!f) continue;
      const L3 = PixLayer.begin(g), X = Math.round(scrX(f.x, f.y) * ART_S), Y = Math.round(scrY(f.x, f.y, f.u) * ART_S), W = twPack('#ffffff'), B = twPack('#e9e2d4', 0.75);
      L3.dot(X, Y, W); L3.dot(X + 1, Y, W); L3.dot(X, Y + 1, W); L3.dot(X + 1, Y + 1, W); L3.dot(X - 1, Y, B); L3.dot(X + 2, Y + 1, B); L3.dot(X, Y - 1, B); L3.dot(X + 1, Y + 2, B); L3.end(); }
    if (this.stars.length) { const L2 = PixLayer.begin(g), C = TW_STAR.map(h => twPack(h)); for (const s of this.stars) FX.drawStar(L2, s, C); L2.end(); }
    if (typeof TwSmash !== 'undefined') TwSmash.over(g);
  },
};
