'use strict';
// Thole's skeleton.
//
// One body for both phases. `wild` runs from 0 (a knight on two legs) to 1 (a beast on four). In
// between, his spine tears longer, his arms grow and his heels come up off the floor, so the change
// is one unbroken movement of the same armour and never a swap between two models.
//
// Like the game's own rigs (js/rig/mon.js), every channel eases at one speed and the head is placed
// from the chest. Sizes are in art pixels; joints are ground units.

const TH_SPEC = {
  hip: 48.2, hip2: 34, spine: 29, spine2: 40, shW: 17.6, shW2: 14.4, shU: 3, hipW: 7.4, stance: 11,
  thigh: 22.3, shin: 22.3, ankle: 2.8, meta: 10, upper: 18.5, upper2: 23, fore: 18.5, fore2: 29,
  neck: 3.4, neck2: 11, headU: 6.4, upright: 0.99, rate: 15,
};

// Channels, beyond the ones Brute has:
//   wild; four (walk on four feet); pel (the pelvis tipped forward); arch (+ humps the back);
//   neck (stretched out); jaw (the helm splits open); two (left hand on the hilt)
//   pR, pL (1: that hand carries weight, on its spot on the floor)
//   grow (the left arm runs out of its gauntlet and gets longer)
//   pull (how hard the hands on his back drag at him), spill (how much is coming out of him),
//   hot (how brightly it burns), slack (the hands let go of him), surge (they reach forward instead)
// Hands (hR, hL) and the sword (wy, wp) are measured from the chest. As he goes wild their frame
// stops leaning with the chest, so "up" is still up when his back is level.
// gather (the hands reach round the orb), feed (what they push up their arms into it), thrust (it is
// shoved out in front of him), orb (its size: 0 to 1), hug (it is against his chest), cups (the small
// orbs in his loose hands), bier (the light between his blades)
// spread (how far his four feet are splayed); roll (PI: he is on his back. His limbs swap sides as
// he goes over: two pass underneath him and two swing over the top)
// st, st4: where his feet are planted, counted from where the action began (org), so a planted foot
// never slides while his body moves over it. st4 is [right hind, left hind, right hand, left hand].
// air: his legs, from the hips, when he is off the floor. body: 1 if his hands turn with his roll.
// He never stands straight. His weight is sunk low over a long, uneven stance, his shoulders are
// wound up against his hips, and his sword trails behind him. His left hand holds the wrist of the
// hand on his chest, trying to pull it off.
const TH_STANCE = [[-20, 14], [18, -10]];
const TH_POSE = {
  k: 1, wild: 0, crouch: 14, fwd: -3, shift: 0, lift: 0, tip: 0, roll: 0, yaw: 0,
  pel: 0.4, hips: 0, hyaw: 0.22, lean: 0.8, arch: 0.22, twist: -0.3, side: 0,
  neck: 0.5, head: 0.16, turn: 0.2, tilt: 0.08, jaw: 0,
  hR: { f: -7, s: 25, u: -22 }, hL: { f: 14, s: -8, u: 0 }, two: 0, wy: 2.65, wp: 0.3,
  pR: 0, pL: 0, grow: 0, pull: 0, spill: 0.4, hot: 0.2, slack: 0, surge: 0, spread: 0,
  gather: 0, feed: 0, thrust: 0, orb: 0, hug: 0, cups: 0, bier: 0,
  four: 0, st: null, st4: null, air: null, stand: null, hurry: 0, body: 0,
};
// How he is once he is wild: splayed low like something that has only just learned what limbs are for.
// Everything phase 2 does is a change to this.
const TH_WILD = {
  wild: 1, four: 1, slack: 1, fwd: -19, pel: 1.1, lean: 1.42, arch: 0.1, pR: 1, pL: 1, crouch: 14, spread: 1,
  hyaw: 0, twist: 0, turn: 0, tilt: 0, neck: 0.2, head: 0.04, jaw: 0.3,
  hR: { f: 8, s: 20, u: -24 }, hL: { f: 8, s: -20, u: -24 },
  wy: 2.72, wp: 0.24, spill: 0.7, hot: 0.5,
};
// And on his back (roll PI): belly up, spine bent the wrong way, hips high, head hanging.
const TH_BACK = { ...TH_WILD, crouch: 1, pel: 1.52, lean: 1.72, arch: -0.5, neck: 0.5, head: -0.5 };

