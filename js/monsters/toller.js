'use strict';
// The Drowned Chapel: the Toller.

// The chapel's sexton, bent under a rack of votive candles that still burn under the water. Their wax
// has run down over its hood, its shoulders and both its eyes, so it rings a hand bell the size of its
// chest and listens for where you are. Its other hand has the long snuffer it puts the candles out with.
KITS.toller = {
  name: 'Toller', gate: 'Drowned Chapel',
  box: [84, 88, 40], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.toller.spec, x, y, a),
  spec: {
    hip: 18, spine: 15, neckF: 4.4, neckU: 5, headF: 2, headU: 5.4, shW: 8.4, shU: 0, hipW: 3.4, stance: 5,
    thigh: 9.8, shin: 9.6, upper: 9.6, fore: 9.6, lieH: 7, bob: 0.8, sway: 0.1, rate: 14, level: 1,
    gait: { stride: 14, duty: 0.64, lift: 2.4 },
    pose: { ...BRUTE_POSE, crouch: 1.5, lean: 0.46, head: 0.16, hR: { f: 11, s: 12, u: -3 }, hL: { f: 11, s: -10, u: -5 }, wy: 0.1, wp: -1, vy: 0, vp: 1.25 },
  },
  pal: {
    coat: [['#0a0610', '#1c1020', '#34192c', '#54283a', '#7c4048', '#ac6a5c', '#dca488'], 'body', 4],
    wax: [['#2c1c24', '#624444', '#9c7a62', '#d0b088', '#f0dcb0', '#fff6d8'], 'bone'],
    skin: [['#0c1418', '#1e3236', '#3a5852', '#648672', '#9cb896', '#d4e4bc'], 'body', 5],
    iron: [['#07080d', '#181b24', '#30353f', '#525a66', '#8490a0', '#ccd8e0'], 'iron'],
    wood: [['#100808', '#28160f', '#4a2a18', '#74482a', '#a87444', '#dcac74'], 'body', 2],
    bronze: [['#1a0c08', '#40220e', '#744618', '#ac7828', '#dcb04c', '#f8e08c', '#fffbd8'], 'iron', 2],
    verd: [['#04181a', '#0a3030', '#14504a', '#2a7a68', '#5aae90', '#a8e4c0'], 'iron', 2],
    boot: [['#06070a', '#12161c', '#242a30', '#3e464a', '#667068'], 'veil', 5],
    fire: [['#e0701c', '#ffac3c', '#ffe08a', '#fffbe0'], 'fire', 9],
    void: [['#030206', '#070510', '#0e0a1c'], 'body', 9],
  },
  light: { eye: '#fff6c8', glow: '#ffb048' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h'), q = f.m;
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // boots, and legs wound in rags
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 5, 1.9);
      M.mass(hp, kn, 3.8, 3, 'coat'); M.mass(kn, an, 2.7, 2.5, 'boot');
      M.mass(M.mix(kn, an, 0.35), M.mix(kn, an, 0.75), 3.1, 3.1, 'boot'); M.mass(an, toe, 2.7, 2.3, 'boot'); M.ball(toe, 2.4, 'boot', 1.4);
    }
    // a sodden coat, open down the front and split up the back
    const N = 24, rows = 4, g = [];
    for (let r = 0; r < rows; r++) {
      g.push([]);
      for (let i = 0; i <= N; i++) {
        const t = r / (rows - 1), a = lerp(0.3 + t * 0.2, TAU - 0.3 - t * 0.2, i / N), fold = Math.cos(a * 8) * (0.3 + t * 0.9), w = 5.8 + t * 4.8 + fold;
        const p = m.at(O, Math.cos(a) * w * 0.94 - t * 0.6, Math.sin(a) * w, 2.6), down = 17 * t * (1 - J.lie * 0.5);
        let z = M.add(p, { x: drag.x * 6 * t * t + M.wave(i * 0.4, 0.35) * t * 0.6, y: drag.y * 6 * t * t, u: -down });
        if (J.lie > 0.3) z = M.mix(z, M.add(p, b.U, -down), J.lie);
        if (r === rows - 1) z.u += (i % 3 ? 1.5 : 0) + hash2(i, 3, 8) * 2 + (Math.abs(a - Math.PI) < 0.16 ? 6 : 0);
        z.u = Math.max(MO.floor + 0.4, z.u);
        g[r].push({ p: z, b: Math.cos(a * 8) * 0.15 * (0.4 + t) + (i === 0 || i === N ? 0.16 : 0.02) });
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < N; i++) { const A = g[r][i], B = g[r][i + 1], C = g[r + 1][i + 1], D = g[r + 1][i]; M.poly([A.p, B.p, C.p, D.p], 'coat', { b: [A.b, B.b, C.b, D.b] }); }
    M.mass(m.at(O, 0, 0, 0), m.at(belly, 0, 0, 0), 6, 6.8, 'coat');
    M.mass(m.at(belly, 0, 0, 1), c.at(chest, -0.6, 0, 1), 7.2, 7.8, 'coat');
    M.mass(c.at(chest, -2.6, -4.4, 1), c.at(chest, -2.6, 4.4, 1), 5.4, 5.4, 'coat');   // the hump the rack has worn into it
    // a rope round the middle, with spare candles tied to it
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; M.ball(m.at(O, Math.cos(a) * 6.7, Math.sin(a) * 6.9, 3.4), 1, i % 2 ? 'wood' : 'wax', 0.6); }
    for (const [s, l] of [[-6.2, 7], [-4.4, 8.5], [-2.8, 6.5]]) { const p = m.at(O, 5.6, s, 2.4); M.mass(p, M.add(p, { x: drag.x * 2, y: drag.y * 2, u: -1 }, l), 1, 1.05, 'wax', 1.1); }
    // straps
    for (const sd of [-1, 1]) { M.rod(c.at(chest, 6.4, sd * 3, 5), c.at(belly, 6.6, sd * 4.6, -1), 'iron', 0.5, 2); M.rod(c.at(chest, 6.4, sd * 3 + 1, 5), c.at(belly, 6.6, sd * 4.6 + 1, -1), 'iron', 0.25, 2); }

    // the arms: patched sleeves, big pale hands
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L), d = M.norm(M.sub(ha, el));
      M.mass(sh, el, 3.7, 3.1, 'coat'); M.mass(el, M.mix(el, ha, 0.6), 3, 3.7, 'coat'); M.ball(M.mix(el, ha, 0.64), 2.9, 'void', 0);
      M.mass(M.mix(el, ha, 0.5), ha, 1.8, 1.9, 'skin'); M.ball(M.add(ha, d, 0.4), 2.5, 'skin');
      // wax has set over each shoulder, and runs on down the sleeve
      M.ball(M.add(sh, c.U, 1.6), 3.9, 'wax', 1.1);
      for (const [x, l] of [[-1.8, 5], [0.4, 8], [2.4, 4]]) { const p = M.add(M.add(sh, c.F, x), c.S, sd * 2.6); M.mass(p, { ...p, u: p.u - l }, 1.15, 0.8, 'wax', 1.3); M.ball({ ...p, u: p.u - l }, 1.05, 'wax', 1.4); }
    }
    for (const sd of [-1, 1]) M.mass(c.at(chest, -2.6, sd * 3.6, 5.6), c.at(chest, -1, sd * 7, 4), 2.2, 3, 'wax', 1.1);

    // the rack: two posts up its back, three shelves, and candles of every height
    const up = M.norm(M.add(c.U, c.F, -0.5)), bk = M.norm(M.add(c.F, c.U, -0.25)), base = c.at(chest, -6.6, 0, -3);
    const at = (s, u, back = 0) => M.add(M.add(M.add(base, up, u), c.S, s), bk, -back);
    for (const sd of [-1, 1]) { M.mass(at(sd * 8, -4, 4.4), at(sd * 8, 11, 2), 0.8, 0.8, 'iron', 1.2); M.mass(at(sd * 8, 11, 2), at(sd * 3.4, 28, -1), 0.8, 0.7, 'iron', 1.2); M.mass(at(sd * 5, -2), c.at(chest, -3, sd * 5, -5), 0.8, 0.8, 'iron'); }
    M.mass(at(-3.4, 28, -1), at(3.4, 28, -1), 0.8, 0.8, 'iron', 1.2); M.mass(at(0, 28, -1), at(0, 34, -1), 0.8, 0.8, 'iron', 1.3); M.mass(at(-2.2, 31.6, -1), at(2.2, 31.6, -1), 0.7, 0.7, 'iron', 1.3);
    const wicks = [];
    let n = 0;
    for (const [u, hw, num, z] of [[1, 11, 5, 4.6], [10, 8.6, 4, 2], [19, 5.6, 3, -0.4]]) {
      M.poly([at(-hw, u, z + 2), at(hw, u, z + 2), at(hw, u, z - 2), at(-hw, u, z - 2)], 'iron', { b: 0.1, edge: 0.75 });
      M.mass(at(-hw, u - 0.6, z), at(hw, u - 0.6, z), 0.9, 0.9, 'iron', 1.3);
      for (let i = 0; i < num; i++, n++) {
        const s = ((i + 0.5) / num - 0.5) * 2 * (hw - 0.6), l = 1.6 + hash2(n, 4, 9) * 3.4, p = at(s, u + 0.6, z + (i % 2 ? 0.9 : -0.9)), e = M.add(p, up, l);
        M.mass(p, e, 1.5, 1.25, 'wax', 1.15); M.ball(p, 1.9, 'wax', 1.2);
        if (hash2(n, 8) < 0.7) { const d = at(s, u - 0.4, z + (n % 2 ? 1.6 : -1.6)); M.mass(d, { ...d, u: d.u - 1.6 - hash2(n, 6) * 3 }, 0.85, 0.6, 'wax', 1.2); }
        wicks.push(M.add(e, up, 1.4));
      }
    }

    // the hood, and a drowned face with the wax run down over it
    M.mass(c.at(chest, 2.4, 0, 2.6), h.at(head, -2, 0, -2), 4.8, 4, 'coat');
    M.mass(h.at(head, -2.4, 0, 0), h.at(head, -1.6, 0, 2.2), 5.8, 5.6, 'coat');
    for (const sd of [-1, 1]) { M.mass(h.at(head, 0.2, sd * 4.6, 3), h.at(head, 0.8, sd * 5, -3), 1.6, 1.8, 'coat', 1.2); M.mass(h.at(head, 0.8, sd * 5, -3), c.at(chest, 5, sd * 2.6, 3), 1.8, 2.2, 'coat', 1.2); }
    M.mass(h.at(head, -5.6, 0, 2), h.at(head, -9, 0, -2.4), 3, 1, 'coat');
    M.ball(h.at(head, -0.6, 0, -0.4), 4.9, 'void', 0);
    M.mass(h.at(head, 1.2, 0, 0.8), h.at(head, 1.4, 0, -1.6), 4.1, 3.6, 'skin');
    M.mass(h.at(head, 5, 0, 1), h.at(head, 6.8, 0, -1.4), 1, 1.4, 'skin', 1.3);
    for (const sd of [-1, 1]) M.mass(h.at(head, 4.4, sd * 2.6, -1), h.at(head, 3.6, sd * 3, -2.4), 1.1, 1, 'skin', 1.2);
    M.mass(h.at(head, 2.6, 0, -4.4), h.at(head, 3.4 - J.jaw * 0.8, 0, -6 - J.jaw * 1.8), 2.8, 2, 'skin');
    M.mass(h.at(head, -3.4, 0, 5.6), h.at(head, 0.6, 0, 5), 3.2, 2.6, 'wax', 1.2);
    for (const [s, l, w] of [[-4.4, 5.4, 0.9], [-2.2, 3.9, 1.25], [2, 5, 1.25], [4.2, 3.4, 0.9]]) {
      const x = 5.3 - s * s * 0.16, a = h.at(head, x - 2, s, 4.8), e = h.at(head, x, s, 4 - l);
      M.mass(a, e, w, w * 0.75, 'wax', 1.35); M.ball(e, w, 'wax', 1.45);
    }

    // the snuffer: a long pole, a spike, and a little cone hung off to one side
    const hL = M.L(J.aL[2]), v = M.norm(M.D(J.v)), r0 = { x: b.F.x * 0.8, y: b.F.y * 0.8, u: -0.7 }, dt = r0.x * v.x + r0.y * v.y + r0.u * v.u, sn = M.norm(M.add(r0, v, -dt)), P = (t, s = 0) => M.add(M.add(hL, v, t), sn, s);
    M.mass(P(-13), P(25), 1.05, 1, 'wood', 1); for (const t of [-13, -6, 7, 24]) M.mass(P(t), P(t + 1.4), 1.4, 1.4, 'iron', 1.3);
    M.mass(P(25), P(33), 1.2, 0.45, 'iron', 1.4);
    M.mass(P(26), P(27.5, 3.4), 0.8, 0.8, 'iron', 1.2); M.mass(P(27.5, 3.4), P(26.6, 5), 0.8, 1.1, 'bronze', 1.4); M.mass(P(26.6, 5), P(26, 9.4), 1.2, 2.9, 'bronze', 1.4);
    // the bell, held by its handle
    const hR = M.L(J.aR[2]), w = M.norm(M.D(J.w));
    M.mass(M.add(hR, w, -5), M.add(hR, w, 5), 1.3, 1.3, 'wood', 1.1); M.ball(M.add(hR, w, -6), 1.9, 'wood', 1.2);
    KITS.bell.bell(M, M.add(hR, w, 7.6), w, false, false, 0.45);
    for (const [ha, d] of [[hR, w], [hL, v]]) for (const t of [-1.4, 0.2, 1.8]) M.ball(M.add(M.add(ha, d, t), b.F, 1), 1.35, 'skin', 0.8);
    M.flush();

    // folds at the mouth, a dark open mouth with a light a long way down it, and no eyes
    if (M.face(h.F) > -0.1) {
      for (let i = -1; i <= 1; i++) for (let j = 0; j < 2 + Math.round(J.jaw * 1.6); j++) M.dot(h.at(head, 5.4, i, -4 - j), j && !i ? K.C.glowP : R.void[0], 3.4);
      for (const sd of [-1, 1]) { M.dot(h.at(head, 5.2, sd * 2, -3.4), R.skin[1], 3); M.dot(h.at(head, 5.2, sd * 2, -4.4), R.skin[2], 3); }
      M.glow(h.at(head, 5.6, 0, -5), 2.6 + J.jaw * 2, 0.22 + J.jaw * 0.25, K.C.glow);
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; M.line(m.at(belly, Math.cos(a) * 7.4, Math.sin(a) * 7.4, 2), m.at(belly, Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0.6), R.wax[2], 1.6, true); }
    // the flames, some of them out
    const flare = 1 + (q.flare || 0);
    wicks.forEach((p, i) => {
      M.dot({ ...p, u: p.u - 1 }, R.void[0], 2);
      if (hash2(i, 12, 5) < (q.out || 0)) {
        if ((q.out || 0) > 0.6) { const t = (f.tick * 0.06 + hash2(i, 1)) % 1; M.ember({ ...p, x: p.x + Math.sin(t * 7 + i) * 1.4, u: p.u + t * 12 }, '#8c8898', 0.5 * (1 - t)); }
        return;
      }
      const t = Math.floor(f.tick * 0.5 + i * 1.7), tall = Math.round((1.3 + hash2(i, t) * 1.2) * flare), lean = drag.x * 1.4 + (hash2(t, i) - 0.5) * 0.8;
      for (let j = 0; j <= tall; j++) {
        const k = j / tall, x = { x: p.x + lean * k, y: p.y + 0.6, u: p.u + j };
        M.dot(x, R.fire[k > 0.7 ? 1 : k > 0.35 ? 2 : 3], 3);
        if (j === 0 || (j === 1 && tall > 2)) { M.dot({ ...x, x: x.x + 1 }, R.fire[1], 3); M.dot({ ...x, x: x.x - 1 }, R.fire[j ? 0 : 1], 3); }
      }
      M.glow({ ...p, u: p.u + 1 }, 3.2 * flare, 0.22, K.C.glow);
      if (!K.shadow && M.rnd(i, 0.1) > 0.8) { const e = (f.tick * 0.09 + i * 0.3) % 1; M.ember({ x: p.x + Math.sin(e * 6 + i) * 1.2, y: p.y, u: p.u + 3 + e * 10 }, '#ffd070', 0.8 * (1 - e)); }
    });
    if ((q.out || 0) < 0.8) M.glow(at(0, 15), 20, 0.1 * Math.min(1.25, flare), K.C.glow);
  },
};

