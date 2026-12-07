'use strict';
// The Archmage's desperation mechanic, the last act: "hold it open" (plan 18 §5e, the user's pick 2026-12-07).
//   sheet.html?act=lastpage          the clean run: he tires before he can shut
//   sheet.html?act=lastpage&fail=1   no help: the halves shut and the clap lands
// His heart-stone cracks. He takes hold of the edges of his own halves and starts pushing them shut, like a book closing on
// the whole hall. The gap between them is the clock, and it's shown over the hunter's head as a bar closing from both ends.
//   - heavy attacks on his spine push the halves back open a little
//   - every few seconds he shoves hard (the blue tell: blue light down the inner edges): a counter throws them wide open,
//     a miss lets him gain a lot
//   - his hands are busy, so the book fights for him: torn pages fly out of the gap at the hunter and land as rune circles
//     that go off a beat later
//   - keep him open until he tires and he falls apart; let the halves meet and the clap hits the whole hall

const LP = {
  start: 1.8, rate: 0.08, rise: 0.004,          // the gap closes this fast, a little faster as he goes
  heavy: 0.05, counter: 0.26, shove: 0.13,       // what a heavy attack, a counter and an unanswered shove do to the gap
  blue: [3.7, 6.9, 10.1, 13.6], tell: 0.6, early: 0.25, blueWin: 0.45, blueR: 175,   // the shoves: a blue tell, then the shove lands
  pages: [2.6, 5.6, 7.0, 10.0, 11.4, 14.0], fly: 0.5, fuse: 1.0, R: 64,
  tire: 16.5, red: 0.3, dur: 20,
  grow: [0.55, 1.2], fall: [1.2, 1.8],          // the book: grows closed out of his split halves, then falls open onto the floor
  A: [-62, 52], B: [58, 58],
};

const LP_INK = { ink: [10, 6, 12], deep: [40, 22, 40], mid: [96, 60, 84], glow: [170, 120, 200] };

// a pose with both hands set (the rig blends what a key leaves out from the one before)
const lpK = (t, o) => ({ t, p: { ...MG3_IDLE, ...o } });
// the clawed hand itself: the end of his four-bone arm (T.hand gives a joint partway down it on this body)
const lpHand = T => { const a = T.rig.J.aL; return a && a.length ? { ...a[a.length - 1] } : T.hand('L'); };

// the hunter's places: either side of him, close enough to hit his spine; he swaps sides as each page lands on him
const LP_AT = [[0, 'A'], [3.3, 'B'], [6.3, 'A'], [7.7, 'B'], [10.7, 'A'], [12.1, 'B'], [14.7, 'A']];
const LP_SMASH = [2.0, 2.9, 3.7, 4.5, 5.3, 6.9, 8.5, 9.3, 10.1, 11.3, 12.8, 13.6, 14.3, 15.3, 16.0];
const lpSpot = t => LP[LP_AT.filter(a => t >= a[0]).pop()[1]];
function lpScript() {
  const out = [[0, LP.start, { stand: true, at: [0, 0] }]];
  const marks = [...new Set([LP.start, ...LP_AT.map(a => a[0]).filter(t => t > LP.start), ...(MECH_FAIL ? [] : LP_SMASH.flatMap(t => [t, t + 0.35]))])].sort((a, b) => a - b);
  marks.push(LP.dur);
  for (let i = 0; i < marks.length - 1; i++) {
    const t = marks[i], sp = lpSpot(t + 0.01), hit = !MECH_FAIL && LP_SMASH.includes(t);
    out.push([t, marks[i + 1], hit ? { go: sp, near: 10, hit: 'smash', at: [0, 0] } : { go: sp, near: 8, at: [0, 0] }]);
  }
  return out;
}

