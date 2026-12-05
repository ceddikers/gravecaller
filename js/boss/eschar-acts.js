'use strict';
// How Eschar moves. The moves don't hurt anyone by themselves: where each one hits is in eschar.js.
// (warn is only for the viewer in tools/eschar. The fight paints its own warnings.)
//
// In the fight (real), it carries on from wherever its last action left it (keep), turns to follow you
// (aim), and can go further or less far than the action says (fit), as Thole's body does.
//
// Phase 1 moves from the hips. It sinks, coils and bends much further than a body should, and the
// swords come last. Which sword is out changes how it stands: low and coiled round the silver, tall and
// arched with the crystal, wide and crouched with both.
// Phase 2 is the same demon, carried by something that isn't. The wings move first and lift the rest.
//
// An action is a list of keys: t (when), p (changes to the pose), w (a set of wings), k (how fast:
// 1 drifts, 4 is a blow), at [forward, right] and in (where its body goes, in art pixels, and how
// long that takes), z and zin (height), st (planted feet), air (feet hang), sw (where each sword is),
// shake, holy, hot. warn holds [from, until, shape]. ev holds what happens at set times.

const ES_CUT = {
  silver: ['#10131c', '#68768c', '#dce8f4', '#ffffff'], crystal: ['#0c2a36', '#2f9c96', '#a4f4dc', '#fff4fa'],
  fire: ['#24040f', '#a81c50', '#ff78a4', '#fff0f4'], holy: ['#6a4430', '#e6a85c', '#ffeeba', '#ffffff'],
};
const ES_S = { silver: 'hand', crystal: 'home' }, ES_C = { silver: 'home', crystal: 'hand' }, ES_B = { silver: 'hand', crystal: 'hand' }, ES_0 = { silver: 'gone', crystal: 'gone' };

// Its three ways of standing, then phase 2's, and how it floats.
const ES_LOW = { stand: [[-11, 19], [13, -18]], crouch: 12, fwd: -5, lean: 0.78, twist: 0.5, hyaw: 0.2, side: 0.1, head: 0.06, turn: -0.25, tilt: 0.1, hR: { f: 2, s: 33, u: -19 }, ry: 2.35, rp: -0.1, bfR: 1, hL: { f: 29, s: -19, u: -18 }, jaw: 0.08 };
const ES_TALL = { stand: [[10, 15], [-10, -16]], crouch: 4, fwd: -3, lean: 0.34, twist: -0.45, hyaw: -0.2, side: -0.12, head: -0.18, turn: 0.25, tilt: -0.2, hL: { f: 11, s: -30, u: 12 }, ly: -0.5, lp: 1.1, bfL: 1, hR: { f: 18, s: 25, u: -27 }, jaw: 0.05 };
const ES_TWIN = { stand: [[4, 22], [1, -22]], crouch: 14, fwd: -5, lean: 0.9, twist: -0.12, hyaw: 0, side: 0, head: 0.2, turn: 0.05, tilt: 0.05, hR: { f: 22, s: 32, u: -13 }, ry: 1.0, rp: -0.06, bfR: 1, hL: { f: 2, s: -35, u: 12 }, ly: -2.3, lp: 0.5, bfL: 1, jaw: 0.25 };
const ES_ANGEL = { stand: [[6, 17], [-7, -17]], crouch: 6, fwd: -4, lean: 0.5, twist: 0.1, hyaw: 0.05, side: 0, head: -0.1, turn: 0, tilt: 0.08, hR: { f: 14, s: 31, u: -24 }, ry: 0.95, rp: -0.2, bfR: 1, hL: { f: 14, s: -31, u: -24 }, ly: -0.95, lp: -0.2, bfL: 1, jaw: 0.04, ...ES_WING.rest };
const ES_HANG = [[-5, 6, -33], [3, -6, -36]];

const esWave = t => [Math.sin(t * 1.21) * 0.64 + Math.sin(t * 1.93 + 1) * 0.36, Math.sin(t * 0.97 + 2) * 0.6 + Math.sin(t * 1.71) * 0.4];
// now and then its head snaps to one side and stays there
function esTic(t) { const L = 2.7, n = Math.floor(t / L), s = t - (n + hash2(n, 9) * 0.5) * L; return hash2(n, 8) > 0.75 || s < 0 ? 0 : (s < 0.35 ? 1 : Math.exp(-(s - 0.35) * 3)) * (hash2(n, 7) < 0.5 ? -1 : 1); }

// Standing: its weight rolls round through its hips, and its spine follows.
function esStand(T, P) {
  const [x, y] = esWave(T.clock), q = esTic(T.clock), br = Math.sin(T.clock * 2.1) * 0.03, n = v => v || 0;
  return {
    ...P, k: 0.5, crouch: n(P.crouch) + 1.5 + y * 2.2, shift: x * 3.2, hips: x * 0.1, hyaw: n(P.hyaw) - x * 0.12, lean: n(P.lean) + y * 0.07 + br, twist: n(P.twist) + x * 0.16, side: n(P.side) - x * 0.12,
    head: n(P.head) - y * 0.07 - br * 2, turn: n(P.turn) - x * 0.1, tilt: n(P.tilt) + x * 0.08 + q * 0.42,
    hR: { f: P.hR.f + y * 1.6, s: P.hR.s + x, u: P.hR.u - br * 30 }, hL: { f: P.hL.f - y * 1.6, s: P.hL.s + x, u: P.hL.u - br * 30 }, rp: n(P.rp) + y * 0.04, lp: n(P.lp) + x * 0.04, vp: P.vp === undefined ? 0 : P.vp + x * 0.05,
  };
}
// Everything a key changes, added to all the keys before it.
function esMerge(full, k) {
  const o = { ...full, ...(k.w ? ES_WING[k.w] : {}), ...(k.w === 'spear' ? { gR: full.gR || 0, gL: full.gL || 0 } : {}), ...k.p };
  // whichever way a key gives a sword's angle is the way it is held
  if (k.p) for (const [c, f, n] of [['wy', 'ry', 'bfR'], ['vy', 'ly', 'bfL']]) if (k.p[f] !== undefined) o[n] = 1; else if (k.p[c] !== undefined) o[n] = 0;
  return o;
}
// One smooth curve through a run of poses. a to b is now, and z and c are either side of them (null where
// the run begins or ends, and it is still). It never swings past a pose, and only stops where it turns back.
function esCurve(z, a, b, c, dz, d, dc, q) {
  if (typeof a !== 'number') { const o = {}; for (const n in a) o[n] = esCurve(z && z[n], a[n], b[n], c && c[n], dz, d, dc, q); return o; }
  const s = (b - a) / d, m = (v, dv, w) => { if (v === null || v === undefined) return 0; const r = w(v) / dv; return r * s <= 0 ? 0 : Math.sign(s) * Math.min(Math.abs(r + s) / 2, 2.6 * Math.abs(r), 2.6 * Math.abs(s)); };
  const m0 = m(z, dz, v => a - v) * d, m1 = m(c, dc, v => v - b) * d, q2 = q * q, q3 = q2 * q;
  return (2 * q3 - 3 * q2 + 1) * a + (q3 - 2 * q2 + q) * m0 + (3 * q2 - 2 * q3) * b + (q3 - q2) * m1;
}
// A slow wing beat. s runs from 0 to 1. The downstroke is quicker than the lift.
function esBeat(s, amt = 1, from = 'high', to = 'down') {
  const k = s % 1, d = k < 0.4 ? smooth(k / 0.4) : 1 - smooth((k - 0.4) / 0.6), o = {};
  for (const n of ['wU', 'wF', 'wH', 'wI', 'wS']) o[n] = lerp(lerp(ES_WING.open[n], ES_WING[from][n], amt), lerp(ES_WING.open[n], ES_WING[to][n], amt), d);
  // the hand of the wing follows its arm
  const l = (k + 0.86) % 1, dl = l < 0.4 ? smooth(l / 0.4) : 1 - smooth((l - 0.4) / 0.6);
  o.wH = lerp(ES_WING[from].wH, ES_WING[to].wH, dl * amt + (1 - amt) * 0.5);
  return { gR: 1, gL: 1, furl: 0, ...o, d };
}
function esHover(T, h = 24) {
  const s = T.clock * 0.82, b = esBeat(s, 0.85), [x, y] = esWave(T.clock);
  T.zGoal = h + Math.cos((s % 1) * TAU - 2.9) * 5;
  return { ...ES_ANGEL, ...b, k: 1.1, legs: [[-6 - y, 6, -33], [4 + x, -6, -35]], lean: 0.42 + b.d * 0.12, head: -0.08, tilt: x * 0.1, side: x * 0.05, twist: 0.08 + x * 0.08, hR: { f: 8, s: 32, u: -22 + b.d * 3 }, hL: { f: 6, s: -32, u: -20 + b.d * 3 }, rp: -0.62, lp: -0.62 };
}

const esSlash = (T, kind, o) => FX.slash({ x: T.x, y: T.y, ang: T.dir, z: 90 + T.z, cols: ES_CUT[kind], big: true, life: 0.27, sweep: 0.08, w: 58, a0: 1.5, a1: -1.5, tilt: 0.3, ...o, r: ((o && o.r) || 235) * ES_REACH * (kind === 'silver' ? T.silverK : 1) });
const esHit = (T, f, s, power = 12) => { const p = T.spot(f, s); Cam.shake(power, 0.35); FX.dust(p.x, p.y, 10, 0, { color: '#4a3c46' }); for (let i = 0; i < 10; i++) T.ember(p.x, p.y, 6, 170); };
const esLane = (T, f, s, ang, len, w) => { const p = T.spot(f, s); return Shape.lane(p.x, p.y, T.dir + ang, len, w); };

// when each of Litany's feathers lands: the middle one first, then round
const esLit = i => 3.05 + i * 0.26;
// Splinter's two lines: where each starts, which way it runs, and how long it is
const ES_CROSS = [[70, -92, 0.74, 350], [70, 92, -0.74, 350]];