// A limb that can't bend through the floor: if its elbow or knee would go under, it bends further up,
// by just as much as it needs to.
function thLimb(a, c, l1, l2, pole) {
  let r = ik2(a, c, l1, l2, pole);
  const least = 2 * AU;
  if (r.mid.u >= least) return r;
  let lo = 0, hi = 4;
  for (let i = 0; i < 9; i++) {
    const k = (lo + hi) / 2;
    r = ik2(a, c, l1, l2, { x: pole.x, y: pole.y, u: pole.u + k });
    if (r.mid.u >= least) hi = k; else lo = k;
  }
  return ik2(a, c, l1, l2, { x: pole.x, y: pole.y, u: pole.u + hi });
}

// Turns the direction a toward b (both one long), by no more than `most` radians.
function thTurn(a, b, most) {
  const off = Math.acos(clamp(a.x * b.x + a.y * b.y + a.u * b.u, -1, 1));
  if (off <= most) return b;
  let t = { x: b.x - a.x * Math.cos(off), y: b.y - a.y * Math.cos(off), u: b.u - a.u * Math.cos(off) }, l = Math.hypot(t.x, t.y, t.u);
  if (l < 0.02) { t = { x: -a.x * a.u, y: -a.y * a.u, u: 1 - a.u * a.u }; l = Math.hypot(t.x, t.y, t.u) || 1; }   // opposite: go over the top
  const c = Math.cos(most), s = Math.sin(most) / l;
  return { x: a.x * c + t.x * s, y: a.y * c + t.y * s, u: a.u * c + t.u * s };
}

class TholeRig extends MonRig {
  setup() {
    const s = this.sp;
    this.duo = new Feet(this, [{ f: 1, s: s.stance }, { f: -1, s: -s.stance }],
      { off: [0, 0.5], duty: 0.6, stride: 74, ext: 0.05, lift: 6, reach: 50, prompt: 1 });
    // a scuttle: opposite corners together, quick and low
    this.quad = new Feet(this, [{ f: -15, s: 14 }, { f: -15, s: -14 }, { f: 24, s: 18 }, { f: 24, s: -18 }],
      { off: [0, 0.5, 0.56, 0.06], duty: 0.52, stride: 78, ext: 0, lift: 8, lifts: [1, 1, 1.4, 1.4], reach: 46, trig: 6 });
    this.hm = this.quad.homes.map(h => ({ ...h }));
    this.feet = this.duo;
  }

  reset(x, y, ang) {
    super.reset(x, y, ang);
    this.mid = null; this.pole = {}; this.thigh = {}; this.drop = {}; this.raise = 0;
    this.duo.reset(); this.quad.reset(); this.feet = this.duo; this.sag = 0; this.org = { x, y, ang };
  }

  // Every channel eases twice, through a pose halfway between where he is and where he is going. He
  // gathers speed into a movement as well as slowing out of it. Easing once starts at full speed, which
  // is what makes a pose snap and look stiff. All the channels still share one speed, so he moves as one.
  update(dt) {
    const T = this.t, k = Math.min(T.k, 2.7) * 1.7;
    if (!this.mid) this.mid = this.copy(this.c);
    easePose(this.mid, T, 1 - Math.exp(-this.sp.rate * k * dt));
    this.t = { ...T, k };
    for (const n in T) if (n !== 'k' && (typeof T[n] === 'number' || (T[n] && T[n].u !== undefined))) this.t[n] = this.mid[n];
    for (const n of ['four', 'body', 'hurry']) this.t[n] = T[n];
    super.update(dt);
    this.t = T;
  }
  copy(p) { const o = {}; for (const n in p) o[n] = p[n] && p[n].u !== undefined ? { ...p[n] } : p[n]; return o; }
  // Sets a channel at once, with no easing.
  force(n, v) { this.c[n] = v; this.t[n] = v; if (this.mid) this.mid[n] = v; }

