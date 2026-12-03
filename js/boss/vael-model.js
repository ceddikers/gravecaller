'use strict';
// Vael, the Oathless: how he looks. A death knight well over the hunter's height, long in the leg and
// narrow in the waist, in armour so black that only its edges show. There is nobody in it. Black iron
// ribs close over a hole torn in his breastplate, where something still smoulders. Under the heavy
// brow of the helm there is no face, only dark, two burning slits, and iron teeth standing up from the
// chin. One horn is whole and one is snapped. Black smoke comes off all of him.
//
// A dead sun hangs at his back: a black disc whose cracked rim barely glows, with seven broken swords
// round it, the oaths he broke. Each cut of his chain lights one of them, so the halo shows which
// finisher is coming. His greatsword, Vigil, lost its point long ago; the dark finishes it.
//
// How he fights is in boss/vael.js. His shadow is at the end of that file.
//
// What paint() reads from opts.m:  lit (how many halo swords burn), halo (0 hidden to 1 spread),
// fall (how many swords the halo has lost), two (a second sword), hot (the edge of Vigil, 0 to 1),
// runes (0 to 3), crack (the visor is broken), bare (the left gauntlet is gone), dark (0 lit, 1 gone
// out), sheath (Vigil is at his hip), plant (Vigil stands in the floor there), half (Vigil is snapped: only the hilt
// end is left in his hand; his shadow breaks it rather than kneel)

const V_EDGE = ['#141926', '#252d42', '#414d6a', '#7685a6', '#a4b2cc', '#4e2810'].map(PK);

