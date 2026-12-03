'use strict';
// The serpent's skeleton and how it moves. Its pose is a handful of channels (where the head is, how
// tightly it is coiled, where the tail tip is reaching, the jaw, the hood, the sword...). From them
// one curve is built each frame: the neck as a smooth curve from the head down to where it meets the
// ground, then the rest of the body on the floor, coiled round or trailing behind, and the tail bent
// toward its target. Every vertebra chases its place on that curve, the head fastest and the tail
// slowest, so the body follows through. When it travels, the body follows the head's own track
// instead, which is how snakes move. Everything is in art pixels, forward / right / up of the root.

const SP_POSE = {
  hx: 38, hs: -4, hu: 54, hp: -0.25, hy: 0,      // the head: where it is, how it tips, which way it looks
  bx: 26, by: 0, coil: 1, rc: 27, a0: 0,           // where the neck meets the ground, and the coil
  amp: 0, wl: 84, sway: 1, nb: 0, lift: 0,         // slither, idle sway, the S in the neck
  jaw: 0.05, hood: 0.2, lit: 0,
  tx: -30, ts: 40, tu: 8, tw: 0,                   // where the tail tip reaches, and how much
  rot: 0, k: 12,                                   // the whole body turned round; how fast it follows
  wb: 1, wm: 0, wt: 0, ww: 0,                      // the sword: in its body, its jaws, its tail, or set by the move
  sy: 0, sp: 0, ali: 0, coat: 0, tsy: 0, tsp: 0,   // sy/sp: the blade in the jaws; tsy/tsp: in the tail
};
// with the sword in its jaws, at rest
const SP_ARMED = { wb: 0, wm: 1, hood: 0.45, hu: 60, hx: 40, hp: -0.12, sp: 0.18, sy: 0.15, jaw: 0.12 };
const SP_IMPALE = 16, SP_SC = 1.28;   // how much bigger than the poses it is drawn
const SP_TURNS = new Set(['tsy', 'phi']);   // channels that are angles, blended the short way round
const SP_SLASH = ['#a8d030', '#050704', '#141c0e', '#f4ffc8'];
const SP_DUST = 'rgba(70,74,52,0.55)';

// Fast starts still build speed over the first few frames (a body never goes from still to full
// speed in one frame, or it reads as a jump).
function spSlerp(a, b, e) {
  const d = clamp(a.x * b.x + a.y * b.y + a.u * b.u, -1, 1), th = Math.acos(d);
  if (th < 1e-3) return b;
  if (th > 3.12) { const m = { x: a.x * (1 - e) + b.x * e + 0.02, y: a.y * (1 - e) + b.y * e, u: a.u * (1 - e) + b.u * e + 0.05 }, l = Math.hypot(m.x, m.y, m.u); return { x: m.x / l, y: m.y / l, u: m.u / l }; }
  const k0 = Math.sin((1 - e) * th) / Math.sin(th), k1 = Math.sin(e * th) / Math.sin(th);
  return { x: a.x * k0 + b.x * k1, y: a.y * k0 + b.y * k1, u: a.u * k0 + b.u * k1 };
}
const spRamp = (f, w = 6) => q => lerp(q * q * (3 - 2 * q), f(q), Math.min(1, q * w));
const spEase = { io: smooth, lin: spRamp(q => q, 8), in: q => q * q, out: spRamp(q => 1 - (1 - q) * (1 - q)), snap: spRamp(q => 1 - Math.pow(1 - q, 3.2)), hard: q => q * q * q, carry: q => 1 - (1 - q) * (1 - q) };   // carry: already moving, keeps its speed

class SpBody {
  // o.scale: how big it is drawn (its shadow is smaller); o.first: the act it starts in
  constructor(x, y, o = {}) {
    Object.assign(this, { x, y, z: 0, r: 34, isBoss: true, team: 'foe', state: 'intro', home: { x, y }, ang: 0, dir: 0, t: 0, clock: 0, scale: o.scale });
    this.rig = { ang: 0, spr: undefined, feet: null };
    this.drops = []; this.pools = []; this.holes = []; this.trails = [];
    if (!o.quiet) SpBody.now = this;
    this.play(o.first || 'rest', o.dir || 0, { grip: o.grip });
  }
  get sc() { return this.scale || SP_SC; }