// his pose: straining, hands on the edges of his halves; the gap and his hands follow the live clock (adjust, below)
const LP_STRAIN = { crouch: 9, lean: 0.12, spread: 0.6, hot: 0.8, neck: 0.35, head: 0.3, hR: { f: 4, s: 80, u: 124 }, hL: { f: 4, s: -80, u: 124 } };
MG_ACTS.lastpage = {
  form: 3, name: 'The Last Page', line: 'His heart cracks and he starts pushing his halves shut on the whole hall. Heavy attacks and counters on his shoves hold him open; torn pages fly at you. Keep him open until he tires.',
  dur: LP.dur, breathe: 0.3, cam: [0, 20], start: LP.A,
  keys: [
    lpK(0, {}),
    // the heart cracks: he rears back, thrown wide
    lpK(0.5, { crouch: -4, lean: -0.2, spread: 1, neck: 0.6, head: 0.5, hot: 1, hR: { f: 20, s: 70, u: 90 }, hL: { f: 20, s: -70, u: 90 } }),
    // and takes hold of his own edges
    lpK(1.3, { ...LP_STRAIN, spread: 1, crouch: 2 }),
    // braced, hauling the covers up: held still (the live clock moves his arms, adjust below)
    lpK(1.8, { ...LP_STRAIN }), lpK(LP.tire, { ...LP_STRAIN, crouch: 11 }),
    ...(MECH_FAIL ? [] : [
      // tired out: the halves fly open, he sags and falls to all fours
      lpK(LP.tire + 0.1, { ...LP_STRAIN }),
      lpK(LP.tire + 0.45, { crouch: -2, lean: -0.25, spread: 1.05, neck: 0.5, head: 0.5, hot: 1, hR: { f: -10, s: 90, u: 70 }, hL: { f: -10, s: -90, u: 70 } }),
      lpK(LP.tire + 1.4, { crouch: 18, lean: 0.95, spread: 0.3, head: 0.35, hot: 0, hR: { f: 40, s: 36, u: -30 }, hL: { f: 40, s: -36, u: -30 } }),
      lpK(LP.dur, { crouch: 17, lean: 0.9, spread: 0.3, head: 0.3, hot: 0, hR: { f: 40, s: 36, u: -30 }, hL: { f: 40, s: -36, u: -30 } }),
    ]),
  ],
  // while he's pushing, the halves and his hands sit where the clock says
  adjust(T, P) {
    const M = T.mech; if (!M || M.gap == null || !M.hold) return;
    const g = clamp(M.show ?? M.gap, 0, 1.05), s = 12 + g * 70, u = 160 - g * 36;
    P.spread = g; P.hR = { f: 4 + (1 - g) * 14, s, u }; P.hL = { f: 4 + (1 - g) * 14, s: -s, u };
    // the tell: he hunches and hauls; countered: thrown back, head up, arms flung wide
    const hv = M.blue && !M.blue.countered ? smooth(clamp(M.blue.t / LP.tell, 0, 1)) : 0, rc = smooth(M.recoil || 0);
    P.crouch += hv * 6 - rc * 9; P.lean += hv * 0.18 - rc * 0.4; P.neck += rc * 0.35 - hv * 0.15; P.head += rc * 0.35;
    for (const k of ['hR', 'hL']) { const d = P[k]; P[k] = { f: d.f - hv * 10 - rc * 14, s: d.s * (1 + rc * 0.45 - hv * 0.15), u: d.u + rc * 24 - hv * 10 }; }
  },
  ev: [
    [0.01, T => { T.mech = { circles: [], gap: 1, hold: false, sweep: null }; T.immune = true; }],
    // the heart-stone cracks
    [0.45, T => { const h = T.heart(), f = T.fx; f.flash(h, 420, 1, 0.5, 8); f.nova(h.x, h.y, h.u, 160, 0.5); f.shatter(h, 22, 1.3, { big: 1.2 }); f.spark(h, 16, 1.2); }],
    // he starts to push
    [LP.grow[0], T => { T.mech.book = true; const h = T.heart(); T.fx.mote(h, 18, { r: 70, life: 0.7 }); }],
    // as the covers fall open, loose pages lift off them and flutter down
    [LP.fall[0] + 0.25, T => { const f = T.fx; for (let k = 0; k < 6; k++) { const sd = k % 2 ? 1 : -1, x = T.x + sd * rand(120, 420), y = T.y + rand(-200, 200); f.page(T.x + sd * 40, T.y + rand(-80, 80), 160, x, y, 0, rand(0.7, 1.1)); } }],
    [LP.start, T => {
      const M = T.mech, f = T.fx; M.hold = true; M.gap = 1; M.gapBar = true; M.land = 1;
      // the covers land flat: a thump down both outer edges and dust off the floor
      f.nova(T.x, T.y, 10, 620, 0.5);
      for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const y = T.y - LP_COVER.D + k / 6 * 2 * LP_COVER.D; f.shatter({ x: T.x + sd * LP_COVER.W, y, u: 2 }, 3, 0.8); f.frost && f.frost({ x: T.x + sd * LP_COVER.W, y, u: 2 }, 2); }
    }],
    // the blue tells: braced, then the shove
    // (the warning is the shape that hits: a blue ring round him, filling up to the moment the shove lands)
    ...LP.blue.map(t => [t - LP.tell, T => {
      const M = T.mech; if (!M.hold) return;
      const f = T.fx, mark = f.warn(mgCircle({ x: T.x, y: T.y }, LP.blueR), LP.tell + LP.blueWin, null, { col: 'blue' });
      M.blue = { t: 0, at: t, countered: false, mark };
      f.flash(T.heart(), 220, 0.8, 0.3, 4); f.mote(T.heart(), 14, { gather: true, r: 60, life: LP.tell });
    }]),
    ...LP.blue.map(t => [t + LP.blueWin, T => { const M = T.mech; if (!M.hold || !M.blue) return; if (!M.blue.countered) lpShove(T); M.blue = null; }]),
    // pages tear loose from the gap and fly at the hunter
    ...LP.pages.map((t, i) => [t, T => {
      const M = T.mech; if (!M.hold) return;
      const h = T.heart(), f = T.fx, p = G.player, s = { x: p.x, y: p.y };
      f.page(h.x, h.y, h.u, s.x, s.y, 0, LP.fly); f.spark(h, 6, 0.6);
      f.after(LP.fly, () => { if (!T.mech.hold) return; const c = { x: s.x, y: s.y, n: 0, t: 0 }; M.circles.push(c); f.nova(s.x, s.y, 2, LP.R, 0.3); f.warn(mgCircle(s, LP.R), LP.fuse, 'lpPage'); f.after(LP.fuse, () => lpBurst(T, c)); });
    }]),
    // tired: if he's still open, he gives out
    [LP.tire, T => { const M = T.mech; if (!M.hold) return; lpLetGo(T); M.tired = true; const h = T.heart(), f = T.fx; f.flash(h, 520, 1, 0.6, 10); f.nova(h.x, h.y, h.u, 260, 0.6); f.shatter(h, 30, 1.5, { big: 1.4 }); f.spark(h, 24, 1.4); T.immune = false; }],
  ],
  tick(T, dt) {
    const M = T.mech; if (!M) return;
    mkTickCommon(T, M, dt);
    for (const c of M.circles) c.t += dt;
    M.circles = M.circles.filter(c => !c.gone);
    if (M.sweep) M.sweep.t += dt;
    if (M.blue) M.blue.t += dt;
    M.land = Math.max(0, (M.land || 0) - dt * 3); M.recoil = Math.max(0, (M.recoil || 0) - dt * 1.4); M.slap = Math.max(0, (M.slap || 0) - dt * 2.5);
    if (M.flashK > 0) M.flashK = Math.max(0, M.flashK - dt * 3);
    if (M.gap != null) { M.show = M.show ?? M.gap; M.sv = (M.sv || 0) + ((M.gap - M.show) * 90 - (M.sv || 0) * 13) * dt; M.show += M.sv * dt; }
    if (M.clapped) M.show = Math.max(0, (M.show ?? 0) - dt * 4);
    if (!M.hold) return;
    // he closes; a shove takes a bite over a moment
    M.gap -= (LP.rate + LP.rise * (T.t - LP.start)) * dt;
    if (M.shove > 0) { const d = Math.min(M.shove, dt * 0.5); M.gap -= d; M.shove -= d; }
    // the hunter's heavy attacks: each new one near him pushes back; in the blue window it's a counter
    const p = G.player, sm = p.state === 'attack' && p.kind === 'smash';
    if (sm && !M.wasSm && Math.hypot(p.x - T.x, p.y - T.y) < 130) {
      const counter = M.blue && !M.blue.countered && T.t >= M.blue.at - LP.early;
      T.fx.after(0.12, () => lpPush(T, counter));
      if (counter) M.blue.countered = true;
    }
    M.wasSm = sm;
    M.gap = Math.min(1.05, M.gap);
    // the last stretch: the whole hall turns red
    if (M.gap < LP.red && (!M.redMark || M.redMark.done)) M.redMark = T.fx.warn({ k: 'circle', x: T.x, y: T.y, r: 1400 }, 1.6, null);
    if (M.gap >= LP.red + 0.05 && M.redMark) { M.redMark.done = true; M.redMark.t = 999; T.fx.marks = T.fx.marks.filter(k => k !== M.redMark); M.redMark = null; }
    // shut: the clap
    if (M.gap <= 0) lpClap(T);
  },
  script: lpScript(),
};
// the samples pass through the act's adjust, so the pose can follow the live clock
{ const s0 = MgBody.prototype.sample; MgBody.prototype.sample = function (t) { const P = s0.call(this, t); if (this.act && this.act.adjust) this.act.adjust(this, P); return P; }; }

