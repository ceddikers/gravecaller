'use strict';
// The B-rank promotion boss : a giant battlemage. Name not chosen yet; in code 'mage'.
// The fight's idea came from the user (2026-12-07): a robed giant who casts with his body and a staff cut from a
// tree, who in the end drives the staff into his own chest and becomes something fast and savage.
//
// Two bodies, each on its own skeleton (user rule: every monster gets one built for its build):
//   KITS.mage   act 1. About 2.8 times the hunter's height. Heavy and broad, a long closed robe split at the front,
//               a deep hood with the face lost in it and a long iron-grey beard, iron plate on the shoulders and
//               forearms, a great book chained at his left hip. The staff is a whole young tree, roots up, the roots
//               clenched round a blue-white stone (a part to break). A stone is set in the back of each gauntlet
//               (parts to break too).
//   KITS.mage2  act 2. The staff gone into his chest. A skeleton of its own: on all fours, a humped back, hound's legs, arms
//               of three bones walked on like front legs, the head slung low. Split open along burning runes, the face
//               split down the middle. His right arm ends in the staff, grown into him, which he walks on, its blade
//               jutting forward; his left in a great clawed hand he walks on the knuckles of.
// One glow: cold arcane blue going to white. One warm accent: the brass on the book, its chain and his belt.
// Things paint() reads from opts.m: hot (0 to 1, the runes flaring as he casts), open (act 2: how far the jaw hangs).

// ---------------------------------------------------------------- act 1: his skeleton
// legs 54 (thigh 27, shin 27), body 30, so the top of the hood is about 108 art pixels up (the hunter is about 38).
// Shoulders 15 out from the spine and heavy; arms 41 (upper 21, fore 20), the hands at the top of the thigh.
const MG_SPEC = {
  hip: 54, spine: 30, neckF: 1.6, neckU: 5, headF: 1, headU: 8.4, shW: 15, shU: 0.6, hipW: 6, stance: 8.5,
  thigh: 27, shin: 27, upper: 21, fore: 20, lieH: 8, bob: 0.5, sway: 0.02, rate: 12, level: 0.85, knee: 1, ankle: 3.8, upright: 0.99,
  elbow: [-0.75, 0.12, -0.9],
  gait: { stride: 40, ext: 0.1, duty: 0.62, lift: 2, prompt: 1, trig: 2.4, min: 10 },
};
// the staff planted beside his right foot, his right hand round it at shoulder height; the left hand low and open
const MG_POSE = {
  ...BRUTE_POSE, lean: 0.03, head: -0.04,
  hR: { f: 9, s: 19, u: -4 }, hL: { f: 4, s: -17, u: -27 }, wy: 0.05, wp: 1.42, vy: 0, vp: -1.2,
};
const MG_STAND = [[0.5, 8.6], [-0.5, -8.4]];
const MG_UP = 70;                                   // the staff from his hand up to the stone's middle
const MG_ROBE_N = 15, MG_ROBE_A = Array.from({ length: MG_ROBE_N }, (_, j) => lerp(0.3, TAU - 0.3, j / (MG_ROBE_N - 1)));
const mgDim = (hex, top = 0.78) => chDim(hex, top);

// the bit both bodies share: keeping hung cloth out of the legs and body
function mgKeep(p, a, b, r) {
  const dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, l2 = dx * dx + dy * dy + du * du || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.u - a.u) * du) / l2, 0, 1);
  const cx = a.x + dx * t, cy = a.y + dy * t, ex = p.x - cx, ey = p.y - cy, e = Math.hypot(ex, ey);
  if (e < r && Math.abs(p.u - (a.u + du * t)) < r * 2) { const m = e > 0.01 ? r / e : 0; if (m) { p.x = cx + ex * m; p.y = cy + ey * m; } }
}

class MgRig extends Brute {
  setup() {
    super.setup();
    // the robe's skirt: heavy wool from the belt to the floor, split up the front a little so he can walk
    this.robe = new ChHang({ len: MG_ROBE_A.map(a => 50 - Math.max(0, Math.cos(a)) * 2), gap: 3.6, spread: 1.25, rows: 11, g: 900, air: 3.4, body: 1, seed: 0.7, wind: 0.35, most: 600, wide: 0.95, slack: 0.9, lean: 0.5, stiff: 0.45 });
    // the hood's tail and the mantle hanging down his back
    this.tail = new ChHang({ len: [30, 34, 36, 34, 30], gap: 4, spread: 0.3, rows: 8, g: 900, air: 3.4, seed: 1.9, wind: 0.4, most: 500, wide: 0.9, slack: 0.9, stiff: 0.45 });
  }
  reset(x, y, a) { super.reset(x, y, a); if (this.robe) this.robe.n = null; if (this.tail) this.tail.n = null; }
  solve(dt) {
    super.solve(dt);
    const J = this.J, s = this.sp;
    // knees forward like a man's, a little apart under the weight
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, , an] = J['l' + i], pole = vdir([J.bF, 1], [J.bS, sd * 0.22], [J.bU, 0.1]), l = ik2(hp, an, s.thigh * AU, s.shin * AU, pole);
      J['l' + i] = [hp, l.mid, l.end];
    }
    const mid = (f, sv, u) => { const o = vdir([J.mF, f * AU], [J.mS, sv * AU], [J.mU, u * AU]); return { x: J.O.x + o.x, y: J.O.y + o.y, u: J.O.u + o.u }; };
    const ch = (f, sv, u) => { const o = vdir([J.cF, f * AU], [J.cS, sv * AU], [J.cU, u * AU]); return { x: J.chest.x + o.x, y: J.chest.y + o.y, u: J.chest.u + o.u }; };
    const hit = p => {
      mgKeep(p, J.O, J.chest, 9 * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; mgKeep(p, hp, kn, 6 * AU); mgKeep(p, kn, an, 4.6 * AU); }
      p.u = Math.max(0.8 * AU, p.u);
    };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.8, y: -(this.vy || 0) * 0.8, u: v * 0.1 };
    this.robe.push = push;
    this.robe.step(dt, MG_ROBE_A.map(a => mid(Math.cos(a) * 7.4 + 0.6, Math.sin(a) * (s.hipW + 4.6), 6)), hit, this.time);
    J.robe = this.robe.out();
    this.tail.push = push;
    this.tail.step(dt, [-2, -1, 0, 1, 2].map(k => ch(-7.6 + Math.abs(k) * 0.6, k * 4, 4 - Math.abs(k) * 0.8)), p => { mgKeep(p, J.O, J.chest, 9.6 * AU); p.u = Math.max(0.8 * AU, p.u); }, this.time);
    J.tail = this.tail.out();
  }
}

