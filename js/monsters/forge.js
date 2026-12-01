'use strict';
// The Sunken Forge: Slag Imps and the Bellows Golem.

// A tongue of fire: cols run from its root to its tip.
function fireTongue(M, p, v, len, wide, cols, i) {
  let a = p, d = M.norm(v);
  const n = Math.max(2, Math.round(len));
  for (let q = 0; q < n; q++) {
    const k = q / n, c = cols[Math.min(cols.length - 1, Math.floor(k * cols.length))], w = wide * (1 - k);
    for (let x = -Math.round(w); x <= Math.round(w); x++) M.dot({ ...a, x: a.x + x }, Math.abs(x) > w * 0.6 ? cols[Math.min(cols.length - 1, Math.floor(k * cols.length) + 1)] : c, 2);
    a = M.add(a, d);
    d = M.norm({ x: d.x + Math.sin(MO.tick * 0.9 + i * 2 + q * 0.9) * 0.3, y: d.y, u: d.u + 0.25 });
  }
}

// ---------------------------------------------------------------- Slag Imp

// Something small that hatched in the slag heap: a crust of cooled metal over a molten inside, far
// too many teeth, and a head that is always on fire.
KITS.imp = {
  name: 'Slag Imp', gate: 'Sunken Forge',
  box: [56, 68, 34], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.imp.spec, x, y, a),
  spec: {
    hip: 12.5, spine: 10, neckF: 2.4, neckU: 0.6, headF: 2.6, headU: 6, shW: 6.6, shU: -0.4, hipW: 3, stance: 5.6,
    thigh: 7.6, shin: 8.4, upper: 8.8, fore: 10.4, lieH: 5, bob: 1.7, sway: 0.16, rate: 18, tail: 3.1, tailF: 3, level: 0.95,
    gait: { stride: 19, ext: 0.07, duty: 0.46, lift: 5 },
    pose: { ...BRUTE_POSE, crouch: 2.5, lean: 0.42, head: 0.06, hR: { f: 7, s: 11, u: -10 }, hL: { f: 7, s: -11, u: -10 } },
  },
  pal: {
    crust: [['#0c0708', '#22140f', '#402418', '#663a26', '#92603c', '#c8965c', '#ffd898'], 'body', 2],
    face: [['#100808', '#2c1812', '#523020', '#805038', '#ae7c50', '#dcb078', '#ffe4ac'], 'body'],
    gut: [['#7c1c08', '#b8300a', '#ec5c14', '#ff9430', '#ffc860', '#fff4b8'], 'veil'],
    horn: [['#1a1214', '#463438', '#82686a', '#c4aa9a', '#fff0d4'], 'bone'],
    fire: [['#9c1c06', '#ff5a14', '#ffb83c', '#fff6b0'], 'fire', 9],
    maw: [['#2a0604', '#7c1406', '#e4480e', '#ffb030'], 'fire', 9],
  },
  light: { eye: '#fff8c0', glow: '#ff6a1a', hot: '#ffa030' },
  lightS: { glow: '#5a34d8', hot: '#9a78ff' },
  cols: [PK('#fff6b0'), PK('#ffc040'), PK('#ff7a1c'), PK('#d03a0c'), PK('#6c1408')],
  colsS: [PK('#f4ecff'), PK('#b8a0ff'), PK('#7a54f0'), PK('#3a1ea0'), PK('#140a3c')],

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), zero = { x: 0, y: 0, u: 0 };
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), jaw = J.jaw, drag = M.D(J.drag), heat = J.ca, cols = K.shadow ? KITS.imp.colsS : KITS.imp.cols;
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.4, 1.1);
      M.mass(hp, kn, 3.7, 2.5, 'crust'); M.mass(kn, an, 2.3, 1.6, 'crust'); M.mass(an, toe, 1.9, 1.5, 'crust');
      M.horn(M.add(kn, b.F, 1.8), M.norm(M.add(b.F, b.U, 0.6)), b.U, 3, 1.2, 'horn', 2);
      for (const s of [-1, 0, 1]) M.mass(toe, M.add(M.add(toe, flatDir(b.F), 2.6), b.S, s * 1.7), 0.9, 0.5, 'horn');
    }
    // the tail ends in a lump of slag that never cooled
    const tl = J.tail.map(M.L);
    for (let i = 0; i < tl.length - 1; i++) M.mass(tl[i], tl[i + 1], 2.3 - i * 0.3, 2 - i * 0.28, 'crust');
    M.ball(tl[5], 2.5, 'crust'); M.ball(M.add(tl[5], { x: 0, y: 1, u: 0.8 }), 2, 'fire', 0);
    // a pot belly, molten, and a hunched back of cooled crust
    M.ball(m.at(O, 0, 0, 1), 4.4, 'crust');
    M.mass(m.at(O, 1.6, 0, 2.6), m.at(belly, 2.8, 0, -0.4), 4.4 + heat, 5.2 + heat * 2, 'gut', 1.4);
    M.mass(m.at(O, -1.6, 0, 2), c.at(chest, -1.8, 0, 0), 4.8, 5.6, 'crust'); M.mass(c.at(chest, 0.8, -3, -0.4), c.at(chest, 0.8, 3, -0.4), 3.8, 3.8, 'crust');
    for (const s of [-1, 1]) M.mass(m.at(O, 0.5, s * 4, 2), m.at(belly, 1, s * 4.6, 1), 2.2, 2.4, 'crust');
    for (let i = 0; i < 4; i++) M.horn(M.mix(m.at(O, -5, 0, 2), c.at(chest, -5.6, 0, 3), i / 3), M.norm(M.add(M.add(zero, c.F, -1), c.U, 0.7)), c.U, 3.6 + i, 1.8, i % 2 ? 'horn' : 'crust', 2);
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), d = M.norm(M.sub(ha, el)), s2 = M.norm(M.cross(d, b.U));
      M.ball(sh, 3.1, 'crust'); M.mass(sh, el, 2.4, 1.8, 'crust'); M.mass(el, ha, 2.1, 2.8, 'crust'); M.ball(M.add(ha, d, 1), 2.9, 'crust');
      M.horn(M.add(el, b.F, -1), M.norm(M.add(M.add(zero, b.F, -1), c.S, sd * 0.4)), b.U, 3, 1.1, 'horn', 2);
      for (let q = -1; q <= 1; q++) M.horn(M.add(M.add(ha, d, 2.4), s2, q * 1.8), M.norm(M.add(d, s2, q * 0.35)), M.add(zero, b.F, 0.5), 4, 1, 'horn', 2);
      if (f.m.slag && sd > 0) { M.ball(M.add(ha, d, 6.4), 3.8, 'fire', 0); }
    }
    // the head is half of it: a broad skull, slanting brows, and a jaw as wide as the skull
    M.mass(h.at(head, -1.6, -1.4, 2), h.at(head, -1.6, 1.4, 2), 6.6, 6.6, 'crust'); M.mass(h.at(head, 1.6, -1.6, 2), h.at(head, 1.6, 1.6, 2), 5.8, 5.8, 'face');
    const jz = -5.4 - jaw * 3.2, jx = 3.2 - jaw * 0.8;
    M.mass(h.at(head, 2.2, -4, -2.6), h.at(head, 2.2, 4, -2.6), 3.2, 3.2, 'maw', 0);
    M.mass(h.at(head, jx, -3.8, jz), h.at(head, jx, 3.8, jz), 2.2, 2.2, 'face');
    M.mass(h.at(head, 6.6, 0, 1.8), h.at(head, 7.4, 0, 0.6), 1.2, 1.7, 'face', 1.4);
    for (const s of [-1, 1]) {
      M.mass(h.at(head, 6, s * 1, 3.8), h.at(head, 4, s * 6, 6.4), 1.4, 1.3, 'crust', 1.3);
      M.ball(h.at(head, 3.4, s * 5, -0.2), 2.4, 'face');
      M.mass(h.at(head, -0.6, s * 5.8, -1), h.at(head, jx - 1, s * 5, jz + 0.6), 1.9, 1.9, 'crust');
      // horns curl out and forward; ears stick out behind them
      M.horn(h.at(head, 0.4, s * 4.4, 6.4), M.norm(M.add(M.add(zero, h.U, 0.7), h.S, s)), M.add(M.add(M.add(zero, h.U, 1.2), h.F, 0.6), h.S, -s * 0.5), 12.5, 2.5, 'horn', 6);
      const e0 = h.at(head, 0.4, s * 6, 3.4), e1 = h.at(head, -1.4, s * 6, -1), et = h.at(head, -4 + M.wave(s, 0.5) * 0.5, s * 14, 3.6 + jaw);
      M.poly([e0, e1, et], 'face', { b: [0.16, -0.12, 0.1] }); M.rod(e0, et, 'crust', 0.5);
    }
    M.flush();

    const cr = R.fire, hotter = heat > 0.4 ? 1 : 0;
    // cracks where the inside shows through
    const crack = (pts, w = 2.6) => { for (let i = 0; i < pts.length - 1; i++) M.line(pts[i], pts[i + 1], cr[Math.min(3, (i % 2) + hotter * 2)], w, true); };
    crack([c.at(chest, -7.4, -3, 2), c.at(chest, -7, -1, -2), m.at(belly, -6, 1.4, -1), m.at(O, -5, -0.6, 2)], 3.8);
    for (const k of ['R', 'L']) { const [sh, el, ha] = J['a' + k].map(M.L); crack([M.add(M.mix(sh, el, 0.6), b.F, 1.8), M.add(el, b.F, 1.6), M.add(M.mix(el, ha, 0.7), b.F, 2.4)], 2.6); M.glow(ha, 3 + heat * 5, 0.08 + heat * 0.3, K.C.glow); }
    // ribs of crust across the molten belly
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) M.line(m.at(belly, 8.4 + heat * 2, s * 0.8, -1.6 - i * 3), m.at(belly, 6 + heat * 2, s * 5, -0.2 - i * 3), R.crust[2], 3.4, true);
    M.glow(m.at(belly, 5, 0, 0), 7 + heat * 6, 0.2 + heat * 0.25 + M.wave(1, 0.6) * 0.04, K.C.glow);
    if (M.face(h.F) > -0.15) {
      // a grin of crooked teeth, top and bottom
      for (let i = -5; i <= 5; i++) {
        const x = 6 - Math.abs(i) * 0.42;
        M.dot(h.at(head, x, i, -1.2), R.horn[4], 3); if (i % 2) M.dot(h.at(head, x, i, -2.2), R.horn[3], 3);
        if (Math.abs(i) < 5) { M.dot(h.at(head, x - jaw, i, jz + 2), R.horn[4], 3); if (!(i % 2)) M.dot(h.at(head, x - jaw, i, jz + 3), R.horn[3], 3); }
      }
      for (const s of [-1, 1]) {
        const p = h.at(head, 7, s * 3.2, 1.6);
        for (let x = -2; x <= 2; x++) for (let y = -1; y <= 2; y++) if (y < 2 || x > 0) M.dot(M.add(M.add(p, h.S, x * s), h.U, y), R.face[0], 4);
        for (const y of [0, 1]) M.eye(M.add(M.add(p, h.S, s * (0.4 + y * 0.4)), h.U, y), h.F, 2, 2.6, 0.28);
        M.dot(M.add(p, h.S, s * 0.2), R.face[0], 5);
      }
      M.dot(h.at(head, 8, 0.8, 0.4), R.crust[0], 2.4); M.dot(h.at(head, 8, -0.8, 0.4), R.crust[0], 2.4);
    }
    // the fire on its head, and what floats off it
    for (let i = 0; i < 9; i++) {
      const q = hash2(i, 6, 4), beat = 0.7 + Math.sin(f.tick * 0.8 + i * 2.3) * 0.3;
      fireTongue(M, h.at(head, -0.8 - q * 3, (i - 4) * 1, 7.8), { x: drag.x * 1.1, y: drag.y, u: 1 }, (5 + q * 6 + heat * 4) * beat * (1 - Math.abs(i - 4) * 0.08), 1.3 + q * 0.8, cols, i);
    }
    for (let k = 0; k < 4; k++) { const t = (f.tick * 0.12 + k * 0.25) % 1; M.ember(h.at(head, -2 + M.rnd(k, 0.12) * 3, (M.rnd(k + 5, 0.12) - 0.5) * 9, 13 + t * 10), t < 0.5 ? K.C.eye : K.C.hot, 0.9 * (1 - t)); }
    M.glow(h.at(head, -0.5, 0, 10), 11, 0.18 + M.wave(2, 0.8) * 0.05, K.C.glow);
    M.glow(tl[5], 5, 0.35, K.C.glow);
  },
};

