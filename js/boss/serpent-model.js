'use strict';
// The serpent's look (a concept). Its own skeleton, built for a snake: no legs, 34 vertebrae from the
// back of the skull to the tail, thickest a third of the way down, a flat viper's head with a hinged
// jaw, a hood of bone ribs on the neck, and a bony spade at the tail tip for digging.
//
// Near-black olive scales with a bronze sheen, a pale belly, pale chevrons down the back. The only
// colour is its venom (eyes, fangs, the hood's veins when it means to attack, and what it spits).
// A hunter's greatsword has been stuck through its body for longer than anyone knows. In the second
// half it pulls the sword out and fights with it, in its jaws or wound in its tail.
//
// J (world units, made by SpBody): root, pts (the spine, 0 = neck), R (radius of each, art pixels),
// head + hF/hS/hU (the head's frame), jaw, hood, lit (venom showing 0..1), tongue, sword, holes,
// tail2 (a tail coming up out of the ground somewhere else), wound.

const SP_N = 34, SP_SEG = 6.6;
// how thick it is along its length (art pixels): a slim neck, a heavy middle, a long taper
const SP_R = Array.from({ length: SP_N }, (_, i) => {
  if (i < 12) return 5.6 + (10.4 - 5.6) * smooth(i / 12);
  const q = (i - 12) / (SP_N - 13);
  return Math.max(2, 10.4 * (1 - 0.82 * Math.pow(q, 1.25)));
});
const SP_BLADE = 82;   // the greatsword's blade, art pixels (the hunter is 38 tall)

