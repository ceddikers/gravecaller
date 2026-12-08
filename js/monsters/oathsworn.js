'use strict';
// The Long Vigil: the Oathsworn, who swore with Vael and are still standing their watch. Empty armour
// under a tattered surcoat with a dead sun on it, and one slit of pale light. Oathblades carry a
// sword and a kite shield; Oathlances are taller, with a crest and a long spear.

const OATH_PAL = {
  plate: [['#04050a', '#0b0e16', '#151a26', '#232a3a', '#374258', '#64738c', '#bccad8', '#ffffff'], 'iron', 6],
  trim: [['#0d0b0c', '#231d1a', '#453828', '#75603c', '#b49a64', '#f4e2b0'], 'bone', 2],
  mail: [['#07080e', '#12151f', '#212736', '#374052', '#586478'], 'body', 3],
  cloth: [['#040409', '#0a0912', '#131120', '#201c33', '#342e4e', '#565078'], 'veil', 4],
  steel: [['#080a11', '#1c212e', '#3c465a', '#74829a', '#c0ceda', '#ffffff'], 'iron', 2],
  sun: [['#5c3c14', '#c08c3c', '#ffdc94', '#fffcec'], 'fire', 9],
  void: [['#010103', '#030308', '#080811'], 'body', 9],
  grip: [['#100a0c', '#2a1a1c', '#4c3230', '#74524a'], 'body', 2],
};
const oathSpec = (k, o) => ({
  hip: 24.4 * k, spine: 15 * k, neckF: 0.8, neckU: 2.4, headF: 0.8, headU: 4.6, shW: 7 * k, shU: 0.4, hipW: 3 * k, stance: 4.4 * k,
  thigh: 10.9 * k, shin: 10.9 * k, upper: 9.4 * k, fore: 9.2 * k, lieH: 6, bob: 0, sway: 0.001, knee: 1.4, upright: 0.99, rate: 15, level: 0.85,
  gait: { stride: 26 * k, ext: 0.1, duty: 0.6, lift: 3, prompt: 1 }, ...o,
});

