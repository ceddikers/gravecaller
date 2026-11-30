'use strict';
// Quadruped rig: wolves, their shadows and, from milestone 3, Ashfang.
//
// Same idea as the biped: pose channels that the rig chases, feet that are real points on the floor,
// two-bone IK for the legs, a verlet chain for the tail. A spine from hip to shoulder flexes in the
// gallop; the head is carried by the body and turns toward its target from there, and the shoulders
// go with it when it thrusts, draws back or shakes; ears flatten when the animal commits.
//
// It turns the way an animal does. The shoulders go first and the spine bends after them, then the
// hips swing round and straighten it out; it leans into a turn on the run, and lifts its front feet
// round when it turns on the spot. `ang` is where the fight says it faces; `yaw` is the body.
//
// Gaits are chosen by speed (walk, trot, gallop), each with its real footfall order. Each foot
// spends `duty` of the cycle planted and the rest swinging to where it will land, so feet never
// slide. Leg order everywhere: 0 left front, 1 right front, 2 left hind, 3 right hind.

const QB = {
  // legs are a little longer than the body is high, so a planted foot always stays within reach
  hipH: 18.5, shH: 20, len: 24, thigh: 11, shin: 10.5, met: 6.5, upper: 11, fore: 10.5, past: 3,
  hipW: 5, shW: 5, neck: 9.5, headR: 6.2, snout: 11, earL: 7.5,
};

const GAITS = {
  // off: when each foot lands, as a fraction of the stride. stride: ground covered per cycle at size 1.
  walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62, stride: 34, bob: 0.5, lift: 3.5 },
  trot: { off: [0, 0.5, 0.5, 0], duty: 0.46, stride: 46, bob: 1.1, lift: 5 },
  gallop: { off: [0.55, 0.43, 0, 0.1], duty: 0.3, stride: 74, bob: 2.4, lift: 7 },
};

const QLEGS_SIDE = [-1, 1, -1, 1];
const QLEGS_FRONT = [true, true, false, false];

// Leg placements in the body frame when the feet are not walking: offsets from each leg's root
// as (f, s, u), [front, hind]. s is mirrored per side.
const QLEGS = {
  air: [{ f: 5, s: -0.5, u: -13 }, { f: -2, s: 0.5, u: -13 }],
  lunge: [{ f: 13, s: 0, u: -8 }, { f: -13, s: 0, u: -8 }],
  lie: [{ f: 7, s: 1, u: -17 }, { f: -5, s: 1, u: -16 }],
  // a leap, in order: springing off the hind legs, stretched out, reaching for the ground
  spring: [{ f: 5, s: 0, u: -9 }, { f: -12, s: 0, u: -15 }],
  reach: [{ f: 14, s: 0.5, u: -13 }, { f: -13, s: 0, u: -5 }],
  // up on the hind legs; and a kick, with the weight on the front ones
  rear: [{ f: 8, s: 0, u: -9 }, { f: -3, s: 1.5, u: -21 }],
  buck: [{ f: 1, s: 1, u: -22 }, { f: -20, s: 0.5, u: -4 }],
  // hanging on a wall by all four feet
  cling: [{ f: 9, s: 3, u: -12 }, { f: 2, s: 3.5, u: -15 }],
  // thrown through the air, legs clawing (they kick, see _feetCore)
  flail: [{ f: 6, s: 1.5, u: -13 }, { f: -4, s: 1.5, u: -14 }],
  fold: [{ f: 6, s: 2.5, u: -7 }, { f: 4, s: 2.5, u: -6 }],
};

function qpose(o) {
  return Object.assign({
    crouch: 0, pitch: 0, roll: 0, jaw: 0, headPitch: 0, headYaw: 0, ears: 0, tail: 0.25,
    stretch: 1, legs: 'walk', k: 1,
    arch: 0,      // spine: + humps the back, − hollows it
    neck: 0,      // the head: + thrusts forward, − draws back
    bristle: 0,   // hackles: 0 flat, 1 standing on end
  }, o);
}

// A frame turned by yaw, pitched (nose up +), then rolled about its forward axis (+ lifts the right
// side). at(o, f, s, u) is the point at those local offsets from o.
function qframe(yaw, pitch, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const F = { x: cy * cp, y: sy * cp, u: sp };
  const S0 = { x: -sy, y: cy, u: 0 };
  const U0 = { x: F.y * S0.u - F.u * S0.y, y: F.u * S0.x - F.x * S0.u, u: F.x * S0.y - F.y * S0.x };
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const S = { x: S0.x * cr + U0.x * sr, y: S0.y * cr + U0.y * sr, u: S0.u * cr + U0.u * sr };
  const U = { x: U0.x * cr - S0.x * sr, y: U0.y * cr - S0.y * sr, u: U0.u * cr - S0.u * sr };
  return {
    F, S, U,
    at(o, f, s, u) {
      return { x: o.x + F.x * f + S.x * s + U.x * u, y: o.y + F.y * f + S.y * s + U.y * u, u: o.u + F.u * f + S.u * s + U.u * u };
    },
  };
}

