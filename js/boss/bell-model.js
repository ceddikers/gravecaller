'use strict';
// The Bell Warden: how he looks. He kept the bell of a chapel that is under water now, and still
// rings the hours for it. He is as broad as he is tall: a drowned body swollen inside rotting
// vestments, with pieces of broken bell riveted on for armour. The oak beam his bell used to hang from
// lies across his shoulders like a yoke. His helm is a little belfry, with a steep shingled roof, and
// cold light comes out between its slats. Weed hangs from under it like a beard.
//
// The bell is on a chain that runs through his right hand and back to a drum at his left hip. How much
// chain he has let out is how far he can reach, so the chain is always drawn at its real length.
//
// How he fights, and his shadow, are in boss/bell.js.
//
// What paint() reads from opts.m:  bell (where the crown of his bell is: a point in the room), mouth
// (the way its mouth faces), ring (how hard it is ringing, 0 to 1), away (the bell isn't in this
// picture), worn (it is on his left arm), clapper (it is in his right hand), hood (it is over his head),
// crack, bare (his helm is broken), jam (the drum is broken), hot (the light in him, 0 to 1), dark (1:
// it has gone out), chainTo (where the chain goes when the bell is away)

const BELL_H = 27, BELL_R = 15.5;   // the bell, in art pixels: crown to mouth, and across the mouth (half)