  // Stands on two feet or four. The new set starts exactly where his feet and hands are now.
  shiftFeet(four) {
    const to = four ? this.quad : this.duo, from = this.feet;
    if (to === from) return;
    to.reset();
    const J = this.J;
    for (const ft of to.ft) {
      const was = ft.i < 2 ? from.ft[ft.i] : null, h = J && ft.i > 1 ? (ft.i === 2 ? J.aR : J.aL)[2] : null;
      if (was) { ft.x = ft.sx = was.x; ft.y = ft.sy = was.y; ft.u = was.u; ft.free = was.free; }
      else if (h) { ft.x = ft.sx = h.x; ft.y = ft.sy = h.y; ft.u = 0; }
    }
    this.feet = to;
  }

  // Moves the point he is measured from along the way he faces, without moving him.
  reroot(f) {
    const c = Math.cos(this.ang), n = Math.sin(this.ang);
    this.x += c * f * AU; this.y += n * f * AU;
    this.c.fwd -= f; if (this.mid) this.mid.fwd -= f;
  }

  // However many times he has been over, he is the right way up: the same pose, from the nearest turn.
  unwind() { for (const n of ['roll', 'tip']) for (const c of [this.c, this.mid, this.t]) if (c && c[n]) c[n] = angDiff(0, c[n]); }

  // Puts the whole body somewhere else, as it is.
  carry(dx, dy) {
    this.x += dx; this.y += dy;
    for (const set of [this.duo, this.quad]) for (const ft of set.ft) {
      ft.x += dx; ft.y += dy; ft.sx += dx; ft.sy += dy;
      if (ft.step) { ft.step.fx += dx; ft.step.fy += dy; if (ft.step.tx !== undefined) { ft.step.tx += dx; ft.step.ty += dy; } }
    }
    this.P = null;
  }

  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, w = clamp(C.wild, 0, 1), m = (a, b) => lerp(a, b, w);
    this.shiftFeet(T.four > 0.5);
    const Q = this.feet;

    // how far over onto his back he is, and which side of him each limb is on
    const over = Math.cos(C.roll), turning = Q === this.quad && Math.abs(Math.sin(C.roll)) > 0.28, inv = w * clamp((1 - over) / 2, 0, 1);
    const sideOf = Math.abs(over) < 0.05 ? 0 : Math.sign(over);
    this.quad.homes.forEach((h, i) => { h.s = this.hm[i].s * (1 + C.spread * 0.42) * (sideOf || 1); h.f = this.hm[i].f * (1 + C.spread * 0.08); });
    // as he scuttles, his shoulders and hips swing against each other like a lizard's
    const four = Q === this.quad, ph = TAU * Q.phase, go = four ? Q.amp : 0, bend = go * 0.34 * Math.sin(ph);
    this.weave = this.J ? chase(this.weave, bend, 22, dt) : 0;
    this.rise = this.J ? chase(this.rise, go * 1.4 * Math.cos(2 * ph), 22, dt) : 0;

