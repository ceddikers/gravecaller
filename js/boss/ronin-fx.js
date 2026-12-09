'use strict';
// The Ronin General's ink: what his moves leave in the world. Every effect is ink on paper:
// brush strokes written along the floor or through the air (heavy where the brush lands, thin where it lifts, dry
// bristle streaks at the tail), ink bleeding into the floor (a dark wet heart, a pale wash round it, the pigment
// gathering at the edge as it dries), drops thrown off the brush, thorns of ink that stand up out of a stroke,
// torn paper from his seals, and his spirit animals, which are brushwork that runs.
// Colours: ink black, a blue-grey wash, paper white, one vermilion. Nothing strobes or pops: things are written in,
// hold, and dry away.

const RN_INK = {
  ink: [8, 7, 12], wet: [26, 24, 34], wash: [62, 60, 76], pale: [112, 110, 126], paper: [238, 230, 212], paperD: [178, 168, 148],
  verm: [216, 62, 40], vermD: [140, 34, 26], glow: [250, 244, 228],
};
const rnPx = (c, a = 1) => packRGB(c[0], c[1], c[2], Math.round(clamp(a, 0, 1) * 255));
const rnScr = (x, y, u = 0) => [scrX(x, y) * ART_S, scrY(x, y, u) * ART_S];
const rnMixC = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// the palest ink tone the floor takes (see inkPut). The ink isn't lit with the floor, so it must stay darker than the
// floor looks once lit: 3 on the courtyard's gravel as it's lit now (paler tones showed as white rims); a dark floor 2
let RN_FLOOR_TOP = 6;
// the courtyard's rake (rnRakeV, rnRake) is in ronin-court.js, with the floor it is painted on
const rnSink = L => ({ put: (x, y, c) => L.dot(Math.round(x), Math.round(y), c) });
const RN_WARN = { red: '255,50,40', blue: '60,150,255' };
const rnCircle = (p, r) => ({ k: 'circle', x: p.x, y: p.y, r });
const rnCone = (p, ang, span, r) => ({ k: 'cone', x: p.x, y: p.y, ang, span, r });
const rnLane = (x, y, ang, len, w) => ({ k: 'lane', x, y, ang, len, w });

