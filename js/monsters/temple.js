'use strict';
// The Ink Temple's own monsters (plan 19 section 4): the Ronin General's students, and the ink spirits of his school.
//   Sword Pupil: a slim student in grey and black, a paper mask over his face, an ink-black blade. Cuts, a draw that
//     runs him straight through you and out the far side, and a flick of the blade that throws ink.
//   Brush Monk: tall and thin, a brush as long as he is. Paints a stroke of wet ink along the floor (it slows), and
//     swings and jabs with the brush.
//   Ink Spirit: a column of ink standing out of its own pool, a paper talisman for a face. Lashes, sinks and comes up
//     under you, and bursts round itself.
//   Seal Bearer: a heavy monk with a great vermilion seal on a pole. Stamps it down, swings it round, and runs it
//     through whoever is in front of him.
// Their ink is the floor ink of boss/temple-floors.js (TmPool): it is warned first, hits as it lands, then lies wet
// and slows for a few seconds, then dries grey and safe. Each has its own skeleton, its own voice (below) and its own
// arrival, idle habit and death.

const TM_INK = [['#050508', '#0b0a0e', '#1d1b23', '#2f2c37', '#4a4752', '#6b6874'], 'body', 5];
const TM_PAL = {
  robe: [['#1a1a1e', '#2c2c32', '#44444c', '#62626a', '#86868e', '#aeaeb4'], 'veil', 4],
  hakama: [['#050507', '#0c0c10', '#18181e', '#26262e', '#383842', '#50505a'], 'veil', 4],
  skin: [['#2a1a14', '#4a3024', '#6e4a36', '#94684c', '#b88a66', '#dab08a'], 'body', 1],
  paper: [['#6e685c', '#9a9282', '#c2baa8', '#dcd5c4', '#eee8da', '#fbf8f0'], 'bone', 1],
  red: [['#2a0c0a', '#4a1210', '#7a1e1a', '#a42a22', '#c43a2c', '#d8553e'], 'veil', 3],
  steel: [['#050508', '#121218', '#24242c', '#3c3c46', '#6a6a76', '#c8c8d0', '#ffffff'], 'iron', 2],
  wood: [['#140c08', '#24180e', '#3a2818', '#543a24', '#705034', '#8e6a48'], 'body', 2],
  straw: [['#3a2c14', '#5e4a24', '#867038', '#ae9650', '#d2bc74'], 'bone', 2],
  ink: TM_INK,
  void: [['#020203', '#050508', '#0a0a0e'], 'body', 9],
};
const TM_LIGHT = { eye: '#f4efe6', glow: '#c42e24', hot: '#fff2e0' };
const TM_CUT = ['#0b0a0e', '#2f2c37', '#c8c3c0', '#f4efe6'];   // a cut's colours: ink with a paper-white edge

// ---------------------------------------------------------------- their ink

// pools the monster threw: they are its own, drawn under it, and they finish drying after it dies
const tmPools = m => (m.m.pools = m.m.pools || []);
function tmSpill(m, shape, o = {}) {
  const p = new TmPool(shape, { owner: m, team: m.team, tell: 0.4, k0: 1, live: 2, dry: 0.8, mult: 1, kb: 140, ...o });
  tmPools(m).push(p);
  return p;
}
function tmStep(m, dt) { const l = tmPools(m); for (const p of l) p.step(dt); m.m.pools = l.filter(p => !p.gone); }
function tmGround(m, ctx) {
  const l = tmPools(m);
  if (!l.length) return;
  for (const p of l) p.mark(ctx);
  const L = PixLayer.begin(ctx);
  for (const p of l) p.draw(L);
  L.end();
}
// an ink cut: the slash in ink with a paper edge (a shadow's in its own colours)
const tmSlash = (m, o) => FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, sweep: 0.07, life: 0.16, cols: edgeCols(m, TM_CUT), ...o });
const tmSplat = (m, x, y, n = 10, up = 220) => FX.bitBurst(x, y, 4, n, { speed: 170, up, life: 0.55, cols: m.team === 'ally' ? ['#c8b4ff', '#5a34d8', '#12083a'] : ['#6b6874', '#1d1b23', '#0b0a0e'] });

// ---------------------------------------------------------------- the Sword Pupil

// Lean and upright, the same school as his teacher: a grey jacket, wide black hakama, straw sandals, a white band
// round his head with its tails loose behind, and a paper mask with one brushstroke across it. The blade is black.
KITS.pupil = {
  name: 'Sword Pupil', gate: 'The Ink Temple',
  box: [70, 96, 40], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.pupil.spec, x, y, a),
  spec: {
    hip: 26, spine: 16, neckF: 0.8, neckU: 2.4, headF: 0.8, headU: 4.4, shW: 6.6, shU: 0.4, hipW: 2.8, stance: 4.8,
    thigh: 12, shin: 12, upper: 9.8, fore: 9.4, lieH: 6, bob: 0, sway: 0.001, knee: 1.3, upright: 0.99, rate: 15, level: 0.85,
    elbow: [-0.75, 0.12, -0.9],
    gait: { stride: 30, ext: 0.1, duty: 0.6, lift: 2.6, prompt: 1 },
    pose: { ...BRUTE_POSE, lean: 0.08, hR: { f: 8, s: 3, u: -8 }, hL: { f: 6, s: -1, u: -10 }, wy: 0.05, wp: 0.75 },
  },
  pal: TM_PAL,
  light: TM_LIGHT,

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // the hakama: wide down to the ankle, so the legs are two broad folds of black, sandals under them
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4, 1);
      M.mass(hp, kn, 4.2, 4, 'hakama', 0.4); M.mass(kn, M.add(an, b.U, 1.5), 4, 4.6, 'hakama', 0.4);
      M.mass(an, toe, 1.6, 1.2, 'skin'); M.mass(M.add(an, b.U, -1), M.add(toe, b.U, -0.6), 2, 1.7, 'straw');
    }
    // its pleated front and back, hanging from the waist between the legs
    for (const fw of [1, -1]) {
      const top = m.at(O, fw * 3.2, 0, 2), low = M.add(M.mix(M.L(J.l0[2]), M.L(J.l1[2]), 0.5), b.F, fw * 2.6);
      low.u = Math.max(MO.floor + 2.4, low.u + 2.4);
      M.poly([M.add(top, b.S, -3.6), M.add(top, b.S, 3.6), M.add(M.add(low, b.S, 4.4), { x: drag.x * 2, y: drag.y * 2, u: 0 }), M.add(M.add(low, b.S, -4.4), { x: drag.x * 2, y: drag.y * 2, u: 0 })], 'hakama', { b: fw > 0 ? 0.04 : -0.08 });
      if (fw > 0) for (const s of [-2, 0, 2]) M.line(M.add(top, b.S, s), M.add(low, b.S, s * 1.3), R.hakama[0], 1.4, true);
    }
    // the jacket, a dark sash, the collar crossed left over right
    M.mass(m.at(O, 0, -1.6, 2), m.at(O, 0, 1.6, 2), 4.2, 4.2, 'hakama', 0.4);
    M.mass(m.at(O, 0, 0, 3.4), m.at(belly, 0, 0, 0.4), 3.9, 4.2, 'robe', 0.6);
    M.mass(m.at(O, 0.2, 0, 2.6), m.at(O, 0.2, 0, 4), 4.6, 4.6, 'ink', 0.4);
    M.mass(c.at(belly, 0, 0, 1), c.at(chest, 0, 0, -0.5), 4.5, 5.2, 'robe', 0.6);
    M.line(c.at(chest, 4.6, -2.6, 2.2), c.at(belly, 4.2, 2, 0.6), R.robe[0], 1.6, true);
    M.line(c.at(chest, 4.8, 2.6, 2.4), c.at(chest, 5, 0.4, -1), R.paper[3], 1.6, true);
    // arms in wide sleeves, tied back with a red cord, bare forearms
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L);
      M.ball(sh, 3.4, 'robe', 0.6); M.mass(sh, el, 3.4, 3.6, 'robe', 0.5);
      M.mass(M.mix(sh, el, 0.92), M.add(el, M.norm(M.sub(el, sh)), 1.2), 3.8, 3.2, 'robe', 0.5);
      M.mass(el, ha, 1.7, 1.4, 'skin'); M.ball(ha, 1.7, 'skin');
    }
    M.line(c.at(chest, 3, -5.6, 3), c.at(chest, -3, 5.6, 3), R.red[4], 1.6, true);
    // head: the mask over the face, the band round the head, the topknot, the band's tails
    M.mass(c.at(chest, -0.2, 0, 2), h.at(head, -0.4, 0, -2.4), 1.8, 1.8, 'skin');
    M.ball(h.at(head, 0, 0, 0), 3.6, 'skin');
    M.mass(h.at(head, -1.2, 0, 1), h.at(head, -0.6, 0, 3.4), 3.6, 3.3, 'ink', 0.4);
    M.mass(h.at(head, -2.4, 0, 3.6), h.at(head, -3.4, 0, 6.2), 1.2, 1.4, 'ink', 0.4);
    M.mass(h.at(head, -0.2, -3.7, 1.2), h.at(head, -0.2, 3.7, 1.2), 1, 1, 'paper');
    M.ball(h.at(head, -0.2, 0, 1.2), 3.8, 'paper', 0.6);
    M.ball(h.at(head, 0.4, 0, 0.4), 3.5, 'skin');
    M.mass(h.at(head, 0.4, 0, 3), h.at(head, -1, 0, 3.8), 3.2, 2.8, 'ink', 0.4);
    for (const sd of [-1, 1]) M.horn(h.at(head, -3.4, sd * 0.8, 1.2), M.norm(M.add(M.add(h.F, h.U, -0.5), { x: drag.x, y: drag.y, u: 0 }, 0.5)), M.add(h.U, h.F, -0.3), 7 + M.wave(sd + 2, 0.5) * 0.6, 0.6, 'paper', 3);
    // the mask: a flat oval of paper across the face
    if (M.face(h.F) > -0.3) M.poly([h.at(head, 3.6, -2.6, 2), h.at(head, 3.6, 2.6, 2), h.at(head, 3.9, 2.4, -2.6), h.at(head, 3.9, 0, -3.6), h.at(head, 3.9, -2.4, -2.6)], 'paper', { b: 0.12, z: 0.6 });
    KITS.pupil.blade(M, J, b, R);
    M.flush();
    if (M.face(h.F) > -0.2) {
      // one brushstroke down across the mask, and two narrow eye holes either side of it
      M.line(h.at(head, 4.3, -1.6, 2), h.at(head, 4.5, 1.2, -2.4), R.ink[1], 2.2, true);
      for (const sd of [-1, 1]) { M.line(h.at(head, 4.2, sd * 1.9, 0.4), h.at(head, 4.2, sd * 1.1, 0.4), R.void[0], 2.2, true); if (f.m.lit !== 0) M.dot(h.at(head, 4.4, sd * 1.5, 0.4), K.C.eye, 2.4); }
    }
  },
  // the blade along the grip: a long black edge with a pale line, a round guard, a bound grip
  blade(M, J, b, R) {
    const ha = M.L(J.aR[2]), d = M.norm(M.D(J.w)), s0 = M.cross(d, Math.abs(d.u) > 0.9 ? b.F : { x: 0, y: 0, u: 1 }), n = M.norm(M.cross(d, M.norm(s0)));
    const at = (x, y = 0) => M.add(M.add(ha, d, x), n, y);
    M.mass(at(-6), at(2), 1, 1, 'ink'); M.ball(at(-6.4), 1.1, 'red');
    M.mass(at(2.2), at(2.8), 2.4, 2.4, 'steel');
    for (let k = 0; k < 4; k++) M.mass(at(3 + k * 6.4, 0), at(3 + (k + 1) * 6.4, k === 3 ? 0.6 : 0.15), 0.95, k === 3 ? 0.5 : 0.9, 'steel', 1.6);
    M.line(at(3.2, -0.8), at(28.6, 0), R.paper[4], 1.6);
  },
};

