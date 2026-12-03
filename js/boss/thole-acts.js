'use strict';
// How Thole moves. His fight is in boss/thole.js, which decides what he does and what it hits. The viewer
// (tools/corrupted-knight) plays the same actions with nothing to hit.
//
// Phase 1 never stands square. He is sunk into a long, uneven stance with his weight always rolling,
// and every blow is thrown with his whole body and carries him past where he meant to stop. When he
// has hold of himself the blow ends dead still. When the hands have hold of him, it doesn't.
// He stands up straight once in the whole fight: just before he gives in.
//
// Phase 2 crawls. He is splayed out low, his elbows higher than his back. He slides, then stops dead.
// His head is held at wrong angles and only moves in snaps. He turns over without stopping, and on
// his back the hands he carried carry him.
//
// An action is a list of keys. Each has t (when), p (a pose, as changes to how he usually is), and
// sometimes: at [forward, right] (where his body goes, in art pixels from where the action began),
// in (how many seconds that takes), up (how high he jumps on the way), st or st4 (where his feet are
// planted), turn (how far round he ends up). ev holds what happens at set times. k is how fast the pose is
// reached: 1 drifts, 4 or more is a blow. A held pose is never frozen: it keeps going the way it was
// going, a little, and sways. still: true turns that off, for when he has hold of himself. shake makes him strain against the pose.

const TH_ART = v => v * AU;
const TH_GREEN = ['#eaff9a', '#8fd024', '#27480f'], TH_CUT = ['#050407', '#22212b', '#908a90', '#fff8e6'], TH_ROT = ['#020502', '#0b1a06', '#5fa016', '#f0ffa8'];
const TH_STONE = PK('#4c4a58'), TH_DEEP = PK('#07090a');
const thMix = (a, b) => ({ ...a, ...b });

// Slow swaying that never repeats in step with itself: two numbers, about -1 to 1.
const thSway = now => [Math.sin(now * 1.13) * 0.62 + Math.sin(now * 1.87 + 1.1) * 0.38, Math.sin(now * 0.91 + 2) * 0.6 + Math.sin(now * 1.61) * 0.4];
// The hands drag at him at uneven times: which way, and how hard (0 to 1). He fights each one off.
function thTug(now) {
  const L = 1.9, n = Math.floor(now / L);
  for (const m of [n, n - 1]) {
    if (hash2(m, 141) > 0.72) continue;
    const t = now - (m + hash2(m, 142) * 0.6) * L, hold = 0.12 + hash2(m, 143) * 0.3;
    const a = t < 0 ? 0 : t < hold ? 1 : Math.exp(-(t - hold) * 3.4);
    if (a > 0.04) return { a, kind: Math.floor(hash2(m, 144) * 3), dir: hash2(m, 145) < 0.5 ? -1 : 1, snap: t < 0.12 };
  }
  return { a: 0, kind: 0, dir: 1, snap: false };
}

// ---------------------------------------------------------------- at rest, and moving

function tholeRest(T) {
  const now = T.clock, [x, y] = thSway(now), f = thTug(now), a = f.a, br = Math.sin(now * 2.5) * 0.028, K = n => (f.kind === n ? a : 0);
  return {
    k: f.snap ? 1.3 : 0.6, stand: TH_STANCE,
    // his weight goes round in a slow, lopsided circle, and the rest of him is always catching up
    crouch: 14.5 + y * 2.2 + K(2) * 7, fwd: -3 + y * 3 - K(0) * 3, shift: x * 3.4 - K(1) * 4,
    pel: 0.4 + y * 0.06 - K(0) * 0.3, lean: 0.8 + y * 0.13 + br - K(0) * 0.85 + K(2) * 0.2, arch: 0.22 + br - K(0) * 0.35,
    hyaw: 0.24 - x * 0.1, twist: -0.32 + x * 0.22 - K(1) * 0.5 + K(0) * 0.2, side: -x * 0.13 - K(1) * 0.22, hips: x * 0.09,
    head: 0.16 - y * 0.12 + K(0) * 0.4 - K(2) * 0.35, turn: 0.24 - x * 0.15 + K(1) * 0.4, tilt: 0.1 + x * 0.22 + f.dir * a * 0.16, neck: 0.5,
    hR: { f: -8 + y * 2.4, s: 25 + x * 2, u: -22 - y * 1.5 + K(2) * 3 }, wy: 2.65 - x * 0.1, wp: 0.26 + y * 0.09 - K(2) * 0.2,
    // his left hand is at the wrist of the one on his chest. When they pull, it is torn away
    hL: { f: 14 - K(1) * 12, s: -8 - K(1) * 25, u: K(1) * 12 }, grow: K(1) * 0.16,
    pull: 0.12 + a * 0.8, spill: 0.42 + a * 0.45, hot: 0.2 + a * 0.35,
  };
}

// A low prowl: he falls onto each long step, rides over it and is dragged into the next.
function tholeWalk(T) {
  const now = T.clock, { leg, over } = T.rig.feet.beat(0.08), f = thTug(now), a = f.a, [x, y] = thSway(now);
  const fall = Math.max(0, over);
  return {
    k: f.snap ? 1.3 : 0.95, crouch: 11 + fall * 4, fwd: 1 + leg * 1.6, shift: over * 4.2,
    pel: 0.42, lean: 0.9 + fall * 0.16 - (f.kind === 0 ? a * 0.7 : 0), arch: 0.22 + fall * 0.1,
    hyaw: leg * 0.26, twist: -0.14 - leg * 0.36 - (f.kind === 1 ? a * 0.45 : 0), side: over * 0.15, hips: -over * 0.13,
    head: 0.14 - fall * 0.16 + (f.kind === 0 ? a * 0.45 : 0), turn: 0.1 + leg * 0.2, tilt: -over * 0.2 + x * 0.1, neck: 0.4,
    hR: { f: -11 - leg * 5, s: 25 + over, u: -20 - fall * 2 }, wy: 2.7 + leg * 0.12, wp: 0.3 + fall * 0.08,
    hL: { f: 13 - (f.kind === 1 ? a * 14 : 0), s: -9 - (f.kind === 1 ? a * 22 : 0), u: (f.kind === 1 ? a * 8 : 0) + y },
    pull: 0.2 + a * 0.7, spill: 0.5 + a * 0.4, hot: 0.25 + a * 0.3,
  };
}

// How far over he is (roll), and whether his back is to the floor. every: seconds between turns.
function tholeTurnover(now, every, back, dur = 0.62) {
  const n = Math.floor(now / every), t = now - n * every, go = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1));
  const over = go(every - back - dur, every - back), home = go(every - dur, every);
  return (over + home) * Math.PI;
}
// Which way his head is held: an odd angle, changed in a snap.
function tholeCrick(now, len = 1.25, most = 1.25) {
  const n = Math.floor(now / len + 0.25 * Math.sin(now * 0.7));
  return [(hash2(n, 151) - 0.5) * 2 * most, (hash2(n, 152) - 0.5) * 0.9, hash2(n, 153)];
}
const tholeBlend = (a, b, k) => { const o = {}; for (const n in b) { const x = a[n], y = b[n]; o[n] = typeof x === 'number' && typeof y === 'number' ? lerp(x, y, k) : x && y && typeof y === 'object' && !Array.isArray(y) ? tholeBlend(x, y, k) : k < 0.5 ? x : y; } return o; };

function tholeCrawlRest(T) {
  const now = T.clock, [x, y] = thSway(now * 0.9), roll = tholeTurnover(now, 6.2, 2.5), inv = (1 - Math.cos(roll)) / 2, [tilt, turn, w] = tholeCrick(now);
  T.hard.roll = roll;
  // it stops dead now and then, in the middle of what it was doing
  const B = tholeBlend(TH_WILD, TH_BACK, inv), reach = w > 0.6 && inv < 0.05 ? clamp(Math.sin(now * 3.1) * 1.6, 0, 1) : 0;
  return {
    ...B, k: 0.8, fwd: -19 + y * 5, shift: x * 7, crouch: B.crouch + 1 + y * 3.5 - Math.sin(roll) ** 2 * 5,
    hyaw: -x * 0.34, twist: x * 0.4, side: x * 0.16 * (1 - inv), hips: -x * 0.2, pel: B.pel + y * 0.08, lean: B.lean - y * 0.1,
    tilt: tilt * (1 - inv) + (Math.PI + tilt * 0.5) * inv * 0.9, turn, head: B.head + (w - 0.5) * 0.4, neck: 0.3 + w * 0.5 + x * 0.2,
    jaw: 0.22 + (w > 0.7 ? 0.5 : 0) + inv * 0.2, hot: 0.4 + (w > 0.7 ? 0.35 : 0),
    pL: 1 - reach, hL: { f: 24, s: -14 + x * 6, u: -8 + y * 4 },
    surge: 0.15 + y * 0.2, spill: 0.7 + inv * 0.15, wp: 0.24 + x * 0.06, wy: 2.72,
  };
}

// The scuttle comes in bursts. In the middle of one he goes over onto his back, and keeps going.
const tholeBurst = t => { const q = (t % 3.4) / 3.4; return q < 0.36 || (q > 0.47 && q < 0.86) ? 1 : 0; };
function tholeScuttle(T) {
  const now = T.t, go = tholeBurst(now), q = now % 3.4, roll = (smooth(clamp((q - 1.72) / 0.42, 0, 1)) + smooth(clamp((q - 2.62) / 0.4, 0, 1))) * Math.PI;
  const inv = (1 - Math.cos(roll)) / 2, [tilt, turn] = tholeCrick(now, 0.9, 0.9), B = tholeBlend(TH_WILD, TH_BACK, inv), ph = TAU * T.rig.quad.phase;
  T.hard.roll = roll;
  return {
    ...B, k: go ? 1.5 : 2.2, crouch: B.crouch + (go ? 2 : 5) * (1 - inv) - Math.sin(roll) ** 2 * 6, shift: go * Math.sin(ph) * 3.4,
    side: go * Math.sin(ph) * 0.12, tilt: (go ? Math.sin(ph) * 0.2 : tilt) * (1 - inv) + inv * (Math.PI * 0.9), turn: go ? -Math.sin(ph) * 0.2 : turn, neck: go ? 0.9 : 0.2,
    head: B.head + (go ? 0 : 0.2), jaw: go ? 0.35 : 0.7, surge: go ? -0.1 : 0.4, hot: go ? 0.6 : 0.8, spill: 0.85, wp: 0.3 + go * Math.sin(ph) * 0.08,
  };
}

// ---------------------------------------------------------------- effects

const thSplash = (T, f, s, n, o = {}) => {
  const p = T.spot(f, s);
  FX.bitBurst(p.x, p.y, o.z || 12, n, { cols: TH_GREEN, speed: o.speed || 300, up: o.up || 260, life: o.life || 0.75, ang: o.ang, spread: o.spread });
  for (let i = 0; i < (o.pools === undefined ? 3 : o.pools); i++) T.pool(p.x + rand(-70, 70), p.y + rand(-60, 60), rand(4, 13));
};
// The game's cracks glow with the hunter's blue, so his are kept apart and drawn in his own colours.
const thCrack = (T, x, y, r, life) => { FX.crack(x, y, r, life); T.cracks.push(FX.cracks.pop()); };
const thSlam = (T, f, s, r, o = {}) => {
  const p = T.spot(f, s);
  thCrack(T, p.x, p.y, r, 2.2); FX.dust(p.x, p.y, 12, null, { speed: 260, life: 0.8, size: 10 });
  if (o.ring !== false) FX.ring(p.x, p.y, r * 0.3, r * 1.5, '#a6e030', 0.4, 8);
  thSplash(T, f, s, o.n || 22, o);
  Cam.shake(o.shake || 7, 0.35); Cam.punch(0.03); G.hitstop = o.stop || 0.05;
};
const thDust = (T, f, s, n, ang) => { const p = T.spot(f, s); FX.dust(p.x, p.y, n, ang === undefined ? null : T.ang + ang, { speed: 200 }); };
const thShards = (T, n, z) => { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(80, 320), p = T.head(); FX.bit(p.x, p.y, { z: z || p.u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(60, 300), life: rand(0.5, 1.1), n: 2, cols: ['#fff8e6', '#8d8892', '#34323d'] }); } };
const thCut = (T, o) => FX.slash({ src: T, ang: T.ang, r: 168, w: 34, z: 50, tilt: 0, sweep: 0.07, life: 0.24, cols: TH_CUT, ...o });