const ES_ACTS = {
  // ---- phase 1: standing and walking
  silver: { name: 'Stance: silver', phase: 1, loop: 9, sw: ES_S, pose: T => esStand(T, ES_LOW) },
  crystal: { name: 'Stance: crystal', phase: 1, loop: 9, sw: ES_C, pose: T => esStand(T, ES_TALL) },
  twin: { name: 'Stance: both', phase: 1, loop: 9, sw: ES_B, pose: T => esStand(T, ES_TWIN) },
  stalk: {
    name: 'Stalk', phase: 1, dur: 4.6, sw: ES_S, go: T => 118 + Math.sin(T.clock * 5) * 14,
    pose: T => { const { leg, over } = T.rig.feet.beat(0.08), P = ES_LOW; return { ...P, stand: null, k: 0.9, crouch: 9 + Math.abs(leg) * 3, lean: 0.7 - Math.abs(over) * 0.05, shift: over * 3, hips: -over * 0.12, hyaw: -leg * 0.22, twist: 0.35 + leg * 0.22, side: -over * 0.12, head: 0.12, tilt: -over * 0.1, hL: { f: 12 + leg * 10, s: -22, u: -14 }, hR: { f: -9 - leg * 3, s: 26, u: -12 } }; },
  },

  // ---- silver: one heavy, honest cut
  bow: {
    name: 'Silver: Obeisance', phase: 1, dur: 4.1, sw: ES_S, back: 60,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // it bends over backward until the blade hangs behind its knees
      { t: 0.25, k: 0.55, hot: 0.3, p: { crouch: 9, fwd: 9, lean: -0.78, twist: 0, hyaw: 0, side: 0, head: -0.3, turn: 0, tilt: 0, hR: { f: -6, s: 9, u: 30 }, wy: 0, wp: 2.5, hL: { f: 14, s: -21, u: 8 }, jaw: 0.5 } },
      { t: 1.2, k: 0.9, hot: 1, p: { fwd: 11, crouch: 12, lean: -0.9 }, shake: 0.016 },
      // then folds in half
      { t: 1.5, k: 5, at: [30, 0], in: 0.12, st: [[22, 12], [47, -12]], p: { crouch: 21, fwd: 2, lean: 1.18, head: 0.2, hR: { f: 27, s: 4, u: 2 }, ry: 0, rp: -0.1, hL: { f: -4, s: -27, u: 12 }, jaw: 0.9 } },
      { t: 2.0, k: 0.5, hot: 0.3, p: { crouch: 23, lean: 1.25, tilt: 0.3, jaw: 0.2 } },
      { t: 2.9, k: 0.5, hot: 0, st: [[21, 14], [41, -13]], p: ES_LOW },
    ],
    warn: [[0.35, 1.53, T => esLane(T, 20, 0, 0, 430, 105)]],
    ev: [[1.5, T => esSlash(T, 'silver', { a0: 2.2, a1: -0.5, tilt: 1.4, r: 245, w: 74 })], [1.56, T => { FX.slash({ ...T.spot(40, 0), ang: T.dir, z: 12, thrust: true, w: 30, len: 420 * ES_REACH * T.silverK, sweep: 0.06, life: 0.3, cols: ES_CUT.silver }); esHit(T, 110, 0, 18); esHit(T, 170, 0, 4); }]],
  },
  harvest: {
    name: 'Silver: Low Harvest', phase: 1, dur: 4, sw: ES_S, back: 40,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // wound round itself, almost on the floor
      { t: 0.2, k: 0.6, hot: 0.4, st: [[-18, 18], [14, -15]], p: { crouch: 25, fwd: -6, lean: 1.02, twist: 1.25, hyaw: 0.5, side: 0.2, head: 0.35, turn: -0.9, tilt: -0.3, hR: { f: -15, s: 23, u: -1 }, ry: 2.75, rp: 0.1, hL: { f: 22, s: 2, u: -6 } } },
      { t: 1.3, k: 5, hot: 1, at: [24, 0], in: 0.2, st: [[34, 13], [12, -15]], p: { crouch: 19, fwd: 5, lean: 0.75, twist: -1.2, hyaw: -0.4, side: -0.25, turn: 0.7, tilt: 0.2, hR: { f: 25, s: -2, u: -10 }, ry: -1.0, rp: 0.02, hL: { f: -12, s: -26, u: 4 }, jaw: 0.6 } },
      { t: 1.85, k: 0.5, hot: 0.2, p: { twist: -1.35, crouch: 21, side: -0.32 } },
      { t: 2.7, k: 0.5, hot: 0, st: [[15, 14], [35, -13]], p: ES_LOW },
    ],
    warn: [[0.3, 1.36, T => { const p = T.spot(10, 0); return Shape.cone(p.x, p.y, T.dir, 3.4, 285); }]],
    ev: [[1.31, T => esSlash(T, 'silver', { z: 34, a0: 1.9, a1: -1.9, tilt: 0.05, r: 272, w: 72 })], [1.38, T => { Cam.shake(13, 0.3); for (let i = -3; i < 4; i++) esHit(T, 60 * Math.cos(i * 0.5), 100 * Math.sin(i * 0.5), 3); }]],
  },

  // ---- crystal: its cuts stay hanging in the air, then shatter
  splinter: {
    name: 'Crystal: Splinter', phase: 1, dur: 4.9, sw: ES_C, back: 60,
    keys: [
      { t: 0, k: 0.8, st: [[9, 9], [-9, -10]], p: ES_TALL },
      { t: 0.2, k: 0.6, hot: 0.4, st: [[9, 9], [-16, -14]], p: { crouch: 7, fwd: -7, lean: -0.3, twist: -0.95, hyaw: -0.4, side: -0.3, head: 0, turn: 0.75, tilt: 0.3, hL: { f: -11, s: -22, u: 23 }, vy: -2.4, vp: 0.9, hR: { f: 24, s: 6, u: -2 } } },
      { t: 1.1, k: 5, at: [38, 0], in: 0.16, st: [[30, 12], [58, -11]], p: { crouch: 17, fwd: 2, lean: 0.85, twist: 0.8, hyaw: 0.35, side: 0.35, turn: -0.5, tilt: -0.2, hL: { f: 22, s: 8, u: -17 }, vy: 0.7, vp: 0.2, hR: { f: -14, s: 24, u: 5 }, jaw: 0.4 } },
      { t: 1.62, k: 5, at: [52, 0], in: 0.16, st: [[70, 11], [44, -13]], p: { crouch: 5, lean: -0.12, twist: -0.9, hyaw: -0.3, side: -0.3, turn: 0.5, tilt: 0.3, hL: { f: 5, s: -28, u: 21 }, vy: -0.9, vp: 1.0, hR: { f: 17, s: 15, u: -10 } } },
      // it holds out its empty hand, and closes it
      { t: 2.15, k: 0.8, hot: 0.8, p: { crouch: 8, lean: 0.28, twist: -0.5, turn: 0.35, tilt: -0.45, hR: { f: 30, s: 10, u: 5 }, hL: { f: -5, s: -28, u: -9 }, vy: -2.3, vp: 0.2, jaw: 0.1 } },
      { t: 2.82, k: 5, hot: 1, p: { crouch: 13, lean: 0.5, hR: { f: 19, s: 12, u: -2 }, jaw: 0.7 } },
      { t: 3.5, k: 0.5, hot: 0, st: [[61, 9], [43, -10]], p: ES_TALL },
    ],
    warn: [[0.3, 1.16, T => { const p = T.spot(12, 0); return Shape.cone(p.x, p.y, T.dir, 1.9, 290); }], [1.35, 2.86, T => esLane(T, 70, -92, 0.74, 350, 80)], [1.75, 2.86, T => esLane(T, 70, 92, -0.74, 350, 80)]],
    ev: [
      [1.12, T => { esSlash(T, 'crystal', { a0: -1.4, a1: 1.5, tilt: -0.75 }); T.flecks(10); T.seam(...ES_CROSS[0], 1.73); }],
      [1.64, T => { esSlash(T, 'crystal', { a0: 1.4, a1: -1.5, tilt: -0.75 }); T.flecks(10); T.seam(...ES_CROSS[1], 1.21); }],
      [2.85, T => { T.shatter(); Cam.shake(16, 0.35); }],
    ],
  },

  // ---- demonic energy
  bloom: {
    name: 'Black Bloom', phase: 1, dur: 4.7, sw: ES_S,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // it digs its claws into the crack in its own chest
      { t: 0.2, k: 0.7, hot: 0.7, st: [[-4, 16], [4, -16]], p: { crouch: 17, fwd: -3, lean: 0.95, twist: 0.15, hyaw: 0, side: 0.1, head: -0.3, turn: 0.15, tilt: 0.35, hL: { f: 11, s: -2, u: -3 }, hR: { f: -4, s: 31, u: -5 }, wy: 2, wp: 0.4, jaw: 0.4 }, shake: 0.03 },
      // tears the fire out, holds it up
      { t: 1.15, k: 3.6, hot: 1, orb: 1, p: { crouch: -1, fwd: 4, lean: -0.5, head: -0.25, tilt: -0.25, twist: -0.3, hL: { f: 6, s: -13, u: 35 }, jaw: 1.1 } },
      { t: 1.95, k: 5, orb: 0, p: { crouch: 28, fwd: -5, lean: 1.22, head: 0.1, twist: 0.25, tilt: 0.1, hL: { f: 27, s: -7, u: -20 }, hR: { f: -6, s: 31, u: 8 }, jaw: 0.9 } },
      { t: 2.75, k: 0.6, hot: 0.4, p: { crouch: 25, tilt: -0.3, jaw: 0.2 } },
      { t: 3.5, k: 0.5, hot: 0, st: [[-9, 14], [11, -13]], p: ES_LOW },
    ],
    // eight petals, with safe ground between them
    warn: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [1.0, 2.75, T => { const p = T.spot(0, 0); return Shape.cone(p.x, p.y, T.dir + (i + 0.5) / 8 * TAU, 0.42, 400); }]),
    ev: [[1.95, T => { esHit(T, 30, -8, 20); T.spit = 0.8; }], [2.75, T => { T.bloomFire(8, 400 * T.bloomK, 0.5, 0.42); Cam.shake(17, 0.45); }]],
  },

  // ---- drawing the second sword, and fighting with both
  // Crystal comes off quick: its left hand finds the hilt behind its ear and rips it out into a cut.
  drawC: {
    name: 'Draw the crystal', phase: 1, dur: 4, sw: ES_S, back: 40,
    keys: [
      { t: 0, k: 0.8, st: [[-9, 14], [11, -13]], p: ES_LOW },
      // its left hand goes up past its face, and over its shoulder
      { t: 0.2, flow: 1, p: { crouch: 13, fwd: -5, lean: 0.62, twist: 0.2, side: 0.05, head: 0, turn: -0.3, tilt: -0.1, hL: { f: 17, s: -24, u: 17 }, vy: -1.12, vp: 3.95, hR: { f: 0, s: 33, u: -14 } } },
      { t: 0.55, flow: 1, st: [[-12, 16], [14, -13]], p: { crouch: 18, fwd: -7, lean: 0.5, twist: 0.5, hyaw: 0.2, side: -0.22, head: 0.1, turn: -0.55, tilt: -0.5, backL: 1, hL: { f: -2, s: -17, u: 25 }, hR: { f: -6, s: 32, u: -8 } } },
      // it has it. The hooks hold on for a moment
      { t: 1.0, k: 1.2, hot: 0.8, p: { crouch: 22, lean: 0.62, twist: 0.62 }, shake: 0.018 },
      { t: 1.32, k: 1.7, hot: 1, p: { crouch: 10, fwd: -2, lean: 0.08, twist: 0.35, side: -0.1, turn: -0.25, tilt: -0.1, backL: 0, hL: { f: -2, s: -26, u: 31 }, vy: -0.8, vp: 2.75 } },
      { t: 1.56, k: 4.4, at: [34, 0], in: 0.18, st: [[18, 15], [52, -13]], p: { crouch: 19, fwd: 5, lean: 0.78, twist: 0.95, hyaw: 0.4, side: 0.3, head: 0.1, turn: -0.6, tilt: 0.1, hL: { f: 25, s: 8, u: -9 }, vy: 0.6, vp: 0.35, hR: { f: -13, s: 28, u: 0 }, jaw: 0.8 } },
      { t: 2.15, k: 0.5, hot: 0.3, p: { crouch: 21, jaw: 0.2 } },
      { t: 2.8, k: 0.6, hot: 0, st: [[36, 18], [33, -18]], p: ES_TWIN },
    ],
    warn: [[0.35, 1.64, T => { const p = T.spot(16, 0); return Shape.cone(p.x, p.y, T.dir, 2.3, 285); }]],
    ev: [[1.02, T => T.grip('crystal')], [1.31, T => T.unhook('crystal')], [1.61, T => { esSlash(T, 'crystal', { z: 74, a0: -1.6, a1: 1.5, tilt: -0.7, r: 255, w: 70 }); Cam.shake(11, 0.25); T.flecks(14); }]],
  },
  // Silver is heavy. It has to bend double to lever it off, and then it goes where the weight goes.
  drawS: {
    name: 'Draw the silver', phase: 1, dur: 4.9, sw: ES_C, back: 40,
    keys: [
      { t: 0, k: 0.8, st: [[10, 15], [-10, -16]], p: ES_TALL },
      { t: 0.2, flow: 1, p: { crouch: 7, fwd: -3, lean: 0.3, twist: -0.1, hyaw: 0, side: 0, head: -0.05, turn: 0.2, tilt: 0.1, hR: { f: 17, s: 25, u: 16 }, wy: 1.12, wp: 3.95, hL: { f: 10, s: -32, u: 2 } } },
      { t: 0.62, flow: 1, st: [[-9, 17], [12, -17]], p: { crouch: 13, fwd: -4, lean: 0.5, twist: -0.35, hyaw: -0.15, side: 0.22, head: 0.1, turn: 0.55, tilt: 0.45, backR: 1, hR: { f: -2, s: 18, u: 25 }, hL: { f: 8, s: -33, u: -6 }, ly: -0.9, lp: 0.2 } },
      // it bends down under the weight of it, to lever it off
      { t: 1.12, k: 0.9, hot: 0.6, p: { crouch: 23, fwd: -8, lean: 1.05, twist: -0.2, side: 0.1, head: 0.3, tilt: 0.2 }, shake: 0.014 },
      // then straightens, and it goes up and over
      { t: 1.65, k: 1.5, hot: 1, p: { crouch: 2, fwd: 4, lean: -0.42, twist: -0.1, side: 0, head: 0.1, turn: 0, tilt: 0, backR: 0, hR: { f: 0, s: 17, u: 30 }, wy: 0.35, wp: 2.6, hL: { f: 8, s: -32, u: 6 }, jaw: 0.5 } },
      { t: 2.08, k: 4.4, at: [30, 0], in: 0.2, st: [[42, 16], [14, -16]], p: { crouch: 25, fwd: 6, lean: 1.12, twist: -0.25, hyaw: -0.1, head: 0.2, hR: { f: 25, s: 4, u: -8 }, wy: 0, wp: 1.36, hL: { f: -10, s: -32, u: 8 }, ly: -2.2, lp: 0.4, jaw: 1 } },
      { t: 2.7, k: 0.45, hot: 0.2, p: { crouch: 26, lean: 1.2, head: 0, jaw: 0.3 } },
      { t: 3.6, k: 0.6, hot: 0, st: [[32, 22], [29, -22]], p: ES_TWIN },
    ],
    warn: [[0.5, 2.16, T => esLane(T, 22, 0, 0, 370, 124)]],
    ev: [[1.12, T => T.grip('silver')], [1.64, T => T.unhook('silver')], [2.13, T => { esSlash(T, 'silver', { a0: 0.4, a1: -0.4, tilt: 1.4, r: 270, w: 72 }); esHit(T, 120, 0, 22); for (let i = 0; i < 7; i++) { const p = T.spot(60 + i * 20, 0); FX.dust(p.x, p.y, 4, null, { color: '#4a3c46', speed: 220 }); } }]],
  },
  shears: {
    name: 'Both: Shears', phase: 1, dur: 4.3, sw: ES_B, back: 150,
    keys: [
      { t: 0, k: 0.8, st: [[4, 18], [1, -18]], p: ES_TWIN },
      { t: 0.2, k: 0.6, hot: 0.5, st: [[-14, 14], [10, -14]], p: { crouch: 24, fwd: -9, lean: 1.2, twist: 0, head: 0.45, turn: 0, hR: { f: -18, s: 27, u: 4 }, ry: 2.6, rp: 0.3, hL: { f: -18, s: -27, u: 4 }, ly: -2.6, lp: 0.3, jaw: 0.1 } },
      { t: 1.15, k: 1, hot: 1, p: { crouch: 27, lean: 1.3 }, shake: 0.014 },
      { t: 1.4, k: 4.5, at: [112, 0], in: 0.3, z: 20, zin: 0.3, air: [[-20, 8, -22], [-8, -8, -28]], p: { crouch: 2, fwd: 0, lean: 1.0, head: 0.5, hR: { f: 5, s: 36, u: 4 }, ry: 1.4, rp: 0.15, hL: { f: 5, s: -36, u: 4 }, ly: -1.4, lp: 0.15, jaw: 1 } },
      // the blades close
      { t: 1.68, k: 6, z: 0, st: [[126, 14], [100, -15]], p: { crouch: 23, fwd: 4, lean: 0.72, head: 0.3, hR: { f: 27, s: 5, u: -6 }, ry: -0.6, rp: 0, hL: { f: 27, s: -5, u: -2 }, ly: 0.6, lp: 0.05, jaw: 0.5 } },
      // and rip open again
      { t: 2.42, k: 5, p: { crouch: 10, fwd: 8, lean: -0.15, head: -0.2, hR: { f: 8, s: 37, u: 3 }, wy: 1.2, wp: 0.3, hL: { f: 8, s: -37, u: 3 }, vy: -1.2, vp: 0.3, jaw: 1.1 } },
      { t: 3.0, k: 0.5, hot: 0, st: [[116, 18], [113, -18]], p: ES_TWIN },
    ],
    warn: [[0.3, 1.72, T => { const p = T.spot(102, 0); return Shape.cone(p.x, p.y, T.dir, 1.5, 310); }], [1.75, 2.46, T => { const p = T.spot(112, 0); return Shape.circle(p.x, p.y, 225); }]],
    ev: [
      [1.69, T => { esSlash(T, 'silver', { z: 62, a0: 1.5, a1: -0.25, tilt: 0.12, r: 258 }); esSlash(T, 'crystal', { z: 78, a0: -1.5, a1: 0.25, tilt: -0.12, r: 258 }); esHit(T, 150, 0, 16); }],
      [2.43, T => { esSlash(T, 'silver', { z: 64, a0: 0.1, a1: 2.6, tilt: 0.15, r: 220 }); esSlash(T, 'crystal', { z: 78, a0: -0.1, a1: -2.6, tilt: -0.15, r: 220 }); Cam.shake(12, 0.3); }],
    ],
  },
  // Putting the crystal away: one last cut, then it spins under its arm and up onto its back.
  keepS: {
    name: 'Sheathe the crystal', phase: 1, dur: 4.9, sw: ES_B, back: 20,
    keys: [
      { t: 0, k: 0.8, st: [[4, 22], [1, -22]], p: ES_TWIN },
      { t: 0.2, k: 0.6, hot: 0.7, p: { crouch: 8, lean: 0.1, twist: -0.9, hyaw: -0.3, side: -0.2, head: -0.1, turn: 0.6, tilt: 0.2, hL: { f: -6, s: -31, u: 16 }, vy: -1.9, vp: 0.6, hR: { f: 8, s: 28, u: -8 }, ry: 1, rp: -0.1 } },
      { t: 1.15, k: 4.4, st: [[-6, 18], [16, -14]], p: { crouch: 20, lean: 0.75, twist: 0.8, hyaw: 0.3, side: 0.2, head: 0.2, turn: -0.5, tilt: -0.3, hL: { f: 22, s: 4, u: -9 }, vy: 0.5, vp: 0.2, hR: { f: -9, s: 31, u: 0 }, ry: 2.3, rp: 0, jaw: 0.5 } },
      // the blade drops, spins back under its arm, and the hand follows it up
      { t: 1.6, flow: 1, hot: 0.4, p: { crouch: 15, lean: 0.5, twist: 0.3, hyaw: 0.1, side: 0.05, head: 0.05, turn: -0.2, tilt: -0.1, hL: { f: 17, s: -29, u: 2 }, vy: -0.4, vp: -1.1, jaw: 0.1 } },
      { t: 1.95, flow: 1, p: { crouch: 10, lean: 0.22, twist: -0.25, hyaw: -0.1, side: -0.1, turn: 0.1, tilt: 0.1, hL: { f: 8, s: -31, u: 21 }, vy: -1, vp: -2.0 } },
      { t: 2.3, flow: 1, hot: 0.8, p: { crouch: 15, lean: 0.55, twist: 0.2, hyaw: 0.1, side: -0.15, turn: -0.4, tilt: -0.45, backL: 1, hL: { f: -2, s: -17, u: 25 }, vy: -1.12, vp: 3.95 - TAU } },
      { t: 2.8, k: 2, hot: 1, p: { crouch: 18, lean: 0.62, head: -0.1 } },
      // its hand stays there a moment, and then comes away
      { t: 3.25, flow: 1, hot: 0.2, p: { crouch: 12, lean: 0.5, twist: 0.3, side: 0, turn: -0.2, tilt: -0.1, head: 0, backL: 0, hL: { f: 14, s: -26, u: 16 } } },
      { t: 3.75, k: 0.6, hot: 0, st: [[-11, 19], [13, -18]], p: ES_LOW },
    ],
    warn: [[0.3, 1.22, T => { const p = T.spot(8, 0); return Shape.cone(p.x, p.y, T.dir, 2.4, 265); }], [1.5, 2.88, T => { const p = T.spot(0, 0); return Shape.circle(p.x, p.y, 190); }]],
    ev: [[1.19, T => { esSlash(T, 'crystal', { a0: -1.6, a1: 1.5, tilt: -0.5 }); T.flecks(12); }], [2.86, T => T.stow('crystal')]],
  },
  // Putting the silver away: it heaves it over its head, and lets it fall onto its back.
  keepC: {
    name: 'Sheathe the silver', phase: 1, dur: 5.4, sw: ES_B, back: 20,
    keys: [
      { t: 0, k: 0.8, st: [[4, 22], [1, -22]], p: ES_TWIN },
      { t: 0.2, k: 0.6, hot: 0.7, p: { crouch: 12, lean: 0.35, twist: 1.0, hyaw: 0.35, side: 0.2, head: -0.1, turn: -0.7, tilt: -0.2, hR: { f: -9, s: 31, u: 8 }, wy: 1.9, wp: 0.5, hL: { f: 12, s: -28, u: 2 }, ly: -0.9, lp: 0.3 } },
      { t: 1.15, k: 4.4, st: [[18, 16], [-8, -17]], p: { crouch: 22, lean: 0.85, twist: -0.8, hyaw: -0.3, side: -0.2, head: 0.2, turn: 0.5, tilt: 0.3, hR: { f: 22, s: 0, u: -12 }, wy: -0.4, wp: 0.5, hL: { f: -9, s: -31, u: 6 }, ly: -2.2, lp: 0.3, jaw: 0.5 } },
      // it drags it round, and swings it up over its head
      { t: 1.65, flow: 1, hot: 0.4, p: { crouch: 20, lean: 0.7, twist: 0.1, hyaw: 0, side: 0.1, head: 0.1, turn: 0.1, tilt: 0.1, hR: { f: 20, s: 29, u: -9 }, wy: 0.25, wp: 0.75, hL: { f: 4, s: -33, u: 4 }, jaw: 0.1 } },
      { t: 2.1, flow: 1, p: { crouch: 2, fwd: 3, lean: -0.32, twist: 0.15, side: 0.05, head: 0.05, hR: { f: 6, s: 20, u: 30 }, wy: 0.45, wp: 1.9 } },
      { t: 2.5, flow: 1, hot: 0.8, p: { crouch: 8, fwd: 0, lean: 0.1, twist: -0.1, side: 0.1, turn: 0.3, tilt: 0.3, backR: 1, hR: { f: -2, s: 18, u: 25 }, wy: 1.12, wp: 3.95 } },
      // it lands, and its knees give
      { t: 2.95, k: 3, hot: 1, p: { crouch: 24, fwd: -6, lean: 0.85, head: -0.15, tilt: 0.1, jaw: 0.5 } },
      { t: 3.55, flow: 1, hot: 0.2, p: { crouch: 14, fwd: -3, lean: 0.5, twist: -0.3, side: 0, head: -0.1, turn: 0.2, backR: 0, hR: { f: 15, s: 26, u: 14 }, jaw: 0.1 } },
      { t: 4.15, k: 0.6, hot: 0, st: [[10, 15], [-10, -16]], p: ES_TALL },
    ],
    warn: [[0.3, 1.22, T => { const p = T.spot(8, 0); return Shape.cone(p.x, p.y, T.dir, 2.4, 265); }], [1.55, 3.02, T => { const p = T.spot(0, 0); return Shape.circle(p.x, p.y, 200); }]],
    ev: [[1.19, T => esSlash(T, 'silver', { a0: 1.6, a1: -1.5, tilt: 0.4 })], [3.0, T => T.stow('silver')]],
  },

  // ---- how it arrives
  arrive: {
    name: 'The field burns', phase: 3, dur: 9.6, sw: ES_S, field: 'alive', z0: 620, look: 1, line: 'Nothing it walks past is ever left.',
    keys: [
      { t: 0, z: 620, air: [[-8, 7, -24], [6, -7, -30]], p: { ...ES_LOW, stand: null, lean: 0.9, crouch: 0, head: 0.3 } },
      { t: 1.9, k: 2, z: 0, zin: 0.36, hot: 1, p: { lean: 1.1 } },
      // down on one knee, and quite still
      { t: 2.26, k: 3.9, hot: 0.5, st: [[-13, 11], [15, -12]], p: { ...ES_LOW, crouch: 24, fwd: -2, lean: 0.5, twist: 0.1, hyaw: 0, side: 0, head: -0.2, turn: 0, tilt: 0, hL: { f: 19, s: -12, u: -27 }, hR: { f: -9, s: 28, u: 0 }, ry: 2.6, rp: 0.1 } },
      { t: 3.6, k: 0.35, hot: 0, p: { lean: 0.42, head: 0.1, turn: -0.12, tilt: 0.2 } },
      // one flower is still standing in front of it. It reaches out
      { t: 4.5, k: 0.28, p: { lean: 0.5, head: 0.06, tilt: 0.32, hL: { f: 34, s: -15, u: -8 } } },
      { t: 5.9, k: 0.2, hot: 0.6, p: { head: -0.16, tilt: 0.1 } },
      // it burns at the first touch
      { t: 6.5, k: 0.7, hot: 0.8, p: { crouch: 24, lean: 1.05, head: -0.45, hL: { f: 15, s: -14, u: -8 }, jaw: 0 }, shake: 0.02 },
      { t: 7.2, k: 4, hot: 1, st: [[-8, 17], [10, -17]], p: { crouch: 2, fwd: 5, lean: -0.5, head: -0.3, hL: { f: -2, s: -36, u: 13 }, hR: { f: -2, s: 36, u: 10 }, wy: 1.3, wp: 0.5, jaw: 1.2 }, shake: 0.012 },
      { t: 8.7, k: 0.5, hot: 0, st: [[-9, 14], [11, -13]], p: ES_LOW },
    ],
    ev: [
      [0, T => { T.last = { f: 61, s: -14, t: 0, lit: false }; }],
      [2.26, T => { EsField.scorch(150); Cam.shake(24, 0.5); FX.ring(T.x, T.y, 20, 260, '#ffd0dc', 0.5, 12); FX.dust(T.x, T.y, 18, 0, { color: '#8a6a70' }); for (let i = 0; i < 70; i++) T.petal(T.x + rand(-110, 110), T.y + rand(-110, 110), 5, true); }],
      [5.95, T => { T.last.lit = true; }],
      [7.22, T => { T.last = null; EsField.at.x = T.x; EsField.at.y = T.y; EsField.burning = true; Cam.shake(18, 1.1); FX.ring(T.x, T.y, 30, 420, '#ff5c90', 0.6, 18); }],
    ],
  },

  // ---- the wings
  change: {
    name: 'The wings', phase: 3, dur: 23.8, sw: ES_B, look: 2, line: 'It asked for this once. It has forgotten why.',
    keys: [
      { t: 0, k: 0.8, st: [[4, 18], [1, -18]], p: { ...ES_TWIN, ...ES_WING.none, bulge: 0.2 } },
      // something moves in its back
      { t: 0.5, k: 4, hot: 0.6, p: { crouch: 8, lean: 0.25, twist: 0.5, side: -0.3, head: -0.3, turn: 0.6, tilt: -0.4, hR: { f: 6, s: 34, u: -2 }, hL: { f: 4, s: -31, u: -10 }, bulge: 0.55 }, shake: 0.02 },
      { t: 1.15, k: 4, p: { crouch: 19, lean: 1.05, twist: -0.4, side: 0.25, head: 0, turn: -0.4, tilt: 0.4, hR: { f: 13, s: 24, u: -14 }, hL: { f: 13, s: -24, u: -14 }, bulge: 0.35 }, shake: 0.03 },
      // it drops its swords and takes its face in its hands
      { t: 1.8, k: 2.6, sw: ES_0, p: { crouch: 12, lean: 0.09, twist: 0, side: 0, turn: 0, tilt: 0, head: -0.3, face: 1, hR: { f: 17, s: 5, u: 9 }, hL: { f: 17, s: -5, u: 9 } }, shake: 0.02 },
      { t: 2.6, k: 1.8, st: [[-13, 12], [5, -13]], p: { crouch: 23, fwd: -3, lean: -0.06, twist: 0.3, head: -0.22, tilt: 0.3, bulge: 0.6 }, shake: 0.03 },
      { t: 3.3, k: 2.2, p: { lean: 0.24, twist: -0.6, hyaw: -0.2, side: 0.38, head: -0.2, tilt: -0.5, bulge: 0.8 }, shake: 0.04 },
      { t: 3.95, k: 2.6, p: { crouch: 20, lean: -0.28, twist: 0.65, hyaw: 0.2, side: -0.35, head: 0.1, tilt: 0.5, bulge: 1 }, shake: 0.045 },
      { t: 4.6, k: 2, p: { crouch: 26, lean: 0.28, twist: 0.1, hyaw: 0, side: 0.1, head: -0.3, tilt: 0, bulge: 1.15 }, shake: 0.06 },
      // the right one: first only the point, then all of it
      { t: 5.3, k: 7, w: 'spear', hot: 1, p: { crouch: 18, fwd: 5, lean: -0.49, twist: 0.5, side: -0.35, head: 0.28, tilt: 0.35, jaw: 1.2, gR: 0.3, gL: 0, wet: 1, bulge: 1 } },
      { t: 5.75, k: 1.5, p: { crouch: 24, lean: 0.09, twist: 0.2, side: -0.1, head: -0.2, jaw: 0.7 }, shake: 0.06 },
      { t: 6.4, k: 7, p: { crouch: 22, lean: 0.16, twist: -0.6, side: 0.42, head: 0, tilt: -0.5, jaw: 1.2, gR: 0.92 } },
      { t: 6.9, k: 1.2, hot: 0.6, p: { crouch: 26, lean: 0.28, twist: -0.1, side: 0.2, head: -0.3, jaw: 0.3, wD: 0.1 }, shake: 0.035 },
      // it thinks that was all. Then the left one
      { t: 7.9, k: 0.6, hot: 0.2, p: { lean: 0.16, side: 0.05, head: -0.25, jaw: 0.1 } },
      { t: 8.75, k: 7, hot: 1, p: { crouch: 17, fwd: 6, lean: -0.53, twist: -0.6, side: 0.4, head: 0.3, tilt: -0.4, jaw: 1.2, gL: 0.5, wD: -0.1 } },
      { t: 9.15, k: 7, p: { crouch: 23, lean: 0.09, twist: 0.55, side: -0.4, tilt: 0.5, gL: 0.92 } },
      { t: 9.7, k: 0.9, hot: 0.4, p: { crouch: 26, fwd: -3, lean: 0.28, twist: 0, side: 0, head: -0.35, tilt: 0, jaw: 0, gR: 1, gL: 1, wD: 0, bulge: 0 }, shake: 0.025 },
      { t: 10.7, k: 0.5, hot: 0, p: { lean: 0.24 } },
      // quiet. They peel open, still soaked, and so heavy that they hang
      { t: 11.3, k: 0.2, p: { crouch: 25, lean: 0.2, ...ES_WING.heavy, furl: 0.5, wI: -0.8, wet: 1 }, shake: 0.012 },
      { t: 12.1, k: 0.34, w: 'heavy', holy: 0.15, p: { lean: 0.14, head: -0.25, wet: 1 }, shake: 0.014 },
      // it gathers itself, and they draw up and back
      { t: 13.9, k: 0.62, w: 'drawn', p: { crouch: 29, fwd: -5, lean: 0.46, head: -0.4, jaw: 0.1 }, shake: 0.02 },
      // and all at once they are thrown as wide as they go
      { t: 14.8, k: 7, w: 'wide', hot: 0.4, p: { crouch: 15, fwd: 5, lean: -0.42, head: 0.22, jaw: 0.9, face: 0, hR: { f: -5, s: 32, u: -4 }, hL: { f: -5, s: -32, u: -4 }, ry: -0.35, rp: 0, ly: -0.75, lp: 0, wet: 0.42 } },
      // the rest is shaken off
      { t: 15.2, k: 2.4, flut: 1, p: { crouch: 18, fwd: 1, lean: -0.22, head: 0.1, jaw: 0.3, wU: 0.86, wF: 0.6, wH: 0.36 } },
      { t: 15.5, k: 0.55, flut: 0.9, p: { wet: -0.06 } },
      { t: 16.35, k: 0.8, flut: 0, hot: 0, w: 'open', p: { crouch: 21, lean: -0.08, head: 0.05, jaw: 0.05, wet: 0, hR: { f: 4, s: 29, u: -15 }, hL: { f: 4, s: -29, u: -15 } } },
      { t: 17.0, k: 0.3, p: { lean: 0.02, head: -0.08, wU: 0.94, wF: 0.66, wH: 0.36 } },
      // One swing, without a stop in it. (flow: its body follows a curve through these, and reaches each
      // one as the next begins.) It sways away, then pours down onto the silver
      { t: 17.9, flow: 1, w: 'rest', p: { crouch: 20, fwd: 0, lean: 0.2, twist: -0.3, side: -0.12, hyaw: -0.1, head: 0, turn: 0.3, tilt: -0.1, hR: { f: 2, s: 33, u: -2 }, hL: { f: 8, s: -27, u: -14 }, wD: 0.06 } },
      { t: 18.35, flow: 1, p: { crouch: 25, fwd: 3, lean: 0.95, twist: 0.28, side: 0.3, hyaw: 0.15, head: 0.1, turn: 0.35, tilt: 0.12, grabR: 1, hR: { f: 12, s: 30, u: -24 }, hL: { f: -5, s: -32, u: -6 }, wU: 1.1, wS: 0.5, wD: -0.2 } },
      // the weight of it swings round in front, and carries its other hand down to the crystal
      { t: 18.95, flow: 1, st: [[-8, 17], [5, -14]], p: { crouch: 25, fwd: 4, lean: 1.0, twist: -0.36, side: -0.28, hyaw: -0.15, turn: -0.35, tilt: -0.12, grabR: 0, grabL: 1, hR: { f: 12, s: 34, u: -16 }, ry: 1.15, rp: 0.02, hL: { f: 22, s: -16, u: -24 }, wD: 0.2 } },
      // up, with both blades swinging out and over
      { t: 19.5, flow: 1, st: [[-6, 16], [5, -15]], p: { crouch: 14, fwd: 1, lean: 0.4, twist: 0.3, side: 0.08, hyaw: 0.1, head: -0.05, turn: 0.1, tilt: 0.05, grabL: 0, hR: { f: -5, s: 34, u: -2 }, ry: 1.85, rp: 0.4, hL: { f: 20, s: -27, u: -14 }, ly: -0.95, lp: -0.02, wD: -0.1 } },
      { t: 20.0, flow: 1, st: [[-5, 13], [5, -13]], p: { crouch: 4, fwd: 2, lean: -0.08, twist: -0.06, side: 0, hyaw: 0, head: 0, turn: 0, tilt: 0, hR: { f: 4, s: 30, u: 14 }, ry: 1.2, rp: 1.1, hL: { f: 4, s: -30, u: 12 }, ly: -1.5, lp: 0.9, ...ES_WING.open, wD: 0 } },
      // and down again into the coil before the roar
      { t: 20.5, flow: 1, p: { crouch: 12, fwd: -2, lean: 0.62, twist: 0, head: -0.35, hR: { f: 12, s: 27, u: -17 }, ry: 0.7, rp: -0.15, hL: { f: 12, s: -27, u: -17 }, ly: -0.7, lp: -0.15, ...ES_WING.fold } },
      // the roar
      { t: 21.1, k: 4.5, hot: 1, w: 'high', p: { crouch: 2, fwd: 6, lean: -0.5, head: -0.25, jaw: 1.25, hR: { f: -2, s: 36, u: 6 }, hL: { f: -2, s: -36, u: 6 }, wy: 1.1, wp: 0.45, vy: -1.1, vp: 0.45 }, shake: 0.016 },
      { t: 22.8, k: 0.6, hot: 0, st: ES_ANGEL.stand, p: { ...ES_ANGEL, wet: 0, bulge: 0 } },
    ],
    ev: [
      [1.82, T => { T.drop('silver', 8, 46, -0.35); T.drop('crystal', 26, -24, -0.75); }],
      [2.15, T => { Cam.shake(5, 0.15); }],
      [5.32, T => { T.gore(1, 46, 1); Cam.shake(15, 0.35); }], [6.42, T => { T.gore(1, 80, 1.5); Cam.shake(20, 0.4); }],
      [8.77, T => { T.gore(-1, 70, 1.3); Cam.shake(17, 0.35); }], [9.17, T => { T.gore(-1, 80, 1.6); Cam.shake(20, 0.4); }],
      [11.35, T => { for (const s of [1, -1]) T.gore(s, 14, 0.8); }],
      // the blood leaves as the wings move, not all at once
      [14.8, T => { T.whoosh(); T.fling(34, 0.8, 5); }], [14.84, T => T.fling(64, 1.1, 10)], [14.88, T => T.fling(60, 0.95, 8)], [14.93, T => T.fling(36, 0.7, 4)],
      [18.99, T => T.take('silver')], [19.54, T => T.take('crystal')],
      [21.12, T => { Cam.shake(20, 1.3); for (const [r, w] of [[260, 14], [420, 18]]) FX.ring(T.x, T.y, 30, r, '#ffe6a8', 0.7, w); T.shed = 2; for (let i = 0; i < 40; i++) T.petal(T.x + rand(-150, 150), T.y + rand(-150, 150), 6, true, true); }],
    ],
  },

  // ---- its left wing, broken (from behind, in phase 2): it drops its swords, tears the wing off itself, throws it
  // away and picks its swords up again. It flies on with one wing. (the user, 2026-12-05)
  rip: {
    name: 'The torn wing', phase: 3, wings: true, dur: 16.7, sw: ES_B, look: 2,
    keys: [
      { t: 0, k: 3.5, hot: 0.8, st: [[2, 18], [-2, -18]], p: { ...ES_ANGEL, ...ES_WING.rest, crouch: 18, fwd: 4, lean: 0.7, twist: 0.3, side: -0.3, head: -0.25, turn: -0.3, tilt: 0.3, jaw: 1.15, hR: { f: 10, s: 30, u: -10 }, hL: { f: 6, s: -34, u: -4 }, lk: 1, lU: 1.3, lF: 1.0, lH: 0.8, lI: -0.9, lS: 0.15, lfu: 0 }, shake: 0.05 },
      // it hangs, broken
      { t: 0.6, k: 1.6, hot: 0.4, w: 'heavy', p: { crouch: 25, fwd: 0, lean: 0.55, twist: 0.15, side: -0.36, head: -0.05, turn: -0.1, tilt: 0.35, jaw: 0.6, hR: { f: 12, s: 28, u: -16 }, hL: { f: 4, s: -30, u: -20 }, lU: 0.3, lF: -0.7, lH: -1.25, lI: -1.85, lS: 0.6, lfu: 0.12 }, shake: 0.02 },
      // it looks round at it
      { t: 1.5, k: 1, hot: 0, p: { crouch: 22, lean: 0.3, twist: -0.35, side: -0.2, hyaw: -0.1, head: -0.15, turn: -0.95, tilt: 0.25, jaw: 0.2 } },
      // and lets its swords fall
      { t: 2.3, k: 2.4, sw: ES_0, p: { crouch: 20, lean: 0.36, twist: -0.1, side: -0.1, hyaw: 0, turn: -0.5, tilt: 0.1, jaw: 0.1, hR: { f: 6, s: 26, u: -24 }, hL: { f: 6, s: -26, u: -24 } } },
      // its right hand comes up across its chest
      { t: 2.9, k: 1.5, p: { crouch: 21, lean: 0.4, twist: -0.22, side: -0.12, turn: -0.62, tilt: 0.16, hR: { f: 10, s: 6, u: 4 }, lU: 0.5, lF: -0.4, lH: -1.0, lS: 0.3 } },
      // over its left shoulder, and closes on the bone of the wing
      { t: 3.5, k: 1.4, st: [[-4, 20], [8, -17]], p: { crouch: 21, lean: 0.42, twist: -0.3, side: -0.12, turn: -0.7, tilt: 0.2, hR: { f: 4, s: -8, u: 16 }, holdW: 1, hL: { f: 16, s: -20, u: -18 }, lU: 1.15, lF: 0.45, lH: -0.4, lI: -1.6, lS: -0.3, lfu: 0.2 } },
      // it pulls: the wing comes forward over its shoulder, and won't come away
      { t: 4.2, k: 1.9, hot: 0.6, w: 'open', p: { crouch: 26, fwd: 3, lean: 0.4, twist: 0.1, side: 0.16, turn: -0.2, tilt: -0.1, jaw: 1.2, hL: { f: 18, s: -16, u: -22 }, lU: 0.7, lF: -0.2, lH: -0.9, lI: -1.8, lS: -0.7, lfu: 0.3 }, shake: 0.05 },
      { t: 4.8, k: 0.9, p: { twist: 0.18, lean: 0.46, side: 0.22, crouch: 27, lS: -0.88, lU: 0.6 }, shake: 0.065 },
      // it lets it go back a little, and gets a better hold
      { t: 5.4, k: 1, hot: 0.2, p: { crouch: 22, fwd: 0, lean: 0.5, twist: -0.12, side: 0.04, turn: -0.45, tilt: 0.15, jaw: 0.3, lU: 0.85, lF: 0.1, lH: -0.7, lS: -0.55 }, shake: 0.02 },
      // gathers itself
      { t: 5.9, k: 1.2, hot: 0.5, p: { crouch: 25, fwd: 2, lean: 0.62, twist: 0.08, side: 0.12, turn: -0.3, tilt: 0, jaw: 1.0, lU: 0.7, lF: -0.1, lH: -0.8, lS: -0.75 }, shake: 0.03 },
      // and tears it off
      { t: 6.45, k: 5, hot: 1, st: [[-6, 21], [10, -16]], p: { crouch: 27, fwd: 5, lean: 0.95, twist: 0.45, side: 0.22, hyaw: 0.15, turn: 0.3, tilt: -0.3, head: 0.1, jaw: 1.25, holdW: 0, hR: { f: 20, s: 22, u: -20 }, hL: { f: 16, s: -26, u: -22 }, lU: 0.05, lF: -0.45, lH: -1.0, lI: -1.85, lS: 0.02, lfu: 0.3 }, shake: 0.03 },
      // it staggers with it
      { t: 6.95, k: 1.2, hot: 0.5, w: 'heavy', p: { crouch: 20, fwd: 1, lean: 0.4, twist: 0.4, side: -0.12, hyaw: 0.05, turn: 0.2, tilt: 0.1, head: -0.2, jaw: 0.9, hR: { f: 14, s: 32, u: -12 }, hL: { f: 8, s: -28, u: -16 }, lU: 0.25, lF: -0.3, lH: -0.9 }, shake: 0.02 },
      // and looks at what it holds
      { t: 7.5, k: 1, hot: 0.3, p: { crouch: 19, fwd: 0, lean: 0.36, twist: 0.25, side: -0.05, hyaw: 0.2, turn: 0.25, tilt: 0.12, head: 0.1, jaw: 0.4, hR: { f: 16, s: 18, u: 0 } } },
      // draws it back across its body
      { t: 8.25, k: 1.4, hot: 0.2, st: [[-2, 19], [6, -18]], p: { crouch: 18, fwd: -2, lean: 0.25, twist: -0.75, side: -0.2, hyaw: -0.2, turn: 0.15, tilt: 0.2, head: -0.05, jaw: 0.2, hR: { f: 2, s: -16, u: 8 }, hL: { f: 10, s: -24, u: -18 }, lU: 0.35, lF: -0.15, lH: -0.75, lS: 0.1 } },
      // and throws it away
      { t: 8.85, k: 4.5, hot: 0.7, st: [[4, 20], [-4, -19]], p: { crouch: 14, fwd: 5, lean: 0.55, twist: 0.8, side: 0.18, hyaw: 0.2, turn: 0.35, tilt: -0.15, head: 0.05, jaw: 0.8, hR: { f: 26, s: 34, u: 4 }, hL: { f: 4, s: -30, u: -14 }, lU: 0.05, lF: 0.1, lH: -0.2, lS: -0.1 } },
      { t: 9.35, k: 1.1, hot: 0.2, p: { crouch: 20, lean: 0.5, twist: 0.45, side: 0.05, hyaw: 0.1, turn: 0.2, jaw: 0.3, hR: { f: 14, s: 32, u: -16 } } },
      // breathes, bent over
      { t: 9.8, k: 0.9, hot: 0, p: { crouch: 22, fwd: 0, lean: 0.45, twist: 0.1, side: 0, hyaw: 0, turn: 0.05, tilt: 0.05, head: -0.1, jaw: 0.6, hR: { f: 10, s: 30, u: -18 }, hL: { f: 8, s: -30, u: -18 } }, shake: 0.008 },
      // the roar, with one wing
      { t: 10.4, k: 3.5, hot: 1, w: 'high', p: { crouch: 2, fwd: 6, lean: -0.5, twist: 0, side: 0, hyaw: 0, turn: 0, tilt: 0, head: -0.25, jaw: 1.25, hR: { f: -2, s: 36, u: 6 }, hL: { f: -2, s: -36, u: 6 } }, shake: 0.016 },
      { t: 12.0, k: 0.7, hot: 0, w: 'open', p: { crouch: 21, lean: -0.08, head: 0.05, jaw: 0.05, hR: { f: 4, s: 29, u: -15 }, hL: { f: 4, s: -29, u: -15 } } },
      // then its swords, the same as when its wings first came
      { t: 12.5, flow: 1, w: 'rest', p: { crouch: 20, fwd: 0, lean: 0.2, twist: -0.3, side: -0.12, hyaw: -0.1, head: 0, turn: 0.3, tilt: -0.1, hR: { f: 2, s: 33, u: -2 }, hL: { f: 8, s: -27, u: -14 }, wD: 0.06 } },
      { t: 12.95, flow: 1, p: { crouch: 25, fwd: 3, lean: 0.95, twist: 0.28, side: 0.3, hyaw: 0.15, head: 0.1, turn: 0.35, tilt: 0.12, grabR: 1, hR: { f: 12, s: 30, u: -24 }, hL: { f: -5, s: -32, u: -6 }, wU: 1.1, wS: 0.5, wD: -0.2 } },
      { t: 13.55, flow: 1, st: [[-8, 17], [5, -14]], p: { crouch: 25, fwd: 4, lean: 1.0, twist: -0.36, side: -0.28, hyaw: -0.15, turn: -0.35, tilt: -0.12, grabR: 0, grabL: 1, hR: { f: 12, s: 34, u: -16 }, ry: 1.15, rp: 0.02, hL: { f: 22, s: -16, u: -24 }, wD: 0.2 } },
      { t: 14.1, flow: 1, st: [[-6, 16], [5, -15]], p: { crouch: 14, fwd: 1, lean: 0.4, twist: 0.3, side: 0.08, hyaw: 0.1, head: -0.05, turn: 0.1, tilt: 0.05, grabL: 0, hR: { f: -5, s: 34, u: -2 }, ry: 1.85, rp: 0.4, hL: { f: 20, s: -27, u: -14 }, ly: -0.95, lp: -0.02, wD: -0.1 } },
      { t: 14.6, flow: 1, st: [[-5, 13], [5, -13]], p: { crouch: 4, fwd: 2, lean: -0.08, twist: -0.06, side: 0, hyaw: 0, head: 0, turn: 0, tilt: 0, hR: { f: 4, s: 30, u: 14 }, ry: 1.2, rp: 1.1, hL: { f: 4, s: -30, u: 12 }, ly: -1.5, lp: 0.9, ...ES_WING.open, wD: 0 } },
      { t: 15.1, flow: 1, p: { crouch: 12, fwd: -2, lean: 0.62, twist: 0, head: -0.35, hR: { f: 12, s: 27, u: -17 }, ry: 0.7, rp: -0.15, hL: { f: 12, s: -27, u: -17 }, ly: -0.7, lp: -0.15, ...ES_WING.fold } },
      { t: 15.8, k: 0.6, st: ES_ANGEL.stand, p: { ...ES_ANGEL, ...ES_WING.rest, lk: 0, wet: 0 } },
    ],
    ev: [
      [0.02, T => { T.gore(-1, 40, 1.1); Cam.shake(14, 0.35); for (let i = 0; i < 6; i++) { const p = T.feather(-1, Math.random(), rand(0.4, 1)); T.plume(p.x, p.y, p.z); } }],
      [2.32, T => { T.drop('silver', 8, 46, -0.35); T.drop('crystal', 26, -24, -0.75); }],
      [3.55, T => Cam.shake(5, 0.15)],
      [4.22, T => { T.gore(-1, 30, 0.9); Cam.shake(9, 0.3); }], [4.82, T => { T.gore(-1, 24, 0.8); T.rip(4, 0.6); }],
      [5.95, T => { T.rip(2, 0.4); Cam.shake(6, 0.25); }],
      [6.47, T => T.tear()],
      [8.92, T => T.toss()],
      [10.42, T => { Cam.shake(18, 1.2); FX.ring(T.x, T.y, 30, 320, '#ffe6a8', 0.6, 16); T.shed = 0.8; }],
      [13.59, T => T.take('silver')], [14.14, T => T.take('crystal')],
    ],
  },

  // ---- phase 2
  angel: { name: 'Standing', phase: 2, loop: 9, sw: ES_B, pose: T => { const P = esStand(T, ES_ANGEL), b = Math.sin(T.clock * 1.1); return { ...P, crouch: P.crouch * 0.5, wU: ES_WING.rest.wU + b * 0.05, wF: ES_WING.rest.wF + b * 0.1, wH: ES_WING.rest.wH + Math.sin(T.clock * 1.1 - 0.5) * 0.12 }; } },
  hover: { name: 'Hovering', phase: 2, loop: 9, sw: ES_B, pose: T => esHover(T) },
  embrace: {
    name: 'Embrace', phase: 2, dur: 4.6, sw: ES_B,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      // the wings close round it until only its horns show
      { t: 0.2, k: 0.5, hot: 0.4, w: 'wrap', p: { crouch: 13, lean: 0.5, head: -0.4, hR: { f: 11, s: 12, u: -6 }, hL: { f: 11, s: -12, u: -6 }, wy: -0.5, wp: -0.6, vy: 0.5, vp: -0.6 } },
      { t: 1.4, k: 0.8, hot: 1, p: { crouch: 18, lean: 0.62 }, shake: 0.012 },
      { t: 1.8, k: 5, w: 'high', p: { crouch: -2, fwd: 4, lean: -0.36, head: -0.2, jaw: 1, hR: { f: 1, s: 37, u: 4 }, hL: { f: 1, s: -37, u: 4 }, wy: 1.4, wp: 0.2, vy: -1.4, vp: 0.2 } },
      { t: 2.5, k: 0.6, hot: 0.2, w: 'open', p: { lean: -0.2, jaw: 0.3 } },
      { t: 3.4, k: 0.5, hot: 0, p: ES_ANGEL },
    ],
    warn: [[0.35, 1.85, T => { const p = T.spot(0, 0); return Shape.circle(p.x, p.y, 330); }]],
    ev: [[1.81, T => { esSlash(T, 'holy', { z: 70, a0: 0.1, a1: 3.1, tilt: 0.1, r: 300, w: 60 }); esSlash(T, 'holy', { z: 70, a0: -0.1, a1: -3.1, tilt: -0.1, r: 300, w: 60 }); FX.ring(T.x, T.y, 60, 330, '#ffe6a8', 0.5, 20); T.shed = 1.2; Cam.shake(18, 0.4); }]],
  },
  skyreap: {
    name: 'Skyreap (off screen)', phase: 2, dur: 7.2, sw: ES_B, wide: true, free: true,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      { t: 0.2, k: 0.7, w: 'high', p: { crouch: 25, fwd: -3, lean: 0.95, head: 0.1, hR: { f: -5, s: 29, u: -4 }, hL: { f: -5, s: -29, u: -4 }, wy: 2, wp: 0.4, vy: -2, vp: 0.4 } },
      // one downstroke, and it's gone
      { t: 1.0, k: 5, w: 'down', hot: 0.6, z: 900, zin: 0.6, air: [[-4, 5, -38], [2, -5, -38]], p: { crouch: -3, lean: -0.1, head: 0.2, hR: { f: 0, s: 23, u: -23 }, hL: { f: 0, s: -23, u: -23 }, wp: -1.2, vp: -1.2 } },
      // low across the whole field, both blades out
      { t: 2.1, k: 6, tp: [-540, 0], z: 14, zin: 0.01, w: 'dive', hot: 1, air: [[-30, 6, -10], [-32, -6, -12]], p: { crouch: 10, lean: 1.38, head: 0.8, twist: 0, hR: { f: -3, s: 38, u: 4 }, hL: { f: -3, s: -38, u: 4 }, ry: 1.75, rp: -0.1, ly: -1.75, lp: -0.1, jaw: 0.9 } },
      { t: 3.1, k: 6, at: [540, 0], in: 0.85, even: true, z: 10, zin: 0.4, p: {} },
      { t: 4.1, k: 6, tp: [0, 0], back: true, z: 620, zin: 0.01, w: 'high', hot: 0.3, air: ES_HANG, p: { ...ES_ANGEL, ...ES_WING.high, stand: null } },
      { t: 4.5, k: 1, z: 18, zin: 0.95, soft: true, w: 'open', p: {} },
      { t: 5.35, k: 2.2, w: 'down', z: 4, zin: 0.5, soft: true, p: {} },
      { t: 5.95, k: 0.7, hot: 0, z: 0, zin: 0.15, st: ES_ANGEL.stand, p: ES_ANGEL },
    ],
    warn: [[1.75, 3.62, T => { const p = T.point(-560, 0); return Shape.lane(p.x, p.y, T.dir, 2130, 190); }]],
    ev: [[1.0, T => { FX.dust(T.x, T.y, 20, 0, { color: '#8a7f8c' }); FX.ring(T.x, T.y, 30, 240, '#fff2c8', 0.45, 14); T.shed = 0.9; Cam.shake(12, 0.3); }], [3.12, T => { T.trail = 0.85; T.shed = 0.85; Cam.shake(16, 0.8); }], [5.5, T => FX.dust(T.x, T.y, 10, 0, { color: '#8a7f8c' })]],
  },
  litany: {
    name: 'Litany (feathers)', phase: 2, dur: 7, sw: ES_B, wide: true, hover: 34,
    keys: [
      { t: 0, k: 0.8, st: ES_ANGEL.stand, p: ES_ANGEL },
      { t: 0.15, k: 0.9, w: 'high', p: { crouch: 12, lean: 0.5 } },
      { t: 0.6, k: 2.6, w: 'down', z: 34, zin: 0.5, soft: true, air: ES_HANG, p: { crouch: 0, lean: 0 } },
      // it hangs there with its arms wide, and the feathers come away
      { t: 1.15, k: 0.6, w: 'open', hot: 0.7, p: { lean: -0.16, head: -0.15, hR: { f: 3, s: 36, u: 9 }, hL: { f: 3, s: -36, u: 9 }, wy: 0.6, wp: 1.1, vy: -0.6, vp: 1.1 } },
      { t: 2.75, k: 5, hot: 1, p: { lean: 0.4, head: -0.25, jaw: 0.9, hR: { f: 20, s: 21, u: -5 }, hL: { f: 20, s: -21, u: -5 }, wy: -0.1, wp: 0.1, vy: 0.1, vp: 0.1, ...ES_WING.down } },
      { t: 4.75, k: 0.7, hot: 0.2, w: 'open', p: { lean: 0.1, jaw: 0, hR: ES_ANGEL.hR, hL: ES_ANGEL.hL } },
      { t: 5.4, k: 1.4, z: 0, zin: 0.6, soft: true, w: 'down', p: {} },
      { t: 6.0, k: 0.7, hot: 0, st: ES_ANGEL.stand, p: ES_ANGEL },
    ],
    warn: [0, 1, 2, 3, 4, 5, 6].map(i => [1.5 + i * 0.12, esLit(i), T => { const p = T.spot(...ES_LANCE[i]); return Shape.circle(p.x, p.y, 72); }]),
    ev: [[1.3, T => T.lances()]],
  },
};
// where Litany's feathers land, forward and right of it
// An action played faster: every time, rate and event comes sooner by k (0.6 is 40% shorter)
function esFaster(A, k) {
  return { ...A, dur: A.dur * k, keys: A.keys.map(q => ({ ...q, t: q.t * k, ...(q.k ? { k: q.k / k } : {}) })), ev: A.ev.map(([t, f]) => [t * k, f]) };
}
ES_ACTS.rip2 = esFaster(ES_ACTS.rip, 0.5);