// He keeps his distance and goes at you in a straight line, through and out the other side. Close in, he cuts.
Object.assign(KITS.pupil, {
  body: 'brute',
  def: { hp: 230, r: 19, s: 1.35, speed: 150, dmg: 15, xp: 46, soul: 0.16, grit: 2 },
  roam: { near: 150, far: 260, circle: 0.55, back: 0.6, face: true }, turn: 5, turnAim: 9, spawnT: 0.9, fallT: 0.9, flairT: 1.6,
  gore: ['#f4efe6', '#6b6874', '#0b0a0e'], hue: ['#c8c3c0', '#f4efe6', '#0b0a0e'],
  voice: { tell: 'tmPupilTell', attack: 'tmPupilAttack', yelp: 'tmPupilYelp', die: 'tmPupilDie' },
  step(m, ft) { if (Math.random() < 0.25) FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 4, life: 0.25 }); },
  tick: (m, dt) => tmStep(m, dt),

  moves: {
    // a diagonal cut from over the right shoulder, one step in
    cut: {
      range: [0, 120], wind: 0.55, lock: 0.6, dur: 0.26, rec: 0.55, weight: 4, cry: 'tmPupilCut',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.4, 125),
      run(m, k, dt, tg) {
        if (k < 0.3) { if (!tg || dist(m, tg) > m.r + tg.r + 30) m.go(280, dt); return; }
        if (m.did) return;
        m.did = true;
        tmSlash(m, { z: 34, r: 104, a0: 1.1, a1: -0.9, tilt: -0.35, w: 12 });
        m.strike(this.shape(m), 1, { kb: 200, stagger: 1.5 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { lean: 0.1, twist: 0.2, hR: hnd(8, 4, -4), hL: hnd(6, 1, -6), wy: 0.3, wp: 1.2, k: 1 }], [0.45, { crouch: 2, fwd: -2, lean: -0.08, twist: 0.6, side: 0.05, head: 0.08, turn: -0.3, hR: hnd(1, 6, 9), hL: hnd(1, 3, 7), wy: 1, wp: 2.3, gnd: [[-6, 5], [7, -4]], k: 1.1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 3, fwd: 2, lean: 0.2, twist: 0.3, hR: hnd(11, 4, 4), hL: hnd(9, 1, 2), wy: 0.2, wp: 0.6, gnd: [[-8, 5], [8, -4]], k: 3 }], [0.35, { crouch: 5, fwd: 4, lean: 0.45, twist: -0.65, side: -0.08, turn: 0.3, hR: hnd(9, -6, -8), hL: hnd(8, -8, -7), wy: -0.9, wp: -0.75, gnd: [[-10, 5], [10, -4]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 4, lean: 0.42, twist: -0.6, hR: hnd(9, -6, -8), hL: hnd(8, -8, -7), wy: -0.9, wp: -0.75, k: 1.2 }], [0.55, { crouch: 1, lean: 0.1, k: 0.9 }]]);
      },
    },
    // the draw: low, the blade back at his hip; then he runs straight through you, cutting, and stops well past
    pass: {
      range: [120, 330], wind: 0.85, lock: 0.7, dur: 0.34, rec: 0.75, weight: 4, cry: 'tmPupilDraw', firm: true,
      len: m => clamp((m.aimD || 200) + 110, 230, 430),
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len(m), 52); },
      start(m) { m.m.len = this.len(m); },
      aim(m) { if (!m.glint) m.m.len = this.len(m); },
      go(m) { const p = { ...m.ahead(m.m.len), r: m.r }; keepInRoom(p); m.m.to = p; m.m.from = { x: m.x, y: m.y }; },
      run(m, k) {
        const A = m.m.from, B = m.m.to, q = easeOut(clamp(k / 0.8, 0, 1));
        m.x = lerp(A.x, B.x, q); m.y = lerp(A.y, B.y, q);
        m.strike(Shape.lane(A.x, A.y, m.lungeAng, dist(A, m) + 30, 52), 1.15, { kb: 120, stagger: 2, ang: m.lungeAng + Math.PI / 2 });
        if (Math.random() < 0.6) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 120, size: 5 });
        if (k > 0.8 && !m.did) { m.did = true; tmSlash(m, { x: m.x, y: m.y, ang: m.lungeAng + Math.PI, z: 30, r: 120, a0: -0.4, a1: 0.4, tilt: 0.05, w: 6, life: 0.2 }); }
      },
      end(m) { m.m.to = null; },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.015 : 0;
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 2, lean: 0.15, twist: 0.3, hR: hnd(6, 6, -6), hL: hnd(5, 2, -7), wy: 0.8, wp: 0.3, k: 1 }], [0.4, { crouch: 7, fwd: -1, lean: 0.5 + sh, twist: 0.75, side: 0.06, head: -0.3, turn: -0.5, hR: hnd(-2, 7, -8), hL: hnd(2, 3, -8), wy: 2.7, wp: -0.25, gnd: [[-9, 5], [9, -4]], k: 1.1 }]]);
        if (st === 'strike') return { crouch: 8, fwd: 6, lean: 0.62, twist: -0.4, side: -0.05, head: -0.35, turn: 0.2, hR: hnd(5, 13, -3), hL: hnd(7, -5, -8), wy: 1.5, wp: 0.05, gnd: [[-12, 5], [12, -4]], k: 3.2 };
        // still for a breath, then the blade flicked clean and brought back
        return keyPose(t / m.move.rec, [[0, { crouch: 8, fwd: 5, lean: 0.6, twist: -0.4, head: -0.3, hR: hnd(5, 13, -3), hL: hnd(7, -5, -8), wy: 1.5, wp: 0.05, k: 0.4 }], [0.45, { crouch: 4, lean: 0.3, twist: -0.1, hR: hnd(7, 9, -6), hL: hnd(5, -6, -9), wy: 1.2, wp: -0.9, k: 2.2 }], [0.8, { crouch: 1, lean: 0.1, k: 1 }]]);
      },
    },
    // a hard flick of the blade, side on, that throws its ink in a fan of three drops
    flick: {
      range: [160, 420], wind: 0.75, lock: 0.65, dur: 0.3, rec: 0.6, weight: 2, cry: 'tmPupilFlick', share: 1,
      spots(m) { const d = clamp(m.aimD || 260, 170, 380); return [-0.28, 0, 0.28].map(a => m.ahead(d - Math.abs(a) * 60, m.lungeAng + a)); },
      shape(m) { const p = this.spots(m)[1]; return Shape.circle(p.x, p.y, 46); },
      run(m, k) {
        if (k < 0.35 || m.did) return;
        m.did = true;
        for (const p of this.spots(m)) { const q = { ...p, r: 46 }; keepInRoom(q); tmSpill(m, Shape.circle(q.x, q.y, 46), { tell: 0.35, live: 1.6, mult: 0.8 }); }
        tmSplat(m, m.x + Math.cos(m.lungeAng) * 30, m.y + Math.sin(m.lungeAng) * 30, 8, 160);
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { lean: 0.1, twist: 0.2, hR: hnd(8, 4, -4), hL: hnd(6, 1, -6), wy: 0.2, wp: 1, k: 1 }], [0.5, { crouch: 2, fwd: -2, lean: -0.05, twist: 0.8, side: 0.1, turn: -0.4, hR: hnd(3, 11, 5), hL: hnd(6, -6, -9), wy: 1.5, wp: 1.5, gnd: [[-6, 5], [7, -4]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 2, lean: 0.1, twist: 0.5, hR: hnd(8, 10, 2), hL: hnd(6, -6, -9), wy: 1, wp: 0.8, k: 3 }], [0.35, { crouch: 4, fwd: 2, lean: 0.3, twist: -0.6, side: -0.06, turn: 0.2, hR: hnd(10, -7, -5), hL: hnd(4, -8, -9), wy: -0.8, wp: -0.6, gnd: [[-8, 5], [8, -4]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 4, fwd: 2, lean: 0.3, twist: -0.5, hR: hnd(10, -7, -5), hL: hnd(4, -8, -9), wy: -0.8, wp: -0.6, k: 1 }], [0.6, { crouch: 1, lean: 0.1, k: 0.9 }]]);
      },
    },
  },
  ground(m, ctx) {
    tmGround(m, ctx);
    // the other two drops of a flick, while he gets ready
    if (m.dead || m.team !== 'foe' || m.mv !== 'flick' || m.state !== 'windup') return;
    const k = clamp(m.t / m.windDur(), 0, 1), s = m.move.spots(m);
    for (const i of [0, 2]) Shape.draw(ctx, Shape.circle(s[i].x, s[i].y, 46), k);
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.6), own = ownPose(m, st, t, x);
    if (own) return own;
    // arrives kneeling, the blade across his knees, and rises into his guard
    if (st === 'spawn') return keyPose(t, [[0, { crouch: 13, lean: 0.25, head: -0.3, hR: hnd(6, 6, -12), hL: hnd(6, -5, -12), wy: -1.4, wp: 0, gnd: [[-2, 5], [6, -4]], k: 4 }], [0.35, { crouch: 13, lean: 0.2, head: 0.1, hR: hnd(7, 4, -10), hL: hnd(6, -1, -11), wy: 0, wp: 0.3, gnd: [[-2, 5], [6, -4]], k: 1 }], [0.85, { crouch: 0, lean: 0.08, k: 1 }]]);
    // wipes the flat of the blade along his sleeve
    if (st === 'flair') { const w = Math.sin(t * 6); return { crouch: 1, lean: 0.12, twist: -0.3, head: -0.2, turn: 0.3, hR: hnd(7, -2, -3), hL: hnd(5 + w * 3, -5, -2), wy: -1.3, wp: 0.1, k: 1.4 }; }
    return fe.on
      ? { crouch: 1 + Math.max(0, fe.bob) * 0.6, lean: 0.12, twist: leg * 0.12, side: over * 0.04, hR: hnd(8, 3, -8), hL: hnd(6, -1, -10), wy: 0.05, wp: 0.75, k: 1.2 }
      : { crouch: 1, lean: 0.08 + br * 0.01, turn: Math.sin(x.now * 0.6) * 0.12, hR: hnd(8, 3, -8 + br * 0.3), hL: hnd(6, -1, -10 + br * 0.3), wy: 0.05, wp: 0.75 + br * 0.02, k: 0.8 };
  },
  // on his knees, the blade laid down, then over
  deadStep(m, D, was) {
    tmStep(m, D.t - was);
    m.m.lit = D.t > 0.5 ? 0 : 1;
    if (D.kind === 'crumple' && was < 0.8 && D.t >= 0.8) { Sfx.play('tmBladeDown'); FX.dust(m.x, m.y, 4, null, { speed: 100, size: 6 }); }
  },
});