// ---------------------------------------------------------------- Bellows Golem

// The forge's own lungs, walked off its foundations: a leather bellows for a chest, a furnace for a
// belly, chimneys out of its back and an anvil on the end of each arm.
KITS.golem = {
  name: 'Bellows Golem', gate: 'Sunken Forge',
  box: [94, 112, 50], tilt: 0.5, burn: 1.3,
  rig: (x, y, a) => new Brute(KITS.golem.spec, x, y, a),
  spec: {
    hip: 20, spine: 27, neckF: 9, neckU: 4, headF: 4, headU: 2, shW: 18, shU: 5, hipW: 8.5, stance: 11,
    thigh: 11.5, shin: 11.5, upper: 17, fore: 18, lieH: 16, bob: 1.6, sway: 0.16, rate: 10, level: 0.7, ankle: 3,
    elbow: [-0.2, 1, -0.2],
    gait: { stride: 26, ext: 0.1, duty: 0.7, lift: 5, trig: 5 },
    pose: { ...BRUTE_POSE, crouch: 2, lean: 0.4, hR: { f: 17, s: 24, u: -24 }, hL: { f: 17, s: -24, u: -24 } },
  },
  pal: {
    iron: [['#07090f', '#161c28', '#2a3442', '#475662', '#70828a', '#a8b8b2', '#f0f8e4'], 'iron', 2],
    stone: [['#120f14', '#282430', '#443c48', '#665c64', '#8e8482', '#bcb2a2', '#f0e8cc'], 'body', 2],
    hide: [['#2a120c', '#5a2c1c', '#8c4a2c', '#b87042', '#dc9c62', '#f8d096'], 'veil', 1],
    brass: [['#1e0e0a', '#4a2614', '#804c20', '#b88238', '#e8c068', '#fff0b0'], 'bone', 2],
    fire: [['#8c1604', '#e8440c', '#ff8c22', '#ffd25a', '#fffbd0'], 'fire', 9],
    void: [['#080404', '#140808', '#220c08'], 'body', 9],
  },
  light: { eye: '#fff4b0', glow: '#ff6a1a', hot: '#ffb040' },
  lightS: { glow: '#4a24c8', hot: '#8a5cff' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), swell = J.ca, heat = J.cb, cols = K.shadow ? KITS.imp.colsS : KITS.imp.cols;
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 6, 3.4), sd = i ? -1 : 1;
      M.mass(hp, kn, 7, 6, 'stone'); M.mass(kn, an, 6, 7, 'stone');
      M.mass(M.add(kn, b.F, 2.6), M.add(M.add(kn, b.F, 3.2), b.U, 2), 4.8, 3.8, 'iron');
      M.mass(M.mix(kn, an, 0.7), an, 7, 7.4, 'iron'); M.mass(an, toe, 6, 4.4, 'stone');
      for (const s of [-1, 0, 1]) M.ball(M.add(M.add(toe, flatDir(b.F), 2.8), b.S, s * 3.4), 2.2, 'iron');
    }
    // hips: a ring of plates round the furnace
    M.mass(m.at(O, 0, -6, 1), m.at(O, 0, 6, 1), 8.6, 8.6, 'stone');
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, p = m.at(O, Math.cos(a) * 12, Math.sin(a) * 13.5, 3); M.mass(p, M.add(p, m.U, -6), 3.2, 2.4, 'iron'); }
    // the furnace: an iron drum with a round mouth
    const fu = m.at(O, 4, 0, 9);
    M.mass(m.at(O, -3, -3.5, 8), m.at(O, -3, 3.5, 8), 12.2, 12.2, 'iron'); M.mass(m.at(O, -8, -4, 6), m.at(O, -8, 4, 6), 8.4, 8.4, 'iron');
    M.mass(fu, M.add(fu, m.F, 5), 10.5, 8.8, 'iron');
    const mouth = (r, d, n = 16) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return M.add(M.add(M.add(fu, m.F, d), m.S, Math.cos(a) * r), m.U, Math.sin(a) * r); });
    const rim = mouth(7.8, 12.6);
    for (let i = 0; i < 16; i++) M.mass(rim[i], rim[(i + 1) % 16], 1.7, 1.7, 'brass', 1.3);
    const mid = M.add(fu, m.F, 12.4), glowB = 0.5 + heat * 0.35 + M.wave(1, 0.7) * 0.05, pit = mouth(7, 12.4);
    for (let i = 0; i < 16; i++) M.poly([mid, pit[i], pit[(i + 1) % 16]], 'fire', { self: true, b: [glowB + 0.4, glowB - 0.25, glowB - 0.25], z: 0.4 });
    for (const s of [-1, 0, 1]) M.mass(M.add(M.add(M.add(fu, m.F, 13.6), m.S, s * 3.6), m.U, 7), M.add(M.add(M.add(fu, m.F, 13.6), m.S, s * 3.6), m.U, -7), 0.9, 0.9, 'iron', 1.3);
    M.mass(M.add(M.add(M.add(fu, m.F, 13.4), m.S, -7), m.U, 0), M.add(M.add(M.add(fu, m.F, 13.4), m.S, 7), m.U, 0), 0.8, 0.8, 'iron');
    // the bellows: pleats of leather between the drum and the shoulders. It fills and empties.
    const lo = m.at(O, 1, 0, 17), hi = c.at(chest, 1, 0, 1), folds = 5;
    for (let i = 0; i <= folds; i++) {
      const t = i / folds, p = M.mix(lo, hi, t), r = 10.5 + Math.sin(Math.PI * t) * (1.6 + swell * 6.5);
      M.mass(M.add(M.add(p, c.S, -4), c.F, 4.5 + swell * 2), M.add(M.add(p, c.S, 4), c.F, 4.5 + swell * 2), r - 1.6, r - 1.6, 'hide');
      M.mass(M.add(p, c.S, -3.6 - swell * 1.6), M.add(p, c.S, 3.6 + swell * 1.6), r, r, 'hide');
      if (i < folds) { const q = M.mix(lo, hi, (i + 0.5) / folds), w = r - 1.6; M.mass(M.add(q, c.S, -3.6 - swell * 1.6), M.add(q, c.S, 3.6 + swell * 1.6), w, w, 'hide', 0.4); }
    }
    for (const s of [-1, 1]) M.mass(M.add(M.add(lo, m.S, s * (12 + swell * 5)), m.F, 3), M.add(M.add(hi, c.S, s * (12 + swell * 5)), c.F, 3), 1.3, 1.3, 'brass', 1.3);
    // shoulders: a yoke of riveted iron with stone heaped on it
    M.mass(c.at(chest, -2, -12, 8), c.at(chest, -2, 12, 8), 9, 9, 'iron'); M.mass(c.at(chest, 7, -8, 7), c.at(chest, 7, 8, 7), 4.4, 4.4, 'iron');
    M.mass(c.at(chest, -9, -7, 9), c.at(chest, -9, 7, 9), 8.6, 8.6, 'stone'); M.mass(c.at(chest, -14, -3, 4), c.at(chest, -13, 3, 5), 7, 7, 'stone'); M.mass(c.at(chest, -11, -5, -4), c.at(chest, -11, 5, -4), 6, 6, 'iron');
    // chimneys
    for (const s of [-1, 1]) {
      const p = c.at(chest, -13, s * 7.5, 10), d = M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, c.U, 0.8), c.F, -0.55), c.S, s * 0.4)), e = M.add(p, d, s > 0 ? 15 : 11);
      M.mass(p, e, 3.5, 2.9, 'iron'); M.mass(M.add(p, d, 5), M.add(p, d, 6.4), 4.1, 4.1, 'brass'); M.mass(M.add(e, d, -1.6), e, 4, 4, 'iron');
      M.ball(M.add(e, d, 2.6), 2.4, 'fire', 0);
    }
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), d = M.norm(M.sub(ha, el)), o = M.add({ x: 0, y: 0, u: 0 }, c.S, sd);
      M.mass(sh, el, 5.6, 4.6, 'stone'); M.mass(M.mix(sh, el, 0.5), el, 5.2, 5, 'iron'); M.ball(el, 5.4, 'iron');
      M.mass(el, ha, 5, 7, 'stone'); M.mass(M.mix(el, ha, 0.42), M.mix(el, ha, 0.58), 7, 7.2, 'brass');
      // pauldron: three heavy plates and a broken spike
      for (let q = 2; q >= 0; q--) { const p = M.add(M.add(sh, o, 1.5 + q * 2.2), c.U, 5 - q * 4); M.mass(M.add(p, c.F, -4), M.add(p, c.F, 4), 8.4 - q, 8.4 - q, q === 1 ? 'stone' : 'iron'); }
      M.horn(M.add(M.add(sh, o, 5), c.U, 12), M.norm(M.add(c.U, o, 0.6)), c.U, 8, 3, 'iron', 3);
      // the anvil: face, waist and horn
      let sx = M.norm(M.cross(d, b.U)); if (Math.hypot(sx.x, sx.y, sx.u) < 0.3 || Math.abs(d.u) > 0.97) sx = M.norm(M.sub(b.S, M.add({ x: 0, y: 0, u: 0 }, d, b.S.x * d.x + b.S.y * d.y + b.S.u * d.u)));
      const fx = M.norm(M.cross(sx, d)), pa = M.add(ha, d, 3), pb = M.add(ha, d, 9);
      M.mass(M.add(pa, sx, -3), M.add(pa, sx, 3), 5.4, 5.4, 'iron');
      const ax = (v, q) => ({ x: v.x * q, y: v.y * q, u: v.u * q }), top = M.add(pb, d, 1.5), front = Math.sign(fx.x * b.F.x + fx.y * b.F.y + fx.u * b.F.u) || 1;
      M.box(pb, ax(fx, 6), ax(sx, 5), ax(d, 3), 'iron', -0.06);
      M.box(M.add(top, d, 3), ax(fx, 9.5), ax(sx, 6.6), ax(d, 2.6), 'iron', 0.12);
      for (const s of [-1, 1]) for (const q of [-1, 1]) { const z = M.add(M.add(top, d, 3 + q * 2.6), sx, s * 6.6); M.rod(M.add(z, fx, -9.5), M.add(z, fx, 9.5), 'iron', 0.72, 0.8); }
      M.horn(M.add(M.add(top, d, 2.4), fx, front * 9), ax(fx, front), b.U, 10, 4, 'iron', 4, 1.4);
    }
    // a small head sunk between the shoulders: a visor with one slot, and a ring through its jaw
    M.mass(h.at(head, -1, -1.6, 0), h.at(head, -1, 1.6, 0), 5.2, 5.2, 'iron'); M.mass(h.at(head, 2, 0, 3.4), h.at(head, 3.4, 0, -3), 4, 3.6, 'iron', 1.3);
    M.mass(h.at(head, 3, -3.6, 1.4), h.at(head, 4.6, 0, 1), 0.2, 0.2, 'void', 0);
    M.poly([h.at(head, 6.2, -3.8, 1.7), h.at(head, 7, 0, 1.5), h.at(head, 6.2, 3.8, 1.7), h.at(head, 6.2, 3.8, -0.4), h.at(head, 7, 0, -0.7), h.at(head, 6.2, -3.8, -0.4)], 'fire', { self: true, b: 0.6 + heat * 0.3 });
    M.mass(h.at(head, 4.6, -4, 3.4), h.at(head, 4.6, 4, 3.4), 1.8, 1.8, 'iron', 1.4);
    M.horn(h.at(head, 1, 0, 6.4), M.norm(M.add(h.U, h.F, -0.5)), h.U, 5, 2, 'brass', 3);
    M.flush();

    // rivets, stitching on the pleats, cracks of heat in the stone
    for (let i = -4; i <= 4; i++) M.dot(c.at(chest, 11.4, i * 2.6, 7), R.iron[i % 2 ? 6 : 5], 4);
    for (let i = 0; i < 16; i += 2) M.dot(M.add(rim[i], m.F, 1.4), R.brass[5], 3);
    for (let i = 0; i < folds; i++) { const q = M.mix(lo, hi, (i + 0.5) / folds); for (let s = -3; s <= 3; s++) M.dot(M.add(M.add(q, c.F, 13 + swell * 6), c.S, s * 3), R.hide[0], 5); }
    for (const k of ['R', 'L']) {
      const [sh, el, ha] = J['a' + k].map(M.L), z = M.add(M.mix(el, ha, 0.8), b.F, 6);
      M.line(z, M.add(M.add(z, b.U, -3), b.S, 2), R.fire[2], 3.4, true); M.line(M.add(M.add(z, b.U, -3), b.S, 2), M.add(M.add(z, b.U, -6), b.S, 0.4), R.fire[1], 3.4, true);
      if (heat > 0.2) M.glow(M.add(ha, M.norm(M.sub(ha, el)), 8), 12 * heat, 0.4 * heat, K.C.glow);
    }
    M.line(c.at(chest, -8, 2, 17), c.at(chest, -13, 4, 15), R.fire[1], 5, true); M.line(c.at(chest, -13, 4, 15), c.at(chest, -17, 1, 11), R.fire[2], 5, true);
    const fc = M.face(m.F);
    if (fc > -0.2) { M.glow(M.add(fu, m.F, 13), 17 + heat * 10, (0.42 + heat * 0.3 + M.wave(3, 0.7) * 0.05) * Math.min(1, fc + 0.4), K.C.glow); M.glow(M.add(fu, m.F, 13), 6, 0.4, K.C.hot); }
    if (M.face(h.F) > -0.1) for (const s of [-1, 1]) M.glow(h.at(head, 7, s * 2, 0.6), 4, 0.45, K.C.glow);
    // fire and sparks out of the chimneys and the grate
    for (const s of [-1, 1]) {
      const p = c.at(chest, -13, s * 7.5, 10), d = M.norm(M.add(M.add(M.add({ x: 0, y: 0, u: 0 }, c.U, 0.8), c.F, -0.55), c.S, s * 0.4)), e = M.add(p, d, s > 0 ? 16 : 12);
      for (let i = 0; i < 3; i++) fireTongue(M, M.add(e, c.S, (i - 1) * 1.6), { x: M.D(J.drag).x, y: 0, u: 1 }, (4 + heat * 8) * (0.7 + Math.sin(f.tick * 0.8 + i * 2 + s) * 0.3), 1.4, cols, i + s * 3);
      M.glow(M.add(e, d, 3), 8 + heat * 6, 0.32, K.C.glow);
      for (let k = 0; k < 3; k++) { const t = (f.tick * 0.09 + k * 0.33 + s * 0.2) % 1; M.ember({ ...M.add(e, d, 3 + t * 15), x: e.x + Math.sin(t * 5 + k) * 3 * t }, t < 0.4 ? K.C.eye : K.C.hot, 0.9 * (1 - t)); }
    }
    if (fc > 0) for (let k = 0; k < 4; k++) { const t = (f.tick * 0.12 + k * 0.25) % 1; M.ember(M.add(M.add(M.add(fu, m.F, 14 + t * 4), m.S, (M.rnd(k, 0.12) - 0.5) * 10), m.U, -4 + t * 12), K.C.hot, 0.9 * (1 - t)); }
  },
};

