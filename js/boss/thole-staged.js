'use strict';
// What Thole does between his moves: getting about, going from one form to the other, being knocked
// down, and his end. They work like the actions in thole-acts.js, and phase 0 keeps them out of the
// viewer's lists.

// An action made from some of another's keys and events, each at a new time. keys, ev: [which, when]
const thCutDown = (A, o) => ({
  ...A, ...o, phase: 0,
  keys: o.keys.map(([i, t]) => ({ ...A.keys[i], t })),
  ev: o.ev.map(([i, t]) => [t, A.ev[i][1]]),
});

// In the fight, boss/thole.js moves him and says how fast he is going (pace).
const tholeRoam = T => (T.pace > 26 ? tholeWalk(T) : tholeRest(T));
function tholeCreep(T) {
  const now = T.clock, go = T.pace > 110 ? 1 : 0, ph = TAU * T.rig.quad.phase, [x, y] = thSway(now * 0.9), [tilt, turn, w] = tholeCrick(now, go ? 0.9 : 1.25, go ? 0.5 : 1.25);
  // once round, when he has a long way to go
  const over = T.over ? smooth(clamp(T.over, 0, 1)) : 0, inv = (1 - Math.cos(over * TAU)) / 2, B = tholeBlend(TH_WILD, TH_BACK, inv);
  if (over > 0) T.hard.roll = over * TAU;
  return {
    ...B, k: go ? 1.5 : 0.9, crouch: B.crouch + (go ? 2 : 1 + y * 3) * (1 - inv) - Math.sin(over * TAU) ** 2 * 6, shift: go ? Math.sin(ph) * 3.4 : x * 5,
    hyaw: go ? 0 : -x * 0.3, twist: go ? 0 : x * 0.34, side: go ? Math.sin(ph) * 0.12 : x * 0.14, hips: go ? 0 : -x * 0.18,
    tilt: (go ? Math.sin(ph) * 0.2 : tilt) * (1 - inv) + inv * Math.PI * 0.9, turn: go ? -Math.sin(ph) * 0.2 : turn * 0.6, head: B.head + (go ? 0 : (w - 0.5) * 0.4), neck: go ? 0.9 : 0.3 + w * 0.5,
    jaw: go ? 0.35 : 0.25 + (w > 0.7 ? 0.5 : 0), hot: go ? 0.6 : 0.45, spill: 0.8, surge: go ? -0.1 : 0.15 + y * 0.2, wp: 0.26 + x * 0.05,
  };
}

// The one way he stands when nothing has hold of him.
const TH_TALL = { two: 1, pull: 0, spill: 0.05, hot: 0, crouch: 1, fwd: 0, shift: 0, pel: 0, hyaw: 0, lean: 0.02, arch: -0.03, twist: 0, side: 0, hips: 0, head: 0.02, turn: 0, tilt: 0, neck: 0, grow: 0, hR: { f: 13, s: 19, u: -15 }, hL: { f: 14, s: -8, u: 0 }, wy: 0.5, wp: 1.36 };

// Heavy Heart, held for far longer. big: how much the orb grows
const TH_HOLD = { ...TH_HEART, name: 'hold', full: 6.2, burst: 7, land: 7.7, r: 450, big: 0.8 };