// ---------------------------------------------------------------- the Brush Monk

// Tall, thin and stooped, a shaved head, a dark robe with a vermilion stole. His brush is a staff as long as he is
// tall, with a great black tuft dripping at its end.
KITS.brushmonk = {
  name: 'Brush Monk', gate: 'The Ink Temple',
  box: [80, 110, 46], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.brushmonk.spec, x, y, a),
  spec: {
    hip: 28, spine: 18, neckF: 2, neckU: 2, headF: 1.2, headU: 4, shW: 6, shU: 0, hipW: 2.6, stance: 4.2,
    thigh: 13, shin: 13.4, upper: 11, fore: 10.6, lieH: 6, bob: 0.4, sway: 0.03, knee: 1.2, upright: 0.98, rate: 13, level: 0.8,
    elbow: [-0.75, 0.12, -0.9],
    gait: { stride: 28, ext: 0.08, duty: 0.62, lift: 2.2, prompt: 1 },
    pose: { ...BRUTE_POSE, lean: 0.24, head: 0.1, hR: { f: 7, s: 7, u: -4 }, hL: { f: 7, s: 3, u: -12 }, wy: 0.2, wp: -1.2 },
  },
  pal: TM_PAL,
  light: TM_LIGHT,

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // thin bare shins under the robe, wooden clogs
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.4, 1.2);
      M.mass(hp, kn, 3.2, 2.6, 'robe', 0.4); M.mass(kn, an, 1.6, 1.3, 'skin');
      M.mass(an, toe, 1.5, 1.2, 'skin'); M.box({ ...M.mix(an, toe, 0.5), u: MO.floor + 0.8 }, { x: b.F.x * 3.4, y: b.F.y * 3.4, u: 0 }, { x: b.S.x * 1.6, y: b.S.y * 1.6, u: 0 }, { x: 0, y: 0, u: 0.7 }, 'wood', -0.1);
    }
    // the robe: long, to the shins, swinging, and its sleeves wide
    {
      const rows = [];
      for (let r = 0; r < 5; r++) {
        const t = r / 4, row = [];
        for (let j = 0; j < 8; j++) {
          const a = j / 8 * TAU, w = 4.6 + t * 2.4, p = m.at(O, Math.cos(a) * w, Math.sin(a) * w * 1.1, 3 - t * 20);
          p.x += drag.x * 6 * t * t; p.y += drag.y * 6 * t * t; p.u = Math.max(MO.floor + 3, p.u + (r === 4 ? Math.sin(j * 2.7) * 1.2 : 0));
          row.push(p);
        }
        rows.push(row);
      }
      for (let r = 0; r < 4; r++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; M.poly([rows[r][j], rows[r][k], rows[r + 1][k], rows[r + 1][j]], 'robe', { b: Math.cos(j / 8 * TAU) * 0.08 - 0.04 }); }
    }
    M.mass(m.at(O, 0, 0, 2), m.at(belly, 0, 0, 0), 4.6, 4.2, 'robe', 0.5);
    M.mass(c.at(belly, 0, 0, 1), c.at(chest, 0, 0, 0), 4.2, 4.8, 'robe', 0.5);
    // the stole: over the left shoulder and down across to the right hip, vermilion with ink lines
    M.mass(c.at(chest, 3.6, -4, 3), c.at(belly, 4.4, 3.4, -1), 1.8, 1.8, 'red', 0.5);
    M.mass(c.at(chest, -3.6, -4, 3), c.at(belly, -4, 3.4, -1), 1.8, 1.8, 'red', 0.5);
    for (const [k] of [['R'], ['L']]) {
      const [sh, el, ha] = J['a' + k].map(M.L), dn = M.norm(M.add(M.sub(el, sh), { x: 0, y: 0, u: -1 }, 0.8));
      M.ball(sh, 3, 'robe', 0.5); M.mass(sh, el, 2.8, 3, 'robe', 0.5);
      M.mass(el, M.add(el, dn, 6), 3.8, 4.8, 'robe', 0.4);
      M.mass(el, ha, 1.3, 1.2, 'skin'); M.ball(ha, 1.6, 'skin');
    }
    // the shaved head, long ears, a thin neck reaching forward
    M.mass(c.at(chest, 1, 0, 2), h.at(head, -0.6, 0, -2), 1.6, 1.6, 'skin');
    M.ball(h.at(head, 0, 0, 0.6), 3.6, 'skin', 1.3);
    M.mass(h.at(head, 1.6, 0, -1.6), h.at(head, 2.4, 0, -3.2), 2.2, 1.6, 'skin');
    for (const sd of [-1, 1]) M.mass(h.at(head, -0.4, sd * 3.4, 0.6), h.at(head, -0.4, sd * 3.6, -1.8), 0.9, 0.8, 'skin');
    KITS.brushmonk.brush(M, J, b, f.m);
    M.flush();
    if (M.face(h.F) > -0.2) {
      for (const sd of [-1, 1]) { M.line(h.at(head, 3.4, sd * 2, 0.6), h.at(head, 3.4, sd * 0.8, 0.2), R.skin[0], 2, true); if (f.m.lit !== 0) M.dot(h.at(head, 3.5, sd * 1.4, 0.2), K.C.eye, 2.4); }
      // a red dot of ink on the brow
      M.dot(h.at(head, 3.3, 0, 2.2), R.red[4], 2.4);
    }
    // the tuft drips
    if (!K.shadow && f.m.tip) for (let i = 0; i < 2; i++) { const q = (f.tick * 0.09 + i * 0.5) % 1, p = f.m.tip; M.ember({ ...p, u: Math.max(MO.floor, p.u - 3 - q * q * 26) }, '#2f2c37', 1 - q); }
  },
  // the brush: a long bamboo shaft from the right hand, the left hand further down it, a big ink tuft at its end
  brush(M, J, b, st) {
    const ha = M.L(J.aR[2]), d = M.norm(M.D(J.w)), at = x => M.add(ha, d, x);
    M.mass(at(-14), at(26), 0.95, 0.95, 'straw');
    for (const x of [-6, 8, 20]) M.mass(at(x), at(x + 0.6), 1.2, 1.2, 'wood');
    M.mass(at(26), at(29), 1.6, 1.7, 'wood');
    // the tuft: thick at the ferrule, then to a point, black and wet
    M.mass(at(29), at(34), 2.6, 3, 'ink', 1.6); M.mass(at(34), at(40), 3, 0.6, 'ink', 1.6);
    st.tip = at(40);
  },
};