// a heavy attack on his spine, or a counter on his shove
function lpPush(T, counter) {
  const M = T.mech; if (!M.hold) return;
  const f = T.fx, h = T.heart(), p = G.player, a = Math.atan2(T.y - p.y, T.x - p.x);
  const at = { x: T.x - Math.cos(a) * 24, y: T.y - Math.sin(a) * 18, u: 60 };
  (M.stars = M.stars || []).push({ ...at, t: 0, big: counter ? 1.8 : 1.3 });
  f.spark(at, counter ? 18 : 9, counter ? 1.3 : 0.9);
  if (counter) { M.gap += LP.counter; M.shove = 0; M.recoil = 1; lpUnmark(T, M.blue && M.blue.mark);
    f.ring(T.x, T.y, 40, LP.blueR + 40, 0.5, 'blue'); f.flash({ x: p.x, y: p.y, u: 30 }, 160, 1, 0.3, 4); for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) f.shatter({ x: T.x + sd * rand(120, 460), y: T.y + rand(-230, 230), u: 4 }, 3, 0.8); f.nova(T.x, T.y, 10, 520, 0.5); f.flash(h, 380, 1, 0.45, 8); f.nova(h.x, h.y, h.u, 150, 0.4); f.spark(h, 20, 1.3); M.flashK = 1; }
  else { M.gap += LP.heavy; f.shatter(at, 5, 0.9); }
}
// an unanswered shove: the covers slam in a long way and the ring round him goes off
function lpShove(T) {
  const M = T.mech, f = T.fx, p = G.player; M.shove = LP.shove; M.slap = 1;
  f.nova(T.x, T.y, 10, LP.blueR + 20, 0.4); f.flash(T.heart(), 300, 1, 0.4, 6); f.ring(T.x, T.y, 20, LP.blueR, 0.4, 'blue');
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; f.shatter({ x: T.x + Math.cos(a) * LP.blueR * 0.9, y: T.y + Math.sin(a) * LP.blueR * 0.9, u: 4 }, 2, 0.7); }
  f.hurt('lpShove', [mgCircle(T, LP.blueR)], T);
  if (Math.hypot(p.x - T.x, p.y - T.y) < LP.blueR) { f.flash({ x: p.x, y: p.y, u: 20 }, 220, 1, 0.4, 6); f.shatter({ x: p.x, y: p.y, u: 30 }, 12, 1.2); f.spark({ x: p.x, y: p.y, u: 30 }, 10, 1.1); }
}
function lpUnmark(T, k) { if (!k) return; k.done = true; T.fx.marks = T.fx.marks.filter(m => m !== k); }
// a page's rune circle goes off
function lpBurst(T, c) {
  const f = T.fx; c.gone = true;
  f.column(c.x, c.y, LP.R * 0.8, 120, 0.55); f.nova(c.x, c.y, 4, LP.R + 16, 0.4); f.flash({ x: c.x, y: c.y, u: 20 }, 240, 0.9, 0.4, 5);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + rand(0.3); f.spike(c.x + Math.cos(a) * rand(12, LP.R * 0.8), c.y + Math.sin(a) * rand(10, LP.R * 0.7), { delay: rand(0, 0.06), strain: 0, grow: 0.07, h: rand(30, 58), w: rand(10, 14), lean: a, tilt: rand(0.2, 0.45), hold: 0.4 }); }
  f.shatter({ x: c.x, y: c.y, u: 10 }, 10, 1.1);
}
// he stops pushing (tired, or shut): the red goes, the pages stop
function lpLetGo(T) {
  const M = T.mech; M.hold = false; M.gapBar = false; if (M.blue) lpUnmark(T, M.blue.mark); M.blue = null;
  if (M.redMark) { T.fx.marks = T.fx.marks.filter(k => k !== M.redMark); M.redMark = null; }
}
// the halves meet: two sheets of ink sweep the whole hall shut, and everyone in it is hit
function lpClap(T) {
  const M = T.mech, f = T.fx; lpLetGo(T); M.clapped = true; M.gap = 0;
  T.mech.hold = false;
  const t0 = T.t;
  // hold him shut (keys no longer drive spread: a fixed pose for the rest)
  M.shutAt = t0; M.sweep = { t: 0, len: 0.45 };
  f.warn({ k: 'circle', x: T.x, y: T.y, r: 1400 }, 0.45, 'clap');
  f.after(0.45, () => {
    const p = G.player;
    f.flash({ x: T.x, y: T.y, u: 60 }, 1100, 1, 0.9, 12); f.nova(T.x, T.y, 10, 1100, 0.9); f.nova(T.x, T.y, 10, 700, 0.6, { w: 5 });
    f.flash({ x: p.x, y: p.y, u: 20 }, 280, 1, 0.45, 8); f.shatter({ x: p.x, y: p.y, u: 30 }, 20, 1.4); f.spark({ x: p.x, y: p.y, u: 30 }, 16, 1.3);
  });
  f.after(0.8, () => { M.sweep = null; });
}
// once shut, he stays shut a moment, then slowly opens again (the fail run's end)
{
  const adj = MG_ACTS.lastpage.adjust;
  MG_ACTS.lastpage.adjust = function (T, P) {
    adj(T, P);
    const M = T.mech; if (!M || !M.clapped) return;
    const k = clamp((T.t - M.shutAt - 1.2) / 2.5, 0, 1), g = lerp(0, 0.55, smooth(k));
    Object.assign(P, { spread: g, crouch: lerp(12, 4, k), lean: lerp(0.6, 0.35, k), hot: lerp(1, 0.4, k), hR: { f: 52 - k * 30, s: 4 + k * 40, u: 92 - k * 40 }, hL: { f: 52 - k * 30, s: -4 - k * 40, u: 92 - k * 40 } });
  };
}

