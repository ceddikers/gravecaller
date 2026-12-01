'use strict';
// Rigs for every monster that isn't a wolf: Brute (anything that stands up), Arach (eight legs),
// Drake (wings) and Eel (a serpent out of dark water).
//
// They follow the rules that make a small sprite move as one body (Documents/sprite-library):
// every channel of a pose eases at one speed, the head is always placed from the chest, and only
// cloth, tails and chains are allowed to lag. All sizes are in art pixels; joints are ground units.

const AU = 1 / ART_S;   // ground units per art pixel

const vdir = (...t) => { const r = { x: 0, y: 0, u: 0 }; for (const [v, k] of t) { r.x += v.x * k; r.y += v.y * k; r.u += v.u * k; } return r; };

// A frame whose at(o, f, s, u) takes art pixels forward, to the right and up.
function mframe(F, S, U) {
  return {
    F, S, U,
    at: (o, f, s, u) => ({ x: o.x + (F.x * f + S.x * s + U.x * u) * AU, y: o.y + (F.y * f + S.y * s + U.y * u) * AU, u: o.u + (F.u * f + S.u * s + U.u * u) * AU }),
  };
}
// The same frame tipped forward by lean, turned to its right by twist, then tipped to its right by side.
function fturn(fr, lean, twist = 0, side = 0) {
  const { F, S, U } = fr, cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(twist), st = Math.sin(twist), cs = Math.cos(side), ss = Math.sin(side);
  const F1 = vdir([F, cl], [U, -sl]), U1 = vdir([U, cl], [F, sl]);
  const F2 = vdir([F1, ct], [S, st]), S2 = vdir([S, ct], [F1, -st]);
  return mframe(F2, vdir([S2, cs], [U1, -ss]), vdir([U1, cs], [S2, ss]));
}

// ---------------------------------------------------------------- feet

// Any number of feet. Walking, each foot is planted for `duty` of the cycle and then swings to where
// it will next land; standing, feet left behind step back under the body in their groups.
// g: off (when each foot lands, as a fraction of the cycle), duty, stride (art px), ext (seconds of
// travel added to the stride as it speeds up), lift (lifts: a share of it for each foot, so one can
// drag), trig, reach
class Feet {
  constructor(rig, homes, g) { this.rig = rig; this.homes = homes; this.g = { duty: 0.6, ext: 0, lift: 3, trig: 3, reach: 12, min: 18, ...g }; this.reset(); }

  home(i) {
    const R = this.rig, st = !this.on && R.t && R.t.stand, h = st && st[i] ? { f: st[i][0], s: st[i][1] } : this.homes[i], c = Math.cos(R.ang), n = Math.sin(R.ang);
    return { x: R.x + (h.f * c - h.s * n) * AU, y: R.y + (h.f * n + h.s * c) * AU };
  }

  // Where a walk on two feet will be `lead` seconds from now, so a body that eases into its poses
  // still keeps time with its steps. leg: 1 when the right foot is furthest forward, -1 when the left
  // is. over: 1 when its weight is on the right foot, -1 on the left. Both fade in and out.
  beat(lead = 0.05) {
    const a = TAU * (this.phase + (this.freq || 0) * lead - this.g.duty / 2);
    return { leg: -Math.sin(a) * (this.amp || 0), over: Math.cos(a) * (this.amp || 0) };
  }

  reset() {
    this.phase = 0; this.on = false; this.bob = 0; this.sway = 0; this.amp = 0; this.freq = 0;
    this.ft = this.homes.map((_, i) => { const p = this.home(i); return { i, x: p.x, y: p.y, u: 0, stance: true, sx: p.x, sy: p.y, step: null, free: false }; });
  }