class RnFx {
  constructor(T) { this.T = T; this.clear(); }
  clear() { this.marks = []; this.timers = []; this.strokes = []; this.washes = []; this.drops = []; this.thorns = []; this.splats = []; this.scraps = []; this.beasts = []; this.claws = []; this.wisps = []; }
  warn(s, dur, o = {}) { const k = { s: Array.isArray(s) ? s : [s], t: 0, dur, col: o.col || 'red', blow: o.blow || null }; this.marks.push(k); return k; }
  after(wait, fn) { this.timers.push({ wait, fn }); }
  // a brush stroke along pts ({x, y, u}): written in over `write` seconds, held, then dried away over `dry`
  stroke(pts, o = {}) { const q = { pts, w: o.w || 6, write: o.times ? Math.max(0.02, o.times[o.times.length - 1]) : o.write || 0.2, hold: o.hold || 0.6, dry: o.dry || 1.2, t: -(o.wait || 0), air: !!o.air, seed: rand(100), wet: o.wet === undefined ? 1 : o.wet, verm: o.verm || 0 }; q.len = rnLen(pts);
    // drawn with the bristle brush (ronin-ink.js), in art pixels on screen; it dries from its edges in, rests grey on the
    // floor ("dead ink"), then flakes away (never faded with see-through)
    const sp = pts.map(p => { const [X, Y] = rnScr(p.x, p.y, p.u || 0); return { x: X, y: Y }; }), floorY = pts.reduce((a, p) => a + rnScr(p.x, p.y, 0)[1], 0) / pts.length;
    q.T = { write: q.write, hold: q.hold, dry: q.dry, rest: q.air ? 0 : (o.rest ?? 2.5), fade: q.air ? (o.fade ?? 0.6) : (o.fade ?? 1.2), air: q.air ? 1 : 0, top: RN_FLOOR_TOP };
    q.life = q.T.write + q.T.hold + q.T.dry + q.T.rest + q.T.fade + (q.air ? 1.4 : 0.6);
    q.ink = inkStroke(sp, { w: q.w * 1.7, seed: Math.floor(q.seed * 977) + 1, speed: q.air ? 0.65 : 0.4, press: o.press ?? !q.air, start: 0.5, lift: q.air ? 0.45 : 0.3, splay: q.air ? 2 : 0.9, dryness: q.air ? 1.3 : 0.8, flick: q.air, curl: -1, hang: q.air ? 3 : 0, ground: floorY, hair: q.air ? 0.9 : 0.5, red: q.verm > 0, T: q.T });
    // o.times (seconds from the start, one per point): written in as something moving lays it, arriving at each point
    // when it does; o.pace (f -> 0..1): the same as a curve. Floor ink is written in along its length like this, never
    // dropped in whole
    if (o.times) { const tm = o.times, tot = tm[tm.length - 1] || 1e-3, S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); const Ln = S[S.length - 1] || 1;
      q.ink.retime(f => { const d = f * Ln; let i = 1; while (i < S.length - 1 && S[i] < d) i++; const k = S[i] > S[i - 1] ? clamp((d - S[i - 1]) / (S[i] - S[i - 1]), 0, 1) : 1; return lerp(tm[i - 1], tm[i], k) / tot; }); }
    else if (o.pace) q.ink.retime(o.pace);
    this.strokes.push(q); return q; }
  // an arc through the air round (x, y) at height u, from ground angle a0 to a1 (radius r), as one stroke
  arc(x, y, u, a0, a1, r, o = {}) {
    const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r / 6)), pts = [];
    for (let i = 0; i <= n; i++) { const f = i / n, a = lerp(a0, a1, f); pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, u: u + Math.sin(f * Math.PI) * (o.rise || 0) + (o.tilt || 0) * (f - 0.5) }); }
    return this.stroke(pts, { air: true, ...o });
  }
  // ink bleeding into the floor at (x, y): grows to r, dries over life
  wash(x, y, r, o = {}) {
    const life = o.life || 3, [X, Y] = rnScr(x, y), q = { t: -(o.wait || 0) };
    q.ink = new InkWash(X, Y, Math.max(2, r * ART_S), { seed: Math.floor(rand(1e5)), grain: rnRake, reach: o.reach ?? 0.75, tilt: 0.7 });
    q.T = { grow: o.grow || 6, hold: life * 0.3, dry: life * 0.35, rest: o.rest ?? 1.5, fade: life * 0.35, top: RN_FLOOR_TOP };
    q.life = q.T.hold + q.T.dry + q.T.rest + q.T.fade + 0.2; this.washes.push(q);
  }
  // drops thrown off the brush from p, along ground angle a (spread wide), each leaving a blot where it lands
  splash(p, n, a, spread = 1, k = 1) {
    for (let i = 0; i < n; i++) {
      const b = a + rand(-spread, spread), v = rand(60, 240) * k;
      this.drops.push({ x: p.x, y: p.y, u: p.u || 0, vx: Math.cos(b) * v, vy: Math.sin(b) * v, vu: rand(40, 220) * k, t: 0, r: rand(1, 2.4) });
    }
  }
  // thorns of ink standing up out of the floor along pts, one after another from the first point
  thorn(pts, o = {}) {
    const sp = pts.map(p => { const [X, Y] = rnScr(p.x, p.y, 0); return { x: X, y: Y }; }), life = o.life || 0.9;
    const q = { t: -(o.wait || 0), life: life + 1.6 };
    q.ink = new InkThorns(sp, { seed: Math.floor(rand(1e5)), h: (o.h || 34) * 0.8, w: (o.w || 4) * 1.3, gap: (o.gap || 14) * 1.1, run: o.run || 0.25, crack: life * 0.8, base: o.base });
    this.thorns.push(q);
  }
  // torn paper from his seals, fluttering up off p
  scrap(p, n = 6, k = 1) { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(20, 90) * k; this.scraps.push({ x: p.x, y: p.y, u: p.u || 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(40, 140) * k, t: 0, life: rand(1, 1.8), spin: rand(TAU), rate: rand(6, 14), red: Math.random() < 0.35 }); } }
  // a wisp of ink smoke: rises from p and curls away
  wisp(p, n = 4) { for (let i = 0; i < n; i++) this.wisps.push({ x: p.x + rand(-4, 4), y: p.y + rand(-4, 4), u: p.u || 0, vx: rand(-14, 14), vy: rand(-14, 14), vu: rand(16, 46), t: 0, life: rand(0.6, 1.2), seed: rand(100) }); }
  // claw marks raked across the floor at p, along ground angle a
  claw(p, a, o = {}) { this.claws.push({ x: p.x, y: p.y, a, len: o.len || 60, gap: o.gap || 9, t: -(o.wait || 0), life: o.life || 2.2, n: o.n || 3 }); }
  // a spirit animal: brushwork that runs (see rnBeastStep, and ronin-tiger.js for its body)
  beast(o) { const b = { kind: 'tiger', t: 0, scale: 1, ...o }; this.beasts.push(b); return b; }

  step(dt) {
    for (const k of this.timers) if ((k.wait -= dt) <= 0 && !k.ran) { k.ran = true; k.fn(); }
    this.timers = this.timers.filter(k => !k.ran);
    for (const k of this.marks) k.t += dt;
    this.marks = this.marks.filter(k => k.t < k.dur);
    for (const q of this.strokes) q.t += dt;
    this.strokes = this.strokes.filter(q => q.t < q.life);
    for (const q of this.washes) q.t += dt;
    this.washes = this.washes.filter(q => q.t < q.life);
    for (const q of this.splats) q.t += dt;
    this.splats = this.splats.filter(q => q.t < q.life);
    for (const q of this.thorns) q.t += dt;
    // a thorn crumbles back into drops when it's done
    this.thorns = this.thorns.filter(q => q.t < q.life);
    for (const q of this.claws) q.t += dt;
    this.claws = this.claws.filter(q => q.t < q.life);
    for (const d of this.drops) {
      d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.u += d.vu * dt; d.vu -= 820 * dt;
      if (d.u <= 0 && !d.down) {
        // it lands: a comet if it hit moving fast along the floor, a star if it came down steeply, else a blot
        d.down = true;
        const [X, Y] = rnScr(d.x, d.y), sx = (scrX(d.x + d.vx, d.y + d.vy) - scrX(d.x, d.y)), sy = (scrY(d.x + d.vx, d.y + d.vy, 0) - scrY(d.x, d.y, 0)), along = Math.hypot(d.vx, d.vy);
        const kind = along > 140 ? 'comet' : -d.vu > along * 1.5 && d.r > 1.6 ? 'star' : 'blot';
        const q = { t: 0, ink: inkSplat(X, Y, { kind, ang: Math.atan2(sy, sx), r: d.r * (kind === 'blot' ? 0.9 : 1.15), seed: Math.floor(rand(1e5)) }) };
        q.T = { write: 0.08, hold: rand(0.4, 0.8), dry: 0.9, rest: rand(1, 2), fade: 0.9, top: RN_FLOOR_TOP }; q.life = 0.02 + q.T.hold + q.T.dry + q.T.rest + q.T.fade + 0.3;
        this.splats.push(q);
      }
    }
    this.drops = this.drops.filter(d => !d.down);
    for (const s of this.scraps) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.u = Math.max(0, s.u + s.vu * dt); s.vu -= 120 * dt; s.vx *= 1 - dt * 1.5; s.vy *= 1 - dt * 1.5; if (s.vu < -40) s.vu = -40; }
    this.scraps = this.scraps.filter(s => s.t < s.life);
    for (const w of this.wisps) { w.t += dt; w.x += w.vx * dt; w.y += w.vy * dt; w.u += w.vu * dt; w.vu *= 1 - dt * 0.6; }
    this.wisps = this.wisps.filter(w => w.t < w.life);
    for (const b of this.beasts) rnBeastStep(this, b, dt);
    // (a burst beast stays until the last of its ink aura has drifted off, so the strands don't all vanish at once)
    this.beasts = this.beasts.filter(b => !b.gone || (b.aura && b.aura.p.length && b.t - (b.hitAt || 0) < 3));
  }

  // under the bodies: washes, floor strokes, claw marks, then the warnings
  ground(g) {
    // the warnings first, so the ink they warn of is seen on them
    for (const k of this.marks) for (const s of k.s) Shape.draw(g, s, k.t / k.dur, RN_WARN[k.col] || RN_WARN.red, 'solid');
    const L = PixLayer.begin(g);
    const S = rnSink(L);
    for (const q of this.washes) if (q.t >= 0) q.ink.render(S, q.t, q.T);
    for (const q of this.splats) q.ink.render(S, q.t, q.T);
    for (const q of this.claws) rnClawDraw(L, q);
    for (const q of this.strokes) if (!q.air) rnStrokeDraw(L, q);
    L.end();
  }
  // over the bodies: thorns, beasts, air strokes, drops, scraps, wisps
  over(g) {
    const L = PixLayer.begin(g);
    for (const q of this.wisps) rnWispDraw(L, q);
    const S = rnSink(L);
    for (const q of this.thorns) if (q.t >= 0) q.ink.render(S, q.t, { top: RN_FLOOR_TOP });
    L.end();
    for (const b of this.beasts) tgDraw(g, b);
    const L2 = PixLayer.begin(g);
    for (const q of this.strokes) if (q.air) rnStrokeDraw(L2, q);
    for (const d of this.drops) {
      const [X, Y] = rnScr(d.x, d.y, d.u), [X2, Y2] = rnScr(d.x - d.vx * 0.03, d.y - d.vy * 0.03, d.u - d.vu * 0.03), r = Math.min(1.6, d.r * 0.7);
      L2.oval(X, Y, r, r, INK_C[0]);
      const n = Math.min(5, Math.ceil(Math.hypot(X2 - X, Y2 - Y)));
      for (let j = 1; j <= n; j++) L2.dot(Math.round(lerp(X, X2, j / n)), Math.round(lerp(Y, Y2, j / n)), INK_C[j > n * 0.6 ? 1 : 0]);
    }
    for (const s of this.scraps) rnScrapDraw(L2, s);
    L2.end();
  }
}