// ---------------------------------------------------------------- drawing
{
  const P = MgFx.prototype, ground = P.ground, over = P.over;
  P.ground = function (g) {
    const M = this.T && this.T.mech;
    if (M && M.circles && (M.book || M.hold || M.clapped || M.tired)) { const L0 = PixLayer.begin(g); lpCoversDraw(L0, this.T, M); L0.end(); }
    ground.call(this, g);
    if (!M || !M.circles) return;
    const L = PixLayer.begin(g);
    for (const c of M.circles) if (!c.gone) lpCircleDraw(L, c);
    L.end();
  };
  P.over = function (g) {
    over.call(this, g);
    const M = this.T && this.T.mech; if (!M || !M.circles) return;
    const L = PixLayer.begin(g);
    if (M.sweep) lpSweepDraw(L, this.T, M);
    if (M.blue) lpBlueDraw(L, this.T, 0.45);
    if (M.gapBar) lpGapDraw(L, M);
    L.end();
  };
}

// the clock over the hunter's head: a bar of light with two dark covers closing in from the ends, like the book shutting.
// Ice blue while there's room, red in the last stretch; it flares white on a counter.
function lpGapDraw(L, M) {
  const p = G.player; if (!p) return;
  const [X, Y0] = mgScr(p.x, p.y, 70), Y = Y0 - 24, w = 52, h = 4, x0 = X - w / 2, open = Math.round(clamp(M.gap, 0, 1) * w), side = Math.floor((w - open) / 2);
  const low = M.gap < LP.red, I = MG_ICE2, ink = mgI(MK_HEART.ink);
  const lit = low ? [255, 130, 104] : I.snow, mid = low ? [190, 44, 40] : I.frost, dk = low ? [70, 14, 18] : I.ice;
  L.row(x0 - 1, Y - 1, w + 2, ink); L.row(x0 - 1, Y + h, w + 2, ink);
  for (let y = 0; y < h; y++) { L.dot(x0 - 1, Y + y, ink); L.dot(x0 + w, Y + y, ink); }
  // the light in the gap
  for (let y = 0; y < h; y++) L.row(x0 + side, Y + y, open, mgI(y === 0 ? lit : y < 3 ? mid : dk));
  if (M.flashK > 0) for (let y = 0; y < h; y++) L.row(x0 + side, Y + y, open, mgI(I.snow, M.flashK));
  // the covers, dark leather with a pale page edge where they meet the light
  for (let y = 0; y < h; y++) { L.row(x0, Y + y, side, mgI(MK_BOOK.cover)); L.row(x0 + w - side, Y + y, side, mgI(MK_BOOK.cover)); }
  if (side > 0) for (let y = -1; y <= h; y++) { L.dot(x0 + side - 1, Y + y, mgI(MK_PAPER.lit)); L.dot(x0 + w - side, Y + y, mgI(MK_PAPER.lit)); }
}

