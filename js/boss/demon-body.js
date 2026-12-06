'use strict';
// Vorn's body (docs/plan/15): what plays his movements, in the fight and in his viewer (tools/demon). Each movement
// is a list of poses (keys) with one smooth curve through them, or a pose worked out every step (pose), and events
// (ev: [time, T => ...]) for what it does to the world. Hands are in the chest's own frame, in art pixels (forward, to
// his right, up from the chest joint). Besides the rig's channels a key can set:
//   f, s     where he stands, in art pixels from where the move began (forward along his facing, to his right)
//   z        how high he is off the floor (ground units)
//   spin     how far he is turned from his facing
//   sink     0 standing, 1 gone into a shadow (he fades from the feet up, black flame round him)
//   grow     the back arms (0 to 1), wing (the wings, 0 to 1), spread (0 folded to 1 wide), flap (lift)
//   hot      the cracks flaring, mood ('grin')
// A move that teleports him moves his base (T.base) in an event: from then on f and s are measured from there.

const DM_ZERO = { f: 0, s: 0, z: 0, spin: 0, sink: 0, grow: 0, wing: 0, spread: 0.55, flap: 0, hot: 0 };
// at rest: weight on his left leg, right hip dropped, chest turned a little away, head tipped, as if bored
const DM_IDLE = { stand: DM_STAND, crouch: 0.3, lean: 0.02, shift: -0.9, hips: 0.05, side: 0.04, twist: -0.08, hyaw: 0.06, head: -0.02, turn: 0.1, tilt: 0.08, shrug: 0,
  hR: { f: 5, s: 13.4, u: -25 }, hL: { f: 1, s: -12.4, u: -29 }, wy: 0.55, wp: -0.8, vy: -0.3, vp: -1.2, legs: null };
// form 2: up off the hip, square, all four blades out: the back pair raised high and wide, the front pair low
const DM_IDLE2 = { ...DM_IDLE, crouch: 1.4, shift: 0, hips: 0, side: 0, twist: 0, hyaw: 0, head: 0.06, turn: 0, tilt: 0, lean: 0.06,
  hR: { f: 8, s: 14, u: -20 }, hL: { f: 7, s: -14, u: -20 }, wy: 0.75, wp: -0.55, vy: -0.75, vp: -0.55,
  bR: { f: -5, s: 25, u: 12 }, bL: { f: -5, s: -25, u: 12 }, xy: 1.05, xp: 0.6, yy: -1.05, yp: 0.6, grow: 1, wing: 1, spread: 0.55 };
// form 3: still, chin up, arms spread a little, every blade pointed at the floor: he doesn't need to guard any more
const DM_IDLE3 = { ...DM_IDLE2, crouch: 0.4, head: 0.14, lean: -0.04,
  hR: { f: 6, s: 17, u: -22 }, hL: { f: 6, s: -17, u: -22 }, wy: 0.6, wp: -1.2, vy: -0.6, vp: -1.2,
  bR: { f: -7, s: 22, u: 2 }, bL: { f: -7, s: -22, u: 2 }, xy: 1.3, xp: -0.9, yy: -1.3, yp: -0.9, spread: 0.85 };
const dmIdleOf = form => (form >= 3 ? DM_IDLE3 : form >= 2 ? DM_IDLE2 : DM_IDLE);

// breathing: slow and shallow, the shoulders lifting a pixel; his weight drifts
function dmBreathe(P, t, k = 1) {
  const b = Math.sin(t * 1.05), w = Math.sin(t * 0.43) * 0.6 + Math.sin(t * 0.91 + 1) * 0.4;
  P.shrug = (P.shrug || 0) + b * 0.6 * k; P.crouch += -b * 0.15 * k; P.lean += b * 0.008 * k;
  P.shift = (P.shift || 0) + w * 0.3 * k; P.side = (P.side || 0) - w * 0.01 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.35 * k }; P.hL = { ...P.hL, u: P.hL.u + b * 0.3 * k };
  if (P.wing) P.flap = (P.flap || 0) + Math.sin(t * 0.8) * 0.05 * k;
  return P;
}
// an unhurried walk: long strides, arms hanging, the sword's point a hand above the floor behind each step
function dmWalk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const raw = (fw(0) - fw(1)) / 24, was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.12, -1, 1), bt = R.feet.beat(0.05), base = dmIdleOf(T.form);
  return dmBreathe({ ...DM_ZERO, ...base, crouch: base.crouch + 0.4 + Math.abs(sw) * 0.4, lean: 0.04, head: 0.02, shift: bt.over * 1, hips: bt.over * 0.05, side: -bt.over * 0.02, tilt: 0,
    hyaw: sw * 0.13, twist: -sw * 0.1, turn: 0,
    hR: { ...base.hR, f: base.hR.f - sw * 3 }, hL: { ...base.hL, f: base.hL.f + sw * 6, u: base.hL.u + Math.abs(sw) },
    grow: base.grow || 0, wing: base.wing || 0, spread: base.spread === undefined ? 0.55 : base.spread }, T.clock, 0.5);
}
// a quick, low glide (he doesn't run: he steps through shadow, or he glides)
function dmGlide(T) {
  const base = dmIdleOf(T.form);
  return dmBreathe({ ...DM_ZERO, ...base, crouch: base.crouch + 2.6, lean: 0.22, head: -0.06, hR: { ...base.hR, f: base.hR.f - 6, u: base.hR.u + 2 }, wp: -0.4, wy: 1.1,
    grow: base.grow || 0, wing: base.wing || 0, spread: 0.3 }, T.clock, 0.3);
}