// ---------------------------------------------------------------- act 2: his skeleton (his own, built from nothing)
// Not the upright rig any more (the user, 2026-12-07: "a brand new monster model that doesn't use the same skeleton").
// What the staff made of him goes on all fours: a body carried level, a humped back, the head slung low in front of
// the shoulders. Its own bones:
//   spine   four bones from the pelvis to the shoulders, climbing and then levelling off, so the back humps
//   legs    hound's legs: thigh, shin, then a long bone up from the toes, so he stands on his toes with the heel raised
//           high behind (the hock); knees forward, hocks back
//   arms    three bones each, used as front legs. The third bone hangs down from the second joint to the floor. The
//           left walks on its knuckles; the right walks on the stone at the end of the staff grown into it, its blade
//           jutting forward and up like a tusk
//   neck    three bones forward and down from between the shoulders, the head at the end
// He gallops: both hind feet, then both front.
const MG2_SPEC = {
  hip: 44, seg: 13.5, segs: 4, hipW: 9, shW: 17, shDrop: 3,
  thigh: 22, shin: 25, meta: 16, upper: 26, fore: 24, third: { R: 20, L: 19 }, neck: 10, necks: 3, 
  rate: 16, bob: 2.6,
  gait: { off: [0, 0.08, 0.52, 0.6], duty: 0.42, stride: 64, ext: 0.14, lift: 7, prompt: 1, trig: 3, reach: 40, min: 10 },
};
// where each foot stands (forward, to his right, art pixels): right hind, left hind, right front, left front
const MG2_HOMES = [{ f: -22, s: 11 }, { f: -22, s: -11 }, { f: 27, s: 23 }, { f: 24, s: -24 }];
// Channels: crouch, fwd, lift, tip, roll, yaw (as other rigs); rise (how steeply the back climbs, + rears up), arch (the
// hump), twist and side (the front of the body turned or tipped to his right); neck (+ up), head (+ up), turn, tilt;
// upR and upL (0 a front limb on the floor, 1 lifted to hR or hL, from his feet), rY/rP and lY/lP (which way its third bone
// points when lifted), by and bp (the blade's yaw and pitch from his body)
const MG2_POSE = {
  k: 1, crouch: 0, fwd: 0, lift: 0, tip: 0, roll: 0, yaw: 0, rise: 0.4, arch: 0.3, twist: 0, side: 0, neck: -0.08, head: 0.12, turn: 0, tilt: 0,
  hR: { f: 40, s: 22, u: 30 }, hL: { f: 36, s: -22, u: 20 }, upR: 0, upL: 0, rY: 0, rP: -1.2, lY: 0, lP: -1.2, by: 0.12, bp: 0.95, stand: null, hurry: 0,
};
const MG2_BLADE = 72;
const MG2_RAG_N = 11, MG2_RAG_A = Array.from({ length: MG2_RAG_N }, (_, j) => lerp(0.12, 0.88, j / (MG2_RAG_N - 1)) * Math.PI);
const mgAdd = (p, v, k = 1) => ({ x: p.x + v.x * k, y: p.y + v.y * k, u: p.u + v.u * k });
const mgNorm = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };

class Mg2Rig extends MonRig {
  setup() {
    this.feet = new Feet(this, MG2_HOMES, { ...this.sp.gait });
    // what is left of the robe: rags hanging under his belly from the old belt
    this.rags = new ChHang({ len: MG2_RAG_A.map((a, j) => 18 + hash2(j, 3, 41) * 14), gap: 4.2, spread: 0.6, rows: 7, g: 900, air: 2.6, body: 1, seed: 2.3, wind: 0.8, most: 900, wide: 0.9, slack: 0.85, stiff: 0.35 });
    // the torn hood, slung over his hump
    this.hood = new ChHang({ len: [14, 20, 22, 20, 14], gap: 3.6, spread: 0.5, rows: 6, g: 900, air: 2.6, seed: 0.3, wind: 0.8, most: 800, wide: 0.9, slack: 0.85, stiff: 0.35 });
  }
  reset(x, y, a) { super.reset(x, y, a); if (this.rags) this.rags.n = null; if (this.hood) this.hood.n = null; }
  solve(dt) {
    const C = this.c, s = this.sp, b0 = this.base(), root = { x: this.x, y: this.y, u: this.z };
    // a lifted front limb is held where the pose asks; one on the floor walks
    this.feet.update(dt, i => {
      if (i < 2) return null;
      const k = i === 2 ? 'R' : 'L', up = C['up' + k];
      if (!(up > 0.02)) return null;
      const h = C['h' + k], home = this.feet.home(i), to = b0.at(root, h.f, h.s, h.u);
      return { x: lerp(home.x, to.x, up), y: lerp(home.y, to.y, up), u: Math.max(0, lerp(0, to.u, up)) };
    });
    // galloping, the back rocks: up as the front lands, down as the hind legs gather
    const amp = this.feet.amp || 0, rock = Math.sin(TAU * this.feet.phase) * 0.12 * amp, bob = this.feet.bob * s.bob;
    const O = b0.at({ x: this.x + this.fl.x, y: this.y + this.fl.y, u: this.z }, -21 + C.fwd, 0, s.hip - C.crouch + bob + C.lift);
    // the spine: each bone a little less steep than the one behind it, so the back humps and levels toward the shoulders
    const spine = [O], pit = [];
    for (let k = 0, p = O; k < s.segs; k++) {
      const pitch = C.rise + rock + C.arch * (0.75 - k * 0.5), fr = fturn(b0, -pitch, C.twist * (k + 1) / s.segs, C.side * (k + 1) / s.segs);
      p = fr.at(p, s.seg, 0, 0); spine.push(p); pit.push(pitch);
    }
    const mid = fturn(b0, -pit[0], 0, 0), ch = fturn(b0, -pit[s.segs - 1], C.twist, C.side), chest = spine[s.segs];
    // the neck: forward and down from between the shoulders, curving up toward the head
    const neck = [];
    let q = ch.at(chest, 3, 0, 1);
    for (let k = 0; k < s.necks; k++) { neck.push(q); q = fturn(b0, -(C.neck - rock * 0.6 + k * 0.18), C.twist + C.turn * (k + 1) / (s.necks + 1), 0).at(q, s.neck, 0, 0); }
    neck.push(q);
    const hd = fturn(b0, -C.head, C.twist + C.turn, C.tilt), head = hd.at(q, 3, 0, 0);
    const J = { root, O, chest, head, spine, neck, lie: 0 };
    this.keep(J, 'b', b0); this.keep(J, 'm', mid); this.keep(J, 'c', ch); this.keep(J, 'h', hd);
    // hind legs: on the toes, the heel high behind
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, hip = mid.at(O, -1, sd * s.hipW, -2), ft = this.feet.ft[i], foot = { x: ft.x, y: ft.y, u: ft.u + 1 * AU };
      const hock = mgAdd(foot, mgNorm(vdir([b0.F, -0.45], [b0.U, 0.89], [b0.S, sd * 0.06])), s.meta * AU);
      const l = ik2(hip, hock, s.thigh * AU, s.shin * AU, vdir([b0.F, 1], [b0.S, sd * 0.3], [b0.U, -0.2]));
      J['l' + i] = [hip, l.mid, l.end, foot];
    }
    // the arms: shoulder, elbow, the second joint, then the third bone down to the floor (or wherever it is held)
    const aim = (fr, y, p) => vdir([fr.F, Math.cos(p) * Math.cos(y)], [fr.S, Math.cos(p) * Math.sin(y)], [fr.U, Math.sin(p)]);
    for (const [k, sd, i] of [['R', 1, 2], ['L', -1, 3]]) {
      const sh = ch.at(chest, 1, sd * s.shW, -s.shDrop), ft = this.feet.ft[i], up = clamp(C['up' + k], 0, 1), end = { x: ft.x, y: ft.y, u: ft.u + 2.5 * AU };
      // on the floor the third bone leans back from the hand like a gorilla's forearm; held up, it points as the pose asks
      const down = mgNorm(vdir([b0.U, -0.88], [b0.F, 0.32], [b0.S, -sd * 0.1])), held = aim(ch, C[k === 'R' ? 'rY' : 'lY'], C[k === 'R' ? 'rP' : 'lP']);
      const t3 = mgNorm({ x: lerp(down.x, held.x, up), y: lerp(down.y, held.y, up), u: lerp(down.u, held.u, up) });
      const knot = mgAdd(end, t3, -s.third[k] * AU);
      const a = ik2(sh, knot, s.upper * AU, s.fore * AU, vdir([b0.F, -0.8], [b0.S, sd * 0.7], [b0.U, 0.15]));
      J['a' + k] = [sh, a.mid, a.end, mgAdd(a.end, t3, s.third[k] * AU)];
    }
    J.w = aim(b0, C.by, C.bp);
    // the rags, under his belly from the belt round his loins; the hood over his hump
    const lum = spine[1], lf = fturn(b0, -pit[1], 0, 0), ring = a => ({ x: lum.x + (lf.S.x * Math.cos(a) * 12 - lf.U.x * Math.sin(a) * 11) * AU, y: lum.y + (lf.S.y * Math.cos(a) * 12 - lf.U.y * Math.sin(a) * 11) * AU, u: lum.u + (lf.S.u * Math.cos(a) * 12 - lf.U.u * Math.sin(a) * 11) * AU });
    const keepOut = p => {
      for (let k = 0; k < spine.length - 1; k++) mgKeep(p, spine[k], spine[k + 1], (11 + k * 1.4) * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, hk] = J['l' + i]; mgKeep(p, hp, kn, 6.4 * AU); mgKeep(p, kn, hk, 4.4 * AU); }
      p.u = Math.max(0.8 * AU, p.u);
    };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.9, y: -(this.vy || 0) * 0.9, u: v * 0.2 };
    this.rags.push = push; this.rags.step(dt, MG2_RAG_A.map(ring), keepOut, this.time); J.rags = this.rags.out();
    this.hood.push = push; this.hood.step(dt, [-2, -1, 0, 1, 2].map(k => ch.at(chest, -4 + Math.abs(k) * 0.6, k * 3.4, 15 - Math.abs(k) * 0.8)), keepOut, this.time); J.hood = this.hood.out();
    this.J = J;
  }
}

