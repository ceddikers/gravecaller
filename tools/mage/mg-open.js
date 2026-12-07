'use strict';
// The Archmage, act 2, third try: "the Opened Book" (a concept, tools/ only).
// The user's transformation, kept: the staff driven into his chest, the body swelling and splitting, arms grown long with
// extra joints, runes burned open on the skin, the staff fused into an arm-blade; fast and savage.
// What the raid-boss study added (lessons, not any one boss):
//   - one picture you know at a glance: he is split open down the front like a book, the two halves of his body standing
//     apart with open air between them, so the floor shows through him
//   - the weak point is plain to see: the staff's stone hangs in the gap where his heart was, bound to his ribs by threads
//     of light, like a book's binding
//   - his power shown as a shape, not only as light: a broken ring of the stone's shards turning behind his head
//   - lopsided on purpose: one arm a clawed hand, the other a blade, one shoulder still wearing its iron
//   - long limbs that reach across the arena, and a head small against the body (the man he was, still in the hood,
//     peering out between the halves)
// His own skeleton, built for this body:
//   legs    long hound's legs, on the toes, the heel high behind; he stands tall and stoops
//   spine   two bones up from the pelvis, then it forks: two half-spines of three bones each lean apart, each carrying
//           one shoulder and half a ribcage
//   neck    the bare spine goes on up through the gap between the halves to the head
//   arms    four bones each, folding like a spider's; they hang to the floor
const MG3_SPEC = {
  hip: 60, lum: 10, half: 17, hipW: 8, thigh: 28, shin: 30, meta: 20, neck: 8, necks: 3,
  upper: 31, fore: 30, third: 26, fourth: 20, rate: 17, bob: 2.4,
  gait: { off: [0, 0.5], duty: 0.56, stride: 58, ext: 0.1, lift: 9, prompt: 1, trig: 3, reach: 32, min: 14 },
};
const MG3_HOMES = [{ f: 2, s: 13 }, { f: -2, s: -13 }];
// Channels: crouch, fwd, lift, tip, roll, yaw (as other rigs); lean (+ stoops forward), twist, side; spread (how far the
// halves stand apart, 0 shut to 1 wide open); neck and head (+ up), turn, tilt; hR and hL (where each hand is, from the
// floor under him: forward, to his right, up); wy and wp (the blade's yaw and pitch from his body)
const MG3_POSE = {
  k: 1, crouch: 0, fwd: 0, lift: 0, tip: 0, roll: 0, yaw: 0, lean: 0.35, twist: 0, side: 0, spread: 0.55, neck: 0.1, head: -0.1, turn: 0, tilt: 0,
  hR: { f: 40, s: 52, u: 48 }, hL: { f: 40, s: -32, u: 30 }, wy: 0.8, wp: 0.5, stand: null, hurry: 0,
};
const MG3_BLADE = 78;
const MG3_RAG_N = 13, MG3_RAG_A = Array.from({ length: MG3_RAG_N }, (_, j) => lerp(0.22, TAU - 0.22, j / (MG3_RAG_N - 1)));

