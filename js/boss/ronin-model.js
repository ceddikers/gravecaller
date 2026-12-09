'use strict';
// The Ronin General (B rank, the user's pick 2026-12-08): his skeleton and how he is drawn.
// Built the way Vorn's model is (tools/demon/dm-model.js), with his own skeleton and names (RN_).
//
// The idea: a samurai warlord whose sword has a sealed release (the user wants the stereotypical Bleach release pose:
// the sword held out at arm's length, the other hand gripping the forearm, and a change of outfit and form with it).
// Colours: ink black and paper white, with vermilion as the one warm accent. Nobody else in the game has these.
//
// Form 1, sealed:
//   heavy and broad, about twice the hunter's height; black lacquered armour on his chest and in plates over his hips;
//   one huge shoulder plate on his LEFT only; a torn, sleeveless war-coat over it; wide hakama, shin guards, sandals.
//   A loose, ragged topknot, stubble, a scar across the nose.
//   His sword is a nodachi much taller than the hunter, still sheathed: the black sheath is bound shut with straw
//   prayer rope, zigzag paper and paper seals with vermilion brush marks.
// Form 2, released:
//   the armour is gone. A long black coat with a high collar, its skirt split into tails to the floor, lined vermilion.
//   His left sleeve is long and torn into ribbons; his right arm is bare, with brush-stroke ink marks up it that carry
//   a paper-white light. His hair is loose and wild. The blade: very long, slim, black, a paper-white edge, a slight
//   curve, and a vermilion cord trailing from the pommel with one paper seal at its end.
// Other things paint() reads from opts.m: form (1 or 2), hot (0 to 1: the ink marks and the edge flaring), mood.

// ---------------------------------------------------------------- his skeleton
// legs 48 (thigh 24, shin 24): about 90 art pixels to the top of his head, twice the hunter. Heavier than Vorn: a
// thick neck, shoulders 13 out from the spine, a deep chest and a thick waist; arms 36 (upper 18.5, fore 17.5)
const RN_SPEC = {
  hip: 47, spine: 25, neckF: 1.2, neckU: 4.6, headF: 0.9, headU: 7.2, shW: 13, shU: 1.2, hipW: 5, stance: 8,
  thigh: 24, shin: 24, upper: 18.5, fore: 17.5, lieH: 8, bob: 0.5, sway: 0.02, rate: 13, level: 0.85, knee: 1, ankle: 3.6, upright: 0.99,
  elbow: [-0.75, 0.12, -0.9],
  gait: { stride: 44, ext: 0.12, duty: 0.62, lift: 2.2, prompt: 1, trig: 2.4, min: 10 },
};
const RN_POSE = {
  ...BRUTE_POSE, lean: 0.03, head: 0.02,
  hR: { f: 6, s: 15, u: -24 }, hL: { f: 2, s: -14, u: -28 }, wy: 0.3, wp: -1.2, vy: 0, vp: -1.2,
};
const RN_STAND = [[-1.8, 8], [2.6, -7.4]];
const RN_SEALED = 84, RN_BLADE = 92;                         // from the hand to the point (sheathed, released)
// the topknot's tail (sealed) and the loose hair (released): [forward, right, up] from the head, length, width
const RN_TAIL = [[-3.4, 0.8, 7.4, 22, 2.4], [-3.6, -1, 7.2, 26, 2.6], [-3.2, 0, 7.8, 18, 2]];
const RN_LOCKS = [[-5.4, 3.8, -1.4, 44, 2.6], [-5.4, -3.8, -1.4, 42, 2.6], [-6.6, 1.8, -0.4, 52, 3], [-6.6, -1.8, -0.4, 50, 3], [-7, 0, 1, 56, 2.8],
  [-4, 5.4, -2, 34, 1.8], [-4, -5.4, -2, 32, 1.8], [-6.8, 3, 2, 46, 1.5], [-6.8, -3, 2.2, 54, 1.4], [-3, 6, 1, 28, 1.2], [-3, -6, 1.2, 30, 1.2]];
const RN_COAT_N = 15, RN_COAT_A = Array.from({ length: RN_COAT_N }, (_, j) => lerp(0.38, TAU - 0.38, j / (RN_COAT_N - 1)));
const RN_SLV_A = Array.from({ length: 11 }, (_, j) => lerp(-Math.PI + 0.35, Math.PI - 0.35, j / 10)), RN_SLV_LEN = RN_SLV_A.map(a => 9 + 15 * Math.pow(0.5 + 0.5 * Math.cos(a), 1.3));
const rnDim = (hex, top = 0.74) => chDim(hex, top);

