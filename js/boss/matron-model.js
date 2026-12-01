'use strict';
// Matron Silk: her body, on the spiders' skeleton (rig/mon.js). Near-black and polished, on eight legs
// like needles. A crown of thorns grows out of her head, and from it hangs a torn veil of her own
// lace. Her abdomen is swaddled in silk, with the swords of everyone she has eaten still in it. The
// only colour is her venom.
//
// m: lit (venom showing, 0 to 5), bare (the veil is off), legR and legL (front legs broken), spin
// (spinnerets broken), full (how much of the swaddling is left, 0 to 1), dark (dead)

KITS.matron = {
  name: 'Matron Silk', gate: 'Silk Hollow',
  box: [150, 112, 84], tilt: 0.56, burn: 1,
  rig: (x, y, a) => new Arach(KITS.matron.spec, x, y, a),
  spec: {
    h: 33, r: 13, abR: 23, out: 59, femur: 41, tibia: 49, low: 11, bob: 1.1, rate: 13,
    span: [1.12, 0.9, 0.86, 1.1], fan: [0.46, 1.08, 1.86, 2.66],
    gait: { stride: 44, ext: 0.09, duty: 0.6, lift: 12, trig: 9, reach: 26 },
    pose: { ...ARACH_POSE },
  },
  pal: {
    shell: [['#050308', '#0b0711', '#150d1d', '#23162e', '#3a2646', '#62466e', '#a68aae', '#f2dcf4'], 'body'],
    plate: [['#07040b', '#120a18', '#22142a', '#3c2444', '#694870', '#b894bc', '#ffeeff'], 'body'],
    band: [['#3c2c40', '#75606e', '#b29fa4', '#e6d6cc', '#fffaf0'], 'bone'],
    sac: [['#07040b', '#100916', '#1c0f22', '#2e1630', '#4a2242', '#743a5a', '#a86480'], 'veil', 1],
    silk: [['#352c40', '#62566e', '#948699', '#c3b6c0', '#e6dcdc', '#fffaf2'], 'veil', 4],
    lace: [['#4c4258', '#85788e', '#beb1c0', '#eae0e6', '#ffffff'], 'veil'],
    fang: [['#140812', '#4a1030', '#a81e5c', '#ff5c96', '#ffd0e0'], 'bone'],
    hair: [['#0c0812', '#2a1c32', '#584460', '#96809a', '#dccadc'], 'veil'],
    rose: [['#30081c', '#701038', '#c81e5e', '#ff5c96', '#ffd4e4'], 'fire', 9],
    steel: [['#1c1c28', '#40445a', '#7e869e', '#c8d0e0', '#ffffff'], 'bone'],
    grip: [['#1c1012', '#48281e', '#8a5a34', '#d09a54'], 'bone'],
  },
  light: { eye: '#ffd0e4', glow: '#ff3a82', eye2: '#ff5c96', hot: '#ff9ac0', glint: '#ffffff' },
  lightS: { eye2: '#a090ff', glint: '#ffffff' },

  paint(M, J, K, f) {
    const R = K.R, m = f.m, b = M.fr(J, 'b'), a = M.fr(J, 'a'), O = M.L(J.O), ab = M.L(J.abd), drag = M.D(J.drag), jaw = J.jaw, palp = J.palp, lit = K.shadow ? 4 : m.dark ? 0 : m.lit || 0;
    const at = (x, y, z) => b.at(O, x, y, z), A = (x, y, z) => a.at(ab, x, y, z), Z = { x: 0, y: 0, u: 0 };
    const dir = (fr, x, y, z) => M.norm(M.add(M.add(M.add(Z, fr.F, x), fr.S, y), fr.U, z));

    // ---- legs: a spined thigh, an ivory knee, and a shin that narrows to a needle
    const tips = [];
    for (let i = 0; i < 8; i++) {
      const [hp, kn, ft] = J['l' + i].map(M.L), front = i % 4 === 0, w = front ? 1.3 : i % 4 === 3 ? 1.12 : 1, gone = (i === 0 && m.legR) || (i === 4 && m.legL);
      M.mass(hp, M.mix(hp, kn, 0.16), 3.3 * w, 3.7 * w, 'shell', 1.5);
      M.mass(M.mix(hp, kn, 0.14), M.mix(hp, kn, 0.5), 3.1 * w, 3.5 * w, 'plate', 1.6);
      M.mass(M.mix(hp, kn, 0.5), M.mix(hp, kn, 0.9), 3.4 * w, 2 * w, 'shell', 1.6);
      M.ball(kn, 2.5 * w, 'band', 1.4);
      M.horn(kn, M.norm(M.add(M.norm(M.sub(kn, hp)), Z, 1)), { x: 0, y: 0, u: 1 }, 6 * w, 1.5 * w, 'band', 2);
      const end = gone ? M.mix(kn, ft, 0.46) : ft, dn = M.norm(M.sub(ft, kn)), an = M.mix(kn, ft, 0.34);
      M.mass(M.mix(kn, ft, 0.04), gone ? M.mix(kn, end, 0.8) : an, 2.2 * w, 1.75 * w, 'plate', 1.6);
      if (gone) { for (const q of [-1, 0, 1]) M.horn(end, M.norm(M.add(M.add(dn, b.S, q * 0.5), b.F, q * 0.2)), dn, 4 + q, 1, 'band', 2); continue; }
      M.ball(an, 1.9 * w, 'band'); M.mass(an, M.mix(kn, ft, 0.72), 1.65 * w, 1.1 * w, 'shell', 1.6);
      M.mass(M.mix(kn, ft, 0.72), ft, 1.15 * w, 0.4, front ? 'band' : 'plate', 1.6);
      tips.push([ft, kn, front]);
    }

    // ---- the fore body: overlapping plates, narrow at the waist
    M.mass(at(-9, 0, 0), at(4, 0, 1.2), 9.4, 11.4, 'shell', 1.5);
    M.mass(at(-7, 0, 4), at(5, 0, 5.4), 6.6, 8, 'plate', 1.7);
    M.mass(at(-2, 0, 7.4), at(6, 0, 8.4), 4.4, 5.2, 'plate', 1.8);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M.mass(at(3 - i * 5.4, s * 5, 5.6 - i * 0.6), at(0.4 - i * 5.8, s * 11, 2.4), 2.7, 1.5, 'plate', 1.6);
    M.mass(at(-11, 0, 0.6), M.mix(at(-13, 0, 1.4), ab, 0.4), 4.2, 5.4, 'shell');
    // the head, low in front, with a heavy brow
    M.mass(at(8, 0, 2.6), at(17, 0, 2), 9.4, 8.6, 'shell', 1);
    M.mass(at(9, 0, 7.4), at(18, 0, 6.6), 7.4, 5.6, 'plate', 0.8);
    for (const s of [-1, 1]) { M.mass(at(12, s * 6, 7.4), at(21, s * 3.4, 7.6), 2.4, 1.5, 'plate', 1.9); M.horn(at(12, s * 7, 7), dir(b, 0.1, s, 0.8), dir(b, -0.8, s * 0.4, 0.6), 9, 1.7, 'band', 4); }

    // ---- the abdomen: swollen and dark above, wound in silk behind and below
    M.mass(A(15, 0, 1), A(4, 0, 2.4), 11, 19.5, 'sac', 0.55);
    M.mass(A(4, 0, 2.4), A(-11, 0, 1.2), 19.5, 17.4, 'sac', 0.55);
    M.mass(A(-11, 0, 1.2), A(-24, 0, -1.4), 17, 7.6, 'sac', 0.55);
    const wound = m.full === undefined ? 1 : m.full;
    if (wound > 0.3) {
      M.mass(A(-3, 0, -2.4), A(-13, 0, -0.4), 19.4, 17.5, 'silk', 0.5);
      M.mass(A(-13, 0, -0.4), A(-25, 0, -1.6), 17.6, 8.6, 'silk', 0.5);
      M.mass(A(7, 0, -6), A(-4, 0, -4), 13.8, 16.9, 'silk', 0.5);
    }
    // the spinnerets
    for (const [s, u] of [[-1, 0], [1, 0], [-0.5, 3], [0.5, 3]]) {
      const p0 = A(-29, s * 3, u - 2.6), p1 = A(m.spin ? -32 : -37, s * 4.2, u - 2.4);
      M.mass(p0, p1, 2.6, m.spin ? 1.8 : 1.1, m.spin ? 'fang' : 'band', 1.4);
    }
    // the swords, and one spear, of those who came before
    const blades = [[-2, 8, 16, 0.2, 0.5, 1, 26], [-9, -10, 14, -0.35, -0.6, 1, 30], [-17, 5, 13, -0.7, 0.35, 0.9, 23], [4, -6, 18, 0.5, -0.35, 1, 18]];
    for (const [x, y, z, dx, dy, dz, len] of blades) {
      const p = A(x, y, z - 5), d = dir(a, dx, dy, dz), e = M.add(p, d, len), h = M.add(p, d, len * 0.64), side = M.norm(M.cross(d, a.F));
      M.mass(p, h, 1.05, 1.05, 'steel', 1.8);
      M.mass(M.add(h, side, -4.2), M.add(h, side, 4.2), 1, 1, 'steel', 1.5);
      M.mass(M.add(h, d, 1), e, 0.95, 0.85, 'grip'); M.ball(e, 1.4, 'steel', 1.6);
    }

    // ---- fangs, and the feelers either side of them
    for (const s of [-1, 1]) {
      const j0 = at(17, s * 3.6, 0), j1 = at(22.5, s * (4.2 + jaw * 5), -7 + jaw * 3);
      M.mass(j0, j1, 4.9, 4, 'plate', 1.7);
      const tip = M.horn(j1, dir(b, 0.3 + jaw * 0.6, s * jaw * 0.7, -1), dir(b, -0.2, -s, -0.45), 16, 2.6, 'fang', 6, 1.8);
      if (lit > 2 && !K.shadow && f.tick % 9 < 5) M.ember({ ...tip, u: tip.u - (f.tick % 9) * 1.2 }, '#ff8ab8', 0.9);
      const p1 = at(21, s * 11, 3 + palp * 8), p2 = at(29 + M.wave(s, 0.5) * 0.6, s * 8.4, -6 + palp * 17 + M.wave(s + 2, 0.5) * 0.8);
      M.mass(at(11, s * 6.4, 0), p1, 2.3, 1.9, 'shell', 1.5); M.ball(p1, 1.9, 'band'); M.mass(p1, p2, 1.8, 0.7, 'plate', 1.6);
    }

    // ---- the crown: seven thorns, the middle ones tallest, swept back
    const thorns = [];
    for (let i = -3; i <= 3; i++) {
      const s = i / 3, tall = 22 - Math.abs(i) * 3.6 - (i === 2 ? 5 : 0), root = at(7.5 - Math.abs(s) * 4, s * 7, 8.6 - Math.abs(s) * 2.4);
      thorns.push([M.horn(root, dir(b, -0.2, s * 0.75, 1), dir(b, -1, s * 0.5, 0.35), tall, 1.9, 'band', 5, 1.7), root, s]);
    }
    M.flush();

    // ---- details
    // polish along the plates and a seam down the middle
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M.line(at(3.4 - i * 5.4, s * 4, 8 - i), at(1.4 - i * 5.8, s * 10, 4.4), R.shell[i ? 5 : 6], 2, true);
    M.line(at(8, 0, 13), at(-6, 0, 10), R.shell[0], 3, true);
    // spines along the thighs, bristles on the shins
    for (let i = 0; i < 8; i++) {
      const [hp, kn, ft] = J['l' + i].map(M.L), o = M.norm(M.sub(kn, hp));
      for (let q = 0; q < 5; q++) M.hair(M.add(M.mix(hp, kn, 0.3 + q * 0.13), { x: 0, y: 0, u: 1 }, 2.6), M.add(M.add(Z, o, 0.6), { x: 0, y: 0, u: 1 }), 2.4 + (q % 2) * 1.6, R.band, 0.35, 1, 0, 1.4);
      if (!((i === 0 && m.legR) || (i === 4 && m.legL))) for (let q = 0; q < 5; q++) M.hair(M.mix(kn, ft, 0.16 + q * 0.11), M.add(M.add(Z, o, 1), { x: drag.x * 0.5, y: drag.y * 0.5, u: -0.2 }), 2.6, R.hair, 0.3 + q * 0.1, 1, 0.1, 1.2);
    }
    // the mark on her back: a long-waisted hourglass that fills with venom
    const back = (x, y) => A(x, y, 21.4 - Math.abs(y) * Math.abs(y) * 0.045 - Math.max(0, x - 4) * Math.max(0, x - 4) * 0.055 - Math.max(0, -x - 2) * 0.28);
    const rose = lit ? R.rose : R.sac;
    for (let x = 12; x > -15; x -= 0.42) {
      const u = (x + 1) / 13, w = Math.max(0.5, Math.abs(u) * 6.4 - (Math.abs(u) > 0.82 ? (Math.abs(u) - 0.82) * 34 : 0));
      for (let y = -w; y <= w; y += 0.7) {
        const e = w - Math.abs(y), t = lit ? (e < 1 ? 1 : e < 2 ? 2 : lit > 3 || M.wave(Math.round(x), 0.4) > 0.5 - lit * 0.25 ? 3 : 2) : e < 1 ? 2 : 4;
        M.dot(back(x, y), rose[t], 5);
      }
    }
    if (lit && M.seen(back(0, 0), 5) && !K.shadow) { M.glow(back(8, 0), 8, 0.1 + lit * 0.05, K.C.glow); M.glow(back(-9, 0), 8, 0.1 + lit * 0.05, K.C.glow); }

    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (const d of [0, 0.7]) {
      const x = 11 - i * 4, p = y => A(x - y * 0.35 - d, s * y, 2.4 + Math.sqrt(Math.max(0, 19 * 19 - y * y - Math.max(0, x - 4) * 14)));
      for (let y = 8; y < 16; y += 2) M.line(p(y), p(y + 2), R.sac[d ? 5 : 0], 3, true);
    }

    // the windings: bands of silk wound round and round, crossing over each other, with loose ends
    if (wound > 0.3) {
      for (let i = 0; i < 15; i++) {
        const x0 = 5 - i * 2.1, tw = (i % 2 ? 1 : -1) * (2 + hash2(i, 4) * 5), r = x0 > -10 ? 20 : 20 - (-10 - x0) * 0.72, n = 34, band = [R.silk[1], R.silk[i % 4 ? 4 : 5], R.silk[3], R.silk[2]];
        for (let w = 0; w < 4; w++) {
          let last = null;
          for (let q = 0; q <= n; q++) {
            const an = q / n * TAU, p = A(x0 - 3 - w * 0.9 + Math.cos(an) * tw, Math.cos(an) * r, Math.sin(an) * r - 1.6);
            if (last && Math.sin(an) < 0.4 + i * 0.05) M.line(last, p, i % 3 === 1 && w === 1 ? R.silk[6] || R.silk[5] : band[w], 3, true);
            last = p;
          }
        }
      }
      for (let i = 0; i < 12; i++) { const an = -0.4 + hash2(i, 7) * 4, p = A(2 - hash2(i, 2) * 26, Math.cos(an) * 17, -3 - Math.abs(Math.sin(an)) * 12); M.hair(p, { x: drag.x + M.wave(i, 0.25) * 0.15, y: drag.y, u: -1 }, 8 + hash2(i, 9) * 12, R.lace, 0.3 + hash2(i, 5) * 0.4, 1, 0.12, 2.4); }
      // threads tied round each hilt
      for (const [x, y, z, dx, dy, dz, len] of blades) { const p = A(x, y, z - 5), d = dir(a, dx, dy, dz), h = M.add(p, d, len * 0.64); for (const s of [-1, 1]) M.line(M.add(h, d, 2), A(x - 7, y + s * 9, z - 2), R.lace[1], 2.4); M.hair(M.add(h, d, 3), { x: drag.x + M.wave(x, 0.3) * 0.2, y: drag.y, u: -1 }, 9, R.lace, 0.4, 1, 0.1, 2); }
    }
    // bristles round the abdomen, standing up when she is roused
    for (let i = 0; i < 56; i++) {
      const h = hash2(i, 2, 3), t = i / 56 * TAU * 3, x = 12 - (i / 56) * 14, r = x > 4 ? 19 - (x - 4) * 0.7 : 19.4;
      if (Math.sin(t) < -0.1) continue;
      const nr = M.add(M.add(Z, a.S, Math.cos(t)), a.U, Math.sin(t));
      M.hair(M.add(A(x, 0, 2.4), M.norm(nr), r), M.add(M.add(nr, a.F, -0.9 + J.ca * 0.9), { x: drag.x * 0.4, y: drag.y * 0.4, u: M.wave(i) * 0.06 }), 4 * (0.6 + h * 0.8) * (1 + J.ca * 0.6), R.hair, 0.3 + h * 0.6, 1, 0.05, 1.2);
    }

    // ---- eyes: two that look at you, and six that never look anywhere else
    const face = M.face(b.F);
    for (const [x, y, z, big] of [[25, -3.4, 4.4, 1], [25, 3.4, 4.4, 1], [23, -7.4, 4.6], [23, 7.4, 4.6], [21, -3.4, 10.4], [21, 3.4, 10.4], [17, -8.2, 9.4], [17, 8.2, 9.4]]) {
      const p = at(x, y, z);
      if (m.dark) { if (face > 0) M.dot(p, R.shell[6], 3); continue; }
      if (big) {
        if (face < -0.02) continue;
        for (let ex = -2; ex <= 2; ex++) for (let ey = -2; ey <= 1; ey++) M.dot(M.add(M.add(p, b.S, ex), b.U, ey), R.shell[0], 4);
        M.eye(p, b.F, 3, 3.6, 0.42); M.eye({ ...p, u: p.u - 1 }, b.F, 2, 2, 0.1);
        M.dot({ ...p, u: p.u + 1 }, K.C.glintP, 3.4);
      } else if (M.face(dir(b, 0.6, y * 0.1, 0.7)) > 0.05 && M.dot(p, K.C.eye2P, 3)) { M.dot({ ...p, x: p.x + 1 }, K.C.eye2P, 3); M.glow(p, 2, 0.22, K.C.glow); }
    }
    // the needles catch the light
    for (const [ft, kn, front] of tips) {
      M.line(M.mix(kn, ft, 0.3), M.mix(kn, ft, front ? 0.95 : 0.8), R.shell[front ? R.shell.length - 1 : 5], 0.9, true);
      if (front) { M.dot(M.mix(ft, kn, 0.03), R.band[4], 2); if (lit > 2 && !K.shadow) M.glow(M.mix(ft, kn, 0.06), 2.6, 0.3, K.C.glow); }
    }

    // ---- the veil: lace hung from the tips of the crown, over her back and down either side
    if (!m.bare) {
      const blow = i => M.wave(i, 0.22) * 0.1;
      const edge = thorns.map(([tip, , s], i) => {
        // each length: from the thorn's tip, back and down
        const pts = [tip], d0 = dir(b, -0.8, s * 0.8, 0.05);
        let p = tip, d = d0;
        const n = 12 - Math.round(Math.abs(s) * 2);
        for (let q = 0; q < n; q++) {
          p = M.add(p, d, 3.6);
          d = M.norm({ x: d.x + drag.x * 0.16 + blow(i + q * 0.4), y: d.y + drag.y * 0.16, u: d.u - 0.17 });
          // it lies on her, not through her
          const over = M.sub(p, O), along = over.x * b.F.x + over.y * b.F.y + over.u * b.F.u;
          if (along > -12 && Math.abs(s) < 0.5) { const top = at(along, 0, 12); if (p.u < top.u) p = { ...p, u: top.u }; }
          pts.push(p);
        }
        return pts;
      });
      // the net: thin as mist (every other pixel), with a diamond mesh over it and torn in places
      const gauze = (p, c) => { const q = M.Q(p), x = Math.floor(q.x), y = Math.floor(q.y); if ((x + y) & 1) M.dot(p, c, 5); };
      for (let i = 1; i < edge.length; i++) {
        const L = edge[i - 1], P = edge[i], n = Math.min(P.length, L.length), torn = q => q > 2 && hash2(i, q, 31) < 0.16;
        for (let q = 1; q < n; q++) {
          if (torn(q)) continue;
          for (let u = 0; u < 1; u += 0.07) for (let v = 0; v < 1; v += 0.2) gauze(M.mix(M.mix(L[q - 1], P[q - 1], u), M.mix(L[q], P[q], u), v), R.lace[q < n - 2 ? 0 : 1]);
        }
        for (let q = 1; q < n; q++) {
          if (torn(q)) continue;
          const t = (q2, u) => M.mix(L[q2], P[q2], u), c = R.lace[q > n - 3 ? 3 : 1];
          M.line(t(q - 1, 0), t(q, 0.5), c, 6); M.line(t(q - 1, 1), t(q, 0.5), c, 6); M.line(t(q - 1, 0.5), t(q, 0), c, 6); M.line(t(q - 1, 0.5), t(q, 1), c, 6);
          M.dot(t(q, 0.5), R.lace[q % 2 ? 3 : 4], 6);
        }
        // a scalloped hem
        const e = n - 1; let last = L[e];
        for (let s = 1; s <= 6; s++) { const u = s / 6, p = M.add(M.mix(L[e], P[e], u), { x: 0, y: 0, u: -1 }, Math.abs(Math.sin(u * Math.PI * 2)) * 2.6); M.line(last, p, R.lace[4], 6); last = p; }
      }
      for (let i = 0; i < edge.length; i++) {
        const P = edge[i];
        for (let q = 1; q < P.length; q++) if (q < 3 || q % 2) M.line(P[q - 1], P[q], R.lace[q < 3 ? 4 : 3], 6);
        M.hair(P[P.length - 1], { x: drag.x * 1.2 + blow(i) * 2, y: drag.y, u: -1 }, 5 + hash2(i, 3) * 7, R.lace, 0.5, 1, 0.1, 5);
      }
    }
  },
};
