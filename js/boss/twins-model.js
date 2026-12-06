'use strict';
// Hale and Hollow, the twin executioners (docs/plan/14, part A): their skeletons and how they're drawn.
// A concept, in tools/ only: nothing in the game loads this yet.
//
// Hale, the headsman: a block. Short thick legs, a long barrel body, the head low between his shoulders, a blunt
//   leather hood with one eye-hole stitched shut, bare ash-grey upper arms, leather-wrapped forearms, a long
//   rust-stained apron, and a headsman's axe as tall as he is, carried on his shoulder.
// Hollow, the hangman: a nail. Long shins, a short body, a long neck carried forward, arms to his knees, a slumped
//   sack hood tied at the neck, a long near-black coat lined with rust and cinched too narrow with rope, rope
//   wound on both forearms and worn across his chest, a coil on his shoulder, and an iron hook that never hangs still.
// One pair of eyes between them: Hale has the left, Hollow the right. Bone white is the one glow; rust the one warmth.
//
// What paint() reads from opts.m:
//   lit     0 to 1: his eye lit (about to act) or dull
//   hood    'A' or 'B' (the two shapes offered for each)
//   axe     the axe's size (1 as planned; 1.08 since 2026-12-06, when the user asked for it a bit bigger)
//   head    the head's size on top of that (1.2: the head grew more than the haft, so his reach grew only a little)
//   sharp   0 to 1: the axe edge glowing (Sharp)

// chosen by the user (2026-12-05): hood A for both, the axe as planned. B hoods are kept only for comparison
const TW_LOOK = { haleHood: 'A', hollowHood: 'A', axe: 1.08, head: 1.2 };
// v turned by the rotation that takes the unit direction a to the unit direction b (the shortest turn)
function twTurnBy(v, a, b) {
  const k = { x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x }, s = Math.hypot(k.x, k.y, k.u), c = clamp(a.x * b.x + a.y * b.y + a.u * b.u, -1, 1);
  if (s < 1e-6) return v;
  const n = { x: k.x / s, y: k.y / s, u: k.u / s }, d = n.x * v.x + n.y * v.y + n.u * v.u, x = { x: n.y * v.u - n.u * v.y, y: n.u * v.x - n.x * v.u, u: n.x * v.y - n.y * v.x };
  return { x: v.x * c + x.x * s + n.x * d * (1 - c), y: v.y * c + x.y * s + n.y * d * (1 - c), u: v.u * c + x.u * s + n.u * d * (1 - c) };
}
const twHeadK = () => TW_LOOK.axe * (TW_LOOK.head || 1);
const twDim = (hex, top = 0.76) => chDim(hex, top);
const TW_LIGHT = { eye: '#e2dccf', glow: '#bdb5a6', hot: '#f0eadf' };

// ---------------------------------------------------------------- Hale's skeleton
// legs 30 (thigh 15, shin 15), feet 22 apart; body 30, hunched 12 degrees; arms 34 (upper 15, fore 19);
// a short neck carried a little forward, so the head sits low between the shoulders
const HALE_SPEC = {
  hip: 34, spine: 30, neckF: 1.6, neckU: 2.2, headF: 1.8, headU: 6.8, shW: 13.6, shU: -1.2, hipW: 5.6, stance: 11,
  thigh: 15, shin: 15, upper: 15, fore: 19, lieH: 9, bob: 1.2, sway: 0.05, rate: 11, level: 0.8, knee: 1, ankle: 3, upright: 0.989,
  elbow: [-0.75, 0.12, -0.9], lean: 0.21,
  gait: { stride: 34, ext: 0.15, duty: 0.64, lift: 2.4, prompt: 1, trig: 2.4, min: 8 },
};
// ---------------------------------------------------------------- Hollow's skeleton
// legs 44 (thigh 21, shin 23), feet close; body 24, upright; neck 5 carried 20 degrees forward; arms 40 (upper 18,
// fore 22), fingertips at the knee
const HOLLOW_SPEC = {
  hip: 48, spine: 24, neckF: 1.8, neckU: 4.8, headF: 2.2, headU: 6.2, shW: 9.4, shU: -0.6, hipW: 3.4, stance: 4.2,
  thigh: 21, shin: 23, upper: 18, fore: 22, lieH: 6, bob: 0.35, sway: 0.015, rate: 13, level: 0.55, knee: 1, ankle: 3, upright: 0.9965,
  elbow: [-0.7, 0.08, -0.95], lean: 0.04,
  gait: { stride: 50, ext: 0.14, duty: 0.6, lift: 2.2, prompt: 1, trig: 2.4, min: 8 },
};