// ---------------------------------------------------------------- drawing helpers both use

// a stone: an eight-sided crystal lit from inside. at: its middle; d: its long way; r: half its width; len: half its length
function mgStone(M, at, d, r, len, mat = 'stone', lit = 0) {
  const n0 = M.cross(d, { x: 0, y: 0, u: 1 }), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 1, y: 0, u: 0 })) : M.norm(n0), e = M.norm(M.cross(n, d));
  const top = M.add(at, d, len), bot = M.add(at, d, -len * 0.8), ring = [n, e, M.sub({ x: 0, y: 0, u: 0 }, n), M.sub({ x: 0, y: 0, u: 0 }, e)].map(v => M.add(M.add(at, v, r), d, len * 0.1));
  // each face its own brightness, so it reads as cut, not as a ball
  const B = [0.66, 0.5, 0.36, 0.56];
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4];
    M.poly([top, a, b], mat, { self: true, b: B[i] + 0.16 + lit });
    M.poly([bot, b, a], mat, { self: true, b: B[(i + 2) % 4] - 0.04 + lit });
  }
  return { top, bot };
}

// a bent line of masses through several points (from Vorn's)
function mgCurve(M, pts, r0, r1, mat, gl = 1, each = 4) {
  const n = (pts.length - 1) * each; let a = pts[0];
  for (let i = 1; i <= n; i++) {
    const t = i / each, k = Math.min(pts.length - 2, Math.floor(t)), u = t - k, P = j => pts[clamp(j, 0, pts.length - 1)];
    const z = chCurve(P(k - 1), P(k), P(k + 1), P(k + 2), u);
    M.mass(a, z, lerp(r0, r1, (i - 1) / n), lerp(r0, r1, i / n), mat, gl);
    a = z;
  }
  return a;
}

// The staff: a young tree, pulled up whole and turned over. Its trunk is the shaft, gnarled and thickening toward the
// top, where the roots spread and close again round the stone. An iron shoe at the foot, two iron bands cut with runes.
// hand: where it is held; d: up the staff; below: from the hand down to its foot. Returns where the runes and stone are.
function MG_staff(M, hand, d, below, runes, glows, gone = false) {
  const n0 = M.cross(d, { x: 0, y: 0, u: 1 }), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 1, y: 0, u: 0 })) : M.norm(n0), e = M.norm(M.cross(n, d));
  // the trunk wanders a little, as a real one does
  const at = (x, w = 0, z = 0) => { const k = x + below; return M.add(M.add(M.add(hand, d, x), e, w + Math.sin(k * 0.11) * 1.2 + Math.sin(k * 0.27 + 1) * 0.5), n, z + Math.sin(k * 0.08 + 2) * 0.9); };
  const top = MG_UP - 14, r = x => lerp(2.1, 3.2, clamp((x + below) / (below + top), 0, 1));
  for (let x = -below + 3; x < top; x += 6) { const z = Math.min(top, x + 6); M.mass(at(x), at(z), r(x), r(z), 'wood', 0.45); }
  // knots, and a stub where a branch was cut off
  for (const [x, s] of [[-below * 0.55, 1], [-8, -1], [top * 0.45, 1], [top * 0.75, -1]]) M.ball(at(x, s * r(x) * 0.6, 0.8), r(x) * 0.62, 'wood', 0.5);
  M.horn(at(top * 0.3, 2.2), M.norm(M.add(e, d, 0.6)), d, 5, 1.3, 'wood', 2, 0.5);
  // its foot: shod in iron
  M.mass(at(-below), at(-below + 5), 2.4, 2.4, 'iron', 1.2);
  // two iron bands, each cut with a line of runes that glow
  for (const x of [top * 0.62, -below * 0.2]) {
    for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, b = a + TAU / 10, o = q => M.add(M.add(at(x), e, Math.cos(q) * (r(x) + 0.5)), n, Math.sin(q) * (r(x) + 0.5)); M.mass(o(a), o(b), 0.9, 0.9, 'iron', 1.2); }
    runes.push([at(x - 1.2, 0, r(x) + 0.9), at(x + 1.4, 0, r(x) + 0.9)], [at(x, -1.4, r(x) + 0.9), at(x, 1.2, r(x) + 0.9)]);
  }
  // the roots: six of them out of the top of the trunk, bulging out and closing again over the stone
  const S = M.add(hand, d, MG_UP);
  for (let j = 0; j < 6; j++) {
    const a = j / 6 * TAU + 0.3, o = v => M.add(M.add({ x: 0, y: 0, u: 0 }, e, Math.cos(a) * v), n, Math.sin(a) * v), w = 0.85 + hash2(j, 5, 3) * 0.35;
    mgCurve(M, [at(top - 4, 0, 0), M.add(at(top + 2), o(4.6 * w), 1), M.add(M.add(S, d, -6), o(8.6 * w), 1), M.add(M.add(S, d, 3), o(8.2 * w), 1), M.add(M.add(S, d, 10 + w * 3), o(3.4 * w), 1)], 1.9, 0.5, 'wood', 0.45, 3);
  }
  // little roots hanging off the big ones
  for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + 0.9, o = M.add(M.add({ x: 0, y: 0, u: 0 }, e, Math.cos(a)), n, Math.sin(a)); M.horn(M.add(M.add(S, d, -5), o, 8.2), M.norm(M.add(o, d, -0.8)), M.sub({ x: 0, y: 0, u: 0 }, d), 4 + hash2(j, 7) * 3, 0.7, 'wood', 2, 0.4); }
  // (gone: the stone is out of its roots, flying)
  const st = gone ? null : mgStone(M, S, d, 5, 7.4);
  if (!gone) glows.push(S);
  return { S, st };
}