// ---------------------------------------------------------------- what he does

const TH_ACTS = {
  // ------------------------------------------------------------ phase 1
  rest1: { name: 'Idle', phase: 1, loop: 12, pose: tholeRest },
  walk1: { name: 'Prowl', phase: 1, loop: 6, pose: tholeWalk, go: T => 128 * (1 + 0.42 * T.rig.feet.beat(0).over * T.rig.feet.amp) },

  // He turns what is in him into a weapon. It fills the gap between his blades until they can't hold it.
  // Each swing lets go of two bolts, one for each blade. (thole-energy.js)
  pair: {
    name: 'Two Abreast (twin bolts)', phase: 1, dur: 4.7, arena: true, energy: 'pair', back: 330,
    keys: [
      { t: 0, k: 1.4, at: [-7, 0], in: 0.4, st: [[-33, 15], [5, -13]], turn: 0.3, turnIn: 0.7, p: { pull: 0.3, spill: 0.5, hot: 0.4, crouch: 24, fwd: -7, pel: 0.3, hyaw: 0.7, lean: 0.75, arch: 0.22, twist: 0.9, side: 0.2, head: -0.1, turn: -0.5, tilt: 0.1, hR: { f: -18, s: 19, u: -8 }, hL: { f: 18, s: -4, u: 2 }, wy: 2.5, wp: 0.5, bier: 0.15 } },
      { t: 0.5, k: 0.8, p: { hot: 0.75, pull: 0.5, crouch: 17, pel: 0.06, lean: 0.12, arch: 0, twist: 1.3, side: 0.26, head: 0.1, turn: -0.7, hR: { f: -16, s: 23, u: 14 }, hL: { f: 22, s: -10, u: 8 }, wy: 2.25, wp: 1.15, bier: 1 }, shake: 0.025 },
      { t: 1.48, k: 4.8, at: [24, 0], in: 0.13, st: [[-20, 15], [42, -11]], p: { pull: 0.1, hot: 0.5, crouch: 23, fwd: 5, pel: 0.44, hyaw: -0.4, lean: 0.95, arch: 0.18, twist: -0.95, side: -0.2, head: 0, turn: 0.5, hR: { f: 29, s: -4, u: 9 }, hL: { f: -10, s: -25, u: -10 }, wy: -0.75, wp: 0.75, bier: 0.1 } },
      // it fills again, straight away, with the sword still where it stopped
      { t: 1.78, k: 0.9, turn: -0.6, turnIn: 0.65, p: { pull: 0.7, hot: 0.85, crouch: 20, fwd: 1, lean: 0.5, pel: 0.2, twist: -1.4, hyaw: -0.65, side: -0.26, turn: 0.75, tilt: -0.2, hR: { f: 10, s: -21, u: 8 }, hL: { f: 4, s: -30, u: 0 }, wy: -2.1, wp: 0.9, bier: 1 }, shake: 0.045 },
      { t: 2.73, k: 4.8, still: true, at: [42, 0], in: 0.14, st: [[66, 13], [42, -13]], p: { pull: 0.05, spill: 0.3, hot: 0.3, crouch: 23, fwd: 5, pel: 0.4, hyaw: 0.4, lean: 0.8, arch: 0.14, twist: 1.0, side: 0.16, head: 0.04, turn: -0.4, tilt: 0, hR: { f: 17, s: 25, u: 6 }, hL: { f: -6, s: -24, u: -8 }, wy: 1.15, wp: 0.55, bier: 0 } },
      { t: 3.8, k: 0.8, rest: true, p: {} },
    ],
    ev: [[0.55, T => thSplash(T, -10, 14, 10, { z: 90, pools: 1 })], [1.5, T => { thCut(T, { a0: 1.8, a1: -1.4, z: 60, tilt: 0.5, cols: TH_ROT, big: true }); thDust(T, 36, -10, 8); }], [1.95, T => thSplash(T, 24, -16, 12, { z: 90, pools: 1 })],
      [2.75, T => { thCut(T, { a0: -1.9, a1: 1.6, z: 58, tilt: 0.2, r: 184, w: 42, cols: TH_ROT, big: true }); thDust(T, 66, 12, 8); }]],
  },

  // The hands get the better of him for a moment, and he drags himself back.
  spasm: {
    name: 'Spasm', phase: 1, dur: 4.6,
    keys: [
      { t: 0, p: { k: 0.8 } },
      { t: 0.25, k: 4.2, at: [-5, 0], in: 0.12, st: [[-29, 13], [9, -12]], p: { pull: 1, spill: 1, hot: 0.6, lean: -0.42, arch: -0.22, pel: -0.05, twist: -0.85, side: -0.2, head: 0.7, tilt: -0.35, crouch: 10, hL: { f: -8, s: -36, u: 10 }, hR: { f: 4, s: 26, u: -14 }, wy: 2.2, wp: -0.2, grow: 0.2 }, shake: 0.05 },
      { t: 0.75, k: 3.4, st: [[-29, 13], [2, -17]], p: { shift: -5, twist: 0.5, side: 0.28, lean: -0.1, arch: -0.1, crouch: 13, hL: { f: 8, s: -24, u: 34 }, head: 0.3, tilt: 0.5, turn: -0.5, pull: 0.8, grow: 0.32 }, shake: 0.05 },
      { t: 1.2, k: 4, at: [-10, -3], in: 0.14, p: { pull: 1.1, lean: -0.8, arch: -0.34, pel: -0.2, twist: -0.3, side: -0.25, head: 0.8, tilt: -0.2, turn: 0.2, crouch: 7, fwd: 5, hL: { f: -16, s: -14, u: 40 }, grow: 0.5, hot: 1, jaw: 0.12 }, shake: 0.09 },
      // he drives the sword into the floor to hold on to something
      { t: 1.78, k: 4.4, at: [2, 0], in: 0.1, st: [[-29, 13], [22, -13]], p: { lean: 0.86, arch: 0.2, pel: 0.4, twist: -0.1, crouch: 20, hR: { f: 31, s: 13, u: 2 }, wy: 0.1, wp: -0.5, head: -0.1, pull: 1, hL: { f: -20, s: -28, u: 20 }, grow: 0.5, hot: 0.9, spill: 1 }, shake: 0.08 },
      // and drags the arm down, a piece at a time
      { t: 2.45, k: 2.2, p: { lean: 1, arch: 0.26, twist: -0.35, crouch: 22, wp: -0.36, hR: { f: 31, s: 14, u: 6 }, head: -0.4, hL: { f: 4, s: -30, u: 2 }, grow: 0.28, pull: 0.8, tilt: 0.25 }, shake: 0.07 },
      { t: 2.95, k: 2.6, p: { lean: 1.08, arch: 0.32, twist: 0.15, side: 0.1, crouch: 24, wp: -0.28, hR: { f: 31, s: 13, u: 8 }, head: -0.5, hL: { f: 15, s: -10, u: -6 }, grow: 0.08, pull: 0.5, hot: 0.4, spill: 0.7 }, shake: 0.03 },
      { t: 3.6, k: 0.7, p: { pull: 0.2 }, rest: true },
    ],
    ev: [[0.27, T => { thSplash(T, -6, -18, 26, { z: 100, up: 320 }); }], [0.77, T => thSplash(T, 0, -18, 12, { z: 110, pools: 1 })], [1.22, T => { thSplash(T, -6, -10, 34, { z: 130, up: 380, speed: 340 }); Cam.shake(4, 0.3); }],
      [1.84, T => { thDust(T, 34, 12, 8); const p = T.spot(34, 12); thCrack(T, p.x, p.y, 60, 2); Cam.shake(5, 0.2); }], [2.97, T => thSplash(T, 10, -10, 8, { z: 70, pools: 1 })]],
  },

  // Two cuts he could do in his sleep. His whole body turns through each one, and both end dead still.
  drill: {
    name: 'Last Drill (his own)', phase: 1, dur: 3.5,
    keys: [
      { t: 0, k: 1.5, at: [-5, 0], in: 0.3, st: [[-30, 15], [8, -12]], p: { pull: 0, spill: 0.15, hot: 0.1, crouch: 20, fwd: -5, pel: 0.1, hyaw: 0.6, lean: 0.34, arch: 0.1, twist: 1.05, side: 0.14, head: -0.02, turn: -0.5, tilt: 0.06, hR: { f: -14, s: 21, u: 0 }, hL: { f: 17, s: -2, u: 2 }, wy: 2.2, wp: 0.75 } },
      { t: 0.62, k: 4.6, at: [27, 0], in: 0.13, st: [[-18, 15], [44, -11]], p: { pull: 0.05, crouch: 19, fwd: 5, pel: 0.34, hyaw: -0.36, lean: 0.74, arch: 0.14, twist: -1.0, side: -0.16, head: 0, turn: 0.5, hR: { f: 27, s: -6, u: 8 }, hL: { f: -9, s: -24, u: -12 }, wy: -0.95, wp: 0.5 } },
      { t: 0.84, k: 1.7, p: { twist: -1.2, crouch: 21, lean: 0.8, hyaw: -0.5, hR: { f: 20, s: -16, u: 6 }, wy: -1.5, wp: 0.45 } },
      // he steps through, rises onto his toes and brings it over his head in both hands
      { t: 1.32, k: 1.5, at: [38, 0], in: 0.34, st: [[50, 12], [44, -13]], p: { two: 1, crouch: 2, fwd: -2, pel: -0.12, hyaw: 0.2, lean: -0.3, arch: -0.16, twist: 0.2, side: 0.08, head: 0.02, turn: -0.1, hR: { f: -2, s: 6, u: 24 }, wy: 0, wp: 2.55 } },
      { t: 1.94, k: 5, still: true, at: [60, 0], in: 0.12, st: [[84, 11], [34, -16]], p: { two: 1, crouch: 25, fwd: 4, pel: 0.5, hyaw: -0.1, lean: 1.02, arch: 0.24, twist: 0, head: 0.06, turn: 0, tilt: 0, hR: { f: 30, s: 3, u: 9 }, wy: 0, wp: 0.96 } },
      { t: 2.95, k: 0.8, rest: true, p: {} },
    ],
    ev: [[0.63, T => { thCut(T, { a0: 1.9, a1: -1.9, z: 62, tilt: 0.12 }); thDust(T, 38, -10, 6); }], [1.95, T => { thCut(T, { a0: 2.4, a1: -0.5, z: 60, tilt: 1.45, r: 176, w: 40, big: true }); }],
      [2.0, T => { const p = T.spot(140, 2); thCrack(T, p.x, p.y, 56, 1.8); FX.dust(p.x, p.y, 10, null); Cam.shake(6, 0.2); G.hitstop = 0.07; }]],
  },

  // He sinks almost to the floor, then slides in behind both points.
  litter: {
    name: 'Litter (his own)', phase: 1, dur: 2.9,
    keys: [
      { t: 0, k: 1.4, at: [-13, 0], in: 0.4, st: [[-41, 15], [5, -12]], p: { pull: 0.1, spill: 0.2, hot: 0.15, crouch: 25, fwd: -8, pel: 0.2, hyaw: 0.75, lean: 0.5, arch: 0.12, twist: 1.2, side: 0.2, head: 0, turn: -0.6, tilt: 0.12, hR: { f: -17, s: 14, u: 0 }, hL: { f: 24, s: 2, u: 4 }, wy: -1.2, wp: 0.5 } },
      { t: 0.86, k: 5, at: [70, 0], in: 0.17, st: [[22, 14], [98, -8]], p: { pull: 0.1, crouch: 24, fwd: 4, pel: 0.5, hyaw: -0.45, lean: 0.95, arch: 0.1, twist: -0.75, side: -0.1, head: 0.1, turn: 0.4, hR: { f: 27, s: 8, u: 22 }, hL: { f: -18, s: -24, u: -2 }, wy: 0.72, wp: 0.94 } },
      { t: 1.1, k: 1.6, at: [82, 0], in: 0.4, st: [[34, 14], [108, -8]], p: { crouch: 26, lean: 1.02, hR: { f: 25, s: 8, u: 24 }, wp: 1 } },
      { t: 1.62, k: 2.6, p: { lean: 0.5, crouch: 18, twist: 0.1, pull: 0.8, head: 0.2, tilt: -0.3, hL: { f: 4, s: -30, u: 4 }, hR: { f: 18, s: 20, u: -8 }, wy: 1.2, wp: 0.2, spill: 0.8 }, shake: 0.04 },
      { t: 2.2, k: 0.8, rest: true, p: {} },
    ],
    ev: [[0.87, T => { FX.slash({ src: T, ang: T.ang, thrust: true, len: 250, w: 15, z: 50, sweep: 0.06, life: 0.22, cols: TH_CUT }); thDust(T, 0, 10, 8, Math.PI); }], [0.97, T => { G.hitstop = 0.05; Cam.shake(4, 0.15); }], [1.15, T => thDust(T, 105, -8, 8, 0)], [1.64, T => thSplash(T, 70, -16, 10, { z: 100, pools: 1 })]],
  },

  // It begins exactly like the drill. Then his left arm does something else, and he goes with it.
  notmine: {
    name: 'Not His Arm (the rot)', phase: 1, dur: 4.4,
    keys: [
      { t: 0, k: 1.5, at: [-5, 0], in: 0.3, st: [[-30, 15], [8, -12]], p: { pull: 0.1, spill: 0.3, hot: 0.2, crouch: 20, fwd: -5, pel: 0.1, hyaw: 0.6, lean: 0.34, arch: 0.1, twist: 1.05, side: 0.14, head: -0.02, turn: -0.5, tilt: 0.06, hR: { f: -14, s: 21, u: 0 }, hL: { f: 17, s: -2, u: 2 }, wy: 2.2, wp: 0.75 } },
      { t: 0.5, k: 4, p: { pull: 1, spill: 1, hot: 0.7, crouch: 12, twist: -0.3, lean: -0.1, arch: -0.16, side: -0.2, head: 0.3, turn: -0.6, tilt: -0.4, hR: { f: 4, s: 28, u: -20 }, wy: 1.7, wp: -0.4, hL: { f: -4, s: -34, u: 12 }, grow: 0.5 }, shake: 0.09 },
      { t: 1.0, k: 3.2, at: [-9, -2], in: 0.2, p: { pull: 1.1, hot: 1, spill: 1, crouch: 7, fwd: 2, pel: -0.14, lean: -0.62, arch: -0.3, twist: -0.95, side: -0.2, head: 0.5, turn: 0.3, tilt: -0.3, hR: { f: 10, s: 27, u: -16 }, wy: 1.2, wp: -0.6, hL: { f: 4, s: -18, u: 64 }, grow: 1.1, jaw: 0.1 } },
      // thrown over, it takes him off his feet
      { t: 1.62, k: 5, at: [46, 0], in: 0.14, st: [[8, 16], [58, -15]], p: { pull: 0.4, hot: 1, spill: 1, crouch: 24, fwd: 6, pel: 0.6, hyaw: 0.2, lean: 1.2, arch: 0.3, twist: 0.6, side: 0.2, head: -0.1, turn: -0.2, hR: { f: -18, s: 25, u: 6 }, wy: 2.4, wp: 0.9, hL: { f: 59, s: -4, u: 43 }, grow: 1.25 } },
      { t: 1.9, k: 2, at: [66, 0], in: 0.3, st: [[30, 18], [62, -16]], p: { crouch: 27, lean: 1.34, head: -0.35, hL: { f: 44, s: -5, u: 42 }, tilt: 0.3 }, shake: 0.03 },
      { t: 2.45, k: 1.8, st: [[40, 17], [78, -13]], p: { crouch: 20, lean: 0.75, arch: 0.1, twist: 0.9, hyaw: 0.4, side: 0.2, head: 0.1, pull: 0.9, hL: { f: 55, s: -14, u: -4 }, grow: 0.9, hR: { f: -14, s: 25, u: -12 }, wy: 2.6, wp: 0.5 }, shake: 0.06 },
      { t: 3.0, k: 2.6, p: { crouch: 18, lean: 0.4, twist: 0.5, arch: 0, head: 0.1, hL: { f: 14, s: -16, u: -10 }, grow: 0.25, pull: 0.5, spill: 0.8, hot: 0.4 }, shake: 0.05 },
      { t: 3.6, k: 0.8, rest: true, p: {} },
    ],
    ev: [[0.52, T => thSplash(T, 0, -24, 26, { z: 100, up: 320 })], [1.02, T => thSplash(T, -14, -18, 22, { z: 140, up: 260 })], [1.63, T => thCut(T, { a0: 2.5, a1: -0.5, z: 60, tilt: 1.4, r: 220, w: 46, cols: TH_ROT, big: true })],
      [1.71, T => thSlam(T, 108, -6, 120, { n: 46, pools: 8, stop: 0.09, shake: 10 })], [2.0, T => thDust(T, 60, 0, 8, 0)], [3.02, T => thSplash(T, 80, -14, 12, { z: 60, pools: 1 })]],
  },

  // ------------------------------------------------------------ giving in
  fall: {
    name: 'Giving in', phase: 3, dur: 13.2,
    keys: [
      { t: 0, k: 0.8, p: {} },
      { t: 0.3, k: 4, at: [-6, 0], in: 0.12, st: [[-28, 14], [8, -13]], p: { pull: 1, spill: 1, hot: 0.8, lean: -0.5, arch: -0.26, pel: -0.1, twist: -0.7, side: -0.2, head: 0.7, tilt: -0.4, crouch: 9, hL: { f: -8, s: -36, u: 14 }, hR: { f: 4, s: 26, u: -14 }, wy: 2.2, wp: -0.2, grow: 0.3 }, shake: 0.08 },
      // both hands on the sword, and it isn't enough
      { t: 1.0, k: 4, at: [0, 0], in: 0.12, st: [[-26, 14], [16, -12]], p: { two: 1, pull: 1.1, spill: 1, hot: 0.9, lean: 0.92, arch: 0.26, pel: 0.4, twist: 0, side: 0, crouch: 23, hR: { f: 30, s: 4, u: 4 }, wy: 0, wp: -0.45, head: -0.4, tilt: 0.2, grow: 0 }, shake: 0.1 },
      // He makes himself stand. This is who he was.
      { t: 2.1, k: 0.75, still: true, at: [2, 0], in: 0.9, st: [[-2, 10], [4, -10]], p: { two: 1, pull: 0.7, spill: 0.6, hot: 0.5, crouch: 1, fwd: 0, pel: 0, hyaw: 0, lean: 0.02, arch: -0.03, twist: 0, side: 0, hips: 0, head: 0.02, turn: 0, tilt: 0, neck: 0, hR: { f: 13, s: 19, u: -15 }, wy: 0.5, wp: 1.36 }, shake: 0.045 },
      // and for a moment nothing moves. Nothing drips.
      { t: 3.3, k: 1.4, still: true, p: { pull: 0, spill: 0.05, hot: 0 } },
      // He looks down. He stops.
      { t: 4.7, k: 0.5, p: { head: -0.6, lean: 0.12, arch: 0.08, crouch: 3, tilt: 0.14, hR: { f: 15, s: 8, u: -15 }, wp: 1.1 } },
      { t: 5.6, k: 0.42, p: { two: 0, head: -0.75, lean: 0.3, arch: 0.2, crouch: 6, tilt: 0.24, side: -0.08, slack: 0.34, hR: { f: 4, s: 21, u: -27 }, hL: { f: 4, s: -21, u: -30 }, wy: 0.4, wp: -0.55 } },
      { t: 6.5, k: 0.5, p: { slack: 1, spill: 0.1 } },
      // everything he was holding in
      { t: 7.1, k: 6, st: [[-4, 13], [6, -13]], p: { slack: 1, surge: 1, spill: 1, hot: 1, pull: 1, crouch: 2, fwd: 4, pel: -0.35, lean: -1.0, arch: -0.45, head: 1, neck: 0.4, tilt: -0.3, side: -0.1, jaw: 0.3, hR: { f: -14, s: 28, u: 6 }, hL: { f: -14, s: -28, u: 8 }, wy: 1.5, wp: -0.2, grow: 0.2 }, shake: 0.12 },
      { t: 7.72, k: 2.7, mode: 'wild', p: { ...TH_WILD, fwd: 0, pR: 0, pL: 0, spread: 0.3, crouch: 4, arch: 0.15, pel: 0.8, lean: 1.25, head: 0.1, surge: 0.8, hot: 1, spill: 1, jaw: 0.2, hR: { f: 14, s: 18, u: -18 }, hL: { f: 14, s: -18, u: -18 }, wy: 2.4, wp: 0.5 }, st4: [[-4, 13], [6, -13], null, null] },
      { t: 8.02, k: 5, mode: 'wild', st4: [[-8, 17], [-6, -17], [43, 23], [43, -23]], p: { ...TH_WILD, fwd: -1, crouch: 18, arch: 0.22, head: -0.4, surge: 1.2, hot: 1, spill: 1, jaw: 0, pull: 1 } },
      // his back heaves, one arm after another tearing free of him
      { t: 8.5, k: 2.8, mode: 'wild', st4: [[-8, 17], [-6, -17], [43, 23], [43, -23]], p: { ...TH_WILD, fwd: 1, crouch: -1, arch: 0.6, pel: 0.8, lean: 1.3, head: -0.9, tilt: 0.5, surge: 0.9, hot: 1, spill: 1, jaw: 0.1, pull: 1 }, shake: 0.1 },
      { t: 9.0, k: 3.4, mode: 'wild', st4: [[-8, 17], [-6, -17], [43, 23], [43, -23]], p: { ...TH_WILD, fwd: -4, crouch: 17, arch: -0.4, twist: 0.6, hyaw: -0.5, tilt: -1.3, head: 0.3, turn: 0.6, surge: 0.5, hot: 1, spill: 1, jaw: 0.4 }, shake: 0.07 },
      // it tries out its body: over onto its back, and up onto the hands
      { t: 9.5, k: 1.6, mode: 'wild', roll: [0, Math.PI, 0.75], re: true, p: { ...TH_BACK, crouch: -4, tilt: 0, jaw: 0.3, hot: 0.8, spill: 1 } },
      { t: 10.5, k: 4, mode: 'wild', p: { ...TH_BACK, crouch: -4, tilt: Math.PI * 0.95, turn: 0, jaw: 0.6, hot: 1, spill: 1 } },
      { t: 11.1, k: 2, mode: 'wild', roll: [Math.PI, TAU, 0.45], p: { ...TH_WILD, crouch: 12, jaw: 0.2, hot: 1, spill: 1 } },
      // the keel of his helm comes apart
      { t: 11.65, k: 3.2, mode: 'wild', p: { ...TH_WILD, crouch: 5, arch: -0.22, lean: 1.2, neck: 1.7, head: 0.35, tilt: 0.14, jaw: 1.05, hot: 1, spill: 1, surge: 1.1, pull: 1 }, shake: 0.035 },
      { t: 12.75, k: 1, mode: 'wild', p: { ...TH_WILD } },
    ],
    ev: [[0.32, T => thSplash(T, -6, -18, 30, { z: 100, up: 340 })], [1.06, T => { const p = T.spot(38, 4); thCrack(T, p.x, p.y, 62, 2.4); thDust(T, 38, 4, 8); Cam.shake(5, 0.2); }], [1.5, T => thSplash(T, -4, -12, 18, { z: 110, pools: 1 })],
      [7.12, T => { thSplash(T, -6, 0, 80, { z: 110, up: 460, speed: 420, life: 1.1, pools: 8 }); const p = T.spot(0, 0); FX.ring(p.x, p.y, 30, 300, '#a6e030', 0.5, 10); Cam.shake(9, 0.5); Cam.punch(0.05); G.hitstop = 0.1; }],
      [8.1, T => { thSlam(T, 43, 0, 150, { n: 60, pools: 8, stop: 0.12, shake: 13 }); thShards(T, 22); }],
      [8.52, T => thSplash(T, 10, 0, 24, { z: 70, up: 380, pools: 2 })], [9.02, T => thSplash(T, 10, -10, 18, { z: 60, up: 300, pools: 2 })], [10.2, T => thDust(T, 19, 0, 8)],
      [11.7, T => { const p = T.spot(20, 0); FX.ring(p.x, p.y, 40, 420, '#c8f04a', 0.7, 9); Cam.shake(9, 0.8); Cam.punch(0.04); thSplash(T, 50, 0, 30, { z: 60, up: 220, speed: 420, pools: 2 }); }]],
  },

  // ------------------------------------------------------------ phase 2
  rest2: { name: 'Idle', phase: 2, loop: 12.4, pose: tholeCrawlRest, wild: true },
  run2: { name: 'Scuttle', phase: 2, loop: 6.8, pose: tholeScuttle, wild: true, go: T => 430 * tholeBurst(T.t), ease: 16 },

  // It winds itself flat against the floor, goes still, and throws its whole body like a drill. It
  // lands wherever it lands.
  bolt: {
    name: 'Bolt (throws itself)', phase: 2, dur: 4.1, wild: true,
    keys: [
      { t: 0, k: 1.8, at: [-16, 0], in: 0.4, st4: [[-36, 20], [-30, -20], [8, 25], [2, -22]], p: { ...TH_WILD, crouch: 21, fwd: -25, pel: 1.25, lean: 1.4, arch: 0.2, twist: 1.0, hyaw: -0.8, side: 0.3, hips: -0.3, tilt: 1.25, turn: -0.55, head: 0.15, jaw: 0.75, hot: 0.9, spill: 0.9, surge: -0.4, wp: 0.55, wy: 2.5 }, shake: 0.03 },
      { t: 0.75, k: 2, p: { ...TH_WILD, crouch: 23, fwd: -28, pel: 1.25, lean: 1.4, arch: 0.28, twist: 1.1, hyaw: -0.9, side: 0.3, hips: -0.3, tilt: 1.3, turn: -0.55, head: 0.15, jaw: 1, hot: 1, spill: 1, surge: -0.6, wp: 0.6, wy: 2.5 } },
      { t: 1.12, k: 4.5, ghost: true, at: [150, 0], in: 0.46, up: 30, line: true, roll: [0, TAU * 1.5, 0.5], p: { ...TH_WILD, body: 1, pR: 0, pL: 0, fwd: -19, crouch: 2, pel: 1.5, lean: 1.56, arch: -0.1, head: 0.5, neck: 1.6, jaw: 0.9, hot: 1, spill: 1, surge: -0.8, hR: { f: 8, s: 12, u: -30 }, hL: { f: 30, s: -8, u: 4 }, wy: 1.4, wp: 0.1, air: [[-3, 7, -38], [-3, -7, -42]] } },
      // it hits the floor on its shoulder and can't stop
      { t: 1.58, k: 5, at: [216, 0], in: 0.75, turn: 2.5, turnIn: 0.8, p: { ...TH_WILD, body: 1, pR: 0, pL: 0, crouch: 18, pel: 1.3, lean: 1.6, arch: 0.25, twist: 0.5, side: -0.3, head: -0.6, tilt: 1.1, jaw: 0.2, hot: 0.8, spill: 1, surge: 0.8, hR: { f: 2, s: 30, u: -8 }, hL: { f: 22, s: -26, u: 6 }, wy: 1.6, wp: 0.3, air: [[10, 20, 14], [-10, -20, 20]] }, flail: 0.22 },
      { t: 2.42, k: 3, roll: [TAU * 1.5, TAU * 2, 0.4], p: { ...TH_WILD, crouch: 16, twist: -0.5, hyaw: 0.5, tilt: -1.2, jaw: 0.3, head: -0.2, spill: 1, hot: 0.7 } },
      { t: 2.95, k: 4, p: { ...TH_WILD, crouch: 11, tilt: 0.9, turn: -0.4, jaw: 0.5, head: 0.1, hot: 0.6 } },
      { t: 3.5, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[1.13, T => { thDust(T, -20, 0, 14, Math.PI); Cam.shake(4, 0.2); }],
      [1.3, T => thSplash(T, 60, 0, 18, { z: 60, pools: 3 })], [1.58, T => { thSlam(T, 152, 0, 130, { n: 44, pools: 6, stop: 0.1, shake: 12 }); thShards(T, 12, 20); }],
      ...[1.72, 1.86, 2.0, 2.14].map((t, i) => [t, T => { thDust(T, T.off + 10, i % 2 ? 14 : -14, 7); thSplash(T, T.off, 0, 8, { z: 10, pools: 1 }); }])],
  },

  // It rears up and bends over backwards until its head hangs behind it, then whips forward hard
  // enough to go right over.
  whip: {
    name: 'Backbreaker (goes over)', phase: 2, dur: 4.0, wild: true,
    keys: [
      { t: 0, k: 2.2, st4: [[-20, 16], [-22, -16], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -15, crouch: -2, spread: 0.6, pel: 0.1, lean: 0.1, arch: 0, head: 0.2, jaw: 0.3, hR: { f: 6, s: 26, u: 4 }, hL: { f: 6, s: -26, u: 8 }, wy: 1.4, wp: 1.2, hot: 0.7, surge: 0.4 } },
      { t: 0.38, k: 2.1, st4: [[-12, 16], [-30, -18], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -10, crouch: -1, spread: 0.6, pel: -0.5, lean: -1.5, arch: -0.28, head: 1.35, neck: 0.8, tilt: 0.3, jaw: 1, hR: { f: -34, s: 22, u: 6 }, hL: { f: -38, s: -18, u: 10 }, wy: 0.2, wp: 3.3, hot: 1, spill: 1, surge: -0.8, grow: 0.15 }, shake: 0.02 },
      { t: 0.9, k: 2, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -8, crouch: 1, spread: 0.6, pel: -0.55, lean: -1.62, arch: -0.32, head: 1.45, neck: 1, tilt: 0.3, jaw: 1.05, hR: { f: -36, s: 22, u: 4 }, hL: { f: -40, s: -18, u: 8 }, wy: 0.2, wp: 3.3, hot: 1, spill: 1, surge: -0.8, grow: 0.15 } },
      { t: 1.22, k: 1.9, at: [34, 0], in: 0.13, st4: [[-4, 18], [-8, -18], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -15, crouch: 15, spread: 1, pel: 1.2, lean: 1.75, arch: 0.4, head: -0.6, neck: 0.8, jaw: 0.5, hR: { f: 34, s: 14, u: -26 }, hL: { f: 34, s: -16, u: -26 }, wy: 0, wp: -0.1, hot: 1, spill: 1, surge: 1.3, grow: 0.25 } },
      // the rest of it follows over the top
      { t: 1.5, k: 3.6, ghost: true, at: [78, 0], in: 0.42, up: 20, tip: [0, -TAU, 0.46], p: { ...TH_WILD, pR: 0, pL: 0, body: 1, crouch: 6, pel: 1.3, lean: 1.7, arch: 0.7, head: -1, jaw: 0.1, hR: { f: 20, s: 16, u: 6 }, hL: { f: 20, s: -16, u: 6 }, wy: 1.2, wp: 0.6, hot: 0.7, spill: 1, surge: 0.4, air: [[18, 12, -12], [22, -12, -8]] } },
      { t: 1.96, k: 2.6, at: [108, 4], in: 0.5, p: { ...TH_WILD, crouch: 26, spread: 1.3, arch: -0.16, pel: 1.5, lean: 1.5, head: -0.2, tilt: 1.5, twist: -0.4, hyaw: 0.4, jaw: 0.1, hot: 0.4, spill: 1, surge: 1 } },
      { t: 2.7, k: 3.8, p: { ...TH_WILD, crouch: 22, spread: 1.2, tilt: -1.4, head: 0, turn: 0.5, jaw: 0.3, hot: 0.6 } },
      { t: 3.1, k: 1.6, p: { ...TH_WILD, tilt: 0.4 } },
      { t: 3.6, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[0.4, T => thSplash(T, -30, 0, 16, { z: 70, pools: 2 })], [1.25, T => thCut(T, { a0: 3.0, a1: -0.7, z: 70, tilt: 1.35, r: 200, w: 52, cols: TH_ROT, big: true })],
      [1.34, T => thSlam(T, 78, 0, 140, { n: 50, pools: 7, stop: 0.1, shake: 12 })], [1.97, T => { thSlam(T, 96, 0, 90, { n: 24, pools: 3, ring: false, shake: 8, stop: 0.06 }); thShards(T, 8, 16); }], [2.2, T => thDust(T, 120, 0, 8, 0)]],
  },

  // Carried on its back with its arms held up, it waits. Then it drops over onto its chest and tears
  // its way forward through the floor, three handfuls at a time, until it runs out.
  rend: {
    name: 'Rend (tears the floor)', phase: 2, dur: 4.9, wild: true,
    keys: [
      { t: 0, k: 2, roll: [0, Math.PI, 0.5], p: { ...TH_BACK, crouch: -3, jaw: 0.4, hot: 0.7, tilt: 0.6 } },
      { t: 0.55, k: 1.8, p: { ...TH_BACK, crouch: -5, lean: 1.6, pR: 0, pL: 0, hR: { f: 6, s: 22, u: 34 }, hL: { f: 8, s: -20, u: 42 }, grow: 0.3, wy: 2.6, wp: 1.1, tilt: Math.PI * 0.9, jaw: 1, hot: 1, spill: 1, neck: 0.8 }, shake: 0.025 },
      { t: 1.0, k: 2, p: { ...TH_BACK, crouch: -6, lean: 1.55, pR: 0, pL: 0, hR: { f: 2, s: 24, u: 36 }, hL: { f: 4, s: -22, u: 45 }, grow: 0.4, wy: 2.6, wp: 1.2, tilt: Math.PI * 0.9, jaw: 1, hot: 1, spill: 1, neck: 0.8 } },
      { t: 1.42, k: 4.6, at: [26, 0], in: 0.22, roll: [Math.PI, TAU, 0.2], p: { ...TH_WILD, crouch: 16, pR: 0, pL: 0, lean: 1.62, hR: { f: 30, s: 20, u: -22 }, hL: { f: 34, s: -20, u: -22 }, grow: 0.3, wy: 0.3, wp: -0.2, head: -0.1, jaw: 0.9, hot: 1, spill: 1, surge: 1.2 } },
      ...[[1.92, 1], [2.22, -1], [2.5, 1], [2.76, -1]].flatMap(([t, s], i) => [
        // one hand goes up as the other rips through
        { t: t - 0.13, k: 4, at: [34 + i * 26, s * -3], in: 0.16, p: { ...TH_WILD, crouch: 17, twist: -s * 0.75, hyaw: s * 0.5, side: -s * 0.25, tilt: s * 0.8, lean: 1.45, pR: s > 0 ? 0 : 1, pL: s > 0 ? 1 : 0, [s > 0 ? 'hR' : 'hL']: { f: 14, s: s * 34, u: 20 }, grow: 0.25, jaw: 0.8, hot: 1, spill: 1, surge: 0.6, wy: s > 0 ? 1.3 : 2.7, wp: s > 0 ? 1 : 0.4 } },
        { t, k: 5.5, at: [50 + i * 26, s * 3], in: 0.12, p: { ...TH_WILD, crouch: 22, twist: s * 0.85, hyaw: -s * 0.55, side: s * 0.2, tilt: -s * 0.7, lean: 1.65, pR: s > 0 ? 0 : 1, pL: s > 0 ? 1 : 0, [s > 0 ? 'hR' : 'hL']: { f: 30, s: s * -8, u: -20 }, grow: 0.3, jaw: 1, hot: 1, spill: 1, surge: 1, wy: s > 0 ? -0.7 : 2.7, wp: s > 0 ? -0.1 : 0.3 } },
      ]),
      // there is nothing left in its arms, and it goes on its face
      { t: 3.0, k: 4, at: [156, 0], in: 0.5, p: { ...TH_WILD, crouch: 26, spread: 1.5, pel: 1.5, lean: 1.66, arch: -0.1, head: -0.7, tilt: 0.7, jaw: 0, hot: 0.3, spill: 1, surge: 1.2 } },
      { t: 3.75, k: 3.4, p: { ...TH_WILD, crouch: 20, spread: 1.2, tilt: -1.2, turn: 0.5, head: 0, jaw: 0.2, hot: 0.5 } },
      { t: 4.2, k: 1.2, p: { ...TH_WILD } },
    ],
    ev: [[0.5, T => thDust(T, 0, 0, 6)], [1.52, T => thSlam(T, 78, 0, 110, { n: 34, pools: 4, shake: 9, stop: 0.07 })],
      ...[[1.92, 1], [2.22, -1], [2.5, 1], [2.76, -1]].map(([t, s], i) => [t + 0.01, T => {
        thCut(T, { a0: s * 1.5, a1: s * -1.1, z: 30, tilt: 0.06, r: 150, w: 34, cols: s > 0 ? TH_CUT : TH_ROT, life: 0.2 });
        const p = T.spot(88 + i * 26, 0); thCrack(T, p.x, p.y, 74, 2.2); FX.dust(p.x, p.y, 12, T.ang, { speed: 320 });
        thSplash(T, 84 + i * 26, s * 8, 18, { z: 12, pools: 2, ang: T.ang, spread: 1 }); Cam.shake(6, 0.18); G.hitstop = 0.035;
      }]), [3.12, T => { thSlam(T, 178, 0, 80, { n: 22, pools: 3, ring: false, shake: 8 }); thShards(T, 8, 12); }]],
  },

  // Each loose hand grows an orb of its own and throws it. He leaps in among them, rears up with his
  // arms wide, and calls. They all come home. (thole-energy.js)
  home: {
    name: 'Homecoming (orbs return)', phase: 2, dur: 8.2, wild: true, arena: true, energy: 'home', back: 230,
    keys: [
      { t: 0, k: 1.2, p: { ...TH_WILD, crouch: 19, lean: 1.5, arch: 0.2, head: -0.3, jaw: 0.2, hot: 0.6 } },
      { t: 0.25, k: 0.8, p: { ...TH_WILD, crouch: 8, lean: 1.16, arch: 0.3, head: 0.4, tilt: 0.4, neck: 0.5, jaw: 0.7, hot: 0.9, spill: 1, surge: 0.25, cups: 1 }, shake: 0.025 },
      { t: 0.98, k: 2.6, p: { ...TH_WILD, crouch: 22, fwd: -27, lean: 1.5, arch: 0.36, head: -0.2, jaw: 0.5, hot: 1, spill: 1, surge: -0.9, cups: 1.1 } },
      { t: 1.27, k: 4.8, p: { ...TH_WILD, crouch: 7, fwd: -11, lean: 1.3, arch: -0.16, head: 0.3, neck: 0.8, jaw: 1.2, hot: 0.8, spill: 1, surge: 1.6, cups: 0 } },
      { t: 1.65, k: 1, p: { ...TH_WILD, crouch: 13, tilt: -0.8, turn: 0.4, jaw: 0.5, hot: 0.6, surge: 0.3 } },
      { t: 2.2, k: 2.6, p: { ...TH_WILD, crouch: 24, fwd: -25, arch: 0.3, twist: -0.4, hyaw: 0.3, jaw: 0.3, hot: 0.7 } },
      { t: 2.5, k: 4, ghost: true, at: [112, 0], in: 0.48, up: 28, line: true, roll: [0, TAU, 0.46], p: { ...TH_WILD, body: 1, pR: 0, pL: 0, fwd: -19, crouch: 4, pel: 1.3, lean: 1.5, arch: 0, head: 0.4, neck: 1.2, jaw: 0.7, hot: 0.8, spill: 1, surge: -0.6, hR: { f: 10, s: 14, u: -26 }, hL: { f: 20, s: -12, u: -8 }, wy: 1.8, wp: 0.2, air: [[-3, 8, -34], [-3, -8, -38]] } },
      { t: 2.99, k: 2.6, st4: [[93, 18], [91, -18], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -15, crouch: 13, spread: 0.6, pel: 0.7, lean: 0.9, arch: 0.3, head: -0.4, jaw: 0.1, hR: { f: 16, s: 20, u: -16 }, hL: { f: 16, s: -20, u: -16 }, wy: 1.8, wp: 0.4, hot: 0.8, surge: 0.4 } },
      // up, with everything open
      { t: 3.2, k: 1.1, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -13, crouch: -2, spread: 0.6, pel: -0.05, lean: -0.5, arch: -0.22, head: 0.85, neck: 0.8, tilt: 0.2, jaw: 1.25, hR: { f: -6, s: 38, u: 14 }, hL: { f: -6, s: -40, u: 18 }, wy: 1.5, wp: 0.6, hot: 1, spill: 1, surge: -0.2, grow: 0.25 }, shake: 0.045 },
      // they arrive, one after another
      { t: 4.74, k: 3.4, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -14, crouch: 10, spread: 0.6, pel: 0.4, lean: 0.8, arch: 0.5, head: -0.6, tilt: -0.5, jaw: 0.6, hR: { f: 17, s: 10, u: -4 }, hL: { f: 17, s: -10, u: -2 }, wy: 2.2, wp: 0.5, hot: 1, spill: 1, surge: 0.9, pull: 1 }, shake: 0.12 },
      { t: 5.6, k: 3, p: { ...TH_WILD, crouch: 0, arch: 0.6, pel: 0.85, lean: 1.3, head: -0.8, tilt: 0.5, jaw: 0.9, hot: 1, spill: 1, surge: 1.2, pull: 1 }, shake: 0.09 },
      { t: 6.05, k: 3, p: { ...TH_WILD, crouch: 26, spread: 1.4, pel: 1.5, lean: 1.6, arch: -0.1, head: -0.6, tilt: 0.9, jaw: 0.1, hot: 0.4, spill: 1, surge: 1 } },
      { t: 7.05, k: 2.6, p: { ...TH_WILD, crouch: 19, spread: 1.2, tilt: -1, turn: 0.4, head: 0, jaw: 0.3, hot: 0.5 } },
      { t: 7.6, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[1.3, T => { thDust(T, -10, 0, 10); thSplash(T, 0, 0, 24, { z: 120, pools: 1 }); Cam.shake(5, 0.2); }], [2.52, T => thDust(T, -10, 0, 12, Math.PI)], [2.99, T => { thDust(T, 112, 0, 14); Cam.shake(6, 0.2); }],
      [3.45, T => { FX.ring(T.x, T.y, 300, 40, '#c8f04a', 0.5, 8); Cam.shake(5, 0.6); }], [5.62, T => thSplash(T, 112, 0, 40, { z: 70, up: 420, speed: 340, pools: 4 })], [6.2, T => { thDust(T, 118, 0, 10); Cam.shake(5, 0.2); }]],
  },

  // He drives both arms into the floor. What is in him runs out through it, and they all reach up.
  // (thole-energy.js)
  roots: {
    name: 'Reaching (rising hands)', phase: 2, dur: 6.6, wild: true, arena: true, energy: 'roots', back: 1,
    keys: [
      // He sinks, pushes himself up off the floor and goes over backward as far as his spine lets him. His
      // hands are the last thing to leave the floor.
      { t: 0, k: 0.5, st4: [[-20, 18], [-22, -18], null, null], p: { ...TH_WILD, fwd: -22, crouch: 24, spread: 0.9, lean: 1.54, arch: 0.42, head: -0.5, jaw: 0.2, hot: 0.8, spill: 0.9, surge: 0.2, grow: 0.1 } },
      { t: 0.17, k: 0.46, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -16, crouch: 5, spread: 0.7, pel: 0.4, lean: 0.7, arch: 0.14, head: -0.15, jaw: 0.4, hR: { f: 15, s: 22, u: -6 }, hL: { f: 13, s: -23, u: -3 }, wy: 0.4, wp: 0.6, hot: 0.85, spill: 0.9, surge: 0, grow: 0.15 } },
      { t: 0.34, k: 0.42, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -12, crouch: 0, spread: 0.6, pel: 0, lean: -0.3, arch: -0.08, twist: 0.14, head: 0.4, neck: 0.4, jaw: 0.7, hR: { f: 0, s: 25, u: 26 }, hL: { f: 2, s: -25, u: 30 }, wy: 0.3, wp: 1.7, hot: 0.95, spill: 1, surge: -0.4, grow: 0.25 } },
      { t: 0.56, k: 0.42, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -11, crouch: -2, spread: 0.6, pel: -0.15, lean: -0.62, arch: -0.24, twist: 0.2, side: 0.08, head: 0.85, neck: 0.6, tilt: 0.2, jaw: 1, hR: { f: -10, s: 23, u: 36 }, hL: { f: -12, s: -23, u: 43 }, wy: 0.2, wp: 2.3, hot: 1, spill: 1, surge: -0.6, grow: 0.3 }, shake: 0.03 },
      // It comes down from the hips up: they drive forward under him while his chest is still going back,
      // then his chest goes, and his arms come over last
      { t: 0.8, k: 0.6, at: [16, 0], in: 0.3, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -5, crouch: 5, spread: 0.7, pel: 0.5, lean: -0.36, arch: -0.46, twist: 0.12, head: 0.9, neck: 0.6, jaw: 1.1, hR: { f: -20, s: 23, u: 36 }, hL: { f: -21, s: -23, u: 43 }, wy: 0.2, wp: 2.6, hot: 1, spill: 1, surge: -0.9, grow: 0.3 } },
      { t: 0.85, k: 1.1, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -9, crouch: 9, spread: 0.8, pel: 0.8, lean: 0.4, arch: -0.26, head: 0.45, neck: 0.5, jaw: 0.9, hR: { f: -4, s: 22, u: 46 }, hL: { f: -6, s: -22, u: 52 }, wy: 0.2, wp: 2, hot: 1, spill: 1, surge: -0.8, grow: 0.28 } },
      { t: 0.905, k: 1.29, st4: [[-12, 19], [-14, -19], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -13, crouch: 14, spread: 0.9, pel: 1, lean: 1.05, arch: 0.08, head: 0.05, neck: 0.4, jaw: 0.6, hR: { f: 24, s: 20, u: 24 }, hL: { f: 25, s: -20, u: 28 }, wy: 0.15, wp: 0.6, hot: 1, spill: 1, surge: -0.3, grow: 0.24 } },
      // His hands go in, and stay where they went in until he tears them out
      { t: 0.965, k: 2.6, still: true, st4: [[-12, 19], [-14, -19], [64, 19], [66, -18]], p: { ...TH_WILD, fwd: -14, crouch: 17, pel: 1.15, lean: 1.52, arch: 0.2, head: -0.4, jaw: 0.2, hR: { f: 30, s: 17, u: -24 }, hL: { f: 32, s: -17, u: -24 }, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 0.7, grow: 0.2 } },
      // Everything behind them piles in: his elbows give, his chest drops between his shoulders and his head
      // goes furthest. Then it all comes back up, and his feet skid
      { t: 1.105, k: 1.2, still: true, p: { ...TH_WILD, fwd: -9, crouch: 23, pel: 1.02, lean: 1.74, arch: -0.12, head: -0.95, neck: 0.7, jaw: 0.1, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 1.6, grow: 0.2 } },
      { t: 1.25, k: 0.62, st4: [[-17, 21], [-13, -19], [64, 19], [66, -18]], p: { ...TH_WILD, fwd: -17, crouch: 8, pel: 0.95, lean: 1.34, arch: 0.6, twist: 0.1, head: 0.25, tilt: -0.3, neck: 0.3, jaw: 0.8, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 0.7, grow: 0.2 }, shake: 0.03 },
      // It pours out of him, down one arm and then the other. He throws his weight in behind each
      { t: 1.5, k: 0.46, p: { ...TH_WILD, fwd: -11, crouch: 18, pel: 1, lean: 1.5, arch: 0.04, twist: -0.24, side: 0.2, shift: 4, hips: -0.12, hyaw: 0.14, head: -0.3, tilt: 0.6, jaw: 0.5, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 1.1, grow: 0.2, pull: 1 }, shake: 0.04 },
      { t: 1.78, k: 0.46, p: { ...TH_WILD, fwd: -17, crouch: 10, pel: 0.95, lean: 1.38, arch: 0.56, side: -0.05, head: 0.1, jaw: 0.8, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 0.5, grow: 0.2, pull: 1 }, shake: 0.05 },
      { t: 2, k: 0.46, p: { ...TH_WILD, fwd: -11, crouch: 19, pel: 1, lean: 1.52, arch: 0, twist: 0.26, side: -0.2, shift: -4, hips: 0.12, hyaw: -0.14, head: -0.35, tilt: -0.7, jaw: 0.5, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 1.1, grow: 0.24, pull: 1 }, shake: 0.06 },
      // He draws right back on to his haunches, holding on to it, and lets it go
      { t: 2.28, k: 0.5, p: { ...TH_WILD, fwd: -23, crouch: 19, pel: 0.9, lean: 1.4, arch: 0.68, head: -0.8, jaw: 0.1, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: 1, grow: 0.25, pull: 1 }, shake: 0.09 },
      { t: 2.58, k: 1.1, p: { ...TH_WILD, fwd: -14, crouch: 8, pel: 0.95, lean: 1.3, arch: -0.14, head: 0.85, neck: 1.1, tilt: 0.1, jaw: 1.25, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: -0.5, grow: 0.22, pull: 1 }, shake: 0.08 },
      { t: 2.95, k: 0.36, p: { ...TH_WILD, fwd: -15, crouch: 10, pel: 0.95, lean: 1.32, arch: 0, twist: 0.16, side: 0.13, shift: 3, head: 0.72, neck: 1, tilt: 0.4, jaw: 1.2, wy: 1, wp: 0.06, hot: 1, spill: 1, surge: -0.4, grow: 0.22, pull: 0.9 }, shake: 0.07 },
      { t: 3.25, k: 0.36, p: { ...TH_WILD, fwd: -14, crouch: 13, pel: 1, lean: 1.4, arch: 0.06, twist: -0.15, side: -0.12, shift: -3, head: 0.4, neck: 0.8, tilt: -0.4, jaw: 1, wy: 1, wp: 0.06, hot: 0.8, spill: 1, surge: -0.1, grow: 0.22, pull: 0.6 }, shake: 0.05 },
      // there is nothing left in him, and his arms are stuck
      { t: 3.5, k: 0.5, p: { ...TH_WILD, fwd: -12, crouch: 20, pel: 1.05, lean: 1.56, arch: 0.1, head: -0.5, tilt: 0.3, jaw: 0.25, wy: 1, wp: 0.06, hot: 0.5, spill: 1, surge: 0.5, grow: 0.22 } },
      // he pulls with his back and his legs. They don't move
      { t: 3.74, k: 0.7, p: { ...TH_WILD, fwd: -25, crouch: 5, pel: 0.85, lean: 1.2, arch: 0.52, twist: 0.16, head: 0.2, tilt: 0.3, jaw: 0.5, wy: 1, wp: 0.06, hot: 0.6, spill: 1, surge: 0.1, grow: 0.3 }, shake: 0.06 },
      { t: 3.98, k: 0.5, p: { ...TH_WILD, fwd: -17, crouch: 17, pel: 1, lean: 1.5, arch: 0.1, twist: -0.05, head: -0.5, tilt: 0.7, jaw: 0.3, wy: 1, wp: 0.06, hot: 0.5, spill: 1, surge: 0.4, grow: 0.24 } },
      // so he twists, and gets one out, and it takes the other with it
      { t: 4.15, k: 0.8, p: { ...TH_WILD, fwd: -25, crouch: 7, pel: 0.85, lean: 1.22, arch: 0.5, twist: -0.36, hyaw: 0.2, side: 0.2, shift: 4, head: 0.1, tilt: 0.9, jaw: 0.8, wy: 1, wp: 0.06, hot: 0.7, spill: 1, surge: 0, grow: 0.5 }, shake: 0.08 },
      { t: 4.32, k: 1, st4: [[-17, 21], [-26, -21], [64, 19], null], p: { ...TH_WILD, pL: 0, fwd: -22, crouch: 11, pel: 0.75, lean: 1.02, arch: 0.22, twist: -0.8, hyaw: -0.2, side: 0.22, shift: 5, head: 0.3, turn: -0.4, tilt: 0.5, jaw: 1, hL: { f: 4, s: -36, u: 10 }, wy: 1.2, wp: 0.06, hot: 0.7, spill: 1, surge: -0.3, grow: 0.3 } },
      { t: 4.47, k: 0.9, at: [2, 0], in: 0.4, st4: [[-36, 18], [-26, -21], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -20, crouch: 13, pel: 0.5, lean: 0.62, arch: -0.16, twist: 0.4, hyaw: 0.1, side: -0.14, head: 0.6, tilt: -0.2, jaw: 0.6, hR: { f: 8, s: 35, u: 8 }, hL: { f: -8, s: -34, u: 2 }, wy: 1.5, wp: 0.5, hot: 0.4, spill: 1, surge: -0.6 } },
      // he can't hold himself up, and comes down on his hands and then his chest
      { t: 4.64, k: 0.5, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -15, crouch: 17, pel: 0.8, lean: 1.05, arch: 0.16, twist: -0.1, head: 0, tilt: 0.3, jaw: 0.3, hR: { f: 18, s: 28, u: -12 }, hL: { f: 14, s: -28, u: -10 }, wy: 1.8, wp: 0.2, hot: 0.35, spill: 1, surge: 0.2 } },
      { t: 4.78, k: 0.7, p: { ...TH_WILD, crouch: 21, spread: 1.1, pel: 1.2, lean: 1.4, arch: 0.22, head: -0.2, tilt: 0.5, jaw: 0.2, hot: 0.3, spill: 1, surge: 0.6 } },
      { t: 4.92, k: 0.9, p: { ...TH_WILD, crouch: 26, spread: 1.3, pel: 1.5, lean: 1.58, arch: -0.1, head: -0.5, tilt: 0.7, jaw: 0.1, hot: 0.3, spill: 1, surge: 1 } },
      { t: 5.3, k: 0.4, p: { ...TH_WILD, crouch: 23, spread: 1.2, pel: 1.35, lean: 1.5, arch: 0.08, head: -0.35, tilt: 0.3, jaw: 0.25, hot: 0.3, spill: 1, surge: 0.6 } },
      { t: 5.7, k: 0.7, p: { ...TH_WILD, crouch: 18, tilt: -0.8, jaw: 0.3 } },
      { t: 6.1, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[0.5, T => thSplash(T, -10, 0, 16, { z: 110, pools: 1 })], [1.1, T => thFloorSlam(T)],
      [2.65, T => { thDust(T, 58, 0, 18); thSplash(T, 58, 0, 14, { pools: 0, up: 420 }); Cam.shake(12, 0.45); }],
      [3.8, T => { thDust(T, 64, 0, 6); Cam.shake(3, 0.25); }], [4.34, T => thTornOut(T, 66, -18)], [4.5, T => thTornOut(T, 64, 19)], [4.95, T => { thDust(T, 10, 0, 10); Cam.shake(4, 0.2); }]],
  },

  // He holds one to his chest, as he held each of them, and curls round it until it goes off in his
  // arms. It throws him across the arena. (thole-energy.js)
  heart: {
    name: 'Heavy Heart (blast)', phase: 2, dur: 7, wild: true, arena: true, energy: 'heart', back: -130,
    keys: [
      { t: 0, k: 1.1, st4: [[-14, 17], [-16, -17], null, null], p: { ...TH_WILD, pR: 0, pL: 0, fwd: -13, crouch: 4, spread: 0.6, pel: 0.1, lean: 0.12, arch: 0.1, head: -0.1, jaw: 0.3, hR: { f: 24, s: 15, u: -4 }, hL: { f: 24, s: -15, u: -2 }, wy: 2.5, wp: 0.5, hot: 0.7, spill: 0.9, surge: 0.5, hug: 1, gather: 0.6, feed: 0.4 } },
      { t: 0.65, k: 0.8, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -13, crouch: 6, spread: 0.6, pel: 0.12, lean: 0.3, arch: 0.24, head: -0.35, tilt: 0.3, jaw: 0.4, hR: { f: 23, s: 14, u: -8 }, hL: { f: 23, s: -14, u: -4 }, wy: 2.5, wp: 0.4, hot: 0.9, spill: 1, surge: 0.5, hug: 1, gather: 1, feed: 1 }, shake: 0.025 },
      { t: 1.55, k: 0.9, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -14, crouch: 12, spread: 0.7, pel: 0.3, lean: 0.45, arch: 0.4, side: 0.18, head: -0.4, tilt: -0.5, jaw: 0.7, hR: { f: 27, s: 16, u: -8 }, hL: { f: 27, s: -16, u: -4 }, wy: 2.5, wp: 0.4, hot: 1, spill: 1, surge: 0.5, hug: 1, gather: 1, feed: 1 }, shake: 0.06 },
      // down over it. It can't be held, and he holds it
      { t: 2.35, k: 2.6, p: { ...TH_WILD, pR: 0, pL: 0, fwd: -15, crouch: 20, spread: 0.8, pel: 0.6, lean: 0.95, arch: 0.65, head: -0.8, jaw: 0.1, hR: { f: 20, s: 9, u: -10 }, hL: { f: 20, s: -9, u: -8 }, wy: 2.6, wp: 0.3, hot: 1, spill: 0.4, surge: 0.8, hug: 1, gather: 1 }, shake: 0.07 },
      { t: 3.05, k: 4.6, ghost: true, at: [-168, 0], in: 0.68, up: 46, line: true, roll: [0, Math.PI * 3, 0.68], p: { ...TH_WILD, body: 1, pR: 0, pL: 0, crouch: 6, pel: 0.9, lean: 1.0, arch: -0.5, head: 0.9, neck: 1, jaw: 1.1, hR: { f: 6, s: 36, u: 10 }, hL: { f: 0, s: -38, u: 16 }, wy: 1.6, wp: 0.4, hot: 0.4, spill: 1, surge: -0.8, air: [[18, 16, -16], [12, -16, -24]] } },
      { t: 3.74, k: 4, at: [-206, 0], in: 0.6, p: { ...TH_WILD, body: 1, pR: 0, pL: 0, crouch: 18, pel: 1.3, lean: 1.5, arch: 0.1, head: -0.5, tilt: 0.9, jaw: 0.1, hR: { f: 4, s: 32, u: -4 }, hL: { f: 14, s: -30, u: 2 }, wy: 1.7, wp: 0.3, hot: 0.15, spill: 0.8, surge: 0.4, air: [[12, 20, 10], [-6, -20, 16]] }, flail: 0.1 },
      { t: 5.35, k: 2.6, at: [-206, 0], in: 0.5, up: 14, roll: [Math.PI * 3, TAU * 2, 0.5], p: { ...TH_WILD, crouch: 18, twist: -0.4, hyaw: 0.4, tilt: -1, jaw: 0.3, head: -0.2, hot: 0.5 } },
      { t: 6, k: 1.6, p: { ...TH_WILD, crouch: 12, tilt: 0.8, jaw: 0.5 } },
      { t: 6.5, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[0.3, T => thSplash(T, 10, 0, 10, { z: 80, pools: 1 })], [3.75, T => { thSlam(T, TH_HEART.back, 0, 130, { n: 34, pools: 4, stop: 0.09, shake: 11 }); thShards(T, 14, 20); }],
      ...[3.9, 4.04, 4.18].map((t, i) => [t, T => thDust(T, T.off - 8, i % 2 ? 12 : -12, 6)])],
  },

  // Forty voices at once. He swings round to one end of the arc, and the hands reach over his head and
  // feed an orb until he can hardly hold it up. He squeezes it, everything stops, and it lets go: a
  // beam to the wall, dragged across the arena from his right to his left. (thole-beam.js)
  outcry: {
    name: 'Outcry (sweeping beam)', phase: 2, dur: 7.9, wild: true, beam: true, arena: true, back: 330,
    keys: [
      { t: 0, k: 1.5, p: { ...TH_WILD, crouch: 22, lean: 1.5, arch: 0.2, head: -0.35, tilt: 0.3, jaw: 0.2, hot: 0.6, spill: 0.8, surge: 0.5 } },
      { t: 0.35, k: 0.75, p: { ...TH_WILD, crouch: 9, lean: 1.2, arch: 0.24, head: 0.4, neck: 0.5, tilt: -0.2, jaw: 0.55, hot: 0.8, spill: 1, surge: 0.8, gather: 1, feed: 1 }, shake: 0.015 },
      // it gets heavier with every beat, and presses him down
      { t: 1.35, k: 0.8, p: { ...TH_WILD, crouch: 14, fwd: -21, lean: 1.26, arch: 0.36, twist: 0.16, side: 0.14, head: 0, tilt: 0.7, jaw: 0.8, hot: 0.9, spill: 1, surge: 0.8, gather: 1, feed: 1 }, shake: 0.03 },
      { t: 2.1, k: 0.9, p: { ...TH_WILD, crouch: 19, fwd: -22, lean: 1.32, arch: 0.46, twist: -0.2, side: -0.16, head: -0.2, tilt: -0.9, turn: 0.2, jaw: 1, hot: 1, spill: 1, surge: 0.8, gather: 1, feed: 1 }, shake: 0.055 },
      // squeezed. Everything stops
      { t: 2.75, k: 3, still: true, p: { ...TH_WILD, crouch: 24, fwd: -27, lean: 1.42, arch: 0.5, head: -0.5, jaw: 0.05, hot: 1, spill: 0.2, surge: 0.8, gather: 1 } },
      { t: 3.08, k: 4.5, still: true, p: { ...TH_WILD, crouch: 15, fwd: -29, lean: 1.44, arch: -0.16, twist: 0.2, hyaw: -0.12, head: 0.2, neck: 0.5, jaw: 1.2, hot: 1, spill: 1, surge: 0.9, gather: 1, thrust: 1 }, shake: 0.04 },
      // he hauls it round. His hips lag, and his whole body leans away from it
      { t: 3.3, k: 0.9, still: true, p: { ...TH_WILD, crouch: 18, fwd: -30, lean: 1.46, arch: -0.1, twist: -0.22, hyaw: 0.3, side: 0.26, hips: 0.16, shift: 4, head: 0.15, tilt: 0.5, neck: 0.5, jaw: 1.2, hot: 1, spill: 1, surge: 0.9, gather: 1, thrust: 1 }, shake: 0.05 },
      { t: 4.1, k: 0.9, still: true, p: { ...TH_WILD, crouch: 20, fwd: -28, lean: 1.48, arch: 0, twist: -0.3, hyaw: 0.34, side: 0.1, hips: -0.1, shift: 7, head: 0.1, tilt: -0.4, neck: 0.6, jaw: 1.2, hot: 1, spill: 1, surge: 0.9, gather: 1, thrust: 1 }, shake: 0.065 },
      // it gives out
      { t: 4.85, k: 2.6, p: { ...TH_WILD, crouch: 16, fwd: -24, lean: 1.4, arch: 0.1, twist: 0.2, head: 0.1, jaw: 0.8, hot: 0.7, spill: 1, surge: 1.1, gather: 1, thrust: 0.85 }, shake: 0.03 },
      { t: 5.15, k: 3, p: { ...TH_WILD, crouch: 26, spread: 1.4, pel: 1.5, lean: 1.6, arch: -0.1, head: -0.6, tilt: 0.8, jaw: 0.05, hot: 0.2, spill: 1, surge: 1.3 } },
      { t: 6.4, k: 2.6, p: { ...TH_WILD, crouch: 20, spread: 1.2, tilt: -1.1, turn: 0.4, head: 0, jaw: 0.25, hot: 0.5, surge: 0.2 } },
      { t: 7, k: 1, p: { ...TH_WILD } },
    ],
    ev: [[0.4, T => thSplash(T, 0, 0, 14, { z: 70, pools: 1 })], [2.76, T => { const p = T.spot(0, 0); FX.ring(p.x, p.y, 260, 40, '#e2ff74', 0.26, 5); }],
      [3.1, T => { const p = T.spot(0, 0); FX.ring(p.x, p.y, 40, 320, '#c8f04a', 0.45, 10); Cam.shake(12, 0.4); Cam.punch(0.04); thSplash(T, 0, 0, 34, { z: 60, up: 300, speed: 420, pools: 3 }); thDust(T, -30, 0, 14); G.hitstop = 0.06; }],
      [5.16, T => { thSplash(T, 0, 0, 40, { z: 50, up: 320, speed: 300, pools: 5 }); }], [5.3, T => { thDust(T, 10, 0, 10); Cam.shake(5, 0.2); }]],
  },
};