class Mg3Rig extends MonRig {
  setup() {
    this.feet = new Feet(this, MG3_HOMES, { ...this.sp.gait });
    // the robe's skirt, torn open at the front, still hanging from his loins
    this.rags = new ChHang({ len: MG3_RAG_A.map((a, j) => 22 + hash2(j, 5, 17) * 16 + (1 - Math.cos(a)) * 6), gap: 4.4, spread: 0.9, rows: 8, g: 900, air: 2.6, body: 1, seed: 1.7, wind: 0.8, most: 900, wide: 0.9, slack: 0.85, stiff: 0.35 });
    this.arm = {};
  }
  reset(x, y, a) { super.reset(x, y, a); if (this.rags) this.rags.n = null; this.arm = {}; }
  solve(dt) {
    const C = this.c, s = this.sp, b0 = this.base(), root = { x: this.x, y: this.y, u: this.z };
    // in the air (a leap), the feet are drawn up under him
    this.feet.update(dt, this.z > 2 * AU ? i => { const h = this.feet.home(i); return { x: h.x, y: h.y, u: Math.max(0, this.z - 34 * AU) }; } : undefined);
    const bob = this.feet.bob * s.bob, bt = this.feet.beat(0.05);
    const O = b0.at({ x: this.x + this.fl.x, y: this.y + this.fl.y, u: this.z }, C.fwd, 0, s.hip - C.crouch + bob + C.lift);
    const mid = fturn(b0, C.lean * 0.4, C.twist * 0.3, C.side * 0.3 + bt.over * 0.04), ch = fturn(b0, C.lean, C.twist, C.side), hf = fturn(b0, C.lean * 0.45, C.twist, C.side);
    // two bones up from the pelvis to where he forks
    const lum = [O, mid.at(O, 0, 0, s.lum)]; lum.push(ch.at(lum[1], 0, 0, s.lum));
    const fork = lum[2];
    // the halves: each bone leans further out than the one below it, and further forward, so he stoops over his own gap
    const halves = {};
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const P = [mgAdd(fork, hf.S, sd * (2 + C.spread * 6) * AU)];
      for (let j = 0, p = P[0]; j < 3; j++) {
        const a = 0.36 + C.spread * 0.6 - j * 0.04, h = 0.02 + j * 0.12;
        p = mgAdd(p, mgNorm(vdir([hf.U, Math.cos(a)], [hf.S, sd * Math.sin(a)], [hf.F, h])), s.half * AU); P.push(p);
      }
      halves[k] = P;
    }
    // the bare spine up through the gap to the head
    const neck = [];
    let q = ch.at(fork, 1, 0, 2);
    for (let j = 0; j < s.necks; j++) { neck.push(q); q = fturn(ch, -(C.neck + 0.5 - j * 0.35), C.turn * (j + 1) / (s.necks + 1), 0).at(q, 0, 0, s.neck); }
    neck.push(q);
    const hd = fturn(fturn(b0, -C.head, C.twist + C.turn, C.tilt), 0, 0, 0), head = hd.at(q, 1, 0, 2);
    const J = { root, O, fork, head, lum, neck, hR: halves.R, hL: halves.L, lie: 0 };
    const shoulders = {};
    this.keep(J, 'b', b0); this.keep(J, 'm', mid); this.keep(J, 'c', hf); this.keep(J, 'h', hd);
    // legs: on the toes, the heel high behind
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, hip = mid.at(O, 0, sd * s.hipW, -2), ft = this.feet.ft[i], foot = { x: ft.x, y: ft.y, u: ft.u + 1 * AU };
      const hock = mgAdd(foot, mgNorm(vdir([b0.F, -0.5], [b0.U, 0.86], [b0.S, sd * 0.05])), s.meta * AU);
      const l = ik2(hip, hock, s.thigh * AU, s.shin * AU, vdir([b0.F, 1], [b0.S, sd * 0.25], [b0.U, -0.1]));
      J['l' + i] = [hip, l.mid, l.end, foot];
    }
    // the arms: four bones, folded like a spider's. Each step the joints are nudged the way they fold (the elbow up and
    // out, the next joint forward and down, the next out again), then pulled straight to reach the hand
    const Ls = [s.upper, s.fore, s.third, s.fourth].map(v => v * AU), reach = Ls.reduce((a, v) => a + v, 0) * 0.97, nudge = Math.min(1, dt * 40) * 2.2 * AU;
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const H1 = halves[k][1], H2 = halves[k][2], sh = mgAdd({ x: lerp(H1.x, H2.x, 0.7), y: lerp(H1.y, H2.y, 0.7), u: lerp(H1.u, H2.u, 0.7) }, ch.S, sd * 7 * AU), h = C['h' + k], T0 = b0.at(root, h.f, h.s, h.u), d0 = { x: T0.x - sh.x, y: T0.y - sh.y, u: T0.u - sh.u }, dl = Math.hypot(d0.x, d0.y, d0.u) || 1;
      const T = dl > reach ? mgAdd(sh, d0, reach / dl) : T0;
      let P = this.arm[k];
      if (!P) { P = [sh]; for (let j = 1; j < 5; j++) P.push(mgAdd(sh, mgNorm(vdir([ch.S, sd], [ch.U, j % 2 ? 0.3 : -0.9], [ch.F, 0.3])), (Ls[0] + Ls[1] + Ls[2] + Ls[3]) * j / 4.4)); }
      const pole = [null, vdir([ch.S, sd * 0.8], [ch.U, 0.7], [ch.F, -0.5]), vdir([ch.F, 0.8], [ch.U, -0.6], [ch.S, sd * 0.2]), vdir([ch.S, sd * 0.7], [ch.U, 0.5], [ch.F, 0.2])];
      for (let j = 1; j < 4; j++) P[j] = mgAdd(P[j], pole[j], nudge);
      for (let it = 0; it < 12; it++) {
        P[4] = T; for (let j = 3; j >= 0; j--) P[j] = mgAdd(P[j + 1], mgNorm({ x: P[j].x - P[j + 1].x, y: P[j].y - P[j + 1].y, u: P[j].u - P[j + 1].u }), Ls[j]);
        P[0] = sh; for (let j = 1; j < 5; j++) P[j] = mgAdd(P[j - 1], mgNorm({ x: P[j].x - P[j - 1].x, y: P[j].y - P[j - 1].y, u: P[j].u - P[j - 1].u }), Ls[j - 1]);
      }
      for (let j = 1; j < 5; j++) P[j].u = Math.max(P[j].u, 1.5 * AU);
      this.arm[k] = P; J['a' + k] = P.map(p => ({ ...p })); J['s' + k] = sh;
    }
    const aim = (fr, y, p) => vdir([fr.F, Math.cos(p) * Math.cos(y)], [fr.S, Math.cos(p) * Math.sin(y)], [fr.U, Math.sin(p)]);
    J.w = aim(b0, C.wy, C.wp);
    // the skirt, from a ring round his loins, open at the front
    const ring = a => mid.at(O, Math.cos(a) * 11, Math.sin(a) * 12.5, 3);
    const keepOut = p => {
      mgKeep(p, O, fork, 12 * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, hk] = J['l' + i]; mgKeep(p, hp, kn, 6.8 * AU); mgKeep(p, kn, hk, 4.6 * AU); }
      p.u = Math.max(0.8 * AU, p.u);
    };
    const v = Math.hypot(this.vx || 0, this.vy || 0);
    this.rags.push = { x: -(this.vx || 0) * 0.9, y: -(this.vy || 0) * 0.9, u: v * 0.2 };
    this.rags.step(dt, MG3_RAG_A.map(ring), keepOut, this.time); J.rags = this.rags.out();
    this.J = J;
  }
}

