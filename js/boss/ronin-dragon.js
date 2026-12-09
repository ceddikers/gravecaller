'use strict';
// The spirit dragon (plan 19 section 7): the Ronin General's rarest spirit, an ability like the others (no health,
// can't be hit or targeted). Sculpted and lit like the crane, in its colours: an East Asian ink-painting dragon in
// paper and ink, a white scaled body with ink-black scale edges, an ink ridge down the spine and a mane of ink
// strokes; vermilion only on its belly plates, inside its mouth and in its eyes (the dragon stance is vermilion).
// Its own skeleton, built for a dragon (the user's rule: each monster's rig fits its own body):
//   - a spine of 36 bones that lies where its head has been (like the serpent's), but it swims through the air: the
//     body rises and falls in a slow wave that runs from the neck to the tail
//   - four short legs on it, the front pair just behind the neck and the back pair at the hips, a third of the way
//     down; the front elbows bend back and the back knees forward, like a lizard's; three hooked talons on each foot
//     (a Japanese dragon), and the legs paddle as it swims, the diagonal pairs together
//   - a long head on the first bone: a long snout, a hinged jaw, antlers with two tines, a beard, and whiskers that
//     trail back along its neck
// RnDragonSpirit has the serpent's API: o.from {x, y, u}, o.dir, o.k, o.path(sp, t) -> {x, y, u, jaw, grip} or null
// when done, o.onPop(sp). It is written in from the head back (the eyes first, then the body nose to tail) and, when
// its path ends, it swims on a little, slowing, and goes back to ink from the tail forward.

const DR_N = 36, DR_SEG = 5.8, DR_MID = 16;               // spine points; ground units between them at k 1; the root
const DR_FRONT = 4, DR_BACK = 13;                          // the legs' bones
// how thick it is (art px at k 1), f 0 at the head to 1 at the tail's tip
const drRad = f => f < 0.06 ? lerp(2.5, 3.1, f / 0.06) : f < 0.14 ? lerp(3.1, 3.7, (f - 0.06) / 0.08) : f < 0.45 ? 3.7 + Math.sin((f - 0.14) / 0.31 * Math.PI) * 0.35 : lerp(3.7, 0.9, Math.pow((f - 0.45) / 0.55, 1.15));
const DR_HEAD = 1.3;
const DR_SPEC = { upper: 4.8, fore: 4.4, talon: 2.8, swim: 3.4, wave: 3.2 };

// one ink stroke (a mane strand, a tuft): a blade broad at its root and drawn to a point, a lit edge
function DR_blade(M, base, d, side, len, w, z, mat, bend) {
  if (len < 1.5) return;
  const p = (x, s) => M.add(M.add(M.add(base, d, len * x), side, w * s), bend || { x: 0, y: 0, u: 0 }, len * x * x * 0.5);
  M.poly([p(0, -0.5), p(0.55, -0.42), p(0.55, 0.42), p(0, 0.5)], mat, { b: [-0.02, 0.08, 0.12, 0.02], z });
  M.poly([p(0.55, -0.42), p(1, 0), p(0.55, 0.42)], mat, { b: [0.06, 0.14, 0.1], z });
}