const ES_LANCE = [[118, 0], [118, 80], [49, 40], [49, -40], [118, -80], [187, -40], [187, 40]];

const ES_FLAT = {
  box: [81, 81, 54], tilt: 0.5, pal: ESCHAR.pal, light: ESCHAR.light,   // room for its longer blades (ES_BLADE)
  paint(M, J, K, f) { const w = f.m.broke || {}, p = M.L(J.O), d0 = (ES_SNAP.silver = !!w.silver, ES_SNAP.crystal = !!w.crystal), d = M.norm(M.D(J.d)); ES_sword(M, f.m.id, p, d, M.norm(M.D(J.s)), 0, 0); M.flush(); },
};

// The wing it tore off, on its own. J: its torn end (O), and which ways it runs (S), across (U) and up from its face (F)
const ES_BOX = ESCHAR.box, ES_BOXW = [250, 300, 130];
const ES_LOOSE = {
  box: [200, 190, 120], tilt: 0.5, pal: ESCHAR.pal, light: ESCHAR.light,
  W: { gR: 0, gL: 1, furl: 0.12, wU: 0.62, wF: 0.12, wH: -0.35, wI: -1.55, wS: 0.06, wD: 0, wet: 0.36 },
  paint(M, J, K, f) {
    const p0 = M.L(J.O), S = M.norm(M.D(J.S)), U = M.norm(M.D(J.U)), F = M.norm(M.D(J.F));
    ES_wing(M, { F, S: { x: -S.x, y: -S.y, u: -S.u }, U }, p0, -1, 1, ES_LOOSE.W, f, { x: 0, y: 0, u: 0 }, { p0, free: true });
    M.ball(p0, 4.8, 'gore', 1.1); M.mass(p0, M.add(p0, S, -6), 2.6, 1.8, 'bone', 1.3);
    M.flush();
  },
};