class Quad {
  constructor(size = 1, x = 0, y = 0, ang = 0) {
    this.sc = size;
    this.t = qpose();
    this.tail = mkChain(5, 3.9 * size);
    this.fl = { x: 0, y: 0, vx: 0, vy: 0 };   // flinch: the body is shoved and springs back
    this.nod = { x: 0, v: 0 };                 // head jerk
    this.fur = { x: 0, y: 0, u: 0, vx: 0, vy: 0, vu: 0 };   // the coat lags behind the body and overshoots
    this.onStep = null;
    this.snap = false;
    this.lookAt = null;
    this.reset(x, y, ang);
  }

  reset(x, y, ang) {
    this.x = x; this.y = y; this.z = 0; this.vx = 0; this.vy = 0; this.ang = this.yaw = ang; this.look = 0;
    this.w = this.bend = this.lean = this.rear = 0;
    this.phase = 0; this.gait = null; this.bob = 0; this.flex = 0; this.rock = 0; this.time = rand(10);
    this.stretchV = 1; this.gArch = 0; this.pz = 0; Object.assign(this.fur, { x: 0, y: 0, u: 0, vx: 0, vy: 0, vu: 0 });
    this.c = { ...this.t };
    this.feet = [0, 1, 2, 3].map(i => { const g = this._rootGround(i); return { i, x: g.x, y: g.y, u: 0, stance: true, sx: g.x, sy: g.y, step: null, free: false }; });
    this.tail.init = false; this.J = null; this.P = null;
  }

  flinch(ang, amt) {
    this.fl.vx += Math.cos(ang) * amt; this.fl.vy += Math.sin(ang) * amt;
    this.nod.v -= amt * 0.012;
  }
  // A landing dips the body a little; never a cartoon squash, which reads as the body stretching.
  squash(v) { this.stretchV = 1 + (v - 1) * 0.3; }

  update(dt) {
    const prev = this.J;
    this.time += dt;
    const T = this.t, C = this.c, k = this.snap ? 1 : 1 - Math.exp(-14 * T.k * dt);
    for (const n of ['crouch', 'pitch', 'roll', 'jaw', 'headPitch', 'headYaw', 'ears', 'tail', 'stretch', 'arch', 'neck', 'bristle']) C[n] += (T[n] - C[n]) * k;
    C.legs = T.legs; C.k = T.k;
    const f = this.fl;
    f.vx += (-190 * f.x - 17 * f.vx) * dt; f.vy += (-190 * f.y - 17 * f.vy) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    spring(this.nod, 190, 19, dt);   // settles with the body's own flinch
    // fur streams back from the way the body moves, then swings past when it stops
    const W = this.fur, q = 0.0034, vz = dt > 0 ? (this.z - this.pz) / dt : 0;
    this.pz = this.z;
    const goal = { x: clamp(-this.vx * q, -1.6, 1.6), y: clamp(-this.vy * q, -1.6, 1.6), u: clamp(-vz * q, -1.4, 1.4) };
    for (const a of ['x', 'y', 'u']) { W['v' + a] += (170 * (goal[a] - W[a]) - 11 * W['v' + a]) * dt; W[a] += W['v' + a] * dt; }
    this.stretchV = chase(this.stretchV, 1, 14, dt);
    this._turn(dt);
    // Where it looks is an angle from the body. The body carries the head, so it goes wherever the
    // body goes, a little ahead of it in a turn, and eases toward its prey from there. Prey behind it
    // is not followed: the head would whip from one shoulder to the other.
    const to = this.lookAt === null ? 0 : angDiff(this.yaw, this.lookAt);
    const want = clamp(clamp(to, -0.7, 0.7) * clamp((2.6 - Math.abs(to)) / 1.1, 0, 1) + clamp(this.w * 0.05, -0.28, 0.28), -0.8, 0.8);
    this.look += clamp((want - this.look) * (1 - Math.exp(-8 * dt)), -4.5 * dt, 4.5 * dt);
    this._feet(dt);
    this._solve();
    const J = this.J;
    J.tail = stepChain(this.tail, J.tailBase, J.tailDir, 10, 0.45, dt, 0.8);
    this.P = prev || this.J;
  }

  _turn(dt) {
    const d = angDiff(this.yaw, this.ang), go = this.snap ? d : d * (1 - Math.exp(-24 * dt));
    this.yaw += go;
    this.w += (clamp(dt > 0 ? go / dt : 0, -9, 9) - this.w) * (1 - Math.exp(-16 * dt));
    const walk = this.c.legs === 'walk', sp = Math.hypot(this.vx, this.vy), run = clamp(sp / (140 * this.sc), 0, 1);
    this.bend += (clamp(this.w * (walk ? 0.13 : 0.05), -0.75, 0.75) - this.bend) * (1 - Math.exp(-11 * dt));
    // on the run it banks; standing, it rises a little to bring its front feet round
    this.lean = chase(this.lean, walk ? -clamp(this.w * run * 0.075, -0.26, 0.26) : 0, 9, dt);
    this.rear = chase(this.rear, walk ? clamp((Math.abs(this.w) - 1.5) * 0.035, 0, 0.15) * (1 - run) : 0, 12, dt);
  }