// ---------------------------------------------------------------- the one who does it

class ThBody {
  constructor(x, y, ang) {
    this.rig = THOLE.rig(x, y, ang);
    Object.assign(this, { x, y, z: 0, ang, r: 46, isBoss: true, team: 'foe', state: 'show', type: 'thole', dead: false, pools: [], cracks: [], rays: [], en: {}, hard: {}, clock: 0 });
    this.home = { x, y };
    this.kit = { lamp: () => ({ r: 250 + this.rig.c.hot * 150 + this.rig.c.orb * 160, col: [150, 225, 60], a: 0.2 + this.rig.c.hot * 0.4 + this.rig.c.orb * 0.3 }) };
    this.play('rest1', ang);
  }

  // Starts an action from the middle of the stage. keep: carry on from where he is, and the pose he is in.
  play(id, ang = this.dir, keep = false) {
    const A = TH_ACTS[id], R = this.rig;
    // he turns to face it over the next few steps
    this.late = keep ? angDiff(ang, this.ang + (this.late || 0)) : 0;
    this.fit = 1; this.rawAt = this.goal = this.slide = 0; this.side = 0; this.en = {}; this.rays = []; this.extra = 0;
    if (keep) R.unwind();
    this.id = id; this.act = A; this.dir = this.ang = ang; this.t = 0; this.ei = 0; this.off = 0; this.hard = {}; this.n = -1; this.key = null; this.spun = null;
    if (!keep) {
      this.pools = []; this.cracks = []; this.rays = []; this.en = {}; this.rayT = 0; this.rayN = 0;
      // a moving action starts far enough back that the middle of it is on the stage
      const back = A.back ? A.back : A.go ? (A.wild ? 300 : 300) : A.keys ? (A.keys.reduce((m, k) => Math.max(m, k.at ? k.at[0] : 0), 0) * AU) / 2 : 0;
      this.x = this.home.x - Math.cos(ang) * back; this.y = this.home.y - Math.sin(ang) * back; this.z = 0;
      R.reset(this.x, this.y, ang); R.time = 0; this.clock = 0;
      const p = A.wild ? TH_WILD : { stand: TH_STANCE };
      for (let i = 0; i < 150; i++) { R.t = R.pose(p); R.update(STEP); }
      R.force('roll', 0); R.force('tip', 0); R.spr = undefined;
    }
    R.org = { x: this.x, y: this.y, ang };
    this.from = [0, 0]; this.to = [0, 0]; this.moveT = 0; this.moveIn = 1; this.px = this.x; this.py = this.y; this.pz = 0; this.speed = 0; this.v0 = 0;
    this.base = { x: this.x, y: this.y };
  }

