'use strict';
// The rest of what Eschar does in its fight: how it gets about, how it is thrown back and knocked
// down, its fire with either sword, what its wings do for moves it already had, and its scenes.
// (phase 0 keeps an action out of the viewer's lists.)

// ---------------------------------------------------------------- getting about

// Walking, in whichever way it stands: its hips lead, its shoulders turn against them, and its
// weight falls from one foot to the other. Standing, it sways where it is.
function esRoam(T) {
  const both = T.sw.silver === 'hand' && T.sw.crystal === 'hand', P = T.winged ? ES_ANGEL : both ? ES_TWIN : T.sw.silver === 'hand' ? ES_LOW : ES_TALL;
  T.walk = chase(T.walk || 0, T.pace > 24 ? 1 : 0, 7, STEP);
  if (T.winged) {
    // it would rather not touch the floor
    T.lift = chase(T.lift || 0, T.pace > 90 ? 1 : T.pace < 40 ? 0 : T.lift || 0, 5, STEP);
    if (T.lift > 0.5) { const h = esHover(T, 9), q = clamp(T.pace / 420, 0, 1); return { ...h, lean: h.lean + q * 0.4, head: 0.1 + q * 0.2, hR: { f: 2 - q * 10, s: 32, u: -18 }, hL: { f: 0 - q * 10, s: -32, u: -16 }, ry: 1.2 + q, ly: -1.2 - q }; }
    T.zGoal = 0;
    const s = esStand(T, P), b = Math.sin(T.clock * 1.1);
    return { ...s, crouch: s.crouch * 0.5, wU: ES_WING.rest.wU + b * 0.05, wF: ES_WING.rest.wF + b * 0.1, wH: ES_WING.rest.wH + Math.sin(T.clock * 1.1 - 0.5) * 0.12, hurry: 0 };
  }
  T.zGoal = 0;
  const s = esStand(T, P), w = T.walk;
  if (w < 0.03) return s;
  const { leg, over } = T.rig.feet.beat(0.08), run = clamp((T.pace - 150) / 220, 0, 1), m = (a, b) => lerp(a, b, w);
  return {
    ...s, stand: null, k: 0.9, crouch: m(s.crouch, 9 + Math.abs(leg) * 3 + run * 4), lean: m(s.lean, Math.max(0.62, P.lean) + run * 0.35 - Math.abs(over) * 0.05), shift: m(s.shift, over * 3), hips: m(s.hips, -over * 0.12),
    hyaw: m(s.hyaw, -leg * 0.22), twist: m(s.twist, P.twist * 0.6 + leg * 0.22), side: m(s.side, -over * 0.12), head: m(s.head, 0.1 + run * 0.15), tilt: m(s.tilt, -over * 0.1),
    hR: T.sw.silver === 'hand' ? { f: m(s.hR.f, -8 - leg * 3), s: 27, u: m(s.hR.u, -12) } : { f: m(s.hR.f, 10 - leg * 11), s: 23, u: m(s.hR.u, -15) },
    hL: T.sw.crystal === 'hand' ? { f: m(s.hL.f, -4 + leg * 3), s: -31, u: m(s.hL.u, 0) } : { f: m(s.hL.f, 11 + leg * 11), s: -22, u: m(s.hL.u, -14) },
  };
}

// The same action the other way round: what its right side did, its left does.
function esMirror(A, low = ES_TALL) {
  const hand = h => h && { f: h.f, s: -h.s, u: h.u }, feet = v => v && v.map(([f, s]) => [f, -s]).reverse(), neg = v => (v === undefined ? v : -v);
  const pose = p => {
    if (p === ES_LOW) return low;
    const o = { ...p };
    for (const n of ['twist', 'side', 'hyaw', 'turn', 'tilt', 'yaw', 'shift', 'hips']) if (n in o) o[n] = -o[n];
    for (const [a, b, f] of [['hR', 'hL', hand], ['wy', 'vy', neg], ['wp', 'vp', v => v], ['ry', 'ly', neg], ['rp', 'lp', v => v]]) { const x = p[a], y = p[b]; delete o[a]; delete o[b]; if (y !== undefined) o[a] = f(y); if (x !== undefined) o[b] = f(x); }
    return o;
  };
  return { ...A, phase: 0, sw: ES_C, orbR: true, keys: A.keys.map(k => ({ ...k, ...(k.st ? { st: feet(k.st) } : {}), ...(k.at ? { at: [k.at[0], -k.at[1]] } : {}), ...(k.p ? { p: pose(k.p) } : {}) })) };
}