const RN_DRAGON_KIT = KITS.rnDragon = {
  name: 'Spirit dragon', box: [180, 180, 180], tilt: 0.5,
  pal: {
    // paper white, few greys
    hide: [['#4a4852', '#a8a49e', '#dcd8cc', '#ece8dc', '#f6f2e7', '#fdfaf1'], 'veil', 0],
    ink: [['#030305', '#08070b', '#0f0e14', '#18161e', '#24222c', '#363440'], 'body', 1],
    // the vermilion belly plates (the dragon stance's colour)
    belly: [['#7a1a10', '#a02414', '#c0301c', '#d83e28', '#ec5a3a'], 'body', 3],
    horn: [['#040306', '#0c0b10', '#18161e', '#2a2832', '#45434e'], 'bone', 0],
    // the antlers: old ivory, so they stand clear of the black mane
    antler: [['#4a463e', '#8e887a', '#bfb8a6', '#e0dac8', '#f4efe2'], 'bone', 0],
    tooth: [['#77747c', '#cfcbc0', '#f6f2e8'], 'bone', 0],
    mouth: [['#220403', '#4e0c08', '#7e1810', '#a8261a'], 'body', 0],
  },
  light: { eye: '#ff6a40', glow: '#ff5a3a', hot: '#ffffff' },

  paint(M, J, K, f) {
    const q = f.m || {}, sc = q.k || 1, R = r => r * sc, N = J.spine.length, zero = { x: 0, y: 0, u: 0 };
    const P = J.spine.map(M.L), F = J.F.map(M.D), S = J.S.map(M.D), U = J.U.map(M.D), rad = J.r.map(R), tm = J.time || 0;
    const hF = M.D(J.hF), hS = M.D(J.hS), hU = M.D(J.hU), head = P[0];
    // (the head is drawn a third bigger than the body's scale: a big head reads at game size)
    const hk = sc * DR_HEAD, RH = r => r * hk, H = (a, b, c) => ({ x: head.x + (hF.x * a + hS.x * b + hU.x * c) * hk, y: head.y + (hF.y * a + hS.y * b + hU.y * c) * hk, u: head.u + (hF.u * a + hS.u * b + hU.u * c) * hk });
    const at = (j, a, b, c) => ({ x: P[j].x + F[j].x * a + S[j].x * b + U[j].x * c, y: P[j].y + F[j].y * a + S[j].y * b + U[j].y * c, u: P[j].u + F[j].u * a + S[j].u * b + U[j].u * c });
    // ---- the body: white, an ink ridge down the spine, the vermilion belly plates low along it
    for (let j = 0; j < N - 1; j++) {
      M.mass(P[j], P[j + 1], rad[j], rad[j + 1], 'hide', 0.55);
      if (j >= 1 && j < N - 3) M.mass(at(j, 0, 0, -rad[j] * 0.5), at(j + 1, 0, 0, -rad[j + 1] * 0.5), rad[j] * 0.74, rad[j + 1] * 0.74, 'belly', 0.5);
      if (j >= 1) M.mass(at(j, 0, 0, rad[j] * 0.66), at(j + 1, 0, 0, rad[j + 1] * 0.66), Math.max(0.6, rad[j] * 0.4), Math.max(0.6, rad[j + 1] * 0.4), 'ink', 0.9);
    }
    // ---- the mane: ink strokes off the spine, long behind the head and shorter down the back, swept back and up;
    // on the tail, little spines
    const mn = Math.floor(N * 0.62);
    for (let j = 1; j < N - 2; j++) {
      if (j < mn) for (const alt of [-1, 1]) {
        // two strands a bone, one each side of the ridge, streaming back and falling as they go
        const sw = Math.sin(tm * 3.1 - j * 0.7 + alt) * 0.22, base = at(j, 0, alt * rad[j] * 0.22, rad[j] * 0.78), e = j / mn;
        const d = M.norm(vdir([F[j], -1], [U[j], 0.55 - e * 0.15 + sw * 0.4], [S[j], alt * (0.35 + hash2(j, alt, 63) * 0.3) + sw])), side = M.norm(M.cross(U[j], d));
        DR_blade(M, base, d, side, R(lerp(10, 4, e) * (0.75 + hash2(j, alt, 61) * 0.45)), R(lerp(1.4, 1, e)), 0.3, 'ink', M.add(zero, U[j], -0.6));
      } else if (j % 2 === 0) {
        const d = M.norm(vdir([F[j], -0.8], [U[j], 1])), side = M.norm(M.cross(U[j], d));
        DR_blade(M, at(j, 0, 0, rad[j] * 0.75), d, side, R(2.4), R(1.1), 0.2, 'ink');
      }
    }
    // ---- the tail's tuft: a brush of ink strokes fanned off its tip
    for (let i = 0; i < 7; i++) {
      const j = N - 1 - (i % 3), sp = (i - 3) / 3, d = M.norm(vdir([F[j], -1], [S[j], sp * 0.6], [U[j], 0.15 + Math.sin(tm * 2.6 + i) * 0.12])), side = M.norm(M.cross(U[j], d));
      DR_blade(M, at(j, 0, 0, rad[j] * 0.3), d, side, R(lerp(9, 6, Math.abs(sp)) * (0.9 + hash2(i, 5, 67) * 0.2)), R(2), 0.3, 'ink', M.add(zero, U[j], -0.3));
    }
    // ---- the legs: a heavy white upper limb out of the body, the lower limb, a foot of three hooked ink talons and
    // a dew claw; a tuft of ink at each elbow and knee
    for (const L of J.legs) {
      const sh = M.L(L.sh), el = M.L(L.el), ft = M.L(L.ft), j = L.j, sd = L.sd;
      M.mass(at(j, 0, sd * rad[j] * 0.3, -rad[j] * 0.1), M.mix(sh, el, 0.45), rad[j] * 0.62, R(1.8), 'hide', 0.55);
      M.mass(sh, el, R(1.7), R(1.15), 'hide', 0.55); M.ball(el, R(1.2), 'hide', 0.55);
      M.mass(el, ft, R(1.1), R(0.85), 'hide', 0.55); M.ball(ft, R(1.05), 'hide', 0.6);
      const back = M.norm(vdir([F[j], -1], [U[j], 0.35])), tside = M.norm(M.cross(U[j], back));
      for (let i = 0; i < 3; i++) DR_blade(M, M.add(el, U[j], R(0.4)), M.norm(M.add(back, S[j], sd * (i - 1) * 0.35)), tside, R(3.6 - i * 0.6), R(1.2), 0.3, 'ink');
      const fd = M.norm(vdir([F[j], 0.9 - L.grip * 0.3], [U[j], -0.45 - L.grip * 0.2])), curl = M.norm(vdir([U[j], -1], [F[j], -0.4 - L.grip * 0.6]));
      for (const t of [-0.55, 0, 0.55]) M.horn(ft, M.norm(M.add(fd, S[j], t * 0.8 + sd * 0.1)), curl, R(DR_SPEC.talon), R(0.62), 'horn', 3, 1.4);
      M.horn(ft, M.norm(vdir([F[j], -0.8], [U[j], -0.4], [S[j], sd * 0.3])), curl, R(1.4), R(0.5), 'horn', 2, 1.4);
    }
    // ---- the head: a broad skull, a long snout with a rounded nose, heavy ink brows, a hinged jaw
    const jaw = J.jaw || 0;
    M.mass(H(-1.2, 0, 0.4), H(1.6, 0, 0.6), RH(3.2), RH(2.9), 'hide', 0.6);
    M.mass(H(1.2, 0, 0.6), H(7.4, 0, 0.1), RH(2.4), RH(1.3), 'hide', 0.6);
    for (const sd of [-1, 1]) M.mass(H(1.4, sd * 1.3, -0.2), H(4.2, sd * 0.9, -0.3), RH(1.5), RH(1.1), 'hide', 0.6);   // the cheeks
    M.mass(H(7, 0, 0.4), H(8.2, 0, 0.8), RH(1.25), RH(1), 'hide', 0.6);       // the nose, turned up a little
    for (const sd of [-1, 1]) {
      // the brow: a short ink stroke over the eye, swept back and out
      { const d = M.norm(vdir([hF, -1], [hU, 0.5], [hS, sd * 0.5])); DR_blade(M, H(3.4, sd * 1.5, 1.9), d, M.norm(M.cross(hU, d)), RH(5), RH(1.2), 0.5, 'ink'); }
      M.ball(H(8.4, sd * 0.9, 1.3), RH(0.55), 'ink', 0.8);                                   // the nostril
      // the antlers: back and up off the skull, two tines each
      const a0 = H(-0.4, sd * 1.3, 2.8), ad = M.norm(vdir([hF, -0.6], [hU, 1], [hS, sd * 0.45]));
      const tip = M.horn(a0, ad, M.norm(vdir([hU, 0.3], [hF, -1])), RH(10), RH(0.9), 'antler', 4, 1.3);
      M.horn(M.mix(a0, tip, 0.34), M.norm(vdir([hU, 1], [hF, 0.45], [hS, sd * 0.25])), hU, RH(3.6), RH(0.6), 'antler', 2, 1.3);
      M.horn(M.mix(a0, tip, 0.68), M.norm(vdir([hU, 1], [hF, 0.1], [hS, sd * 0.4])), hU, RH(3), RH(0.5), 'antler', 2, 1.3);
      // the upper fangs
      for (const x of [3.2, 6.4]) M.mass(H(x, sd * 1.25, -0.9), H(x + 0.2, sd * 1.25, -0.9 - (x > 5 ? 1.9 : 1.3)), RH(0.45), RH(0.3), 'tooth', 1.2);
    }
    // the jaw, and inside it, red
    const jd = M.norm(vdir([hF, 1], [hU, -0.06 - jaw * 0.75])), hinge = H(-0.4, 0, -1.3), jt = M.add(hinge, jd, RH(7.6));
    if (jaw > 0.08) M.mass(H(0.6, 0, -0.6), M.mix(H(6.4, 0, -0.7), jt, 0.5), RH(1.6), RH(1.1 + jaw * 0.6), 'mouth', 0.4);
    M.mass(hinge, jt, RH(1.9), RH(1.05), 'hide', 0.6);
    if (jaw > 0.08) for (const sd of [-1, 1]) { const b = M.add(M.mix(hinge, jt, 0.72), hS, RH(sd * 0.9)); M.mass(b, M.add(b, M.norm(M.sub(H(5, sd, 0), b)), RH(1.3)), RH(0.4), RH(0.28), 'tooth', 1.2); }
    // the head's own mane: long strokes off the back of the skull and the cheeks, swept back
    for (let i = 0; i < 6; i++) {
      const sd = i % 2 ? 1 : -1, k2 = Math.floor(i / 2), sw = Math.sin(tm * 2.4 + i) * 0.15;
      const d = M.norm(vdir([hF, -1], [hU, 0.45 - k2 * 0.3 + sw], [hS, sd * (0.4 + k2 * 0.25)])), side = M.norm(M.cross(hU, d));
      DR_blade(M, H(-1.6 + k2 * 0.8, sd * (1.2 + k2 * 0.7), 1.2 - k2 * 1.1), d, side, RH(lerp(10, 7, k2 / 2)), RH(2.1), 0.4, 'ink', M.add(zero, hU, -0.3));
    }
    M.flush();
    // ---- after: the scales (ink edges, each curved toward the tail), the whiskers, the beard
    const sc1 = K.R.ink[4], sc2 = K.R.hide[1], wk = K.R.ink[2];
    for (let j = 2; j < N - 4; j++) {
      const r = rad[j]; if (r < 1.8) continue;
      const w = Math.max(1, r * 0.26);
      for (let i = 0; i < 4; i++) {
        const a = -0.95 + i * 0.62 + (j % 2) * 0.31, n = M.norm(M.add(M.add(zero, U[j], Math.cos(a)), S[j], Math.sin(a))), c = M.add(P[j], n, r * 1.02), t = M.norm(M.cross(n, F[j]));
        const pa = M.add(M.add(c, t, -w), F[j], w * 0.55), pb = M.add(c, F[j], -w * 0.25), pc = M.add(M.add(c, t, w), F[j], w * 0.55), col = Math.abs(a) > 0.8 ? sc2 : sc1;
        M.line(pa, pb, col, 0.9, true); M.line(pb, pc, col, 0.9, true);
      }
    }
    for (const sd of [-1, 1]) {
      // the whiskers: from the snout back along the neck, out to the side, waving
      let pv = H(7.4, sd * 1.4, -0.2);
      for (let m = 1; m <= 9; m++) {
        const jj = Math.min(N - 1, Math.round(m * 0.85)), wv = Math.sin(tm * 3.4 - m * 0.75 + sd) * m * 0.32;
        const p = at(jj, R(-0.4), sd * (rad[jj] + R(1.6 + m * 0.75)), R(wv - 0.2 - m * 0.18));
        M.line(pv, p, wk, 1.4); if (sc > 1.7 && m < 5) M.line({ ...pv, u: pv.u - 1 }, { ...p, u: p.u - 1 }, wk, 1.4);
        pv = p;
      }
      for (let i = 0; i < 3; i++) { const b = M.mix(hinge, jt, 0.25 + i * 0.2), e = M.add(M.add(b, hU, RH(-2.6 - i * 0.4)), hF, RH(-1.6)); M.line(M.add(b, hS, RH(sd * 0.5)), M.add(e, hS, RH(sd * 0.7)), wk, 1.4); }
    }
    // ---- written in from the head back (q.born: the eyes first, then nose to tail), and back to ink from the tail
    // forward (q.ink): pixels past the edge aren't there, those at it are wet ink, dithered
    const born = q.born ?? 1, gone = q.ink || 0, bb = clamp((born - 0.14) / 0.86, 0, 1);
    if (bb < 1 || gone > 0) {
      const L0 = [0]; let tot = 0;
      const P2 = P.map(M.Q);
      for (let i = 1; i < N; i++) { tot += Math.hypot(P2[i].x - P2[i - 1].x, P2[i].y - P2[i - 1].y); L0.push(tot); }
      const band = 0.2, wr = lerp(-band, 1 + band, bb), gn = lerp(1 + band, -band * 2, gone), ink = K.R.ink;
      for (let y = 0; y < PR.h; y++) for (let x = 0; x < PR.w; x++) {
        const i = y * PR.SW + x; if (!PR.col[i]) continue;
        let best = 1e9, bt = 0; const X = x + PR.ox, Y = y + PR.oy;
        for (let j = 0; j < N; j += 2) { const d = (P2[j].x - X) ** 2 + (P2[j].y - Y) ** 2; if (d < best) { best = d; bt = L0[j] / (tot || 1); } }
        const a = Math.min(clamp((wr - bt) / band, 0, 1), clamp((gn - bt) / band, 0, 1)), h = inoise2(71, x / 2.5, y / 2.5) * 0.85 + hash2(x, y, 71) * 0.15;
        if (h >= a) PR.col[i] = 0; else if (a < 0.5 && h > a * 0.6) PR.col[i] = ink[1];
      }
    }
    // the eyes, vermilion under the brows: lit before anything else is written, the last thing to go
    if (born > 0 && gone < 0.97) for (const sd of [-1, 1]) M.eye(H(2.3, sd * 1.85, 1.3), M.norm(vdir([hF, 0.5], [hS, sd], [hU, 0.35])), sc > 1.7 ? 2 : 1, RH(1.8), 0.5);
  },
};

