'use strict';
// The Demon Swordsman (docs/plan/15): his skeleton and how he is drawn. The user named him Vorn (2026-12-07);
// in code he stays 'demon'.
//
// Tall and long-limbed, with broad shoulders over a narrow waist (not scrawny: user rule for human bosses). Ash-white
// skin and long white hair, so he reads on a dark stage; two black horns swept back from his temples; gold eyes in black.
// A long coat of dark oxblood with dull gold trim, open down the chest; black trousers; bare feet with dark claws. His
// sword is long and thin, black, with a red edge that drips. Red is his one glow; gold his one warm accent.
//
// Three forms (opts.m.form):
//   1  one sword
//   2  cracks along his arms and chest show red light; longer horns curling forward; two more arms out of his back,
//      each with its own shoulder joint, each holding a sword; the coat torn off his back
//   3  a crown of horns, brighter cracks, a thin red halo behind his head
//   Black feathered wings come out with the transformation (form 2 on; the user's ask, 2026-12-07). m.wing: how far out
//   (defaults to grow), m.spread: 0 folded to 1 wide, m.flap: lift.
// Other things paint() reads from opts.m: grow (0 to 1: how far the back arms are out, form 2 on), hot (0 to 1: the
// cracks flaring as he attacks), mood ('calm', 'grin').

// ---------------------------------------------------------------- his skeleton
// legs 51 (thigh 25.5, shin 25.5), so he stands about 93 art pixels to the top of his head, about twice the hunter;
// body 24; shoulders 11 out from the spine; arms 35 (upper 18, fore 17), fingertips at mid thigh
const DM_SPEC = {
  hip: 50, spine: 24, neckF: 0.8, neckU: 5.4, headF: 0.8, headU: 7.6, shW: 11, shU: 1.4, hipW: 4.2, stance: 6,
  thigh: 25.5, shin: 25.5, upper: 18, fore: 17, lieH: 7, bob: 0.4, sway: 0.02, rate: 14, level: 0.85, knee: 1, ankle: 3.4, upright: 0.992,
  elbow: [-0.72, 0.14, -0.95],
  gait: { stride: 46, ext: 0.12, duty: 0.6, lift: 2.4, prompt: 1, trig: 2.4, min: 10 },
};
// the back arms: where each shoulder sits (forward, out, up from the chest joint), and their bones. A little shorter
// than the front pair, and thinner, like something grown rather than born
const DM_BACK = { f: -5.4, s: 7.4, u: 3.6, upper: 16, fore: 16 };
const DM_POSE = {
  ...BRUTE_POSE, lean: 0.02, head: 0.02,
  // the sword held low in his right hand, its point trailing forward and down; the left hand loose
  hR: { f: 5, s: 13.4, u: -25 }, hL: { f: 1, s: -12.4, u: -29 }, wy: 0.55, wp: -0.8, vy: 0, vp: -1.2,
  // the back arms (chest frame) and their swords (x: right, y: left; yaw and pitch from the chest)
  bR: { f: -4, s: 24, u: 14 }, bL: { f: -4, s: -24, u: 14 }, xy: 0.9, xp: 0.75, yy: -0.9, yp: 0.75,
  shrug: 0,
};
const DM_STAND = [[-1.6, 6.6], [2.4, -6]];
const DM_BLADE = 66, DM_BLADE_B = 56;                         // from the hand to the point (front sword, back swords)
const DM_LOCKS = [[-5.6, 3.4, -1.8, 46, 2.4], [-5.6, -3.4, -1.8, 44, 2.4], [-6.6, 1.4, -0.8, 54, 2.8], [-6.6, -1.4, -0.8, 51, 2.8], [-6.8, 0, 0.4, 58, 2.6], [-4.4, 5, -2.2, 38, 1.6], [-4.4, -5, -2.2, 36, 1.6], [-7, 2.6, 1.6, 50, 1.3], [-7, -0.9, 1.8, 61, 1.2]];
const DM_COAT_N = 13, DM_COAT_A = Array.from({ length: DM_COAT_N }, (_, j) => lerp(0.42, TAU - 0.42, j / (DM_COAT_N - 1)));
const dmDim = (hex, top = 0.74) => chDim(hex, top);