const SP_KIT = {
  name: 'The serpent', box: [240, 200, 130], tilt: 0.52, burn: 1.4,
  pal: {
    scale: [['#030504', '#080c0a', '#0e1612', '#16221a', '#203024', '#30422c', '#4e5e3a', '#828a52', '#c4bc84'], 'body', 3],
    belly: [['#1a140c', '#302618', '#4a3c28', '#6a5a3c', '#8e7e5a', '#b8aa80', '#ded2a8'], 'bone'],
    plate: [['#040504', '#0a0e0a', '#141a12', '#20281a', '#323c28', '#56603e', '#949a6a'], 'body'],
    bone: [['#262016', '#463c2c', '#726448', '#a29270', '#cec29a', '#f0e8cc'], 'bone'],
    hood: [['#0c100a', '#18200f', '#263218', '#384624', '#4e5c30', '#6c7842', '#949a62'], 'veil', 4],
    maw: [['#100308', '#280812', '#461020', '#6e1e30', '#9a3a46'], 'body'],
    fang: [['#38321f', '#77704c', '#c0b890', '#ece6c6', '#ffffff'], 'bone'],
    iron: [['#07080b', '#101319', '#1b1f27', '#292e38', '#3c434e', '#59616c', '#848d96', '#c0c8cc'], 'iron', 6],
    edge: [['#2a2e34', '#5a626a', '#9aa2a6', '#d6dcdc', '#ffffff'], 'iron'],
    grip: [['#100a06', '#20160c', '#362614', '#523a20', '#70522e'], 'body', 4],
    mud: [['#0c0f0a', '#161c12', '#222a1a', '#323c26', '#4a5436', '#646e48'], 'body', 2],
    venom: [['#1c2806', '#3e5810', '#7aa01c', '#c2e040', '#f2ffb4'], 'fire', 9],
    poolc: [['#0e1404', '#24340a', '#46601a', '#7a9a2a', '#c2e040'], 'fire'],
    blood: [['#1a0406', '#4a0a10', '#7e141c', '#b02a2a'], 'body', 5],
  },
  light: { eye: '#f2ffb4', glow: '#a8e030', venom: '#c2e040', hot: '#eaff8a', glint: '#ffffff' },
  lightS: { venom: '#a090ff', glint: '#ffffff' },

  paint(M, J, K, f) {
    const R = K.R, Z = { x: 0, y: 0, u: 0 }, UP = { x: 0, y: 0, u: 1 }, lit = K.shadow ? 0.6 : J.lit || 0;
    const P = J.pts.map(M.L), N = P.length, RR = J.R;
    const tan = i => M.norm(M.sub(P[Math.max(0, i - 1)], P[Math.min(N - 1, i + 1)]));   // toward the head
    const hf = M.fr(J, 'h'), H = M.L(J.head), HS = 1.32 * (J.sc || SP_SC), at = (x, y, z) => hf.at(H, x * HS, y * HS, z * HS);
    const hdir = (x, y, z) => M.norm(M.add(M.add(M.add(Z, hf.F, x), hf.S, y), hf.U, z));
    // Each vertebra's side and back. The side is carried down from the head one vertebra at a time, so
    // it can never flip from one side to the other when the neck stands upright (that threw the hood
    // ribs and the belly across the neck). Where the body lies along the floor it is drawn back to
    // level, so the belly stays underneath.
    const frames = (pts, s0) => {
      const n = pts.length, out = []; let s = s0;
      for (let i = 0; i < n; i++) {
        const t = M.norm(M.sub(pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]));
        s = M.norm(M.add(s, t, -(s.x * t.x + s.y * t.y + s.u * t.u)));
        // where it lies flat, turn the side (about the spine) toward its true side, so the belly is underneath
        let h = M.cross(UP, t); const hl = Math.hypot(h.x, h.y, h.u), w = clamp((hl - 0.25) / 0.4, 0, 1);
        if (w > 0) {
          h = M.norm(h); const ts = M.cross(t, s), th = Math.atan2(ts.x * h.x + ts.y * h.y + ts.u * h.u, s.x * h.x + s.y * h.y + s.u * h.u) * w;
          s = M.norm(M.add(M.add(Z, s, Math.cos(th)), ts, Math.sin(th)));
        }
        const back = M.norm(M.cross(t, s));
        out.push({ t, s, back, belly: { x: -back.x, y: -back.y, u: -back.u } });
      }
      return out;
    };
    const fr = frames(P, hf.S);
    // twice as many joints for the skin, through the same points, so it reads as one smooth body
    const fine = (pts, rr) => {
      const Q = [], QR = [];
      for (let i = 0; i < pts.length; i++) {
        Q.push(pts[i]); QR.push(rr[i]);
        if (i < pts.length - 1) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; Q.push({ x: (-a.x + 9 * b.x + 9 * c.x - d.x) / 16, y: (-a.y + 9 * b.y + 9 * c.y - d.y) / 16, u: (-a.u + 9 * b.u + 9 * c.u - d.u) / 16 }); QR.push((rr[i] + rr[i + 1]) / 2); }
      }
      return [Q, QR];
    };
    // what is below the floor is not drawn (the tail when it digs)
    const cut = (a, b) => {
      if (a.u >= 0 && b.u >= 0) return [a, b];
      if (a.u < 0 && b.u < 0) return null;
      const k = a.u / (a.u - b.u), c = M.mix(a, b, k);
      return a.u < 0 ? [c, b, 1] : [a, c, 2];
    };
    const body = (pts, rr, frames, from = 0) => {
      for (let i = from; i < pts.length - 1; i++) {
        const s = cut(pts[i], pts[i + 1]);
        if (!s) continue;
        const ra = rr[i] * (s[2] === 1 ? 0.6 : 1), rb = rr[i + 1] * (s[2] === 2 ? 0.6 : 1);
        M.mass(s[0], s[1], ra, rb, 'scale', 1.25);
        // the pale belly shows underneath, and down the front of a raised neck
        const ba = frames[i].belly, bb = frames[i + 1].belly;
        if (rr[i] > 3) M.mass(M.add(s[0], ba, ra * 0.4), M.add(s[1], bb, rb * 0.4), ra * 0.7, rb * 0.7, 'belly', 0.8);
      }
    };
    { const [Q, QR] = fine(P, RR); body(Q, QR, frames(Q, hf.S)); }

    // ---- the tail spade: a flat blade of bone, edge on to the ground, for digging
    const tip = P[N - 1], tt = fr[N - 1];
    if (tip.u > -6) {
      const Q = J.sc || SP_SC, out = M.norm(M.sub(tip, P[N - 2])), side = tt.back, e = M.add(tip, out, 11 * Q), m1 = M.add(M.add(tip, out, 3.5 * Q), side, 4.2 * Q), m2 = M.add(M.add(tip, out, 3.5 * Q), side, -4.2 * Q);
      const q = [M.add(tip, out, -1.5), m1, e, m2];
      if (Math.min(...q.map(p => p.u)) > 0) M.poly(q, 'bone', { b: 0.06, edge: 0.75 });
      else if (e.u > 0) M.mass(M.add(tip, out, 1), e, 2.2, 0.6, 'bone', 1.6);
    }

    // ---- a tail out of the ground somewhere else
    if (J.tail2) {
      const T2 = J.tail2.pts.map(M.L), f2 = frames(T2, { x: 1, y: 0, u: 0 });
      { const [Q, QR] = fine(T2, J.tail2.R); body(Q, QR, frames(Q, { x: 1, y: 0, u: 0 })); }
      const top = T2[0], dn = M.norm(M.sub(T2[0], T2[1]));
      if (top.u > 2 && !J.tail2.sword) M.poly([M.add(top, dn, -1), M.add(M.add(top, dn, 4), f2[0].s, 4.6), M.add(top, dn, 13), M.add(M.add(top, dn, 4), f2[0].s, -4.6)], 'bone', { b: 0.08, edge: 0.8 });
    }

    // ---- dirt thrown up round a hole
    for (const h of J.holes || []) {
      const c = M.L(h.p), r = h.r;
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + h.seed, w = r * (0.85 + hash2(k, h.seed * 10) * 0.35); M.ball({ x: c.x + Math.cos(a) * w, y: c.y + Math.sin(a) * w, u: 0.6 }, 2.4 + hash2(k, 3, h.seed * 10) * 2.2 * h.k, 'mud', 0.6); }
    }

    // ---- the ground heaving over something moving underneath
    for (const b of J.bumps || []) {
      const c = M.L(b.p);
      for (let k = 0; k < 8; k++) { const a = hash2(k, b.seed) * TAU, d = 1 + hash2(k, 2, b.seed) * 7, j = b.shake && f.tick % 2 ? 1 : 0; M.ball({ x: c.x + Math.cos(a) * d + j, y: c.y + Math.sin(a) * d, u: 1.5 - d * 0.15 }, 2.4 + hash2(k, 4, b.seed) * 2.6 - d * 0.12, 'mud', 0.7); }
    }

    // ---- the head: flat and wide at the back like a viper's, with heavy brows
    M.mass(at(-9, 0, 0.8), at(3, 0, 1.6), 6.2 * HS, 5.2 * HS, 'scale', 1.2);
    for (const s of [-1, 1]) M.mass(at(-8, s * 4.6, -0.4), at(-1, s * 3.8, 0.2), 4.6 * HS, 3.8 * HS, 'scale', 1.2);
    M.mass(at(2, 0, 0.8), at(10.5, 0, -0.2), 4.6 * HS, 2.9 * HS, 'scale', 1.3);
    for (const s of [-1, 1]) M.mass(at(-4, s * 4.2, 3.8), at(5, s * 2.8, 3), 2.4 * HS, 1.5 * HS, 'plate', 1.8);
    // horns: two long, swept back, and two short below them
    const horns = [];
    for (const s of [-1, 1]) {
      horns.push(M.horn(at(-6, s * 3.8, 4.6), hdir(-0.75, s * 0.42, 0.55), hdir(-1, s * 0.15, -0.15), 17 * HS, 2.1 * HS, 'bone', 5, 1.5));
      M.horn(at(-9.5, s * 5.6, 1), hdir(-0.8, s * 0.6, 0.1), hdir(-1, s * 0.2, 0), 8 * HS, 1.5 * HS, 'bone', 3, 1.5);
    }
    // the lower jaw swings down from the back of the head
    const ja = (J.jaw || 0) * 1.2, jd = hdir(Math.cos(ja), 0, -Math.sin(ja)), hinge = at(-7, 0, -2.2), chin = M.add(hinge, jd, 16.5 * HS);
    for (const s of [-1, 1]) M.mass(M.add(hinge, hf.S, s * 4.2 * HS), M.add(M.add(hinge, jd, 15.5 * HS), hf.S, s * 1.5 * HS), 2.7 * HS, 1.6 * HS, 'scale', 1.3);
    M.mass(M.mix(hinge, chin, 0.55), chin, 2.2 * HS, 1.6 * HS, 'belly', 1);
    if (J.jaw > 0.06) M.mass(at(-6, 0, -0.6), M.mix(at(7, 0, -1.4), chin, 0.45), 3.6 * HS, 2.4 * HS, 'maw', 0.6);
    // fangs swing forward as it opens
    const fangs = [];
    for (const s of [-1, 1]) fangs.push(M.horn(at(8, s * 2.3, -1.6), hdir(0.12 + J.jaw * 0.7, 0, -1 + J.jaw * 0.3), hdir(-0.6, -s * 0.1, -0.35), 8 * HS, 1.15 * HS, 'fang', 4, 1.9));
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) M.horn(M.add(M.add(hinge, jd, (7 + k * 2.2) * HS), hf.S, s * 2 * HS), hdir(0, 0, 1), hdir(0.3, 0, 1), 1.6, 0.5, 'fang', 1, 1.5);

    // ---- the hood: six ribs a side on the neck, with a torn skin between them. Folded, each rib lies
    // along the neck, following its curve; open, they fan out round the head. No part of a rib may sit
    // inside the neck: anything that would is pushed back out to the skin.
    const hood = J.hood || 0, ho = Math.pow(hood, 0.8), rib = [11, 16, 20, 21, 18, 13].map(v => v * (J.sc || SP_SC)), ribs = [];
    const outside = p => {
      for (let j = 0; j < 12; j++) { const d = M.sub(p, P[j]), l = Math.hypot(d.x, d.y, d.u), r = RR[j] + 0.9; if (l < r && l > 0.01) p = M.add(P[j], d, r / l); }
      return p;
    };
    for (const s of [-1, 1]) {
      const row = [];
      for (let k = 0; k < 6; k++) {
        const i = 2 + k, F0 = fr[i], side = M.add(Z, F0.s, s), root = M.add(P[i], side, RR[i] * 0.94);
        const f1 = fr[i + 1], f2 = fr[i + 2];
        const midF = M.add(M.add(P[i + 1], f1.s, s * RR[i + 1] * 1.04), f1.back, RR[i + 1] * 0.12), tipF = M.add(M.add(P[i + 2], f2.s, s * RR[i + 2] * 1.06), f2.back, RR[i + 2] * 0.22);
        const dir = M.norm(M.add(M.add(M.add(Z, side, 1), F0.t, 0.32 - k * 0.13), hf.F, 0.16)), L = rib[k];
        const tipO = M.add(M.add(root, dir, L), F0.t, -L * 0.06), midO = M.add(M.mix(root, tipO, 0.5), F0.t, L * 0.05);
        const mid = outside(M.mix(midF, midO, ho)), tip = outside(M.mix(tipF, tipO, ho));
        M.mass(root, mid, 1.0, 0.75, 'bone', 1.6); M.mass(mid, tip, 0.75, 0.4, 'bone', 1.6);
        row.push([root, tip, mid]);
      }
      if (hood > 0.22) for (let k = 0; k < 5; k++) {
        const [a0, a1, am] = row[k], [b0, b1, bm] = row[k + 1], ta = 0.88 - hash2(k, s) * 0.14, tb = 0.9 - hash2(k + 1, s) * 0.14;
        M.poly([a0, am, bm, b0], 'hood', { b: [0.1, 0.14, 0.14, 0.1] });
        M.poly([am, M.mix(am, a1, ta * 1.6 - 0.6), M.mix(bm, b1, tb * 1.6 - 0.6), bm], 'hood', { b: [0.14, 0.18, 0.18, 0.14] });
      }
      ribs.push(row);
    }

    // ---- the greatsword
    const SW = J.sword;
    if (SW) spSword(M, SW, K, f);
    // the tail tip wound twice round the grip
    if (SW && SW.wt > 0.5) {
      const F = spSwordFrame(M, SW), n = M.cross(F.d, F.w), rr = 2.9 * (J.sc || SP_SC);
      const on = clamp(SW.settle * 1.6, 0, 1);   // it winds round as it takes the grip
      for (const l of [-7.5, -4, -0.5]) for (let k = 0; k < 8; k++) { if (k / 8 > on + (l + 7.5) / 20) continue; const a = k / 8 * TAU + l, c = M.add(M.add(M.add(F.g, F.d, l + k * 0.45), F.w, Math.cos(a) * rr), n, Math.sin(a) * rr); M.ball(c, 1.9 * (J.sc || SP_SC) - (l > -1 ? 0.5 : 0), 'scale', 1.3); }
    }
    M.flush();

    // ---- details
    // pale chevrons down the back and lines across the belly plates
    for (let i = 2; i < N - 2; i++) {
      const p = P[i], F = fr[i], r = RR[i];
      if (p.u < r * 0.3) continue;
      if (i % 2 === 0) {
        const c = M.add(p, F.back, r * 0.98), a = M.add(M.add(M.add(p, F.back, r * 0.82), F.s, r * 0.62), F.t, -2.2), b = M.add(M.add(M.add(p, F.back, r * 0.82), F.s, -r * 0.62), F.t, -2.2);
        M.line(a, M.add(c, F.t, 1.4), R.scale[7], 1.4, true); M.line(M.add(c, F.t, 1.4), b, R.scale[7], 1.4, true); M.line(M.add(a, F.t, 0.9), M.add(c, F.t, 2.3), R.scale[5], 1.4, true);
        M.line(M.add(a, F.t, -1), M.add(c, F.t, 0.4), R.scale[1], 1.2, true);
      }
      if (r > 3.5) M.line(M.add(M.add(p, F.belly, r * 0.92), F.s, r * 0.5), M.add(M.add(p, F.belly, r * 0.92), F.s, -r * 0.5), R.belly[1], 1.2, true);
    }
    // little spines along the ridge, longer toward the head
    for (let i = 1; i < N - 3; i += 2) {
      const p = P[i], F = fr[i];
      if (p.u < 0) continue;
      M.hair(M.add(p, F.back, RR[i] * 0.95), M.add(M.add(Z, F.back, 1), F.t, -0.9), 2 + (i < 10 ? 2.5 : 1) * (1 - i / N) * 2, R.bone, 0.45, 1, 0, 1.4);
    }
    // the hood's veins light when it means to attack
    if (hood > 0.25) for (const row of ribs) for (let k = 0; k < 5; k++) {
      const [a0, a1] = row[k], [b0, b1] = row[k + 1], m0 = M.mix(a0, b0, 0.5), m1 = M.mix(M.mix(a0, a1, 0.7), M.mix(b0, b1, 0.7), 0.5);
      const c = lit > 0.5 ? (f.tick % 6 < 3 ? K.C.hotP : K.C.venomP) : lit > 0.15 ? R.venom[2] : R.hood[1];
      M.line(m0, m1, c, 1.2, true); M.line(M.mix(m0, m1, 0.5), M.mix(M.mix(a0, a1, 0.85), M.mix(b0, b1, 0.85), 0.2), lit > 0.15 ? R.venom[1] : R.hood[0], 1.2, true); M.line(M.mix(m0, m1, 0.6), M.mix(M.mix(a0, a1, 0.85), M.mix(b0, b1, 0.85), 0.8), lit > 0.15 ? R.venom[1] : R.hood[0], 1.2, true);
    }
    // eyes: lit slits, set wide
    for (const s of [-1, 1]) M.eye(at(2, s * 4.5, 2.4), hdir(0.3, s, 0.2), 2, 2.6 + lit * 1.5, 0.45 + lit * 0.4);
    // venom on the fangs, more when it is about to spit
    fangs.forEach((tp, k) => {
      M.dot(tp, K.C.venomP, 2);
      if (lit > 0.1 && !K.shadow) { const dd = (f.tick + k * 5) % 10; if (dd < 6) M.ember({ ...tp, u: tp.u - dd * 1.3 }, K.C.venom, 0.9); }
    });
    // the forked tongue, now and then
    if (J.tongue > 0.05 && J.jaw < 0.5) {
      const base = at(10, 0, -1.4), end = M.add(base, hdir(1, 0, -0.15), 3 + J.tongue * 9);
      M.line(base, end, '#a8303c', 1.6);
      for (const s of [-1, 1]) M.line(end, M.add(M.add(end, hf.F, 2.4), hf.S, s * 1.6), '#d8505a', 1.6);
    }
    // the old wound, once the sword is out
    if (J.wound) {
      const i = J.wound.i, p = P[i], F = fr[i], c = M.add(p, F.back, RR[i] * 0.9);
      for (let k = -2; k <= 2; k++) M.line(M.add(M.add(c, F.t, k * 1.2), F.s, -2.2), M.add(M.add(c, F.t, k * 1.2), F.s, 2.2), k ? R.blood[1] : R.blood[0], 1.4, true);
      if (!K.shadow) { const dd = f.tick % 14; if (dd < 9) M.ember(M.add(M.add(c, F.s, 2.8), UP, -dd * 1.1), K.C.venom, 0.8); }
    }
    if (SW) spSwordDetail(M, SW, K, f);
  },
};