// He keeps to the middle distance and paints: a long stroke of wet ink along the floor toward you that slows
// whoever stands in it. Close in, he swings the brush round or jabs with its butt.
Object.assign(KITS.brushmonk, {
  body: 'brute',
  def: { hp: 210, r: 19, s: 1.45, speed: 120, dmg: 13, xp: 44, soul: 0.16, grit: 2 },
  roam: { near: 170, far: 290, circle: 0.4, back: 0.7, face: true }, turn: 4.4, turnAim: 7, spawnT: 1, fallT: 1, flairT: 1.8,
  gore: ['#f4efe6', '#a42a22', '#0b0a0e'], hue: ['#c8c3c0', '#f4efe6', '#0b0a0e'],
  voice: { tell: 'tmMonkTell', attack: 'tmMonkAttack', yelp: 'tmMonkYelp', die: 'tmMonkDie' },
  init(m) { m.m.tip = null; },
  tick: (m, dt) => tmStep(m, dt),
  ground: (m, ctx) => tmGround(m, ctx),

  moves: {
    // a long stroke along the floor: the line is warned, then painted from him outward, and lies wet for 2 s
    stroke: {
      range: [90, 360], wind: 0.95, lock: 0.7, dur: 0.45, rec: 0.75, weight: 4, cry: 'tmMonkStroke', len: 360, w: 56,
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len, this.w); },
      go(m) { const len = Math.max(120, Math.min(this.len, rayToEdge(m.x, m.y, m.lungeAng) - 20)); tmSpill(m, Shape.lane(m.x, m.y, m.lungeAng, len, this.w), { tell: 0.14, live: 2, mult: 1, kb: 100 }); },
      run(m, k, dt, tg) { if (k < 0.5 && (!tg || dist(m, tg) > m.r + tg.r + 40)) m.go(160 * (1 - k * 2), dt); if (Math.random() < dt * 20) { const p = m.ahead(40 + k * 300); tmSplat(m, p.x, p.y, 2, 120); } },
      pose(m, st, t, x) {
        // the brush lifted high and back, both hands; then it comes down and is dragged forward along the floor
        if (st === 'windup') return keyPose(x.k, [[0, { lean: 0.25, twist: 0.2, hR: hnd(7, 7, -4), hL: hnd(7, 3, -12), wy: 0.2, wp: -1.1, k: 1 }], [0.5, { crouch: 1, fwd: -2, lean: -0.05, twist: 0.5, head: 0.2, turn: -0.2, hR: hnd(0, 6, 10), hL: hnd(4, 2, 4), wy: 2.6, wp: 1.6, gnd: [[-7, 4], [7, -4]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 4, fwd: 2, lean: 0.5, twist: 0.1, hR: hnd(8, 6, 4), hL: hnd(11, 1, -2), wy: 0.1, wp: -0.6, gnd: [[-9, 4], [9, -4]], k: 4 }], [0.3, { crouch: 7, fwd: 6, lean: 0.85, twist: -0.1, head: 0.2, hR: hnd(10, 4, -6), hL: hnd(14, 1, -10), wy: 0, wp: -0.4, gnd: [[-11, 4], [11, -4]], k: 2 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 7, fwd: 6, lean: 0.85, hR: hnd(10, 4, -6), hL: hnd(14, 1, -10), wy: 0, wp: -0.4, k: 0.8 }], [0.6, { crouch: 1, lean: 0.25, k: 0.9 }]]);
      },
    },
    // the brush swung flat round him, tuft out
    sweep: {
      range: [0, 140], wind: 0.65, lock: 0.6, dur: 0.3, rec: 0.6, weight: 3, cry: 'tmMonkSweep',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.6, 150),
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true;
        tmSlash(m, { z: 22, r: 132, a0: 1.4, a1: -1.4, tilt: 0.04, w: 14 });
        m.strike(this.shape(m), 0.9, { kb: 240, stagger: 1.5 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { lean: 0.25, twist: 0.2, hR: hnd(7, 7, -4), hL: hnd(7, 3, -12), wy: 0.2, wp: -1.1, k: 1 }], [0.5, { crouch: 3, lean: 0.3, twist: 1, side: 0.1, turn: -0.5, hR: hnd(2, 9, -2), hL: hnd(5, 5, -6), wy: 2, wp: -0.2, gnd: [[-7, 5], [7, -4]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 3, lean: 0.35, twist: 0.6, hR: hnd(6, 9, -2), hL: hnd(7, 5, -6), wy: 1.3, wp: -0.2, k: 3 }], [0.4, { crouch: 4, fwd: 2, lean: 0.4, twist: -0.9, side: -0.1, turn: 0.4, hR: hnd(6, -8, -4), hL: hnd(7, -2, -7), wy: -1.6, wp: -0.2, gnd: [[-8, 5], [8, -4]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 4, lean: 0.4, twist: -0.8, hR: hnd(6, -8, -4), hL: hnd(7, -2, -7), wy: -1.6, wp: -0.2, k: 1 }], [0.6, { crouch: 1, lean: 0.25, k: 0.9 }]]);
      },
    },
    // the butt of the brush, straight out
    jab: {
      range: [0, 150], wind: 0.45, lock: 0.55, dur: 0.24, rec: 0.5, weight: 3, cry: 'tmMonkJab',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 150, 48),
      run(m, k, dt, tg) {
        if (k < 0.4) { if (!tg || dist(m, tg) > m.r + tg.r + 40) m.go(220, dt); return; }
        if (m.did) return;
        m.did = true;
        m.strike(this.shape(m), 0.75, { kb: 300, stagger: 1.5, on: () => Sfx.play('tmKnock') });
        const p = m.ahead(120); FX.dust(p.x, p.y, 3, m.lungeAng, { speed: 120, size: 5 });
      },
      pose(m, st, t, x) {
        // turned round: the butt end forward, both hands drawn back
        if (st === 'windup') return { crouch: 3, fwd: -2, lean: 0.2, twist: -0.6, side: -0.06, turn: 0.4, hR: hnd(-1, 3, -2), hL: hnd(2, -3, -4), wy: Math.PI, wp: -0.15, gnd: [[-6, 4], [6, -4]], k: 1 };
        if (st === 'strike') return { crouch: 4, fwd: 5, lean: 0.55, twist: -0.3, turn: 0.2, hR: hnd(8, 2, -3), hL: hnd(11, -1, -4), wy: Math.PI, wp: -0.1, gnd: [[-10, 4], [10, -4]], k: 4 };
        return keyPose(t / m.move.rec, [[0, { crouch: 4, fwd: 5, lean: 0.5, twist: -0.3, hR: hnd(8, 2, -3), hL: hnd(11, -1, -4), wy: Math.PI, wp: -0.1, k: 1 }], [0.6, { crouch: 1, lean: 0.25, k: 0.9 }]]);
      },
    },
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.2), own = ownPose(m, st, t, x);
    if (own) return own;
    // arrives with the brush lifted off the floor, where he was writing
    if (st === 'spawn') return keyPose(t, [[0, { crouch: 9, lean: 0.9, head: -0.3, hR: hnd(10, 4, -14), hL: hnd(12, 1, -16), wy: 0, wp: -1.2, gnd: [[-6, 4], [6, -4]], k: 4 }], [0.6, { crouch: 1, lean: 0.24, k: 1 }]]);
    // two small strokes in the air, as if writing
    if (st === 'flair') { const w = Math.sin(t * 7); return { crouch: 1, lean: 0.3, head: 0.15, hR: hnd(9, 4 + w * 2, -1 + Math.abs(w) * 2), hL: hnd(8, 1, -8), wy: 0.3 + w * 0.3, wp: -0.9, k: 1.3 }; }
    return fe.on
      ? { crouch: 1 + Math.max(0, fe.bob) * 0.5, lean: 0.26, twist: leg * 0.1, side: over * 0.05, hR: hnd(7, 7, -4), hL: hnd(7, 3, -12), wy: 0.2, wp: -1.15, k: 1 }
      : { crouch: 1, lean: 0.24 + br * 0.02, turn: Math.sin(x.now * 0.5) * 0.15, head: 0.1 + br * 0.03, hR: hnd(7, 7, -4), hL: hnd(7, 3, -12), wy: 0.2, wp: -1.2, k: 0.8 };
  },
  deadStep(m, D, was) {
    tmStep(m, D.t - was);
    m.m.lit = D.t > 0.6 ? 0 : 1;
    if (D.kind === 'crumple' && was < 0.9 && D.t >= 0.9) { Sfx.play('tmMonkDrop'); tmSplat(m, m.x + Math.cos(m.ang) * 50, m.y + Math.sin(m.ang) * 50, 12, 180); }
  },
});

// ---------------------------------------------------------------- the Ink Spirit