class DmRig extends Brute {
  setup() {
    super.setup();
    // the coat's skirt: from his waist to his ankles, open down the front, heavy
    this.coat = new ChHang({ len: DM_COAT_A.map(a => 44 - Math.max(0, Math.cos(a)) * 6), gap: 3.4, spread: 0.9, rows: 10, g: 820, air: 3, body: 1, seed: 0.4, wind: 0.6, most: 700, wide: 0.95, slack: 0.9, lean: 0.5, stiff: 0.4 });
    // his hair: long locks from the back of his head, each with its own length and timing
    this.hair = DM_LOCKS.map(([, , , len], i) => new ChHang({ len: [len], rows: 9, g: 1000, air: 4, body: 1.2, seed: 2 + (i * 0.41) % 0.9, curl: 380, stiff: 0.4, wind: 1.6, most: 420, rise: 0.8, slack: 0.95 }));
  }
  reset(x, y, a) { super.reset(x, y, a); if (this.coat) this.coat.n = null; if (this.hair) for (const h of this.hair) h.n = null; }
  solve(dt) {
    if (this.shU0 === undefined) this.shU0 = this.sp.shU;
    this.sp.shU = this.shU0 + (this.c.shrug || 0);
    super.solve(dt);
    const J = this.J, C = this.c, s = this.sp;
    // knees forward like a man's
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, , an] = J['l' + i], pole = vdir([J.bF, 1], [J.bS, sd * 0.1], [J.bU, 0.1]), l = ik2(hp, an, s.thigh * AU, s.shin * AU, pole);
      J['l' + i] = [hp, l.mid, l.end];
    }
    // the back arms: each from its own shoulder high on his back, elbows bent up and out like a spider's
    const ch = (f, sv, u) => { const o = vdir([J.cF, f * AU], [J.cS, sv * AU], [J.cU, u * AU]); return { x: J.chest.x + o.x, y: J.chest.y + o.y, u: J.chest.u + o.u }; };
    const aim = (y, p) => vdir([J.cF, Math.cos(p) * Math.cos(y)], [J.cS, Math.cos(p) * Math.sin(y)], [J.cU, Math.sin(p)]);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const sh = ch(DM_BACK.f, sd * DM_BACK.s, DM_BACK.u), h = C['b' + k], to = ch(h.f, h.s, h.u);
      const a = ik2(sh, to, DM_BACK.upper * AU, DM_BACK.fore * AU, vdir([J.cF, -0.6], [J.cS, sd * 0.8], [J.cU, 0.7]));
      J['b' + k] = [sh, a.mid, a.end];
    }
    J.x = aim(C.xy, C.xp); J.y = aim(C.yy, C.yp);
    // what hangs: the coat's skirt, kept out of his legs, and his hair, kept off his face
    const mid = (f, sv, u) => { const o = vdir([J.mF, f * AU], [J.mS, sv * AU], [J.mU, u * AU]); return { x: J.O.x + o.x, y: J.O.y + o.y, u: J.O.u + o.u }; };
    const hd = (f, sv, u) => { const o = vdir([J.hF, f * AU], [J.hS, sv * AU], [J.hU, u * AU]); return { x: J.head.x + o.x, y: J.head.y + o.y, u: J.head.u + o.u }; };
    const keep = (p, a, b, r) => { const dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, l2 = dx * dx + dy * dy + du * du || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.u - a.u) * du) / l2, 0, 1), cx = a.x + dx * t, cy = a.y + dy * t, ex = p.x - cx, ey = p.y - cy, e = Math.hypot(ex, ey); if (e < r && Math.abs(p.u - (a.u + du * t)) < r * 2) { const m = e > 0.01 ? r / e : 0; if (m) { p.x = cx + ex * m; p.y = cy + ey * m; } } };
    const hit = p => {
      keep(p, J.O, J.chest, 6.4 * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; keep(p, hp, kn, 4 * AU); keep(p, kn, an, 3.2 * AU); }
      p.u = Math.max(0.8 * AU, p.u);
    };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.9, y: -(this.vy || 0) * 0.9, u: v * 0.2 };
    this.coat.push = push;
    this.coat.step(dt, DM_COAT_A.map(a => mid(Math.cos(a) * 5.6, Math.sin(a) * (s.hipW + 3.4), 5.6)), hit, this.time);
    J.coat = this.coat.out();
    const hitHair = p => { keep(p, J.O, J.chest, 6.2 * AU); keep(p, J.chest, J.head, 5 * AU); };
    // a breeze from in front of him and to his left, so his hair streams back and never over his face
    const blow = { x: (J.bS.x * 0.5 - J.bF.x * 0.8) * 230 + push.x * 2, y: (J.bS.y * 0.5 - J.bF.y * 0.8) * 230 + push.y * 2, u: 30 };
    DM_LOCKS.forEach(([f, sv, u], i) => { const H = this.hair[i]; H.push = blow; H.step(dt, [hd(f, sv, u)], hitHair, this.time); });
    J.hair = this.hair.map(H => H.out());
  }
}

// a curve through several points, as a chain of masses tapering from r0 to r1
function dmCurve(M, pts, r0, r1, mat, gl = 1.3, each = 4) {
  const n = (pts.length - 1) * each; let a = pts[0];
  for (let i = 1; i <= n; i++) {
    const t = i / each, k = Math.min(pts.length - 2, Math.floor(t)), u = t - k, P = j => pts[clamp(j, 0, pts.length - 1)];
    const z = chCurve(P(k - 1), P(k), P(k + 1), P(k + 2), u);
    M.mass(a, z, lerp(r0, r1, (i - 1) / n), lerp(r0, r1, i / n), mat, gl);
    a = z;
  }
  return a;
}

// His sword: long and thin, black, a red edge along one side, a plain black guard and a long grip wound in red cord.
// hand: where it is held; d: down the blade; side: which way is flat across it; len: from the hand to the point
function DM_sword(M, hand, d, side, len, edges, drips) {
  const n0 = M.cross(d, side), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 0, y: 0, u: 1 })) : M.norm(n0), e = M.norm(M.cross(n, d));
  const at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), n, z);
  // the grip, a long one for two hands, and a small dark pommel
  M.mass(at(-10), at(3), 1.05, 1.05, 'grip', 1);
  for (let x = -9; x < 2.5; x += 2.2) M.rod(at(x, -1, 0.6), at(x + 1.1, 1, 0.6), 'cord', 0.6, 1.2);
  M.ball(at(-11), 1.3, 'blade', 1.3);
  // a narrow guard, swept slightly toward the point at both ends
  M.mass(at(4, -3.6), at(3.6, 0), 0.9, 1.2, 'blade', 1.3); M.mass(at(3.6, 0), at(4, 3.6), 1.2, 0.9, 'blade', 1.3);
  // the blade: 2.4 across at the guard, narrowing slowly, then a long clean point
  const N = 12, w = x => (x > len - 9 ? 1.6 * Math.max(0.06, (len - x) / 9) : 1.6 - x / len * 0.3);
  for (let i = 0; i < N; i++) {
    const a = lerp(5, len, i / N), z = lerp(5, len, (i + 1) / N);
    M.poly([at(a, -w(a)), at(z, -w(z)), at(z, w(z)), at(a, w(a))], 'blade', { self: true, b: 0.5 });
    M.poly([at(a, 0, -0.5), at(z, 0, -0.4), at(z, 0, 0.4), at(a, 0, 0.5)], 'blade', { self: true, b: 0.62 });
  }
  // the red edge, laid on after; and where the blood gathers to drip, near the point
  edges.push(Array.from({ length: 9 }, (_, i) => { const x = lerp(len * 0.3, len - 1, i / 8); return at(x, w(x) - 0.3); }));
  drips.push(at(len * 0.82, w(len * 0.82)), at(len - 2, 0));
  return at(len);
}