function oathPaint(M, J, K, f, lance) {
  const R = K.R, q = f.m, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), out = q.dark || 0;
  const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag), up = { x: 0, y: 0, u: 1 };
  // legs
  for (let i = 0; i < 2; i++) {
    const tF = M.norm(M.add(b.F, b.S, i ? -0.3 : 0.3)), [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, { F: tF, U: b.U }, 4.4, 1.4);
    M.mass(hp, kn, 3.5, 2.6, 'mail', 0.5); M.mass(M.add(hp, b.F, 0.9), M.add(M.mix(hp, kn, 0.85), b.F, 0.5), 3.3, 2.5, 'plate');
    M.mass(kn, an, 2.3, 2.1, 'plate'); M.mass(M.mix(kn, an, 0.15), M.mix(kn, an, 0.6), 2.7, 2.2, 'plate');
    M.mass(M.add(kn, b.F, 1.2), M.add(M.add(kn, b.F, 1.6), b.U, 0.6), 2.2, 1.3, 'trim');
    M.mass(an, toe, 2.1, 1.3, 'plate'); M.horn(toe, M.norm(M.add(tF, up, 0.15)), up, 2.4, 1, 'plate', 2);
  }
  // the surcoat, split front and back, and torn off short at the hem
  for (const fw of [1, -1]) for (const sd of [-1, 1]) {
    let last = null;
    for (let r = 0; r < 5; r++) {
      const t = r / 4, top = m.at(O, fw * (4.6 + t * 1.2), sd * 0.4, 3), a = { x: drag.x * 7 * t * t, y: drag.y * 7 * t * t, u: -13.5 * t - (r === 4 ? hash2(sd + 5, fw + 5) * 3 : 0) };
      const p = M.add(top, a), p2 = M.add(M.add(m.at(O, fw * (3.4 + t * 2), sd * (4.6 + t * 1.6), 3), a), up, r === 4 ? 2.5 : 0);
      p.u = Math.max(MO.floor + 1, p.u); p2.u = Math.max(MO.floor + 1, p2.u);
      if (last) M.poly([last[0], last[1], p2, p], 'cloth', { b: sd * fw > 0 ? 0.14 : 0.02 });
      last = [p, p2];
    }
  }
  M.mass(m.at(O, 0, -1.4, 1), m.at(O, 0, 1.4, 1), 4.2, 4.2, 'mail', 0.5);
  M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 3.9, 4.4, 'cloth', 0.6);
  for (let k = -2; k <= 2; k++) M.ball(m.at(O, 4 - Math.abs(k) * 0.6, k * 1.7, 2.8), 1.1, k ? 'grip' : 'trim', 1.2);
  // breast and gorget
  M.mass(c.at(belly, 0.4, -1.6, 1.4), c.at(chest, 0.4, -2.6, -0.4), 4.2, 5, 'cloth', 0.7); M.mass(c.at(belly, 0.4, 1.6, 1.4), c.at(chest, 0.4, 2.6, -0.4), 4.2, 5, 'cloth', 0.7);
  M.mass(c.at(chest, -0.4, -2.4, 2.4), c.at(chest, -0.4, 2.4, 2.4), 3.7, 3.7, 'plate');
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 4.4 + Math.PI, p = c.at(chest, Math.cos(a) * 3.6 + 0.3, Math.sin(a) * 4.2, 3.6); M.mass(p, M.add(p, c.U, 2.2), 1.1, 0.7, 'plate'); }
  // a short torn cape
  {
    const rows = [];
    for (let r = 0; r < 5; r++) {
      const t = r / 4, row = [];
      for (let j = 0; j <= 4; j++) {
        const s = j / 2 - 1, top = c.at(chest, -3.4, s * 6.4, 3.4), w = Math.sin(j * 2.1 + M.wave(j, 0.2)) * t;
        row.push({ x: top.x - b.F.x * (1 + t * 4 + w) + b.S.x * s * t * 1.6 + drag.x * 9 * t * t, y: top.y - b.F.y * (1 + t * 4 + w) + b.S.y * s * t * 1.6 + drag.y * 9 * t * t, u: Math.max(MO.floor + 1, top.u - 19 * t + (r === 4 ? (hash2(j, 8) - 0.3) * 6 : 0) + Math.hypot(drag.x, drag.y) * 5 * t * t) });
      }
      rows.push(row);
    }
    for (let r = 0; r < 4; r++) for (let j = 0; j < 4; j++) if (r < 3 || hash2(j, 3, lance ? 2 : 1) < 0.7) M.poly([rows[r][j], rows[r][j + 1], rows[r + 1][j + 1], rows[r + 1][j]], 'cloth', { b: 0.06 + Math.sin(j * 2.1 + M.wave(j, 0.2)) * 0.1 });
  }
  // arms
  for (const [k, sd] of [['R', 1], ['L', -1]]) {
    const [sh, el, ha] = J['a' + k].map(M.L), o = { x: c.S.x * sd, y: c.S.y * sd, u: c.S.u * sd };
    M.mass(sh, el, 2.7, 2.3, 'mail', 0.5); M.ball(el, 2.4, 'plate'); M.mass(el, ha, 2.2, 2, 'plate'); M.mass(M.mix(el, ha, 0.45), M.mix(el, ha, 0.85), 2.4, 2.8, 'plate'); M.ball(ha, 1.9, 'mail');
    for (let n = 0; n < (sd > 0 || lance ? 2 : 3); n++) { const p = M.add(M.add(sh, o, 0.5 + n), c.U, 1.8 - n * 1.8); M.mass(M.add(p, c.F, -1.4), M.add(p, c.F, 1.4), 3.6 - n * 0.4, 3.6 - n * 0.4, 'plate', 1.2); }
    M.mass(M.add(M.add(M.add(sh, o, 2.6), c.F, -2.4), c.U, -0.4), M.add(M.add(M.add(sh, o, 2.6), c.F, 2.4), c.U, -0.4), 0.8, 0.8, 'trim', 1.3);
  }
  // the helm: a closed sugarloaf with one upright slit
  const H = (fw, s, u) => h.at(head, fw, s, u);
  M.mass(H(-0.4, 0, -1.4), H(-0.5, 0, 2.4), 4, 3.9, 'plate'); M.mass(H(-0.5, 0, 3), H(-1, 0, 7), 3.6, 1, 'plate', 1.2);
  for (const s of [-1, 1]) M.mass(H(2.2, s * 1.5, 2.6), H(2.8, s * 1, -4), 1.7, 1.3, 'plate', 1.3);
  M.mass(H(1.8, -2.6, 1.9), H(1.8, 2.6, 1.9), 1.1, 1.1, 'trim', 1.3);
  if (lance) {
    // a tall crest of iron feathers
    for (let n = 0; n < 5; n++) { const p = H(2 - n * 1.5, 0, 6 + Math.sin(n * 0.8) * 1.4); for (const s of [-0.8, 0.8]) M.poly([M.add(M.add(p, h.F, 0.8), h.S, s), M.add(M.add(p, h.F, -0.8), h.S, -s), M.add(M.add(M.add(p, h.U, 7.5 - n * 0.6), h.F, -3.4 - n * 0.7), h.S, s * n)], n % 2 ? 'cloth' : 'trim', { b: 0.18 }); }
  } else for (const s of [-1, 1]) M.horn(H(-0.6, s * 3, 3.4), M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, h.S, s), h.U, 1.1)), h.U, 5, 1.2, 'trim', 3);

  const hand = M.L(J.aR[2]), d = M.norm(M.D(J.w));
  if (!q.dropped) {
    if (lance) oathSpear(M, hand, d, c, drag, q); else { oathSword1(M, hand, d, c.S, q); oathShield(M, M.L(J.aL[2]), c, M.norm(M.add(c.U, m.F, q.tip || 0))); }
  }
  M.flush();

  const C = K.C;
  if (out < 0.8) {
    if (M.face(h.F) > -0.15) { for (let i = -1; i < 3; i++) M.dot(H(3.9, 0, i * 0.95 - 1.4), i === -1 ? C.glowP : C.eyeP, 3); M.glow(H(3.6, 0, -0.6), 3.6, 0.42, C.glow); }
    // the dead sun on the surcoat
    if (M.face(c.F) > 0.1) { const p = c.at(chest, 5.2, 0, -3); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.dot(M.add(M.add(p, c.S, Math.cos(a) * 2.1), c.U, Math.sin(a) * 2.1), R.trim[i % 3 ? 3 : 4], 3); } M.dot(p, R.void[0], 3); }
  }
  if (!K.shadow && out < 1) for (let k = 0; k < 2; k++) { const t = (f.tick * 0.05 + k * 0.5) % 1; M.ember(H(M.rnd(k, 0.05) * 4 - 2, M.rnd(k + 4, 0.05) * 6 - 3, 7 + t * 11), t < 0.5 ? C.eye : C.hot, 0.8 * (1 - t)); }
}
function oathSword1(M, hand, d, side, q) {
  const e = M.norm(M.cross(M.norm(M.cross(d, side)), d)), at = (x, w = 0, z = 0) => M.add(M.add(M.add(hand, d, x), e, w), M.cross(d, e), z);
  M.mass(at(-3), at(2), 0.9, 0.9, 'grip', 0.6); M.ball(at(-4), 1.3, 'trim'); M.mass(at(2.6, -4), at(2.6, 4), 1, 1, 'trim', 1.3);
  for (const s of [-1, 1]) { M.poly([at(3, 0, 0.5), at(3, s * 2), at(22, s * 1.5), at(27)], 'steel', { b: s < 0 ? 0.06 : 0.28 }); M.poly([at(3, 0, -0.5), at(3, s * 2), at(22, s * 1.5), at(27)], 'steel', { b: s < 0 ? 0 : 0.2 }); if (q.hot) M.rod(at(5, s * 1.8, 0.4), at(26, 0, 0.4), 'sun', 0.8, 1.2); }
}
// a kite shield with a dead sun on it
function oathShield(M, p, c, up) {
  const fw = c.F, U = M.norm(M.add(up, fw, -(up.x * fw.x + up.y * fw.y + up.u * fw.u))), S = M.norm(M.cross(U, fw)), at = (s, u, z = 0) => M.add(M.add(M.add(p, S, s), U, u), fw, 2.4 + z - Math.abs(s) * 0.2);
  const rim = [[-6.4, 7], [0, 8.6], [6.4, 7], [5.4, -2], [0, -12.5], [-5.4, -2]];
  for (let i = 0; i < 6; i++) M.poly([at(0, 0, 1), at(...rim[i]), at(...rim[(i + 1) % 6])], 'plate', { b: 0.02 });
  for (let i = 0; i < 6; i++) M.mass(at(...rim[i]), at(...rim[(i + 1) % 6]), 0.85, 0.85, 'trim', 1.3);
  const disc = []; for (let i = 0; i < 10; i++) disc.push(at(Math.cos(i / 10 * TAU) * 3.1, 1.4 + Math.sin(i / 10 * TAU) * 3.1, 1.6));
  M.poly(disc, 'void', { self: true, b: 0.3 });
  for (let i = 0; i < 10; i++) M.rod(disc[i], disc[(i + 1) % 10], 'trim', 0.8, 0.8);
  for (const a of [0.5, 1.57, 2.64, 4.71]) M.rod(at(Math.cos(a) * 3.6, 1.4 + Math.sin(a) * 3.6, 1.4), at(Math.cos(a) * 5.6, 1.4 + Math.sin(a) * 5.6, 1.2), 'trim', 0.7, 1);
}
// a long spear with a torn pennon under its head
function oathSpear(M, hand, d, c, drag, q) {
  const e = M.norm(M.cross(M.cross(d, c.S), d)), at = (x, w = 0) => M.add(M.add(hand, d, x), e, w);
  M.mass(at(-20), at(24), 0.8, 0.8, 'grip', 0.8); M.mass(at(-23), at(-19), 0.6, 1.1, 'trim', 1.3);
  M.mass(at(22), at(25), 1.3, 1.3, 'trim', 1.3); for (const s of [-1, 1]) M.mass(at(24.4), at(26.6, s * 3.4), 0.9, 0.5, 'trim', 1.4);
  for (const s of [-1, 1]) { M.poly([at(25), at(28, s * 2.2), at(37)], 'steel', { b: s < 0 ? 0.06 : 0.3 }); if (q.hot) M.rod(at(28, s * 2), at(36.5), 'sun', 0.85, 1.2); }
  const a = at(20), v = { x: drag.x * 8, y: drag.y * 8, u: -8 + drag.u * 3 };
  M.poly([a, at(14), M.add(M.add(at(14), v), { x: M.wave(1, 0.3), y: 0, u: 1 }), M.add(a, v, 0.6)], 'cloth', { b: 0.16 });
}

