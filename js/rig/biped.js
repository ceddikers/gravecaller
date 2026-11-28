'use strict';
// Biped rig.
//
// A pose is a small set of named channels (crouch, leans, chest twist, hand targets, blade aim).
// The rig chases those targets every step, so nothing ever snaps. Joints are solved from the
// channels: arms and legs by two-bone IK, feet as real points on the ground that stay planted and
// step when the body leaves them behind. Coat tails, scarf and hair are verlet chains.
//
// Two layers: the hips (lower body) face the way the body moves; the chest (upper body) faces
// wherever the controller says (the aim, or an attack's direction), up to 70° away from the hips.
//
// All positions are ground units: x, y on the floor and u the height (see space/ground.js).
// Local offsets are (f, s, u): forward, right side, up, in a frame turned to some angle.

const BODY = {
  thigh: 24, shin: 23, upper: 17, fore: 16, hipH: 45, spine: 26, neck: 6, headR: 9.5,
  hipW: 6.5, shW: 13, footLen: 9, ankle: 2.5, blade: 60,
};

const V = {
  loc(a, f, s, u = 0) {
    const c = Math.cos(a), n = Math.sin(a);
    return { x: f * c - s * n, y: f * n + s * c, u };
  },
  add: (p, v) => ({ x: p.x + v.x, y: p.y + v.y, u: p.u + v.u }),
  scale: (v, k) => ({ x: v.x * k, y: v.y * k, u: v.u * k }),
  lerp: (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.u + (b.u - a.u) * k }),
  at(o, a, f, s, u) { return V.add(o, V.loc(a, f, s, u)); },
};

// Two-bone IK in 3D: from root a toward target c with bone lengths l1, l2. `pole` is the direction
// the middle joint should bend toward. Returns { mid, end }; `end` is c, or as far as the limb reaches.
function ik2(a, c, l1, l2, pole) {
  let dx = c.x - a.x, dy = c.y - a.y, du = c.u - a.u;
  let d = Math.hypot(dx, dy, du);
  if (d < 1e-6) { dx = 0; dy = 0; du = -1; d = 1; }
  const nx = dx / d, ny = dy / d, nu = du / d;
  const dc = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const x = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const pd = pole.x * nx + pole.y * ny + pole.u * nu;
  let px = pole.x - nx * pd, py = pole.y - ny * pd, pu = pole.u - nu * pd;
  const pl = Math.hypot(px, py, pu) || 1;
  px /= pl; py /= pl; pu /= pl;
  return {
    mid: { x: a.x + nx * x + px * h, y: a.y + ny * x + py * h, u: a.u + nu * x + pu * h },
    end: { x: a.x + nx * dc, y: a.y + ny * dc, u: a.u + nu * dc },
  };
}

// ---------------------------------------------------------------- poses

function basePose() {
  return {
    crouch: 0, leanF: 0, leanS: 0, twist: 0, spin: 0, headYaw: 0,
    hR: { f: 12, s: 10, u: 56 }, hL: { f: 4, s: -12, u: 58 },
    bYaw: 0.6, bPitch: -0.5,
    k: 1,        // smoothing speed multiplier; strikes raise it so the fast part stays fast
    feet: null,  // { L: {f,s,u}, R: {f,s,u} } to place the feet by hand (dash, leap, skid)
  };
}

function clonePose(p) {
  return {
    ...p, hR: { ...p.hR }, hL: { ...p.hL },
    feet: p.feet ? { L: { ...p.feet.L }, R: { ...p.feet.R } } : null,
  };
}

function mixPose(a, b, k) {
  const m = (x, y) => x + (y - x) * k;
  const mv = (x, y) => ({ f: m(x.f, y.f), s: m(x.s, y.s), u: m(x.u, y.u) });
  let feet = null;
  if (a.feet && b.feet) feet = { L: mv(a.feet.L, b.feet.L), R: mv(a.feet.R, b.feet.R) };
  else feet = k < 0.5 ? a.feet : b.feet;
  return {
    crouch: m(a.crouch, b.crouch), leanF: m(a.leanF, b.leanF), leanS: m(a.leanS, b.leanS),
    twist: m(a.twist, b.twist), spin: m(a.spin, b.spin), headYaw: m(a.headYaw, b.headYaw),
    hR: mv(a.hR, b.hR), hL: mv(a.hL, b.hL), bYaw: m(a.bYaw, b.bYaw), bPitch: m(a.bPitch, b.bPitch),
    k: m(a.k, b.k), feet: feet ? { L: { ...feet.L }, R: { ...feet.R } } : null,
  };
}

function mkChain(n, seg) {
  const p = [];
  for (let i = 0; i < n; i++) p.push({ x: 0, y: 0, u: 0, px: 0, py: 0, pu: 0 });
  return { p, seg, init: false };
}