class RnRig extends Brute {
  setup() {
    super.setup();
    // one skirt for both forms: long enough to reach the floor (form 2); form 1 cuts it off at the calf
    this.coat = new ChHang({ len: RN_COAT_A.map(a => 44 - Math.max(0, Math.cos(a)) * 5), gap: 3.6, spread: 1.1, rows: 11, g: 760, air: 3, body: 1, seed: 0.7, wind: 0.8, most: 720, wide: 0.95, slack: 0.88, lean: 0.5, stiff: 0.35 });
    this.tail = RN_TAIL.map(([, , , len], i) => new ChHang({ len: [len], rows: 7, g: 1100, air: 4, body: 1.2, seed: 1 + i * 0.37, curl: 200, stiff: 0.5, wind: 1, most: 420, rise: 0.8, slack: 0.95 }));
    this.hair = RN_LOCKS.map(([, , , len], i) => new ChHang({ len: [len], rows: 9, g: 820, air: 3.4, body: 1.2, seed: 2 + (i * 0.41) % 0.9, curl: 520, stiff: 0.35, wind: 2.2, most: 460, rise: 0.85, slack: 0.95 }));
    // the cord from the released sword's pommel
    // the wide kimono sleeves: a deep bag of cloth hanging from under each arm, deepest at the wrist (Jin's droop)
    this.sleeve = [0, 1].map(i => new ChHang({ len: RN_SLV_LEN, gap: 4.2, spread: 0.25, rows: 8, g: 820, air: 3.2, body: 1, seed: 4.1 + i * 0.6, wind: 1.1, most: 640, wide: 0.45, slack: 0.86, stiff: 0.4 }));
    this.cord = new ChHang({ len: [30], rows: 8, g: 900, air: 3, body: 0, seed: 3.3, curl: 300, stiff: 0.3, wind: 1.6, most: 600, rise: 0.9, slack: 0.9 });
  }
  reset(x, y, a) { super.reset(x, y, a); for (const H of [this.coat, this.cord, ...(this.sleeve || []), ...(this.tail || []), ...(this.hair || [])]) if (H) H.n = null; }
  solve(dt) {
    super.solve(dt);
    const J = this.J, s = this.sp;
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, , an] = J['l' + i], pole = vdir([J.bF, 1], [J.bS, sd * 0.15], [J.bU, 0.1]), l = ik2(hp, an, s.thigh * AU, s.shin * AU, pole);
      J['l' + i] = [hp, l.mid, l.end];
    }
    const mid = (f, sv, u) => { const o = vdir([J.mF, f * AU], [J.mS, sv * AU], [J.mU, u * AU]); return { x: J.O.x + o.x, y: J.O.y + o.y, u: J.O.u + o.u }; };
    const hd = (f, sv, u) => { const o = vdir([J.hF, f * AU], [J.hS, sv * AU], [J.hU, u * AU]); return { x: J.head.x + o.x, y: J.head.y + o.y, u: J.head.u + o.u }; };
    const keep = (p, a, b, r) => { const dx = b.x - a.x, dy = b.y - a.y, du = b.u - a.u, l2 = dx * dx + dy * dy + du * du || 1, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.u - a.u) * du) / l2, 0, 1), cx = a.x + dx * t, cy = a.y + dy * t, ex = p.x - cx, ey = p.y - cy, e = Math.hypot(ex, ey); if (e < r && Math.abs(p.u - (a.u + du * t)) < r * 2) { const m = e > 0.01 ? r / e : 0; if (m) { p.x = cx + ex * m; p.y = cy + ey * m; } } };
    const hit = p => {
      keep(p, J.O, J.chest, 7.2 * AU);
      for (let i = 0; i < 2; i++) { const [hp, kn, an] = J['l' + i]; keep(p, hp, kn, 5.2 * AU); keep(p, kn, an, 5 * AU); }
      p.u = Math.max(0.8 * AU, p.u);
    };
    const v = Math.hypot(this.vx || 0, this.vy || 0), push = { x: -(this.vx || 0) * 0.9 + (this.gust ? this.gust.x : 0), y: -(this.vy || 0) * 0.9 + (this.gust ? this.gust.y : 0), u: v * 0.2 + (this.gust ? this.gust.u : 0) };
    this.coat.push = push;
    this.coat.step(dt, RN_COAT_A.map(a => mid(Math.cos(a) * 6.2, Math.sin(a) * (s.hipW + 3.8), 5.4)), hit, this.time);
    J.coat = this.coat.out();
    // the sleeves: a wide open cuff round the wrist, the cloth hanging from all round it, the bag behind deepest
    ['R', 'L'].forEach((k, i) => {
      const [sh, el, ha] = J['a' + k], H = this.sleeve[i], f = M.norm(M.sub(ha, el)), bk = { x: -J.bF.x, y: -J.bF.y, u: -J.bF.u - 0.6 };
      const e1 = M.norm(M.add(bk, f, -(bk.x * f.x + bk.y * f.y + bk.u * f.u))), e2 = M.cross(f, e1), cen = M.add(el, M.sub(ha, el), 0.7);
      const hitS = p => { hit(p); keep(p, sh, el, 4.4 * AU); keep(p, el, ha, 3.6 * AU); };
      H.push = { x: push.x * 1.2, y: push.y * 1.2, u: push.u };
      H.step(dt, RN_SLV_A.map(a => M.add(M.add(cen, e1, Math.cos(a) * 7.4 * AU), e2, Math.sin(a) * 7.4 * AU)), hitS, this.time);
      J['sl' + k] = H.out();
    });
    const hitHair = p => { keep(p, J.O, J.chest, 7 * AU); keep(p, J.chest, J.head, 5.6 * AU); };
    const blow = { x: (J.bS.x * 0.4 - J.bF.x * 0.9) * 240 + push.x * 2, y: (J.bS.y * 0.4 - J.bF.y * 0.9) * 240 + push.y * 2, u: 40 + (this.gust ? this.gust.u : 0) };
    RN_TAIL.forEach(([f, sv, u], i) => { const H = this.tail[i]; H.push = blow; H.step(dt, [hd(f, sv, u)], hitHair, this.time); });
    J.tail = this.tail.map(H => H.out());
    RN_LOCKS.forEach(([f, sv, u], i) => { const H = this.hair[i]; H.push = blow; H.step(dt, [hd(f, sv, u)], hitHair, this.time); });
    J.hair = this.hair.map(H => H.out());
    // the pommel: the right hand, back along the sword by the length of the grip
    const ha = J.aR[2], w = J.w, pom = { x: ha.x - w.x * 13 * AU, y: ha.y - w.y * 13 * AU, u: ha.u - w.u * 13 * AU };
    this.cord.push = { x: blow.x * 0.6, y: blow.y * 0.6, u: 30 };
    this.cord.step(dt, [pom], () => {}, this.time);
    J.cord = this.cord.out();
  }
}

