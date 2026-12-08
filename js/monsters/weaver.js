'use strict';
// The Silk Hollow: the Weaver. All leg and hardly any body. It hangs back with a net held open
// between its front feet, and what it throws stays on the floor for everything else to use.

KITS.weaver = {
  name: 'Weaver', gate: 'Silk Hollow',
  box: [88, 92, 56], tilt: 0.56,
  rig: (x, y, a) => new Arach(KITS.weaver.spec, x, y, a),
  spec: {
    h: 24, r: 5, abR: 11, out: 33, femur: 28, tibia: 32, low: 8, bob: 1.2, rate: 13,
    span: [1.1, 0.9, 0.86, 1.1], fan: [0.42, 1.1, 1.9, 2.7],
    gait: { stride: 25, ext: 0.06, duty: 0.6, lift: 9, trig: 5, reach: 15 },
    pose: { ...ARACH_POSE },
  },
  pal: {
    shell: [['#120c1a', '#241a34', '#3e3054', '#62527c', '#9284a8', '#c8bcd4', '#f6f0ff'], 'body', 1],
    sac: [['#1c1226', '#3a2444', '#683c60', '#a05878', '#d88898', '#f8c4c0', '#fff0ea'], 'veil', 1],
    band: [['#5c4a6c', '#9886a4', '#d0c2d4', '#fbf4ff'], 'bone', 1],
    fang: [['#180a18', '#4c1434', '#b0346c', '#ff8cb4'], 'bone'],
    hair: [['#181022', '#3a2c4c', '#74648a', '#b4a6c4', '#f0e8fa'], 'veil'],
    silk: [['#54486a', '#9488aa', '#d4cae2', '#ffffff'], 'bone', 1],
  },
  light: { eye: '#ff8cc0', glow: '#e0307c', eye2: '#c04080', glint: '#ffffff' },
  lightS: { eye2: '#b0a0ff', glint: '#ffffff' },
  paint(M, J, K, f) {
    const R = K.R;
    paintSpider(M, J, K, f, {
      k: 1.75, heavy: 0.5, eyes: [[6, -0.9, 1.5, 1], [6, 0.9, 1.5, 1], [5, -2, 2.1], [5, 2, 2.1], [4, -1.4, 3], [4, 1.4, 3]],
      // silver bands across its back, and a zigzag of rose down the middle
      mark: A => {
        const on = (x, y) => A(x, y, 5.4 - Math.abs(y) * 0.2 - (x < -2 ? (-2 - x) * 0.45 : 0));
        for (let i = 0; i < 4; i++) for (let d = 0; d < 0.7; d += 0.3) for (let y = -3.6 + i * 0.3; y < 3.6 - i * 0.3; y += 0.6) M.line(on(2 - i * 1.7 - d - Math.abs(y) * 0.12, y), on(2 - i * 1.7 - d - Math.abs(y + 0.6) * 0.12, y + 0.6), R.band[d < 0.3 ? 3 : 2], 3, true);
        for (let i = 0; i < 5; i++) { const x = 2.6 - i * 1.4, s = i % 2 ? 1 : -1; M.line(on(x, s * 0.9), on(x - 1.4, -s * 0.9), R.fang[3], 4, true); M.line(on(x - 0.3, s * 0.9), on(x - 1.7, -s * 0.9), R.fang[2], 3.8, true); }
      },
    });
    // the net, held open between its front feet, sagging
    const open = f.m.net === undefined ? 1 : f.m.net;
    if (open < 0.05) return;
    const a0 = M.L(J.l0[2]), a1 = M.L(J.l4[2]), n = 5, pt = (u, v) => M.add(M.mix(a0, a1, u), { x: 0, y: 0, u: -1 }, Math.sin(Math.PI * u) * (2 + v * 3) + v * 13 * open + M.wave(u * 3, 0.5) * 0.3);
    for (let v = 0; v <= 3; v++) for (let u = 0; u < n; u++) M.line(pt(u / n, v / 3), pt((u + 1) / n, v / 3), R.silk[v === 0 || v === 3 ? 3 : 2], 3);
    for (let u = 0; u <= n; u++) for (let v = 0; v < 3; v++) M.line(pt(u / n, v / 3), pt(u / n, (v + 1) / 3), R.silk[u % n ? 2 : 3], 3);
  },
};

const WEAVE = { r: 84, hold: 1.2, fly: 0.46 };
// Silk thrown by a shadow holds what it lands on, if that is small enough to be held.
function silkHold(m, t, sec) {
  if (m.team !== 'ally' || t.isBoss || (t.def && (t.def.heavy || t.def.rooted))) return false;
  G.projectiles.push(new Snare(t, sec));
  return true;
}

