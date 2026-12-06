'use strict';
// Gallows Yard: the hands who worked for the twins. The Hookman and the Prentice.

// Who the Hookman drags you to: the biggest one on his side near him (or himself, if he is alone).
function yardHeft(m) {
  const list = m.team === 'foe' ? G.enemies : G.allies;
  let best = null, most = 0;
  for (const e of list) {
    if (e === m || e.dead || e.hidden || dist(e, m) > 460) continue;
    if ((e.maxHp || 0) > most) { most = e.maxHp; best = e; }
  }
  return best || m;
}
const PRENTICE = { stuckK: 1.35 };   // how much harder he is hit while his chopper is stuck
// his right hand (or about where it will be, before he has first been drawn)
const yardHand = m => (m.rig.J ? m.rig.J.aR[2] : { x: m.x + Math.cos(m.ang) * 6, y: m.y + Math.sin(m.ang) * 6, u: 30 });
const yardDrags = t => !t.isBoss && !(t.def && (t.def.rooted || t.def.heavy));

// A hemp rope from a to b, sagging: the strands turn as it goes.
function hempRope(a, b, sag, R) {
  const n = Math.max(4, Math.round(Math.hypot(b.x - a.x, b.y - a.y, b.u - a.u) * 0.8));
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = M.mix(a, b, t);
    p.u -= Math.sin(Math.PI * t) * sag;
    if (p.u < MO.floor + 0.6) p.u = MO.floor + 0.6;
    M.dot(p, R[i % 3 === 0 ? 2 : i % 3 === 1 ? 4 : 3], 2.2);
  }
}

// ---------------------------------------------------------------- the Hookman