// A move it already had, with wings. The wings move first: by: what changes in each of its keys
function esWinged(A, name, by, ev = []) {
  const p = v => (v === ES_TWIN ? { ...ES_ANGEL } : v);
  return {
    ...A, name, phase: 2, isNew: false, warn: A.warn, ev: [...A.ev, ...ev].sort((a, b) => a[0] - b[0]),
    keys: A.keys.map((k, i) => { const { st, ...rest } = k, more = by[i] || {}; return { ...rest, ...(st && !more.air ? { st } : {}), ...more, p: { ...p(k.p), ...more.p } }; }),
  };
}

// ---------------------------------------------------------------- its scenes

// The wings again, for anyone who has already seen them come: the same, with the waiting taken out.
const esShort = (() => {
  const was = ES_ACTS.change, by = -14.5, late = was.keys.filter(k => k.t >= 17.8).map(k => ({ ...k, t: k.t + by })), K = t => was.keys.find(k => Math.abs(k.t - t) < 0.01), at = (t, to, o) => ({ ...K(t), t: to, ...o });
  return {
    name: 'The wings, sooner', phase: 0, dur: 23 + by, sw: ES_B, look: 2, short: true,
    keys: [at(0, 0), at(0.5, 0.12), at(1.8, 0.4), at(3.3, 0.75, { k: 3 }), at(5.3, 1.05), at(6.4, 1.3), at(8.75, 1.65), at(9.15, 1.88, { p: { ...K(9.15).p, gR: 1, gL: 1 } }),
      at(13.9, 2.1, { k: 1.4 }), at(14.8, 2.5), at(15.2, 2.72), at(15.5, 2.9), at(16.35, 3.15), ...late],
    ev: [
      [0.42, T => { T.drop('silver', 8, 46, -0.35); T.drop('crystal', 26, -24, -0.75); }],
      [1.07, T => { T.gore(1, 60, 1.2); Cam.shake(15, 0.3); }], [1.32, T => { T.gore(1, 60, 1.4); Cam.shake(16, 0.3); }],
      [1.67, T => { T.gore(-1, 60, 1.3); Cam.shake(17, 0.3); }], [1.9, T => T.gore(-1, 60, 1.4)],
      [2.5, T => { T.whoosh(); T.fling(34, 0.8, 5); }], [2.54, T => T.fling(64, 1.1, 10)], [2.58, T => T.fling(50, 0.95, 8)],
      ...was.ev.filter(e => e[0] > 18).map(([t, f]) => [t + by, f]),
    ],
  };
})();