// ---------------------------------------------------------------- how they move and fight

const EMBERS = ['#fff6b0', '#ff7a1c', '#7c1c08'];

// Fire pouring along the floor, t seconds after it started and until `stop`: balls of it fly out,
// swell and darken. All their edges are drawn, then all their insides, so they burn as one.
// o: ang, span, near, far (how far out it starts and ends), life (how long each ball takes)
function paintFire(ctx, x, y, t, stop, al, o) {
  const L = PixLayer.begin(ctx), N = 46, tt = Math.floor(t * 20) / 20, list = [];
  const C = (al ? ['#0b0626', '#2a1478', '#5a34d8', '#a88cff', '#f4ecff'] : ['#3c0c08', '#a8240a', '#ff6a14', '#ffb83c', '#fff6c8']).map(PK);
  for (let i = 0; i < N; i++) {
    const cyc = tt / o.life + i / N, p = cyc % 1, n = Math.floor(cyc), born = tt - p * o.life;
    if (born < 0 || born > stop) continue;
    const r = lerp(2.6, 9.5, Math.pow(p, 0.7)) * (p > 0.8 ? (1 - p) / 0.2 : 1) * (0.8 + hash2(i, n, 3) * 0.4), d = lerp(o.near, o.far - 18, p), a = o.ang + (hash2(i, n, 1) - 0.5) * o.span * 0.8;
    list.push([scrX(x + Math.cos(a) * d, 0) * ART_S, scrY(0, y + Math.sin(a) * d, lerp(40, 7, Math.min(1, p * 1.5)) + Math.sin(i * 2 + tt * 30) * 3) * ART_S, r, p]);
  }
  for (const [k, c, till] of [[1.22, 0, 1], [1, 1, 1], [0.8, 2, 0.94], [0.55, 3, 0.74], [0.3, 4, 0.46]]) for (const [X, Y, r, p] of list) if (p < till && r * k > 0.6) L.oval(Math.round(X) + 0.5, Math.round(Y - (c > 1 ? r * 0.12 : 0)) + 0.5, r * k, r * k * 0.82, C[c]);
  L.end();
}