// ---------------------------------------------------------------- his swords
// a frame along a blade: at(x, w, z) is x down it from the hand, w across its flat, z out of its flat
function rnFrame(M, hand, d, side) {
  const n0 = M.cross(d, side), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 0, y: 0, u: 1 })) : M.norm(n0), e = M.norm(M.cross(n, d));
  return { n, e, at: (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), n, z) };
}
// The grip, the guard and the pommel, the same for both forms: a long two-handed grip wound in black over vermilion,
// a heavy round guard of black iron
function rnHilt(M, at, n, e) {
  M.mass(at(-14), at(2.6), 1.15, 1.15, 'grip', 1);
  for (let x = -13; x < 2; x += 2) M.rod(at(x, -1.1, 0.7), at(x + 1, 1.1, 0.7), 'cord', 0.55, 1.2);
  M.ball(at(-14.6), 1.4, 'iron', 1.2);
  // the guard: a flat disc across the blade
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU, r = 3.8, c = at(3.4); M.poly([c, M.add(M.add(c, e, Math.cos(a) * r), n, Math.sin(a) * r * 0.8), M.add(M.add(c, e, Math.cos(b) * r), n, Math.sin(b) * r * 0.8)], 'iron', { b: 0.1 }); }
  M.mass(at(2.6), at(4.2), 1.6, 1.6, 'iron', 1.3);
}
// Sealed: the sheathed nodachi, bound shut. Ropes of straw round it at three places, zigzag paper hanging from each,
// and paper seals laid along it with vermilion brush marks. seals collects the brush marks to lay on top.
// tear (seconds since his binding broke, or null): the ropes split at the top one after another down the sheath, each
// half unwinds off the sheath and falls to hang from the knot underneath, swinging hard at first and settling into a
// slow sway; the middle rope's paper is gone (torn off as scraps), the others' hang from the loose ends; each seal splits
// across its middle and both halves peel up and stay curled back, the brush mark broken in two
function RN_sealed(M, hand, d, side, len, seals, flutter, tear) {
  const { n, e, at } = rnFrame(M, hand, d, side), torn = tear != null && tear >= 0, down = { x: 0, y: 0, u: -1 };
  rnHilt(M, at, n, e);
  // the sheath: thick and black, wider at the mouth, a dark iron cap at the end
  M.mass(at(4.4), at(len * 0.55), 2.2, 2, 'sheath', 0.7);
  M.mass(at(len * 0.55), at(len - 2), 2, 1.7, 'sheath', 0.7);
  M.mass(at(len - 3), at(len), 1.9, 1.4, 'iron', 1.2);
  // zigzag paper (shide) hanging from p: folds strips of three-ish folds, s which way it zigzags
  const shide = (p, s, fl, folds, pd = down) => {
    for (let j = 0; j < folds; j++) {
      const q = M.add(M.add(M.add(p, pd, 3.8), e, s * (j % 2 ? -1.6 : 1.6) + fl * 0.4), n, fl * 0.3);
      M.poly([p, M.add(p, e, s * 2), M.add(q, e, s * 2), q], 'paper', { b: 0.2 + (j % 2) * 0.1 });
      p = q;
    }
  };
  const ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  // the ropes, twisted: a ring of straw and a twist line over it
  [8, len * 0.42, len * 0.78].forEach((x, ri) => {
    const tl = torn ? tear - ri * 0.09 : -1;
    if (tl <= 0) {
      for (let k = -1; k <= 1; k++) M.mass(at(x + k * 1.3, 0, 0), at(x + k * 1.3 + 0.7, 0, 0), 3.4, 3.4, 'rope', 0.6);
      for (const s of [-1, 1]) shide(at(x, s * 2.6, 0), s, Math.sin(flutter + x * 0.3 + s) * 1.2, 3);
      return;
    }
    // torn: the ring is cut where it is highest; each half runs from the knot (lowest) round to the cut end
    const top = Math.atan2(n.u, e.u), R = 3.4, N = 7, seg = Math.PI * R / N, p = ease(tl / 0.5);
    const ring = a => at(x, Math.cos(a) * R, Math.sin(a) * R);
    const knot = ring(top + Math.PI), swing = 0.7 + 2.6 * Math.exp(-tl * 2.2), out = M.norm(M.add(e, d, 0.25));
    M.ball(knot, 1.3, 'rope', 0.6);
    for (const s of [-1, 1]) {
      let prev = knot;
      for (let j = 1; j <= N; j++) {
        const f = j / N, onRing = ring(top + Math.PI + s * Math.PI * f * (1 - 0.04));
        // hanging: straight down from the knot, the two ends splayed apart, swinging (more toward the end)
        const sw = Math.sin(flutter * 1.3 + ri * 1.7 + s * 0.9 - f * 1.4) * swing * Math.pow(f, 1.4);
        const hang = M.add(M.add(M.add(knot, down, seg * j * 0.92), out, s * (0.6 + f * 1.4) + sw), n, sw * 0.5 + 0.8 * f);
        // the cut end lets go first and the rope peels off the sheath toward the knot
        const w = ease(p * 1.7 - (1 - f) * 0.7), pt = M.mix(onRing, hang, w);
        const r0 = lerp(1.55, 0.85, ease(p * 1.3)) * (1 - f * 0.25), r1 = lerp(1.55, 0.85, ease(p * 1.3)) * (1 - (f + 1 / N) * 0.25);
        M.mass(prev, pt, r0, Math.max(0.5, r1), 'rope', 0.6);
        prev = pt;
      }
      // the frayed end: a few straws splayed out
      if (p > 0.3) for (const k of [-1, 0, 1]) M.rod(prev, M.add(M.add(prev, down, 1.6), out, k * 0.9 + s * 0.3), 'rope', 0.5, 0.4);
      // the paper: the middle rope's is gone, the others' hang from the cut end
      if (ri !== 1) shide(prev, s, Math.sin(flutter + x * 0.3 + s) * 1.2 * (0.6 + swing * 0.4), 2);
    }
  });
  // the seals: paper strips laid along the sheath between the ropes, each with a brush mark
  [[12, 22], [len * 0.47, len * 0.6], [len * 0.83, len * 0.94]].forEach(([a, z], si) => {
    const tl = torn ? tear - 0.05 - si * 0.09 : -1;
    if (tl <= 0) {
      M.poly([at(a, -2, 2.4), at(z, -1.9, 2.3), at(z, 1.9, 2.3), at(a, 2, 2.4)], 'paper', { b: 0.24 });
      seals.push([at(a + 2, 0.2, 2.6), at(lerp(a, z, 0.45), -0.4, 2.6), at(z - 2, 0.4, 2.6)]);
      return;
    }
    // split across the middle; each half stays stuck at its far end and its torn end peels up and curls back
    const m = (a + z) / 2, p = ease(tl / 0.4), sway = Math.sin(flutter * 1.1 + si * 2.1) * (0.08 + 0.3 * Math.exp(-tl * 2.5));
    for (const s of [-1, 1]) {
      const far = s < 0 ? a : z, L = Math.abs(m - far), flap = Math.min(L * 0.55, 3.6), stuck = m - s * flap - s * 0.6 * p;
      const th = p * (1.25 + si * 0.15) + sway;
      // the flat part, still pasted down
      M.poly([at(far, -2, 2.4), at(stuck, -1.95, 2.35), at(stuck, 1.95, 2.35), at(far, 2, 2.4)], 'paper', { b: 0.24 });
      // the peeled flap: hinged at 'stuck', lifted by th, its torn edge ragged
      const fp = (u, w) => at(stuck + s * u * Math.cos(th), w, 2.4 + u * Math.sin(th));
      const rag = [-1.95, -1, 0, 1, 1.95].map((w, k) => fp(flap * (0.85 + (k % 2 ? 0.15 : -0.05) * (s > 0 ? 1 : -1) * 0.8 + 0.05), w));
      M.poly([fp(0, -1.95), rag[0], rag[1], rag[2], rag[3], rag[4], fp(0, 1.95)], 'paper', { b: 0.3 - th * 0.08 });
      // the brush mark, broken where the paper split
      seals.push(s < 0 ? [at(a + 2, 0.2, 2.6), at(stuck - 0.4, -0.3, 2.6)] : [at(stuck + 0.4, -0.2, 2.6), at(z - 2, 0.4, 2.6)]);
    }
  });
  return at(len);
}
// Released: the blade itself. Long and slim, a slight curve back toward the spine, black, a paper-white edge on the
// side that cuts. edges collects the edge line to lay on top.
// coat (form 2's stances): the stance's ink laid along both flats, from the guard out to coat.len of the way (written in
// along it as his fingers draw it), each animal its own: the tiger in stripes of ink and paper, the crane white with a
// black tip and a red crown by the guard, the serpent grey in dark scales, the dragon vermilion in darker scales
const RN_PK = {};
const RN_COATS = {
  tiger: x => (Math.floor((x + 2) / 6) % 2 ? '#d8ceb2' : '#0a090e'),
  crane: (x, L) => (x > L - 12 ? '#0a090e' : x > 7 && x < 11 ? '#d83e28' : '#ece4d2'),
  serpent: (x, L, w) => ((Math.floor(x / 3) + (w > 0 ? 1 : 0)) % 3 === 0 ? '#2c2a34' : '#8a8696'),
  dragon: (x, L, w) => ((Math.floor(x / 3.5) + (w > 0 ? 1 : 0)) % 2 ? '#7a1a10' : '#d83e28'),
};
function RN_blade(M, hand, d, side, len, edges, coat) {
  const { n, e, at } = rnFrame(M, hand, d, side);
  rnHilt(M, at, n, e);
  const bend = x => -Math.pow(x / len, 2) * 4.2, w = x => (x > len - 10 ? 1.9 * Math.max(0.05, (len - x) / 10) : 1.9 - x / len * 0.4);
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = lerp(4.4, len, i / N), z = lerp(4.4, len, (i + 1) / N);
    M.poly([at(a, bend(a) - w(a)), at(z, bend(z) - w(z)), at(z, bend(z) + w(z)), at(a, bend(a) + w(a))], 'blade', { self: true, b: 0.48 });
    M.poly([at(a, bend(a) - w(a) * 0.3, 0.5), at(z, bend(z) - w(z) * 0.3, 0.4), at(z, bend(z) + w(z) * 0.2, 0.4), at(a, bend(a) + w(a) * 0.2, 0.5)], 'blade', { self: true, b: 0.6 });
  }
  edges.push(Array.from({ length: 12 }, (_, i) => { const x = lerp(6, len - 0.6, i / 11); return at(x, bend(x) + w(x) - 0.25); }));
  if (coat && coat.len > 0 && RN_COATS[coat.k]) {
    const f = RN_COATS[coat.k], to = 5 + (len - 6) * Math.min(1, coat.len);
    for (const z of [0.62, -0.62]) for (const ww of [-0.55, 0, 0.55]) for (let x = 5; x < to; x += 1) {
      const y = x + 1, k = Math.min(y, to);
      (coat.out || (coat.out = [])).push([at(x, bend(x) + w(x) * ww, z), at(k, bend(k) + w(k) * ww, z), f(x, len, ww)]);
    }
  }
  return at(len, bend(len));
}

