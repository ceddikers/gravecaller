'use strict';
// The Archmage's body : what plays his movements, and a floor to look at him on.
// Each movement is a list of poses (keys) with one smooth curve through them, or a pose worked out every step. Hands are
// in the chest's own frame, in art pixels (forward, to his right, up from the chest joint). Besides the rig's channels
// a key can set: f, s, spin (where he stands), hot (the runes), open (act 2: the jaw).
// Act 1 and act 2 are different skeletons, so a movement's form picks which body plays it.

const MG_ZERO = { f: 0, s: 0, spin: 0, hot: 0, open: 0, nostone: 0 };
// act 1 at rest: square and heavy, the staff planted, weight even, the head a little down as if reading
const MG_IDLE = { stand: MG_STAND, crouch: 0.6, lean: 0.03, shift: 0, hips: 0, side: 0, twist: -0.05, hyaw: 0, head: -0.06, turn: 0.04, tilt: 0.02, shrug: 0,
  hR: { f: 9, s: 19, u: -4 }, hL: { f: 4, s: -17, u: -27 }, wy: 0.05, wp: 1.42, legs: null };
// act 2 at rest: on all fours, back humped, head low and forward, the blade jutting
const MG2_IDLE = { crouch: 2, rise: 0.38, arch: 0.32, twist: 0, side: 0, neck: -0.08, head: 0.12, turn: 0, tilt: 0, open: 0.3,
  hR: { f: 40, s: 22, u: 30 }, hL: { f: 36, s: -22, u: 20 }, upR: 0, upL: 0, rY: 0, rP: -1.2, lY: 0, lP: -1.2, by: 0.12, bp: 0.95, stand: null };

function mgBreathe(P, t, k = 1, form = 1) {
  // act 1: slow and deep. Act 2: fast and ragged, the shoulders heaving
  const fast = form >= 2, b = fast ? Math.sin(t * 3.1) * 0.7 + Math.sin(t * 5.3) * 0.3 : Math.sin(t * 0.9);
  P.crouch += -b * (fast ? 0.7 : 0.2) * k; if (!fast) P.lean += b * 0.006 * k; else P.arch = (P.arch || 0) + b * 0.03 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * (fast ? 0.8 : 0.3) * k }; P.hL = { ...P.hL, u: P.hL.u + b * (fast ? 1 : 0.3) * k };
  if (fast) P.open = (P.open || 0) + Math.max(0, b) * 0.15 * k;
  return P;
}
function mgWalk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, two = T.act.form >= 2, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const raw = (fw(0) - fw(1)) / (two ? 30 : 22), was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.12, -1, 1), bt = R.feet.beat(0.05), base = two ? MG2_IDLE : MG_IDLE;
  if (!two) return mgBreathe({ ...base, crouch: base.crouch + 0.6 + Math.abs(sw) * 0.5, lean: 0.05, shift: bt.over * 1.4, hips: bt.over * 0.05, side: -bt.over * 0.02,
    hyaw: sw * 0.1, twist: -sw * 0.06,
    // the staff goes forward with each step of his left foot, and is planted
    hR: { ...base.hR, f: base.hR.f + sw * 3 }, hL: { ...base.hL, f: base.hL.f + sw * 5 } }, T.clock, 0.5, 1);
  // act 2 gallops: the rig rocks his back with the stride; he runs lower, head down and reaching
  return mgBreathe({ ...base, crouch: 4, rise: 0.3, arch: 0.36, neck: -0.22, head: 0.16, twist: sw * 0.06 }, T.clock, 0.6, 2);
}

