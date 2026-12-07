'use strict';
// What the Archmage leaves in the world (docs/plan/18): his warnings and what lands on them, the cuts of his staff and
// blade in the air, sigils written on the floor, beams, pages, falling stones, shards, sparks and motes of the stone's
// light. One lives on each of his bodies (MgBody.fx). Every blow lands through its own warning; when a warning's time
// is up, whatever is in its shape is hit (the boss's strike(), only in the fight).
//
// Colours: the stone's blue-white light, deep ink blue, pale paper. Nothing strobes or pops (the user's rule): things
// grow in, hold, and fade.

const MG_COL = {
  ink: [4, 8, 18], deep: [22, 58, 110], blue: [70, 150, 232], hot: [170, 222, 255], pale: [236, 248, 255],
  page: [206, 196, 172], pageD: [128, 116, 98], wood: [46, 34, 24], dust: [120, 128, 150],
};
const mgPx = (c, a = 1) => packRGB(c[0], c[1], c[2], Math.round(clamp(a, 0, 1) * 255));
const mgScr = (x, y, u = 0) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
const MG_WARN = { red: '255,50,40', blue: '60,150,255', grab: '150,10,40' };
const mgCircle = (p, r) => ({ k: 'circle', x: p.x, y: p.y, r });
const mgCone = (p, ang, span, r) => ({ k: 'cone', x: p.x, y: p.y, ang, span, r });
const mgLane = (x, y, ang, len, w) => ({ k: 'lane', x, y, ang, len, w });
const mgBand = (p, r0, r) => ({ k: 'band', x: p.x, y: p.y, ang: 0, span: TAU, r0, r });

class MgFx {
  constructor(T) { this.T = T; this.clear(); }
  clear() { this.marks = []; this.later = []; this.timers = []; this.slashes = []; this.sigils = []; this.beams = []; this.pages = []; this.stones = []; this.sparks = []; this.motes = []; this.rings = []; this.cols = []; this.cracks = []; }
  get busy() { return this.marks.some(k => k.blow) || this.later.length > 0; }
  disarm() { this.marks = []; this.later = []; }
  hurt(blow, shapes, from, col) { const b = this.T.boss; return !!(b && blow && b.strike(blow, shapes, new Set(), from || this.T, col)); }