    const q = qframe(this.ang + C.yaw, C.tip, C.roll), b0 = mframe(q.F, q.S, q.U), flat = qframe(this.ang, 0, 0);
    const ca = Math.cos(this.ang), sa = Math.sin(this.ang);
    const hgt = Math.max(6, (m(s.hip, s.hip2) - C.crouch + (four ? this.rise : 0)) * this.stretchV + C.lift);
    const O = { x: this.x + this.fl.x + (ca * C.fwd - sa * C.shift) * AU, y: this.y + this.fl.y + (sa * C.fwd + ca * C.shift) * AU, u: this.z + hgt * AU };
    const flying = T.air || this.z > 1;
    // tumbling, he is carried high enough that no part of him goes through the floor
    const tumble = Math.abs(Math.sin(C.tip / 2)) > 0.02 || (C.body > 0.5 && Math.abs(Math.sin(C.roll)) > 0.02);
    this.raise = this.J ? chase(this.raise, tumble || flying ? this.sunk || 0 : 0, (this.sunk || 0) > this.raise ? 90 : 12, dt) : 0;
    O.u += this.raise;
    const root = { x: this.x, y: this.y, u: this.z };
    // The way a knee or an elbow bends swings round when it changes. It never flips across.
    // (from a to b is the limb. Only the part of the direction that is square to the limb counts. When
    // there is hardly any, the old direction holds.)
    const swing = (id, v, a, b) => {
      const ax = { x: b.x - a.x, y: b.y - a.y, u: b.u - a.u }, al = Math.hypot(ax.x, ax.y, ax.u) || 1, vl = Math.hypot(v.x, v.y, v.u) || 1;
      const square = p => { const d = (p.x * ax.x + p.y * ax.y + p.u * ax.u) / al / al; return { x: p.x - ax.x * d, y: p.y - ax.y * d, u: p.u - ax.u * d }; };
      const len = p => Math.hypot(p.x, p.y, p.u), unit = (p, l) => ({ x: p.x / l, y: p.y / l, u: p.u / l });
      const t = square(unit(v, vl)), tl = len(t), old = this.pole[id] && square(this.pole[id]), ol = old ? len(old) : 0;
      if (ol < 0.05) return (this.pole[id] = tl < 0.02 ? unit(v, vl) : unit(t, tl));
      const n = unit(old, ol);
      if (tl < 0.02) return (this.pole[id] = n);
      const to = unit(t, tl), dot = clamp(n.x * to.x + n.y * to.y + n.u * to.u, -1, 1), off = Math.acos(dot);
      const x = unit(ax, al), c = { x: n.y * x.u - n.u * x.y, y: n.u * x.x - n.x * x.u, u: n.x * x.y - n.y * x.x };   // square to both
      const way = c.x * to.x + c.y * to.y + c.u * to.u < 0 ? -1 : 1;
      const by = way * Math.min(off * (1 - Math.exp(-20 * dt * clamp(tl * 2.5, 0, 1))), 11 * dt), cs = Math.cos(by), sn = Math.sin(by);
      return (this.pole[id] = { x: n.x * cs + c.x * sn, y: n.y * cs + c.y * sn, u: n.u * cs + c.u * sn });
    };

    // ---- feet
    const arch = C.arch;
    const pe = fturn(b0, C.pel - arch * 0.6, C.hyaw - this.weave, C.hips), hip = i => pe.at(O, 0, (i ? -1 : 1) * s.hipW, -1);
    // a planted foot goes to its spot in one quick step, lifted by how far it has to go
    const spot = (v, ft) => {
      const c = Math.cos(this.org.ang), n = Math.sin(this.org.ang), x = this.org.x + (v[0] * c - v[1] * n) * AU, y = this.org.y + (v[0] * n + v[1] * c) * AU;
      return { x, y, u: Math.min(7 * AU, Math.hypot(x - ft.x, y - ft.y) * 0.4) };
    };
    const before = Q.ft.map(f => ({ u: f.u, held: f.free }));
    const above = p => { p.u = Math.max(0, p.u); return p; };
    Q.update(dt, !four ? (T.air ? i => above(b0.at(O, ...T.air[i])) : T.st ? i => spot(T.st[i], Q.ft[i]) : null)
      : i => {
        if (i > 1 && this.J && (flying || T[i === 2 ? 'pR' : 'pL'] < 0.5)) { const h = (i === 2 ? this.J.aR : this.J.aL)[2]; return { x: h.x, y: h.y, u: Math.max(0, h.u - 6 * AU) }; }
        if (T.air && i < 2) return above(b0.at(O, ...T.air[i]));
        if (T.st4 && T.st4[i]) return spot(T.st4[i], Q.ft[i]);
        if (turning) {
          // going over: one side passes under him, the other swings over the top
          const h = this.hm[i], s0 = h.s * (1 + C.spread * 0.42), up = (h.s > 0 ? 1 : -1) * Math.sin(C.roll);
          return this.floor(h.f, s0 * over, up > 0 ? up * 26 : 0);
        }
        return null;
      });
    // When a pose or a rollover hands a foot back to the walk, the walk puts it at its own height at
    // once. On all fours he lowers it there instead.
    const high = Q.ft.map((ft, i) => {
      const was = before[i], k = this.drop[i] || 0;
      const left = k * Math.exp(-28 * dt);
      this.drop[i] = four && this.J && was.held && !ft.free ? clamp(was.u + k - ft.u, 0, 40 * AU) : four ? left : 0;
      return ft.u + this.drop[i];
    });
    // Walking on two feet, once a foot is well behind its hip the heel comes up. Wild, the heels
    // never come down: he is on his toes.
    const leg = s.thigh + s.shin;
    const ankle = (i, h) => {
      const ft = Q.ft[i], back = ((h.x - ft.x) * ca + (h.y - ft.y) * sa) / AU / leg, k = smooth(clamp((back - 0.08) / 0.36, 0, 1)) * (1 - w);
      const f = k * leg * 0.06 - w * 5.5, u = s.ankle + k * leg * 0.13 + w * 8.4;
      return { x: ft.x + ca * f * AU, y: ft.y + sa * f * AU, u: high[i] + u * AU };
    };
    // the hips are never higher than the legs can hold them
    let top = Infinity;
    if (!flying && !turning) for (let i = 0; i < 2; i++) {
      if (four && Q.ft[i].u > 14) continue;
      const h = hip(i), a = ankle(i, h), most = leg * m(s.upright, 0.97) * AU, d = Math.hypot(a.x - h.x, a.y - h.y);
      top = Math.min(top, a.u + O.u - h.u + Math.sqrt(Math.max(most * most * 0.2, most * most - d * d)));
    }
    const sag = clamp(O.u - top, 0, leg * 0.45 * AU);
    this.sag = this.J ? chase(this.sag, sag, 26, dt) : sag;
    O.u -= this.sag;