const MG_ACTS = {
  rest: {
    form: 1, name: 'At rest', line: 'Heavy and still. He looks down at the stone in his staff, then lifts the staff and sets it down again; the runes answer.', loop: 9, breathe: 1,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      // he looks up to the stone at the staff's head
      { t: 1.4, p: { head: 0.16, turn: 0.32, twist: 0.04 } },
      { t: 3, p: { head: 0.14, turn: 0.3 } },
      { t: 3.6, p: { head: -0.06, turn: 0.04, twist: -0.05 } },
      // lifts the staff a hand off the floor...
      { t: 4.6, p: { hR: { f: 9, s: 19, u: 2 }, shrug: 0.8, crouch: 0.2 } },
      { t: 5.1, p: { hR: { f: 10, s: 19, u: 3 } } },
      // ...and plants it, his weight going down after it
      { t: 5.25, p: { hR: { f: 9, s: 19, u: -4 }, shrug: -0.2, crouch: 1.6, hot: 1 } },
      { t: 6.2, p: { crouch: 0.6, hot: 0.4 } },
      // the left hand turns up, its stone catching the light, and closes
      { t: 7, p: { hL: { f: 8, s: -16, u: -20 }, head: -0.12, turn: -0.2, hot: 0 } },
      { t: 8, p: { hL: { f: 7, s: -16, u: -21 } } },
      { t: 9, p: { ...MG_IDLE } },
    ],
  },
  walk: { form: 1, name: 'Walk', line: 'Slow, heavy steps; the staff goes forward and is planted.', loop: 4.4, go: 30, pose: T => mgWalk(T) },
  cast: {
    form: 1, name: 'Staff raised', line: 'Both hands on the staff, held high over his head, the stone burning.', dur: 3.6, breathe: 0.4,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.7, p: { hR: { f: 6, s: 19, u: 12 }, hL: { f: 9, s: 12, u: 0 }, wy: 0.5, wp: 1.3, crouch: 2, lean: -0.06, head: 0.2, turn: 0.2, hot: 0.6 } },
      { t: 1.2, p: { hR: { f: 4, s: 19, u: 22 }, hL: { f: 8, s: 14, u: 6 }, wy: 0.55, wp: 1.25, crouch: 1.4, lean: -0.1, head: 0.28, turn: 0.3, hot: 1 } },
      { t: 3, p: { hR: { f: 4, s: 19, u: 22 }, hL: { f: 8, s: 14, u: 6 }, hot: 1 } },
      { t: 3.6, p: { ...MG_IDLE } },
    ],
  },
  rest2: {
    form: 2, name: 'At rest (act 2)', line: 'On all fours, breathing hard; the head twitches toward you, the hand flexes on the floor.', loop: 6, breathe: 1,
    keys: [
      { t: 0, p: { ...MG2_IDLE } },
      { t: 1.4, p: { turn: 0.32, tilt: -0.12 } },
      { t: 1.55, p: { turn: -0.28, tilt: 0.14, open: 0.7 } },
      { t: 2.6, p: { turn: -0.2, open: 0.3 } },
      // the left hand comes up off the floor, the claws open, and it is set down again a little further on
      { t: 3.4, p: { upL: 0.5, hL: { f: 34, s: -26, u: 16 }, lY: 0, lP: -0.5, side: 0.06 } },
      { t: 4.3, p: { upL: 0, side: 0, turn: 0 } },
      { t: 6, p: { ...MG2_IDLE } },
    ],
  },
  walk2: { form: 2, name: 'Gallop (act 2)', line: 'Bounding: both hind feet, then both front; the blade carried forward.', loop: 3, go: 130, pose: T => mgWalk(T) },
  blade: {
    form: 2, name: 'Rears (act 2)', line: 'Rears up on his hind legs, the blade arm thrown up and back, the jaw open.', dur: 3, breathe: 0.5,
    keys: [
      { t: 0, p: { ...MG2_IDLE } },
      { t: 0.5, p: { rise: 1.05, arch: 0.15, crouch: 8, fwd: -6, neck: 0.3, head: 0.35, upR: 1, hR: { f: 4, s: 30, u: 96 }, rY: 0.5, rP: 1.1, by: 0.7, bp: 1.25, upL: 1, hL: { f: 34, s: -28, u: 50 }, lY: -0.2, lP: -0.3, twist: -0.25, open: 1, hot: 1 } },
      { t: 2.4, p: { open: 1, hot: 1 } },
      { t: 3, p: { ...MG2_IDLE } },
    ],
  },
};

