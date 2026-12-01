'use strict';
// Thole, the Unyielding: how he looks.
//
// A captain of the watch in heavy soot-black plate, worn back to pewter at the edges. His helm has no
// visor. Its two halves meet in a keel down the middle of his face, under a crest like an axe blade,
// and the seam between them has begun to open.
//
// He carried forty dying soldiers up a stair on his back. The rot that killed them ran into his armour
// and learned the shape of their hands. They burst his left shoulder from the inside, and they are
// still holding on: one on his breastplate, one on his crest, one down his left arm, one round his
// ribs, others reaching for anything. That is what pulls at him.
//
// His sword, Bier, has two blades side by side. He has wrapped it in what is left of their bandages.
//
// When he gives in, the same armour goes down on all fours: it parts at the waist over a longer
// spine, his arms run out of their gauntlets, the keel opens like a pair of jaws, and the hands let
// go of him and stream down his back.

// how far through `a` to `b` a value is, smoothed
const thBand = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1));

// A rounded mass, like M.mass. One that points almost straight at the viewer would show a hard line
// across it where its near end meets its far end, so that is built from balls instead.
function thMass(a, b, ra, rb, mat, gloss = 1) {
  const p = M.Q(a), q = M.Q(b), flat = Math.hypot(q.x - p.x, q.y - p.y), deep = Math.abs(q.z - p.z);
  if (deep < 2 || flat > deep * 1.6) { M.mass(a, b, ra, rb, mat, gloss); return; }
  const n = Math.min(7, Math.ceil(deep / 1.4));
  for (let i = 0; i <= n; i++) M.ball(M.mix(a, b, i / n), lerp(ra, rb, i / n), mat, gloss);
}

const TH_EDGE = ['#1b1a22', '#34323d', '#5a5763', '#8d8892', '#c4bdb6'].map(h => packRGB(...hexRGB(h)));
const TH_RIM = ['#1d380b', '#4b8212', '#8fd024'].map(h => packRGB(...hexRGB(h)));