// A long, stooped docker of the yard in a tarred coat, a sack over his head with two holes cut in it,
// a coil of rope across his chest, and a gaff hook on the end of it. His arms hang past his knees.
KITS.hookman = {
  name: 'Hookman', gate: 'Gallows Yard',
  box: [92, 96, 66], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.hookman.spec, x, y, a),
  spec: {
    hip: 23, spine: 15.5, neckF: 2.2, neckU: 1.8, headF: 1.4, headU: 3.6, shW: 5.6, shU: -0.6, hipW: 2.4, stance: 3.6,
    thigh: 12.4, shin: 12.8, upper: 11.4, fore: 12, lieH: 5, bob: 0.7, sway: 0.14, rate: 13, level: 0.8,
    gait: { stride: 22, ext: 0.06, duty: 0.6, lift: 2.6 },
    pose: { ...BRUTE_POSE, lean: 0.34, head: 0.1, hR: { f: 4, s: 7, u: -17 }, hL: { f: 3, s: -7, u: -16 } },
  },
  pal: {
    tar: [['#07060a', '#131018', '#221c24', '#352c34', '#4e4448', '#706460'], 'veil', 4],
    hemp: [['#1c1208', '#3a2a14', '#64492a', '#94744a', '#c4a676', '#ecdcae'], 'bone', 2],
    flesh: [['#0b0d0f', '#1c2224', '#343c3a', '#545e56', '#7c8676', '#acb49c'], 'body', 3],
    sack: [['#130d07', '#2c2012', '#4c3a20', '#725c36', '#9c8654', '#c8b482'], 'veil', 3],
    iron: [['#08090c', '#1a1e24', '#323a42', '#56626a', '#8a9698', '#d0dad4', '#ffffff'], 'iron', 2],
    void: [['#020203', '#060507', '#0c0a0c'], 'body', 9],
  },
  light: { eye: '#ffe48a', glow: '#e0a030', hot: '#fff4c0' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // long thin legs, wound with rope at the shins, bare bony feet
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.4, 1.2);
      M.mass(hp, kn, 3.2, 2.4, 'tar', 0.5); M.ball(kn, 2.3, 'tar', 0.6);
      M.mass(kn, an, 2.2, 1.7, 'tar', 0.5);
      for (let q = 0; q < 3; q++) { const p = M.mix(kn, an, 0.45 + q * 0.17); M.mass(M.add(p, b.U, 0.5), M.add(p, b.U, -0.5), 2.3 - q * 0.15, 2.3 - q * 0.15, 'hemp'); }
      M.mass(an, toe, 1.6, 1.1, 'flesh'); M.ball(M.add(toe, b.F, 0.4), 0.9, 'flesh');
    }
    // the coat: thin over the hips, then two long tarred tails that drag behind his knees
    M.mass(m.at(O, 0, -1.6, 1), m.at(O, 0, 1.6, 1), 4, 4, 'tar', 0.5);
    for (const sd of [-1, 1]) {
      let last = null;
      for (let q = 0; q < 4; q++) {
        const t = q / 3, p = m.at(O, -1.5 - t * 1.4, sd * (3 + t * 1.6), 2 - t * 2), z = M.add(p, { x: drag.x * 7 * t * t + M.wave(q + sd, 0.32) * t * 0.7, y: drag.y * 7 * t * t, u: -17 * t });
        z.u = Math.max(MO.floor + 1, z.u);
        const r = [M.add(z, b.F, -3.2), M.add(z, b.F, 2.6)];
        if (last) M.poly([last[0], last[1], r[1], r[0]], 'tar', { b: sd > 0 ? [0.1, -0.04, -0.12, 0.04] : [-0.04, 0.1, 0.04, -0.12] });
        last = r;
      }
    }
    // a narrow chest, the spine showing through the coat
    M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 3.8, 4.2, 'tar', 0.5);
    M.mass(c.at(belly, 0.3, 0, 1), c.at(chest, 0.2, 0, -0.4), 4.4, 5.2, 'tar', 0.6);
    for (let q = 0; q < 4; q++) M.ball(c.at(chest, -4.4, 0, -4 + q * 2), 1, 'flesh');
    M.mass(c.at(chest, -0.4, -2, 2.6), c.at(chest, -0.4, 2, 2.6), 3.6, 3.6, 'tar', 0.6);
    // the coil across him, left shoulder to right hip
    for (let s = 0; s < 3; s++) {
      const A = c.at(chest, 1.6 + s * 0.4, -4.4, 3.4 - s * 0.8), B = c.at(belly, 2.4 + s * 0.4, 4, -2.4 - s * 0.8);
      M.mass(A, M.mix(A, B, 0.5), 1.25, 1.25, 'hemp'); M.mass(M.mix(A, B, 0.5), B, 1.25, 1.25, 'hemp');
    }
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L);
      M.ball(sh, 2.8, 'tar', 0.6); M.mass(sh, M.mix(sh, el, 0.7), 2.4, 2, 'tar', 0.5);
      M.mass(M.mix(sh, el, 0.62), M.mix(sh, el, 0.8), 2.3, 2.3, 'hemp');
      M.mass(M.mix(sh, el, 0.75), el, 1.6, 1.5, 'flesh'); M.ball(el, 1.6, 'flesh');
      M.mass(el, ha, 1.4, 1.2, 'flesh'); M.ball(ha, 1.9, 'flesh');
      for (let q = 0; q < 3; q++) M.horn(M.add(ha, M.norm(M.sub(ha, el)), 1), M.norm(M.add(M.sub(ha, el), b.S, (q - 1) * 3 * sd)), b.U, 3.2, 0.6, 'flesh', 2);
    }
    // the sack over his head, tied at the throat, its ear of loose cloth flopping
    M.mass(h.at(head, -0.4, 0, -2.4), h.at(head, 0, 0, 2.6), 4.4, 4.6, 'sack', 0.6);
    M.ball(h.at(head, -0.8, 0, 3.8), 3.6, 'sack', 0.6);
    M.horn(h.at(head, -1.8, 1.6, 4.8), M.norm(M.add(M.add(h.U, h.F, -1.6), h.S, 1.2)), M.add(h.F, h.U, -0.6), 3 + M.wave(2, 0.6) * 0.3, 1.8, 'sack', 2);
    M.mass(h.at(head, -0.2, -3.6, -4.6), h.at(head, -0.2, 3.6, -4.6), 1.1, 1.1, 'hemp');

    // the rope from his left hand to his right, then the gaff on its last length
    const [, , hL] = J.aL.map(M.L), [, , hR] = J.aR.map(M.L), hook = f.m.hook;
    hempRope(hL, hR, 6, R.hemp);
    const drop = { x: hR.x + drag.x * 4 + M.wave(3, 0.35) * 0.8, y: hR.y + drag.y * 4, u: hR.u - 10 };
    const hk = hook ? M.L(hook) : drop, far = Math.hypot(hk.x - hR.x, hk.y - hR.y, hk.u - hR.u), dir = M.norm(M.sub(hk, hR));
    f.m.paid = !!hook && far > 58;
    if (!f.m.paid) { hempRope(hR, hk, hook ? Math.max(0, 4 - far * 0.08) : 0, R.hemp); KITS.acolyte.drawHook(M, hk, hook ? dir : { x: 0, y: 0, u: -1 }, R.iron, b); }
    M.flush();

    // the cut holes, and the light behind them
    if (M.face(h.F) > -0.2) {
      for (const sd of [-1, 1]) { const p = h.at(head, 4.2, sd * 1.6, 0.4); M.dot(p, R.void[0], 2.6); if (f.m.lit !== 0) M.eye(p, h.F, 1, sd > 0 ? 2.2 : 1.7, sd > 0 ? 0.5 : 0.3); }
      if (f.m.lit !== 0) M.glow(h.at(head, 3.4, 0, 0.4), 5, 0.22 + M.wave(1, 0.7) * 0.05, K.C.glow);
      M.line(h.at(head, 4.4, -1.8, -2.4), h.at(head, 4.4, 1.6, -2.6), R.sack[1], 1.6, true);
    }
  },

  // the rope and the gaff when they are a long way out, over the floor
  over(m, ctx, J) {
    const hk = m.m.hook;
    if (!hk || !m.m.paid || m.dead) return;
    const C = kitColors(m.kit, G.settings.style, m.team === 'ally').R, Rh = C.hemp, Ri = C.iron, L = PixLayer.begin(ctx), h = J.aR[2], o = J.root, S = ART_S;
    const a = { x: scrX(o.x, o.y) * S + (h.x - o.x) * S, y: scrY(o.x, o.y, o.u) * S + (h.y - o.y) * S * m.kit.tilt - (h.u - o.u) * S };
    const b = { x: scrX(hk.x, hk.y) * S, y: scrY(hk.x, hk.y, hk.u) * S }, len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(6, Math.round(len));
    const dx = (b.x - a.x) / (len || 1), dy = (b.y - a.y) / (len || 1), sag = Math.max(0, 10 - len * 0.04), px = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, X = Math.round(lerp(a.x, b.x, t)), Y = Math.round(lerp(a.y, b.y, t) + Math.sin(Math.PI * t) * sag);
      px.push([X, Y, Rh[i % 3 === 0 ? 2 : i % 3 === 1 ? 4 : 3]]);
    }
    const sd = dx < 0 ? -1 : 1, at = (x, y) => [Math.round(b.x + dx * x + dy * y * sd), Math.round(b.y + dy * x - dx * y * sd)];
    let last = at(0, 0);
    const line = (q, col, w) => { const k = Math.max(1, Math.abs(q[0] - last[0]), Math.abs(q[1] - last[1])); for (let i = 0; i <= k; i++) { const X = Math.round(lerp(last[0], q[0], i / k)), Y = Math.round(lerp(last[1], q[1], i / k)); px.push([X, Y, col]); if (w) px.push([X, Y + 1, Ri[3]]); } last = q; };
    line(at(4, 0), Ri[4], true);
    for (let i = 1; i <= 8; i++) { const q = i / 8 * 4; line(at(4 + Math.sin(q) * 4.4, 4.2 - Math.cos(q) * 4.2), Ri[5], i < 7); }
    line(at(1.4, 5.4), Ri[5], false);
    for (const [X, Y] of px) { L.row(X - 1, Y, 3, SIL); L.dot(X, Y - 1, SIL); L.dot(X, Y + 1, SIL); }
    for (const [X, Y, col] of px) L.dot(X, Y, col);
    L.end();
  },
};