// a gauntlet's stone: set in an iron mount on the back of the hand
function mgHandStone(M, back, up, along, glows) {
  M.mass(M.add(back, along, -2.2), M.add(back, along, 2.2), 2.4, 2.2, 'iron', 1.3);
  mgStone(M, M.add(back, up, 1.6), up, 1.9, 2.4);
  glows.push(M.add(back, up, 2));
}

const mgPal = {
  // the robe: a blue so dark it reads black, cold toward its lights
  robe: [['#06070b', '#0c0f17', '#141a27', '#1e2636', '#2a3448', '#3a475e', '#53627c'], 'veil', 4],
  robeIn: [['#030305', '#07070b', '#0c0c12', '#121219', '#191a22'], 'veil', 4],
  // the hood and mantle: heavier wool, greyer
  wool: [['#0c0b0b', '#161414', '#211e1d', '#2d2927', '#3b3532', '#4e4743', '#655c56'], 'veil', 4],
  // the beard: iron-grey, braided
  beard: [['#191b20', '#2b2e35', '#41444d', '#5a5e68', '#777b85', '#989ca5'], 'body', 0],
  skin: [['#120e10', '#21191b', '#33292a', '#463a3a', '#5c4d4b', '#74625e'], 'body', 1],
  iron: [['#050608', '#0b0d11', '#13161c', '#1c2129', '#272e39', '#36404f', '#4c5a6e'], 'iron', 6],
  brass: [['#1a1006', '#33200c', '#523617', '#734e22', '#94692f'], 'iron', 6],
  leather: [['#0a0707', '#130d0c', '#1d1412', '#281c18', '#35251f'], 'body', 1],
  page: [['#2c2822', '#433d33', '#5a5244'], 'veil', 4],
  wood: [['#080605', '#0f0b09', '#18120e', '#221a14', '#2e231a', '#3b2e22'], 'body', 2],
  // the stones: blue-white, lit from inside
  stone: [['#0c2a46', '#1a4c78', '#3a7cb0', '#74b4e0', '#bfe4fa', '#eef8ff'], 'fire', 9],
  void: [['#010102', '#030306', '#06060a'], 'body', 9],
  // act 2: what he is under the skin
  flesh: [['#0e0c12', '#1a1720', '#28242f', '#37323f', '#48424f', '#5c5563'], 'body', 1],
  bone: [['#0e0d0e', '#1d1b1b', '#2f2c2a', '#433f3b', '#59544d'], 'iron', 2],
  claw: [['#040406', '#0a0a0e', '#121218', '#1c1c24', '#2a2a34'], 'iron', 0],
};