const MAGE3 = KITS.mage3 = {
  name: 'the Archmage', box: [180, 250, 110], tilt: 0.5, burn: 1.1, flash: 0.22,
  rig: (x, y, a) => new Mg3Rig({ ...MAGE3.spec }, x, y, a),
  spec: { ...MG3_SPEC, pose: MG3_POSE },
  // his ribs bare: paler than the rest of his bone
  pal: { ...MAGE.pal, rib: [['#1d1a17', '#332e29', '#4c453d', '#675e53', '#82786a', '#9c9182'], 'iron', 2] },
  light: MAGE.light,

  paint(M, J, K, f) {
    const q = f.m, R = K.R, m = K.m, hot = q.hot || 0;
    const b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), fork = M.L(J.fork), lum = J.lum.map(M.L), neck = J.neck.map(M.L), head = M.L(J.head), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const splits = [], glows = [], threads = [];
    const half = { R: J.hR.map(M.L), L: J.hL.map(M.L) };

    // ---- legs: long, on the toes, the robe's wraps still round the thighs; a spur from each heel, three clawed toes
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, hk, ft] = J['l' + i].map(M.L), tF = way(b.F, 1, b.S, sd * 0.12);
      M.mass(hp, kn, 9.6, 6.2, 'flesh', 0.5);
      M.mass(M.mix(hp, kn, 0.1), M.mix(hp, kn, 0.75), 9.2, 6.4, 'robeIn', 0.3);
      M.mass(kn, hk, 5.4, 3.2, 'flesh', 0.5);
      M.ball(kn, 5.4, 'flesh', 0.5);
      M.ball(hk, 3.2, 'flesh', 0.5);
      M.horn(hk, way(b.F, -1, up, 0.5), neg(up), 5.4, 1.4, 'bone', 2, 1.1);
      M.mass(hk, M.add(ft, up, 1.6), 3, 2.6, 'flesh', 0.5);
      splits.push([M.mix(kn, hk, 0.15), M.mix(kn, hk, 0.55), M.mix(kn, hk, 0.9)].map((p, j) => M.add(p, b.F, 3 + (j % 2) * 0.5)));
      for (const z of [-1, 0, 1]) { const t0 = M.add(M.add(ft, b.S, z * 2.2), up, 1.4), t1 = M.add(M.add(t0, way(tF, 1, b.S, z * 0.45), 6.4), up, -0.8); M.mass(t0, t1, 1.7, 1.2, 'flesh', 0.5); M.horn(t1, way(tF, 1, up, -0.6), neg(up), 3.4, 0.9, 'claw', 2, 1.4); }
    }

    // ---- the loins and the two bones up to where he forks: thick, swollen
    M.ball(M.add(O, mid.F, -1), 11, 'flesh', 0.5);
    M.mass(lum[0], lum[1], 10.6, 10.6, 'flesh', 0.5);
    M.mass(lum[1], lum[2], 10.6, 8, 'flesh', 0.5);
    { const ring = twRing(M, M.add(O, mid.U, 3), mid.S, mid.F, 12.6, 11.6, 18); for (let j = 0; j < 18; j++) M.mass(ring[j], ring[j + 1], 2, 2, 'leather', 0.5); M.ball(M.add(M.add(O, mid.U, 3), mid.F, 11.6), 2.6, 'brass', 1.3); }
    chSheet(chFine(grid(J.rags, MG3_RAG_N), 8, 18), {
      front: (u, v) => (v > 0.55 + hash2(Math.floor(u * 26), 13, 7) * 0.45 ? 0 : m.robe), back: (u, v) => (v > 0.55 + hash2(Math.floor(u * 26), 13, 7) * 0.45 ? 0 : m.robeIn),
      least: 0.26, gloss: 0.06, knee: 0.5, con: 1.25, shade: (u, v) => Math.sin(u * 31) * 0.07 * v - 0.03 });
    // the bottom of the split: the cut runs down his belly to the fork, its edges bone
    for (const sd of [-1, 1]) splits.push([M.add(M.add(lum[1], c.F, 11), c.S, sd * 3), M.add(M.add(fork, c.F, 10), c.S, sd * 6)]);

    // ---- the two halves: each a heavy body of its own, skin outside, the cut edge inside lined with ribs that curl
    // toward the gap and stop short of each other
    const ribTips = { R: [], L: [] };
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const P = half[k], R0 = [11, 10.6, 8.6, 5.6];
      for (let j = 0; j < 3; j++) M.mass(P[j], P[j + 1], R0[j], R0[j + 1], 'flesh', 0.5);
      // the back of the half, swollen over the shoulder blade, out to the side
      M.mass(M.add(M.add(P[0], c.F, -4), c.S, sd * 5), M.add(M.add(P[2], c.F, -5), c.S, sd * 4), 9.6, 7.4, 'flesh', 0.5);
      // the cut face: a ridge of bone down its inner edge, and the ribs: long, bare, curving across the gap toward the
      // other half's like teeth, never meeting
      for (let j = 0; j < 3; j++) M.mass(M.add(M.add(P[j], c.S, -sd * (R0[j] - 2.4)), c.F, 3), M.add(M.add(P[j + 1], c.S, -sd * (R0[j + 1] - 2.4)), c.F, 3), 2.6, 2.2, 'bone', 1);
      for (let j = 0; j < 6; j++) {
        const t = 0.15 + j * 0.42, i0 = Math.min(2, Math.floor(t)), p = M.mix(P[i0], P[i0 + 1], t - i0), r = lerp(R0[i0], R0[i0 + 1], t - i0), len = 15 - Math.abs(j - 2) * 1.6;
        const a = M.add(M.add(p, c.S, -sd * (r - 3)), c.F, 4.5), b1 = M.add(M.add(M.add(a, c.S, -sd * len * 0.55), c.F, 4.4), c.U, -1.6), tip = M.add(M.add(M.add(b1, c.S, -sd * len * 0.45), c.F, 0.4), c.U, 2.4);
        mgCurve(M, [a, b1, tip], 2.4, 0.8, 'rib', 1.3, 4);
        ribTips[k].push(tip);
      }
      // outside: the skin split along its length, runes burning in the cracks
      splits.push([0.2, 1, 1.8, 2.7].map(t => { const i0 = Math.min(2, Math.floor(t)); return M.add(M.add(M.mix(P[i0], P[i0 + 1], t - i0), c.S, sd * 10), c.F, -2); }));
      splits.push([0.6, 1.5, 2.4].map(t => { const i0 = Math.min(2, Math.floor(t)); return M.add(M.add(M.mix(P[i0], P[i0 + 1], t - i0), c.F, -9), c.U, 2); }));
      // the shoulder, low on the half, a great ball
      const sh = M.L(J['s' + k]);
      M.ball(sh, 10.4, 'flesh', 0.5);
      M.mass(M.mix(P[1], P[2], 0.6), sh, 9, 9.6, 'flesh', 0.5);
      // the top of each half tapers to a crest of bone, a shard of the stone breaking out beside it
      const top = M.norm(M.sub(P[3], P[2])), crest = M.add(P[3], top, 3);
      M.horn(crest, way(top, 1, c.S, sd * 0.25, c.F, -0.2), c.F, 14, 5, 'bone', 3, 1.1);
      const sd2 = way(c.U, 1, c.S, sd * 0.7, c.F, -0.5); mgStone(M, M.add(M.add(P[2], sd2, 10), c.F, -4), sd2, 2.6, 8, 'stone', -0.04); glows.push(M.add(M.add(P[2], sd2, 13), c.F, -4));
    }
    // his right shoulder still wears the iron it wore as a man, split and bent outward by what grew under it
    { const sh = M.L(J.sR); for (let j = 0; j < 3; j++) { const a = -0.5 + j * 0.5, d = way(c.U, Math.cos(a) * 0.9, c.S, 0.8, c.F, Math.sin(a)); M.poly([M.add(sh, d, 8), M.add(M.add(sh, d, 15), c.F, 4), M.add(M.add(sh, d, 16), c.F, -4), M.add(M.add(sh, d, 9), c.F, -5)], 'iron', { b: 0.1 * j }); } M.horn(M.add(sh, way(c.U, 1, c.S, 0.6), 14), way(c.U, 1, c.S, 0.5), c.F, 9, 2.2, 'iron', 2, 1.2); }

    // ---- the gap: the stone where his heart was, the bare spine going up past it to the head
    const core = M.add(M.add(fork, c.U, 16), c.F, 4);
    for (let j = 0; j < neck.length - 1; j++) { M.mass(neck[j], neck[j + 1], 3.4, 3, 'bone', 1); M.ball(neck[j], 4, 'bone', 1); M.horn(neck[j], way(c.F, -1, up, 0.3), up, 4.2, 1.2, 'bone', 2, 1.1); }
    if (!q.noheart) {   // (the raid mechanics take the heart out: mg-mech.js)
      mgStone(M, core, way(c.U, 1, c.F, 0.15), 5.6, 9, 'stone', 0.1);
      for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + 0.4, d = way(c.S, Math.cos(a), c.F, Math.sin(a) * 0.6, up, 0.2); mgStone(M, M.add(core, d, 7), d, 1.3, 3, 'stone', 0); }
      glows.push(core);
      for (const k of ['R', 'L']) for (const t of ribTips[k]) threads.push([core, t]);
    }
    // the staff's foot, still through him: out of his back below the fork, its iron shoe and a tangle of root
    { const back = M.add(M.add(lum[1], c.F, -11), c.U, 2), d = way(c.F, -1, up, -0.25); M.mass(back, M.add(back, d, 14), 3.4, 2.8, 'wood', 0.4); M.ball(M.add(back, d, 15), 3.2, 'iron', 1.2); for (let j = 0; j < 3; j++) { const o = way(c.S, j - 1, up, 0.6); mgCurve(M, [M.add(back, d, 2), M.add(M.add(back, d, 5), o, 4), M.add(M.add(back, d, 3), o, 8)], 1.1, 0.5, 'wood', 0.4, 3); } }

    // ---- the head: the man he was, still in his hood, small against what he became, peering out between the halves
    const HZ = 1.45, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ), hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl);
    hm(H(-0.6, 0, 0.6), H(1, 0, 0.4), 4.3, 4, 'flesh', 0.5);
    hm(H(-1.2, 0, 1.4), H(1.1, 0, 1), 5.2, 4.6, 'wool', 0.3);
    M.horn(H(-2.4, 0, 4.4), way(h.F, -1, up, 0.5), up, 7 * HZ, 2 * HZ, 'wool', 2, 0.6);
    for (const sd of [-1, 1]) hm(H(0.6, sd * 3.6, 0.6), H(2, sd * 3.6, -2.4), 1.6, 1.4, 'wool', 0.3);
    hm(H(1.7, 0, 0.6), H(2.5, 0, 0.2), 2.6, 2.2, 'void', 0);
    mgCurve(M, [H(2.3, 0, -2.2), M.add(H(2.6, 0, -3.6), c.U, -5), M.add(H(2.4, 0, -4), c.U, -12)], 2.2, 0.8, 'beard', 0.4, 4);
    for (let j = 0; j < 2; j++) M.ball(M.add(H(2.5, 0, -3.8), c.U, -6 - j * 4), 1.6, 'iron', 1.3);

    // ---- the arms: four bones, a knot of bone with a spur at each joint
    const ends = {};
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const P = J['a' + k].map(M.L), r = [8.4, 6.4, 5.2, 4.4, 3.8];
      for (let j = 0; j < 3; j++) {
        // each bone thick near its upper end, thin toward the next joint, so the limb reads as muscle on bone
        M.mass(P[j], P[j + 1], r[j] * 0.8, r[j + 1] * 0.62, 'flesh', 0.5);
        M.mass(M.mix(P[j], P[j + 1], 0.12), M.mix(P[j], P[j + 1], 0.55), r[j] * 1.08, r[j] * 0.8, 'flesh', 0.5);
        if (j) { M.ball(P[j], r[j] * 0.78, 'bone', 1); M.horn(P[j], way(M.sub(P[j], P[j - 1]), 0.7, M.sub(P[j], P[j + 1]), 0.7), up, 6 + j * 1.8, 2, 'bone', 2, 1.1); }
        splits.push([M.mix(P[j], P[j + 1], 0.12), M.mix(P[j], P[j + 1], 0.55), M.mix(P[j], P[j + 1], 0.9)].map((p, i) => M.add(p, up, 2.4 + (i % 2) * 0.6)));
      }
      M.ball(P[3], r[3] * 0.8, 'bone', 1); M.horn(P[3], way(M.sub(P[3], P[2]), 0.7, M.sub(P[3], P[4]), 0.7), up, 8, 2, 'bone', 2, 1.1);
      ends[k] = P;
    }
    // his left: the fourth bone ends in a long hand, five fingers of three joints, claws
    { const P = ends.L, kn = P[3], en = P[4], fore = M.norm(M.sub(en, kn)), side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? b.F : up)), bk = M.norm(M.cross(side, fore));
      M.mass(kn, en, 4.4, 3.6, 'flesh', 0.5);
      M.mass(M.add(en, fore, -1), M.add(en, fore, 3), 4.4, 4.2, 'flesh', 0.5);
      for (let n = -2; n <= 2; n++) {
        const a = M.add(M.add(en, side, n * 1.9), fore, 3), t1 = M.add(M.add(a, fore, 6 - Math.abs(n) * 0.8), side, n * 0.8), t2 = M.add(M.add(t1, fore, 4), bk, -2.2), t3 = M.add(M.add(t2, fore, 2), bk, -3);
        M.mass(a, t1, 1.8, 1.5, 'flesh', 0.5); M.mass(t1, t2, 1.5, 1.2, 'flesh', 0.5);
        M.horn(t2, M.norm(M.sub(t3, t2)), bk, 4.6, 1.1, 'claw', 2, 1.4);
      }
      mgStone(M, M.add(M.add(en, bk, 4), fore, -1), bk, 2.2, 2.6, 'stone', 0.04);
      glows.push(M.add(en, bk, 4.2));
    }
    // his right: the fourth bone is the staff's trunk grown into him, roots gripping the joint; from its stone the trunk
    // goes on as a long split blade
    { const P = ends.R, kn = P[3], en = P[4], d = M.norm(M.D(J.w)), fore = M.norm(M.sub(en, kn));
      M.mass(kn, M.mix(kn, en, 0.3), 4.4, 4, 'flesh', 0.5);
      M.mass(M.mix(kn, en, 0.15), en, 3.8, 4.4, 'wood', 0.45);
      for (let j = 0; j < 4; j++) { const a = j / 4 * TAU, o = way(M.cross(fore, b.F), Math.cos(a), M.cross(fore, M.cross(fore, b.F)), Math.sin(a)); mgCurve(M, [M.add(M.mix(kn, en, 0.3), o, 3.4), M.add(kn, o, 4.6), M.add(M.mix(P[2], kn, 0.7), o, 3.6)], 1.2, 0.5, 'wood', 0.4, 3); }
      mgStone(M, en, d, 4.8, 6, 'stone', 0.06);
      glows.push(en);
      const n0 = M.cross(d, up), n1 = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, b.F)) : M.norm(n0), e1 = M.norm(M.cross(n1, d));
      const e = M.norm(M.add(e1, n1, 0.85)), n = M.norm(M.cross(d, e));
      const at = (x, w = 0, z = 0) => M.add(M.add(M.add(en, d, x), e, w), n, z), L = MG3_BLADE, w = x => (x > L - 18 ? 7 * Math.max(0.05, (L - x) / 18) : 6 + Math.sin(x * 0.3) * 0.7 + (x < 12 ? (12 - x) * 0.16 : 0));
      for (let i = 0; i < 14; i++) {
        const a = lerp(4, L, i / 14), z = lerp(4, L, (i + 1) / 14);
        M.poly([at(a, -w(a) * 0.6), at(z, -w(z) * 0.6), at(z, w(z)), at(a, w(a))], 'wood', { b: 0.04 * (i % 2) });
        M.poly([at(a, 0, -1.6), at(z, 0, -1.3), at(z, 0, 1.3), at(a, 0, 1.6)], 'wood', { b: 0.1 });
        M.poly([at(a, -w(a) * 0.6, 0), at(z, -w(z) * 0.6, 0), at(z, w(z) * 0.4, 1.2), at(a, w(a) * 0.4, 1.4)], 'wood', { b: -0.04 });
      }
      for (let j = 0; j < 6; j++) { const x = lerp(10, L - 10, j / 5) + hash2(j, 9) * 3, p = at(x, w(x) - 0.4), dd = way(e, 1, d, 0.6); mgStone(M, M.add(p, dd, 2.2), dd, 1.5, 3 + hash2(j, 4) * 1.8, 'stone', -0.04); glows.push(p); }
      splits.push(Array.from({ length: 8 }, (_, i) => at(lerp(8, L - 6, i / 7), w(lerp(8, L - 6, i / 7)) - 1)));
    }

    // ---- the broken ring: shards of the stone turning slowly behind his head, two places empty
    const ringC = M.add(fork, b.U, 46), ringR = 44, spin = f.tick * 0.006 + (q.crown || 0), slots = 9, gone = [2, 6, 0, 4, 8, 1, 5, 3, 7].slice(0, 2 + (q.lost || 0)), ringAt = a => M.add(M.add(ringC, b.S, Math.cos(a) * ringR), b.F, Math.sin(a) * ringR);
    for (let j = 0; j < slots; j++) {
      if (gone.includes(j)) continue;
      const a = spin + j / slots * TAU, p = M.add(ringAt(a), up, Math.sin(a * 3 + f.tick * 0.05) * 1.5), d = way(M.sub(p, ringC), 0.35, up, 1), big = j % 2 ? 0.7 : 1;
      mgStone(M, M.add(p, d, 4 * big), d, 2.8 * big, 14 * big, 'stone', 0);
      glows.push(p);
    }

    M.flush();

    // ==== on top: eyes in the hood's dark, the burning splits with runes across them, the binding threads, the ring
    const beat = 0.5 + 0.5 * Math.sin(f.tick * 0.2), v = clamp(Math.max(hot, 0.55 + beat * 0.2), 0, 1), S = R.stone, col = v > 0.8 ? S[5] : v > 0.6 ? S[4] : S[3];
    const line = (L, cl, eps = 1.4) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], cl, eps, true); };
    if (M.face(h.F) > -0.3) for (const sd of [-1, 1]) { const p = H(2.7, sd * 1.1, 0.8); if (M.dot(p, K.C.eyeP, 3)) { M.dot(M.add(p, h.S, sd * 0.8), K.C.eyeP, 3); M.glow(p, 4, 0.35, K.C.glow); } }
    for (const L of splits) line(L, col, 1.8);
    for (const L of splits) for (let i = 1; i < L.length; i++) { const a = M.mix(L[i - 1], L[i], 0.5), dd = M.norm(M.sub(L[i], L[i - 1])), x = M.norm(M.cross(dd, Math.abs(M.face(dd)) < 0.9 ? { x: 0, y: 1, u: 0.5 } : c.U)); line([M.add(a, x, -1.6), M.add(M.add(a, x, 1.6), dd, (i % 2 ? 1 : -1) * 1.2)], S[3], 1.8); }
    for (const [a, z] of threads) { const n = 6; for (let i = 0; i < n; i++) if ((i + Math.floor(f.tick * 0.15)) % 3) M.line(M.mix(a, z, i / n), M.mix(a, z, (i + 1) / n), S[3], 1.2, true); }
    for (let j = 0; j < 60; j++) { const a0 = spin + j / 60 * TAU, sl = (a0 - spin) / TAU * slots; if (gone.some(g => Math.abs(sl - g) < 0.7)) continue; if (j % 2) M.line(ringAt(a0), ringAt(a0 + TAU / 60), S[2], 1.4, true); }
    for (const L of splits) M.glow(L[1], 3, 0.03 + v * 0.05, K.C.glow);
    for (const p of glows) M.glow(p, 4, 0.06 + v * 0.08, K.C.glow);
    M.glow(core, 14, 0.14 + v * 0.12, K.C.glow);
    
    for (let i = 0; i < 6; i++) { const t = (f.tick * 0.03 + i * 0.17) % 1, p = glows[(i * 3) % glows.length]; M.ember(M.add(p, up, t * 16), K.C.hot, 0.7 * (1 - t)); }
  },
};