// How the Oathsworn stand and walk, under whatever their arms are doing (p): weight on one leg, then
// the other; and shoulders turning against the hips.
function oathRest(R, k, p) {
  const now = R.time, left = Math.floor(now / 5.2) % 2 === 0, sd = left ? -1 : 1, br = Math.sin(now * 1.7);
  return {
    crouch: 0.2, fwd: 0.6, shift: sd * 1.5 * k, hips: -sd * 0.17, hyaw: sd * 0.12, side: sd * 0.1, tilt: -sd * 0.1, head: -0.08 + br * 0.015, turn: Math.sin(now * 0.6) * 0.14 - 0.06,
    stand: left ? [[4.4 * k, 5.4 * k], [-1.6 * k, -2.2 * k]] : [[-1.6 * k, 2.2 * k], [4 * k, -5.6 * k]], k: 0.4, ...p, lean: 0.07 + br * 0.025, twist: (p.twist || 0) - sd * 0.08,
  };
}
function oathWalk(R, k, p) {
  const { leg, over } = R.feet.beat(), dip = Math.abs(over);
  return { fwd: 0.4, shift: over * 1.1 * k, hips: -over * 0.09, hyaw: -leg * 0.14, side: over * 0.07, head: -0.06, tilt: -over * 0.05, k: lerp(0.5, 1.6, R.feet.amp), ...p, crouch: 0, lean: 0.12 + (1 - dip) * 0.03, twist: (p.twist || 0) + leg * 0.16, hR: hnd(p.hR.f - leg * 2.2 * k, p.hR.s, p.hR.u + dip * 0.4) };
}