// A column of ink that stands up out of a black pool, thick at the foot and thin at the top, with a paper talisman
// pasted where a face would be. It has no arms: it bends and lashes the whole of itself.
KITS.inkspirit = {
  name: 'Ink Spirit', gate: 'The Ink Temple',
  box: [120, 110, 80], tilt: 0.56,
  rig: (x, y, a) => new Eel(KITS.inkspirit.spec, x, y, a),
  spec: { n: 14, seg: 5.6, r: 7.4, rate: 13, pose: { ...EEL_POSE } },
  pal: TM_PAL,
  light: TM_LIGHT,

  paint(M, J, K, f) {
    const R = K.R, h = M.fr(J, 'h'), head = M.L(J.head), P = J.pts.map(M.L), n = P.length, s0 = KITS.inkspirit.spec, fl = MO.floor;
    // thick at the pool, thinning to the top; it ripples as it stands
    const rad = i => s0.r * (0.62 + 0.62 * Math.pow(i / (n - 1), 1.3)) * (1 + Math.sin(f.tick * 0.5 - i * 0.9) * 0.06);
    // (the rig's head end is the top; its tail goes down into the pool)
    for (let i = 0; i < n - 1; i++) {
      let a = P[i], z = P[i + 1];
      if (a.u < fl && z.u < fl) continue;
      if (a.u < fl) a = M.mix(a, z, (fl - a.u) / (z.u - a.u));
      if (z.u < fl) z = M.mix(a, z, (fl - a.u) / (z.u - a.u));
      M.mass(a, z, rad(i) * (i === 0 ? 0.8 : 1), rad(i + 1), 'ink', 1.8);
    }
    const under = head.u < fl - 3;
    if (!under) {
      // the head end: a rounded top, and two thin streamers of ink that trail from it
      M.ball(h.at(head, 0, 0, 1), s0.r * 0.9, 'ink', 1.8);
      for (const sd of [-1, 1]) M.horn(h.at(head, -2, sd * 3.6, 3), M.norm(M.add(M.add(h.F, h.U, 0.6), h.S, sd * 0.6)), M.add(h.F, h.U, -1.2), 9 + M.wave(sd, 0.6) * 1.2, 1.4, 'ink', 4);
      // the talisman: a strip of paper pasted on its face, a red seal at its top
      if (M.face(h.F) > -0.35) {
        const tl = [h.at(head, 7.4, -3.6, 6), h.at(head, 7.4, 3.6, 6), h.at(head, 7, 3.4 + M.wave(3, 0.6) * 0.4, -11), h.at(head, 7, -3.4, -11.4)];
        M.poly(tl, 'paper', { b: 0.15, z: 0.8 });
      }
    }
    M.flush();
    if (!under && M.face(h.F) > -0.3) {
      // the talisman's writing: one column of brushed marks, and a red seal near its top
      for (let k = 0; k < 5; k++) M.line(h.at(head, 7.7, -1.4 + (k % 2) * 0.6, 0.6 - k * 2.2), h.at(head, 7.7, 1.4, -0.2 - k * 2.2), R.ink[1], 2.4, true);
      for (let j = 0; j < 3; j++) M.line(h.at(head, 7.8, -1.8, 4.4 - j * 0.8), h.at(head, 7.8, 1.8, 4.4 - j * 0.8), R.red[j === 1 ? 3 : 4], 2.4, true);
      // two pale points of light behind the paper's edge
      if (f.m.lit !== 0) for (const sd of [-1, 1]) M.dot(h.at(head, 6.8, sd * 4.4, 1.6), K.C.eye, 3);
    }
    // the shine of wet ink down its front
    for (let i = 2; i < n - 2; i += 2) { const p = M.add(P[i], h.S, -rad(i) * 0.5); if (p.u > fl + 2 && M.seen(p, 3)) M.dot(M.add(p, { x: 0, y: 0, u: 0 }), R.ink[5], 3); }
    // drips running off it into the pool
    if (!K.shadow && !under) for (let i = 0; i < 3; i++) { const q = (f.tick * 0.07 + i / 3) % 1, p = P[Math.min(n - 1, 3 + i * 3)]; M.ember({ ...p, x: p.x + (i - 1) * 3, u: Math.max(fl, p.u - q * q * 30) }, '#2f2c37', 1 - q); }
  },
};

// It cannot leave its ink, but its ink goes where it likes: it lashes from where it stands, sinks and comes up under
// you (leaving its pool there, wet), or bursts all round itself.
Object.assign(KITS.inkspirit, {
  body: 'eel',
  def: { hp: 250, r: 26, s: 1.5, speed: 0, dmg: 15, xp: 52, soul: 0.2, rooted: true },
  roam: { near: 0, far: 9999, circle: 0, face: true }, turn: 4, turnAim: 7, spawnT: 1, flairT: 1.6,
  gore: ['#f4efe6', '#6b6874', '#0b0a0e'], hue: ['#c8c3c0', '#f4efe6', '#0b0a0e'],
  voice: { tell: 'tmSpiritTell', attack: 'tmSpiritAttack', yelp: 'tmSpiritYelp', die: 'tmSpiritDie' },
  onFlair: m => m.cry('tell'),
  init(m) { m.pool = { x: m.x, y: m.y, r: 46, k: 0, seed: rand(9) }; m.hidden = true; m.rig.c.rise = 0; },
  tick(m, dt) {
    tmStep(m, dt);
    if (m.state === 'spawn' && m.t > 0.35 && m.hidden) { m.hidden = false; m.rig.c.rise = 0; m.rig.pts = null; Sfx.play('tmRise'); tmSplat(m, m.x, m.y, 16, 300); }
    if (m.hidden && m.state !== 'spawn' && !(m.state === 'strike' && m.mv === 'flow')) { m.hidden = false; m.rig.pts = null; }   // (only under while it flows)
    m.pool.x = m.x; m.pool.y = m.y;
    m.pool.k = chase(m.pool.k, m.hidden && m.state === 'strike' ? 0.4 : 1, 5, dt);
    // a shadow one keeps up with the hunter, under the floor
    if (m.team === 'ally' && m.state === 'chase' && !G.enemies.some(e => !e.dead && !e.hidden) && dist(m, G.player) > 260) { const a = rand(TAU); m.follow = { x: G.player.x + Math.cos(a) * 110, y: G.player.y + Math.sin(a) * 110 }; m.begin('flow', null); }
  },
  ground(m, ctx) {
    const p = m.pool, k = p.k * (m.dead ? (m.fade === undefined ? 1 : m.fade) : 1), al = m.team === 'ally';
    if (p.r * k > 3) drawPool(ctx, p, p.r * k, al ? '#5a3cc8' : '#4a4752', al ? '#0c0628' : '#0b0a0e', al ? '#06031a' : '#050508', al ? '#9678ff' : '#8a8794');
    tmGround(m, ctx);
  },

  moves: {
    // the whole column whipped down at you
    lash: {
      range: [0, 165], wind: 0.65, lock: 0.68, dur: 0.28, rec: 0.7, weight: 4,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1, 175),
      run(m, k) {
        if (k < 0.35 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.x, m.y, m.lungeAng, 1, 175), 1, { kb: 260, stagger: 2 });
        const p = m.ahead(120); tmSplat(m, p.x, p.y, 12, 200); Sfx.play('tmSplash', 0.8);
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { rise: 58, fwd: -14 + (x.lock ? Math.sin(x.now * 70) : 0), bend: 12, head: 0.4, fin: 1, a: x.k, k: 0.6 };
        if (st === 'strike') return { rise: 16, fwd: 50, bend: -4, head: -0.2, fin: 0.2, a: 1, k: 1.9 };
        return keyPose(t / m.move.rec, [[0, { rise: 18, fwd: 46, bend: 0, sway: Math.sin(x.now * 20) * 2, head: -0.1, k: 0.8 }], [0.45, { rise: 42, fwd: 10, bend: 8, k: 0.4 }]]);
      },
    },
    // down into its pool; the pool slides along the floor under you, and it comes up through you
    flow: {
      range: [170, 1400], wind: 0.6, lock: 1, dur: 1.5, rec: 0.7, weight: 3, firm: true, free: true, cry: 'tmSink', r: 84,
      go(m, tg) { m.hidden = true; m.did = false; m.aimAt = tg ? { x: tg.x, y: tg.y } : m.follow || m.ahead(200); m.follow = null; tmSplat(m, m.x, m.y, 10, 160); },
      mark(m, k) { return k < 0.45 || k > 0.91 ? null : [Shape.circle(m.aimAt.x, m.aimAt.y, this.r), (k - 0.45) / 0.45]; },
      run(m, k, dt, tg) {
        if (k < 0.9) {
          if (tg && k < 0.55) { m.aimAt.x = chase(m.aimAt.x, tg.x, 7, dt); m.aimAt.y = chase(m.aimAt.y, tg.y, 7, dt); const p = { ...m.aimAt, r: 50 }; keepInRoom(p); m.aimAt = { x: p.x, y: p.y }; }
          m.x = chase(m.x, m.aimAt.x, 1 + k * 7, dt); m.y = chase(m.y, m.aimAt.y, 1 + k * 7, dt);
          if (Math.random() < dt * 20) tmSplat(m, m.x + rand(-20, 20), m.y + rand(-14, 14), 1, 120);
          return;
        }
        if (m.did) return;
        m.did = true; m.hidden = false; m.x = m.aimAt.x; m.y = m.aimAt.y;
        m.rig.x = m.x; m.rig.y = m.y; m.rig.c.rise = 4; m.rig.pts = null;
        m.strike(Shape.circle(m.x, m.y, this.r), 1.2, { kb: 340, stagger: 3, tier: 3 });
        // and where it came up, its ink lies wet
        tmSpill(m, Shape.circle(m.x, m.y, this.r), { tell: 0, k0: 1, live: 2, mult: 0 });
        tmSplat(m, m.x, m.y, 24, 420); Cam.shake(6, 0.25); Sfx.play('tmRise');
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { rise: 58 * (1 - x.ease(0.05, 0.6)) - 12, fwd: 2, bend: 10, head: -0.6 + x.k * 0.4, k: 1 };
        if (st === 'strike') return x.k < 0.9 ? { rise: 0, k: 3 } : { rise: 66, fwd: 0, bend: 1, head: 0.9, fin: 1, a: 1, k: 1.6 };
        return keyPose(t / m.move.rec, [[0, { rise: 62, bend: 3, head: 0.7, k: 0.6 }], [0.4, { rise: 46, k: 0.4 }]]);
      },
    },
    // it draws itself up, then bursts outward: a ring of ink all round it
    burst: {
      range: [0, 150], wind: 1, lock: 0.7, dur: 0.3, rec: 0.9, weight: 2, cry: 'tmBurst', r: 140,
      shape(m) { return Shape.circle(m.x, m.y, this.r); },
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true;
        m.strike(this.shape(m), 1.1, { kb: 320, stagger: 2.5 });
        tmSpill(m, Shape.circle(m.x, m.y, 100), { tell: 0, k0: 1, live: 1.5, mult: 0 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, p = m.ahead(this.r * 0.75, a); tmSplat(m, p.x, p.y, 3, 260); }
        Cam.shake(5, 0.2);
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { rise: 50 + x.k * 18, fwd: -2, bend: 2 + (x.lock ? Math.sin(x.now * 60) * 1.5 : 0), sway: Math.sin(x.now * 30) * x.k * 2, head: 0.9, fin: 1, a: x.k, k: 0.6 };
        if (st === 'strike') return { rise: 22, fwd: 0, bend: 16, head: -0.3, fin: 1, a: 1, k: 2.4 };
        return keyPose(t / m.move.rec, [[0, { rise: 24, bend: 14, head: -0.2, k: 0.5 }], [0.5, { rise: 44, bend: 6, k: 0.4 }]]);
      },
    },
  },
  stop(m) { m.hidden = false; },

  pose(m, st, t, x) {
    const n = x.now, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return t < 0.35 ? { rise: 0, k: 3 } : keyPose(t, [[0, { rise: 66, fwd: -2, bend: 2, head: 0.8, k: 1.1 }], [0.7, { rise: 46, fwd: 6, bend: 8, head: 0, k: 0.6 }]]);
    // sinks half way into its pool, and draws itself back up
    if (st === 'flair') return keyPose(t, [[0, { rise: 22, fwd: 0, bend: 10, head: -0.4, k: 0.5 }], [0.5, { rise: 60, fwd: 3, bend: 3, head: 0.5, k: 0.6 }], [1.2, { k: 0.4 }]]);
    return { rise: 44 + Math.sin(n * 1.1) * 3, fwd: 4 + Math.sin(n * 0.8) * 3, sway: Math.sin(n * 0.9) * 6, bend: 7 + Math.sin(n * 1.4) * 2, head: 0.1 + Math.sin(n * 1.1 + 1) * 0.08, turn: Math.sin(n * 0.9 + 0.9) * -0.15, k: 0.4 };
  },
  onDie(m) { m.kx = m.ky = 0; m.z = 0; Sfx.play('tmSplash', 1.2); },
  // it falls in a long splash across the floor, and the pool dries
  deadStep(m, D, was) {
    tmStep(m, D.t - was);
    m.kx = m.ky = 0; m.m.lit = D.t > 0.3 ? 0 : 1;
    if (was < 1 && D.t >= 1) { const p = m.ahead(70, m.ang); tmSplat(m, p.x, p.y, 20, 240); Sfx.play('tmDry'); }
  },
});