  lerpJ(a) {
    const P = this.P, J = this.J;
    if (!P || P === J || a >= 1) return J;
    const R = {};
    for (const k in J) {
      const v = J[k], p = P[k];
      if (Array.isArray(v)) R[k] = v.map((n, i) => (p && p[i] ? V.lerp(p[i], n, a) : n));
      else if (v && typeof v === 'object') R[k] = p ? V.lerp(p, v, a) : v;
      else R[k] = v;
    }
    return R;
  }

  _rootGround(i) {
    const s = this.sc, f = (QLEGS_FRONT[i] ? 1 : -1) * QB.len / 2 * s;
    const w = QLEGS_SIDE[i] * (QLEGS_FRONT[i] ? QB.shW : QB.hipW) * s * 1.1;
    // along the bent spine, then out to the side of that end of it
    const end = this.yaw + (f > 0 ? 1 : -1) * this.bend / 4, side = this.yaw + (f > 0 ? 1 : -1) * this.bend / 2;
    return { x: this.x + f * Math.cos(end) - w * Math.sin(side), y: this.y + f * Math.sin(end) + w * Math.cos(side) };
  }

  _body() {
    const C = this.c, s = this.sc;
    const pitch = C.pitch + this.rock + this.rear, roll = C.roll + this.lean, at = k => qframe(this.yaw + this.bend * k, pitch, roll);
    const fr = at(0), frS = at(0.5), frH = at(-0.5);
    const h = ((QB.hipH + QB.shH) / 2 - C.crouch + this.bob) * s * this.stretchV;
    const O = { x: this.x + this.fl.x, y: this.y + this.fl.y, u: this.z + h };
    // the spine bends a little in a gallop or a leap but never grows: proportions stay true
    const hl = QB.len / 2 * s * clamp(C.stretch, 0.95, 1.04) * (1 + this.flex);
    // the shoulders follow the head: forward and back with the neck, and across as it turns
    const yaw = Math.sin(this.look + C.headYaw);
    return { fr, frS, frH, O, s, out: -Math.sin(this.bend / 4) * hl,
      hip: at(-0.25).at(O, -hl, 0, -0.8 * s), sho: at(0.25).at(O, hl + C.neck * 1.1 * s, yaw * 1.7 * s, 0.8 * s) };
  }

  _legRoot(B, i) {
    const s = B.s, sd = QLEGS_SIDE[i];
    return QLEGS_FRONT[i] ? B.frS.at(B.sho, 0, sd * QB.shW * s, -2 * s) : B.frH.at(B.hip, 0, sd * QB.hipW * s, -1 * s);
  }

  _fade(dt) {
    this.bob = chase(this.bob, 0, 12, dt);
    this.flex = chase(this.flex, 0, 12, dt);
    this.rock = chase(this.rock, 0, 12, dt);
    this.gArch = chase(this.gArch, 0, 12, dt);
  }

  // paw: { i, back, lift } drives one foot by hand (a scrape before a charge), relative to where it
  // would stand
  _feet(dt) {
    this._feetCore(dt);
    // Every foot on the ground stays inside what its leg can reach from where the hip or shoulder
    // really is this step (height included), so a leg is never drawn stretched.
    if (this.c.legs === 'walk') {
      const B = this._body(), s = this.sc;
      for (const ft of this.feet) {
        const front = QLEGS_FRONT[ft.i], root = this._legRoot(B, ft.i);
        const reach = (front ? QB.upper + QB.fore : QB.thigh + QB.shin) * s * 0.97;
        const vert = root.u - (ft.u + (front ? QB.past : QB.met) * s);
        const maxH = Math.sqrt(Math.max(0, reach * reach - vert * vert));
        const ex = ft.x - root.x, ey = ft.y - root.y, d = Math.hypot(ex, ey);
        if (d > maxH) { ft.x = root.x + ex / d * maxH; ft.y = root.y + ey / d * maxH; }
      }
    }
    if (this.paw) {
      const ft = this.feet[this.paw.i], g = this._rootGround(ft.i);
      const c = Math.cos(this.yaw), n = Math.sin(this.yaw);
      ft.x = g.x - c * this.paw.back * this.sc; ft.y = g.y - n * this.paw.back * this.sc; ft.u = this.paw.lift * this.sc;
      ft.stance = true; ft.step = null;
    }
  }

