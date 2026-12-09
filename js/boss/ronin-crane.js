'use strict';
// The spirit crane (plan 19, build step 7): the Ronin General's crane stance sends it.
// Sculpted and lit like the tiger and the game's monsters, never a flat brush shape. Ink-spirit colours: a red-crowned
// crane in paper and ink: white body and flight feathers (their tips dipped in ink), a black neck with a white nape,
// black inner wing feathers that hang over the tail like a bustle, a vermilion crown and a vermilion eye.
// Its own skeleton, built for a crane (the user's rule: each monster's rig fits its own body):
//   - long legs that bend backward at the ankle (a bird's "knee" is its ankle), the thigh hidden in the body
//   - a long neck of six bones that rests in an S and stretches straight out in flight
//   - wings of three bones (arm, forearm, hand) with feathers fanned off them: ten primaries off the hand, twelve
//     secondaries off the forearm, five long tertials by the body, a row of coverts over their roots
// Pose channels: crouch, lift (art px up off the floor), tip (body nose up +), roll, yaw; neck (0 resting S, 1 straight
// out), head (+ up), turn, jaw (the bill open); wing (how high the wings are held), amp (how far they beat), beat (beats
// a second), fold (0 spread, 1 folded), sweep (+ back); tail; legs: 'stand', 'one' (one drawn up), 'trail' (straight
// back, in flight), 'dangle', 'reach' (forward, to strike).

const CR_POSE = { k: 1, crouch: 0, lift: 0, tip: 0.04, roll: 0, yaw: 0, neck: 0, head: 0, turn: 0, jaw: 0, wing: 0, amp: 0, beat: 2, fold: 1, sweep: 0, tail: 0, legs: 'stand', a: 0 };
// art pixels: legs 34 (tibia 17, tarsus 17), body 22 long, neck 6 x 5.6, bill 13; wings arm 13, forearm 15, hand 11,
// primaries up to 30: a wingspan wider than it is tall
const CR_SPEC = { hip: 31, len: 22, tibia: 17, tarsus: 17, hipW: 2.4, neck: 5.6, beak: 13, arm: 13, fore: 15, hand: 11, rate: 12, bob: 2.2, pose: CR_POSE };
// the neck's resting S: each bone's angle up from the body's forward (bottom to top)
const CR_S = [0.85, 1.4, 2.05, 1.95, 1.3, 0.5];