// He keeps a rope's length off, swings the gaff underarm, and throws. What it catches he drags, not to
// himself, but to the biggest thing on his side. The hit is small; where you end up is the danger.
Object.assign(KITS.hookman, {
  body: 'brute',
  def: { hp: 175, r: 20, s: 1.4, speed: 138, dmg: 11, xp: 34, soul: 0.16, grit: 2 },
  roam: { near: 200, far: 300, circle: 0.45, back: 0.8, face: true }, turn: 4.6, turnAim: 8, spawnT: 0.9, fallT: 0.9, flairT: 1.6,
  gore: ['#fff2c8', '#c8a060', '#241a10'], hue: ['#e0b060', '#fff2c8', '#1a1208'],
  voice: { tell: 'twLoop', attack: 'twThrow', yelp: 'gurgle', die: 'groan' },
  step(m, ft) { if (Math.random() < 0.3) FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 5, life: 0.3 }); },
  init(m) { m.m.hook = null; },

  moves: {
    // underarm, twice, and then out along the floor
    gaff: {
      range: [110, 340], wind: 0.95, lock: 0.7, dur: 0.95, rec: 0.7, weight: 4, len: 340,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 340, 44),
      start(m) { m.whirl = 0; m.caught = null; },
      aim(m, k, dt) {
        m.whirl += dt * (7 + k * 6);
        const h = yardHand(m), sw = Math.sin(m.whirl) * (0.7 + k * 0.6), r = 14 + k * 8;
        m.m.hook = { x: h.x + Math.cos(m.ang) * Math.sin(sw) * r, y: h.y + Math.sin(m.ang) * Math.sin(sw) * r, u: Math.max(4, h.u - Math.cos(sw) * r) };
        if (Math.floor(m.whirl / Math.PI) !== Math.floor((m.whirl - dt * 13) / Math.PI)) Sfx.play('twRope', 0.4 + k * 0.4);
      },
      go(m) { m.reach = 0; m.caught = null; m.m.to = null; m.pull = 170; },
      run(m, k, dt) {
        const out = k < 0.34, h = yardHand(m), t = m.caught;
        if (t && !t.dead) {
          // a short, hard haul: sideways, to whoever is biggest
          const D = m.m.to && !m.m.to.dead ? m.m.to : m, gap = dist(t, D) - (D.r || 20) - (t.r || 20) - 22;
          if (m.pull > 0 && gap > 0 && yardDrags(t)) {
            const a = angTo(t, D), v = Math.min(640, gap * 8 + 120);
            t.kx = Math.cos(a) * v; t.ky = Math.sin(a) * v; m.pull -= v * dt;
            if (Math.random() < dt * 40) FX.dust(t.x, t.y, 1, a + Math.PI, { speed: 90, size: 6 });
            if (Math.random() < dt * 6) Sfx.play('twDrag');
          }
          m.m.hook = { x: t.x, y: t.y, u: 24 };
          return;
        }
        m.reach = out ? 340 * easeOut(k / 0.34) : Math.min(m.reach, 340 * (1 - smooth((k - 0.34) / 0.66)));
        const p = m.ahead(Math.max(30, m.reach));
        m.m.hook = { x: p.x, y: p.y, u: lerp(h.u, out ? 14 : 4, Math.min(1, m.reach / 80)) };
        if (out) m.strike(Shape.lane(m.x, m.y, m.lungeAng, m.reach, 44), 0.8, { kb: 40, on: v => { if (v === G.player && v.coatSlip && v.coatSlip()) return; m.caught = m.caught || v; m.m.to = yardHeft(m); Sfx.play('twHookHale'); FX.cut(v.x, v.y, 30, rand(TAU), 90, 3, { c: m.hue[0], dark: m.hue[2], life: 0.2 }); } });
        else if (Math.random() < dt * 30) FX.dust(p.x, p.y, 1, m.lungeAng + Math.PI, { speed: 60, size: 4 });
        if (out && k + dt / this.dur >= 0.34 && !m.caught) Sfx.play('twHookStone');
      },
      end(m) { m.m.hook = null; m.caught = null; m.m.to = null; },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 60) * 0.02 : 0;
        if (st === 'windup') { const s = Math.sin(m.whirl || 0); return { crouch: 3.5, fwd: -1, lean: 0.3 + sh, twist: 0.4 - s * 0.25, side: 0.06, head: 0.05, turn: -0.1, hR: hnd(2 + s * 7, 9, -12 + Math.abs(s) * 3), hL: hnd(6, -6, -10), gnd: [[-7, 5], [7, -4]], k: t < 0.12 ? 1 : 2 }; }
        if (st === 'strike') return x.k < 0.34 || !m.caught
          ? { crouch: 4, fwd: 4, lean: 0.55, twist: -0.5, head: 0.1, hR: hnd(18, 2, 2), hL: hnd(2, -9, -9), gnd: [[-10, 5], [10, -4]], k: 3.4 }
          : { crouch: 6, fwd: -3, lean: 0.06, twist: 0.8 + Math.sin(x.k * 30) * 0.1, side: 0.12, head: -0.05, turn: -0.3, hR: hnd(-2, 13, -6), hL: hnd(6, 4, -6), gnd: [[-8, 6], [8, -5]], k: 2.4 };
        return keyPose(t / m.move.rec, [[0, { crouch: 4, fwd: -2, lean: 0.32, twist: 0.4, head: -0.1, hR: hnd(4, 9, -10), hL: hnd(7, -2, -9), k: 1.6 }], [0.45, { lean: 0.34, twist: 0.1, k: 1 }]]);
      },
    },
    // close in, the hook in his fist, raked across
    rip: {
      range: [0, 120], wind: 0.55, lock: 0.6, dur: 0.3, rec: 0.65, weight: 3, cry: 'twLash',
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.8, 128),
      aim(m) { const h = yardHand(m); m.m.hook = { x: h.x + Math.cos(m.ang) * 3, y: h.y + Math.sin(m.ang) * 3, u: h.u - 3 }; },
      run(m, k, dt) {
        const h = yardHand(m);
        m.m.hook = { x: h.x + Math.cos(m.ang) * 3, y: h.y + Math.sin(m.ang) * 3, u: h.u - 3 };
        if (k < 0.3) { m.go(320, dt); return; }
        if (m.did) return;
        m.did = true;
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 30, r: 104, a0: 1, a1: -1, tilt: 0.12, w: 12, sweep: 0.07, life: 0.15, cols: edgeCols(m, ['#140c06', '#6a4a24', '#d8b070', '#fff4d0']) });
        Sfx.play('twSwing', 0.6);
        m.strike(this.shape(m), 1, { kb: 220, stagger: 1, on: () => Sfx.play('twHookHale') });
      },
      end(m) { m.m.hook = null; },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 3, lean: 0.3, twist: 0.4, hR: hnd(2, 12, -6), hL: hnd(8, -5, -8), k: 1 }], [0.4, { crouch: 6, fwd: -2, lean: 0.36, twist: 1, side: 0.12, turn: -0.4, hR: hnd(-4, 15, 2), hL: hnd(9, -3, -6), gnd: [[-7, 5], [7, -4]], k: 1.2 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 6, fwd: 2, lean: 0.4, twist: 0.6, hR: hnd(8, 14, 0), hL: hnd(8, -4, -7), gnd: [[-8, 5], [8, -4]], k: 2 }], [0.35, { crouch: 6, fwd: 6, lean: 0.55, twist: -0.85, side: -0.14, turn: 0.4, hR: hnd(10, -14, -4), hL: hnd(-2, -10, -8), gnd: [[-10, 5], [10, -4]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 4, lean: 0.5, twist: -0.8, side: -0.12, hR: hnd(9, -12, -7), hL: hnd(-1, -9, -10), k: 1.2 }], [0.5, { crouch: 1, lean: 0.34, k: 0.9 }]]);
      },
    },
  },
  stop(m) { m.m.hook = null; m.caught = null; },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.4), own = ownPose(m, st, t, x);
    if (own) return own;
    if (st === 'spawn') { const e = x.ease(0.1, 0.85); return { crouch: 9 * (1 - e), lean: 0.7 - 0.36 * e, head: -0.4 + 0.5 * e, hR: hnd(6, 7, -18 + 4 * (1 - e)), hL: hnd(5, -7, -18 + 4 * (1 - e)), k: t < 0.1 ? 6 : 1.4 }; }
    // lets out a length of rope and winds it back in, hand over hand
    if (st === 'flair') { const r = Math.sin(t * 9); return { crouch: 1, lean: 0.28, twist: 0.2, head: 0.15, turn: -0.2, hR: hnd(7 + r * 3, 5, -6 + r * 2), hL: hnd(7 - r * 3, -3, -6 - r * 2), k: 1.6 }; }
    return fe.on
      ? { crouch: 1 + Math.max(0, fe.bob) * 0.6, lean: 0.36 + fe.bob * 0.03, twist: leg * 0.14, side: over * 0.05, head: 0.1, hR: hnd(4 - leg * 4, 7, -17), hL: hnd(3 + leg * 4, -7, -16), k: 1 }
      : { crouch: 1, lean: 0.34 + br * 0.02, side: Math.sin(x.now * 0.9) * 0.03, turn: Math.sin(x.now * 0.5) * 0.14, head: 0.1 + br * 0.02, hR: hnd(4, 7 + br * 0.3, -17 + br * 0.4), hL: hnd(3, -7, -16 - br * 0.4), k: 0.8 };
  },
  onDie(m) { m.m.hook = null; },
  deadStep(m, D, was) {
    m.m.lit = D.t > 0.5 ? 0 : 1;
    if (D.kind === 'crumple' && was < 0.8 && D.t >= 0.8) { Sfx.play('thud', 1.2); FX.dust(m.x, m.y, 5, null, { speed: 110, size: 6 }); }
  },
});