KITS.vael = {
  name: 'Vael', gate: 'Hall of Broken Oaths',
  box: [118, 152, 54], tilt: 0.5, burn: 1.4, flash: 0.25,
  rig: (x, y, a) => new Brute(KITS.vael.spec, x, y, a),
  spec: {
    hip: 39.8, spine: 23, neckF: 1, neckU: 4.8, headF: 1.6, headU: 6.6, shW: 12.6, shU: 1.2, hipW: 4.8, stance: 7.6,
    thigh: 18.4, shin: 18.4, upper: 15, fore: 15, lieH: 9, bob: 0, sway: 0.001, rate: 15, level: 0.85, knee: 1.4, ankle: 2, upright: 0.992,
    gait: { stride: 46, ext: 0.1, duty: 0.6, lift: 4.6, lifts: [1, 0.22], prompt: 1 },
    pose: { ...BRUTE_POSE, crouch: 0, lean: 0.08, hR: { f: 5, s: 16, u: -18 }, hL: { f: 5, s: -15, u: -17 }, wy: 0.5, wp: -0.9 },
  },
  // Most of each ramp is close to black: only the last steps, where the light really catches, are pale.
  pal: {
    plate: [['#020205', '#05060b', '#090b12', '#0e111a', '#151a26', '#202636', '#353d50', '#76829a', '#e2eaf4'], 'iron', 6],
    helm: [['#030308', '#080a11', '#0f121b', '#181c28', '#252b3a', '#3a4356', '#687690', '#c2cedd', '#ffffff'], 'iron', 6],
    dark: [['#020204', '#040509', '#07080e', '#0b0d15', '#12151f', '#1c212e', '#323a4b', '#667188'], 'iron', 2],
    edge: [['#06070b', '#12141c', '#232734', '#3d4558', '#6b778e', '#b4c0d0', '#f4f8fc'], 'bone', 6],
    horn: [['#050406', '#0f0c0f', '#1d181c', '#342c31', '#5c5054', '#9a8e88', '#d8cec2'], 'bone', 6],
    mail: [['#020204', '#05060a', '#0a0b11', '#12141c', '#1e212c'], 'body', 3],
    cloak: [['#010103', '#040408', '#08080f', '#0e0e18', '#171725', '#26263a'], 'veil', 4],
    steel: [['#030407', '#0a0c13', '#151924', '#272e3e', '#4c586e', '#a4b2c6', '#ffffff'], 'iron', 6],
    sun: [['#2a1208', '#8a4412', '#f0a43a', '#fff0c0'], 'fire', 9],
    void: [['#010102', '#010103', '#030308'], 'body', 9],
    disc: [['#010102', '#010103', '#030308'], 'body', 9],
    grip: [['#080607', '#160f11', '#2a1d1f', '#463234'], 'body', 2],
  },
  light: { eye: '#ffeab0', glow: '#f08a2c', hot: '#ffd890' },

  paint(M, J, K, f) {
    const R = K.R, V_ = KITS.vael, q = f.m, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 };
    const out = q.dark || 0;                                   // how far the light in him has gone out
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    // a flat blade from p along d, its width along e: dark, with a thin edge
    const blade = (p, d, e, len, w, mat, sweep = 0, lit = 0.5) => {
      const mid = M.add(p, d, len * 0.5), tip = M.add(M.add(p, d, len), e, sweep);
      M.poly([M.add(p, e, -w), M.add(mid, e, -w * 0.85), tip, M.add(mid, e, w * 0.85), M.add(p, e, w)], mat, { b: [-0.1, -0.04, 0.1, 0.06, 0] });
      M.rod(M.add(p, e, w), M.add(mid, e, w * 0.85), 'edge', lit * 0.8, 0.8); M.rod(M.add(mid, e, w * 0.85), tip, 'edge', lit, 0.8);
      return tip;
    };

    // ---- legs: long, with blades at the knee and down the shin
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, tF = way(b.F, 1, b.S, sd * 0.36), [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, { F: tF, U: b.U }, 7, 1.7), o = { x: b.S.x * sd, y: b.S.y * sd, u: b.S.u * sd };
      const shin = M.norm(M.sub(an, kn)), fr = M.norm(M.add(b.F, shin, -(b.F.x * shin.x + b.F.y * shin.y + b.F.u * shin.u)));
      M.mass(hp, kn, 4.9, 3.2, 'mail', 0.4);
      // plates down the thigh, each over the next
      for (let n = 0; n < 3; n++) { const p = M.mix(hp, kn, 0.08 + n * 0.26); M.mass(M.add(p, fr, 1.3), M.add(M.mix(hp, kn, 0.36 + n * 0.24), fr, 1), 4.7 - n * 0.45, 3.5 - n * 0.3, n % 2 ? 'dark' : 'plate', 1.4); }
      M.mass(M.add(M.mix(hp, kn, 0.1), o, 2), M.add(M.mix(hp, kn, 0.6), o, 1), 2.8, 1.5, 'dark');
      M.mass(kn, an, 2.9, 2.3, 'dark'); M.mass(M.add(M.mix(kn, an, 0.12), fr, -1.5), M.add(M.mix(kn, an, 0.62), fr, -1), 3.4, 2.1, 'plate');
      M.mass(M.add(M.mix(kn, an, 0.06), fr, 1.4), M.add(M.mix(kn, an, 0.94), fr, 1.2), 2.6, 1.6, 'plate', 1.5);
      M.rod(M.add(M.mix(kn, an, 0.2), fr, 4), M.add(M.mix(kn, an, 0.88), fr, 3), 'edge', 0.6, 1);
      blade(M.add(M.mix(kn, an, 0.3), o, 1.8), way(o, 0.55, shin, -1), fr, 8.5, 1.1, 'dark', -1, 0.45);
      M.ball(M.add(kn, fr, 1.2), 3.3, 'plate', 1.5);
      M.horn(M.add(kn, fr, 2.6), way(fr, 0.8, shin, -1), M.sub(none, shin), 9, 1.7, 'plate', 3, 1.5);
      M.horn(M.add(M.add(kn, o, 2), fr, 0.4), way(o, 1, shin, -0.7), M.sub(none, shin), 5, 1.1, 'edge', 2);
      M.mass(M.mix(kn, an, 0.92), an, 2.5, 2.4, 'plate', 1.3);
      M.mass(an, toe, 2.5, 1.6, 'plate'); M.mass(M.add(an, up, 0.8), M.mix(an, toe, 0.6), 2, 1.3, 'dark', 1.3);
      M.horn(toe, way(tF, 1, up, 0.12), up, 5.4, 1.4, 'plate', 2, 1.5);
      M.horn(M.add(an, tF, -1.8), way(tF, -1, up, 0.5), up, 4.6, 1, 'edge', 2);
    }

    // ---- the cloak: black, hung off both shoulders, torn into long strips that end in smoke
    const COLS = 10, ROWS = 8, rows = [];
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS, row = [];
      for (let j = 0; j <= COLS; j++) {
        const s = j / COLS * 2 - 1, as = Math.abs(s), top = c.at(chest, -5.4 + as * 1.4, s * 13, 5.6 - as * as * 2);
        const wide = 1 + t * (0.42 + 0.12 * Math.abs(drag.x)), back = -(1.2 + t * 9 * (1 - as * 0.4));
        const fold = Math.sin(j * 1.9 + M.wave(j * 0.6, 0.16) * 1.2) * (0.6 + t * 1.8);
        const tear = r === ROWS ? (hash2(j, 4, 9) - 0.25) * 13 : 0, hang = Math.min(72, top.u - (MO.floor + 1.5));
        const p = {
          x: top.x + b.F.x * (back + fold) + b.S.x * s * 13 * (wide - 1) + drag.x * 17 * t * t + M.wave(j, 0.22) * t * 1.3,
          y: top.y + b.F.y * (back + fold) + b.S.y * s * 13 * (wide - 1) + drag.y * 17 * t * t,
          u: top.u - hang * Math.pow(t, 0.92) + tear + Math.max(0, Math.hypot(drag.x, drag.y) - 0.3) * 8 * t * t + drag.u * 9 * t * t,
        };
        p.u = Math.max(MO.floor + 0.8, p.u);
        row.push(p);
      }
      rows.push(row);
    }
    const strip = j => [5, 8, 7, 4, 8, 6, 8, 5, 8, 6][j];       // how far down each strip reaches
    for (let r = 0; r < ROWS; r++) for (let j = 0; j < COLS; j++) {
      if (r >= strip(j)) continue;
      const fo = i => Math.sin(i * 1.9 + M.wave(i * 0.6, 0.16) * 1.2) * 0.17 - r * 0.01, A = rows[r], B = rows[r + 1];
      // the last piece of a strip narrows to a rag
      if (r === strip(j) - 1) M.poly([A[j], A[j + 1], M.mix(B[j], B[j + 1], 0.3 + hash2(j, 6) * 0.4)], 'cloak', { b: [fo(j) + 0.12, fo(j + 1) + 0.12, 0.05] });
      else M.poly([A[j], A[j + 1], B[j + 1], B[j]], 'cloak', { b: [fo(j), fo(j + 1), fo(j + 1), fo(j)].map(v => v + 0.13) });
    }
    for (let j = 0; j < COLS; j++) M.mass(rows[0][j], rows[0][j + 1], 1.4, 1.4, j % 2 ? 'dark' : 'plate', 1.3);

    // ---- waist: narrow, ringed with plates, then long uneven blades over the hips
    M.mass(m.at(O, 0, -2, 0.6), m.at(O, 0, 2, 0.6), 5.2, 5.2, 'mail', 0.5);
    M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 4.6, 4.8, 'mail', 0.5);
    for (let k = 0; k < 5; k++) M.mass(m.at(O, 1.6, -1.6, 4.4 + k * 2), m.at(O, 1.6, 1.6, 4.4 + k * 2), 3.7 + k * 0.3, 3.7 + k * 0.3, k % 2 ? 'dark' : 'plate', 1.2);
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) {
      const a = 0.5 + k * 0.62, d = M.add(M.add(none, b.F, Math.cos(a)), b.S, sd * Math.sin(a)), e = { x: -d.y * sd, y: d.x * sd, u: 0 };
      const len = [12, 19, 15, 11][k] + (sd < 0 ? [2, -5, 3, 1][k] : 0);
      blade(M.add(m.at(O, 0, 0, 3.4), d, 4.9), way(up, -1, d, 0.26, drag, 0.35), e, len, 2.8, k % 2 ? 'dark' : 'plate', 0.8, 0.62);
    }
    // what is left of a tabard, front and back
    for (const fw of [1, -1]) for (const sd of [-1, 1]) {
      const p = m.at(O, fw * 5.6, sd * 1.5, 2.4), v = { x: drag.x * 8 + M.wave(sd + fw, 0.2), y: drag.y * 8, u: -(sd > 0 ? 27 : 20) }, e = M.add(M.add(p, v), b.F, fw * 2);
      e.u = Math.max(MO.floor + 1, e.u);
      M.poly([M.add(p, b.S, -1.7), M.add(p, b.S, 1.7), M.add(M.mix(p, e, 0.6), b.S, 1.6), e, M.add(M.mix(p, e, 0.6), b.S, -1.2)], 'cloak', { b: sd > 0 ? 0.16 : 0.06 });
    }
    for (let k = -2; k <= 2; k++) M.ball(m.at(O, 5 - Math.abs(k) * 0.8, k * 2, 3.4), 1.3, k ? 'dark' : 'edge', 1.3);

    // ---- chest: wide above, narrow below, with a hole torn in it and black ribs closing over the hole
    for (const sd of [-1, 1]) {
      M.mass(c.at(belly, 0, sd * 1.8, 1.4), c.at(chest, 0, sd * 5.4, -1), 4.8, 7, 'plate');
      M.mass(c.at(belly, -1.6, sd * 4.4, 4), c.at(chest, -1, sd * 9.4, 1), 2.2, 4, 'dark');
    }
    M.mass(c.at(chest, -0.8, -5, 3.6), c.at(chest, -0.8, 5, 3.6), 5, 5, 'dark');
    M.mass(c.at(chest, 3.9, 0, -1), c.at(chest, 3.2, 0, -7.4), 5, 3.6, 'void', 0);
    for (const sd of [-1, 1]) {
      // the breastplates sweep up to a point at each shoulder
      M.mass(c.at(chest, 6.6, sd * 1.6, 1.4), c.at(chest, 4, sd * 9.4, 4.6), 1.5, 2.1, 'plate', 1.5);
      M.horn(c.at(chest, 4, sd * 9, 4.8), way(c.S, sd * 0.7, c.U, 1), c.U, 6, 1.5, 'plate', 2, 1.5);
      for (let n = 0; n < 3; n++) {
        const z = -1.4 - n * 3.1, w = 7.6 - n * 1.3;
        M.mass(c.at(chest, 1.6, sd * (w + 0.8), z + 1), c.at(chest, 6.8, sd * w * 0.62, z - 0.2), 1.1, 1.1, 'plate', 1.5);
        const tip = c.at(chest, 9, sd * (1.1 + (n === 1 ? 0.6 : 0)), z - 2);
        M.mass(c.at(chest, 6.8, sd * w * 0.62, z - 0.2), tip, 1.1, 0.5, 'edge', 1.1);
        M.rod(M.add(c.at(chest, 2.6, sd * (w + 0.9), z + 1.6), c.F, 0.6), c.at(chest, 8, sd * w * 0.62, z + 0.4), 'edge', sd < 0 ? 0.62 : 0.5, 1.4); M.rod(c.at(chest, 8, sd * w * 0.62, z + 0.4), tip, 'edge', sd < 0 ? 0.78 : 0.66, 1.4);
      }
    }
    M.mass(c.at(chest, 7.4, 0, 2.8), c.at(chest, 7.2, 0, 0.6), 1.6, 0.6, 'plate', 1.5);
    // a torn collar, high behind the head and low in front
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 4.5 + Math.PI, p = c.at(chest, Math.cos(a) * 6 + 0.4, Math.sin(a) * 7, 5.2), far = 1 - Math.abs(i - 4) * 0.16;
      M.horn(p, way(c.U, 1, M.sub(p, c.at(chest, 0.6, 0, 5.2)), 0.07), c.U, (i % 2 ? 9 : 6) * far + 1, 1.9, i % 2 ? 'plate' : 'dark', 2);
    }

    // ---- arms, ending in claws
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), o = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }, fore = M.norm(M.sub(ha, el)), bare = sd < 0 && q.bare, arm = M.norm(M.sub(el, sh));
      M.mass(sh, el, 3.6, 2.6, 'mail', 0.5); M.mass(M.mix(sh, el, 0.35), M.mix(sh, el, 0.75), 3.9, 3.2, 'plate'); M.mass(M.mix(sh, el, 0.66), el, 3.4, 2.7, 'dark', 1.3);
      M.ball(el, 2.9, 'plate', 1.3); M.horn(M.add(el, arm, 1), way(arm, 1, fore, -0.9, o, 0.3), M.sub(none, fore), 8.5, 1.5, 'plate', 3, 1.5);
      if (bare) { M.mass(el, ha, 2, 1.6, 'void', 0); M.ball(ha, 1.8, 'void', 0); } else {
        M.mass(el, ha, 2.5, 2.2, 'dark'); M.mass(M.mix(el, ha, 0.2), M.mix(el, ha, 0.86), 2.6, 3.4, 'plate', 1.3);
        // the cuff flares back in two barbs
        for (const t of [0.5, 0.78]) M.horn(M.add(M.mix(el, ha, t), o, 2), way(o, 0.8, fore, -1), M.sub(none, fore), 5.5, 1.1, 'edge', 2);
        M.mass(M.mix(el, ha, 0.92), M.add(ha, fore, 1.2), 2.3, 2, 'dark');
        for (let i = -1; i <= 1; i++) M.horn(M.add(M.add(ha, fore, 1.8), c.U, i * 1.5), way(fore, 1, b.F, 0.35, up, -0.35), M.add(M.sub(none, up), b.F, 0.6), 6.6, 0.95, i ? 'plate' : 'edge', 3, 1.4);
      }
      if (sd < 0) {
        // the left shoulder is a fan of blades, like a broken wing
        for (let n = 0; n < 4; n++) {
          const p = M.add(M.add(sh, o, 0.4 + n * 1.6), c.U, 3.6 - n * 2.7);
          M.mass(M.add(p, c.F, -3.2 + n * 0.3), M.add(p, c.F, 3.2 - n * 0.3), 5.6 - n * 0.7, 5.6 - n * 0.7, n % 2 ? 'dark' : 'plate', 1);
        }
        for (let n = 4; n >= 0; n--) {
          const a = 1.36 - n * 0.4, r0 = M.add(M.add(M.add(sh, o, 2.4), c.U, 4.8 - n * 2), c.F, -1 + n * 0.8), d = way(o, Math.cos(a), c.U, Math.sin(a), c.F, -0.25), e = way(o, -Math.sin(a), c.U, Math.cos(a));
          blade(r0, d, e, [25, 18, 20, 12, 9][n], 2.9 - n * 0.25, n % 2 ? 'dark' : 'plate', 4, 0.66);
        }
      } else {
        // the right is heavy overlapping plates, each swept up into a spike
        for (let n = 0; n < 4; n++) {
          const p = M.add(M.add(sh, o, 0.6 + n * 1.5), c.U, 3.4 - n * 2.6), r = 5.9 - n * 0.7;
          M.mass(M.add(p, c.F, -3), M.add(p, c.F, 3), r, r, n % 2 ? 'dark' : 'plate', 0.9);
          { const e = M.add(M.add(p, o, r * 0.72), c.U, -r * 0.6); M.mass(M.add(M.add(e, c.F, -5), c.U, 1), M.add(M.add(e, c.F, 5.6), o, -1.6), 0.8, 0.8, 'edge', 0.9); }
          M.horn(M.add(M.add(p, o, r * 0.62), c.F, 1.4 - n), way(o, 1, c.U, 0.75 - n * 0.2), c.U, 9.5 - n * 1.7, 1.7, n % 2 ? 'dark' : 'plate', 3, 1.5);
        }
      }
    }

    // ---- the helm: a heavy brow over an empty face, and iron teeth standing up from the chin
    const HZ = 1.22, H = (fw, s, u) => h.at(head, fw * HZ, s * HZ, u * HZ + 1.6), hm = (p0, p1, ra, rb, mat, gl) => M.mass(p0, p1, ra * HZ, rb * HZ, mat, gl);
    hm(H(-1.6, 0, -2), H(-1.8, 0, 3.6), 4.1, 4.1, 'helm'); hm(H(-1.8, 0, 4.4), H(-6.4, 0, 8.4), 3.5, 0.7, 'helm', 1.2);
    hm(H(1.2, -1.2, -1.2), H(1.2, 1.2, -1.2), 3.1, 3.1, 'void', 0);
    hm(H(4.9, 0, 2.8), H(-1, 0, 7.4), 1.1, 1.2, 'helm', 1.5);                                  // the ridge over the top
    for (const sd of [-1, 1]) {
      hm(H(4.8, sd * 0.5, 2.5), H(0.4, sd * 4.3, 4.4), 1.35, 1.5, 'helm', 1.5);                 // the brow, low in the middle
      hm(H(-0.6, sd * 4, 2.6), H(2.8, sd * 2.9, -4.2), 1.6, 1, 'helm', 1.3);                    // cheeks, coming forward to fangs
      M.horn(H(2.6, sd * 2.9, -3.6), way(h.U, -1, h.F, 0.35, h.S, -sd * 0.3), M.sub(none, h.U), 5, 1.3, 'helm', 2, 1.4);
      M.horn(H(3.2, sd * 1.1, -5.4), way(h.U, 1, h.F, 0.12), h.U, 4.4, 0.95, 'edge', 2, 1.2);   // teeth
    }
    hm(H(1.4, 0, -5.2), H(3, 0, -6.2), 2.1, 1.2, 'helm', 1.2);
    // blades swept back from the crown, like a mane
    for (let n = 0; n < 3; n++) for (const sd of n ? [-1, 1] : [0]) blade(H(-1.6 - n * 1.2, sd * (1 + n * 1.2), 7 - n * 1.9), way(h.F, -1, h.U, 0.75 - n * 0.35, h.S, sd * 0.3), way(h.U, 1, h.F, 0.6), 10 - n * 1.6, 1.4, 'dark', 1, 0.42);
    // horns: the left one whole, ridged, sweeping out and up to a point; the right one snapped
    const root = sd => H(-1.4, sd * 3.5, 4.2), off = sd => way(h.S, sd * 1.5, h.F, -0.15, h.U, 0.35);
    M.horn(root(-1), off(-1), way(h.U, 1.5, h.F, -0.25, h.S, 0.25), 29, 2.9, 'horn', 8, 1.5);
    { let a = root(-1), d = off(-1); const to = way(h.U, 1.5, h.F, -0.25, h.S, 0.25); for (let n = 0; n < 5; n++) { a = M.add(a, d, 29 / 8); d = M.norm(M.add(M.add(none, d, 1), to, 0.6)); if (n < 4) M.ball(a, 2.95 - n * 0.36, 'horn', 1.5); } }
    const stub = M.add(M.add(root(1), off(1), 6), h.U, 1);
    M.mass(root(1), stub, 2.9, 2.2, 'horn', 1.4);
    for (const z of [-1, 0.6]) M.horn(M.add(stub, h.F, z), way(h.S, 1, h.U, 0.8 + z * 0.5), h.U, 3, 0.9, 'horn', 1);

    // ---- the halo
    const spread = q.halo === undefined ? 1 : q.halo;
    const sun = c.at(chest, -12, 0, 15), HR = 13, HS = c.S, HU = M.norm(M.add(c.U, c.F, -0.2)), HN = M.norm(M.cross(HU, HS)), at = (a, r, z = 0) => M.add(M.add(M.add(sun, HS, Math.sin(a) * r), HU, Math.cos(a) * r), HN, z);
    const wake = Math.min(1, (q.lit || 0) * 0.2 + (q.hot || 0) * 0.3);          // it stirs as he attacks
    if (spread > 0.02) {
      const N = 20, disc = [];
      for (let i = 0; i < N; i++) disc.push(at(i / N * TAU, HR * spread));
      M.poly(disc, 'disc', { self: true, b: 0.2 });
      // it swells in the middle, so it is never just a line from the side
      for (const z of [-4, 4]) {
        const cap = disc.map((_, i) => at(i / N * TAU, HR * spread * 0.55, z * spread));
        M.poly(cap, 'disc', { self: true, b: 0.2 });
        for (let i = 0; i < N; i++) M.poly([disc[i], disc[(i + 1) % N], cap[(i + 1) % N], cap[i]], 'disc', { self: true, b: 0.2 });
      }
      for (let i = 0; i < N; i++) {
        // the rim is cracked: some of it is cold iron, and the rest only smoulders
        const cold = hash2(i, 21) < 0.3, v = out ? 0.3 * (1 - out) : 0.3 + wake * 0.3 + M.wave(i * 1.3, 0.35) * 0.16;
        if (cold) { M.mass(at(i / N * TAU, HR * spread), at((i + 0.8) / N * TAU, (HR + 0.8) * spread), 1, 0.5, 'dark'); continue; }
        M.rod(at(i / N * TAU, HR * spread), at((i + 1) / N * TAU, HR * spread), 'sun', v, 1);
        if (!out && i % 3 === 0) { const l = 1.4 + (M.wave(i * 1.3, 0.8) + 1) * (1 + wake * 1.6); M.rod(at((i + 0.5) / N * TAU, HR * spread), at((i + 0.8) / N * TAU, HR * spread + l), 'sun', v, 1); }
      }
    }
    const left = 7 - (q.fall || 0);
    for (let i = 0; i < 7; i++) {
      // the swords it has lost come off the ends
      const rank = Math.abs(i - 3) * 2 - (i > 3 ? 1 : 0), gone = rank >= left;
      if (gone || spread < 0.45) continue;
      const a = (i - 3) * 0.56, bob = M.wave(i * 1.7, 0.2) * 0.8, len = [14, 19, 15, 23, 20, 13, 18][i] * spread, r0 = HR + 2 + bob, lit = !out && i < (q.lit || 0);
      const e = M.norm(M.sub(at(a + 0.1, 20), at(a - 0.1, 20))), p0 = at(a, r0, -0.6), p1 = at(a, r0 + 4, -0.6), p2 = at(a, r0 + 4 + len * 0.66, -0.6), w = 1.7, side = i % 2 ? 1 : -1;
      // broken across at a slant, with a splinter left standing
      const s1 = at(a + side * 0.02, r0 + 4 + len, -0.6), s2 = M.add(at(a, r0 + 4 + len * 0.8, -0.6), e, -side * w);
      M.mass(p0, p1, 0.7, 0.7, 'grip', 0.6); M.ball(p0, 1, 'edge'); M.mass(M.add(p1, e, -3.2), M.add(p1, e, 3.2), 0.7, 0.7, 'edge', 1.2);
      const mat = lit ? 'sun' : 'steel', o = k => (lit ? { self: true, b: k ? 0.95 : 0.6 } : { b: k ? 0.24 : 0.06 });
      M.poly([p1, M.add(p1, e, -w), M.add(p2, e, -w), side > 0 ? s2 : s1], mat, o(0));
      M.poly([p1, side > 0 ? s1 : s2, M.add(p2, e, w), M.add(p1, e, w)], mat, o(1));
      for (const z of [-1.4, 1.4]) M.poly([p1, M.add(p1, HN, z), M.add(p2, HN, z * 0.8), s1], mat, o(z > 0));
      if (!lit) M.rod(M.add(p1, e, w), M.add(p2, e, w), 'edge', 0.62, 0.8);
    }

    // ---- Vigil, and the second sword
    const hand = M.L(J.aR[2]);
    if (q.plant) {
      const p = M.L(q.plant);
      V_.sword(M, { x: p.x, y: p.y, u: MO.floor + 46 }, M.norm({ x: 0.12, y: 0, u: -1 }), b.S, f, 1);
    } else if (q.sheath) V_.home(M, m.at(O, 5, -9, 4), M.norm(M.add(M.add({ x: 0, y: 0, u: -0.3 }, b.F, -1), b.S, -0.2)), b.S);
    else V_.sword(M, hand, M.norm(M.D(J.w)), c.S, f, 1);
    if (q.two) V_.sword(M, M.L(J.aL[2]), M.norm(M.D(J.v)), c.S, f, 1, true);
    M.flush();
    V_.edgelight(K, out, wake);

    // ---- what goes on last: the light in him
    if (out < 0.9) {
      const C = K.C, eye = C.eyeP, rim = C.glowP;
      if (M.face(h.F) > -0.25) {
        for (const sd of [-1, 1]) {
          const a = H(4.3, sd * 1.75, -0.2), z = H(3.4, sd * 3.2, 1.5);   // well apart: joined up, they look like a grin
          // the far slit goes out of sight as he turns
          if (M.face(way(h.F, 1, h.S, sd * 0.75)) < 0.08) continue;
          M.line(a, z, eye, 3); M.dot(H(3, sd * 3.6, 2.4), rim, 3); M.dot(M.add(a, h.U, -1), rim, 3);
          M.glow(M.mix(a, z, 0.5), 2.6, 0.1 * (1 - out), C.glow);
        }
        if (q.crack) { M.line(H(2.4, 1, 6.4), H(4.6, 2.2, 3), eye, 3.4, true); M.line(H(4.6, 2.2, 3), H(2.4, 4.2, -2.6), rim, 3.4, true); M.glow(H(4, 2, 2), 5, 0.2, C.glow); }
      }
      // what still smoulders behind his ribs, and the cracks that run out of it
      if (M.face(c.F) > 0) {
        const p = c.at(chest, 6.6, 0, -3.6), beat = 0.5 + 0.5 * Math.sin(f.tick * 0.28), hot = Math.max(wake, beat * 0.5);
        for (let k = 0; k < 9; k++) {
          const s = (hash2(k, 31) - 0.5) * 5.4, u = (hash2(k, 32) - 0.5) * 8;
          M.dot(M.add(M.add(p, c.S, s), c.U, u), R.sun[Math.abs(s) < 1.4 && hash2(k, f.tick >> 2) < 0.35 + hot * 0.5 ? 2 : 1], 1.4);
        }
        M.line(c.at(chest, 7.6, 2.4, -7.4), c.at(belly, 6.6, 3.6, 3), R.sun[hot > 0.6 ? 2 : 1], 2.2, true);
        M.line(c.at(belly, 6.6, 3.6, 3), c.at(belly, 6, 1.8, 0), R.sun[1], 2.2, true);
        M.line(c.at(chest, 8.2, -2.6, 0.8), c.at(chest, 7.4, -5.2, 3.6), R.sun[hot > 0.8 ? 2 : 1], 2.2, true);
        M.glow(p, 6, (0.1 + hot * 0.14) * (1 - out), C.glow);
      }
      if (spread > 0.3) {
        // (round its edge only: the sun itself stays black)
        for (let i = 0; i < 10; i++) M.glow(at(i / 10 * TAU, HR * spread + 1.5), 5, (0.05 + wake * 0.1 + M.wave(i, 0.5) * 0.02) * (1 - out), C.glow);
        for (let i = 0; i < (q.lit || 0); i++) for (const r of [9, 15]) { const p = at((i - 3) * 0.56, HR + r, 0); if (M.seen(p, 4)) M.glow(p, 4.5, 0.3, C.glow); }
      }
      for (const [p, a] of q.gleam || []) if (M.seen(p, 5)) M.glow(p, 9, a, C.glow);
      q.gleam = null;
      M.dot(M.add(stub, h.U, 1), rim, 4); M.dot(M.add(stub, h.S, 1), R.sun[1], 4);
      // ash that falls up into the dead sun
      for (let k = 0; k < 4; k++) {
        const t = (f.tick * 0.035 + k * 0.25) % 1, a = M.rnd(k, 0.035) * TAU, s = at(a, (HR + 14) * (1 - t) + HR * t * 0.6, 1);
        if (spread > 0.5) M.ember(s, t > 0.6 ? C.hot : C.glow, 0.8 * t * (1 - out));
      }
    }
    if (!K.shadow) {
      const from = [...rows[ROWS].filter((_, j) => j % 2 === 0), ...rows[5].filter((_, j) => j === 0 || j === COLS)];
      for (const k of ['R', 'L']) { const [sh, el] = J['a' + k].map(M.L); from.push(M.add(sh, up, 5), M.add(sh, c.S, k === 'R' ? 8 : -8), el); }
      V_.smoke([...from, stub, M.add(head, h.F, -6)], f.tick, R.cloak, 1 - out);
    }
  },

  // Black armour in a dark hall would vanish, so a thin cold light catches the edge of him: pale where
  // the edge faces the light (above, to the left), and nearly gone where it doesn't. Where his helm and horns stand in front of the dead sun, it is firelight.
  edgelight(K, out, wake) {
    const { SW, w, h, col } = PR, m = K.m, B = SC.b, S = K.shadow, T = V_EDGE, b = SC.v;
    const fire = S ? K.R.edge[2] : V_EDGE[5], hot = S ? K.R.edge[4] : K.R.sun[out ? 0 : 1], Z = SC.z, N = SC.m;
    for (let y = Math.max(1, B[1]); y <= Math.min(h - 2, B[3]); y++) for (let x = Math.max(1, B[0]); x <= Math.min(w - 2, B[2]); x++) {
      const i = y * SW + x, k = N[i];
      if (!k || k === m.sun || k === m.void || k === m.disc) continue;
      const u = !N[i - SW], l = !N[i - 1], r = !N[i + 1];
      if (u || l || r) {
        if (S) continue;                                         // a shadow has an edge of its own
        // a spike one pixel wide is all edge, so it stays dimmer
        const n = (b[i] > 0.56 ? 3 : b[i] > 0.34 ? 2 : 1) - (u || l ? 0 : 1) - (l && r ? 1 : 0) - (k === m.cloak ? 1 : 0);
        if (n > 0 || !r) col[i] = T[Math.max(0, n)];
      } else if (k === m.helm || k === m.horn) {
        const over = j => N[j] === m.disc && Z[j] < Z[i] - 2;
        if (over(i - SW)) col[i] = out ? fire : hot; else if (over(i - 1) !== over(i + 1)) col[i] = fire;
      }
    }
  },

  // A greatsword: hand, the way it points, and a sideways direction for its flat. broken: whether the
  // dark finishes its point
  sword(M, hand, d, side, f, broken, second) {
    const hot = f.m.hot || 0, n0 = M.cross(d, side), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 0, y: 0, u: 1 })) : M.norm(n0);
    const e = M.norm(M.cross(n, d)), at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), n, z), half = f.m.half && !second, L = second ? 44 : half ? 26 : 54;
    M.mass(at(-10), at(4), 1.1, 1.1, 'grip', 0.6); M.horn(at(-10), M.sub({ x: 0, y: 0, u: 0 }, d), d, 4.5, 1.6, 'edge', 2, 1.3); M.ball(at(-3), 1.4, 'dark');
    // a guard of two black talons, reaching up round the blade
    for (const s of [-1, 1]) {
      M.mass(at(4), at(4.6, s * 4.4), 1.9, 1.5, 'plate', 1.5); M.mass(at(4.6, s * 4.4), at(8.4, s * 8.2), 1.5, 0.9, 'plate', 1.5); M.mass(at(8.4, s * 8.2), at(13, s * 7), 0.9, 0.45, 'edge', 1.3);
      M.mass(at(4.6, s * 4.4), at(1.2, s * 7.4), 1, 0.45, 'edge', 1.2);
    }
    const W0 = second ? 2.9 : 4, W1 = second ? 2.2 : 3.2, z = 0.8;
    // stuck in the floor, only what is above it shows
    const cut = d.u < -0.2 ? (hand.u - MO.floor) / -d.u : 1e9, stuck = cut < L * 0.8, brk = Math.max(8, Math.min(L * 0.74, cut));
    for (const s of [-1, 1]) {
      const lit = s < 0 ? -0.08 : 0.1;
      M.poly([at(5, 0, z), at(5, s * W0, 0), at(brk, s * W1, 0), at(brk + s * 2, 0, z)], 'steel', { b: lit });
      M.poly([at(5, 0, -z), at(5, s * W0, 0), at(brk, s * W1, 0), at(brk + s * 2, 0, -z)], 'steel', { b: lit - 0.06 });
      // barbs swept back toward his hand
      for (const x of s < 0 ? [18, 31] : [12, 25]) if (x < brk - 3) M.poly([at(x - 4, s * (W0 + 1.9), 0), at(x - 1, s * (W0 - 0.6), 0.3), at(x + 4, s * (W0 - 0.7), 0.3)], 'steel', { b: lit });
      if (hot > 0.02) M.rod(at(6, s * W0, 0.4), at(brk, s * W1, 0.4), 'sun', 0.3 + hot * 0.65, 1.4);
      else M.rod(at(6, s * W0, 0.4), at(brk, s * W1, 0.4), 'steel', s < 0 ? 0.58 : 0.8, 0.8);
    }
    // what is missing of it: black, with a burning edge, never quite still
    // (snapped: a ragged end where the rest of it was)
    if (half) for (const s of [-1, 1]) M.poly([at(brk - 1, s * W1, 0), at(brk + 2.5, s * W1 * 0.3, 0.3), at(brk + 0.5, -s * W1 * 0.4, 0)], 'steel', { b: 0.15 });
    if (broken && !stuck && !half) {
      const wob = M.wave(second ? 5 : 2, 0.9) * 0.8, tip = at(L + 6, wob * 0.6), v = 0.4 + hot * 0.55;
      for (const s of [-1, 1]) {
        M.poly([at(brk - 2, 0, z + 0.2), at(brk - 2, s * W1, 0.2), at(brk + (L - brk) * 0.5, s * (W1 - 0.3) + wob * 0.4, 0.2), tip], 'void', { self: true, b: 0.5 });
        M.rod(at(brk - 1, s * W1, 0.6), at(brk + (L - brk) * 0.5, s * (W1 - 0.3) + wob * 0.4, 0.6), 'sun', v, 1.6);
        M.rod(at(brk + (L - brk) * 0.5, s * (W1 - 0.3) + wob * 0.4, 0.6), tip, 'sun', v + 0.2, 1.6);
      }
    }
    if (hot > 0.3) f.m.gleam = [...(f.m.gleam || []), [at(Math.min(L * 0.6, brk)), hot * 0.3]];
    // the fuller, and the runes it lights when he has learned what you are going to do
    M.rod(at(7, 0, z + 0.3), at(brk - 5, 0, z + 0.3), 'void', 0.1, 1);
    M.rod(at(7, 0, -z - 0.3), at(brk - 5, 0, -z - 0.3), 'void', 0.1, 1);
    if (!second) for (let i = 0; i < (f.m.runes || 0); i++) for (const zz of [z + 0.6, -z - 0.6]) M.mass(at(11 + i * 8, 0, zz), at(14 + i * 8, 0, zz), 1.2, 1.2, 'sun', 0);
  },

  // Vigil in its scabbard at his hip: only the hilt shows
  home(M, hand, d, side) {
    const e = M.norm(M.cross(M.cross(d, side), d)), at = (x, w = 0) => M.add(M.add(hand, d, x), e, w);
    M.mass(at(-10), at(3), 1.1, 1.1, 'grip', 0.6); M.ball(at(-11.5), 1.7, 'edge', 1.3);
    for (const s of [-1, 1]) { M.mass(at(4), at(4.6, s * 4.4), 1.9, 1.5, 'plate', 1.5); M.mass(at(4.6, s * 4.4), at(8.4, s * 8.2), 1.5, 0.6, 'plate', 1.5); }
    M.mass(at(6), at(46), 3.2, 2.1, 'dark', 1.4); M.mass(at(6), at(9), 3.5, 3.4, 'plate', 1.2); M.mass(at(42), at(50), 2.5, 0.8, 'edge', 1.2);
  },

  // Black smoke coming off him. It only grows into the air round him, never over him.
  smoke(from, tick, ramp, k = 1) {
    const { w, h, SW, col } = PR;
    for (let i = 0; i < from.length * 2; i++) {
      const p = M.Q(from[i >> 1]), s = hash2(i, 3, 5), life = (tick * (0.03 + s * 0.02) + s * 9) % 1, tall = Math.sin(Math.PI * Math.min(1, life * 1.15)) * (9 + s * 15) * k;
      const X = Math.round(p.x - PR.ox + (hash2(i, 8) - 0.5) * 5), Y = Math.round(p.y - PR.oy - life * life * 12), torn = life > 0.55 ? (life - 0.55) * 1.6 : 0;
      for (let n = 0; n < tall; n++) {
        const u = n / tall, hw = Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.28)) * (1.5 + s * 1.7) * (1 - torn * 0.5), mx = X + Math.sin(tick * 0.22 + i * 1.9 + n * 0.32) * (0.6 + u * 3);
        if (u < torn) continue;
        for (let x = Math.round(mx - hw); x <= Math.round(mx + hw); x++) {
          const y = Y - n;
          if (x > 1 && y > 1 && x < w - 2 && y < h - 2 && !col[y * SW + x]) col[y * SW + x] = ramp[Math.abs(x - mx) > hw - 1 && u > 0.35 ? 3 : 1];
        }
      }
    }
  },
};
