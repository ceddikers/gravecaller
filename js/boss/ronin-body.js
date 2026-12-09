'use strict';
// The Ronin General's body: what plays his poses (built on tools/demon/dm-body.js). Each movement
// is a list of poses (keys) with one smooth curve through them. Hands are in the chest's own frame, in art pixels
// (forward, to his right, up from the chest joint). Besides the rig's channels a key can set f, s, spin (where he
// stands), hot (the edge and the ink marks), grip (his left hand closed), gust (wind on his coat and hair).

const RN_ZERO = { f: 0, s: 0, spin: 0, hot: 0, gx: 0, gy: 0, gu: 0 };
// form 1 at rest: square and heavy, weight down through both feet; the sheathed sword held upright at his right side,
// its end on the floor beside his foot, his hand on top of the hilt like a staff
const RN_IDLE = { stand: RN_STAND, crouch: 0.6, lean: 0.03, shift: -0.4, hips: 0.02, side: 0.02, twist: -0.06, hyaw: 0.04, head: 0.04, turn: 0.04, tilt: 0.02, shrug: 0,
  hR: { f: 10, s: 16, u: 1 }, hL: { f: 3, s: -14, u: -27 }, wy: 0.4, wp: -1.25, legs: null };
// form 2 at rest: up off his heels, the blade held low and out to his right, its point near the floor ahead
const RN_IDLE2 = { ...RN_IDLE, crouch: 1.6, shift: 0, twist: 0.04, head: 0.02, turn: 0, tilt: 0, lean: 0.06,
  hR: { f: 10, s: 17, u: -18 }, hL: { f: 4, s: -15, u: -24 }, wy: 0.55, wp: -0.62 };
// the release: feet wide, low; the blade held straight out at arm's length to his right side, flat and level, the
// edge forward; his left hand gripping his right forearm; chin down, eyes up
const RN_BANKAI = { ...RN_IDLE2, stand: [[-5.6, 11.6], [5.2, -10.8]], crouch: 5.2, lean: 0.12, shift: 0, twist: -0.32, hips: 0, side: 0, hyaw: -0.2, head: -0.12, turn: 0.18, tilt: 0,
  hR: { f: 23, s: 25, u: 5 }, hL: { f: 16, s: 15, u: 3 }, wy: 1.32, wp: 0.12, grip: 1 };

function rnBreathe(P, t, k = 1) {
  const b = Math.sin(t * 0.95), w = Math.sin(t * 0.41) * 0.6 + Math.sin(t * 0.87 + 1) * 0.4;
  P.shrug = (P.shrug || 0) + b * 0.7 * k; P.crouch += -b * 0.18 * k; P.lean += b * 0.008 * k;
  P.shift += w * 0.25 * k;
  P.hL = { ...P.hL, u: P.hL.u + b * 0.3 * k };
  return P;
}

const RN_ACTS = {
  rest: { form: 1, name: 'Sealed, at rest', line: 'Square and heavy, the bound sword stood at his side like a staff.', loop: 6, breathe: 1,
    keys: [{ t: 0, p: { ...RN_IDLE } }, { t: 3, p: { turn: 0.16, head: 0.02 } }, { t: 6, p: { ...RN_IDLE } }] },
  rest2: { form: 2, name: 'Released, at rest', line: 'Up off his heels, the blade low and out to his right.', loop: 6, breathe: 1,
    keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 3, p: { turn: 0.1, gu: 0 } }, { t: 6, p: { ...RN_IDLE2 } }] },
  bankai: { form: 2, name: 'The release pose', line: 'Blade out at arm\'s length, his left hand on his forearm, the wind of it in his coat.', loop: 4, breathe: 0.4,
    keys: [{ t: 0, p: { ...RN_BANKAI, hot: 0.8, gx: -160, gu: 260 } }, { t: 2, p: { hot: 1 } }, { t: 4, p: { ...RN_BANKAI, hot: 0.8 } }] },
};