function lpCircleDraw(L, c) {
  const [X, Y] = mgScr(c.x, c.y), R = LP.R * ART_S, w = Math.min(1, c.t / 0.4), C = LP_INK, glow = 0.5 + 0.5 * Math.sin(c.t * 3 + c.n);
  const ring = (r, col, a, dash) => { const n = Math.ceil(r * 6); for (let i = 0; i < n * w; i++) { if (dash && i % dash < dash / 2) continue; const t = i / n * TAU; L.dot(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r * 0.62), mgI(col, a)); } };
  ring(R, C.ink, 0.75); ring(R - 1, C.mid, 0.5 + glow * 0.25); ring(R - 5, C.deep, 0.5, 6);
  // runes: short strokes across the band
  for (let i = 0; i < 12 * w; i++) { const t = i / 12 * TAU + c.n, x0 = X + Math.cos(t) * (R - 4), y0 = Y + Math.sin(t) * (R - 4) * 0.62; L.line(Math.round(x0), Math.round(y0), Math.round(x0 + Math.cos(t + 1.2) * 3), Math.round(y0 + Math.sin(t + 1.2) * 2), mgI(C.glow, 0.5 + glow * 0.25)); }
  // its place in the order: that many dots of ink with a pale rim
  if (w >= 1) for (let k = 0; k < c.n; k++) { const x = X - (c.n - 1) * 3 + k * 6, y = Math.round(Y + R * 0.62 + 6); L.row(x - 1, y - 1, 3, mgI(MK_PAPER.lit, 0.75)); L.row(x - 1, y + 1, 3, mgI(MK_PAPER.lit, 0.75)); L.dot(x - 1, y, mgI(MK_PAPER.lit, 0.75)); L.dot(x + 1, y, mgI(MK_PAPER.lit, 0.75)); L.dot(x, y, mgI(C.ink)); }
}

// the book in his clawed hand, grown into him: a dark hide cover with veins of the stone's light running into it from his
// fingers, pale pages written in ink that thin as he tears them out