// A body that stands up, with knees that bend forward like a man's, its own hang of cloth, and (Hollow) a hook
// on a short end of rope, swinging from his hand
class TwRig extends Brute {
  setup() {
    super.setup();
    this.who = this.sp.who;
    if (this.who === 'hale') {
      // the apron: stiff leather from the belt to his shins, hung over the front of him only
      this.apron = new ChHang({ len: TW_APRON_A.map(a => 25 - Math.abs(a) * 3.2), gap: 3.6, spread: 0.6, rows: 8, g: 900, air: 3.2, body: 1, seed: 0.7, wind: 0.25, most: 600, wide: 0.95, slack: 0.92, lean: 0.4, stiff: 0.6 });
    } else {
      this.coat = new ChHang({ len: TW_COAT_A.map(a => 39 - Math.abs(Math.cos(a)) * 1.5 - (Math.abs(a) > 2.4 ? 3 : 0)), gap: 3.2, spread: 1.1, rows: 10, g: 800, air: 2.8, body: 1, seed: 1.9, wind: 0.5, most: 700, wide: 0.95, slack: 0.9, lean: 0.55, stiff: 0.35 });
      this.hook = null;
    }
  }
  reset(x, y, a) { super.reset(x, y, a); if (this.apron) this.apron.n = null; if (this.coat) this.coat.n = null; this.hook = null; this.hookHold = null; this.hookD = null; this.hookO = null; this.ropeLen = TW_HOOK_ROPE; this.axeOff = null; this.axeFrom = null; if (this.axe) { this.axe.was = null; this.axe.last = null; } }
  // Hale's axe, worked out in the world: which way the haft runs (w, from the chest's wy and wp: the same channels
  // whichever hand holds it, since it is one object), where its butt is (from the hand that holds it and how far
  // up the haft that hand is: gk), and which way the edge faces (ey, ep in the chest's frame, kept square to the
  // haft). Only one hand holds it at a time. When it changes hands the new hand has already reached the haft, and
  // whatever small gap is left is carried as an offset that shrinks to nothing, so the axe never jumps (GUIDE 6)
  axeSolve(J, dt) {
    const A = this.axe || (this.axe = { hold: 'R', gk: 0.1, gkL: 0.1, ey: Math.PI, ep: 1.4 }), L = 84 * TW_LOOK.axe * AU;
    const aim = (y, p) => vdir([J.cF, Math.cos(p) * Math.cos(y)], [J.cS, Math.cos(p) * Math.sin(y)], [J.cU, Math.sin(p)]);
    // (level, 0 to 1: the haft keeps the way the chest points it round, but takes its tilt from the ground, lv radians
    // up from flat, so a flat sweep stays flat whichever way it points and however far he leans)
    let w = J.w;
    // (its pitch is measured from the way the pose points it round, wy, over the top and down behind, so an axe brought
    // over his head turns through upright in one piece instead of flipping end for end as it passes straight up)
    if (A.lvl > 0.001) {
      const k = clamp(A.lvl, 0, 1), rf = vdir([J.cF, Math.cos(A.wy || 0)], [J.cS, Math.sin(A.wy || 0)], [J.cU, 0]), rl = Math.hypot(rf.x, rf.y) || 1, ref = { x: rf.x / rl, y: rf.y / rl };
      let hx = w.x, hy = w.y; const hz = Math.hypot(hx, hy);
      if (hz < 1e-3) { hx = ref.x; hy = ref.y; } else { hx /= hz; hy /= hz; }
      const sg = hx * ref.x + hy * ref.y >= 0 ? 1 : -1, th = sg > 0 ? Math.asin(clamp(w.u, -1, 1)) : Math.PI - Math.asin(clamp(w.u, -1, 1)), th2 = lerp(th, A.lv || 0, k);
      w = J.w = { x: hx * sg * Math.cos(th2), y: hy * sg * Math.cos(th2), u: Math.sin(th2) };
    }
    const hand = (A.hold === 'L' ? J.aL : J.aR)[2], gk = A.hold === 'L' ? A.gkL : A.gk;
    const butt = { x: hand.x - w.x * gk * L, y: hand.y - w.y * gk * L, u: hand.u - w.u * gk * L };
    if (A.was && A.was !== A.hold && A.last) { this.axeOff = { x: A.last.x - butt.x, y: A.last.y - butt.y, u: A.last.u - butt.u }; }
    A.was = A.hold;
    const o = this.axeOff;
    if (o) { const k = Math.exp(-12 * dt); o.x *= k; o.y *= k; o.u *= k; butt.x += o.x; butt.y += o.y; butt.u += o.u; if (Math.hypot(o.x, o.y, o.u) < 0.01) this.axeOff = null; }
    // the edge the pose asks for, squared to the haft, and how clearly it asks (sP: near 0 when that way runs along the
    // haft and so says nothing about which way the edge turns). The edge itself is worked out after: axeEdge
    let e = aim(A.ey, A.ep); const d = e.x * w.x + e.y * w.y + e.u * w.u;
    e = { x: e.x - w.x * d, y: e.y - w.y * d, u: e.u - w.u * d }; const el = Math.hypot(e.x, e.y, e.u);
    A.eP = el > 1e-4 ? { x: e.x / el, y: e.y / el, u: e.u / el } : null; A.sP = el;
    J.axe = { b: butt, w, e: A.eP || { x: 0, y: 0, u: 1 }, L };
    A.last = { ...butt };
  }
  // Which way the edge faces. The axe never turns in his grip by itself: each step the edge starts where it was last
  // step, only squared to where the haft points now (so it rides along with every swing), and is then turned round the
  // haft toward where it should face, no faster than wrists can roll it (so it can never flip): toward its swing
  // (A.plan, worked out ahead from the whole move, so the edge already faces the blow while he winds up and the back of
  // the head leads only on the way up), or else toward what the pose asks, as hard as the pose asks it
  axeEdge(J, dt) {
    const A = this.axe, X = J.axe, w = X.w;
    const cr = (a, b) => ({ x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x });
    const sq = v => { if (!v) return null; const d = v.x * w.x + v.y * w.y + v.u * w.u, q = { x: v.x - w.x * d, y: v.y - w.y * d, u: v.u - w.u * d }, l = Math.hypot(q.x, q.y, q.u); return l > 0.05 ? { x: q.x / l, y: q.y / l, u: q.u / l } : null; };
    // (last step's edge, turned by exactly the turn that took last step's haft to this one's)
    let e0 = A.e;
    if (e0 && A.wPrev) e0 = twTurnBy(e0, A.wPrev, w);
    A.wPrev = { x: w.x, y: w.y, u: w.u };
    let e = sq(e0) || A.eP || sq({ x: 0, y: 0, u: 1 }) || sq({ x: 1, y: 0, u: 0 }), to = null, rate = 0;
    const pl = A.plan && A.plan.m > 0.2 ? sq(cr(A.plan.o, w)) : null;
    if (pl) { to = pl; rate = 9 * Math.min(1, A.plan.m); }
    else if (A.eP) { to = A.eP; rate = 6 * clamp((A.sP - 0.2) / 0.5, 0, 1); }
    // (with the head stuck in the stones, the stone holds it: it cannot roll until it comes out. Scraping along them it
    // still can. Not while he first settles)
    { const kh = twHeadK(), a = X.L / AU - 10 * kh, p = this.axeAt(a, 0), q = this.axeAt(a, 24 * kh), h = A.headAt, v = h && dt > 0 ? Math.hypot(p.x - h.x, p.y - h.y) / dt : 0;
      A.headAt = { x: p.x, y: p.y };
      if (!this.settle && Math.min(p.u, q.u) < 3 && v < 90) rate = 0; }
    if (to && rate > 0) {
      const ang = Math.acos(clamp(e.x * to.x + e.y * to.y + e.u * to.u, -1, 1));
      if (ang > 1e-4) {
        const c = cr(e, to), sg = c.x * w.x + c.y * w.y + c.u * w.u >= 0 ? 1 : -1, st = Math.min(ang, rate * dt) * sg, we = cr(w, e), cs = Math.cos(st), sn = Math.sin(st);
        e = { x: e.x * cs + we.x * sn, y: e.y * cs + we.y * sn, u: e.u * cs + we.u * sn };
      }
    }
    X.e = e; A.e = e;
  }
  // a point on the axe, in the world: a along the haft from the butt (art pixels), o out toward the edge
  axeAt(a, o = 0) { const X = this.J && this.J.axe; if (!X) return null; return { x: X.b.x + (X.w.x * a + X.e.x * o) * AU, y: X.b.y + (X.w.y * a + X.e.y * o) * AU, u: X.b.u + (X.w.u * a + X.e.u * o) * AU }; }
  // Hollow's hook caught in a hand ('L'), or let go (null). Caught, it starts exactly where it was and eases into the fist
  holdHook(h) {
    if (h && this.hook) { const J = this.J, ha = J.aL[2], p = this.hook[this.hook.length - 1]; this.hookOff = { x: p.x - ha.x, y: p.y - ha.y, u: p.u - (ha.u - 1.2 * AU) }; }
    if (!h && this.hook) for (const p of this.hook) { p.px = p.x; p.py = p.y; p.pu = p.u; }
    this.hookHold = h;
  }
  // a flick of the wrist: the hook is thrown round (a push on its rope, in world units a second)
  flick(v) { if (this.hook) for (let i = 1; i < this.hook.length; i++) { const p = this.hook[i], k = i / (this.hook.length - 1); p.px -= v.x * k * STEP; p.py -= v.y * k * STEP; p.pu -= v.u * k * STEP; } }
  solve(dt) {
    if (this.shU0 === undefined) this.shU0 = this.sp.shU;
    this.sp.shU = this.shU0 + (this.c.shrug || 0);
    super.solve(dt);
    const J = this.J, s = this.sp;
    // knees forward like a man's, a little out
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, , an] = J['l' + i], pole = vdir([J.bF, 1], [J.bS, sd * (this.who === 'hale' ? 0.22 : 0.06)], [J.bU, 0.12]);
      const l = ik2(hp, an, s.thigh * AU, s.shin * AU, pole);
      J['l' + i] = [hp, l.mid, l.end];
    }
    const keep = (p, a, b, r) => { const dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, l2 = dx * dx + dy * dy + du * du || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.u - a.u) * du) / l2, 0, 1), cx = a.x + dx * t, cy = a.y + dy * t, ex = p.x - cx, ey = p.y - cy, e = Math.hypot(ex, ey); if (e < r && Math.abs(p.u - (a.u + du * t)) < r * 2) { const m = e > 0.01 ? r / e : 0; if (m) { p.x = cx + ex * m; p.y = cy + ey * m; } } };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.9, y: -(this.vy || 0) * 0.9, u: v * 0.2 };
    if (this.who === 'hale') {
      // from the front of his belt, kept off his belly and in front of his legs
      const at = a => { const o = vdir([J.mF, Math.cos(a) * 11.6], [J.mS, Math.sin(a) * 10.4], [J.mU, 3.2]); return { x: J.O.x + o.x * AU, y: J.O.y + o.y * AU, u: J.O.u + o.u * AU }; };
      const hit = p => {
        keep(p, J.O, J.chest, 11.4 * AU);
        for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; keep(p, hp, kn, 6.4 * AU); keep(p, kn, an, 5 * AU); }
        p.u = Math.max(1.5 * AU, p.u);
      };
      this.apron.push = push; this.apron.step(dt, TW_APRON_A.map(at), hit, this.time); J.apron = this.apron.out();
      this.axeSolve(J, dt);
      if (this.noAxe) J.axe = null;
      // taken back into his hands from somewhere else (thrown back to him, wrenched from the stones): the axe eases from
      // where it was to where his grip holds it, over about a fifth of a second, instead of jumping
      else if (this.axeFrom && J.axe) {
        // (the edge starts exactly as the axe lay, and turns from there only as fast as axeEdge lets it)
        const f = this.axeFrom, k = f.k, X = J.axe, mixv = (a, b) => ({ x: lerp(b.x, a.x, k), y: lerp(b.y, a.y, k), u: lerp(b.u, a.u, k) }), nrm = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
        if (!f.took) { f.took = true; this.axe.e = f.e; this.axe.wPrev = f.w; }
        J.axe = { ...X, b: mixv(f.b, X.b), w: nrm(mixv(f.w, X.w)) };
        f.k *= Math.exp(-14 * dt); if (f.k < 0.02) this.axeFrom = null;
      }
      if (J.axe) this.axeEdge(J, dt);
    } else {
      // the coat's skirt, hung round his narrow waist and kept out of his long legs
      const at = a => { const o = vdir([J.mF, -Math.cos(a) * 5.4], [J.mS, Math.sin(a) * (s.hipW + 3.6)], [J.mU, 5.4]); return { x: J.O.x + o.x * AU, y: J.O.y + o.y * AU, u: J.O.u + o.u * AU }; };
      const hit = p => {
        keep(p, J.O, J.chest, 5.6 * AU);
        for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; keep(p, hp, kn, 3.8 * AU); keep(p, kn, an, 3 * AU); }
        p.u = Math.max(0.8 * AU, p.u);
      };
      this.coat.push = push; this.coat.step(dt, TW_COAT_A.map(at), hit, this.time); J.coat = this.coat.out();
      // the hook, on a short end of rope from his right hand: it swings when he moves and settles slowly
      const ha = J.aR[2], hl = J.aL[2], N = 6, held = this.hookHold === 'L';
      // (caught, the rope pays out to reach his other hand, with some slack; let go, it is drawn back in)
      const want = held ? Math.hypot(hl.x - ha.x, hl.y - ha.y, hl.u - ha.u) / AU + 5 : TW_HOOK_ROPE;
      this.ropeLen = chase(this.ropeLen || TW_HOOK_ROPE, Math.max(want, this.ropeLen && held ? this.ropeLen : 0), 10, dt);
      if (!held) this.ropeLen = chase(this.ropeLen, TW_HOOK_ROPE, 3, dt);
      const seg = this.ropeLen / (N - 1) * AU;
      if (!this.hook) this.hook = Array.from({ length: N }, (_, i) => ({ x: ha.x, y: ha.y, u: ha.u - seg * i, px: ha.x, py: ha.y, pu: ha.u - seg * i }));
      const H = this.hook, damp = Math.exp(-1.1 * dt);
      Object.assign(H[0], { x: ha.x, y: ha.y, u: ha.u });
      for (let i = 1; i < N; i++) {
        const p = H[i], vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp, vu = (p.u - p.pu) * damp;
        p.px = p.x; p.py = p.y; p.pu = p.u;
        // a faint, never-still drift: the hook "never hangs still"
        const w = Math.sin(this.time * 1.7 + i * 0.4) * 9 + Math.sin(this.time * 0.63 + 1) * 6;
        p.x += vx + w * dt * dt * (i / N); p.y += vy + Math.cos(this.time * 1.3 + i) * 5 * dt * dt * (i / N); p.u += vu - 620 * dt * dt;
      }
      for (let it = 0; it < 6; it++) for (let i = 1; i < N; i++) {
        const a = H[i - 1], p = H[i], dx = p.x - a.x, dy = p.y - a.y, du = p.u - a.u, d = Math.hypot(dx, dy, du) || 1e-6, m = (d - seg) / d;
        if (held && i === N - 1 && i > 1) { a.x += dx * m; a.y += dy * m; a.u += du * m; continue; }
        const ka = i === 1 ? 0 : 0.5, kb = 1 - ka;
        a.x += dx * m * ka; a.y += dy * m * ka; a.u += du * m * ka; p.x -= dx * m * kb; p.y -= dy * m * kb; p.u -= du * m * kb;
        p.u = Math.max(p.u, 6 * AU);
      }
      if (held) {
        // the hook's eye in his left fist (with whatever is left of the gap it was caught across)
        const o = this.hookOff || { x: 0, y: 0, u: 0 }, k = Math.exp(-16 * dt); o.x *= k; o.y *= k; o.u *= k;
        const p = H[N - 1]; p.x = p.px = hl.x + o.x; p.y = p.py = hl.y + o.y; p.u = p.pu = hl.u - 1.2 * AU + o.u;
      }
      // which way the hook hangs: down its rope, or (held) down out of the fist, a little forward; always eased, so
      // catching and letting go never flip it
      const e = H[N - 1], f = H[N - 2], dl = Math.hypot(e.x - f.x, e.y - f.y, e.u - f.u) || 1;
      const to = held ? vdir([J.bF, 0.35], [J.bS, -0.2], [J.bU, -1]) : { x: (e.x - f.x) / dl, y: (e.y - f.y) / dl, u: (e.u - f.u) / dl };
      const hd = this.hookD || to, kk = 1 - Math.exp(-22 * dt);
      this.hookD = { x: hd.x + (to.x - hd.x) * kk, y: hd.y + (to.y - hd.y) * kk, u: hd.u + (to.u - hd.u) * kk };
      // which way its curl opens: kept from last step, squared to the way it hangs now, and turned slowly (at most
      // 4 a second) toward up (as a hook on a rope opens) or, the straighter down it hangs, toward his front, so it
      // never snaps round when it passes straight down
      {
        const d = this.hookD, dl2 = Math.hypot(d.x, d.y, d.u) || 1, D = { x: d.x / dl2, y: d.y / dl2, u: d.u / dl2 };
        const sq = v => { const k = v.x * D.x + v.y * D.y + v.u * D.u, q = { x: v.x - D.x * k, y: v.y - D.y * k, u: v.u - D.u * k }, l = Math.hypot(q.x, q.y, q.u); return l > 0.05 ? { x: q.x / l, y: q.y / l, u: q.u / l, l } : null; };
        const up = sq({ x: 0, y: 0, u: 1 }), fw = sq(J.bF), k = up ? clamp((up.l - 0.3) / 0.5, 0, 1) : 0;
        const ref = sq({ x: (up ? up.x : 0) * k + (fw ? fw.x : 0) * (1 - k), y: (up ? up.y : 0) * k + (fw ? fw.y : 0) * (1 - k), u: (up ? up.u : 0) * k + (fw ? fw.u : 0) * (1 - k) });
        let o = (this.hookO && sq(this.hookO)) || ref || { x: 1, y: 0, u: 0 };
        if (ref) {
          const ang = Math.acos(clamp(o.x * ref.x + o.y * ref.y + o.u * ref.u, -1, 1)), st = Math.min(ang, 4 * dt);
          if (ang > 1e-4) { const c = { x: o.y * ref.u - o.u * ref.y, y: o.u * ref.x - o.x * ref.u, u: o.x * ref.y - o.y * ref.x }, sg = c.x * D.x + c.y * D.y + c.u * D.u >= 0 ? st : -st, we = { x: D.y * o.u - D.u * o.y, y: D.u * o.x - D.x * o.u, u: D.x * o.y - D.y * o.x }; o = { x: o.x * Math.cos(sg) + we.x * Math.sin(sg), y: o.y * Math.cos(sg) + we.y * Math.sin(sg), u: o.u * Math.cos(sg) + we.u * Math.sin(sg) }; }
        }
        this.hookO = { x: o.x, y: o.y, u: o.u };
      }
      J.hook = H.map(p => ({ x: p.x, y: p.y, u: p.u })); J.hookD = this.hookD; J.hookO = this.hookO;
      // (thrown, the hook and its rope belong to the scene's long rope)
      if (this.noHook) J.hook = null;
    }
  }
}
const TW_APRON_N = 9, TW_APRON_A = Array.from({ length: TW_APRON_N }, (_, j) => lerp(-1.25, 1.25, j / (TW_APRON_N - 1)));
const TW_COAT_N = 13, TW_COAT_A = Array.from({ length: TW_COAT_N }, (_, j) => lerp(-2.62, 2.62, j / (TW_COAT_N - 1)));
const TW_HOOK_ROPE = 9;                                  // the end of rope from his hand to the hook (art pixels)