const DM_ACTS = {
  rest: {
    form: 1, name: 'At rest', line: 'Bored. He tips his head, rolls his shoulder, and flicks the blood off his blade.', loop: 8.6, breathe: 1,
    keys: [
      { t: 0, p: { ...DM_IDLE } },
      // he looks off to one side, as if something more interesting were there
      { t: 1.2, p: { turn: 0.5, tilt: 0.02, head: 0.04 } },
      { t: 2.6, p: { turn: 0.45 } },
      { t: 3.1, p: { turn: 0.05, tilt: 0.12 } },
      // rolls his right shoulder back, the sword's point lifting off the floor with it
      { t: 3.7, p: { shrug: 1.2, twist: -0.18, hR: { f: 3, s: 14, u: -22 }, wp: -0.6 } },
      { t: 4.2, p: { shrug: -0.2, twist: -0.06 } },
      // the flick: the wrist turns the blade out and snaps it down, once
      { t: 5.2, p: { hR: { f: 9, s: 16, u: -14 }, wy: 0.9, wp: -0.35, twist: -0.12, turn: 0.2 } },
      { t: 5.36, p: { hR: { f: 6, s: 17, u: -24 }, wy: 0.75, wp: -0.95, twist: 0.04 } },
      { t: 6.0, p: { hR: { f: 5, s: 14.4, u: -25 }, wy: 0.55, wp: -0.8, twist: -0.06 } },
      // weight onto the other hip, by a step, then back
      { t: 7.2, p: { shift: 0.7, hips: -0.04, side: -0.03, tilt: -0.06, turn: -0.1 } },
      { t: 8.6, p: { ...DM_IDLE } },
    ],
  },
  // standing between moves in the fight: the rest pose of his form, breathing
  stand: { name: 'Stand', loop: 6, breathe: 1, keys: [{ t: 0, p: { form: true } }] },
  walk: { name: 'Walk', line: 'Unhurried. The point of the sword trails a hand above the floor.', loop: 4.4, go: 40, pose: T => dmWalk(T) },
  glide: { name: 'Glide', loop: 2, go: 260, pose: T => dmGlide(T) },
  rest2: { form: 2, name: 'At rest (four swords)', line: 'Square and low, all four blades out, the back pair high.', loop: 6, breathe: 1, keys: [{ t: 0, p: { ...DM_IDLE2 } }, { t: 3, p: { bR: { f: -5, s: 26, u: 14 }, bL: { f: -5, s: -24, u: 11 }, turn: 0.12 } }, { t: 6, p: { ...DM_IDLE2 } }] },
  walk2: { form: 2, name: 'Walk (four swords)', line: 'The same easy walk, with the back pair held high.', loop: 4.4, go: 40, pose: T => dmWalk(T) },
  rest3: { form: 3, name: 'At rest (the domain)', line: 'Chin up, every blade pointed down. He has stopped guarding.', loop: 6, breathe: 0.5, keys: [{ t: 0, p: { ...DM_IDLE3 } }, { t: 3, p: { head: 0.18, tilt: 0.06 } }, { t: 6, p: { ...DM_IDLE3 } }] },
};