// The sword as data: g (the middle of the grip), d (along the blade), n (the face of the blade), coat
// (venom down it, 0..1), clip (below the floor is not drawn). All in world units and directions.
function spSwordFrame(M, SW) {
  const g = M.L(SW.g), d = M.norm(M.D(SW.d)), n0 = M.norm(M.D(SW.n)), w = M.norm(M.cross(d, n0)), n = M.cross(w, d);
  return { g, d, w, n };
}
function spBladeAt(F, q) {   // q: 0 at the guard, 1 at the tip
  const half = [5.6, 5.8, 5.5, 5.1, 4.7, 4.2, 3.6, 2.8, 1.5, 0], k = q * (half.length - 1), i = Math.min(half.length - 2, Math.floor(k));
  return lerp(half[i], half[i + 1], k - i);
}
function spSword(M, SW, K) {
  const F = spSwordFrame(M, SW), { g, d, w } = F, A = (l, s) => M.add(M.add(g, d, l), w, s);
  const keep = p => p.u > -0.5;
  const quad = (q, mat, o) => {
    if (q.every(keep)) { M.poly(q, mat, o); return; }
    const out = [];
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a.u >= 0) out.push(a); if ((a.u >= 0) !== (b.u >= 0)) out.push(M.mix(a, b, a.u / (a.u - b.u))); }
    if (out.length >= 3) M.poly(out, mat, { ...o, b: 0.02 });
  };
  // the grip, bound in old leather, and a heavy ring for a pommel
  if (keep(A(-8, 0)) || keep(A(8, 0))) {
    M.mass(A(-8, 0), A(7.5, 0), 1.5, 1.4, 'grip', 0.8);
    M.ball(A(-9.5, 0), 2.3, 'iron', 1.6);
    // the guard: a thick bar, its ends bent toward the blade
    M.mass(A(8.6, -8.5), A(8.6, 8.5), 1.7, 1.7, 'iron', 1.6);
    for (const s of [-1, 1]) M.mass(A(8.6, s * 8.5), A(12, s * 9.6), 1.6, 0.8, 'iron', 1.6);
    M.ball(A(9.4, 0), 2.6, 'iron', 1.4);
  }
  // the blade, in strips, notched where it has been used on things that bite back
  const n = 12;
  for (let i = 0; i < n; i++) {
    const q0 = i / n, q1 = (i + 1) / n, l0 = 10 + q0 * SP_BLADE, l1 = 10 + q1 * SP_BLADE;
    const nk = j => (hash2(j, 17) > 0.8 && j > 1 && j < n - 1 ? 1.2 : 0);
    const h0 = spBladeAt(F, q0), h1 = spBladeAt(F, q1);
    quad([A(l0, -h0 + nk(i)), A(l1, -h1 + nk(i + 1)), A(l1, h1), A(l0, h0)], 'iron', { b: 0.02 });
  }
  // a ridge down the middle, so it still shows edge on
  const tipL = 10 + SP_BLADE;
  const r0 = A(10, 0), r1 = A(tipL - 4, 0);
  if (keep(r0) || keep(r1)) M.rod(r0.u < 0 ? M.mix(r0, r1, r0.u / (r0.u - r1.u)) : r0, r1.u < 0 ? M.mix(r0, r1, r0.u / (r0.u - r1.u)) : r1, 'iron', 0.42, 0.6);
}
function spSwordDetail(M, SW, K, f) {
  const F = spSwordFrame(M, SW), { g, d, w } = F, A = (l, s) => M.add(M.add(g, d, l), w, s), R = K.R, coat = K.shadow ? 0 : SW.coat || 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const q = i / n, l = 10 + q * SP_BLADE, h = spBladeAt(F, q), a = A(l, h - 0.4), b = A(l + SP_BLADE / n, spBladeAt(F, q + 1 / n) - 0.4);
    if (a.u < 0) continue;
    // the good edge still shines; the fuller is dark with old blood
    M.line(a, b, i % 7 === 3 ? R.edge[4] : R.edge[2], 1.4, true);
    if (q < 0.7) M.line(A(l, 0.8), A(l + SP_BLADE / n, 0.8), R.iron[0], 1.4, true);
    if (hash2(i, 31) > 0.72) M.dot(A(l, -h * 0.5), R.blood[2], 1.4);
    // venom runs down from the guard to the tip
    if (q < coat) {
      M.line(A(l, -h * 0.4), A(l + SP_BLADE / n, -h * 0.3), q > coat - 0.12 ? K.C.hotP : R.venom[3], 1.4, true);
      M.dot(A(l, h * 0.2), R.venom[2], 1.4);
    }
  }
  if (coat > 0.3) {
    const dd = f.tick % 8, tipP = A(10 + SP_BLADE * Math.min(1, coat) - 2, 0);
    if (tipP.u > 0 && dd < 5) M.ember({ ...tipP, u: tipP.u - dd * 1.4 }, K.C.venom, 0.9);
    M.glow(tipP, 4, 0.35, K.C.glow);
  }
  // wraps on the grip
  for (let k = -3; k <= 3; k++) M.line(A(k * 2, -1.5), A(k * 2 + 1, 1.5), R.grip[0], 1.4, true);
}