function spring(s, k, d, dt) {
  s.v += (-k * s.x - d * s.v) * dt;
  s.x += s.v * dt;
}

// ---------------------------------------------------------------- rig

class Biped {
  constructor(x = 0, y = 0, ang = 0) {
    this.t = basePose();
    this.pel = { x: 0, v: 0 };   // pelvis height spring, kicked by footfalls and landings
    this.sh = { x: 0, v: 0 };    // shoulder spring
    this.chains = { tailL: mkChain(4, 9.5), tailR: mkChain(4, 9.5), scarf: mkChain(5, 7), hair: mkChain(3, 5.5) };
    this.snap = false;           // showcase toggle: no smoothing
    this.onStep = null;
    this.wantGhost = false;
    this.reset(x, y, ang);
  }

  reset(x, y, ang) {
    this.x = x; this.y = y; this.z = 0; this.vx = 0; this.vy = 0;
    this.thL = this.thU = ang; this.turning = false;
    this.stretch = 1; this.flinch = 0; this.time = 0;
    this.pel.x = this.pel.v = this.sh.x = this.sh.v = 0;
    this.c = clonePose(this.t);
    this.feet = [-1, 1].map(side => {
      const o = V.loc(ang, 0, side * BODY.hipW * 1.05);
      return { side, x: x + o.x, y: y + o.y, u: 0, step: null, free: false };
    });
    for (const k in this.chains) this.chains[k].init = false;
    this.J = null; this.P = null;
  }

  // Landing squashes, take-off stretches; the value springs back to 1.
  squash(v) { this.stretch = v; }

  update(dt) {
    const prev = this.J;
    this.time += dt;
    this._channels(dt);
    this._hips(dt);
    spring(this.pel, 125, 16, dt);
    spring(this.sh, 95, 13, dt);
    this.stretch = chase(this.stretch, 1, 16, dt);
    this.flinch *= Math.exp(-8 * dt);
    this._feet(dt);
    this._solve();
    this._chains(dt);
    this.P = prev || this.J;
  }

  // Joints between the previous step and this one, for smooth rendering at any frame rate.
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

  _channels(dt) {
    const T = this.t, C = this.c;
    if (this.snap) { this.c = clonePose(T); return; }
    const kB = 15 * T.k, kL = 24 * T.k;
    for (const n of ['crouch', 'leanF', 'leanS', 'twist', 'headYaw']) C[n] = chase(C[n], T[n], kB, dt);
    for (const h of ['hR', 'hL']) for (const a of ['f', 's', 'u']) C[h][a] = chase(C[h][a], T[h][a], kL, dt);
    // The blade is smoothed as angles around the hand, so a swing sweeps around the body
    // instead of cutting through it. Poses are authored unwrapped so the sweep goes the right way.
    C.bYaw = chase(C.bYaw, T.bYaw, kL, dt);
    C.bPitch = chase(C.bPitch, T.bPitch, kL, dt);
    C.spin = T.spin; C.feet = T.feet; C.k = T.k;
  }

  // Hips face the direction of travel (or away from it when backpedalling) but never more than
  // 70° from the chest. Standing still, they stay put until the chest twists past 70°, then turn
  // to catch up, which makes the feet re-plant.
  _hips(dt) {
    const sp = Math.hypot(this.vx, this.vy), lim = 1.22;
    let goal = this.thL;
    if (sp > 40) {
      const md = Math.atan2(this.vy, this.vx);
      goal = Math.abs(angDiff(this.thU, md)) <= 1.95 ? md : md + Math.PI;
      const d = angDiff(this.thU, goal);
      if (Math.abs(d) > lim) goal = this.thU + Math.sign(d) * lim;
      this.turning = false;
    } else {
      const d = angDiff(this.thL, this.thU);
      if (Math.abs(d) > lim) this.turning = true;
      if (this.turning) { goal = this.thU; if (Math.abs(d) < 0.2) this.turning = false; }
    }
    this.thL = turnToward(this.thL, goal, 11 * dt);
  }