    // ---- spine: the pelvis, a middle that bends between them, the chest
    const roll = four ? 0 : Q.sway * 0.03, L = m(s.spine, s.spine2);
    const ch = fturn(b0, C.lean + arch, C.twist + this.weave, C.side + roll);
    const mid = fturn(b0, (C.pel + C.lean) / 2 + arch * 0.2, (C.twist + C.hyaw) / 2, (C.side + C.hips) / 2 + roll);
    const waist = pe.at(O, 0, 0, L * 0.26), belly = mid.at(waist, 0, 0, L * 0.34), chest = ch.at(belly, 0, 0, L * 0.4);

    // ---- neck and head, from the chest
    const nb = ch.at(chest, m(0.6, -2), 0, m(5.5, 6.5));
    const nk = fturn(b0, m(C.lean * 0.9, C.lean * 0.96) - C.head * 0.4, C.twist * 0.8 + C.turn * 0.45, C.tilt * 0.5);
    const hd = fturn(b0, m(C.lean * 0.55, -0.5) - C.head, C.twist * 0.62 + C.turn, C.tilt);
    const ne = nk.at(nb, 0, 0, m(s.neck, s.neck2) + C.neck * 7), head = hd.at(ne, m(0.6, 4.5), 0, m(s.headU, 3.4));
    const J = { root, O, inv: C.body > 0.5 ? 0 : inv * (1 - clamp(this.z / (12 * AU), 0, 1)), over, waist, belly, chest, neck: nb, neckE: ne, head };
    for (const n of ['wild', 'jaw', 'grow', 'pull', 'spill', 'hot', 'slack', 'surge', 'two', 'gather', 'feed', 'thrust', 'orb', 'hug', 'cups', 'bier']) J[n] = C[n];
    this.keep(J, 'b', b0); this.keep(J, 'p', pe); this.keep(J, 'm', mid); this.keep(J, 'c', ch); this.keep(J, 'h', hd); this.keep(J, 'n', nk);