  _feetCore(dt) {
    const C = this.c, s = this.sc;

    // Not walking: the legs are placed in the body frame (leaping, airborne, lying, folded).
    if (C.legs !== 'walk') {
      const B = this._body(), set = QLEGS[C.legs] || QLEGS.air;
      const kk = this.snap ? 1 : 1 - Math.exp(-24 * dt);
      for (const ft of this.feet) {
        const o = set[QLEGS_FRONT[ft.i] ? 0 : 1], sd = QLEGS_SIDE[ft.i];
        // legs in the air never hang still: thrown, they thrash
        const kick = C.legs === 'flail' ? Math.sin(this.time * 24 + ft.i * 1.9) * 5 : C.legs === 'lie' && C.k > 1.2 ? Math.sin(this.time * 19 + ft.i * 2.3) * 3 : 0;
        const t = (QLEGS_FRONT[ft.i] ? B.frS : B.frH).at(this._legRoot(B, ft.i), (o.f + kick) * s, o.s * sd * s, (o.u + Math.abs(kick) * 0.4) * s);
        ft.x += (t.x - ft.x) * kk; ft.y += (t.y - ft.y) * kk; ft.u += (Math.max(0, t.u) - ft.u) * kk;
        ft.free = true; ft.stance = true; ft.step = null;
      }
      this.gait = null;
      this._fade(dt);
      return;
    }

    const sp = Math.hypot(this.vx, this.vy), rel = sp / s;
    if (rel > 22 || (this.gait && rel > 12)) {
      const want = rel < 75 ? 'walk' : rel < 170 ? 'trot' : 'gallop';
      if (!this.gait) { this.gait = want; this.phase = 0.5; }
      else if (want !== this.gait) {
        const g = this.gait;
        if ((g === 'walk' && rel > 88) || (g === 'trot' && (rel < 62 || rel > 185)) || (g === 'gallop' && rel < 150)) this.gait = want;
      }
      this._gaitStep(dt, sp);
      return;
    }
    if (this.gait) {
      this.gait = null;
      for (const ft of this.feet) if (ft.u > 0.3) ft.step = { t: 0, dur: 0.09, lift: 0, fx: ft.x, fy: ft.y, fu: ft.u };
    }
    this._fade(dt);

    // Standing: re-plant the feet that have been left behind, in diagonal pairs, and quickly when
    // the body has swung right round.
    for (const ft of this.feet) {
      if (ft.free) {
        ft.free = false;
        ft.step = { t: 0, dur: 0.12, lift: 0, fx: ft.x, fy: ft.y, fu: ft.u };
      }
      const st = ft.step;
      if (!st) continue;
      st.t += dt;
      const k = clamp(st.t / st.dur, 0, 1), e = smooth(k), id = this._rootGround(ft.i);
      ft.x = lerp(st.fx, id.x, e); ft.y = lerp(st.fy, id.y, e);
      ft.u = Math.sin(Math.PI * k) * st.lift + st.fu * (1 - e);
      if (k >= 1) { ft.step = null; ft.u = 0; }
    }
    if (this.feet.some(f => f.step)) return;
    let best = null, be = 0;
    for (const ft of this.feet) {
      const e = dist(ft, this._rootGround(ft.i));
      if (e > be) { be = e; best = ft; }
    }
    if (!best || be <= 4.5 * s) return;
    const quick = Math.abs(this.w) > 2.5, dur = be > 10 * s || quick ? 0.075 : 0.12;
    // turning on the spot, the front pair goes round together, then the hind pair
    for (const ft of quick ? this.feet.filter(q => QLEGS_FRONT[q.i] === QLEGS_FRONT[best.i]) : [best, this.feet[3 - best.i]]) {
      if (ft === best || dist(ft, this._rootGround(ft.i)) > 3 * s) ft.step = { t: 0, dur, lift: (quick ? 4.5 : 3) * s, fx: ft.x, fy: ft.y, fu: 0 };
    }
  }