  // A new act. With o.keep (the fight), it starts from wherever every part of it is now: the body eases
  // from there into the act's own pose, and its channels blend in over o.blend seconds, so nothing ever
  // jumps from one act to the next. o.at: where its root is to be (otherwise where it is). o.gather:
  // the body comes into its new shape from the head down, over that many seconds (after a slither).
  play(id, dir = this.dir, o = {}) {
    const A = SP_ACTS[id], keep = !!(o.keep && this.J && this.loc);
    const was = keep ? { pts: [this.J.head, ...this.J.pts].map(p => ({ ...p })), yaw: this.ang + this.hyaw, pitch: this.hpitch, ch: { ...this.ch } } : null;
    if (keep) this.home = o.at ? { x: o.at.x, y: o.at.y } : { x: this.x, y: this.y };
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, clock: keep ? this.clock : 0, fired: {}, warns: {}, freeze: 0, base: { x: this.home.x, y: this.home.y }, off: 0, side: 0 });
    this.dyn = []; this.t2 = null; this.swW = null; this.wDur = 0; this.swFall = null; this.dropAt = undefined; this.goK = 1; this.tun = null; this.fur = null; this.tpAt = null; this.hgAt = null; this.trail = A.trail ? this.trail : null;
    if (!keep) { this.drops = []; this.pools = []; this.holes = []; this.trails = []; this.holder = null; this.settle = null; this.swOut = null; this.torn = !!A.torn; }
    else this.torn = this.torn || !!A.torn;
    this.loc = null; this.blend = null; this.gather = null; this.pathOff = null; this.lastRot = undefined;
    this.x = this.home.x; this.y = this.home.y;
    // (an act that doesn't say which holds the sword keeps it where it is: o.grip 't' for the tail)
    this.grip = A.grip || o.grip || (A.armed ? 'm' : null);
    let prev = { ...SP_POSE, ...(A.armed || o.grip ? (this.grip === 't' ? { ...SP_ARMED, ...SP_TAILED } : SP_ARMED) : {}), ...(o.coat ? { coat: 1 } : {}) };
    this.fulls = A.keys.map(k => (prev = { ...prev, ...k.p }));
    if (A.start) A.start(this);
    if (keep && A.trail) this.startTrail(was.pts);
    if (keep) { this.blend = { ch: was.ch, dur: o.blend === undefined ? 0.3 : o.blend }; if (o.gather) this.gather = { t: 0, dur: o.gather }; }
    this.update(0);
    if (keep) {
      if (A.path) {
        // (a slither puts every part on its track each frame, so what's left over from before shrinks away)
        const goal = [this.J.head, ...this.J.pts];
        this.pathOff = { p: was.pts.map((w, i) => ({ x: w.x - goal[i].x, y: w.y - goal[i].y, u: w.u - goal[i].u })), yaw: angDiff(this.ang + this.hyaw, was.yaw), pitch: was.pitch - this.hpitch, t: 0 };
      } else {
        this.loc = was.pts.map(w => spLocal(this, w));
        this.hyaw = angDiff(this.ang, was.yaw); this.hpitch = was.pitch;
      }
      this.update(0);
    } else { this.loc = null; this.update(0); }
    this.rig.spr = undefined;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  // Turns it round where it lies (between moves): the body stays where it is in the world and catches up.
  turnBy(da) {
    if (!da || this.act.path) return;
    this.dir += da; this.ang += da;
    if (this.loc) { const c = Math.cos(-da), s = Math.sin(-da); for (const L of this.loc) { const f = L.f * c - L.s * s; L.s = L.f * s + L.s * c; L.f = f; } }
    this.hyaw -= da;
  }

  // ---- a slither anywhere: the head steers for navTo, and the body follows its own track
  // The track is laid down as the head goes. It starts as the body itself, so the first step follows on
  // from wherever it was lying. s is in unscaled art pixels along the track.
  startTrail(pts) {
    const S0 = 2000, n = pts.length;
    this.trail = pts.map((w, i) => ({ s: S0 - (i ? 9 + (i - 1) * SP_SEG : 0) * this.sc, x: w.x, y: w.y })).reverse();
    this.sHead = S0;
    const h = pts[0], nk = pts[3];
    this.navA = Math.atan2(h.y - nk.y, h.x - nk.x); this.navPh = 0; this.navGone = 0; this.navV = 0; this.extLast = { x: h.x, y: h.y };
    if (!this.navTo) this.navTo = { x: h.x + Math.cos(this.navA) * 300, y: h.y + Math.sin(this.navA) * 300 };
    void n;
  }
  trailAt(s) {
    const T = this.trail; if (!T || !T.length) return { x: this.x, y: this.y };
    if (s <= T[0].s) { const a = T[0], b = T[1] || T[0], l = Math.max(1e-6, b.s - a.s), k = (s - a.s) / l; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    let lo = 0, hi = T.length - 1;
    if (s >= T[hi].s) { const a = T[hi - 1] || T[hi], b = T[hi], l = Math.max(1e-6, b.s - a.s), k = (s - a.s) / l; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m].s <= s) lo = m; else hi = m; }
    const a = T[lo], b = T[hi], k = (s - a.s) / Math.max(1e-6, b.s - a.s);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  // The head moves on along an S: its heading swings either side of the way it means to go.
  stepTrail(dt) {
    const A = this.act, T = this.trail; if (!T || dt <= 0) return;
    // (its shadow: the head goes wherever it's put, weaving a little as it goes)
    if (A.ext) {
      const h = this.extHead, last = T[T.length - 1]; if (!h) return;
      this.navA = this.extAng === undefined ? this.navA : this.extAng;
      const d = Math.hypot(h.x - this.extLast.x, h.y - this.extLast.y);
      if (d > 2) {
        const a = Math.atan2(h.y - this.extLast.y, h.x - this.extLast.x); this.navPh += TAU * d / (A.wl * this.sc * AU);
        const w = Math.sin(this.navPh) * A.swing * this.sc * AU, p = { x: h.x - Math.sin(a) * w, y: h.y + Math.cos(a) * w };
        T.push({ s: last.s + Math.hypot(p.x - last.x, p.y - last.y) / AU, x: p.x, y: p.y }); this.extLast = { x: h.x, y: h.y };
      }
      this.sHead = T[T.length - 1].s;
      const keep = this.sHead - (9 + SP_N * SP_SEG) * this.sc - 300; let cut = 0; while (cut < T.length - 2 && T[cut + 1].s < keep) cut++; if (cut) T.splice(0, cut);
      return;
    }
    const want = this.navTo ? Math.atan2(this.navTo.y - T[T.length - 1].y, this.navTo.x - T[T.length - 1].x) : this.navA;
    this.navV = chase(this.navV, A.speed * (this.navSlow || 1), 5, dt);
    this.navA += clamp(angDiff(this.navA, want), -A.turn * dt, A.turn * dt);
    const ds = this.navV * dt, amp = smooth(clamp(this.navGone / 70, 0, 1)) * A.swing;
    this.navGone += ds;
    const steps = Math.max(1, Math.ceil(ds / 3));
    for (let k = 0; k < steps; k++) {
      const d = ds / steps; this.navPh += TAU * d / A.wl;
      const h = this.navA + amp * Math.cos(this.navPh), last = T[T.length - 1], q = { x: last.x + Math.cos(h) * d * this.sc * AU, y: last.y + Math.sin(h) * d * this.sc * AU };
      // the head never goes over the wall: it slides along it, and turns to follow it
      if (this.real && !A.free && pitClamp(q, 50)) { const a = Math.atan2(q.y - last.y, q.x - last.x); if (Math.hypot(q.x - last.x, q.y - last.y) > 0.01) this.navA += clamp(angDiff(this.navA, a), -A.turn * dt, A.turn * dt); }
      T.push({ s: last.s + d * this.sc, x: q.x, y: q.y });
    }
    this.sHead = T[T.length - 1].s;
    // (only what the body still lies on is kept)
    const keep = this.sHead - (9 + SP_N * SP_SEG) * this.sc - 300;
    let cut = 0; while (cut < T.length - 2 && T[cut + 1].s < keep) cut++;
    if (cut) T.splice(0, cut);
  }
  // a point, in art pixels forward and right of where the move began
  point(f, s, from = this.base, a = this.dir) { const c = Math.cos(a), n = Math.sin(a), Z = AU * this.sc; return { x: from.x + (f * c - s * n) * Z, y: from.y + (f * n + s * c) * Z }; }
  // what it is after: the hunter if he is there, otherwise a spot that wanders in front of it
  target() {
    if (this.hunt) return this.hunt();
    const p = G.player;
    if (p && !p.absent) return { x: p.x, y: p.y };
    const a = this.dir + Math.sin(this.clock * 0.9) * 0.9, d = 300 + Math.sin(this.clock * 1.7) * 60;
    return { x: this.home.x + Math.cos(a) * d, y: this.home.y + Math.sin(a) * d };
  }

  // ---- the pose at time t
  chans(t) {
    const c = this.keyed(t), B = this.blend;
    if (this.over) Object.assign(c, this.over);   // (set from outside: its shadow's moves)
    // the first moments of an act blend in from wherever the last one left off
    if (B && t < B.dur) {
      const e = smooth(t / B.dur);
      for (const n in c) {
        const v = B.ch[n];
        if (typeof c[n] !== 'number' || typeof v !== 'number' || n === 'rot') continue;
        c[n] = SP_TURNS.has(n) ? v + angDiff(v, c[n]) * e : lerp(v, c[n], e);
      }
    }
    return c;
  }
  keyed(t) {
    const K = this.act.keys, F = this.fulls;
    let i = 0; while (i < K.length - 1 && K[i + 1].t <= t) i++;
    if (i >= K.length - 1 || t <= K[0].t) return { ...F[t <= K[0].t ? 0 : K.length - 1] };
    const a = F[i], b = F[i + 1], q = clamp((t - K[i].t) / (K[i + 1].t - K[i].t), 0, 1), e = (spEase[K[i + 1].e || 'io'])(q), c = {};
    for (const n in b) c[n] = typeof b[n] === 'number' ? lerp(a[n] === undefined ? b[n] : a[n], b[n], e) : b[n];
    return c;
  }

  // ---- one curve, from the pose
  shape(ch) {
    const N = SP_N, c = this.clock, sw = ch.sway;
    const H = { f: ch.hx + Math.sin(c * 1.1) * 1.6 * sw, s: ch.hs + Math.sin(c * 0.7 + 1) * 3 * sw, u: ch.hu + Math.sin(c * 1.6) * 1.4 * sw };
    const hy = ch.hy + Math.sin(c * 0.5) * 0.12 * sw, hp = ch.hp + Math.sin(c * 1.3 + 2) * 0.04 * sw;
    const dH = { f: Math.cos(hp) * Math.cos(hy), s: Math.cos(hp) * Math.sin(hy), u: Math.sin(hp) };
    ch = { ...ch, rc: ch.rc * (1 + Math.sin(c * 1.15) * 0.022 * sw), a0: ch.a0 + Math.sin(c * 0.31) * 0.06 * sw, lift: ch.lift + Math.max(0, Math.sin(c * 1.15)) * 1.2 * sw };
    const a0 = ch.a0, Bc = { f: ch.rc * Math.cos(a0), s: ch.rc * Math.sin(a0) }, Bt = { f: ch.bx, s: ch.by };
    const B = { f: lerp(Bt.f, Bc.f, ch.coil), s: lerp(Bt.s, Bc.s, ch.coil), u: 9.5 };
    let hb = { f: lerp(1, Math.sin(a0) + 0.6, ch.coil), s: lerp(0, -Math.cos(a0), ch.coil) }; const hl = Math.hypot(hb.f, hb.s); hb = { f: hb.f / hl, s: hb.s / hl };
    const dist = Math.hypot(H.f - B.f, H.s - B.s, H.u - B.u), up = clamp(H.u / 50, 0, 1.2);
    const P0 = H, P1 = { f: H.f - dH.f * dist * 0.38 - ch.nb * dist * 0.25, s: H.s - dH.s * dist * 0.38, u: H.u - dH.u * dist * 0.38 };
    const P2 = { f: B.f + hb.f * dist * (0.42 - 0.17 * up) + ch.nb * dist * 0.2, s: B.s + hb.s * dist * (0.42 - 0.17 * up), u: B.u + dist * 0.35 * up };
    const bez = q => { const m = 1 - q; return { f: m * m * m * P0.f + 3 * m * m * q * P1.f + 3 * m * q * q * P2.f + q * q * q * B.f, s: m * m * m * P0.s + 3 * m * m * q * P1.s + 3 * m * q * q * P2.s + q * q * q * B.s, u: m * m * m * P0.u + 3 * m * m * q * P1.u + 3 * m * q * q * P2.u + q * q * q * B.u }; };
    const fr = [bez(0)], fd = [0];
    for (let i = 1; i <= 48; i++) { const p = bez(i / 48), l = fr[i - 1]; fr.push(p); fd.push(fd[i - 1] + Math.hypot(p.f - l.f, p.s - l.s, p.u - l.u)); }
    const LF = fd[48];
    const onFront = d => { let i = 1; while (i < 48 && fd[i] < d) i++; const k = (d - fd[i - 1]) / Math.max(1e-6, fd[i] - fd[i - 1]); return { f: lerp(fr[i - 1].f, fr[i].f, k), s: lerp(fr[i - 1].s, fr[i].s, k), u: lerp(fr[i - 1].u, fr[i].u, k) }; };
    // the coil: a spiral in from where the neck leaves it
    const coilAt = q => {
      let th = 0, d = 0; const rho = x => ch.rc * (1 - 0.58 * Math.min(1, x / 150));
      while (d < q) { const st = Math.min(2, q - d); th += st / rho(d); d += st; }
      const r = rho(q); return { f: r * Math.cos(a0 + th), s: r * Math.sin(a0 + th), up: smooth(clamp((th - 4.3) / 1.6, 0, 1)) };
    };
    const pts = [], d0 = 9;
    for (let i = 0; i < N; i++) {
      const d = d0 + i * SP_SEG;
      if (d <= LF) { pts.push(onFront(d)); continue; }
      const q = d - LF, C = ch.coil > 0.01 ? coilAt(q) : { f: 0, s: 0 }, T = { f: Bt.f - q, s: Bt.s };
      pts.push({ f: lerp(T.f, C.f, ch.coil), s: lerp(T.s, C.s, ch.coil), u: SP_R[i] * 0.92 + (C.up || 0) * ch.coil * 13 + ch.lift * Math.max(0, 1 - q / 60) });
    }
    // slithering: a wave fixed to the ground, on whatever lies low
    if (ch.amp > 0.01) for (let i = 0; i < N; i++) { const p = pts[i], low = clamp(1 - (p.u - SP_R[i]) / 24, 0, 1); p.s += ch.amp * low * clamp((i - 1) / 4, 0, 1) * Math.sin(TAU * (p.f + this.wave) / ch.wl); }
    // the tail reaches for its target
    if (ch.tw > 0.01) this.tailTo(pts, ch, { f: ch.tx, s: ch.ts, u: ch.tu });
    return { pts, head: H, yaw: hy, pitch: hp };
  }

  // The last eleven vertebrae bend toward X (local art pixels), as much as ch.tw says.
  tailTo(pts, ch, X) {
    const N = pts.length, TN = 11, i0 = N - TN, A = pts[i0 - 1], A2 = pts[i0 - 2];
    let dA = { f: A.f - A2.f, s: A.s - A2.s, u: A.u - A2.u }; const l = Math.hypot(dA.f, dA.s, dA.u) || 1, D = Math.hypot(X.f - A.f, X.s - A.s, X.u - A.u);
    dA = { f: dA.f / l, s: dA.s / l, u: dA.u / l };
    const C = { f: A.f + dA.f * D * 0.45, s: A.s + dA.s * D * 0.45, u: Math.max(A.u + dA.u * D * 0.45, X.u < 0 ? 22 : X.u * 0.6) };
    for (let k = 0; k < TN; k++) {
      const q = (k + 1) / TN, m = 1 - q, bz = { f: m * m * A.f + 2 * m * q * C.f + q * q * X.f, s: m * m * A.s + 2 * m * q * C.s + q * q * X.s, u: m * m * A.u + 2 * m * q * C.u + q * q * X.u };
      const w = ch.tw * smooth(Math.min(1, q * 1.7)), p = pts[i0 + k];
      p.f = lerp(p.f, bz.f, w); p.s = lerp(p.s, bz.s, w); p.u = lerp(p.u, bz.u, w);
    }
  }

  // the same, along the ground track of a slither (see the act's path)
  track(ch) {
    const A = this.act, sd = A.trail ? this.sHead : this.clock * A.speed, c = Math.cos(this.ang), n = Math.sin(this.ang);
    const loc = w => { const dx = (w.x - this.x) / AU / this.sc, dy = (w.y - this.y) / AU / this.sc; return { f: dx * c + dy * n, s: -dx * n + dy * c }; };
    const pts = [];
    for (let i = 0; i < SP_N; i++) {
      const d = 9 + i * SP_SEG, w = A.path(this, sd - d * this.sc), p = loc(w);
      p.u = SP_R[i] * 0.92 + Math.max(0, ch.hu - 10) * Math.max(0, 1 - d / 46) ** 2;
      pts.push(p);
    }
    const w = A.path(this, sd), w2 = A.path(this, sd - 4), H = loc(w);
    H.u = ch.hu;
    const f1 = A.path(this, sd, true), f2 = A.path(this, sd - 4, true), wav = Math.atan2(w.y - w2.y, w.x - w2.x), flat = A.trail ? this.navA : Math.atan2(f1.y - f2.y, f1.x - f2.x);
    const yaw = flat + angDiff(flat, wav) * 0.3 + (A.trail ? 0 : 0.12) + (A.ext ? ch.hy : 0) - this.ang;   // the head stays steady while the body waves, looking a little into the turn
    if (ch.tw > 0.01) { const A = pts[SP_N - 12], B = pts[SP_N - 14], l = Math.hypot(A.f - B.f, A.s - B.s) || 1; this.tailTo(pts, ch, { f: A.f + (A.f - B.f) / l * ch.tx, s: A.s + (A.s - B.s) / l * ch.tx + ch.ts, u: ch.tu }); }
    return { pts, head: H, yaw: angDiff(0, yaw), pitch: ch.hp };
  }

  update(dt) {
    const A = this.act;
    if (this.freeze > 0) { this.freeze -= dt; dt = 0; }
    this.t += dt; this.clock += dt; this.steps = (this.steps || 0) + 1;
    if (this.settle && (this.settle.t += dt) > this.settle.dur) this.settle = null;
    if (A.loop && this.t > A.loop) { this.t -= A.loop; this.fired = {}; this.warns = {}; }
    const ch = (this.ch = this.chans(this.t));
    if (A.live) A.live(this, ch, this.t, dt);
    // things that happen at a set moment
    (A.ev || []).forEach(([at, fn], i) => { if (this.t >= at && !this.fired[i]) { this.fired[i] = true; fn(this); } });
    (A.warn || []).forEach(([a, , fn], i) => { if (this.t >= a && !this.warns[i]) this.warns[i] = fn(this); });
    if (A.tick) A.tick(this, dt, this.t);
    if (A.trail) this.stepTrail(dt);
    if (this.gather) this.gather.t += dt;
    // where the root is
    if (A.path) {
      const sd = A.trail ? this.sHead : this.clock * A.speed, back = A.ext ? 0 : 100, w = A.path(this, sd - back), w2 = A.path(this, sd - back + 4);
      this.x = w.x; this.y = w.y; this.ang = A.ext ? this.navA : Math.atan2(w2.y - w.y, w2.x - w.x);
      this.wave = 0;
    } else {
      const g = A.go ? A.go(this, this.t) : [0, 0], p = this.point(g[0], g[1]);
      this.x = p.x; this.y = p.y; this.ang = this.dir;
      this.wave = (A.wave ? A.wave(this, this.t) : this.clock * 20);
    }
    const S = A.path ? this.track(ch) : A.hoop ? A.hoop(this, ch) : this.shape(ch);   // (hoop: Hoop Roll, serpent-moves.js)
    // turned round as a whole
    const rot = ch.rot, rc = Math.cos(rot), rn = Math.sin(rot);
    const turn = p => ({ f: p.f * rc - p.s * rn, s: p.f * rn + p.s * rc, u: p.u });
    const goal = [turn(S.head), ...S.pts.map(turn)], gy = S.yaw + rot, gp = S.pitch;
    // a blow knocks the head and neck about, and it eases back
    const K = this.kick;
    if (K) {
      for (let i = 0; i < 8; i++) { const w = 1 - i / 8, g = goal[i]; g.f += K.f * w; g.s += K.s * w; g.u += K.u * w; }
      const d = Math.exp(-9 * dt); K.f *= d; K.s *= d; K.u *= d;
      if (Math.abs(K.f) + Math.abs(K.s) + Math.abs(K.u) < 0.05) this.kick = null;
    }
    // Each one chases its place, the head fastest. Chasing is done in straight lines, but first the
    // body is carried round by however much the pose turned this step (the tail a little less), so a
    // spin sweeps round instead of cutting across, and nothing swings round the root.
    if (!this.loc || A.path) {
      this.loc = goal.map(p => ({ ...p })); this.hyaw = gy; this.hpitch = gp; this.lastRot = rot;
      // (what was left over from the act before shrinks away, the head first)
      const O = this.pathOff;
      if (O) {
        // (eased out, not decayed, so it never starts with a jolt: the head over 0.4 s, the tail over 0.8)
        O.t += dt;
        const Z = AU * this.sc, c = Math.cos(this.ang), n = Math.sin(this.ang), N = O.p.length;
        O.p.forEach((o, i) => { const k = 1 - smooth(clamp(O.t / (0.4 + 0.4 * i / N), 0, 1)), L = this.loc[i]; L.f += (o.x * c + o.y * n) / Z * k; L.s += (-o.x * n + o.y * c) / Z * k; L.u += o.u / Z * k; });
        const k = 1 - smooth(clamp(O.t / 0.4, 0, 1)); this.hyaw += O.yaw * k; this.hpitch += O.pitch * k;
        if (O.t > 0.8) this.pathOff = null;
      }
    }
    else if (dt > 0) {
      const n = goal.length, dr = angDiff(this.lastRot === undefined ? rot : this.lastRot, rot), Gt = this.gather; this.lastRot = rot;
      for (let i = 0; i < n; i++) {
        const L = this.loc[i], g = goal[i], q = i / n, a = dr * (1 - 0.45 * q), ca = Math.cos(a), sa = Math.sin(a);
        const f = L.f * ca - L.s * sa, sd = L.f * sa + L.s * ca; L.f = f; L.s = sd;
        // gathering: the head first, then each part behind it in turn
        const gk = Gt ? 0.1 + 0.9 * smooth(clamp((Gt.t - q * Gt.dur * 0.65) / (Gt.dur * 0.35), 0, 1)) : 1;
        const k = 1 - Math.exp(-ch.k * gk * (1 - 0.55 * Math.max(0, i - 1) / n) * dt);
        L.f += (g.f - L.f) * k; L.s += (g.s - L.s) * k; L.u += (g.u - L.u) * k;
      }
      const k = 1 - Math.exp(-ch.k * 1.15 * dt);
      this.hyaw += angDiff(this.hyaw, gy) * k + dr * (1 - k); this.hpitch += (gp - this.hpitch) * k;
    }
    if (this.gather && this.gather.t > this.gather.dur) this.gather = null;
    this.build(ch);
    { const m = this.hat(5, 0, -1.6), h = this.J.head, a = spLocal(this, m), c = spLocal(this, h); this.mouthErr = { f: a.f - c.f, s: a.s - c.s, u: a.u - c.u }; }
    // what can be hit: the head, and the body along its length
    const J = this.J, Z = AU * this.sc;
    this.segs = [{ x: J.head.x, y: J.head.y, u: J.head.u, r: 13 * Z, i: -1 }];
    for (let i = 0; i < SP_N; i += 2) this.segs.push({ x: J.pts[i].x, y: J.pts[i].y, u: J.pts[i].u, r: Math.max(4, SP_R[i] * 1.15) * Z, i });
    this.fx(dt);
  }

  // into the world, for drawing
  build(ch) {
    const c = Math.cos(this.ang), n = Math.sin(this.ang), root = { x: this.x, y: this.y, u: 0 };
    const Z = this.sc * AU, W = L => { const f = L.f, s = L.s; return { x: this.x + (f * c - s * n) * Z, y: this.y + (f * n + s * c) * Z, u: L.u * Z }; };
    const head = W(this.loc[0]), pts = this.loc.slice(1).map(W);
    const yw = this.ang + this.hyaw, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(this.hpitch), sp = Math.sin(this.hpitch);
    const F = { x: cy * cp, y: sy * cp, u: sp }, S = { x: -sy, y: cy, u: 0 }, U = { x: -cy * sp, y: -sy * sp, u: cp };
    const hat = (f, s, u) => ({ x: head.x + (F.x * f + S.x * s + U.x * u) * Z, y: head.y + (F.y * f + S.y * s + U.y * u) * Z, u: head.u + (F.u * f + S.u * s + U.u * u) * Z });
    // the tongue tastes the air now and then
    const tq = (this.clock % (this.act.path ? 1.7 : 3.1)) / 0.36, tongue = tq < 1 ? Math.abs(Math.sin(tq * Math.PI * 2)) * (this.act.path ? 1 : ch.sway) : 0;
    const J = { root, pts, sc: this.sc, R: SP_R.map(r => r * this.sc), head, hF: F, hS: S, hU: U, jaw: ch.jaw, hood: ch.hood, lit: ch.lit, tongue, O: pts[10] };
    this.hat = hat;
    // the sword
    const sw = this.sword(ch, J, F, S, U, hat);
    J.sword = sw;
    if (this.torn) J.wound = { i: SP_IMPALE };
    J.bumps = [this.tun, this.fur].filter(T => T && (T.st === 'go' || T.st === 'rumble')).map(T => ({ p: { x: T.x, y: T.y, u: 0 }, seed: Math.floor(T.x / 9 + T.y / 13), shake: T.st === 'rumble' }));
    J.holes = this.holes.map(h => ({ p: { x: h.x, y: h.y, u: 0 }, r: h.r, k: h.k, seed: h.seed }));
    if (this.t2 && this.t2.h > 0.01) {
      const T = this.t2, top = T.h * T.tall, P = [], RR = [];
      for (let i = 0; i < 9; i++) {
        const q = i / 8, u = top - q * (top + 30), lean = (Math.sin(q * 2.4) * 9 * T.lean + q * q * 8) * this.sc;
        P.push({ x: T.x + Math.cos(T.ang) * lean * AU, y: T.y + Math.sin(T.ang) * lean * AU, u: u * AU }); RR.push((3.4 + q * 5.6) * this.sc);
      }
      J.tail2 = { pts: P, R: RR, sword: !!T.sword };
    }
    this.J = J;
    this.rig.ang = 0;   // drawn exactly as it lies, never snapped to one of the set facings
  }

  sword(ch, J, F, S, U, hat) {
    const tot = ch.wb + ch.wm + ch.wt + ch.ww;
    if (tot < 0.01 || this.noSword) return null;
    const N = SP_N, P = J.pts, nrm = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, u: a.u + b.u * k }), cross = (a, b) => ({ x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x });
    // stuck through its body, the grip on the outside of the coil
    const K = SP_IMPALE, pk = P[K], t = nrm({ x: P[K - 1].x - P[K + 1].x, y: P[K - 1].y - P[K + 1].y, u: P[K - 1].u - P[K + 1].u });
    const side = nrm(cross({ x: 0, y: 0, u: 1 }, t)), back = nrm(cross(t, side));
    const inw = nrm({ x: this.x - pk.x, y: this.y - pk.y, u: 0 }), dB = nrm(add(add(add({ x: 0, y: 0, u: -1 }, inw, -0.28), t, 0.16), side, 0.1));
    this.impale = { d: dB, n: t, g: add(pk, dB, -(SP_R[K] * this.sc + 27) * AU) };
    // One holder at a time: whichever of body, jaws, tail or move holds it most.
    const holder = [['b', ch.wb], ['m', ch.wm], ['t', ch.wt], ['w', this.swW ? ch.ww : 0]].reduce((x, y) => (y[1] > x[1] ? y : x))[0];
    let T;
    if (holder === 'b') T = { g: this.impale.g, d: dB, n: t };
    else if (holder === 'm') {
      const cs = Math.cos(ch.sy), ss = Math.sin(ch.sy), cpp = Math.cos(ch.sp), spp = Math.sin(ch.sp);
      const h = { x: S.x * cs + F.x * ss, y: S.y * cs + F.y * ss, u: S.u * cs + F.u * ss };
      // the blade's face tips toward the front of the head, so it reads as a blade and not a line
      const pp = { x: F.x * cs - S.x * ss, y: F.y * cs - S.y * ss, u: F.u * cs - S.u * ss }, cb = Math.cos(0.95), sb = Math.sin(0.95);
      let d = nrm({ x: h.x * cpp + U.x * spp, y: h.y * cpp + U.y * spp, u: h.u * cpp + U.u * spp }), n = nrm({ x: (-h.x * spp + U.x * cpp) * cb + pp.x * sb, y: (-h.y * spp + U.y * cpp) * cb + pp.y * sb, u: (-h.u * spp + U.u * cpp) * cb + pp.u * sb });
      if (ch.ali > 0) { const a = Math.min(1, ch.ali); d = nrm(add({ x: d.x * (1 - a), y: d.y * (1 - a), u: d.u * (1 - a) }, dB, a)); n = nrm(add({ x: n.x * (1 - a), y: n.y * (1 - a), u: n.u * (1 - a) }, t, a)); }
      // the grip sits in the jaws, held by its middle
      T = { g: hat(5, 0, -1.6), d, n };
    } else if (holder === 't') {
      const tip = P[N - 1], a = (this.act.path ? Math.atan2(P[N - 14].y - P[N - 12].y, P[N - 14].x - P[N - 12].x) + Math.PI : this.ang + ch.rot) + ch.tsy, d = nrm({ x: Math.cos(ch.tsp) * Math.cos(a), y: Math.cos(ch.tsp) * Math.sin(a), u: Math.sin(ch.tsp) });
      let n = cross(d, { x: 0, y: 0, u: 1 }); if (Math.hypot(n.x, n.y) < 0.2) n = { x: -Math.sin(a), y: Math.cos(a), u: 0 };
      // the tail tip is wound round the lower end of the grip, by the pommel
      T = { g: add(tip, d, 6 * AU), d, n: nrm(n) };
    } else T = { g: this.swW.g, d: this.swW.d, n: this.swW.n };
    // When the holder changes, the sword starts exactly where it was and eases into its new grip,
    // so it is always one object moving, never a jump from one place to another.
    // (the turn is kept as a fixed offset in heading and pitch from the new grip, shrinking to nothing, so
    // it can never flip to the other side, even when the old and new directions are nearly opposite)
    const yp = v => [Math.atan2(v.y, v.x), Math.asin(clamp(v.u, -1, 1))];
    if (this.holder && holder !== this.holder && this.swOut) { const [qy, qp] = yp(this.swOut.d), [ty, tp] = yp(T.d); this.settle = { g: { x: this.swOut.g.x - T.g.x, y: this.swOut.g.y - T.g.y, u: this.swOut.g.u - T.g.u }, dy: angDiff(ty, qy), dp: qp - tp, n: this.swOut.n, t: 0, dur: holder === 'w' ? (this.wDur || 0.25) : 0.55 }; }
    this.holder = holder;
    let out = T;
    if (this.settle) {
      const Q = this.settle, e = smooth(clamp(Q.t / Q.dur, 0, 1)), nb = (T.n.x * Q.n.x + T.n.y * Q.n.y + T.n.u * Q.n.u) < 0 ? { x: -T.n.x, y: -T.n.y, u: -T.n.u } : T.n;
      const [ty, tp] = yp(T.d), oy = ty + Q.dy * (1 - e), op = tp + Q.dp * (1 - e);
      out = { g: add(T.g, Q.g, 1 - e), d: { x: Math.cos(op) * Math.cos(oy), y: Math.cos(op) * Math.sin(oy), u: Math.sin(op) }, n: nrm(add({ x: Q.n.x * (1 - e), y: Q.n.y * (1 - e), u: Q.n.u * (1 - e) }, nb, e + 0.001)) };
    }
    this.swOut = out;
    return { g: out.g, d: out.d, n: out.n, coat: ch.coat, wt: holder === 't' ? 1 : 0, wm: holder === 'm' ? 1 : 0, settle: this.settle ? this.settle.t / this.settle.dur : 1 };
  }

  // Where the jaws would have to be for the head to bite a world point: the head's own position,
  // corrected by where its mouth was last frame.
  biteAt(w) {
    const L = spLocal(this, w), e = this.mouthErr || { f: 4, s: 0, u: -1 };
    return { f: L.f - e.f, s: L.s - e.s, u: L.u - e.u };
  }

  // The sword let go, from the jaws or the tail: it falls from exactly where it was, turning about its
  // middle as it goes until it points down, the point bites into the mud and sinks, and the whole sword
  // shivers and leans a little before it stands. tau: seconds since it was let go. Gives where it is now.
  dropStep(tau) {
    const L = (10 + SP_BLADE) * AU, Lc = L * 0.3, Gr = 1500, sink = SP_BLADE * 0.36 * AU;
    const nrm = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.u * b.u;
    // turning one direction toward another along the shortest way (k past 1, or below 0, goes on past it)
    const slerp = (a, b, k) => {
      const c = clamp(dot(a, b), -1, 1), w = Math.acos(c);
      if (w < 1e-3) return nrm({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.u + (b.u - a.u) * k });
      const s = Math.sin(w), p = Math.sin((1 - k) * w) / s, q = Math.sin(k * w) / s;
      return nrm({ x: a.x * p + b.x * q, y: a.y * p + b.y * q, u: a.u * p + b.u * q });
    };
    let D = this.swFall;
    if (!D) {
      const s = this.swOut; if (!s) return null;
      const c = { x: s.g.x + s.d.x * Lc, y: s.g.y + s.d.y * Lc, u: s.g.u + s.d.u * Lc }, out = Math.atan2(c.y - this.y, c.x - this.x);
      // it drops away from the body a little, and comes to rest leaning away from it
      D = this.swFall = { c, d0: s.d, n0: s.n, out, v: { x: Math.cos(out) * 85, y: Math.sin(out) * 85, u: 20 }, dF: nrm({ x: Math.cos(out) * 0.2, y: Math.sin(out) * 0.2, u: -0.98 }), hit: null, landed: false };
    }
    let d, tip;
    if (!D.hit) {
      const c = { x: D.c.x + D.v.x * tau, y: D.c.y + D.v.y * tau, u: D.c.u + D.v.u * tau - 0.5 * Gr * tau * tau };
      d = slerp(D.d0, D.dF, smooth(clamp(tau / 0.45, 0, 1)));
      tip = { x: c.x + d.x * (L - Lc), y: c.y + d.y * (L - Lc), u: c.u + d.u * (L - Lc) };
      if (tip.u <= 0) { D.hit = { tau, x: tip.x, y: tip.y, d }; this.swLand = true; }
    }
    if (D.hit && D.hit.d.u > -0.6) {
      // It came down too flat to stand: the point catches, the grip falls, and it clatters down on its flat.
      const h = D.hit, s = tau - h.tau, flat = nrm({ x: h.d.x, y: h.d.y, u: 0.02 });
      tip = { x: h.x, y: h.y, u: 0 };
      const r = s - 0.22;   // (falling faster as it goes, then a small bounce or two)
      d = slerp(flat, h.d, r < 0 ? 1 - (s / 0.22) * (s / 0.22) : 0.25 * Math.abs(Math.exp(-7 * r) * Math.sin(17 * r)));
    } else if (D.hit) {
      const h = D.hit, s = tau - h.tau;
      // the point drives into the mud, and the sword shivers about it and settles where it leans
      tip = { x: h.x, y: h.y, u: -sink * (1 - Math.pow(1 - clamp(s / 0.14, 0, 1), 3)) };
      d = slerp(D.dF, h.d, Math.exp(-5 * s) * Math.cos(13 * s));
      const q = 0.1 * Math.exp(-6 * s) * Math.sin(16 * s);
      d = nrm({ x: d.x + Math.cos(D.out) * q, y: d.y + Math.sin(D.out) * q, u: d.u });
    }
    // the flat of the blade stays square to it
    let n = { x: D.n0.x - d.x * dot(D.n0, d), y: D.n0.y - d.y * dot(D.n0, d), u: D.n0.u - d.u * dot(D.n0, d) };
    n = Math.hypot(n.x, n.y, n.u) < 0.1 ? { x: -Math.sin(D.out), y: Math.cos(D.out), u: 0 } : nrm(n);
    return { g: { x: tip.x - d.x * L, y: tip.y - d.y * L, u: tip.u - d.u * L }, d, n };
  }

  // where the sword's blade is in the world: q 0 (guard) to 1 (tip)
  bladeAt(q) {
    const s = this.J.sword; if (!s) return null;
    const l = (10 + q * SP_BLADE) * AU; return { x: s.g.x + s.d.x * l, y: s.g.y + s.d.y * l, z: s.g.u + s.d.u * l };
  }
  mouth() { const p = this.hat(9, 0, -1.5); return { x: p.x, y: p.y, z: p.u }; }

  // ---- venom, holes and the rest
  spit(from, to, o = {}) {
    const T = o.time || 0.55, dx = to.x - from.x, dy = to.y - from.y;
    this.drops.push({ x: from.x, y: from.y, z: from.z, vx: dx / T, vy: dy / T, vz: (0 - from.z + 0.5 * 900 * T * T) / T, life: T + 0.2, pool: o.pool, r: o.r || 34, kind: o.kind || 'venom', big: o.big || 0 });
  }
  pool(x, y, r, life = 5) { if (this.pools.length < 40) this.pools.push({ x, y, r, life, max: life, seed: Math.floor(hash2(x, y) * 999), lobes: 3 + Math.floor(hash2(y, x, 4) * 3) }); }
  hole(x, y, r = 11) { const h = { x, y, r, k: 0, seed: hash2(x, y, 9) * 6 }; this.holes.push(h); return h; }
  dig(x, y, n = 18) {
    FX.dust(x, y, n, null, { speed: 220, up: 160, size: 9, color: SP_DUST, life: 0.8 });
    FX.burst(x, y, Math.ceil(n / 2), '#3a3424', { z: 8, speed: 260, up: 260, grav: 700, life: 0.7, size: 5 });
  }
  fx(dt) {
    for (const d of this.drops) {
      d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vz -= 900 * dt; d.z += d.vz * dt;
      if (d.z <= 0 && !d.landed) {
        d.landed = true; d.life = Math.min(d.life, 0.05);
        if (d.pool) this.pool(d.x, d.y, d.r, d.pool);
        if (d.kind === 'venom') FX.burst(d.x, d.y, 3, '#7aa01c', { z: 2, speed: 90, up: 80, grav: 500, life: 0.3, size: 3 });
      }
    }
    this.drops = this.drops.filter(d => d.life > 0);
    for (const p of this.pools) { p.life -= dt; if (Math.random() < dt * 0.6 * (p.r / 40)) FX.smoke(p.x + (Math.random() - 0.5) * p.r, p.y, '#5a7a18', { z: 2, size: 5, up: 40, life: 0.8 }); }
    this.pools = this.pools.filter(p => p.life > 0);
    for (const h of this.holes) h.k = Math.min(1, h.k + dt * 6);
    for (const w of this.dyn) w.t += dt;
    this.dyn = this.dyn.filter(w => w.t < w.dur);
    for (const tr of this.trails) tr.age += dt;
    this.trails = this.trails.filter(t => t.age < t.keep);
  }

  // ---- drawing
  drawGround(g) {
    for (const w of this.dyn || []) Shape.draw(g, w.s, clamp(w.t / w.dur, 0, 1));
    if (this.real) return;   // (in the fight, the fight paints what will hit)
    for (const [a, b, fn] of this.act.warn || []) for (const [i, s] of Object.entries(this.warns)) if (this.act.warn[i][0] === a && this.t < b && this.t >= a && s) Shape.draw(g, s, (this.t - a) / (b - a));
  }
  // under everything else on the floor: pools, the tunnel's track, the holes
  drawFloor(g) {
    const L = PixLayer.begin(g), at = (x, y) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y) * ART_S)];
    const V = SP_KIT.pal.poolc[0].map(PK), MUDC = SP_KIT.pal.mud[0].map(PK), tick = Math.floor(G.time * 10);
    for (const tr of this.trails) {
      const fade = clamp(1 - tr.age / tr.keep, 0, 1);
      for (let i = 1; i < tr.pts.length; i++) {
        const a = tr.pts[i - 1], b = tr.pts[i], [x0, y0] = at(a.x, a.y), [x1, y1] = at(b.x, b.y), k = hash2(i, tr.seed);
        if (k > fade + 0.15) continue;
        const j = Math.round((hash2(i, 3, tr.seed) - 0.5) * 2);
        L.line(x0, y0 + 1, x1, y1 + 1, MUDC[3]); L.line(x0, y0, x1, y1 + j, MUDC[0]); L.line(x0 + 1, y0, x1 + 1, y1, MUDC[1]);
        if (tr.venom) { const g = clamp(1 - tr.age / 2.5, 0, 1); if (hash2(i, 9, tr.seed) < g) L.line(x0, y0, x1, y1 + j, (tick + i) % 6 === 0 ? V[4] : g > 0.5 ? V[3] : V[2]); L.line(x0, y0 - 1, x1, y1 - 1, MUDC[4]); }
      }
    }
    for (const h of this.holes) { const [x, y] = at(h.x, h.y); L.oval(x, y, h.r * 0.95, h.r * 0.5, MUDC[0]); L.oval(x, y + 0.5, h.r * 0.7, h.r * 0.33, PK('#030402')); }
    for (const p of this.pools) {
      const k = clamp(p.life / 0.6, 0, 1) * clamp((p.max - p.life) / 0.25, 0, 1), r = p.r * ART_S * (0.4 + 0.6 * k);
      if (r < 1.5) continue;
      const [x, y] = at(p.x, p.y), lobes = [];
      for (let i = 0; i < p.lobes; i++) { const a = i / p.lobes * TAU + p.seed, d = r * 0.45 * hash2(i, p.seed); lobes.push([x + Math.cos(a) * d, y + Math.sin(a) * d * TILT, r * (0.6 + 0.3 * hash2(i, 5, p.seed))]); }
      lobes.push([x, y, r * 0.8]);
      for (const [lx, ly, lr] of lobes) L.oval(lx, ly, lr + 1, (lr + 1) * TILT, V[0]);
      for (const [lx, ly, lr] of lobes) L.oval(lx, ly, lr, lr * TILT, V[1]);
      for (const [lx, ly, lr] of lobes) L.oval(lx - 0.5, ly - 0.5, lr * 0.62, lr * 0.62 * TILT, V[2]);
      // bubbles rise and burst
      for (let i = 0; i < 4; i++) { const ph = (tick + i * 7 + p.seed) % 14; if (ph < 5) { const bx = Math.round(x + (hash2(i, p.seed, Math.floor((tick + i * 7) / 14)) - 0.5) * r), by = Math.round(y + (hash2(i, 7, p.seed) - 0.5) * r * TILT * 0.8); L.dot(bx, by, ph < 3 ? V[3] : V[4]); if (ph === 2) { L.dot(bx - 1, by, V[3]); L.dot(bx + 1, by, V[3]); } } }
    }
    L.end();
  }
  draw(g, o = {}) {
    if (!this.J) return;
    pixMon(g, this.J, G.settings.style, SP_KIT, {
      rig: this.rig, ...this.lit, light: this.lit && this.lit.light && { ...this.lit.light, shade: this.lit.light.shade * 0.5 }, tint: null,
      cue: [this.id, this.steps].join(), fast: true, eyeBright: 1, shadow: this.shadowForm, ...o,
    });
    this.drawDrops(g);
  }
  // venom in the air: in the game each drop is drawn at its own depth among the bodies (Depth.here; jobs.js depthSlices)
  depths(add) { for (const d of this.drops) add(d.y); }
  spread(g) { this.drawDrops(g); }
  drawDrops(g) {
    if (!this.drops.length) return;
    const L = PixLayer.begin(g), V = SP_KIT.pal.venom[0].map(PK), B = SP_KIT.pal.blood[0].map(PK);
    for (const d of this.drops) {
      if (!Depth.here(d.y)) continue;
      const x = Math.round(scrX(d.x, d.y) * ART_S), y = Math.round(scrY(d.x, d.y, Math.max(0, d.z)) * ART_S), C = d.kind === 'blood' ? B : V;
      L.dot(x, y - 1, C[0]); L.dot(x - 1, y, C[0]); L.dot(x + 1, y, C[0]); L.dot(x, y + 1, C[0]); L.dot(x, y, C[3] || C[2]);
      if (d.big) { L.dot(x, y + 2, C[1]); L.dot(x + 1, y + 1, C[2]); }
      const vy = Math.round(-d.vz * 0.012); if (vy) L.dot(x, y - Math.sign(vy) * 2, C[2]);
    }
    L.end();
  }
}