  // place(i): a world point for a foot that a pose holds, or null to leave it to walk
  update(dt, place) {
    const R = this.rig, g = this.g, sp = Math.hypot(R.vx, R.vy), kk = 1 - Math.exp(-30 * dt);
    let held = 0;
    for (const ft of this.ft) {
      const p = place && place(ft.i);
      if (!p) continue;
      held++;
      ft.x += (p.x - ft.x) * kk; ft.y += (p.y - ft.y) * kk; ft.u += (p.u - ft.u) * kk;
      ft.free = true; ft.held = true; ft.stance = true; ft.step = null;
    }
    const was = this.on;
    this.on = held < this.ft.length && (sp > g.min || (this.on && sp > g.min * 0.6));
    if (this.on) {
      // prompt: the first step lifts at once and is quick, so no foot is left far behind
      if (!was) {
        this.phase = g.prompt ? g.duty - 0.5 : 0; this.first = g.prompt || 0;
        // each foot starts from where it is, however the last walk ended
        for (const ft of this.ft) if (!ft.free) { ft.stance = true; ft.sx = ft.x; ft.sy = ft.y; }
      }
      this.first = Math.max(0, this.first - dt * 1.6);
      const stride = g.stride * AU + sp * g.ext, freq = sp / stride * (1 + this.first), stance = stride * g.duty;
      this.phase = (this.phase + freq * dt) % 1; this.freq = freq; this.amp = chase(this.amp, 1, 8, dt);
      const dx = R.vx / sp, dy = R.vy / sp;
      for (const ft of this.ft) {
        if (ft.held) { ft.held = false; continue; }
        if (ft.free) { ft.free = false; ft.stance = ft.u < 0.5; ft.sx = ft.x; ft.sy = ft.y; }
        ft.step = null;
        const p = (this.phase + 1 - g.off[ft.i]) % 1, h = this.home(ft.i);
        if (p < g.duty) {
          if (!ft.stance) { ft.stance = true; if (R.onStep) R.onStep(ft, sp); }
          ft.u = Math.max(0, ft.u - 400 * dt);
          const ex = ft.x - h.x, ey = ft.y - h.y, d = Math.hypot(ex, ey), m = g.reach * AU;
          if (d > m) { ft.x = h.x + ex / d * m; ft.y = h.y + ey / d * m; }
        } else {
          if (ft.stance) { ft.stance = false; ft.sx = ft.x; ft.sy = ft.y; }
          const k = (p - g.duty) / (1 - g.duty), left = (1 - k) * (1 - g.duty) / freq, e = smooth(k);
          ft.x = lerp(ft.sx, h.x + R.vx * left + dx * stance * 0.48, e);
          ft.y = lerp(ft.sy, h.y + R.vy * left + dy * stance * 0.48, e);
          ft.u = g.lift * (g.lifts ? g.lifts[ft.i] : 1) * AU * Math.sin(Math.PI * Math.min(1, k * 1.08));
        }
      }
      this.bob = chase(this.bob, -Math.cos(TAU * 2 * (this.phase - g.duty / 2)), 24, dt);
      this.sway = chase(this.sway, Math.sin(TAU * (this.phase - g.duty / 2)), 20, dt);
      return;
    }
    this.bob = chase(this.bob, 0, 12, dt); this.sway = chase(this.sway, 0, 12, dt); this.amp = chase(this.amp, 0, 8, dt);
    let best = null, be = 0, busy = false;
    for (const ft of this.ft) {
      if (ft.held) { ft.held = false; continue; }
      const h = this.home(ft.i);
      if (ft.free || ft.u > 0.5 && !ft.step) { ft.free = false; ft.stance = true; ft.step = { t: 0, dur: 0.11, lift: 0, fx: ft.x, fy: ft.y, fu: ft.u }; }
      const st = ft.step;
      if (st) {
        busy = true;
        st.t += dt;
        const k = clamp(st.t / st.dur, 0, 1), e = smooth(k);
        // if its stance changes while a foot is in the air, the foot bends toward the new place
        const ease = R.t && R.t.stand && st.tx !== undefined;
        st.tx = ease ? chase(st.tx, h.x, 16, dt) : h.x; st.ty = ease ? chase(st.ty, h.y, 16, dt) : h.y;
        ft.x = lerp(st.fx, st.tx, e); ft.y = lerp(st.fy, st.ty, e); ft.u = Math.sin(Math.PI * k) * st.lift + st.fu * (1 - e);
        if (k >= 1) { ft.step = null; ft.u = 0; if (st.lift && R.onStep) R.onStep(ft, 60); }
        continue;
      }
      const e = Math.hypot(ft.x - h.x, ft.y - h.y);
      if (e > be) { be = e; best = ft; }
    }
    if (busy || !best || be < g.trig * AU) return;
    // in its own stance (stand) it takes its time
    const easy = R.t && R.t.stand ? (R.t.hurry ? 1 : 1.9) : 1, dur = (be > g.trig * 2.4 * AU ? 0.09 : 0.15) * easy;
    for (const ft of this.ft) {
      const h = this.home(ft.i), group = Math.abs(g.off[ft.i] - g.off[best.i]) < 0.13;
      if (ft === best || (group && Math.hypot(ft.x - h.x, ft.y - h.y) > g.trig * 0.6 * AU)) ft.step = { t: 0, dur, lift: g.lift * 0.7 * AU, fx: ft.x, fy: ft.y, fu: 0 };
    }
  }
}