  _gaitStep(dt, sp) {
    const G_ = GAITS[this.gait], s = this.sc;
    const stride = G_.stride * s, freq = sp / stride, duty = G_.duty, stance = stride * duty;
    this.phase = (this.phase + freq * dt) % 1;
    const dx = this.vx / sp, dy = this.vy / sp;
    for (const ft of this.feet) {
      if (ft.free) { ft.free = false; ft.stance = ft.u < 0.5; ft.sx = ft.x; ft.sy = ft.y; }
      ft.step = null;
      const p = (this.phase + 1 - G_.off[ft.i]) % 1;   // 0: this foot lands
      const g = this._rootGround(ft.i);
      if (p < duty) {
        if (!ft.stance) { ft.stance = true; if (this.onStep) this.onStep(ft, sp); }
        ft.u = Math.max(0, ft.u - 260 * s * dt);        // a foot caught mid-air by a gait change sets down fast
        const ex = ft.x - g.x, ey = ft.y - g.y, d = Math.hypot(ex, ey), maxR = 17 * s;
        if (d > maxR) { ft.x = g.x + ex / d * maxR; ft.y = g.y + ey / d * maxR; }
      } else {
        if (ft.stance) { ft.stance = false; ft.sx = ft.x; ft.sy = ft.y; }
        const k = (p - duty) / (1 - duty);
        const left = (1 - k) * (1 - duty) / freq;
        // lands a little short of half the stance ahead, so the planted foot never ends far behind
        // (and round the turn it is making)
        const q = clamp(this.w * left * 0.8, -0.6, 0.6), gx = g.x - this.x, gy = g.y - this.y, cq = Math.cos(q), sq = Math.sin(q);
        const tx = this.x + gx * cq - gy * sq + this.vx * left + dx * stance * 0.45, ty = this.y + gx * sq + gy * cq + this.vy * left + dy * stance * 0.45;
        const e = smooth(k);
        ft.x = lerp(ft.sx, tx, e); ft.y = lerp(ft.sy, ty, e);
        ft.u = G_.lift * s * Math.sin(Math.PI * Math.min(1, k * 1.1));
      }
    }
    const gk = this.gait === 'gallop' ? 1 : 0;
    // Walk and trot dip as feet take the weight; the gallop rises once, in the gathered suspension.
    const bobT = gk ? G_.bob * Math.sin(TAU * (this.phase - 0.72)) : -G_.bob * Math.cos(TAU * 2 * (this.phase - duty / 2));
    this.bob = chase(this.bob, bobT, 25, dt);
    // Gallop: the spine gathers as the hind legs reach under and stretches as the front legs reach out.
    this.flex = chase(this.flex, gk * 0.07 * Math.cos(TAU * (this.phase - 0.5)), 25, dt);
    // and the back humps as it gathers, then hollows as it reaches
    this.gArch = chase(this.gArch, gk * -3.4 * Math.cos(TAU * (this.phase - 0.5)), 25, dt);
    this.rock = chase(this.rock, gk * -0.16 * Math.sin(TAU * (this.phase - 0.2)), 25, dt);
  }

  _solve() {
    const C = this.c, B = this._body(), s = B.s, fr = B.fr;
    const up = { x: 0, y: 0, u: 1 };
    // If a leg can't quite reach, the paw moves with the end of the leg: it may lift off the floor
    // a little, but the lower leg is never drawn stretched.
    const attach = (paw, end, aim) => ({ x: paw.x + end.x - aim.x, y: paw.y + end.y - aim.y, u: paw.u + end.u - aim.u });
    const J = {
      root: { x: this.x, y: this.y, u: this.z }, O: B.O, hip: B.hip, sho: B.sho,
      mid: fr.at(B.O, 0, 0, 1.4 * s), chest: fr.at(B.sho, 1.5 * s, 0, -3.6 * s), belly: fr.at(B.O, 0, 0, -3 * s),
      up: { ...fr.U }, fwd: { ...fr.F }, look: this.look + C.headYaw, yaw: this.yaw,
      // the shoulders' and the hips' own directions, and how far the middle of the spine bows out
      upS: { ...B.frS.U }, fwdS: { ...B.frS.F }, upH: { ...B.frH.U }, fwdH: { ...B.frH.F }, curve: { x: fr.S.x * B.out, y: fr.S.y * B.out, u: fr.S.u * B.out }, coat: { x: this.fur.x, y: this.fur.y, u: this.fur.u }, bend: { x: C.arch + this.gArch, y: C.bristle, u: 0 },
    };
    for (let i = 0; i < 4; i++) {
      const ft = this.feet[i], root = this._legRoot(B, i), fr = QLEGS_FRONT[i] ? B.frS : B.frH, lowUp = ft.free ? fr.U : up;
      const paw = { x: ft.x, y: ft.y, u: ft.u };
      if (QLEGS_FRONT[i]) {
        const wrist = { x: paw.x + lowUp.x * QB.past * s, y: paw.y + lowUp.y * QB.past * s, u: paw.u + lowUp.u * QB.past * s };
        const pole = { x: -fr.F.x, y: -fr.F.y, u: -fr.F.u };       // elbow points back
        const k = ik2(root, wrist, QB.upper * s, QB.fore * s, pole);
        J['lg' + i] = [root, k.mid, k.end, attach(paw, k.end, wrist)];
        J['lg' + i].over = Math.hypot(k.end.x - wrist.x, k.end.y - wrist.y, k.end.u - wrist.u);
      } else {
        const hock = {
          x: paw.x + lowUp.x * QB.met * s - fr.F.x * 2 * s, y: paw.y + lowUp.y * QB.met * s - fr.F.y * 2 * s,
          u: paw.u + lowUp.u * QB.met * s - fr.F.u * 2 * s,
        };
        const k = ik2(root, hock, QB.thigh * s, QB.shin * s, fr.F);  // stifle forward, hock back
        J['lg' + i] = [root, k.mid, k.end, attach(paw, k.end, hock)];
        J['lg' + i].over = Math.hypot(k.end.x - hock.x, k.end.y - hock.y, k.end.u - hock.u);
      }
    }

    // neck and head: the head turns toward lookAt on its own, up to about 55° from the body
    const look = this.look + C.headYaw, roll = C.roll + this.lean * 0.5;
    const hy = this.yaw + this.bend / 2 + look;
    const neckBase = B.frS.at(B.sho, 2.5 * s, Math.sin(look) * 0.8 * s, (3 + C.headPitch * 0.7) * s);
    const np = 0.62 + C.headPitch * 0.5 + C.pitch - this.rock * 0.6 + this.nod.x;
    const head = qframe(this.yaw + this.bend / 2 + look * 0.6, np, roll).at(neckBase, QB.neck * s * (1 + C.neck * 0.45), 0, 0);
    const sp = -0.2 + C.headPitch * 1.1 + C.pitch * 0.5 + this.nod.x * 2;
    const sf = qframe(hy, sp, roll);
    const hinge = sf.at(head, 1.5 * s, 0, -2.6 * s);
    const jf = qframe(hy, sp - C.jaw * 0.75, roll);
    Object.assign(J, {
      neckBase, head, hinge, faceF: { ...sf.F }, faceU: { ...sf.U },
      nose: sf.at(head, QB.snout * s, 0, -0.5 * s),
      jawTip: jf.at(hinge, QB.snout * 0.82 * s, 0, 0),
      eyeL: sf.at(head, 3.2 * s, -2.6 * s, 1.3 * s), eyeR: sf.at(head, 3.2 * s, 2.6 * s, 1.3 * s),
    });
    for (const [k, sd] of [['L', -1], ['R', 1]]) {
      J['ear' + k + 'a'] = sf.at(head, -0.2 * s, sd * 1.6 * s, 3.6 * s);
      J['ear' + k + 'b'] = sf.at(head, -3 * s, sd * 4 * s, 2.6 * s);
      J['ear' + k + 't'] = sf.at(head, (-2.4 - C.ears * 4.5) * s, sd * 3.8 * s, (3.4 + QB.earL * (1 - C.ears * 0.75)) * s);
    }

    // tail hangs back and down from the rump (a wolf's tail droops), raised by the pose, swaying
    const tu = C.tail - 1.05, sway = Math.sin(this.time * 6.5) * 0.25;
    const fh = B.frH;
    J.tailBase = fh.at(B.hip, -3 * s, 0, 1.6 * s);
    J.tailDir = {
      x: -fh.F.x * Math.cos(tu) + fh.U.x * Math.sin(tu) + fh.S.x * sway,
      y: -fh.F.y * Math.cos(tu) + fh.U.y * Math.sin(tu) + fh.S.y * sway,
      u: -fh.F.u * Math.cos(tu) + fh.U.u * Math.sin(tu) + fh.S.u * sway,
    };
    this.J = J;
  }
}