KITS.bell = {
  name: 'The Bell Warden', gate: 'Drowned Chapel',
  box: [150, 164, 74], tilt: 0.5, burn: 1.3, flash: 0.22,
  rig: (x, y, a) => new Brute(KITS.bell.spec, x, y, a),
  spec: {
    hip: 34, spine: 29, neckF: 5.5, neckU: 4, headF: 2.4, headU: 5.5, shW: 18, shU: 3.4, hipW: 7.6, stance: 12,
    thigh: 16, shin: 16, upper: 18, fore: 18, lieH: 13, bob: 0.7, sway: 0.05, rate: 12, level: 0.8, knee: 1.2, ankle: 2.6, upright: 0.985,
    gait: { stride: 40, ext: 0.1, duty: 0.66, lift: 4, prompt: 1 },
    pose: { ...BRUTE_POSE, crouch: 1, lean: 0.24, hR: { f: 10, s: 22, u: -24 }, hL: { f: 8, s: -22, u: -24 } },
  },
  pal: {
    bronze: [['#120806', '#2c160c', '#523012', '#825420', '#b98436', '#e8c064', '#fff2b0'], 'iron', 6],
    verd: [['#06100f', '#10292a', '#1f4a47', '#377066', '#63a088', '#a6d4ae', '#eafadc'], 'iron', 2],
    iron: [['#06070b', '#12161d', '#252c36', '#414b58', '#6c7a86', '#a8b8be', '#eaf4f2'], 'iron', 6],
    cloth: [['#07070e', '#10131f', '#1b2233', '#2a364c', '#42536a', '#6c8090'], 'body', 4],
    red: [['#12060c', '#2a0c16', '#481622', '#6c2730', '#964642', '#c67c62'], 'veil', 4],
    trim: [['#2a1a0a', '#5e4016', '#9c7228', '#d8ac4c', '#fbe69a'], 'bone', 2],
    wood: [['#0c0807', '#1e1410', '#36251b', '#54402c', '#7a6244', '#a88e66'], 'body', 4],
    skin: [['#12181c', '#26343a', '#41565a', '#64807c', '#90aca0', '#c8dcc8'], 'bone', 5],
    roof: [['#06080e', '#111826', '#1e2a3c', '#304156', '#4a6074', '#7692a0', '#b4ccd0'], 'iron', 2],
    weed: [['#050d0b', '#0c211a', '#173c2a', '#2c6040', '#54905a'], 'veil', 1],
    shell: [['#3a3a38', '#6e6c62', '#a8a490', '#dcd8c0', '#ffffee'], 'bone', 2],
    void: [['#010204', '#020508', '#040a0e'], 'body', 9],
    lamp: [['#0c5c58', '#2cc0a4', '#9cffdc', '#f4fff8'], 'fire', 9],
  },
  light: { eye: '#eafff8', glow: '#3cf0c0', hot: '#a8ffe4' },

  paint(M, J, K, f) {
    const R = K.R, V_ = KITS.bell, q = f.m, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const out = q.dark || 0, way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const hR = M.L(J.aR[2]), hL = M.L(J.aL[2]);

    // ---- legs like posts, in greaves made from pieces of bell
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, tF = way(b.F, 1, b.S, sd * 0.4), [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, { F: tF, U: b.U }, 7.5, 2.6), o = { x: b.S.x * sd, y: b.S.y * sd, u: b.S.u * sd };
      const shin = M.norm(M.sub(an, kn)), fr = M.norm(M.add(b.F, shin, -(b.F.x * shin.x + b.F.y * shin.y + b.F.u * shin.u)));
      M.mass(hp, kn, 8, 6, 'cloth', 0.6);
      M.mass(kn, an, 5.2, 4.8, 'iron', 0.8);
      // the greave flares at the foot, like the lip of a bell
      M.mass(M.add(M.mix(kn, an, 0.08), fr, 1.4), M.add(M.mix(kn, an, 0.7), fr, 1.2), 5, 5.2, 'verd'); M.mass(M.add(M.mix(kn, an, 0.74), fr, 0.8), M.add(M.mix(kn, an, 0.95), fr, 0.6), 5.6, 6.2, 'bronze', 1.3);
      M.mass(M.add(M.add(kn, fr, 3), o, -2), M.add(M.add(kn, fr, 3), o, 2), 4, 4, 'verd', 1.1); M.horn(M.add(kn, fr, 5.6), way(fr, 1, up, -0.2), up, 4, 1.7, 'bronze', 2, 1.3);
      M.mass(an, toe, 4.4, 2.9, 'iron', 0.8);
      // three plates over the foot, the last with a turned-up lip
      for (let n = 0; n < 3; n++) { const t = M.add(M.mix(an, toe, 0.3 + n * 0.36), up, 1.7 - n * 0.7), w = 3.4 - n * 0.4, sx = M.norm(M.cross(tF, up)); M.mass(M.add(t, sx, -w * 0.6), M.add(t, sx, w * 0.6), 2.9 - n * 0.35, 2.9 - n * 0.35, n === 1 ? 'verd' : 'bronze', 0.8); }
      M.horn(M.add(toe, tF, 1.6), way(tF, 1, up, 0.5), up, 3.6, 1.5, 'bronze', 2, 1.3);
      if (i) for (const [t, s] of [[0.3, 1.8], [0.44, 1.2], [0.36, 0.8]]) M.ball(M.add(M.add(M.mix(kn, an, t), fr, 5.4), o, s * 1.6), s * 0.7, 'shell');
    }

    // ---- vestments: rings from the waist to a torn, heavy hem, open at the front
    const N = 18, ROWS = 5, g = [];
    for (let r = 0; r < ROWS; r++) {
      const t = r / (ROWS - 1), row = [];
      for (let i = 0; i <= N; i++) {
        const a = 0.34 + i / N * (TAU - 0.68), fold = Math.cos(a * 8) * (0.4 + t * 1.2), rad = 13 + t * 5.4 + fold;
        const p = m.at(O, Math.cos(a) * rad * 0.86, Math.sin(a) * rad * 1.08, 5), z = M.add(p, { x: drag.x * 8 * t * t + M.wave(i * 0.7, 0.14) * t, y: drag.y * 8 * t * t, u: -24 * t });
        if (r === ROWS - 1) z.u += (i % 2 ? 2.4 : -0.6) + hash2(i, 5, 2) * 3;
        z.u = Math.max(MO.floor + 0.6, z.u);
        row.push({ p: z, b: Math.cos(a * 8) * 0.15 * (0.4 + t) + 0.06 });
      }
      g.push(row);
    }
    for (let r = 0; r < ROWS - 1; r++) for (let i = 0; i < N; i++) {
      const A = g[r], B = g[r + 1], hem = r === ROWS - 2;
      M.poly([A[i].p, A[i + 1].p, B[i + 1].p, B[i].p], i % 6 === 2 || i % 6 === 3 ? 'red' : 'cloth', { b: [A[i].b, A[i + 1].b, B[i + 1].b, B[i].b] });
      if (hem && i % 2) M.rod(M.mix(A[i].p, B[i].p, 0.7), M.mix(A[i + 1].p, B[i + 1].p, 0.7), 'trim', 0.45 + (i % 3) * 0.12, 0.8);
    }
    // a stole hanging down the front of him, worn through
    for (const sd of [-1, 1]) {
      const top = c.at(chest, 14, sd * 5, 3), mid = m.at(belly, 21.4, sd * 4.6, -3), low = M.add(m.at(O, 17.4, sd * 4, -6), { x: drag.x * 5, y: drag.y * 5, u: sd > 0 ? -9 : -4 }), w = 2.3;
      for (const [p, e] of [[top, mid], [mid, low]]) {
        M.poly([M.add(p, b.S, -w), M.add(p, b.S, w), M.add(e, b.S, w), M.add(e, b.S, -w)], 'red', { b: sd < 0 ? 0.2 : 0.08, z: 1 });
        for (const s of [-w, w]) M.rod(M.add(p, b.S, s), M.add(e, b.S, s), 'trim', 0.62, 1.6);
      }
      M.poly([M.add(low, b.S, -w - 0.6), M.add(low, b.S, w + 0.6), M.add(M.add(low, b.S, w * 0.4), up, -4)], 'trim', { b: 0.1, z: 1.4 });
    }

    // ---- the body: a barrel under wet cloth, with one long shard of bell across it
    M.mass(m.at(O, 0, -3, 3), m.at(O, 0, 3, 3), 10.4, 10.4, 'cloth', 0.6);
    M.mass(m.at(O, 4, 0, 6), m.at(belly, 6.5, 0, 0), 12.5, 14.5, 'cloth', 0.7);
    M.mass(m.at(belly, -3, -4, 0), m.at(belly, -3, 4, 0), 12, 12, 'cloth', 0.6);
    M.mass(c.at(belly, 3, 0, 3), c.at(chest, 1, 0, -1), 14, 14.5, 'cloth', 0.7);
    M.mass(c.at(chest, -8, -5, 1), c.at(chest, -8, 5, 1), 10.5, 10.5, 'cloth', 0.6);
    M.mass(c.at(chest, -2, -9, 3), c.at(chest, -2, 9, 3), 11, 11, 'cloth', 0.6);
    for (const sd of [-1, 1]) M.mass(c.at(chest, 8.4, sd * 4.5, 1), c.at(chest, 4, sd * 12, 3), 7, 6.8, sd > 0 ? 'verd' : 'bronze', 1.1);
    for (let k = 0; k < 4; k++) M.mass(c.at(belly, 15.6 - k * 0.2, -7 + k * 0.6, 3 - k * 4.4), c.at(belly, 15.6 - k * 0.2, 7 - k * 0.6, 3 - k * 4.4), 3.6, 3.6, k % 2 ? 'bronze' : 'verd', 1);
    for (let k = -2; k <= 2; k++) M.ball(c.at(chest, 14.6 - Math.abs(k) * 0.8, k * 3.6, -3), 1.1, 'trim', 1.4);
    // down his back: the rest of the stole, edged in gold, with shells growing over it
    {
      const pts = [c.at(chest, -19.4, 0, 6), c.at(chest, -20, 0, -4), m.at(belly, -16.6, 0, -3), m.at(O, -15.4, 0, 2)];
      for (let n = 0; n < 3; n++) {
        const a = pts[n], e = pts[n + 1], w0 = 5 - n * 0.5, w1 = 4.5 - n * 0.5;
        M.poly([M.add(a, c.S, -w0), M.add(a, c.S, w0), M.add(e, c.S, w1), M.add(e, c.S, -w1)], 'red', { b: 0.12, z: 1.2 });
        for (const k of [-1, 1]) M.rod(M.add(a, c.S, k * w0), M.add(e, c.S, k * w1), 'trim', 0.6, 2);
      }
      // a bell worked on it in gold thread
      const p = M.mix(pts[0], pts[1], 0.75), px = (x, y) => M.add(M.add(p, c.S, x), c.U, y);
      for (const [x0, y0, x1, y1] of [[-1, 3, 1, 3], [-2, 2, -2, -1], [2, 2, 2, -1], [-3, -2, 3, -2], [0, -3, 0, -4]]) M.rod(px(x0, y0), px(x1, y1), 'trim', 0.8, 2.4);
      for (const [x, y, z] of [[8, -5, 1.9], [10.4, -2.6, 1.4], [6.4, -8, 1.2], [9.6, -7.6, 1.5], [-9, 3, 1.6], [-11, 0.6, 1.2]]) M.ball(c.at(chest, -17.8, x, y), z, 'shell', 1.1);
    }
    // a girdle of chain, and keys
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; M.ball(m.at(O, Math.cos(a) * 15 + 1.5, Math.sin(a) * 14.4, 5 + (i % 2) * 0.8), 1.6, 'iron', i % 2 ? 1.4 : 0.8); }
    for (let k = 0; k < 3; k++) { const p = m.at(O, 11.4 - k * 1.8, 11.6 + k, 2.6), e = M.add(p, { x: drag.x * 3 + M.wave(k, 0.3) * 0.6, y: drag.y * 3, u: -7 - k * 2 }); M.rod(p, e, 'trim', 0.75, 1.6); M.ball(p, 1.3, 'trim', 1.3); M.rod(e, M.add(e, b.F, 2), 'trim', 0.75, 1.8); }

    // ---- the drum at his left hip, that the chain winds onto
    const drum = m.at(O, -6, -18, 6), dz = (q.turn || 0) * 1.2;
    M.mass(M.add(drum, m.S, -3.4), M.add(drum, m.S, 2.4), 4.2, 4.2, 'iron', 0.9);
    for (const s of [-4.6, 2.6]) {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU + dz, at = (aa, r) => m.at(M.add(drum, m.S, s), Math.cos(aa) * r, 0, Math.sin(aa) * r);
        if (q.jam && i > 7) continue;
        M.mass(at(a, 7.4), at(a + TAU / 12, 7.4), 1.15, 1.15, i % 3 ? 'wood' : 'iron', 1.1);
        if (i % 3 === 0) M.mass(at(a, 1), at(a, 7), 0.9, 0.9, 'wood');
        if (s < 0 && i % 2 === 0) M.ball(at(a, 8.8), 0.9, 'iron', 1.4);
      }
    }
    if (!q.jam) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + dz; M.ball(m.at(M.add(drum, m.S, -1 + (i % 2) * 1.6), Math.cos(a) * 5, 0, Math.sin(a) * 5), 1.4, 'iron', i % 2 ? 1.5 : 0.8); }

    // ---- the yoke: the beam his bell hung from, strapped across his shoulders, one end split off
    const yo = c.at(chest, -7, 0, 13.5), yS = way(c.S, 1, c.U, 0.06), yw = (s, fw = 0, u = 0) => M.add(M.add(M.add(yo, yS, s), c.F, fw), c.U, u);
    M.box(yw(-2), M.add(none, c.F, 4.2), M.add(none, yS, 27), M.add(none, c.U, 3.9), 'wood', 0.04);
    for (const s of [-24, -15, 15, 22]) M.box(yw(s), M.add(none, c.F, 4.8), M.add(none, yS, 1.5), M.add(none, c.U, 4.5), 'iron', 0.06);
    for (const [s, l] of [[25, 9], [25, 5]]) M.horn(yw(s, l === 9 ? 1.6 : -1.8, l === 9 ? 1.4 : -1.2), way(yS, 1, c.U, l === 9 ? 0.2 : -0.1), yS, l, 2.3, 'wood', 2, 0.6);
    for (const s of [-29.5]) { M.mass(yw(s, -3.4), yw(s, 3.4), 3.4, 3.4, 'iron', 1.2); M.ball(yw(s - 1.4), 2.6, 'bronze', 1.3); }
    for (const sd of [-1, 1]) M.mass(yw(sd * 9, 3.4, -1), c.at(chest, 13, sd * 9, -2), 1.8, 1.8, 'iron', 0.9);
    // loose ends of rope and chain hang from it, and swing
    const hangs = [[-26, 22], [-20, 13], [20, 17], [26, 12]].map(([s, l]) => { const p = yw(s, 0, -4); return [p, M.add(p, { x: drag.x * l * 0.5 + M.wave(s, 0.12) * 1.5, y: drag.y * l * 0.5, u: -l }), s]; });

    // ---- arms: swollen, wrapped in chain, with a shard of bell over each shoulder
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), o = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }, fore = M.norm(M.sub(ha, el)), arm = M.norm(M.sub(el, sh));
      M.mass(sh, el, 7.4, 5.6, 'skin', 0.8); M.mass(sh, M.mix(sh, el, 0.6), 8.2, 6.8, 'cloth', 0.6);
      M.mass(el, M.mix(el, ha, 0.7), 5.8, 6.6, 'skin', 0.9); M.mass(M.mix(el, ha, 0.6), ha, 6.4, 5, 'skin', 0.8);
      if (sd > 0) for (let i = 0; i < 3; i++) {
        // three turns of heavy chain round the right forearm, with skin between them
        const p = M.mix(el, ha, 0.2 + i * 0.27), sx = M.norm(M.cross(fore, up)), sy = M.cross(sx, fore), at = (a, t) => M.add(M.add(M.add(p, sx, Math.cos(a) * 6.5), sy, Math.sin(a) * 6.5), fore, t);
        for (let n = 0; n < 7; n++) { const a = n / 7 * TAU + i * 0.5; M.mass(at(a, n * 0.3), at(a + 0.52, n * 0.3 + 0.2), 1.75, 1.75, 'iron', 1.25); M.ball(at(a + 0.72, n * 0.3 + 0.25), 1.2, 'iron', 0.5); }
      } else { M.mass(M.mix(el, ha, 0.2), M.mix(el, ha, 0.82), 7.2, 7.6, 'verd', 1.1); M.mass(M.mix(el, ha, 0.84), M.mix(el, ha, 0.92), 8, 8, 'bronze', 1.3); }
      // a fist with four thick knuckles
      const fist = M.add(ha, fore, 2.6), kS = M.norm(M.cross(fore, c.U)), kU = M.cross(kS, fore);
      M.ball(fist, 5.6, 'skin', 0.9);
      for (let i = -1.5; i <= 1.5; i++) M.mass(M.add(M.add(fist, fore, 3), kU, i * 2.2), M.add(M.add(M.add(fist, fore, 2.2), kU, i * 2.2), kS, -sd * 4), 2, 1.8, 'skin', 1.1);
      // shoulder: one great curved piece, with the bell's bands still on it
      for (let n = 0; n < 3; n++) {
        const p = M.add(M.add(sh, o, 0.6 + n * 2.2), c.U, 4.8 - n * 4.4), r = 8.4 + n * 0.9;
        M.mass(M.add(p, c.F, -5), M.add(p, c.F, 5), r, r, n === 1 ? 'verd' : 'bronze', 0.8);
      }
      const lip = M.add(M.add(sh, o, 11.4), c.U, -10.4);
      M.mass(M.add(M.add(lip, c.F, -10), o, -4), lip, 1.9, 2.4, 'bronze', 1.5); M.mass(lip, M.add(M.add(lip, c.F, 10), o, -4), 2.4, 1.9, 'bronze', 1.5);
      for (const z of [-5, 0, 5]) M.ball(M.add(M.add(M.add(sh, o, 12.6), c.F, z), c.U, -1.6), 1.15, 'trim', 1.5);
      if (sd < 0) for (const [z, u, s] of [[4, 8, 2], [1.4, 10.6, 1.5], [6, 5, 1.4], [-2, 9.8, 1.2]]) M.ball(M.add(M.add(M.add(sh, o, 6), c.F, z), c.U, u), s, 'shell', 1.1);
    }

    // ---- the helm: a belfry. Four posts, dark inside, three slats across each side, a steep roof
    const HS = 1.12, H = (fw, s, u) => h.at(head, fw * HS, s * HS, u * HS);
    M.mass(c.at(M.L(J.neck), -1, 0, -3), H(0, 0, -6), 7, 6, 'cloth', 0.6);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M.mass(H(Math.cos(a) * 6.6, Math.sin(a) * 6.8, -6.6), H(Math.cos(a + 0.52) * 6.6, Math.sin(a + 0.52) * 6.8, -6.6), 1.9, 1.9, 'bronze', 1.3); }
    M.box(H(0, 0, 0), M.add(none, h.F, 5.1 * HS), M.add(none, h.S, 5.3 * HS), M.add(none, h.U, 6 * HS), 'void');
    for (const fw of [-1, 1]) for (const s of [-1, 1]) if (!(q.bare && fw > 0 && s > 0)) M.mass(H(fw * 5.5, s * 5.7, -6), H(fw * 5.5, s * 5.7, 6), 1.5, 1.5, 'iron', 1.3);
    for (let n = 0; n < 3; n++) {
      const u0 = -3.6 + n * 3.5, broke = q.bare && n > 0;
      for (const s of [-1, 1]) {
        // each slat slopes outward and down
        if (!(broke && s > 0)) M.poly([H(5.2, 0, u0 + 1.5), H(5.2, s * 5.6, u0 + 1.5), H(7, s * 5.6, u0 - 0.5), H(7, 0, u0 - 0.5)], 'verd', { b: [0.16, 0.06, 0.2, 0.28] });
        M.poly([H(-4.6, s * 5.4, u0 + 1.5), H(4.6, s * 5.4, u0 + 1.5), H(4.6, s * 7.2, u0 - 0.5), H(-4.6, s * 7.2, u0 - 0.5)], 'verd', { b: [0.02, 0.1, 0.24, 0.14] });
      }
      M.poly([H(-5.2, -5.4, u0 + 1.5), H(-5.2, 5.4, u0 + 1.5), H(-7, 5.4, u0 - 0.5), H(-7, -5.4, u0 - 0.5)], 'verd', { b: 0.04 });
    }
    // the roof: four sides in courses of shingle, bent over at the top
    const peak = H(-3.4, 1.2, 25), eave = (i, t) => { const a = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4], w = 1 - t; return M.mix(H(a[0] * 8.8, a[1] * 9, 5.4), peak, 1 - Math.pow(w, 1.15)); };
    if (!q.hood) for (let i = 0; i < 4; i++) for (let n = 0; n < 5; n++) {
      const t0 = n / 5, t1 = (n + 1) / 5, a = eave(i, t0), z = eave(i + 1, t0), y = eave(i + 1, t1), x = eave(i, t1);
      // each course: shingles of slightly different tones, half a shingle along from the one below
      const cols = 6 - n, half = n % 2 ? 0.5 : 0;
      for (let k = 0; k < cols + half * 2; k++) {
        const k0 = clamp((k - half) / cols, 0, 1), k1 = clamp((k + 1 - half) / cols, 0, 1), tone = (hash2(k + n * 7, i, 6) - 0.5) * 0.2;
        if (k1 > k0) M.poly([M.mix(a, z, k0), M.mix(a, z, k1), M.mix(x, y, k1), M.mix(x, y, k0)], hash2(k, n, i + 3) < 0.28 ? 'verd' : 'roof', { b: [0.17 + tone, 0.17 + tone, tone - 0.12, tone - 0.12] });
      }
      M.mass(a, x, 0.75, 0.75, 'bronze', 1);
      if (!n) M.mass(a, z, 0.9, 0.9, 'bronze', 1.2);
    }
    if (!q.hood) { M.mass(peak, M.add(peak, h.U, 3), 1.1, 0.8, 'bronze', 1.4); M.ball(M.add(peak, h.U, 4), 1.7, 'trim', 1.4); }

    // ---- the bell, and the clapper
    if (q.clapper) V_.mace(M, hR, M.norm(M.D(J.w)));
    const held = !q.away && !q.worn && !q.hood && q.bell ? M.L(q.bell) : null;
    if (q.worn) {
      // on his left arm like a shield: his arm goes in at the mouth, and the crown points away from him
      const d = M.norm(M.D(J.v));
      V_.bell(M, M.add(hL, d, 22), M.sub(none, d), q.crack, true, 1.12);
    } else if (q.hood) V_.bell(M, M.add(head, up, 20), M.norm({ x: M.wave(1, 0.5) * 0.1, y: M.wave(2, 0.43) * 0.1, u: -1 }), q.crack, false, 1.12);
    else if (held) V_.bell(M, held, M.norm(q.mouth ? M.D(q.mouth) : { x: 0, y: 0, u: -1 }), q.crack, q.clapper);
    M.flush();

    // ---- what goes on last
    const chain = R.iron, dk = chain[0];
    for (const [a, e, s] of hangs) if (s === -20) M.line(a, e, R.wood[3], 2.5); else chainLinks(a, e, 0, 9, chain, dk);
    // from the drum, round behind him, to his hand, and on to the bell
    if (!q.jam && !q.worn) chainLinks(M.add(drum, m.U, 5), c.at(chest, -11, 4, 1), 5, 22, chain, dk);
    const to = q.chainTo ? M.L(q.chainTo) : held;
    if (to) { const d = Math.hypot(to.x - hR.x, to.y - hR.y, to.u - hR.u); chainLinks(hR, to, q.taut ? 0 : Math.min(18, Math.max(0, 14 - d * 0.1)), Math.max(4, Math.round(d / 1.5)), chain, dk); }

    const RW = R.weed;
    for (let i = 0; i < 22; i++) {
      const s = (i / 21 - 0.5) * 12, p = H(5.6 - Math.abs(s) * 0.25, s, -7), lg = 10 + hash2(i, 3) * 11 - Math.abs(s) * 0.5;
      M.hair(p, { x: h.F.x * 0.3 + drag.x * 0.5 + M.wave(i, 0.12) * 0.12, y: h.F.y * 0.3 + drag.y * 0.5, u: -1 }, lg, RW, 0.25 + hash2(i, 8) * 0.7, i % 3 ? 1 : 2, 0.03, 3);
    }
    for (const [s, n] of [[-12, 6], [6, 5], [17, 4]]) for (let i = 0; i < n; i++) M.hair(yw(s + i * 1.3, 4.4, -1 - (i % 2)), { x: drag.x * 0.5 + c.F.x * 0.2, y: drag.y * 0.5 + c.F.y * 0.2, u: -1 }, 6 + hash2(i, s + 40) * 9, RW, 0.3 + hash2(i, 4) * 0.6, 1, 0.02, 2.5);
    // water runs off him
    if (!K.shadow) for (let k = 0; k < 6; k++) { const t = (f.tick * 0.07 + hash2(k, 2)) % 1, p = [g[4][2], g[4][8], g[4][13]][k % 3].p, w = k < 3 ? p : hangs[k % 4][1]; M.ember({ ...w, u: lerp(w.u, MO.floor, t * t) }, '#a8dcd8', 0.7); }

    if (out < 0.9 && !q.hood) {
      const C = K.C, k = 0.45 + (q.hot || 0) * 0.55, beat = 0.85 + M.wave(3, 0.3) * 0.15;
      // light through the slats: brightest low down, where he is looking
      for (const [d, at] of [[h.F, (s, u) => H(5.5, s, u)], [h.S, (s, u) => H(s, 5.6, u)], [M.sub(none, h.S), (s, u) => H(s, -5.6, u)]]) {
        if (M.face(d) < 0.05) continue;
        for (let n = 0; n < 3; n++) {
          const u = -5 + n * 3.5, w = n === 1 ? 4 : 3;
          for (let s = -w; s <= w; s += 0.8) {
            const v = k * beat * (1 - Math.abs(s) / 6) * (n === 1 ? 1.15 : 0.8) * (1 - out);
            M.dot(at(s, u), R.lamp[clamp(Math.floor(v * 4.2), 0, 3)], 2.6);
          }
        }
        M.glow(at(0, -1.5), 7, 0.22 * k * (1 - out), C.glow);
      }
      if (q.bare) { M.line(H(5.6, 1, 6), H(5.8, 5, -4), C.eyeP, 4); M.glow(H(6, 3, 1), 7, 0.35 * (1 - out), C.glow); }
      for (let k2 = 0; k2 < 3; k2++) { const t = (f.tick * 0.03 + k2 / 3) % 1, a = k2 * 2.1 + t * 4; M.ember(H(Math.cos(a) * 7, Math.sin(a) * 7, 2 + t * 18), C.hot, (1 - t) * 0.7 * (1 - out)); }
    }
  },

  // A bell from its crown p, its mouth toward d. empty: the clapper is gone.
  bell(M, p, d, crack, empty, k = 1) {
    const n0 = M.cross(d, { x: 0, y: 1, u: 0 }), s = M.norm(Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.cross(d, { x: 1, y: 0, u: 0 }) : n0), e = M.cross(d, s), Hh = BELL_H * k, Rr = BELL_R * k, N = 20;
    const at = (t, a, r) => M.add(M.add(M.add(p, d, t), s, Math.cos(a) * r), e, Math.sin(a) * r);
    // its outline: shoulder, long waist, flaring lip
    const prof = [[0, 0.3], [0.06, 0.5], [0.2, 0.6], [0.45, 0.66], [0.68, 0.74], [0.84, 0.86], [0.95, 0.99], [1, 1]];
    for (let r = 0; r < prof.length - 1; r++) {
      const [t0, r0] = prof[r], [t1, r1] = prof[r + 1], band = r === 1 || r === 4 || r === 6;
      for (let i = 0; i < N; i++) {
        const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, run = hash2(i >> 1, 11), green = r < 6 && !band && run < 0.62 || (r === 4 || r === 6) && run < 0.3;
        if (crack && r > 3 && (i === 3 || (i === 4 && r > 4))) continue;
        M.poly([at(t0 * Hh, a0, r0 * Rr), at(t0 * Hh, a1, r0 * Rr), at(t1 * Hh, a1, r1 * Rr), at(t1 * Hh, a0, r1 * Rr)], green ? 'verd' : 'bronze', { b: band ? 0.16 : 0 });
      }
    }
    // inside it: dark, and set back a little so that the lip has an edge
    for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU;
      M.poly([at(Hh * 0.97, a0, Rr * 0.86), at(Hh * 0.97, a1, Rr * 0.86), at(Hh * 0.3, 0, 0)], 'void', { self: true, b: 0.5 });
      M.poly([at(Hh, a0, Rr), at(Hh, a1, Rr), at(Hh * 0.97, a1, Rr * 0.86), at(Hh * 0.97, a0, Rr * 0.86)], 'bronze', { b: 0.26 });
    }
    M.ball(M.add(p, d, 1), 4.6 * k, 'bronze', 1.2);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) M.mass(at(-1, a, 3 * k), at(-5 * k, a, 1.4 * k), 1.4 * k, 1.2 * k, 'iron', 1.2);
    M.mass(M.add(p, d, -5 * k), M.add(p, d, -7 * k), 2 * k, 1.5 * k, 'iron', 1.3);
    if (!empty) { const w = M.wave(6, 0.5) * 2, t = at(Hh * 0.98, 0.6, w); M.mass(M.add(p, d, Hh * 0.4), t, 1.2 * k, 1.5 * k, 'iron'); M.ball(M.add(t, d, 1), 3.4 * k, 'iron', 1.3); }
  },

  // The clapper, used as a mace: hand, and the way it points.
  mace(M, hand, d) {
    const at = t => M.add(hand, d, t), n0 = M.cross(d, { x: 0, y: 0, u: 1 }), s = M.norm(Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? { x: 1, y: 0, u: 0 } : n0), e = M.cross(d, s);
    M.mass(at(-12), at(30), 1.9, 2.6, 'iron', 1.1); M.ball(at(-13), 3, 'bronze', 1.3);
    for (const t of [-6, -2, 2, 6]) M.ball(at(t), 2.5, 'wood', 0.6);
    M.mass(at(28), at(37), 4.6, 8, 'iron', 1.15); M.ball(at(40), 8.2, 'iron', 1.25); M.mass(at(45), at(52), 4.4, 2.6, 'iron', 1.2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, p = r => M.add(M.add(at(38), s, Math.cos(a) * r), e, Math.sin(a) * r); M.ball(p(7.8), 1.4, i % 2 ? 'bronze' : 'verd', 1.3); }
  },
};

// The bell on its own, when it isn't near enough to him to be in his picture.
const LOOSE_BELL = {
  box: [50, 90, 56], tilt: 0.5, pal: KITS.bell.pal, light: KITS.bell.light, burn: 0.8,
  paint(M, J, K, f) { KITS.bell.bell(M, M.L(J.crown), M.norm(M.D(J.mouth)), f.m.crack, f.m.empty); M.flush(); },
};