// ---------------------------------------------------------------- the Seal Bearer

// A big, broad monk, barrel-chested, in a dark robe with the sleeves tied back. He carries the temple's great seal:
// a block of vermilion-lacquered wood the size of a chest, on an iron-shod pole across his shoulders.
KITS.sealbearer = {
  name: 'Seal Bearer', gate: 'The Ink Temple',
  box: [100, 116, 60], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.sealbearer.spec, x, y, a),
  spec: {
    hip: 26, spine: 19, neckF: 1, neckU: 1.4, headF: 1, headU: 3.8, shW: 10.4, shU: 0.6, hipW: 4.6, stance: 6.8,
    thigh: 12, shin: 11.6, upper: 11, fore: 10.6, lieH: 8, bob: 0.8, sway: 0.08, knee: 1.1, upright: 0.97, rate: 12, level: 0.85,
    elbow: [-0.75, 0.12, -0.9],
    gait: { stride: 24, ext: 0.08, duty: 0.64, lift: 3, prompt: 1 },
    pose: { ...BRUTE_POSE, crouch: 1, lean: 0.12, hR: { f: 3, s: 10, u: 5 }, hL: { f: 3, s: -8, u: 6 }, wy: 1.57, wp: 0.12 },
  },
  pal: TM_PAL,
  light: TM_LIGHT,

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // thick legs in wrapped black leggings, bare feet
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 5, 1.8);
      M.mass(hp, kn, 5.4, 4.6, 'robe', 0.4); M.mass(kn, an, 4, 3, 'hakama', 0.4);
      for (let q = 0; q < 3; q++) M.line(M.mix(kn, an, 0.25 + q * 0.22), M.add(M.mix(kn, an, 0.32 + q * 0.22), b.S, i ? -2 : 2), R.paper[1], 1.4, true);
      M.mass(an, toe, 2.6, 2.2, 'skin'); M.ball(M.add(toe, b.F, 0.4), 1.6, 'skin');
    }
    // the robe tucked up short, a broad black sash
    M.mass(m.at(O, 0, -3, 1), m.at(O, 0, 3, 1), 6, 6, 'robe', 0.5);
    for (const fw of [1, -1]) M.poly([m.at(O, fw * 5, -5.6, 2), m.at(O, fw * 5, 5.6, 2), M.add(m.at(O, fw * 5.4, 6, -9), { x: drag.x * 3, y: drag.y * 3, u: 0 }), M.add(m.at(O, fw * 5.4, -6, -9), { x: drag.x * 3, y: drag.y * 3, u: 0 })], 'robe', { b: fw > 0 ? 0.04 : -0.1 });
    M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 7, 7.6, 'robe', 0.5);
    M.mass(m.at(O, 0.4, 0, 3), m.at(O, 0.4, 0, 5.4), 7.6, 7.8, 'hakama', 0.4);
    M.mass(c.at(belly, 0, 0, 1), c.at(chest, 0, 0, -0.5), 7.6, 8.4, 'robe', 0.6);
    // his chest bare in the robe's opening, a prayer-bead string across it
    M.mass(c.at(chest, 5, 0, 1.4), c.at(belly, 5.8, 0, 2), 3, 3.2, 'skin');
    for (let q = 0; q < 9; q++) { const a = (q / 8 - 0.5) * 2.4, p = c.at(chest, 6.6 + Math.cos(a) * 0.6, Math.sin(a) * 6, 3 - Math.cos(a) * 4.6); M.ball(p, 0.9, q === 4 ? 'red' : 'wood'); }
    // big arms, sleeves tied back with a red cord, thick forearms
    for (const [k] of [['R'], ['L']]) {
      const [sh, el, ha] = J['a' + k].map(M.L);
      M.ball(sh, 5, 'robe', 0.6); M.mass(sh, el, 4.4, 3.6, 'robe', 0.5);
      M.mass(M.mix(sh, el, 0.85), el, 3.8, 3.4, 'red', 0.5);
      M.mass(el, ha, 3, 2.6, 'skin'); M.ball(ha, 2.6, 'skin');
    }
    // shaved head sunk between his shoulders, a heavy brow, a scowl
    M.ball(h.at(head, 0, 0, 0), 4.4, 'skin', 1.3);
    M.mass(h.at(head, 2.4, -2.6, 1.4), h.at(head, 2.4, 2.6, 1.4), 1.4, 1.4, 'skin');
    M.mass(h.at(head, 2.2, 0, -2.4), h.at(head, 2.6, 0, -3.6), 3, 2.4, 'skin');
    KITS.sealbearer.seal(M, J, b, R);
    M.flush();
    if (M.face(h.F) > -0.2) {
      for (const sd of [-1, 1]) { M.line(h.at(head, 4.3, sd * 2.6, 0.8), h.at(head, 4.3, sd * 0.8, 0.4), R.skin[0], 2, true); if (f.m.lit !== 0) M.dot(h.at(head, 4.4, sd * 1.6, 0.2), K.C.eye, 2.4); }
      M.line(h.at(head, 4.4, -1.4, -2.4), h.at(head, 4.4, 1.4, -2.4), R.skin[0], 2, true);
    }
  },
  // the pole from his right hand through his left, and the seal on its far end: a lacquered block, its face carved
  seal(M, J, b, R) {
    const ha = M.L(J.aR[2]), d = M.norm(M.D(J.w)), at = x => M.add(ha, d, x);
    M.mass(at(-16), at(24), 1.3, 1.3, 'wood'); M.ball(at(-16.6), 1.6, 'steel');
    // the block: a box on the pole's end, its face square to the pole
    const up0 = Math.abs(d.u) > 0.9 ? b.F : { x: 0, y: 0, u: 1 }, s = M.norm(M.cross(d, up0)), n = M.norm(M.cross(s, d));
    const mid = at(31);
    M.box(mid, { x: d.x * 6.5, y: d.y * 6.5, u: d.u * 6.5 }, { x: s.x * 7, y: s.y * 7, u: s.u * 7 }, { x: n.x * 7, y: n.y * 7, u: n.u * 7 }, 'red', 0.05);
    // iron bands round it
    for (const x of [-4, 4]) { const p = M.add(mid, d, x); M.box(p, { x: d.x * 0.7, y: d.y * 0.7, u: d.u * 0.7 }, { x: s.x * 7.4, y: s.y * 7.4, u: s.u * 7.4 }, { x: n.x * 7.4, y: n.y * 7.4, u: n.u * 7.4 }, 'steel', -0.1); }
  },
};

