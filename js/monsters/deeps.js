'use strict';
// From the top of the mountain and the bottom of the well: the Aerie's Stormling, the Cistern's Eel.

// ---------------------------------------------------------------- Stormling

// A young drake raised on thunder: a hooked beak, a crown of swept-back horns with lightning jumping
// between them, and wings veined with light.
KITS.stormling = {
  name: 'Stormling', gate: 'The Aerie',
  box: [84, 84, 62], tilt: 0.56,
  rig: (x, y, a) => new Drake(KITS.stormling.spec, x, y, a),
  spec: {
    hip: 13, len: 15, neck: 3.7, hipW: 3.4, thigh: 6.4, shin: 6.4, arm: 12, fore: 14.5, fin: 23, tail: 4.6, bob: 2.4, rate: 14,
    pose: { ...DRAKE_POSE },
  },
  pal: {
    hide: [['#080c1a', '#12203c', '#20395e', '#365c86', '#5a8cb0', '#98c8d8', '#f0fff8'], 'body', 3],
    belly: [['#2c2e38', '#5a5c5e', '#948e7c', '#ccc09c', '#f8eec8'], 'veil', 3],
    web: [['#0a1430', '#142a58', '#234a86', '#3c78b0', '#68b0d0', '#b4ecec'], 'veil'],
    horn: [['#16141e', '#3a3640', '#746c68', '#b8ac94', '#fff6d4'], 'bone'],
    bolt: [['#3cc0ff', '#a8f0ff', '#ffffff'], 'fire', 9],
    maw: [['#1c0a14', '#4a1424', '#8c2c38'], 'fire'],
  },
  light: { eye: '#f8ffd0', glow: '#58d8ff', hot: '#c8f8ff' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), h = M.fr(J, 'h'), chest = M.L(J.chest), hips = M.L(J.hips), head = M.L(J.head), nk = J.neck.map(M.L), tl = J.tail.map(M.L), jaw = J.jaw, charge = J.ca;
    const zero = { x: 0, y: 0, u: 0 };
    // body: a deep keeled chest, a narrow waist
    M.mass(b.at(chest, 0.6, 0, 0), M.mix(chest, hips, 0.5), 6, 4.6, 'hide'); M.mass(M.mix(chest, hips, 0.45), hips, 4.7, 4, 'hide');
    M.mass(b.at(chest, 2, 0, -2.2), M.mix(b.at(chest, 0, 0, -3), b.at(hips, 0, 0, -1.6), 0.6), 4.3, 3, 'belly', 0.8);
    for (const s of [-1, 1]) M.mass(b.at(chest, -1, s * 3.4, 2), b.at(chest, -3.5, s * 2.4, 2.6), 3.2, 2.4, 'hide');
    const np = [b.at(chest, 2, 0, 1), ...nk, head];
    for (let i = 0; i < np.length - 1; i++) { M.mass(np[i], np[i + 1], 4.5 - i * 0.42, 4.1 - i * 0.42, 'hide'); M.mass(M.add(np[i], h.U, -1.3), M.add(np[i + 1], h.U, -1.2), 2.9 - i * 0.2, 2.7 - i * 0.2, 'belly', 0.7); }
    for (let i = 0; i < tl.length - 1; i++) M.mass(tl[i], tl[i + 1], 3.2 - i * 0.36, 2.9 - i * 0.38, 'hide');
    // a forked blade of skin on the end of the tail
    const te = tl[7], td = M.norm(M.sub(tl[7], tl[5])), ts = M.norm(M.cross(td, { x: 0, y: 0, u: 1 }));
    for (const s of [-1, 1]) M.poly([tl[5], M.add(M.add(te, ts, s * 6), td, 1), M.add(te, td, 2), tl[6]], 'web', { b: [0, 0.35, 0.1, 0] });
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), d = M.norm(M.sub(an, kn));
      M.mass(hp, kn, 3.4, 2.1, 'hide'); M.mass(kn, an, 1.7, 1.2, 'hide');
      for (const s of [-1, 0, 1]) M.horn(an, M.norm(M.add(M.add(M.add(zero, b.F, 0.8), b.S, s * 0.6), d, 0.5)), M.add(zero, b.U, -1), 4, 0.95, 'horn', 3);
      M.horn(an, M.norm(M.add(M.add(zero, b.F, -0.9), d, 0.5)), M.add(zero, b.U, -1), 2.6, 0.8, 'horn', 2);
    }
    // wings: bone, then skin hung between the fingers with a ragged edge
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, wr, ...fin] = J['w' + k].map(M.L), side = b.at(hips, 1, sd * 3.2, 1.4), arm = b.at(chest, -4, sd * 3.4, 2);
      M.mass(sh, el, 2.6, 1.8, 'hide'); M.mass(el, wr, 1.8, 1.4, 'hide'); M.ball(el, 2, 'hide'); M.ball(wr, 1.7, 'hide');
      M.horn(wr, M.norm(M.add(M.sub(wr, el), b.F, 4)), b.F, 4, 1, 'horn', 3);
      for (const t of fin) { const q = M.mix(wr, t, 0.5); M.mass(wr, q, 1, 0.75, 'hide', 1.4); M.mass(q, t, 0.75, 0.45, 'hide', 1.4); }
      const pts = [...fin, side];
      for (let i = 0; i < pts.length - 1; i++) {
        const A = pts[i], B = pts[i + 1], dip = M.mix(M.mix(A, B, 0.5), i === 3 ? el : wr, 0.2 + (i % 2) * 0.05), root = i === 3 ? wr : wr;
        M.poly([root, A, dip], 'web', { b: [0.02, 0.2, 0.28] }); M.poly([root, dip, B], 'web', { b: [0.02, 0.28, 0.12] });
        if (i === 3) M.poly([wr, side, arm, el], 'web', { b: [0, 0.1, 0.04, 0.02] });
      }
      M.poly([sh, el, arm], 'web', {});
    }
    // spines down the neck and back
    for (let i = 0; i < 11; i++) {
      const t = i / 10, p = t < 0.45 ? M.mix(nk[3], b.at(chest, 1, 0, 4), t / 0.45) : M.mix(b.at(chest, -1, 0, 5.6), b.at(hips, -2, 0, 3.6), (t - 0.45) / 0.55);
      M.horn(M.add(p, b.U, t < 0.45 ? 3 : 0), M.norm(M.add(M.add(zero, b.U, 1), b.F, -0.8)), M.add(zero, b.F, -1), 3.6 - Math.abs(t - 0.4) * 2, 1.15, 'horn', 2);
    }
    // head: a wedge of a skull and a hooked beak
    M.mass(h.at(head, -0.8, 0, 0.8), h.at(head, 3, 0, 0.6), 4.8, 4, 'hide');
    for (const s of [-1, 1]) M.mass(h.at(head, 1.2, s * 2.4, 2.8), h.at(head, 5, s * 1.9, 1.8), 1.7, 1.1, 'hide', 1.4);
    M.mass(h.at(head, 4, 0, 0.4), h.at(head, 9.6, 0, 0.2), 3.1, 1.7, 'horn', 1.3); M.horn(h.at(head, 9.4, 0, 0.4), h.F, M.add(zero, h.U, -2), 4, 1.6, 'horn', 3);
    const jd = M.norm(M.add(h.F, h.U, -0.15 - jaw * 0.9)), j0 = h.at(head, 2, 0, -2.4);
    M.mass(j0, M.add(j0, jd, 6.8), 2.3, 1, 'horn');
    if (jaw > 0.15) M.mass(h.at(head, 2.6, 0, -1.4), M.add(M.add(j0, jd, 4), h.U, 1), 1.8, 1, 'maw', 0);
    const tips = [];
    for (const s of [-1, 1]) for (const [y, z, l] of [[2.2, 3.4, 13], [3.4, 0.8, 9]]) tips.push(M.horn(h.at(head, -2, s * y, z), M.norm(M.add(M.add(M.add(zero, h.F, -1), h.U, z * 0.2), h.S, s * 0.5)), M.add(M.add(zero, h.U, 0.9), h.F, -0.3), l, 1.9, 'horn', 4));
    M.flush();

    if (M.face(h.S) > -0.6) M.eye(h.at(head, 3.8, 3.5, 1), M.norm(M.add(h.F, h.S, 1.2)), 1, 2.8, 0.55);
    if (M.face(M.add(zero, h.S, -1)) > -0.6) M.eye(h.at(head, 3.8, -3.5, 1), M.norm(M.add(h.F, h.S, -1.2)), 1, 2.8, 0.55);
    M.dot(h.at(head, 8.2, 1.2, 1.6), R.horn[0], 1.6); M.dot(h.at(head, 8.2, -1.2, 1.6), R.horn[0], 1.6);
    // light running through the skin of the wings
    const pulse = (f.tick * 0.12) % 1;
    for (const k of ['R', 'L']) {
      const [, , wr, ...fin] = J['w' + k].map(M.L);
      for (let i = 0; i < 3; i++) {
        const end = M.mix(M.mix(fin[i], fin[i + 1], 0.5), wr, 0.3);
        let last = wr;
        for (let q = 1; q <= 4; q++) {
          const t = q / 4, p = M.mix(wr, end, t), z = M.add(M.add(p, b.F, (hash2(i, q, 4) - 0.5) * 3), b.U, 0.2);
          M.line(last, z, charge > 0.5 ? R.bolt[1] : Math.abs(t - pulse) < 0.2 ? R.web[5] : R.web[4], 1.6, true);
          last = z;
        }
      }
      if (charge > 0.3) M.glow(M.mix(wr, fin[1], 0.4), 13 * charge, 0.3 * charge, K.C.glow);
    }
    // lightning between its horns, and down its back when it is charged
    const bolt = (p, q, seed, a) => {
      const n = Math.max(3, Math.round(Math.hypot(q.x - p.x, q.y - p.y, q.u - p.u)));
      for (let i = 0; i <= n; i++) { const t = i / n, j = Math.sin(Math.PI * t) * 2.6, z = M.mix(p, q, t); M.ember({ x: z.x + (M.rnd(seed + i, 1) - 0.5) * j, y: z.y, u: z.u + (M.rnd(seed + i + 40, 1) - 0.5) * j }, i % 3 ? K.C.glow : K.C.hot, a); }
    };
    if (M.rnd(1, 0.5) > 0.35 - charge) { bolt(tips[0], tips[2], 3, 0.9); M.glow(M.mix(tips[0], tips[2], 0.5), 6 + charge * 6, 0.3, K.C.glow); }
    if (charge > 0.3) { bolt(tips[0], b.at(chest, -1, 0, 7), 60, 0.9 * charge); bolt(b.at(chest, -1, 0, 7), tl[3], 90, 0.9 * charge); M.glow(h.at(head, 6, 0, 0), 9 * charge, 0.5 * charge, K.C.glow); }
  },
};