  // ---- what the moves ask for
  warn(s, dur, blow, o = {}) { const k = { s: Array.isArray(s) ? s : [s], t: 0, dur, blow, col: o.col || 'red', from: o.from || null, then: o.then || null }; this.marks.push(k); return k; }
  warnLater(wait, s, dur, blow, o = {}) { this.later.push({ wait, s, dur, blow, o }); }
  after(wait, fn) { this.timers.push({ wait, fn }); }
  // a cut seen in the air: an arc round (x, y) at height u, from ground angle a0 to a1, radius r
  slash(x, y, u, a0, a1, r, o = {}) { this.slashes.push({ x, y, u, a0, a1, r, w: o.w || 20, t: 0, life: o.life || 0.45, sweep: o.sweep || 0.12, tilt: o.tilt || 0 }); }
  // a sigil written on the floor: a ring of runes drawn round as it is written (write seconds), held, then gone at end
  sigil(x, y, r0, r1, write, end, o = {}) { const q = { x, y, r0, r1, write, end, t: 0, spin: o.spin || 0.4, seed: rand(100) }; this.sigils.push(q); return q; }
  // a beam: from a point (held in the air) along the floor to another, flaring then fading
  beam(x0, y0, u0, x1, y1, o = {}) { this.beams.push({ x0, y0, u0, x1, y1, t: 0, life: o.life || 0.5, w: o.w || 5 }); }
  // a page flying from one point to another, fluttering
  page(x0, y0, u0, x1, y1, u1, air, wait = 0) { this.pages.push({ x0, y0, u0, x1, y1, u1, air, t: -wait, spin: rand(TAU), rate: rand(8, 16) }); }
  // a stone (the staff's) lifted from a point, falling on another
  stone(x0, y0, u0, x1, y1, up, air, o = {}) { const s = { x0, y0, u0, x1, y1, up, air, t: 0, back: o.back || 0, r: o.r || 6 }; this.stones.push(s); return s; }
  spark(p, n = 10, k = 1) { for (let i = 0; i < n; i++) { const a = rand(TAU); this.sparks.push({ x: p.x, y: p.y, u: p.u || 0, vx: Math.cos(a) * rand(80, 260) * k, vy: Math.sin(a) * rand(60, 200) * k, vu: rand(40, 240) * k, t: 0, life: rand(0.2, 0.5) }); } }
  // motes of the stone's light: rising from a point, or drawn in toward it (gather)
  mote(p, n = 8, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), r = o.gather ? rand(20, o.r || 50) : 0, v = o.gather ? 0 : rand(10, 60) * (o.k || 1);
      this.motes.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, u: (p.u || 0) + (o.gather ? rand(-20, 20) : 0), to: o.gather ? { ...p } : null, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: o.gather ? 0 : rand(30, 120) * (o.k || 1), t: 0, life: o.life || rand(0.5, 1) });
    }
  }
  ring(x, y, r0, r1, life = 0.5, col = 'blue') { this.rings.push({ x, y, r0, r1, t: 0, life, col }); }
  // a column of light standing up off the floor where a spell goes off
  column(x, y, r, h = 90, life = 0.5) { this.cols.push({ x, y, r, h, t: 0, life }); }
  // cracks in the floor, out from a point
  crack(x, y, r, n = 7, life = 2.4) { this.cracks.push({ x, y, r, n, t: 0, life, seed: rand(100) }); }

  // ---- each step
  step(dt) {
    for (const k of this.timers) if ((k.wait -= dt) <= 0 && !k.ran) { k.ran = true; k.fn(); }
    this.timers = this.timers.filter(k => !k.ran);
    for (const k of this.later) if ((k.wait -= dt) <= 0) this.warn(k.s, k.dur, k.blow, k.o);
    this.later = this.later.filter(k => k.wait > 0);
    for (const k of this.marks) { k.t += dt; if (k.t >= k.dur && !k.done) { k.done = true; if (k.blow) this.hurt(k.blow, k.s, k.from, k.col); if (k.then) k.then(k); } }
    this.marks = this.marks.filter(k => k.t < k.dur);
    for (const L of [this.slashes, this.sigils, this.beams, this.rings, this.cols, this.cracks]) for (const q of L) q.t += dt;
    this.slashes = this.slashes.filter(q => q.t < q.life);
    this.sigils = this.sigils.filter(q => q.t < q.end + 0.4);
    this.beams = this.beams.filter(q => q.t < q.life);
    this.rings = this.rings.filter(q => q.t < q.life);
    this.cols = this.cols.filter(q => q.t < q.life);
    this.cracks = this.cracks.filter(q => q.t < q.life);
    for (const p of this.pages) p.t += dt;
    this.pages = this.pages.filter(p => p.t < p.air + 0.3);
    for (const s of this.stones) {
      s.t += dt;
      // a trail of the stone's light behind it as it flies
      if ((s.tr = (s.tr || 0) + dt) > 0.03 && (s.t < s.air || s.t < s.air + s.back)) { s.tr = 0; const p = mgStonePos(s); if (p) this.motes.push({ x: p.x, y: p.y, u: p.u, to: null, vx: rand(-10, 10), vy: rand(-10, 10), vu: rand(-10, 10), t: 0, life: 0.45 }); }
    }
    this.stones = this.stones.filter(s => s.t < s.air + s.back + 0.1);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.u = Math.max(0, s.u + s.vu * dt); s.vu -= 700 * dt; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    for (const m of this.motes) {
      m.t += dt;
      if (m.to) { const k = Math.min(1, dt * 5); m.x += (m.to.x - m.x) * k; m.y += (m.to.y - m.y) * k; m.u += (m.to.u - m.u) * k; }
      else { m.x += m.vx * dt; m.y += m.vy * dt; m.u += m.vu * dt; m.vx *= 1 - dt * 2; m.vy *= 1 - dt * 2; m.vu *= 1 - dt * 0.8; }
    }
    this.motes = this.motes.filter(m => m.t < m.life);
  }

  // ---- drawing
  // under the bodies: sigils, cracks, landed stone shadows, then the warnings
  ground(g) {
    const L = PixLayer.begin(g);
    for (const q of this.cracks) mgCrackDraw(L, q);
    for (const s of this.stones) { const k = clamp(s.t / s.air, 0, 1), [X, Y] = mgScr(s.x1, s.y1), R = s.r * ART_S * (0.6 + k * 0.8); if (s.t < s.air) L.oval(X, Y, R, R * TILT, mgPx(MG_COL.ink, 0.25 + k * 0.4)); }
    for (const q of this.cols) { const k = q.t / q.life, [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S * (1 - k * 0.3); L.oval(X, Y, R, R * TILT, mgPx(MG_COL.hot, (1 - k) * 0.35)); }
    L.end();
    for (const k of this.marks) for (const s of k.s) Shape.draw(g, s, k.t / k.dur, MG_WARN[k.col] || MG_WARN.red, 'solid');
    // the sigils on top of their warnings, so the writing shows
    const L2 = PixLayer.begin(g);
    for (const q of this.sigils) mgSigilDraw(L2, q);
    L2.end();
  }
  // over the bodies: cuts, beams, columns, pages, stones, rings, sparks, motes
  over(g) {
    const L = PixLayer.begin(g);
    for (const q of this.cols) mgColumnDraw(L, q);
    for (const q of this.slashes) mgSlashDraw(L, q);
    for (const q of this.beams) mgBeamDraw(L, q);
    for (const p of this.pages) mgPageDraw(L, p);
    for (const s of this.stones) mgStoneDraw(L, s);
    for (const q of this.rings) {
      const k = q.t / q.life, r = lerp(q.r0, q.r1, smooth(k)) * ART_S, [X, Y] = mgScr(q.x, q.y), C = q.col === 'pale' ? MG_COL.pale : q.col === 'dust' ? MG_COL.dust : MG_COL.blue;
      for (let i = 0; i < 72; i++) { const t = i / 72 * TAU; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), mgPx(C, (1 - k) * 0.85)); }
    }
    for (const s of this.sparks) { const k = s.t / s.life, [X, Y] = mgScr(s.x, s.y, s.u); L.dot(X, Y, mgPx(k < 0.4 ? MG_COL.pale : MG_COL.hot, 1 - k)); }
    for (const m of this.motes) { const k = m.t / m.life, [X, Y] = mgScr(m.x, m.y, m.u), a = Math.sin(Math.PI * k); L.dot(X, Y, mgPx(k < 0.5 ? MG_COL.pale : MG_COL.hot, a)); if (a > 0.6) L.dot(X, Y - 1, mgPx(MG_COL.blue, a * 0.5)); }
    L.end();
  }
}