// ---------------------------------------------------------------- the Prentice

// The headsman's boy: short, broad, in a leather apron and a cowl too big for him, with a butcher's
// chopper as long as his arm. He only knows one real stroke, and he puts everything into it.
KITS.prentice = {
  name: 'Prentice', gate: 'Gallows Yard',
  box: [70, 76, 40], tilt: 0.5,
  rig: (x, y, a) => new Brute(KITS.prentice.spec, x, y, a),
  spec: {
    hip: 15.5, spine: 14, neckF: 1.4, neckU: 1.4, headF: 0.8, headU: 3.6, shW: 8.4, shU: 0.4, hipW: 4.2, stance: 5.6,
    thigh: 8.2, shin: 8, upper: 8.2, fore: 8.6, lieH: 7, bob: 1, sway: 0.12, rate: 15, level: 0.85,
    gait: { stride: 15, ext: 0.08, duty: 0.62, lift: 3 },
    pose: { ...BRUTE_POSE, crouch: 1.5, lean: 0.26, hR: { f: 5, s: 9, u: -8 }, hL: { f: 6, s: -8, u: -8 }, wy: 0.4, wp: -0.3 },
  },
  pal: {
    wool: [['#100606', '#260e0c', '#401a14', '#5e2a1e', '#84422c', '#a8623e'], 'veil', 4],
    leather: [['#0c0806', '#1e1410', '#36241a', '#563a26', '#7c5636', '#a87c50'], 'body', 3],
    flesh: [['#0c0d0e', '#1e2222', '#383c38', '#5a5e54', '#848674', '#b2b29a'], 'body', 3],
    steel: [['#0a0c0e', '#20262a', '#3e484c', '#6a7676', '#a8b2aa', '#e8eee0', '#ffffff'], 'iron', 2],
    rust: [['#140804', '#3a160a', '#6c2c12', '#a4501e', '#d27e3a'], 'body', 2],
    wood: [['#120a06', '#2a1a10', '#46301c', '#684a2c', '#906a40'], 'body', 2],
    void: [['#020202', '#060404', '#0c0808'], 'body', 9],
  },
  light: { eye: '#ffc890', glow: '#d06a30', hot: '#ffe4c0' },

  paint(M, J, K, f) {
    const R = K.R, b = M.fr(J, 'b'), m = M.fr(J, 'm'), c = M.fr(J, 'c'), h = M.fr(J, 'h');
    const O = M.L(J.O), belly = M.L(J.belly), chest = M.L(J.chest), head = M.L(J.head), drag = M.D(J.drag);
    // short thick legs in wool, heavy boots
    for (let i = 0; i < 2; i++) {
      const [hp, kn, an] = J['l' + i].map(M.L), toe = toeAt(an, b, 4.2, 1.8);
      M.mass(hp, kn, 4.2, 3.4, 'wool', 0.5); M.mass(kn, M.mix(kn, an, 0.4), 3.2, 3, 'wool', 0.5);
      M.mass(M.mix(kn, an, 0.35), an, 3.4, 3, 'leather'); M.mass(an, toe, 3, 2.3, 'leather'); M.ball(M.add(toe, b.F, 0.5), 1.6, 'leather');
    }
    // a barrel of a body
    M.mass(m.at(O, 0, -2, 1), m.at(O, 0, 2, 1), 5.4, 5.4, 'wool', 0.5);
    M.mass(m.at(O, 0, 0, 3), m.at(belly, 0, 0, 0), 6, 6.6, 'wool', 0.5);
    M.mass(c.at(belly, 0, 0, 1), c.at(chest, 0, 0, -0.5), 6.6, 6.8, 'wool', 0.6);
    // the apron, bib to shin, stiff with old stains, and its ties behind
    {
      let last = null;
      for (let q = 0; q < 5; q++) {
        const t = q / 4, p = q < 2 ? c.at(chest, 6.4 - q * 0.4, 0, 2 - q * 5) : m.at(O, 5.8, 0, 2 - (q - 2) * 6.5), z = q < 3 ? p : M.add(p, { x: drag.x * 3 * t, y: drag.y * 3 * t, u: 0 }), w = q < 2 ? 3.6 + q : 5.4;
        z.u = Math.max(MO.floor + 2, z.u);
        const r = [M.add(z, b.S, -w), M.add(z, b.S, w)];
        if (last) M.poly([last[0], last[1], r[1], r[0]], 'leather', { b: [0.06, -0.06, -0.08, 0.04] });
        last = r;
      }
      M.mass(m.at(belly, 0, -6.8, 0), m.at(belly, 0, 6.8, 0), 1.2, 1.2, 'leather');
      for (const sd of [-1, 1]) M.rod(c.at(chest, 5.4, sd * 3.4, 2.6), c.at(chest, -1, sd * 4.8, 4.4), 'leather', 0.6, 1);
    }
    for (const [k, sd] of [['R', 1], ['L', -1]]) {
      const [sh, el, ha] = J['a' + k].map(M.L);
      M.ball(sh, 4.4, 'wool', 0.6); M.mass(sh, M.mix(sh, el, 0.6), 3.6, 3.2, 'wool', 0.5);
      M.mass(M.mix(sh, el, 0.55), el, 3, 2.8, 'flesh'); M.ball(el, 2.8, 'flesh');
      M.mass(el, ha, 2.8, 2.5, 'flesh'); M.mass(M.mix(el, ha, 0.6), M.mix(el, ha, 0.9), 2.9, 2.9, 'leather');
      M.ball(ha, 2.6, 'leather');
    }
    // the face: heavy-jawed, grey, under a cowl that hangs down his back
    M.mass(h.at(head, 0.6, 0, -2.6), h.at(head, 0.6, 0, 1.6), 3.6, 3.8, 'flesh');
    M.mass(h.at(head, 1.4, -1.6, -3.4), h.at(head, 1.4, 1.6, -3.4), 2.2, 2.2, 'flesh');
    M.mass(h.at(head, -1.4, 0, -1), h.at(head, -0.8, 0, 3.6), 4.8, 4.8, 'wool', 0.6);
    for (const sd of [-1, 1]) M.mass(h.at(head, 0.6, sd * 4, 2), h.at(head, -0.4, sd * 4.4, -4), 1.6, 2.4, 'wool', 0.6);
    M.mass(h.at(head, -3, 0, 2), M.add(c.at(chest, -6, 0, 0), { x: drag.x * 4, y: drag.y * 4, u: 0 }), 4.2, 2.6, 'wool', 0.6);

    KITS.prentice.chopper(M, J, b, f.m.stuck);
    M.flush();
    if (M.face(h.F) > -0.15) {
      if (f.m.lit !== 0) for (const sd of [-1, 1]) M.eye(h.at(head, 4, sd * 1.5, 0.4), h.F, 1, 1.7, 0.35);
      M.line(h.at(head, 4.2, -1.4, -2.2), h.at(head, 4.2, 1.4, -2.2), R.flesh[1], 1.4, true);
    }
    for (let i = 0; i < 4; i++) M.dot(m.at(O, 6.2, -3 + M.rnd(i, 0) * 6, -2 - i * 2.4), R.rust[i % 2 ? 1 : 2], 2.4);
  },

  // a broad square chopper on a short haft. stuck: the edge is in the floor
  chopper(M, J, b, stuck) {
    const ha = M.L(J.aR[2]), d = M.norm(M.D(J.w)), s0 = M.cross(d, Math.abs(d.u) > 0.9 ? b.F : { x: 0, y: 0, u: 1 }), s = M.norm(s0), n = M.norm(M.cross(d, s));
    const at = (x, y = 0) => M.add(M.add(ha, d, x), n, y);
    M.mass(at(-4), at(9), 1, 1, 'wood'); M.ball(at(-4.6), 1.3, 'rust');
    // the blade hangs below the haft's line, its edge along n
    const back = -1.2, edge = -9.5, p0 = 7, p1 = 22;
    M.poly([at(p0, back), at(p1, back - 0.6), at(p1 + 0.6, edge), at(p0, edge + 1.6)], 'steel', { b: 0.06 });
    M.mass(at(p0, back), at(p1, back - 0.6), 0.9, 0.9, 'rust');
    M.mass(at(p0 + 0.4, edge + 1.4), at(p1 + 0.4, edge), 0.6, 0.6, 'steel', 1.6);
    M.ball(at(p0 + 3, back - 2), 0.9, 'void');
    if (stuck) for (let i = 0; i < 3; i++) M.dot(at(p0 + 4 + i * 5, edge - 0.4), '#3a3028', 2);   // grit where it bit in
  },
};