// ---------------------------------------------------------------- Cistern Eel

// Older than the city above it. It comes up out of any water deep enough to be dark, all jaw and
// needles, with a line of cold lights down each side to draw things closer.
KITS.eel = {
  name: 'Cistern Eel', gate: 'The Cistern',
  box: [150, 110, 96], tilt: 0.56,
  rig: (x, y, a) => new Eel(KITS.eel.spec, x, y, a),
  spec: { n: 20, seg: 5, r: 6.4, rate: 14, pose: { ...EEL_POSE } },
  pal: {
    skin: [['#040b10', '#0a1c24', '#123640', '#20585a', '#3c8678', '#7cbc98', '#e4fcc8'], 'body', 5],
    belly: [['#22141c', '#4a2836', '#805060', '#b88484', '#e8bca8', '#fff0d8'], 'veil', 5],
    fin: [['#200818', '#4a0f30', '#86204a', '#c8445c', '#f88a74', '#ffdca8'], 'veil'],
    maw: [['#1a0410', '#480c20', '#8c1c34', '#cc4a50'], 'fire'],
    tooth: [['#6c7468', '#c4d0b4', '#fafff0'], 'bone'],
    lamp: [['#28b8c0', '#8affee', '#ffffff'], 'fire', 9],
  },
  light: { eye: '#f8ffc8', glow: '#50ffe0', hot: '#a8fff0' },

  paint(M, J, K, f) {
    const R = K.R, h = M.fr(J, 'h'), head = M.L(J.head), P = J.pts.map(M.L), n = P.length, jaw = J.jaw, s0 = KITS.eel.spec, fl = MO.floor, zero = { x: 0, y: 0, u: 0 };
    const rad = i => s0.r * (i < 2 ? 0.8 + i * 0.1 : i < 8 ? 1.02 : Math.max(0.12, 1.02 - Math.pow((i - 8) / (n - 8), 1.4) * 0.9)) * (1 + Math.sin(f.tick * 0.35 - i * 0.7) * 0.03);
    // which way its belly and back face along its length: forward standing up, down lying along the floor
    const dirs = P.map((p, i) => {
      const t = M.norm(M.sub(P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)])), up = Math.abs(t.u), ref = M.norm({ x: h.F.x * up, y: h.F.y * up, u: -(1 - up) - 0.01 }), d = ref.x * t.x + ref.y * t.y + ref.u * t.u;
      const belly = M.norm(M.add(ref, t, -d));
      return { t, belly, side: M.norm(M.cross(t, belly)) };
    });
    let base = null;
    for (let i = 0; i < n - 1; i++) {
      let a = P[i], z = P[i + 1], ra = rad(i), rz = rad(i + 1);
      if (a.u < fl && z.u < fl) continue;
      if (a.u < fl || z.u < fl) { const q = (fl - a.u) / (z.u - a.u), c = M.mix(a, z, q); if (a.u < fl) { a = c; base = base || []; } else { z = c; base = base || []; } base.push({ p: c, r: lerp(ra, rz, q) }); }
      M.mass(a, z, ra, rz, 'skin', 1.5);
      M.mass(M.add(a, dirs[i].belly, ra * 0.42), M.add(z, dirs[i + 1].belly, rz * 0.42), ra * 0.74, rz * 0.74, 'belly');
      // the frill down its back: spines with torn skin between them
      if (i > 0 && i < n - 4) {
        const hi = q => (2 + J.fin * 8) * Math.sin(Math.PI * clamp((q + 1) / (n - 2), 0, 1)) * (q % 2 ? 1 : 0.62) * (1 + Math.sin(f.tick * 0.5 - q) * 0.1);
        const ba = M.add(a, dirs[i].belly, -ra * 0.9), bz = M.add(z, dirs[i + 1].belly, -rz * 0.9);
        const ta = M.add(M.add(ba, dirs[i].belly, -hi(i)), dirs[i].t, -hi(i) * 0.5), tz = M.add(M.add(bz, dirs[i + 1].belly, -hi(i + 1)), dirs[i + 1].t, -hi(i + 1) * 0.5);
        M.poly([ba, ta, tz, bz], 'fin', { b: [-0.05, 0.3, 0.3, -0.05] }); M.rod(ba, ta, 'fin', 0.72);
      }
    }
    const under = head.u < fl - 3;
    let tipJ = head, j0 = head, jd = h.F;
    if (!under) {
      // fins like ragged ears either side of the gills
      for (const s of [-1, 1]) {
        const p = M.add(P[2], h.S, s * 5), w = M.wave(s, 0.5) * 0.5;
        for (let q = 0; q < 3; q++) {
          const tip = k => M.add(M.add(M.add(p, h.S, s * (5 + J.fin * 4) * (1 - k * 0.12)), h.U, 5 - k * 5 + w), h.F, -5 - k);
          M.poly([M.add(p, h.U, 2), tip(q), tip(q + 0.85), M.add(p, h.U, -2)], 'fin', { b: [-0.1, 0.35, 0.2, -0.1] }); M.rod(p, tip(q), 'fin', 0.95);
        }
      }
      M.mass(P[1], h.at(head, 0, 0, 0.4), 6.4, 7.2, 'skin', 1.5);
      M.mass(h.at(head, 0, 0, 2.4), h.at(head, 6, 0, 3), 7.2, 5.8, 'skin', 1.5);
      M.mass(h.at(head, 5, 0, 3.4), h.at(head, 16, 0, 2.6), 5.2, 3, 'skin', 1.5); M.ball(h.at(head, 17, 0, 3.6), 2.2, 'skin', 1.5);
      for (const s of [-1, 1]) { M.mass(h.at(head, 1.5, s * 4.2, 6.2), h.at(head, 8, s * 3.6, 5.8), 2.6, 1.5, 'skin', 1.5); M.ball(h.at(head, 5.4, s * 5.6, 3.6), 2.2, 'lamp', 0); }
      // the lower jaw juts out past the upper one, and never quite closes
      jd = M.norm(M.add(h.F, h.U, -0.26 - jaw * 0.9)); j0 = h.at(head, 0, 0, -3.4); tipJ = M.add(j0, jd, 20);
      for (const s of [-1, 1]) M.mass(M.add(j0, h.S, s * 4), M.add(tipJ, h.S, s * 1.6), 2.9, 1.8, 'skin');
      M.mass(M.add(j0, jd, 3), M.add(tipJ, jd, -1), 3, 1.6, 'belly'); M.ball(M.add(tipJ, h.U, 0.8), 2, 'skin');
      M.mass(h.at(head, 1, 0, -1.6), h.at(head, 12, 0, 0), 4.4, 2.6, 'maw', 0.6); M.mass(M.add(M.add(j0, jd, 2), h.U, 1.6), M.add(M.add(j0, jd, 15), h.U, 1.2), 3, 1.4, 'maw', 0.6);
    }
    M.flush();

    if (!under) {
      // needles: a few long, the rest short, and two from the lower jaw that reach past the snout
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const u0 = h.at(head, 16 - i * 2.9, s * (2.2 + i * 0.75), 0.6), l = [5, 2, 4, 2, 3][i];
        M.line(u0, M.add(M.add(u0, h.U, -l), h.F, 0.9), R.tooth[R.tooth.length - 1], 3); M.dot(u0, R.tooth[R.tooth.length - 3], 3);
        if (i === 4) continue;
        const d0 = M.add(M.add(M.add(j0, jd, 18.6 - i * 3), h.S, s * (2.2 + i * 0.7)), h.U, 1.4), k = [7, 2, 3.4, 2][i];
        M.line(d0, M.add(M.add(d0, h.U, k), h.F, -0.6), R.tooth[R.tooth.length - 1], 3); M.dot(d0, R.tooth[R.tooth.length - 3], 3);
      }
      for (const s of [-1, 1]) {
        const e = h.at(head, 6.4, s * 7, 3.8), out = M.norm(M.add(M.add(zero, h.S, s), h.F, 0.7));
        if (M.face(out) > -0.2) { M.dot(e, R.skin[0], 3.4); M.eye(M.add(e, h.U, 0.8), out, 1, 5, 0.6); }
        // gill slits
        for (let q = 0; q < 3; q++) M.line(M.add(M.add(P[1], h.S, s * 5.4), dirs[1].t, 1 - q * 2.2), M.add(M.add(M.add(P[1], h.S, s * 4.6), h.F, 3.4), dirs[1].t, -0.4 - q * 2.2), R.fin[q % 2 ? 3 : 2], 3, true);
        // barbels under its chin
        M.hair(M.add(M.add(tipJ, h.S, s * 1.8), h.U, -1), M.add(M.add(M.add(zero, h.F, -0.5 + M.wave(s, 0.4) * 0.3), h.S, s * 0.4), h.U, -1), 9, R.fin, 0.5, 1, 0.1, 3);
      }
    }
    // cold lights, running down its sides one after another
    for (let i = 2; i < n - 3; i++) for (const s of [-1, 1]) {
      const p = M.add(M.add(P[i], dirs[i].side, s * rad(i) * 0.93), dirs[i].belly, rad(i) * 0.12), on = Math.max(0, Math.sin(f.tick * 0.45 - i * 0.8)) * (0.6 + J.ca);
      if (p.u < fl + 1 || M.face(M.add(zero, dirs[i].side, s)) < -0.1) continue;
      if (M.dot(p, on > 0.5 ? R.lamp[1] : R.lamp[0], 2.2)) M.glow(p, 2 + on * 2.4, 0.16 + on * 0.3, K.C.glow);
    }
    // water where it breaks the surface
    for (const { p, r } of base || []) {
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU, w = r + 1.4 + Math.sin(f.tick * 0.6 + i * 1.3) * 0.8, q = { x: p.x + Math.cos(a) * w, y: p.y + Math.sin(a) * w * 1.05, u: fl + 0.2 };
        if (i % 3 !== (f.tick >> 1) % 3) M.dot(q, K.shadow ? K.C.hotP : R.lamp[i % 2 ? 1 : 2], 3);
      }
    }
    if (!K.shadow && !under) for (let i = 0; i < 4; i++) { const t = (f.tick * 0.13 + i * 0.25) % 1, p = i < 2 ? tipJ : P[2 + i]; M.ember({ ...p, x: p.x + (i - 1.5) * 1.6, u: Math.max(fl, p.u - 2 - t * t * 20) }, '#9cf0e8', 0.8 * (1 - t)); }
  },
};