  // A point on the floor, in art pixels forward and right of where the action began.
  // (It moves with him when his reach is stretched to fit his target: see fit.)
  spot(f, s) { return this.point(f + this.slide, s); }
  point(f, s) {
    const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base, p = { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU, r: 8 };
    if (this.real) pitClamp(p);
    return p;
  }
  // Where he will be once an action's own count of how far he goes reaches raw, and a point from there.
  // fit: how much further (or less far) than that he goes. Only what is still to come changes.
  far(raw) { const d = raw - this.rawAt; return this.goal + d * (d > 0 ? this.fit : 1); }
  ahead(raw, f = 0, s = 0) { return this.point(this.far(raw) + f, s); }

  // Turns the whole action to face another way, round where he is now. His feet step round after him.
  aim(dir) {
    const d = angDiff(this.dir, dir);
    if (!d) return;
    this.dir += d; this.ang += d; this.late -= d * 0.35;
    if (this.turned) this.turned.from += d;
    const c = Math.cos(this.dir), n = Math.sin(this.dir), off = this.off || 0, sd = this.side || 0;
    this.base = { x: this.x - (off * c - sd * n) * AU, y: this.y - (off * n + sd * c) * AU };
    if (Math.abs(angDiff(this.rig.org.ang, this.dir)) > 0.22) this.settle();
  }
  settle() { this.rig.org = { x: this.base.x, y: this.base.y, ang: this.dir }; }