KITS.oathblade = {
  name: 'Oathblade', gate: 'The Long Vigil', box: [58, 74, 36], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.oathblade.spec, x, y, a),
  spec: oathSpec(1, { pose: { ...BRUTE_POSE, crouch: 0, lean: 0.1, hR: { f: 4, s: 10, u: -9 }, hL: { f: 8, s: -5, u: -5 }, wy: 0.5, wp: 0.3 } }),
  pal: OATH_PAL, light: { eye: '#fffbe6', glow: '#ffd68a', hot: '#ffe6b0' },
  paint(M, J, K, f) { oathPaint(M, J, K, f, false); },
};
KITS.oathlance = {
  name: 'Oathlance', gate: 'The Long Vigil', box: [76, 92, 42], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.oathlance.spec, x, y, a),
  spec: oathSpec(1.14, { pose: { ...BRUTE_POSE, crouch: 0, lean: 0.1, hR: { f: 6, s: 9, u: -8 }, hL: { f: 9, s: -3, u: -4 }, wy: -0.25, wp: 0.75 } }),
  pal: OATH_PAL, light: { eye: '#fffbe6', glow: '#ffd68a', hot: '#ffe6b0' },
  paint(M, J, K, f) { oathPaint(M, J, K, f, true); },
};

// ---------------------------------------------------------------- how they move and fight

const OATH = {
  body: 'brute', spawnT: 0.8, fallT: 1, flairT: 1.4,
  gore: ['#fffbe8', '#e8b860', '#333a4c'], hue: ['#e8b860', '#fff0c4', '#07040c'],
  voice: { tell: 'vaelGlint', attack: 'swingHeavy', yelp: 'armour', die: 'fallen' },
  step(m, ft) { Sfx.play('armour'); if (Math.random() < 0.3) FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 5, life: 0.3 }); },
  tick(m, dt) { m.m.hot = m.state === 'windup' && m.glint || m.state === 'strike' ? 1 : 0; },
  deadStep(m, D, was) {
    m.m.dark = clamp((D.t - 0.2) / 0.5, 0, 1);
    if (D.kind === 'crumple' && was < 0.9 && D.t >= 0.9) { Sfx.play('thud', 1.4); Sfx.play('armour'); FX.dust(m.x, m.y, 7, null, { speed: 140, size: 7 }); }
  },
};
const oathCols = m => (m.team === 'ally' ? VS.cols : DUSK);
const oathArc = (m, look, o = {}) => swingSlash(m, look, m.x, m.y, m.lungeAng, { z: 54, r: 118, w: 34, big: false, cols: look === 'thrust' ? (m.team === 'ally' ? VS.stab : DUSK_STAB) : oathCols(m), ...o });