const RONIN = KITS.ronin = {
  name: 'The Ronin General', box: [220, 236, 80], tilt: 0.5, burn: 1.1, flash: 0.22,
  rig: (x, y, a) => new RnRig({ ...RONIN.spec }, x, y, a),
  spec: { ...RN_SPEC, pose: RN_POSE },
  pal: {
    // weathered skin, warm, its shadows toward brown-plum
    skin: [['#3a2620', '#5a3c30', '#7a5442', '#986c56', '#b4866c', '#cca084', '#dfb89a'], 'body', 0],
    // black hair with indigo in it
    hair: [['#040407', '#08080e', '#0e0f18', '#161826', '#202438', '#2e3450', '#46506e'], 'body', 0],
    // the armour: black lacquer, a cold blue-grey shine
    iron: [['#05060a', '#0b0d12', '#13161d', '#1c202a', '#283040', '#3c4658', '#5a6680'], 'iron', 6],
    lace: [['#180504', '#300a07', '#4e140c', '#701e12', '#902a1a'], 'veil', 4],
    // the kimono under it: deep indigo, nearly black
    kimono: [['#06070d', '#0c0f19', '#131826', '#1b2234', '#252e45', '#323d5a', '#44516f'], 'veil', 4],
    // the hakama: charcoal, a little warm
    hakama: [['#060506', '#0d0b0d', '#151216', '#1e1a20', '#29242c', '#38313c', '#4a4250'], 'veil', 4],
    // the war-coat (form 1): ash grey-black, worn; the coat (form 2): true black with a cold sheen
    coat: [['#070707', '#0e0e0f', '#161618', '#1f1f23', '#2a2a30', '#393a42', '#4c4e58'], 'veil', 4],
    coat2: [['#030304', '#07070a', '#0c0c11', '#131319', '#1b1b24', '#262634', '#363648'], 'veil', 4],
    lining: [['#1a0403', '#330806', '#52100a', '#741a10', '#962818'], 'veil', 4],
    obi: [['#050405', '#0b080a', '#120d10', '#1a1317'], 'veil', 4],
    paper: [['#3a3428', '#5e5644', '#857a62', '#a89c80', '#c4b89a', '#d8ceb2'], 'veil', 4],
    rope: [['#1e1408', '#3a2a12', '#5a4220', '#7a5c30', '#987440'], 'body', 1],
    sheath: [['#030304', '#07070a', '#0e0e13', '#16161d', '#22222c', '#34343f'], 'iron', 0],
    blade: [['#030305', '#07070b', '#0d0d13', '#15151d', '#20202b', '#30303e', '#46465a'], 'iron', 0],
    grip: [['#060406', '#0d090c', '#150f13', '#1e161b'], 'body', 1],
    cord: [['#3a0806', '#6a120c', '#9a2214', '#c83a22'], 'veil', 0],
    straw: [['#140e08', '#261a10', '#3a2a18', '#4e3a22', '#62492c'], 'body', 1],
    tabi: [['#2a2826', '#46423e', '#635e58', '#7e786e'], 'veil', 4],
  },
  light: { eye: '#ece4d2', glow: '#f4ead6', hot: '#ffffff', red: '#e0442a' },

  paint(M, J, K, f) {
    const q = f.m, R = K.R, m = K.m, form = q.form || 1, hot = q.hot || 0, rel = form >= 2;
    const b = M.fr(J, 'b'), mid = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), chest = M.L(J.chest), head = M.L(J.head), neck = M.L(J.neck), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, neg = v => M.sub(none, v);
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const grid = (L, cols) => { const rows = L.length / cols, G = []; for (let r = 0; r < rows; r++) G.push(Array.from({ length: cols }, (_, k) => M.L(L[k * rows + r]))); return G; };
    const C = (fw, s, u) => c.at(chest, fw, s, u), Mi = (fw, s, u) => mid.at(O, fw, s, u);
    const edges = [], seals = [], inks = [], trims = [], laces = [], collars = [], folds = [];

    // ---- legs: wide hakama, pleated, flaring at the ankle; iron shin guards (form 1); pale tabi and straw sandals
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L), lo = M.mix(kn, an, 0.82);
      // loose and heavy: wider than the leg all the way down, the cloth sagging past the knee and pooling over the foot
      const lo2 = M.add(M.mix(kn, an, 0.97), up, -0.6), sag = M.add(M.mix(kn, an, 0.4), up, -0.4);
      M.mass(hp, kn, 6.6, 6.8, 'hakama', 0.3);
      M.mass(kn, sag, 6.8, 7.6, 'hakama', 0.3);
      M.mass(sag, lo2, 7.4, 7.9, 'hakama', 0.3);
      for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.62, o = way(b.F, Math.cos(a), b.S, sd * Math.sin(a)); folds.push([M.add(M.mix(hp, kn, 0.4), o, 6.4), M.add(M.mix(kn, an, 0.3), o, 7.2), M.add(lo2, o, 8.2)]); }
      if (!rel) { const sh = way(b.F, 1, b.S, sd * 0.2); M.mass(M.add(M.mix(kn, an, 0.25), sh, 3.4), M.add(M.mix(kn, an, 0.7), sh, 3.8), 2.2, 2.4, 'iron', 1); }
      M.mass(M.mix(kn, an, 0.86), an, 2.2, 2, 'tabi', 0.5);
      const tF = way(b.F, 1, b.S, sd * 0.12), fl = { x: an.x, y: an.y, u: an.u - 3.2 }, heel = M.add(fl, tF, -2);
      M.mass(M.add(heel, up, 1.4), M.add(M.add(fl, tF, 4.6), up, 1.1), 2.1, 1.6, 'tabi', 0.5);
      M.mass(M.add(heel, up, 0.2), M.add(fl, tF, 5.4), 2.4, 2.1, 'straw', 0.4);
      // the thong of the sandal over the foot
      M.mass(M.add(M.add(fl, tF, 3.6), up, 1.8), M.add(M.add(heel, up, 2.2), b.S, sd * 1.6), 0.6, 0.6, 'cord', 0.4);
    }

    // ---- the waist: a thick sash; form 1, plates over the hips hanging from it
    M.mass(Mi(0, 0, 0), Mi(0, 0, 7), 6.4, 6, 'hakama', 0.3);
    // the cloth between the legs, hanging low like a split skirt
    { const k0 = M.mix(...[J.l0[0], J.l0[1]].map(M.L), 0.62), k1 = M.mix(...[J.l1[0], J.l1[1]].map(M.L), 0.62); M.mass(Mi(0, 0, -2), M.mix(k0, k1, 0.5), 7, 6.4, 'hakama', 0.3); M.mass(k0, k1, 6, 6, 'hakama', 0.3); }
    for (let k = 0; k < 2; k++) { const ring = twRing(M, Mi(0.4, 0, 5.4 + k * 2.2), mid.F, mid.S, 6.8, 7, 16); for (let j = 0; j < 16; j++) M.mass(ring[j], ring[j + 1], 1.6, 1.6, rel ? 'obi' : 'kimono', 0.4); }
    // the ink gourd at his left hip, hung from the sash on a short cord (a part: gone once broken)
    if (!rel && !q.nogourd) { M.mass(Mi(1.4, -7.2, 5.6), Mi(1.6, -8.4, 3.4), 0.45, 0.45, 'rope', 0.3); M.ball(Mi(1.6, -8.6, 2.8), 1.25, 'straw', 0.5); M.ball(Mi(1.8, -9, 0), 2.1, 'straw', 0.5); M.ball(Mi(1.6, -8.6, 4.1), 0.6, 'cord', 0.4); }
    if (rel) { const knot = Mi(4, 4.6, 6.4); M.ball(knot, 2, 'lining', 0.5); M.mass(knot, M.add(M.add(knot, up, -11), mid.F, 1.2), 1.3, 0.9, 'lining', 0.4); }
    if (!rel) {
      // four plates of the armour's skirt round the front and sides, each three rows of lacquered lames, laced
      for (const a of [-1.25, -0.42, 0.42, 1.25]) {
        const o = way(mid.F, Math.cos(a), mid.S, Math.sin(a)), t = way(mid.S, Math.cos(a), mid.F, -Math.sin(a));
        for (let r = 0; r < 3; r++) {
          const top = M.add(Mi(0, 0, 4.4 - r * 4.4), o, 7.4 + r * 0.9), lo = M.add(M.add(top, up, -4.6), o, 1);
          M.poly([M.add(top, t, -4.2), M.add(top, t, 4.2), M.add(lo, t, 4.4), M.add(lo, t, -4.4)], 'iron', { b: 0.06 - r * 0.02 });
          laces.push([M.add(M.add(lo, t, -3.6), o, 0.5), M.add(M.add(lo, t, 3.6), o, 0.5)]);
        }
      }
    }

    // ---- the body: thick through the middle and deep in the chest
    M.mass(Mi(0.2, 0, 7), C(0.4, 0, -6), 6, 7.6, 'kimono', 0.4);
    M.mass(C(0.6, 0, -6), C(0, 0, 1.4), 7.6, 8.4, 'kimono', 0.4);
    for (const sd of [-1, 1]) M.mass(C(0.8, sd * 3.6, -1), C(0, sd * 7.6, 0.4), 4.8, 5.2, 'kimono', 0.4);
    if (!rel) {
      // the cuirass: lacquered plate over the chest and belly, lames across the belly
      M.mass(C(1.2, 0, -2.4), C(1, 0, -8.4), 8.2, 7.6, 'iron', 1);
      M.mass(C(1, 0, -8.4), Mi(1.2, 0, 8.6), 7.6, 7, 'iron', 1);
      for (let k = 0; k < 4; k++) trims.push([C(9, -7, -9 - k * 2.6), C(9.6, 0, -9.4 - k * 2.6), C(9, 7, -9 - k * 2.6)]);
      
      // the war-coat: over his back and shoulders, sleeveless, open down the front over the armour
      M.mass(C(-3, 0, 1.6), C(-2.8, 0, -9), 8.2, 7.4, 'coat', 0.35);
      M.mass(C(-2.8, 0, -9), Mi(-2, 0, 7.4), 7.2, 6.4, 'coat', 0.35);
      for (const sd of [-1, 1]) M.mass(C(-1.4, sd * 6, 1.6), C(-0.8, sd * 11.2, 1.2), 5, 5, 'coat', 0.35);
      // the white under-collar crossing at his throat
      for (const sd of [-1, 1]) collars.push([C(3.4, sd * 3.6, 3.8), C(6.8, sd * 1.4, -1.4), C(8.4, -sd * 0.4, -5)]);
    } else {
      // the coat, closed over the chest, a high standing collar round his neck and jaw
      M.mass(C(-1.4, 0, 1.4), C(-1, 0, -9), 8.8, 8, 'coat2', 0.35);
      M.mass(C(-1, 0, -9), Mi(-0.6, 0, 7.4), 7.8, 7, 'coat2', 0.35);
      for (const sd of [-1, 1]) {
        M.mass(C(-0.6, sd * 6, 1.6), C(-0.2, sd * 11.6, 1.4), 5.4, 5.6, 'coat2', 0.35);
        // the front edges, overlapping left over right, a dark kimono showing in the V
        const lap = [C(5, sd * 4.6, 2.6), C(7.4, sd * 2.6, -3), C(8.4, -sd * 0.4, -9)];
        for (let j = 0; j < 2; j++) M.mass(lap[j], lap[j + 1], 1.5, 1.3, 'coat2', 0.4);
      }
      for (let j = 0; j < 13; j++) { const a = lerp(0.9, TAU - 0.9, j / 12), p = C(Math.cos(a) * 4.2 - 0.2, Math.sin(a) * 5.6, 5); M.mass(M.add(p, c.U, -2.4), M.add(p, c.U, 3.6 + Math.max(0, -Math.cos(a)) * 1.4), 1.4, 1.2, 'coat2', 0.4); }
    }
    // the skirt: form 1 the war-coat to the calf, torn at the hem; form 2 to the floor, split into tails, lined vermilion
    const G = chFine(grid(J.coat, RN_COAT_N), 14, 22);
    const cut = rel ? (u, v) => v > 0.97 + Math.sin(u * 41) * 0.02 || (v > 0.5 && Math.abs(((u * 5.5) % 1) - 0.5) < 0.03 + (v - 0.5) * 0.1) 
      : (u, v) => v > 0.62 + Math.sin(u * 37) * 0.03 + (hash2(Math.floor(u * 21), 63) > 0.72 ? -0.06 : 0);
    chSheet(G, { front: (u, v) => (cut(u, v) ? 0 : m[rel ? 'coat2' : 'coat']), back: (u, v) => (cut(u, v) ? 0 : rel && v > 0.72 ? m.lining : m[rel ? 'coat2' : 'coat']), least: 0.26, gloss: 0.08, knee: 0.5, con: 1.3,
      shade: (u, v) => Math.sin(u * 27 + v * 2) * 0.06 * v + Math.sin(u * 7 - v) * 0.05 - 0.02 });

    // ---- arms
    const fists = [];
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, sh)), wrist = M.add(ha, fore, -2.4);
      const bare = rel && k === 'R', long = rel && k === 'L';
      if (bare) {
        // bare, thick, the shoulder and arm muscled; the ink marks run from the wrist up over the shoulder
        M.ball(M.add(sh, c.U, 0.4), 4.4, 'skin', 0.55);
        M.mass(sh, el, 4, 3.2, 'skin', 0.55);
        M.mass(el, wrist, 3, 2.4, 'skin', 0.55);
        const side = M.norm(M.cross(arm, c.F));
        for (let j = 0; j < 4; j++) inks.push([M.add(M.mix(el, wrist, 0.92 - j * 0.12), side, 2.6), M.add(M.mix(el, wrist, 0.62 - j * 0.12), side, -1.6), M.add(M.mix(sh, el, 0.9 - j * 0.2), side, 2.4)].map(p => M.add(p, c.F, 1.2)));
        inks.push([M.add(M.mix(sh, el, 0.3), c.F, 3.4), M.add(sh, c.U, 4.4), C(3, sd * 7, 3.6)]);
      } else {
        // a wide kimono sleeve to the elbow (form 1, both arms), or the long coat sleeve (form 2, his left)
        M.ball(M.add(sh, c.U, 0.6), 4.6, rel ? 'coat2' : 'kimono', 0.4);
        M.mass(sh, M.add(el, arm, 1.4), 4.6, 5.2, rel ? 'coat2' : 'kimono', 0.4);
        // the sleeve's bag of cloth, hanging under the arm and swinging with it
        const SL = J['sl' + k];
        if (SL) { const mat = window.DBG ? m.paper : m[long ? 'coat2' : 'kimono'], n = RN_SLV_LEN.length, Gs = chFine(grid(SL, n), 10, 12);
          chSheet(Gs, { front: (u, v) => (v > 0.96 + Math.sin(u * 23) * 0.03 ? 0 : mat), back: () => (long ? m.lining : mat), least: 0.3, gloss: 0.06, knee: 0.5, con: 1.25, shade: (u, v) => Math.sin(u * 19 + v * 3) * 0.05 * v - 0.03 }); }
        // the sleeve runs on, loose, past the elbow to a wide open cuff
        M.mass(el, M.add(wrist, fore, -0.4), 5, 7.2, long ? 'coat2' : 'kimono', 0.4);
        // the open cuff: a dark mouth round the wrist
        M.ball(M.add(wrist, fore, -0.2), 4.2, 'kimono', 0.1);
        if (long) {
          for (let j = 0; j < 3; j++) { const a = j / 6 * TAU + 0.4, o = way(c.F, Math.cos(a), M.cross(fore, c.F), Math.sin(a)); M.horn(M.add(M.add(wrist, fore, 1), o, 4.6), way(up, -1, o, 0.3, fore, 0.3), neg(up), 8 + hash2(j, 7) * 7, 1.2, 'coat2', 3, 0.5); }
        } else {
        }
      }
      M.mass(wrist, M.add(ha, fore, 1.2), 2.2, 2, 'skin', 0.6);
      fists.push([k, sd, ha, fore]);
    }

    // ---- form 1: the great shoulder plate on his left, five lames stacked, curved round the arm, laced vermilion
    if (!rel) {
      const [sh, el] = J.aL.map(M.L), down = M.norm(M.add(M.sub(el, sh), c.U, -0.6)), out = way(c.S, -1, down, -0.2);
      for (let r = 0; r < 5; r++) {
        const pts = [];
        for (let k2 = -3; k2 <= 3; k2++) pts.push(M.add(M.add(M.add(sh, c.F, k2 * 2.7), out, 7.4 + r * 1.1 - k2 * k2 * 0.16), down, r * 3.4 - 3.2));
        for (let k2 = 0; k2 < 6; k2++) {
          const a = pts[k2], z = pts[k2 + 1];
          M.poly([a, z, M.add(M.add(z, down, 3.9), out, 0.9), M.add(M.add(a, down, 3.9), out, 0.9)], 'iron', { b: 0.14 - r * 0.02 + (k2 === 2 || k2 === 3 ? 0.06 : 0) });
        }
        laces.push(pts.slice(1, 6).map(p => M.add(M.add(p, down, 3.7), out, 1.1)));
      }
    }

    // ---- hands and the sword
    for (const [k, sd, ha, fore] of fists) {
      const holds = k === 'R' && q.sword !== 'none', side = M.norm(M.cross(fore, Math.abs(fore.u) > 0.95 ? c.F : up));
      for (let n = -1.5; n <= 1.5; n++) {
        const a = M.add(M.add(ha, side, n * 1.2), fore, 1.6);
        if (holds || (k === 'L' && q.grip)) { M.mass(a, M.add(a, fore, 1.4), 0.95, 0.85, 'skin', 0.6); continue; }
        M.mass(a, M.add(M.add(a, fore, 3.6 - Math.abs(n) * 0.4), side, n * 0.3), 0.95, 0.8, 'skin', 0.6);
      }
      if (holds) {
        const d = M.norm(M.D(J.w));
        if (rel) RN_blade(M, ha, d, c.S, RN_BLADE, edges, q.coat);
        else RN_sealed(M, ha, d, c.S, RN_SEALED, seals, f.tick * 0.11, q.tear);
      }
    }
    // the cord from the pommel (form 2), and the seal at its end
    if (rel && q.sword !== 'none' && J.cord) {
      const L = J.cord.map(M.L);
      for (let i = 0; i < L.length - 1; i++) M.mass(L[i], L[i + 1], 0.9, 0.8, 'cord', 0.5);
      const e2 = L[L.length - 1], tw = Math.sin(f.tick * 0.09) * 0.8;
      M.poly([e2, M.add(e2, c.S, 1.6 + tw), M.add(M.add(e2, c.S, 1.6 + tw), up, -6), M.add(e2, up, -6)], 'paper', { b: 0.12 });
      seals.push([M.add(M.add(e2, c.S, 0.6), up, -1.4), M.add(M.add(e2, c.S, 1), up, -4.6)]);
    }

    // ---- neck and head: a thick neck, a square jaw. The face itself is drawn by hand (RN_face)
    const HZ = 1.2, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ + 0.4), hm = (a, z, ra, rb, mt, gl) => M.mass(a, z, ra * HZ, rb * HZ, mt, gl);
    M.mass(C(0, 0, 3), neck, 3.4, 3, 'skin', 0.5);
    M.mass(neck, H(0, 0, -3.6), 3, 2.8, 'skin', 0.5);
    hm(H(0.5, 0, 0.6), H(1.5, 0, -3.4), 4.9, 3.2, 'skin', 0.5);
    hm(H(-1.2, 0, 1.6), H(-2.2, 0, 0), 5.6, 5.2, 'hair', 0.4);
    hm(H(0.4, 0, 3.4), H(-1.6, 0, 3.6), 4.2, 4.6, 'hair', 0.4);
    const on = (s, u, o = 0) => { const r = 6.4 + o, z = r * r - s * s - (u - 1.4) * (u - 1.4); return H(-0.6 + Math.sqrt(Math.max(0.5, z)), s, u); };
    const lock = (pts, r0, r1, mat = 'hair', gl = 0.45) => { for (let i = 0; i < pts.length - 1; i++) { const n = pts.length - 1; M.mass(pts[i], pts[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), mat, gl); } };
    if (!rel) {
      // tied: the hair pulled back hard to a topknot, a few loose strands falling round the face
      for (const [s0, len] of [[-3.4, 1], [-1.2, 1.05], [1, 1.05], [3, 1]]) lock([on(s0 * 0.6, 5.6, 0), H(-3 * len, s0 * 0.8, 6.6), H(-3.4, s0 * 0.25, 7.6)], 1.5, 1);
      M.ball(H(-3.4, 0, 7.6), 2.2 * HZ, 'hair', 0.5);
      for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; M.mass(M.add(H(-3.4, 0, 6.6), way(h.F, Math.cos(a), h.S, Math.sin(a)), 1.7), M.add(H(-3.4, 0, 6), way(h.F, Math.cos(a), h.S, Math.sin(a)), 1.8), 0.6, 0.6, 'cord', 0.4); }
      for (const [s, u, r] of [[4.4, 0.4, 1.1], [-3.6, -0.6, 1], [5.2, -1.6, 0.9]]) lock([on(s * 0.7, 4.6, 0.1), H(1.6, s, u + 2), H(1.2, s * 1.05, u - 2.6), H(0.4, s * 0.95, u - 6)], r, 0.4);
      J.tail.forEach((P, n) => {
        const L = P.map(M.L), w = RN_TAIL[n][4];
        chLock([H(-3.4, 0, 7.6), ...L], t => w * (1 - t * 0.6) + 0.3, { z: 0.4, n: 12, gloss: 0, front: () => m.hair, shade: (u, v) => -0.12 + (Math.abs((u * 2.4 + n * 0.37) % 1 - 0.5) < 0.16 ? 0.16 : 0) - v * 0.1 });
      });
    } else {
      // loose: a ragged fringe, long locks either side of his face, the crown lifting off his head, the rest streaming back
      for (const [s, u, r] of [[4.8, 1.6, 1.4], [3, 2.6, 1.3], [1.2, 1.8, 1.2], [-0.8, 2.8, 1.2], [-2.8, 1.8, 1.3], [-4.6, 0.8, 1.4]]) lock([on(1.4, 6), on(lerp(1.4, s, 0.5), 6.4, 0.3), on(s, u, 0.2)], r, 0.5);
      for (const sd of [-1, 1]) lock([on(sd * 3, 5.2, 0.1), H(1.4, sd * 5.8, 2.4), H(1.2, sd * 6.2, -2.2), H(0.4, sd * 5.4, -7.2)], 1.7, 0.6);
      for (const [s0, lift, len] of [[-3.6, 1.4, 1], [-1.2, 2.2, 1.18], [1, 2.6, 1.2], [3.2, 1.6, 1.04]]) lock([on(s0 * 0.6, 5.8, 0), H(-3.4 * len, s0, 6.4), H(-7.2 * len, s0 * 1.2, 3.4 + lift * 0.4)], 1.6, 0.45);
      J.hair.forEach((P, n) => {
        const L = P.map(M.L), w = RN_LOCKS[n][4], root = M.mix(L[0], H(-2.4, 0, 1), 0.3);
        chLock([root, ...L], t => w * (0.9 + 0.3 * Math.sin(Math.min(1, t * 3) * 1.57)) * Math.pow(Math.max(0, 1 - t), 0.7) + 0.2, {
          z: n > 6 ? 1.2 : n > 4 ? 0.6 : 0, n: 16, gloss: 0, front: () => m.hair,
          shade: (u, v) => -0.12 + (Math.abs((u * 2.4 + n * 0.37 + Math.sin(v * 3 + n) * 0.2) % 1 - 0.5) < 0.16 && v > 0.08 ? 0.16 : 0) - v * 0.12,
        });
      });
    }

    // both forms: a wide, shallow straw hat (a ronin's kasa), tied under the jaw; the brim shades his eyes
    if (q.hat !== false) {
      const top = H(0.2, 0, 9.6), N = 18, rim = j => { const a = j / N * TAU; return H(0.6 + Math.cos(a) * 12.4, Math.sin(a) * 12.4, 4.6 - 0.8 + Math.abs(Math.sin(a * 0.5 + 0.3)) * 0.2); };
      for (let j = 0; j < N; j++) {
        const a = rim(j), z = rim(j + 1), lit = Math.cos(j / N * TAU + 2.4) * 0.08;
        M.poly([top, a, z], 'straw', { b: 0.12 + lit + (j % 2) * 0.03 });
        // the brim's edge turned a little down
        M.poly([a, z, M.add(z, h.U, -1.2), M.add(a, h.U, -1.2)], 'straw', { b: -0.02 + lit });
      }
      for (const sd of [-1, 1]) M.mass(H(0.4, sd * 5.4, 4), H(2.6, sd * 3.2, -4.6), 0.5, 0.5, 'cord', 0.4);
    }
    M.flush();

    // ==== on top: a band of sheen on the hair, then his face, then the lines
    { const { SW } = PR, hairs = v => v === m.hair, SHEEN = [R.hair[4], R.hair[5], R.hair[6]];
      const put = (X, Y, col) => { const x = X - PR.ox, y = Y - PR.oy; if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) return; const i = y * SW + x; if (hairs(SC.m[i])) PR.col[i] = col; };
      for (let k = 0; k < 56; k++) {
        const a = k / 56 * TAU, n = way(h.F, Math.cos(a) * 0.7, h.S, Math.sin(a) * 0.7, h.U, 0.7), l = -n.x * 0.5 + n.u * 0.6 + n.y * 0.1, tooth = [0, 1, 2, 1][(k >> 1) % 4];
        if (M.face(n) < 0.3 || l < 0.22) continue;
        const sp = M.Q(M.add(H(-0.9, 0, 1.6), n, 7.2)), X = Math.floor(sp.x), Y = Math.floor(sp.y);
        put(X, Y, SHEEN[l > 0.48 ? 2 : 1]); if (tooth) put(X, Y + 1, SHEEN[tooth > 1 ? 1 : 0]);
      }
    }
    RN_face(M, K, H, h, q);
    const line = (L, col, eps = 1.4) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], col, eps, true); };
    for (const L of folds) line(L, R.hakama[1], 1.4);
    for (const L of trims) line(L, rel ? R.coat2[5] : R.iron[0], 1.6);
    for (const L of collars) line(L, R.paper[3], 1.6);
    for (const L of laces) line(L, R.lace[2], 1.4);
    for (const L of seals) line(L, R.cord[2], 1.4);
    const v = clamp(Math.max(hot, 0.35 + 0.15 * Math.sin(f.tick * 0.12)), 0, 1);
    // the stance's ink on the blade, laid on top (only where the blade shows)
    if (q.coat && q.coat.out) { for (const [a, b2, col] of q.coat.out) M.line(a, b2, RN_PK[col] || (RN_PK[col] = PK(col)), 1.2, true); q.coat.out = null; }
    for (const L of edges) { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], v > 0.6 ? PK(K.C.hot) : R.paper[5], 1.3, false); for (let i = 2; i < L.length; i += 3) M.glow(L[i], 3, 0.03 + v * 0.05, K.C.glow); }
    const raw = (L, col) => { for (let i = 0; i < L.length - 1; i++) M.line(L[i], L[i + 1], col, 1.2, false); };
    for (const L of inks) { if (rel) { raw(L, v > 0.5 ? R.paper[5] : R.paper[4]); M.glow(L[1], 3, 0.03 + v * 0.06, K.C.glow); } }
  },
};
for (const n in RONIN.pal) RONIN.pal[n][0] = RONIN.pal[n][0].map(v => rnDim(v, n === 'skin' ? 0.74 : n === 'paper' || n === 'cord' || n === 'lining' ? 0.86 : 0.8));