const THOLE = {
  name: 'Thole, the Unyielding',
  box: [179, 212, 92], tilt: 0.5, burn: 1.3, flash: 0.22,
  rig: (x, y, a) => new TholeRig({ ...TH_SPEC, pose: TH_POSE }, x, y, a),
  pal: {
    plate: [['#060609', '#0d0d12', '#16161d', '#22222b', '#33323d', '#4b4954', '#716c74', '#aaa29f', '#efe6d4'], 'iron', 6],
    dark: [['#040406', '#09090d', '#101015', '#18181f', '#23232c', '#33323c', '#504d57', '#7b757a'], 'iron', 6],
    helm: [['#07070a', '#101015', '#1b1b23', '#2a2a34', '#3f3d49', '#5d5a65', '#8c8688', '#cdc4b8', '#fff8e6'], 'iron', 6],
    edge: [['#0d0d12', '#1c1c24', '#34333e', '#58555f', '#8a848a', '#c8bfb6', '#fff8ea'], 'bone', 6],
    mail: [['#040406', '#08080b', '#0f0f14', '#19191f', '#26252d', '#3a3840'], 'body', 3],
    linen: [['#17130f', '#2c261f', '#4a4236', '#6f6552', '#9a8e74', '#c9bd9c', '#efe6c8'], 'veil', 4],
    steel: [['#07080a', '#12131a', '#22242e', '#3b3d4a', '#62646f', '#a4a3a6', '#f4efe4'], 'iron', 6],
    coat: [['#080306', '#13060b', '#220b13', '#36121c', '#521d27', '#7a3038', '#a8564e'], 'veil', 4],
    grip: [['#0c0907', '#1c1611', '#33291f', '#54462f'], 'body', 4],
    tar: [['#010301', '#030603', '#050a04', '#081006', '#0c1808', '#14260b', '#234110', '#4a7a18', '#a8dc3c'], 'body', 0],
    void: [['#010201', '#020301', '#040602'], 'body', 9],
    bile: [['#1c360a', '#4f8512', '#9cdc22', '#e2ff74', '#fdffe0'], 'fire', 9],
    tag: [['#3a2f22', '#7c6a4c', '#bda87c', '#eadcb0'], 'bone', 2],
  },
  light: { eye: '#fbffd0', glow: '#8fdc1c', hot: '#d4ff4c' },

  paint(M, J, K, f) {
    const R = K.R, C = K.C, w = clamp(J.wild, 0, 1), L_ = (a, b) => lerp(a, b, w), tick = f.tick, shadow = K.shadow;
    const b = M.fr(J, 'b'), p = M.fr(J, 'p'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), n = M.fr(J, 'n');
    const O = M.L(J.O), waist = M.L(J.waist), belly = M.L(J.belly), chest = M.L(J.chest), neck = M.L(J.neck), neckE = M.L(J.neckE), head = M.L(J.head);
    const drag = M.D(J.drag), up = { x: 0, y: 0, u: 1 }, none = { x: 0, y: 0, u: 0 }, floor = MO.floor;
    const way = (...t) => { let v = none; for (let i = 0; i < t.length; i += 2) v = M.add(v, t[i], t[i + 1]); return M.norm(v); };
    const neg = v => M.sub(none, v), low = q => { q.u = Math.max(floor + 0.8, q.u); return q; };
    const inv = J.inv || 0, spill = J.spill, hot = J.hot, jaw = clamp(J.jaw, 0, 1.2), grow = J.grow, pull = J.pull, slack = clamp(J.slack, 0, 1), surge = J.surge;
    // broken: his shoulder, his sword's shorter blade, his spine. held: how many of the hands still hold on
    const broke = f.m, held = broke.held === undefined ? 1 : broke.held;
    const drips = [], lights = [];
    const { tar, curve } = THOLE.kitOf(M, floor);
    // how bright a surface facing this way is, by the same light as everything else
    const lum = v => {
      const x = v.x, y = v.y * MO.T - v.u, z = v.y + v.u * MO.T, l = Math.hypot(x, y, z) || 1, dif = Math.max(0, (x * SCL[0] + y * SCL[1] + z * SCL[2]) / l), sp = Math.max(0, (x * SCH[0] + y * SCH[1] + z * SCH[2]) / l);
      return 0.15 + dif * dif * 0.56 + Math.pow(sp, 14) * 0.26;
    };
    // a torn plate: a flat shard with a bright broken edge
    const shard = (at, d, e, len, wd, mat = 'plate', lit = 0.55) => {
      const tip = M.add(M.add(at, d, len), e, wd * 0.35), k = M.add(M.add(at, d, len * 0.55), e, wd);
      M.poly([M.add(at, e, -wd), M.add(M.add(at, d, len * 0.7), e, -wd * 0.6), tip, k, M.add(at, e, wd)], mat, { b: [-0.06, 0, 0.16, 0.1, 0] });
      M.rod(M.add(at, e, wd), k, 'edge', lit * 0.8, 0.7); M.rod(k, tip, 'edge', lit, 0.7);
      return tip;
    };

    // ---------------------------------------------------------------- legs
    for (let i = 0; i < 2; i++) {
      const sd = i ? -1 : 1, [hp, kn, an] = J['l' + i].map(M.L), ball = M.L(J['f' + i]), o = { x: p.S.x * sd, y: p.S.y * sd, u: p.S.u * sd };
      const th = M.norm(M.sub(kn, hp)), shin = M.norm(M.sub(an, kn)), bend = M.norm(M.sub(kn, M.mix(hp, an, 0.5)));
      const fr = M.norm(M.add(M.add(bend, b.F, 0.6), shin, -0.2)), side = M.norm(M.cross(shin, fr));
      thMass(hp, kn, 7.2, 4.8, 'mail', 0.4);
      for (let k = 0; k < 3; k++) thMass(M.add(M.mix(hp, kn, 0.14 + k * 0.24), fr, 1.5), M.add(M.mix(hp, kn, 0.4 + k * 0.22), fr, 1.3), 6.6 - k * 0.5, 5.2 - k * 0.3, k % 2 ? 'dark' : 'plate', 1.2);
      for (let k = 0; k < 3; k++) {
        const q = M.mix(hp, kn, 0.4 + k * 0.2), r = 6.5 - k * 0.6, s2 = M.norm(M.cross(th, fr)), P = v => M.add(M.add(q, fr, Math.cos(v) * r + 1.3), s2, Math.sin(v) * r);
        for (let z = -2; z < 2; z++) M.rod(P(z * 0.5), P((z + 1) * 0.5), 'edge', 0.42 + (k === 2 ? 0.14 : 0), 0.7);
        M.horn(M.add(M.add(q, o, r * 0.75), fr, 1), way(o, 0.8, th, 1), th, 5 - k * 0.6, 1.5, k % 2 ? 'dark' : 'plate', 2, 1.4);
      }
      thMass(M.add(M.mix(hp, kn, 0.16), o, 2.4), M.add(M.mix(hp, kn, 0.66), o, 1.4), 3.6, 2.4, 'dark');
      // greave: two plates and a ridge
      thMass(kn, an, 3.7, 2.9, 'mail', 0.4);
      thMass(M.add(M.mix(kn, an, 0.1), fr, 1.2), M.add(M.mix(kn, an, 0.84), fr, 0.9), 4.6, 3.5, 'plate', 1.4);
      thMass(M.add(M.mix(kn, an, 0.16), fr, -2), M.add(M.mix(kn, an, 0.6), fr, -1.4), 4, 2.6, 'dark');
      M.rod(M.add(M.mix(kn, an, 0.16), fr, 5.7), M.add(M.mix(kn, an, 0.84), fr, 4.4), 'edge', 0.5, 1);
      for (const z of [0.3, 0.62]) { const s2 = M.norm(M.cross(shin, fr)); M.rod(M.add(M.add(M.mix(kn, an, z), fr, 3.6), s2, -3.6), M.add(M.mix(kn, an, z + 0.1), fr, 5.6), 'edge', 0.5, 1.2); M.rod(M.add(M.mix(kn, an, z + 0.1), fr, 5.6), M.add(M.add(M.mix(kn, an, z), fr, 3.6), s2, 3.6), 'edge', 0.5, 1.2); }
      M.horn(M.add(M.mix(kn, an, 0.34), o, 2.6), way(o, 0.7, shin, -1), neg(shin), 7, 1.6, 'plate', 3, 1.4);
      // knee: a cup with a wing on its outer side
      M.ball(M.add(kn, fr, 1.3), 4.7, 'plate', 1.5);
      thMass(M.add(M.add(kn, fr, 1), o, 3), M.add(M.add(kn, fr, -2.4), o, 5.6), 2.8, 1.6, 'plate', 1.3);
      M.horn(M.add(kn, fr, 4.6), way(fr, 1, th, 0.5), neg(shin), 4, 1.8, 'plate', 2, 1.4);
      // what is inside shows at the back of the knee
      if (w > 0.02 || spill > 0.45) { thMass(M.add(kn, fr, -3), M.add(M.mix(kn, an, 0.3), fr, -3), 2.4 + w * 1.4, 1.2 + w, 'tar'); drips.push([M.add(M.mix(kn, an, 0.3), fr, -3), 0.5, i + 20]); }
      // foot: a pointed sabaton. Wild, the heel lifts and the toes have come through as claws
      const toe = low(M.add(ball, b.F, L_(1, 3.5))), tF = M.norm({ x: toe.x - an.x, y: toe.y - an.y, u: 0 });
      thMass(M.mix(kn, an, 0.9), an, 3.4, 3.2, 'plate', 1.2);
      thMass(an, ball, L_(3.5, 3.1), L_(2.7, 2.7), w > 0.5 ? 'tar' : 'plate');
      for (let k = 0; k < 3; k++) { const t = M.add(M.mix(an, ball, 0.12 + k * 0.3), up, 1.2 - k * 0.3); thMass(M.add(t, side, -1.5), M.add(t, side, 1.5), 3.1 - k * 0.2, 3.1 - k * 0.2, k % 2 ? 'dark' : 'plate', 1.2); }
      if (w < 0.6) M.horn(low(M.add(ball, tF, 0.6)), way(tF, 1), tF, 5.4 * (1 - w), 2, 'plate', 2, 1.4);
      if (w > 0.15) for (let k = -1; k <= 1; k++) M.horn(M.add(M.add(ball, side, k * 2.4), up, 1), way(tF, 1, side, k * 0.32, up, 0.35), neg(up), 7.5 * w, 1.5, 'edge', 3, 1.3);
    }

    // ---------------------------------------------------------------- hips: a skirt of long plates
    thMass(p.at(O, 0, -3, 0), p.at(O, 0, 3, 0), 7, 7, 'mail', 0.5);
    thMass(p.at(O, 0, -3.4, 3.4), p.at(O, 0, 3.4, 3.4), 6.6, 6.6, 'dark');
    const drop = way(p.U, -1, up, L_(-0.9, 0.12));
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) / 10 * TAU, ca = Math.cos(a), sa = Math.sin(a), d = M.add(M.add(none, p.F, ca), p.S, sa);
      // (wild, the plates that would hang under his belly fold back)
      const e = M.norm(M.add(M.add(none, p.F, -sa), p.S, ca)), len = [15, 18, 13, 19, 14, 17, 12, 18, 16, 13][k] * L_(1, 0.8 - ca * 0.14);
      const at = M.add(M.add(p.at(O, 0, 0, 3), d, 8), p.S, sa * 1.6), dn = way(drop, 1, d, 0.3 + w * 0.1, drag, 0.3);
      const q = M.add(at, dn, len * 0.52), tip = low(M.add(at, dn, len));
      M.poly([M.add(at, e, -3), M.add(q, e, -3.4), tip, M.add(q, e, 3.4), M.add(at, e, 3)], k % 2 ? 'dark' : 'plate', { b: [0.05, 0, 0.1, 0.08, 0.1], z: k % 2 ? 0 : 0.4 });
      M.rod(M.add(q, e, -3.4), tip, 'edge', 0.3, 0.9); M.rod(tip, M.add(q, e, 3.4), 'edge', 0.5, 0.9);
      M.rod(M.add(at, e, -2.4), M.add(at, e, 2.4), 'edge', 0.42, 1);
    }
    for (let k = -2; k <= 2; k++) M.ball(p.at(O, 7.4 - Math.abs(k) * 0.9, k * 2.7, 4.4), 1.7, k ? 'dark' : 'plate', 1.4);

    // the coat of the watch, open at the front and torn to the hem. Wild, what is left of it streams back
    {
      const N = 11, RW = 5, rows = [], len0 = L_(37, 24);
      for (let r = 0; r <= RW; r++) {
        const t = r / RW, row = [];
        for (let k = 0; k <= N; k++) {
          const a = 1 + k / N * (TAU - 2), ca = Math.cos(a), sa = Math.sin(a), fold = Math.sin(k * 2.1 + M.wave(k * 0.5, 0.14)) * (0.3 + t * 1.5);
          const q = p.at(O, ca * 9, sa * 11.5, 1), tear = r === RW ? (hash2(k, 9, 4) - 0.35) * 11 : 0, l = len0 * t - tear, flare = t * (7.5 - w * 4) + fold * (0.5 + t);
          const z = M.add(M.add(M.add(q, p.F, ca * flare * (1 - w * 0.5)), p.S, sa * flare), up, -l * L_(1, 0.42 + 0.2 * t));
          z.x += drag.x * 15 * t * t - b.F.x * l * w * 0.85 + M.wave(k * 0.7, 0.2) * t; z.y += drag.y * 15 * t * t - b.F.y * l * w * 0.85; z.u += drag.u * 8 * t * t + Math.max(0, Math.hypot(drag.x, drag.y) - 0.3) * 8 * t * t;
          low(z); row.push(z);
        }
        rows.push(row);
      }
      const reach = k => [5, 4, 5, 3, 5, 4, 5, 5, 3, 5, 4][k];
      for (let r = 0; r < RW; r++) for (let k = 0; k < N; k++) {
        if (r >= reach(k)) continue;
        const A = rows[r], B2 = rows[r + 1], fo = i => Math.sin(i * 2.1 + M.wave(i * 0.5, 0.14)) * 0.16 + 0.14 - r * 0.015;
        if (r === reach(k) - 1) M.poly([A[k], A[k + 1], M.mix(B2[k], B2[k + 1], 0.25 + hash2(k, 5) * 0.5)], 'coat', { b: [fo(k), fo(k + 1), 0.02] });
        else M.poly([A[k], A[k + 1], B2[k + 1], B2[k]], 'coat', { b: [fo(k), fo(k + 1), fo(k + 1), fo(k)] });
      }
    }
    // strips of bandage, front and back, torn to rags. Wild, the long ones trail behind him like a tail
    for (const [fw, s0, len, wd, id] of [[1, 2.6, 30, 2.1, 0], [1, -2.2, 22, 1.7, 1], [-1, 3.6, 34, 2.4, 2], [-1, -1, 27, 2, 3], [-1, -5, 37, 2, 4]]) {
      let q = p.at(O, fw * 6.8, s0, 1.6), d = way(up, -1, p.F, fw * 0.16), e = p.S;
      const N = 6, P = [q];
      for (let k = 1; k <= N; k++) {
        const t = k / N;
        d = way(up, -1 + w * (fw < 0 ? 0.5 : 0), b.F, fw * 0.14 - w * 0.95 * (fw < 0 ? 1 : 0.5), drag, 1.15 * t, b.S, M.wave(id * 1.9 + k * 0.7, 0.2) * 0.14);
        q = low(M.add(q, d, len / N * (fw > 0 ? L_(1, 0.55) : 1))); P.push(q);
      }
      for (let k = 0; k < N; k++) {
        const a = wd * (1 - k / N * 0.25), z = k === N - 1 ? 0.3 : wd * (1 - (k + 1) / N * 0.25), sh = Math.sin(k * 1.3 + id + M.wave(id, 0.2)) * 0.12;
        // soaked dark toward the end
        M.poly([M.add(P[k], e, -a), M.add(P[k], e, a), M.add(P[k + 1], e, z), M.add(P[k + 1], e, -z)], 'linen', { b: [0.2, 0.3, 0.16, 0.06].map(v => v + sh - k * 0.05), z: 0.5 });
      }
    }
    // the name tags of the forty, on a loop from his belt
    for (let k = 0; k < 5; k++) {
      const q = p.at(O, 6.4 - k * 1.3, 4.6 + k * 1.2, 0.6 - Math.sin(k / 4 * Math.PI) * 2.6), z = low(M.add(M.add(q, up, -3.2), drag, 1.4));
      M.rod(q, z, 'grip', 0.6, 1.6); M.poly([M.add(z, p.S, -0.9), M.add(z, p.S, 0.9), M.add(M.add(z, up, -2.4), p.S, 0.9), M.add(M.add(z, up, -2.4), p.S, -0.9)], 'tag', { b: 0.2, z: 1.8 });
    }

    // ---------------------------------------------------------------- the waist
    // Standing, it is bands of plate. Wild, they have been pulled apart over a long black spine.
    thMass(p.at(O, 0, 0, 3), waist, 6, 5.4, w > 0.25 ? 'tar' : 'mail', 0.5);
    thMass(waist, belly, L_(6, 5.6), L_(6.8, 6.6), w > 0.25 ? 'tar' : 'mail', 0.5);
    for (let k = 0; k < 5; k++) {
      const t = k / 4, q = t < 0.5 ? M.mix(waist, M.mix(waist, belly, 0.5), t * 2) : M.mix(M.mix(waist, belly, 0.5), belly, t * 2 - 1), r = 6.1 + t * 0.9;
      const j = w * (hash2(k, 71) - 0.5) * 3, F = t < 0.5 ? p : m;
      // wild, what is left of each band sits crooked along his flanks and under him
      if (w < 0.5) thMass(F.at(q, 1, -1.9, 0), F.at(q, 1, 1.9, 0), r, r, k % 2 ? 'dark' : 'plate', 1);
      else for (const sd of [-1, 1]) shard(F.at(q, 2.2, sd * (r - 1.2), j), way(F.F, 1, F.S, -sd * 0.3), F.U, 7, 2.2, k % 2 ? 'dark' : 'plate', 0.5);
    }
    // the bones of it
    if (w > 0.1) {
      const line = [p.at(O, -5.2, 0, 3), p.at(waist, -6.4, 0, -2), m.at(waist, -6.6, 0, 4), m.at(belly, -7.4, 0, -4), c.at(belly, -8, 0, 3), c.at(chest, -8.6, 0, -3)];
      line.forEach((q, k) => M.horn(q, way(k < 2 ? p.F : k < 4 ? m.F : c.F, -1, b.F, -0.5), neg(b.F), (6 + (k % 2) * 3) * w * (broke.spine ? 0.34 : 1), broke.spine ? 2.6 : 2.1, broke.spine ? 'bile' : 'tar', broke.spine ? 2 : 3, 1.3));
    }

    // ---------------------------------------------------------------- chest
    // Broad and deep, with a keel down the front that matches the helm.
    for (const sd of [-1, 1]) {
      thMass(c.at(belly, 0.4, sd * 3.2, 1), c.at(chest, 0.8, sd * 6.8, 0), 7.6, 10, 'plate');
      thMass(c.at(belly, -1.8, sd * 4.4, 4), c.at(chest, -2.4, sd * 9.6, 0.6), 4.6, 7, 'dark');
      thMass(c.at(chest, 7.4, sd * 1.8, 3.8), c.at(chest, 3.4, sd * 12, 6), 3, 3.2, 'plate', 1.4);
    }
    thMass(c.at(chest, 9.6, 0, 2), c.at(belly, 7.6, 0, 1), 2.4, 1.4, 'plate', 1.5);
    M.rod(c.at(chest, 12.1, 0, 3.4), c.at(belly, 9.1, 0, 1), 'edge', 0.6, 0.8);
    // the sling he carried them in, worn across his chest and back
    {
      const P = [c.at(chest, 0, 12.6, 10), c.at(chest, 7.6, 10, 6.4), c.at(chest, 11.4, 4.4, 1.6), c.at(chest, 10.6, -1.6, -4.6), m.at(belly, 7.6, -6, 0), p.at(waist, 3, -8, -1)];
      const B = [P[0], c.at(chest, -9.2, 8, 5), c.at(chest, -10.8, 1, 0), m.at(belly, -7.4, -5, 1), P[5]];
      for (const Z of [P, B]) for (let k = 0; k + 1 < Z.length; k++) for (const z of [-1.5, 0, 1.5]) thMass(M.add(M.add(Z[k], c.U, z), c.S, z * 0.5), M.add(M.add(Z[k + 1], c.U, z), c.S, z * 0.5), 1.25, 1.25, 'linen', 0.9);
    }
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const q0 = c.at(belly, 9.4 - k * 0.5, sd * 0.4, 5.4 - k * 3.2), q1 = c.at(belly, 5.4 - k * 0.2, sd * (8.4 - k * 0.8), 8 - k * 3.4);
      M.rod(q0, M.mix(q0, q1, 0.55), 'edge', 0.46, 2.6); M.rod(M.mix(q0, q1, 0.55), q1, 'edge', 0.38, 2.6);
    }
    for (const sd of [-1, 1]) { M.rod(c.at(chest, 11, sd * 1, 1.6), c.at(chest, 8, sd * 9.6, 3.4), 'edge', 0.56, 2.6); M.rod(c.at(chest, 8, sd * 9.6, 3.4), c.at(chest, 3, sd * 13.6, 8), 'edge', 0.5, 2.6); }
    // backplate, with a ridge
    thMass(c.at(chest, -4, -4, 3.6), c.at(chest, -4, 4, 3.6), 6, 6, 'dark');
    thMass(c.at(chest, -6, 0, 5), c.at(belly, -4.8, 0, 1), 4.4, 3, 'plate');
    thMass(c.at(chest, 0, -8, 6), c.at(chest, 0, 8, 6), 4.6, 4.6, 'dark');
    // gorget: a low ring, with a standing plate on the right that guards the throat
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, q = c.at(chest, Math.cos(a) * 5.6 + 0.4, Math.sin(a) * 6.4, 7.6); M.ball(q, 2.6, k % 2 ? 'dark' : 'plate', 1.2); }
    thMass(neck, neckE, L_(4.2, 5.4), L_(4, 4.6), w > 0.2 ? 'tar' : 'mail', 0.6);
    // wild, the neck is a rope of it, ringed with pieces of the gorget
    if (w > 0.25) for (let k = 0; k < 3; k++) shard(n.at(M.mix(neck, neckE, 0.2 + k * 0.26), -4.6, (k - 1) * 2.4, 0), way(n.F, -0.8, n.U, 0.5), n.S, 6 * w, 2.4, k % 2 ? 'dark' : 'plate', 0.6);

    // ---------------------------------------------------------------- the left shoulder, burst open
    const shL = M.L(J.aL[0]), shR = M.L(J.aR[0]), oL = neg(c.S), bulge = 1 + pull * 0.16 + M.wave(3, 0.26) * 0.03 + w * 0.12;
    const hump = M.add(M.add(M.add(shL, oL, -2), c.F, -4.6), c.U, 4.2);
    M.ball(M.add(shL, c.U, 1), 6.4 * bulge, 'tar');
    for (let k = 0; k <= 5; k++) M.ball(M.mix(hump, c.at(chest, -8, -1, 3), k / 5), (7 - k * 0.16) * bulge, 'tar', 0.15);
    thMass(hump, M.add(hump, way(c.U, 1, oL, 0.5), 4.4), 5.6 * bulge, 3.6 * bulge, 'tar');
    for (let k = 0; k < 5; k++) M.ball(M.add(M.add(M.add(hump, c.S, (hash2(k, 11) - 0.35) * 11), c.U, (hash2(k, 12) - 0.35) * 9), c.F, -3 - hash2(k, 13) * 3), (2 + hash2(k, 14) * 1.8) * (1 + M.wave(k * 2.3, 0.3) * 0.12), 'tar');
    // pieces of the pauldron, thrown outward and still hanging on
    for (const [a, z, len, wd, mat] of [[1.3, -3, 13, 3.6, 'plate'], [0.72, 3.4, 11, 3.2, 'dark'], [0.16, -1, 12, 3.4, 'plate'], [-0.42, 3, 9, 3, 'dark']]) {
      if (broke.shoulder) break;
      const d = way(oL, Math.cos(a), c.U, Math.sin(a), c.F, z * 0.07), e = way(c.F, 1, c.U, -0.15);
      shard(M.add(M.add(M.add(shL, d, 4.4 * bulge), c.F, z * 0.8), c.U, 1), d, e, len, wd, mat, 0.7);
    }

    // ---------------------------------------------------------------- the right shoulder, whole
    // Three deep lames, and a tall plate standing up beside his helm.
    thMass(M.add(M.add(shR, c.F, -4), c.U, 1.6), M.add(M.add(shR, c.F, 4), c.U, 1.6), 6.8, 6.8, 'dark', 0.8);
    for (let k = 3; k >= 0; k--) {
      // each lame is wider than the one below it, and lifts away at its lower edge
      const a0 = 1.15 - k * 0.56, d = way(c.S, Math.cos(a0), c.U, Math.sin(a0)), dn = way(c.S, Math.sin(a0), c.U, -Math.cos(a0));
      const q = M.add(M.add(M.add(shR, c.S, -1), c.U, 1), d, 6.4 + (k === 0 ? 0.8 : 0)), wd = 9.4 - k * 1.1, N = 8;
      for (let z = 0; z < N; z++) {
        const at = (t, v, lift) => { const s = t / N * 2 - 1, bow = Math.sqrt(Math.max(0, 1 - s * s)); return M.add(M.add(M.add(q, c.F, s * wd), d, bow * 4.6 - 3.4 + lift * bow), dn, v * (0.2 + bow * 0.8)); };
        // lit as one curved sheet, so its pieces don't show
        const nv = (t, v) => { const s = t / N * 2 - 1, l = lum(way(d, 1, c.F, s * 1.1, dn, v)); return l + (k % 2 ? -0.04 : 0.02); };
        M.poly([at(z, -4.4, -1), at(z + 1, -4.4, -1), at(z + 1, 0.6, 1), at(z, 0.6, 1)], k % 2 ? 'dark' : 'plate', { self: true, b: [nv(z, -0.5), nv(z + 1, -0.5), nv(z + 1, 0.1), nv(z, 0.1)] });
        M.poly([at(z, 0.6, 1), at(z + 1, 0.6, 1), at(z + 1, 4.6, 1.6), at(z, 4.6, 1.6)], k % 2 ? 'dark' : 'plate', { self: true, b: [nv(z, 0.1), nv(z + 1, 0.1), nv(z + 1, 0.4), nv(z, 0.4)] });
        M.rod(at(z, 4.6, 1.8), at(z + 1, 4.6, 1.8), 'edge', 0.5 + (k === 0 ? 0.12 : 0), 0.9);
      }
      M.horn(M.add(M.add(q, d, 2.6), dn, 4), way(dn, 1, d, 0.8), neg(up), 4.6, 1.5, k % 2 ? 'dark' : 'plate', 2, 1.4);
    }
    {
      const q = M.add(M.add(shR, c.S, -2.4), c.U, 8.2), P = [];
      for (let k = 0; k <= 6; k++) { const a = lerp(-1.25, 1.1, k / 6); P.push([M.add(M.add(q, c.F, Math.sin(a) * 8), c.S, -2.4 + Math.cos(a) * 3.4), [0.5, 3.4, 6.6, 10.6, 8, 4.6, 1.2][k]]); }
      for (let k = 0; k < 6; k++) {
        const [a, ha] = P[k], [z, hz] = P[k + 1], o = v => M.add(M.add(a, c.U, v), c.S, v * 0.3), o2 = v => M.add(M.add(z, c.U, v), c.S, v * 0.3);
        M.poly([o(-3), o2(-3), o2(hz), o(ha)], 'plate', { b: k % 2 ? 0.02 : 0.08 }); M.rod(o(ha), o2(hz), 'edge', 0.72, 0.8);
      }
    }

    // ---------------------------------------------------------------- arms
    const hands = {};
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), o = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd }, arm = M.norm(M.sub(el, sh)), fore = M.norm(M.sub(ha, el));
      const tarry = sd < 0 ? Math.max(w, grow, 0.35 + spill * 0.3) : w, out = M.norm(M.sub(el, M.mix(sh, ha, 0.5))), big = sd < 0 ? Math.max(w, grow) : w, J2 = v => M.add(el, out, v);
      thMass(sh, el, 4.4, 3.3, tarry > 0.4 ? 'tar' : 'mail', 0.6);
      thMass(M.mix(sh, el, 0.3), M.mix(sh, el, 0.72), 4.9, 4, 'plate');
      thMass(M.mix(sh, el, 0.62), M.mix(sh, el, 0.86), 4.2, 3.7, 'dark', 1.2);
      for (let z = 0; z < 2; z++) { const q = M.mix(sh, el, 0.5 + z * 0.24), r = 4.9 - z * 0.5, s2 = M.norm(M.cross(arm, out)); for (let v = -2; v < 2; v++) M.rod(M.add(M.add(q, out, Math.cos(v * 0.6) * r), s2, Math.sin(v * 0.6) * r), M.add(M.add(q, out, Math.cos((v + 1) * 0.6) * r), s2, Math.sin((v + 1) * 0.6) * r), 'edge', 0.46, 0.9); }
      // elbow cup, with a fin
      M.ball(J2(0.4), 3.9, 'plate', 1.4);
      M.horn(J2(2.6), way(out, 1, fore, -0.6), neg(fore), 8, 2.1, 'plate', 3, 1.4); M.horn(M.add(J2(1.6), o, 2), way(o, 1, out, 0.5, fore, -0.3), neg(fore), 5, 1.5, 'dark', 2, 1.4);
      // the forearm: gauntlet and vambrace. What has outgrown it comes out through the splits
      const g0 = L_(0.16, 0.05), thick = 1 + big * 0.35;
      thMass(el, ha, 3 * thick, 2.6 * thick, tarry > 0.25 ? 'tar' : 'mail', 0.7);
      const end = lerp(0.86, 0.5, big);
      thMass(M.add(M.mix(el, ha, g0), out, big), M.add(M.mix(el, ha, end), out, big), 3.9 + big * 0.6, 3.9 + big * 0.4, 'plate', 1.3);
      thMass(M.add(M.mix(el, ha, end - 0.14), out, big), M.add(M.mix(el, ha, end), out, big), 4.7 + big * 0.5, 4.9 + big * 0.5, 'dark', 1.3);
      M.horn(M.add(M.mix(el, ha, end - 0.08), out, 4), way(out, 1, fore, -0.9), neg(fore), 4.4, 1.4, 'edge', 2);
      if (big > 0.2) for (let z = 0; z < 2; z++) shard(M.add(M.mix(el, ha, end + 0.08 + z * 0.14), out, 3.4), way(out, 0.8, fore, 0.7), M.cross(out, fore), 6 * big, 2.4, z ? 'dark' : 'plate', 0.6);
      if (sd > 0 && w < 0.7) for (let z = 0; z < 4; z++) { const q = M.mix(el, ha, 0.34 + z * 0.11); thMass(q, M.add(q, fore, 0.6), 4.2, 4.2, 'linen', 0.5); }   // bandage round his sword arm
      hands[k] = { ha, fore, out, el };
      // the hand
      const onFloor = ha.u - floor < 9 && w > 0.4;
      if (sd > 0) {
        // closed round the hilt. It never opens again.
        M.ball(M.add(ha, fore, 0.6), L_(3.3, 4), w > 0.5 ? 'tar' : 'dark');
        for (let z = -1; z <= 1; z++) M.ball(M.add(M.add(ha, fore, 2.2), M.norm(M.D(J.w)), z * 2), L_(1.7, 2), z ? 'dark' : 'plate', 1.3);
        if (w > 0.2) for (let z = -1; z <= 1; z++) {
          const fw = onFloor ? way(b.F, 1, c.S, z * 0.45, up, -0.15) : way(fore, 1, c.S, z * 0.4);
          M.horn(M.add(M.add(ha, fore, 1.5), fw, 2), fw, onFloor ? neg(up) : fore, 8 * w, 1.8, 'tar', 3, 1.4);
        }
      } else {
        const fist = lerp(1, 0, clamp(big * 1.4 + pull * 0.7, 0, 1)), sz = 1 + big * 1.15;
        M.ball(M.add(ha, fore, 0.8), 3.1 * (0.8 + sz * 0.3), big > 0.3 ? 'tar' : 'dark');
        if (big < 0.6) for (let z = -1; z <= 1; z++) M.ball(M.add(M.add(ha, fore, 2), c.U, z * 1.7), 1.5, z ? 'dark' : 'plate', 1.3);
        const acr = onFloor ? c.S : M.norm(M.cross(fore, out));
        for (let z = 0; z < 4; z++) {
          const s4 = (z - 1.5) / 1.5, fw = onFloor ? way(b.F, 1, acr, s4 * 0.75, up, 0.28) : way(fore, 1, acr, s4 * (0.75 - fist * 0.55), out, -0.2);
          const base = M.add(M.add(ha, fore, 2.4), acr, s4 * 2 * sz);
          M.horn(base, fw, onFloor ? way(up, -1, b.F, 0.2) : way(fore, 0.5, out, -1 - fist), (3.6 + (1 - fist) * 3.6) * sz * (Math.abs(s4) > 0.9 ? 0.82 : 1), 1.35 * (0.7 + sz * 0.34), big > 0.25 ? 'tar' : 'plate', 4, 1.4);
        }
        drips.push([M.add(ha, fore, 2), 1, 1]);
      }
      drips.push([el, sd < 0 ? 0.9 : w * 0.7, k === 'L' ? 2 : 3]);
    }

    // ---------------------------------------------------------------- the helm
    // A tall shell in two halves. Each turns outward about its own hinge behind his ear, so the seam
    // down his face opens like a pair of jaws.
    const HZ = 1.42, T = Math.min(1, jaw) * 0.98, ct = Math.cos(T), st = Math.sin(T), seam = 0.28 + spill * 0.4 + jaw * 0.3;
    const HH = (sd, fw, s, u) => {       // a point of one half. s is always outward
      const x = fw + 3.4, y = s - 2.2;
      return h.at(head, (x * ct - y * st - 3.4) * HZ - jaw * 0.4, sd * (x * st + y * ct + 2.2 + seam * 0.4) * HZ, u * HZ);
    };
    const HD = (sd, fw, s, u) => M.norm(M.add(M.add(M.add(none, h.F, fw * ct - s * st), h.S, sd * (fw * st + s * ct)), h.U, u));
    thMass(h.at(head, -2.4, 0, 1), h.at(head, 0.6, 0, -3.6), 5, 4, 'void', 0);
    for (const sd of [-1, 1]) {
      const hm = (q, r, ra, rb, mat = 'helm', gl = 1.2) => thMass(HH(sd, ...q), HH(sd, ...r), ra * HZ, rb * HZ, mat, gl);
      hm([-2.4, 2.5, 3.4], [-1.6, 2.6, -2.6], 3.5, 3.1);                    // the side of the skull
      hm([-0.6, 1.7, 4.6], [3, 0.95, 1], 2.4, 1.5);                         // brow, down to the keel
      hm([3.3, 0.8, 1.2], [4.2, 0.6, -5.4], 1.3, 0.9, 'helm', 1.5);         // the keel itself
      hm([0.8, 2.9, 1], [1.9, 2.3, -5.2], 2, 1.3);                          // cheek
      hm([2, 1.7, -5.2], [4.1, 0.6, -7.8], 1.7, 0.6, 'helm', 1.4);          // chin, drawn down to a point
      hm([-3, 3.3, -1.8], [-4.6, 3.6, -5.6], 2.2, 1.4, 'dark');             // the neck guard flares out
      M.rod(HH(sd, 4.4, 1.2, 1.4), HH(sd, 4.9, 1, -6), 'edge', sd < 0 ? 0.86 : 0.66, 0.9);
      M.rod(HH(sd, -0.8, 4, 4.4), HH(sd, 2.6, 2.6, 1.8), 'edge', 0.5, 0.9);
      // three slots for breath, in the cheek
      for (let k = 0; k < 3; k++) M.rod(HH(sd, 2.4 - k * 0.1, 3.4, -1.2 - k * 1.5), HH(sd, 3.4 - k * 0.1, 2.5, -1.5 - k * 1.5), 'void', 0.1, 1.6);
      // open, the torn edges of the seam are its teeth
      if (jaw > 0.14) for (let k = 0; k < 5; k++) M.horn(HH(sd, 4.2 - Math.abs(k - 2) * 0.1, 0.5, 0.6 - k * 1.9), HD(sd, 0.55, -1, (k - 2) * -0.06), h.F, (2.6 + (k % 2) * 1.9) * Math.min(1, jaw * 1.6), 1.15, 'edge', 2, 1.2);
    }
    // the crest: an axe blade from the brow back past the nape, leaning on whichever half it split with
    {
      const CR = (fw, u) => HH(-1, fw, -1.6, u), off = thBand(w, 0.5, 0.62);
      const whole = [[3.2, 4.2], [4.4, 7.4], [2.6, 10.6], [-1.6, 13.8], [-8.6, 17.4], [-7, 13], [-9.6, 11.4], [-8, 8.4], [-9.2, 4], [-5.4, 2.6], [-1, 5]];
      // it snaps when he falls: a stump at the brow, and one long splinter swept back
      const snapped = [[2, 4.6], [1.6, 6.6], [-0.6, 6.4], [-1.8, 9], [-4, 7.4], [-8.6, 10.6], [-15.6, 10.8], [-10.4, 7.2], [-9.4, 4], [-5.4, 2.6], [-1, 5]];
      const pts = whole.map((q, k) => [lerp(q[0], snapped[k][0], off), lerp(q[1], snapped[k][1], off)]);
      const P = pts.map(q => CR(...q)), mid = CR(-3, lerp(8, 5.8, off)), side = HD(-1, 0, 1, 0);
      for (const s of [-1, 1]) for (let k = 0; k < P.length; k++) M.poly([M.add(mid, side, s * 1.5), P[k], P[(k + 1) % P.length]], 'helm', { b: s < 0 ? 0.04 : -0.02 });
      for (const k of off > 0.5 ? [1, 2, 3, 4, 5] : [1, 2, 3]) M.rod(P[k], P[k + 1], 'edge', 0.72, 0.8);
      M.rod(P[0], P[1], 'edge', 0.66, 0.8);
    }
    // a shorter blade stands up from each temple
    for (const sd of [-1, 1]) {
      const o = [HH(sd, 0.6, 4.2, 3), HH(sd, 1.4, 5.6, 8.4), HH(sd, -3.4, 7.2, sd < 0 ? 13.6 : 11.6), HH(sd, -2.8, 5.6, 7.6), HH(sd, -4.8, 4, 2.2)], e = HD(sd, 0, 1, 0);
      for (const z of [-0.6, 0.6]) M.poly(o.map(q => M.add(q, e, z)), 'helm', { b: z * 0.08 });
      M.rod(o[0], o[1], 'edge', 0.6, 1); M.rod(o[1], o[2], 'edge', 0.76, 1);
    }
    // what is behind the seam
    if (jaw > 0.1) {
      thMass(h.at(head, -2, 0, 2.4), h.at(head, 1.4 + jaw * 2, 0, -2.4), 3.8, 3.2, 'tar');
      for (let k = 0; k < 3; k++) { const s = (k - 1) * 1.7; M.horn(h.at(head, 2.4, s, -3 + k), way(h.F, 1, h.S, s * 0.16 + M.wave(k, 0.6) * 0.15, h.U, -0.3), neg(h.U), (4 + k % 2 * 4) * jaw, 1.2, 'tar', 4, 1.6); }
    }

    // ---------------------------------------------------------------- the hands on his back
    // Each has somewhere it holds on (a point on him) and somewhere it streams to once it lets go.
    const S0 = M.add(hump, c.U, 2.4), jig = (k, a) => M.wave(k * 2.1, 0.9) * a * (0.15 + pull), haL = hands.L, crest = HH(-1, -4.6, -1.6, 14);
    const spineAt = t => (t < 0.5 ? M.mix(c.at(chest, -8, 0, 2), m.at(belly, -7, 0, 0), t * 2) : M.mix(m.at(belly, -7, 0, 0), p.at(O, -6, 0, 4), t * 2 - 1));
    // [from, its middle, the hand, which way the fingers lie, spread, size, when it lets go]
    const grips = [
      [M.add(S0, c.S, 2), c.at(chest, 8, -9, 12), c.at(chest, 13.4, -4.4 + jig(0, 0.8), 3.6), way(c.U, -1, c.S, 0.75, c.F, 0.1), 1.1, 1.15, 0.1],
      [M.add(hump, c.F, -2), M.add(M.mix(hump, crest, 0.5), c.F, -9 - pull * 4), M.add(crest, c.F, jig(1, 0.8)), way(h.F, 1, h.U, -0.5), 0.9, 0.85, 0.0],
      [M.add(shL, c.U, -2), M.add(M.add(M.L(J.aL[1]), oL, 5 + pull * 3), c.F, -5), M.add(M.mix(haL.el, haL.ha, 0.45 + jig(2, 0.03)), haL.out, 3.4), way(haL.fore, 1, c.S, 0.5), 1, 1, 0.22],
      [c.at(chest, -8, 4, -1), c.at(belly, -4, 12, 4), c.at(belly, 7.6, 8, 2 + jig(3, 0.6)), way(c.S, -1, c.F, 0.3, c.U, -0.2), 0.9, 0.95, 0.3],
    ];
    // Outcry: every hand comes round the orb. Over his shoulders they cup it from below and behind.
    // Shoved forward, they are a ring behind it.
    const gather = clamp(J.gather || 0, 0, 1), thrust = clamp(J.thrust || 0, 0, 1.2), oR = (J.orb || 0) * 25, feeds = [];
    const hug = clamp(J.hug || 0, 0, 1), cups = clamp(J.cups || 0, 0, 1), cupped = [];
    const orbAt = M.mix(M.mix(M.add(M.add(chest, b.F, 9), up, 40 + oR * 0.75), M.add(M.add(chest, b.F, 47), up, 9), thrust), c.at(chest, 12 + oR * 0.45, 0, -5), hug);
    const lightOrbs = [];
    MO.st.orb = null;
    const reach = (free, root, id) => {
      const k = smooth(clamp(gather * 1.7 - id * 0.08, 0, 1));
      if (k < 0.01) return free;
      const ax = M.norm(M.mix(up, b.F, thrust)), e1 = b.S, e2 = M.cross(ax, e1), a = id / 9 * TAU + 0.3 + M.wave(id * 1.9, 0.21) * 0.16;
      const high = [-0.62, -0.05, -0.34][id % 3], flat = Math.sqrt(1 - high * high), v = way(e1, Math.cos(a) * flat, e2, Math.sin(a) * flat, ax, high);
      const end = M.add(orbAt, v, Math.max(5, oR) + 1.5 + M.wave(id * 2.3, 0.6) * 1.6);
      const half = M.mix(root, end, 0.5), mid = M.add(M.add(M.add(half, v, 11 + oR * 0.75 + M.wave(id * 3.1, 0.33) * 5), b.F, -7), up, 4 + M.wave(id, 0.27) * 4);
      if (J.feed > 0.05 && k > 0.8) feeds.push([root, mid, end, id]);
      return { mid: M.mix(free.mid, mid, k), end: M.mix(free.end, end, k), dir: M.norm(M.mix(free.dir, way(v, -0.5, ax, 1), k)), big: k * 0.4 };
    };
    grips.forEach(([from, via, to, dir, spread, size, when], k) => {
      if (k * 2 + 1 >= held * 9) return;
      const go = thBand(slack, when, when + 0.55), t = 0.06 + k * 0.17, root = M.mix(from, spineAt(t), go), sd = (k % 2 ? 1 : -1) * (0.45 + k * 0.1);
      const free = reach(THOLE.mane(M, root, t, sd, k, { b, c, m, drag, w, surge, pull, inv, floor, len: 19 + (k % 3) * 4, neg, way }), root, k);
      curve(root, M.mix(via, free.mid, go), M.mix(to, free.end, go), 3, 1.9);
      tar(M.mix(to, free.end, go), M.norm(M.add(M.add(none, dir, 1 - go), free.dir, go)), M.norm(M.add(M.add(none, M.cross(dir, up), 1 - go), b.S, go)), lerp(spread, 1.2, go), size + go * 0.15 + (free.big || 0));
      if (k < 2 && go < 0.5) drips.push([via, 0.5, 30 + k]);
    });
    // the ones that have nothing to hold. Standing, two grope at the air above his shoulder, one high
    // and one out to the side; wild, five are up along his back
    for (let k = 0; k < 5; k++) {
      const on = k < 2 ? 1 : thBand(w * 1.1 + slack * 0.1, 0.3 + k * 0.12, 0.6 + k * 0.12);
      if (on < 0.04 || k * 2 >= held * 9) continue;
      const t = 0.1 + k * 0.2, root = M.mix(M.add(M.add(hump, c.U, 2), oL, k * 5 - 2), spineAt(t), w), sd = (k % 2 ? 1 : -1) * (0.2 + (k % 3) * 0.34);
      const free = reach(THOLE.mane(M, root, t, sd, k + 4, { b, c, m, drag, w, surge, pull, inv, floor, len: (20 + (k % 3) * 6) * (0.6 + on * 0.4), neg, way }), root, k + 4);
      const sway = M.wave(k * 3.3, 0.16) * 3, tall = [21, 11][k % 2] * (0.75 + spill * 0.4 + pull * 0.3), side = [5, 13][k % 2] * (1 + pull * 0.3);
      const mid = M.add(M.add(M.add(root, oL, side * 0.9), c.U, tall * 0.4), c.F, -7), end = M.add(M.add(M.add(M.add(root, oL, side * 0.8 + sway), c.U, tall), c.F, -7 - pull * 6), drag, 6);
      const E = M.mix(end, free.end, w), Q = M.mix(mid, free.mid, w);
      curve(root, Q, E, 3.1, 1.9);
      tar(E, M.norm(M.mix(M.norm(M.sub(E, Q)), free.dir, gather * w)), way(c.S, 1, b.F, 0.3 * (k - 1)), 1.1 + M.wave(k * 1.9, 0.35) * 0.25, 1.05 + (free.big || 0));
      if (cups > 0.08 && k < 5) cupped.push([M.add(E, M.norm(M.sub(E, Q)), 6 + cups * 3), (6.6 + M.wave(k * 2.7, 0.8)) * cups]);
    }
    for (const [q, r] of cupped) { THOLE.orb(M, q, r, { tar, curve }, up); lightOrbs.push(MO.st.orb); }
    MO.st.orb = null;
    // what they feed it: lumps that squeeze up their arms, one after another
    const lumps = [];
    for (const [r0, v, e, id] of feeds) for (let n = 0; n < 2; n++) {
      const z = (tick * 0.062 + id * 0.37 + n * 0.5) % 1, q = M.mix(M.mix(r0, v, z), M.mix(v, e, z), z);
      M.ball(q, (4.3 - z * 0.8) * clamp(J.feed, 0, 1), 'tar', 1.3); lumps.push(q);
    }
    if (oR > 1) THOLE.orb(M, orbAt, oR, { tar, curve }, up);

    // ---------------------------------------------------------------- the sword
    THOLE.sword(M, M.L(J.aR[2]), M.norm(M.D(J.w)), c.S, J, f);

    // ---------------------------------------------------------------- what drips off him
    // A drop swells, lets go, falls and lands. Its thread is drawn with everything else, so it passes
    // behind and in front of him properly.
    const fall = [];
    for (const d of [[hump, 1, 4], [M.add(shL, oL, 5), 1, 5], [HH(1, 4, 0.4, -7.6), 0.7 + jaw, 6], [c.at(belly, 7, 1, 1), 0.7, 7], [p.at(O, 6, -3, -2), 0.6, 8], [p.at(O, -6, 3, -2), 0.5, 9], [waist, w, 10], [M.add(belly, up, -5), w, 11], ...drips]) {
      const [q, amt, id] = d, pace = 0.028 + hash2(id, 3) * 0.02, t = (tick * pace + hash2(id, 8) * 5) % 1, want = amt * spill * 1.5;
      if (want < 0.16) continue;
      const n1 = Math.floor(tick * pace + hash2(id, 8) * 5), hx = (hash2(id, n1) - 0.5) * 3, at = { x: q.x + hx, y: q.y, u: q.u };
      const len = Math.min(8, 2 + want * 5) * smooth(Math.min(1, t / 0.55)) * (t > 0.6 ? Math.max(0, 1 - (t - 0.6) * 4) : 1);
      if (len > 0.8) { const z = low(M.add(at, up, -2 - len)); thMass(M.add(at, up, -1), z, 1, 0.7, 'tar', 1.4); if (t < 0.6) M.ball(z, 0.7 + want * 0.4, 'tar', 1.6); }
      if (t >= 0.6) fall.push([M.add(at, up, -2 - Math.min(8, 2 + want * 5)), t, want, id]);
    }
    M.flush();
    THOLE.edgelight(K, spill);

    // ================================================================ light, after the rest
    const glowOn = (q, r, a, col = C.glow) => { if (M.seen(q, 4)) M.glow(q, r, a, col); };
    const heat = clamp(0.25 + hot * 0.75, 0, 1), beat = 0.5 + 0.5 * Math.sin(tick * 0.5), bile = v => R.bile[clamp(Math.floor(v * R.bile.length), 0, R.bile.length - 1)];
    // the seam down his face: brightest in the middle, where his eyes should be
    for (let k = 0; k <= 22; k++) {
      const t = k / 22, u = lerp(5, -7, t), eye = Math.exp(-Math.pow((u - 0.2) / 1.7, 2)), q = h.at(head, (lerp(4.5, 5, t)) * HZ * 0.98, 0, u * HZ);
      if (M.face(h.F) < -0.02 || jaw > 0.45) break;
      const v = 0.2 + eye * 0.75 + heat * 0.25 - Math.abs(t - 0.45) * 0.3;
      M.dot(q, eye > 0.5 ? C.eyeP : bile(v), 3.6);
      if (eye > 0.62 && M.face(h.F) > 0.3) M.dot(M.add(q, h.S, 1), bile(0.75), 3.6);
    }
    if (jaw <= 0.45 && M.face(h.F) > 0.05) glowOn(h.at(head, 6, 0, 0.2), 5, 0.16 + hot * 0.2);
    // open: a furnace, and two uneven lights deep inside it
    if (jaw > 0.2 && M.face(h.F) > -0.15) {
      const o = Math.min(1, jaw);
      for (let k = 0; k < 26 * o; k++) { const s = (hash2(k, 51) - 0.5) * 6 * o, u = 1.5 - hash2(k, 52) * 8; M.dot(h.at(head, 3.4 + hash2(k, 53) * 1.2, s, u), bile(0.3 + hash2(k, tick >> 1) * 0.4 + heat * 0.2 - Math.abs(s) * 0.06), 2.6); }
      for (const [s, u] of [[-1.7, 1.9], [1.3, 0.5]]) { const q = h.at(head, 5.2, s, u); for (const [x, y] of [[0, 0], [0, 1]]) M.dot(M.add(M.add(q, h.S, x), h.U, y), C.eyeP, 3.6); }
      glowOn(h.at(head, 6, 0, -1), 8 + o * 5, (0.16 + 0.2 * heat) * o, C.glow);
    }
    if (oR > 1) THOLE.orbLight(K, MO.st.orb, Math.sin(tick * 0.9));
    for (const o of lightOrbs) THOLE.orbLight(K, o, Math.sin(tick * 0.9 + o.q.x));
    for (const q of lumps) { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-1, 0]]) M.dot(M.add(M.add(q, b.S, x), up, y), bile(0.75), 6); glowOn(q, 5, 0.1); }
    if (oR > 1) M.glow(orbAt, oR * 3 + 8, 0.1, C.glow);
    if (J.bier > 0.2) { const q = M.add(hands.R.ha, M.norm(M.D(J.w)), 32); M.glow(q, 26 * J.bier, 0.22, C.glow); }
    // cracks. They branch out of the burst shoulder across the breastplate, and down the right arm as
    // he loses himself
    const crack = (pts, v, on = 2.4) => { for (let k = 0; k + 1 < pts.length; k++) M.line(pts[k], pts[k + 1], bile(v - k * 0.09), on, true); };
    const lit = 0.3 + heat * 0.35 + beat * 0.1 * spill;
    if (M.face(c.F) > -0.2) {
      crack([c.at(chest, 5.6, -11, 5.4), c.at(chest, 8.6, -9.4, 0), c.at(chest, 9.6, -5.6, -5), c.at(belly, 9, -1.4, 0.4), c.at(belly, 7.6, 3.4, -3)], lit + 0.2, 4);
      crack([c.at(chest, 9.6, -5.6, -5), c.at(belly, 7, -6.6, 0)], lit, 4);
      if (spill > 0.5 || w > 0.3) crack([c.at(chest, 9.4, 2, 3.4), c.at(chest, 8.6, 6, 1), c.at(chest, 6, 10, 3)], lit, 3.4);
    } else crack([c.at(chest, -9.6, -3, 4), c.at(chest, -10, 1, 0), c.at(belly, -8, -1, 2)], lit, 3.4);
    for (const k of w > 0.2 ? ['L', 'R'] : ['L']) {
      const [sh, el, ha] = J['a' + k].map(M.L), { out } = hands[k];
      crack([M.add(M.mix(sh, el, 0.3), out, 4.6), M.add(M.mix(sh, el, 0.6), out, 4), M.add(el, out, 4.2)], lit, 4);
      crack([M.add(M.mix(el, ha, 0.1), out, 4.4), M.add(M.mix(el, ha, 0.32), out, 5), M.add(M.mix(el, ha, 0.5), out, 4.6)], lit + 0.1, 4);
    }
    // the wet hollows of the burst shoulder, pulsing one after another
    for (let k = 0; k < 8; k++) {
      const q = M.add(M.add(M.add(hump, c.S, (hash2(k, 21) - 0.5) * 11), c.U, (hash2(k, 22) - 0.4) * 9), M.face(c.F) > 0 ? c.F : neg(c.F), 6 * bulge), v = 0.25 + heat * 0.4 + 0.25 * Math.sin(tick * 0.4 - k * 0.8);
      if (hash2(k, 23) < 0.3 + spill * 0.8) { M.dot(q, bile(v + 0.1), 7); if (k % 2) M.dot({ ...q, x: q.x + 1 }, bile(v - 0.1), 7); if (k < 3) glowOn(q, 5, 0.07 + spill * 0.07); }
    }
    glowOn(hump, 12, 0.06 + spill * 0.1 + pull * 0.1);
    // between the parted plates of his back
    if (w > 0.2) for (let k = 0; k < 7; k++) { const t = k / 6, q = M.add(spineAt(t), b.U, 1); M.dot(q, bile(lit + 0.1), 5); M.dot(M.add(q, b.F, 1), bile(lit - 0.1), 5); if (k % 3 === 1) glowOn(q, 8, 0.1 * w); }
    // drops in the air, and where they land
    if (!shadow) for (const [q, t, want, id] of fall) {
      const k = (t - 0.6) / 0.4, gone = q.u - floor, d = k * k * 150;
      if (d < gone) { const z = M.add(q, up, -d); M.dot(z, R.tar[6], 2); M.dot(M.add(z, up, 1), R.tar[3], 2); M.dot(M.add(z, up, 2), R.tar[2], 2); }
      else if (k < 0.97) { const s = Math.round(1 + (k - Math.sqrt(gone / 150)) * 7); for (const x of [-s, s]) M.dot({ x: q.x + x, y: q.y, u: floor + 0.6 + (s < 3 ? 1 : 0) }, R.tar[id % 2 ? 6 : 7], 2); }
    }
  },

  // A hand of the rot and the arm behind it.
  kitOf(M, floor) {
    const low = q => { q.u = Math.max(floor + 1, q.u); return q; }, neg = v => ({ x: -v.x, y: -v.y, u: -v.u });
    return {
      // an arm from a to z, bending through v, thinner at the wrist, with a knot at the elbow
      curve(a, v, z, ra, rb) {
        const N = 5; let q = a;
        for (let i = 1; i <= N; i++) {
          const t = i / N, e = low(M.mix(M.mix(a, v, t), M.mix(v, z, t), t));
          thMass(q, e, lerp(ra, rb, (i - 1) / N) + (i === 3 ? 0.35 : 0), lerp(ra, rb, t), 'tar', 0.9); q = e;
        }
      },
      // the hand at its end: a palm, four fingers and a thumb. d: the way it points, e: across it
      tar(at, d, e, spread, size) {
        const nrm = M.norm(M.cross(d, e)), x = M.norm(M.cross(nrm, d));
        low(at); thMass(at, M.add(at, d, 2.2 * size), 2.3 * size, 3 * size, 'tar', 1.2);
        for (let i = 0; i < 3; i++) {
          const s = i - 1;
          M.horn(M.add(M.add(at, d, 3.4 * size), x, s * 2.9 * size), M.norm(M.add(d, x, s * 0.72 * spread)), neg(nrm), (7.6 - Math.abs(s) * 1.4) * size, 1.45 * size, 'tar', 3, 1);
        }
        M.horn(M.add(at, x, -2.6 * size), M.norm(M.add(M.add(d, x, -1.4 * spread), nrm, -0.3)), d, 5.4 * size, 1.25 * size, 'tar', 2, 1.2);
      },
    };
  },

  // Where a loose hand goes: up off his spine and back along it, trailing as he moves. surge brings
  // them all forward over his head.
  mane(M, root, t, sd, id, { b, c, drag, surge, pull, inv, floor, len, neg, way }) {
    const lick = M.wave(id * 2.7, 0.3), lick2 = M.wave(id * 1.3 + 2, 0.22), back = -0.75 + surge * 1.7;
    const d1 = way(b.U, 1.05 + surge * 0.35, b.F, back * 0.55, b.S, sd * 0.8, drag, 0.3), d2 = way(b.U, 0.3 - surge * 0.1 + lick * 0.18, b.F, back * 1.2, b.S, sd * 0.5 + lick2 * 0.25, drag, 0.9);
    const mid = M.add(root, d1, len * 0.56), end = M.add(mid, d2, len * (0.58 + surge * 0.25));
    const dir = M.norm(M.add(d2, b.U, 0.25 + lick * 0.2));
    if (inv < 0.02) return { mid, end, dir };
    // He is on his back, so they are underneath him. They reach the floor on either side, and walk.
    const s = id % 2 ? 1 : -1, beat = MO.tick * 0.42 + id * 2.2, step = Math.sin(beat), up = Math.max(0, Math.cos(beat)) * 3.5, k = smooth(clamp(inv * 1.4 - 0.2, 0, 1));
    const foot = M.add(M.add(root, b.S, s * (22 + (id % 3) * 6)), b.F, (id % 4 - 1.5) * 3 + step * 4), knee = M.add(M.add(root, b.S, s * (15 + (id % 3) * 4)), b.F, step * 2);
    foot.u = floor + 2 + up; knee.u = root.u + 3 + (id % 2) * 3;
    return { mid: M.mix(mid, knee, k), end: M.mix(end, foot, k), dir: M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, dir, 1 - k), way(b.S, s, b.F, 0.5, { x: 0, y: 0, u: 1 }, -0.25), k)) };
  },

  // Bier: two blades side by side on one hilt, the near one shorter. hand, the way it points, across.
  sword(M, hand, d, side, J, f) {
    const n0 = M.cross(d, side), n = Math.hypot(n0.x, n0.y, n0.u) < 0.2 ? M.norm(M.cross(d, { x: 0, y: 0, u: 1 })) : M.norm(n0);
    const e = M.norm(M.cross(n, d)), at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), n, z), hot = J.hot, w = J.wild;
    // stuck in the floor, only what is above it shows
    const cut = d.u < -0.15 ? (hand.u - MO.floor) / -d.u : 1e9;
    thMass(at(-13), at(6), 1.4, 1.4, 'grip', 0.6);
    for (const x of [-10, -6.5, -3]) thMass(at(x), at(x + 0.8), 1.8, 1.8, 'linen', 0.5);
    M.ball(at(-14.5), 2.3, 'plate', 1.5); M.horn(at(-16), thNeg(d), thNeg(d), 3, 1.2, 'edge', 2);
    // a heavy cross, its arms turned down toward the blades like the handles of a litter
    thMass(at(6, -5), at(6, 5), 2, 2, 'plate', 1.4);
    for (const s of [-1, 1]) { thMass(at(6, s * 5), at(8.4, s * 9.6), 1.7, 1.1, 'plate', 1.5); thMass(at(8.4, s * 9.6), at(12.4, s * 10.2), 1.1, 0.6, 'edge', 1.3); }
    thMass(at(7), at(13), 3.1, 2.6, 'dark', 1.2);
    for (const s of [-1, 1]) {
      const snapped = s < 0 && f.m.blade, L = Math.min(s > 0 ? 60 : snapped ? 23 : 48, cut), w0 = 1.5, w1 = 5, z = 0.8, tip = L >= cut ? L : L - 7;
      if (L < 14) continue;
      // each blade is bevelled, and comes to its point on the outside edge
      const M1 = (w0 + w1) / 2 * s, lit = s < 0 ? -0.04 : 0.08;
      for (const zz of [z, -z]) {
        M.poly([at(11, w0 * s), at(11, M1, zz), at(tip, M1, zz), at(tip, w0 * s)], 'steel', { b: lit - 0.12 });
        M.poly([at(11, M1, zz), at(13, w1 * s), at(tip, w1 * s), at(tip, M1, zz)], 'steel', { b: lit + 0.06 });
        if (L < cut) M.poly([at(tip, w0 * s), at(tip, M1, zz), at(L, w1 * s * 0.94), at(tip, w1 * s)], 'steel', { b: lit + 0.14 });
      }
      M.rod(at(13, w1 * s), at(L, w1 * s * 0.94), 'edge', s > 0 ? 0.86 : 0.64, 0.9);
      M.rod(at(13, w0 * s), at(tip, w0 * s), 'steel', 0.3, 0.6);
      if (hot > 0.45) M.rod(at(14, w0 * s * 0.9), at(Math.min(tip, 14 + (tip - 14) * clamp((hot - 0.45) * 2.4, 0, 1)), w0 * s * 0.9), 'bile', 0.3 + hot * 0.5, 1.4);
    }
    // light gathers between them, from the hilt out, and strains to get away
    const bier = J.bier || 0;
    if (bier > 0.03) {
      for (let k = 0; k < 8; k++) {
        const x = 15 + k * 4.4, on = clamp(bier * 1.5 - k * 0.07, 0, 1);
        if (on > 0 && x < Math.min(48, cut - 2)) M.ball(at(x, M.wave(k * 1.9, 0.9) * 0.9, M.wave(k * 2.3, 0.7) * 0.8), (1.5 + 1.5 * bier + 0.5 * M.wave(k * 1.3, 1.1)) * on, 'bile', 1);
      }
      for (const s of [-1, 1]) M.rod(at(14, 5.4 * s), at(Math.min(14 + 44 * bier, s > 0 ? 58 : 46, cut), 5.4 * s), 'bile', 0.45 + bier * 0.4, 1.5);
      for (let k = 0; k < 4; k++) { const x = 18 + k * 8 + M.wave(k, 0.5) * 2, side2 = k % 2 ? 1 : -1; if (x < cut - 4) M.horn(at(x, 4.6 * side2), M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, e, side2), d, 0.7)), d, (4 + 5 * Math.max(0, M.wave(k * 2.1, 0.8))) * bier, 1.1, 'tar', 3, 1.2); }
    }
    // what used to be slung between them: the last of a bandage, or the rot
    const rungs = w > 0.4 || hot > 0.6 ? [18, 24, 29, 35, 41] : [16, 19];
    for (const x of rungs) if (x < Math.min(46, cut - 2)) thMass(at(x, -2.2), at(x + (hash2(x, 4) - 0.5) * 5, 2.2), 0.9, 0.9, rungs.length > 2 ? 'tar' : 'linen', 1);
    if (rungs.length < 3) for (const x of [14.5, 17.5, 20.5]) if (x < cut) thMass(at(x, -4.4), at(x + 1.4, 4.4), 1.5, 1.5, 'linen', 0.6);
  },

  // Worn metal catches a thin warm edge on the side the light is on. The rot catches its own light on
  // the other side, so each can be told from the other, and both from a dark room.
  edgelight(K, spill) {
    const { SW, w, h, col } = PR, B = SC.b, v = SC.v, N = SC.m, tar = K.m.tar, skip = [K.m.bile, K.m.void, K.m.linen, K.m.tag];
    if (K.shadow) return;
    for (let y = Math.max(1, B[1]); y <= Math.min(h - 2, B[3]); y++) for (let x = Math.max(1, B[0]); x <= Math.min(w - 2, B[2]); x++) {
      const i = y * SW + x, k = N[i];
      if (!k || skip.includes(k)) continue;
      const u = !N[i - SW], l = !N[i - 1], r = !N[i + 1], d = !N[i + SW];
      if (k === tar) {
        // where it lies over armour or air, its lower right edge glows a little
        const air = r || d, over = !air && ((N[i + 1] !== tar && N[i + 1]) || (N[i + SW] !== tar && N[i + SW]));
        const thin = (l && r) || (u && d), rot = hash2(x >> 2, y >> 2, 5);
        if (air && !thin) col[i] = TH_RIM[rot > 0.8 - spill * 0.25 ? 2 : rot > 0.2 ? 1 : 0];
        else if (air) col[i] = TH_RIM[rot > 0.6 ? 1 : 0];
        else if (over) col[i] = TH_RIM[0];
        continue;
      }
      if (!(u || l || r)) continue;
      const a = (v[i] > 0.66 ? 4 : v[i] > 0.42 ? 3 : v[i] > 0.24 ? 2 : 1) - (u || l ? 0 : 2) - (l && r ? 1 : 0);
      if (a > 0) col[i] = TH_EDGE[a];
    }
  },
};
const thNeg = v => ({ x: -v.x, y: -v.y, u: -v.u });