const MAGE = KITS.mage = {
  name: 'the Archmage', box: [260, 340, 90], tilt: 0.5, burn: 1.1, flash: 0.22,
  rig: (x, y, a) => new MgRig({ ...MAGE.spec }, x, y, a),
  spec: { ...MG_SPEC, pose: MG_POSE },
  pal: mgPal,
  light: { eye: '#cfeeff', glow: '#6cc4ff', hot: '#dff4ff', gold: '#ffcf6a' },

  paint(M, J, K, f) {
    const q = f.m, R = K.R, m = K.m, hot = q.hot || 0;
    const b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), neck = M.L(J.neck), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u), Mi = (fw, s, u) => mid.at(O, fw, s, u);
    const runes = [], glows = [], brassLines = [];

    // ---- legs: under the robe, in dark wraps; heavy boots with iron toes
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L);
      M.mass(hp, kn, 5.4, 4.4, 'robeIn', 0.3);
      M.mass(kn, an, 4.2, 3.4, 'robeIn', 0.3);
      M.mass(M.mix(kn, an, 0.55), an, 3.8, 3.6, 'leather', 0.5);
      const tF = way(b.F, 1, b.S, sd * 0.12), fl = { x: an.x, y: an.y, u: an.u - 3.4 };
      M.mass(M.add(M.add(fl, tF, -2.4), up, 2), M.add(M.add(fl, tF, 6), up, 1.6), 3, 2.4, 'leather', 0.6);
      M.ball(M.add(M.add(fl, tF, 6.4), up, 1.8), 2.2, 'iron', 1.1);
    }

    // ---- the body: a thick waist, a barrel chest; the robe over it all
    M.mass(Mi(0, 0, 0), Mi(0, 0, 9), 8, 7.6, 'robe', 0.3);
    M.mass(Mi(0.4, 0, 9), C(0.6, 0, -6), 8, 9.6, 'robe', 0.3);
    M.mass(C(0.4, 0, -6), C(-0.6, 0, 1.4), 9.6, 10.4, 'robe', 0.3);
    for (const sd of [-1, 1]) M.mass(C(-0.6, sd * 5, 0.4), C(-0.6, sd * 11, 0.8), 6.4, 6.2, 'robe', 0.3);
    // the inner robe showing down the front split
    M.mass(Mi(3.4, 0, 6), Mi(3, 0, -20), 4, 3.6, 'robeIn', 0.3);
    // a breastplate of dark iron strapped over the robe: two plates meeting at a ridge, a heavy collar
    M.mass(C(5.2, -3, -2), C(5.4, -3, -9.6), 5, 4, 'iron', 1.1);
    M.mass(C(5.2, 3, -2), C(5.4, 3, -9.6), 5, 4, 'iron', 1.1);
    M.mass(C(6.2, 0, -1), C(6.4, 0, -10), 2, 1.6, 'iron', 1.3);
    runes.push([C(9.6, 0, -2.6), C(9.4, 0, -8)], [C(9.4, -1.6, -4.4), C(9.4, 1.6, -4.4)], [C(9, -1.2, -7.2), C(9.2, 0.8, -6.4)]);
    for (let j = 0; j < 11; j++) { const a = lerp(-1.3, 1.3, j / 10), p = C(Math.cos(a) * 7.4 + 0.6, Math.sin(a) * 9.4, 4.2); M.mass(p, M.add(p, c.U, 2.8), 2, 1.8, 'iron', 1.2); }
    // the belt: wide leather, a brass buckle
    { const ring = twRing(M, Mi(0.4, 0, 8.6), mid.F, mid.S, 8.6, 10.2, 16); for (let j = 0; j < 16; j++) M.mass(ring[j], ring[j + 1], 1.9, 1.9, 'leather', 0.5); M.ball(Mi(9.4, 0, 8.6), 2.4, 'brass', 1.3); }

    // ---- the book, chained at his left hip: a great black tome bound in brass, its pages pale at the edge
    // (broken in the fight, it's gone: mage-parts.js)
    if (!q.nobook) { const hang = Mi(1, -11, 6), Bk = M.add(M.add(hang, mid.S, -1.2), up, -12), A = way(mid.F, 1), Bw = way(up, 1), Cw = way(mid.S, -1);
      M.box(Bk, M.add(none, A, 6.4), M.add(none, Bw, 8), M.add(none, Cw, 2.6), 'leather', 0);
      M.box(M.add(Bk, Cw, 0.2), M.add(none, A, 5.8), M.add(none, Bw, 7.4), M.add(none, Cw, 2.1), 'page', 0.1);
      for (const s0 of [-1, 1]) for (const s1 of [-1, 1]) M.ball(M.add(M.add(M.add(Bk, A, s0 * 5.8), Bw, s1 * 7.4), Cw, 2.4), 1.4, 'brass', 1.3);
      M.box(M.add(Bk, Cw, 2.8), M.add(none, A, 1.6), M.add(none, Bw, 2.2), M.add(none, Cw, 0.5), 'brass', 0.1);
      // the chain: from the belt to the book's spine
      const top = M.add(M.add(Bk, Bw, 8), A, -4), links = 5;
      for (let j = 0; j < links; j++) { const a = M.mix(hang, top, j / links), z = M.mix(hang, top, (j + 1) / links), sag = M.add(M.mix(a, z, 0.5), up, -0.8); M.mass(a, sag, 0.8, 0.8, 'brass', 1.3); M.mass(sag, z, 0.8, 0.8, 'brass', 1.3); }
      runes.push([M.add(M.add(Bk, Cw, 3.4), Bw, 1.6), M.add(M.add(Bk, Cw, 3.4), Bw, -1.6)]);
    }

    // ---- the robe's skirt, to the floor, with a band of runes stitched round the hem
    const G = chFine(grid(J.robe, MG_ROBE_N), 14, 24);
    const hem = (u, v) => v > 0.975 + Math.sin(u * 41) * 0.015;
    chSheet(G, { front: (u, v) => (hem(u, v) ? 0 : m.robe), back: (u, v) => (hem(u, v) ? 0 : m.robeIn), least: 0.26, gloss: 0.06, knee: 0.5, con: 1.25,
      shade: (u, v) => Math.sin(u * 29 + v * 2) * 0.07 * v + Math.sin(u * 9 - v) * 0.05 - 0.02 - (v > 0.84 && v < 0.9 ? 0.08 : 0) });
    { const r = G[Math.round(G.length * 0.87)], r2 = G[Math.round(G.length * 0.84)];
      for (let k = 1; k < r.length - 2; k += 2) runes.push(k % 4 === 1 ? [r[k], r2[k + 1]] : [r2[k], r[k + 1]]); }

    // ---- the mantle and the hood's long tail, down his back
    chSheet(chFine(grid(J.tail, 5), 10, 10), { front: (u, v) => (v > 0.94 + Math.sin(u * 23) * 0.04 ? 0 : m.wool), back: () => m.robeIn, least: 0.26, gloss: 0.05, knee: 0.5, con: 1.2 });

    // ---- arms: wide sleeves to the elbow, iron vambraces, big gauntleted hands, a stone in the back of each
    const fists = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, sh)), wrist = M.add(ha, fore, -2.6);
      M.mass(sh, M.mix(sh, el, 0.6), 5.4, 5, 'robe', 0.3);
      // the sleeve flares wide past the elbow and hangs
      M.mass(M.mix(sh, el, 0.5), M.add(el, arm, 1), 5, 5.8, 'robe', 0.3);
      M.mass(M.add(el, arm, 0.2), M.add(M.add(el, up, -10), fore, 3), 5.6, 5.4, 'robe', 0.3);
      M.mass(el, wrist, 3.6, 3.2, 'iron', 1.1);
      runes.push([M.mix(el, wrist, 0.3), M.mix(el, wrist, 0.7)].map(p => M.add(p, c.F, 3.4)));
      M.mass(wrist, M.add(ha, fore, 1.4), 3.2, 3, 'iron', 1.1);
      fists.push([k, sd, ha, fore]);
      // the pauldron: three lames of iron over the shoulder, the right one bigger (the staff side)
      const big = k === 'R' ? 1.22 : 1;
      M.ball(M.add(sh, c.U, 1.8 * big), 6.2 * big, 'iron', 1.1);
      for (let j = 1; j <= 3; j++) { const p = M.add(M.add(sh, arm, j * 2.6), c.U, 1.4 - j * 0.4); M.mass(M.add(p, c.F, -5.4 * big), M.add(p, c.F, 5.4 * big), 2.2, 2.2, 'iron', 1.2); }
      if (k === 'R') M.horn(M.add(sh, c.U, 6.4), way(c.U, 1, c.S, 0.3, c.F, -0.3), way(c.S, 1), 7, 1.8, 'iron', 3, 1.2);
      runes.push([M.add(M.add(sh, c.U, 7.4 * big), c.F, -2), M.add(M.add(sh, c.U, 7.6 * big), c.F, 2.4)]);
    }
    for (const [k, sd, ha, fore] of fists) {
      const holds = k === 'R', side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? c.F : up)), back = M.norm(M.cross(side, fore));
      // the hand itself, a heavy fist of plates
      M.ball(M.add(ha, fore, 1), 3.4, 'iron', 1.1);
      for (let n = -1.5; n <= 1.5; n++) {
        const a = M.add(M.add(ha, side, n * 1.6), fore, 2.6);
        if (holds) { M.mass(a, M.add(a, fore, 1.8), 1.2, 1.1, 'iron', 1.1); continue; }
        M.mass(a, M.add(M.add(a, fore, 4.4 - Math.abs(n) * 0.6), back, -1.2), 1.2, 1, 'iron', 1.1);
      }
      mgHandStone(M, M.add(M.add(ha, back, 3.2), fore, 0.6), back, fore, glows);
      if (holds) {
        const d = M.norm(M.D(J.w)), below = d.u > 0.3 ? clamp(ha.u / d.u, 30, 96) : 60;
        MG_staff(M, ha, d, below, runes, glows, !!q.nostone);
      }
    }

    // ---- neck and head, deep in the hood. Heavy brow, the face lost in shadow, a long braided beard
    const HZ = 1.4, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ), hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl);
    M.mass(C(0.6, 0, 3), neck, 4.4, 4, 'skin', 0.4);
    hm(H(0, 0, 0.4), H(1, 0, -2.6), 4.6, 3.8, 'skin', 0.4);
    // the dark inside the hood
    hm(H(1.6, 0, 0), H(2.2, 0, -1.4), 4.2, 3.8, 'void', 0);
    // the hood: a big rounded shell, a deep peak drawn forward over the brow, sides falling to the shoulders
    hm(H(-1.6, 0, 1.6), H(-2.6, 0, 0), 6.4, 6.4, 'wool', 0.35);
    hm(H(0, 0, 4.4), H(-3, 0, 5.2), 4.6, 4.8, 'wool', 0.35);
    hm(H(2.6, 0, 5), H(4.8, 0, 3.8), 3.2, 2.2, 'wool', 0.35);
    // the peak of the hood, heavy, sagging forward over his brow
    M.horn(H(3.4, 0, 5.4), way(h.F, 1, h.U, -0.35), way(h.U, -1), 5.4 * HZ, 2.2 * HZ, 'wool', 3, 0.35);
    for (const sd of [-1, 1]) {
      hm(H(1.2, sd * 4.8, 3.6), H(3.6, sd * 4.6, 1.4), 2.2, 2, 'wool', 0.35);
      hm(H(3.6, sd * 4.6, 1.4), H(3.2, sd * 4.8, -3.6), 2, 2.2, 'wool', 0.35);
      hm(H(3.2, sd * 4.8, -3.6), C(3, sd * 8.6, 4.6), 2.2, 3.2, 'wool', 0.35);
    }
    // the mantle: a short cape over the shoulders, round the neck
    for (let j = 0; j < 15; j++) { const a = lerp(-2.6, 2.6, j / 14), p = C(Math.cos(a) * 6.4 - 1.6, Math.sin(a) * 11.6, 5.6), o = way(c.F, Math.cos(a), c.S, Math.sin(a)); M.mass(p, M.add(M.add(p, c.U, -7.4 - (j % 3) * 0.8), o, 4.4), 2.8, 3.4, 'wool', 0.35); }
    // the beard: long braids from his chin down over the breastplate, each tied with an iron ring
    // the beard: a full beard from cheek to cheek, gathered into three thick braids that hang to his belt, each
    // bound with iron rings
    const braids = [[0, 30, 1.7]];
    hm(H(3.2, 0, -2.8), H(3.6, 0, -5.2), 3.2, 2.4, 'beard', 0.6);
    for (const sd of [-1, 1]) hm(H(3, sd * 3, -1.6), H(3.4, sd * 2, -4.2), 1.5, 1.6, 'beard', 0.6);
    const ringsAt = [], plaits = [];
    for (const [s0, len, w] of braids) {
      const top = H(3.8, s0 * 0.6, -5.4), P = [top, M.add(M.add(top, c.F, 2.6), up, -len * 0.35), M.add(M.add(M.add(top, c.F, 2.8), up, -len * 0.72), c.S, s0 * 0.3), M.add(M.add(M.add(top, c.F, 2), up, -len), c.S, s0 * 0.5)];
      mgCurve(M, P, w * 1.5, w * 0.7, 'beard', 0.7, 4);
      for (const t of [0.3, 0.62, 0.88]) ringsAt.push([chCurve(P[0], P[1], P[2], P[3], t), w]);
      plaits.push([P, w]);
    }
    for (const [p, w] of ringsAt) M.ball(p, w * 1.25 + 0.4, 'iron', 1.3);

    M.flush();

    // ==== on top: the face (two eyes, far apart, cold light), the runes, the stones' light
    if (M.face(h.F) > -0.25) {
      const E = K.C.eyeP;
      for (const sd of [-1, 1]) {
        const p = H(4.4, sd * 2.2, -0.2);
        if (M.dot(p, E, 2.6)) { M.dot(M.add(p, h.S, sd * 0.9), R.stone[3], 2.6); M.glow(p, 3, 0.16 + hot * 0.12, K.C.glow); }
      }
      // the ridge of his nose and the tops of his cheeks, just caught by the eyes' light
      M.dot(H(5, 0, -1.2), R.skin[3], 2.6); M.dot(H(4.8, 0, -2.0), R.skin[2], 2.6);
      for (const sd of [-1, 1]) M.dot(H(4.4, sd * 2.4, -1.4), R.skin[2], 2.6);
    }
    const line = (L, col, eps = 1.4) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], col, eps, true); };
    for (const [P, w] of plaits) for (let k = 1; k < 11; k++) {
      const t = k / 11, a = chCurve(P[0], P[1], P[2], P[3], t), z = chCurve(P[0], P[1], P[2], P[3], t + 0.04), dd = M.norm(M.sub(z, a)), sd = M.norm(M.cross(dd, c.F)), r = w * lerp(1.5, 0.7, t);
      line([M.add(M.add(a, sd, -r * 0.9), c.F, r * 0.6), M.add(M.add(M.add(a, sd, r * 0.9), dd, -1.2 - (k % 2) * 0.4), c.F, r * 0.6)], R.beard[1], 2.2);
    }
    const beat = 0.5 + 0.5 * Math.sin(f.tick * 0.12), v = clamp(Math.max(hot, 0.3 + beat * 0.15), 0, 1), S = R.stone, col = v > 0.8 ? S[5] : v > 0.5 ? S[4] : S[3];
    for (const L of runes) line(L, col, 1.6);
    for (const L of runes) if (v > 0.5) M.glow(L[0], 2.4, 0.03 + v * 0.05, K.C.glow);
    for (const p of glows) M.glow(p, 6, 0.1 + v * 0.12, K.C.glow);
    // motes drifting up off the staff's stone
    if (glows.length) for (let i = 0; i < 4; i++) { const t = (f.tick * 0.02 + i * 0.27) % 1, p = glows[glows.length - 1]; M.ember(M.add(M.add(p, up, t * 22), c.S, Math.sin(i * 2.3 + t * 5) * 4), K.C.hot, 0.8 * (1 - t)); }
  },
};
for (const n in MAGE.pal) MAGE.pal[n][0] = MAGE.pal[n][0].map(v => mgDim(v, n === 'stone' ? 0.95 : n === 'brass' ? 0.86 : n === 'beard' ? 0.8 : 0.78));