// ---------------------------------------------------------------- the shared part

function easePose(C, T, k) {
  for (const n in T) {
    const t = T[n], c = C[n];
    if (typeof t === 'number' && typeof c === 'number' && n !== 'k') C[n] = c + (t - c) * k;
    else if (t && typeof t === 'object' && !Array.isArray(t) && c) easePose(c, t, k);
    else C[n] = t && typeof t === 'object' && !Array.isArray(t) ? { ...t } : t;
  }
}

class MonRig {
  constructor(spec, x = 0, y = 0, ang = 0) {
    this.sp = spec; this.mon = true;
    this.fl = { x: 0, y: 0, vx: 0, vy: 0 };             // a blow shoves the body, which springs back
    this.drag = { x: 0, y: 0, u: 0, vx: 0, vy: 0, vu: 0 };   // what cloth and fur feel: behind the way it moves
    this.chains = {}; this.onStep = null;
    this.setup();
    this.reset(x, y, ang);
  }
  setup() {}
  pose(o) { return { ...this.sp.pose, ...o }; }

  reset(x, y, ang) {
    this.x = x; this.y = y; this.z = this.pz = 0; this.vx = this.vy = 0; this.ang = ang;
    this.time = rand(10); this.stretchV = 1;
    this.t = this.pose({}); this.c = {}; easePose(this.c, this.t, 1);
    Object.assign(this.drag, { x: 0, y: 0, u: 0, vx: 0, vy: 0, vu: 0 });
    for (const k in this.chains) this.chains[k].init = false;
    if (this.feet) this.feet.reset();
    this.J = this.P = null;
  }

  flinch(ang, amt) { this.fl.vx += Math.cos(ang) * amt; this.fl.vy += Math.sin(ang) * amt; }
  squash(v) { this.stretchV = 1 + (v - 1) * 0.3; }

  update(dt) {
    const prev = this.J, f = this.fl, W = this.drag, q = 0.0034;
    this.time += dt;
    easePose(this.c, this.t, 1 - Math.exp(-(this.sp.rate || 15) * this.t.k * dt));
    f.vx += (-190 * f.x - 19 * f.vx) * dt; f.vy += (-190 * f.y - 19 * f.vy) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    const vz = (this.z - this.pz) / dt; this.pz = this.z;
    const goal = { x: clamp(-this.vx * q, -1.6, 1.6), y: clamp(-this.vy * q, -1.6, 1.6), u: clamp(-vz * q, -1.4, 1.4) };
    for (const a of ['x', 'y', 'u']) { W['v' + a] += (150 * (goal[a] - W[a]) - 11 * W['v' + a]) * dt; W[a] += W['v' + a] * dt; }
    this.stretchV = chase(this.stretchV, 1, 14, dt);
    this.solve(dt);
    this.J.drag = { x: W.x, y: W.y, u: W.u };
    this.P = prev || this.J;
  }

  // The frame of the whole body, before anything bends.
  base() {
    const C = this.c, b = qframe(this.ang + (C.yaw || 0), C.tip || 0, C.roll || 0);
    return mframe(b.F, b.S, b.U);
  }
  // A point on the floor, from the feet's middle.
  floor(f, s, u = 0) {
    const c = Math.cos(this.ang), n = Math.sin(this.ang);
    return { x: this.x + (f * c - s * n) * AU, y: this.y + (f * n + s * c) * AU, u: this.z + u * AU };
  }

  lerpJ(a) {
    const P = this.P, J = this.J;
    if (!P || P === J || a >= 1) return J;
    const R = {};
    for (const k in J) {
      const v = J[k], p = P[k];
      if (Array.isArray(v)) R[k] = v.map((n, i) => (p && p[i] ? V.lerp(p[i], n, a) : n));
      else if (v && v.u !== undefined && p) R[k] = V.lerp(p, v, a);
      else R[k] = v;
    }
    return R;
  }

  // Puts a frame's three directions into the joints, under one letter.
  keep(J, n, fr) { J[n + 'F'] = fr.F; J[n + 'S'] = fr.S; J[n + 'U'] = fr.U; }
}

// ---------------------------------------------------------------- anything that stands up