class DmBody {
  // o.real: in the fight (the boss is o.boss); otherwise in the viewer
  constructor(x, y, o = {}) {
    this.art = KITS.demon; this.acts = DM_ACTS;
    this.rig = this.art.rig(x, y, 0.8);
    if (typeof twFootLimit === 'function') twFootLimit(this.rig.feet);
    this.real = !!o.real; this.boss = o.boss || null;
    Object.assign(this, { spr: {}, x, y, z: 0, ang: 0, r: 26, isBoss: true, team: 'foe', type: 'demon', home: { x, y }, vx: 0, vy: 0, dir: 0, clock: 0, alpha: 1, sink: 0 });
    this.kit = { lamp: () => ({ r: 230, col: this.form >= 2 ? [255, 120, 130] : [200, 214, 255], a: 0.26 }) };
    this.form = 1; this.look = {}; this.broke = {};
    this.fx = new DmFx(this);
    this.play('rest', 0.8);
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  // whom he aims at: the boss's target in the fight; in the viewer, the hunter if he is there, or a spot ahead
  aimAt() {
    if (this.boss) return this.boss.target();
    const P = G.player;
    return P && !P.absent ? P : this.spot || { x: this.home.x + Math.cos(this.dir) * 260, y: this.home.y + Math.sin(this.dir) * 260 };
  }
  start(id, dir) {
    const A = this.acts[id];
    if (!A) throw new Error('no act ' + id);
    if (A.ev && !A.sorted) { A.ev.sort((a, b) => a[0] - b[0]); A.sorted = true; }
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, ei: 0, full: null });
    this.base = { x: this.x, y: this.y };
    this.moodOver = null;
  }
  // into a movement from wherever he is now, easing out of the last pose
  go(id, dir = this.dir) {
    const was = this.last ? { ...this.last } : null;
    this.start(id, dir);
    this.from = was; this.blend = was ? this.act.blend || 0.22 : 0;
  }
  // straight into one, as if he had always been in it (the viewer)
  play(id, dir = this.dir) {
    const A = this.acts[id], R = this.rig, back = A.go ? 120 : 0;
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    Object.assign(this, { clock: 0, speed: 0, z: 0, spr: {}, from: null, blend: 0, last: null, sink: 0, alpha: 1 });
    this.fx.clear();
    this.start(id, dir);
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 240; i++) { const P = this.poseAt(0); R.t = R.pose(this.strip(P)); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  // every key as a whole pose: each fills in from the one before. A key with form: true starts again from his form's rest
  // pose (with anything else it says); an f given as a name ('far') is read from the body, set by the move's events
  fulls() {
    if (!this.full) {
      let full = { ...DM_POSE, ...DM_ZERO, ...dmIdleOf(this.act.form || this.form) };
      this.full = this.act.keys.map(k => {
        const p = { ...k.p };
        if (typeof p.f === 'string') p.f = this[p.f] || 0;
        if (p.form) { delete p.form; full = { ...full, ...dmIdleOf(this.form), ...p }; } else full = { ...full, ...p };
        if (k.mood) full.mood = k.mood; else if (full.mood && !k.p.mood) full.mood = undefined;
        return full;
      });
    }
    return this.full;
  }
  sample(t) {
    let K = this.act.keys, F = this.fulls();
    if (K.length < 2) { K = [K[0], { ...K[0], t: (K[0].t || 0) + 1 }]; F = [F[0], F[0]]; }
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = Math.max(1e-4, K[i + 1].t - K[i].t), q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k' || n === 'stand' || n === 'legs' || n === 'mood') continue;
      if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand; P.legs = q > 0 ? b.legs : a.legs; P.gnd = (q > 0 ? b : a).gnd; P.mood = (q > 0.5 ? b : a).mood; P.k = 4;
    return P;
  }
  poseAt(t) {
    const A = this.act;
    if (A.pose) return A.pose(this);
    const P = this.sample(A.loop ? t % A.loop : Math.min(t, A.dur));
    if (A.breathe) dmBreathe(P, this.clock, A.breathe);
    return P;
  }
  strip(P) { const o = { ...P }; for (const k in DM_ZERO) delete o[k]; delete o.mood; return o; }
  // loose, not stiff: the body runs a little past each pose and settles
  loosen(P, dt) {
    const S = this.spr, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 60], ['tilt', 60], ['head', 60], ['turn', 60], ['shrug', 80], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k, 0.42);
    for (const k of ['hR', 'hL', 'bR', 'bL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 260, 0.8), s: go(k + 's', h.s, 260, 0.8), u: go(k + 'u', h.u, 260, 0.8) }; }
  }
  update(dt) {
    const A = this.act, R = this.rig;
    this.t += dt; this.clock += dt;
    while (A.ev && this.ei < A.ev.length && this.t >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    let P;
    if (A.pose) {
      if (A.go) { const sp = A.go * (this.goK || 1); this.speed = chase(this.speed || 0, sp, 5, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; }
      P = A.pose(this); this.ang = this.dir; this.z = 0;
    } else {
      P = this.poseAt(this.t);
      const at = this.point(P.f || 0, P.s || 0); this.x = at.x; this.y = at.y; this.z = Math.max(0, P.z || 0); this.ang = this.dir + (P.spin || 0);
    }
    // form 3: he never touches the lake again (plan 16): he hangs a little off it, bobbing, legs loose; not while he is
    // going into a shadow, down on his knees, or sitting
    if ((this.formOver || this.form) >= 3 && !P.gnd && P.stand !== null) {
      const off = 1 - clamp((P.sink || 0) * 3, 0, 1), hv = (24 + Math.sin(this.clock * 2.2) * 4) * off;
      if (this.z < hv) this.z = hv;
      if (off > 0.5 && !P.legs && typeof DMF !== 'undefined') P.legs = DMF.air.legs;
    }
    // a broken back arm hangs limp, whatever the move says
    for (const k of ['R', 'L']) if ((this.broke.limp || '').includes(k)) P['b' + k] = { f: -6, s: k === 'R' ? 13 : -13, u: -12 };
    // (easing out of the last pose: the first moments of a move are a blend from where he was)
    if (this.from && this.t < this.blend) {
      const k = smooth(this.t / this.blend), F = this.from;
      for (const n in P) {
        if (typeof P[n] === 'number' && typeof F[n] === 'number') P[n] = lerp(F[n], P[n], k);
        else if (P[n] && P[n].f !== undefined && F[n] && F[n].f !== undefined) P[n] = { f: lerp(F[n].f, P[n].f, k), s: lerp(F[n].s, P[n].s, k), u: lerp(F[n].u, P[n].u, k) };
      }
    }
    this.last = P;
    this.loosen(P, dt);
    this.sink = clamp(P.sink || 0, 0, 1);
    this.alpha = 1 - smooth(this.sink);
    const form = this.formOver || this.form;
    this.m = { form, grow: form >= 2 ? (P.grow === undefined ? 1 : P.grow) : 0, wing: form >= 2 ? P.wing : 0, spread: P.spread, flap: P.flap, hot: P.hot || 0, mood: this.moodOver || P.mood,
      snapped: !!this.broke.tip, limp: this.broke.limp || '', shatter: this.broke.shatter || '', hornsBroke: !!this.broke.horns, sword: this.noSword ? 'none' : undefined };
    R.vx = A.pose ? Math.cos(this.dir) * (this.speed || 0) : (this.x - (this.lx === undefined ? this.x : this.lx)) / dt;
    R.vy = A.pose ? Math.sin(this.dir) * (this.speed || 0) : (this.y - (this.ly === undefined ? this.y : this.ly)) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang; R.t = R.pose(this.strip(P));
    R.update(dt);
    // black flame off him while he is going into a shadow or coming out of one
    if (this.sink > 0.05 && this.sink < 0.98 && Math.random() < dt * 60) this.fx.flame(this.x + rand(-22, 22), this.y + rand(-12, 12), rand(0, 90 * (1 - this.sink)), 1);
    this.fx.step(dt);
  }
  // where a hand, a blade's point or the chest is now (world, u up)
  hand(k = 'R') { const J = this.rig.J, a = J['a' + k] || J.aR; return a ? { ...a[2] } : { x: this.x, y: this.y, u: 40 }; }
  tip(k = 'R') {
    const J = this.rig.J, h = this.hand(k), d = J[k === 'R' ? 'w' : 'v'];
    if (!d) return h;
    const L = (k === 'R' ? DM_BLADE * (this.broke.tip ? 0.62 : 1) : DM_BLADE_B) * AU;
    return { x: h.x + d.x * L, y: h.y + d.y * L, u: h.u + d.u * L };
  }
  takeHit() { return true; }
  drawGround() {}
  draw(g, o = {}) {
    if (this.alpha <= 0.01) return;
    const li = this.lit || {}, m = this.m || {};
    pixMon(g, o.J || this.rig.J, (G.settings && G.settings.style) || 'A', this.art, { rig: this.rig, yaw: this.ang, ...li, ...o, m: { ...m }, alpha: this.alpha * (o.alpha === undefined ? 1 : o.alpha), cue: [this.id, m.form, m.mood, m.limp, m.shatter, m.snapped, o.cue || ''].join(), fast: true });
  }
}