Object.assign(KITS.weaver, {
  body: 'arach',
  def: { hp: 190, r: 24, s: 1.5, speed: 150, dmg: 12, xp: 30, soul: 0.2 },
  roam: { near: 230, far: 340, circle: 0.7, back: 1, face: true }, turn: 5, turnAim: 9, acc: 8, spawnT: 1, flairT: 1.4,
  gore: ['#ffe4ee', '#d84c88', '#3a1c34'],
  voice: { tell: 'hiss', attack: 'thread', yelp: 'screech', die: 'screech' },
  step(m, ft) { if (Math.random() < 0.3) Sfx.play('weaverStep'); },
  init(m) { m.z = 520; m.m.net = 1; },
  tick(m, dt) {
    if (m.state === 'spawn') silkDrop(m, 520, 0.7); else if (m.state !== 'air') m.z = 0;
    m.m.net = chase(m.m.net, (m.mv === 'cast' && ['strike', 'recover'].includes(m.state)) || m.dead ? 0 : 1, m.state === 'strike' ? 30 : 3, dt);
  },
  over: silkThread,
  onFlair: m => m.cry('tell'),

  moves: {
    // swings the net back over its head, and throws it
    cast: {
      range: [60, 330], wind: 0.95, lock: 0.72, dur: 0.6, rec: 1, weight: 3, cry: 'matGather',
      start(m) { m.m.d = 160; },
      aim(m) { if (!m.glint) m.m.d = clamp(m.aimD, 70, 320); },
      shape(m) { const p = { ...m.ahead(m.m.d || 160), r: 10 }; keepInRoom(p); return Shape.circle(p.x, p.y, WEAVE.r); },
      mark(m, k) { return k < WEAVE.fly / this.dur && m.m.at ? [m.m.at, 1] : null; },
      go(m) { m.did = false; m.m.at = this.shape(m); G.projectiles.push(new SilkNet(m, m.m.at, WEAVE.fly)); Sfx.play('weaverNet'); },
      run(m, k) {
        if (m.did || k < WEAVE.fly / this.dur) return;
        m.did = true;
        const c = m.m.at;
        m.strike(c, 1, { kb: 60, stagger: 2, on: t => silkHold(m, t, WEAVE.hold) });
        if (m.team !== 'ally') Web.patch(c.x, c.y, WEAVE.r + 12);
        FX.ring(c.x, c.y, 16, c.r, m.team === 'ally' ? '#8a6cff' : '#e6dcf0', 0.3, 6); FX.bitBurst(c.x, c.y, 8, 14, { speed: 220, up: 130, cols: m.team === 'ally' ? m.gore : SILK_BITS });
        Sfx.play('webCut', 2);
      },
      pose(m, st, t, x) {
        const q = x.lock ? Math.sin(x.now * 60) : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { tip: 0.1, fwd: -2, jaw: 0.4, palp: 0.6, hold: { 0: [30, 18, 14], 4: [30, -18, 14] }, k: 1.2 }],
          [0.3, { tip: 0.5, fwd: -9, crouch: -3, jaw: 0.8, palp: 1, a: 1, abd: 0.3, hold: { 0: [4, 22, 46 + q], 4: [4, -22, 46 - q] }, k: 1.3 }]]);
        if (st === 'strike') return x.k < 0.3 ? { tip: -0.3, fwd: 12, crouch: 5, jaw: 1, abd: 0.5, hold: { 0: [46, 16, 2], 4: [46, -16, 2] }, k: 4.4 } : { tip: -0.1, fwd: 5, crouch: 2, jaw: 0.5, palp: 0.4, hold: { 0: [40, 20, -10], 4: [40, -20, -10] }, k: 1.6 };
        // then spins itself another, feet crossing and uncrossing
        const s = Math.sin(t * 16) * 9;
        return { crouch: 1, tip: 0.1, jaw: 0.3, palp: 0.5 + Math.sin(t * 22) * 0.4, abd: 0.5, hold: { 0: [24, 8 + s, 4], 4: [24, -8 + s, 4] }, k: 1.4 };
      },
    },
    // tail over its head, and a line straight down the room
    line: {
      range: [120, 420], wind: 1, lock: 0.7, dur: 0.3, rec: 0.8, weight: 2, cry: 'matGather',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 430, 38),
      mark(m, k) { return k < 0.15 ? [this.shape(m), 1] : null; },
      run(m, k) {
        if (k < 0.15 || m.did) return;
        m.did = true;
        const s = this.shape(m), al = m.team === 'ally', J = m.rig.J;
        m.strike(s, 0.9, { ang: m.lungeAng, kb: 120, stagger: 2, on: t => silkHold(m, t, WEAVE.hold * 0.7) });
        if (!al) Web.line(m.x + Math.cos(m.lungeAng) * 70, m.y + Math.sin(m.lungeAng) * 70, m.lungeAng, 340);
        FX.cut(m.x + Math.cos(m.lungeAng) * 215, m.y + Math.sin(m.lungeAng) * 215, 18, cutAng(m.lungeAng), 420, 2.6, { c: al ? '#c8b4ff' : '#ffffff', dark: '#3a2c48', life: 0.22 });
        FX.bitBurst(J.abd.x, J.abd.y, J.abd.u + 8, 8, { ang: m.lungeAng, spread: 0.5, speed: 320, up: 60, cols: al ? m.gore : SILK_BITS });
        Sfx.play('weaverSpit');
      },
      pose(m, st, t, x) {
        const q = x.lock ? Math.sin(x.now * 70) * 0.05 : 0, net = { 0: [22, 22, -10], 4: [22, -22, -10] };
        if (st === 'windup') return keyPose(x.k, [[0, { tip: -0.1, abd: 0.5, jaw: 0.2, hold: net, k: 1.2 }], [0.3, { crouch: 2, fwd: -3, tip: -0.4 + q, abd: 1.8 + q, jaw: 0.5, a: 1, hold: net, k: 1.1 }]]);
        if (st === 'strike') return { crouch: 4, fwd: 4, tip: -0.5, abd: 2.25, jaw: 0.9, a: 1, hold: net, k: 4 };
        return t < 0.25 ? { tip: -0.25, abd: 1.1, jaw: 0.3, hold: net, k: 1.4 } : { crouch: 1, abd: 0, palp: 0.5, hold: net, k: 1.2 };
      },
    },
    // too close: one long leg, straight through
    prick: {
      range: [0, 150], wind: 0.6, lock: 0.62, dur: 0.26, rec: 0.6, weight: 4,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 165, 44),
      run(m, k) {
        if (k < 0.2 || m.did) return;
        m.did = true;
        m.strike(Shape.lane(m.x, m.y, m.lungeAng, 165, 44), 1, { ang: m.lungeAng, kb: 220, stagger: 2 });
        const p = m.ahead(130);
        FX.cut(p.x, p.y, 20, cutAng(m.lungeAng), 110, 3, { c: m.team === 'ally' ? '#c8b4ff' : '#ffd4e4', dark: '#2a1428', life: 0.18 }); FX.dust(p.x, p.y, 4, m.lungeAng, { speed: 160, size: 6 });
        Sfx.play('spear', 0.8);
      },
      pose(m, st, t, x) {
        const q = x.lock ? Math.sin(x.now * 70) : 0;
        if (st === 'windup') return { tip: 0.34, roll: 0.2, fwd: -7, crouch: -2, jaw: 0.8, palp: 1, a: 1, hold: { 1: [10, 16, 48 + q], 0: [24, 22, 6], 4: [24, -20, 6] }, k: 1.5 };
        if (st === 'strike') return { tip: -0.2, roll: -0.16, yaw: 0.14, fwd: 14, crouch: 5, jaw: 0.6, a: 1, abd: 0.3, hold: { 1: [66, 3, -18], 0: [22, 26, 8], 4: [22, -24, 8] }, k: 4.6 };
        return t < 0.2 ? { tip: -0.1, fwd: 8, crouch: 3, hold: { 1: [58, 4, -20] }, k: 1.4 } : { crouch: 1, jaw: 0.3, hold: { 0: [28, 18, 2], 4: [28, -18, 2] }, k: 1.2 };
      },
    },
  },
  stop(m) { if (!m.dead && m.state !== 'air') m.z = 0; },

  pose(m, st, t, x) {
    const n = x.now, fe = m.rig.feet, own = ownPose(m, st, t, x), w = Math.sin(n * 1.7) * 2, net = { 0: [32 + w, 19, 2 + w], 4: [32 - w, -19, 2 - w] };
    if (own) return own;
    if (st === 'spawn') return t < 0.68 ? { legs: 'drop', tip: -0.6 + Math.sin(t * 7) * 0.1, yaw: Math.sin(t * 5) * 0.4, abd: 0.5, palp: 0.5, k: 3 } : { crouch: 6, abd: -0.1, jaw: 0.5, hold: net, k: 2.6 };
    if (st === 'flair') return { tip: 0.4, fwd: -5, crouch: -2, jaw: 0.7 + Math.sin(n * 22) * 0.3, palp: 1, a: 1, abd: Math.sin(n * 30) * 0.05, hold: { 0: [20, 26 + Math.sin(n * 9) * 6, 30], 4: [20, -26 - Math.sin(n * 9) * 6, 30] }, k: 1.6 };
    return fe.on
      ? { crouch: 1 + fe.bob * 0.6, tip: 0.04 + fe.bob * 0.04, abd: fe.bob * 0.06, abs: fe.sway * 0.12, palp: 0.3, hold: net, k: 1.2 }
      : { crouch: Math.sin(n * 1.5) * 1.2, tip: 0.05, abd: 0.08 + Math.sin(n * 1.5 + 0.8) * 0.07, abs: Math.sin(n * 0.8) * 0.1, palp: 0.3 + Math.sin(n * 5) * 0.2, jaw: 0.15, hold: net, k: 0.9 };
  },
});