// Never still. It hops round you out of reach, coughs up a handful of slag and throws it where you
// are standing; the floor burns there for a while.
Object.assign(KITS.imp, {
  body: 'brute',
  def: { hp: 75, r: 18, s: 1.15, speed: 205, dmg: 9, xp: 16, soul: 0.05 },
  roam: { near: 170, far: 310, circle: 0.7, back: 1, face: true }, turn: 10, turnAim: 13, acc: 13, spawnT: 0.8, flairT: 1.4,
  gore: EMBERS,
  voice: { tell: 'cackle', attack: 'hiss', yelp: 'cackle', die: 'screech' },
  step(m, ft) { if (Math.random() < 0.5) FX.bit(ft.x, ft.y, { z: 2, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(40, 120), life: 0.4, cols: m.gore }); },
  onFlair: m => m.cry('tell'),
  init(m) { m.burst = false; },
  tick(m, dt) {
    if (m.state === 'spawn' && m.t < 0.3 && Math.random() < dt * 90) FX.bit(m.x + rand(-14, 14), m.y + rand(-8, 8), { z: 2, vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(160, 420), life: 0.6, cols: m.gore });
    if (m.state === 'spawn' && !m.burst) { m.burst = true; FX.crack(m.x, m.y, 40); FX.ring(m.x, m.y, 8, 70, m.team === 'ally' ? '#8a6cff' : '#ff7a2a', 0.4, 5); Sfx.play('slag'); }
  },

  moves: {
    lob: {
      range: [120, 440], wind: 0.85, lock: 0.75, dur: 0.34, rec: 0.6, weight: 3,
      shape: m => Shape.circle(m.aimAt.x, m.aimAt.y, 62),
      start(m) { m.m.slag = false; },
      aim(m, k) { if (k > 0.36 && !m.m.slag) { m.m.slag = true; Sfx.play('gurgle', 0.8); const p = m.rig.J.head; FX.bitBurst(p.x, p.y, p.u, 8, { speed: 120, up: 120, cols: m.gore }); } },
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true; m.m.slag = false;
        G.projectiles.push(new Slag(m, m.aimAt.x, m.aimAt.y, 0.6));
      },
      end(m) { m.m.slag = false; },
    },
    claw: {
      range: [0, 110], wind: 0.45, lock: 0.6, dur: 0.28, rec: 0.42, weight: 3,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.4, 112),
      run(m, k, dt) {
        m.go(340 * (1 - k), dt); m.z = Math.sin(Math.PI * k) * 12;
        if (k < 0.25 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.sx, m.sy, m.lungeAng, 1.4, 112), 0.9, { kb: 200 });
        const p = m.ahead(34), [c, , dark] = m.team === 'ally' ? m.hue : ['#ffb040', '', '#5c1408'];
        for (let i = -1; i <= 1; i++) FX.cut(p.x - Math.sin(m.lungeAng) * i * 12, p.y + Math.cos(m.lungeAng) * i * 12, 26 + i * 7, -0.7, 70, 3, { c, dark, life: 0.2 });
      },
      end(m) { m.z = 0; },
    },
    // Turns its back on you, sticks out its tail and looks round, grinning; then it spins, and three
    // coals come off the end of the tail and roll out in a fan. There is room to stand between them.
    cinders: {
      range: [95, 340], wind: 0.75, lock: 0.7, dur: 0.42, rec: 0.6, weight: 3, cry: 'flick', len: 340, fan: [0, -0.5, 0.5],
      line(m, a) { return Shape.lane(m.x, m.y, m.lungeAng + a, this.len, 36); },
      shape(m) { return this.line(m, 0); },
      mark(m, k) { return k < 0.36 ? [this.line(m, 0), 1] : null; },
      run(m, k) {
        if (k < 0.36 || m.did) return;
        m.did = true;
        const al = m.team === 'ally', C = al ? ['#1a0a4a', '#5a34d8', '#a88cff', '#f4ecff'] : ['#3c0c06', '#d03a0c', '#ff9430', '#fff6b0'];
        Sfx.play('slag');
        for (const a of this.fan) G.projectiles.push(new Runner(m, 0.8, {
          ang: m.lungeAng + a, len: this.len, w: 36, deep: 34, d: 20, speed: 430, light: al ? [100, 76, 220] : [255, 110, 40], blow: { kb: 160, stagger: 1 },
          fly(q, dt) { if (Math.random() < dt * 40) FX.bit(q.x, q.y, { z: 6, vx: rand(-50, 50), vy: rand(-50, 50), vz: rand(30, 140), life: 0.35, cols: al ? q.cols : EMBERS }); },
          paint(q, c) { const hop = Math.abs(Math.sin(q.d * 0.045)) * 12 * (1 - q.d / q.len * 0.6); paintBlob(c, q.x, q.y, 8 + hop, [[4.6, C[0]], [3.8, C[1]], [2.7, C[2]], [1.4, C[3]]]); },
          stop(q) { FX.bitBurst(q.x, q.y, 6, 8, { speed: 150, up: 180, cols: al ? q.cols : EMBERS }); FX.ring(q.x, q.y, 4, 30, m.hue[0], 0.25, 4); },
        }));
        const t = m.rig.J.tail[5];
        FX.bitBurst(t.x, t.y, t.u, 10, { ang: m.lungeAng, spread: 0.8, speed: 240, up: 160, cols: al ? m.gore : EMBERS });
      },
      end(m) { m.rig.c.yaw += TAU; },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 75) * 0.05 : 0, wag = Math.sin(x.now * 16);
        if (st === 'windup') return x.k < 0.2 ? { crouch: 5, lean: 0.6, yaw: -0.9, head: 0.1, jaw: 0.4, b: 1, k: 1.5 }
          : { crouch: 5.5, fwd: 2, yaw: -2.6 + sh, lean: 1.05, side: wag * 0.14, head: 0.2, turn: -1.25, jaw: 0.6 + Math.sin(x.now * 30) * 0.3, b: 3.2, a: 0.5, hR: hnd(9, 8, -9), hL: hnd(9, -8, -9), k: 1.6 };
        if (st === 'strike') return { yaw: -TAU - (x.k > 0.6 ? 0 : 0.25), crouch: x.k < 0.35 ? 1 : 5, lift: x.k < 0.35 ? 4 : 0, lean: x.k < 0.35 ? 0.2 : 0.75, head: 0.2, jaw: 1, b: 2, a: 0.4, hR: hnd(4, 15, 2), hL: hnd(4, -15, 2), k: 2.6 };
        return keyPose(t / m.move.rec, [[0, { crouch: 5, lean: 0.7, head: 0.2, jaw: 0.8, hR: hnd(6, 14, -4), hL: hnd(6, -14, -4), k: 2 }], [0.35, { crouch: 2 + Math.abs(wag) * 3, lean: 0.1, head: 0.35, jaw: 0.5 + wag * 0.5, hR: hnd(9, 4, -1), hL: hnd(9, -4, -1), k: 2 }]]);
      },
    },
    // Tucks itself into a ball, spins on the spot until it glows, and bowls itself at you. The floor
    // burns where it has been, and it ends up on its backside, too dizzy to stand.
    bowl: {
      range: [120, 400], wind: 0.85, lock: 0.7, dur: 0.55, rec: 1.3, weight: 2, cry: 'tumble',
      start(m) { m.len = 260; m.m.burnt = 0; },
      aim(m, k, dt) {
        if (!m.glint) { const p = { ...m.ahead(clamp(m.aimD + 90, 220, 430)), r: m.r }; keepInRoom(p); m.len = Math.max(140, dist(m, p)); }
        if (k > 0.35 && Math.random() < dt * 60) FX.bit(m.x, m.y, { z: 4, vx: -Math.cos(m.lungeAng) * rand(60, 240) + rand(-50, 50), vy: -Math.sin(m.lungeAng) * rand(60, 240) + rand(-50, 50), vz: rand(20, 160), life: 0.4, cols: m.team === 'ally' ? m.gore : EMBERS });
        if (k > 0.35 && Math.random() < dt * 14) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 170, size: 5 });
      },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, m.len, 58),
      mark(m, k) { return [Shape.lane(m.sx, m.sy, m.lungeAng, m.len, 58), 1]; },
      go(m) { m.m.burnt = 0; },
      run(m, k, dt) {
        const al = m.team === 'ally';
        m.go((m.len - 30) / this.dur, dt);
        m.z = Math.abs(Math.sin(k * Math.PI * 3)) * 16 * (1 - k);
        m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, m.len * Math.min(1, k * 1.08), 58), 1.1, { ang: m.lungeAng, kb: 300, stagger: 2, on: () => Sfx.play('thud', 1.2) });
        // what it leaves behind it
        while ((m.m.burnt + 1) * 46 < m.len * k - 30) {
          const d = 10 + m.m.burnt++ * 46, x = m.sx + Math.cos(m.lungeAng) * d, y = m.sy + Math.sin(m.lungeAng) * d;
          if (al) FX.flame(x, y, { h: 24, w: 8, life: 0.8 }); else G.hazards.push({ x, y, r: 27, life: 2.4, tick: 0.35 });
        }
        if (Math.random() < dt * 50) FX.bit(m.x, m.y, { z: rand(4, 24), vx: rand(-90, 90), vy: rand(-90, 90), vz: rand(30, 200), cols: al ? m.gore : EMBERS });
      },
      end(m) {
        m.z = 0; m.rig.c.tip = angDiff(0, m.rig.c.tip); m.rig.squash(0.6);
        Sfx.play('thud', 1.1); Sfx.play('cackle', 1);
        FX.dust(m.x, m.y, 8, m.lungeAng, { speed: 190, size: 6 }); FX.bitBurst(m.x, m.y, 8, 12, { speed: 220, up: 220, cols: m.team === 'ally' ? m.gore : EMBERS });
        m.kx = Math.cos(m.lungeAng) * 160; m.ky = Math.sin(m.lungeAng) * 160;
      },
      pose(m, st, t, x) {
        // curled up, it turns about its own middle, which is ahead of its hips
        const ball = q => ({ tip: q, fwd: 3 * Math.sin(q) - 8 * Math.cos(q), lift: 5.5 - 8 * Math.sin(q) - 3 * Math.cos(q), crouch: 5, lean: 1.3, head: -1.7, jaw: 0.1, b: -1.5, legs: [[8, 4, -4], [8, -4, -4]], hR: hnd(5, 5, -7), hL: hnd(5, -5, -7) });
        if (st === 'windup') {
          if (x.k < 0.34) return { crouch: 9, lean: 1.15, head: -0.4, jaw: 0.6, a: 0.4, b: -1, hR: hnd(7, 6, -8), hL: hnd(7, -6, -8), k: 1.5 };
          return { ...ball(-TAU * 3 * easeIn((x.k - 0.34) / 0.66)), a: 0.5 + x.k * 0.5, k: x.k < 0.5 ? 1.8 : 3.4 };
        }
        if (st === 'strike') return { ...ball(-TAU * (3 + 4 * x.k)), a: 1, k: 3.8 };
        const w = Math.sin(t * 9) * (1 - t / 1.6);
        return keyPose(t / m.move.rec, [   // sitting, legs out, head going round
          [0, { crouch: 8.5, fwd: -2, lean: -0.5, head: 0.3, jaw: 0.8, a: 0.5, legs: [[10, 7, -2], [10, -7, -2]], hR: hnd(-5, 13, -10), hL: hnd(-5, -13, -10), k: 2 }],
          [0.2, { crouch: 8.5, fwd: -2, lean: -0.15 + Math.cos(t * 9) * 0.12, side: w * 0.35, head: 0.2, turn: w * 0.7, jaw: 0.5, legs: [[11, 7, -2], [11, -7, -2]], hR: hnd(-3, 12, -10), hL: hnd(-3, -12, -10), k: 1.6 }],
          [0.72, { crouch: 6, lean: 0.8, side: w * 0.2, head: -0.2, jaw: 0.3, hR: hnd(9, 8, -11), hL: hnd(9, -8, -11), k: 1.4 }],
          [0.88, { crouch: 3, turn: Math.sin(t * 40) * 0.35, jaw: 0.4, k: 1.6 }]]);
      },
    },
  },
  // the other two coals' lines, while it winds up
  ground(m, ctx) {
    if (m.dead || m.team !== 'foe' || m.mv !== 'cinders' || !m.move) return;
    const k = m.state === 'windup' ? clamp(m.t / m.windDur(), 0, 1) : m.state === 'strike' && !m.did ? 1 : -1;
    if (k >= 0) for (const a of [-0.5, 0.5]) Shape.draw(ctx, m.move.line(m, a), k);
  },
  stop(m) { m.m.slag = false; m.rig.c.tip = angDiff(0, m.rig.c.tip || 0); m.rig.c.yaw = angDiff(0, m.rig.c.yaw || 0); if (!m.dead && m.state !== 'air') m.z = 0; },

  pose(m, st, t, x) {
    const n = x.now, fe = m.rig.feet, { leg, over } = fe.beat(), sh = x.lock ? Math.sin(n * 75) * 0.05 : 0, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return keyPose(t, [   // out of the floor like something popping
      [0, { crouch: 11, lean: 0.9, head: -0.6, a: 1.6, hR: hnd(4, 5, -2), hL: hnd(4, -5, -2), k: 5 }],
      [0.2, { lift: 12, crouch: 2, lean: -0.1, head: 0.5, jaw: 1, a: 1, hR: hnd(2, 13, 11), hL: hnd(2, -13, 11), legs: [[-3, 6, -10], [3, -6, -10]], k: 3 }],
      [0.48, { crouch: 7, lean: 0.8, a: 0.4, hR: hnd(8, 10, -11), hL: hnd(8, -10, -11), k: 3 }],
      [0.62, { k: 1.4 }]]);
    if (st === 'windup') return m.mv === 'lob'
      ? keyPose(x.k, [   // a hand down its throat, then back over its shoulder
        [0, { crouch: 3, lean: 0.1, head: 0.5, jaw: 1, a: 0.6, hR: hnd(10, 2, 7), hL: hnd(6, -9, -6), k: 1.5 }],
        [0.2, { crouch: 6, lean: 0.7, head: 0.1, jaw: 1, a: 1 + sh, side: Math.sin(n * 40) * 0.06, hR: hnd(11, 1, 5), hL: hnd(8, -6, -4), k: 1.6 }],
        [0.42, { crouch: 4, fwd: -3, lean: -0.05, twist: 0.75 + sh, head: 0.1, turn: -0.4, jaw: 0.6, a: 1, hR: hnd(-9, 12, 11), hL: hnd(13, -6, 3), gnd: [[-7, 6], [7, -5]], k: 1.5 }]])
      : { crouch: 7, fwd: -3, lean: 0.75, head: 0.3, jaw: 0.6, side: sh, hR: hnd(-6, 14, 4), hL: hnd(-6, -14, 4), gnd: [[6, 6], [-5, -6]], k: 1.6 };
    if (st === 'strike') return m.mv === 'lob'
      ? { crouch: 3, fwd: 4, lean: 0.85, twist: -0.7, head: 0.1, turn: 0.2, jaw: 1, a: 0.3, hR: hnd(16, 0, 2), hL: hnd(-5, -12, -4), gnd: [[8, 5], [-8, -5]], k: 4 }
      : keyPose(x.k, [
        [0, { crouch: 1, fwd: 3, lean: 0.6, twist: 0.1, head: 0.4, jaw: 1, hR: hnd(14, 13, 7), hL: hnd(14, -13, 7), legs: [[5, 5, -11], [-7, -5, -10]], k: 3.6 }],
        [0.3, { crouch: 4, fwd: 5, lean: 1, head: 0.2, jaw: 0.8, hR: hnd(15, -5, -4), hL: hnd(15, 5, -4), legs: [[6, 5, -12], [-8, -5, -9]], k: 4 }]]);
    if (st === 'recover') return m.mv === 'lob'
      ? keyPose(t / m.move.rec, [[0, { crouch: 6, fwd: 3, lean: 0.95, twist: -0.5, jaw: 0.7, hR: hnd(11, -2, -9), hL: hnd(-4, -12, -5), k: 1.6 }], [0.4, { crouch: 3 + Math.abs(Math.sin(n * 16)) * 2.4, lean: 0.2, head: 0.2, jaw: 0.4 + Math.abs(Math.sin(n * 16)) * 0.6, hR: hnd(9, 3, 1), hL: hnd(9, -3, 1), k: 1.8 }]])
      : keyPose(t / m.move.rec, [[0, { crouch: 7, fwd: 3, lean: 0.9, hR: hnd(8, -6, -8), hL: hnd(8, 6, -8), k: 2.2 }], [0.4, { crouch: 3, k: 1.4 }]]);
    if (st === 'flair') {   // it thinks this is very funny
      const j = Math.sin(n * 15);
      return { lift: Math.max(0, j) * 4, crouch: 2 + Math.max(0, -j) * 4, lean: 0.05, head: 0.35 + j * 0.12, jaw: 0.5 + j * 0.5, side: Math.sin(n * 7.5) * 0.14, hR: hnd(9, 4 + j * 2, -2), hL: hnd(9, -4 - j * 2, -2), k: 2.2 };
    }
    return fe.on
      ? { crouch: 3 + fe.bob * 1.2, lean: 0.5 + fe.bob * 0.1, twist: leg * 0.2, side: over * 0.08, head: 0.04, jaw: 0.25, hR: hnd(7 - leg * 5, 11, -9 + fe.bob), hL: hnd(7 + leg * 5, -11, -9 + fe.bob), k: 1.8 }
      : { crouch: 3 + Math.sin(n * 7) * 0.9, lean: 0.44, side: Math.sin(n * 3.5) * 0.08, turn: Math.sin(n * 1.3) * 0.25, jaw: 0.2 + Math.max(0, Math.sin(n * 2.1)) * 0.4, hR: hnd(8, 10, -8 + Math.sin(n * 7) * 1.4), hL: hnd(8, -10, -8 - Math.sin(n * 7) * 1.4), k: 1.3 };
  },

  // it swells up, glowing, and goes off
  dead(m, D, x) {
    const q = D.kind === 'crumple' ? D.t : D.landed ? D.t - D.landT + 0.1 : -1;
    if (q < 0.1) return null;
    const e = clamp((q - 0.1) / 0.5, 0, 1), j = Math.sin(x.now * 50) * 0.12 * e;
    return { a: 2.6 * e * e, lie: 0, crouch: 8 - e * 2, lean: 0.2 - e * 0.5, side: j, head: 0.6 * e, turn: j * 2, jaw: e, hR: hnd(4 - 4 * e, 8 + 6 * e, -4 + 8 * e), hL: hnd(4 - 4 * e, -8 - 6 * e, -4 + 8 * e), k: 2.2 };
  },
  deadStep(m, D, was) {
    const at = D.kind === 'crumple' ? 0.66 : (D.landT || 9) + 0.56;
    if (!D.landed || !(was < at && D.t >= at)) return;
    m.gone = true;
    const al = m.team === 'ally', c = al ? '#8a6cff' : '#ff7a2a';
    Sfx.play('slag'); Sfx.play('thud', 1.2); Cam.shake(4, 0.2);
    FX.ring(m.x, m.y, 8, 100, c, 0.4, 8); FX.burst(m.x, m.y, 22, c, { speed: 380, up: 260, z: 20 }); FX.crack(m.x, m.y, 46);
    FX.bitBurst(m.x, m.y, 24, 44, { speed: 380, up: 420, life: 0.9, cols: m.gore });
    FX.bitBurst(m.x, m.y, 20, 16, { speed: 260, up: 360, life: 0.9, cols: ['#c8965c', '#663a26', '#22140f'] });
    for (let i = 0; i < 5; i++) FX.flame(m.x + rand(-20, 20), m.y + rand(-12, 12), { h: 26, w: 9, life: 0.7, ember: !al });
  },
});