// Slow, heavy, and hard to move. He stamps the seal down where you stand, swings it round him on its pole, and when
// you keep away he runs at you with it, straight through and out past.
Object.assign(KITS.sealbearer, {
  body: 'brute',
  def: { hp: 500, r: 27, s: 1.6, speed: 104, dmg: 20, xp: 80, soul: 0.3, grit: 5, heavy: true },
  roam: { near: 90, far: 170, circle: 0.25, back: 0.2, face: true }, turn: 3.2, turnAim: 5, spawnT: 1.1, fallT: 1.2, flairT: 1.8,
  gore: ['#f4efe6', '#c43a2c', '#2a0c0a'], hue: ['#c43a2c', '#f4efe6', '#2a0c0a'],
  voice: { tell: 'tmSealTell', attack: 'tmSealAttack', yelp: 'tmSealYelp', die: 'tmSealDie' },
  step(m, ft) { FX.dust(ft.x, ft.y, 1, null, { speed: 60, size: 6, life: 0.35 }); },
  tick: (m, dt) => tmStep(m, dt),
  ground: (m, ctx) => tmGround(m, ctx),

  moves: {
    // the seal lifted high on its pole and brought straight down on a square of floor in front of him
    stamp: {
      range: [40, 230], wind: 1.1, lock: 0.75, dur: 0.25, rec: 1.1, weight: 4, cry: 'tmSealLift', side: 120,
      at(m) { return m.ahead(clamp((m.aimD || 150) + 20, 110, 210)); },
      shape(m) { const p = this.at(m), a = m.lungeAng; return Shape.lane(p.x - Math.cos(a) * this.side / 2, p.y - Math.sin(a) * this.side / 2, a, this.side, this.side); },
      start(m) { m.m.at = this.at(m); },
      aim(m) { if (!m.glint) m.m.at = this.at(m); },
      run(m, k) {
        if (k < 0.4 || m.did) return;
        m.did = true;
        const p = m.m.at;
        m.strike(this.shape(m), 1.5, { kb: 320, stagger: 3, tier: 3 });
        Sfx.play('tmStamp'); Cam.shake(7, 0.25);
        FX.crack(p.x, p.y, 70); FX.ring(p.x, p.y, 10, 90, m.team === 'ally' ? '#8a6cff' : '#c43a2c', 0.35, 5);
        FX.bitBurst(p.x, p.y, 4, 14, { speed: 240, up: 280, life: 0.6, cols: ['#e2dfd8', '#a6a39b', '#5e5d5c'] });
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.015 : 0;
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 2, lean: 0.15, hR: hnd(3, 10, 5), hL: hnd(3, -8, 6), wy: 1.57, wp: 0.12, k: 1 }], [0.45, { crouch: 1, fwd: -2, lean: -0.2 + sh, head: 0.3, hR: hnd(2, 3, 14), hL: hnd(2, -2, 12), wy: 0, wp: 1.9, gnd: [[-7, 7], [7, -6]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 3, fwd: 2, lean: 0.3, head: 0.1, hR: hnd(10, 3, 8), hL: hnd(9, -2, 7), wy: 0, wp: 0.6, gnd: [[-9, 7], [9, -6]], k: 4 }], [0.4, { crouch: 9, fwd: 5, lean: 0.85, head: 0.2, hR: hnd(13, 2, -4), hL: hnd(11, -2, -5), wy: 0, wp: -0.45, gnd: [[-10, 7], [10, -6]], k: 5 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 9, fwd: 5, lean: 0.85, hR: hnd(13, 2, -4), hL: hnd(11, -2, -5), wy: 0, wp: -0.45, k: 0.6 }], [0.45, { crouch: 5, lean: 0.5, hR: hnd(9, 4, 0), hL: hnd(8, -2, 0), wy: 0.4, wp: 0, k: 1.2 }], [0.85, { crouch: 1, lean: 0.12, k: 1 }]]);
      },
    },
    // the pole swung flat round him, the seal on the end of it
    sweep: {
      range: [0, 160], wind: 0.8, lock: 0.65, dur: 0.34, rec: 0.75, weight: 3, cry: 'tmSealSwing',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.2, 165),
      run(m, k) {
        if (k < 0.35 || m.did) return;
        m.did = true;
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 40, r: 140, a0: 1.2, a1: -1.2, tilt: 0.06, w: 22, sweep: 0.08, life: 0.18, cols: edgeCols(m, ['#2a0c0a', '#7a1e1a', '#d8553e', '#f4efe6']) });
        m.strike(this.shape(m), 1.1, { kb: 340, stagger: 2 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 2, lean: 0.15, hR: hnd(3, 10, 5), hL: hnd(3, -8, 6), wy: 1.57, wp: 0.12, k: 1 }], [0.5, { crouch: 4, lean: 0.2, twist: 1, side: 0.1, turn: -0.4, hR: hnd(1, 9, 2), hL: hnd(4, 3, 0), wy: 2.3, wp: 0.1, gnd: [[-8, 7], [8, -6]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 4, lean: 0.25, twist: 0.6, hR: hnd(6, 10, 1), hL: hnd(6, 4, 0), wy: 1.2, wp: 0.1, k: 3 }], [0.45, { crouch: 5, fwd: 2, lean: 0.35, twist: -1, side: -0.1, turn: 0.4, hR: hnd(6, -9, 1), hL: hnd(6, -3, 0), wy: -1.7, wp: 0.05, gnd: [[-9, 7], [9, -6]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 5, lean: 0.35, twist: -0.9, hR: hnd(6, -9, 1), hL: hnd(6, -3, 0), wy: -1.7, wp: 0.05, k: 0.8 }], [0.6, { crouch: 1, lean: 0.12, k: 0.9 }]]);
      },
    },
    // the seal levelled in front of him like a ram, and a run straight through you and on
    ram: {
      range: [110, 320], wind: 1, lock: 0.7, dur: 0.6, rec: 0.9, weight: 3, cry: 'tmSealRam', firm: true, w: 74,
      len: m => clamp((m.aimD || 200) + 100, 200, 380),
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len(m), this.w); },
      start(m) { m.m.len = this.len(m); },
      aim(m) { if (!m.glint) m.m.len = this.len(m); },
      go(m) { const p = { ...m.ahead(m.m.len), r: m.r }; keepInRoom(p); m.m.from = { x: m.x, y: m.y }; m.m.to = p; },
      run(m, k, dt) {
        const A = m.m.from, B = m.m.to, q = clamp(k / 0.85, 0, 1) ** 1.3;
        m.x = lerp(A.x, B.x, q); m.y = lerp(A.y, B.y, q);
        m.strike(Shape.lane(A.x, A.y, m.lungeAng, dist(A, m) + 40, this.w), 1.2, { kb: 420, stagger: 2.5, ang: m.lungeAng });
        if (Math.random() < dt * 30) { FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 140, size: 7 }); }
        if (k > 0.85 && !m.did) { m.did = true; Sfx.play('tmSealStop'); FX.dust(m.x, m.y, 6, m.lungeAng, { speed: 150, size: 7 }); }
      },
      end(m) { m.m.to = null; },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 2, lean: 0.15, hR: hnd(3, 10, 5), hL: hnd(3, -8, 6), wy: 1.57, wp: 0.12, k: 1 }], [0.5, { crouch: 6, fwd: -3, lean: 0.4, twist: 0.2, head: -0.2, hR: hnd(-2, 4, -2), hL: hnd(4, -2, -1), wy: 0, wp: 0.05, gnd: [[-10, 7], [10, -6]], k: 1 }]]);
        if (st === 'strike') { return { crouch: 6, fwd: 5, lean: 0.6, head: -0.1, hR: hnd(4, 4, -1), hL: hnd(9, -2, 0), wy: 0, wp: 0.05, k: 2 }; }
        return keyPose(t / m.move.rec, [[0, { crouch: 7, fwd: 3, lean: 0.3, hR: hnd(4, 4, -1), hL: hnd(9, -2, 0), wy: 0, wp: 0.05, k: 0.8 }], [0.6, { crouch: 1, lean: 0.12, k: 0.9 }]]);
      },
    },
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.4), own = ownPose(m, st, t, x);
    if (own) return own;
    // arrives with the seal set down on the floor in front of him, and heaves it up onto his shoulders
    if (st === 'spawn') return keyPose(t, [[0, { crouch: 8, lean: 0.6, head: -0.2, hR: hnd(9, 3, -6), hL: hnd(8, -3, -6), wy: 0, wp: -1.2, gnd: [[-7, 7], [7, -6]], k: 4 }], [0.5, { crouch: 3, lean: 0.1, head: 0.2, hR: hnd(4, 8, 4), hL: hnd(4, -6, 4), wy: 1.2, wp: 0.3, k: 1.2 }], [0.9, { crouch: 1, lean: 0.12, k: 1 }]]);
    // rolls his neck and settles the pole on his shoulders
    if (st === 'flair') { const w = Math.sin(t * 5); return { crouch: 1 + Math.abs(w), lean: 0.1, head: 0.2, tilt: w * 0.4, turn: w * 0.2, hR: hnd(3, 10, 5 - Math.abs(w)), hL: hnd(3, -8, 6 - Math.abs(w)), wy: 1.57, wp: 0.12, k: 1.2 }; }
    return fe.on
      ? { crouch: 1 + Math.max(0, fe.bob), lean: 0.14, twist: leg * 0.08, side: over * 0.08, hR: hnd(3, 10, 5), hL: hnd(3, -8, 6), wy: 1.57, wp: 0.12, k: 1 }
      : { crouch: 1, lean: 0.12 + br * 0.02, turn: Math.sin(x.now * 0.5) * 0.12, hR: hnd(3, 10, 5 + br * 0.3), hL: hnd(3, -8, 6 + br * 0.3), wy: 1.57, wp: 0.12, k: 0.8 };
  },
  // the seal falls first, then he goes down after it
  deadStep(m, D, was) {
    tmStep(m, D.t - was);
    m.m.lit = D.t > 0.6 ? 0 : 1;
    if (was < 0.5 && D.t >= 0.5) { Sfx.play('tmStamp'); FX.dust(m.x, m.y, 6, null, { speed: 120, size: 7 }); }
    if (D.kind === 'crumple' && was < 1 && D.t >= 1) { Sfx.play('thud', 1.6); FX.dust(m.x, m.y, 8, null, { speed: 140, size: 8 }); }
  },
});

// ---------------------------------------------------------------- their voices