// What it warned of is what it hits: the warning stays where it was until the blow lands there.
const OATH_HELD = { go(m) { m.did = false; m.zone = this.shape(m); }, mark: m => (m.did ? null : [m.zone, 1]) };
const OATH_RUN = { mark: m => [{ ...KITS[m.type].moves[m.mv].shape(m), x: m.sx, y: m.sy }, 1] };

// They rise from one knee, where they have been kneeling since.
const OATH_RISE = (t, rest) => keyPose(t, [[0, { crouch: 14, lean: 0.45, head: -0.5, hR: hnd(11, 3, -3), wy: 0, wp: -1, hL: hnd(9, -4, -4), gnd: [[-6, 5], [6, -5]], k: 5 }], [0.38, { crouch: 4, lean: 0.3, head: 0, ...rest, k: 0.9 }], [0.6, { ...rest, k: 1 }]]);

// Vael's swings on a smaller body (see VP in boss/vael.js), with the shield kept up in front.
const OATH_K = 0.63;
function oathSwing(look, t, T, now) {
  const v = swingPose(look, t, T, 0, now), k = OATH_K, sc = p => p && { f: p.f * k, s: p.s * k, u: p.u * k };
  return { ...v, crouch: (v.crouch || 0) * k, fwd: (v.fwd || 0) * k, hR: sc(v.hR), hL: hnd(8 - (v.twist || 0) * 2, -6, -3), gnd: v.gnd && v.gnd.map(g => [g[0] * k, g[1] * k]), legs: null };
}