// ---------------------------------------------------------------- how they move and fight

const BOLTS = ['#ffffff', '#8ae8ff', '#1c5cc0'];

// Circles overhead, banking. It climbs, folds its wings and comes down a straight line; if it misses,
// it has to take off again, and that is when to hit it.
Object.assign(KITS.stormling, {
  body: 'drake',
  def: { hp: 135, r: 23, s: 1.5, speed: 205, dmg: 14, xp: 30, soul: 0.45 },
  roam: { near: 190, far: 300, circle: 0.85, back: 0.9 }, turn: 4.4, turnAim: 8, acc: 4, spawnT: 0.8, flairT: 1.3,
  hover: 46, hoverAt: m => (m.state === 'recover' && m.mv === 'dive' ? (m.t < m.move.rec * 0.62 ? 0 : 46) : m.state === 'windup' && m.mv === 'dive' ? 64 : 46),
  gore: BOLTS,
  voice: { tell: 'drake', attack: 'drake', yelp: 'screech', die: 'drake', dive: 'flap' },
  init(m) { m.z = 340; m.bank = 0; m.lastAng = m.ang; m.rig.onBeat = () => { if (G.sub === 'play') Sfx.play('flap'); if (m.z < 70 && Math.random() < 0.5) FX.dust(m.x, m.y, 2, null, { speed: 150, size: 5 }); }; },
  step() {},
  onFlair: m => m.cry('tell'),
  tick(m, dt) {
    const v = angDiff(m.lastAng, m.ang) / Math.max(dt, 1e-4);
    m.lastAng = m.ang; m.bank = chase(m.bank, clamp(v * 0.22, -0.75, 0.75), 5, dt);
    if (Math.random() < dt * 4) { const J = m.rig.J; FX.bit(J.head.x, J.head.y, { z: J.head.u + 8, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(0, 90), life: 0.25, cols: m.gore }); }
  },

  moves: {
    dive: {
      range: [130, 480], wind: 0.95, lock: 0.72, dur: 0.5, rec: 1.25, weight: 3, cry: 'dive',
      start(m) { m.len = 260; },
      aim(m) { if (!m.glint) { const p = { ...m.ahead(clamp(m.aimD + 110, 240, 540)), r: m.r }; keepInRoom(p); m.len = Math.max(150, dist(m, p)); } },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, m.len, 66),
      go(m) { m.z0 = m.z; Sfx.play('zap'); },
      run(m, k, dt) {
        const was = { x: m.x, y: m.y };
        m.go((m.len - 30) / m.move.dur, dt);
        m.z = lerp(m.z0, 6, smooth(Math.min(1, k / 0.5)));
        m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, m.len * Math.min(1, k * 1.08), 66), 1.1, { kb: 320, stagger: 2.5, on: t => { Sfx.play('zap'); FX.cut(t.x, t.y, 34, rand(TAU), 120, 4, { c: m.team === 'ally' ? '#b49cff' : '#8ae8ff', dark: '#0a1440', life: 0.2 }); } });
        // it leaves the air burning behind it
        const a = Math.atan2(Math.sin(m.lungeAng) * TILT, Math.cos(m.lungeAng));
        if (Math.random() < dt * 70) FX.cut(was.x + rand(-14, 14), was.y + rand(-14, 14), m.z + rand(8, 34), a + rand(-0.12, 0.12), rand(60, 130), rand(1.4, 3), { c: m.team === 'ally' ? '#8a6cff' : '#58d8ff', dark: '#06103a', life: rand(0.15, 0.3) });
        if (Math.random() < dt * 60) FX.bit(m.x, m.y, { z: rand(4, 30), vx: rand(-80, 80), vy: rand(-80, 80), vz: rand(20, 160), cols: m.gore });
      },
      end(m) {
        m.z = 0; m.rig.squash(0.6); Cam.shake(4, 0.2); Sfx.play('thud', 1.2);
        FX.dust(m.x, m.y, 10, m.lungeAng, { speed: 220, size: 8 }); FX.ring(m.x, m.y, 8, 90, m.team === 'ally' ? '#8a6cff' : '#58d8ff', 0.35, 5);
        FX.bitBurst(m.x, m.y, 6, 16, { speed: 260, up: 200, cols: m.gore });
        m.kx = Math.cos(m.lungeAng) * 260; m.ky = Math.sin(m.lungeAng) * 260;
      },
    },
    // get under it and it beats you back with its wings
    gust: {
      range: [0, 135], wind: 0.6, lock: 0.6, dur: 0.32, rec: 0.5, weight: 3,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.7, 150),
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.x, m.y, m.lungeAng, 1.7, 150), 0.6, { kb: 480, stagger: 1, on: t => m.shove(t, m.lungeAng, 300) });
        Sfx.play('flap'); Sfx.play('bellowsOut');
        for (let i = -4; i <= 4; i++) { const a = m.lungeAng + i * 0.2; FX.dust(m.x + Math.cos(a) * 30, m.y + Math.sin(a) * 30, 2, a, { speed: 420, size: 8 }); FX.cut(m.x + Math.cos(a) * 80, m.y + Math.sin(a) * 80, 18, Math.atan2(Math.sin(a) * TILT, Math.cos(a)), 70, 1.6, { c: '#a8f0ff', dark: '#0a1440', life: 0.22, drift: 40 }); }
      },
    },
  },

  pose(m, st, t, x) {
    const n = x.now, sh = x.lock ? Math.sin(n * 80) * 0.04 : 0, bank = -m.bank;
    if (st === 'spawn') return { wing: 0.75, amp: 0.2, beat: 2, tip: 0.35, neck: 0.2, jaw: 0.6, tail: -0.4, legs: 'grab', a: 0.6, k: 2 };
    if (st === 'windup') return m.mv === 'dive'
      ? (x.k < 0.7
        ? { tip: 0.5, wing: 0.55, amp: 0.85, beat: 4.4, neck: 0.4, head: 0.1, jaw: 0.5, tail: -0.5, a: x.k * 1.2, k: 1.2 }
        : { tip: -0.3 + sh, wing: 1.0, amp: 0.05, beat: 1, sweep: 0.3, neck: -0.1, reach: 0.5, head: 0.2, jaw: 1, tail: 0.4, a: 1.1, k: 2 })
      : { tip: 0.6, fwd: -4, wing: 1.15 + sh, amp: 0.05, beat: 1, neck: 0.5, head: -0.3, jaw: 0.8, legs: 'grab', tail: -0.6, a: 0.4, k: 1.5 };
    if (st === 'strike') return m.mv === 'dive'
      ? (x.k < 0.62 ? { tip: -0.38, wing: 0.2, amp: 0, beat: 0.5, fold: 0.62, sweep: 0.9, reach: 1, neck: -0.3, head: 0.3, jaw: 1, tail: 0.3, a: 1.2, k: 3.6 } : { tip: 0.45, fwd: 3, wing: 0.9, amp: 0.05, beat: 1, fold: 0.1, sweep: -0.2, reach: 0.2, neck: 0.3, jaw: 0.8, legs: 'grab', tail: -0.6, a: 0.5, k: 3 })
      : { tip: 0.25, fwd: 3, wing: x.k < 0.25 ? 1 : -0.7, amp: 0, beat: 1, sweep: -0.45, neck: -0.1, reach: 0.5, jaw: 1, legs: 'grab', k: 4 };
    if (st === 'recover') {
      if (m.mv !== 'dive') return { tip: 0.1, wing: 0.1, amp: 0.8, beat: 5, jaw: 0.3, k: 1.6 };
      const q = t / m.move.rec;
      return keyPose(q, [   // skids in, gets its claws under it, shakes, gathers, and goes
        [0, { crouch: 5, tip: 0.15, wing: 0.5, amp: 0, beat: 1, fold: 0.15, sweep: -0.1, neck: 0.1, jaw: 0.7, legs: 'walk', tail: -0.2, k: 2 }],
        [0.16, { crouch: 3, tip: -0.05, wing: 0.3, amp: 0.06, beat: 2, fold: 0.8, neck: -0.15, head: -0.1, turn: shakeOff(t, 0.35, 0.4, 30) * 0.6, jaw: 0.4 + Math.sin(n * 12) * 0.2, legs: 'walk', k: 1.2 }],
        [0.5, { crouch: 6, tip: 0.1, wing: 1.0, amp: 0.02, beat: 1, fold: 0, neck: 0.3, jaw: 0.3, legs: 'walk', k: 1.5 }],
        [0.62, { crouch: -2, tip: 0.5, wing: 0.2, amp: 1.05, beat: 6, neck: 0.4, tail: -0.5, jaw: 0.5, k: 2 }]]);
    }
    if (st === 'flair') return keyPose(t, [
      [0, { tip: 0.3, neck: 0.5, head: 0, wing: 0.7, amp: 0.4, beat: 3.4, jaw: 0.2, k: 1.4 }],
      [0.3, { tip: 0.5, neck: 0.55, head: 0.6, turn: Math.sin(n * 18) * 0.12, wing: 0.95, amp: 0.2, beat: 4, jaw: 1, a: 0.9, tail: -0.5, k: 2 }],
      [1, { k: 1.2 }]]);
    const sp = clamp(x.sp / 200, 0, 1.2);
    return { tip: 0.14 - sp * 0.3, roll: bank, neck: 0.14 - sp * 0.25, reach: sp * 0.35, turn: bank * -0.25, head: sp * 0.12, wing: 0.22 + sp * 0.08, amp: 0.72 - Math.max(0, Math.sin(n * 0.8)) * 0.45 * sp, beat: 2.6 - sp * 0.4, tail: 0.1 - sp * 0.1, jaw: 0.1 + Math.max(0, Math.sin(n * 1.7)) * 0.2, k: 1 };
  },

  deadStep(m, D, was) {
    if (!D.landed && Math.random() < 0.3) FX.bit(m.x, m.y, { z: m.z + 20, vx: rand(-120, 120), vy: rand(-120, 120), vz: rand(0, 160), cols: m.gore });
    if (D.landed && was <= D.landT && D.t > D.landT) { Sfx.play('zap'); Sfx.play('thud', 1.5); Cam.shake(5, 0.2); FX.ring(m.x, m.y, 8, 120, m.team === 'ally' ? '#8a6cff' : '#58d8ff', 0.4, 6); FX.bitBurst(m.x, m.y, 8, 26, { speed: 300, up: 260, cols: m.gore }); }
  },
});

