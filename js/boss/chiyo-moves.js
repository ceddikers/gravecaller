'use strict';
// How Chiyo's attacks look. Where each one hits, and when, is in chiyo.js, which uses these same times.
//
// The rule the whole fight rests on: it isn't over until the sword is home. She never fakes a sheathe. If
// she lowers the sword without reaching for her sleeve, another cut is coming.
// A quick sheathe takes CH_REACH seconds from when she starts to bring the sword back until it clicks home,
// and a slow one CH_SLOW.

const CH_REACH = 1.4, CH_SLOW = 2.95;

// once her kimono has slipped: squared up to you, chin down, hands low and ready
const CH_REST2 = { ...CH_REST, stand: [[-3.4, 4.2], [4, -3.8]], shift: 0.4, hips: 0.02, side: 0, twist: 0.16, hyaw: 0.08, tilt: 0, lean: 0.08, crouch: 1.6, head: -0.02, turn: -0.06, hR: { f: 7, s: 16.5, u: -13.5 }, hL: { f: 11, s: -5, u: -10.5 }, part: 0.3, shrug: -0.4 };
// the point low and ahead: there is another cut to come
const CH_LOW = { hR: { f: 10, s: 17, u: -13 }, hL: { f: 4, s: -18, u: -8 }, bf: 1, ry: 0.55, rp: -0.78, twist: 0.3, hyaw: 0.1, crouch: 4.5, lean: 0.12, side: 0, head: -0.06, turn: -0.1, tilt: 0, shrug: -0.4, pull: 0 };

// Out of her sleeve in half a second, and up in front of her. It takes over from any pose at t.
function chDraw(t, more = {}) {
  return [
    { t: t + 0.16, p: { hL: { f: 13.5, s: -3.6, u: -5 }, hR: { f: 14, s: 0.4, u: -5.2 }, pull: 1, bf: 1, ry: -1.55, rp: 0.05, hilt: 0.5, past: 0, twist: -0.12, head: -0.08, turn: -0.1, crouch: 2.4, shrug: 0.6, ...more }, sword: 'pull', mood: 'fierce' },
    { t: t + 0.3, p: { hL: { f: 11.5, s: -12, u: -4 }, hR: { f: 12, s: 17, u: -2.4 }, hilt: 1, pull: 1, twist: 0.1, head: 0 } },
    { t: t + 0.4, p: { hL: { f: 8, s: -21, u: -4.5 }, hR: { f: 8, s: 25.5, u: 0 }, pull: 1, twist: 0.2, past: 0 } },
    { t: t + 0.47, p: { hL: { f: 5, s: -23, u: -5 }, hR: { f: 8, s: 26, u: 2 }, pull: 0.7, past: 8, ry: -1.35, rp: 0.35 }, sword: 'hand' },
    { t: t + 0.64, p: { hR: { f: 14, s: 23, u: 7 }, hL: { f: 2, s: -23, u: -5 }, pull: 0, ry: -0.1, rp: 0.95, twist: 0.2, crouch: 2 } },
  ];
}
const chDrawEv = t => [[t + 0.2, T => T.puff(8)], [t + 0.47, T => { T.puff(14, 160); Sfx.play('chDraw'); }]];

// From wherever a cut left it, up over in front of her, and to her left cuff. chHome takes over 0.5 later.
const chBring = (t, more = {}) => [
  { t, p: { hR: { f: 10, s: 24.5, u: 1 }, ry: 1.3, rp: 0.5, ...more } },
  { t: t + 0.22, p: { hR: { f: 12, s: 24, u: 3 }, hL: { f: 8, s: -18, u: -5.5 }, ry: 0.3, rp: 1.1, twist: 0.28, hyaw: 0.08, crouch: 2.2, lean: 0.06, turn: 0, shrug: 0.4 } },
];
const chEnd2 = f => ({ ...CH_REST2, bf: 0, pull: 0, stand: CH_REST2.stand.map(q => [q[0] + f, q[1]]) });
// The same quick sheathe, once she has stopped smiling.
function chHome2(t, f = 0) {
  return chHome(t, f).map(k => {
    const at = k.t - t;
    if (at > 2) return { ...k, p: chEnd2(f), mood: 'fierce' };
    if (at > 1.4) return { ...k, p: { ...k.p, tilt: 0.02, shrug: -0.6, ink: 0 }, mood: 'fierce' };
    return at < 0.2 ? { ...k, p: { ...k.p, ink: 0.35 } } : at < 0.7 ? { ...k, p: { ...k.p, ink: 0.7 }, mood: 'calm' } : at < 1 ? { ...k, p: { ...k.p, ink: 1 } } : { ...k, p: { ...k.p, ink: 0.8 } };
  });
}
// The slow one, from when she starts to reach. (It's how she puts the sword away when she has time.)
function chSlow(t, f = 0) {
  const out = CH_ACTS.sheathe.keys.slice(1).map(k => {
    const p = { ...k.p };
    if (p.stand) p.stand = p.stand.map(q => [q[0] + f, q[1]]);
    return { ...k, t: k.t + t, p: k.t > 4 ? chEnd2(f) : { ...p, ink: clamp(k.t / CH_SLOW, 0, 1), ...(k.t > 3.5 ? { tilt: 0, shrug: -0.5 } : {}) }, mood: k.t > 3.5 ? 'fierce' : k.t < 1.4 ? 'calm' : k.mood };
  });
  return out;
}
const chSlowEv = t => [[t + 1.6, T => T.puff(6)], [t + 2.1, T => T.puff(6)], [t + CH_SLOW, T => { Sfx.play('chClick'); T.puff(26, 150); T.burst(14, 50, 150); }]];

// a point half way round a circle, and a little more, starting from outside it. (x, y): its middle.
// a: the angle she comes in from, side: which way round, from: how far out she begins
function chCurl(x, y, a, r, from, side = 1, turn = Math.PI) {
  const P = [], d = Math.max(30, from), at = (q, R) => P.push({ x: x + Math.cos(q) * R, y: y + Math.sin(q) * R });
  if (d > r + 6) {
    // straight to where the circle is already going her way, and on round it
    const m = Math.acos(r / d), T = { x: x + Math.cos(a + side * m) * r, y: y + Math.sin(a + side * m) * r }, F = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }, end = Math.max(turn, m + 1.3);
    for (let k = 0; k < 4; k++) P.push({ x: lerp(F.x, T.x, k / 4), y: lerp(F.y, T.y, k / 4) });
    for (let k = 0; k <= 16; k++) at(a + side * lerp(m, end, k / 16), r);
  } else for (let k = 0; k <= 18; k++) at(a + side * k / 18 * turn, lerp(d, r, smooth(Math.min(1, k / 9))));
  return P;
}
const chDemoAt = T => ({ x: T.x + Math.cos(T.dir) * 190, y: T.y + Math.sin(T.dir) * 190 });
const CH_GARLAND = [[1.6, 1.92], [2.65, 2.97], [3.7, 4.02]];
// The three curves of Garland: each starts where the last one ended. (x, y): what they curl round
function chGarland(x, y, from) {
  const a = angTo({ x, y }, from), A = chCurl(x, y, a, 135, Math.max(180, dist({ x, y }, from)), 1), e1 = A[A.length - 1];
  const b = angTo({ x, y }, e1), B = chCurl(x, y, b, 215, 150, -1, Math.PI * 0.9), e2 = B[B.length - 1];
  const c = angTo({ x, y }, e2), C = chCurl(x, y, c, 300, 225, 1, Math.PI * 0.8);
  A[0] = { x: from.x, y: from.y }; B[0] = e1; C[0] = e2;
  return [A, B, C];
}

// ---------------------------------------------------------------- getting about

function chRoam(T) {
  const two = T.look.bare > 0.5, P0 = two ? CH_REST2 : CH_REST, w = (T.walk = chase(T.walk, T.pace > 24 ? 1 : 0, 6, STEP)), fast = clamp((T.pace - 170) / 150, 0, 1), b = T.rig.feet.beat(0.09), late = T.rig.feet.beat(-0.02), m = (x, y) => lerp(x, y, w);
  T.mood = two ? 'fierce' : T.gladT > T.clock ? 'smile' : 'calm';
  const held = T.sword === 'hand', G0 = held ? CH_GUARD : P0;
  const P = {
    ...CH_POSE, ...G0, k: 4, stand: G0.stand, blade: 1, blink: 0,
    shift: m(G0.shift, b.over * 1.5), hips: m(G0.hips || 0, b.over * 0.085), side: m(G0.side || 0, -b.over * 0.06), twist: m(G0.twist, 0.02 + (held ? 0.34 : two ? 0.1 : 0) - b.leg * 0.12) - fast * 0.1, hyaw: m(G0.hyaw, b.leg * 0.13),
    turn: m(G0.turn || 0, b.leg * 0.05), tilt: m(G0.tilt || 0, late.over * 0.05), head: m(G0.head || 0.06, 0.05) + fast * 0.16, lean: m(G0.lean, 0.05) + fast * 0.3, crouch: m(G0.crouch, 0.8) + fast * 2.6, part: m(G0.part, 0.25) + fast * 0.2, shrug: two ? -0.4 : 0,
  };
  if (!held) {
    P.hR = { f: m(G0.hR.f, 5 - b.leg * 5.5) - fast * 12, s: m(G0.hR.s, 16.5) + fast * 6, u: m(G0.hR.u, -13.5) + fast * 4 };
    P.hL = { f: m(G0.hL.f, 10 + b.leg * 1.6) - fast * 17, s: m(G0.hL.s, -4) - fast * 17, u: m(G0.hL.u, -11.5) + fast * 3 };
    P.bf = 0; P.pull = 0;
  }
  return chBreathe(P, T.clock, two ? 0.75 : 1);
}

// ---------------------------------------------------------------- the moves