function lpBlueDraw(L, T, v) {
  const h = T.heart(), [X, Y] = mgScr(h.x, h.y, h.u), a = Math.min(1, v / 0.2), C = MG_COL.blue;
  for (let j = -26; j <= 26; j++) { const s = 9 + Math.abs(j) * 0.12; L.dot(Math.round(X - s), Y + j, mgPx(C, a * 0.9)); L.dot(Math.round(X + s), Y + j, mgPx(C, a * 0.9)); L.dot(Math.round(X - s - 1), Y + j, mgPx(MG_COL.hot, a * 0.5)); L.dot(Math.round(X + s + 1), Y + j, mgPx(MG_COL.hot, a * 0.5)); }
}

// the clap: two great pages of ink sweep in over the floor from either side and meet at him, like a book shutting. Each
// leads with a bowed, ragged edge of pale paper; behind it, ink with faint lines of writing. The freed page stays clear.
function lpSweepDraw(L, T, M) {
  const s = M.sweep, k = smooth(Math.min(1, s.t / s.len)), fade = s.t > s.len ? Math.max(0, 1 - (s.t - s.len) / 0.3) : 1;
  if (fade <= 0) return;
  const C = LP_INK, Pp = MK_PAPER, [CX, CY] = mgScr(T.x, T.y), far = 820 * ART_S, D = lerp(far, -6, k), bow = 90 * ART_S;
  const safe = M.fpage && M.fpage.freed ? M.fpage : null, [SX, SY] = safe ? mgScr(safe.x, safe.y) : [0, 0], SR = 50 * ART_S;
  for (let Y = CY - 440; Y <= CY + 440; Y += 2) {
    const v = (Y - CY) / 440, front = D + bow * v * v;
    for (const sd of [-1, 1]) {
      const x0 = CX + sd * front;
      for (let n = 0; n < 900; n += 2) {
        const X = Math.round(x0 + sd * n) & ~1;
        const rag = hash2(Y >> 2, sd + 5, 3) * 6 + hash2(Y >> 3, sd + 9, 4) * 5, e = n - rag;
        if (e < 0) continue;
        if (safe) { const dd = Math.hypot(X - SX, (Y - SY) / TILT); if (dd < SR) continue; if (dd < SR + 3) { L.row(X, Y, 2, mgI(Pp.lit, 0.75 * fade)); L.row(X, Y + 1, 2, mgI(Pp.lit, 0.75 * fade)); continue; } }
        const h = hash2(X >> 1, Y >> 1, 11);
        let col, al;
        if (e < 3) { col = Pp.lit; al = 1; }
        else if (e < 7) { col = h < 0.5 ? Pp.mid : C.mid; al = 0.75; }
        else if (e < 14) { col = C.deep; al = 0.75; }
        else { col = h < 0.008 ? C.glow : e < 30 && h < 0.3 ? C.deep : C.ink; al = h < 0.008 ? 0.75 : 0.75; }
        L.row(X, Y, 2, mgI(col, al * fade)); L.row(X, Y + 1, 2, mgI(col, al * fade));
      }
    }
  }
}


// he channels through the whole act: the clock is the gap
mkChannel('lastpage', { t0: LP.start, t1: LP.tire, stop: M => M.clapped || M.tired });

