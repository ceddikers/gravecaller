'use strict';
// The rest of Eschar's moves. They work like the ones in eschar-acts.js.

// A line of crystal through a point, f forward and s right of where the move began.
const esSeam = (T, f, s, a, len, hold, shard) => { const l = len * (shard ? 1 : T.iceLen); T.seam(f - Math.cos(a) * l * ART_S / 2, s - Math.sin(a) * l * ART_S / 2, a, len, hold, shard); };
const esLine = (T, f, s, a, len, w) => esLane(T, f - Math.cos(a) * len * ART_S / 2, s - Math.sin(a) * len * ART_S / 2, a, len, w);
// Scatter's shards, from its right round to its left
const ES_FAN = [0.95, 0.475, 0, -0.475, -0.95].map(a => [18 + Math.cos(a) * 112, Math.sin(a) * 112]);
const ES_RIME = [[112, 0, 0.8], [112, 0, -0.8], [112, 0, Math.PI / 2]];
const ES_WHIRL = [44, 104, 164];

Object.assign(ES_ACTS, {
  // ---- silver: it turns its back on you, and the cut comes out of the turn
  turned: {
    name: 'Silver: Turned Away', phase: 1, isNew: true, dur: 4, sw: ES_S, back: 90,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // its whole body goes round, and the blade goes out of sight in front of it
      { t: 0.2, k: 0.7, hot: 0.3, st: [[6, -12], [-8, 13]], p: { crouch: 15, fwd: -2, yaw: 2.55, lean: 0.62, twist: 0.35, hyaw: 0, side: 0.15, head: 0.05, turn: 0.3, tilt: 0, hR: { f: 15, s: 6, u: -12 }, ry: -0.15, rp: -0.1, hL: { f: 14, s: -20, u: -22 }, jaw: 0.05 } },
      // only its head comes back to look at you
      { t: 0.85, k: 3, hot: 0.8, p: { turn: 1.05, tilt: -0.55, head: 0.15, lean: 0.7 } },
      { t: 1.12, k: 0.6, p: { crouch: 22, twist: 0.6, lean: 0.8 }, shake: 0.012 },
      { t: 1.3, k: 1.4, hot: 1, at: [26, 0], in: 0.16, st: [[34, 6], [4, -10]], p: { crouch: 19, yaw: 1.3, lean: 0.5, twist: 0.5, hyaw: -0.3, turn: 0.2, tilt: -0.1, hR: { f: 14, s: 20, u: -10 } } },
      { t: 1.45, k: 3.6, hot: 1, at: [92, 0], in: 0.2, st: [[112, 12], [66, -14]], p: { crouch: 20, fwd: 9, yaw: 0, lean: 0.7, twist: -0.6, hyaw: -0.3, side: 0, head: 0.15, turn: 0.3, tilt: 0.1, hR: { f: 31, s: 19, u: -7 }, ry: 0, rp: -0.02, hL: { f: -15, s: -27, u: 6 }, jaw: 0.8 } },
      { t: 2.05, k: 0.5, hot: 0.2, p: { crouch: 22, lean: 0.95, jaw: 0.1 } },
      { t: 2.95, k: 0.6, hot: 0, st: [[84, 14], [104, -13]], p: ES_LOW },
    ],
    warn: [[0.3, 1.52, T => esLane(T, 8, 0, 0, 470, 104)]],
    ev: [
      [0.87, T => T.glint(T.rig.J.head, '#9fc4ff')],
      [1.5, T => { esSlash(T, 'silver', { z: 62, a0: 2.2, a1: -0.12, tilt: 0.08, r: 225, w: 46 }); Cam.shake(15, 0.35); for (let i = 1; i < 9; i++) { const p = T.spot(80 + i * 18, 0); FX.dust(p.x, p.y, 2, T.dir, { color: '#4a3c46', speed: 260 }); } }],
    ],
  },

  // ---- crystal: what it leaves in the air or the floor breaks in order
  scatter: {
    name: 'Crystal: Scatter', phase: 1, isNew: true, dur: 5.4, sw: ES_C,
    keys: [
      { t: 0, k: 0.8, st: [[10, 15], [-10, -16]], p: ES_TALL },
      { t: 0.2, k: 0.7, hot: 0.4, st: [[14, 13], [-14, -15]], p: { crouch: 10, fwd: -6, lean: -0.15, twist: -1.05, hyaw: -0.4, side: -0.3, head: 0, turn: 0.8, tilt: 0.35, hL: { f: -10, s: -30, u: 4 }, ly: -2.5, lp: 0.2, hR: { f: 20, s: 14, u: 4 } } },
      // the swing throws the edge off its own blade
      { t: 1.15, k: 5, hot: 0.8, p: { crouch: 14, fwd: 6, lean: 0.5, twist: 0.95, hyaw: 0.3, side: 0.25, turn: -0.4, tilt: -0.2, hL: { f: 24, s: 9, u: 1 }, ly: 1.2, lp: 0.1, hR: { f: -14, s: 24, u: 2 }, jaw: 0.6 } },
      // then it points at them, one after another
      { t: 1.8, k: 0.8, hot: 0.5, p: { crouch: 8, fwd: 0, lean: 0.25, twist: 0.5, hyaw: 0.1, side: 0.1, turn: 0.4, tilt: -0.4, hL: { f: -4, s: -29, u: 6 }, ly: -1.9, lp: 0.5, hR: { f: 24, s: 26, u: 8 }, jaw: 0.1 } },
      { t: 2.5, flow: 1, hot: 1, p: { twist: -0.5, hyaw: -0.2, side: -0.15, turn: -0.3, tilt: 0.35, hR: { f: 32, s: -6, u: 8 } } },
      { t: 4.05, k: 2.6, p: { crouch: 13, lean: 0.4, hR: { f: 18, s: 6, u: 0 }, jaw: 0.5 } },
      { t: 4.4, k: 0.5, hot: 0, st: [[10, 15], [-10, -16]], p: ES_TALL },
    ],
    warn: [[0.3, 1.2, T => { const p = T.spot(8, 0); return Shape.cone(p.x, p.y, T.dir, 2.2, 245); }], ...ES_FAN.map((q, i) => [1.3, 2.6 + i * 0.34, T => { const p = T.spot(...q); return Shape.circle(p.x, p.y, 96); }])],
    ev: [
      [1.17, T => { esSlash(T, 'crystal', { z: 74, a0: -1.6, a1: 1.5, tilt: -0.1, r: 240 }); Cam.shake(8, 0.2); }],
      [1.25, T => { T.flecks(16); ES_FAN.forEach(([f, s], i) => esSeam(T, f, s, 1.2, 62, 1.35 + i * 0.34, true)); }],
      ...ES_FAN.map((q, i) => [2.6 + i * 0.34, T => { T.pop(0); Cam.shake(8, 0.18); }]),
    ],
  },
  rime: {
    name: 'Crystal: Rime', phase: 1, isNew: true, dur: 5.9, sw: ES_C,
    keys: [
      { t: 0, k: 0.8, st: [[10, 15], [-10, -16]], p: ES_TALL },
      { t: 0.2, k: 0.8, hot: 0.4, at: [-6, -30], in: 0.6, st: [[-4, -12], [-14, -46]], p: { crouch: 13, fwd: -5, lean: 0.1, twist: -1.0, hyaw: -0.35, side: -0.25, head: 0, turn: 0.8, tilt: 0.3, hL: { f: -11, s: -24, u: 20 }, vy: -2.3, vp: 0.8, hR: { f: 23, s: 8, u: 0 } } },
      // three cuts, and it's somewhere else for each one
      { t: 1.0, k: 5, hot: 0.8, at: [26, 38], in: 0.26, st: [[16, 56], [46, 24]], p: { crouch: 18, fwd: 5, lean: 0.7, twist: 1.0, hyaw: 0.35, side: 0.35, turn: -0.5, tilt: -0.2, hL: { f: 21, s: 10, u: -15 }, vy: 0.8, vp: 0.2, hR: { f: -14, s: 25, u: 4 }, jaw: 0.4 } },
      { t: 1.3, k: 1, p: { crouch: 21, twist: 1.1 } },
      { t: 1.75, k: 5, at: [42, -36], in: 0.26, st: [[62, -18], [32, -54]], p: { crouch: 7, lean: 0, twist: -1.0, hyaw: -0.3, side: -0.35, turn: 0.5, tilt: 0.3, hL: { f: 5, s: -29, u: 21 }, vy: -0.9, vp: 0.9, hR: { f: 17, s: 15, u: -8 } } },
      { t: 2.05, k: 1, p: { crouch: 10, twist: -1.1, lean: -0.15 } },
      { t: 2.5, k: 5, at: [8, 0], in: 0.28, st: [[0, 18], [22, -16]], p: { crouch: 24, fwd: 4, lean: 0.9, twist: 0.5, hyaw: 0.2, side: 0.1, turn: -0.2, tilt: 0, hL: { f: 28, s: -4, u: -16 }, vy: 0.2, vp: -0.1, hR: { f: -12, s: 28, u: 6 }, jaw: 0.6 } },
      // it stays down, with its head on one side, and listens to them break
      { t: 2.95, k: 0.7, hot: 1, p: { crouch: 20, lean: 0.6, tilt: -0.7, turn: 0.3, jaw: 0.05 } },
      { t: 4.5, k: 0.5, hot: 0, st: [[18, 15], [-2, -16]], p: ES_TALL },
    ],
    warn: [
      [0.3, 1.06, T => { const p = T.spot(26, 38); return Shape.cone(p.x, p.y, T.dir - 0.35, 1.9, 235); }],
      [1.1, 1.81, T => { const p = T.spot(42, -36); return Shape.cone(p.x, p.y, T.dir + 0.35, 1.9, 235); }],
      [1.85, 2.56, T => esLane(T, 10, 0, 0, 290, 96)],
      ...ES_RIME.map((q, i) => [1.06 + i * 0.75, 3.3 + i * 0.42, T => esLine(T, ...q, 370, 84)]),
    ],
    ev: [
      [1.03, T => { esSlash(T, 'crystal', { a0: -1.4, a1: 1.5, tilt: -0.6, r: 215 }); T.flecks(8); esSeam(T, ...ES_RIME[0], 370, 2.27); }],
      [1.78, T => { esSlash(T, 'crystal', { a0: 1.4, a1: -1.5, tilt: -0.6, r: 215 }); T.flecks(8); esSeam(T, ...ES_RIME[1], 370, 1.94); }],
      [2.53, T => { esSlash(T, 'crystal', { a0: 0.5, a1: -0.5, tilt: -1.2, r: 230 }); esHit(T, 100, 0, 10); T.flecks(8); esSeam(T, ...ES_RIME[2], 370, 1.61); }],
      ...[0, 1, 2].map(i => [3.3 + i * 0.42, T => { T.pop(0); Cam.shake(12, 0.25); }]),
    ],
  },

  // ---- both swords
  voices: {
    name: 'Both: Two Voices', phase: 1, isNew: true, dur: 5.2, sw: ES_B, back: 40,
    keys: [
      { t: 0, k: 0.8, st: [[4, 18], [1, -18]], p: ES_TWIN },
      { t: 0.2, k: 0.65, hot: 0.4, st: [[-12, 16], [12, -14]], p: { crouch: 6, fwd: -4, lean: -0.45, twist: 0.35, hyaw: 0.1, side: 0.1, head: 0, turn: -0.2, tilt: 0.1, hR: { f: 0, s: 18, u: 30 }, wy: 0, wp: 2.2, hL: { f: 4, s: -32, u: -4 }, ly: -2.1, lp: 0.3, jaw: 0.2 } },
      // the silver says it
      { t: 1.08, k: 5, hot: 0.8, at: [26, 0], in: 0.18, st: [[38, 14], [10, -15]], p: { crouch: 24, fwd: 5, lean: 1.05, twist: -0.35, hyaw: -0.2, side: -0.1, head: 0.1, turn: 0.2, hR: { f: 26, s: 4, u: -18 }, ry: 0, rp: -0.12, hL: { f: -8, s: -26, u: 26 }, vy: -0.6, vp: 2, jaw: 0.7 } },
      // the crystal says it again, along the same line
      { t: 1.72, k: 5, at: [38, 0], in: 0.16, st: [[26, 16], [56, -13]], p: { crouch: 20, lean: 0.95, twist: 0.35, hyaw: 0.25, side: 0.1, turn: -0.2, hL: { f: 27, s: -4, u: -14 }, ly: 0, lp: -0.1, hR: { f: 0, s: 34, u: -12 }, ry: 1.9, rp: 0 } },
      { t: 2.0, k: 0.8, hot: 0.6, p: { crouch: 25, fwd: -3, twist: 0.9, hyaw: 0.4, side: 0.2, turn: -0.6, hR: { f: -14, s: 28, u: -4 }, ry: 2.6, rp: 0.05, hL: { f: 14, s: -24, u: -4 }, ly: -0.8, lp: 0.2, jaw: 0.2 } },
      // and while it still hangs there, the silver comes round
      { t: 2.6, k: 5, hot: 1, p: { crouch: 18, fwd: 6, lean: 0.7, twist: -1.1, hyaw: -0.4, side: -0.2, turn: 0.6, hR: { f: 24, s: -2, u: -8 }, ry: -1.0, rp: 0.02, hL: { f: -13, s: -27, u: 6 }, ly: -2.2, lp: 0.3, jaw: 0.8 } },
      { t: 3.15, k: 0.5, hot: 0.2, p: { crouch: 21, lean: 0.85, jaw: 0.1 } },
      { t: 4.1, k: 0.6, hot: 0, st: [[42, 18], [39, -18]], p: ES_TWIN },
    ],
    warn: [[0.3, 1.14, T => esLane(T, 20, 0, 0, 380, 110)], [1.14, 1.78, T => esLane(T, 20, 0, 0, 380, 110)], [1.85, 2.66, T => { const p = T.spot(38, 0); return Shape.cone(p.x, p.y, T.dir, 2.8, 265); }], [1.78, 3.5, T => esLane(T, 70, 0, 0, 420, 100)]],
    ev: [
      [1.11, T => { esSlash(T, 'silver', { a0: 0.35, a1: -0.35, tilt: 1.35, r: 265, w: 66 }); esHit(T, 100, 0, 15); }],
      [1.75, T => { esSlash(T, 'crystal', { a0: -0.35, a1: 0.35, tilt: -1.35, r: 265 }); T.flecks(10); T.seam(70, 0, 0, 420, 1.75); }],
      [2.63, T => { esSlash(T, 'silver', { z: 50, a0: 1.7, a1: -1.7, tilt: 0.06, r: 260, w: 70 }); Cam.shake(12, 0.3); }],
      [3.5, T => { T.pop(0); Cam.shake(14, 0.3); }],
    ],
  },
  thresh: {
    name: 'Both: Threshing', phase: 1, isNew: true, dur: 5, sw: ES_B, back: 90,
    keys: [
      { t: 0, k: 0.8, st: [[4, 18], [1, -18]], p: ES_TWIN },
      { t: 0.2, k: 0.6, hot: 0.5, st: [[-12, 15], [10, -16]], p: { crouch: 22, fwd: -5, lean: 0.7, twist: 1.2, hyaw: 0.45, side: 0.2, head: 0.1, turn: -0.9, tilt: -0.3, hR: { f: -14, s: 28, u: 2 }, ry: 2.5, rp: 0.1, hL: { f: 16, s: -14, u: -4 }, ly: 1.4, lp: 0.1, jaw: 0.2 } },
      // three turns, each one nearer, with both blades straight out
      { t: 1.15, flow: 1, hot: 1, at: [ES_WHIRL[0], 0], in: 0.5, even: true, z: 9, zin: 0.25, air: [[-7, 9, -33], [9, -8, -31]], p: { crouch: 8, fwd: 0, yaw: -6.28, lean: 0.35, twist: 0, hyaw: 0, side: 0.1, turn: -0.4, hR: { f: 4, s: 37, u: -2 }, ry: 1.55, rp: -0.02, hL: { f: 4, s: -37, u: 3 }, ly: -1.55, lp: 0.08, jaw: 0.9 } },
      { t: 1.8, flow: 1, at: [ES_WHIRL[1], 0], in: 0.55, even: true, p: { yaw: -12.57, side: -0.1 } },
      { t: 2.4, flow: 1, at: [ES_WHIRL[2], 0], in: 0.5, even: true, p: { yaw: -18.85, side: 0.1 } },
      // too heavy to stop: the swords go into the floor, and drag it round to its knees
      { t: 2.94, k: 2, hot: 0.4, z: 0, zin: 0.26, st: [[180, 17], [150, -15]], p: { crouch: 25, fwd: 4, lean: 1.0, twist: -0.4, side: -0.15, head: 0.1, turn: 0, hR: { f: 24, s: 16, u: -14 }, ry: 0.5, rp: -0.45, hL: { f: 20, s: -24, u: -14 }, ly: -0.5, lp: -0.45, jaw: 0.5 } },
      { t: 3.3, k: 0.4, hot: 0, p: { lean: 1.15, head: -0.1 } },
      { t: 4.2, k: 0.6, st: [[168, 18], [165, -18]], p: ES_TWIN },
    ],
    warn: [[0.3, 1.5, 0], [1.0, 2.12, 1], [1.6, 2.72, 2]].map(([a, b, i]) => [a, b, T => { const p = T.spot(ES_WHIRL[i], 0); return Shape.circle(p.x, p.y, 205); }]),
    ev: [
      ...[1.5, 2.12, 2.72].map((t, i) => [t, T => { esSlash(T, 'silver', { z: 60, a0: 2.9, a1: -0.2, tilt: 0.05, r: 215 }); esSlash(T, 'crystal', { z: 70, a0: -0.2, a1: -3.2, tilt: 0.05, r: 215 }); Cam.shake(9 + i * 3, 0.25); FX.dust(T.x, T.y, 10, null, { color: '#4a3c46', speed: 300 }); }]),
      [3.2, T => { esHit(T, 210, 24, 14); esHit(T, 210, -24, 4); }],
    ],
  },

  // ---- demonic energy
  backdraft: {
    name: 'Backdraft', phase: 1, isNew: true, dur: 5, sw: ES_S,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // it breathes in, and the fire comes to it from all over the field
      { t: 0.2, k: 0.5, hot: 0.5, st: [[-4, 18], [4, -18]], p: { crouch: 12, fwd: 2, lean: 0.05, twist: 0, hyaw: 0, side: 0, head: 0, turn: 0, tilt: 0.25, hR: { f: -2, s: 34, u: -6 }, ry: 2, rp: 0, hL: { f: 4, s: -35, u: 4 }, jaw: 1.2 } },
      { t: 1.0, k: 0.45, hot: 1, p: { crouch: 6, fwd: 8, lean: -0.62, head: 0.1, tilt: -0.2, hL: { f: -2, s: -35, u: 12 } }, shake: 0.012 },
      // then it holds it
      { t: 1.95, k: 2.2, p: { crouch: 9, lean: -0.72, jaw: 0.05, tilt: 0 } },
      { t: 2.35, k: 5, p: { crouch: 21, fwd: -8, lean: 0.92, head: 0.5, tilt: 0.1, hR: { f: -14, s: 30, u: 4 }, ry: 2.6, rp: 0.3, hL: { f: 18, s: -24, u: -22 }, jaw: 1.25 } },
      { t: 2.55, k: 0.6, p: { twist: 0.12 }, shake: 0.03 },
      { t: 3.4, k: 0.5, hot: 0.1, p: { crouch: 24, lean: 1.1, head: 0, jaw: 0.4, twist: 0 } },
      { t: 4.2, k: 0.6, hot: 0, st: [[-9, 14], [11, -13]], p: ES_LOW },
    ],
    warn: [[0.5, 2.42, T => { const p = T.spot(10, 0); return Shape.cone(p.x, p.y, T.dir, 2.0, 440); }]],
    ev: [
      [0.35, T => { T.suck = 1.6; T.suckC = '#ff5c90'; T.suckR = 520; }],
      [2.4, T => { const p = T.spot(10, 0); T.bloomFire(1, 440, 0, 2, { x: p.x, y: p.y, wall: true }); Cam.shake(20, 0.7); T.spit = 1; }],
    ],
  },

  // ---- phase 2: the wings move first, and the rest is carried
  gale: {
    name: 'Gale Step', phase: 2, isNew: true, dur: 5.2, sw: ES_B, wide: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      { t: 0.15, k: 0.9, w: 'high', p: { crouch: 17, fwd: 2, lean: 0.75, head: 0.1 } },
      // one beat throws it back out of reach
      { t: 0.75, k: 5, hot: 0.5, w: 'down', at: [-130, 0], in: 0.5, z: 30, zin: 0.3, air: [[14, 6, -32], [8, -7, -35]], p: { crouch: 0, lean: 0.55, head: 0.1, hR: { f: 14, s: 30, u: -14 }, hL: { f: 14, s: -30, u: -14 } } },
      { t: 1.3, k: 0.8, w: 'high', hot: 1, air: [[-8, 6, -30], [-14, -6, -28]], p: { lean: 0.95, hR: { f: -14, s: 31, u: 5 }, ry: 2.4, rp: 0.3, hL: { f: -14, s: -31, u: 5 }, ly: -2.4, lp: 0.3 } },
      // and the next one throws it straight back in
      { t: 1.95, k: 5, w: 'dive', at: [104, 0], in: 0.32, z: 16, zin: 0.3, air: [[-14, 7, -24], [-20, -7, -22]], p: { lean: 1.2, head: 0.6, hR: { f: 6, s: 36, u: 2 }, ry: 1.45, rp: 0.1, hL: { f: 6, s: -36, u: 2 }, ly: -1.45, lp: 0.1, jaw: 1 } },
      { t: 2.28, k: 5, z: 0, zin: 0.1, st: [[120, 15], [92, -15]], w: 'high', p: { crouch: 21, fwd: 4, lean: 0.72, head: 0.25, hR: { f: 27, s: 5, u: -6 }, ry: -0.6, rp: 0, hL: { f: 27, s: -5, u: -2 }, ly: 0.6, lp: 0.05, jaw: 0.5 } },
      { t: 3.1, k: 0.6, hot: 0.2, w: 'fold', p: { crouch: 17, lean: 0.85, jaw: 0.1 } },
      { t: 4.1, k: 0.6, hot: 0, st: [[110, 17], [97, -17]], p: ES_ANGEL },
    ],
    warn: [[1.2, 2.32, T => esLane(T, -130, 0, 0, 446, 130)], [1.2, 2.34, T => { const p = T.spot(96, 0); return Shape.cone(p.x, p.y, T.dir, 1.7, 300); }]],
    ev: [
      [0.77, T => T.gust(0.6)], [1.97, T => T.gust(0.35)],
      [2.31, T => { esSlash(T, 'silver', { z: 62, a0: 1.5, a1: -0.25, tilt: 0.12, r: 258 }); esSlash(T, 'crystal', { z: 78, a0: -1.5, a1: 0.25, tilt: -0.12, r: 258 }); esHit(T, 140, 0, 17); T.shed = 0.5; }],
    ],
  },
  white: {
    name: 'White Bloom', phase: 2, isNew: true, dur: 6.2, sw: ES_B, wide: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      // the same claws, in the same wound, but this time what comes out is light
      { t: 0.2, k: 0.6, hot: 0.4, w: 'fold', p: { crouch: 17, fwd: -2, lean: 0.85, head: -0.2, tilt: 0.3, hL: { f: 12, s: -6, u: -3 }, ly: -0.4, lp: -1.2, hR: { f: 12, s: 8, u: -5 }, ry: 0.4, rp: -1.2 } },
      { t: 1.0, k: 2, hot: 1, w: 'high', p: { crouch: 0, fwd: 4, lean: -0.45, head: 0, tilt: -0.1, hL: { f: 8, s: -22, u: 27 }, ly: -0.5, lp: 1.2, hR: { f: 8, s: 22, u: 27 }, ry: 0.5, rp: 1.2, jaw: 0.5 } },
      { t: 1.75, k: 5, w: 'wide', p: { crouch: 25, fwd: -2, lean: 0.95, head: -0.1, hL: { f: 22, s: -18, u: -10 }, ly: -0.3, lp: -0.8, hR: { f: 22, s: 18, u: -10 }, ry: 0.3, rp: -0.8, jaw: 0.6 } },
      { t: 2.4, k: 0.5, w: 'open', p: { crouch: 22, head: -0.2, jaw: 0.1 } },
      { t: 4.3, k: 0.6, hot: 0.2, p: { lean: 0.7, crouch: 20 } },
      { t: 5.3, k: 0.6, hot: 0, st: ES_ANGEL.stand, p: ES_ANGEL },
    ],
    warn: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [1.2 + i * 0.1, 2.45 + i * 0.24, T => { const p = T.spot(0, 0); return Shape.cone(p.x, p.y, T.dir + (i - 3.5) / 8 * TAU, 0.75, 400); }]),
    ev: [
      [0.3, T => { T.suck = 1; T.suckC = '#ffe6a8'; T.suckR = 300; }],
      [1.78, T => { esHit(T, 34, 0, 16); FX.ring(T.x, T.y, 20, 150, '#ffe6a8', 0.4, 12); }],
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [1.8 + i * 0.12, T => T.light('petal', T.x, T.y, T.dir + (i - 3.5) / 8 * TAU, 400 * T.bloomK, 0.75, 0.65 + i * 0.12, 54)]),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [2.45 + i * 0.24, () => Cam.shake(7, 0.2)]),
    ],
  },
  descent: {
    name: 'Fall from Grace', phase: 2, isNew: true, dur: 6.6, sw: ES_B, wide: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      { t: 0.15, k: 0.8, w: 'high', p: { crouch: 20, fwd: -2, lean: 0.8 } },
      { t: 0.75, k: 5, w: 'down', hot: 0.5, z: 105, zin: 0.75, air: ES_HANG, p: { crouch: 0, lean: 0.1, head: 0.1, hR: { f: 2, s: 26, u: -22 }, hL: { f: 2, s: -26, u: -22 } } },
      // at the top it lets its wings go, and for a moment it just hangs there
      { t: 1.5, k: 0.7, hot: 1, w: 'open', z: 112, zin: 0.8, soft: true, p: { lean: -0.35, head: 0.1, hR: { f: 4, s: 24, u: 27 }, ry: 0.3, rp: 1.3, hL: { f: 4, s: -24, u: 27 }, ly: -0.3, lp: 1.3, jaw: 0.3 } },
      { t: 2.2, k: 2.4, w: 'dive', at: [40, 0], in: 0.3, air: [[-20, 6, -24], [-24, -6, -22]], p: { lean: 1.0, head: 0.2, hR: { f: 25, s: 12, u: -4 }, ry: 0.15, rp: -1.1, hL: { f: 25, s: -12, u: -4 }, ly: -0.15, lp: -1.1, jaw: 1 } },
      { t: 2.45, k: 5, at: [96, 0], in: 0.2, z: 0, zin: 0.2, p: {} },
      { t: 2.65, k: 5, st: [[92, 17], [84, -16]], w: 'high', p: { crouch: 26, fwd: 2, lean: 0.95, head: 0, hR: { f: 24, s: 15, u: -10 }, ry: 0.35, rp: -1.0, hL: { f: 24, s: -15, u: -10 }, ly: -0.35, lp: -1.0 } },
      { t: 3.15, k: 0.4, hot: 0.8, w: 'open', p: { head: -0.35, jaw: 0.1 } },
      // its swords are in deep, and take some pulling
      { t: 4.3, k: 1.4, hot: 0.2, p: { crouch: 20, lean: 0.7, head: 0 }, shake: 0.02 },
      { t: 5.0, k: 1.2, hot: 0, st: [[102, 17], [89, -17]], w: 'rest', p: ES_ANGEL },
    ],
    warn: [[1.2, 2.67, T => { const p = T.spot(106, 0); return Shape.circle(p.x, p.y, 175); }], ...[0, 1, 2, 3].map(i => [1.7, 3.6, T => esLane(T, 106, 0, Math.PI / 4 + i * Math.PI / 2, 480, 92)])],
    ev: [
      [0.77, T => { T.gust(0.6); T.shed = 0.6; }],
      [2.66, T => { esHit(T, 112, 0, 24); const p = T.spot(106, 0); FX.ring(p.x, p.y, 20, 175, '#f2e0c8', 0.4, 12); T.shed = 1; for (let i = 0; i < 4; i++) T.light('lane', p.x, p.y, T.dir + Math.PI / 4 + i * Math.PI / 2, 480, 92, 0.93, 58); }],
      // the light comes up out of the cuts in the floor, in a cross
      [3.6, () => Cam.shake(17, 0.4)],
    ],
  },
  vigil: {
    name: 'Vigil', phase: 2, isNew: true, dur: 11, sw: ES_B, wide: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      // it plants its swords, kneels between them, and closes its wings round one flower
      { t: 0.3, k: 0.5, hot: 0.2, st: [[-14, 14], [14, -15]], w: 'fold', p: { crouch: 22, fwd: -2, lean: 0.4, head: -0.2, hR: { f: 17, s: 30, u: -5 }, ry: 0.1, rp: -1.45, hL: { f: 17, s: -30, u: -5 }, ly: -0.1, lp: -1.45 } },
      { t: 1.5, k: 0.35, hot: 0.5, w: 'wrap', p: { crouch: 25, lean: 0.62, head: -0.45, tilt: 0.25, wU: 0.75, wF: 0.15, wH: -0.3, wS: -0.6 } },
      { t: 3.5, k: 0.25, hot: 0.8, p: { tilt: -0.2, lean: 0.7 } },
      { t: 6.3, k: 0.4, hot: 1, p: { crouch: 27, lean: 0.8, head: -0.5, tilt: 0 }, shake: 0.016 },
      { t: 8.0, k: 5, w: 'wide', p: { crouch: 12, fwd: 4, lean: -0.5, head: 0.2, jaw: 1.2 } },
      { t: 8.7, k: 0.5, hot: 0.2, w: 'open', p: { crouch: 18, lean: 0.2, head: -0.2, jaw: 0.1 } },
      { t: 9.9, k: 0.7, hot: 0, st: ES_ANGEL.stand, w: 'rest', p: ES_ANGEL },
    ],
    warn: [[5, 8.05, T => { const p = T.spot(0, 0); return Shape.circle(p.x, p.y, 640); }]],
    ev: [
      [1.2, T => { T.last = { f: 62, s: 0, t: 0, lit: false }; T.suck = 6.2; T.suckC = '#ffe6a8'; T.suckR = 560; }],
      [4.5, T => T.light('disc', T.x, T.y, 0, 640, 0, 3.53, 190)],
      [8.03, T => { T.last = null; T.gust(1); T.shed = 2; Cam.shake(26, 0.8); }],
    ],
  },
});