const WAXC = { foe: ['#fff6d8', '#e8c890', '#8a6450'], ally: ['#f4ecff', '#8a5cff', '#2a1478'] };
const tollLight = m => (m.team === 'ally' ? { c: '#a88cff', dark: '#140a3c' } : { c: '#8ff0d8', dark: '#06262c' });

// Plods, and stops, and listens. It keeps well back and lets its rings do the work; crowd it and it
// hits you with the bell.
Object.assign(KITS.toller, {
  body: 'brute',
  def: { hp: 165, r: 21, s: 1.4, speed: 104, dmg: 12, xp: 32, soul: 0.16, grit: 2 },
  roam: { near: 170, far: 290, circle: 0.3, back: 0.6, face: true }, turn: 3.8, turnAim: 8, spawnT: 1.05, fallT: 1.05, flairT: 2.1,
  gore: ['#fff0c8', '#c08a5c', '#3c1c28'], hue: ['#ffc060', '#fff0c0', '#2c1408'],
  voice: { tell: 'bellTap', attack: 'poke', yelp: 'groan', die: 'groan' },
  step(m, ft) { if (Math.random() < 0.5) FX.dust(ft.x, ft.y, 1, null, { speed: 46, size: 5, life: 0.35 }); },
  init(m) { m.m.out = 0; m.m.flare = 0; },
  // what its candles light up around it; nothing while they are out
  lamp: m => ({ r: 300 + m.m.flare * 60, col: [255, 178, 92], a: (0.9 + m.m.flare * 0.1) * (1 - m.m.out) * flicker(G.time, m.r) * (m.state === 'spawn' ? clamp(m.t / 0.6, 0, 1) : 1) }),

  moves: {
    // hauls the bell up over its head and brings it down: one ring runs out along the floor
    ring: {
      range: [60, 330], wind: 0.95, lock: 0.6, dur: 0.5, rec: 0.85, weight: 4, cry: 'none', r0: 52, far: 340,
      shape(m) { return Shape.band(m.x, m.y, 0, TAU, this.r0 - 19, this.r0 + 19); },
      aim(m, k) { m.m.flare = k * 0.8; },
      run(m, k) {
        if (k < 0.16 || m.did) return;
        m.did = true;
        const al = m.team === 'ally', p = m.ahead(30), full = m.dmg * m.boost * (m.buffed ? 1.3 : 1), boost = m.boost;
        m.m.flare = 1.4;
        Sfx.play('knell', 1.1); Sfx.play('toll', 1.5); Cam.shake(3, 0.15);
        FX.ring(p.x, p.y, 10, 70, al ? '#8a6cff' : '#7ce8cc', 0.4, 6);
        FX.bitBurst(p.x, p.y, 16, 12, { speed: 200, up: 160, cols: CREST[al ? 'ally' : 'foe'].slice(0, 3) });
        let some = false, extra = (al && m.sig && m.sig.stagger) || 0;   // (a signature staggers the first thing it hits harder)
        G.projectiles.push(new FloorRing({
          team: m.team, x: m.x, y: m.y, r: this.r0, far: al ? 260 : this.far, speed: al ? 420 : 235, tall: al ? 6 : 3,
          blow: t => {
            const r = landBlow(al, t, full * 0.95, { x: m.x, y: m.y, r: 1 }, { ang: angTo(m, t), kb: 170, stagger: al ? 2.5 * boost + extra : 0, tier: al ? 2 : 1 });
            if (r) extra = 0;
            if (r && al && !some) { some = true; G.player.shadowHit(); }
            return r;
          },
        }));
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.03 : 0;
        if (st === 'windup') return keyPose(x.k, [
          // sinks, dragging it back past its hip, then heaves
          [0, { crouch: 5, fwd: -1, lean: 0.7, twist: 0.5, side: 0.16, head: 0.1, turn: -0.2, hR: hnd(-4, 13, -11), wy: 2.5, wp: -0.7, hL: hnd(12, -7, -3), vp: 1.1, k: 0.9 }],
          [0.34, { crouch: -1, fwd: -1.5, lean: 0.08 + sh, twist: 0.3, side: -0.1, head: 0.45, jaw: 0.7, hR: hnd(0, 14, 11), wy: 1.7, wp: 0.9, hL: hnd(10, -11, -8), vp: 1.3, k: 0.9 }],
          [0.66, { crouch: -2, fwd: -2.5, lean: -0.1 + sh, twist: 0.36, side: -0.14, head: 0.6, jaw: 1, hR: hnd(-3, 13, 13), wy: 2.2, wp: 0.75 + sh * 2, hL: hnd(9, -13, -9), vp: 1.35, k: 1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 4, fwd: 3, lean: 0.8, twist: -0.25, head: 0.1, jaw: 1, hR: hnd(15, 5, -1), wy: 0, wp: -0.2, hL: hnd(3, -13, -4), vp: 0.9, gnd: [[6, 5], [-7, -5]], k: 3.6 }],
          [0.16, { crouch: 8, fwd: 5, lean: 1.02, twist: -0.4, head: 0.2, jaw: 0.8, hR: hnd(12, 4, -9), wy: -0.1, wp: -1.2, hL: hnd(1, -14, -3), vp: 0.8, gnd: [[7, 5], [-7, -5]], k: 3.4 }],
          [0.5, { crouch: 6.5, fwd: 4, lean: 0.9, twist: -0.34, head: 0, jaw: 0.5, hR: hnd(12, 5, -7), wy: 0, wp: -1.1 + Math.sin(t * 34) * 0.22, hL: hnd(2, -14, -4), vp: 0.85, gnd: [[7, 5], [-7, -5]], k: 1.6 }]]);
        // it stays down over the bell, head cocked, listening
        return keyPose(t / m.move.rec, [
          [0, { crouch: 5, fwd: 3, lean: 0.8, twist: -0.2, head: -0.2, turn: 0.5, tilt: 0.3, jaw: 0.2, hR: hnd(10, 8, -8), wp: -1.2 + Math.sin(t * 20) * 0.1 * (1 - t), hL: hnd(8, -11, -4), k: 1 }],
          [0.6, { crouch: 3, lean: 0.64, head: 0, turn: -0.3, hR: hnd(9, 10, -7), k: 0.8 }]]);
      },
    },
    // swings it across, knuckles first, right out of the last step
    clout: {
      range: [0, 92], wind: 0.6, lock: 0.6, dur: 0.34, rec: 0.7, weight: 5, cry: 'none',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.1, 112),
      run(m, k, dt) {
        m.go(150 * (1 - k), dt);
        if (k > 0.12 && k < 0.7) m.strike(Shape.cone(m.x, m.y, m.lungeAng, 2.1, 112), 1.1, { kb: 320, stagger: 2, on: t => { Sfx.play('knell', 1.6); FX.ring(t.x, t.y, 8, 54, m.team === 'ally' ? '#8a6cff' : '#f8e08c', 0.3, 6); } });
        if (m.did) return;
        m.did = true;
        Sfx.play('chain', 0.8);
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 30, cols: edgeCols(m, ['#1a0c08', '#8c5a20', '#dcb04c', '#fffbd8']), life: 0.22, sweep: 0.08, w: 30, r: 100, a0: 1.15, a1: -1.15 });
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.03 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 4, fwd: -2, lean: 0.45, twist: 0.75, side: 0.14, head: 0.1, turn: -0.4, hR: hnd(-2, 15, -1), wy: 1.9, wp: -0.1, hL: hnd(12, -3, -5), k: 1 }],
          [0.5, { crouch: 5, fwd: -3, lean: 0.4 + sh, twist: 1.05 + sh, side: 0.2, head: 0.15, turn: -0.6, jaw: 0.6, hR: hnd(-6, 15, 3), wy: 2.2, wp: 0.3, hL: hnd(13, 0, -5), gnd: [[-6, 6], [6, -5]], k: 1.1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 4, fwd: 4, lean: 0.62, twist: -0.2, head: 0.05, jaw: 1, hR: hnd(17, 5, 0), wy: -0.1, wp: 0, hL: hnd(2, -11, -5), gnd: [[8, 5], [-7, -5]], k: 3.6 }],
          [0.32, { crouch: 5, fwd: 5, lean: 0.66, twist: -0.95, side: -0.16, head: 0, turn: 0.4, jaw: 0.8, hR: hnd(8, -13, 2), wy: -1.6, wp: 0.1, hL: hnd(-5, -13, -4), gnd: [[8, 5], [-7, -5]], k: 3 }]]);
        return keyPose(t / m.move.rec, [
          [0, { crouch: 6, fwd: 4, lean: 0.8, twist: -0.8, side: -0.2, head: -0.1, turn: 0.4, hR: hnd(8, -9, -8), wy: -1.2, wp: -0.9, hL: hnd(0, -13, -4), gnd: [[8, 5], [-7, -5]], k: 1.1 }],
          [0.45, { crouch: 3, lean: 0.64, twist: -0.2, k: 0.8 }]]);
      },
    },
    // puts you out: the snuffer, straight out, the full length of the pole
    snuff: {
      range: [60, 170], wind: 0.78, lock: 0.66, dur: 0.4, rec: 0.8, weight: 3, len: 190, cry: 'poke',
      shape(m) { return Shape.lane(m.x, m.y, m.lungeAng, this.len, 44); },
      run(m, k, dt) {
        m.go(520 * (1 - Math.min(1, k * 1.8)), dt);
        if (k > 0.1 && k < 0.75) m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, this.len, 44), 1.15, { kb: 260, stagger: 2, ang: m.lungeAng, on: t => { Sfx.play('snuff'); shadeBurstAt(t, m); } });
        if (m.did || k < 0.1) return;
        m.did = true;
        const p = { x: m.sx + Math.cos(m.lungeAng) * 112, y: m.sy + Math.sin(m.lungeAng) * 112 };
        FX.cut(p.x, p.y, 40, cutAng(m.lungeAng), 150, 5, { c: m.team === 'ally' ? '#a88cff' : '#ffe08a', dark: m.team === 'ally' ? '#140a3c' : '#3c1c08', life: 0.22 });
        FX.dust(m.x, m.y, 3, m.lungeAng + Math.PI, { speed: 120, size: 6 });
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.02 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 4, fwd: -2, lean: 0.5, twist: -0.5, head: 0.1, turn: 0.3, hL: hnd(2, -12, -2), vy: 0.1, vp: 0.8, hR: hnd(10, 9, -9), k: 1 }],
          [0.4, { crouch: 6, fwd: -4, lean: 0.46, twist: -0.9 + sh, side: -0.1, head: 0.1, turn: 0.6, jaw: 0.5, hL: hnd(-7, -13, 1), vy: 0.75, vp: 0.36, hR: hnd(13, 8, -8), wp: -1, gnd: [[6, 6], [-7, -6]], k: 1.1 }]]);
        if (st === 'strike') return x.k < 0.72
          ? { crouch: 6, fwd: 7, lean: 0.84, twist: 0.62, head: 0.2, jaw: 1, hL: hnd(15, -4, 8), vy: -0.5, vp: 0.72, hR: hnd(-7, 13, -5), wy: 1.6, wp: -1, gnd: [[-9, 5], [11, -5]], k: 4 }
          : { crouch: 6, fwd: 5, lean: 0.8, twist: 0.4, head: 0.1, jaw: 0.6, hL: hnd(13, -6, 6), vy: -0.35, vp: 0.68, hR: hnd(-3, 13, -6), wy: 1.2, wp: -1.1, gnd: [[-9, 5], [11, -5]], k: 1.2 };
        return keyPose(t / m.move.rec, [
          [0, { crouch: 5, fwd: 3, lean: 0.74, twist: 0.2, head: -0.1, hL: hnd(11, -8, -3), vy: 0, vp: 0.3, hR: hnd(3, 12, -7), gnd: [[-8, 5], [9, -5]], k: 0.9 }],
          [0.5, { crouch: 3, lean: 0.62, hL: hnd(10, -9, -5), vp: 0.8, k: 0.7 }]]);
      },
    },
    // bows until the whole rack tips forward: hot wax comes off it and lands round you. Its candles
    // go out, and come back one at a time.
    wax: {
      range: [150, 370], wind: 0.85, lock: 0.7, dur: 0.6, rec: 1, weight: 1.3, cry: 'none', fly: 1.3,
      aim(m, k) { m.m.flare = k * 1.6; },
      run(m, k, dt, tg) {
        if (k < 0.2 || m.did) return;
        m.did = true;
        const al = m.team === 'ally', at = tg || m.aimAt, a0 = rand(TAU), p = m.ahead(26), cols = WAXC[al ? 'ally' : 'foe'];
        m.m.out = 1; m.m.flare = 0;
        Sfx.play('snuff'); Sfx.play('splash', 0.7);
        FX.bitBurst(p.x, p.y, 44, 24, { ang: m.lungeAng, spread: 0.9, speed: 260, up: 200, life: 0.6, cols });
        const fuse = new Fuse(m, {
          light: al ? [80, 60, 200] : [200, 130, 50], blow: { kb: 150, stagger: 1.5 },
          paint(q, ctx) {
            for (const s of q.spots) {
              const t = Math.min(1, s.t / s.dur), z = lerp(58, 4, t) + Math.sin(Math.PI * t) * 120, x = lerp(p.x, s.x, t), y = lerp(p.y, s.y, t);
              const rim = al ? '#5a34d8' : '#d8701c', t1 = Math.max(0, t - 0.035), q1 = { x: lerp(p.x, s.x, t1), y: lerp(p.y, s.y, t1), z: lerp(58, 4, t1) + Math.sin(Math.PI * t1) * 120 };
              paintBlob(ctx, q1.x, q1.y, q1.z, [[2.6, '#090614'], [1.9, rim], [1, cols[1]]]);
              paintBlob(ctx, x, y, z, [[3.8, '#090614'], [3.1, rim], [2.3, cols[1]], [1.1, cols[0]]]);
            }
          },
          wait(q, s, d2) { if (Math.random() < d2 * 26) { const t = Math.min(1, s.t / s.dur); FX.bit(lerp(p.x, s.x, t), lerp(p.y, s.y, t), { z: lerp(58, 4, t) + Math.sin(Math.PI * t) * 120, vz: rand(-40, 20), life: 0.4, cols }); } },
          pop(q, s) {
            Sfx.play('splat'); FX.ring(s.x, s.y, 8, s.r * 1.1, al ? '#8a6cff' : '#e8c890', 0.35, 6);
            FX.bitBurst(s.x, s.y, 4, 16, { speed: 220, up: 220, life: 0.6, cols });
            for (let i = 0; i < 4; i++) FX.bit(s.x + rand(-30, 30), s.y + rand(-20, 20), { z: 1, n: 2, life: rand(0.7, 1.3), cols });
          },
        });
        fuse.add(at.x, at.y, 58, this.fly, 1);
        for (const s of [-1, 1]) { const a = a0 + s * 1.2, d = rand(105, 135); fuse.add(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d, 50, this.fly + 0.14 * (s + 1.5), 0.8); }
        G.projectiles.push(fuse);
      },
      pose(m, st, t, x) {
        const sh = Math.sin(x.now * 46) * (x.lock ? 0.05 : 0.02);
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 2, fwd: 1, lean: 0.5, head: 0.1, hR: hnd(10, 8, -9), hL: hnd(12, -7, -6), k: 1 }],
          [0.25, { crouch: 4, fwd: -3, lean: -0.05, side: sh, twist: sh, head: 0.5, jaw: 0.8, hR: hnd(3, 14, -6), wp: -1.3, hL: hnd(6, -14, 0), vp: 1.45, gnd: [[-5, 6], [5, -6]], k: 0.9 }],
          [0.7, { crouch: 6, fwd: -4, lean: -0.22, side: sh * 2, twist: sh, head: 0.6, jaw: 1, hR: hnd(1, 15, -5), wp: -1.3, hL: hnd(4, -15, 1), vp: 1.5, gnd: [[-5, 6], [5, -6]], k: 1.1 }]]);
        if (st === 'strike') return { crouch: 5, fwd: 5, lean: 1.5, side: sh, head: -0.3, jaw: 0.8, hR: hnd(2, 14, 4), wy: 0.8, wp: -0.6, hL: hnd(2, -14, 6), vp: 0.6, gnd: [[7, 6], [-7, -6]], k: t < 0.2 ? 3.4 : 1.6 };
        return keyPose(t / m.move.rec, [
          [0, { crouch: 6, fwd: 3, lean: 1.15, head: -0.2, hR: hnd(8, 11, -7), hL: hnd(9, -10, -3), k: 1 }],
          // shakes the last of it off, and feels for the flames
          [0.35, { crouch: 3, lean: 0.5, twist: Math.sin(t * 30) * 0.16, side: Math.sin(t * 30 + 1) * 0.1, head: 0.2, hR: hnd(8, 11, -7), k: 1.6 }],
          [0.6, { crouch: 2, lean: 0.5, turn: 0.7, head: 0.4, hR: hnd(9, 10, -7), k: 0.8 }]]);
      },
    },
  },

  tick(m, dt) {
    m.m.out = Math.max(0, m.m.out - dt * 0.28);
    if (m.state !== 'windup') m.m.flare = Math.max(0, m.m.flare - dt * 3);
    if (m.state === 'chase' && m.flairT > 0) {
      const t = m.flairDur - m.flairT;
      for (const q of [0.5, 0.78]) if (t - dt < q && t >= q) { Sfx.play('tollerRing'); FX.ring(m.x, m.y, 10, 60, m.team === 'ally' ? '#7a5cff' : '#5cc8b0', 0.5, 3); }
    }
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.6), own = ownPose(m, st, t, x);
    if (own) return own;
    // comes up out of the water under the rack, a little at a time
    if (st === 'spawn') return keyPose(t, [
      [0, { crouch: 13, lean: 1.25, head: -0.5, hR: hnd(8, 9, -12), wp: -1.3, hL: hnd(9, -9, -8), k: 3 }],
      [0.2, { crouch: 10, lean: 1.1, side: 0.16, head: -0.3, hR: hnd(8, 10, -12), wp: -1.3, hL: hnd(13, -8, -2), vp: 1.4, k: 0.8 }],
      [0.6, { crouch: 4, lean: 0.8, side: -0.12, head: 0.1, jaw: 0.5, k: 0.9 }]]);
    // between attacks it holds the bell up to its ear, taps it with the snuffer, and listens
    if (st === 'flair') return keyPose(t, [
      [0, { crouch: 1, lean: 0.46, twist: -0.1, head: 0.1, turn: -0.5, tilt: 0.3, hR: hnd(7, 13, 14), wy: 0.5, wp: -0.85, hL: hnd(13, -7, -2), vy: 0.6, vp: 0.9, k: 1 }],
      [0.5, { crouch: 1.6, lean: 0.46, twist: -0.1, head: 0.1, turn: -0.55, tilt: 0.36, hR: hnd(7, 13, 14), wy: 0.5, wp: -0.85, hL: hnd(14, -3, -1), vy: 1.2, vp: 0.8, k: 2.4 }],
      [0.64, { crouch: 1, lean: 0.46, twist: -0.1, head: 0.1, turn: -0.5, tilt: 0.36, hR: hnd(7, 13, 14), wy: 0.5, wp: -0.85, hL: hnd(13, -7, -2), vy: 0.6, vp: 0.9, k: 2 }],
      [0.78, { crouch: 1.6, lean: 0.46, twist: -0.1, head: 0.1, turn: -0.55, tilt: 0.36, hR: hnd(7, 13, 14), wy: 0.5, wp: -0.85, hL: hnd(14, -3, -1), vy: 1.2, vp: 0.8, k: 2.4 }],
      [0.95, { crouch: 2, lean: 0.5, head: 0.35, turn: Math.sin(t * 2.4) * 0.6, tilt: 0.2, jaw: 0.3, hR: hnd(10, 9, -2), wp: -1.2, k: 0.7 }]]);
    // each step is a lurch under the weight, the snuffer planted like a staff
    return fe.on
      ? { crouch: 1.6 + Math.max(0, fe.bob) * 0.8, lean: 0.54 + fe.bob * 0.04, twist: leg * 0.15, side: over * 0.1, head: 0.12 - fe.bob * 0.05, turn: -leg * 0.12, hR: hnd(10 - leg * 4, 12, -3.4), wp: -1 - leg * 0.16, hL: hnd(11 + leg * 2.5, -9, -5), vy: 0, vp: 1.22 - leg * 0.12, k: 1 }
      : { lean: 0.46 + br * 0.03, side: Math.sin(x.now * 0.8) * 0.05, twist: Math.sin(x.now * 0.6) * 0.05, head: 0.16 + br * 0.03, turn: Math.sin(x.now * 0.9) * 0.4, tilt: Math.sin(x.now * 0.45) * 0.16, hR: hnd(11, 12, -3 + br * 0.4), wp: -1 + Math.sin(x.now * 1.9) * 0.06, hL: hnd(11, -9, -5), vp: 1.25, k: 0.7 };
  },

  onDie(m) { m.m.flare = 1; },
  // the candles go out as it falls, and the bell rings once on the floor
  deadStep(m, D, was) {
    m.m.out = Math.max(m.m.out, clamp((D.t - 0.1) / 0.8, 0, 1)); m.m.flare = Math.max(0, 1 - D.t * 2);
    const at = D.kind === 'crumple' ? 0.95 : (D.landT || 0);
    if (!D.landed || !(was <= at && D.t > at)) return;
    Sfx.play('toll', 1.4); Sfx.play('snuff');
    FX.ring(m.x, m.y, 8, 100, m.team === 'ally' ? '#6a4cff' : '#e8c890', 0.6, 5); FX.dust(m.x, m.y, 5, null, { speed: 130, size: 7 });
    FX.bitBurst(m.x, m.y, 12, 16, { speed: 160, up: 160, life: 0.9, cols: m.team === 'ally' ? m.gore : WAXC.foe });
  },
});

// Where the cone comes down on someone, their light goes out for a moment.
function shadeBurstAt(t, m) {
  const al = m.team === 'ally';
  FX.cut(t.x, t.y, 34, Math.PI / 2, 70, 4, { c: al ? '#a88cff' : '#ffe08a', dark: al ? '#140a3c' : '#3c1c08', life: 0.2 });
  for (let i = 0; i < 8; i++) FX.bit(t.x + rand(-14, 14), t.y + rand(-8, 8), { z: rand(20, 60), vz: rand(30, 90), grav: -30, life: rand(0.4, 0.8), cols: ['#8c8898', '#4c4858', '#1c1a24'] });
}