// a rope, 2 pixels thick: a smooth line of masses in tarred brown, with the twist laid on after (twRopeTwist)
function twRope(M, P, r = 1, mat = 'rope', twist = null) {
  for (let i = 0; i < P.length - 1; i++) M.mass(P[i], P[i + 1], r, r, mat, 0.7);
  if (twist) twist.push(P);
}
// the twist: a darker pixel every 2 along the rope, a lighter one beside it, so it reads as laid strands
function twRopeTwist(M, K, ropes, mat = 'rope') {
  const R = K.R[mat];
  for (const P of ropes) {
    let acc = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y, b.u - a.u);
      for (let t = 0; t < l; t += 1) {
        const p = M.mix(a, b, t / l);
        if (Math.floor(acc + t) % 2 === 0) M.dot({ ...p, u: p.u + 0.6 }, R[1], 1.4);
      }
      acc += l;
    }
  }
}
// points round a ring (centre p, axes a and b, radius r), n of them
const twRing = (M, p, a, b, ra, rb, n, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, j) => { const t = lerp(a0, a1, j / n); return M.add(M.add(p, a, Math.cos(t) * ra), b, Math.sin(t) * rb); });

// The headsman's axe: an 84-pixel haft with iron straps, a plain bearded head 26 out and 30 along, black iron with
// light only on the edge. grip: the hand; w: down the haft from the butt to the head; e: which way the edge faces;
// gk: where the hand holds it, from the butt (0) to the head (1); k: size
function twAxe(M, grip, w, e, gk, k, edges) {
  const L = 84 * k, at = (a, o = 0, z = 0, side = null) => { let p = M.add(M.add(grip, w, (a - gk * L)), e, o); if (z && side) p = M.add(p, side, z); return p; };
  const side = M.norm(M.cross(w, e)), kh = k * (TW_LOOK.head || 1);
  // the haft: dark wood, a little thicker toward the head, with iron straps up its last quarter and a butt cap
  M.mass(at(0), at(L * 0.72), 1.15 * k, 1.35 * k, 'wood', 0.8);
  M.mass(at(L * 0.72), at(L - 2 * k), 1.35 * k, 1.45 * k, 'axe', 1);
  for (const t of [0.3, 0.52]) M.mass(at(L * t), at(L * t + 1.4 * k), 1.6 * k, 1.6 * k, 'iron', 1.1);
  M.mass(at(-0.6 * k), at(1.6 * k), 1.65 * k, 1.5 * k, 'iron', 1.1);
  // a straight strap down each face from the head, riveted
  for (const z of [-1, 1]) M.mass(at(L * 0.66, 0, z * 1.1 * k, side), at(L - 4 * kh, 0, z * 1.1 * k, side), 0.55 * k, 0.55 * k, 'iron', 1.2);
  // the head: the eye round the haft, a short poll behind, then the blade, its beard hooked back toward the hand
  // (outline: [along, out], along measured back from the top of the head, so the whole head grows with k)
  const top = L + 4 * kh, hp = (a, o) => at(top + a * kh, o * kh);
  const B = [[0, 1], [0, 7], [2.5, 15], [3.5, 26], [-6, 26.8], [-16, 25.6], [-24, 22.6], [-29, 18.6], [-23, 12], [-15, 7.2], [-9, 4.2], [-9, 1]];
  for (const z of [-0.55, 0.55]) M.poly(B.map(([a, o]) => M.add(hp(a, o), side, z * kh)), 'axe', { b: 0.02 });
  M.mass(hp(-9.5, 0), hp(0.4, 0), 2.4 * kh, 2.3 * kh, 'axe', 1);
  M.mass(hp(-7, -1.5), hp(-1, -3.6), 1.6 * kh, 1.6 * kh, 'axe', 1);
  // the edge: a bright line just in from the curve, laid on after flush
  const E = [[3.5, 26], [-6, 26.8], [-16, 25.6], [-24, 22.6], [-29, 18.6]].map(([a, o]) => hp(a, o - 0.8));
  edges.push(E);
  return { head: hp(-12, 14), end: at(L) };
}