// ---------------------------------------------------------------- how it moves
const MG3_IDLE = { crouch: 3, lean: 0.38, twist: 0, side: 0, spread: 0.55, neck: 0.1, head: -0.08, turn: 0, tilt: 0,
  hR: { f: 40, s: 52, u: 48 }, hL: { f: 40, s: -32, u: 30 }, wy: 0.8, wp: 0.5, stand: null };
function mg3Breathe(P, t, k = 1) {
  // fast and ragged; the halves heave apart and back with each breath
  const b = Math.sin(t * 3.1) * 0.7 + Math.sin(t * 5.3) * 0.3;
  P.crouch += -b * 0.8 * k; P.spread = (P.spread || 0) + b * 0.04 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.8 * k }; P.hL = { ...P.hL, u: Math.max(4, P.hL.u + b * 1 * k) };
  return P;
}
function mg3Walk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const sw = clamp((fw(0) - fw(1)) / 34, -1, 1), base = MG3_IDLE;
  // a long stooping lope; the arms swing against the legs and the clawed hand trails low
  return mg3Breathe({ ...base, crouch: 6, lean: 0.55, twist: -sw * 0.12, head: 0.05, neck: 0.25,
    hR: { f: 40 - sw * 18, s: 36, u: 44 }, hL: { f: 34 + sw * 20, s: -34, u: 22 }, wp: -0.2 }, T.clock, 0.6);
}
Object.assign(MG_ACTS, {
  rest3: {
    form: 3, name: 'At rest', line: 'Stooped, the halves of his body breathing apart; the clawed hand drags its nails, the head twitches toward you.', loop: 6, breathe: 1,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { turn: 0.5, tilt: 0.25, head: 0 } },
      { t: 0.9, p: { turn: 0.48, tilt: 0.28 } },
      { t: 1.1, p: { turn: -0.1, tilt: -0.1, head: -0.1 } },
      { t: 2.4, p: { hL: { f: 40, s: -36, u: 6 }, lean: 0.44 } },
      { t: 3.4, p: { hL: { f: 18, s: -42, u: 5 }, lean: 0.36 } },
      { t: 4.2, p: { spread: 0.7, hot: 0.6 } },
      { t: 5, p: { spread: 0.55, hot: 0 } },
      { t: 6, p: { ...MG3_IDLE } },
    ],
  },
  walk3: { form: 3, name: 'Lope', line: 'Long stooping strides; the arms swing and the blade trails.', loop: 4.4, go: 110, pose: T => mg3Walk(T) },
  roar3: {
    form: 3, name: 'Opened', line: 'He straightens, throws the halves of his body wide and both arms up: the stone in his chest laid bare.', dur: 3.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { crouch: 9, lean: 0.6, spread: 0.4, hR: { f: 16, s: 30, u: 14 }, hL: { f: 14, s: -30, u: 6 } } },
      { t: 1, p: { crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1,
        hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
      { t: 2.6, p: { crouch: -2, lean: -0.1, spread: 1, neck: 0.45, head: 0.38, hot: 1,
        hR: { f: 14, s: 64, u: 126 }, hL: { f: 12, s: -66, u: 118 }, wy: 0.9, wp: 1.1 } },
      { t: 3.4, p: { ...MG3_IDLE } },
    ],
  },
});
// the viewer's body picks his third body for form 3
MgBody.prototype.body = function (form) {
  if (this.form === form && this.rig) return;
  this.form = form; this.art = KITS[form >= 3 ? 'mage3' : form >= 2 ? 'mage2' : 'mage'];
  this.rig = this.art.rig(this.x, this.y, this.dir || 0);
  if (typeof twFootLimit === 'function') twFootLimit(this.rig.feet);
};
