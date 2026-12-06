'use strict';
// Gallows Yard: the Warden.

// m.strike, but the hunter is thrown this far (Wolf.strike passes no shove): 420 and up makes him reel back
function wardenStrike(m, shape, mult, o, shove) {
  const P = G.player;
  if (m.team !== 'foe' || P.dead || m.hits.has(P) || !Shape.hits(shape, P)) return m.strike(shape, mult, o);
  m.hits.add(P);
  const n = m.strike(shape, mult, o);
  m.hits.delete(P);
  const r = landBlow(false, P, m.dmg * mult * m.boost * (m.buffed ? 1.3 : 1) * m.traitK(P), m, { ang: o.ang === undefined ? angTo(m, P) : o.ang, kb: o.kb || 160, stagger: 0, tier: 1, shove });
  if (!r) return n;
  m.hits.add(P);
  if (r === 'hit' && o.on) o.on(P);
  return n + 1;
}

// A jailer grown into his armour: a barred cage of a helm with a fire burning in it, a coffin-shaped
// shield with a barred window, a flanged mace, and the keys to every cell on his belt.
KITS.warden = {
  name: 'Warden', gate: 'Gallows Yard',
  box: [66, 84, 34], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.warden.spec, x, y, a),
  spec: {
    hip: 19, spine: 17, neckF: 1.5, neckU: 2.4, headF: 1, headU: 3.8, shW: 9.6, shU: 0.6, hipW: 4, stance: 5.6,
    thigh: 10.4, shin: 10.4, upper: 10, fore: 10, lieH: 8, bob: 0.9, sway: 0.1, rate: 14, level: 0.8,
    gait: { stride: 20, ext: 0.08, duty: 0.64, lift: 3.4 },
    pose: { ...BRUTE_POSE, crouch: 2, lean: 0.24, hR: { f: 4, s: 11, u: -12 }, hL: { f: 11, s: -5, u: -8 }, wy: 0.5, wp: 0.5 },
  },
  pal: {
    plate: [['#07090e', '#171e2a', '#2c3846', '#4a5c68', '#768c92', '#b0c2bc', '#f6fbea'], 'iron', 6],
    brass: [['#1e0e0a', '#4a2614', '#804c20', '#b88238', '#e8c068', '#fff0b0'], 'bone', 2],
    mail: [['#06070b', '#12151c', '#22272f', '#3c434a', '#646c6c'], 'body', 3],
    cloth: [['#14050a', '#300a12', '#58121c', '#8c262a', '#c04a3c', '#e88a60'], 'veil', 4],
    wood: [['#120a0a', '#2a1814', '#48291c', '#6c4228', '#966438', '#c4945a'], 'body', 2],
    fire: [['#b02808', '#ff6418', '#ffc04a', '#fff8c8'], 'fire', 9],
    void: [['#040305', '#0a0608', '#140a0a'], 'body', 9],
  },
  light: { eye: '#fff0a0', glow: '#ff8a2a', hot: '#ffb04a' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.8, 1.7), sd = i ? -1 : 1;
      M.mass(hp, kn, 4.3, 3.4, 'mail', 0.5); M.mass(M.add(hp, b.F, 1), M.mix(hp, kn, 0.8), 4, 3.4, 'plate');
      M.mass(kn, an, 3.1, 2.9, 'plate'); M.mass(M.mix(kn, an, 0.55), an, 2.8, 3.2, 'plate');
      M.mass(M.add(kn, b.F, 1.6), M.add(M.add(kn, b.F, 2.2), b.U, 0.6), 2.5, 1.5, 'brass');
      M.horn(M.add(kn, b.F, 2.6), M.norm(M.add(b.F, b.U, 0.5)), b.U, 3.6, 1.1, 'brass', 2);
      M.mass(an, toe, 2.7, 2, 'plate'); M.ball(M.add(toe, b.F, 0.6), 1.2, 'plate');
    }
    // a long torn tabard, front and back, and a skirt of plates
    for (const fw of [1, -1]) {
      const rows = 4, w = 3.6;
      let last = null;
      for (let q = 0; q < rows; q++) {
        const t = q / (rows - 1), p = m.at(O, fw * (5.4 + t * 1.6), 0, 2 - t * 2), z = M.add(p, { x: drag.x * 6 * t * t + M.wave(q, 0.3) * t * 0.6, y: drag.y * 6 * t * t, u: -14 * t });
        z.u = Math.max(MO.floor + 1, z.u);
        const r = [M.add(z, b.S, -w - t), z, M.add(z, b.S, w + t)];
        if (last) for (let s = 0; s < 2; s++) {
          const tear = q === rows - 1 ? (s ? -2.4 : 1.4) : 0;
          M.poly([last[s], last[s + 1], M.add(r[s + 1], { x: 0, y: 0, u: 1 }, tear), M.add(r[s], { x: 0, y: 0, u: 1 }, -tear)], 'cloth', { b: s ? [0.12, -0.06, -0.1, 0.05] : [-0.04, 0.12, 0.05, -0.14] });
        }
        last = r;
      }
    }
    for (const sd of [-1, 1]) for (let q = 0; q < 2; q++) {
      const p = m.at(O, 1 - q * 4, sd * 4.6, 2.6);
      M.poly([M.add(p, b.F, -2.4), M.add(p, b.F, 2.4), M.add(M.add(p, b.F, 2), M.add(b.U, b.S, sd * -0.35), -7.5), M.add(M.add(p, b.F, -2), M.add(b.U, b.S, sd * -0.35), -7.5)], 'plate', { b: 0.08 });
      M.rod(M.add(M.add(p, b.F, 2), M.add(b.U, b.S, sd * -0.35), -7.5), M.add(M.add(p, b.F, -2), M.add(b.U, b.S, sd * -0.35), -7.5), 'brass', 0.7);
    }
    M.mass(m.at(O, 0, -1.5, 1), m.at(O, 0, 1.5, 1), 5.4, 5.4, 'mail', 0.5);
    M.mass(m.at(O, 0, 0, 4), m.at(belly, 0, 0, 0), 5.2, 6, 'mail', 0.5);
    for (let q = 0; q < 3; q++) M.mass(m.at(O, 1.6, -2, 4 + q * 2.4), m.at(O, 1.6, 2, 4 + q * 2.4), 4.4 + q * 0.3, 4.4 + q * 0.3, 'plate');
    // breastplate with a hard keel, and a high gorget
    M.mass(c.at(belly, 0.6, -2.4, 2), c.at(chest, 0.6, -3.4, -0.6), 5.6, 6.6, 'plate'); M.mass(c.at(belly, 0.6, 2.4, 2), c.at(chest, 0.6, 3.4, -0.6), 5.6, 6.6, 'plate');
    M.mass(c.at(belly, 5.6, 0, 1), c.at(chest, 6.2, 0, -1), 1.4, 2.2, 'plate', 1.5);
    M.mass(c.at(chest, -0.6, -2.6, 3.2), c.at(chest, -0.6, 2.6, 3.2), 4.6, 4.6, 'plate');
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 4.6 + Math.PI, p = c.at(chest, Math.cos(a) * 5 + 0.4, Math.sin(a) * 6, 5); M.mass(p, M.add(p, c.U, 3.2), 1.3, 1, 'plate'); }
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), out = M.norm(M.add(c.S, c.U, 0)), o = { x: out.x * sd, y: out.y * sd, u: out.u * sd };
      M.mass(sh, el, 3.4, 3, 'mail', 0.5); M.mass(M.mix(sh, el, 0.35), el, 3.5, 3.1, 'plate');
      M.ball(el, 3.2, 'plate'); M.horn(M.add(el, b.F, -2), M.norm(M.add(o, b.F, -1)), b.U, 3, 1.1, 'plate', 2);
      M.mass(el, ha, 2.9, 2.8, 'plate'); M.mass(M.mix(el, ha, 0.55), M.mix(el, ha, 0.85), 3, 3.6, 'plate'); M.ball(ha, 2.5, 'mail');
      // stacked pauldrons, rimmed in brass, with spikes
      for (let q = 2; q >= 0; q--) {
        const p = M.add(M.add(sh, o, 1 + q * 1.4), c.U, 2.2 - q * 2.1), r = 4.9 - q * 0.5;
        M.mass(M.add(p, c.F, -1.6), M.add(p, c.F, 1.6), r, r, 'plate');
      }
      for (let q = -1; q <= 1; q++) M.horn(M.add(M.add(M.add(sh, o, 2), c.U, 5.4), c.F, q * 2.8), M.norm(M.add(c.U, o, 0.7)), c.U, q ? 4 : 6.5, 1.3, 'brass', 3);
    }
    // the helm: a bucket of bars round a fire
    if (f.m.lit !== 0) M.ball(h.at(head, 0.4, 0, -0.4 + M.wave(1, 0.9) * 0.3), 3.6, 'fire', 0); else M.ball(h.at(head, 0.4, 0, -0.4), 3.6, 'void', 0);
    M.mass(h.at(head, 0, 0, 5), h.at(head, -0.3, 0, 6), 4.7, 3.4, 'plate'); M.mass(h.at(head, -2.4, 0, -2), h.at(head, -2.4, 0, 4), 3.7, 3.8, 'plate');
    M.mass(h.at(head, 0.4, -2, -4), h.at(head, 0.4, 2, -4), 3.4, 3.4, 'plate');
    for (let i = -1; i <= 1; i++) { const a = i * 0.62, p = u => h.at(head, Math.cos(a) * 4.9, Math.sin(a) * 5, u); M.mass(p(-3.4), p(4.4), 0.7, 0.7, 'plate', 1.3); }
    M.mass(h.at(head, 3.8, -3, 3.6), h.at(head, 3.8, 3, 3.6), 1.1, 1.1, 'brass', 1.4);
    // a crest of three iron spikes
    for (const sd of [-1, 0, 1]) M.horn(h.at(head, -0.6, sd * 3, sd ? 6.4 : 8), M.norm(M.add(M.add(h.U, h.S, sd * 0.7), h.F, -0.1)), h.U, sd ? 5 : 8, 1.5, sd ? 'plate' : 'brass', 3);

    // keys
    const ring = m.at(O, 2, 6.6, 1);
    if (J.lie < 0.3) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.5 + M.wave(i, 0.4) * 0.08, e = M.add(ring, M.add({ x: 0, y: 0, u: -1 }, b.F, a), 6); M.rod(ring, e, 'brass', 0.6 + i * 0.1, 2); M.rod(e, M.add(e, b.F, 1.5), 'brass', 0.8, 2); }

    const flat = f.m;
    // once he is dead they lie wherever they fell, face up
    const lay = (a, z, q) => M.norm(M.add(M.add({ x: 0, y: 0, u: 0 }, a, 1 - q), z, q * 1.4 + 0.001)), up = { x: 0, y: 0, u: 1 };
    if (flat.mace) KITS.warden.mace(M, { aR: [0, 0, flat.mace], w: vdir([J.w, 1 - flat.mace.q], [{ x: Math.cos(flat.mace.a), y: Math.sin(flat.mace.a), u: 0.02 }, flat.mace.q + 0.01]) }, b); else KITS.warden.mace(M, J, b);
    if (flat.shield) KITS.warden.shield(M, M.L(flat.shield), { F: lay(c.F, up, flat.shield.q) }, lay(M.norm(M.D(J.v)), M.add({ x: 0, y: 0, u: 0 }, flatDir(b.F), -1), flat.shield.q)); else KITS.warden.shield(M, M.L(J.aL[2]), c, M.norm(M.D(J.v)));
    M.flush();

    // rivets, seams, a glow on the bars
    for (let i = 0; i < 5; i++) { M.dot(c.at(chest, 7.2, -5 + i * 2.5, 1.4), R.plate[i % 2 ? 6 : 5], 3); }
    M.line(c.at(chest, 8.2, 0, 1), c.at(belly, 7.2, 0, 1), R.plate[6], 2.4, true);
    if (f.m.lit !== 0 && M.face(h.F) > -0.2) {
      M.glow(h.at(head, 3, 0, 0), 6, 0.4 + M.wave(2, 0.9) * 0.08, K.C.glow);
      for (const sd of [-1, 1]) M.eye(h.at(head, 3, sd * 1.5, 0.6), h.F, 1, 2, 0.5);
    }
    if (f.m.lit !== 0) for (let k = 0; k < 4; k++) { const t = (f.tick * 0.11 + k * 0.25) % 1; M.ember(h.at(head, -1 + M.rnd(k, 0.12) * 3, (M.rnd(k + 9, 0.12) - 0.5) * 5, 4 + t * 10), t < 0.4 ? K.C.eye : K.C.hot, 0.9 * (1 - t)); }
    if (f.m.blockT > 0) for (let i = 0; i < 6; i++) M.ember(M.add(M.L(J.aL[2]), c.F, 4 + i), K.C.eye, 0.9);
  },

  mace(M, J, b) {
    const ha = M.L(J.aR[2]), d = M.norm(M.D(J.w)), s = M.norm(M.cross(d, Math.abs(d.u) > 0.9 ? b.F : { x: 0, y: 0, u: 1 })), n = M.norm(M.cross(d, s));
    const at = x => M.add(ha, d, x);
    M.mass(at(-5), at(15), 1.1, 1.1, 'wood'); M.ball(at(-5.6), 1.6, 'brass'); M.mass(at(1.8), at(2.6), 1.6, 1.6, 'brass');
    M.mass(at(14), at(21), 2.4, 2.8, 'plate');
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU, o = M.add(M.add({ x: 0, y: 0, u: 0 }, s, Math.cos(a)), n, Math.sin(a));
      M.mass(M.add(at(15), o, 2.6), M.add(at(18.6), o, 4.6), 1, 1.5, 'plate', 1.4); M.mass(M.add(at(18.6), o, 4.6), M.add(at(21), o, 2.4), 1.5, 0.8, 'plate', 1.4);
    }
    M.horn(at(22), d, d, 5, 1.6, 'plate', 2);
  },

  // a coffin lid of oak and iron. p: the hand behind it; up: the way its top points
  shield(M, p, c, up) {
    const fw = c.F, U = M.norm(M.add(up, fw, -(up.x * fw.x + up.y * fw.y + up.u * fw.u))), S = M.norm(M.cross(U, fw));
    const at = (s, u, f0 = 0) => M.add(M.add(M.add(p, S, s), U, u), fw, 3 + f0 - Math.abs(s) * 0.22);
    const out = [[-4.5, 14], [4.5, 14], [8.5, 7], [5.5, -15], [-5.5, -15], [-8.5, 7]];
    for (const [a, q] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]) M.poly([at(0, -1, 1.2), at(...out[a]), at(...out[q])], 'wood', { b: -0.02 });
    for (let i = 0; i < 6; i++) { const A = at(...out[i]), B = at(...out[(i + 1) % 6]); M.mass(A, B, 1.15, 1.15, 'plate', 1.4); }
    M.mass(at(-7.4, 3.6, 0.6), at(7.4, 3.6, 0.6), 1, 1, 'plate'); M.mass(at(-6.2, -7, 0.6), at(6.2, -7, 0.6), 1, 1, 'plate');
    // the barred window, dark behind
    M.poly([at(-3, 11.5, 1.4), at(3, 11.5, 1.4), at(3, 5.6, 1.4), at(-3, 5.6, 1.4)], 'void', { self: true, b: 0.2 });
    for (let i = -1; i <= 1; i++) M.mass(at(i * 2, 12, 1.8), at(i * 2, 5, 1.8), 0.6, 0.6, 'plate', 1.4);
    M.mass(at(0, -1.6, 1.6), at(0, -1.6, 3), 2.8, 1.4, 'brass', 1.5);
    for (const s of [-1, 1]) for (const u of [3.6, -7]) M.ball(at(s * 5, u, 1.5), 1, 'brass');
    M.horn(at(0, -15, 0.5), M.add({ x: 0, y: 0, u: 0 }, U, -1), M.add({ x: 0, y: 0, u: 0 }, U, -1), 4, 1.6, 'plate', 2);
  },
};