// Moves that can go straight on into Unfinished are made twice: home says whether they end with a sheathe.
const chFirst = home => ({
  name: home ? 'First Petal' : 'First Petal, unsheathed', phase: 1, sword: 'home', dur: home ? 3.2 + CH_HOME : 3.1, planted: 26, wide: true, back: 20, gleam: [2.04, 2.4],
  ev: [[0.7, T => { const h = T.hand; T.fx.drop({ x: h.x, y: h.y, z: h.u + 8 }, 1.3); T.puff(3); }], [2.05, T => T.puff(16, 190)], [2.15, T => { T.slash({ a0: -1.45, a1: 1.75, r: 190, w: 30 }); T.burst(20, 120, 230, 24); }], ...(home ? chHomeEv(3.2) : [])],
  keys: [
    { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
    { t: 0.32, p: { hL: { f: 13.5, s: -3, u: -5 }, hR: { f: 14, s: 3, u: -4 }, turn: -0.12, head: -0.1, shrug: 0.4, crouch: 0.8 }, mood: 'soft' },
    { t: 0.62, p: { hR: { f: 16, s: 11, u: 4 }, open: 1, head: 0.05, turn: 0.14, tilt: 0.08, shrug: 0.7 }, mood: 'smile' },
    { t: 0.92, p: { hR: { f: 14, s: 6, u: -2.4 }, open: 0, head: 0 } },
    { t: 1.2, p: { hR: { f: 14, s: 0.6, u: -5.2 }, hL: { f: 13.5, s: -3.6, u: -5 }, pull: 1, bf: 1, ry: -1.55, rp: 0.05, hilt: 0.35, crouch: 4.4, lean: 0.1, twist: -0.24, side: 0, shift: 0, head: -0.1, turn: 0.1, tilt: 0, shrug: 0.3, stand: [[-8, 5.5], [8, -5]] }, sword: 'pull', mood: 'calm' },
    { t: 1.85, p: { f: -4, crouch: 6.2, hilt: 0.5, shrug: 1, twist: -0.34, head: -0.16 } },
    { t: 2.0, p: { f: -4, head: -0.12 }, mood: 'fierce' },
    { t: 2.06, p: { hL: { f: 9, s: -18, u: -4.5 }, hR: { f: 10, s: 21, u: -0.6 }, hilt: 1, past: 4, twist: -0.1, f: 0 } },
    { t: 2.11, p: { hL: { f: 2, s: -22, u: -5 }, hR: { f: 14, s: 22, u: 1 }, pull: 0.5, past: 10, ry: -1.25, rp: 0.05, f: 7, hurry: 1, stand: [[-8, 6], [32, -5]] }, sword: 'hand', mood: 'shout' },
    { t: 2.18, p: { hR: { f: 25, s: 14, u: 0 }, hL: { f: -6, s: -23, u: -4 }, pull: 0, ry: 0.15, rp: 0.02, f: 20, twist: 0.24, hyaw: -0.1, crouch: 7.4, lean: 0.2, shrug: 0, part: 0.8, stand: [[8, 6], [32, -5]] } },
    { t: 2.27, p: { hR: { f: 13, s: 27.2, u: 1 }, hL: { f: -11, s: -20, u: -7 }, ry: 1.75, rp: 0.06, f: 26, twist: 0.74, turn: -0.4, side: 0.05, crouch: 8 } },
    { t: 2.42, p: { hR: { f: 4, s: 28, u: 0 }, ry: 2.15, rp: 0, f: 27, twist: 0.8, crouch: 7.6 }, mood: 'fierce' },
    ...(home ? [...chBring(2.75, { f: 27, hurry: 0, stand: [[18, 6], [32, -5]] }), ...chHome(3.2, 27)] : [{ t: 2.7, p: { ...CH_LOW, f: 27, hurry: 0, stand: [[18, 6], [34, -5]] }, mood: 'calm' }, { t: 3.1, p: { ...CH_LOW, f: 27, crouch: 5.4 } }]),
  ],
});

const chSleeves = home => ({
  name: home ? 'Turning Sleeves' : 'Turning Sleeves, unsheathed', phase: 1, sword: 'home', dur: home ? 4.4 + CH_HOME : 4.3, wide: true,
  ev: [[1.1, T => T.fx.whirl(128, 0.3)], [1.2, T => T.burst(16, 110, 240)], [1.9, T => T.fx.whirl(128, 0.3)], [2.0, T => T.burst(16, 110, 240)], [2.86, T => T.puff(18, 180)], [3.12, T => { T.slash({ a0: -1.4, a1: 5.1, r: 262, w: 40, life: 0.34, sweep: 0.16, shake: 8 }); }], [3.2, T => T.burst(34, 230, 330)], ...(home ? chHomeEv(4.4) : [])],
  keys: [
    { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'smile' },
    { t: 0.55, p: { spin: -0.5, crouch: 3.6, twist: -0.34, hyaw: 0, shift: 0.6, side: -0.04, hR: { f: 14, s: 4, u: -8 }, hL: { f: 12, s: -10, u: -9 }, head: -0.02, turn: 0.2, tilt: 0.06, shrug: -0.4, stand: [[-1, 3.8], [1, -3.8]] } },
    { t: 0.92, p: { spin: 0.2, turn: 0.4 }, mood: 'joy' },
    { t: 1.2, p: { spin: 3.0, crouch: 0.6, twist: 0.26, hR: { f: 3, s: 26.5, u: 2 }, hL: { f: 1, s: -26.5, u: 0 }, turn: 0.36, head: 0.12, tilt: -0.08, side: 0.05, shrug: 0.4, part: 0.4 } },
    { t: 1.48, p: { spin: TAU - 0.5, crouch: 2.2, hR: { f: 9, s: 20, u: -4 }, hL: { f: 7, s: -20, u: -5 } } },
    { t: 1.72, p: { spin: TAU + 0.25, crouch: 3.2, twist: -0.2, hR: { f: 13, s: 9, u: -6 }, hL: { f: 11, s: -12, u: -7 }, turn: 0.4 } },
    { t: 2.0, p: { spin: TAU + 3.1, crouch: 0.4, twist: 0.26, hR: { f: 3, s: 26.5, u: 5 }, hL: { f: 1, s: -26.5, u: -3 }, turn: 0.36, head: 0.14, side: 0.08 } },
    // the third time, her hands come together first
    { t: 2.3, p: { spin: 2 * TAU - 0.7, crouch: 3.4, twist: 0, hR: { f: 13, s: 7, u: -4 }, hL: { f: 12.5, s: -8, u: -5 }, turn: 0, head: 0, side: 0 }, mood: 'smile' },
    { t: 2.52, p: { spin: 2 * TAU - 0.65, crouch: 5.4, hR: { f: 14, s: 0.6, u: -5.2 }, hL: { f: 13.5, s: -3.6, u: -5 }, pull: 1, bf: 1, ry: -1.55, rp: 0.05, hilt: 0.6, twist: -0.3, head: -0.08, shrug: 0.8, stand: [[-3, 5], [3, -5]] }, sword: 'pull', mood: 'fierce' },
    { t: 2.76, p: { spin: 2 * TAU - 0.3, hL: { f: 8, s: -21, u: -4.5 }, hR: { f: 8, s: 25.5, u: 0 }, hilt: 1, past: 2, twist: 0.1 } },
    { t: 2.87, p: { spin: 2 * TAU + 0.2, hR: { f: 10, s: 26, u: 1 }, hL: { f: 3, s: -24, u: -4 }, pull: 0.5, past: 10, ry: -1.1, rp: 0.06 }, sword: 'hand' },
    { t: 3.04, p: { spin: 2 * TAU + 1.3, hR: { f: 10, s: 26.5, u: 0.5 }, pull: 0, ry: 0.9, rp: 0.05, crouch: 4, turn: 0.3, part: 0.7 }, mood: 'shout' },
    { t: 3.2, p: { spin: 2 * TAU + 3.5, hR: { f: 9, s: 27, u: 0 }, hL: { f: 1, s: -26, u: -2 }, ry: 1.3, rp: 0.02, twist: 0.3, crouch: 3.4, turn: 0.2 } },
    { t: 3.4, p: { spin: 3 * TAU - 0.5, ry: 1.55, crouch: 5 } },
    { t: 3.62, p: { spin: 3 * TAU, crouch: 7, lean: 0.16, twist: 0.5, hR: { f: 8, s: 27, u: -1 }, hL: { f: 2, s: -22, u: -6 }, ry: 1.75, rp: -0.05, turn: -0.2, head: 0, stand: [[-8, 6], [8, -5]] }, mood: 'fierce' },
    ...(home ? [...chBring(3.95), ...chHome(4.4)].map(k => ({ ...k, p: { ...k.p, spin: 3 * TAU } })) : [{ t: 3.95, p: { ...CH_LOW, spin: 3 * TAU }, mood: 'calm' }, { t: 4.3, p: { ...CH_LOW, spin: 3 * TAU, crouch: 5.4 } }]),
  ],
});

// Her hand at a giant blade: it falls when she brings it down, and sweeps when she swings it across.
const CH_AWAY = { gone: [1.0, 1.5], strike: 3.2, back: [4.0, 4.6], home: 5.1 };
const chElse = fall => ({
  name: fall ? 'Elsewhere, falling' : 'Elsewhere, sweeping', phase: 1, sword: 'home', blade: true, dur: CH_AWAY.home + CH_HOME, wide: true, planted: true,
  ev: [...chDrawEv(0.1), ...chHomeEv(CH_AWAY.home)],
  keys: [
    { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
    ...chDraw(0.1),
    { t: 0.98, p: { hR: { f: 9, s: 16, u: 18 }, hL: { f: 11, s: -9, u: -6 }, ry: 0.3, rp: 1.4, twist: 0.06, crouch: 0.6, head: 0.2, turn: 0.1, shrug: 1, blade: 1, stand: [[-4, 5], [4, -5]] }, mood: 'calm' },
    { t: 1.5, p: { hR: { f: 9, s: 16, u: 18.6 }, blade: 0.02, head: 0.16, shrug: 0.6 }, mood: 'smile' },
    { t: 1.9, p: { blade: 0, head: 0.06, turn: 0 } },
    ...(fall ? [
      { t: 2.3, p: { hR: { f: 4, s: 15, u: 23 }, hL: { f: 15, s: -10, u: 2 }, ry: 0.5, rp: 1.75, twist: 0.28, lean: -0.1, crouch: 0.4, shrug: 1.2, head: 0.12 } },
      { t: 3.0, p: { f: -3, hR: { f: 1, s: 15, u: 23.6 }, lean: -0.16, twist: 0.34, crouch: 0.2, shrug: 1.6 }, mood: 'fierce' },
      { t: 3.13, p: { f: 2, hR: { f: 20, s: 14, u: 14 }, ry: 0.2, rp: 0.6, lean: 0.1, crouch: 3, twist: 0.1, shrug: 0 }, mood: 'shout' },
      { t: 3.24, p: { f: 8, hR: { f: 24, s: 10, u: -11 }, hL: { f: -6, s: -21, u: -6 }, ry: 0, rp: -0.35, lean: 0.36, crouch: 7.6, twist: -0.24, head: 0.1, stand: [[-6, 6], [14, -5]] } },
      { t: 3.75, p: { f: 8, hR: { f: 22, s: 10, u: -12 }, crouch: 7, lean: 0.32 }, mood: 'fierce' },
    ] : [
      { t: 2.3, p: { hR: { f: -4, s: 26.5, u: 5 }, hL: { f: 16, s: -14, u: -1 }, ry: 2.2, rp: 0.2, twist: 0.7, hyaw: 0.24, crouch: 3.6, turn: -0.4, shrug: 0.6, head: 0.06, stand: [[-9, 6], [8, -5]] } },
      { t: 3.02, p: { f: -3, hR: { f: -8, s: 26.5, u: 5 }, twist: 0.9, crouch: 5, shrug: 1.1 }, mood: 'fierce' },
      { t: 3.16, p: { f: 3, hR: { f: 16, s: 26, u: 2 }, hL: { f: 6, s: -21, u: -3 }, ry: 1.2, rp: 0.1, twist: 0.34, crouch: 5, turn: 0, shrug: 0 }, mood: 'shout' },
      { t: 3.3, p: { f: 8, hR: { f: 25, s: 6, u: -1 }, hL: { f: -8, s: -23, u: -4 }, ry: -0.4, rp: 0, twist: -0.4, crouch: 6.4, lean: 0.2, turn: 0.3, stand: [[-6, 6], [14, -5]] } },
      { t: 3.46, p: { f: 8, hR: { f: 13, s: -15, u: -5 }, ry: -1.7, twist: -0.8, turn: 0.5 } },
      { t: 3.8, p: { f: 8, hR: { f: 12, s: -15, u: -6 }, crouch: 6 }, mood: 'fierce' },
    ]),
    // it all comes back to the hilt
    { t: 4.1, p: { f: 8, hR: { f: 15, s: 19, u: 8 }, hL: { f: 8, s: -17, u: -6 }, ry: 0.5, rp: 1.1, twist: 0.2, hyaw: 0.06, crouch: 2, lean: 0.04, head: 0.16, turn: 0.2, blade: 0.02, shrug: 0.5, stand: [[4, 5.5], [12, -5]] }, mood: 'calm' },
    { t: 4.55, p: { f: 8, hR: { f: 13, s: 22, u: 6 }, blade: 1, rp: 1.2, ry: 0.4 } },
    { t: 4.82, p: { f: 8, hR: { f: 11, s: 25.5, u: 2 }, ry: -0.8, rp: 0.5, head: 0, turn: -0.1, blade: 1 } },
    ...chHome(CH_AWAY.home, 8).map(k => ({ ...k, p: { ...k.p, f: 8 } })),
  ],
});

const chDance = two => ({
  name: two ? 'Dance With Me, unsmiling' : 'Dance With Me', phase: two ? 2 : 1, sword: 'home', dur: 3.3, wide: true, back: 60, stream: [0.95, 1.4], planted: 100,
  ev: [[0.98, T => T.burst(16, 40, 200)], [1.42, T => T.burst(10, 50, 140)]],
  keys: [
    { t: 0, p: { ...(two ? CH_REST2 : CH_REST), turn: 0, head: 0.06, shrug: 0 }, mood: two ? 'calm' : 'smile' },
    // a small bow, and one hand held out
    { t: 0.4, p: { crouch: 3.2, lean: 0.22, head: -0.14, tilt: 0.1, hR: { f: 14, s: 15, u: -5 }, hL: { f: 2, s: -15, u: -12 }, shrug: 0.2, stand: [[-5, 4], [5, -4]] } },
    { t: 0.85, p: { f: -3, crouch: 4, lean: 0.06, head: 0.04, hR: { f: 25, s: 9, u: 1 }, hL: { f: -4, s: -19, u: -9 }, open: 1, twist: -0.3, tilt: 0.14, turn: 0.1 }, mood: two ? 'fierce' : 'joy' },
    { t: 0.97, p: { f: 2, crouch: 4.4, lean: 0.2 }, gnd: [[-8, 3.4, 1], [4, -3, 0.6]] },
    { t: 1.36, p: { f: 100, z: 3, lean: 0.3, crouch: 3, hR: { f: 26, s: 10, u: 1 }, hL: { f: -8, s: -21, u: -7 }, part: 0.5 }, off: true },
    // nobody there: she has to catch herself
    { t: 1.6, p: { f: 112, z: 0, lean: 0.52, crouch: 8, head: 0.2, twist: -0.5, hR: { f: 22, s: 4, u: -8 }, hL: { f: 2, s: -25, u: 4 }, open: 0.2, tilt: -0.14, shrug: 0.8, hurry: 1, stand: [[106, 6], [128, -6]] }, mood: 'shout' },
    { t: 1.95, p: { f: 116, lean: 0.46, crouch: 10, twist: -0.2, hR: { f: 14, s: 14, u: -14 }, hL: { f: 14, s: -14, u: -13 }, open: 0, head: -0.2, shrug: 0, tilt: 0 }, mood: 'soft' },
    { t: 2.6, p: { f: 116, lean: 0.3, crouch: 7, head: -0.14, hurry: 0, blink: 1 } },
    { t: 3.0, p: { ...(two ? CH_REST2 : CH_REST), f: 116, blink: 0, turn: 0, head: 0.04, shrug: 0, stand: [[113, 4], [119, -4]] }, mood: two ? 'fierce' : 'calm' },
    { t: 3.3, p: { f: 116 } },
  ],
});

// The ribbons go where her arms go. turns: how many times she sends them across
const chRibbons = (two, turns) => {
  const keys = [{ t: 0, p: { ...(two ? CH_REST2 : CH_REST), turn: 0, head: 0.06, shrug: 0 }, mood: two ? 'fierce' : 'smile' }], A = [];
  for (let i = 0; i < turns; i++) {
    const t = i * 5.2, sd = i ? -1 : 1, put = (a, b) => (sd > 0 ? { hR: a, hL: b } : { hR: { ...b, s: -b.s }, hL: { ...a, s: -a.s } });
    keys.push(
      { t: t + 0.6, p: { ...put({ f: 15, s: -6, u: 1 }, { f: 12, s: -17, u: -3 }), twist: -0.62 * sd, hyaw: -0.1 * sd, turn: -0.3 * sd, shift: -1.6 * sd, hips: -0.08 * sd, side: 0.06 * sd, crouch: 4, shrug: 0.4, head: 0, stand: [[-2, 5], [3, -5]] }, mood: two ? 'fierce' : 'calm' },
      { t: t + 1.0, p: { ...put({ f: 15, s: -5, u: 3 }, { f: 12, s: -17, u: -2 }), shrug: 0.9 } },
      { t: t + 1.3, p: { ...put({ f: 19, s: 20, u: 5 }, { f: 5, s: -18, u: -8 }), twist: 0.2 * sd, shift: 0.4 * sd, hips: 0, side: 0, crouch: 2, turn: 0.1 * sd, shrug: 0 }, mood: two ? 'shout' : 'joy' },
      { t: t + 1.6, p: { ...put({ f: 6, s: 27, u: 7 }, { f: 2, s: -18, u: -10 }), twist: 0.62 * sd, hyaw: 0.12 * sd, shift: 2 * sd, hips: 0.1 * sd, side: -0.08 * sd, crouch: 1, turn: 0.3 * sd, head: 0.1 } },
    );
    A.push([t + 1.3, T => T.burst(26, 90, 260)]);
    // and she sways along with them as they go
    for (let j = 0; j < 4; j++) {
      const z = (j % 2 ? 1 : -1) * sd, q = 1 - j * 0.12;
      keys.push({ t: t + 2.3 + j * 0.78, p: { hR: { f: 11, s: 22 + z * 3, u: (z > 0 ? 6 : -3) * q }, hL: { f: 11, s: -22 + z * 3, u: (z > 0 ? -3 : 6) * q }, twist: 0.28 * z * q, hyaw: 0.1 * z, shift: 1.8 * z * q, hips: 0.1 * z * q, side: -0.1 * z * q, tilt: 0.12 * z, turn: 0.2 * z, crouch: 1.2 + (j % 2) * 0.8, head: 0.08, shrug: 0.2 }, mood: two ? 'calm' : j % 2 ? 'smile' : 'calm' });
    }
  }
  const end = turns * 5.2 + 0.9;
  keys.push({ t: end, p: { ...(two ? CH_REST2 : CH_REST), turn: 0, head: 0.06, shrug: 0 }, mood: two ? 'fierce' : 'calm' });
  return { name: two ? 'Red Ribbons' : 'Ribbons', phase: two ? 2 : 1, sword: 'home', dur: end, keys, ev: A, wide: true };
};

// how fast Pinwheel turns, when its arms are up, and when it's cut down
const CH_PIN = { spin: 0.45, from: 1.7, to: 5.7, cut: 6.8 }, CH_PIN_A = CH_PIN.spin * (CH_PIN.to - CH_PIN.from);

Object.assign(CH_ACTS, {
  roam: { name: 'Getting about', hide: true, pose: chRoam },
  // put away with nothing to finish: only after she was cut off with the sword still in her hand
  stow: { ...CH_ACTS.quick, name: 'Put away', hide: true, sword: undefined },
  stow2: { name: 'Put away, hardened', hide: true, dur: 0.74 + CH_HOME, ev: chHomeEv(0.74), keys: [...CH_ACTS.quick.keys.slice(0, 3), ...chHome2(0.74)] },

  // ---- the sword in her sleeve
  first: chFirst(true),
  firstU: chFirst(false),
  eddy: {
    name: 'Eddy', phase: 1, sword: 'home', dur: 2.8 + CH_HOME, wide: true, back: 100, stream: [1.5, 1.95],
    demo: T => { const p = chDemoAt(T); T.tracks = [{ pts: chCurl(p.x, p.y, T.dir + Math.PI, 135, 190, -1), a: 1.5, b: 1.86 }]; },
    ev: [...chDrawEv(0.72), [0.4, T => T.burst(10, 70, 90)], [1.5, T => { T.burst(24, 50, 240); T.fx.trail(0.36); }], ...chHomeEv(2.8)],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'smile' },
      // away from where she's going, as if she had only lost her balance
      { t: 0.5, p: { lean: -0.12, side: 0.2, shift: 2.4, hips: 0.14, tilt: 0.2, turn: 0.2, twist: 0.2, crouch: 1.6, hR: { f: 5, s: 24, u: -6 }, hL: { f: 14, s: -11, u: -1 }, shrug: 0.6, stand: [[-4, 6], [3, -4]] } },
      { t: 0.75, p: { side: 0.22, shrug: 0.9 } },
      ...chDraw(0.72, { side: 0.06, crouch: 4.4, shift: 0, hips: 0, tilt: 0 }),
      { t: 1.46, p: { hR: { f: 9, s: 26.5, u: 0 }, hL: { f: 14, s: -15, u: -3 }, ry: 1.5, rp: 0.06, crouch: 7, lean: 0.3, twist: 0.4, turn: -0.3, head: 0.1, shrug: 0 }, gnd: [[-9, 3.4, 1], [4, -3, 0.6]], mood: 'fierce' },
      { t: 1.66, p: { hR: { f: 0, s: 28, u: -1 }, hL: { f: -7, s: -22, u: -6 }, ry: 1.75, rp: 0, crouch: 5, lean: 0.46, side: -0.16, z: 4, twist: 0.2, part: 0.6 } },
      { t: 1.86, p: { z: 1, hR: { f: -4, s: 27, u: -2 }, ry: 2, crouch: 6, lean: 0.24, side: -0.1, turn: -0.5 }, off: true },
      // she ends up behind you, and looks back to see your face
      { t: 2.15, p: { z: 0, hR: { f: 4, s: 27, u: -1 }, hL: { f: 4, s: -20, u: -7 }, ry: 1.7, crouch: 4, lean: 0.06, side: 0, turn: -0.2, tilt: 0.16, shrug: 0.4, stand: [[-5, 5], [4, -5]] }, mood: 'smile' },
      ...chBring(2.36), ...chHome(2.8),
    ],
  },
  sleeves: chSleeves(true),
  sleevesU: chSleeves(false),
  smile: {
    name: 'Hidden Smile', phase: 1, sword: 'home', dur: 2.85 + CH_HOME, wide: true, planted: 34, back: 34,
    ev: [[1.28, T => { T.puff(22, 220); Sfx.play('chDraw'); }], [1.34, T => { T.fx.thrust(430); T.burst(16, 60, 260, 60); }], ...chHomeEv(2.85)],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'smile' },
      // her left sleeve comes up over her mouth. Her other hand is already inside it
      { t: 0.36, p: { hL: { f: 12, s: -1, u: 9.5 }, hR: { f: 12, s: 3, u: 1 }, tilt: 0.16, head: -0.02, turn: 0.1, shrug: 1.3, shift: 1.6, hips: 0.1, side: -0.08, crouch: 0.6 }, mood: 'joy' },
      { t: 0.58, p: { shrug: 0.4, head: -0.06 } },
      { t: 0.82, p: { shrug: 1.3, head: -0.02, tilt: 0.18 } },
      { t: 1.06, p: { shrug: 0.4, hR: { f: 12.5, s: 2, u: 4 }, pull: 1, hilt: 1, past: 0, bf: 1, ry: -0.6, rp: 0.05, shift: 0, hips: 0, side: 0, tilt: 0.06, crouch: 3 }, sword: 'pull', mood: 'smile' },
      { t: 1.2, p: { f: -4, crouch: 5.6, lean: 0.06, twist: 0.5, turn: -0.3, tilt: 0, head: 0.04, hR: { f: 7, s: 8, u: 1 }, pull: 1, stand: [[-8, 5], [8, -5]] }, mood: 'fierce' },
      { t: 1.29, p: { f: 6, hR: { f: 13, s: 9, u: 1 }, hL: { f: 13, s: -8, u: 4 }, pull: 0, past: 0, ry: 0, rp: 0, twist: 0.2, hurry: 1, stand: [[-8, 6], [44, -4]] }, sword: 'hand', mood: 'shout' },
      { t: 1.38, p: { f: 34, hR: { f: 28, s: 4, u: 1 }, hL: { f: -10, s: -23, u: -3 }, ry: 0.02, rp: 0, twist: -0.56, hyaw: -0.2, lean: 0.28, crouch: 8.4, turn: 0.36, part: 0.8, stand: [[16, 6], [44, -4]] } },
      { t: 1.85, p: { f: 35, hR: { f: 27, s: 5, u: 0 }, crouch: 8, lean: 0.25 }, mood: 'fierce' },
      { t: 2.12, p: { f: 35, hR: { f: 20, s: 18, u: 0 }, hL: { f: 2, s: -20, u: -7 }, ry: 0.8, rp: 0.1, twist: 0.1, hyaw: 0, crouch: 5, lean: 0.1, turn: 0, hurry: 0, stand: [[26, 6], [44, -5]] } },
      ...chBring(2.38).map(k => ({ ...k, p: { ...k.p, f: 35 } })), ...chHome(2.85, 35).map(k => ({ ...k, p: { ...k.p, f: 35 } })),
    ],
  },
  unfinished: {
    name: 'Unfinished', phase: 1, sword: 'hand', dur: 2.2 + CH_HOME, wide: true, planted: 48, back: 48,
    ev: [[0.84, T => { T.slash({ a0: 1.1, a1: -1.3, r: 178, w: 34, tilt: 0.5, z: 66 }); T.burst(18, 120, 240, 60); }], ...chHomeEv(2.2)],
    keys: [
      { t: 0, p: { ...CH_LOW }, mood: 'calm' },
      { t: 0.5, p: { f: -4, hR: { f: 2, s: 22, u: -13 }, hL: { f: 14, s: -14, u: -4 }, ry: 1.3, rp: -0.62, twist: 0.7, hyaw: 0.26, crouch: 8.6, lean: 0.16, turn: -0.4, shrug: 0.6, stand: [[-10, 6], [8, -5]] }, mood: 'fierce' },
      { t: 0.76, p: { f: -5, hR: { f: -2, s: 23, u: -12.5 }, twist: 0.78, crouch: 9.4, shrug: 1.1 } },
      { t: 0.85, p: { f: 16, hR: { f: 16, s: 23, u: -8 }, hL: { f: 4, s: -21, u: -4 }, ry: 0.7, rp: -0.3, twist: 0.3, crouch: 7, hurry: 1, stand: [[-10, 6], [58, -4]] }, mood: 'shout' },
      { t: 0.93, p: { f: 40, hR: { f: 26, s: 5, u: 4 }, hL: { f: -8, s: -23, u: -4 }, ry: -0.3, rp: 0.4, twist: -0.34, hyaw: -0.2, crouch: 5, lean: 0.14, turn: 0.2, shrug: 0, part: 0.8, stand: [[24, 6], [58, -4]] } },
      { t: 1.03, p: { f: 48, hR: { f: 14, s: -11, u: 13 }, ry: -1.3, rp: 0.8, twist: -0.74, crouch: 3.6, lean: 0, turn: 0.46, head: 0.12 } },
      { t: 1.3, p: { f: 50, hR: { f: 11, s: -12, u: 14 }, crouch: 4 }, mood: 'fierce' },
      { t: 1.72, p: { f: 50, hR: { f: 22, s: 8, u: 2 }, hL: { f: 4, s: -20, u: -6 }, ry: -0.5, rp: 0.5, twist: 0, hyaw: 0, crouch: 4, turn: 0, head: 0, hurry: 0, stand: [[40, 6], [58, -5]] } },
      ...chHome(2.2, 50).map(k => ({ ...k, p: { ...k.p, f: 50 } })),
    ],
  },

  // ---- the blossoms
  ribbons: chRibbons(false, 1),
  pinwheel: {
    name: 'Pinwheel', phase: 1, sword: 'home', dur: 7.85 + CH_HOME, wide: true,
    ev: [[0.5, T => T.burst(20, 80, 160)], [6.58, T => T.puff(18, 180)], [6.72, T => T.slash({ a0: -1.4, a1: 5, r: 168, w: 36, life: 0.32, sweep: 0.14 })], [6.8, T => T.burst(40, 180, 380)], ...chHomeEv(7.85)],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      { t: 0.45, p: { hR: { f: 13, s: 8, u: -6 }, hL: { f: 13, s: -8, u: -6 }, head: -0.12, crouch: 2.2, shrug: 0.4, shift: 0, hips: 0, side: 0, twist: 0, hyaw: 0, tilt: 0, stand: [[-1, 4], [1, -4]] }, mood: 'soft' },
      { t: 1.1, p: { hR: { f: 8, s: 26.5, u: 4 }, hL: { f: 8, s: -26.5, u: 4 }, head: 0.2, crouch: 0.2, shrug: 0.6 }, mood: 'smile' },
      { t: CH_PIN.from, p: { spin: 0.12, head: 0.16 } },
      ...[1, 2, 3].map(i => ({ t: lerp(CH_PIN.from, CH_PIN.to, i / 4), p: { spin: CH_PIN_A * i / 4 + 0.12, hR: { f: 8, s: 26.5, u: 3 + (i % 2) * 2 }, hL: { f: 8, s: -26.5, u: 5 - (i % 2) * 2 }, tilt: i % 2 ? 0.1 : -0.08, shift: i % 2 ? 1 : -1, hips: i % 2 ? 0.06 : -0.06 }, mood: i === 2 ? 'joy' : 'smile' })),
      { t: CH_PIN.to, p: { spin: CH_PIN_A, shift: 0, hips: 0, tilt: 0 }, mood: 'calm' },
      { t: 6.12, p: { spin: CH_PIN_A - 0.1, hR: { f: 13, s: 8, u: -4 }, hL: { f: 12.5, s: -8, u: -5 }, crouch: 4, head: -0.04 } },
      { t: 6.3, p: { spin: CH_PIN_A - 0.2, hR: { f: 14, s: 0.6, u: -5.2 }, hL: { f: 13.5, s: -3.6, u: -5 }, pull: 1, bf: 1, ry: -1.55, rp: 0.05, hilt: 0.6, crouch: 5.6, twist: -0.3, shrug: 0.8, stand: [[-3, 5], [3, -5]] }, sword: 'pull', mood: 'fierce' },
      { t: 6.5, p: { spin: CH_PIN_A, hL: { f: 8, s: -21, u: -4.5 }, hR: { f: 8, s: 25.5, u: 0 }, hilt: 1, past: 2, twist: 0.1 } },
      { t: 6.59, p: { spin: CH_PIN_A + 0.4, hR: { f: 10, s: 26, u: 1 }, hL: { f: 3, s: -24, u: -4 }, pull: 0.5, past: 10, ry: -1.1, rp: 0.06 }, sword: 'hand' },
      { t: 6.68, p: { spin: CH_PIN_A + 1.4, hR: { f: 10, s: 26.5, u: 0 }, pull: 0, ry: 0.8, crouch: 4, turn: 0.3, part: 0.6 }, mood: 'shout' },
      { t: 6.82, p: { spin: CH_PIN_A + 3.7, ry: 1.3, twist: 0.3 } },
      { t: 7.06, p: { spin: CH_PIN_A + TAU, crouch: 6.4, twist: 0.5, hR: { f: 8, s: 27, u: -1 }, hL: { f: 2, s: -22, u: -6 }, ry: 1.75, rp: -0.05, turn: -0.2, stand: [[-8, 6], [8, -5]] }, mood: 'fierce' },
      ...[...chBring(7.4), ...chHome(7.85)].map(k => ({ ...k, p: { ...k.p, spin: CH_PIN_A + TAU } })),
    ],
  },
  clearings: {
    name: 'Clearings', phase: 1, sword: 'home', dur: 7.6, wide: true,
    ev: [[0.6, T => T.burst(20, 120, 60)], [1.9, T => { T.burst(40, 200, 160); Cam.shake(5, 0.4); }]],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      { t: 0.6, p: { hR: { f: 13, s: 16, u: -14 }, hL: { f: 13, s: -16, u: -14 }, head: -0.2, crouch: 4, lean: 0.12, shrug: -0.6, shift: 0, hips: 0, side: 0, twist: 0, hyaw: 0, tilt: 0, open: 1, stand: [[0, 4.4], [0, -4.4]] }, mood: 'soft' },
      { t: 1.2, p: { hR: { f: 17, s: 18, u: -4 }, hL: { f: 17, s: -18, u: -4 }, crouch: 2, head: -0.02, shrug: 0.4 } },
      { t: 1.9, p: { hR: { f: 12, s: 20, u: 14 }, hL: { f: 12, s: -20, u: 14 }, crouch: 0, lean: -0.06, head: 0.22, shrug: 1.2, open: 1 }, mood: 'calm' },
      ...[0, 1, 2, 3].map(i => ({ t: 2.9 + i * 1.02, p: { hR: { f: 12, s: 20 + (i % 2) * 2, u: i % 2 ? 16 : 11 }, hL: { f: 12, s: -20 - (i % 2) * 2, u: i % 2 ? 11 : 16 }, shift: i % 2 ? 1.2 : -1.2, hips: i % 2 ? 0.07 : -0.07, side: i % 2 ? -0.06 : 0.06, tilt: i % 2 ? 0.1 : -0.1, head: 0.16, shrug: 0.5, blink: i === 1 ? 1 : 0 }, mood: i % 2 ? 'smile' : 'calm' })),
      { t: 6.6, p: { blink: 0, hR: { f: 13, s: 22, u: 4 }, hL: { f: 13, s: -22, u: 4 }, shift: 0, hips: 0, side: 0, tilt: 0, head: 0.04, shrug: 0 } },
      { t: 7.0, p: { hR: { f: 10, s: 20, u: -12 }, hL: { f: 11, s: -12, u: -12 }, head: -0.12, shrug: -0.8, open: 0.2 }, mood: 'soft' },
      { t: 7.6, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0, open: 0 }, mood: 'calm' },
    ],
  },
  dance: chDance(false),
  dance2: chDance(true),
  // she has you: round twice, and then the cut. (Freed early, she stumbles instead: see spurned)
  twirl: {
    name: 'Caught', hide: true, phase: 1, sword: 'home', dur: 3.5 + CH_HOME, wide: true, blend: 0.16,
    ev: [[0.3, T => T.burst(14, 70, 150)], [1.1, T => T.burst(14, 70, 150)], [1.8, T => T.burst(14, 70, 150)], [2.42, T => T.puff(18, 190)], [2.62, T => { T.slash({ a0: -1.3, a1: 1.7, r: 180, w: 30 }); T.burst(24, 80, 260, 30); }], ...chHomeEv(3.5)],
    keys: [
      { t: 0, p: { ...CH_REST, shrug: 0, hR: { f: 25, s: 8, u: 1 }, hL: { f: 10, s: -18, u: -2 }, twist: -0.2, crouch: 2, stand: [[-2, 4], [2, -4]] }, mood: 'smile' },
      { t: 0.4, p: { spin: 1.6, side: -0.1, tilt: 0.16, head: 0.1, hR: { f: 26, s: 6, u: 3 }, hL: { f: 2, s: -26, u: 3 }, crouch: 0.4, part: 0.4 }, mood: 'joy' },
      { t: 1.2, p: { spin: TAU + 0.6, side: 0.1, tilt: -0.1, hL: { f: 0, s: -26, u: 0 } } },
      { t: 2.0, p: { spin: 2 * TAU - 0.3, side: 0, tilt: 0.1 }, mood: 'smile' },
      { t: 2.2, p: { spin: 2 * TAU, hR: { f: 14, s: 0.6, u: -5.2 }, hL: { f: 13.5, s: -3.6, u: -5 }, pull: 1, bf: 1, ry: -1.55, rp: 0.05, hilt: 0.5, crouch: 5, twist: -0.3, tilt: 0, shrug: 0.6, stand: [[-7, 5], [7, -5]] }, sword: 'pull', mood: 'soft' },
      { t: 2.42, p: { hL: { f: 8, s: -20, u: -4.5 }, hR: { f: 9, s: 24, u: 0 }, hilt: 1, past: 4 }, mood: 'fierce' },
      { t: 2.5, p: { hL: { f: 2, s: -22, u: -5 }, hR: { f: 14, s: 22, u: 1 }, pull: 0.5, past: 10, ry: -1.25 }, sword: 'hand', mood: 'shout' },
      { t: 2.6, p: { hR: { f: 25, s: 14, u: 0 }, hL: { f: -6, s: -23, u: -4 }, pull: 0, ry: 0.2, rp: 0.02, twist: 0.3, crouch: 7, lean: 0.18 } },
      { t: 2.7, p: { hR: { f: 11, s: 27.4, u: 0.6 }, ry: 1.8, twist: 0.76, turn: -0.4 }, mood: 'fierce' },
      ...[...chBring(3.04), ...chHome(3.5)].map(k => ({ ...k, p: { ...k.p, spin: 2 * TAU } })),
    ],
  },
  spurned: {
    name: 'Let go', hide: true, dur: 1.9, blend: 0.12,
    keys: [
      { t: 0, p: { ...CH_REST, shrug: 1, lean: -0.24, crouch: 5, twist: -0.5, hR: { f: 10, s: 25, u: 7 }, hL: { f: 4, s: -25, u: 5 }, head: 0.16, tilt: -0.16, bf: 0, pull: 0, hurry: 1, stand: [[-12, 6], [-2, -5]] }, mood: 'shout' },
      { t: 0.4, p: { f: -16, lean: 0.3, crouch: 9, twist: 0.1, hR: { f: 13, s: 17, u: -12 }, hL: { f: 13, s: -16, u: -12 }, head: -0.2, shrug: 0 }, mood: 'soft' },
      { t: 1.2, p: { f: -18, crouch: 7.4, lean: 0.26, blink: 1 } },
      { t: 1.9, p: { ...CH_REST, f: -18, blink: 0, head: 0.04, hurry: 0, shrug: 0 }, mood: 'calm' },
    ],
  },
  elseF: chElse(true),
  elseS: chElse(false),

  // ================================================================ phase 2

  bough: {
    name: 'Crescent Bough', phase: 2, sword: 'home', dur: 3.18 + CH_HOME, wide: true, planted: 20, back: 16, gleam: [1.0, 1.7],
    ev: [...chDrawEv(0.1), [1.97, T => { T.slash({ r: 190, w: 36 }); T.burst(22, 120, 260, 20); }], ...chHomeEv(3.18)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      // it comes to rest along her bare shoulder
      { t: 0.98, p: { hR: { f: 11, s: 14, u: 0 }, hL: { f: 11, s: -11, u: -7 }, ry: 1.9, rp: 0.95, twist: 0.3, hyaw: 0.1, crouch: 2, tilt: 0.08, turn: -0.2, head: 0.04, shrug: -0.3, stand: [[-9, 6], [8, -5]] }, mood: 'calm' },
      { t: 1.2, p: { hR: { f: 8, s: 14.5, u: -0.6 }, ry: 2.75, rp: 0.5, tilt: 0.1 } },
      { t: 1.68, p: { f: -4, crouch: 4.8, twist: 0.6, hyaw: 0.2, shrug: 0.3, ry: 2.8, rp: 0.42, hL: { f: 15, s: -13, u: -2 } }, mood: 'fierce' },
      { t: 1.87, p: { f: -5, hR: { f: 0, s: 25, u: 2 }, ry: 2.5, rp: 0.26, twist: 0.86, crouch: 6.4, shrug: 1, tilt: 0 } },
      { t: 1.94, p: { f: 4, hR: { f: 13, s: 28, u: 0 }, hL: { f: 8, s: -20, u: -2 }, ry: 1.62, rp: 0.06, twist: 0.46, hyaw: -0.1, crouch: 6, lean: 0.14, shrug: 0, hurry: 1, stand: [[-9, 6], [30, -4]] }, mood: 'shout' },
      { t: 2.02, p: { f: 16, hR: { f: 25.5, s: 9, u: -2 }, hL: { f: -8, s: -24, u: -2 }, ry: -0.22, rp: 0, twist: -0.36, hyaw: -0.22, crouch: 7.6, lean: 0.22, turn: 0.2, part: 0.8, stand: [[6, 6], [30, -4]] } },
      { t: 2.11, p: { f: 20, hR: { f: 20, s: -10, u: -5 }, ry: -1.45, twist: -0.76, turn: 0.42, hL: { f: -12, s: -21, u: -7 } } },
      { t: 2.24, p: { f: 20, hR: { f: 11, s: -16, u: -8 }, ry: -2, rp: -0.1, twist: -0.88, crouch: 8, turn: 0.5, ink: 0.2 }, mood: 'fierce' },
      { t: 2.62, p: { f: 20, crouch: 7.4, ink: 0.2, hurry: 0 } },
      ...chHome2(3.18, 20).map(k => ({ ...k, p: { ...k.p, f: 20 } })),
    ],
  },
  garland: {
    name: 'Garland', phase: 2, sword: 'home', dur: 4.2 + 5.1, wide: true, stream: CH_GARLAND.map(([a, b]) => [a, b + 0.04]),
    demo: T => { const p = chDemoAt(T), c = chGarland(p.x, p.y, T); T.tracks = CH_GARLAND.map(([a, b], i) => ({ pts: c[i], a, b })); },
    ev: [...chDrawEv(0.1), ...CH_GARLAND.map(([a], i) => [a, T => { T.burst(22, 50, 250); T.fx.trail(0.36); }]), ...chSlowEv(4.2)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      ...CH_GARLAND.flatMap(([a, b], i) => {
        const sd = i === 1 ? -1 : 1;
        return [
          { t: a - (i ? 0.46 : 0.5), p: { z: 0, hR: { f: 6, s: 25, u: 2 }, hL: { f: 14, s: -14, u: -2 }, ry: 1.9, rp: 0.3, crouch: 4, lean: 0.06, twist: 0.5, side: sd * 0.06, turn: -0.3, shrug: 0.5, part: 0.4, stand: [[-6, 5], [5, -5]] }, mood: 'fierce' },
          { t: a - 0.06, p: { hR: { f: 4, s: 26.5, u: 1 }, hL: { f: 15, s: -13, u: -2 }, ry: 2, rp: 0.2, crouch: 8, lean: 0.34, twist: 0.6, shrug: 1, ink: 0.15 }, gnd: [[-9, 3.4, 1], [4, -3, 0.6]], mood: 'shout' },
          { t: (a + b) / 2, p: { z: 4, hR: { f: 16, s: 25, u: -1 }, hL: { f: -8, s: -22, u: -6 }, ry: 1.1, rp: 0, crouch: 5, lean: 0.5, side: -sd * 0.2, twist: 0.1, shrug: 0, part: 0.7 } },
          { t: b, p: { z: 1, hR: { f: 22, s: -2, u: -4 }, ry: -0.9, rp: -0.05, crouch: 8, lean: 0.24, side: -sd * 0.06, twist: -0.6, turn: 0.3, hL: { f: -11, s: -20, u: -8 } }, off: true, mood: 'fierce' },
        ];
      }),
      { t: 4.22, p: { z: 0, hR: { f: 13, s: 10, u: -8 }, hL: { f: 4, s: -18, u: -8 }, ry: 0.3, rp: -0.2, crouch: 4, lean: 0.08, side: 0, twist: 0.2, turn: 0, stand: [[-5, 5.5], [5, -5]], ink: 0.2 } },
      ...chSlow(4.2),
    ],
  },
  bare: {
    name: 'Bare Steel', phase: 2, sword: 'home', dur: 4.93 + CH_HOME, wide: true, planted: 40, back: 30,
    ev: [...chDrawEv(0), [1.3, T => T.slash({ a0: 1.2, a1: -1.3, r: 180, w: 34 })], [2.15, T => T.slash({ a0: -1.3, a1: 1.2, r: 180, w: 34, tilt: -0.1 })], [3.02, T => T.fx.thrust(320)], [4.12, T => { T.fx.fall(420); Cam.shake(12, 0.3); }], ...chHomeEv(4.93)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0),
      // both hands on it from here
      { t: 0.95, p: { f: -3, hR: { f: 5, s: 19, u: 5 }, hL: { f: 5.5, s: 13, u: 2 }, ry: 2, rp: 0.75, twist: 0.64, hyaw: 0.22, crouch: 5.4, lean: 0.06, turn: -0.4, shrug: 0.6, stand: [[-9, 6], [8, -5]] } },
      { t: 1.2, p: { f: -4, twist: 0.76, crouch: 6.4, shrug: 1 }, mood: 'shout' },
      { t: 1.35, p: { f: 8, hR: { f: 24, s: 2, u: -2 }, hL: { f: 19, s: -1.5, u: -3 }, ry: 0.1, rp: 0, twist: -0.1, hyaw: -0.1, crouch: 7.4, lean: 0.22, turn: 0.1, shrug: 0, hurry: 1, stand: [[-6, 6], [20, -5]] } },
      { t: 1.46, p: { f: 10, hR: { f: 16, s: -11, u: -5 }, hL: { f: 11, s: -14, u: -5 }, ry: -1.6, rp: -0.1, twist: -0.7, turn: 0.4 }, mood: 'fierce' },
      { t: 1.85, p: { f: 9, hR: { f: 9, s: -12, u: 1 }, hL: { f: 6, s: -17, u: 0 }, ry: -2, rp: 0.3, twist: -0.82, crouch: 6, lean: 0.1, shrug: 0.6 } },
      { t: 2.06, p: { f: 9, crouch: 7, shrug: 1 }, mood: 'shout' },
      { t: 2.2, p: { f: 18, hR: { f: 24, s: 5, u: -1 }, hL: { f: 18, s: 1, u: -2.5 }, ry: 0.1, rp: 0, twist: 0.1, hyaw: 0.06, crouch: 7.4, lean: 0.22, turn: 0, shrug: 0, stand: [[14, 6], [20, -5]] } },
      { t: 2.31, p: { f: 20, hR: { f: 13, s: 22, u: -2 }, hL: { f: 14, s: 12, u: -4 }, ry: 1.5, rp: -0.06, twist: 0.6, turn: -0.4 }, mood: 'fierce' },
      { t: 2.68, p: { f: 18, hR: { f: 3, s: 12, u: 0 }, hL: { f: 8, s: 7, u: -1 }, ry: 0.1, rp: 0.04, twist: 0.5, hyaw: 0.2, crouch: 7, lean: 0.02, turn: -0.36, shrug: 0.5 } },
      { t: 2.9, p: { f: 17, hR: { f: 0, s: 12, u: 0 }, crouch: 8.2, shrug: 0.9 }, mood: 'shout' },
      { t: 3.05, p: { f: 30, hR: { f: 26, s: 3, u: 0 }, hL: { f: 21, s: -1, u: -1.5 }, ry: 0, rp: 0, twist: -0.16, hyaw: -0.12, lean: 0.3, crouch: 8.6, turn: 0.1, shrug: 0, part: 0.7, stand: [[16, 6], [42, -5]] } },
      { t: 3.3, p: { f: 30, hR: { f: 25, s: 3, u: 0 } }, mood: 'fierce' },
      { t: 3.72, p: { f: 28, hR: { f: 5, s: 5, u: 19 }, hL: { f: 3, s: 0, u: 18 }, ry: 0.1, rp: 2.1, twist: 0.04, hyaw: 0, lean: -0.16, crouch: 1.6, head: 0.06, turn: 0, shrug: 1, part: 0.4, stand: [[20, 6], [42, -5]] } },
      { t: 4.0, p: { f: 27, hR: { f: 2, s: 5, u: 20 }, hL: { f: 1, s: 0, u: 19 }, rp: 2.3, lean: -0.2, shrug: 1.5 }, mood: 'shout' },
      { t: 4.15, p: { f: 38, hR: { f: 23, s: 4, u: -11 }, hL: { f: 18, s: -0.5, u: -11 }, ry: 0, rp: -0.22, twist: 0, lean: 0.5, crouch: 11, shrug: 0, head: 0.2, part: 0.8, stand: [[26, 6], [50, -5]] } },
      { t: 4.45, p: { f: 38, crouch: 10.4, lean: 0.46, ink: 0.2 }, mood: 'fierce' },
      { t: 4.68, p: { f: 38, hR: { f: 16, s: 18, u: -4 }, hL: { f: 8, s: -14, u: -6 }, ry: 0.2, rp: 0.5, crouch: 5, lean: 0.14, head: 0, twist: 0.1, hurry: 0, stand: [[32, 5.5], [46, -5]] } },
      ...chHome2(4.93, 38).map(k => ({ ...k, p: { ...k.p, f: 38 } })),
    ],
  },
  grove: {
    name: 'Grove', phase: 2, sword: 'home', dur: 3.43 + CH_HOME, wide: true,
    ev: [...chDrawEv(0.1), [1.28, T => { T.slash({ a0: 1.3, a1: -0.6, r: 130, w: 20, shake: 2 }); }], ...chHomeEv(3.43)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      { t: 1.05, p: { hR: { f: -2, s: 26, u: 7 }, hL: { f: 14, s: -12, u: -4 }, ry: 2.5, rp: 0.8, twist: 0.6, hyaw: 0.2, crouch: 3.4, lean: -0.04, turn: -0.4, shrug: 0.8, stand: [[-8, 6], [7, -5]] } },
      // one flick, as if shaking water off it
      { t: 1.28, p: { hR: { f: 24, s: 14, u: 3 }, hL: { f: 2, s: -20, u: -6 }, ry: 0.2, rp: 0.1, twist: 0, hyaw: -0.06, crouch: 4.4, lean: 0.14, turn: 0, shrug: 0, ink: 0.4 }, mood: 'shout' },
      { t: 1.4, p: { hR: { f: 24, s: 8, u: -4 }, ry: -0.2, rp: -0.35, twist: -0.2 }, mood: 'fierce' },
      { t: 2.3, p: { hR: { f: 20, s: 10, u: -7 }, ry: 0, rp: -0.4, crouch: 4, head: 0.04, ink: 0.3 } },
      { t: 2.8, p: { hR: { f: 18, s: 12, u: -5 }, rp: -0.1 } },
      ...chBring(2.98), ...chHome2(3.43),
    ],
  },
  // she draws a line across the floor, and what grows out of it follows you. She points the way with the sword
  led: {
    name: 'Led by the Hand', phase: 2, sword: 'home', dur: 7.28 + CH_HOME, wide: true,
    ev: [...chDrawEv(0.1), [1.25, T => T.fx.scratch()], ...chHomeEv(7.28)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      { t: 1.06, p: { hR: { f: 8, s: 22, u: -14 }, hL: { f: 10, s: -14, u: -6 }, ry: 1.1, rp: -0.82, twist: 0.4, hyaw: 0.14, crouch: 8, lean: 0.24, head: -0.04, turn: -0.2, stand: [[-7, 6], [8, -5]] } },
      { t: 1.55, p: { hR: { f: 20, s: 4, u: -14 }, ry: -0.2, rp: -0.74, twist: -0.3, crouch: 8.4, ink: 0.5 }, mood: 'calm' },
      { t: 2.0, p: { hR: { f: 25, s: 8, u: -1 }, hL: { f: -2, s: -20, u: -6 }, ry: 0, rp: 0, twist: 0.1, hyaw: 0, crouch: 4, lean: 0.12, turn: 0, head: 0.04 } },
      ...[0, 1, 2, 3].map(i => ({ t: 3.0 + i, p: { hR: { f: 25, s: i % 2 ? 4 : 13, u: i % 2 ? 1 : -2 }, ry: i % 2 ? -0.14 : 0.16, shift: i % 2 ? 1 : -1, hips: i % 2 ? 0.05 : -0.05, twist: i % 2 ? 0 : 0.2, crouch: 3.6 + (i % 2), ink: 0.5 } })),
      { t: 6.6, p: { hR: { f: 20, s: 16, u: 0 }, ry: 0.5, rp: 0.2, shift: 0, hips: 0 }, mood: 'fierce' },
      ...chBring(6.84), ...chHome2(7.28),
    ],
  },
  twice: {
    name: 'Twice Elsewhere', phase: 2, sword: 'home', blade: true, dur: 5.58 + CH_HOME, wide: true,
    ev: [...chDrawEv(0.1), ...chHomeEv(5.58)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      { t: 0.98, p: { hR: { f: 9, s: 16, u: 18 }, hL: { f: 11, s: -9, u: -6 }, ry: 0.3, rp: 1.4, twist: 0.06, crouch: 0.6, head: 0.16, turn: 0.1, shrug: 1, blade: 1, stand: [[-4, 5], [4, -5]] } },
      { t: 1.5, p: { blade: 0.02, shrug: 0.6, ink: 0.4 } },
      { t: 2.3, p: { hR: { f: -4, s: 26.5, u: 5 }, hL: { f: 16, s: -14, u: -1 }, ry: 2.2, rp: 0.2, twist: 0.7, hyaw: 0.24, crouch: 3.6, turn: -0.4, blade: 0, head: 0.06, stand: [[-9, 6], [8, -5]] } },
      { t: 3.06, p: { hR: { f: -8, s: 26.5, u: 5 }, twist: 0.9, crouch: 5.4, shrug: 1.1 }, mood: 'shout' },
      { t: 3.3, p: { hR: { f: 25, s: 6, u: -1 }, hL: { f: -8, s: -23, u: -4 }, ry: -0.4, rp: 0, twist: -0.4, crouch: 6.4, lean: 0.2, turn: 0.3, shrug: 0 }, mood: 'fierce' },
      { t: 3.5, p: { hR: { f: 12, s: -15, u: -3 }, hL: { f: -10, s: -21, u: -8 }, ry: -1.7, twist: -0.84, turn: 0.5, lean: 0.1 } },
      { t: 4.3, p: { hR: { f: 8, s: -16, u: 0 }, crouch: 5.4, twist: -0.94, shrug: 0.9 }, mood: 'shout' },
      { t: 4.6, p: { hR: { f: 24, s: 12, u: 1 }, hL: { f: 2, s: -22, u: -6 }, ry: 0.7, twist: 0.3, hyaw: 0.1, crouch: 6, lean: 0.2, turn: -0.1, shrug: 0 }, mood: 'fierce' },
      { t: 4.76, p: { hR: { f: 10, s: 27, u: 1 }, ry: 1.7, rp: 0.1, twist: 0.7, turn: -0.3, blade: 0 } },
      { t: 5.0, p: { hR: { f: 11, s: 25, u: 1.5 }, ry: 1.2, rp: 0.5, blade: 0.1, twist: 0.4, crouch: 4 } },
      { t: 5.3, p: { hR: { f: 12, s: 24, u: 3 }, hL: { f: 8, s: -18, u: -5.5 }, ry: 0.3, rp: 1.1, twist: 0.28, crouch: 2.2, lean: 0.06, turn: 0, blade: 1 } },
      ...chHome2(5.58),
    ],
  },
  ages: {
    name: 'A Thousand Ages', phase: 2, sword: 'home', blade: true, dur: 4.6 + 5.1, wide: true, planted: true,
    ev: [...chDrawEv(0.1), [4.2, T => Cam.shake(22, 0.7)], ...chSlowEv(4.6)],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      ...chDraw(0.1),
      { t: 1.0, p: { hR: { f: 8, s: 15, u: 20 }, hL: { f: 8, s: -16, u: 12 }, ry: 0.3, rp: 1.45, twist: 0, crouch: 0, lean: -0.06, head: 0.26, turn: 0.04, shrug: 1.4, blade: 1, stand: [[-2, 5.4], [2, -5.4]] }, mood: 'calm' },
      { t: 1.6, p: { blade: 0, ink: 0.8, head: 0.3 } },
      // everything follows her arm, high above
      { t: 2.6, p: { hR: { f: 2, s: 16, u: 23 }, hL: { f: 14, s: -17, u: 4 }, ry: 0.4, rp: 1.8, twist: 0.24, lean: -0.14, head: 0.22, ink: 1 } },
      { t: 3.8, p: { f: -4, hR: { f: 0, s: 16, u: 23.6 }, hL: { f: 17, s: -14, u: 0 }, twist: 0.36, lean: -0.2, crouch: 0.4, shrug: 1.8 }, mood: 'fierce' },
      { t: 4.06, p: { f: -4, shrug: 2 }, mood: 'shout' },
      { t: 4.16, p: { f: 4, hR: { f: 22, s: 14, u: 10 }, ry: 0.2, rp: 0.4, lean: 0.14, crouch: 4, shrug: 0 } },
      { t: 4.26, p: { f: 10, hR: { f: 24, s: 9, u: -12 }, hL: { f: -8, s: -21, u: -6 }, ry: 0, rp: -0.4, lean: 0.42, crouch: 10, twist: -0.24, head: 0.14, stand: [[-8, 6], [18, -5]] } },
      { t: 4.5, p: { f: 10, blade: 0.3 }, mood: 'fierce' },
      { t: 4.75, p: { f: 10, blade: 1, hR: { f: 18, s: 14, u: -6 }, ry: 0.5, rp: 0, lean: 0.2, crouch: 6, head: 0.06, twist: 0.1 } },
      ...chSlow(4.6, 10).filter(k => k.t > 4.8).map(k => ({ ...k, p: { ...k.p, f: 10 } })),
    ],
  },
  weep: {
    name: 'Weeping Branches', phase: 2, sword: 'home', dur: 2.7, wide: true,
    ev: [[1.9, T => { Cam.shake(10, 0.4); T.burst(30, 260, 120); }]],
    keys: [
      { t: 0, p: { ...CH_REST2 }, mood: 'fierce' },
      // both hands high over her head, and then pulled down
      { t: 0.55, p: { hR: { f: 5, s: 9, u: 20 }, hL: { f: 5, s: -9, u: 20 }, head: 0.2, crouch: 0.4, lean: -0.08, shrug: 1.4, twist: 0, shift: 0, hips: 0, stand: [[-1, 5], [1, -5]], ink: 0.5 }, mood: 'calm' },
      { t: 1.5, p: { hR: { f: 3, s: 5, u: 22 }, hL: { f: 3, s: -5, u: 22 }, lean: -0.14, shrug: 2, ink: 1 } },
      { t: 1.72, p: { hR: { f: 17, s: 16, u: 10 }, hL: { f: 17, s: -16, u: 10 }, lean: 0.04, shrug: 0.4 }, mood: 'shout' },
      { t: 1.9, p: { hR: { f: 10, s: 20, u: -13 }, hL: { f: 10, s: -20, u: -13 }, crouch: 8.4, lean: 0.28, head: -0.06, shrug: -0.6 }, mood: 'fierce' },
      { t: 2.3, p: { crouch: 7, ink: 0.6 } },
      { t: 2.7, p: { ...CH_REST2, ink: 0.6 } },
    ],
  },
  redrib: chRibbons(true, 2),
  // one full turn at each of five places. (t counts from when she sets off for each)
  waltz: {
    name: 'Last Dance', phase: 2, sword: 'home', dur: 2.5, stream: [0.12, 0.85], blend: 0.4,
    ev: [[0.15, T => T.burst(14, 50, 180)], [1.2, T => T.fx.whirl(100, 0.5)], [1.6, T => T.burst(12, 100, 170)]],
    keys: [
      { t: 0, p: { ...CH_REST2, hR: { f: 4, s: 24, u: -2 }, hL: { f: 2, s: -24, u: -2 }, twist: 0 }, mood: 'soft' },
      { t: 0.3, p: { crouch: 4, lean: 0.36, hR: { f: -6, s: 23, u: -6 }, hL: { f: -6, s: -23, u: -6 }, head: 0.16, part: 0.5, z: 3, blink: 1, ink: 0.5, hurry: 0.9 } },
      { t: 0.8, p: { crouch: 2, lean: 0.12, z: 1, spin: 0.1, turn: 0.4, hR: { f: 8, s: 22, u: 2 }, hL: { f: 8, s: -22, u: 2 }, blink: 1 } },
      { t: 1.1, p: { hurry: 0, z: 0, spin: 0.8, crouch: 1, twist: 0.2, hR: { f: 4, s: 26, u: 8 }, hL: { f: 4, s: -26, u: -4 }, side: 0.08, tilt: -0.1, head: 0.2, blink: 1, stand: [[-1, 3.8], [1, -3.8]], ink: 0.8 } },
      { t: 1.7, p: { spin: 4.4, side: -0.06, hR: { f: 4, s: 26, u: -3 }, hL: { f: 4, s: -26, u: 8 }, tilt: 0.1 } },
      { t: 2.3, p: { spin: TAU, side: 0, tilt: 0, crouch: 2, hR: { f: 8, s: 24, u: 0 }, hL: { f: 6, s: -24, u: 0 }, blink: 0.4, ink: 1 } },
      { t: 2.5, p: { spin: TAU, crouch: 2.4 } },
    ],
  },
  waltzEnd: {
    name: 'Last Dance, the end of it', hide: true, phase: 2, sword: 'home', dur: 3, blend: 0.2,
    ev: [[1.0, T => { Cam.shake(20, 0.8); T.burst(60, 260, 420); }]],
    keys: [
      { t: 0, p: { ...CH_REST2, hR: { f: 8, s: 24, u: 0 }, hL: { f: 6, s: -24, u: 0 }, ink: 1 }, mood: 'soft' },
      { t: 0.5, p: { hR: { f: 14, s: 4, u: -2 }, hL: { f: 14, s: -4, u: -2 }, crouch: 6, lean: 0.24, head: -0.24, blink: 1, shrug: 0.6, stand: [[-1, 5], [1, -5]], ink: 1 } },
      { t: 0.85, p: { crouch: 7, shrug: 1.2, blink: 1 } },
      { t: 1.0, p: { hR: { f: 2, s: 27, u: 12 }, hL: { f: 2, s: -27, u: 12 }, crouch: 0, lean: -0.24, head: 0.26, blink: 0, shrug: 1.6, part: 0.8 }, mood: 'shout' },
      { t: 1.9, p: { hR: { f: 4, s: 27, u: 8 }, hL: { f: 4, s: -27, u: 8 }, lean: -0.18, ink: 0.4 } },
      { t: 2.6, p: { ...CH_REST2, shrug: -0.8, ink: 0 }, mood: 'fierce' },
      { t: 3, p: { ...CH_REST2 } },
    ],
  },

  // ---- thrown back when something breaks, and knocked down. (held: how long it takes her to be down)
  jar: {
    name: 'Thrown back', hide: true, planted: true, dur: 1, blend: 0.1,
    keys: [
      { t: 0, p: { ...CH_POSE, stand: [[-12, 6], [-1, -5]], hurry: 1, crouch: 3, lean: -0.1, hR: { f: 8, s: 22, u: -2 }, hL: { f: 6, s: -22, u: -2 } }, mood: 'shout' },
      { t: 0.14, p: { f: -14, lean: -0.34, twist: -0.4, side: 0.1, head: 0.2, tilt: -0.24, turn: 0.3, crouch: 4, shrug: 1.2, hR: { f: 2, s: 26, u: 6 }, hL: { f: 2, s: -26, u: 8 }, ry: 1.2, rp: 0.5, bf: 1, part: 0.6 } },
      { t: 0.42, p: { f: -26, lean: 0.34, twist: 0.1, side: -0.04, head: -0.2, tilt: 0.14, turn: -0.1, crouch: 10, shrug: 0, hR: { f: 10, s: 19, u: -12 }, hL: { f: 13, s: -14, u: -11 }, ry: 0.8, rp: -0.4, stand: [[-32, 6], [-20, -6]] }, mood: 'fierce' },
      { t: 1, p: { f: -27, lean: 0.16, crouch: 5, head: 0, tilt: 0, turn: 0, twist: 0.1, hurry: 0 } },
    ],
  },
  down: {
    name: 'Knocked down', hide: true, planted: true, dur: 2.3, held: 0.95, blend: 0.1,
    ev: [[0.5, T => { T.burst(26, 70, 160); FX.dust(T.x, T.y, 10, 0, { color: '#6a5068' }); Cam.shake(7, 0.3); }]],
    keys: [
      { t: 0, p: { ...CH_POSE, stand: [[-10, 6], [2, -5]], hurry: 1, crouch: 4, lean: -0.1, hR: { f: 6, s: 24, u: 4 }, hL: { f: 4, s: -24, u: 4 } }, mood: 'shout' },
      { t: 0.18, p: { f: -8, lean: -0.3, crouch: 6, head: 0.24, tilt: 0.2, twist: 0.3, shrug: 1, hR: { f: 2, s: 26, u: 6 }, hL: { f: 2, s: -26, u: 6 }, ry: 1.3, rp: 0.4, bf: 1 } },
      // onto her knees, one hand on the floor
      { t: 0.5, p: { f: -10, crouch: 22, lean: 0.5, head: -0.34, tilt: -0.1, twist: -0.1, side: -0.08, shrug: -0.4, hR: { f: 14, s: 14, u: -14 }, hL: { f: 17, s: -12, u: -17 }, ry: 0.7, rp: -0.24, part: 0.5, stand: [[-17, 6], [-5, -7]] }, mood: 'soft' },
      { t: 0.95, p: { f: -10, crouch: 23, lean: 0.56, head: -0.42, shrug: -0.9, blink: 1, hurry: 0 } },
      { t: 1.5, p: { f: -10, crouch: 19, lean: 0.44, head: -0.2, shrug: 0.6, blink: 0 } },
      { t: 1.95, p: { f: -9, crouch: 7, lean: 0.2, head: 0, tilt: 0, side: 0, twist: 0.1, shrug: 0, hR: { f: 9, s: 18, u: -11 }, hL: { f: 11, s: -9, u: -10 }, stand: [[-12, 5], [-5, -5]] }, mood: 'fierce' },
      { t: 2.3, p: { f: -9, crouch: 2.4, lean: 0.08 } },
    ],
  },
  // her own feet let her down, and the sword slides out of her sleeve and away
  trip: {
    name: 'Tripped', hide: true, planted: true, phase: 2, dur: 2.9, held: 1.15, blend: 0.14, sword: 'home',
    ev: [[0.34, T => T.fx.spill()], [0.62, T => { T.burst(50, 90, 260); FX.dust(T.x, T.y, 14, 0, { color: '#6a3048' }); Cam.shake(12, 0.4); }], [2.15, T => T.fx.recall()]],
    keys: [
      { t: 0, p: { ...CH_POSE, stand: [[-6, 5], [8, -5]], hurry: 1, crouch: 2, hR: { f: 6, s: 25, u: 6 }, hL: { f: 6, s: -25, u: 2 }, ink: 1 }, mood: 'shout' },
      { t: 0.25, p: { f: 12, lean: 0.5, side: 0.2, twist: 0.5, crouch: 8, head: 0.3, tilt: -0.2, shrug: 1.2, hR: { f: 14, s: 24, u: 4 }, hL: { f: 16, s: -20, u: 4 }, ink: 0.5 } },
      { t: 0.62, p: { f: 20, crouch: 25, lean: 0.74, side: 0.08, twist: 0.1, head: -0.1, tilt: -0.1, shrug: 0.4, hR: { f: 20, s: 13, u: -13 }, hL: { f: 20, s: -12, u: -14 }, part: 0.7, ink: 0, stand: [[8, 7], [22, -8]] } },
      { t: 1.15, p: { f: 20, crouch: 25, lean: 0.8, head: -0.5, shrug: -1, side: 0, blink: 1 }, mood: 'soft' },
      { t: 1.8, p: { f: 20, crouch: 21, lean: 0.5, head: 0, shrug: 0.4, blink: 0, hurry: 0, hL: { f: 22, s: -10, u: -3 } } },
      { t: 2.2, p: { f: 20, crouch: 14, lean: 0.26, head: 0.1, hL: { f: 25, s: -8, u: 4 } }, mood: 'fierce' },
      { t: 2.9, p: { ...CH_REST2, f: 20, stand: [[17, 4], [24, -4]] } },
    ],
  },
});