Object.assign(TH_ACTS, {
  roam1: { name: 'Roam', phase: 0, loop: 1e9, pose: tholeRoam },
  roam2: { name: 'Creep', phase: 0, loop: 1e9, pose: tholeCreep, wild: true },

  // Giving in, as it is in the fight: the first time it is seen, and every time after that.
  change: thCutDown(TH_ACTS.fall, {
    name: 'Giving in, first time', dur: 7.5, burst: 3.47,
    keys: [[1, 0], [2, 0.45], [3, 1], [4, 1.7], [5, 2.45], [6, 2.85], [7, 3.15], [8, 3.45], [9, 4.02], [10, 4.3], [11, 4.62], [12, 4.96], [13, 5.25], [15, 6.02], [16, 6.5], [17, 7.2]],
    ev: [[0, 0.05], [1, 0.52], [2, 0.8], [3, 3.47], [4, 4.38], [5, 4.64], [6, 4.98], [8, 6.55]],
  }),
  changed: thCutDown(TH_ACTS.fall, {
    name: 'Giving in, after that', dur: 4.1, burst: 1.17,
    keys: [[3, 0], [4, 0.6], [8, 1.15], [9, 1.62], [10, 1.9], [13, 2.1], [15, 2.8], [16, 3.2], [17, 3.8]],
    ev: [[3, 1.17], [4, 1.98], [8, 3.25]],
  }),

  // Up off his hands, on to his feet, and straight.
  stand: {
    name: 'Gets up', phase: 0, dur: 2.1, wild: true,
    keys: [
      { t: 0, k: 2.6, st4: [[-28, 12], [-18, -12], null, null], p: { ...TH_WILD, crouch: 4, pel: 0.8, lean: 1.1, arch: 0.5, head: -0.6, jaw: 0.2, hot: 0.7, spill: 1, surge: 0.4, pull: 0.6 }, shake: 0.06 },
      { t: 0.5, k: 1.2, re: -19, st: [[-29, 11], [-17, -11]], p: { wild: 0, ...TH_TALL, two: 0, pull: 1, spill: 1, hot: 0.7, crouch: 14, lean: 0.6, arch: 0.3, head: -0.5, slack: 0, hR: { f: 8, s: 22, u: -20 }, wy: 0.6, wp: 0.2 }, shake: 0.08 },
      { t: 0.95, k: 0.9, still: true, p: { ...TH_TALL, pull: 0.5, spill: 0.5, hot: 0.4 }, shake: 0.05 },
      { t: 1.7, k: 0.9, rest: true, p: {} },
    ],
    ev: [[0.5, T => { thSplash(T, -10, 0, 26, { z: 80, up: 320, pools: 2 }); thDust(T, -10, 0, 8); }]],
  },

  // The hands pull him over backward, and he comes down on all fours.
  drop: {
    name: 'Comes down', phase: 0, dur: 2.3, seam: 1.85,
    keys: [
      { t: 0, k: 1.2, st: [[-14, 13], [6, -13]], p: { pull: 1, spill: 1, hot: 0.8, crouch: 10, fwd: 0, pel: 0, lean: 0.1, arch: 0, twist: -0.3, side: -0.2, head: 0.3, tilt: -0.4, hL: { f: -8, s: -34, u: 12 }, hR: { f: 2, s: 27, u: -16 }, wy: 2.2, wp: -0.2, grow: 0.3 }, shake: 0.07 },
      { t: 0.5, k: 2.6, p: { slack: 1, surge: 1, spill: 1, hot: 1, pull: 1, crouch: 3, fwd: 4, pel: -0.35, lean: -1.0, arch: -0.45, head: 1, neck: 0.4, tilt: -0.3, side: -0.1, jaw: 0.3, hR: { f: -14, s: 28, u: 6 }, hL: { f: -14, s: -28, u: 8 }, wy: 1.5, wp: -0.2, grow: 0.2 }, shake: 0.1 },
      { t: 1.02, k: 2.7, st4: [[-4, 13], [6, -13], null, null], p: { ...TH_WILD, fwd: 0, pR: 0, pL: 0, spread: 0.3, crouch: 4, arch: 0.15, pel: 0.8, lean: 1.25, head: 0.1, surge: 0.8, hot: 1, spill: 1, jaw: 0.2, hR: { f: 14, s: 18, u: -18 }, hL: { f: 14, s: -18, u: -18 }, wy: 2.4, wp: 0.5 } },
      { t: 1.28, k: 5, st4: [[-8, 17], [-6, -17], [43, 23], [43, -23]], p: { ...TH_WILD, fwd: -1, crouch: 18, arch: 0.22, head: -0.4, surge: 1.2, hot: 1, spill: 1, jaw: 0, pull: 1 } },
      { t: 1.85, k: 1.2, re: true, p: { ...TH_WILD, crouch: 10, jaw: 0.6 } },
    ],
    ev: [[0.52, T => thSplash(T, -6, 0, 40, { z: 110, up: 400, speed: 360, pools: 3 })], [1.36, T => { thSlam(T, 43, 0, 150, { n: 50, pools: 6, stop: 0.09, shake: 11 }); thShards(T, 10); }]],
  },

  hold: {
    ...thCutDown(TH_ACTS.heart, {
      keys: [[0, 0], [1, 0.65], [2, 2.2], [1, 3.6], [2, 4.9], [3, 6.2], [4, 7], [5, 7.69], [6, 9.3], [7, 9.95], [8, 10.4]],
      ev: [[0, 0.3], [0, 2.3], [0, 4.2], [1, 7.7], [2, 7.85], [3, 7.99], [4, 8.13]],
    }),
    name: 'Heavy Heart, held', dur: 10.7, energy: 'heart', heart: TH_HOLD,
  },

  // Knocked down: on one knee, holding on to his sword; flat on his front; or over on to his back.
  // lie: where he is held for as long as he is down
  down1: {
    name: 'On one knee', phase: 0, dur: 2, lie: 1,
    keys: [
      { t: 0, k: 4.6, at: [-7, 0], in: 0.16, st: [[-30, 13], [4, -13]], p: { pull: 0.9, spill: 1, hot: 0.6, crouch: 10, fwd: -2, pel: -0.1, lean: -0.5, arch: -0.24, twist: -0.4, side: 0.2, head: 0.6, tilt: -0.3, hR: { f: -8, s: 30, u: 0 }, hL: { f: -8, s: -32, u: 6 }, wy: 2, wp: 0.4 } },
      { t: 0.3, k: 2.6, st: [[-34, 12], [8, -13]], p: { pull: 0.7, spill: 0.9, hot: 0.3, crouch: 28, fwd: -3, pel: 0.35, lean: 1.1, arch: 0.34, twist: 0.1, side: 0.1, head: -0.6, tilt: 0.25, hR: { f: 27, s: 12, u: 8 }, hL: { f: 14, s: -18, u: -14 }, wy: 0.1, wp: -0.3 }, shake: 0.02 },
      { t: 1.15, k: 1.2, rest: true, p: {} },
    ],
    ev: [[0.05, T => thSplash(T, -8, -10, 26, { z: 90, up: 300 })], [0.42, T => { thDust(T, 0, 0, 12); Cam.shake(5, 0.2); }]],
  },
  // a part breaking: thrown back, but not off his feet
  jar1: {
    name: 'Thrown back', phase: 0, dur: 1,
    keys: [
      { t: 0, k: 4.4, at: [-16, 0], in: 0.34, st: [[-30, 12], [-6, -13]], p: { pull: 0.8, spill: 1, hot: 0.7, crouch: 8, fwd: -3, pel: -0.1, lean: -0.42, arch: -0.22, twist: -0.45, side: 0.22, head: 0.6, tilt: -0.35, hR: { f: -6, s: 31, u: -2 }, hL: { f: -4, s: -32, u: 8 }, wy: 2, wp: 0.2 } },
      { t: 0.2, k: 2.2, st: [[-38, 13], [-6, -13]], p: { pull: 0.6, spill: 1, hot: 0.5, crouch: 19, fwd: 0, pel: 0.2, lean: 0.62, arch: 0.24, twist: 0.28, side: -0.12, head: -0.45, tilt: 0.35, hR: { f: 8, s: 26, u: -22 }, hL: { f: 10, s: -22, u: -16 }, wy: 1.4, wp: -0.4 } },
      { t: 0.52, k: 0.8, rest: true, p: {} },
    ],
    ev: [[0.03, T => thSplash(T, -4, -10, 20, { z: 80, up: 280, pools: 2 })], [0.2, T => thDust(T, -20, 0, 8)]],
  },
  jar2: {
    name: 'Thrown back, wild', phase: 0, dur: 1, wild: true,
    keys: [
      { t: 0, k: 4.2, at: [-18, 0], in: 0.34, p: { ...TH_WILD, crouch: 4, pR: 0, pL: 0, pel: 0.55, lean: 0.72, arch: -0.28, twist: 0.4, head: 0.9, neck: 0.8, tilt: 0.5, jaw: 1.2, hR: { f: 8, s: 32, u: 2 }, hL: { f: 6, s: -34, u: 8 }, hot: 0.8, spill: 1, surge: -0.6 } },
      { t: 0.22, k: 1.3, p: { ...TH_WILD, crouch: 22, spread: 1.3, pel: 1.3, lean: 1.5, arch: 0.3, twist: -0.25, head: -0.6, tilt: -0.7, jaw: 0.3, hot: 0.5, spill: 1, surge: 0.9 } },
      { t: 0.5, k: 0.6, p: { ...TH_WILD, crouch: 16, arch: 0.2, tilt: 0.9, turn: -0.3, jaw: 0.8, hot: 0.6, spill: 0.9 }, shake: 0.04 },
      { t: 0.8, k: 0.8, p: { ...TH_WILD } },
    ],
    ev: [[0.03, T => thSplash(T, 8, 0, 20, { z: 50, up: 300, pools: 2 })], [0.26, T => { thDust(T, 4, 0, 10); Cam.shake(4, 0.2); }]],
  },

  down2: {
    name: 'On his front', phase: 0, dur: 2, lie: 1, wild: true,
    keys: [
      { t: 0, k: 4.6, at: [-8, 0], in: 0.18, p: { ...TH_WILD, crouch: 2, pR: 0, pL: 0, pel: 0.4, lean: 0.5, arch: -0.3, head: 1, neck: 0.8, jaw: 1.2, hR: { f: 4, s: 34, u: 8 }, hL: { f: 2, s: -36, u: 14 }, hot: 0.8, spill: 1, surge: -0.6 } },
      { t: 0.26, k: 3, p: { ...TH_WILD, crouch: 26, spread: 1.5, pel: 1.5, lean: 1.64, arch: -0.1, head: -0.7, tilt: 0.8, jaw: 0.1, hot: 0.25, spill: 0.9, surge: 1.2 } },
      { t: 1.1, k: 2.6, p: { ...TH_WILD, crouch: 20, tilt: -1, turn: 0.4, jaw: 0.4 } },
      { t: 1.6, k: 1.2, p: { ...TH_WILD } },
    ],
    ev: [[0.05, T => thSplash(T, 10, 0, 26, { z: 60, up: 320 })], [0.36, T => { thDust(T, 6, 0, 14); Cam.shake(7, 0.25); }]],
  },
  down3: {
    name: 'On his back', phase: 0, dur: 2.5, lie: 1.3, wild: true,
    keys: [
      { t: 0, k: 4.6, ghost: true, at: [-52, 0], in: 0.5, up: 24, line: true, roll: [0, Math.PI, 0.5], p: { ...TH_WILD, body: 1, pR: 0, pL: 0, crouch: 6, pel: 0.9, lean: 1.0, arch: -0.5, head: 0.9, neck: 1, jaw: 1.1, hR: { f: 6, s: 36, u: 10 }, hL: { f: 0, s: -38, u: 16 }, wy: 1.6, wp: 0.4, hot: 0.4, spill: 1, surge: -0.8, air: [[18, 16, -16], [12, -16, -24]] } },
      { t: 0.5, k: 4, at: [-74, 0], in: 0.5, p: { ...TH_WILD, body: 1, pR: 0, pL: 0, crouch: 18, pel: 1.3, lean: 1.5, arch: 0.1, head: -0.5, tilt: 0.9, jaw: 0.1, hR: { f: 4, s: 32, u: -4 }, hL: { f: 14, s: -30, u: 2 }, wy: 1.7, wp: 0.3, hot: 0.15, spill: 0.8, surge: 0.4, air: [[12, 20, 10], [-6, -20, 16]] }, flail: 0.1 },
      { t: 1.45, k: 2.6, at: [-74, 0], in: 0.5, up: 14, roll: [Math.PI, TAU, 0.5], p: { ...TH_WILD, crouch: 18, twist: -0.4, tilt: -1, jaw: 0.3, head: -0.2, hot: 0.5 } },
      { t: 2.05, k: 1.4, p: { ...TH_WILD } },
    ],
    ev: [[0, T => { const p = T.spot(20, 0); FX.ring(p.x, p.y, 20, 240, '#e2ff74', 0.35, 10); thSplash(T, 16, 0, 70, { z: 50, up: 460, speed: 460, life: 1, pools: 4 }); Cam.shake(12, 0.4); Cam.punch(0.04); }], [0.52, T => { thSlam(T, -52, 0, 110, { n: 26, pools: 3, shake: 8 }); thShards(T, 10, 16); }]],
  },

  // The end. He makes himself stand, and this time they let him. Then he puts it all down.
  lay: {
    name: 'Puts them down', phase: 0, dur: 8,
    keys: [
      { t: 0, k: 4.4, at: [-6, 0], in: 0.16, st: [[-28, 13], [2, -13]], p: { pull: 1, spill: 1, hot: 0.8, crouch: 12, pel: 0, lean: -0.4, arch: -0.2, twist: -0.4, side: -0.2, head: 0.6, tilt: -0.4, hL: { f: -8, s: -34, u: 10 }, hR: { f: 4, s: 26, u: -14 }, wy: 2.2, wp: -0.1 }, shake: 0.07 },
      { t: 0.8, k: 0.75, still: true, at: [-4, 0], in: 0.8, st: [[-8, 10], [-2, -10]], p: { ...TH_TALL, pull: 0.6, spill: 0.5, hot: 0.4 }, shake: 0.045 },
      { t: 1.9, k: 1.1, still: true, p: { ...TH_TALL, spill: 0 } },
      { t: 4.6, k: 0.5, p: { ...TH_TALL, spill: 0, head: -0.5, lean: 0.14, arch: 0.08, crouch: 4 } },
      { t: 5.3, k: 0.55, st: [[-34, 11], [8, -11]], p: { ...TH_TALL, two: 0, spill: 0, crouch: 27, fwd: -4, pel: 0.1, lean: 0.5, arch: 0.2, head: -0.5, hR: { f: 25, s: 13, u: -17 }, hL: { f: 22, s: -12, u: -20 }, wy: 0.35, wp: -0.12 } },
      { t: 6.5, k: 0.4, still: true, p: { head: -0.85, lean: 0.58, arch: 0.26, tilt: 0.1 } },
    ],
    ev: [[0.05, T => thSplash(T, -6, -12, 30, { z: 100, up: 340 })], [6, T => { thDust(T, 20, 6, 8); Cam.shake(2, 0.2); }]],
  },
});