// One wing. c: the chest's frame, C: a point in it. g: how far out it has grown (0 to 1). spread: 0 folded down his
// back like a cloak, 1 opened wide. flap: lifts the whole wing (negative: down).
// Feathered (the user, 2026-12-07: "black feathers could be cooler"): a raven's wing, built as a bird's is. Three bones
// (shoulder, elbow, wrist, hand); ten long primaries fanned from the hand, eleven secondaries hanging off the forearm,
// four short tertials by the shoulder, and two rows of coverts laid over the roots. Black with a cold violet sheen on
// the vanes and a dark red where the light comes through the tips; a few feathers short or missing, so it looks worn.
function DM_feather(M, base, dir, side, len, w, z, sheen) {
  const tip = M.add(base, dir, len), mid = M.add(base, dir, len * 0.62);
  const pts = [M.add(base, side, -w * 0.45), M.add(mid, side, -w * 0.5), tip, M.add(mid, side, w * 0.55), M.add(base, side, w * 0.5)];
  M.poly(pts, 'feather', { b: [-0.06, 0.02 + sheen, 0.1 + sheen, 0.06 + sheen, -0.04], z });
  M.rod(M.add(base, dir, len * 0.1), M.add(base, dir, len * 0.8), 'quill', 0.3 + sheen, z + 0.3);
  // the light catching one edge of the vane, so each feather stands apart from the one under it
  M.rod(M.add(mid, side, w * 0.55), tip, 'feather', 0.42 + sheen, z + 0.2);
  M.rod(M.add(base, side, w * 0.5), M.add(mid, side, w * 0.55), 'feather', 0.3 + sheen, z + 0.2);
}
function DM_wing(M, c, C, sd, g, spread, flap) {
  const S = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }, sp = clamp(spread, 0, 1.2), G = smooth(clamp(g, 0, 1));
  const d = (back, out, up) => M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, c.F, -back), S, out), c.U, up));
  const p0 = C(-6.4, sd * 2.6, 2.4);
  const p1 = M.add(p0, d(0.7 - sp * 0.2, 0.35 + sp * 0.5, 1.1 + flap), 20 * G);
  const p2 = M.add(p1, d(0.45 - sp * 0.15, 0.2 + sp * 0.95, lerp(0.5, -0.1, sp) + flap * 1.4), 22 * G);
  const p3 = M.add(p2, d(0.4 - sp * 0.2, 0.15 + sp * 0.9, lerp(0.2, 0.25, sp) + flap * 1.6), 11 * G);
  const lat = (a, b) => M.norm(M.sub(b, a)), K = lerp(0.8, 1, sp) * G;
  // a feather's way: e from straight down (-1.57) to up and out; out: how much of it goes out from his side
  const way = (e, o, bk) => d(bk, o * Math.cos(e), Math.sin(e));
  const tips = [];
  // the primaries: the long fan off the hand, leading one first
  const PRI = 10, pri = [];
  for (let i = 0; i < PRI; i++) {
    const t = i / (PRI - 1), e = lerp(-1.62 + t * 0.06, lerp(0.62, -0.72, t), sp) + flap * 0.6, o = lerp(0.12, 1, sp);
    const short = hash2(i, sd + 5, 31) < 0.12 ? 0.72 : 1;                       // (worn: one or two short ones)
    pri.push({ base: M.mix(p3, p2, t * 0.9), dir: way(e, o, lerp(0.6, 0.22 + t * 0.1, sp)), len: lerp(50, 38, t) * short * (0.94 + hash2(i, sd, 7) * 0.1) * K });
  }
  // the secondaries: along the forearm, hanging down and a little back; then the tertials by the shoulder
  const SEC = 11, sec = [];
  for (let j = 0; j < SEC; j++) {
    const t = j / (SEC - 1), e = lerp(-1.6, lerp(-0.95, -1.35, t), sp) + flap * 0.4, o = lerp(0.1, 0.55, sp);
    if (hash2(j, sd + 9, 13) < 0.08) continue;                                    // (a gap where one has fallen)
    sec.push({ base: M.mix(p2, p1, t), dir: way(e, o, lerp(0.62, 0.42, sp)), len: lerp(36, 32, t) * K * (0.95 + hash2(j, sd, 3) * 0.1) });
  }
  for (let j = 0; j < 4; j++) {
    const t = j / 3, e = lerp(-1.55, lerp(-1.35, -1.5, t), sp) + flap * 0.3;
    sec.push({ base: M.mix(p1, p0, 0.15 + t * 0.7), dir: way(e, lerp(0.08, 0.3, sp), 0.6), len: lerp(30, 20, t) * K });
  }
  // the inner ones first, so the leading edge lies on top; each one a hair nearer the viewer than the one before
  const all = [...sec.slice().reverse(), ...pri.slice().reverse()];
  all.forEach((F, n) => {
    const a = all[Math.max(0, n - 1)].dir, b = all[Math.min(all.length - 1, n + 1)].dir;
    let side = M.norm(M.sub(b, a)); if (!isFinite(side.x) || Math.hypot(side.x, side.y, side.u) < 0.5) side = lat(p1, p2);
    DM_feather(M, F.base, F.dir, side, F.len, lerp(4.6, 5.6, sp) * G + 1, n * 0.02, ((n * 7) % 3) * 0.025);
  });
  for (const F of pri.slice(0, 4)) tips.push(M.add(F.base, F.dir, F.len));
  // the coverts: two rows of short feathers over the roots of the long ones
  for (const [row, L, from, to] of [[0, 15, 0, 1], [1, 9, 0, 1]]) {
    const n = row ? 9 : 12;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), base = t < 0.45 ? M.mix(p3, p2, t / 0.45) : M.mix(p2, p1, (t - 0.45) / 0.55);
      const e = lerp(-1.6, lerp(row ? -0.6 : -0.3, -1.2, t), sp) + flap * 0.4;
      const side = lat(p3, p1);
      DM_feather(M, M.add(base, c.U, 0.6 + row), way(e, lerp(0.1, 0.7, sp), 0.4), side, L * K * (0.9 + hash2(i, row + sd * 3, 5) * 0.2), 4.4 * G + 0.6, 1.2 + row * 0.6 + i * 0.01, 0.05 + row * 0.03);
    }
  }
  // where it joins his back: a fall of short feathers down to his waist
  const body = C(-4.6, sd * 3.6, -15);
  M.poly([p0, p1, M.mix(p1, body, 0.5), body], 'feather', { b: -0.04 });
  // the bones under the leading edge, and a hooked claw at the wrist
  M.mass(p0, p1, 2.2 * G + 0.4, 1.8 * G + 0.3, 'feather', 0.8);
  M.mass(p1, p2, 1.8 * G + 0.3, 1.3 * G + 0.3, 'feather', 0.8);
  M.mass(p2, p3, 1.3 * G + 0.3, 0.8 * G + 0.2, 'feather', 0.8);
  M.horn(p2, d(-0.2, 0.3, 1), c.F, 4 * G, 1, 'claw', 2, 1.4);
  return tips;
}