// A patient swordsman: closes in behind his shield, and swings when he has an opening.
Object.assign(KITS.oathblade, OATH, {
  def: { hp: 230, r: 23, s: 1.35, speed: 150, dmg: 14, xp: 46, soul: 0.06, grit: 3 },
  roam: { near: 78, far: 150, circle: 0.5, back: 0.45, face: true }, turn: 5, turnAim: 8,
  // the shield stops light blows from in front while he isn't doing anything else
  guard(m, dmg, src, opts) {
    if (m.state !== 'chase' || !src || (opts.tier || 1) >= 3 || m.flairT > 0 || m.team === 'ally' || m.m.open > 0) return null;
    const a = opts.ang === undefined ? angTo(src, m) : opts.ang;
    if (Math.cos(angDiff(m.ang, a + Math.PI)) < 0.5) return null;
    if (++m.m.blocks > 2) { m.m.blocks = 0; m.m.open = 1.4; m.wait = Math.min(m.wait, 0.15); return null; }
    m.hp = Math.max(1, m.hp - dmg * 0.2); m.m.blockT = 0.2;
    m.kx = Math.cos(a) * 130; m.ky = Math.sin(a) * 130; m.rig.flinch(a, 50);
    const p = m.rig.J.aL[2];
    Sfx.play('clang', 1.5); FX.star(p.x, p.y, p.u, 0.6, a);
    FX.bitBurst(p.x, p.y, p.u, 7, { ang: a + Math.PI, spread: 1.2, speed: 240, up: 180, cols: ['#ffffff', '#ffe08a', '#e07a20'] });
    return 'block';
  },
  init(m) { Object.assign(m.m, { blocks: 0, blockT: 0, open: 0, hot: 0 }); },
  tick(m, dt) { OATH.tick(m, dt); m.m.blockT -= dt; m.m.open -= dt; },
  moves: {
    cut: {
      look: 'right', range: [0, 105], wind: 0.55, lock: 0.6, dur: 0.3, rec: 0.5, weight: 3,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2, 132), ...OATH_HELD,
      run(m, k, dt) {
        if (m.t < 0.1) { m.go(260, dt); return; }
        if (m.did) return;
        m.did = true; oathArc(m, 'right'); Sfx.play('swingHeavy');
        m.strike(m.zone, 1, { kb: 220 });
      },
    },
    // one way, then back the other
    twin: {
      look: 'right', range: [0, 130], wind: 0.62, lock: 0.62, dur: 1.15, rec: 0.6, weight: 2.4, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.9, 140),
      go(m) { m.did = false; m.zone = this.shape(m); },
      mark: m => (m.did === 2 ? null : [m.zone, m.did ? clamp((m.t - 0.1) / 0.8, 0, 1) : 1]),
      run(m, k, dt, tg) {
        if (m.t < 0.1) m.go(330, dt);
        else if (!m.did) { m.did = 1; oathArc(m, 'right'); Sfx.play('swingHeavy'); m.strike(m.zone, 0.8, { kb: 130 }); m.hits.clear(); } else if (m.did === 1) {
          if (tg && m.t < 0.55) m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 2 * dt);
          if (m.t < 0.8) m.zone = this.shape(m);
          if (m.t >= 0.8 && m.t < 0.9) m.go(330, dt);
          if (m.t >= 0.9) { m.did = 2; oathArc(m, 'left'); Sfx.play('swingHeavy'); m.strike(m.zone, 1, { kb: 260 }); }
        }
      },
    },
    // over the top, into the floor
    fell: {
      look: 'over', range: [40, 135], wind: 0.85, lock: 0.66, dur: 0.34, rec: 0.95, weight: 2, firm: true,
      shape: m => { const p = m.ahead(82); return Shape.circle(p.x, p.y, 60); }, ...OATH_HELD,
      run(m, k, dt) {
        if (m.t < 0.1) { m.go(300, dt); return; }
        if (m.did) return;
        m.did = true;
        const p = m.zone;
        oathArc(m, 'over'); m.strike(p, 1.4, { kb: 280, stagger: 3, tier: 3 });
        Sfx.play('thud', 1.4); Sfx.play('clang', 1.2); FX.crack(p.x, p.y, 54); Cam.shake(6, 0.2); FX.dust(p.x, p.y, 7, null, { speed: 180, size: 7 });
      },
    },
    // the shield, at a run
    bash: {
      range: [70, 230], wind: 0.6, lock: 0.6, dur: 0.36, rec: 0.7, weight: 2,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 220, 68), ...OATH_RUN,
      run(m, k, dt) {
        m.go(860 * (1 - k * 0.9), dt);
        const at = m.ahead(m.r * 0.4);
        m.strike(Shape.circle(at.x, at.y, m.r + 10), 0.8, { kb: 460, stagger: 2.5, on: () => { Sfx.play('clang', 1.2); Cam.shake(4, 0.15); } });
        if (Math.random() < dt * 60) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 140, size: 6 });
      },
    },
  },
  pose(m, st, t, x) {
    const fe = m.rig.feet, br = Math.sin(x.now * 1.9), rest = { crouch: 0, lean: 0.1, hR: hnd(4, 10, -9), wy: 0.5, wp: 0.3, hL: hnd(8, -5, -5) }, look = m.move && m.move.look;
    if (st === 'spawn') return OATH_RISE(t, rest);
    if (st === 'windup') {
      const W = m.windDur();
      return look ? oathSwing(look, t - W - 0.1, W + 0.1, x.now)
        : { crouch: 5 + x.lock, fwd: -3.5, lean: 0.36, twist: -0.6 + Math.sin(x.now * 60) * 0.015 * x.lock, turn: 0.4, hL: hnd(4, -7, -2), hR: hnd(0, 10, -6), wy: 1.1, wp: -0.2, gnd: [[6, 4.5], [-6, -4.5]], k: 1.2 };
    }
    if (st === 'strike') {
      if (!look) return { crouch: 4.5, fwd: 5, lean: 0.6, twist: 0.5, turn: -0.25, hL: hnd(12, -2, -1), hR: hnd(-4, 10, -6), wy: 2.2, wp: -0.1, gnd: [[-8, 4], [8, -4]], k: 3.6 };
      return m.mv === 'twin' && t > 0.36 ? oathSwing('left', t - 0.9, 0.54, x.now) : oathSwing(look, t - 0.1, 1, x.now);
    }
    if (st === 'recover') return t < 0.2 && look ? { ...oathSwing(m.mv === 'twin' ? 'left' : look, 0.4, 1, x.now), k: 1.4 } : { ...rest, crouch: 3, lean: 0.3, head: -0.2, k: 1.1 };
    // knocks his sword on the rim of the shield, twice
    if (st === 'flair') { const hit = (t > 0.35 && t < 0.5) || (t > 0.75 && t < 0.9); return { crouch: 2, lean: 0.1, twist: hit ? -0.3 : 0.2, head: 0.1, hR: hit ? hnd(10, -1, -3) : hnd(4, 11, 1), wy: hit ? -0.9 : 0.5, wp: 0.6, hL: hnd(9, -4, -4), k: hit ? 3 : 1.5 }; }
    if (m.m.blockT > 0) return { crouch: 4, fwd: -2, lean: 0.14, twist: -0.1, head: -0.1, hL: hnd(9.5, -1.5, -1), hR: hnd(0, 10, -8), wy: 1, wp: 0.2, k: 3 };
    // his sword hangs from one hand, and the shield rides low
    const [wy, wp] = tipDown(m.rig, fe.on ? 1.9 : 0.9, 36), easy = { hR: hnd(1, 9.5, -15.5 + br * 0.2), hL: hnd(6.5, -6.5, -8 + br * 0.3), wy, wp: Math.max(wp, -1.1), twist: -0.06 };
    return fe.on ? oathWalk(m.rig, 1, easy) : oathRest(m.rig, 1, easy);
  },
});