function mgFulls(A) {
  if (!A.full) { let full = { ...(A.form >= 3 ? MG3_POSE : A.form >= 2 ? MG2_POSE : MG_POSE), ...MG_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}

class MgBody {
  constructor(x, y) {
    this.acts = MG_ACTS;
    Object.assign(this, { hp: 1e9, maxHp: 1e9, spr: {}, x, y, z: 0, ang: 0, r: 28, isBoss: true, team: 'foe', state: 'intro', type: 'mage', home: { x, y }, vx: 0, vy: 0, dir: 0, clock: 0, alpha: 1 });
    this.kit = { lamp: () => ({ r: 240, col: [150, 200, 255], a: 0.28 }) };
    this.look = {};
    this.play('rest', 0.8);
  }
  body(form) {
    if (this.form === form && this.rig) return;
    this.form = form; this.art = KITS[form >= 2 ? 'mage2' : 'mage'];
    this.rig = this.art.rig(this.x, this.y, this.dir || 0);
    if (typeof twFootLimit === 'function') twFootLimit(this.rig.feet);
  }
  start(id, dir) { const A = this.acts[id]; Object.assign(this, { id, act: A, dir, ang: dir, t: 0 }); this.base = { x: this.x, y: this.y }; }
  play(id, dir = this.dir) {
    const A = this.acts[id], back = A.go ? A.go * 3 : 0;
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    Object.assign(this, { clock: 0, speed: 0, z: 0, spr: {} });
    this.body(A.form || 1);
    const R = this.rig;
    this.start(id, dir);
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 240; i++) { const P = A.pose ? A.pose(this) : this.sample(0); R.t = R.pose(this.strip(P)); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  sample(t) {
    let K = this.act.keys, F = mgFulls(this.act);
    if (K.length < 2) { K = [K[0], { ...K[0], t: (K[0].t || 0) + 1 }]; F = [F[0], F[0]]; }
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') continue;
      if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand; P.legs = q > 0 ? b.legs : a.legs; P.k = 4;
    return P;
  }
  strip(P) { const o = { ...P }; for (const k in MG_ZERO) delete o[k]; return o; }
  // heavy in act 1 (settles slowly), snapping in act 2
  loosen(P, dt) {
    const S = this.spr, two = this.form >= 2, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    const f = two ? 1.8 : 0.8;
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 60], ['tilt', 60], ['head', 60], ['turn', 60], ['shrug', 80], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k * f, 0.5);
    for (const k of ['hR', 'hL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 200 * f, 0.75), s: go(k + 's', h.s, 200 * f, 0.75), u: go(k + 'u', h.u, 200 * f, 0.75) }; }
  }
  update(dt) {
    const A = this.act, R = this.rig;
    this.t += dt; this.clock += dt;
    let P;
    if (A.pose) {
      if (A.go) { this.speed = chase(this.speed || 0, A.go, 5, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; }
      P = A.pose(this); this.ang = this.dir;
    } else {
      const t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur);
      P = this.sample(t);
      if (A.breathe) { if (A.form >= 3) mg3Breathe(P, this.clock, A.breathe); else mgBreathe(P, this.clock, A.breathe, A.form || 1); }
      const at = this.point(P.f || 0, P.s || 0); this.x = at.x; this.y = at.y; this.ang = this.dir + (P.spin || 0);
    }
    this.loosen(P, dt);
    this.m = { form: A.form || 1, hot: P.hot || 0, open: P.open, nostone: (P.nostone || 0) > 0.5 };
    R.vx = A.pose ? Math.cos(this.dir) * (this.speed || 0) : 0; R.vy = A.pose ? Math.sin(this.dir) * (this.speed || 0) : 0;
    R.x = this.x; R.y = this.y; R.z = this.z || 0; R.ang = this.ang; R.t = R.pose(this.strip(P));
    R.update(dt);
  }
  takeHit() { return true; }
  drawGround() {}
  draw(g, o = {}) {
    const li = this.lit || {}, m = this.m || {};
    pixMon(g, o.J || this.rig.J, 'A', this.art, { rig: this.rig, yaw: this.ang, ...li, ...o, m: { ...m }, alpha: this.alpha, cue: [this.id, m.form, m.noheart ? 1 : 0, m.lost || 0, m.nobook ? 1 : 0].join(), fast: true });
  }
}