class CraneRig extends MonRig {
  setup() { this.flap = 0; this.fp = null; }
  reset(x, y, a) { super.reset(x, y, a); this.fp = null; }
  solve(dt) {
    const C = this.c, T = this.t, s = this.sp, b0 = this.base(), sc = s.k || 1;
    this.flap = (this.flap + C.beat * dt) % 1;
    const beat = Math.sin(this.flap * TAU), open = clamp(1 - C.fold, 0, 1), at = (o, f, sd, u) => b0.at(o, f * sc, sd * sc, u * sc);
    // the downstroke lifts the body
    const hgt = (s.hip - C.crouch + C.lift) * sc - beat * C.amp * open * s.bob * sc;
    const O = { x: this.x + this.fl.x, y: this.y + this.fl.y, u: this.z + Math.max(2, hgt) * AU };
    const chest = at(O, s.len * 0.42, 0, 1.2), hips = at(O, -s.len * 0.42, 0, 0.6);
    // ---- the neck: up out of the chest in an S at rest, straight out ahead in flight
    const nk = []; let p = at(chest, 1.5, 0, 2.6);
    const breath = Math.sin(this.time * 1.4) * 0.05 * (1 - C.neck);
    for (let i = 0; i < 6; i++) {
      const tw = C.turn * (i + 1) / 6, F = vdir([b0.F, Math.cos(tw)], [b0.S, Math.sin(tw)]), e = lerp(CR_S[i] + breath * (i % 2 ? 1 : -1), -0.04 + C.head * 0.08 * i / 5, C.neck);
      const d = vdir([F, Math.cos(e)], [b0.U, Math.sin(e)]);
      p = { x: p.x + d.x * s.neck * sc * AU, y: p.y + d.y * s.neck * sc * AU, u: p.u + d.u * s.neck * sc * AU }; nk.push(p);
    }
    const hd = fturn(b0, -C.head, C.turn);
    // ---- the legs: the hidden thigh's knee at the body's underside, then the long shin, the ankle bending back,
    // and the foot; where each foot goes is eased so changing how it holds them never snaps
    const legLen = (s.tibia + s.tarsus) * sc;
    const want = i => {
      const sd = i ? -1 : 1, hp = at(hips, 3, sd * s.hipW, -3), mode = T.legs === 'one' && i === 1 ? 'up' : T.legs;
      if (mode === 'stand' || mode === 'one') return this.floor(3 * sc, sd * 3.4 * sc, 0);
      if (mode === 'up') return at(hp, 5, 0, -14);
      if (mode === 'trail') return at(hp, -legLen * 0.96, sd * 0.6, -3);
      if (mode === 'reach') return at(hp, legLen * 0.62, sd * 1.4, -legLen * 0.62);
      return at(hp, -4, sd * 0.8, -legLen * 0.9);                                   // dangle
    };
    if (!this.fp) this.fp = [want(0), want(1)];
    const kk = 1 - Math.exp(-16 * dt);
    const J = { root: { x: this.x, y: this.y, u: this.z }, O, chest, hips, neck: nk, head: p, jaw: C.jaw, open, ca: C.a };
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, hp = at(hips, 3, sd * s.hipW, -3), w = want(i), f = this.fp[i];
      for (const a of ['x', 'y', 'u']) f[a] += (w[a] - f[a]) * kk;
      f.u = Math.max(this.z + 0.3 * AU, f.u);
      const l = ik2(hp, f, s.tibia * sc * AU, s.tarsus * sc * AU, vdir([b0.F, -1], [b0.U, -0.25], [b0.S, sd * 0.08]));
      J['l' + i] = [hp, l.mid, l.end];
    }
    // the way the toes point: along the floor standing, back along the leg in flight
    J.toe = T.legs === 'stand' || T.legs === 'one' ? 1 : 0;
    // ---- the wings: shoulder, elbow, wrist, the tip of the hand. Spread they beat; folded the hand lies back along
    // the body over the tail
    const up = C.wing + beat * C.amp, lag = C.wing + Math.sin(this.flap * TAU - 0.9) * C.amp, sw = C.sweep;
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const dir = (e, w) => vdir([b0.S, sd * Math.cos(e) * Math.cos(w)], [b0.F, -Math.cos(e) * Math.sin(w)], [b0.U, Math.sin(e)]);
      const go = (q, d, l) => ({ x: q.x + d.x * l * sc * AU, y: q.y + d.y * l * sc * AU, u: q.u + d.u * l * sc * AU });
      const nv = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
      const sh = at(chest, -2, sd * 3.6, 3.4);
      const elS = go(sh, dir(up * 0.9, 0.12 + sw), s.arm), wrS = go(elS, dir(lerp(up, lag, 0.5) * 0.85, -0.22 + sw), s.fore), tpS = go(wrS, dir(lag * 0.8, 0.18 + sw), s.hand);
      const elF = go(sh, nv(vdir([b0.F, -0.8], [b0.U, -0.25], [b0.S, sd * 0.12])), s.arm), wrF = go(elF, nv(vdir([b0.F, 0.95], [b0.U, 0.2], [b0.S, sd * 0.12])), s.fore * 0.82), tpF = go(wrF, nv(vdir([b0.F, -1], [b0.U, 0.02], [b0.S, sd * -0.12])), s.hand);
      J['w' + k] = [sh, V.lerp(elF, elS, open), V.lerp(wrF, wrS, open), V.lerp(tpF, tpS, open)];
    }
    J.tail = [at(hips, -3, 0, 1), at(hips, -10, 0, 1 + C.tail * 3)];
    this.keep(J, 'b', b0); this.keep(J, 'h', hd);
    this.J = J;
  }
}