// ---- the lance: keeps his distance, and has an answer at every one
const LANCE_REST = { crouch: 0, lean: 0.1, twist: 0.25, hR: { f: 6, s: 9, u: -8 }, hL: { f: 10, s: -2, u: -4 }, wy: -0.5, wp: 0.5 };
Object.assign(KITS.oathlance, OATH, {
  def: { hp: 260, r: 24, s: 1.5, speed: 165, dmg: 15, xp: 58, soul: 0.16, grit: 3 },
  roam: { near: 130, far: 215, circle: 0.7, back: 0.7, face: true }, turn: 5.5, turnAim: 8,
  init(m) { Object.assign(m.m, { hot: 0 }); },
  moves: {
    thrust: {
      range: [60, 215], wind: 0.55, lock: 0.62, dur: 0.3, rec: 0.5, weight: 3,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 235, 46), ...OATH_HELD,
      run(m, k, dt) {
        if (m.t < 0.08) { m.go(420, dt); return; }
        if (m.did) return;
        m.did = true; oathArc(m, 'thrust', { w: 13, len: 205, z: 46 }); Sfx.play('vital');
        m.strike(m.zone, 1, { kb: 200 });
      },
    },
    // all the way round him
    sweep: {
      range: [0, 130], wind: 0.75, lock: 0.5, dur: 0.42, rec: 0.75, weight: 3, firm: true, free: true,
      shape: m => Shape.circle(m.x, m.y, 150), mark: OATH_HELD.mark,
      go(m) { OATH_HELD.go.call(this, m); m.spin0 = m.ang; },
      run(m, k) {
        m.ang = m.spin0 - TAU * smooth(k);
        if (m.t < 0.16 || m.did) return;
        m.did = true; oathArc(m, 'reap', { r: 130, w: 30 }); Sfx.play('swingHeavy'); Sfx.play('spin');
        m.strike(m.zone, 1.1, { kb: 340, stagger: 2.5 });
        FX.dust(m.x, m.y, 8, null, { speed: 220, size: 6 });
      },
    },
    // lowers the spear and runs you down
    charge: {
      range: [170, 440], wind: 0.95, lock: 0.7, dur: 0.6, rec: 0.9, weight: 2, firm: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 480, 70), ...OATH_RUN,
      run(m, k, dt) {
        m.go(760 * (1 - smooth(clamp((k - 0.72) / 0.28, 0, 1))), dt);
        const at = m.ahead(48);
        m.strike(Shape.circle(at.x, at.y, 34), 1.3, { kb: 420, stagger: 3, tier: 3, on: () => Cam.shake(5, 0.2) });
        if (Math.random() < dt * 70) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 160, size: 7 });
        if (Math.random() < dt * 40) { const p = m.ahead(66); FX.bit(p.x, p.y, { z: 40, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(0, 120), cols: m.team === 'ally' ? ['#f4ecff', '#8a5cff', '#2a1478'] : DUSK_BITS }); }
      },
    },
    // up, and down on the point
    vault: {
      range: [120, 320], wind: 0.75, lock: 0.8, dur: 0.56, rec: 0.95, weight: 2, firm: true,
      shape: m => Shape.circle(m.aimAt.x, m.aimAt.y, 78), share: 0.6,
      mark: (m, k) => (m.did ? null : [Shape.circle(m.aimAt.x, m.aimAt.y, 78), 0.6 + k * 0.4]),
      go(m) { m.did = false; Sfx.play('oathLeap'); m.rig.squash(1.1); FX.dust(m.x, m.y, 7, null, { speed: 160, size: 7 }); },
      run(m, k) {
        const q = clamp(k / 0.82, 0, 1);
        m.x = lerp(m.sx, m.aimAt.x, smooth(q)); m.y = lerp(m.sy, m.aimAt.y, smooth(q)); m.z = Math.sin(Math.PI * Math.pow(q, 0.8)) * 120;
        if (q < 1 || m.did) return;
        m.did = true; m.z = 0;
        m.strike(Shape.circle(m.x, m.y, 78), 1.4, { kb: 300, stagger: 3, tier: 3 });
        Sfx.play('thud', 1.6); Sfx.play('clang', 1.1); FX.crack(m.x, m.y, 66); Cam.shake(8, 0.25);
        FX.ring(m.x, m.y, 10, 92, m.team === 'ally' ? '#8a6cff' : '#ffd68a', 0.32, 6); FX.dust(m.x, m.y, 9, null, { speed: 220, size: 8 });
      },
      end(m) { m.z = 0; },
    },
  },
  stop(m) { if (m.state !== 'air' && !m.dead) m.z = 0; },
  pose(m, st, t, x) {
    const fe = m.rig.feet, br = Math.sin(x.now * 1.9), sh = Math.sin(x.now * 62) * 0.015 * x.lock;
    if (st === 'spawn') return OATH_RISE(t, LANCE_REST);
    if (st === 'windup') {
      return {
        thrust: { crouch: 5, fwd: -5, lean: 0.16, twist: 0.85 + sh, turn: -0.5, hR: hnd(-5, 10, -2), hL: hnd(10, 2, -1), wy: -0.85, wp: 0.04, gnd: [[-8, 6], [8, -5]], k: 1.3 },
        sweep: { crouch: 6, fwd: -1, lean: 0.24, twist: 1 + sh, side: 0.08, turn: -0.55, hR: hnd(-2, 12, -3), hL: hnd(6, 4, -3), wy: 2.1, wp: 0, gnd: [[-6, 8], [7, -7]], k: 1.3 },
        charge: { crouch: 7, fwd: -4, lean: 0.55 + sh, twist: 0.5, head: 0.3, turn: -0.3, hR: hnd(-3, 9, -4), hL: hnd(10, 1, -5), wy: -0.5, wp: 0.5, gnd: [[-10, 6], [8, -5]], k: 1.2 },
        vault: { crouch: 12 + x.lock, lean: 0.6, head: 0.4, hR: hnd(2, 10, -8), hL: hnd(9, -4, -8), wy: -0.3, wp: 0.4, gnd: [[-5, 7], [5, -6]], k: 1.3 },
      }[m.mv];
    }
    if (st === 'strike') {
      if (m.mv === 'thrust') return keyPose(t, [[0, { crouch: 5, fwd: 3, lean: 0.4, twist: 0, hR: hnd(8, 8, -1), hL: hnd(13, -3, -1), wy: 0, wp: 0.35, gnd: [[9, 5], [-8, -6]], k: 5 }], [0.06, { crouch: 6, fwd: 8, lean: 0.5, twist: -0.6, turn: 0.3, hR: hnd(17, 7, 0), hL: hnd(4, -9, -4), wy: 0.6, wp: 0.42, gnd: [[13, 4], [-10, -6]], k: 5 }]]);
      if (m.mv === 'sweep') return { crouch: 7, lean: 0.36, twist: -0.1, side: -0.1, hR: hnd(8, 12, -3), hL: hnd(2, -4, -3), wy: 1, wp: -0.1, gnd: [[-6, 7], [7, -6]], k: 4 };
      if (m.mv === 'charge') return { crouch: 5 + Math.max(0, fe.bob), fwd: 3, lean: 0.75, twist: 0.1, head: 0.5, hR: hnd(6, 8, -3), hL: hnd(13, 0, -4), wy: -0.1, wp: 0.68, k: 3 };
      return m.did ? { crouch: 13, fwd: 1, lean: 0.6, head: -0.2, hR: hnd(11, 2, -3), hL: hnd(11, -2, 3), wy: 0, wp: -0.98, gnd: [[6, 6], [-7, -6]], k: 5.5 }
        : keyPose(x.k, [[0, { lean: 0.1, hR: hnd(6, 5, 10), hL: hnd(2, -2, 6), wy: 0.2, wp: 1.3, legs: [[2, 4, -17], [-6, -4, -18]], k: 3.4 }], [0.3, { lean: -0.1, head: -0.3, hR: hnd(8, 3, 8), hL: hnd(8, -2, 14), wy: 0, wp: -1.45, legs: [[6, 4, -11], [-3, -5, -14]], k: 2.8 }]]);
    }
    if (st === 'recover') {
      // the point is in the floor: he works it loose
      if (m.mv === 'vault' && t < m.move.rec * 0.6) return { crouch: 11 - t * 4, lean: 0.5, head: -0.2, hR: hnd(11, 2, -2 + Math.max(0, Math.sin(t * 13)) * 2), hL: hnd(11, -2, 4), wy: 0, wp: -1, gnd: [[6, 6], [-7, -6]], k: 1.5 };
      return { ...LANCE_REST, crouch: 3.5, lean: 0.32, head: -0.25, k: 1.1 };
    }
    // plants the butt of the spear and stands to attention
    if (st === 'flair') return { crouch: -0.5, lean: -0.02, head: 0.12, hR: hnd(7, 9, 0), wy: 0, wp: 1.52, hL: hnd(2, -8, -13), k: t < 0.3 ? 2 : 1 };
    // standing, he lets his spear hang at his side, point up, with his other hand loose
    return fe.on ? oathWalk(m.rig, 1.14, { ...LANCE_REST, hR: hnd(4, 10, -11), hL: hnd(9, -3, -7) })
      : oathRest(m.rig, 1.14, { hR: hnd(6, 15.5, -14 + br * 0.2), wy: 1.3, wp: 1.1, hL: hnd(1.5, -10.5, -18 + br * 0.3), twist: 0.14 });
  },
});