// where its ink comes off it: strands off the mane and the ridge, drips off its belly, talons, chin and tail
function rnAuraDragon(J) {
  const sp = J.spine, N = sp.length, up = (j, k) => ({ x: sp[j].x + J.U[j].x * J.r[j] * J.k * k * AU, y: sp[j].y + J.U[j].y * J.r[j] * J.k * k * AU, u: sp[j].u + J.U[j].u * J.r[j] * J.k * k * AU });
  const sm = [], dr = [];
  for (let j = 1; j < N - 1; j += 2) sm.push([up(j, 1), j < N * 0.62 ? 1.6 : 0.7, 0, j < N * 0.62 ? 0.9 : 0.6]);
  sm.push([sp[0], 1.4, 0, 1], [sp[N - 1], 1.2, 0, 0.7]);
  for (let j = 3; j < N - 3; j += 4) dr.push([up(j, -1), 1]);
  for (const L of J.legs) dr.push([L.ft, 1]);
  dr.push([sp[0], 0.8, 2 * AU], [sp[N - 1], 1.4]);
  return { at: sp[DR_MID], smoke: rnAuraOk(sm), drip: rnAuraOk(dr) };
}

class RnDragonSpirit {
  constructor(o) {
    Object.assign(this, { t: 0, k: 1.5, born: 0, ink: 0, write: 0.5, fade: 0.55, ...o });
    this.trail = [];
    // a body laid out straight behind the head to begin with, on the floor (it rises out of it)
    for (let i = DR_N * 3; i > 0; i--) this.trail.push({ x: o.from.x - Math.cos(o.dir) * i * 4, y: o.from.y - Math.sin(o.dir) * i * 4, u: 0 });
    this.hx = o.from.x; this.hy = o.from.y; this.hu = o.from.u || 0; this.ang = o.dir; this.vx = 0; this.vy = 0;
    this.jaw = 0; this.grip = 0; this.walk = 0; this.swim = 0; this.S = {};
    this.rig = { spr: {}, ang: 0, x: o.from.x, y: o.from.y };
    this.J = this.build(0);
  }
  // points every DR_SEG*k along where the head has been
  spine() {
    const out = [{ x: this.hx, y: this.hy, u: this.hu }], seg = DR_SEG * this.k;
    let need = seg, i = this.trail.length - 1, px = this.hx, py = this.hy, pu = this.hu;
    while (out.length < DR_N && i >= 0) {
      const q = this.trail[i], d = Math.hypot(q.x - px, q.y - py);
      if (d >= need) { const f = need / d; px = lerp(px, q.x, f); py = lerp(py, q.y, f); pu = lerp(pu, q.u, f); out.push({ x: px, y: py, u: pu }); need = seg; }
      else { need -= d; px = q.x; py = q.y; pu = q.u; i--; }
    }
    while (out.length < DR_N) { const l = out[out.length - 1]; out.push({ x: l.x - Math.cos(this.ang) * seg, y: l.y - Math.sin(this.ang) * seg, u: l.u }); }
    return out;
  }
  build(dt) {
    const k = this.k, raw = this.spine(), N = DR_N, up = { x: 0, y: 0, u: 1 };
    const r = raw.map((_, j) => drRad(j / (N - 1)));
    // it swims: a slow wave runs down the body from the neck; never below its own thickness off the floor
    const sp = raw.map((p, j) => ({ x: p.x, y: p.y, u: Math.max(r[j] * k * AU * 1.05, p.u + Math.sin(this.swim - j * 0.42) * DR_SPEC.wave * k * AU * clamp(j / 5, 0, 1)) }));
    const F = [], S = [], U = [];
    for (let j = 0; j < N; j++) {
      const a = sp[Math.max(0, j - 1)], b = sp[Math.min(N - 1, j + 1)];
      const f = drN({ x: a.x - b.x, y: a.y - b.y, u: a.u - b.u }), d = f.u, u = drN({ x: -f.x * d, y: -f.y * d, u: 1 - f.u * d });
      F.push(f); U.push(u); S.push(drC(u, f));
    }
    const hF = drN(vdir([F[0], 1], [U[0], 0.1 + this.jaw * 0.12])), hd = hF.u, hU = drN({ x: -hF.x * hd, y: -hF.y * hd, u: 1 - hF.u * hd }), hS = drC(hU, hF);
    // the legs: paddling, the diagonal pairs together; reaching ahead with the talons open when it grips
    const legs = [];
    for (const [j, front] of [[DR_FRONT, 1], [DR_BACK, 0]]) for (const sd of [1, -1]) {
      const rr = r[j] * k, w = (p, a, b, c) => ({ x: p.x + (F[j].x * a + S[j].x * b + U[j].x * c) * AU, y: p.y + (F[j].y * a + S[j].y * b + U[j].y * c) * AU, u: p.u + (F[j].u * a + S[j].u * b + U[j].u * c) * AU });
      const sh = w(sp[j], 0, sd * rr * 0.72, -rr * 0.3), ph = this.walk * TAU + (front ? 0 : Math.PI) + (sd > 0 ? 0 : Math.PI), g = this.grip;
      const ft = w(sh, (Math.cos(ph) * DR_SPEC.swim * (1 - g) + (front ? 1.6 : -1.2) + g * 5.5) * k, sd * (2.6 + g) * k, (-5.6 + Math.max(0, Math.sin(ph)) * 2.4 + g * 2) * k);
      const pole = front ? vdir([F[j], -1], [U[j], -0.2], [S[j], sd * 0.4]) : vdir([F[j], 1], [U[j], -0.2], [S[j], sd * 0.4]);
      const l = ik2(sh, ft, DR_SPEC.upper * k * AU, DR_SPEC.fore * k * AU, pole);
      legs.push({ j, sd, front, sh, el: l.mid, ft: l.end, grip: g });
    }
    const J = { spine: sp, F, S, U, r, k, hF, hS, hU, legs, jaw: this.jaw, time: this.t, head: sp[0], chest: sp[DR_FRONT], root: { x: sp[DR_MID].x, y: sp[DR_MID].y, u: 0 } };
    void dt;
    return J;
  }
  step(fx, dt) {
    this.t += dt;
    const ox = this.hx, oy = this.hy, p = this.popped ? null : this.path(this, this.t), e = 1 - Math.exp(-12 * dt);
    if (p) {
      this.hx = p.x; this.hy = p.y; this.hu = p.u ?? 14 * this.k * AU;
      this.jaw += ((p.jaw || 0) - this.jaw) * e; this.grip += ((p.grip || 0) - this.grip) * e;
      this.born = clamp(this.t / this.write, 0, 1);
    } else {
      if (!this.popped) { this.popped = true; if (this.onPop) this.onPop(this); }
      // it swims on along its heading, slowing, and goes back to ink from the tail forward
      const s = Math.hypot(this.vx, this.vy), cap = s > 600 ? 600 / s : 1;
      this.vx *= cap * Math.exp(-2.5 * dt); this.vy *= cap * Math.exp(-2.5 * dt);
      this.hx += this.vx * dt; this.hy += this.vy * dt; this.jaw += (0.2 - this.jaw) * e;
      this.ink = clamp(this.ink + dt / this.fade, 0, 1);
      if (this.ink >= 1) this.gone = true;
    }
    const d = Math.hypot(this.hx - ox, this.hy - oy);
    if (d > 0.2) { this.ang = Math.atan2(this.hy - oy, this.hx - ox); this.trail.push({ x: this.hx, y: this.hy, u: this.hu }); if (this.trail.length > 600) this.trail.shift(); }
    if (p && dt > 0) { const kv = 1 - Math.exp(-14 * dt); this.vx += ((this.hx - ox) / dt - this.vx) * kv; this.vy += ((this.hy - oy) / dt - this.vy) * kv; }
    // the legs paddle faster the faster it goes (to a point); the swimming wave runs steadily
    this.walk += dt * (0.9 + Math.min(1.6, d / Math.max(dt, 1e-4) / 400));
    this.swim += dt * 2.6;
    this.J = this.build(dt);
    this.rig.x = this.J.root.x; this.rig.y = this.J.root.y;
    RnAura.step(this.S, rnAuraDragon(this.J), dt, { fx: fx || undefined, amt: this.ink > 0 ? 0 : clamp((this.born - 0.14) / 0.86, 0, 1) * 0.16, k: this.k });
  }
  // its shadow on the floor, under the part of it that is written
  ground(g) {
    if (this.gone || !this.J) return;
    const J = this.J, N = DR_N, L = PixLayer.begin(g), bb = clamp((this.born - 0.14) / 0.86, 0, 1), C = rnPx(RN_AURA_C.deep, 0.2);
    for (let j = 0; j < N; j += 2) {
      const f = j / (N - 1); if (f > bb || f > 1 - this.ink) continue;
      const s = J.spine[j], [X, Y] = rnScr(s.x, s.y, 0), rx = J.r[j] * this.k * 1.15 / (1 + s.u * ART_S / 120);
      L.oval(Math.round(X), Math.round(Y), rx, rx * 0.5, C);
    }
    L.end();
  }
  draw(g) {
    if (this.gone || !this.J) return;
    RnAura.draw(g, this.S, false);
    // (drawn exactly as it lies, never snapped to a facing: a long body would jerk its tail about)
    const h = Math.min(180, Math.ceil((DR_N - DR_MID) * DR_SEG * this.k * ART_S + 26 * this.k)), v = Math.min(180, Math.ceil(h * 0.62 + 30 * this.k));
    RN_DRAGON_KIT.box = [h, v, v];
    pixMon(g, this.J, 'A', RN_DRAGON_KIT, { rig: this.rig, yaw: 0, fast: true, alpha: 0.96, m: { born: this.born, ink: this.ink, k: this.k } });
    RnAura.draw(g, this.S, true);
  }
}
const drN = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
const drC = (a, b) => ({ x: a.y * b.u - a.u * b.y, y: a.u * b.x - a.x * b.u, u: a.x * b.y - a.y * b.x });