// ---- along a path
function rnLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y, (P[i].u || 0) - (P[i - 1].u || 0)); return L || 1; }
function rnAlong(P, f) {
  const L = rnLen(P) * clamp(f, 0, 1); let s = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = Math.hypot(b.x - a.x, b.y - a.y, (b.u || 0) - (a.u || 0));
    if (s + d >= L || i === P.length - 1) { const k = d ? clamp((L - s) / d, 0, 1) : 0; return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u || 0, b.u || 0, k), dx: (b.x - a.x) / (d || 1), dy: (b.y - a.y) / (d || 1) }; }
    s += d;
  }
  return { ...P[0], dx: 1, dy: 0 };
}

// A brush stroke. The brush lands heavy (a round blot at the start), the line swells and thins with the hand, and lifts
// at the end in a dry tail of separate bristle lines. Wet, it is black with a pale wash halo; it dries greyer and
// fades from its tail back.
function rnStrokeDraw(L, q) {
  if (q.t < 0) return;
  if (q.ink) { const S = { put: (x, y, c) => L.dot(Math.round(x), Math.round(y), c) }; q.ink.render(S, q.t, q.T); inkHangDraw(S, q.ink, q.t, q.T); return; }
  const head = smooth(clamp(q.t / q.write, 0, 1)), dry = clamp((q.t - q.write - q.hold) / q.dry, 0, 1), n = Math.ceil(q.len * ART_S / 0.8);
  const core = rnMixC(RN_INK.ink, RN_INK.wash, dry * 0.8), halo = rnMixC(RN_INK.wash, RN_INK.pale, dry), aw = 1 - smooth(dry);
  const sy = q.air ? 1 : TILT, W = q.w;
  const prof = f => { const land = f < 0.06 ? 0.7 + f / 0.06 * 0.5 : 1.2 - (f - 0.06) * 0.25, lift = f > 0.72 ? Math.pow(1 - (f - 0.72) / 0.28, 0.8) : 1; return Math.max(0.3, land * lift * (0.86 + 0.14 * Math.sin(f * 17 + q.seed))); };
  const at = [];
  for (let i = 0; i <= n * head; i++) { const f = i / n; at.push([f, rnAlong(q.pts, f)]); }
  // the wash round it (wet only), then the stroke, then the dry bristles at its tail
  if (q.wet > 0) for (const [f, p] of at) { if (f > 1 - dry * 1.2) continue; const [X, Y] = rnScr(p.x, p.y, p.u), r = W * prof(f) + 1.6; L.oval(X, Y, r, r * sy, rnPx(halo, 0.42 * aw * q.wet)); }
  for (const [f, p] of at) {
    if (f > 1 - dry * 1.1) continue;
    const [X, Y] = rnScr(p.x, p.y, p.u), r = W * prof(f);
    if (f > 0.7) {
      // the tail splits into bristles: a few thin lines side by side instead of a solid line
      const nx = -p.dy, ny = p.dx;
      for (let b = -2; b <= 2; b++) { if (hash2(b + 3, Math.floor(q.seed), 5) < 0.25 + (f - 0.7) * 1.6) continue; const o = b * r * 0.42, [BX, BY] = rnScr(p.x + nx * o * AU, p.y + ny * o * AU, p.u); L.dot(Math.round(BX), Math.round(BY), rnPx(core, aw)); }
    } else L.oval(X, Y, r, r * sy, rnPx(core, aw));
  }
  // a thread of vermilion through the heart of it (his released strokes)
  if (q.verm) for (const [f, p] of at) { if (f > 0.8 || f > 1 - dry) continue; const [X, Y] = rnScr(p.x, p.y, p.u); L.dot(Math.round(X), Math.round(Y), rnPx(RN_INK.verm, q.verm * aw)); }
  // the edge of the wet ink catches the light: a paper-white glint along the leading side while it is being written
  if (head < 1) { const p = rnAlong(q.pts, head), [X, Y] = rnScr(p.x, p.y, p.u); L.oval(X, Y, W * 0.5, W * 0.5 * sy, rnPx(RN_INK.paper, 0.9)); }
}
// Ink in the floor: an uneven blot that grows quickly and slows; the middle is wet black, round it a grey wash, and
// at the very edge the pigment gathers into a darker line as it dries (the tide line of real ink wash).
function rnWashDraw(L, q) {
  if (q.t < 0) return;
  const k = q.t / q.life, g = 1 - Math.exp(-q.t * q.grow), R = q.r * ART_S * g, [X, Y] = rnScr(q.x, q.y), a = 1 - smooth(clamp((k - 0.45) / 0.55, 0, 1));
  const rad = t => R * (1 + 0.16 * Math.sin(t * q.lobes + q.seed) + 0.08 * Math.sin(t * (q.lobes * 2 + 1) + q.seed * 2));
  const N = Math.max(16, Math.ceil(R * 2.2));
  // the wash, as a fan of rows
  for (let j = Math.floor(-R * 1.3 * TILT); j <= R * 1.3 * TILT; j++) {
    for (let i = Math.floor(-R * 1.3); i <= R * 1.3; i++) {
      const t = Math.atan2(j / TILT, i), d = Math.hypot(i, j / TILT), e = rad(t);
      if (d > e) continue;
      const v = d / e, wetK = clamp(1 - k * 1.6, 0, 1);
      let col, al;
      if (v > 0.86) { col = RN_INK.wet; al = (0.55 + k * 0.3) * a; }                         // the tide line
      else if (v < 0.45 * wetK) { col = RN_INK.ink; al = 0.9 * a * q.dark; }                // wet heart
      else { col = RN_INK.wash; al = (0.5 - v * 0.15) * a * q.dark; }                        // wash
      if (hash2(i + Math.round(X), j + Math.round(Y), 3) < 0.06) al *= 0.6;                  // grain of the paper
      L.dot(Math.round(X + i), Math.round(Y + j), rnPx(col, al));
    }
  }
  // fine feathers of ink bleeding outward along the grain while it's wet
  if (k < 0.5) for (let i = 0; i < N * 0.3; i++) {
    const t = hash2(i, Math.floor(q.seed), 1) * TAU, e = rad(t), l = R * 0.18 * hash2(i, 4) * (1 - k * 2);
    for (let s = 0; s < l; s++) L.dot(Math.round(X + Math.cos(t) * (e + s)), Math.round(Y + Math.sin(t) * (e + s) * TILT), rnPx(RN_INK.wash, 0.4 * (1 - s / l) * a));
  }
}
// a thorn of ink standing up out of the floor: grows up fast, a sharp point, a glint of paper white along one side;
// sags and crumbles
function rnThornDraw(L, q) {
  if (q.t < 0) return;
  const k = q.t / q.life, up = smooth(Math.min(1, q.t / 0.09)), sag = clamp((k - 0.55) / 0.45, 0, 1), h = q.h * up * (1 - sag * 0.7), [X, Y] = rnScr(q.x, q.y), a = 1 - smooth(sag);
  for (let j = 0; j < h; j++) {
    const f = j / h, w = q.w * Math.pow(1 - f, 0.9) * (1 + 0.15 * Math.sin(f * 9 + q.seed)), x = X + q.lean * j;
    L.row(Math.round(x - w), Math.round(Y - j), Math.max(1, Math.round(w * 2)), rnPx(f < 0.15 ? RN_INK.wet : RN_INK.ink, a));
    if (f > 0.1 && f < 0.85 && w > 1.2) L.dot(Math.round(x - w + 1), Math.round(Y - j), rnPx(RN_INK.paper, 0.55 * a * (1 - f)));
  }
  // its foot spreads in the floor
  L.oval(X, Y, q.w * 1.8, q.w * 1.8 * TILT, rnPx(RN_INK.wet, 0.6 * a));
}
function rnClawDraw(L, q) {
  if (q.t < 0) return;
  const k = q.t / q.life, g = smooth(Math.min(1, q.t / 0.12)), a = 1 - smooth(clamp((k - 0.5) / 0.5, 0, 1)), c = Math.cos(q.a), s = Math.sin(q.a), nx = -s, ny = c;
  for (let i = 0; i < q.n; i++) {
    const o = (i - (q.n - 1) / 2) * q.gap * AU, l = q.len * AU * (i === 1 ? 1 : 0.84);
    const x0 = q.x + nx * o - c * l / 2, y0 = q.y + ny * o - s * l / 2, N = Math.ceil(q.len * g);
    for (let j = 0; j <= N; j++) {
      const f = j / q.len, w = Math.sin(Math.PI * Math.min(1, f)) * 3.2 + 0.4, bend = Math.sin(f * Math.PI) * 4 * AU, [X, Y] = rnScr(x0 + c * l * f + nx * bend, y0 + s * l * f + ny * bend);
      L.oval(X, Y, w + 1.2, (w + 1.2) * TILT, rnPx(RN_INK.wash, 0.5 * a));
      L.oval(X, Y, w, w * TILT, rnPx(RN_INK.ink, a));
      if (w > 2) L.dot(Math.round(X), Math.round(Y - 1), rnPx(RN_INK.paper, 0.35 * a));
    }
  }
}
function rnScrapDraw(L, s) {
  const [X, Y] = rnScr(s.x, s.y, s.u), f = Math.cos(s.spin + s.t * s.rate), w = Math.max(1, Math.round(Math.abs(f) * 3)), a = 1 - smooth(clamp((s.t / s.life - 0.6) / 0.4, 0, 1));
  for (let j = 0; j < 5; j++) L.row(Math.round(X - w), Math.round(Y - j), w * 2 + 1, rnPx(s.ink ? (f < 0 ? RN_INK.ink : RN_INK.wash) : f < 0 ? RN_INK.paperD : RN_INK.paper, a));
  if (s.red && f > 0.2) L.dot(Math.round(X), Math.round(Y - 2), rnPx(RN_INK.verm, a));
}
function rnWispDraw(L, w) {
  const k = w.t / w.life, a = Math.sin(Math.PI * k) * 0.6;
  for (let i = 0; i < 5; i++) { const f = i / 5, [X, Y] = rnScr(w.x + Math.sin(w.seed + f * 4 + w.t * 3) * 5 * AU, w.y, w.u - f * 10 * AU); L.oval(X, Y, 2.4 - f, 2 - f * 0.8, rnPx(f < 0.4 ? RN_INK.wet : RN_INK.wash, a * (1 - f * 0.6))); }
}