// Channels: crouch, fwd (hips forward), lift; tip (whole body, + backward onto its back), roll, yaw;
// shift (hips to its right), hips (its right hip dropped), hyaw (hips turned to its right);
// lean, twist, side (the chest); head (+ up), turn (head to its right), tilt (head onto its right
// shoulder), jaw; hR and hL (hands, from
// the chest); wy, wp (the weapon's yaw and pitch, from the chest); lie (0 standing, 1 on the floor);
// a, b (whatever the kit wants).
// gnd: feet on the floor [[f, s, u] right, left]; legs: feet from the hips, the same way round;
// stand: where it steps its feet to when it isn't walking (hurry: 1 to catch itself quickly).
const BRUTE_POSE = {
  k: 1, crouch: 0, fwd: 0, lift: 0, tip: 0, roll: 0, yaw: 0, shift: 0, hips: 0, hyaw: 0, lean: 0.2, twist: 0, side: 0, head: 0, turn: 0, tilt: 0, jaw: 0,
  hR: { f: 5, s: 8, u: -10 }, hL: { f: 5, s: -8, u: -10 }, wy: 0, wp: 0, vy: 0, vp: 1.5, lie: 0, a: 0, b: 0, gnd: null, legs: null, stand: null, hurry: 0,
};
class Brute extends MonRig {
  setup() {
    const s = this.sp;
    this.feet = new Feet(this, [{ f: 0, s: s.stance || s.hipW }, { f: 0, s: -(s.stance || s.hipW) }], { off: [0, 0.5], duty: 0.6, reach: s.thigh + s.shin, ...s.gait });
    if (s.tail) this.chains.tail = mkChain(6, s.tail * AU);
  }

  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, b0 = this.base(), bob = this.feet.bob * (s.bob || 1);
    const root = { x: this.x, y: this.y, u: this.z };
    const hgt = lerp((s.hip - C.crouch + bob) * this.stretchV, s.lieH || 6, C.lie) + C.lift;
    const ca = Math.cos(this.ang), sa = Math.sin(this.ang);
    const O = { x: this.x + this.fl.x + (ca * C.fwd - sa * C.shift) * AU, y: this.y + this.fl.y + (sa * C.fwd + ca * C.shift) * AU, u: this.z + hgt * AU };
    const leg = s.thigh + s.shin, pel = C.hips || C.hyaw ? fturn(b0, 0, C.hyaw, C.hips) : b0, hip = i => pel.at(O, 0, (i ? -1 : 1) * s.hipW, -1);
    // where an ankle goes: once a foot is well behind its hip, the heel comes up off the floor
    const ankle = (i, h) => {
      const ft = this.feet.ft[i], a = (s.ankle || 1.5) * AU, p = { x: ft.x, y: ft.y, u: ft.u + a };
      if (!s.upright) return p;
      const back = ((h.x - ft.x) * ca + (h.y - ft.y) * sa) / AU / leg, k = smooth(clamp((back - 0.08) / 0.36, 0, 1));
      p.x += ca * k * leg * 0.06 * AU; p.y += sa * k * leg * 0.06 * AU; p.u += k * leg * 0.13 * AU;
      return p;
    };
    this.feet.update(dt, T.legs ? i => { const p = b0.at(O, T.legs[i][0], T.legs[i][1], T.legs[i][2]); p.u = Math.max(this.z * 0 + 0.5, p.u); return p; }
      : T.gnd ? i => this.floor(T.gnd[i][0], T.gnd[i][1], T.gnd[i][2] || 0)
        : T.lie > 0.4 ? i => { const p = b0.at(O, 2, i ? -s.hipW - 1 : s.hipW + 1, -leg * 0.86); p.u = Math.max(0.5, p.u); return p; } : null);
    // Upright bodies: the hips are as high as the pose asks, or as high as a nearly straight leg lets
    // them be, so they rise over each planted foot and sink between steps.
    let sag = 0;
    if (s.upright && !T.legs && C.lie < 0.05) {
      let top = Infinity;
      for (let i = 0; i < 2; i++) {
        const h = hip(i), a = ankle(i, h), most = leg * s.upright * AU, d = Math.hypot(a.x - h.x, a.y - h.y);
        top = Math.min(top, a.u + O.u - h.u + Math.sqrt(Math.max(most * most * 0.2, most * most - d * d)));
      }
      sag = clamp(O.u - top, 0, leg * (T.gnd ? 0.4 : 0.1) * AU);
    }
    if (s.upright) { this.sag = this.J ? chase(this.sag, sag, 26, dt) : sag; O.u -= this.sag; }
    const roll = this.feet.sway * (s.sway || 0.06), mid = fturn(b0, C.lean * 0.5, (C.twist + C.hyaw) * 0.5, (C.side + C.hips) * 0.5 + roll), ch = fturn(b0, C.lean, C.twist, C.side + roll * 0.5);
    const belly = mid.at(O, 0, 0, s.spine * 0.5), chest = ch.at(belly, 0, 0, s.spine * 0.5), neck = ch.at(chest, s.neckF || 0, 0, s.neckU || 2);
    // the head hangs off the chest, keeping some of its own level
    const hd = fturn(ch, -C.head - C.lean * (s.level === undefined ? 0.75 : s.level), C.turn - C.twist * 0.45, C.tilt);
    const head = hd.at(neck, s.headF || 0, 0, s.headU || 4);
    const J = { root, O, belly, chest, neck, head, jaw: C.jaw, ca: C.a, cb: C.b, lie: C.lie };
    this.keep(J, 'b', b0); this.keep(J, 'm', mid); this.keep(J, 'c', ch); this.keep(J, 'h', hd);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const sh = ch.at(chest, s.shF || 0, sd * s.shW, s.shU || 0), h = C['h' + k], to = ch.at(chest, h.f, h.s, h.u);
      const floor = this.z * 0 + 1;
      to.u = Math.max(floor, to.u);
      const el = s.elbow || [-0.5, 0.7, -0.6];
      const a = ik2(sh, to, s.upper * AU, s.fore * AU, vdir([ch.F, el[0]], [ch.S, sd * el[1]], [ch.U, el[2]]));
      J['a' + k] = [sh, a.mid, a.end];
    }
    const aim = (y, p) => vdir([ch.F, Math.cos(p) * Math.cos(y)], [ch.S, Math.cos(p) * Math.sin(y)], [ch.U, Math.sin(p)]);
    J.w = aim(C.wy, C.wp); J.v = aim(C.vy, C.vp);
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, hp = hip(i);
      const l = ik2(hp, ankle(i, hp), s.thigh * AU, s.shin * AU, vdir([b0.F, s.knee || 1], [b0.S, sd * 0.35], [b0.U, 0.25]));
      J['l' + i] = [hp, l.mid, l.end];
    }
    if (s.tail) {
      const base = b0.at(O, -(s.tailF || 4), 0, 1);
      J.tail = stepChain(this.chains.tail, base, vdir([b0.F, -0.85], [b0.U, -0.25 + C.b * 0.6], [b0.S, Math.sin(this.time * 4) * 0.3]), 10, 0.5, dt, 1);
    }
    this.J = J;
  }
}