class EsBody {
  constructor(x, y) {
    this.rig = ESCHAR.rig(x, y, 0.8);
    Object.assign(this, { x, y, z: 0, ang: 0, r: 44, isBoss: true, team: 'foe', state: 'show', type: 'eschar', home: { x, y }, bits: [], pools: [], seams: [], fires: [], lance: [], props: [], broke: {}, late: 0, vx: 0, vy: 0, pace: 0, clock: 0 });
    this.kit = { lamp: () => ({ r: 240 + this.hot * 190 + this.holy * 240, col: this.holy > 0.5 ? [200, 176, 140] : [255, 90, 135], a: 0.32 + this.hot * 0.3 + this.holy * 0.06 }) };
    this.hot = this.holy = this.orb = 0;
    this.play('silver', 0.8);
  }

  // Carries on from here, in the pose it is in.
  go(id, dir = this.dir) {
    const A = ES_ACTS[id], R = this.rig;
    this.late = angDiff(dir, this.ang + this.late);
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, ei: 0, n: -1, key: null, off: 0, side: 0, goal: 0, rawAt: 0, slide: 0, fit: 1, extra: 0, feet: null, move: null, base: { x: this.x, y: this.y }, shed: 0, trail: 0, spit: 0, suck: 0, scrape: 0, last: null, flutTo: 0, kept: true, speed: 0, zGoal: 0 });
    this.zMove = this.z > 0.5 && A.keys ? { t: 0, dur: 0.3, a: this.z, b: 0, soft: true } : null;
    if (A.pose) this.air = null;
    // a turn that went all the way round is the same as none
    R.c.yaw = angDiff(0, R.c.yaw); R.t.yaw = angDiff(0, R.t.yaw || 0);
    this.full = this.winged ? { ...ES_WING.rest } : {};
    this.fulls = []; if (A.keys) for (const k of A.keys) this.fulls.push(esMerge({ ...ES_POSE, ...(this.fulls[this.fulls.length - 1] || this.full) }, k));
  }
  // Turns the whole action to face another way, round where it is now.
  aim(dir) {
    const d = angDiff(this.dir, dir);
    if (!d) return;
    this.dir += d; this.ang += d; this.late -= d * 0.35;
    const c = Math.cos(this.dir), n = Math.sin(this.dir);
    this.base = { x: this.x - (this.off * c - this.side * n) * AU, y: this.y - (this.off * n + this.side * c) * AU };
  }
  // Where it will be once an action's own count of how far it goes reaches raw, and a point from there:
  // f and s are the action's own, like spot's.
  far(raw) { const d = raw - this.rawAt; return this.goal + d * (d > 0 ? this.fit : 1); }
  ahead(raw, f = raw, s = 0) { return this.point(this.far(raw) + f - raw, s); }

  play(id, dir = this.dir) {
    const A = ES_ACTS[id], R = this.rig, p2 = A.phase === 2 || A.wings, back = (A.back || 0) * AU / 2;
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, clock: 0, ei: 0, n: -1, key: null, full: {}, sw: { ...A.sw }, bits: [], pools: [], seams: [], fires: [], lance: [], props: [], off: 0, side: 0, shed: 0, trail: 0, spit: 0, growing: 0, last: null, speed: 0, hot: 0, holy: p2 ? 1 : 0, orb: 0, zGoal: 0, feet: null, late: 0, goal: 0, rawAt: 0, slide: 0, fit: 1, extra: 0, kept: false });
    const go = A.go ? 250 : back;
    this.x = this.home.x - Math.cos(dir) * go; this.y = this.home.y - Math.sin(dir) * go;
    this.base = { x: this.x, y: this.y }; this.z = A.z0 ? A.z0 * AU : 0; this.zMove = null; this.move = null;
    this.fulls = []; if (A.keys) for (const k of A.keys) this.fulls.push(esMerge({ ...ES_POSE, ...this.fulls[this.fulls.length - 1] }, k));
    this.fxReset(); this.flutTo = 0; this.scrape = 0; this.suck = 0;
    R.reset(this.x, this.y, dir); R.time = 0; R.hooks = { R: this.sw.silver === 'home' ? 0 : 1, L: this.sw.crystal === 'home' ? 0 : 1 };
    if (A.pose) { for (let i = 0; i < 200; i++) { this.zGoal = 0; R.t = R.pose(A.pose(this)); R.z = this.z = this.zGoal * AU; R.update(STEP); } } else { const P = p2 && !A.keys[0].p.lk ? ES_ANGEL : A.keys[0].p; for (let i = 0; i < 200; i++) { R.t = R.pose(P); R.z = R.pz = this.z; R.update(STEP); } }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = this.z;
    EsField.at = { x: this.home.x, y: this.home.y };
    EsField.reset(A.field !== 'alive', p2 ? 900 : 0);
  }
  get silverK() { return this.broke.silver ? 0.82 : 1; }
  get bloomK() { return this.broke.horns ? 0.76 : 1; }
  get iceLen() { return this.broke.crystal ? 0.72 : 1; }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  // a point, in art pixels forward and right of where the action began
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  // the same, moved along by however much further than usual it has gone
  spot(f, s) { return this.point(f + this.slide, s); }

  update(dt) {
    const A = this.act, R = this.rig;
    if (this.extra > 0) this.extra -= dt; else this.t += dt;
    this.clock += dt; this.late *= Math.exp(-9 * dt);
    let P;
    if (A.pose) {
      P = A.pose(this);
      if (A.go) { this.speed = chase(this.speed, A.go(this), 4, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; }
      if (this.real) { R.vx = this.vx; R.vy = this.vy; this.hot = chase(this.hot, 0, 3, dt); this.orb = chase(this.orb, 0, 9, dt); this.holy = chase(this.holy, this.winged ? 1 : 0, 1.4, dt); } else { R.vx = Math.cos(this.dir) * this.speed; R.vy = Math.sin(this.dir) * this.speed; }
      this.z = chase(this.z, this.zGoal * AU, 7, dt);
    } else P = this.keyed(dt);
    while (A.ev && this.ei < A.ev.length && this.t >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    // off the ground, its feet travel with it
    if (this.air) for (const f of R.feet.ft) { f.x += this.x - R.x; f.y += this.y - R.y; f.u = Math.max(0, f.u + this.z - R.z); }
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang + this.late; R.t = R.pose(P);
    for (const [k, id] of [['R', 'silver'], ['L', 'crystal']]) R.hooks[k] = chase(R.hooks[k], this.sw[id] === 'home' ? 0 : 1, this.sw[id] === 'home' ? 30 : 22, dt);
    R.lostL = !!this.lost; R.heldW = !!this.held;
    R.flut = chase(R.flut || 0, this.flutTo, this.flutTo > R.flut ? 12 : 5, dt); R.flutP = R.flut > 0.01 ? (R.flutP || 0) + dt * 30 : 0;
    R.update(dt);
    this.world(dt);
  }

  keyed(dt) {
    const A = this.act, K = A.keys, R = this.rig;
    while (this.n + 1 < K.length && this.t >= K[this.n + 1].t - (K[this.n + 1].k >= 4 && !K[this.n + 1].tp ? 0.06 : 0)) {
      this.since = 0;
      const k = K[++this.n];
      this.prior = { ...ES_POSE, ...this.full };
      this.full = esMerge(this.full, k);
      if (k.flut !== undefined) this.flutTo = k.flut;
      if (k.tp) {
        if (k.swing) this.dir = this.ang = this.dir + k.swing;
        if (k.back && this.real && this.home2) { this.base = this.home2; this.dir = this.ang = this.home2.a; }
        const p = this.point(...k.tp); this.off = this.goal = this.rawAt = k.tp[0]; this.slide = 0; this.side = k.tp[1]; this.late = 0; this.move = null; this.z = k.z * AU; this.zMove = null;
        R.reset(p.x, p.y, this.dir); this.x = this.px = p.x; this.y = this.py = p.y; R.z = R.pz = this.pz = this.z;
        for (let i = 0; i < 60; i++) { R.t = R.pose({ ...this.full, legs: k.air }); R.x = p.x; R.y = p.y; R.update(STEP); }
      } else if (k.z !== undefined) this.zMove = { t: 0, dur: k.zin || 0.2, a: this.z, b: k.z * AU, soft: k.soft };
      if (k.at) { this.goal = this.far(k.at[0]); this.rawAt = k.at[0]; this.slide = this.goal - this.rawAt; this.move = { t: 0, dur: k.in || 0.2, a: [this.off, this.side], b: [this.goal, k.at[1]], even: k.even, back: this.goal < this.off }; }
      if (k.sw) this.sw = { ...k.sw };
      if (k.st) { this.plant(k.st.map(q => [q[0] + this.slide, q[1]]), k.k > 3 ? 0.14 : 0.36); this.air = null; }
      if (k.air) { this.air = k.air; this.feet = null; }
      this.key = k;
      for (const v of ['hot', 'holy', 'orb']) if (k[v] !== undefined) this[v + 'To'] = k[v]; else if (this.n === 0) this[v + 'To'] = !this.kept ? this[v] : v === 'holy' && this.winged ? 1 : 0;
      if (this.n === 0 && !k.air) this.air = null;
    }
    const k = this.key;
    this.hot = chase(this.hot, this.hotTo, 7, dt); this.holy = chase(this.holy, this.holyTo, 1.4, dt); this.orb = chase(this.orb, this.orbTo, 9, dt);
    const was = { x: this.x, y: this.y };
    if (this.move) { const m = this.move; m.t += dt; const q = clamp(m.t / m.dur, 0, 1), e = m.even ? q : 1 - (1 - q) ** 2.2; this.off = lerp(m.a[0], m.b[0], e); this.side = lerp(m.a[1], m.b[1], e); }
    const at = this.point(this.off, this.side);
    // it can't leave the arena, except when it flies out of sight
    if (this.real && !A.free) { const q = { ...at, r: 46 }; if (pitClamp(q)) { if (this.move && this.move.back) { this.base.x += q.x - at.x; this.base.y += q.y - at.y; } at.x = q.x; at.y = q.y; } }
    this.x = at.x; this.y = at.y;
    if (this.zMove) { const m = this.zMove; m.t += dt; const q = clamp(m.t / m.dur, 0, 1); this.z = lerp(m.a, m.b, m.soft ? smooth(q) : m.b > m.a ? 1 - (1 - q) ** 2 : q * q); }
    // only so that its skirt, mane and tail trail behind it. Its feet are planted by hand
    R.vx = clamp((this.x - was.x) / dt * 0.6, -900, 900); R.vy = clamp((this.y - was.y) / dt * 0.6, -900, 900);
    // it builds up speed as it goes, so even the hardest blow never snaps into place
    this.since += dt;
    const pose = { ...this.full, k: Math.min(k.k || 1, 2.3, 0.35 + this.since * 26) }, next = K[this.n + 1], gap = (next ? next.t : A.dur) - k.t, since = this.since;
    if (k.flow) {
      const i = this.n, F = this.fulls, at = j => K[j + 1].t, q = clamp((this.t - k.t) / gap, 0, 1), z = K[i - 1].flow ? F[i - 2] : null, c = next && next.flow ? F[i + 1] : null;
      for (const n in F[i]) { const a = F[i - 1][n], b = F[i][n]; if (a && b && (typeof b === 'number' || b.f !== undefined)) pose[n] = esCurve(z && z[n], a, b, c && c[n], z ? at(i - 1) - at(i - 2) : 1, gap, c ? at(i + 1) - at(i) : 1, q); else if (typeof b === 'number') pose[n] = esCurve(z && z[n], a || 0, b, c && c[n], z ? at(i - 1) - at(i - 2) : 1, gap, c ? at(i + 1) - at(i) : 1, q); }
      pose.k = 2;
    }
    // a held pose keeps going a little the way it was going, and breathes
    if (gap > 0.3 && !k.flow) {
      const on = smooth(clamp(since / gap, 0, 1)), go = on * (k.k > 2.5 ? 0.1 : 0.16), [x, y] = esWave(this.clock * 1.7), val = n => (pose[n] === undefined ? ES_POSE[n] : pose[n]);
      for (const n of ['lean', 'twist', 'side', 'crouch', 'fwd', 'hyaw', 'head', 'tilt']) pose[n] = val(n) + (val(n) - this.prior[n]) * go;
      pose.twist += x * 0.045 * on; pose.side += y * 0.035 * on; pose.crouch += y * on; pose.shift = x * 1.4 * on;
      for (const n of ['hR', 'hL']) { const a = val(n); pose[n] = { f: a.f + y * 0.8 * on, s: a.s, u: a.u + x * 0.8 * on }; }
    }
    if (A.hover && this.air) { const b = esBeat(this.clock * 0.9, 0.45); if (pose.k < 2) for (const n of ['wU', 'wF', 'wH']) pose[n] = val0(pose, n) + (b[n] - ES_WING.open[n]) * 0.6; }
    if (k.shake) { const m = Math.floor(this.t * 20), j = i => (hash2(m, i + 60) - 0.5) * 2 * k.shake; pose.lean = val0(pose, 'lean') + j(0); pose.twist = val0(pose, 'twist') + j(1) * 1.4; pose.side = val0(pose, 'side') + j(2); pose.crouch = val0(pose, 'crouch') + j(3) * 14; }
    if (this.air) pose.legs = this.air;
    else if (this.feet) {
      // (they stay where they are on the floor as it turns, until it has turned far enough to step round)
      let f = this.feet;
      if (f.t < f.dur) { f.x = this.base.x; f.y = this.base.y; f.dir = this.dir; } else if (Math.abs(angDiff(f.dir, this.dir)) > 0.2) f = this.plant(f.to, 0.22);
      f.t += dt; const q = clamp(f.t / f.dur, 0, 1), e = smooth(q), c = Math.cos(f.dir), n = Math.sin(f.dir), A2 = this.ang + this.late, ca = Math.cos(A2), sa = Math.sin(A2);
      pose.gnd = [0, 1].map(i => { const a = f.from[i], [bf, bs] = f.to[i], bx = f.x + (bf * c - bs * n) * AU, by = f.y + (bf * n + bs * c) * AU, d = Math.hypot(bx - a.x, by - a.y) / AU, x = (lerp(a.x, bx, e) - this.x) / AU, y = (lerp(a.y, by, e) - this.y) / AU; return [x * ca + y * sa, -x * sa + y * ca, Math.sin(q * Math.PI) * Math.min(6, d * 0.3)]; });
    }
    return pose;
  }

  // Steps both feet to new places, in art pixels from where the action began.
  plant(to, dur) { return (this.feet = { from: this.rig.feet.ft.map(f => ({ x: f.x, y: f.y })), to, t: 0, dur, x: this.base.x, y: this.base.y, dir: this.dir }); }

  // ---- what it leaves in the world: blood, feathers, petals, embers

  add(o) { if (this.bits.length < 900) this.bits.push({ t: 0, vx: 0, vy: 0, vz: 0, seed: rand(99), ...o }); }
  ember(x, y, z, v) { const a = rand(TAU), s = rand(0.2, 1) * v; this.add({ kind: 'ember', x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(40, 190), life: rand(0.4, 1) }); }
  petal(x, y, z, up, pale) { this.add({ kind: 'petal', x, y, z, vx: rand(-130, 130), vy: rand(-90, 90), vz: up ? rand(60, 330) : 0, life: rand(2, 4), pale }); }
  plume(x, y, z) { this.add({ kind: 'plume', x, y, z, vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(-10, 50), life: rand(2.4, 4.4) }); }
  glint(p, col) { for (let i = 0; i < 12; i++) this.add({ kind: 'spark', x: p.x, y: p.y, z: p.u, vx: rand(-190, 190), vy: rand(-110, 110), vz: rand(-60, 260), life: rand(0.2, 0.5), col }); }
  // where a wing comes out
  root(sd) { const J = this.rig.J, o = vdir([J.cF, ES_ROOT[0] * AU], [J.cS, sd * ES_ROOT[1] * AU], [J.cU, ES_ROOT[2] * AU]); return { x: J.chest.x + o.x, y: J.chest.y + o.y, z: J.chest.u + o.u }; }
  gore(sd, n, power) {
    const p = this.root(sd), J = this.rig.J;
    for (let i = 0; i < n; i++) { const v = rand(0.25, 1) * 250 * power, s = sd * rand(-0.3, 1), b = rand(0.2, 1); this.add({ kind: 'blood', ...p, vx: (-J.cF.x * b + J.cS.x * s) * v, vy: (-J.cF.y * b + J.cS.y * s) * v, vz: rand(30, 330) * Math.sqrt(power), life: 3, big: Math.random() < 0.3 }); }
  }
  // a point on a wing: t from its tip (0) to its body (1), and q of the way along the feather there
  feather(sd, t, q) {
    const J = this.rig.J, W = J.wing, unit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    const U = unit(vdir([J.cU, 1], [{ x: 0, y: 0, u: 1 }, 0.9])), S = vdir([J.cS, sd]), d = J.cF.x * U.x + J.cF.y * U.y + J.cF.u * U.u, F = unit(vdir([J.cF, 1], [U, -d])), sw = (sd < 0 && W.L ? W.L : W).wS, curl = Math.min(0, sw);
    const dir = (e, w) => unit(vdir([S, Math.cos(e) * Math.cos(w)], [F, -(Math.abs(Math.cos(e)) * 0.75 + 0.25) * Math.sin(w)], [U, Math.sin(e)]));
    const r = this.root(sd), lift = W.wD * sd, g = W[sd > 0 ? 'gR' : 'gL'], A = sd < 0 && W.L ? W.L : W;
    let p = { x: r.x, y: r.y, u: r.z }, far = (1 - t * 0.94) * 90;
    for (const [e, w, l] of [[A.wU + lift, sw + 0.15, 33], [A.wF + lift, sw + curl * 1.05, 35], [A.wH + lift * 1.3, sw + curl * 1.7 + 0.1, 22]]) { const n = Math.min(far, l); if (n <= 0) break; p = vdir([p, 1], [dir(e, w), n * g * AU]); far -= l; }
    const ang = lerp(lerp(A.wH, A.wI, Math.pow(t, 0.82)), A.wF, A.furl * 0.88) + lift, o = vdir([p, 1], [dir(ang, lerp(sw + curl * 1.7, sw, smooth(t))), (t < 0.4 ? 70 : lerp(70, 46, (t - 0.4) / 0.6)) * q * g * AU]);
    return { x: o.x, y: o.y, z: Math.max(2, o.u) };
  }
  // blood thrown off both wings: loose drops, and ropes of it that stretch and break
  fling(n, power, ropes = 0) {
    const J = this.rig.J;
    for (const sd of [1, -1]) {
      const r = this.root(sd), go = (p, v, lift) => { const x = p.x - r.x, y = p.y - r.y, z = p.z - r.z, l = Math.hypot(x, y, z) || 1, b = rand(0.05, 0.6); return { vx: (x / l + J.cF.x * b) * v, vy: (y / l + J.cF.y * b) * v, vz: z / l * v * 0.75 + lift }; };
      for (let i = 0; i < n; i++) { const p = this.feather(sd, Math.random(), rand(0.35, 1)); this.add({ kind: 'blood', ...p, ...go(p, rand(380, 1300) * power, rand(60, 260)), life: 4, big: Math.random() < 0.4, fat: Math.random() < 0.28 ? rand(1.4, 2.9) : 0, air: 3.6 }); }
      for (let i = 0; i < ropes; i++) {
        const t = (i + Math.random()) / ropes, v = rand(800, 1350) * power, lift = rand(90, 270), pts = [], a = this.feather(sd, t, 0.45), m = go(a, 1, 0);
        for (let k = 0; k < 9; k++) { const p = this.feather(sd, t, 0.45 + k * 0.07), s = v * (0.8 + k * 0.03 + rand(0.02)); pts.push({ ...p, vx: m.vx * s, vy: m.vy * s, vz: m.vz * s + lift + k * 5 }); }
        this.add({ kind: 'rope', x: a.x, y: a.y, z: 1, pts, w: rand(1.2, 3), life: 2.6 });
      }
    }
  }
  // a wing beat, felt along the floor
  gust(k) {
    const { x, y } = this;
    Cam.shake(12 * k + 4, 0.3); FX.ring(x, y, 40, 160 + 420 * k, '#d8ccc8', 0.4, 12);
    for (let i = 0; i < 46 * k; i++) { const a = rand(TAU), v = rand(600, 1200), r = rand(60, 200); this.add({ kind: 'wind', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: rand(4, 60), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.2, 0.45) }); }
    FX.dust(x, y, Math.round(26 * k), null, { color: '#5c4c58', speed: 420, life: 0.8, size: 9 });
  }
  // the gust that goes with it
  whoosh() {
    const { x, y } = this;
    this.holy = Math.max(this.holy, 0.45); this.holyTo = 1; this.shed = 5; this.growing = 1;
    Cam.shake(24, 0.5); FX.ring(x, y, 60, 620, '#d8ccc8', 0.42, 14);
    for (let i = 0; i < 46; i++) { const a = rand(TAU), v = rand(700, 1300), r = rand(120, 260); this.add({ kind: 'wind', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: rand(4, 90), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.2, 0.48) }); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; FX.dust(x + Math.cos(a) * 60, y + Math.sin(a) * 60, 5, a, { color: '#5c4c58', speed: 420, life: 0.9, size: 9 }); }
    for (const b of this.bits) if (b.kind === 'plume' || b.kind === 'petal') { const a = Math.atan2(b.y - y, b.x - x); b.vx += Math.cos(a) * 500; b.vy += Math.sin(a) * 500; }
    for (const sd of [1, -1]) for (let i = 0; i < 9; i++) { const p = this.feather(sd, Math.random(), rand(0.5, 1)); this.plume(p.x, p.y, p.z); const b = this.bits[this.bits.length - 1], a = Math.atan2(p.y - y, p.x - x); b.vx = Math.cos(a) * rand(200, 520); b.vy = Math.sin(a) * rand(200, 520); b.vz = rand(40, 200); }
  }
  // blood and strings of flesh pulled out of its back where the left wing is coming away
  rip(n, power) {
    const p = this.root(-1), J = this.rig.J;
    for (let i = 0; i < n; i++) {
      const v = rand(400, 900) * power, d = vdir([J.cS, -rand(0.4, 1)], [J.cF, rand(-0.6, 0.4)], [J.cU, rand(0.1, 0.8)]), pts = [];
      for (let k = 0; k < 9; k++) { const s = v * (0.75 + k * 0.035 + rand(0.02)); pts.push({ x: p.x, y: p.y, z: p.z, vx: d.x * s, vy: d.y * s, vz: d.u * s + rand(60, 200) + k * 6 }); }
      this.add({ kind: 'rope', x: p.x, y: p.y, z: 1, pts, w: rand(1.4, 3), life: 2.6 });
    }
  }
  // The wing comes away in its fist
  tear() {
    const p = this.root(-1);
    this.lost = this.held = true; this.broke = { ...this.broke, wingL: true };
    Cam.shake(26, 0.55); this.gore(-1, 90, 1.7); this.rip(9, 1.1);
    // a few feathers come loose, and are thrown clear of it
    for (let i = 0; i < 10; i++) { this.plume(p.x, p.y, p.z + rand(0, 40)); const b = this.bits[this.bits.length - 1], a = rand(TAU); b.vx = Math.cos(a) * rand(180, 420); b.vy = Math.sin(a) * rand(120, 300); b.vz = rand(60, 220); }
    for (let i = 0; i < 12; i++) this.add({ kind: 'spark', x: p.x, y: p.y, z: p.z, vx: rand(-200, 200), vy: rand(-160, 160), vz: rand(40, 300), life: rand(0.2, 0.5), col: '#e0cab4' });
  }
  // Out of its hand, end over end, to anywhere off to its right. It lies there for the rest of the fight
  toss() {
    const J = this.rig.J, h = J.aR[2], el = J.aR[1], fore = vdir([h, 1], [el, -1]), l = Math.hypot(fore.x, fore.y, fore.u) || 1;
    this.held = false;
    let a = this.dir + rand(0.35, 1.8), far = rand(170, 300), to = { x: this.x + Math.cos(a) * far, y: this.y + Math.sin(a) * far, r: 90 };
    if (this.real) pitClamp(to);
    const spin = (Math.random() < 0.5 ? -1 : 1) * rand(1.4, 2.4) * TAU;
    this.props.push({ id: 'wing', kind: 'wing', t: 0, from: { x: h.x, y: h.y, u: h.u }, to: { x: to.x, y: to.y }, fly: clamp(far / 480, 0.62, 0.95), up: rand(150, 230), a0: Math.atan2(fore.y, fore.x), a1: a + rand(-1.2, 1.2), spin, roll: rand(1, 1.6), lean: fore.u / l });
    this.wingDrip = 0;
  }
  // where the torn wing is now, and how it lies: its torn end, which way it runs along the floor (S) and across (U), and its top (F)
  wingAt(q) {
    const k = clamp(q.t / q.fly, 0, 1), e = 1 - (1 - k) * (1 - k), x = lerp(q.from.x, q.to.x, e), y = lerp(q.from.y, q.to.y, e), u = lerp(q.from.u, 2, k) + q.up * 4 * k * (1 - k) * (1 - k * 0.3);
    const a = q.a1 + q.spin * (1 - e), tumble = q.roll * TAU * (1 - e) + (1 - k) * Math.asin(clamp(q.lean, -1, 1)), c = Math.cos(a), n = Math.sin(a), ct = Math.cos(tumble), st = Math.sin(tumble);
    // (it turns round the middle of it, not round its torn end)
    const S = { x: c * ct, y: n * ct, u: st }, U = { x: -n, y: c, u: 0 }, F = { x: -c * st, y: -n * st, u: ct }, mid = 44 * AU;
    return { O: { x: x - S.x * mid, y: y - S.y * mid, u: Math.max(1, u - S.u * mid) }, S, U, F, down: k >= 1 };
  }
  // its hand closes on a sword on the floor, and from then on the sword is in its hand, at the same angle
  take(id) {
    const q = this.props.find(p => p.id === id), k = id === 'silver' ? 'R' : 'L';
    if (!q) return;
    this.rig.took[k] = { t: 0, d: { x: Math.cos(q.a), y: Math.sin(q.a), u: 0.02 }, s: { x: -Math.sin(q.a) * 0.9, y: Math.cos(q.a) * 0.9, u: -0.15 } };
    this.props = this.props.filter(p => p !== q); this.sw[id] = 'hand';
    this.glint({ ...q.to, u: 8 }, id === 'silver' ? '#bccada' : '#78d8c8');
    if (id === 'silver') this.scrape = 0.6;
  }
  drop(id, f, s, a) { const J = this.rig.J, h = (id === 'silver' ? J.aR : J.aL)[2], to = this.point(this.off + f, this.side + s); this.rig.hold[id === 'silver' ? 'R' : 'L'] = { x: to.x, y: to.y, u: 4 }; this.props.push({ id, t: 0, from: { ...h }, to, a: this.dir + a }); }
  // its hand closes on a hilt on its back; the hooks let go of it; and they close on it again
  hilt(id) { const J = this.rig.J, B = esBack(J.cF, J.cS, J.cU, id === 'silver' ? 1 : -1), on = x => ({ x: J.chest.x + (B.at.x + B.d.x * x) * AU, y: J.chest.y + (B.at.y + B.d.y * x) * AU, u: J.chest.u + (B.at.u + B.d.u * x) * AU }); return { p: on(0), hooks: [on(24), on(39)] }; }
  grip(id) { this.glint(this.hilt(id).p, id === 'silver' ? '#bccada' : '#78d8c8'); }
  unhook(id) {
    this.sw[id] = 'hand'; Cam.shake(5, 0.15);
    for (const p of this.hilt(id).hooks) for (let i = 0; i < 7; i++) { this.add({ kind: 'blood', x: p.x, y: p.y, z: p.u, vx: rand(-110, 110), vy: rand(-110, 110), vz: rand(20, 200), life: 2 }); if (i < 4) this.add({ kind: 'spark', x: p.x, y: p.y, z: p.u, vx: rand(-160, 160), vy: rand(-120, 120), vz: rand(20, 220), life: rand(0.2, 0.45), col: '#e0cab4' }); }
  }
  stow(id) {
    this.sw[id] = 'home';
    const big = id === 'silver', h = this.hilt(id);
    FX.ring(this.x, this.y, 40, big ? 200 : 190, big ? '#dce8f4' : '#7dffe0', 0.4, 12); Cam.shake(big ? 16 : 9, 0.3);
    for (const p of h.hooks) this.glint(p, big ? '#ffffff' : '#7dffe0');
    FX.dust(this.x, this.y, big ? 24 : 10, null, { color: '#4a3c46', speed: big ? 340 : 240 });
  }
  // chips off the crystal's edge as it swings
  flecks(n) { const J = this.rig.J, h = J.aL[2]; for (let i = 0; i < n; i++) { const k = rand(30, 84) * AU; this.add({ kind: 'shard', x: h.x + J.v.x * k, y: h.y + J.v.y * k, z: Math.max(4, h.u + J.v.u * k), vx: J.cF.x * rand(60, 300) + rand(-90, 90), vy: J.cF.y * rand(60, 300) + rand(-90, 90), vz: rand(0, 190), life: rand(0.4, 0.9) }); } }
  // dirs: which ways the petals go, if they don't go all round. holy: light, not fire
  bloomFire(n, r, turn, span, o = {}) { this.fires.push({ x: this.x, y: this.y, n, r, turn, span, a: this.dir, t: 0, ...o }); if (!o.quiet) for (let i = 0; i < 70; i++) this.ember(this.x, this.y, 10, 460); }
  lances() {
    const J = this.rig.J;
    ES_LANCE.forEach((q, i) => {
      const e = this.marksAt ? this.marksAt[i] : this.spot(...q), side = i % 2 ? -1 : 1, k = 0.5 + i * 0.12, S = vdir([J.cS, side * (46 + i * 13) * AU]);
      this.lance.push({ x0: J.chest.x + S.x, y0: J.chest.y + S.y, z0: J.chest.u + (28 + (i % 3) * 14) * AU, tx: e.x, ty: e.y, t: -i * 0.12, hit: esLit(i) - 1.3, wait: i * 0.12, k });
    });
  }

  world(dt) {
    const J = this.rig.J;
    const splat = (b, r) => { const v = Math.hypot(b.vx, b.vy); if (this.pools.length < 520) this.pools.push({ x: b.x, y: b.y, r, t: 0, sx: v > 120 ? b.vx / v : 0, sy: v > 120 ? b.vy / v : 0, far: Math.min(1, v / 500) }); };
    for (const b of this.bits) {
      b.t += dt;
      if (this.fxBit(b, dt)) continue;
      if (b.kind === 'mote') { const j = J.head, q = Math.min(1, b.t / b.life), e = q * q; b.x = lerp(b.x0, j.x, e) + Math.sin(b.seed + q * 5) * 14 * (1 - q); b.y = lerp(b.y0, j.y, e); b.z = lerp(b.z0, j.u, e * q); continue; }
      if (b.kind === 'wind') { const d = Math.exp(-4 * dt); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt; continue; }
      if (b.kind === 'rope') { const d = Math.exp(-3.6 * dt); for (const p of b.pts) if (!p.down) { p.vx *= d; p.vy *= d; p.vz -= 980 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z <= 0) { p.down = true; splat(p, rand(1, 3)); } } if (b.pts.every(p => p.down)) b.t = 99; continue; }
      if (b.kind === 'petal' || b.kind === 'plume') { const d = Math.exp(-1.8 * dt); b.vx = b.vx * d + Math.sin(b.t * 2.6 + b.seed) * 36 * dt; b.vy *= d; b.vz = Math.max(b.vz - 260 * dt, b.kind === 'plume' ? -34 : -46); } else if (b.kind === 'ember') b.vz -= 60 * dt; else b.vz -= 620 * dt;
      if (b.air) { const d = Math.exp(-b.air * dt); b.vx *= d; b.vy *= d; b.vz -= 300 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.z <= 0) { b.z = 0; if (b.kind === 'blood') { b.t = 99; splat(b, b.fat ? b.fat * rand(1.4, 2.2) : b.big ? rand(2.4, 4.4) : rand(0.8, 2)); } b.vx = b.vy = b.vz = 0; }
    }
    this.bits = this.bits.filter(b => b.t < b.life);
    this.fxWorld(dt);
    for (const L of [this.pools, this.seams, this.props]) for (const q of L) q.t += dt;
    for (const q of this.props) if (q.kind === 'wing') {
      const w = this.wingAt(q);
      if (!w.down) { this.wingDrip -= dt; if (this.wingDrip < 0) { this.wingDrip = 0.03; this.add({ kind: 'blood', ...w.O, z: w.O.u, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(-30, 60), life: 3, big: Math.random() < 0.4 }); if (Math.random() < 0.12) this.plume(w.O.x + w.S.x * 50, w.O.y + w.S.y * 50, w.O.u + 20); } }
      else if (!q.landed) {
        q.landed = true; Sfx.play('esTumble'); Cam.shake(9, 0.3);
        FX.dust(q.to.x, q.to.y, 16, null, { color: '#5c4c58', speed: 300, life: 0.8, size: 10 });
        for (let i = 0; i < 7; i++) this.plume(q.to.x + rand(-60, 60), q.to.y + rand(-40, 40), rand(4, 40));
        for (let i = 0; i < 4; i++) this.pools.push({ x: w.O.x + rand(-14, 14), y: w.O.y + rand(-10, 10), r: rand(4, 8), t: 0, sx: 0, sy: 0, far: 0, keep: true });
      }
    }
    // the stump bleeds
    if (this.lost) { this.stumpT = (this.stumpT || 0) - dt; if (this.stumpT < 0) { this.stumpT = this.held ? 0.03 : 0.12; this.add({ kind: 'blood', ...this.root(-1), vx: rand(-40, 40), vy: rand(-30, 30), vz: rand(-20, 40), life: 3 }); } }
    if (this.real && this.pools.length && this.pools[0].t > 26) this.pools = this.pools.filter(p => p.t < 26 || p.keep);
    for (const f of this.fires) f.t += dt; this.fires = this.fires.filter(f => f.t < 1.1);
    for (const q of this.lance) {
      const was = q.t; q.t += dt;
      if (was < q.hit - q.wait && q.t >= q.hit - q.wait) { Cam.shake(7, 0.2); this.light('disc', q.tx, q.ty, 0, 60, 0, 0.01, 15); for (let i = 0; i < 7; i++) this.petal(q.tx + rand(-40, 40), q.ty + rand(-40, 40), 5, true, true); }
    }
    this.lance = this.lance.filter(q => q.t < q.hit - q.wait + 0.7);
    // blood runs from its back while the wings are wet
    const wet = this.rig.c.wet;
    this.drip = (this.drip || 0) - dt * wet;
    if (this.drip < 0) { this.drip = 0.035; for (const sd of [1, -1]) if ((sd > 0 ? this.rig.c.gR : this.rig.c.gL) > 0.05) this.add({ kind: 'blood', ...this.root(sd), vx: rand(-34, 34), vy: rand(-24, 24), vz: rand(-20, 30), life: 3 }); }
    // once they are open it runs off the feathers, and each beat of the flutter throws some more
    const fl = this.rig.flut;
    if (wet > 0.3 && this.rig.c.furl < 0.7 && fl < 0.1) { this.run = (this.run || 0) - dt * wet; if (this.run < 0) { this.run = 0.02; this.add({ kind: 'blood', ...this.feather(Math.random() < 0.5 ? 1 : -1, Math.random(), rand(0.6, 1)), vx: rand(-8, 8), vy: rand(-8, 8), life: 4, big: Math.random() < 0.3 }); } }
    if (fl > 0.1 && wet > 0.02) { const b = Math.floor(this.rig.flutP / Math.PI); if (b !== this.beat) { this.beat = b; this.fling(8 + Math.round(wet * 40), 0.5, wet > 0.2 ? 2 : 1); } }
    if (this.scrape > 0 && this.sw.silver === 'hand') { this.scrape -= dt; const h = J.aR[2], z = h.u + J.w.u * 84 * AU; if (z < 34) { const x = h.x + J.w.x * 84 * AU, y = h.y + J.w.y * 84 * AU; this.ember(x, y, 4, 120); if (Math.random() < 0.4) FX.dust(x, y, 1, null, { color: '#5c4c58' }); } }
    // fire or light, drawn in from all over the field
    if (this.suck > 0) { this.suck -= dt; for (let i = 0; i < 2; i++) if (Math.random() < 0.6) { const a = rand(TAU), r = this.suckR * rand(0.35, 1), x0 = this.x + Math.cos(a) * r, y0 = this.y + Math.sin(a) * r; this.add({ kind: 'mote', x: x0, y: y0, z: 4, x0, y0, z0: rand(2, 12), col: this.suckC, life: rand(0.7, 1.2) }); } }
    if (this.shed > 0) { this.shed -= dt; this.shedT = (this.shedT || 0) - dt; if (this.shedT < 0) { this.shedT = 0.05; const s = rand(-1, 1) * 150; this.plume(this.x + J.cS.x * s, this.y + J.cS.y * s, this.z + rand(90, 300)); } }
    if (this.spit > 0) { this.spit -= dt; for (let i = 0; i < 2; i++) this.ember(this.x + rand(-60, 60), this.y + rand(-60, 60), 2, 60); }
    if (this.trail > 0) this.trail -= dt;
    if (this.growing) EsField.grow = Math.min(900, EsField.grow + dt * 110);
    if (this.hot > 0.5 && Math.random() < dt * 26) { const h = J[Math.random() < 0.5 ? 'aR' : 'aL'][2]; this.ember(h.x, h.y, h.u, 40); }
    if (EsField.burning) { if (Math.random() < dt * 60) { const a = rand(TAU), r = EsField.r * rand(0.6, 1); this.add({ kind: 'ember', x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r, z: 4, vx: rand(-40, 40), vz: rand(120, 300), life: rand(0.8, 1.8) }); } } else if (this.act.field === 'alive' && Math.random() < dt * 14) this.petal(this.x + rand(-600, 600), this.y + rand(-350, 350), rand(40, 160), false);
  }

  // a wall of fire rolling out across a wide arc (span), tall at the front and dying down behind it
  fireWall(L, f, X, Y) {
    const front = easeOut(clamp(f.t / 0.42, 0, 1)), tail = smooth(clamp((f.t - 0.28) / 0.8, 0, 1)), tk = Math.floor(G.time * 13), all = [], pts = [], N = 16;
    for (const [k, j0] of [[front, 1], [tail, 2]]) for (let i = 0; i <= N; i++) { const q = j0 === 1 ? i / N : 1 - i / N, a = f.a + (q - 0.5) * f.span, r = Math.max(8, f.r * k * (0.93 + hash2(i, j0 * 9) * 0.07)); pts.push([X(f.x + Math.cos(a) * r), Y(f.y + Math.sin(a) * r)]); }
    if (front - tail > 0.03) L.poly(pts, ES_FIRE[0]);
    for (let row = 1; row < 12; row++) {
      const n = 3 + Math.round(row * 3.4);
      for (let i = 0; i < n; i++) {
        const r = f.r * (row + hash2(i, row, 5) * 0.9 - 0.45) / 11.6, a = f.a + ((i + 0.5 + (hash2(i, row, 6) - 0.5) * 0.7) / n - 0.5) * f.span, d = r / f.r;
        if (d > front || d < tail) continue;
        const near = 1 - clamp((front - d) * 1.5, 0, 0.62), old = clamp((d - tail) * 5, 0.15, 1);
        all.push({ x: X(f.x + Math.cos(a) * r), y: Y(f.y + Math.sin(a) * r), h: (20 + hash2(i, row, 7) ** 2 * 44 + hash2(i + row, tk) * 10) * near * old, w: (7 + hash2(i, row, 8) * 6) * (0.45 + d * 0.55) * (0.6 + old * 0.4), s: (hash2(i, tk, row) - 0.5) * 13, c: near });
      }
    }
    all.sort((p, q) => p.y - q.y);
    for (const p of all) for (const [c, k] of [[0, 1.16], [1, 1], [2, 0.66], [3, 0.3]]) {
      if ((c === 3 && p.c < 0.86) || (c === 2 && p.c < 0.5)) continue;
      const w = p.w * k, h = p.h * k * (c ? 1 : 1.04);
      L.poly([[p.x - w * 0.7, p.y + 1], [p.x - w, p.y - h * 0.28], [p.x - w * 0.35 + p.s * 0.3, p.y - h * 0.62], [p.x + p.s * k, p.y - h], [p.x + w * 0.5 + p.s * 0.2, p.y - h * 0.5], [p.x + w, p.y - h * 0.2], [p.x + w * 0.6, p.y + 1]], ES_FIRE[c]);
    }
  }

  drawGround(g) {
    this.drawLightGlow(g);
    if (!this.real) for (const [a, b, shape] of this.act.warn || []) if (this.t >= a && this.t < b) Shape.draw(g, shape(this), (this.t - a) / (b - a));
    const L = PixLayer.begin(g), X = v => v * ART_S, Y = v => v * ART_S * TILT;
    const pr = p => p.r * easeOut(clamp(p.t / 0.2, 0, 1)) * (this.real && !p.keep ? clamp((26 - p.t) / 6, 0, 1) : 1), rim = PK('#1c0408'), red = PK('#4a0a14'), wetc = PK('#8c1c2a');
    // thrown blood lands as a streak, away from where it came from
    for (const p of this.pools) if (p.far && p.sx * p.sx + p.sy * p.sy > 0) for (let j = 1; j < 4; j++) { const d = pr(p) * (0.7 + j * 0.9) * (0.5 + p.far); L.oval(X(p.x) + p.sx * d, Y(p.y) + p.sy * d * 0.62, Math.max(0.6, pr(p) * (0.75 - j * 0.18)), Math.max(0.6, pr(p) * (0.5 - j * 0.12)), red); }
    for (const p of this.pools) L.oval(X(p.x), Y(p.y), pr(p) + 1, pr(p) * 0.62 + 1, rim);
    for (const p of this.pools) L.oval(X(p.x), Y(p.y), pr(p), Math.max(0.6, pr(p) * 0.62), red);
    for (const p of this.pools) if (p.r > 3) L.row(Math.round(X(p.x) - p.r * 0.4), Math.round(Y(p.y) - p.r * 0.2), 2, wetc);
    this.fxGround(L, X, Y);
    // the last flower
    if (this.last) { const p = this.point(this.last.f, this.last.s); if (!this.last.lit) EsField.flower((x, y, c) => L.dot(x, y, c), Math.round(X(p.x)), Math.round(Y(p.y)), Math.round(12 * (this.last.up === undefined ? 1 : this.last.up)), 0, true, Math.sin(G.time * 1.5), this.last.up === undefined || this.last.up > 0.8); else { this.last.t += 1 / 60; const n = Math.round(13 * (1 - clamp(this.last.t / 1.1, 0, 1))); for (let j = 0; j < n + 5; j++) { const w = j > n - 2 ? 2 - Math.abs(j - n - 1) * 0.5 : 0; L.row(Math.round(X(p.x) - w), Math.round(Y(p.y)) - j, Math.max(1, Math.round(w * 2)), ES_FIRE[j > n - 2 ? 2 + (Math.floor(G.time * 12) + j) % 3 : 0]); } } }
    for (const f of this.fires) if (f.wall) this.fireWall(L, f, X, Y);
    for (const f of this.fires) {
      if (f.wall) continue;
      // petals of fire: each opens along the floor, then burns away from its root
      const o = easeOut(clamp(f.t / 0.22, 0, 1)), d = smooth(clamp((f.t - 0.3) / 0.8, 0, 1)), tk = Math.floor(G.time * 14);
      for (const [c, w] of [[0, 1], [1, 0.9], [2, 0.56], [3, 0.2]]) for (let i = 0; i < (f.dirs ? f.dirs.length : f.n); i++) {
        const a = f.a + (f.dirs ? f.dirs[i] : (i + f.turn) / f.n * TAU), r0 = f.r * d, r1 = f.r * o * (1 - c * 0.05), pts = [], N = 9;
        if (r1 - r0 < 8) continue;
        for (const sd of [1, -1]) for (let j = 0; j <= N; j++) { const q = sd > 0 ? j / N : 1 - j / N, r = lerp(r0, r1, q), jag = 1 - hash2(j * 7 + i, tk, c) * 0.22, wd = Math.sin(Math.PI * Math.pow(q, 1.25)) * Math.tan(f.span / 2) * r * 0.95 * w * jag * (1 - d * 0.5), x = f.x + Math.cos(a) * r - Math.sin(a) * wd * sd, y = f.y + Math.sin(a) * r + Math.cos(a) * wd * sd; pts.push([X(x), Y(y)]); }
        L.poly(pts, f.holy ? (this.hc = this.hc || ES_CUT.holy.map(PK))[c] : ES_FIRE[c]);
      }
    }
    // pale flowers open where a feather has struck
    for (const q of this.lance) { const s = q.t - (q.hit - q.wait); if (s > 0) for (let i = 0; i < 12; i++) { const a = hash2(i, 3) * TAU, r = Math.sqrt(hash2(i, 4)) * 62 * easeOut(Math.min(1, s * 4)); EsField.flower((x, y, c) => L.dot(x, y, c), Math.round(X(q.tx + Math.cos(a) * r)), Math.round(Y(q.ty + Math.sin(a) * r)), 2 + Math.round(5 * Math.min(1, s * 4)), 5, true, 0); } }
    L.end();
    for (const q of this.props) if (q.kind === 'wing' && this.wingAt(q).down) this.drawWing(g, q);
    for (const q of this.props) {
      if (q.kind === 'wing') continue;
      const k = clamp(q.t / 0.3, 0, 1), x = lerp(q.from.x, q.to.x, k), y = lerp(q.from.y, q.to.y, k), u = lerp(q.from.u, 4, k * k), up = (1 - k) * 0.9 + 0.02, side = { x: -Math.sin(q.a) * 0.9, y: Math.cos(q.a) * 0.9, u: -0.15 };
      q.rig = q.rig || { ang: q.a };
      pixMon(g, { root: { x, y, u: 0 }, O: { x, y, u }, d: { x: Math.cos(q.a), y: Math.sin(q.a), u: up }, s: side }, 'A', ES_FLAT, { rig: q.rig, m: { id: q.id, broke: this.broke }, cue: Math.floor(q.t * 30), fast: k < 1 });
    }
  }

  // The torn wing. In the air it is drawn among the bodies, at its own depth; on the floor, with the ground
  drawWing(g, q) {
    const w = this.wingAt(q);
    q.rig = q.rig || { ang: 0 };
    pixMon(g, { root: { x: w.O.x, y: w.O.y, u: 0 }, O: w.O, S: w.S, U: w.U, F: w.F }, 'A', ES_LOOSE, { rig: q.rig, m: {}, cue: w.down ? 'down' : Math.floor(q.t * 30), fast: !w.down, still: w.down });
  }
  flying(g) { for (const q of this.props) if (q.kind === 'wing' && !this.wingAt(q).down && Depth.here(this.wingAt(q).O.y)) this.drawWing(g, q); }

  // o: what the fight adds (tint, jolt, alpha, eye, J, cue)
  draw(g, o = {}) {
    const c = this.rig.c, li = this.lit || {}, fast = !!(this.key && this.key.k > 2.4) || !!this.act.go, hold = (this.air || this.z > 2);
    // a streak of light behind it as it sweeps past
    if (this.trail > 0) { const L = PixLayer.begin(g), C = ES_CUT.holy.map(PK), ux = Math.cos(this.dir), uy = Math.sin(this.dir); for (const [j, w] of [[1, 17], [2, 11], [3, 5]]) for (const s of [-68, 68]) { const x0 = this.x - uy * s, y0 = this.y + ux * s, z = this.z + 52, len = 620 * Math.min(1, (0.85 - this.trail) * 3), P = (f, o) => [scrX(x0 - ux * f, 0) * ART_S, scrY(0, y0 - uy * f, z + o) * ART_S]; L.poly([P(0, w), P(-24, 0), P(0, -w), P(len * (1 - j * 0.12), 0)], C[j]); } L.end(); }
    this.fxDraw(g, false);
    this.flying(g);
    ESCHAR.box = this.held ? ES_BOXW : ES_BOX;
    if (o.alpha === undefined || o.alpha > 0.01) pixMon(g, o.J || this.rig.J, 'A', ESCHAR, {
      rig: this.rig, yaw: this.ang + this.late, tint: o.tint, jolt: o.jolt, alpha: o.alpha, ...li, light: li.light && { ...li.light, shade: li.light.shade * 0.35 },
      m: { ...this.sw, hot: this.hot, holy: this.holy, broke: this.broke }, eyeBright: o.eye === undefined ? 0.8 + this.hot * 0.5 : o.eye,
      cue: [this.id, this.n, this.sw.silver, this.sw.crystal, o.cue, this.lost ? 1 : 0, this.held ? 1 : 0].join('.'), fast: this.held || fast || hold || c.backR > 0.01 || c.backL > 0.01 || c.wet > 0.02 || this.rig.flut > 0.02 || !!(this.key && this.key.flow),
    });
    this.fxDraw(g, true);
    const L = PixLayer.begin(g), at = (x, y, z) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, z) * ART_S)], tk = Math.floor(G.time * 12);
    if (this.orb > 0.05) { const h = this.rig.J[this.act.orbR ? 'aR' : 'aL'][2], [x, y] = at(h.x, h.y, h.u + 14), r = this.orb * 7; [[0, 1.35], [1, 1.1], [2, 0.8], [3, 0.5], [4, 0.25]].forEach(([c2, k]) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + tk * 0.3; L.oval(x + Math.cos(a) * r * 0.35 * k, y + Math.sin(a) * r * 0.35 * k, r * k * 0.8, r * k * 0.8, ES_FIRE[c2]); } }); }
    this.spreadDraw(L, at);
    L.end();
  }
  // What reaches out over the arena: feathers of light, blood, petals, plumes, shards and sparks, and (fx) the ice
  // and the rays. In the game each is drawn at its own depth among the bodies (Depth.here; jobs.js depthSlices).
  depths(add) {
    for (const S of [...this.seams, ...this.broken]) for (const c of S.cr) add(c.y);
    for (const B of this.beams) for (const r of B.rays) add(r.y);
    for (const q of this.lance) add(Math.min(q.y0, q.ty), Math.max(q.y0, q.ty));
    for (const b of this.bits) add(b.y === undefined ? b.pts[0].y : b.y);
    for (const q of this.props) if (q.kind === 'wing' && !this.wingAt(q).down) add(this.wingAt(q).O.y);
  }
  spread(g) {
    this.flying(g);
    this.fxDraw(g, true);
    const L = PixLayer.begin(g), at = (x, y, z) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, z) * ART_S)];
    this.spreadDraw(L, at);
    L.end();
  }
  spreadDraw(L, at) {
    // feathers of light: they turn to point at their mark, wait, then go
    const FC = (this.fc = this.fc || ['#7a4c34', '#e6a85c', '#ffe6a8', '#ffffff'].map(PK));
    for (const q of this.lance) {
      const end = q.hit - q.wait; if (q.t < 0 || q.t > end + 0.12) continue;
      const fly = clamp((q.t - end + 0.2) / 0.2, 0, 1), out = easeOut(clamp(q.t / 0.5, 0, 1)), f2 = fly * fly, x = lerp(q.x0, q.tx, f2), y = lerp(q.y0, q.ty, f2), z = lerp(q.z0 + out * 30 + Math.sin(q.t * 4) * 3, 6, f2);
      if (!Depth.here(y)) continue;
      const [px, py] = at(x, y, z), [ex, ey] = at(q.tx, q.ty, 4), a = Math.atan2(ey - (fly < 1 ? py : at(q.x0, q.y0, q.z0)[1]), ex - (fly < 1 ? px : at(q.x0, q.y0, q.z0)[0])), len = 15 * out, ux = Math.cos(a), uy = Math.sin(a);
      for (const [c2, w, l] of [[0, 4.2, 1.12], [1, 3.2, 1], [2, 2.2, 0.85], [3, 1, 0.65]]) L.poly([[px + ux * len * l, py + uy * len * l], [px + ux * len * 0.2 - uy * w, py + uy * len * 0.2 + ux * w], [px - ux * len * l, py - uy * len * l], [px + ux * len * 0.2 + uy * w, py + uy * len * 0.2 - ux * w]], FC[c2]);
      if (fly > 0) L.line(px, py, px - ux * 40 * fly, py - uy * 40 * fly, FC[2]);
    }
    const BC = (this.bc = this.bc || { blood: ['#2a0408', '#8c1424', '#cc3440'], petal: ['#ffd2de', '#e8809c'], pale: ['#ffffff', '#cfc6dc'], plume: ['#fff8f0', '#e8d2cc', '#a08fb0'], shard: ['#e8fff8', '#86dfc8', '#2f8f90'] });
    for (const b of this.bits) {
      if (!Depth.here(b.y === undefined ? b.pts[0].y : b.y)) continue;
      if (this.fxBitDraw(L, at, b)) continue;
      if (b.kind === 'rope') {
        // thick while it holds together, then thin, then only drops
        const P2 = b.pts.map(p => at(p.x, p.y, p.z)), N = b.pts.length;
        for (const [wide, c] of [[0.8, '#2a0408'], [0, '#8c1424']]) for (let i = 0; i < N - 1; i++) {
          if (b.pts[i].down || b.pts[i + 1].down) continue;
          const [x, y] = P2[i], [x2, y2] = P2[i + 1], gap = Math.hypot(x2 - x, y2 - y) || 1, w = k => (b.w * (0.15 + 0.85 * (k / (N - 1)) ** 1.5) + wide) * Math.min(1, 7 / gap), nx = -(y2 - y) / gap, ny = (x2 - x) / gap, a0 = w(i), a1 = w(i + 1);
          if (hash2(i, Math.floor(b.x), 3) < (b.t - 0.25) * 2.2 || gap > 16 || (gap > 10 && hash2(i, Math.floor(b.x)) < 0.5)) continue;
          if (a1 < 0.9) L.line(x, y, x2, y2, PK(c)); else L.poly([[x + nx * a0, y + ny * a0], [x2 + nx * a1, y2 + ny * a1], [x2 - nx * a1, y2 - ny * a1], [x - nx * a0, y - ny * a0]], PK(c));
        }
        if (b.t > 0.3) b.pts.forEach((p, i) => { if (!p.down && i % 2) { const w = 0.6 + b.w * 0.3 * (i / N); L.oval(P2[i][0], P2[i][1], w, w, PK('#8c1424')); } });
        const e = b.pts[N - 1]; if (!e.down) { const [x, y] = P2[N - 1]; L.oval(x, y, b.w * 0.8 + 0.8, b.w * 0.8 + 0.6, PK('#2a0408')); L.oval(x, y, b.w * 0.8, b.w * 0.8, PK('#8c1424')); L.dot(x, y - 1, PK('#d85450')); }
        continue;
      }
      if (b.kind === 'mote') { const [x, y] = at(b.x, b.y, b.z), q = b.t / b.life; L.row(x, y, q < 0.25 ? 1 : 2, PK(q > 0.6 ? '#ffffff' : b.col)); if (q > 0.3) L.row(x, y + 1, 1, PK(b.col)); continue; }
      if (b.kind === 'wind') { const k = 1 - b.t / b.life, [x, y] = at(b.x, b.y, b.z), [x2, y2] = at(b.x - b.vx * 0.05 * k, b.y - b.vy * 0.05 * k, b.z); L.line(x, y, x2, y2, PK(k > 0.6 ? '#aca7aa' : '#6b626c')); continue; }
      const [x, y] = at(b.x, b.y, b.z), old = b.t / b.life;
      if (b.kind === 'blood') { const [x2, y2] = at(b.x - b.vx * 0.016, b.y - b.vy * 0.016, b.z - b.vz * 0.016); L.line(x2, y2, x, y, PK(BC.blood[1])); if (b.big) L.line(x2 + 1, y2, x + 1, y, PK(BC.blood[1])); L.row(x, y, b.big ? 2 : 1, PK(BC.blood[2])); if (b.fat) {
          // a heavy drop, drawn out behind it into a tail
          const [tx, ty] = at(b.x - b.vx * 0.04, b.y - b.vy * 0.04, b.z - b.vz * 0.04), l = Math.hypot(x - tx, y - ty) || 1, nx = -(y - ty) / l, ny = (x - tx) / l, f2 = b.fat * 0.8, m = Math.max(1, 3.5 / l);
          for (const [w, c] of [[f2 + 0.7, '#2a0408'], [f2, '#8c1424']]) { L.poly([[x + nx * w, y + ny * w], [x - (x - tx) * m, y - (y - ty) * m], [x - nx * w, y - ny * w]], PK(c)); L.oval(x, y, w, w * 0.85, PK(c)); }
          if (f2 > 1.4) L.dot(x, y - 1, PK('#d85450'));
        } } else if (b.kind === 'petal') { const C = b.pale ? BC.pale : BC.petal, w = Math.sin(b.t * 5 + b.seed) > 0 ? 2 : 1; if (old < 0.85) { L.row(x, y, w, PK(C[0])); L.row(x + w - 1, y + 1, 1, PK(C[1])); } } else if (b.kind === 'plume') {
        if (old > 0.9) continue;
        // a small curled feather, rocking as it falls
        const s = b.z > 0 ? Math.sin(b.t * 2.6 + b.seed) * 0.5 : 0.12, way = b.seed % 2 < 1 ? 1 : -1;
        for (let j = 0; j < 9; j++) { const X2 = x + (j - 4) * way, Y2 = y + Math.round((j - 4) * s), w = [0, 0, 1, 2, 2, 2, 2, 1, 0][j]; for (let m = 0; m <= w; m++) L.dot(X2, Y2 - (w >> 1) + m, PK(BC.plume[j < 2 || m === w && w ? 2 : m ? 1 : 0])); }
      } else if (b.kind === 'shard') { const C = PK(BC.shard[Math.min(2, Math.floor(old * 3))]); L.row(x, y, 2, C); L.row(x, y - 1, 1, C); if (old < 0.5) L.row(x + 1, y + 1, 1, C); } else if (b.kind === 'spark') L.row(x, y, old < 0.5 ? 2 : 1, PK(old < 0.4 ? '#ffffff' : b.col));
      else L.row(x, y, old < 0.4 ? 2 : 1, ES_FIRE[old < 0.3 ? 3 : old < 0.65 ? 2 : 1]);
    }
  }
}
const val0 = (p, n) => (p[n] === undefined ? ES_POSE[n] : p[n]);