Object.assign(ES_ACTS, {
  roam: { name: 'Getting about', phase: 0, pose: esRoam },

  // ---- its fire, with the crystal in its other hand
  bloomC: esMirror(ES_ACTS.bloom),
  backdraftC: esMirror(ES_ACTS.backdraft),

  // ---- what its wings do for the moves it already had
  voicesW: esWinged(ES_ACTS.voices, 'Two Voices, winged', [
    { p: {} }, { w: 'high', z: 26, zin: 0.8, soft: true, air: ES_HANG }, { w: 'down', z: 0, zin: 0.1 }, { w: 'open' }, { w: 'fold' }, { w: 'wide' }, { w: 'open' }, { p: {} },
  ], [[1.0, T => T.gust(0.3)]]),
  shearsW: esWinged(ES_ACTS.shears, 'Shears, winged', [
    { p: {} }, { w: 'high', z: 14, zin: 0.8, soft: true, air: [[-12, 8, -28], [-6, -8, -30]] }, { w: 'drawn' }, { w: 'down' }, { w: 'high' }, { w: 'wide' }, { w: 'rest', p: {} },
  ], [[1.38, T => T.gust(0.35)], [2.43, T => { T.shed = 0.5; }]]),
  threshW: esWinged(ES_ACTS.thresh, 'Threshing, winged', [
    { p: {} }, { w: 'wrap' }, { w: 'dive' }, { w: 'dive' }, { w: 'dive' }, { w: 'high' }, { w: 'open' }, { w: 'rest', p: {} },
  ], [[1.17, T => { T.gust(0.4); T.shed = 1.5; }]]),

  // two passes that cross. The second way is ES_OVER from the first
  skyreap2: {
    name: 'Skyreap, crossing', phase: 2, dur: 8.8, sw: ES_B, wide: true, free: true,
    keys: [
      ...ES_ACTS.skyreap.keys.filter(k => k.t < 4),
      { t: 4.2, k: 6, tp: [-540, 0], swing: 1.3, z: 14, zin: 0.01, w: 'dive', air: [[-30, 6, -10], [-32, -6, -12]], p: {} },
      { t: 4.75, k: 6, at: [540, 0], in: 0.85, even: true, z: 10, zin: 0.4, p: {} },
      ...ES_ACTS.skyreap.keys.filter(k => k.t > 4).map(k => ({ ...k, t: k.t + 1.65 })),
    ],
    ev: [ES_ACTS.skyreap.ev[0], ...[3.12, 4.77].map(t => [t, T => { T.trail = 0.85; T.shed = 0.85; Cam.shake(16, 0.8); }]), [7.15, T => FX.dust(T.x, T.y, 10, 0, { color: '#8a7f8c' })]],
  },

  // ---- thrown back when something breaks, but not off its feet
  jar1: {
    name: 'Thrown back', phase: 1, dur: 1, sw: ES_B,
    keys: [
      { t: 0, k: 4.4, hot: 0.8, at: [-18, 0], in: 0.34, st: [[-32, 17], [-10, -18]], p: { crouch: 6, fwd: -2, lean: -0.5, twist: -0.4, hyaw: -0.1, side: 0.25, head: 0.2, turn: 0.2, tilt: -0.5, hR: { f: -6, s: 34, u: 2 }, ry: 1.9, rp: 0.2, hL: { f: -4, s: -35, u: 10 }, ly: -1.9, lp: 0.3, jaw: 1.2 } },
      { t: 0.22, k: 2, hot: 0.4, st: [[-34, 19], [-8, -19]], p: { crouch: 20, fwd: -3, lean: 0.85, twist: 0.25, side: -0.12, head: -0.25, turn: -0.2, tilt: 0.45, hR: { f: 12, s: 28, u: -20 }, ry: 1.1, rp: -0.1, hL: { f: 12, s: -29, u: -18 }, ly: -1.1, lp: -0.1, jaw: 0.4 } },
      { t: 0.6, k: 0.8, hot: 0, p: { crouch: 13, lean: 0.75, twist: 0, side: 0, tilt: 0.1, head: 0, jaw: 0.1 } },
    ],
    ev: [[0.03, T => { const h = T.rig.J.chest; for (let i = 0; i < 24; i++) T.add({ kind: 'blood', x: h.x, y: h.y, z: h.u, vx: rand(-260, 260), vy: rand(-200, 200), vz: rand(40, 320), life: 3, big: i % 3 === 0 }); }]],
  },
  jar2: {
    name: 'Thrown back, winged', phase: 2, dur: 1, sw: ES_B,
    keys: [
      { t: 0, k: 4.4, hot: 0.6, w: 'wide', at: [-22, 0], in: 0.36, st: [[-36, 16], [-12, -17]], p: { crouch: 2, fwd: -2, lean: -0.55, twist: 0.35, side: -0.25, head: 0.2, turn: -0.3, tilt: 0.45, hR: { f: -6, s: 35, u: 6 }, ry: 1.9, rp: 0.3, hL: { f: -4, s: -35, u: 2 }, ly: -1.9, lp: 0.2, jaw: 1.1, wD: 0.25 } },
      { t: 0.24, k: 1.6, hot: 0.2, w: 'fold', st: [[-36, 17], [-14, -17]], p: { crouch: 17, lean: 0.8, twist: -0.2, side: 0.1, head: -0.3, turn: 0.1, tilt: -0.3, hR: { f: 12, s: 29, u: -22 }, ry: 1, rp: -0.2, hL: { f: 12, s: -29, u: -22 }, ly: -1, lp: -0.2, jaw: 0.3, wD: -0.1 } },
      { t: 0.62, k: 0.8, w: 'rest', hot: 0, p: { crouch: 9, lean: 0.55, twist: 0, side: 0, tilt: 0, head: -0.1, jaw: 0.05, wD: 0 } },
    ],
    ev: [[0.03, T => { T.shed = 0.4; for (const s of [1, -1]) T.gore(s, 10, 0.8); }]],
  },

  // ---- knocked down. (held: how far into it, it stays until it can get up)
  down1: {
    name: 'On its hands and knees', phase: 1, dur: 2.1, sw: ES_B, held: 1,
    keys: [
      { t: 0, k: 4.4, hot: 0.9, at: [-12, 0], in: 0.2, st: [[-26, 17], [-4, -18]], p: { crouch: 4, fwd: 2, lean: -0.55, twist: 0.4, hyaw: 0, side: -0.2, head: 0.3, turn: 0.3, tilt: 0.5, hR: { f: -5, s: 34, u: 6 }, ry: 1.9, rp: 0.3, hL: { f: 0, s: -34, u: 12 }, ly: -1.9, lp: 0.4, jaw: 1.25 } },
      { t: 0.34, k: 3, hot: 0.1, st: [[-40, 13], [-34, -14]], p: { crouch: 30, fwd: 3, lean: 1.2, twist: -0.1, side: 0.08, head: -0.5, turn: -0.2, tilt: -0.45, hR: { f: 23, s: 21, u: 0 }, ry: 0.9, rp: -0.02, hL: { f: 25, s: -19, u: 0 }, ly: -1, lp: 0, jaw: 0.6 } },
      { t: 1.15, k: 0.8, hot: 0.3, p: { crouch: 24, lean: 1.05, head: -0.1, tilt: 0.2, jaw: 0.2 }, shake: 0.016 },
      { t: 1.6, k: 0.8, hot: 0, st: [[-20, 19], [-6, -18]], p: { crouch: 13, fwd: -4, lean: 0.8, twist: 0.1, side: 0, head: 0.05, turn: 0, tilt: 0, hR: { f: 10, s: 31, u: -18 }, hL: { f: 8, s: -31, u: -14 }, jaw: 0.08 } },
    ],
    ev: [[0.46, T => { Cam.shake(9, 0.3); FX.dust(T.x, T.y, 16, null, { color: '#4a3c46', speed: 260 }); for (let i = 0; i < 26; i++) T.ember(T.x + rand(-70, 70), T.y + rand(-50, 50), 6, 120); }]],
  },
  down2: {
    name: 'Down, under its wings', phase: 2, dur: 2.2, sw: ES_B, held: 1.05,
    keys: [
      { t: 0, k: 4.4, hot: 0.7, w: 'wide', at: [-14, 0], in: 0.22, st: [[-28, 16], [-6, -17]], p: { crouch: 0, fwd: 2, lean: -0.6, twist: -0.4, side: 0.2, head: 0.3, turn: -0.3, tilt: -0.5, hR: { f: -4, s: 34, u: 12 }, ry: 1.9, rp: 0.4, hL: { f: -4, s: -34, u: 6 }, ly: -1.9, lp: 0.3, jaw: 1.25, wD: -0.3 } },
      // its wings come down round it, one higher than the other
      { t: 0.36, k: 3, hot: 0, w: 'heavy', st: [[-42, 13], [-36, -14]], p: { crouch: 29, fwd: 3, lean: 1.12, twist: 0.12, side: -0.08, head: -0.5, turn: 0.2, tilt: 0.4, hR: { f: 24, s: 20, u: -1 }, ry: 0.9, rp: -0.02, hL: { f: 22, s: -21, u: -1 }, ly: -0.9, lp: 0, jaw: 0.5, furl: 0.1, wU: 0.35, wF: -0.35, wH: -0.75, wI: -1.5, wS: 0.35, wD: 0.16 } },
      { t: 1.2, k: 0.8, w: 'high', hot: 0.2, p: { crouch: 22, lean: 0.95, head: -0.1, tilt: 0, jaw: 0.15, wD: 0 }, shake: 0.014 },
      { t: 1.65, k: 0.8, w: 'rest', hot: 0, st: [[-18, 17], [-31, -17]], p: ES_ANGEL },
    ],
    ev: [[0.02, T => { T.shed = 0.8; }], [0.48, T => { Cam.shake(10, 0.3); FX.dust(T.x, T.y, 18, null, { color: '#5c4c58', speed: 300 }); for (let i = 0; i < 18; i++) T.petal(T.x + rand(-100, 100), T.y + rand(-70, 70), 5, true, true); }]],
  },

  // ---- how it arrives, for anyone who has already watched it
  arrive2: {
    name: 'It lands', phase: 0, dur: 3.1, sw: ES_S, field: 'alive', z0: 620, look: 1,
    keys: [
      { ...ES_ACTS.arrive.keys[0] }, { ...ES_ACTS.arrive.keys[1], t: 0.15 }, { ...ES_ACTS.arrive.keys[2], t: 0.51 },
      { ...ES_ACTS.arrive.keys.find(k => k.t === 7.2), t: 1.3 }, { ...ES_ACTS.arrive.keys.find(k => k.t === 8.7), t: 2.3 },
    ],
    ev: [[0.51, ES_ACTS.arrive.ev[1][1]], [1.32, ES_ACTS.arrive.ev[3][1]]],
  },
  change2: esShort,

  // ---- the last act, and the end
  turn3: {
    name: 'x', phase: 0, wings: true, dur: 3.5, sw: ES_B,
    keys: [
      { t: 0, k: 3.6, hot: 0.3, w: 'heavy', st: [[-12, 14], [12, -14]], p: { crouch: 28, fwd: -2, lean: 0.95, twist: 0.2, side: 0.12, hyaw: 0, head: -0.45, turn: 0.1, tilt: 0.35, hR: { f: 20, s: 24, u: -8 }, ry: 0.6, rp: -0.5, hL: { f: 6, s: -8, u: 0 }, ly: -0.9, lp: -0.6, jaw: 0.2 } },
      { t: 0.7, k: 0.8, hot: 0.8, w: 'fold', p: { crouch: 29, lean: 1.1, tilt: -0.35 }, shake: 0.03 },
      { t: 1.35, k: 1, hot: 1, w: 'drawn', p: { crouch: 30, lean: 1.2, tilt: 0, head: -0.5 }, shake: 0.045 },
      { t: 1.9, k: 5, hot: 1, w: 'wide', p: { crouch: 0, fwd: 6, lean: -0.55, twist: 0, side: 0, head: -0.2, turn: 0, tilt: 0, hR: { f: -2, s: 37, u: 8 }, ry: 1.1, rp: 0.5, hL: { f: -2, s: -37, u: 8 }, ly: -1.1, lp: 0.5, jaw: 1.25 }, shake: 0.02 },
      { t: 2.9, k: 0.8, hot: 0.4, w: 'rest', p: ES_ANGEL },
    ],
    ev: [
      [0.4, T => { T.suck = 1.3; T.suckC = '#ff5c90'; T.suckR = 420; }],
      [1.92, T => {
        T.gust(1); T.shed = 1.2; T.spit = 1.2;
        FX.ring(T.x, T.y, 30, 460, '#ff5c90', 0.6, 16); FX.ring(T.x, T.y, 30, 320, '#ffe6a8', 0.5, 12);
        for (let i = 0; i < 60; i++) { const a = rand(TAU), r = rand(60, 360); T.petal(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r, 5, true, i % 2 === 0); if (i % 2) T.ember(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r, 5, 200); }
      }],
    ],
  },
  duet: {
    name: 'x', phase: 0, wings: true, dur: 6, sw: ES_B, wide: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      { t: 0.2, k: 0.6, hot: 0.6, w: 'fold', st: [[-6, 17], [6, -17]], p: { crouch: 19, fwd: -2, lean: 0.95, head: -0.25, tilt: -0.3, hL: { f: 12, s: -6, u: -3 }, ly: -0.4, lp: -1.2, hR: { f: 12, s: 8, u: -5 }, ry: 0.4, rp: -1.2 }, shake: 0.03 },
      { t: 1.05, k: 2.2, hot: 1, orb: 1, w: 'high', p: { crouch: 0, fwd: 4, lean: -0.5, head: 0, tilt: 0.1, hL: { f: 4, s: -24, u: 30 }, ly: -0.5, lp: 1.2, hR: { f: 8, s: 24, u: 18 }, ry: 0.5, rp: 1.1, jaw: 0.9 } },
      // the fire first
      { t: 1.85, k: 5, orb: 0, w: 'open', p: { crouch: 25, fwd: -2, lean: 1.05, twist: 0.35, side: -0.1, hL: { f: 26, s: -10, u: -18 }, ly: 0.2, lp: -0.6, hR: { f: 0, s: 31, u: 14 }, ry: 1.2, rp: 0.8, jaw: 1.1 } },
      { t: 2.5, k: 0.9, w: 'high', p: { crouch: 12, lean: 0.1, twist: -0.2, hR: { f: 6, s: 22, u: 28 }, ry: 0.4, rp: 1.3, jaw: 0.3 } },
      // then the light
      { t: 3.35, k: 5, w: 'wide', p: { crouch: 26, lean: 1.05, twist: -0.35, side: 0.1, hR: { f: 25, s: 10, u: -16 }, ry: -0.2, rp: -0.6, hL: { f: -2, s: -32, u: 4 }, ly: -1.8, lp: 0.3, jaw: 1.1 } },
      { t: 4.1, k: 0.5, hot: 0.2, w: 'open', p: { crouch: 25, lean: 1.1, twist: 0, side: 0, jaw: 0.2 } },
      { t: 5.1, k: 0.7, hot: 0, w: 'rest', st: ES_ANGEL.stand, p: ES_ANGEL },
    ],
    ev: [
      [0.3, T => { T.suck = 0.9; T.suckC = '#ff5c90'; T.suckR = 420; }],
      [1.87, T => { esHit(T, 30, -10, 16); T.spit = 0.6; }],
      [2.4, T => { T.bloomFire(8, 420 * T.bloomK, 0.5, 0.44); Cam.shake(16, 0.4); }],
      [2.45, T => { for (let i = 0; i < 8; i++) T.light('petal', T.x, T.y, T.dir + i / 8 * TAU, 420 * T.bloomK, 0.44, 1.25, 34); }],
      [3.38, T => { esHit(T, 30, 10, 12); FX.ring(T.x, T.y, 20, 150, '#ffe6a8', 0.4, 12); }],
      [3.7, T => { Cam.shake(18, 0.5); T.shed = 0.7; }],
    ],
  },
  ending: {
    name: 'x', phase: 0, wings: true, dur: 15.4, sw: ES_B, look: 1,
    keys: [
      { t: 0, k: 4.4, hot: 1, w: 'wide', st: [[-16, 15], [6, -16]], p: { crouch: 0, fwd: 2, lean: -0.6, twist: -0.4, side: 0.2, hyaw: 0, head: 0.3, turn: -0.2, tilt: -0.5, hR: { f: -2, s: 34, u: 10 }, ry: 1.4, rp: 0.4, hL: { f: -2, s: -34, u: 6 }, ly: -1.4, lp: 0.3, jaw: 1.25 } },
      // its swords slide out of its hands, and it goes down on one knee
      { t: 0.9, k: 1.2, hot: 0.2, w: 'high', p: { crouch: 14, lean: 0.3, twist: 0, side: 0, turn: 0, tilt: 0.1, head: -0.1, hR: { f: 8, s: 30, u: -18 }, hL: { f: 8, s: -30, u: -18 }, jaw: 0.3 } },
      { t: 1.5, k: 2.4, sw: ES_0, hot: 0, w: 'heavy', st: [[-13, 11], [15, -12]], p: { crouch: 24, fwd: -2, lean: 0.85, head: -0.35, hR: { f: 4, s: 26, u: -22 }, hL: { f: 14, s: -18, u: -24 }, jaw: 0.1 } },
      { t: 3.0, k: 0.35, w: 'rest', p: { lean: 0.62, head: -0.3, tilt: 0.16 } },
      { t: 4.9, k: 0.32, p: { lean: 0.5, head: 0.04, tilt: 0.3, turn: -0.12 } },
      // the same hand, held out again. For a long time it doesn't dare
      { t: 6.0, k: 0.28, p: { hL: { f: 27, s: -15, u: -8 } } },
      { t: 7.5, k: 0.14, p: { head: -0.1, tilt: 0.12 }, shake: 0.008 },
      { t: 8.4, k: 0.24, p: { lean: 0.56, hL: { f: 34, s: -15, u: -9 } } },
      { t: 10.4, k: 0.3, w: 'open', p: { lean: 0.44, head: -0.24, tilt: 0.34 } },
      { t: 12.2, k: 0.25, p: { lean: 0.36, head: 0.1, tilt: 0.1 } },
    ],
    ev: [
      [1.52, T => { T.drop('silver', 6, 44, -0.35); T.drop('crystal', 22, -46, -0.75); }],
      [1.75, T => { Cam.shake(9, 0.3); FX.dust(T.x, T.y, 14, 0, { color: '#5c4c58' }); for (let i = 0; i < 26; i++) T.petal(T.x + rand(-110, 110), T.y + rand(-80, 80), 5, true, true); }],
      [3.3, T => { T.last = { f: 61, s: -14, t: 0, lit: false, up: 0 }; }],
    ],
  },
});