// ---------------------------------------------------------------- his face
// Drawn by hand from six angles, facing the viewer and turning to his right past side-on; mirrored the other way.
//   s skin  d shadow  n under the nose  b heavy brow  e the black of his eyes  g a dull grey iris  l its light
//   m his mouth  u stubble  c the scar across his nose  H the hair framing his face
const RN_FACES = [
  ['HHHHHHHHHHHHH', 'HHHHHHHHHHHHH', 'HHHsHHHsHHsHH', 'HHsssHsssssHH', 'HHbbbsssbbbHH', 'HHssecsbessHH', 'HHsegescgesHH', 'HHssdsssdcsHH', 'HHdsssnsssdHH', 'HHuusmmmsuuHH', 'HHHuusssuuHHH', 'HHHHuuuuuHHHH', '.....ddd.....'],
  ['HHHHHHHHHHHHH', 'HHHHHHHHHHHHH', 'HHHHsHHHsHsHH', 'HHHsssHssssHH', 'HHHbbbsssbbbH', 'HHHssecsbessH', 'HHHsegescgesH', 'HHHssdsssdcsH', 'HHHdsssnsssdH', 'HHHuussmmmsuH', 'HHHHuusssuuHH', 'HHHHHuuuuuHHH', '......ddd....'],
  ['HHHHHHHHHHHH.', 'HHHHHHHHHHHH.', 'HHHHHHsHHsHH.', 'HHHHHsssssss.', 'HHHHHbbssbbb.', 'HHHHHebssbess', 'HHHHHgesegess', 'HHHHHsssdscs.', 'HHHHdsssssssn', 'HHHHussssmmm.', 'HHHHHuusssu..', 'HHHHHHuuuuu..', '.......ddd...'],
  ['HHHHHHHHHHH..', 'HHHHHHHHHHHH.', 'HHHHHHHHsHsH.', 'HHHHHHHsssss.', 'HHHHHHHsbbbs.', 'HHHHHHHsbess.', 'HHHHHHHsegess', 'HHHHHHHssdcs.', 'HHHHHHdsssssn', 'HHHHHHussmmm.', 'HHHHHHHuuss..', 'HHHHHHHuuuu..', '........dd...'],
  ['HHHHHHHHHH...', 'HHHHHHHHHHH..', 'HHHHHHHHHsH..', 'HHHHHHHHHsss.', 'HHHHHHHHHsbb.', 'HHHHHHHHHsbs.', 'HHHHHHHHHsges', 'HHHHHHHHHssss', 'HHHHHHHHdsssn', 'HHHHHHHHussm.', 'HHHHHHHHHus..', 'HHHHHHHHHu...', '.............'],
  ['.............', '.............', '.............', '.........ss..', '.........ss..', '.........ss..', '.........se..', '.........ss..', '.........sss.', '.........su..', '........du...', '.............', '.............'],
];
const RN_EYE = 6;
const RN_FACE = Object.fromEntries(Object.entries({ s: '#d6ac8c', d: '#946a54', n: '#b08468', b: '#121016', e: '#08070a', E: '#08070a', g: '#5a5e6a', l: '#d8dce4', m: '#4a2a24', u: '#8a6854', c: '#ecc8b0', H: '#0e0f18', k: '#24181a' }).map(([k, v]) => [k, PK(rnDim(v, k === 'l' || k === 'c' ? 0.86 : 0.74))]));
// released: his eyes go pale, the iris paper-white
const RN_FACE2 = { ...RN_FACE, g: PK(rnDim('#f4ead6', 0.92)), e: PK(rnDim('#020203', 0.7)) };
function RN_face(M, K, H, h, q) {
  const { SW } = PR, yaw = Math.atan2(h.F.x, h.F.y), n = Math.round(Math.abs(yaw) / (Math.PI / 8)), flip = yaw < 0 ? -1 : 1;
  if (!RN_FACES[n]) return;
  const map = RN_FACES[n], m = K.m, eyes = t => 'egEl'.includes(t), P = (q.form || 1) >= 2 ? RN_FACE2 : RN_FACE;
  const mid = M.Q(H(0.6, 0, -0.6)), X = Math.floor(mid.x + h.F.x * 2.6), Y = Math.round(M.Q(H(4.4, 0, -0.4)).y - 0.5);
  map.forEach((row, r) => {
    for (let c = 0; c < 13; c++) {
      let t = row[c];
      if (t === '.') continue;
      const x = X + (c - 6) * flip - PR.ox, y = Y + r - RN_EYE - PR.oy, i = y * SW + x, dx = x + PR.ox + 0.5 - mid.x, dy = (r - RN_EYE) * 0.7;
      if (x < 1 || y < 1 || x >= PR.w - 1 || y >= PR.h - 1) continue;
      const z = mid.z + 0.95 * Math.sqrt(Math.max(0, 40 - dx * dx - dy * dy)) + (n === 3 || n === 4 ? 4 : -0.4), was = SC.m[i];
      if (was && was !== m.skin && SC.z[i] > z && !(eyes(t) && was === m.hair && SC.z[i] < z + 7)) continue;
      if (t === 'H' && was === m.hair) continue;
      if (t === 's' && r < RN_EYE - 1 && SC.m[i - SW] === m.hair && SC.z[i - SW] > z) t = 'd';
      // no face: the hat's shadow hides it all, black down past the nose, then only the dim line of the jaw
      if (q.hat !== false && t !== 'H') t = r <= RN_EYE + 3 ? 'e' : r <= RN_EYE + 4 ? 'k' : 'd';
      PR.col[i] = P[t]; PR.id[i] = PR.cur; SC.m[i] = t === 'H' ? m.hair : m.skin; SC.z[i] = z;
    }
  });
}