// ---------------------------------------------------------------- act 2
const MAGE2 = KITS.mage2 = {
  name: 'the Archmage', box: [300, 300, 110], tilt: 0.5, burn: 1.1, flash: 0.22,
  rig: (x, y, a) => new Mg2Rig({ ...MAGE2.spec }, x, y, a),
  spec: { ...MG2_SPEC, pose: MG2_POSE },
  pal: MAGE.pal,
  light: MAGE.light,

  paint(M, J, K, f) {
    const q = f.m, R = K.R, m = K.m, hot = q.hot || 0;
    const b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const spine = J.spine.map(M.L), chest = M.L(J.chest), head = M.L(J.head), neck = J.neck.map(M.L), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u);
    const splits = [], glows = [];

    // ---- hind legs: a heavy thigh, a long shin back to the raised heel, then the long bone down to three clawed toes;
    // a spur of bone out of the back of each heel
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, hk, ft] = J['l' + i].map(M.L), tF = way(b.F, 1, b.S, sd * 0.15);
      M.mass(hp, kn, 10, 6.8, 'flesh', 0.5);
      M.mass(M.mix(hp, kn, 0.15), M.mix(hp, kn, 0.7), 9.4, 6.6, 'robeIn', 0.3);
      M.mass(kn, hk, 5.8, 3.4, 'flesh', 0.5);
      M.ball(hk, 3.2, 'flesh', 0.5);
      M.horn(hk, way(b.F, -1, up, 0.4), neg(up), 4.6, 1.3, 'bone', 2, 1.1);
      M.mass(hk, M.add(ft, up, 1.6), 3, 2.6, 'flesh', 0.5);
      splits.push([M.mix(kn, hk, 0.15), M.mix(kn, hk, 0.55), M.mix(kn, hk, 0.9)].map((p, j) => M.add(p, b.S, sd * (3.2 + (j % 2) * 0.5))));
      for (const z of [-1, 0, 1]) { const t0 = M.add(M.add(ft, b.S, z * 2.2), up, 1.4), t1 = M.add(M.add(t0, way(tF, 1, b.S, z * 0.45), 6.4), up, -0.8); M.mass(t0, t1, 1.7, 1.2, 'flesh', 0.5); M.horn(t1, way(tF, 1, up, -0.6), neg(up), 3.4, 0.9, 'claw', 2, 1.4); }
    }

    // ---- the body, carried level: loins, a swollen belly hanging under, a great humped back over the shoulders
    const R0 = [11, 12.6, 15, 17, 16.4];
    for (let k = 0; k < spine.length - 1; k++) M.mass(spine[k], spine[k + 1], R0[k], R0[k + 1], 'flesh', 0.5);
    M.mass(M.add(spine[1], mid.U, -4), M.add(spine[3], c.U, -6), 10.4, 12.4, 'flesh', 0.5);
    M.mass(M.add(spine[2], c.U, 5), M.add(spine[4], c.U, 8), 12.6, 13.4, 'flesh', 0.5);
    // the rump, round over the hind legs
    M.ball(M.add(spine[0], mid.F, -3), 11.4, 'flesh', 0.5);
    // shards of the stone grown out along the ridge of his back and through his shoulders, longest over the hump
    const ridge = [[0.5, 0, 7], [1.2, 2, 9], [1.8, -2, 11], [2.4, 1, 13], [3, -1, 12], [3.5, 2.6, 10], [3.9, -2.4, 9]];
    for (const [t, s0, len] of ridge) {
      const k = Math.min(3, Math.floor(t)), p0 = M.mix(spine[k], spine[k + 1], t - k), fr = k >= 2 ? c : mid, p = M.add(M.add(p0, fr.U, R0[k] - 1.6), fr.S, s0), d = way(fr.U, 1, fr.F, -0.55, fr.S, s0 * 0.1);
      mgStone(M, M.add(p, d, len * 0.4), d, 1.5 + len * 0.08, len * 0.55, 'stone', -0.06); glows.push(M.add(p, d, len * 0.45));
    }
    for (const sd of [-1, 1]) { const p = C(0, sd * 15, 9), d = way(c.U, 1, c.S, sd * 0.7, c.F, -0.3); mgStone(M, M.add(p, d, 4), d, 2.4, 6, 'stone', -0.04); glows.push(M.add(p, d, 5)); }
    // the wound under his chest where the staff went in: split wide, the stone's light deep in it, ribs either side
    const W0 = C(10, 0, -12), W1 = C(-6, 0, -14);
    M.mass(W0, W1, 2.8, 2.4, 'void', 0);
    mgStone(M, M.mix(W0, W1, 0.4), c.F, 3, 4.4, 'stone', 0.1);
    glows.push(M.mix(W0, W1, 0.4));
    for (const sd of [-1, 1]) for (let j = 0; j < 5; j++) { const a = M.mix(W0, W1, j / 4.4); M.mass(M.add(a, c.S, sd * 3.4), M.add(M.add(a, c.S, sd * 10), c.U, 5), 1.7, 1, 'bone', 1.1); }
    for (const sd of [-1, 1]) { splits.push([C(10, sd * 3, -10), C(9, sd * 11, -4), C(5, sd * 15, 3)]); splits.push([M.add(spine[1], mid.S, sd * 11), M.add(M.add(spine[2], c.S, sd * 13.4), c.U, 2), M.add(M.add(spine[3], c.S, sd * 14.6), c.U, -2)]); }
    // the old belt, still round his loins, and the rags under it
    { const lum = spine[1], ring = twRing(M, lum, mid.S, mid.U, 12.6, 11.6, 18); for (let j = 0; j < 18; j++) M.mass(ring[j], ring[j + 1], 2, 2, 'leather', 0.5); M.ball(M.add(lum, mid.U, -11.6), 2.6, 'brass', 1.3); }
    chSheet(chFine(grid(J.rags, MG2_RAG_N), 8, 18), {
      front: (u, v) => (v > 0.6 + hash2(Math.floor(u * 22), 13, 7) * 0.4 ? 0 : m.robe), back: (u, v) => (v > 0.6 + hash2(Math.floor(u * 22), 13, 7) * 0.4 ? 0 : m.robeIn),
      least: 0.26, gloss: 0.06, knee: 0.5, con: 1.25, shade: (u, v) => Math.sin(u * 31) * 0.07 * v - 0.03 });
    chSheet(chFine(grid(J.hood, 5), 8, 10), { front: (u, v) => (v > 0.7 + hash2(Math.floor(u * 14), 3) * 0.3 ? 0 : m.wool), back: () => m.robeIn, least: 0.26, gloss: 0.05, knee: 0.5, con: 1.2 });

    // ---- the arms, his front legs: a heavy shoulder, the elbow out behind, a knot of bone at the second joint
    const ends = {};
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, kn, en] = J['a' + k].map(M.L);
      M.ball(M.add(sh, c.U, 1.4), 9.4, 'flesh', 0.5);
      M.mass(sh, el, 8.4, 6, 'flesh', 0.5);
      M.ball(el, 5.6, 'flesh', 0.5);
      M.mass(el, kn, 5.8, 4.6, 'flesh', 0.5);
      M.ball(kn, 4.6, 'flesh', 0.5);
      M.horn(kn, way(M.sub(kn, el), 0.6, M.sub(kn, en), 0.6), neg(up), 6, 2, 'bone', 2, 1.1);
      splits.push([M.mix(sh, el, 0.15), M.mix(sh, el, 0.55), M.mix(sh, el, 0.9)].map(p => M.add(p, c.S, sd * 4)));
      splits.push([M.mix(el, kn, 0.1), M.mix(el, kn, 0.6), M.mix(el, kn, 0.95)].map(p => M.add(p, c.S, sd * 3.2)));
      ends[k] = { kn, en };
    }
    // his right: the third bone is the staff's trunk grown into the arm; he walks on its stone; the trunk goes on past
    // the stone as a long split blade, jutting forward and up
    { const { kn, en } = ends.R, d = M.norm(M.D(J.w));
      M.mass(kn, M.mix(kn, en, 0.45), 4.6, 4, 'flesh', 0.5);
      M.mass(M.mix(kn, en, 0.3), en, 3.8, 4.4, 'wood', 0.45);
      const fore = M.norm(M.sub(en, kn));
      for (let j = 0; j < 4; j++) { const a = j / 4 * TAU, o = way(M.cross(fore, b.F), Math.cos(a), M.cross(fore, M.cross(fore, b.F)), Math.sin(a)); mgCurve(M, [M.add(M.mix(kn, en, 0.35), o, 3), M.add(M.mix(kn, en, 0.15), o, 4.2), M.add(M.mix(kn, en, -0.05), o, 3.6)], 1.2, 0.5, 'wood', 0.4, 3); }
      mgStone(M, en, d, 4.6, 5.6, 'stone', 0.06);
      glows.push(en);
      const n0 = M.cross(d, up), n1 = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, b.F)) : M.norm(n0), e1 = M.norm(M.cross(n1, d));
      // turned a quarter over, so its flat shows from in front and from the side
      const e = M.norm(M.add(e1, n1, 0.85)), n = M.norm(M.cross(d, e));
      const at = (x, w = 0, z = 0) => M.add(M.add(M.add(en, d, x), e, w), n, z), L = MG2_BLADE, w = x => (x > L - 18 ? 7 * Math.max(0.05, (L - x) / 18) : 6 + Math.sin(x * 0.3) * 0.7 + (x < 12 ? (12 - x) * 0.16 : 0));
      for (let i = 0; i < 14; i++) {
        const a = lerp(4, L, i / 14), z = lerp(4, L, (i + 1) / 14);
        M.poly([at(a, -w(a) * 0.6), at(z, -w(z) * 0.6), at(z, w(z)), at(a, w(a))], 'wood', { b: 0.04 * (i % 2) });
        M.poly([at(a, 0, -1.6), at(z, 0, -1.3), at(z, 0, 1.3), at(a, 0, 1.6)], 'wood', { b: 0.1 });
        M.poly([at(a, -w(a) * 0.6, 0), at(z, -w(z) * 0.6, 0), at(z, w(z) * 0.4, 1.2), at(a, w(a) * 0.4, 1.4)], 'wood', { b: -0.04 });
      }
      for (let j = 0; j < 6; j++) { const x = lerp(10, L - 10, j / 5) + hash2(j, 9) * 3, p = at(x, w(x) - 0.4), dd = way(e, 1, d, 0.6); mgStone(M, M.add(p, dd, 2.2), dd, 1.5, 3 + hash2(j, 4) * 1.8, 'stone', -0.04); glows.push(p); }
      splits.push(Array.from({ length: 8 }, (_, i) => at(lerp(8, L - 6, i / 7), w(lerp(8, L - 6, i / 7)) - 1)));
    }
    // his left: the third bone down to a great hand; on the floor he walks on its knuckles, the claws curled under
    { const { kn, en } = ends.L, fore = M.norm(M.sub(en, kn)), side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? b.F : up)), bk = M.norm(M.cross(side, fore));
      M.mass(kn, M.add(en, fore, -3), 4.6, 3.8, 'flesh', 0.5);
      M.mass(M.add(en, fore, -3.4), M.add(en, fore, 1.4), 4.6, 4.4, 'flesh', 0.5);
      splits.push([M.mix(kn, en, 0.1), M.mix(kn, en, 0.7)].map(p => M.add(p, bk, 3)));
      for (let n = -2; n <= 2; n++) {
        const a = M.add(M.add(en, side, n * 1.9), fore, 2), t1 = M.add(M.add(a, fore, 4.4 - Math.abs(n) * 0.5), bk, -2.4), t2 = M.add(M.add(t1, fore, 1), bk, -4.2);
        M.mass(a, t1, 1.8, 1.5, 'flesh', 0.5); M.mass(t1, t2, 1.5, 1.2, 'flesh', 0.5);
        M.horn(t2, way(bk, -1, fore, -0.5), neg(fore), 4, 1.1, 'claw', 2, 1.4);
      }
      mgStone(M, M.add(M.add(en, bk, 4), fore, -1), bk, 2.2, 2.6, 'stone', 0.04);
      glows.push(M.add(en, bk, 4.2));
    }

    // ---- neck and head: slung low in front of the shoulders. A long skull split down the middle, the jaw hanging
    for (let k = 0; k < neck.length - 1; k++) M.mass(neck[k], neck[k + 1], lerp(9.4, 6.2, k / (neck.length - 2)), lerp(9.4, 6.2, (k + 1) / (neck.length - 2)), 'flesh', 0.5);
    const HZ = 1.8, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ), hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl), open = q.open === undefined ? 0.3 : q.open;
    hm(H(-1.6, 0, 0.8), H(0.8, 0, 0.6), 4.6, 4.4, 'flesh', 0.5);
    hm(H(1, 0, 1.2), H(4.4, 0, 0.6), 3.2, 2.4, 'flesh', 0.5);
    const jaw = way(h.F, Math.cos(0.35 + open * 0.75), h.U, -Math.sin(0.35 + open * 0.75));
    hm(H(-0.4, 0, -1.2), M.add(H(-0.4, 0, -1.2), jaw, 6.6 * HZ), 3.4, 2, 'flesh', 0.5);
    hm(H(1.4, 0, -0.6), H(4.2, 0, -0.8), 2.4, 1.8, 'void', 0);
    for (let j = 0; j < 5; j++) { const t = (j + 0.5) / 5, sd = j % 2 ? 1 : -1, p = M.add(H(0, sd * 1.3, -1.2), jaw, (1.8 + t * 4.4) * HZ); M.horn(p, up, h.F, 2.2, 0.6, 'bone', 2, 1.2); }
    for (let j = 0; j < 4; j++) { const sd = j % 2 ? 1 : -1, p = H(2 + j * 0.6, sd * 1.3, 0); M.horn(p, neg(up), h.F, 2, 0.6, 'bone', 2, 1.2); }
    for (const s0 of [-1.8, 1.4]) mgCurve(M, [H(0.6, s0, -1.6), M.add(H(0.8, s0, -3.4), up, -3), M.add(H(0.6, s0 * 1.2, -5), up, -6)], 1.6, 0.6, 'beard', 0.4, 3);
    for (const sd of [-1, 1]) hm(H(-1.6, sd * 1.4, 4.4), H(3, sd * 1.2, 2.2), 1.5, 1.3, 'flesh', 0.5);
    hm(H(-1.2, 0, 4.2), H(2.6, 0, 2.2), 1, 0.8, 'void', 0);

    M.flush();

    // ==== on top: eyes far apart in the split brow, the burning splits and the runes across them, the stones' light
    const beat = 0.5 + 0.5 * Math.sin(f.tick * 0.2), v = clamp(Math.max(hot, 0.55 + beat * 0.2), 0, 1), S = R.stone, col = v > 0.8 ? S[5] : v > 0.6 ? S[4] : S[3];
    const line = (L, cl, eps = 1.4) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], cl, eps, true); };
    line([H(-1.4, 0, 6), H(1.2, 0, 3.8), H(3.4, 0, 2.2), H(4.6, 0, 1)], col, 2.2);
    if (M.face(h.F) > -0.3) for (const sd of [-1, 1]) { const p = H(3.2, sd * 2.4, 1.6); if (M.dot(p, K.C.eyeP, 2.6)) { M.dot(M.add(p, h.S, sd), K.C.eyeP, 2.6); M.glow(p, 3, 0.2, K.C.glow); } }
    for (const L of splits) line(L, col, 1.8);
    for (const L of splits) for (let i = 1; i < L.length; i++) { const a = M.mix(L[i - 1], L[i], 0.5), dd = M.norm(M.sub(L[i], L[i - 1])), x = M.norm(M.cross(dd, Math.abs(M.face(dd)) < 0.9 ? { x: 0, y: 1, u: 0.5 } : c.U)); line([M.add(a, x, -1.6), M.add(M.add(a, x, 1.6), dd, (i % 2 ? 1 : -1) * 1.2)], S[3], 1.8); }
    for (const L of splits) M.glow(L[1], 3, 0.03 + v * 0.05, K.C.glow);
    for (const p of glows) M.glow(p, 4, 0.06 + v * 0.08, K.C.glow);
    M.glow(M.mix(W0, W1, 0.4), 9, 0.1 + v * 0.1, K.C.glow);
    for (let i = 0; i < 5; i++) { const t = (f.tick * 0.03 + i * 0.21) % 1, p = glows[i % glows.length]; M.ember(M.add(p, up, t * 16), K.C.hot, 0.7 * (1 - t)); }
  },
};