// ---------------------------------------------------------------- painting

const QSTYLES = {
  A: {
    foe: { body: '#1d1518', lit: '#30232a', dark: '#0d090b', mouth: '#4a0f12', fang: '#eae6f2', eye: '#ff4a32', eyeGlow: 1, spike: '#120b0d', mane: '#3a2a30', outline: '#040203', ol: 1.8, shade: 'rgba(0,0,0,0.5)', rim: 'rgba(255,112,72,0.85)' },
    shadow: { body: '#0d0b20', lit: '#1d1846', dark: '#06050f', mouth: '#2a1a6a', fang: '#c9c0ff', eye: '#9db4ff', eyeGlow: 1, spike: '#08061a', mane: '#221c52', outline: '#020108', ol: 1.8, shade: 'rgba(0,0,0,0.45)', rim: 'rgba(160,130,255,0.95)' },
    boss: { body: '#1a0f10', lit: '#331d1b', dark: '#0b0607', mouth: '#5a1208', fang: '#f2ece2', eye: '#ffb040', eyeGlow: 1, spike: '#0d0708', mane: '#3a1c12', outline: '#050202', ol: 1.6, shade: 'rgba(0,0,0,0.5)', rim: 'rgba(255,128,56,0.92)' },
    carcass: { body: '#231a1a', lit: '#2e2222', dark: '#120c0c', mouth: '#3a0a0a', fang: '#bdb5a8', eye: '#000000', eyeGlow: 0, spike: '#120c0c', mane: '#231a1a', outline: '#050303', ol: 1.6, shade: 'rgba(0,0,0,0.5)', rim: 'rgba(160,80,60,0.5)' },
  },
  B: {
    foe: { body: '#55474e', lit: '#776771', dark: '#33292f', mouth: '#7a1c22', fang: '#ffffff', eye: '#ffcf3a', eyeGlow: 0.55, spike: '#2a2126', mane: '#b9aab0', outline: '#140f12', ol: 1.7, shade: 'rgba(40,16,40,0.36)', rim: 'rgba(255,232,214,0.9)' },
    shadow: { body: '#231e4a', lit: '#3a3279', dark: '#140f30', mouth: '#4a2aa0', fang: '#e8e0ff', eye: '#a8c4ff', eyeGlow: 1, spike: '#120e2c', mane: '#5a4cb0', outline: '#0a0820', ol: 1.7, shade: 'rgba(10,0,40,0.4)', rim: 'rgba(190,170,255,0.95)' },
    boss: { body: '#3b2a2a', lit: '#5a4040', dark: '#231818', mouth: '#8a1c12', fang: '#ffffff', eye: '#ffb040', eyeGlow: 1, spike: '#1c1212', mane: '#c0502a', outline: '#120a0a', ol: 1.7, shade: 'rgba(40,10,10,0.38)', rim: 'rgba(255,190,140,0.9)' },
    carcass: { body: '#5a4846', lit: '#6a5654', dark: '#3a2c2a', mouth: '#5a1010', fang: '#e8e0d0', eye: '#000000', eyeGlow: 0, spike: '#3a2c2a', mane: '#5a4846', outline: '#140e0e', ol: 1.6, shade: 'rgba(40,16,16,0.4)', rim: 'rgba(255,220,200,0.5)' },
  },
};