// a cut in the air: a crescent across the arc as it sweeps, thick in the middle, fading from its tail
function mgSlashDraw(L, q) {
  const head = Math.min(1, q.t / q.sweep), fade = 1 - smooth(clamp((q.t - q.sweep) / (q.life - q.sweep), 0, 1)), n = Math.max(8, Math.ceil(Math.abs(q.a1 - q.a0) * q.r * ART_S / 1.5));
  for (let i = 0; i <= n * head; i++) {
    const f = i / n, a = lerp(q.a0, q.a1, f), thick = Math.sin(Math.PI * f) * q.w * fade, tail = clamp((head - f) * 3, 0, 1);
    const c = Math.cos(a), s = Math.sin(a), u = q.u + Math.sin(f * Math.PI) * q.tilt;
    const [X0, Y0] = mgScr(q.x + c * q.r, q.y + s * q.r, u), [X1, Y1] = mgScr(q.x + c * (q.r - thick), q.y + s * (q.r - thick), u);
    L.line(X1, Y1, X0, Y0, mgPx(MG_COL.blue, fade * 0.7 * (0.4 + 0.6 * tail)));
    L.dot(X0, Y0, mgPx(MG_COL.hot, fade));
    const [X2, Y2] = mgScr(q.x + c * (q.r - 2), q.y + s * (q.r - 2), u); L.dot(X2, Y2, mgPx(MG_COL.pale, fade * 0.8));
  }
}
// a sigil: an outer and an inner circle drawn round as it is written, runes between, turning slowly; it brightens to
// its end and fades
function mgSigilDraw(L, q) {
  const [X, Y] = mgScr(q.x, q.y), w = smooth(clamp(q.t / q.write, 0, 1)), out = clamp((q.t - q.end) / 0.4, 0, 1), lit = 0.45 + 0.55 * clamp(q.t / q.end, 0, 1), a = (1 - out) * lit;
  const circ = (r, n, col, al) => { for (let i = 0; i < n * w; i++) { const t = i / n * TAU + q.t * q.spin * 0.2; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * TILT), mgPx(col, al)); } };
  for (const r of [q.r1, q.r1 - 5, q.r0]) circ(r * ART_S, Math.ceil(r * ART_S * 4.5), r === q.r1 - 5 ? MG_COL.blue : MG_COL.hot, a * (r === q.r1 - 5 ? 0.7 : 1));
  // runes between the circles: little strokes in a ring
  const n = Math.max(8, Math.round(q.r1 / 9)), rm = (q.r1 - 2.5 - (q.r1 - q.r0) * 0.2) * ART_S;
  for (let i = 0; i < n * w; i++) {
    const t = i / n * TAU - q.t * q.spin * 0.3, h = hash2(i, Math.floor(q.seed), 3), cx = X + Math.cos(t) * rm, cy = Y + Math.sin(t) * rm * TILT, s = 2.2;
    if (h < 0.33) L.line(Math.round(cx - s), Math.round(cy), Math.round(cx + s), Math.round(cy), mgPx(MG_COL.hot, a));
    else if (h < 0.66) L.line(Math.round(cx), Math.round(cy - s), Math.round(cx), Math.round(cy + s * 0.6), mgPx(MG_COL.hot, a));
    else { L.dot(Math.round(cx - 1), Math.round(cy), mgPx(MG_COL.hot, a)); L.dot(Math.round(cx + 1), Math.round(cy - 1), mgPx(MG_COL.hot, a)); L.dot(Math.round(cx), Math.round(cy + 1), mgPx(MG_COL.hot, a)); }
  }
  // spokes from the inner circle out, when there is a gap between
  if (q.r0 > 8) for (let i = 0; i < 6 * w; i++) { const t = i / 6 * TAU + q.t * q.spin * 0.2, c = Math.cos(t), s = Math.sin(t); L.line(Math.round(X + c * q.r0 * ART_S), Math.round(Y + s * q.r0 * ART_S * TILT), Math.round(X + c * (q.r1 - 5) * ART_S), Math.round(Y + s * (q.r1 - 5) * ART_S * TILT), mgPx(MG_COL.deep, a * 0.8)); }
}
// light standing up off the floor: thin bright lines rising and thinning
function mgColumnDraw(L, q) {
  const k = q.t / q.life, [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S, H = q.h * ART_S * (0.6 + 0.4 * smooth(Math.min(1, k * 4))), a = 1 - smooth(k);
  for (let i = 0; i < 14; i++) {
    const t = i / 14 * TAU, x = Math.round(X + Math.cos(t) * R * 0.9), y = Math.round(Y + Math.sin(t) * R * TILT * 0.9), h = H * (0.5 + hash2(i, 7) * 0.5);
    for (let j = 0; j < h; j++) L.dot(x, y - j, mgPx(j < h * 0.3 ? MG_COL.pale : MG_COL.blue, a * (1 - j / h) * (Math.sin(t) > 0 ? 0.9 : 0.5)));
  }
}
function mgBeamDraw(L, q) {
  const k = q.t / q.life, [X0, Y0] = mgScr(q.x0, q.y0, q.u0), [X1, Y1] = mgScr(q.x1, q.y1, 6), g = smooth(Math.min(1, q.t / 0.06)), a = 1 - smooth(clamp((k - 0.2) / 0.8, 0, 1)), w = Math.round(q.w * (1 - k * 0.6));
  const XE = Math.round(lerp(X0, X1, g)), YE = Math.round(lerp(Y0, Y1, g));
  for (let j = -w; j <= w; j++) L.line(X0, Y0 + j, XE, YE + j, mgPx(Math.abs(j) < w * 0.35 ? MG_COL.pale : Math.abs(j) < w * 0.7 ? MG_COL.hot : MG_COL.blue, a * (1 - Math.abs(j) / (w + 1) * 0.6)));
}
function mgPageDraw(L, p) {
  if (p.t < 0) return;
  const k = clamp(p.t / p.air, 0, 1), x = lerp(p.x0, p.x1, k), y = lerp(p.y0, p.y1, k), u = lerp(p.u0, p.u1, k) + Math.sin(k * Math.PI) * 10, [X, Y] = mgScr(x, y, u), a = p.t > p.air ? 1 - (p.t - p.air) / 0.3 : 1;
  const f = Math.cos(p.spin + p.t * p.rate), w = Math.max(1, Math.round(Math.abs(f) * 4)), h = 7;
  for (let j = 0; j < h; j++) L.row(X - w, Y - j, w * 2 + 1, mgPx(j === 0 || f < 0 ? MG_COL.pageD : MG_COL.page, a));
  if (f > 0.3) for (let j = 2; j < h - 1; j += 2) L.row(X - w + 1, Y - j, Math.max(1, w * 2 - 1), mgPx(MG_COL.pageD, a * 0.7));
  L.dot(X - w - 1, Y - 1, mgPx(MG_COL.blue, a * 0.5));
}
function mgStonePos(s) {
  if (s.t < s.air) { const k = s.t / s.air; return { x: lerp(s.x0, s.x1, k), y: lerp(s.y0, s.y1, k), u: lerp(s.u0, 0, k * k) + Math.sin(Math.PI * Math.min(1, k * 1.3)) * s.up * (1 - k) }; }
  if (s.back) { const k = smooth(clamp((s.t - s.air) / s.back, 0, 1)); return { x: lerp(s.x1, s.x0, k), y: lerp(s.y1, s.y0, k), u: lerp(4, s.u0, k) + Math.sin(Math.PI * k) * 40 }; }
  return null;
}
function mgStoneDraw(L, s) {
  let x, y, u;
  if (s.t < s.air) { const k = s.t / s.air; x = lerp(s.x0, s.x1, k); y = lerp(s.y0, s.y1, k); u = lerp(s.u0, 0, k * k) + Math.sin(Math.PI * Math.min(1, k * 1.3)) * s.up * (1 - k); }
  else if (s.back) { const k = smooth(clamp((s.t - s.air) / s.back, 0, 1)); x = lerp(s.x1, s.x0, k); y = lerp(s.y1, s.y0, k); u = lerp(4, s.u0, k) + Math.sin(Math.PI * k) * 40; }
  else return;
  const [X, Y] = mgScr(x, y, u), r = Math.round(s.r * 0.8);
  for (let i = 0; i < 20; i++) { const t = i / 20 * TAU; L.dot(Math.round(X + Math.cos(t) * (r + 3)), Math.round(Y + Math.sin(t) * (r + 3)), mgPx(MG_COL.blue, 0.45)); }
  for (let j = -r; j <= r; j++) { const w = Math.round((r - Math.abs(j)) * 0.7); L.row(X - w, Y + j, w * 2 + 1, mgPx(Math.abs(j) < r * 0.4 ? MG_COL.pale : MG_COL.hot)); }
  L.dot(X, Y - r - 1, mgPx(MG_COL.blue, 0.6)); L.dot(X, Y + r + 1, mgPx(MG_COL.blue, 0.6));
}
function mgCrackDraw(L, q) {
  const [X, Y] = mgScr(q.x, q.y), a = 1 - smooth(clamp((q.t - q.life * 0.5) / (q.life * 0.5), 0, 1)), g = smooth(Math.min(1, q.t / 0.15));
  for (let i = 0; i < q.n; i++) {
    let x = X, y = Y, ang = i / q.n * TAU + hash2(i, Math.floor(q.seed)) * 0.6;
    const len = q.r * ART_S * (0.6 + hash2(i, 5, Math.floor(q.seed)) * 0.5) * g;
    for (let j = 0; j < len; j++) {
      ang += (hash2(i, j, 9) - 0.5) * 0.5; x += Math.cos(ang); y += Math.sin(ang) * TILT;
      L.dot(Math.round(x), Math.round(y), mgPx(j < len * 0.5 ? MG_COL.hot : MG_COL.blue, a * (1 - j / len * 0.5)));
      L.dot(Math.round(x), Math.round(y) + 1, mgPx(MG_COL.ink, a * 0.6));
    }
  }
}