// ---------------------------------------------------------------- how he moves and fights

// He turns slowly and nothing gets through the front of that shield. Get behind him, wait until he
// swings, or hit hard enough to knock it aside.
Object.assign(KITS.warden, {
  body: 'brute',
  def: { hp: 420, r: 27, s: 1.75, speed: 112, dmg: 17, xp: 60, soul: 1, armor: true },
  roam: { near: 84, far: 140, circle: 0.4, back: 0.35, face: true }, turn: 2.5, turnAim: 5, spawnT: 0.9, fallT: 1.15, flairT: 1.5,
  gore: ['#fff0b8', '#ff9a3a', '#3c4656'],
  voice: { tell: 'grind', attack: 'growl', yelp: 'clang', die: 'grind' },
  step(m, ft) { Sfx.play('armour', 1); if (Math.random() < 0.4) FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 6, life: 0.35 }); },

  // shield up: most of the blow stops there. A heavy one, or four in a row, knocks it aside.
  guard(m, dmg, src, opts) {
    if (m.state !== 'chase' || m.m.open > 0 || !src) return null;
    const a = opts.ang === undefined ? angTo(src, m) : opts.ang;
    if (Math.cos(angDiff(m.ang, a + Math.PI)) < 0.35) return null;
    if ((opts.tier || 1) >= 3 || ++m.m.blocks >= 4) {
      m.m.blocks = 0; m.m.open = 1.6;
      Sfx.play('clang', 0.7); FX.ring(m.x, m.y, 20, 110, '#ffd27a', 0.35, 6);
      m.takeHit(dmg * 0.5, src, { ...opts, tier: 3, launch: false, kb: 260 });
      if (!m.dead) { m.state = 'stumble'; m.t = 0; m.react = 1.15; m.broken = true; }
      return 'hit';
    }
    m.hp = Math.max(1, m.hp - dmg * 0.15);
    m.m.blockT = 0.22; m.kx = Math.cos(a) * 110; m.ky = Math.sin(a) * 110; m.rig.flinch(a, 50);
    const p = m.rig.J.aL[2];
    Sfx.play('clang', 1.3); FX.star(p.x + Math.cos(m.ang) * 14, p.y + Math.sin(m.ang) * 14, p.u, 0.8, a);
    FX.bitBurst(p.x + Math.cos(m.ang) * 12, p.y + Math.sin(m.ang) * 12, p.u, 9, { ang: a + Math.PI, spread: 1.2, speed: 280, up: 200, cols: ['#ffffff', '#ffe08a', '#e07a20'] });
    return 'block';
  },
  init(m) { Object.assign(m.m, { blocks: 0, blockT: 0, open: 0, behind: 0, backCd: 0, held: m.ang }); },
  tick(m, dt, tg) {
    m.m.blockT -= dt; m.m.open -= dt; m.m.backCd -= dt;
    if (m.state !== 'stumble') m.broken = false;
    // someone has got round behind him and stayed there
    const round = m.state === 'chase' && tg && dist(m, tg) - tg.r < 125 && Math.abs(angDiff(m.ang, angTo(m, tg))) > 2;
    m.m.behind = round ? m.m.behind + dt : 0;
    if (m.m.behind > 0.22 && m.m.backCd <= 0 && (m.team === 'ally' || mayAttack(m))) m.begin('rebuke', tg);
    if (m.state === 'chase' && m.flairT > 0) { const t = m.flairDur - m.flairT; for (const b of [0.36, 0.76]) if (t - dt < b && t >= b) { Sfx.play('clang', 1.1); const p = m.rig.J.aL[2]; FX.bitBurst(p.x, p.y, p.u, 6, { speed: 200, up: 160, cols: ['#ffffff', '#ffe08a', '#e07a20'] }); } }
  },

  moves: {
    // the whole of him, behind the shield
    bash: {
      range: [0, 165], wind: 0.6, lock: 0.64, dur: 0.34, rec: 0.6, weight: 3,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 175, 84),
      run(m, k, dt) {
        m.go(640 * (1 - k), dt);
        wardenStrike(m, Shape.lane(m.sx, m.sy, m.lungeAng, 175 * Math.min(1, 0.4 + k * 0.9), 84), 0.8, { kb: 460, stagger: 2.5, on: () => { Sfx.play('clang', 0.8); Cam.shake(4, 0.15); } }, 500);
        if (Math.random() < dt * 60) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 150, size: 7 });
      },
    },
    // over the top, and into the floor
    mace: {
      range: [0, 135], wind: 0.98, lock: 0.72, dur: 0.26, rec: 1.05, weight: 3,
      shape: m => { const p = m.ahead(88); return Shape.circle(p.x, p.y, 72); },
      run(m, k) {
        if (k < 0.42 || m.did) return;
        m.did = true;
        const p = m.ahead(88);
        wardenStrike(m, Shape.circle(p.x, p.y, 72), 1.4, { kb: 300, stagger: 3 }, 500);
        Sfx.play('thud', 1.9); Sfx.play('clang', 0.6); FX.crack(p.x, p.y, 70); Cam.shake(9, 0.25);
        FX.ring(p.x, p.y, 10, 86, m.team === 'ally' ? '#8a6cff' : '#ffb060', 0.3, 6); FX.dust(p.x, p.y, 10, null, { speed: 220, size: 8 });
        FX.bitBurst(p.x, p.y, 4, 16, { speed: 280, up: 300, life: 0.6, cols: ['#d8c8b0', '#8a7a6c', '#4a4048'] });
      },
    },
    // The mace all the way across; he lets it wind him round the other way, steps in, and it comes
    // back, further. He can turn a little between the two.
    rounds: {
      range: [0, 150], wind: 0.7, lock: 0.62, dur: 1.3, rec: 0.95, weight: 3, cry: 'reap', hits: [0.1, 0.62], far: [142, 166],
      swing(m, n) { return Shape.cone(m.x, m.y, m.lungeAng, 2.2, this.far[n]); },
      shape(m) { return this.swing(m, 0); },
      mark(m, k) { const [a, b] = this.hits; return k < a ? [this.swing(m, 0), 1] : k > 0.2 && k < b ? [this.swing(m, 1), (k - 0.2) / (b - 0.2)] : null; },
      go(m) { m.n = 0; },
      run(m, k, dt, tg) {
        if (k > 0.16 && k < 0.36) { if (tg) m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 3.2 * dt); m.go(150, dt); }
        if (m.n >= 2 || k < this.hits[m.n]) return;
        const way = m.n ? -1 : 1, s = this.swing(m, m.n), al = m.team === 'ally';
        m.hits.clear();
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 34, r: s.r - 18, a0: way * 1.2, a1: -way * 1.2, tilt: way * 0.14, w: 17 + m.n * 4, sweep: 0.08, life: 0.16, cols: edgeCols(m, ['#1c0c0a', '#7a4620', '#e0a04a', '#fff0c0']) });
        if (m.n) Sfx.play('reap', 1.4);
        wardenStrike(m, s, 0.8 + m.n * 0.2, { kb: 280 + m.n * 120, stagger: 2, ang: m.lungeAng - way * 0.9, on: () => Sfx.play('clang', 0.9) }, m.n ? 500 : undefined);   // (the second swing throws him back)
        for (const q of [-0.8, 0, 0.8]) FX.dust(m.x + Math.cos(m.lungeAng + q) * 100, m.y + Math.sin(m.lungeAng + q) * 100, 1, m.lungeAng + q - way * Math.PI / 2, { speed: 180, size: 7, ...(al ? { color: 'rgba(90,70,170,0.45)' } : {}) });
        m.n++;
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 64) * 0.015 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 4, lean: 0.35, twist: 0.4, head: 0, turn: -0.2, hR: hnd(4, 15, -6), wy: 1, wp: 0.2, hL: hnd(11, 0, -5), k: 1 }],
          [0.35, { crouch: 6, fwd: -3, lean: 0.3, twist: 1.05 + sh, side: 0.14, head: 0.05, turn: -0.6, hR: hnd(0, 17, -1), wy: 1.5, wp: 0.15, hL: hnd(13, 2, -2), gnd: [[-8, 7], [8, -5]], k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 5, fwd: 2, lean: 0.45, twist: 0.1, head: 0, hR: hnd(16, 8, -3), wy: 0.4, wp: 0, hL: hnd(6, -9, -5), gnd: [[-8, 7], [8, -5]], k: 4 }],
          [0.06, { crouch: 5, fwd: 4, lean: 0.5, twist: -0.75, side: -0.12, head: 0, turn: 0.35, hR: hnd(13, -5, -3), wy: -0.9, wp: 0, hL: hnd(-1, -13, -5), gnd: [[-8, 7], [8, -5]], k: 4 }],
          // wound up the other way: the mace is over his left shoulder, the shield out behind
          [0.24, { crouch: 6, fwd: -1, lean: 0.2, twist: -1.05, side: -0.16, head: 0.1, turn: 0.6, hR: hnd(8, -7, 6), wy: -2.2, wp: 0.35, hL: hnd(-5, -13, -4), gnd: [[8, 6], [-8, -6]], k: 1.5 }],
          [0.54, { crouch: 5, fwd: 4, lean: 0.5, twist: -0.1, head: 0, hR: hnd(16, 4, 0), wy: -0.2, wp: 0.05, hL: hnd(2, -13, -5), gnd: [[9, 6], [-9, -6]], k: 4 }],
          [0.6, { crouch: 7, fwd: 6, lean: 0.55, twist: 0.8, side: 0.16, head: 0, turn: -0.3, hR: hnd(8, 16, -3), wy: 1.2, wp: -0.05, hL: hnd(6, -12, -5), gnd: [[9, 6], [-9, -6]], k: 4 }]]);
        return keyPose(t / m.move.rec, [
          [0, { crouch: 7, fwd: 5, lean: 0.6, twist: 0.75, side: 0.16, head: -0.1, turn: -0.2, hR: hnd(6, 16, -6), wy: 1.2, wp: -0.3, hL: hnd(6, -11, -7), gnd: [[9, 6], [-9, -6]], k: 1.2 }],
          [0.5, { crouch: 4, fwd: 1, lean: 0.45, twist: 0.2, head: -0.15, hR: hnd(5, 12, -12), wy: 0.7, wp: -0.2, k: 0.8 }]]);
      },
    },
    // He can't turn fast, so he doesn't: a look back over his shoulder, and the mace goes round behind
    // him. He only does this when something is standing there (see tick).
    rebuke: {
      range: [0, -1], wind: 0.55, lock: 0.05, dur: 0.3, rec: 0.8, weight: 0, cry: 'reap', free: true,
      start(m) { m.m.held = m.lungeAng = m.ang; m.m.backCd = 3.4; m.m.behind = 0; },
      aim(m) { m.lungeAng = m.m.held; },
      shape: m => Shape.cone(m.x, m.y, m.m.held + Math.PI, 2, 146),
      mark(m, k) { return k < 0.3 ? [this.shape(m), 1] : null; },
      run(m, k) {
        if (k < 0.3 || m.did) return;
        m.did = true;
        const s = this.shape(m), p = m.ahead(104, s.ang);
        FX.slash({ x: m.x, y: m.y, ang: s.ang, z: 10, r: s.r - 16, a0: -0.95, a1: 0.8, tilt: -0.1, w: 18, sweep: 0.06, life: 0.16, cols: edgeCols(m, ['#1c0c0a', '#7a4620', '#e0a04a', '#fff0c0']) });
        FX.dust(p.x, p.y, 6, s.ang + Math.PI / 2, { speed: 220, size: 8 });
        m.strike(s, 1, { kb: 420, stagger: 2.5, ang: s.ang, on: () => Sfx.play('clang', 0.8) });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 3, fwd: 2, lean: 0.3, twist: -0.3, head: 0.05, turn: 0.9, hR: hnd(10, -2, -2), wy: -0.8, wp: 0.6, hL: hnd(10, -9, -8), k: 1.4 }],
          [0.4, { crouch: 7, fwd: 5, lean: 0.55, twist: -0.75, side: 0.12, head: 0.1, turn: 1.25, hR: hnd(8, -9, 3), wy: -1.5, wp: 0.7, hL: hnd(8, -12, -8), gnd: [[-4, 7], [6, -6]], k: 1.3 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 5, fwd: 2, lean: 0.25, twist: 0.5, side: 0.1, head: 0, turn: 0.9, hR: hnd(8, 16, -1), wy: 0.8, wp: 0.1, hL: hnd(12, -4, -6), gnd: [[-4, 7], [6, -6]], k: 4 }],
          [0.26, { crouch: 6, fwd: -2, lean: 0.1, twist: 1.15, side: 0.2, head: 0, turn: 0.7, hR: hnd(-5, 15, -2), wy: 2.1, wp: -0.1, hL: hnd(13, 2, -5), gnd: [[-6, 8], [7, -6]], k: 4.2 }]]);
        return keyPose(t / m.move.rec, [
          [0, { crouch: 6, fwd: -2, lean: 0.15, twist: 1.1, side: 0.2, head: -0.05, turn: 0.5, hR: hnd(-5, 14, -6), wy: 2.1, wp: -0.4, hL: hnd(12, 2, -7), gnd: [[-6, 8], [7, -6]], k: 1.2 }],
          [0.5, { crouch: 4, lean: 0.3, twist: 0.4, hR: hnd(2, 13, -11), wy: 1, wp: 0, k: 0.8 }]]);
      },
    },
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.8), sh = x.lock ? Math.sin(x.now * 64) * 0.015 : 0;
    const rest = { hR: hnd(4, 11.5, -12), wy: 0.5, wp: 0.5 }, own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') return keyPose(t, [   // on one knee behind the shield, then up
      [0, { crouch: 11, lean: 0.5, head: -0.5, hR: hnd(8, 10, -8), wy: 0.2, wp: -1.2, hL: hnd(13, -2, -8), gnd: [[-7, 6], [6, -5]], k: 5 }],
      [0.4, { crouch: 4, lean: 0.35, head: 0, hR: hnd(8, 11, -11), wy: 0.2, wp: -0.6, hL: hnd(12, -4, -8), gnd: [[-4, 6], [5, -5]], k: 0.9 }],
      [0.66, { crouch: 0, lean: 0.08, head: 0.15, ...rest, k: 1 }]]);
    if (st === 'windup') return m.mv === 'bash'
      ? keyPose(x.k, [
        [0, { crouch: 5, fwd: -3, lean: 0.2, twist: -0.4, head: 0, turn: 0.25, hL: hnd(5, -9, -5), hR: hnd(2, 13, -9), wy: 0.9, wp: -0.2, gnd: [[8, 6], [-7, -6]], k: 1 }],
        [0.5, { crouch: 7, fwd: -5, lean: 0.36 + sh, twist: -0.62 + sh, head: 0.05, turn: 0.4, hL: hnd(4, -8, -3), hR: hnd(0, 14, -8), wy: 1.2, wp: -0.3, gnd: [[8, 6], [-8, -6]], k: 1 }]])
      : keyPose(x.k, [
        [0, { crouch: 4, lean: 0.4, twist: 0.5, head: 0, turn: -0.2, hR: hnd(0, 14, -10), wy: 1.4, wp: -0.5, hL: hnd(10, -6, -6), k: 1 }],
        [0.3, { crouch: 1, fwd: -2, lean: -0.1 + sh, twist: 0.6, head: 0.15, turn: -0.35, hR: hnd(-1, 10, 13), wy: 0.3, wp: 1.9, hL: hnd(11, -5, -2), gnd: [[-7, 6], [7, -6]], k: 0.9 }],
        [0.75, { crouch: 0, fwd: -3, lean: -0.24 + sh, twist: 0.72 + sh, head: 0.2, turn: -0.4, hR: hnd(-4, 9, 15), wy: 0.2, wp: 2.4, hL: hnd(12, -5, 0), gnd: [[-7, 6], [7, -6]], k: 1.1 }]]);
    if (st === 'strike') return m.mv === 'bash'
      ? { crouch: 6, fwd: 7, lean: 0.62, twist: 0.5, side: -0.06, head: 0.1, turn: -0.25, hL: hnd(16, -3, -2), hR: hnd(-4, 13, -8), wy: 2.2, wp: -0.2, gnd: [[-10, 6], [10, -6]], k: 3.4 }
      : keyPose(x.k, [
        [0, { crouch: 2, fwd: 3, lean: 0.4, twist: -0.1, head: 0, hR: hnd(16, 6, 9), wy: 0, wp: 0.7, hL: hnd(4, -10, -4), gnd: [[8, 6], [-8, -6]], k: 4 }],
        [0.26, { crouch: 8, fwd: 6, lean: 0.95, twist: -0.5, head: 0.1, hR: hnd(15, 3, 5), wy: 0, wp: 0.37, hL: hnd(-1, -13, -2), gnd: [[10, 6], [-9, -6]], k: 4.4 }]]);
    if (st === 'recover') return m.mv === 'bash'
      ? keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 5, lean: 0.5, twist: 0.3, hL: hnd(15, -3, -5), hR: hnd(0, 13, -9), wy: 1.4, wp: 0, gnd: [[-8, 6], [9, -6]], k: 1.3 }], [0.5, { crouch: 3, lean: 0.28, ...rest, k: 1 }]])
      : keyPose(t / m.move.rec, [   // the mace is stuck in the floor: one tug, two, and it comes free
        [0, { crouch: 8, fwd: 6, lean: 0.98, twist: -0.46, head: 0, hR: hnd(15, 3, 5), wy: 0, wp: 0.4, hL: hnd(0, -12, -4), gnd: [[10, 6], [-9, -6]], k: 1.5 }],
        [0.3, { crouch: 6, fwd: 2, lean: 0.8, twist: -0.3, head: -0.15, hR: hnd(17, 3, 1), wy: 0, wp: 0.2, hL: hnd(3, -11, -6), gnd: [[10, 6], [-9, -6]], k: 2 }],
        [0.45, { crouch: 8, fwd: 5, lean: 0.96, twist: -0.4, hR: hnd(15, 3, 5), wy: 0, wp: 0.38, hL: hnd(2, -11, -6), gnd: [[10, 6], [-9, -6]], k: 1.6 }],
        [0.6, { crouch: 2, fwd: -3, lean: 0.05, twist: 0.3, head: 0.1, hR: hnd(7, 11, -2), wy: 0.2, wp: 1, hL: hnd(9, -7, -8), k: 1.4 }],
        [0.8, { ...rest, crouch: 3, lean: 0.28, k: 1 }]]);
    if (st === 'flair') { const hit = (t > 0.3 && t < 0.48) || (t > 0.7 && t < 0.88); return { crouch: 3, lean: 0.12, twist: hit ? -0.35 : 0.25, head: 0.12, hR: hit ? hnd(13, 3, -3) : hnd(5, 13, 1), wy: hit ? -0.5 : 0.6, wp: 0.5, hL: hnd(11, -4, -4), k: hit ? 3.2 : 1.6 }; }
    if (m.m.blockT > 0) return { crouch: 5, fwd: -3, lean: 0.14, twist: -0.15, head: -0.1, hL: hnd(11, -2, -4), hR: hnd(0, 12, -11), wy: 0.9, wp: 0.2, k: 3 };
    return fe.on
      ? { crouch: 2 + Math.max(0, fe.bob), lean: 0.28 + fe.bob * 0.04, twist: leg * 0.12 - 0.08, side: over * 0.05, head: -0.04, hR: hnd(4 - leg * 2.5, 11.5, -12 + fe.bob * 0.4), hL: hnd(11.5, -4, -7 + fe.bob * 0.5), wy: 0.5, wp: 0.5 + fe.bob * 0.06, k: 1.1 }
      : { crouch: 2, lean: 0.24 + br * 0.02, twist: -0.06, turn: Math.sin(x.now * 0.7) * 0.12, hR: hnd(4, 11.5 + br * 0.3, -12 + br * 0.4), hL: hnd(11, -5, -8 + br * 0.4), wy: 0.5, wp: 0.5 + br * 0.03, k: 0.8 };
  },

  // The shield and the mace leave his hands; he goes to his knees and the fire goes out of his helm.
  onDie(m) {
    const J = m.rig.J, v = m.ang, al = m.team === 'ally';
    const one = (p, side, vu) => ({ x: p.x, y: p.y, u: Math.max(10, p.u), vx: Math.cos(v) * 50 - Math.sin(v) * side, vy: Math.sin(v) * 50 + Math.cos(v) * side, vu, q: 0, down: false });
    m.m.shield = one(J.aL[2], -70, 110); m.m.mace = { ...one(J.aR[2], 40, 170), a: v + 0.5 };
    FX.bitBurst(m.x, m.y, 60, 18, { speed: 260, up: 300, life: 0.8, cols: al ? m.gore : ['#fff8c8', '#ff8a2a', '#b02808'] });
  },
  deadStep(m, D, was, dt) {
    for (const n of ['shield', 'mace']) {
      const o = m.m[n];
      if (!o || o.down) continue;
      o.vu -= 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.u += o.vu * dt; o.q = Math.min(1, o.q + dt * 3);
      const rest = n === 'shield' ? 5 : 4;
      if (o.u <= rest && o.vu < 0) { o.u = rest; if (o.vu < -160) { o.vu *= -0.3; o.vx *= 0.5; o.vy *= 0.5; Sfx.play('clang', n === 'shield' ? 0.8 : 1.4); FX.dust(o.x, o.y, 3, null, { speed: 90, size: 5 }); } else { o.down = true; o.q = 1; } }
    }
    m.m.lit = D.t > 0.75 ? 0 : 1;
    if (D.kind === 'crumple' && was < 1.05 && D.t >= 1.05) { Sfx.play('thud', 2); Sfx.play('armour'); Cam.shake(5, 0.2); FX.dust(m.x, m.y, 10, null, { speed: 170, size: 8 }); }
  },
});