  // What his own light does to somebody. The fight replaces this.
  hurt() {}
  head() { return this.rig.J.head; }
  pool(x, y, r) { if (this.pools.length < 46) this.pools.push({ x, y, r, t: 0, life: rand(4.5, 8), id: Math.floor(rand(999)) }); }

  get done() { return this.t >= (this.act.loop || this.act.dur); }

  update(dt) {
    const A = this.act, R = this.rig, c = Math.cos(this.dir), n = Math.sin(this.dir);
    // (held where he is, when something keeps him down for longer)
    if (this.extra > 0) this.extra -= dt; else this.t += dt;
    this.clock += dt;
    this.hard = {};
    this.late *= Math.exp(-11 * dt);
    let pose;
    if (A.keys) pose = this.keyed(dt);
    else {
      pose = A.pose(this);
      if (A.go) { this.speed = chase(this.speed, A.go(this), A.ease || 5, dt); this.x += c * this.speed * dt; this.y += n * this.speed * dt; R.vx = c * this.speed; R.vy = n * this.speed; } else { R.vx = this.real ? this.vx : 0; R.vy = this.real ? this.vy : 0; }
    }
    if (A.beam) { this.ang = this.dir + thBeamTurn(this.t); this.hard.orb = thOrbSize(this.t); }
    if (A.energy === 'heart') this.hard.orb = thHeartSize(this.t, A.heart);
    while (A.ev && this.ei < A.ev.length && this.t >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    R.x = this.x; R.y = this.y; R.z = this.z; R.ang = this.ang + this.late;
    R.t = R.pose(pose);
    for (const k in this.hard) R.force(k, this.hard[k]);
    R.update(dt);
    if (A.beam) thBeamStep(this, dt);
    if (A.energy) { this.rays = []; TH_ENERGY[A.energy].step(this, dt); }
    // what runs off him spreads on the floor
    for (const p of this.pools) p.t += dt;
    this.pools = this.pools.filter(p => p.t < p.life);
    for (const q of this.cracks) q.life -= dt;
    this.cracks = this.cracks.filter(q => q.life > 0);
    this.dripT = (this.dripT || 0) - dt * R.c.spill;
    if (this.dripT <= 0) { this.dripT = 0.34; const s = R.J.aL[0]; this.pool((s.x + this.x) / 2 + rand(-26, 26), (s.y + this.y) / 2 + rand(-22, 22), rand(3, 4 + R.c.spill * 5)); }
  }

  keyed(dt) {
    const A = this.act, K = A.keys, R = this.rig, c = Math.cos(this.dir), n = Math.sin(this.dir);
    while (this.n + 1 < K.length && this.t >= K[this.n + 1].t) {
      const k = K[++this.n];
      // (from here on he is measured from the middle of his body, not from between his feet)
      if (k.re) { const by = k.re === true ? 19 : k.re; R.reroot(by); this.x = R.x; this.y = R.y; this.goal = this.off = (this.off || 0) + by; this.rawAt = this.goal - this.slide; this.from = [this.off, 0]; this.to = [this.goal, 0]; this.moveT = 1; }
      if (k.at && !k.re) { this.goal = this.far(k.at[0]); this.rawAt = k.at[0]; this.slide = this.goal - this.rawAt; }
      const feet = v => v && v.map(q => q && [q[0] + this.slide, q[1]]);
      if (k.st || k.st4) { if (this.real) this.settle(); this.plant = feet(k.st); this.plant4 = feet(k.st4); } else if (k.roll || k.rest || k.up || k.tip || k.mode === 'wild' || (k.p && k.p.air)) this.plant = this.plant4 = null;
      if (n === 0 && this.n === 0 && !k.st) this.plant = null;
      if (k.at && !k.re) { this.from = [this.off, this.side || 0]; this.to = [this.goal, k.at[1]]; this.moveT = 0; this.moveIn = k.in || 0.2; this.up = k.up || 0; this.line = k.line; }
      if (k.roll) this.rolling = { t: 0, a: k.roll };
      if (k.tip) this.tipping = { t: 0, a: k.tip };
      if (k.turn) { this.turned = { t: 0, from: this.ang, by: k.turn, dur: k.turnIn || 0.5 }; }
      if (this.n === 0) { this.full = {}; this.side = 0; this.ghostT = 0; if (!k.st && !k.st4) this.plant = this.plant4 = null; if (!k.roll) this.rolling = null; this.tipping = null; this.turned = null; }
      // a key only says what changes
      this.prior = { ...TH_POSE, ...this.full };
      this.full = k.p && (k.p.wild !== undefined) || k.rest ? { ...k.p } : { ...this.full, ...k.p };
      this.key = k;
    }
    const k = this.key;
    // where he is
    this.moveT += dt;
    const q = clamp(this.moveT / this.moveIn, 0, 1), e = this.line ? q : 1 - (1 - q) ** 2.4, was = { x: this.x, y: this.y };
    this.off = lerp(this.from[0], this.to[0], e); this.side = lerp(this.from[1], this.to[1], e);
    const p = this.point(this.off, this.side);
    p.r = 40;
    if (this.real) pitClamp(p);
    this.x = p.x; this.y = p.y;
    this.z = this.up ? TH_ART(this.up) * 4 * q * (1 - q) : 0;
    if (q >= 1) this.up = 0;
    // (only so cloth and hands trail; his feet are planted by hand)
    R.vx = (this.x - was.x) / dt * 0.6; R.vy = (this.y - was.y) / dt * 0.6;
    if (!this.plant && !this.plant4 && !(this.full && this.full.air)) { R.vx = R.vy = 0; }
    let pose = k.rest ? tholeRest(this) : { ...this.full };
    if (k.rest) { pose.k = Math.min(pose.k, k.k || 1); pose.stand = TH_STANCE; } else {
      // a wind-up takes its time
      pose.k = k.k || 1; if (pose.k > 1.3 && pose.k < 2.5) pose.k = 0.6 + (pose.k - 1.3) * 0.1;
      const next = K[this.n + 1], gap = (next ? next.t : A.dur) - k.t, since = this.t - k.t;
      if (!k.still && gap > 0.3) {
        const on = smooth(clamp(since / gap, 0, 1)), go = on * (pose.k > 2.5 ? 0.1 : 0.24), P0 = this.prior, [sx, sy] = thSway(this.clock * 1.9), w = on * (pose.wild ? 1.5 : 1);
        const val = nm => (pose[nm] === undefined ? TH_POSE[nm] : pose[nm]);
        for (const nm of ['lean', 'pel', 'arch', 'twist', 'hyaw', 'side', 'hips', 'head', 'turn', 'tilt', 'crouch', 'shift', 'wy', 'wp']) pose[nm] = val(nm) + clamp(val(nm) - P0[nm], nm === 'crouch' ? -20 : -1.2, nm === 'crouch' ? 20 : 1.2) * go;
        pose.twist += sx * 0.07 * w; pose.hyaw -= sx * 0.05 * w; pose.side += sy * 0.05 * w; pose.lean += sy * 0.04 * w; pose.shift += sx * 1.6 * w; pose.crouch += sy * 1.3 * w;
        for (const nm of ['hR', 'hL']) { const a = val(nm), b = P0[nm]; pose[nm] = { f: a.f + (a.f - b.f) * go * 0.6 + sy * w, s: a.s + (a.s - b.s) * go * 0.6, u: a.u + (a.u - b.u) * go * 0.6 + sx * w }; }
      }
      pose.st = this.plant || null; pose.st4 = this.plant4 || null;
      if (!pose.wild && !this.plant) pose.stand = TH_STANCE;
    }
    if (this.rolling) { const r = this.rolling; r.t += dt; this.hard.roll = lerp(r.a[0], r.a[1], A.id === 'x' ? r.t : smooth(clamp(r.t / r.a[2], 0, 1))); }
    if (this.tipping) { const r = this.tipping; r.t += dt; const v = clamp(r.t / r.a[2], 0, 1); this.hard.tip = v >= 1 ? 0 : lerp(r.a[0], r.a[1], v); }
    if (this.turned) { const r = this.turned; r.t += dt; this.ang = r.from + r.by * (1 - (1 - clamp(r.t / r.dur, 0, 1)) ** 2.2); }
    // thrown through the air, it leaves its outline behind it
    this.ghostT = (this.ghostT || 0) - dt;
    if (k.ghost && this.z > 4 && this.ghostT <= 0 && R.spr && R.spr.w) { this.ghostT = 0.085; sprGhost(R.spr, scrX(this.x, this.y), scrY(this.x, this.y, this.z), '#16290a', 0.2, undefined, this.y); }
    // straining: the whole body shudders together, about twenty times a second
    if (k.shake) {
      const m = Math.floor(this.t * 20), a = k.shake * (0.6 + 0.4 * Math.sin(this.t * 7)), j = i => (hash2(m, i + 160) - 0.5) * 2 * a;
      for (const [nm, i, w] of [['lean', 0, 1], ['twist', 1, 1.2], ['side', 2, 0.8], ['crouch', 3, 14]]) pose[nm] = (pose[nm] === undefined ? TH_POSE[nm] : pose[nm]) + j(i) * w;
    }
    if (k.flail) for (const nm of ['hR', 'hL']) { const h = pose[nm], s = nm === 'hR' ? 0 : 2; pose[nm] = { f: h.f + Math.sin(this.t * 23 + s) * 9, s: h.s, u: h.u + Math.cos(this.t * 19 + s) * 9 }; }
    return pose;
  }

  // The pools under him: every rim first, then every inside, so ones that touch become one.
  drawGround(g) {
    if (this.act.beam) thBeamGround(g, this);
    if (this.act.energy) TH_ENERGY[this.act.energy].ground(g, this);
    if (!this.pools.length && !this.cracks.length) return;
    const L = PixLayer.begin(g);
    for (const q of this.cracks) {
      const age = q.max - q.life, tip = Math.min(1, age / 0.12), left = clamp(q.life / (q.max * 0.4), 0, 1), X = Math.round(q.x * ART_S), Y = Math.round(q.y * ART_S * TILT), hot = Math.max(0, 1 - age / (q.max * 0.6));
      for (const [x, y, d] of q.px) if (d <= tip && d <= left) L.dot(X + x + 1, Y + y + 1, TH_STONE);
      for (const [x, y, d] of q.px) if (d <= tip && d <= left) { const v = hot * 1.25 - d; L.dot(X + x, Y + y, v > 0.75 ? PK('#e2ff74') : v > 0.4 ? TH_RIM[2] : v > 0.1 ? TH_RIM[1] : TH_DEEP); }
    }
    const P = this.pools.map(p => {
      const grow = easeOut(clamp(p.t / 0.35, 0, 1)), dry = clamp((p.life - p.t) / 1.6, 0, 1), r = p.r * ART_S * grow * (0.25 + 0.75 * smooth(dry));
      return [p.x * ART_S, p.y * ART_S * TILT, r, p.id, dry];
    }).filter(p => p[2] > 0.8);
    const blob = (x, y, r, id, col) => { L.oval(x, y, r, r * TILT, col); for (let i = 0; i < 3; i++) { const a = hash2(id, i, 7) * TAU; L.oval(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.45, r * 0.55, r * 0.36, col); } };
    for (const [x, y, r, id] of P) blob(x, y, r + 1, id, TH_RIM[0]);
    for (const [x, y, r, id] of P) blob(x, y, r, id, packRGB(5, 11, 4));
    // a slow wet shine
    const tk = Math.floor(G.time * 6);
    for (const [x, y, r, id] of P) if (r > 3 && hash2(id, tk >> 2) > 0.45) L.row(Math.round(x - r * 0.5), Math.round(y - r * 0.3), Math.max(1, Math.round(r * 0.5)), TH_RIM[0]);
    L.end();
  }

  // o: for the fight, its own tint, alpha and broken parts
  draw(g, o = {}) {
    const J = o.J || this.rig.J, c = this.rig.c, li = this.lit || {}, fast = !!(this.act.keys && this.key && (this.key.k || 1) > 2);
    // pointing away from the viewer, the beam is behind him
    const beam = this.act.beam, away = beam && Math.sin(this.ang) < -0.1;
    if (away) thBeamAir(g, this);
    pixMon(g, J, G.settings.style || 'A', THOLE, {
      rig: this.rig, yaw: this.ang + this.late, ...li, light: li.light && { ...li.light, shade: li.light.shade * 0.4 },
      m: o.m || {}, eyeBright: o.eye === undefined ? 0.8 + c.hot * 0.6 : o.eye, shadow: this.shade, alpha: o.alpha, tint: o.tint, jolt: o.jolt,
      // a strike never waits for the next picture
      cue: [this.id, this.n, fast ? Math.floor(this.t * 30) : 0, Math.floor(c.roll * 5), Math.floor(c.tip * 5), o.cue].join('.'), fast: fast || !!this.act.go || !!beam,
    });
    if (beam) { thOrbMotes(g, this); if (!away) thBeamAir(g, this); }
    if (this.act.energy) TH_ENERGY[this.act.energy].air(g, this);
  }
}