// one feather: a vane either side of its shaft, the last third its own colour (the ink-dipped tips), a lit edge
function CR_feather(M, base, d, side, len, w, z, mat, tip) {
  if (len < 1.5) return;
  const p = (x, s) => M.add(M.add(base, d, len * x), side, w * s);
  M.poly([p(0, -0.4), p(0.66, -0.5), p(0.66, 0.55), p(0, 0.45)], mat, { b: [-0.04, 0.06, 0.13, 0.02], z });
  M.poly([p(0.66, -0.5), p(1, 0.02), p(0.66, 0.55)], tip || mat, { b: [0.04, 0.14, 0.1], z });
  M.rod(p(0.06, 0), p(0.9, 0), mat, 0.5, z + 0.3);
  M.rod(p(0.06, 0.45), p(0.66, 0.55), mat, 0.44, z + 0.2);
}

const CRANE = KITS.crane = {
  name: 'Spirit crane', box: [130, 160, 50], tilt: 0.5,
  rig: (x, y, a, k = 1) => new CraneRig({ ...CR_SPEC, k }, x, y, a),
  spec: CR_SPEC,
  pal: {
    // paper white, shading to a cool grey (like the tiger's white)
    plume: [['#55535e', '#7c7a85', '#a3a1a6', '#c8c5c2', '#e2ded4', '#f2eee4', '#fdfaf1'], 'veil', 1],
    // ink: the neck, the inner wing, the wing tips
    ink: [['#030305', '#08070b', '#0f0e14', '#18161e', '#24222c', '#363440'], 'body', 1],
    bill: [['#34362a', '#565a40', '#7c8058', '#a2a674', '#c4c696', '#dedcb8'], 'bone', 0],
    leg: [['#050507', '#0c0c10', '#16161c', '#22222a', '#32323c'], 'body', 3],
    crown: [['#3a0806', '#7a140e', '#b4261a', '#dc4030', '#f4684e'], 'body', 1],
  },
  light: { eye: '#f05a3a', glow: '#ff5a3a', hot: '#ffffff' },

  paint(M, J, K, f) {
    const q = f.m || {}, b = M.fr(J, 'b'), h = M.fr(J, 'h'), s = CR_SPEC, sc = q.k || 1, zero = { x: 0, y: 0, u: 0 };
    const chest = M.L(J.chest), hips = M.L(J.hips), head = M.L(J.head), nk = J.neck.map(M.L), back = M.sub(zero, b.F);
    const A = (p, f2, sd, u) => b.at(p, f2 * sc, sd * sc, u * sc), H = (f2, sd, u) => h.at(head, f2 * sc, sd * sc, u * sc), R = r => r * sc;
    // ---- the body: an egg, a full breast, a long back
    M.mass(A(chest, 1, 0, -0.5), hips, R(8.4), R(7.2), 'plume', 0.55);
    M.mass(A(chest, 2.8, 0, -1.2), A(chest, -2.5, 0, -3), R(7.2), R(6.4), 'plume', 0.55);
    M.mass(A(chest, -1, 0, 3), A(hips, 0, 0, 2.4), R(6.6), R(6), 'plume', 0.55);
    // a short white tail, mostly hidden under the black plumes
    for (const sd of [-1, 0, 1]) CR_feather(M, A(hips, -1, sd * 1.5, 1.4), M.norm(M.add(M.add(back, b.U, -0.12), b.S, sd * 0.25)), b.S, R(11), R(3.4), 0.1, 'plume');
    // ---- the neck: black, with a white nape down the back of its upper half
    const np = [A(chest, 1.5, 0, 2.6), ...nk];
    for (let i = 0; i < np.length - 1; i++) {
      const r0 = R(lerp(3.6, 1.7, Math.sqrt(i / 6))), r1 = R(lerp(3.6, 1.7, Math.sqrt((i + 1) / 6)));
      M.mass(np[i], np[i + 1], r0, r1, i === 0 ? 'plume' : 'ink', 0.5);
      if (i >= 3) { const d = M.norm(M.sub(np[i + 1], np[i])), nape = M.norm(M.sub(M.add(zero, back, 1), d, (back.x * d.x + back.y * d.y + back.u * d.u))); M.mass(M.add(np[i], nape, r0 * 0.55), M.add(np[i + 1], nape, r1 * 0.55), r0 * 0.6, r1 * 0.6, 'plume', 0.5); }
    }
    // ---- the head: white cheeks, a black throat and face, the red crown; a long bill
    M.mass(H(-1.4, 0, 0.3), H(1.4, 0, 0), R(2.9), R(2.4), 'plume', 0.6);
    M.mass(H(1, 0, -1.1), H(-1.6, 0, -2.6), R(1.9), R(1.8), 'ink', 0.5);
    M.mass(H(1.8, 0, 0.6), H(2.4, 0, -0.6), R(1.7), R(1.5), 'ink', 0.5);
    M.mass(H(-0.8, 0, 2.1), H(1.3, 0, 1.8), R(1.6), R(1.3), 'crown', 1.3);
    const jd = M.norm(M.add(h.F, h.U, -0.08 - J.jaw * 0.55));
    M.mass(H(1.8, 0, 0.3), H(2.2 + s.beak, 0, -0.7), R(1.05), R(0.2), 'bill', 1.4);
    M.mass(H(1.8, 0, -0.45), M.add(H(1.8, 0, -0.45), jd, R(s.beak * 0.94)), R(0.8), R(0.2), 'bill', 1.2);
    // ---- the legs: feathered thighs, then thin black shins, a knobbed ankle, long toes
    for (let i = 0; i < 2; i++) {
      const [hp, an, ft] = J['l' + i].map(M.L), sd = i ? -1 : 1;
      M.mass(hp, M.mix(hp, an, 0.3), R(2.8), R(1.7), 'plume', 0.5);
      M.mass(hp, an, R(1.25), R(1), 'leg', 1); M.ball(an, R(1.3), 'leg', 1); M.mass(an, ft, R(0.95), R(0.85), 'leg', 1);
      const tf = J.toe ? M.norm(M.add(b.F, b.S, sd * 0.1)) : M.norm(M.sub(ft, an));
      for (const t of [-0.55, 0, 0.55]) M.mass(ft, M.add(ft, M.norm(M.add(tf, b.S, t)), R(5.6)), R(0.75), R(0.45), 'leg', 1);
      M.mass(ft, M.add(ft, tf, R(-2.4)), R(0.6), R(0.4), 'leg', 1);
    }
    // ---- the wings
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, wr, tp] = J['w' + k].map(M.L), open = J.open, hand = M.norm(M.sub(tp, wr)), span = M.norm(M.sub(tp, sh));
      // the feathers lie in the wing's own plane: across the span, and back
      const nrm = M.norm(M.cross(span, back)), side = d => M.norm(M.cross(nrm, d)), down = M.add(zero, b.U, -1);
      // folded, every feather lies back along the body, shorter where it's tucked under the others
      const fd = 1 - open, inw = M.add(zero, b.S, -sd * 0.08 * fd);
      // tertials: long, black, drooping over the tail (the bustle when folded)
      for (let j = 0; j < 5; j++) { const t = j / 4, d = M.norm(M.add(M.add(M.add(back, down, lerp(0.5, 0.25, t) * lerp(0.6, 1, fd)), span, 0.08 * open), inw, 1)); CR_feather(M, M.mix(el, sh, 0.15 + t * 0.7), d, side(d), R(lerp(24, 17, t)), R(4.2), 0.4 + j * 0.03, 'ink'); }
      // secondaries: black, hung back off the forearm (tucked flat under the coverts when folded)
      for (let j = 0; j < 12; j++) { const t = j / 11, d = M.norm(M.add(M.add(M.add(back, down, 0.12 * open + 0.02), span, lerp(0.1, -0.05, t) * open), inw, 1)); CR_feather(M, M.mix(wr, el, t), d, side(d), R(lerp(19, 21, t) * (0.95 + hash2(j, sd, 3) * 0.1) * lerp(1, 0.7, fd)), R(4), 0.8 + j * 0.02, 'ink'); }
      // primaries: white, long, fanned off the hand, their tips dipped in ink; outer ones lead
      for (let j = 0; j < 10; j++) { const t = j / 9, d = M.norm(M.add(M.add(M.add(M.add(zero, hand, lerp(1, 0.3, t) * lerp(1, 0.4, fd)), back, lerp(0.12, 0.95, t) + fd * 0.6), down, 0.06 + fd * 0.05), inw, 1)); CR_feather(M, M.mix(tp, wr, t * 0.88), d, side(d), R(lerp(30, 22, t) * (0.96 + hash2(j, sd, 7) * 0.08) * lerp(1, 0.62, fd)), R(4.2), 1.2 + (9 - j) * 0.03, 'plume', 'ink'); }
      // coverts over the roots, and the soft leading edge over the bones
      for (let j = 0; j < 12; j++) { const t = j / 11, d = M.norm(M.add(back, down, 0.1)); CR_feather(M, M.add(M.mix(tp, el, t), d, R(-1)), d, side(d), R(lerp(9, 11, t)), R(4), 1.8 + j * 0.02, 'plume'); }
      M.mass(sh, el, R(3), R(2.3), 'plume', 0.6); M.mass(el, wr, R(2.3), R(1.7), 'plume', 0.6); M.mass(wr, tp, R(1.7), R(1), 'plume', 0.6);
    }
    M.flush();
    // the eye: vermilion, on whichever side shows
    for (const sd of [-1, 1]) M.eye(H(0.4, sd * 2.3, 0.5), M.norm(M.add(h.F, h.S, sd * 1.6)), 1, R(2.2), 0.45);
    // ---- written in from the head back (q.born), and gone back to ink from the tail forward (q.gone): pixels past the
    // edge are not there yet, those at it are wet ink, dithered since a pixel can't be half there
    const born = q.born ?? 1, gone = q.gone || 0, burst = q.burst || 0;
    if (born < 1 || gone > 0 || burst > 0) {
      const hq = M.Q(head), tq = M.Q(M.L(J.tail[1])), ax = tq.x - hq.x, ay = tq.y - hq.y, a2 = ax * ax + ay * ay || 1, band = 0.35;
      const wrF = born < 1 ? lerp(-0.4 - band, 1.5, born) : 99, gnF = gone > 0 ? lerp(1.5 + band, -0.4, gone) : -99, ink = K.R.ink;
      for (let y = 0; y < PR.h; y++) for (let x = 0; x < PR.w; x++) {
        const i = y * PR.SW + x; if (!PR.col[i]) continue;
        const t = ((x + PR.ox - hq.x) * ax + (y + PR.oy - hq.y) * ay) / a2, a = Math.min(clamp((wrF - t) / band, 0, 1), clamp((t - gnF) / band, 0, 1)), n = inoise2(43, x / 2.5, y / 2.5) * 0.85 + hash2(x, y, 43) * 0.15;
        if (n >= a) PR.col[i] = 0; else if (a < 0.5 && n > a * 0.6) PR.col[i] = ink[1];
        if (burst > 0 && PR.col[i]) { const hb = hash2(x >> 1, y >> 1, 53); if (hb < burst * 1.15) PR.col[i] = 0; else if (hb < burst + 0.45) PR.col[i] = ink[1]; }
      }
    }
  },
};
// its poses (also used by the test page)
const CR_POSES = {
  stand: { legs: 'one', fold: 1, neck: 0, head: 0, wing: 0, amp: 0, tip: 0.06 },
  call: { legs: 'stand', fold: 0, wing: 0.95, amp: 0.1, beat: 0.7, neck: 0.15, head: 0.5, tip: 0.3, jaw: 0.7, sweep: 0.1 },
  fly: { legs: 'trail', fold: 0, wing: 0.12, amp: 0.8, beat: 2.1, neck: 1, head: -0.05, tip: 0, lift: 46 },
  glide: { legs: 'trail', fold: 0, wing: 0.1, amp: 0.06, beat: 0.8, neck: 1, head: 0, tip: 0.02, lift: 46 },
  rise: { legs: 'dangle', fold: 0, wing: 0.5, amp: 0.95, beat: 2.8, neck: 0.65, head: 0.2, tip: 0.4, lift: 24 },
  dive: { legs: 'trail', fold: 0.6, wing: 0.7, amp: 0.04, beat: 1, neck: 1, head: 0, tip: -0.75, lift: 40, sweep: 0.5 },
  strike: { legs: 'reach', fold: 0.1, wing: 1.05, amp: 0, beat: 1, neck: 1, head: -0.25, tip: -0.45, lift: 18, jaw: 0.5, sweep: 0.55 },
};