    // ---- arms
    const lv = qframe(this.ang + C.yaw, 0, 0), fb = C.body > 0.5 || w < 0.5 ? b0 : mframe(lv.F, lv.S, lv.U), flip = C.body > 0.5 || w < 0.5 ? 1 : over;
    const af = fturn(fb, C.lean * (1 - w), C.twist * (1 - w * 0.4), C.side * (1 - w));
    const aim = vdir([af.F, Math.cos(C.wp) * Math.cos(C.wy)], [af.S, Math.cos(C.wp) * Math.sin(C.wy)], [af.U, Math.sin(C.wp)]);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const sh = ch.at(chest, m(0, 2), sd * m(s.shW, s.shW2), m(s.shU, 2)), h = C['h' + k];
      let to = af.at(chest, h.f, h.s * flip, h.u);
      if (k === 'L' && C.two > 0.01) to = V.lerp(to, vdir([J.aR[2], 1], [aim, -8 * AU]), clamp(C.two, 0, 1));
      const p = four ? clamp(C['p' + k], 0, 1) : 0;
      if (p > 0.001) { const ft = Q.ft[sd > 0 ? 2 : 3]; to = V.lerp(to, { x: ft.x - ca * 3 * AU, y: ft.y - sa * 3 * AU, u: high[sd > 0 ? 2 : 3] + 5.4 * AU }, p); }
      to.u = Math.max(1.8 * AU, to.u);
      const more = sd < 0 ? C.grow : 0;
      // a knight's elbows drop back; a beast's stand out from him and up
      const pole = swing('a' + k, vdir([af.F, m(-0.5, -0.55)], [w > 0.5 ? b0.S : af.S, sd * m(0.62, 0.8)], [w > 0.5 ? { x: 0, y: 0, u: 1 } : af.U, m(-0.6, 0.95)]), sh, to);
      const a = thLimb(sh, to, (m(s.upper, s.upper2) + more * 10) * AU, (m(s.fore, s.fore2) + more * 26) * AU, pole);
      J['a' + k] = [sh, a.mid, a.end];
    }
    J.w = aim;

    // ---- legs. ball: the part of the foot that is on the floor
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, hp = hip(i), air = flying && !!T.air, ft = Q.ft[i], an = air ? { x: ft.x, y: ft.y, u: ft.u } : ankle(i, hp);
      const l = thLimb(hp, an, s.thigh * AU, s.shin * AU, swing('l' + i, vdir([b0.F, 1 - inv * 0.9], [b0.S, sd * m(0.34, 0.8)], [{ x: 0, y: 0, u: 1 }, m(0.2, 0.6) + inv * 0.8]), hp, an));
      // A knee can't whip round his hip. When his foot passes close to his hip, or the floor pushes his
      // knee across, the knee swings over in a few steps and the ankle comes with it, so the bones keep
      // their lengths.
      const len = s.thigh * AU, dirOf = p => ({ x: (p.x - hp.x) / len, y: (p.y - hp.y) / len, u: (p.u - hp.u) / len }), want = dirOf(l.mid);
      const got = this.thigh[i] && w > 0.5 ? thTurn(this.thigh[i], want, 27 * dt) : want;
      this.thigh[i] = got;
      if (got !== want) {
        const was = l.end, k = { x: hp.x + got.x * len, y: hp.y + got.y * len, u: Math.max(AU, hp.u + got.u * len) };
        const d = Math.hypot(was.x - k.x, was.y - k.y, was.u - k.u) || 1, q = s.shin * AU / d;
        l.mid = k; l.end = { x: k.x + (was.x - k.x) * q, y: k.y + (was.y - k.y) * q, u: Math.max(AU, k.u + (was.u - k.u) * q) };
        J['off' + i] = Math.hypot(l.end.x - was.x, l.end.y - was.y, l.end.u - was.u) * ART_S;
      } else J['off' + i] = 0;
      J['l' + i] = [hp, l.mid, l.end];
      const t = m(8, 4.5);
      J['f' + i] = { x: l.end.x + ((ft.x - an.x) + flat.F.x * t * AU), y: l.end.y + ((ft.y - an.y) + flat.F.y * t * AU), u: Math.max(this.z * 0 + 1, l.end.u - (air ? 2 : an.u - ft.u - 1)) };
    }
    J.late = Q.ft.map((ft, i) => this.drop[i] * ART_S + (i < 2 ? J['off' + i] : 0));
    this.sunk = Math.max(0, 7 * AU - (Math.min(O.u, belly.u, chest.u - 3 * AU, head.u - 2 * AU, J.aR[1].u, J.aL[1].u, J.l0[1].u, J.l1[1].u) - this.raise));
    this.J = J;
  }
}