// ---------------------------------------------------------------- Hale's kit
const HALE = KITS.hale = {
  name: 'Hale', box: [190, 190, 70], tilt: 0.5, burn: 1.2, flash: 0.22,
  rig: (x, y, a) => new TwRig({ ...HALE.spec }, x, y, a),
  spec: { ...HALE_SPEC, who: 'hale', pose: { ...BRUTE_POSE, shrug: 0 } },
  pal: {
    hood: [['#0b0807', '#130e0d', '#1c1513', '#271d1a', '#352823', '#4a3830', '#665042'], 'veil', 1],
    skin: [['#140d14', '#211820', '#30282d', '#423b3c', '#57514e', '#6f6a64', '#8a857d'], 'body', 1],
    wrap: [['#0b0807', '#151010', '#211915', '#2e231d', '#3f3027', '#544034'], 'veil', 4],
    apron: [['#0c0807', '#151010', '#201714', '#2c201b', '#3b2b24', '#4f3a30', '#68503f'], 'veil', 2],
    rust: [['#1c0a07', '#32130c', '#4c1d11', '#682a18', '#843920'], 'veil', 2],
    pants: [['#09080a', '#121013', '#1b171b', '#251f24', '#322a30'], 'veil', 4],
    boot: [['#060508', '#0e0c10', '#18151b', '#241f28', '#352e3a', '#54485a'], 'iron', 0],
    leather: [['#100b09', '#1d1510', '#2c2018', '#3d2d22', '#523d2e', '#6c513d'], 'body', 1],
    iron: [['#08070a', '#121016', '#1e1a22', '#2c2732', '#3e3846', '#5a5264', '#857d90'], 'iron', 6],
    stone: [['#1a181a', '#2a2729', '#3b3739', '#4f4a4b', '#666060', '#7e7876'], 'iron', 2],
    wood: [['#0c0806', '#170f09', '#22170e', '#2f2014', '#3f2c1c', '#543c26'], 'body', 1],
    axe: [['#060608', '#0c0c10', '#141419', '#1d1d24', '#28282f', '#37373f', '#4c4c56'], 'iron', 6],
    edge: [['#5e5a54', '#8a857c', '#b2ac9f', '#cfc8ba'], 'bone', 0],
    void: [['#020103', '#040206', '#07040a'], 'body', 9],
  },
  light: TW_LIGHT,

  paint(M, J, K, f) {
    const q = f.m, S = HALE.spec, b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u), H = (fw, s, u) => h.at(head, fw, s, u), Mi = (fw, s, u) => mid.at(O, fw, s, u);
    const edges = [], stitches = [], seams = [], stains = [];
    const hood = q.hood || TW_LOOK.haleHood;

    // ---- legs: short and thick, dark trousers, heavy boots with a buckle strap
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L);
      M.mass(hp, kn, 6.4, 5.2, 'pants', 0.3);
      M.mass(kn, M.mix(kn, an, 0.4), 4.8, 4.4, 'pants', 0.3);
      M.mass(M.mix(kn, an, 0.25), an, 4.9, 4.4, 'boot', 1);
      M.mass(M.add(M.mix(kn, an, 0.25), b.U, 1), M.add(M.mix(kn, an, 0.25), b.U, -0.4), 5.4, 5.4, 'boot', 1.1);
      M.mass(M.add(M.mix(kn, an, 0.55), b.U, 0.4), M.add(M.mix(kn, an, 0.55), b.U, -0.4), 5.1, 5.1, 'leather', 0.6);
      const tF = way(b.F, 1, b.S, sd * 0.16), fl = { x: an.x, y: an.y, u: an.u - 2.8 }, heel = M.add(fl, tF, -2.6), toe = M.add(fl, tF, 7.6);
      M.mass(M.add(heel, up, 2), M.add(toe, up, 1.6), 3.4, 2.4, 'boot', 1.2);
      M.mass(M.add(heel, up, 0.6), M.add(M.add(heel, tF, 2), up, 0.6), 2, 2, 'boot', 0.6);
    }

    // ---- the body: a long barrel, belly forward, shoulders high and round with no neck between
    M.mass(Mi(0.4, 0, -1), Mi(0.8, 0, 8), 9.6, 10.6, 'pants', 0.3);
    M.mass(Mi(1.4, 0, 7), C(1, 0, -8), 11.6, 11.4, 'skin', 0.5);
    M.mass(C(0.4, 0, -7), C(-0.6, 0, 0.6), 11.4, 10.6, 'skin', 0.5);
    for (const sd of [-1, 1]) M.mass(C(-0.6, sd * 5, 1), C(-1, sd * 11.6, 0.4), 6.2, 6.6, 'skin', 0.5);
    // a low hump of muscle over his shoulders, up into the back of the hood
    M.mass(C(-2.6, -5.4, 2.4), C(-2.6, 5.4, 2.4), 6.2, 6.2, 'skin', 0.5);

    // ---- the apron: a stiff leather bib over his chest and belly, its skirt hanging to his shins, rust-stained
    M.mass(C(4.6, 0, -0.6), Mi(7.6, 0, 5), 7.2, 8.6, 'apron', 0.35);
    for (const sd of [-1, 1]) M.mass(C(2.8, sd * 6.4, 1.4), C(-1.6, sd * 7.6, 3.4), 1.3, 1.3, 'leather', 0.6);
    const G = chFine(grid(J.apron, TW_APRON_N), 10, 14);
    const stain = (u, v) => hash2(Math.floor(u * 9), Math.floor(v * 7), 31) > 0.72 || (v > 0.55 && hash2(Math.floor(u * 6), 1, 32) > 0.55 && hash2(Math.floor(u * 13), Math.floor(v * 11), 33) > 0.35);
    const ragged = (u, v) => v > 0.93 + Math.sin(u * 29) * 0.03 + (hash2(Math.floor(u * 15), 41) > 0.7 ? -0.06 : 0);
    chSheet(G, { front: (u, v) => (ragged(u, v) ? 0 : stain(u, v) ? K.m.rust : K.m.apron), back: (u, v) => (ragged(u, v) ? 0 : K.m.apron), least: 0.3, gloss: 0.08, knee: 0.5, con: 1.3,
      shade: (u, v) => Math.sin(u * 17 + v * 2) * 0.06 + Math.sin(u * 7) * 0.04 - 0.02 });

    // ---- the belt: wide, an iron ring at the back (the rope goes there in the second act) and a whetstone at his hip
    const belt = [];
    for (let j = 0; j <= 20; j++) { const a = j / 20 * TAU; belt.push(Mi(Math.cos(a) * 10.6 + 0.6, Math.sin(a) * 10.4, 5.6)); }
    for (let j = 0; j < 20; j++) M.mass(belt[j], belt[j + 1], 2.3, 2.3, 'leather', 0.6);
    const ring = Mi(-11.8, 0, 5), rA = way(mid.S, 1), rB = way(mid.U, 1);
    const ringP = twRing(M, ring, rA, rB, 2.6, 2.6, 12);
    for (let j = 0; j < 12; j++) M.mass(ringP[j], ringP[j + 1], 0.75, 0.75, 'iron', 1.3);
    const stoneAt = Mi(1, -11.6, 3);
    M.mass(M.add(stoneAt, mid.U, 0), M.add(stoneAt, mid.U, -7), 1.6, 1.4, 'stone', 0.8);
    M.mass(M.add(stoneAt, mid.U, 1.4), M.add(stoneAt, mid.U, -0.2), 0.7, 0.7, 'leather', 0.5);

    // ---- arms: bare, ash-grey upper arms; forearms thicker, bound in leather strip; big hands
    const fists = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), wrist = M.add(ha, fore, -2.6);
      M.ball(M.add(sh, c.U, 0.6), 6.4, 'skin', 0.55);
      M.mass(sh, el, 5.2, 4.2, 'skin', 0.55);
      M.mass(M.mix(sh, el, 0.35), M.mix(sh, el, 0.7), 5.4, 4.6, 'skin', 0.55);
      M.mass(el, M.mix(el, wrist, 0.45), 4.6, 5.2, 'wrap', 0.4);
      M.mass(M.mix(el, wrist, 0.45), wrist, 5.2, 4.2, 'wrap', 0.4);
      for (let t = 0.12; t < 0.95; t += 0.17) seams.push([M.mix(el, wrist, t), fore, t]);
      M.mass(M.add(ha, fore, -1.6), M.add(ha, fore, 1.2), 3.5, 3.4, 'skin', 0.5);
      fists.push([k, ha, fore]);
    }

    // ---- the axe, in whichever hand holds it (worked out in the rig: TwRig.axeSolve)
    if (J.axe) twAxe(M, M.L(J.axe.b), M.norm(M.D(J.axe.w)), M.norm(M.D(J.axe.e)), 0, q.axe || TW_LOOK.axe, edges);

    // ---- the hood: dark leather, blunt (never pointed), with a seam down the middle and a cape over his shoulders.
    //   A: square at the crown, its corners pushed out; B: a round dome, sewn from four panels
    const HU = 1.45;
    const Hh = (fw, s, u) => H(fw * HU, s * HU, u * HU);
    M.mass(C(-0.4, 0, 2), Hh(-0.4, 0, -2.6), 6.4 * HU, 5.2 * HU, 'hood', 0.4);
    if (hood === 'A') {
      M.mass(Hh(-0.4, 0, -1.2), Hh(0.2, 0, 2.4), 5.2 * HU, 5 * HU, 'hood', 0.45);
      // a flat, square crown: a low block with flat faces, its edges softened by rolled leather
      const ctr = Hh(-0.3, 0, 2.6), hF = M.norm(h.F), hS = M.norm(h.S), hUv = M.norm(h.U);
      M.box(ctr, M.add(none, hF, 4.2 * HU), M.add(none, hS, 4 * HU), M.add(none, hUv, 1.5 * HU), 'hood', 0.02);
      for (const so of [-1, 1]) M.mass(Hh(-4.4, so * 4.2, 3.4), Hh(4, so * 4.2, 3.4), 1.3 * HU, 1.3 * HU, 'hood', 0.4);
      for (const fo of [-1, 1]) M.mass(Hh(fo * 4.4 - 0.3, -4.2, 3.4), Hh(fo * 4.4 - 0.3, 4.2, 3.4), 1.3 * HU, 1.3 * HU, 'hood', 0.4);
      stitches.push([Hh(3.9, 0, 4.6), Hh(5.2, 0, -1), Hh(4.6, 0, -4.4)]);
      stitches.push([Hh(-5.4, 0, 4.4), Hh(-5.8, 0, -1), Hh(-5, 0, -4)]);
    } else {
      M.mass(Hh(-0.4, 0, -1.4), Hh(0, 0, 2.6), 5.4 * HU, 5.4 * HU, 'hood', 0.45);
      M.ball(Hh(-0.2, 0, 3.4), 4.4 * HU, 'hood', 0.5);
      stitches.push([Hh(3.4, 0, 6.4), Hh(5.3, 0, 1.2), Hh(4.8, 0, -4.4)]);
      stitches.push([Hh(-3.4, 0, 6.4), Hh(-5.8, 0, 0), Hh(-5, 0, -4)]);
      stitches.push([Hh(0, 3.6, 6.2), Hh(0, 5.4, 1), Hh(0.4, 5, -4)]);
      stitches.push([Hh(0, -3.6, 6.2), Hh(0, -5.4, 1), Hh(0.4, -5, -4)]);
    }
    // a heavy brow across the front, and the cape over his shoulders, ragged at its hem
    M.mass(Hh(3.6, -3.2, 0.9), Hh(3.6, 3.2, 0.9), 1.7 * HU, 1.7 * HU, 'hood', 0.5);
    const cape = [];
    for (let j = 0; j <= 16; j++) { const a = j / 16 * TAU; cape.push(C(Math.cos(a) * 7.2 - 0.6, Math.sin(a) * 10.4, 3.4 - Math.abs(Math.sin(a)) * 1.6)); }
    for (let j = 0; j < 16; j++) M.mass(cape[j], cape[j + 1], 2.6, 2.6, 'hood', 0.35);
    M.mass(C(-0.6, 0, 4.2), C(-0.6, 0, 7.4), 7, 5.6, 'hood', 0.35);
    // the eye-holes: his left a lit slit under the brow, his right stitched shut
    const eyeL = Hh(5.1, -2.1, -0.6), eyeR = Hh(5.1, 2.1, -0.6);
    M.mass(M.add(eyeL, h.S, -1), M.add(eyeL, h.S, 1), 0.9, 0.8, 'void', 0);

    M.flush();

    // ==== on top: the hood's seams, the stitched eye, the forearm wraps, the axe's edge and his eye
    for (const L of stitches) for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], K.R.hood[0], 1.4, true);
    for (let i = -1; i <= 1; i++) { M.dot(M.add(eyeR, h.S, i * 0.9), K.R.leather[4], 1.2); M.dot(M.add(M.add(eyeR, h.S, i * 0.9), h.U, i % 2 ? 0.6 : -0.6), K.R.hood[0], 1.2); }
    for (const [p, fore, t] of seams) { const s2 = M.norm(M.cross(fore, up)); M.line(M.add(M.add(p, s2, 4.4), up, 0.6), M.add(M.add(p, s2, -4.4), up, -0.6), K.R.wrap[0], 1.6, true); }
    for (const E of edges) for (let i = 0; i < E.length - 1; i++) M.line(E[i], E[i + 1], (q.sharp || 0) > 0.5 ? K.R.edge[3] : K.R.edge[1], 1.2, true);
    if ((q.sharp || 0) > 0.5) for (const E of edges) M.glow(E[2], 12, 0.35, TW_LIGHT.glow);
    M.dot(M.add(belt[10], none, 0), K.R.iron[5], 1.4);
    if ((q.lit || 0) > 0.5) M.eye(eyeL, way(h.F, 1, h.S, -0.3), 2, 3.2, 0.55);
    else M.dot(eyeL, K.R.edge[0], 1.6);
  },
};