function rnFulls(A) {
  if (!A.full) { let full = { ...RN_POSE, ...RN_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}

const RN_SHOWN = { rest: 1, rest2: 1, walk1: 1, walk2: 1 };
class RnBody {
  constructor(x, y) {
    this.art = KITS.ronin; this.acts = RN_ACTS;
    this.rig = this.art.rig(x, y, 0.8);
    if (typeof twFootLimit === 'function') twFootLimit(this.rig.feet);
    Object.assign(this, { hp: 1e9, maxHp: 1e9, spr: {}, x, y, z: 0, ang: 0, r: 26, isBoss: true, team: 'foe', state: 'intro', type: 'ronin', home: { x, y }, vx: 0, vy: 0, dir: 0, clock: 0, alpha: 1 });
    this.look = {};
    this.play('rest', 0.8);
  }
  start(id, dir) { const A = this.acts[id]; Object.assign(this, { id, act: A, dir, ang: dir, t: 0, angS: undefined }); this.base = { x: this.x, y: this.y }; }
  play(id, dir = this.dir) {
    const A = this.acts[id], R = this.rig;
    this.x = this.home.x; this.y = this.home.y;
    Object.assign(this, { clock: 0, speed: 0, z: 0, spr: {} });
    this.start(id, dir);
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 240; i++) { const P = this.sample(0); this.wind(P); R.t = R.pose(this.strip(P)); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  sample(t) {
    let K = this.act.keys, F = rnFulls(this.act);
    if (K.length < 2) { K = [K[0], { ...K[0], t: (K[0].t || 0) + 1 }]; F = [F[0], F[0]]; }
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') continue;
      if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand; P.legs = q > 0 ? b.legs : a.legs; P.k = 4;
    // (gnd: feet held on the floor where the pose puts them and carried with him: a glide, not steps)
    const gk = q > 0 ? K[i + 1] : K[i]; P.gnd = gk.p.gnd;
    return P;
  }
  // wind on him, in his own frame (gx forward, gy to his right), turned into the room's
  wind(P) { const c = Math.cos(this.dir), n = Math.sin(this.dir), gx = P.gx || 0, gy = P.gy || 0; this.rig.gust = { x: gx * c - gy * n, y: gx * n + gy * c, u: P.gu || 0 }; }
  strip(P) { const o = { ...P }; for (const k in RN_ZERO) delete o[k]; delete o.grip; return o; }
  loosen(P, dt) {
    const S = this.spr, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 60], ['tilt', 60], ['head', 60], ['turn', 60], ['shrug', 80], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k, 0.42);
    for (const k of ['hR', 'hL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 220, 0.75), s: go(k + 's', h.s, 220, 0.75), u: go(k + 'u', h.u, 220, 0.75) }; }
  }
  update(dt) {
    const A = this.act, R = this.rig;
    this.t += dt; this.clock += dt;
    const t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur), P = this.sample(t);
    if (A.breathe) rnBreathe(P, this.clock, A.breathe);
    // the blade in sight (user rule): at rest or walking with his back to the viewer, the blade hanging in front of him
    // would be hidden by his body, so it swings out to his right and lifts a little, more the further he faces away
    if (RN_SHOWN[this.id]) { const k = smooth(clamp((-Math.sin(this.ang) - 0.25) / 0.55, 0, 1)); if (k > 0) { P.wy = (P.wy || 0) + 0.95 * k; P.wp = lerp(P.wp || 0, -0.55, k); P.hR = { ...P.hR, s: (P.hR ? P.hR.s : 0) + 5 * k }; } }
    // (a move can place him itself, in the room: A.at gives {x, y, ang})
    const hook = A.at ? A.at(this, t) : null, at = hook || this.point(P.f || 0, P.s || 0); this.pt0 = hook ? null : at; this.x = at.x; this.y = at.y;
    const face = at.ang ?? this.dir + (P.spin || 0);
    // (a move that steers him round the room turns him toward where he's going, quickly but never in one frame)
    if (A.at) { const want = A.at && at.ang === undefined && this.angS !== undefined && at !== this.pt0 ? this.angS : face, c = this.angS ?? want, d = ((want - c) % TAU + TAU * 1.5) % TAU - Math.PI; this.angS = c + clamp(d * (1 - Math.exp(-dt * 12)), -10 * dt, 10 * dt); this.ang = this.angS; }
    else { this.angS = undefined; this.ang = face; }
    this.loosen(P, dt); this.wind(P);
    this.m = { form: this.formOver || A.form || 1, hot: P.hot || 0, grip: (P.grip || 0) > 0.5 };
    // his binding torn (a broken part): seconds since it tore, for the sealed sword's drawing (it stays torn)
    if (this.tearT != null) { this.tearT += dt; this.m.tear = this.tearT; }
    R.vx = 0; R.vy = 0; R.x = this.x; R.y = this.y; R.z = this.z || 0; R.ang = this.ang; R.t = R.pose(this.strip(P));
    R.update(dt);
  }
  takeHit() { return true; }
  drawGround() {}
  draw(g, o = {}) {
    const li = this.lit || {}, m = this.m || {};
    pixMon(g, o.J || this.rig.J, 'A', this.art, { rig: this.rig, yaw: this.ang, ...li, ...o, m: { ...m }, alpha: this.alpha, cue: [this.id, m.form, o.cue || ''].join(), fast: true });
  }
}