// Slow, and mostly harmless, until he lifts the chopper over his head. Then step aside, because it goes
// into the floor and sticks there, and he can't do anything until he has worked it free.
Object.assign(KITS.prentice, {
  body: 'brute',
  def: { hp: 240, r: 21, s: 1.3, speed: 128, dmg: 14, xp: 38, soul: 0.16, grit: 3 },
  roam: { near: 70, far: 130, circle: 0.35, back: 0.3, face: true }, turn: 4, turnAim: 6, spawnT: 0.85, fallT: 1, flairT: 1.4,
  gore: ['#ffe4c0', '#c05a2a', '#2a120a'], hue: ['#d06a30', '#ffe4c0', '#200a04'],
  voice: { tell: 'twLift', attack: 'swingHeavy', yelp: 'growl', die: 'fallen' },
  step(m, ft) { if (Math.random() < 0.5) FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 5, life: 0.3 }); },
  stuck: m => m.state === 'recover' && m.mv === 'chop' && m.t < 1.25,
  init(m) { m.m.stuck = false; },
  tick(m) { m.m.stuck = KITS.prentice.stuck(m); },
  // while the chopper is stuck, everything hits him harder
  guard(m, dmg, src, opts) {
    if (!m.m.stuck || m.m.inGuard) return null;
    m.m.inGuard = true;
    const r = m.takeHit(dmg * PRENTICE.stuckK, src, opts);
    m.m.inGuard = false;
    return r || 'hit';
  },

  moves: {
    // a quick hack, across and down, without much behind it
    hack: {
      range: [0, 110], wind: 0.5, lock: 0.55, dur: 0.26, rec: 0.55, weight: 3,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.6, 118),
      run(m, k, dt) {
        if (k < 0.3) { m.go(260, dt); return; }
        if (m.did) return;
        m.did = true;
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 26, r: 98, a0: 0.9, a1: -0.8, tilt: -0.3, w: 13, sweep: 0.06, life: 0.15, cols: edgeCols(m, ['#140806', '#6a3a20', '#d8946a', '#fff0d8']) });
        Sfx.play('twSwing', 0.3);
        m.strike(this.shape(m), 0.8, { kb: 180 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return keyPose(x.k, [[0, { crouch: 2, lean: 0.3, twist: 0.3, hR: hnd(4, 10, -4), wy: 0.6, wp: 0.4, hL: hnd(8, -6, -6), k: 1 }], [0.4, { crouch: 4, fwd: -2, lean: 0.2, twist: 0.8, side: 0.1, turn: -0.3, hR: hnd(-1, 10, 8), wy: 1.6, wp: 1.4, hL: hnd(8, -4, -4), gnd: [[-6, 6], [6, -5]], k: 1.2 }]]);
        if (st === 'strike') return keyPose(x.k, [[0, { crouch: 4, fwd: 1, lean: 0.3, twist: 0.6, hR: hnd(4, 11, 7), wy: 1.2, wp: 1.1, hL: hnd(8, -4, -4), gnd: [[-6, 6], [6, -5]], k: 2 }], [0.3, { crouch: 5, fwd: 4, lean: 0.55, twist: -0.6, side: -0.1, turn: 0.3, hR: hnd(12, -6, -4), wy: -0.9, wp: -0.6, hL: hnd(4, -10, -6), gnd: [[-8, 6], [8, -5]], k: 4 }]]);
        return keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 3, lean: 0.5, twist: -0.6, hR: hnd(11, -6, -6), wy: -0.9, wp: -0.7, hL: hnd(4, -9, -7), k: 1.3 }], [0.5, { crouch: 2, lean: 0.28, k: 0.9 }]]);
      },
    },
    // both hands, over the top, everything he has. It sticks.
    chop: {
      range: [0, 160], wind: 1.15, lock: 0.78, dur: 0.24, rec: 1.7, weight: 3, cry: 'twLift',
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 165, 66),
      run(m, k, dt) {
        if (k < 0.4) { m.go(240, dt); return; }
        if (m.did) return;
        m.did = true;
        const p = m.ahead(108), al = m.team === 'ally';
        m.strike(this.shape(m), 1.6, { kb: 300, stagger: 3, tier: 3 });
        Sfx.play('twAxeStone'); Sfx.play('twStuck'); Cam.shake(6, 0.2);
        FX.crack(p.x, p.y, 62); FX.ring(p.x, p.y, 8, 70, al ? '#8a6cff' : '#e09060', 0.3, 5);
        for (const d of [40, 80, 130, 160]) FX.dust(m.x + Math.cos(m.lungeAng) * d, m.y + Math.sin(m.lungeAng) * d, 2, m.lungeAng, { speed: 160, size: 7 });
        FX.bitBurst(p.x, p.y, 4, 14, { speed: 260, up: 300, life: 0.6, cols: ['#e8dcc8', '#9a8c78', '#4a4038'] });
      },
      pose(m, st, t, x) {
        const sh = x.lock ? Math.sin(x.now * 64) * 0.015 : 0;
        if (st === 'windup') return keyPose(x.k, [
          [0, { crouch: 4, lean: 0.4, twist: 0.3, head: 0, hR: hnd(4, 7, -6), wy: 0.6, wp: 0, hL: hnd(5, 2, -7), k: 1 }],
          [0.3, { crouch: 1, fwd: -2, lean: -0.1 + sh, twist: 0.2, head: 0.2, turn: -0.2, hR: hnd(-1, 4, 13), wy: 0.2, wp: 2, hL: hnd(0, 0, 11), gnd: [[-6, 6], [6, -5]], k: 0.9 }],
          [0.75, { crouch: 0, fwd: -3, lean: -0.24 + sh, twist: 0.22 + sh, head: 0.25, turn: -0.25, hR: hnd(-4, 3, 15), wy: 0.1, wp: 2.5, hL: hnd(-3, -1, 13), gnd: [[-6, 6], [6, -5]], k: 1.1 }]]);
        if (st === 'strike') return keyPose(x.k, [
          [0, { crouch: 2, fwd: 3, lean: 0.4, twist: 0, head: 0, hR: hnd(14, 3, 9), wy: 0, wp: 0.9, hL: hnd(12, -1, 8), gnd: [[8, 6], [-8, -5]], k: 4 }],
          [0.4, { crouch: 8, fwd: 6, lean: 1, twist: -0.1, head: 0.15, hR: hnd(14, 2, 1), wy: 0, wp: -0.9, hL: hnd(12, -2, 1), gnd: [[9, 6], [-8, -5]], k: 4.6 }]]);
        // stuck: it won't come; a heave, another; then it comes and he staggers back with it
        return keyPose(t / m.move.rec, [
          [0, { crouch: 8, fwd: 6, lean: 1, twist: -0.1, head: 0.1, hR: hnd(14, 2, 1), wy: 0, wp: -0.9, hL: hnd(12, -2, 1), gnd: [[9, 6], [-8, -5]], k: 1.5 }],
          [0.22, { crouch: 6, fwd: 2, lean: 0.72, twist: 0.1, head: -0.15, hR: hnd(13, 2, 2), wy: 0, wp: -0.9, hL: hnd(11, -2, 2), gnd: [[9, 6], [-8, -5]], k: 2 }],
          [0.36, { crouch: 8, fwd: 5, lean: 0.98, twist: -0.12, hR: hnd(14, 2, 1), wy: 0, wp: -0.9, hL: hnd(12, -2, 1), gnd: [[9, 6], [-8, -5]], k: 1.6 }],
          [0.52, { crouch: 5, fwd: 1, lean: 0.62, twist: 0.2, head: -0.2, hR: hnd(12, 3, 2), wy: 0, wp: -0.8, hL: hnd(10, -1, 2), gnd: [[9, 6], [-8, -5]], k: 2.2 }],
          [0.74, { crouch: 2, fwd: -4, lean: -0.05, twist: 0.3, head: 0.1, hR: hnd(6, 8, 2), wy: 0.3, wp: 1, hL: hnd(7, -3, -4), k: 1.6 }],
          [0.88, { crouch: 2, lean: 0.26, k: 1 }]]);
      },
    },
    // a shoulder, all his weight behind it
    shove: {
      range: [0, 140], wind: 0.45, lock: 0.5, dur: 0.3, rec: 0.55, weight: 2,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 150, 62),
      run(m, k, dt) {
        m.go(600 * (1 - k), dt);
        m.strike(Shape.lane(m.sx, m.sy, m.lungeAng, 150 * Math.min(1, 0.4 + k * 0.9), 62), 0.7, { kb: 380, stagger: 1.5, on: () => Sfx.play('thud', 1.4) });
        if (Math.random() < dt * 50) FX.dust(m.x, m.y, 1, m.lungeAng + Math.PI, { speed: 120, size: 6 });
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { crouch: 5, fwd: -3, lean: 0.3, twist: -0.6, side: -0.06, turn: 0.4, hR: hnd(2, 10, -5), wy: 0.8, wp: -0.2, hL: hnd(6, -8, -2), gnd: [[8, 6], [-7, -5]], k: 1 };
        if (st === 'strike') return { crouch: 6, fwd: 6, lean: 0.7, twist: -0.5, side: -0.08, turn: 0.3, hR: hnd(0, 11, -6), wy: 1, wp: -0.3, hL: hnd(10, -6, 0), gnd: [[-10, 6], [10, -5]], k: 3.4 };
        return keyPose(t / m.move.rec, [[0, { crouch: 5, fwd: 4, lean: 0.55, twist: -0.4, hR: hnd(1, 11, -6), wy: 0.9, wp: -0.3, hL: hnd(9, -6, -2), k: 1.3 }], [0.5, { crouch: 2, lean: 0.26, k: 1 }]]);
      },
    },
  },

  pose(m, st, t, x) {
    const fe = m.rig.feet, { leg, over } = fe.beat(), br = Math.sin(x.now * 1.8), own = ownPose(m, st, t, x);
    if (own) return own;
    const rest = { hR: hnd(5, 9, -8), wy: 1.1, wp: -0.15, hL: hnd(6, -8, -8 + br * 0.3) };
    if (st === 'spawn') return keyPose(t, [
      [0, { crouch: 8, lean: 0.6, head: -0.4, hR: hnd(8, 8, -6), wy: 0.2, wp: -1.2, hL: hnd(8, -6, -6), gnd: [[-6, 5], [6, -5]], k: 5 }],
      [0.5, { crouch: 1.5, lean: 0.26, ...rest, k: 1 }]]);
    // tests the edge with his thumb
    if (st === 'flair') return { crouch: 2, lean: 0.34, head: 0.3, turn: 0.2, hR: hnd(9, 4, -2), wy: -1.2, wp: 0.3, hL: hnd(10, 0, -1 + Math.sin(t * 14) * 0.8), k: 1.4 };
    return fe.on
      ? { crouch: 1.5 + Math.max(0, fe.bob), lean: 0.28 + fe.bob * 0.04, twist: leg * 0.16, side: over * 0.06, hR: hnd(5 - leg * 2, 9, -8), wy: 1.1, wp: -0.15, hL: hnd(6 + leg * 2, -8, -8), k: 1.1 }
      : { crouch: 1.5, lean: 0.26 + br * 0.02, turn: Math.sin(x.now * 0.7) * 0.1, ...rest, k: 0.8 };
  },
  deadStep(m, D, was) {
    m.m.lit = D.t > 0.6 ? 0 : 1;
    if (D.kind === 'crumple' && was < 0.85 && D.t >= 0.85) { Sfx.play('thud', 1.4); FX.dust(m.x, m.y, 6, null, { speed: 130, size: 7 }); }
  },
});