  _feet(dt) {
    const aL = this.thL + this.c.spin, free = this.c.feet;
    const sp = Math.hypot(this.vx, this.vy);

    // Placed by the pose (dash, leap, skid): the feet follow the body.
    if (free) {
      const k = this.snap ? 1 : 1 - Math.exp(-32 * dt);
      for (const ft of this.feet) {
        const L = ft.side < 0 ? free.L : free.R, o = V.loc(aL, L.f, L.s);
        ft.x += (this.x + o.x - ft.x) * k;
        ft.y += (this.y + o.y - ft.y) * k;
        ft.u += (this.z + L.u - ft.u) * k;
        ft.step = null; ft.free = true;
      }
      return;
    }

    const moving = sp > 25;
    const dur = moving ? clamp(0.3 - sp * 0.00045, 0.14, 0.28) : 0.15;
    const lift = moving ? 2 + sp * 0.022 : 2.5;
    const lead = moving ? dur * 0.3 : 0;
    const ideal = side => {
      const o = V.loc(aL, 0, side * BODY.hipW * 1.05);
      return { x: this.x + o.x + this.vx * lead, y: this.y + o.y + this.vy * lead };
    };

    for (const ft of this.feet) {
      // Back from a placed pose: settle onto the ground quickly.
      if (ft.free) {
        ft.free = false;
        if (ft.u > 0.5 || dist(ft, ideal(ft.side)) > 4) ft.step = { t: 0, dur: 0.1, lift: 0, fx: ft.x, fy: ft.y, fu: ft.u };
      }
      const st = ft.step;
      if (!st) continue;
      st.t += dt;
      const k = clamp(st.t / st.dur, 0, 1), e = smooth(k), id = ideal(ft.side);
      ft.x = lerp(st.fx, id.x, e);
      ft.y = lerp(st.fy, id.y, e);
      ft.u = Math.sin(Math.PI * k) * st.lift + st.fu * (1 - e);
      if (k >= 1) {
        ft.step = null; ft.u = 0;
        this.pel.v -= 18 + sp * 0.1;
        if (this.onStep) this.onStep(ft, sp);
      }
    }

    // Start a step with the foot furthest from where it should be.
    const trig = moving ? clamp(sp * dur * 0.7, 7, 30) : 5;
    const busy = this.feet.find(f => f.step);
    let best = null, be = 0;
    for (const ft of this.feet) {
      if (ft.step) continue;
      const e = dist(ft, ideal(ft.side));
      if (e > be) { be = e; best = ft; }
    }
    if (best && be > trig && (!busy || be > trig * 1.5 || busy.step.t / busy.step.dur > 0.7)) {
      best.step = { t: 0, dur, lift, fx: best.x, fy: best.y, fu: 0 };
    }
  }

  _solve() {
    const C = this.c, B = BODY, st = this.stretch, z = this.z;
    const aU = this.thU + C.twist + C.spin, aL = this.thL + C.spin, aH = aU + C.headYaw;
    const root = { x: this.x, y: this.y, u: 0 };
    const body = { x: this.x, y: this.y, u: z };
    const lf = C.leanF - this.flinch * 0.4, ls = C.leanS;
    const breathe = Math.sin(this.time * 2.4);

    const pel = V.at(body, aL, lf * 3, ls * 2, (B.hipH - C.crouch + this.pel.x) * st);
    const sf = Math.sin(lf), ss = Math.sin(ls), su = Math.cos(lf) * Math.cos(ls);
    const up = len => V.loc(aU, sf * len, ss * len, su * len * st);
    const chest = V.add(pel, up(B.spine + breathe * 0.4));
    const neck = V.add(chest, up(B.neck));
    const head = V.add(chest, up(B.neck + B.headR));

    const shU = -2 + this.sh.x + breathe * 0.25;
    const shL = V.at(chest, aU, -1, -B.shW, shU), shR = V.at(chest, aU, -1, B.shW, shU);

    // Hands are placed in the chest frame and drop with the crouch.
    const hand = h => V.add(body, V.loc(aU, h.f, h.s, (h.u - C.crouch) * st));
    const armL = ik2(shL, hand(C.hL), B.upper, B.fore, V.loc(aU, -0.5, -0.8, -0.6));
    const armR = ik2(shR, hand(C.hR), B.upper, B.fore, V.loc(aU, -0.5, 0.8, -0.6));

    const hipL = V.at(pel, aL, 0, -B.hipW, -1), hipR = V.at(pel, aL, 0, B.hipW, -1);
    const leg = (hip, ft, side) => ik2(hip, { x: ft.x, y: ft.y, u: ft.u + B.ankle }, B.thigh, B.shin, V.loc(aL, 1, side * 0.12, 0.25));
    const legL = leg(hipL, this.feet[0], -1), legR = leg(hipR, this.feet[1], 1);
    const toe = an => V.at(an, aL, B.footLen, 0, -B.ankle * 0.6);

    // Weapon: aimed by yaw (around the body) and pitch (up/down) from the right hand.
    const yaw = aU + C.bYaw, cp = Math.cos(C.bPitch);
    const dir = { x: cp * Math.cos(yaw), y: cp * Math.sin(yaw), u: Math.sin(C.bPitch) };
    const grip = armR.end;
    const guard = V.add(grip, V.scale(dir, 3.5));
    const tip = V.add(grip, V.scale(dir, B.blade));
    const pommel = V.add(grip, V.scale(dir, -8));
    let cx = dir.y, cy = -dir.x;
    const cl = Math.hypot(cx, cy);
    if (cl < 0.2) { const o = V.loc(aU, 0, 1); cx = o.x; cy = o.y; } else { cx /= cl; cy /= cl; }

    this.J = {
      root, pel, chest, neck, head, shL, shR,
      elL: armL.mid, haL: armL.end, elR: armR.mid, haR: armR.end,
      // silhouette points for the torso hull
      chL: V.at(chest, aU, 0, -(B.shW + 4), shU - 2), chR: V.at(chest, aU, 0, B.shW + 4, shU - 2),
      chF: V.at(chest, aU, 7, 0, -4), chB: V.at(chest, aU, -6, 0, -3),
      wsL: V.at(pel, aL, 0, -(B.hipW + 3.5), 6), wsR: V.at(pel, aL, 0, B.hipW + 3.5, 6),
      wsF: V.at(pel, aL, 5, 0, 6), wsB: V.at(pel, aL, -5.5, 0, 6),
      colL: V.at(neck, aU, -1, -6.5, 1), colR: V.at(neck, aU, -1, 6.5, 1),
      colB: V.at(neck, aU, -5, 0, 4.5), colF: V.at(neck, aU, 3.5, 0, -3),
      hipL, hipR, knL: legL.mid, anL: legL.end, knR: legR.mid, anR: legR.end,
      toeL: toe(legL.end), toeR: toe(legR.end),
      grip, guard, tip, pommel, inner: V.lerp(grip, tip, 0.42),
      gL: { x: guard.x - cx * 6.5, y: guard.y - cy * 6.5, u: guard.u },
      gR: { x: guard.x + cx * 6.5, y: guard.y + cy * 6.5, u: guard.u },
      eyeL: V.at(head, aH, B.headR * 0.8, -3.1, -0.4), eyeR: V.at(head, aH, B.headR * 0.8, 3.1, -0.4),
      aU, aL, aH,
    };
  }