// ---------------------------------------------------------------- the eel's water

// A pool of dark water on the floor, wide enough for it to come up out of.
function darkPool(ctx, p, al) {
  const r = p.r * p.k;
  if (r < 3) return;
  if (al) drawPool(ctx, p, r, '#5a3cc8', '#0c0628', '#06031a', '#9678ff');
  else drawPool(ctx, p, r, '#288282', '#041820', '#020c12', '#6ef0e1');
}
const splashUp = (m, x, y, n, up = 360) => {
  const al = m.team === 'ally';
  FX.ring(x, y, 20, 130, al ? '#8a6cff' : '#58e0d0', 0.6, 7); Sfx.play('splash', 1.5);
  FX.bitBurst(x, y, 4, n, { speed: 190, up, life: 0.9, cols: al ? m.gore : ['#f0fffa', '#6cd8cc', '#14505c'] });
};

// It cannot leave the water, but the water goes where it likes. It strikes from where it stands,
// leaps from pool to pool through whoever is between, or goes under and comes up beneath you.
Object.assign(KITS.eel, {
  body: 'eel',
  def: { hp: 290, r: 30, s: 1.8, speed: 0, dmg: 15, xp: 55, soul: 1, rooted: true },
  roam: { near: 0, far: 9999, circle: 0, face: true }, turn: 4, turnAim: 7, spawnT: 1, flairT: 1.6,
  gore: ['#f0c8c0', '#c8445c', '#123640'],
  voice: { tell: 'eel', attack: 'eel', yelp: 'gurgle', die: 'eel' },
  onFlair: m => m.cry('tell'),
  init(m) { m.pools = [{ x: m.x, y: m.y, r: 54, k: 0, seed: rand(9) }]; m.pool = m.pools[0]; m.to = null; m.hidden = true; m.rig.c.rise = 0; },
  tick(m, dt) {
    if (m.state === 'spawn' && m.t > 0.35 && m.hidden) { m.hidden = false; m.rig.c.rise = 0; m.rig.pts = null; splashUp(m, m.x, m.y, 30); }
    if (m.state !== 'strike' || m.mv !== 'leap') { m.pool.x = m.x; m.pool.y = m.y; }   // the one it is leaping into stays put
    for (const p of m.pools) p.k = chase(p.k, p === m.to ? 1 : p === m.pool ? (m.hidden && m.state === 'strike' ? 0.5 : 1) : 0, p === m.to ? 7 : 5, dt);
    m.pools = m.pools.filter(p => p === m.pool || p === m.to || p.k > 0.03);
    // an allied one keeps up with the hunter
    if (m.team === 'ally' && m.state === 'chase' && !foesLeft(m) && dist(m, G.player) > 260) { const a = rand(TAU); m.begin('sink', null); m.aimAt = { x: G.player.x + Math.cos(a) * 100, y: G.player.y + Math.sin(a) * 100 }; }
  },
  ground(m, ctx) {
    if (m.dead) { m.pool.x = m.x; m.pool.y = m.y; }
    const f = m.dead ? (m.fade === undefined ? 1 : m.fade) : 1;
    for (const p of m.pools) darkPool(ctx, { ...p, k: p.k * f }, m.team === 'ally');
  },

  moves: {
    bite: {
      range: [0, 165], wind: 0.66, lock: 0.68, dur: 0.28, rec: 0.75, weight: 4,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 0.95, 178),
      run(m, k) {
        if (k < 0.35 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.x, m.y, m.lungeAng, 0.95, 178), 1.1, { kb: 280, stagger: 2.5 });
        const p = m.ahead(118); FX.bite(p.x, p.y, 34, 36, m.team === 'ally' ? '#b0a0ff' : '#c8fff0'); Sfx.play('thud', 1.4); FX.dust(p.x, p.y, 5, null, { speed: 150, size: 7 });
      },
    },
    leap: {
      range: [110, 420], wind: 0.95, lock: 0.7, dur: 0.95, rec: 0.95, weight: 4, firm: true, free: true,
      start(m) { m.len = 260; },
      aim(m) {
        if (!m.glint) { const p = { ...m.ahead(clamp(m.aimD + 100, 220, 390)), r: 46 }; keepInRoom(p); m.len = Math.max(90, dist(m, p)); } else if (!m.to) { m.to = { ...m.ahead(m.len), r: 54, k: 0, seed: rand(9) }; m.pools.push(m.to); }
      },
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, m.len, 74),
      go(m) {
        if (!m.to) { m.to = { ...m.ahead(m.len), r: 54, k: 0, seed: rand(9) }; m.pools.push(m.to); }
        m.from = { x: m.x, y: m.y }; m.left = m.pool; m.pool = m.to; m.did = false;
        m.pools.push((m.away = { x: m.x, y: m.y, r: 54, k: 1, seed: m.left.seed })); m.pools = m.pools.filter(p => p !== m.left);
        m.rig.pts = null; splashUp(m, m.x, m.y, 34, 420);
      },
      run(m, k) {
        const A = m.from, q = Math.min(1, k / 0.66), B = { x: A.x + Math.cos(m.lungeAng) * m.len, y: A.y + Math.sin(m.lungeAng) * m.len };
        m.rig.arc = { A, B, h: 100, k };
        m.x = lerp(A.x, B.x, q); m.y = lerp(A.y, B.y, q);
        m.away.k = Math.max(m.away.k, k < 0.6 ? 1 : 0);
        m.strike(Shape.lane(A.x, A.y, m.lungeAng, m.len * q, 74), 1.2, { kb: 300, stagger: 3, ang: m.lungeAng });
        if (q >= 1 && !m.did) { m.did = true; splashUp(m, B.x, B.y, 34, 420); Cam.shake(5, 0.2); }
        if (Math.random() < 0.25) { const h = m.rig.J.head; FX.bit(h.x, h.y, { z: Math.max(2, h.u), vz: -20, vx: rand(-40, 40), vy: rand(-40, 40), cols: m.team === 'ally' ? m.gore : ['#f0fffa', '#6cd8cc', '#14505c'] }); }
      },
      end(m) { m.rig.arc = null; m.rig.pts = null; m.rig.c.rise = 2; m.rig.c.lie = 0; m.to = null; },
    },
    sink: {
      range: [240, 2000], wind: 0.6, lock: 1, dur: 1.6, rec: 0.7, weight: 2, firm: true, free: true,
      go(m, tg) { m.hidden = true; m.did = false; if (tg) m.aimAt = { x: tg.x, y: tg.y }; splashUp(m, m.x, m.y, 16, 200); },
      mark: (m, k) => (k < 0.5 || k > 0.91 ? null : [Shape.circle(m.aimAt.x, m.aimAt.y, 88), (k - 0.5) / 0.4]),
      run(m, k, dt, tg) {
        if (k < 0.9) {
          if (tg && k < 0.58) { m.aimAt.x = chase(m.aimAt.x, tg.x, 8, dt); m.aimAt.y = chase(m.aimAt.y, tg.y, 8, dt); const p = { ...m.aimAt, r: 50 }; keepInRoom(p); m.aimAt = { x: p.x, y: p.y }; }
          m.x = chase(m.x, m.aimAt.x, 1 + k * 7, dt); m.y = chase(m.y, m.aimAt.y, 1 + k * 7, dt);
          if (Math.random() < dt * 34) FX.bit(m.x + rand(-24, 24), m.y + rand(-16, 16), { z: 2, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(60, 200), life: 0.4, cols: m.team === 'ally' ? m.gore : ['#f0fffa', '#6cd8cc', '#14505c'] });
          return;
        }
        if (m.did) return;
        m.did = true; m.hidden = false; m.x = m.aimAt.x; m.y = m.aimAt.y;
        m.rig.x = m.x; m.rig.y = m.y; m.rig.c.rise = 4; m.rig.pts = null;
        if (tg || m.team === 'foe') m.strike(Shape.circle(m.x, m.y, 88), 1.2, { kb: 360, stagger: 3, tier: 3 });
        splashUp(m, m.x, m.y, 50, 560); Cam.shake(9, 0.3); FX.crack(m.x, m.y, 80); m.cry('attack');
      },
    },
  },
  stop(m) { if (m.rig.arc) { m.rig.arc = null; m.x = m.pool.x; m.y = m.pool.y; } m.hidden = false; m.to = null; },

  pose(m, st, t, x) {
    const n = x.now, sh = x.lock ? Math.sin(n * 70) * 1.2 : 0;
    if (st === 'spawn') return t < 0.35 ? { rise: 0, k: 3 } : keyPose(t, [[0, { rise: 64, fwd: -2, bend: 2, head: 0.8, jaw: 1, fin: 1, a: 1, k: 1.1 }], [0.66, { rise: 48, fwd: 8, bend: 9, head: -0.1, jaw: 0.9, turn: Math.sin(n * 22) * 0.15, fin: 1, a: 0.6, k: 0.6 }]]);
    if (st === 'windup') {
      if (m.mv === 'bite') return { rise: 58, fwd: -16 + sh, bend: 13, sway: sh, head: 0.25, jaw: 0.4 + x.k * 0.6, fin: 1, a: x.k, k: 0.6 };
      if (m.mv === 'sink') return { rise: 60 * (1 - x.ease(0.05, 0.55)) - 12, fwd: 2, bend: 10, head: -0.6 + x.k * 0.4, jaw: 0.2, fin: 0.2, k: 1 };
      return x.k < 0.7 ? { rise: 52, fwd: -8, bend: 10, head: 0.1, jaw: 0.5, fin: 1, a: x.k, k: 0.6 } : { rise: 24, fwd: -12 + sh, bend: 15, head: 0.35, jaw: 0.9, fin: 0.6, a: 1, k: 0.9 };
    }
    if (st === 'strike') {
      if (m.mv === 'bite') return { rise: 17, fwd: 54, bend: -4, head: -0.15, jaw: x.k < 0.4 ? 1 : 0, fin: 0.2, a: 1, k: 1.9 };
      if (m.mv === 'sink') return x.k < 0.9 ? { rise: 0, k: 3 } : { rise: 68, fwd: 0, bend: 1, head: 1, jaw: 1, fin: 1, a: 1, k: 1.6 };
      return { rise: 10, head: 0, jaw: x.k < 0.5 ? 1 : 0.3, fin: 0.7, a: 1, k: 1 };
    }
    if (st === 'recover') {
      const q = t / m.move.rec;
      if (m.mv === 'bite') return keyPose(q, [[0, { rise: 19, fwd: 50, bend: 0, sway: Math.sin(n * 24) * 3, turn: Math.sin(n * 24) * 0.3, head: -0.1, jaw: 0.1, fin: 0.3, k: 0.8 }], [0.42, { rise: 40, fwd: 14, bend: 8, head: 0, jaw: 0.5, k: 0.4 }]]);
      if (m.mv === 'leap') return keyPose(q, [[0, { rise: 34, fwd: 3, bend: 9, head: -0.15, jaw: 0.3, fin: 0.2, k: 0.45 }], [0.6, { rise: 46, turn: shakeOff(t, 0.6, 0.35, 34) * 0.5, jaw: 0.5, fin: 0.6, k: 0.5 }]]);
      return keyPose(q, [[0, { rise: 62, bend: 3, head: 0.8, jaw: 1, fin: 1, a: 1, k: 0.6 }], [0.4, { rise: 48, jaw: 0.4, k: 0.4 }]]);
    }
    if (st === 'flair') return keyPose(t, [   // dips, then up, crest open, every light burning
      [0, { rise: 34, fwd: -2, bend: 12, head: -0.4, jaw: 0.1, fin: 0, k: 0.5 }],
      [0.4, { rise: 60, fwd: 3, bend: 4, head: 0.55, turn: Math.sin(n * 20) * 0.1, jaw: 1, fin: 1, a: 1.2, k: 0.7 }],
      [1.2, { jaw: 0.4, k: 0.4 }]]);
    return { rise: 46 + Math.sin(n * 1.3) * 3, fwd: 5 + Math.sin(n * 0.9) * 3, sway: Math.sin(n * 1.1) * 9, bend: 7 + Math.sin(n * 1.6) * 2, head: 0.1 + Math.sin(n * 1.3 + 1) * 0.1, turn: Math.sin(n * 1.1 + 0.9) * -0.2, jaw: 0.1 + Math.max(0, Math.sin(n * 0.8)) * 0.3, fin: 0.35 + Math.sin(n * 0.7) * 0.25, a: 0.1, k: 0.4 };
  },

  onDie(m) { m.kx = m.ky = 0; m.z = 0; splashUp(m, m.x, m.y, 30); },
  deadStep(m, D, was) {
    m.kx = m.ky = 0;
    if (was < 1.05 && D.t >= 1.05) { const p = m.ahead(80, m.ang); Sfx.play('thud', 2.2); Sfx.play('splash', 1.6); Cam.shake(7, 0.25); FX.dust(p.x, p.y, 14, null, { speed: 200, size: 9 }); splashUp(m, m.x, m.y, 16, 200); }
  },
});
const foesLeft = m => G.enemies.some(e => !e.dead && e.state !== 'corpse' && !e.hidden);