// Made the way the Ronin's ink sounds are (core/sfx-ronin.js): brush, paper and drops, the music's own temple
// bell (rin), wood block (gmwood), drums (taiko, shime) and gong. Never wc3-library.
(() => {
  const K = Sfx.kit, { tone, noise, swish, ring, burst, thump, scrape, vary } = K;
  const R = (a, b) => a + Math.random() * (b - a);
  const smp = (i, o) => { if (K.smp) K.smp(i, o); };
  function air({ t = 0, dur = 0.5, f = 600, f1, q = 0.8, type = 'bandpass', vol = 0.2, env = x => Math.sin(Math.PI * x) } = {}) {
    const ac = K.ctx(); if (!ac) return;
    const T = ac.currentTime + t, s = ac.createBufferSource(); s.buffer = K.noise_(); s.loop = true; s.playbackRate.value = vary(0.1);
    const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (f1) b.frequency.exponentialRampToValueAtTime(f1, T + dur);
    const g = ac.createGain(), c = new Float32Array(48);
    for (let i = 0; i < 48; i++) c[i] = Math.max(0, env(i / 47)) * vol;
    g.gain.setValueCurveAtTime(c, T, dur);
    s.connect(b); b.connect(g); K.send(g); s.start(T, Math.random() * 0.5); s.stop(T + dur + 0.05);
  }
  const brush = (t = 0, dur = 0.3, vol = 0.12) => air({ t, dur, f: R(1500, 2300), f1: R(800, 1300), q: 0.7, vol, env: x => Math.sin(Math.PI * Math.pow(x, 0.7)) * (0.7 + 0.3 * Math.sin(x * 80)) });
  const drop = (t = 0, vol = 0.05) => { const f = R(500, 950); tone(f, f * 1.7, 0.05, 'sine', vol, t); noise(0.04, 380, 240, vol * 0.5, 2, 'lowpass', t); };
  // a masked student's voice: a breath through paper, short and sharp
  const kiai = (f0, f1, dur, vol, t = 0) => { air({ t, dur, f: f0, f1, q: 5, vol, env: x => Math.min(1, x * 8) * Math.pow(1 - x, 1.4) }); air({ t, dur: dur * 0.7, f: f0 * 2.1, f1: f1 * 2.1, q: 7, vol: vol * 0.35, env: x => Math.min(1, x * 8) * Math.pow(1 - x, 1.8) }); };
  // a low monk's voice: a hum with breath on it
  const chant = (f, dur, vol, t = 0) => { tone(f, f * 0.94, dur, 'triangle', vol, t); air({ t, dur, f: f * 3, f1: f * 2.6, q: 4, vol: vol * 0.8 }); };
  const blade = (t = 0, k = 1) => { swish({ t, dur: 0.18 * k, f0: 1000, fp: 3800, f1: 1300, q: 1.8, vol: 0.32, pan: R(-0.4, 0.4), peak: 0.4 }); };

  Sfx.add({
    // the Sword Pupil
    tmPupilTell() { kiai(700, 900, 0.22, 0.1); },
    tmPupilAttack() { kiai(900, 600, 0.2, 0.14); blade(0.02, 1); },
    tmPupilYelp() { kiai(800, 560, 0.18, 0.1); },
    tmPupilDie() { kiai(700, 380, 0.7, 0.1); smp('rin', { t: 0.45, vol: 0.08, st: -7 }); },
    tmPupilCut() { kiai(950, 640, 0.2, 0.15); blade(0.08, 1); },
    tmPupilDraw() { scrape({ dur: 0.1, f0: 3000, f1: 5000, vol: 0.05 }); blade(0.06, 1.6); ring({ t: 0.22, f: R(2600, 3100), dur: 0.5, vol: 0.02, parts: [1, 2.7, 5.1] }); },
    tmPupilFlick() { blade(0, 0.7); for (let i = 0; i < 3; i++) drop(0.12 + i * 0.07 * vary(0.3), 0.045); },
    tmBladeDown() { burst({ dur: 0.02, f: 2400, q: 2, vol: 0.18 }); ring({ t: 0.01, f: 2200, dur: 0.6, vol: 0.03, parts: [1, 2.76] }); thump({ t: 0.25, f0: 120, f1: 50, dur: 0.2, vol: 0.3 }); },
    // the Brush Monk
    tmMonkTell() { chant(110, 0.5, 0.05); },
    tmMonkAttack() { chant(98, 0.3, 0.06); },
    tmMonkYelp() { chant(140, 0.22, 0.05); },
    tmMonkDie() { chant(92, 1.1, 0.06); smp('gmwood', { t: 0.6, vol: 0.2, st: -5 }); },
    tmMonkStroke() { brush(0, 0.5, 0.16); for (let i = 0; i < 4; i++) drop(0.1 + i * 0.09, 0.04); },
    tmMonkSweep() { swish({ dur: 0.28, f0: 300, fp: 1400, f1: 400, q: 0.9, vol: 0.35 }); brush(0.05, 0.2, 0.06); },
    tmMonkJab() { swish({ dur: 0.14, f0: 500, fp: 2000, f1: 600, q: 1.2, vol: 0.25 }); },
    tmKnock() { smp('gmwood', { vol: 0.35 }); thump({ f0: 220, f1: 110, dur: 0.08, vol: 0.25 }); },
    tmMonkDrop() { smp('gmwood', { vol: 0.25, st: -3 }); thump({ t: 0.05, f0: 120, f1: 50, dur: 0.3, vol: 0.35 }); for (let i = 0; i < 4; i++) drop(0.1 + i * 0.08, 0.04); },
    // the Ink Spirit
    tmSpiritTell() { air({ dur: 0.6, f: 260, f1: 420, q: 3, vol: 0.12 }); smp('rin', { vol: 0.06, st: -12 }); },
    tmSpiritAttack() { air({ dur: 0.3, f: 500, f1: 180, q: 2, vol: 0.16 }); },
    tmSpiritYelp() { air({ dur: 0.25, f: 420, f1: 300, q: 4, vol: 0.1 }); drop(0.05, 0.05); },
    tmSpiritDie() { air({ dur: 1.2, f: 380, f1: 90, q: 2, vol: 0.14 }); smp('rin', { t: 0.3, vol: 0.08, st: -14 }); },
    tmSink() { air({ dur: 0.6, f: 600, f1: 110, type: 'lowpass', vol: 0.26 }); for (let i = 0; i < 3; i++) drop(0.1 + i * 0.1, 0.04); },
    tmRise() { air({ dur: 0.5, f: 140, f1: 650, type: 'lowpass', vol: 0.26 }); for (let i = 0; i < 4; i++) drop(0.15 + Math.random() * 0.3, 0.04); },
    tmBurst() { air({ dur: 0.9, f: 200, f1: 900, q: 1, vol: 0.14, env: x => Math.pow(x, 2) }); smp('shime', { t: 0.85, vol: 0.2 }); },
    tmDry() { for (let i = 0; i < 16; i++) burst({ t: Math.random() * 1.6, dur: 0.008, f: R(3000, 7000), q: 4, vol: R(0.015, 0.04) }); },
    // the Seal Bearer
    tmSealTell() { chant(72, 0.6, 0.07); },
    tmSealAttack() { chant(66, 0.35, 0.08); },
    tmSealYelp() { chant(88, 0.25, 0.07); },
    tmSealDie() { chant(60, 1.4, 0.08); smp('gong', { t: 0.9, vol: 0.18, lp: 1200 }); },
    tmSealLift() { chant(70, 0.7, 0.07); scrape({ t: 0.1, dur: 0.4, f0: 300, f1: 200, vol: 0.06 }); },
    tmStamp() { thump({ f0: 160, f1: 55, dur: 0.3, vol: 0.55 }); burst({ dur: 0.03, f: 1300, q: 2, vol: 0.25 }); smp('taiko', { vol: 0.45, lp: 2200 }); },
    tmSealSwing() { swish({ dur: 0.4, f0: 180, fp: 900, f1: 260, q: 0.8, vol: 0.4 }); },
    tmSealRam() { chant(64, 0.45, 0.08); smp('shime', { t: 0.05, vol: 0.2 }); },
    tmSealStop() { thump({ f0: 120, f1: 50, dur: 0.25, vol: 0.35 }); noise(0.18, 600, 300, 0.05, 1, 'lowpass'); },
    // the floor's ink (temple-floors.js)
    tmDrop() { drop(0, 0.07); drop(0.04, 0.04); },
    tmSplash() { air({ dur: 0.28, f: 900, f1: 300, q: 0.8, vol: 0.16, env: x => x < 0.08 ? x / 0.08 : Math.pow(1 - x, 2) }); for (let i = 0; i < 5; i++) drop(Math.random() * 0.35, 0.035); },
  });
})();

// ---------------------------------------------------------------- where they appear

window.addEventListener('load', () => {
  if (typeof SHADOW_DEFS !== 'undefined') Object.assign(SHADOW_DEFS, {
    pupil: { name: 'Sword Pupil', cost: 2, field: 2 },
    brushmonk: { name: 'Brush Monk', cost: 2, field: 2 },
    inkspirit: { name: 'Ink Spirit', cost: 3, field: 1, big: true },
    sealbearer: { name: 'Seal Bearer', cost: 3, field: 1, big: true },
  });
  if (typeof SIGS !== 'undefined') Object.assign(SIGS, {
    pupil: { name: 'Clean Through', move: 'pass' },
    brushmonk: { name: 'Long Stroke', move: 'stroke' },
    inkspirit: { name: 'Undertow', move: 'flow' },
    sealbearer: { name: 'Sealed', move: 'stamp' },
  });
  if (typeof ASPECTS !== 'undefined') Object.assign(ASPECTS, {
    pupil: { k: 'agi', v: 1 }, brushmonk: { k: 'int', v: 1 }, inkspirit: { k: 'mana', v: 10 }, sealbearer: { k: 'stagger', v: 0.03 },
  });
  if (typeof PORTRAIT_AT !== 'undefined') Object.assign(PORTRAIT_AT, { pupil: [0.5, 0.28], brushmonk: [0.5, 0.26], inkspirit: [0.5, 0.3], sealbearer: [0.5, 0.3] });
  if (typeof BEASTS !== 'undefined' && !BEASTS.some(q => q.id === 'pupil')) BEASTS.push(
    { id: 'pupil', line: 'A student of the Ink Temple. His draw runs straight through you and out the far side; side-step the lane.', waves: [[['pupil', 1]], [['pupil', 2]], [['pupil', 2], ['brushmonk', 1]]] },
    { id: 'brushmonk', line: 'A monk of the Ink Temple with a brush as long as he is. His long stroke leaves wet ink on the floor for 2 seconds: it slows you by 40%.', waves: [[['brushmonk', 1]], [['brushmonk', 1], ['pupil', 1]], [['brushmonk', 2], ['pupil', 1]]] },
    { id: 'inkspirit', line: 'Ink that stands up out of its own pool. It sinks and comes up under you: move off the red circle.', waves: [[['inkspirit', 1]], [['inkspirit', 1], ['pupil', 1]], [['inkspirit', 2], ['brushmonk', 1]]] },
    { id: 'sealbearer', line: 'A heavy monk carrying the temple seal. He cannot be shoved, and his stamp hits for 1.5 times his damage.', waves: [[['sealbearer', 1]], [['sealbearer', 1], ['pupil', 1]], [['sealbearer', 1], ['inkspirit', 1], ['pupil', 1]]] },
  );
});