// The way to point a weapon `len` art pixels long so that its tip just rests on the floor, off to one
// side (yaw, from the way the body faces): [wy, wp]. left: for the left hand.
function tipDown(R, yaw, len, left = false) {
  const J = R.J;
  if (!J) return [yaw, -0.7];
  const p = Math.asin(clamp(((left ? J.aL : J.aR)[2].u - R.z) / (len * AU), 0.05, 0.98)), F = J.cF, S = J.cS, U = J.cU;
  const d = vdir([J.bF, Math.cos(p) * Math.cos(yaw)], [J.bS, Math.cos(p) * Math.sin(yaw)], [J.bU, -Math.sin(p)]), on = v => d.x * v.x + d.y * v.y + d.u * v.u;
  return [Math.atan2(on(S), on(F)), Math.asin(clamp(on(U), -1, 1))];
}

// ---------------------------------------------------------------- eight legs

// Channels: crouch, lift, pitch, roll, yaw, abd (abdomen: + raised), abs (abdomen to the side), jaw,
// palp (feelers: 0 down, 1 up). hold: { leg: [f, s, u] from the body } for legs a pose lifts.
// legs: 'walk', or a whole set by name.
const ARACH_POSE = { k: 1, crouch: 0, fwd: 0, lift: 0, tip: 0, roll: 0, yaw: 0, abd: 0, abs: 0, jaw: 0, palp: 0, legs: 'walk', hold: null, a: 0 };
// each foot, out and up from its hip, in leg lengths
const ARACH_SETS = {
  leap: (a, sd, i) => [Math.cos(a) * 0.35 - 0.75, Math.sin(a) * 0.5, -0.35],
  drop: (a) => [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.35],
  reach: (a) => [Math.cos(a) * 0.9, Math.sin(a) * 0.9, -0.5],
  curl: (a) => [Math.cos(a) * 0.14, Math.sin(a) * 0.14, -0.42],
  flail: (a, sd, i, t) => [Math.cos(a) * 0.6 + Math.sin(t * 23 + i * 2.1) * 0.22, Math.sin(a) * 0.7, -0.25 + Math.cos(t * 26 + i * 1.7) * 0.3],
};
class Arach extends MonRig {
  setup() {
    const s = this.sp;
    // right legs front to back, then left
    this.angs = [0, 1, 2, 3, 0, 1, 2, 3].map((k, i) => (i < 4 ? 1 : -1) * (s.fan || [0.55, 1.15, 1.85, 2.55])[k]);
    const r = i => (s.span || [1, 0.85, 0.85, 1.05])[i % 4] * s.out;
    this.feet = new Feet(this, this.angs.map((a, i) => ({ f: Math.cos(a) * r(i), s: Math.sin(a) * r(i) })),
      { off: [0, 0.5, 0.06, 0.56, 0.5, 0, 0.56, 0.06], duty: 0.55, lift: s.out * 0.25, trig: s.out * 0.2, reach: s.out * 0.6, ...s.gait });
  }

  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, b0 = this.base(), L = s.femur + s.tibia;
    const root = { x: this.x, y: this.y, u: this.z };
    const hgt = Math.max(s.low || 3, (s.h - C.crouch + this.feet.bob * (s.bob || 0.5)) * this.stretchV) + C.lift;
    const O = { x: this.x + this.fl.x + Math.cos(this.ang) * C.fwd * AU, y: this.y + this.fl.y + Math.sin(this.ang) * C.fwd * AU, u: this.z + hgt * AU };
    const set = ARACH_SETS[T.legs];
    this.feet.update(dt, set || T.hold ? i => {
      const sd = i < 4 ? 1 : -1, a = this.angs[i];
      if (T.hold && T.hold[i]) { const h = T.hold[i]; return b0.at(O, h[0], h[1], h[2]); }
      if (!set) return null;
      const q = set(a, sd, i, this.time), p = b0.at(O, (Math.cos(a) * s.r * 0.6 + q[0] * L), Math.sin(a) * s.r + q[1] * L, q[2] * L);
      p.u = Math.max(0.5, p.u);
      return p;
    } : null);
    const ab = fturn(b0, C.abd, C.abs + Math.sin(this.time * 2.1) * 0.04, 0);
    const J = { root, O, jaw: C.jaw, palp: C.palp, ca: C.a, abd: ab.at(b0.at(O, -s.r * 0.8, 0, 0.5), -s.abR * 1.0, 0, s.abR * 0.3) };
    this.keep(J, 'b', b0); this.keep(J, 'a', ab);
    for (let i = 0; i < 8; i++) {
      const a = this.angs[i], ft = this.feet.ft[i], hp = b0.at(O, Math.cos(a) * s.r * 0.75, Math.sin(a) * s.r * 0.9, 0);
      const out = vdir([b0.F, Math.cos(a) * 0.5], [b0.S, Math.sin(a) * 0.5], [b0.U, 1.25]);
      const k = ik2(hp, { x: ft.x, y: ft.y, u: ft.u }, s.femur * AU, s.tibia * AU, out);
      J['l' + i] = [hp, k.mid, k.end];
    }
    this.J = J;
  }
}