// ---------------------------------------------------------------- the spirit tiger
// It is written out of the blade: a few strokes at first (spine, then head, then legs), then whole, running. It runs
// low along the floor, every paw leaving a blot of ink, ink streaming off its back like a brush lifting; at the end it
// gathers and pounces, rakes the floor and bursts into ink. Black brushwork with the paper showing through as its
// stripes, a vermilion eye.
//   o: x, y (where it leaves the blade), u (the blade's height), a (its heading), run (seconds running), sp (speed),
//      leap (seconds of the pounce), on (when it is hit: a function called at the rake)
// Not a unit: it has no health, can't be struck or targeted, and blocks nothing. It's the move's strike given a body,
// and only the move's own warnings (the lane it runs and the circle it lands in) do harm.
//   Summoned: it gathers out of the ink over form seconds, fading in from nothing (head first, back half last), low on
//   its haunches, and roars; then it breaks into a gallop, leaving a brushstroke and an ink afterimage behind it, and
//   pounces, rakes and goes back into ink.
function rnBeastStep(fx, b, dt) {
  b.t += dt;
  // burst: only its ink aura is left, sending no more, the strands it had drifting up and away as they do
  if (b.gone) { if (b.rig && b.rig.J) RnAura.step(b, rnAuraTiger(b.rig.J), dt, { fx, amt: 0, k: b.scale || 1 }); return; }
  const form = b.form || 0.5, run = b.run, leap = b.leap || 0.36, gather = b.gather || 0.14, c = Math.cos(b.a), s = Math.sin(b.a);
  if (!b.rig) {
    b.rig = new TigerRig(2.1 * b.scale, b.x, b.y, b.a);
    b.rig.onStep = ft => { if (b.t > form) fx.wash(ft.x, ft.y, rand(4, 6.5) * AU, { life: 2.2, grow: 16, lobes: 5, dark: 0.9 }); };
    b.x0 = b.x; b.y0 = b.y;
  }
  const R = b.rig, T = R.t;
  let pose = { legs: 'walk', headPitch: -0.1, crouch: 2.2, tail: 0.95, ears: 0.5, neck: 0.5, pitch: -0.04, jaw: 0.15, k: 1.4 };
  b.born = clamp(b.t / form, 0, 1);
  b.alpha = 0.94;
  if (b.t < form) {
    // gathering: it settles out of the air onto its haunches, ink drawn in to it, and roars as it fills in
    const k = b.t / form;
    b.u = lerp(b.u0 === undefined ? (b.u0 = b.u || 30) : b.u0, 0, smooth(Math.min(1, k * 1.6)));
    b.go = 0;
    const roar = smooth(clamp((k - 0.45) / 0.35, 0, 1)) * (1 - smooth(clamp((k - 0.85) / 0.15, 0, 1)));
    pose = { ...pose, legs: 'walk', crouch: 5, pitch: 0.04 + roar * 0.12, headPitch: 0.1 + roar * 0.3, jaw: roar, ears: 0.4 + roar * 0.6, neck: 0.3 + roar * 0.4, tail: 0.6 + Math.sin(b.t * 9) * 0.25, k: 1 };
    if ((b.gw = (b.gw || 0) + dt) > 0.04) { b.gw = 0; const r = rand(30, 70), q = rand(TAU); fx.drops.push({ x: b.x + Math.cos(q) * r, y: b.y + Math.sin(q) * r, u: rand(10, 50), vx: -Math.cos(q) * r * 2.2, vy: -Math.sin(q) * r * 2.2, vu: rand(-10, 30), t: 0, r: rand(1, 1.8) }); }
  } else if (b.t < form + run) {
    if (!b.trail) {
      // the brushstroke it leaves along the floor, written as it runs
      b.trail = true;
      const L = b.sp * run * 0.9;
      fx.stroke([{ x: b.x, y: b.y }, { x: b.x + c * L * 0.5 + -s * 6, y: b.y + s * L * 0.5 + c * 6 }, { x: b.x + c * L, y: b.y + s * L }], { w: 5, write: run, hold: 1.4, dry: 1, wet: 0.8 });
    }
    b.u = 0; b.go = b.sp * smooth(clamp((b.t - form) / 0.12, 0, 1));
  } else if (b.t < form + run + gather) {
    // it gathers: brakes hard, sinks onto its haunches, ears back, eyes on the spot (from the run's own speed and
    // crouch, down to the speed the pounce starts with, so nothing jumps)
    const k = (b.t - form - run) / gather, e = smooth(k);
    b.u = 0; b.go = b.sp * lerp(1, 0.3, e);
    pose = { ...pose, legs: 'spring', crouch: lerp(2.2, 6, e), pitch: lerp(-0.04, -0.14, e), headPitch: -0.2, jaw: 0.3, ears: 1, neck: 0.6, tail: 1.3, k: 3 };
    b.lx = b.x + c * b.go * dt; b.ly = b.y + s * b.go * dt;   // (where this frame's step leaves it)
  } else if (b.t < form + run + gather + leap) {
    // the pounce: up off its haunches, a hang at the top, then down hard onto the spot it was sent at. It starts
    // at the speed the gather left it with and is still going when it lands (no stop in the air)
    const k = (b.t - form - run - gather) / leap;
    const to = b.to || { x: b.lx + c * 220, y: b.ly + s * 220 }, lx = to.x - c * 18 * AU, ly = to.y - s * 18 * AU;
    // (along the ground: its legs speed it up from the gather's speed over the push, then it flies on at one speed)
    const ka = 0.2, Ld = Math.hypot(lx - b.lx, ly - b.ly) || 1, m0 = clamp(b.sp * 0.3 * leap / Ld, 0, 1), m = (1 - ka * m0 / 2) / (1 - ka / 2);
    const e = k < ka ? m0 * k + (m - m0) * k * k / (2 * ka) : ka * (m0 + m) / 2 + m * (k - ka);
    const nx = lerp(b.lx, lx, e), ny = lerp(b.ly, ly, e);
    b.go = dt > 0 ? Math.hypot(nx - b.x, ny - b.y) / dt : 0; b.x = nx; b.y = ny;
    // (height: its legs push it up over the first fifth of the leap, then it flies a plain arc, top a little past
    // halfway, back to the floor at the end: its speed up and down never jumps in the air)
    const H = b.high || 96, T2 = 1 - ka, cc = (ka + 2 * T2) / (T2 * T2), v0 = H / (0.5 * ka + 0.5 / cc), gr = v0 * cc;
    b.u = Math.max(0, k < ka ? 0.5 * (v0 / ka) * k * k : 0.5 * v0 * ka + v0 * (k - ka) - 0.5 * gr * (k - ka) * (k - ka));
    // (nose up from the gather's nose down as it springs, then over and down onto the spot)
    const pt = k < 0.24 ? lerp(-0.14, 0.18, smooth(k / 0.24)) : lerp(0.18, -0.32, smooth((k - 0.24) / 0.76));
    pose = { ...pose, legs: k < 0.22 ? 'spring' : 'reach', jaw: lerp(0.5, 1, smooth(clamp((k - 0.1) / 0.25, 0, 1))), pitch: pt, headPitch: 0, ears: 1, neck: 1, crouch: 0, tail: 1.3, k: 3 };
    b.claws = k > 0.25 ? 1 : 0;
    b.fly = true;
  } else {
    if (!b.hit) {
      // It lands and bursts: the whole tiger goes to ink at once, thrown out from where it hit.
      b.hit = true; b.fly = false;
      const to = b.to || { x: b.x + c * 18 * AU, y: b.y + s * 18 * AU }, P = { ...to, u: 0 };
      fx.claw({ x: to.x - c * 4 * AU, y: to.y - s * 4 * AU }, b.a, { len: 90, gap: 13 });
      fx.wash(P.x, P.y, 62 * AU, { life: 3.6, grow: 8, lobes: 11 });
      fx.wash(P.x + c * 40, P.y + s * 40, 30 * AU, { life: 3, grow: 12, lobes: 7, wait: 0.06 });
      fx.splash({ ...P, u: 20 }, 70, b.a, Math.PI, 1.7);
      fx.splash({ ...P, u: 30 }, 30, b.a, 0.6, 2.2);
      fx.scrap({ ...P, u: 30 }, 12, 1.6);
      fx.wisp({ ...P, u: 10 }, 26);
      // the body itself, flung apart: drops from every part of it, out from the middle and on the way it was going
      const J = b.rig.J, pts = [J.head, J.nose, J.neckBase, J.sho, J.hip, J.mid, J.chest, J.belly, ...J.tail, ...[0, 1, 2, 3].flatMap(i => J['lg' + i])];
      for (const q of pts) for (let n = 0; n < 5; n++) {
        const a = Math.atan2(q.y - P.y, q.x - P.x) + rand(-0.7, 0.7), v = rand(60, 260);
        fx.drops.push({ x: q.x, y: q.y, u: q.u, vx: Math.cos(a) * v + c * rand(60, 220), vy: Math.sin(a) * v + s * rand(60, 220), vu: rand(40, 260), t: 0, r: rand(1.4, 3.2) });
      }
      // brushstrokes flung out across the floor from the hit, and a ring of ink thorns standing up round it
      for (let i = 0; i < 11; i++) {
        const a = b.a + (i / 11) * TAU + rand(-0.15, 0.15), bend = rand(-0.35, 0.35), L = rand(110, 200), pts2 = [];
        for (let j2 = 0; j2 <= 8; j2++) { const f2 = j2 / 8, r = lerp(30, L, f2), q = a + bend * f2 * f2; pts2.push({ x: P.x + Math.cos(q) * r, y: P.y + Math.sin(q) * r, u: 0 }); }
        fx.stroke(pts2, { w: rand(4, 7), wait: i * 0.012, write: 0.12, hold: 1, dry: 1.3 });
      }
      const ring = [];
      for (let j2 = 0; j2 <= 24; j2++) { const q = j2 / 24 * TAU; ring.push({ x: P.x + Math.cos(q) * 120, y: P.y + Math.sin(q) * 120, u: 0 }); }
      fx.thorn(ring, { wait: 0.08, h: 46, w: 4.5, gap: 14, run: 0.14, life: 0.8 });
      if (typeof Cam !== 'undefined' && Cam.shake) Cam.shake(7, 0.35);
      if (b.on) b.on(b);
      b.hitAt = b.t;
    }
    // (it skids on through the rake, slowing hard, rather than stopping dead)
    b.u = 0; b.go *= Math.exp(-16 * dt);
    pose = { ...pose, legs: 'lunge', jaw: 1, crouch: 4, pitch: -0.16, ears: 1, neck: 1, k: 3 };
    b.burst = clamp((b.t - b.hitAt) / 0.16, 0, 1);
    if (b.burst >= 1) b.gone = true;
  }
  Object.assign(T, qpose(pose));
  if (!b.fly) { b.x += c * b.go * dt; b.y += s * b.go * dt; }
  R.x = b.x; R.y = b.y; R.z = b.u || 0; R.vx = c * b.go; R.vy = s * b.go; R.ang = b.a;
  R.update(dt);
  // its ink aura: pouring off it and dripping, once it's there, and not once it has burst
  RnAura.step(b, rnAuraTiger(R.J), dt, { fx, amt: b.hit ? 0 : smooth(b.born), k: b.scale || 1 });
  // ink thrown off its back as it runs
  if (b.t > form && !b.hit && (b.tr = (b.tr || 0) + dt) > 0.05) { b.tr = 0; fx.drops.push({ x: b.x - c * 26 * AU, y: b.y - s * 26 * AU, u: (b.u || 0) + 30, vx: -c * rand(40, 90), vy: -s * rand(40, 90), vu: rand(20, 90), t: 0, r: rand(1, 1.8) }); }
}