// You hear it breathe before it moves. In, and everything in the room slides toward it; out, and
// whatever is close goes flying. A heavy blow while it is breathing in knocks the wind out of it.
Object.assign(KITS.golem, {
  body: 'brute',
  def: { hp: 760, r: 46, s: 2.6, speed: 66, dmg: 22, xp: 110, soul: 1, armor: true, heavy: true },
  roam: { near: 90, far: 150, circle: 0, back: 0 }, turn: 1.9, turnAim: 2.8, acc: 5, spawnT: 1.5, fallT: 1.75, flairT: 1.8, flash: 0.45,
  gore: ['#fff0b0', '#ff7a1c', '#475662'],
  voice: { tell: 'grind', attack: 'grind', yelp: 'clang', die: 'grind', bellows: 'bellowsIn' },
  step(m, ft) { Sfx.play('thud', 2.2); FX.dust(ft.x, ft.y, 5, null, { speed: 120, size: 8 }); if (m.team === 'foe') Cam.shake(2.2, 0.14); },
  onFlair: m => m.cry('tell'),
  init(m) { m.up = false; },
  tick(m, dt) {
    if (m.state === 'spawn' && !m.up) { m.up = true; Sfx.play('grind', 1.4); FX.crack(m.x, m.y, 100); }
    if (m.state === 'spawn' && Math.random() < dt * 30) FX.dust(m.x + rand(-50, 50), m.y + rand(-30, 30), 1, null, { speed: 60, size: 9 });
    if (m.state === 'chase' && m.flairT > 0 && m.flairT < 1.1 && Math.random() < dt * 40) { const J = m.rig.J, s = pick([-1, 1]); FX.smoke(J.chest.x + s * 18, J.chest.y, '#6a6470', { z: J.chest.u + 60, size: 16, up: 160, life: 0.9 }); }
  },

  // its fire lies on the floor, under everyone
  ground(m, ctx) {
    if (!m.dead && m.state === 'strike' && m.mv === 'furnace') paintFire(ctx, m.x, m.y, m.t, 1.42, m.team === 'ally', { ang: m.lungeAng, span: 0.62, near: 48, far: 275, life: 0.36 });
  },

  moves: {
    bellows: {
      range: [0, 420], wind: 0.75, lock: 1, dur: 2, rec: 1.15, weight: 3, cry: 'bellows',
      shape: m => Shape.circle(m.x, m.y, 190),
      share: 0.33, mark: (m, k) => (k < 0.74 ? [Shape.circle(m.x, m.y, 190), 0.33 + 0.67 * k / 0.74] : null),
      run(m, k, dt) {
        if (k < 0.7) {
          for (const t of hostilesOf(m.team)) {
            if (t.dead || t.isBoss || (t.def && (t.def.heavy || t.def.rooted))) continue;
            const d = dist(m, t);
            if (d > 520 || d < m.r + t.r + 20) continue;
            const a = angTo(t, m), v = 175 * Math.min(1, k * 4) * (1 - d / 520 * 0.5);
            t.x += Math.cos(a) * v * dt; t.y += Math.sin(a) * v * dt;
          }
          // the air going in
          if (Math.random() < dt * 70) { const a = rand(TAU), r = rand(170, 460), x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r; FX.spark(x, y, { z: rand(4, 60), vx: -Math.cos(a) * 520, vy: -Math.sin(a) * 520, life: 0.5, size: 4, color: m.team === 'ally' ? '#8a6cff' : '#ffb070', drag: 0.4 }); }
          return;
        }
        if (k < 0.74 || m.did) return;
        m.did = true;
        m.strike(Shape.circle(m.x, m.y, 190), 1.2, { kb: 620, stagger: 5, tier: 3, on: t => m.shove(t, angTo(m, t), 420) });
        const al = m.team === 'ally', c = al ? '#8a6cff' : '#ff8a2a';
        Sfx.play('bellowsOut'); Cam.shake(15, 0.45); m.rig.squash(1.5);
        FX.ring(m.x, m.y, 30, 260, c, 0.5, 14); FX.ring(m.x, m.y, 20, 190, '#fff0c0', 0.35, 6);
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; FX.dust(m.x + Math.cos(a) * 60, m.y + Math.sin(a) * 60, 1, a, { speed: 420, size: 11 }); FX.bit(m.x + Math.cos(a) * 40, m.y + Math.sin(a) * 40, { z: 30, vx: Math.cos(a) * rand(300, 520), vy: Math.sin(a) * rand(300, 520), vz: rand(20, 160), life: 0.6, n: 2, cols: al ? m.gore : EMBERS }); }
        for (let i = 0; i < 10; i++) { const a = rand(TAU), r = rand(50, 160); FX.flame(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, { h: 34, w: 11, life: 0.6, ember: !al }); }
      },
    },
    slam: {
      range: [0, 200], wind: 1.15, lock: 0.74, dur: 0.32, rec: 1.25, weight: 3,
      shape: m => { const p = m.ahead(92); return Shape.circle(p.x, p.y, 106); },
      run(m, k) {
        if (k < 0.45 || m.did) return;
        m.did = true;
        const p = m.ahead(92);
        m.strike(Shape.circle(p.x, p.y, 106), 1.5, { kb: 420, stagger: 5, tier: 3 });
        Sfx.play('clang', 0.5); Sfx.play('thud', 2.8); FX.crack(p.x, p.y, 110); Cam.shake(16, 0.4);
        FX.ring(p.x, p.y, 20, 140, m.team === 'ally' ? '#8a6cff' : '#ffb060', 0.4, 10); FX.dust(p.x, p.y, 18, null, { speed: 330, size: 11 });
        FX.bitBurst(p.x, p.y, 4, 34, { speed: 360, up: 420, life: 0.8, cols: m.team === 'ally' ? m.gore : EMBERS });
      },
    },
    // Arms out as wide as they go, and the two anvils meet in front of it. The blow runs straight on
    // from where they met, a long way down the room.
    clap: {
      range: [0, 320], wind: 1.1, lock: 0.72, dur: 0.46, rec: 1.2, weight: 3, cry: 'reap', len: 380,
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len, 78); },
      mark(m, k) { return k < 0.32 ? [this.shape(m), 1] : null; },
      go(m) { m.n = 0; },
      run(m, k) {
        if (k < 0.32) return;
        const al = m.team === 'ally', q = Math.min(1, (k - 0.32) / 0.36), c = al ? '#8a6cff' : '#ffb060';
        if (!m.did) {
          m.did = true;
          const p = m.ahead(76);
          Sfx.play('anvil'); Cam.shake(11, 0.3);
          FX.ring(p.x, p.y, 12, 70, c, 0.3, 7);
          FX.bitBurst(p.x, p.y, 44, 24, { ang: m.lungeAng, spread: 1, speed: 460, up: 240, life: 0.6, cols: al ? m.gore : ['#ffffff', '#ffe08a', '#e0600c'] });
        }
        if (k < 0.75) m.strike(Shape.lane(m.x, m.y, m.lungeAng, this.len * q, 78), 1.2, { ang: m.lungeAng, kb: 460, stagger: 4, tier: 3 });
        while (m.n < 6 && q >= m.n / 6) {
          const p = m.ahead(100 + m.n++ * 50), sx = -Math.sin(m.lungeAng), sy = Math.cos(m.lungeAng);
          FX.slash({ x: p.x - Math.cos(m.lungeAng) * 60, y: p.y - Math.sin(m.lungeAng) * 60, ang: m.lungeAng, z: 8, r: 70, a0: -0.52, a1: 0.52, tilt: 0, w: 18, sweep: 0.03, life: 0.2, cols: edgeCols(m, ['#2a0c06', '#a8481a', '#ffb060', '#fff6d8']) });
          if (m.n % 2) FX.crack(p.x, p.y, 34, 1);
          for (const s of [-1, 1]) FX.dust(p.x + sx * s * 26, p.y + sy * s * 26, 2, m.lungeAng + s * 1.1, { speed: 240, size: 9 });
        }
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 50) * 0.012 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 5, lean: 0.6, head: -0.1, a: -0.2, b: 0.3, hR: hnd(24, 10, -16), hL: hnd(24, -10, -16), k: 1 }],
          [0.26, { crouch: 1, fwd: -3, lean: 0.06 + sh, head: 0.15, a: 0.8, b: 0.6, hR: hnd(2, 48, 4), hL: hnd(2, -48, 4), gnd: [[-3, 14], [3, -14]], k: 0.9 }],
          [0.7, { crouch: 2, fwd: -6, lean: -0.12 + sh, side: sh, head: 0.25, a: 1.1, b: 0.9, hR: hnd(-9, 46, 10), hL: hnd(-9, -46, 10), gnd: [[-3, 14], [3, -14]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 4, fwd: 1, lean: 0.3, head: 0.1, a: 0.4, b: 1, hR: hnd(28, 26, 2), hL: hnd(28, -26, 2), gnd: [[-5, 14], [6, -14]], k: 4.2 }],
          [0.2, { crouch: 7, fwd: 6, lean: 0.5, head: 0.1, a: -0.4, b: 1.2, hR: hnd(30, 11, 0), hL: hnd(30, -11, 0), gnd: [[-5, 14], [6, -14]], k: 5 }]]);
        return keyPose(t / m.move.rec, [
          [0, { crouch: 7, fwd: 5, lean: 0.55 + Math.sin(t * 46) * 0.03 * Math.max(0, 1 - t * 2.5), head: 0, a: -0.3, b: 0.8, hR: hnd(30, 11, -1), hL: hnd(30, -11, -1), gnd: [[-5, 14], [6, -14]], k: 1.4 }],
          [0.38, { crouch: 6, fwd: 1, lean: 0.75, side: 0.1, head: -0.2, a: -0.1, b: 0.3, hR: hnd(20, 20, -22), hL: hnd(24, -16, -18), k: 0.9 }],
          [0.7, { crouch: 4, lean: 0.5, side: -0.08, k: 0.8 }]]);
      },
    },
    // Squats, braces its arms on the floor, and pours its fire out of the grate. It keeps turning
    // after you as it burns, slower than you can walk.
    furnace: {
      range: [0, 250], wind: 1.05, lock: 0.62, dur: 1.8, rec: 1.2, weight: 2, cry: 'furnace',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 0.62, 275),
      mark(m, k) { return k < 0.9 ? [this.shape(m), 1] : null; },
      start(m) { Sfx.play('bellowsIn'); },
      aim(m, k, dt) { const p = m.ahead(60); if (Math.random() < dt * 40 * k) FX.bit(p.x + rand(-14, 14), p.y + rand(-14, 14), { z: rand(20, 50), vx: -Math.cos(m.lungeAng) * 90, vy: -Math.sin(m.lungeAng) * 90, vz: rand(0, 60), grav: 0, life: 0.35, cols: m.team === 'ally' ? m.gore : EMBERS }); },
      go(m) { m.n = 0; },
      run(m, k, dt, tg) {
        const al = m.team === 'ally';
        if (tg && k < 0.86) m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 0.55 * dt);
        if (k < 0.05 || k > 0.9) return;
        // it burns once every half second
        if (k * this.dur > 0.09 + m.n * 0.5) { m.n++; m.hits.clear(); }
        m.strike(Shape.cone(m.x, m.y, m.lungeAng, 0.62, 275 * Math.min(1, (k * this.dur - 0.06) / 0.28)), 0.45, { ang: m.lungeAng, kb: 170, stagger: 1.5 });
        if (Math.random() < dt * 60) {
          const a = m.lungeAng + rand(-0.26, 0.26), v = rand(330, 560), p = m.ahead(110, a);
          FX.bit(p.x, p.y, { z: rand(6, 26), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(0, 90), grav: 60, drag: 1, life: rand(0.25, 0.45), n: 2, cols: al ? ['#f4ecff', '#8a5cff', '#2a1478'] : ['#fff6b0', '#ff9430', '#b8300a'] });
        }
        if (Math.random() < dt * 8) Cam.shake(1.6, 0.12);
      },
      pose(m, st, t, x) {
        const n = x.now, r = Math.sin(n * 46) * 0.012;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 3, lean: 0.25, head: 0.1, a: 0.5, b: 0.4, hR: hnd(14, 30, -20), hL: hnd(14, -30, -20), k: 0.9 }],
          [0.35, { crouch: 9, fwd: -2, lean: 0.34, head: -0.2, a: 1.2, b: 0.8 + x.k * 0.6, side: r, hR: hnd(11, 34, -19), hL: hnd(11, -34, -19), gnd: [[0, 17], [0, -17]], k: 0.9 }]]);
        if (st === 'strike') return x.k < 0.9 ? { crouch: 8 + Math.sin(n * 40) * 0.3, fwd: -6, lean: 0.1 + r, side: r, head: 0.25, a: 1.1 - x.k * 1.7, b: 1.5, hR: hnd(6, 35, -20), hL: hnd(6, -35, -20), gnd: [[2, 17], [2, -17]], k: x.k < 0.1 ? 3.4 : 1.6 }
          : { crouch: 8, lean: 0.4, a: -0.6, b: 0.6, hR: hnd(12, 32, -20), hL: hnd(12, -32, -20), gnd: [[2, 17], [2, -17]], k: 1.2 };
        return keyPose(t / m.move.rec, [
          [0, { crouch: 9, fwd: 2, lean: 0.8, head: -0.3, a: -0.6, b: -0.2, hR: hnd(20, 22, -20), hL: hnd(20, -22, -20), gnd: [[2, 16], [2, -16]], k: 0.8 }],
          [0.4, { crouch: 7, lean: 0.75 + Math.sin(t * 8) * 0.05, head: -0.2, a: -0.2 + Math.sin(t * 8) * 0.3, b: 0, k: 0.9 }],
          [0.8, { crouch: 3, k: 0.8 }]]);
      },
    },
  },

  pose(m, st, t, x) {
    const n = x.now, fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(n * 1.3), sh = x.lock ? Math.sin(n * 50) * 0.012 : 0, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return keyPose(t, [   // a heap of scrap that unfolds, then takes its first breath
      [0, { crouch: 9, lean: 1.15, head: -0.5, b: 0, a: -0.3, hR: hnd(14, 14, -20), hL: hnd(14, -14, -20), k: 6 }],
      [0.3, { crouch: 7, lean: 1, side: 0.14, head: -0.4, b: 0.2, hR: hnd(20, 22, -22), hL: hnd(12, -16, -24), k: 0.8 }],
      [0.75, { crouch: 3, lean: 0.4, side: -0.1, b: 0.6, a: 0.2, k: 0.8 }],
      [1.1, { crouch: 0, lean: 0, head: 0.3, b: 1, a: 1, hR: hnd(8, 30, -20), hL: hnd(8, -30, -20), k: 1.2 }]]);
    if (st === 'windup') return m.mv === 'bellows'
      ? { crouch: 5, lean: 0.62, head: -0.1, a: -0.4, b: 0.3, hR: hnd(18, 17, -22), hL: hnd(18, -17, -22), gnd: [[-3, 14], [3, -14]], k: 1.1 }
      : keyPose(x.k, [
        [0, { crouch: 6, lean: 0.75, head: 0, b: 0.3, hR: hnd(20, 10, -24), hL: hnd(20, -10, -24), k: 1 }],
        [0.3, { crouch: 0, fwd: -3, lean: -0.1 + sh, head: 0.2, a: 0.4, b: 0.8, hR: hnd(8, 12, 25), hL: hnd(8, -12, 25), k: 1 }],
        [0.72, { crouch: -1, fwd: -5, lean: -0.24 + sh, side: sh, head: 0.3, a: 0.6, b: 1, hR: hnd(0, 12, 29), hL: hnd(0, -12, 29), k: 1.1 }]]);
    if (st === 'strike') return m.mv === 'bellows'
      ? (x.k < 0.72
        ? { crouch: 1 + x.k * 2, fwd: -3, lean: 0.1 - x.k * 0.36, side: Math.sin(n * 44) * 0.012 * x.k * 2, head: 0.25 + x.k * 0.2, a: 0.2 + x.k * 1.35, b: 0.4 + x.k * 1.1, hR: hnd(4, 28 + x.k * 6, -14 + x.k * 10), hL: hnd(4, -28 - x.k * 6, -14 + x.k * 10), gnd: [[-4, 15], [4, -15]], k: 1 }
        : { crouch: 7, fwd: 5, lean: 0.72, head: 0.3, a: -0.5, b: 1.3, hR: hnd(26, 19, -6), hL: hnd(26, -19, -6), gnd: [[-4, 15], [4, -15]], k: 4.4 })
      : keyPose(x.k, [
        [0, { crouch: 2, fwd: 3, lean: 0.4, head: 0, a: 0.2, b: 1, hR: hnd(28, 11, 12), hL: hnd(28, -11, 12), k: 4.4 }],
        [0.28, { crouch: 8, fwd: 7, lean: 0.95, head: 0.1, a: -0.3, b: 1, hR: hnd(33, 10, 5), hL: hnd(33, -10, 5), k: 5 }]]);
    if (st === 'recover') return m.mv === 'bellows'
      ? keyPose(t / m.move.rec, [[0, { crouch: 8, fwd: 2, lean: 0.85, head: -0.2, a: -0.6, b: 0.2, hR: hnd(18, 20, -24), hL: hnd(18, -20, -24), k: 0.9 }], [0.4, { crouch: 6, lean: 0.7 + Math.sin(t * 9) * 0.06, a: -0.1 + Math.sin(t * 9) * 0.35, b: 0.1, head: -0.1, k: 1 }], [0.8, { crouch: 2, k: 0.9 }]])
      : keyPose(t / m.move.rec, [[0, { crouch: 8, fwd: 6, lean: 0.98 - Math.sin(Math.min(1, t * 8) * Math.PI) * 0.06, b: 0.8, a: -0.3, hR: hnd(33, 10, 4), hL: hnd(33, -10, 4), k: 1.4 }], [0.4, { crouch: 7, fwd: 2, lean: 0.8, side: 0.12, twist: 0.12, b: 0.4, hR: hnd(22, 18, -18), hL: hnd(32, -10, -4), k: 0.9 }], [0.68, { crouch: 4, lean: 0.55, side: -0.1, k: 0.8 }]]);
    if (st === 'flair') return keyPose(t, [   // fills up, then lets it all out of the chimneys
      [0, { crouch: 0, lean: 0.12, head: 0.2, a: 1, b: 0.5, hR: hnd(10, 28, -20), hL: hnd(10, -28, -20), k: 0.9 }],
      [0.72, { crouch: 4, lean: 0.62, head: -0.1, a: -0.4, b: 1.4, side: Math.sin(n * 40) * 0.012, hR: hnd(19, 22, -24), hL: hnd(19, -22, -24), k: 2 }]]);
    return fe.on
      ? { crouch: 2 + Math.max(0, fe.bob) * 2.4, lean: 0.42 + fe.bob * 0.05, side: over * 0.1, twist: leg * 0.13, head: -0.04, turn: -leg * 0.1, a: 0.15 + over * 0.2, b: 0.2, hR: hnd(17 - leg * 6, 24, -24 + fe.bob), hL: hnd(17 + leg * 6, -24, -24 + fe.bob), k: 1.2 }
      : { crouch: 2 - br * 0.8, lean: 0.4 - br * 0.05, head: br * 0.06, turn: Math.sin(n * 0.5) * 0.14, a: 0.15 + br * 0.4, b: 0.15 - br * 0.12, hR: hnd(17, 24 + br, -24 + br), hL: hnd(17, -24 - br, -24 + br), k: 0.8 };
  },

  // the fire gutters; it goes down on its knees, holds itself up for a moment, and comes apart
  dead(m, D, x) {
    const t = D.t;
    if (t < 0.22) return null;
    if (t < 1.35) return { crouch: 11, lean: 0.8 + Math.sin(t * 12) * 0.03, side: Math.sin(t * 6) * 0.08, head: -0.4, a: -0.5 + Math.sin(t * 14) * 0.2 * (1.35 - t), b: Math.max(-0.5, Math.sin(t * 30) * 0.6 * (1.35 - t) - 0.2), hR: hnd(24, 16, -15), hL: hnd(24, -16, -15), gnd: [[-8, 13], [-4, -13]], k: 1 };
    return { lie: 1, tip: -1.35, lean: 0.1, side: 0.1, head: -0.2, a: -0.8, b: -0.6, hR: hnd(4, 30, 14), hL: hnd(-2, -28, -10), k: 1.2 };
  },
  deadStep(m, D, was) {
    const chunk = n => FX.bitBurst(m.x + rand(-30, 30), m.y + rand(-16, 16), rand(30, 90), n, { speed: 200, up: 160, life: 0.8, cols: m.team === 'ally' ? m.gore : ['#a8b8b2', '#475662', '#161c28'] });
    for (const at of [0.5, 0.85, 1.2]) if (was < at && D.t >= at) { chunk(12); Sfx.play('clang', rand(0.5, 1)); FX.dust(m.x, m.y, 4, null, { speed: 120, size: 8 }); }
    if (was < 1.75 && D.t >= 1.75) { chunk(40); Sfx.play('thud', 3); Sfx.play('clang', 0.4); Cam.shake(16, 0.5); FX.crack(m.x, m.y, 110); FX.dust(m.x, m.y, 24, null, { speed: 320, size: 12 }); FX.ring(m.x, m.y, 20, 160, m.hue[0], 0.5, 6); }
  },
});