// ---------------------------------------------------------------- Hollow's kit
const HOLLOW = KITS.hollow = {
  name: 'Hollow', box: [190, 190, 70], tilt: 0.5, burn: 1, flash: 0.22,
  rig: (x, y, a) => new TwRig({ ...HOLLOW.spec }, x, y, a),
  spec: { ...HOLLOW_SPEC, who: 'hollow', pose: { ...BRUTE_POSE, shrug: 0 } },
  pal: {
    sack: [['#130d09', '#1e160f', '#2b2016', '#3a2b1e', '#4b3828', '#604934', '#7a5f44'], 'veil', 4],
    coat: [['#08070a', '#0e0c10', '#151217', '#1d1920', '#27222b', '#353039', '#4a434f'], 'veil', 4],
    lining: [['#1a0806', '#2e0f0a', '#47180f', '#622414', '#7c321c'], 'veil', 4],
    rope: [['#110c07', '#20170d', '#312314', '#45331d', '#5c4528', '#775b36'], 'body', 1],
    cord: [['#280d07', '#46190d', '#662815', '#86391e', '#a04c29'], 'body', 0],
    pants: [['#09080a', '#110f12', '#19161a', '#221e23', '#2d272e'], 'veil', 4],
    rag: [['#0c0a09', '#171310', '#231d18', '#302720', '#3f342a'], 'veil', 4],
    iron: [['#08070a', '#121016', '#1e1a22', '#2c2732', '#3e3846', '#5a5264', '#857d90'], 'iron', 6],
    hook: [['#060608', '#0d0c10', '#16151b', '#201e26', '#2c2a34', '#3e3b48', '#5a5666'], 'iron', 6],
    dust: [['#2c261e', '#3e362c', '#544a3c'], 'body', 0],
    void: [['#020103', '#040206', '#07040a'], 'body', 9],
  },
  light: TW_LIGHT,

  paint(M, J, K, f) {
    const q = f.m, S = HOLLOW.spec, b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u), H = (fw, s, u) => h.at(head, fw, s, u), Mi = (fw, s, u) => mid.at(O, fw, s, u);
    const ropes = [], cords = [];
    const hood = q.hood || TW_LOOK.hollowHood;

    // ---- legs: long and thin, dark trousers, feet bound in rags and rope
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L);
      M.mass(hp, kn, 3.2, 2.5, 'pants', 0.3);
      M.mass(kn, an, 2.5, 2.1, 'pants', 0.3);
      M.mass(M.mix(kn, an, 0.62), an, 2.5, 2.4, 'rag', 0.4);
      for (const t of [0.7, 0.84]) ropes.push(twRing(M, M.mix(kn, an, t), b.F, b.S, 2.6, 2.6, 8));
      const tF = way(b.F, 1, b.S, sd * 0.08), fl = { x: an.x, y: an.y, u: an.u - 2.6 }, heel = M.add(fl, tF, -1.8), toe = M.add(fl, tF, 6.4);
      M.mass(M.add(heel, up, 1.5), M.add(toe, up, 1), 2.1, 1.3, 'rag', 0.8);
    }

    // ---- the body: short, narrow, a long neck carried forward; the coat over it, cinched too narrow at the waist
    M.mass(Mi(0, 0, 0), Mi(0, 0, 7), 4.6, 3.6, 'pants', 0.3);
    M.mass(Mi(0, 0, 6), C(0.2, 0, -5), 3.8, 6.2, 'coat', 0.35);
    M.mass(C(-0.4, -4, -1), C(-0.4, 4, -1), 4.6, 4.6, 'coat', 0.35);
    // the coat's skirt, long to his ankles, split up the back, lined with rust
    const G = chFine(grid(J.coat, TW_COAT_N), 12, 20);
    const split = (u, v) => (Math.abs(u - 0.5) < 0.028 && v > 0.32) || v > 0.95 + Math.sin(u * 31) * 0.03 + (hash2(Math.floor(u * 20), 51) > 0.75 ? -0.05 : 0);
    chSheet(G, { front: (u, v) => (split(u, v) ? 0 : K.m.coat), back: (u, v) => (split(u, v) ? 0 : K.m.lining), least: 0.26, gloss: 0.05, knee: 0.5, con: 1.25,
      shade: (u, v) => Math.sin(u * 21 + v * 2) * 0.07 * v + Math.sin(u * 8 - v) * 0.05 - 0.03 });
    // the rope cinch round his waist, three turns
    for (let k = 0; k < 3; k++) ropes.push(twRing(M, Mi(0.2, 0, 7.4 + k * 1.6), mid.F, mid.S, 4.6, 4.8, 14));
    M.mass(Mi(4.6, 1.6, 8), Mi(5.6, 2.6, 2), 0.9, 0.9, 'rope', 0.7);
    // a wide, high collar, so the narrow body still has weight at the shoulders
    for (let j = 0; j < 14; j++) { const a = j / 14 * TAU, z = (j + 1) / 14 * TAU, r = s => C(Math.cos(s) * 3.6 - 0.6, Math.sin(s) * 6, 3.8 - Math.max(0, Math.cos(s)) * 1.6); M.mass(r(a), r(z), 2.2, 2.2, 'coat', 0.35); }
    for (let j = 0; j < 8; j++) { const a = lerp(1.9, TAU - 1.9, j / 7), p = C(Math.cos(a) * 3.8 - 0.6, Math.sin(a) * 6.2, 6.4); M.mass(M.add(p, c.U, -2.6), p, 1.6, 1.3, 'coat', 0.35); }
    // the rope across his chest: from his left shoulder to his right hip, three strands, and round his back
    for (let k = 0; k < 3; k++) {
      const o = (k - 1) * 1.6, P = [];
      for (let j = 0; j <= 14; j++) { const t = j / 14, a = lerp(-0.2, TAU - 0.2, t); P.push(M.mix(C(Math.cos(a) * 4.8 + 0.4, -6 + Math.sin(a) * 0.6 + o, 2 + o * 0.4), Mi(Math.cos(a) * 5.2 + 0.4, 5.4 + o, 9), 0.5 + Math.sin(a) * 0.5)); }
      ropes.push(P);
    }
    // the coil on his left shoulder: four loops, hanging down his side
    const coilAt = C(-0.2, -9.6, 1.4);
    for (let k = 0; k < 4; k++) ropes.push(twRing(M, M.add(M.add(coilAt, c.U, -6.4), c.S, -k * 0.7), c.U, c.F, 7.4 - k * 0.2, 4.4 - k * 0.3, 14));

    // ---- arms: coat sleeves, the forearms and hands wound with rope; long, hanging to his knees
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), wrist = M.add(ha, fore, -1.6), a2 = M.norm(M.cross(fore, up)), b2 = M.norm(M.cross(fore, a2));
      M.ball(M.add(sh, c.U, 0.6), 4.6, 'coat', 0.4);
      M.mass(sh, el, 2.8, 2.4, 'coat', 0.4);
      M.mass(el, wrist, 2.3, 1.8, 'coat', 0.4);
      for (let t = 0.1; t < 1.01; t += 0.16) ropes.push(twRing(M, M.mix(el, M.add(ha, fore, 1), t), a2, b2, 2.2 - t * 0.4, 2.2 - t * 0.4, 8));
      M.mass(M.add(ha, fore, -1), M.add(ha, fore, 1.6), 1.7, 1.5, 'rope', 0.6);
    }
    // the hook: on its short end of rope from his right hand, a black iron hook 9 across and 11 tall
    if (J.hook) {
      const P = J.hook.map(M.L), end = P[P.length - 1], d = M.norm(J.hookD ? M.D(J.hookD) : M.sub(end, P[P.length - 2]));
      ropes.push(P);
      // (which way the curl opens is kept by the rig, J.hookO, so it turns smoothly; else it opens upward)
      let out = J.hookO ? M.D(J.hookO) : null;
      if (out) { const k = M.dot ? M.dot(out, d) : out.x * d.x + out.y * d.y + out.u * d.u; out = M.norm({ x: out.x - d.x * k, y: out.y - d.y * k, u: out.u - d.u * k }); }
      else { const side = M.norm(M.cross(d, Math.abs(d.u) > 0.95 ? { x: 1, y: 0, u: 0 } : up)); out = M.norm(M.cross(side, d)); }
      const at = (a, o) => M.add(M.add(end, d, a), out, o);
      M.ball(at(0, 0), 1.1, 'iron', 1.2);
      M.mass(at(0.6, 0), at(7, 0), 1.25, 1.1, 'hook', 1.1);
      // the bend and the point, curling back up
      const bend = [[7, 0], [9.4, 1.4], [10.4, 3.6], [9.6, 6], [7.2, 7.6], [4.6, 7.8], [3, 7]];
      for (let i = 0; i < bend.length - 1; i++) M.mass(at(...bend[i]), at(...bend[i + 1]), 1.2 - i * 0.07, 1.15 - (i + 1) * 0.07, 'hook', 1.2);
      M.horn(at(3, 7), way(d, -1, out, -0.3), way(d, -1), 2.6, 0.75, 'hook', 2, 1.3);
    }

    // ---- the head: a sack, tied at the neck with cord, slumped and shapeless.
    //   A: its crown sagging over to one side; B: a long empty corner hanging down his back
    M.mass(C(0.6, 0, 3.4), H(-0.6, 0, -4.4), 2.2, 2.6, 'sack', 0.3);
    // the tie, and the sack flaring out below it over the collar
    for (let k = 0; k < 2; k++) cords.push(twRing(M, H(-0.6, 0, -3.8 - k * 0.9), h.F, h.S, 2.8, 2.9, 12));
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, p = H(Math.cos(a) * 3.4 - 0.6, Math.sin(a) * 3.6, -5.4); M.mass(M.add(p, h.U, 1), p, 1.5, 1.8, 'sack', 0.3); }
    M.mass(H(-0.6, 0, -2.4), H(-0.2, 0, 1.6), 5, 5.6, 'sack', 0.4);
    M.mass(H(0.6, -1.4, 0.4), H(1.4, 1.2, -0.6), 4.4, 4, 'sack', 0.4);
    if (hood === 'A') {
      M.mass(H(-0.4, 0, 2), H(-0.6, 2.6, 4.4), 4.6, 3.4, 'sack', 0.45);
      M.mass(H(-0.4, 2.6, 4.4), H(-0.2, 5.4, 3.4), 3.2, 2.4, 'sack', 0.45);
    } else {
      M.mass(H(-0.4, 0, 2), H(-2.4, 0, 3.6), 4.6, 3.6, 'sack', 0.45);
      M.mass(H(-2.6, 0, 3.6), H(-5.4, 0.6, 1), 3.4, 2.4, 'sack', 0.45);
      M.mass(H(-5.4, 0.6, 1), H(-6.4, 0.8, -3), 2.4, 1.6, 'sack', 0.45);
    }
    const eye = H(4.8, 1.8, 0.4);
    M.mass(M.add(eye, h.S, -0.6), M.add(eye, h.S, 0.6), 1.1, 1, 'void', 0);

    M.flush();

    // ==== on top: the rope's twist, the cord, the sack's stitching, and his eye
    twRopeTwist(M, K, ropes);
    for (const P of cords) for (let i = 0; i < P.length - 1; i++) { M.dot(P[i], K.R.cord[i % 2 ? 2 : 3], 1.4); }
    M.line(H(-0.6, 0, -2.6), H(-1.2, 0, 4), K.R.sack[0], 1.2, true);
    for (const k of [0.25, 0.6]) M.dot(H(4.4, -1.8, k * 2 - 1.5), K.R.sack[1], 1.2);
    if ((q.lit || 0) > 0.5) M.eye(eye, way(h.F, 1, h.S, 0.3), 2, 3.2, 0.55);
    else M.dot(eye, K.R.dust[1], 1.6);
  },
};
for (const kit of [HALE, HOLLOW]) for (const n in kit.pal) kit.pal[n][0] = kit.pal[n][0].map(v => twDim(v, n === 'edge' ? 0.9 : n === 'iron' || n === 'axe' || n === 'hook' ? 0.84 : 0.78));