const DEMON = KITS.demon = {
  name: 'Vorn', box: [200, 236, 80], tilt: 0.5, burn: 1.1, flash: 0.22,
  rig: (x, y, a) => new DmRig({ ...DEMON.spec }, x, y, a),
  spec: { ...DM_SPEC, pose: DM_POSE },
  pal: {
    // ash-white skin: cool and grey, never pink, its shadows going toward plum
    skin: [['#2a2030', '#463a4a', '#665a68', '#887d88', '#a89ea6', '#c6bdc2', '#ddd6d6'], 'body', 0],
    claw: [['#07050a', '#120c14', '#1f1622', '#2e2232', '#46364a'], 'iron', 0],
    // white hair, with blue-grey in its depths
    hair: [['#2c3040', '#4a5062', '#6e7486', '#9298a6', '#b6bac4', '#d6d8de', '#eeeef0'], 'body', 0],
    horn: [['#050407', '#0c090e', '#151018', '#201822', '#302434', '#4a3a4c', '#6e5a6c'], 'iron', 0],
    // the coat: dark oxblood, almost black in its folds; a dull gold trim
    coat: [['#0b0406', '#16070a', '#230b0f', '#331015', '#47161c', '#5e1f25', '#7a2c30'], 'veil', 4],
    lining: [['#060305', '#0d0608', '#16090c', '#200d10', '#2c1216'], 'veil', 4],
    gold: [['#2a1a0c', '#4c3216', '#74502a', '#9a7038', '#c0964e'], 'iron', 0],
    pants: [['#060508', '#0c0a0e', '#141118', '#1d1922', '#28222e'], 'veil', 4],
    sash: [['#090507', '#120a0e', '#1c1016', '#28161e'], 'veil', 4],
    blade: [['#040306', '#09070c', '#110d14', '#1a141e', '#261d2a', '#3a2c3e', '#5a4860'], 'iron', 0],
    grip: [['#080507', '#120a0e', '#1c1014', '#28161c'], 'body', 1],
    cord: [['#2a060c', '#4c0c16', '#741622', '#9a2430'], 'veil', 0],
    // the wings: raven-black feathers, a cold violet sheen where the light catches the vanes
    feather: [['#020103', '#050409', '#0a0812', '#110d1c', '#1b1530', '#2a2348', '#3e3866'], 'veil', 4],
    quill: [['#08050a', '#140c12', '#24121a', '#3a1622'], 'iron', 0],
    void: [['#020103', '#040206', '#07040a'], 'body', 9],
    halo: [['#5a0614', '#a01224', '#e0303c', '#ff8a80'], 'fire', 9],
  },
  light: { eye: '#ffd27a', glow: '#ff2a3a', hot: '#ff8a7a', gold: '#ffcf6a' },

  paint(M, J, K, f) {
    const q = f.m, R = K.R, m = K.m, form = q.form || 1, grow = form >= 2 ? (q.grow === undefined ? 1 : q.grow) : 0, hot = q.hot || 0;
    const b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), neck = M.L(J.neck), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u), Mi = (fw, s, u) => mid.at(O, fw, s, u);
    const edges = [], drips = [], cracks = [], trims = [];

    // ---- legs: long, in loose black trousers gathered at the shin; bare feet, long toes, dark claws
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L);
      M.mass(hp, kn, 3.8, 3, 'pants', 0.3);
      M.mass(kn, M.mix(kn, an, 0.7), 3, 2.6, 'pants', 0.3);
      M.mass(M.mix(kn, an, 0.62), M.mix(kn, an, 0.78), 2.9, 2.9, 'sash', 0.4);
      M.mass(M.mix(kn, an, 0.76), an, 1.9, 1.7, 'skin', 0.5);
      const tF = way(b.F, 1, b.S, sd * 0.1), fl = { x: an.x, y: an.y, u: an.u - 3 }, heel = M.add(fl, tF, -1.6);
      M.mass(M.add(heel, up, 1.6), M.add(M.add(fl, tF, 4.4), up, 1.2), 1.9, 1.5, 'skin', 0.6);
      for (const z of [-1, 0, 1]) { const t0 = M.add(M.add(M.add(fl, tF, 4.2), b.S, z * 1.1), up, 1), t1 = M.add(t0, tF, 2.4); M.mass(t0, t1, 0.8, 0.7, 'skin', 0.6); M.horn(t1, way(tF, 1, up, -0.5), neg(up), 2.2, 0.55, 'claw', 2, 1.4); }
    }

    // ---- the body: a narrow waist under a broad, flat chest; the coat over his shoulders and back, open in front
    M.mass(Mi(0, 0, 0), Mi(0, 0, 7), 5.2, 4.6, 'pants', 0.3);
    // a wide sash, knotted at his left hip, its ends hanging
    for (let k = 0; k < 2; k++) { const ring = twRing(M, Mi(0.3, 0, 5.6 + k * 2), mid.F, mid.S, 5.4, 5.6, 14); for (let j = 0; j < 14; j++) M.mass(ring[j], ring[j + 1], 1.4, 1.4, 'sash', 0.4); }
    { const knot = Mi(3.4, -4.4, 6.4); M.ball(knot, 1.9, 'sash', 0.5); M.mass(knot, M.add(M.add(knot, up, -12), mid.F, 1), 1.3, 1, 'sash', 0.4); M.mass(knot, M.add(M.add(knot, up, -9), mid.S, -1.6), 1.2, 0.9, 'sash', 0.4); }
    // the torso: bare in front where the coat hangs open, from the sash up to the collarbones
    M.mass(Mi(0.2, 0, 7), C(0.4, 0, -6), 4.4, 6.4, 'skin', 0.55);
    M.mass(C(0.6, 0, -6), C(0, 0, 1.6), 6.6, 7.4, 'skin', 0.55);
    for (const sd of [-1, 1]) M.mass(C(1.4, sd * 3, -1.6), C(0.4, sd * 6.4, 0.2), 4, 4.4, 'skin', 0.55);
    // the coat's body: over his back and shoulders and down his sides, leaving a long open V down the front
    M.mass(C(-2.4, 0, 1.2), C(-2.2, 0, -8), 6.8, 6, 'coat', 0.35);
    M.mass(C(-2.2, 0, -8), Mi(-1.6, 0, 7.4), 5.6, 4.8, 'coat', 0.35);
    for (const sd of [-1, 1]) {
      M.mass(C(-1.2, sd * 5, 1.4), C(-0.6, sd * 10.4, 1.6), 4.6, 4.8, 'coat', 0.35);
      M.mass(C(-0.2, sd * 6.6, -0.8), Mi(0.4, sd * 5.2, 7.6), 3, 2.6, 'coat', 0.35);
      // the lapel: a fold of the coat's front edge, turned back, with gold along it
      const lap = [C(2.8, sd * 3.6, 2.6), C(4.2, sd * 4.4, -2), C(3.8, sd * 3.2, -8), Mi(3.2, sd * 1.8, 8.2)];
      for (let j = 0; j < 3; j++) M.mass(lap[j], lap[j + 1], 1.4, 1.2, 'coat', 0.4);
      trims.push(lap.map(p => M.add(p, c.S, -sd * 1)));
    }
    // a high standing collar behind his neck
    for (let j = 0; j < 9; j++) { const a = lerp(1.25, TAU - 1.25, j / 8), p = C(Math.cos(a) * 3.4 - 0.4, Math.sin(a) * 5, 4.4); M.mass(M.add(p, c.U, -2.6), M.add(p, c.U, 1.6), 1.3, 1.1, 'coat', 0.4); }
    // the coat's skirt, long to his ankles, lined near-black. Torn off his back in form 2
    const G = chFine(grid(J.coat, DM_COAT_N), 12, 20);
    const torn = form >= 2 ? (u, v) => Math.abs(u - 0.5) < 0.3 - v * 0.08 + Math.sin(v * 23 + u * 9) * 0.04 + (hash2(Math.floor(u * 17), Math.floor(v * 9), 71) > 0.7 ? 0.05 : 0) : () => false;
    const hem = (u, v) => v > 0.96 + Math.sin(u * 37) * 0.02 + (hash2(Math.floor(u * 22), 61) > 0.8 ? -0.05 : 0);
    chSheet(G, { front: (u, v) => (hem(u, v) || torn(u, v) ? 0 : m.coat), back: (u, v) => (hem(u, v) || torn(u, v) ? 0 : m.lining), least: 0.28, gloss: 0.08, knee: 0.5, con: 1.3,
      shade: (u, v) => Math.sin(u * 23 + v * 2) * 0.06 * v + Math.sin(u * 7 - v) * 0.05 - 0.02 });
    // the gold trim down each front edge of the skirt
    for (const col of [0, G[0].length - 1]) trims.push(G.slice(0, 9).map(r => r[col]));

    // ---- the front arms: coat sleeves to the elbow, ragged; bare forearms; long hands with dark claws
    const fists = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, sh)), wrist = M.add(ha, fore, -2.2);
      M.ball(M.add(sh, c.U, 0.6), 3.9, 'coat', 0.4);
      M.mass(sh, M.mix(sh, el, 0.6), 3.6, 3.2, 'coat', 0.4);
      M.mass(M.mix(sh, el, 0.5), M.add(el, arm, 1.6), 3.4, 3.6, 'coat', 0.4);
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU, o = way(c.F, Math.cos(a), M.cross(arm, c.F), Math.sin(a)); M.horn(M.add(M.add(el, arm, 0.6), o, 3), way(arm, 1, o, 0.25), o, 3 + hash2(j, sd + 5) * 2.4, 1.3, 'coat', 2, 0.6); }
      M.mass(el, M.mix(el, wrist, 0.5), 2.4, 2.2, 'skin', 0.55);
      M.mass(M.mix(el, wrist, 0.5), wrist, 2.1, 1.7, 'skin', 0.55);
      cracks.push([M.mix(el, wrist, 0.1), M.mix(el, wrist, 0.5), M.mix(el, wrist, 0.92)].map((p, i) => M.add(p, c.F, 1.6 + (i % 2) * 0.6)));
      M.mass(wrist, M.add(ha, fore, 1.2), 1.9, 1.7, 'skin', 0.6);
      fists.push([k, sd, ha, fore]);
    }
    for (const [k, sd, ha, fore] of fists) {
      const holds = k === 'R' ? q.sword !== 'none' : form >= 2 && grow > 0.6 && q.swordL !== false, side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? c.F : up));
      for (let n = -1.5; n <= 1.5; n++) {
        const a = M.add(M.add(ha, side, n * 1.1), fore, 1.6);
        if (holds) { M.mass(a, M.add(a, fore, 1.2), 0.8, 0.7, 'skin', 0.6); continue; }
        const t = M.add(M.add(a, fore, 3.4 - Math.abs(n) * 0.4), side, n * 0.3);
        M.mass(a, t, 0.75, 0.6, 'skin', 0.6); M.horn(t, way(fore, 1, c.F, -0.3), way(fore, 0.5, c.F, -1), 2.4, 0.5, 'claw', 2, 1.5);
      }
      if (holds) DM_sword(M, ha, M.norm(M.D(k === 'R' ? J.w : J.v)), c.S, k === 'R' ? DM_BLADE * (q.snapped ? 0.62 : 1) : DM_BLADE_B, edges, drips);
    }

    // ---- the back arms (form 2 on): out of his shoulder blades, bare, cracked, each with a sword
    if (grow > 0.02) for (const [k, sd, n] of [['R', 1, 'x'], ['L', -1, 'y']]) {
      const [sh0, el0, ha0] = J['b' + k].map(M.L), g = smooth(grow), base = M.add(sh0, c.F, 1.5);
      // grown out from the shoulder: everything starts at the root and reaches its place as it comes out
      const el = M.mix(base, el0, g), ha = M.mix(base, ha0, g), fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, base));
      // the torn place it came out of
      for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, o = way(c.S, sd * Math.cos(a), c.U, Math.sin(a)); M.horn(M.add(base, o, 2.6), way(c.F, -1, o, 0.9), c.F, 2.6 + hash2(j, sd + 9) * 2.2, 1.2, 'coat', 2, 0.6); }
      M.ball(base, 3.4 * g + 0.6, 'skin', 0.55);
      M.mass(base, el, 3 * g + 0.4, 2.5 * g + 0.4, 'skin', 0.55);
      M.mass(el, ha, 2.2 * g + 0.3, 1.7 * g + 0.3, 'skin', 0.55);
      cracks.push([M.mix(base, el, 0.2), M.mix(base, el, 0.7), M.mix(el, ha, 0.3), M.mix(el, ha, 0.8)].map(p => M.add(p, c.U, 1.4)));
      if (g > 0.6) {
        for (let n2 = -1.5; n2 <= 1.5; n2++) { const side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? c.F : up)), a = M.add(M.add(ha, side, n2 * 1), fore, 1.4); M.mass(a, M.add(a, fore, 1), 0.7, 0.6, 'skin', 0.6); }
        const gone = (q.limp || '').includes(k) || q.backSwords === false || q['bare' + k], stub = (q.shatter || '').includes(k);
        if (!gone) DM_sword(M, ha, M.norm(M.D(J[n])), way(c.S, sd), (stub ? 14 : DM_BLADE_B) * clamp((g - 0.6) / 0.4, 0, 1) + 0.01, edges, drips);
      }
    }

    // ---- the wings (form 2 on, the user's ask): black feathers, from high between his shoulder blades
    const wg = form >= 2 ? (q.wing === undefined ? grow : q.wing) : 0;
    if (wg > 0.02) for (const sd of [-1, 1]) DM_wing(M, c, C, sd, wg, q.spread === undefined ? 0.55 : q.spread, (q.flap || 0) + Math.sin(f.tick * 0.05 + (sd > 0 ? 0 : 0.4)) * 0.04);

    // ---- neck and head: a long neck, a narrow jaw. The face itself is drawn by hand (DM_face)
    const HZ = 1.2, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ + 0.4), hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl);
    M.mass(C(0, 0, 3), neck, 2.4, 2.2, 'skin', 0.5);
    M.mass(neck, H(0, 0, -3.6), 2.2, 2.3, 'skin', 0.5);
    hm(H(0.4, 0, 0.6), H(1.4, 0, -3.2), 4.6, 2.6, 'skin', 0.5);
    hm(H(-1.2, 0, 1.6), H(-2.2, 0, 0), 5.6, 5.2, 'hair', 0.4);
    hm(H(0.4, 0, 3.4), H(-1.6, 0, 3.6), 4.2, 4.6, 'hair', 0.4);
    // a point on the surface of his hair, s to his right and u up, out from it by o
    const on = (s, u, o = 0) => { const r = 6.4 + o, z = r * r - s * s - (u - 1.4) * (u - 1.4); return H(-0.6 + Math.sqrt(Math.max(0.5, z)), s, u); };
    const lock = (pts, r0, r1, mat = 'hair', gl = 0.45) => { for (let i = 0; i < pts.length - 1; i++) { const n = pts.length - 1; M.mass(pts[i], pts[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), mat, gl); } };
    // a ragged fringe swept to his left, two long locks either side of his face
    for (const [s, u, r] of [[4.6, 2.2, 1.3], [3, 3.4, 1.2], [1.2, 2.8, 1.1], [-0.8, 3.4, 1.1], [-2.6, 2.4, 1.2], [-4.2, 1.6, 1.3]]) lock([on(1.6, 6), on(lerp(1.6, s, 0.5), 6.2, 0.2), on(s, u, 0.1)], r, 0.5);
    for (const sd of [-1, 1]) lock([on(sd * 3, 5.2, 0.1), H(1.2, sd * 5.4, 2.6), H(1, sd * 5.8, -1.6), H(0.4, sd * 5.2, -6.4)], 1.5, 0.6);
    for (const sd of [-1, 1]) lock([H(-0.4, sd * 5.2, 3), H(-2.6, sd * 5.8, 0.6), H(-5, sd * 4.2, -1.6)], 2, 1.4);
    // the crown: thick locks combed straight back, their ends lifting off his head so the outline is ragged
    for (const [s0, lift, len] of [[-3.4, 0.6, 1], [-1.2, 1.2, 1.12], [1, 1.4, 1.15], [3, 0.8, 1]]) lock([on(s0 * 0.6, 5.8, 0), H(-3.4 * len, s0, 5.6), H(-6.8 * len, s0 * 1.15, 3.4 + lift)], 1.4, 0.4);
    // the long hair down his back
    J.hair.forEach((P, n) => {
      const L = P.map(M.L), w = DM_LOCKS[n][4], root = M.mix(L[0], H(-2.4, 0, 1), 0.3);
      chLock([root, ...L], t => w * (0.9 + 0.3 * Math.sin(Math.min(1, t * 3) * 1.57)) * Math.pow(Math.max(0, 1 - t), 0.7) + 0.2, {
        z: n > 6 ? 1.2 : n > 4 ? 0.6 : 0, n: 16, gloss: 0, front: () => m.hair,
        shade: (u, v) => -0.12 + (Math.abs((u * 2.4 + n * 0.37 + Math.sin(v * 3 + n) * 0.2) % 1 - 0.5) < 0.16 && v > 0.08 ? 0.16 : 0) - v * 0.12,
      });
    });

    // ---- horns: black, ridged, from just above his temples. Form 1 swept straight back; form 2 longer, curling
    // forward at the tips; form 3 the same, with a crown of shorter horns round his head
    const tips = [];
    for (const sd of [-1, 1]) {
      const P = form >= 2
        ? [H(1, sd * 4.6, 3), H(0, sd * 8, 3.6), H(-3.4, sd * 10.6, 3.8), H(-8, sd * 11.4, 3.4), H(-11.6, sd * 10, 1.6), H(-11.4, sd * 8.6, -1), H(-9, sd * 8, -2)]
        : [H(1, sd * 4.6, 3), H(0, sd * 7.6, 3.4), H(-3.2, sd * 9.6, 3.6), H(-7.4, sd * 10, 3.6), H(-11.4, sd * 9.2, 4.4)];
      if (q.hornsBroke) P.length = Math.max(3, P.length - 2);
      tips.push(dmCurve(M, P, 1.5, q.hornsBroke ? 0.9 : 0.25, 'horn', 1.4, 4));
      for (let k = 1; k < P.length - 2; k++) M.ball(P[k], 1.6 - k * 0.12, 'horn', 1.4);
    }
    if (form >= 3) for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.42, o = way(h.F, Math.cos(a) * 0.4 - 0.5, h.S, Math.sin(a)), p = H(-1.4 + Math.cos(a) * 1.2, Math.sin(a) * 4.6, 6.2);
      M.horn(p, way(h.U, 1, o, 0.35), o, 5.5 - Math.abs(k - 3) * 0.6, 0.9, 'horn', 3, 1.4);
    }
    // the halo: a thin ring of red light standing behind his head
    const ring = H(-9, 0, 0.6), RR = 9.2;
    if (form >= 3) for (let i = 0; i < 28; i++) {
      const a0 = i / 28 * TAU, a1 = a0 + TAU / 28, at = a => M.add(M.add(ring, h.S, Math.sin(a) * RR), h.U, Math.cos(a) * RR);
      M.mass(at(a0), at(a1), 0.6, 0.6, 'halo', 0);
    }

    M.flush();

    // ==== on top: strands combed back over his head, a band of sheen, then his face
    { const { SW } = PR, hairs = v => v === m.hair, DARK = R.hair[1], SHEEN = [R.hair[4], R.hair[5], R.hair[6]];
      const put = (X, Y, col) => { const x = X - PR.ox, y = Y - PR.oy; if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) return; const i = y * SW + x; if (hairs(SC.m[i])) PR.col[i] = col; };
      for (let k = 0; k < 13; k++) {
        const a = (k + 0.5) / 13 * TAU; let last = null;
        for (let j = 0; j < 7; j++) {
          const e = 1.35 - j * 0.24, n = way(h.F, Math.cos(a) * Math.cos(e), h.S, Math.sin(a) * Math.cos(e), h.U, Math.sin(e)), p = M.add(H(-0.9, 0, 1.6), n, 7.4);
          if (last && M.face(n) > 0.2 && Math.cos(a) < 0.5 && (k + j) % 3) { const s0 = M.Q(last), s1 = M.Q(p); put(Math.floor(s0.x), Math.floor(s0.y), DARK); put(Math.floor((s0.x + s1.x) / 2), Math.floor((s0.y + s1.y) / 2), DARK); }
          last = p;
        }
      }
      for (let k = 0; k < 56; k++) {
        const a = k / 56 * TAU, n = way(h.F, Math.cos(a) * 0.7, h.S, Math.sin(a) * 0.7, h.U, 0.7), l = -n.x * 0.5 + n.u * 0.6 + n.y * 0.1, tooth = [0, 1, 2, 1][(k >> 1) % 4];
        if (M.face(n) < 0.3 || l < 0.22) continue;
        const sp = M.Q(M.add(H(-0.9, 0, 1.6), n, 7.2)), X = Math.floor(sp.x), Y = Math.floor(sp.y);
        put(X, Y, SHEEN[l > 0.48 ? 2 : 1]); if (tooth) put(X, Y + 1, SHEEN[tooth > 1 ? 1 : 0]);
      }
    }
    DM_face(M, K, H, h, q);
    const line = (L, col, eps = 1.4) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], col, eps, true); };
    for (const L of trims) line(L, R.gold[2], 1.6);
    for (const L of edges) line(L, R.cord[2], 1.2);
    const glowing = form >= 2, beat = 0.5 + 0.5 * Math.sin(f.tick * 0.18), v = clamp(Math.max(hot, form >= 3 ? 0.7 : 0.35 + beat * 0.2), 0, 1);
    if (glowing) {
      const HOT = R.halo, col = v > 0.75 ? HOT[3] : v > 0.45 ? HOT[2] : HOT[1];
      for (const L of cracks) line(L, col, 1.6);
      // down his bare chest, from the collarbone to the sash, forking
      if (M.face(c.F) > -0.15) {
        line([C(5.6, 1.2, 1.4), C(6.4, -0.6, -2.4), C(6, 0.8, -6.4), Mi(4.4, -0.4, 9)], col, 1.8);
        line([C(6.4, -0.6, -2.4), C(4.6, -4.4, -3.6)], HOT[1], 1.8); line([C(6, 0.8, -6.4), C(4.2, 4, -7.6)], HOT[1], 1.8);
        M.glow(C(6, 0, -3), 5, 0.04 + v * 0.06, K.C.glow);
      }
      for (const L of cracks) M.glow(L[1], 3, 0.03 + v * 0.05, K.C.glow);
    }
    if (form >= 3) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.glow(M.add(M.add(ring, h.S, Math.sin(a) * RR), h.U, Math.cos(a) * RR), 4, 0.06, K.C.glow); }
    // blood gathering on the blade and dropping from it
    for (let i = 0; i < drips.length; i++) {
      const p = drips[i], t = (f.tick * 0.025 + i * 0.37) % 1;
      M.dot(p, R.cord[2], 1.4);
      if (t > 0.55) M.ember(M.add(p, up, -(t - 0.55) * 30), K.C.glow, 0.7 * (1 - t));
    }
    f.m.tips = tips;
  },
};
for (const n in DEMON.pal) DEMON.pal[n][0] = DEMON.pal[n][0].map(v => dmDim(v, n === 'skin' || n === 'hair' ? 0.72 : n === 'halo' || n === 'gold' ? 0.86 : 0.8));