// o: size, spikes, fang, mane
function paintQuad(g, J, pal, o) {
  const R = J.root, s = o.size;
  // relative to the root, which rides at the body's height when it leaves the ground
  const P = j => ({ x: j.x - R.x, y: (j.y - R.y) * TILT - (j.u - R.u) });
  const at = (j, f, u) => ({ x: j.x + J.fwd.x * f + J.up.x * u, y: j.y + J.fwd.y * f + J.up.y * u, u: j.u + J.fwd.u * f + J.up.u * u });
  const acc = { eyes: [], size: s };
  const items = [];

  // lean legs: a muscled top that thins fast to a narrow lower leg and a small paw
  for (let i = 0; i < 4; i++) {
    const lg = J['lg' + i], front = i < 2;
    items.push({
      d: (lg[0].y + lg[3].y) / 2,
      f: () => {
        const [r, m, l, p] = lg.map(P);
        limb(g, r, m, (front ? 6 : 8) * s, (front ? 3.4 : 3.8) * s, pal.body, pal.lit);
        limb(g, m, l, (front ? 3.2 : 3.4) * s, 2.3 * s, pal.body);
        limb(g, l, p, 2.3 * s, 2.1 * s, pal.dark);
        g.fillStyle = pal.dark; g.beginPath(); g.ellipse(p.x, p.y, 2.6 * s, 1.6 * s, 0, 0, TAU); g.fill();
      },
    });
  }

  // The body as two solids: a deep chest and a smaller rump, joined by a tucked waist. Each is the
  // outline of cross-sections around the spine, so it reads right from any side.
  const side = { x: J.up.y * J.fwd.u - J.up.u * J.fwd.y, y: J.up.u * J.fwd.x - J.up.x * J.fwd.u, u: J.up.x * J.fwd.y - J.up.y * J.fwd.x };
  const ring = (c, top, bot, w, f = 0) => {
    const o = (a, b, cc) => P({ x: c.x + J.up.x * a + side.x * b + J.fwd.x * cc, y: c.y + J.up.y * a + side.y * b + J.fwd.y * cc, u: c.u + J.up.u * a + side.u * b + J.fwd.u * cc });
    return [o(top * s, 0, 0), o(bot * s, 0, 0), o(0, w * s, 0), o(0, -w * s, 0), o(top * 0.7 * s, w * 0.7 * s, 0), o(top * 0.7 * s, -w * 0.7 * s, 0),
      o(bot * 0.7 * s, w * 0.7 * s, 0), o(bot * 0.7 * s, -w * 0.7 * s, 0), ...(f ? [o(bot * 0.3 * s, 0, f * s)] : [])];
  };
  items.push({
    d: (J.hip.y + J.sho.y) / 2,
    f: () => {
      const loin = V.lerp(J.hip, J.sho, 0.38), rib = V.lerp(J.hip, J.sho, 0.68);
      const rump = at(J.hip, -2 * s, 0.5 * s), B = o.bulk || 1;
      polyFill(g, hull([...ring(rump, 5.6, -5, 6.4 * B, -3), ...ring(loin, 5, -3.6, 5 * B)]), pal.body);
      polyFill(g, hull([...ring(loin, 5, -3.6, 5 * B), ...ring(rib, 6.4, -8.5, 7.2 * B), ...ring(J.sho, 7.2, -10.5, 7.6 * B, 5)]), pal.body);
      // a lit stripe along the spine
      strokePath(g, [P(at(J.hip, 0, 5.4 * s)), P(at(loin, 0, 5 * s)), P(at(J.sho, 0, 6.8 * s))], 1.6 * s, pal.lit);
      if (o.spikes) {
        for (let i = 0; i < 6; i++) {
          const k = 0.08 + i * 0.16, b = V.lerp(J.hip, J.sho, k);
          // short, broad plates raked back along the spine, tallest over the shoulders
          const h = (3 + (i % 2) * 1.5 + k * 2.5) * s;
          tri(g, P(at(b, -3.2 * s, 5 * s)), P(at(b, 2.6 * s, 5.6 * s)), P(at(b, -6.5 * s, 5 * s + h)), pal.spike);
        }
      }
    },
  });

  // tail
  items.push({
    d: J.tail.reduce((a, n) => a + n.y, 0) / J.tail.length,
    f: () => {
      const t = J.tail.map(P), w = [3.4, 5.6, 6, 4.4, 1];   // bushy in the middle, to a point
      for (let i = 0; i < t.length - 1; i++) limb(g, t[i], t[i + 1], w[i] * s, w[i + 1] * s, pal.body, i < 2 ? pal.lit : null);
    },
  });

  // neck and head
  items.push({
    d: J.head.y + 0.6,
    f: () => {
      const nb = P(J.neckBase), h = P(J.head), n = P(J.nose), hi = P(J.hinge), jt = P(J.jawTip);
      limb(g, nb, h, 11 * (o.bulk || 1) * s, 7 * s, pal.body, pal.lit);
      // a ruff of fur around the throat, swept back
      const rb = V.lerp(J.neckBase, J.head, 0.25);
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 1.6;
        const b1 = { x: rb.x + side.x * a * s, y: rb.y + side.y * a * s, u: rb.u - (1.5 + Math.abs(a) * 0.4) * s };
        const tip = at(b1, -6 * s, -(3 + (i % 2) * 2.5) * s);
        tri(g, P(at(b1, 2.5 * s, 1.5 * s)), P(at(b1, -1 * s, 2.5 * s)), P(tip), pal.body);
      }
      if (o.mane) {
        for (let i = 0; i < 7; i++) {
          const a = (i / 6 - 0.5) * 2.6;
          const base = V.lerp(J.neckBase, J.head, 0.35);
          const tip = { x: base.x - J.fwd.x * 7 * s + Math.cos(a) * 0, y: base.y - J.fwd.y * 7 * s, u: base.u + (4 + Math.cos(a) * 5) * s };
          const side = { x: -J.fwd.y, y: J.fwd.x };
          const b1 = { x: base.x + side.x * a * 2.6 * s, y: base.y + side.y * a * 2.6 * s, u: base.u + 2 * s };
          tri(g, P(b1), P({ ...b1, u: b1.u - 4 * s }), P({ x: tip.x + side.x * a * 4 * s, y: tip.y + side.y * a * 4 * s, u: tip.u }), pal.mane);
        }
      }
      const open = J.jawTip && Math.hypot(jt.x - n.x, jt.y - n.y) > 3.5 * s;
      if (open) polyFill(g, [hi, n, jt], pal.mouth);
      limb(g, hi, jt, 3.6 * s, 1.8 * s, pal.body);
      // a wedge: broad skull, long muzzle tapering to the nose
      circ(g, h, QB.headR * 0.85 * s, pal.body);
      limb(g, h, n, 8 * s, 2.8 * s, pal.body, pal.lit);
      circ(g, n, 1.5 * s, pal.dark);
      if (o.fang || open) {
        const f1 = V.lerp(J.hinge, J.nose, 0.72), f2 = V.lerp(J.hinge, J.nose, 0.85);
        tri(g, P({ ...f1, u: f1.u - 0.4 * s }), P({ ...f2, u: f2.u - 0.4 * s }), P({ ...V.lerp(f1, f2, 0.5), u: f1.u - (o.fang ? 6 : 2.6) * s }), pal.fang);
      }
      for (const k of ['L', 'R']) tri(g, P(J['ear' + k + 'a']), P(J['ear' + k + 'b']), P(J['ear' + k + 't']), pal.body);
      if (!inking()) for (const k of ['eyeL', 'eyeR']) if (J[k].y > J.head.y - 1.2 * s) acc.eyes.push(P(J[k]));
    },
  });

  items.sort((a, b) => a.d - b.d);
  for (const it of items) inkPart(it.f);
  return acc;
}

function paintQuadAccents(g, acc, pal, bright = 1) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const e of acc.eyes) {
    glow(g, e.x, e.y, 4.2 * acc.size, pal.eye, pal.eyeGlow * bright);
    g.fillStyle = '#fff4e6'; g.fillRect(e.x - 1, e.y - 0.5, 2, 1);
  }
  g.restore();
}

// opts: scale (device pixels per unit), size, spikes, fang, mane, alpha, tint, eyeBright
function renderQuad(ctx, J, styleKey, kind, opts = {}) {
  if (typeof pixQuad !== 'undefined' && !opts.flat) return pixQuad(ctx, J, styleKey, kind, opts);   // the pixel sprite (pixel/beasts.js)
  const st = QSTYLES[styleKey] || QSTYLES.A, pal = st[kind] || st.foe;
  renderLayered(ctx, J.root, g => paintQuad(g, J, pal, opts), (g, acc) => paintQuadAccents(g, acc, pal, opts.eyeBright || 1), pal, opts);
}