  // Verlet chains: they keep their own momentum, so they trail in a dash, swing forward when the
  // body stops, and settle a beat later.
  _chains(dt) {
    const J = this.J, aL = J.aL, aU = J.aU, aH = J.aH;
    const sp = Math.min(1, Math.hypot(this.vx, this.vy) / 300);
    const sway = Math.sin(this.time * 7.5) * sp;
    const run = (ch, anchor, dir, K, D) => {
      const p = ch.p, seg = ch.seg, kr = 1 - Math.exp(-K * dt), dm = Math.exp(-D * dt);
      const dl = Math.hypot(dir.x, dir.y, dir.u) || 1;
      const d = { x: dir.x / dl, y: dir.y / dl, u: dir.u / dl };
      if (!ch.init) {
        p.forEach((n, i) => {
          n.x = n.px = anchor.x + d.x * seg * i;
          n.y = n.py = anchor.y + d.y * seg * i;
          n.u = n.pu = Math.max(0.6, anchor.u + d.u * seg * i);
        });
        ch.init = true;
      }
      p[0].x = p[0].px = anchor.x; p[0].y = p[0].py = anchor.y; p[0].u = p[0].pu = anchor.u;
      for (let i = 1; i < p.length; i++) {
        const n = p[i], par = p[i - 1];
        const vx = (n.x - n.px) * dm, vy = (n.y - n.py) * dm, vu = (n.u - n.pu) * dm;
        n.px = n.x; n.py = n.y; n.pu = n.u;
        n.x += vx + (par.x + d.x * seg - n.x) * kr;
        n.y += vy + (par.y + d.y * seg - n.y) * kr;
        n.u += vu + (par.u + d.u * seg - n.u) * kr;
        const dx = n.x - par.x, dy = n.y - par.y, du = n.u - par.u, L = Math.hypot(dx, dy, du);
        if (L > seg) { const s = seg / L; n.x = par.x + dx * s; n.y = par.y + dy * s; n.u = par.u + du * s; }
        if (n.u < 0.6) n.u = 0.6;
      }
      return p.map(n => ({ x: n.x, y: n.y, u: n.u }));
    };
    const C = this.chains;
    J.tailL = run(C.tailL, V.at(J.pel, aL, -4.5, -5, 4), V.loc(aL, -0.34, -0.17 + sway * 0.06, -0.92), 7, 3.2);
    J.tailR = run(C.tailR, V.at(J.pel, aL, -4.5, 5, 4), V.loc(aL, -0.34, 0.17 + sway * 0.06, -0.92), 7, 3.2);
    J.scarf = run(C.scarf, V.at(J.neck, aU, -4, 2.5, -1.5), V.loc(aU, -0.72, 0.22 + sway * 0.3, -0.62), 3.2, 2.2);
    J.hair = run(C.hair, V.at(J.head, aH, -5.5, 0, 4), V.loc(aH, -0.82, 0, -0.5), 16, 6);
  }
}