// ---------------------------------------------------------------- his face
// Drawn by hand from six angles: facing the viewer, then turned further to his right each time, to past side-on.
// Facing left, they're mirrored. His hair is in 3D, and falls in front wherever it's nearer.
//   s skin   d shadow   n under his nose   b brow   e the black of his eyes (E the same)   g gold iris   l its light
//   r a thin red mark down from each eye   m his mouth   H the hair that frames his face
const DM_FACES = [
  ['HHHHHHHHHHHHH', 'HHHHHHHHHHHHH', 'HHHsHHHHsHsHH', 'HHssHsssssHHH', 'HHsbbsssbbsHH', 'HHssebsbessHH', 'HHsegesegesHH', 'HHssdsssdssHH', 'HHdsssnsssdHH', 'HHdsssmmssdHH', 'HHHdsssssdHHH', 'HHHHdsssdHHHH', '.....ddd.....'],
  ['HHHHHHHHHHHHH', 'HHHHHHHHHHHHH', 'HHHHsHHHHsHsH', 'HHHssHsssssHH', 'HHHsbssssbbsH', 'HHHsebssbessH', 'HHHsegssegesH', 'HHHssdsssdssH', 'HHHdsssnsssdH', 'HHHdssssmmsdH', 'HHHHdsssssdHH', 'HHHHHdsssdHHH', '......ddd....'],
  ['HHHHHHHHHHHH.', 'HHHHHHHHHHHH.', 'HHHHHHsHHsHH.', 'HHHHHsssssss.', 'HHHHHbsssbbs.', 'HHHHHebssbess', 'HHHHHgesegess', 'HHHHHsssdsss.', 'HHHHdsssssssn', 'HHHHdssssmms.', 'HHHHHdsssss..', 'HHHHHHdsssd..', '.......ddd...'],
  ['HHHHHHHHHHH..', 'HHHHHHHHHHHH.', 'HHHHHHHHsHsH.', 'HHHHHHHsssss.', 'HHHHHHHssbbs.', 'HHHHHHHsbess.', 'HHHHHHHsegess', 'HHHHHHHssdss.', 'HHHHHHdsssssn', 'HHHHHHdssmms.', 'HHHHHHHdsss..', 'HHHHHHHddsd..', '........dd...'],
  ['HHHHHHHHHH...', 'HHHHHHHHHHH..', 'HHHHHHHHHsH..', 'HHHHHHHHHsss.', 'HHHHHHHHHsbb.', 'HHHHHHHHHsbs.', 'HHHHHHHHHsges', 'HHHHHHHHHssss', 'HHHHHHHHdsssn', 'HHHHHHHHdssm.', 'HHHHHHHHHds..', 'HHHHHHHHHd...', '.............'],
  ['.............', '.............', '.............', '.........ss..', '.........ss..', '.........ss..', '.........se..', '.........ss..', '.........sss.', '.........ss..', '........ds...', '.............', '.............'],
];
const DM_EYE = 6;
const DM_FACE = Object.fromEntries(Object.entries({ s: '#d4ccd0', d: '#8c8090', n: '#a89ca6', b: '#3a3040', e: '#0a0608', E: '#0a0608', g: '#e0a234', l: '#fff0b0', r: '#a8182a', m: '#6a5866', H: '#c8cad2' }).map(([k, v]) => [k, PK(dmDim(v, k === 'l' || k === 'g' ? 0.9 : 0.72))]));
// (in shadow: the same face in black flame, the eyes lit)
const DM_FACE_S = Object.fromEntries(Object.entries({ s: '#3a2290', d: '#22145a', n: '#2e1a74', b: '#14083a', e: '#05021a', E: '#05021a', g: '#e4d8ff', l: '#ffffff', r: '#7c5cff', m: '#1c1050', H: '#4a2aa8' }).map(([k, v]) => [k, PK(v)]));
// the grin: the corners of his mouth pulled up and out
const DM_GRIN = DM_FACES.map(G => G.map((row, r) => (r === DM_EYE + 3 ? row.replace(/smm/, 'mmm') : r === DM_EYE + 2 ? row.replace(/n(s+)d/, (x, y) => 'n' + y.slice(0, -1) + 'md') : row)));
function DM_face(M, K, H, h, q) {
  const { SW } = PR, yaw = Math.atan2(h.F.x, h.F.y), n = Math.round(Math.abs(yaw) / (Math.PI / 8)), flip = yaw < 0 ? -1 : 1;
  if (!DM_FACES[n]) return;
  const map = (q.mood === 'grin' ? DM_GRIN : DM_FACES)[n], m = K.m, eyes = t => 'egElr'.includes(t);
  const mid = M.Q(H(0.6, 0, -0.6)), X = Math.floor(mid.x + h.F.x * 2.6), Y = Math.round(M.Q(H(4.4, 0, -0.4)).y - 0.5);
  map.forEach((row, r) => {
    for (let c = 0; c < 13; c++) {
      let t = row[c];
      if (t === '.') continue;
      const x = X + (c - 6) * flip - PR.ox, y = Y + r - DM_EYE - PR.oy, i = y * SW + x, dx = x + PR.ox + 0.5 - mid.x, dy = (r - DM_EYE) * 0.7;
      if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) continue;
      const z = mid.z + 0.95 * Math.sqrt(Math.max(0, 40 - dx * dx - dy * dy)) + (n === 3 || n === 4 ? 4 : -0.4), was = SC.m[i];
      if (was && was !== m.skin && SC.z[i] > z && !(eyes(t) && was === m.hair && SC.z[i] < z + 7)) continue;
      // his own hair already lies over it there, with its own shine
      if (t === 'H' && was === m.hair) continue;
      // the fringe casts a thin shadow on his forehead
      if (t === 's' && r < DM_EYE - 1 && SC.m[i - SW] === m.hair && SC.z[i - SW] > z) t = 'd';
      PR.col[i] = (K.shadow ? DM_FACE_S : DM_FACE)[t]; PR.id[i] = PR.cur; SC.m[i] = t === 'H' ? m.hair : m.skin; SC.z[i] = z;
    }
  });
  // his eyes catch a little light of their own from form 2 on
  if ((q.form || 1) >= 2 && n <= 4) for (const sd of n >= 3 ? [1] : [-1, 1]) M.glow(H(4.6, sd * 2.2 * flip, 0.8), 2.2, 0.12, K.C.gold);
}