// ---------------------------------------------------------------- wings

// Channels: lift, tip (nose up +), roll (bank), yaw; neck (+ raised), reach (neck stretched forward),
// turn, head (+ up), jaw; wing (how high the wings are held), amp (how far they beat), fold (0 spread,
// 1 closed), sweep (+ back); tail (+ up). beat: wing beats a second. legs: 'tuck', 'grab' or 'walk'.
const DRAKE_POSE = { k: 1, crouch: 0, fwd: 0, lift: 0, tip: 0, roll: 0, yaw: 0, neck: 0, reach: 0, turn: 0, head: 0, jaw: 0, wing: 0.2, amp: 0.7, fold: 0, sweep: 0, tail: 0, beat: 2.4, legs: 'tuck', a: 0 };
class Drake extends MonRig {
  setup() {
    const s = this.sp;
    this.feet = new Feet(this, [{ f: 0, s: s.hipW }, { f: 0, s: -s.hipW }], { off: [0, 0.5], stride: 16, lift: 4, reach: s.thigh + s.shin, trig: 3 });
    this.chains.tail = mkChain(8, s.tail * AU);
    this.flap = 0;
  }

  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, b0 = this.base();
    const root = { x: this.x, y: this.y, u: this.z }, was = Math.sin(this.flap * TAU);
    this.flap = (this.flap + C.beat * dt) % 1;
    const beat = Math.sin(this.flap * TAU), open = 1 - C.fold;
    if (this.onBeat && was > 0 && beat <= 0 && C.amp * open > 0.4) this.onBeat();
    // the body is pushed up by each downstroke
    const hgt = (s.hip - C.crouch) * this.stretchV + C.lift - beat * C.amp * open * (s.bob || 2);
    const O = { x: this.x + this.fl.x + Math.cos(this.ang) * C.fwd * AU, y: this.y + this.fl.y + Math.sin(this.ang) * C.fwd * AU, u: this.z + Math.max(3, hgt) * AU };
    this.feet.update(dt, T.legs === 'walk' ? null : i => b0.at(O, T.legs === 'grab' ? 9 : -s.len * 0.5 - 2, (i ? -1 : 1) * (s.hipW + 0.5), T.legs === 'grab' ? -8 : -5));
    const chest = b0.at(O, s.len * 0.5, 0, s.len * 0.12), hips = b0.at(O, -s.len * 0.5, 0, 0);
    // the neck curves up out of the chest, then the head levels off
    const nk = []; let p = b0.at(chest, 1.5, 0, 1.5), a = 0.75 + C.neck - C.reach * 0.75;
    for (let i = 0; i < 4; i++) { nk.push(p); const nf = fturn(b0, -a, C.turn * (i + 1) / 5); p = nf.at(p, s.neck, 0, 0); a -= 0.14 + C.neck * 0.12; }
    const hd = fturn(b0, -C.head - C.tip * -0.4, C.turn);
    const J = { root, O, chest, hips, neck: nk, head: p, jaw: C.jaw, ca: C.a, open };
    this.keep(J, 'b', b0); this.keep(J, 'h', hd);
    // each wing: shoulder, elbow, wrist, then the tips of its four fingers
    const up = C.wing + beat * C.amp, lag = C.wing + Math.sin(this.flap * TAU - 0.9) * C.amp;
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const dir = (e, w) => vdir([b0.S, sd * Math.cos(e) * Math.cos(w)], [b0.F, -Math.cos(e) * Math.sin(w)], [b0.U, Math.sin(e) + Math.max(0, Math.sin(w)) * 0.1 * open]);
      const m = (o, c) => lerp(c, o, open), go = (q, e, w, l) => { const d = dir(e, w); return { x: q.x + d.x * l * AU, y: q.y + d.y * l * AU, u: q.u + d.u * l * AU }; };
      const sh = b0.at(chest, -1, sd * 2.5, 2.5), sw = C.sweep;
      const el = go(sh, m(up * 0.9 + 0.2, 0.75), m(0.3 + sw * 0.6, 1.25), s.arm), wr = go(el, m(lerp(up, lag, 0.5) * 0.8 + 0.1, -0.55), m(-0.5 + sw, -0.5), s.fore);
      J['w' + k] = [sh, el, wr, ...[0.12, 0.62, 1.12, 1.6].map((w, i) => go(wr, m(lag * (0.75 - i * 0.12) - 0.05, -0.2 - i * 0.05), m(w + sw * 0.7, 1.5 + i * 0.05), s.fin * [1, 0.92, 0.8, 0.66][i] * m(1, 0.85)))];
    }
    for (let i = 0; i < 2; i++) {
      const ft = this.feet.ft[i], sd = i ? -1 : 1, hp = b0.at(hips, 1, sd * s.hipW, -1);
      const l = ik2(hp, { x: ft.x, y: ft.y, u: Math.max(1.5, ft.u + 1.5 * AU) }, s.thigh * AU, s.shin * AU, vdir([b0.F, T.legs === 'walk' ? 1 : -0.2], [b0.S, sd * 0.3], [b0.U, 0.4]));
      J['l' + i] = [hp, l.mid, l.end];
    }
    J.tail = stepChain(this.chains.tail, b0.at(hips, -2, 0, 0.5), vdir([b0.F, -0.95], [b0.U, C.tail], [b0.S, Math.sin(this.time * 3.2) * 0.16]), 9, 0.5, dt, 1.5);
    this.J = J;
  }
}