// The arena is the open book: two great covers lie flat on the floor either side of him, hinged on a spine running through
// him front to back, written pages facing up. As he closes, they rise and lean in over the room; held open, they lie back
// down. Each is a leather board with gilt corners, a thick block of aged pages written edge to edge in ink, a shadowed
// gutter by the spine and a rune circle drawn in the middle of each page. See-through, so the floor and its warnings show.
// The page edges and runes turn blue on a shove's tell, red in the last stretch.
const LP_COVER = { W: 560, D: 270 };
const LP_RIBBON = [150, 30, 44];
function lpCoversDraw(L, T, M) {
  // before he takes hold: the book grows out of the floor under him, lying shut with its cover up, then the front cover
  // swings over and lands open on the other side, the way a heavy book falls open on a table
  const pre = T.t < LP.start, kg = smooth(clamp((T.t - LP.grow[0]) / (LP.grow[1] - LP.grow[0]), 0, 1)), kf = clamp((T.t - LP.fall[0]) / (LP.fall[1] - LP.fall[0]), 0, 1);
  const sc = pre ? lerp(0.5, 1, kg) : 1, bounce = (M.land || 0) * 0.08 * Math.max(0, Math.sin((1 - (M.land || 0)) * 9));
  const g = clamp(M.show ?? M.gap ?? 1, 0, 1.05), thOpen = (1 - Math.min(1, g)) * Math.PI / 2 * 0.98 + bounce;
  // the swing: slow to lift, then it tips past upright and drops
  const swing = kf < 0.5 ? 2 * kf * kf : 1 - 2 * (1 - kf) * (1 - kf);
  const thOf = sd => pre ? (sd < 0 ? Math.PI * 0.995 * (1 - swing) : 0) : thOpen;
  const W = LP_COVER.W * sc, D = LP_COVER.D * lerp(0.35, 1, kg);
  const B = MK_BOOK, Pp = MK_PAPER, C = LP_INK, low = (M.gap ?? 1) < LP.red && M.hold;
  const blue = M.blue && !M.blue.countered && M.hold ? smooth(clamp(M.blue.t / 0.2, 0, 1)) : 0;
  const hot = blue > 0 ? MG_COL.blue : low ? [255, 120, 96] : null;
  const fade = M.tired ? Math.max(0, 1 - (T.t - LP.tire) / 1.2) : pre ? Math.min(1, kg * 1.6) : 1;
  if (fade <= 0) return;
  const A = v => Math.round(clamp(v * fade, 0, 1) * 4) / 4;          // quarter-step alpha
  const R = q => [Math.round(q[0]), Math.round(q[1])];
  const ln = (a, b, col, al) => { const p = R(a), q = R(b); L.line(p[0], p[1], q[0], q[1], mgI(col, A(al))); };
  // the ink it rises out of: a pool spreading from under him a beat ahead of the book, drying away as the cover falls
  const ip = clamp((T.t - LP.grow[0] + 0.25) / 0.7, 0, 1), iout = 1 - clamp((T.t - LP.fall[0]) / 0.8, 0, 1);
  if (ip > 0 && iout > 0) {
    const [X, Y] = mgScr(T.x + LP_COVER.W * 0.45 * smooth(ip), T.y), rx = LP_COVER.W * 0.62 * smooth(ip) * ART_S, ry = LP_COVER.D * 1.1 * smooth(ip) * ART_S * TILT;
    L.oval(Math.round(X), Math.round(Y), Math.round(rx), Math.round(ry), mgI(C.ink, A(0.75 * iout)));
    L.oval(Math.round(X), Math.round(Y), Math.round(rx * 0.8), Math.round(ry * 0.8), mgI(C.deep, A(0.5 * iout)));
  }
  for (const sd of [1, -1]) {
    const th = thOf(sd), c = Math.cos(th), sn = Math.sin(th);
    // a point on this cover: a from the spine (0) to the outer edge (1), b from the back (0) to the front (1), lifted off its face
    const P = (a, b, lift = 0) => mgScr(T.x + sd * (W * a * c - lift * sn), T.y - D + 2 * D * b, W * a * sn + lift * c);
    const quad = (a0, a1, b0, b1, lift, col, al) => L.poly([P(a0, b0, lift), P(a1, b0, lift), P(a1, b1, lift), P(a0, b1, lift)], mgI(col, A(al)));
    // the board: dark leather, a lighter worn rim at the outer edge
    quad(0, 1, -0.025, 1.025, 0, B.ink, 0.75);
    quad(0.93, 1, -0.025, 1.025, 0, B.cover, 0.75);
    // past upright we see the outside of the cover: leather, a tooled gilt frame and the stone's sigil, no pages
    if (th > Math.PI / 2) {
      quad(0, 1, -0.025, 1.025, 0, B.cover, 0.75);
      const fr = (a0, a1, b0, b1, al) => { const q = [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)]; for (let k = 0; k < 4; k++) ln(q[k], q[(k + 1) % 4], B.gilt, al); };
      fr(0.06, 0.94, 0.04, 0.96, 0.75); fr(0.09, 0.91, 0.07, 0.93, 0.5);
      const ring2 = (rad, al) => { for (let k = 0; k < 48; k++) { const t0 = k / 48 * TAU, t1 = (k + 1) / 48 * TAU; ln(P(0.5 + Math.cos(t0) * rad / W, 0.5 + Math.sin(t0) * rad / (2 * D)), P(0.5 + Math.cos(t1) * rad / W, 0.5 + Math.sin(t1) * rad / (2 * D)), B.gilt, al); } };
      ring2(80 * sc, 0.75); ring2(64 * sc, 0.5);
      for (let k = 0; k < 6; k++) { const t0 = k / 6 * TAU, t1 = (k + 2) / 6 * TAU; ln(P(0.5 + Math.cos(t0) * 64 * sc / W, 0.5 + Math.sin(t0) * 64 * sc / (2 * D)), P(0.5 + Math.cos(t1) * 64 * sc / W, 0.5 + Math.sin(t1) * 64 * sc / (2 * D)), B.gilt, 0.5); }
      ln(P(1, -0.025), P(1, 1.025), B.lit, 1);
      for (const b of [-0.025, 1.025]) { const ib = b < 0.5 ? 0.06 : 0.94; L.poly([P(1, b), P(0.9, b), P(1, ib)], mgI(B.gilt, A(0.75))); }
      continue;
    }
    // the page block, aged parchment: deep in the gutter, lighter out toward the edge
    const STR = [[0.015, 0.06, Pp.ink, 0.75], [0.06, 0.15, [64, 54, 52], 0.75], [0.15, 0.82, [104, 90, 80], 0.75], [0.82, 0.965, [122, 108, 94], 0.75]];
    for (const [a0, a1, col, al] of STR) quad(a0, a1, 0.03, 0.97, 4, col, al);
    // the writing: rows of inked words, broken round the rune circle
    const cx = 0.55, cy = 0.5, rr = 92;
    for (let r = 0; r < 19; r++) {
      const b = 0.08 + r * 0.045;
      let a = 0.13 + hash2(r, sd + 3, 7) * 0.03;
      while (a < 0.92) {
        const len = 0.02 + hash2(r * 13 + Math.round(a * 100), sd + 7, 5) * 0.06, a1 = Math.min(0.92, a + len);
        const du = ((a + a1) / 2 - cx) * W, dv = (b - cy) * 2 * D;
        if (Math.hypot(du, dv) > rr + 14) ln(P(a, b, 4), P(a1, b, 4), C.ink, 0.75);
        a = a1 + 0.014;
      }
    }
    // the rune circle: two rings, a six-point star, runes round the band; glowing faintly with the heart
    const ring = (rad, col, al, step = 1) => { const n = 64; for (let k = 0; k < n; k += step) { const t0 = k / n * TAU, t1 = (k + 1) / n * TAU; ln(P(cx + Math.cos(t0) * rad / W, cy + Math.sin(t0) * rad / (2 * D), 4), P(cx + Math.cos(t1) * rad / W, cy + Math.sin(t1) * rad / (2 * D), 4), col, al); } };
    const at = (rad, t) => P(cx + Math.cos(t) * rad / W, cy + Math.sin(t) * rad / (2 * D), 4);
    ring(rr, C.ink, 1); ring(rr - 14, C.ink, 0.75);
    for (let k = 0; k < 6; k++) ln(at(rr - 14, k / 6 * TAU), at(rr - 14, (k + 2) / 6 * TAU), C.deep, 0.75);
    for (let k = 0; k < 16; k++) { const t = (k + 0.5) / 16 * TAU; ln(at(rr - 3, t - 0.06), at(rr - 11, t + 0.06), C.ink, 0.75); }
    const glowCol = hot || C.glow, glowA = hot ? 0.75 : 0.5;
    ring(rr - 1, glowCol, glowA, 2);
    // a red ribbon marker laid across the right-hand pages and over the front edge
    if (sd > 0) { ln(P(0.03, 0.18, 5), P(0.24, 1.0, 5), LP_RIBBON, 1); ln(P(0.04, 0.18, 5), P(0.25, 1.0, 5), LP_RIBBON, 0.75); ln(P(0.24, 1.0, 5), P(0.25, 1.06, 0), LP_RIBBON, 1); }
    // the page edges: a stack of thin cream lines round the open sides, lit blue or red when he means it
    for (let j = 0; j < 4; j++) {
      const col = j % 2 ? Pp.mid : (hot || Pp.lit), al = j === 0 ? 1 : 0.75;
      ln(P(0.965, 0.03, j), P(0.965, 0.97, j), col, al);
      ln(P(0.05, 0.97, j), P(0.965, 0.97, j), j % 2 ? Pp.deep : Pp.mid, 0.75);
    }
    if (hot) { ln(P(0.97, 0.03, 6), P(0.97, 0.97, 6), hot, 0.5); ln(P(0.955, 0.03, -1), P(0.955, 0.97, -1), hot, 0.5); }
    // the leather rim and gilt corner caps
    ln(P(1, -0.025), P(1, 1.025), B.lit, 1); ln(P(0, -0.025), P(1, -0.025), B.lit, 0.75); ln(P(0, 1.025), P(1, 1.025), B.lit, 0.75);
    for (const b of [-0.025, 1.025]) { const ib = b < 0.5 ? 0.06 : 0.94; L.poly([P(1, b), P(0.9, b), P(1, ib)], mgI(B.gilt, A(0.75))); ln(P(0.9, b), P(1, ib), [240, 210, 140], 0.75); }
  }
  // the spine: a thick gilt line with raised bands across it
  const s0 = R(mgScr(T.x, T.y - D * 1.05)), s1 = R(mgScr(T.x, T.y + D * 1.05));
  for (let d = -1; d <= 1; d++) L.line(s0[0] + d, s0[1], s1[0] + d, s1[1], mgI(d ? B.cover : B.gilt, A(d ? 1 : 0.75)));
  for (let k = 0; k < 6; k++) { const q = R(mgScr(T.x, T.y - D + (k + 0.5) / 6 * 2 * D)); L.row(q[0] - 3, q[1], 7, mgI(B.gilt, A(0.75))); L.row(q[0] - 3, q[1] + 1, 7, mgI(B.ink, A(0.5))); }
}