// ---------------------------------------------------------------- a serpent out of dark water

// Its body follows its head along a path: up out of the pool and swaying, or over in an arc from one
// pool to the next. Everything below the floor is hidden.
// Channels: rise (how much of it is out), fwd (how far it leans out), bend (the S in its neck), sway,
// head (+ up), turn, jaw, fin (the crest: 0 flat, 1 raised), lie (1: fallen along the floor).
const EEL_POSE = { k: 1, rise: 46, fwd: 5, bend: 7, sway: 0, head: 0.14, turn: 0, jaw: 0, fin: 0.3, lie: 0, a: 0 };
class Eel extends MonRig {
  setup() { this.pts = null; this.arc = null; }
  reset(x, y, ang) { super.reset(x, y, ang); this.pts = null; this.arc = null; }

  solve(dt) {
    const C = this.c, s = this.sp, N = s.n, up = { x: 0, y: 0, u: 1 };
    const root = { x: this.x, y: this.y, u: 0 }, ca = Math.cos(this.ang), sa = Math.sin(this.ang);
    const path = [];
    let hd;                                  // how far along the path its head is
    if (this.arc) {
      // over: from pool A to pool B, h high, k of the way through
      const { A, B, h, k } = this.arc, n = 26;
      path.push({ x: A.x, y: A.y, u: -260 });
      for (let i = 0; i <= n; i++) { const q = i / n; path.push({ x: lerp(A.x, B.x, q), y: lerp(A.y, B.y, q), u: Math.sin(Math.PI * q) * h - 2 }); }
      path.push({ x: B.x, y: B.y, u: -400 });
    } else {
      const ox = this.x + this.fl.x * 0.4, oy = this.y + this.fl.y * 0.4;
      const P = (f, sd, u) => ({ x: ox + (f * ca - sd * sa) * AU, y: oy + (f * sa + sd * ca) * AU, u: u * AU });
      path.push({ x: this.x, y: this.y, u: -260 });
      const n = 22, w = this.time;
      for (let i = 0; i <= n; i++) {
        const q = i / n, stand = P(C.fwd * q * q - Math.sin(q * Math.PI * 1.25) * C.bend, Math.sin(q * 3.2 + w * 1.7) * 2.2 * q + C.sway * q * q, C.rise * (q < 0.85 ? q : 0.85 + (q - 0.85) * 0.75) - 2);
        const flat = P(q * N * s.seg * 0.62 - 6, Math.sin(q * 6 + 0.6) * 9 * (1 - q * 0.4), s.r * 0.75);
        path.push(V.lerp(stand, flat, smooth(clamp(C.lie * 1.25 - (1 - q) * 0.25, 0, 1))));
      }
    }
    const D = [0];
    for (let i = 1; i < path.length; i++) D.push(D[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y, path[i].u - path[i - 1].u));
    const total = D[D.length - 1];
    if (this.arc) { const a = D[1], b = D[D.length - 2], body = N * s.seg * AU; hd = a + (b - a + body * 1.05) * this.arc.k; } else hd = total;
    const at = d => {
      d = clamp(d, 0, total);
      let i = 1; while (i < D.length - 1 && D[i] < d) i++;
      return V.lerp(path[i - 1], path[i], (d - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1]));
    };
    const goal = []; for (let i = 0; i < N; i++) goal.push(at(hd - i * s.seg * AU));
    if (!this.pts) this.pts = goal.map(p => ({ ...p }));
    const kk = this.arc ? 1 : 1 - Math.exp(-(22 * this.t.k) * dt);
    this.pts.forEach((p, i) => { for (const a of ['x', 'y', 'u']) p[a] += (goal[i][a] - p[a]) * kk; });
    const pt = this.pts, h = pt[0], nx = pt[1];
    let F;
    if (this.arc) { const q = at(hd + 6), l = Math.hypot(q.x - h.x, q.y - h.y, q.u - h.u) || 1; F = l > 1 ? { x: (q.x - h.x) / l, y: (q.y - h.y) / l, u: (q.u - h.u) / l } : { x: ca * 0.3, y: sa * 0.3, u: -0.95 }; } else F = { x: ca, y: sa, u: 0 };
    const fl = Math.hypot(F.x, F.y), yaw = fl > 0.15 ? Math.atan2(F.y, F.x) : this.ang, q = qframe(yaw, this.arc ? Math.atan2(F.u, fl) : 0, 0);
    const hf = fturn(mframe(q.F, q.S, q.U), -C.head, C.turn);
    const J = { root, pts: pt.map(p => ({ ...p })), head: hf.at(h, 1, 0, 1), nk: { ...nx }, jaw: C.jaw, fin: C.fin, ca: C.a, lie: C.lie, O: { ...pt[Math.min(N - 1, 4)] }, up };
    this.keep(J, 'h', hf);
    this.J = J;
  }
}
