'use strict';
// How Chiyo moves, apart from her attacks (chiyo-moves.js) and her scenes (chiyo-staged.js).
//
// Rule for all of it: she's a person, not a doll. Her eyes and head go first and her body follows. Her hips
// and shoulders turn against each other, she breathes, and her face shows how she feels. Her feet take small
// steps that her hem hides, and her sleeves, sash and hair finish each movement after she has stopped.
// Nothing about her is slow when she strikes, and her sword arm is stretched out when she cuts.
//
// Each animation is a list of poses (keys). One smooth curve runs through them, so her body never stops
// at each pose on the way. Besides the channels of a pose, keys can set:
//   f, s     how far she has gone, forward and to her right of where she began (art pixels)
//   spin     how far she has turned        z      height off the floor
//   stand    where her feet go (they step there by themselves)
//   gnd      her feet held at set places under her instead (off: back to stepping)
//   sword    'home', 'pull' or 'hand'      blink  0 to 1
//   mood     her expression (see chMood). It's set beside p, and stays until a later key changes it

// at rest: her weight on one leg, one hand at her sash, and the other held a little out
const CH_REST = { stand: [[-1.5, 3.8], [2.8, -3]], shift: 1.2, hips: 0.08, side: -0.07, twist: 0.06, hyaw: 0.04, tilt: 0.06, lean: 0.03, crouch: 0.3, hR: { f: 8, s: 18.5, u: -11.5 }, hL: { f: 10, s: -3.5, u: -12.5 }, part: 0.12 };
// sword drawn: side on, blade low and ahead of her, her other sleeve hanging open behind it
const CH_GUARD = { stand: [[-9, 6], [9, -5]], shift: -0.6, hips: -0.04, side: 0.05, twist: 0.4, hyaw: 0.16, tilt: -0.05, lean: 0.07, crouch: 3.4, turn: -0.12, hR: { f: 9, s: 14, u: -9 }, hL: { f: 5, s: -17, u: -7 }, bf: 1, ry: 0.72, rp: -0.27, part: 0.5 };
const CH_PINK = ['#3c0f2e', '#d2527f', '#ffb3c8', '#fff6f4'];

// two slow, uneven waves, so that she's never quite still: her weight drifts from foot to foot, her hips go
// one way and her ribs the other, and her shoulders rise with each breath
const chSway = t => [Math.sin(t * 0.83) * 0.65 + Math.sin(t * 1.37 + 1) * 0.35, Math.sin(t * 1.62 + 0.5)];
function chBreathe(P, t, k = 1) {
  const [a, b] = chSway(t), [late] = chSway(t - 0.35);
  P.shrug = (P.shrug || 0) + b * 0.42 * k; P.lean -= b * 0.008 * k; P.crouch -= b * 0.12 * k;
  P.shift += a * 0.8 * k; P.hips = (P.hips || 0) + a * 0.03 * k; P.side -= a * 0.026 * k; P.twist += a * 0.034 * k;
  // her head follows a little after
  P.tilt = (P.tilt || 0) + late * 0.042 * k; P.head += chSway(t - 0.3)[1] * 0.018 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.5 * k, s: P.hR.s + a * 0.6 * k }; P.hL = { ...P.hL, u: P.hL.u + b * 0.4 * k };
  return P;
}
// 0, up to 1 and back to 0 again, between the times a and b
const chBump = (t, a, b, e = 0.5) => smooth(clamp((t - a) / e, 0, 1)) * smooth(clamp((b - t) / e, 0, 1));

// One plain cut, from the windup to the end of its follow-through. Her hips lead, then her shoulders, her arm
// and the blade. Her arm is nearly straight from the windup to the end, so the cut is as wide as she can reach.
const CH_CUT = [
  { t: 0, p: { ...CH_GUARD, shrug: 0, head: 0.06 }, mood: 'fierce' },
  { t: 0.6, p: { f: -5, twist: 0.82, hyaw: 0.3, crouch: 6.2, lean: 0.02, side: 0.06, shift: -1.4, turn: -0.5, head: 0.02, tilt: -0.1, shrug: 0.5, hR: { f: -8, s: 26, u: 3 }, hL: { f: 16, s: -14, u: -1 }, ry: 2.42, rp: 0.26, stand: [[-11, 6], [8, -5]] } },
  { t: 1.06, p: { f: -7, twist: 0.92, crouch: 7.4, shift: -1.8, shrug: 1.3, ry: 2.5, rp: 0.3, hR: { f: -9, s: 26.5, u: 3.5 }, hL: { f: 17, s: -13, u: -0.5 } }, mood: 'shout' },
  { t: 1.17, p: { f: 8, twist: 0.5, hyaw: -0.1, crouch: 6.4, lean: 0.14, shift: 0, shrug: 0, hR: { f: 13, s: 28, u: 0 }, hL: { f: 8, s: -20, u: -2 }, ry: 1.62, rp: 0.08, hurry: 1, stand: [[-11, 6], [41, -4]] } },
  { t: 1.25, p: { f: 24, twist: -0.36, hyaw: -0.22, crouch: 7.8, lean: 0.24, turn: 0.2, tilt: 0.04, hR: { f: 25.5, s: 9, u: -3 }, hL: { f: -8, s: -24, u: -2 }, ry: -0.22, rp: -0.06, part: 0.8, stand: [[13, 6], [41, -4]] } },
  { t: 1.34, p: { f: 30, twist: -0.76, hyaw: -0.28, crouch: 8.4, lean: 0.27, side: -0.06, turn: 0.42, hR: { f: 20, s: -10, u: -7 }, hL: { f: -12, s: -21, u: -7 }, ry: -1.45, rp: -0.14 } },
  { t: 1.44, p: { f: 31.5, twist: -0.88, crouch: 8.8, lean: 0.27, hR: { f: 11, s: -16, u: -9 }, hL: { f: -12, s: -19, u: -10 }, ry: -2, rp: -0.14, turn: 0.52 } },
];

// The quick sheathe that ends most of her moves. Any move can finish with it: its own keys bring the sword back
// across her body, and these take over at t, with the point at her left cuff. It's home CH_CLICK seconds later.
// She watches the blade go in, shuts her eyes as it goes home, and lets out her breath.
// f: how far forward she is by then, for moves where her feet are planted
const CH_CLICK = 0.72, CH_HOME = 3.1;
function chHome(t, f = 0) {
  const on = L => L.map(q => [q[0] + f, q[1]]), rest = { ...CH_REST, head: 0.06, bf: 0, pull: 0, turn: 0, shrug: 0, stand: on(CH_REST.stand) };
  return [
    { t, p: { hR: { f: 8, s: 25.8, u: 0 }, hL: { f: 8, s: -21.5, u: -4.5 }, ry: -1.5, rp: 0.06, pull: 1, past: 12.5, twist: 0.2, hyaw: 0.06, lean: 0.03, side: 0, shift: 0, hips: 0, tilt: -0.04, crouch: 2.6, turn: -0.42, head: -0.06, shrug: 0.3, hurry: 0, part: 0.3, stand: on([[-3, 5], [4, -4.6]]) }, mood: 'calm' },
    { t: t + 0.1, p: { hR: { f: 8.4, s: 25, u: -0.4 }, hL: { f: 8.4, s: -20.5, u: -4.5 } }, sword: 'pull' },
    { t: t + 0.24, p: { hR: { f: 10, s: 20.5, u: -1.4 }, hL: { f: 9.8, s: -16.6, u: -4.5 }, past: 0, turn: -0.4, shrug: 0.7 }, mood: 'soft' },
    { t: t + 0.46, p: { hR: { f: 12, s: 11, u: -3.2 }, hL: { f: 12, s: -10.6, u: -4.6 }, twist: 0.04, head: -0.12, crouch: 1.8, turn: -0.28, tilt: 0.06 } },
    { t: t + 0.62, p: { hR: { f: 14, s: 1, u: -5.2 }, hL: { f: 13.5, s: -4, u: -5 }, twist: -0.06, head: -0.16, blink: 1, hilt: 0.85, crouch: 1.2, shrug: 1.1, turn: -0.12 } },
    { t: t + CH_CLICK, p: { hR: { f: 14, s: 0.4, u: -5.8 }, hL: { f: 13, s: -3.4, u: -6 }, hilt: 0, crouch: 2.4 }, sword: 'home' },
    { t: t + 1.15, p: { hR: { f: 14, s: 0.6, u: -5.6 }, crouch: 1.6, shrug: -0.7, head: -0.14, tilt: 0.1, turn: -0.04, side: 0.03, shift: 0.8 } },
    { t: t + 1.5, p: { hR: { f: 12.5, s: 8, u: -7 }, blink: 0, head: 0, pull: 0, bf: 0, turn: 0.06, tilt: 0.14, shrug: -0.4 }, mood: 'smile' },
    { t: t + 2.3, p: { ...rest, tilt: 0.1 } },
    { t: t + CH_HOME, p: rest, mood: 'calm' },
  ];
}
const chHomeEv = t => [[t + 0.14, T => T.puff(6)], [t + 0.36, T => T.puff(6)], [t + CH_CLICK, T => { Sfx.play('chClick'); T.puff(22, 130); T.burst(12, 46, 130); }]];

const CH_ACTS = {
  rest: {
    name: 'At rest', line: 'She sees a petal, reaches for it, and is sorry when it slips away.', sword: 'home', loop: 9.2, breathe: 1, petal: [2.9, 4.5, 6.35],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      // her weight goes over to her other foot, and she looks away
      { t: 1.35, p: { shift: -0.9, hips: -0.05, side: 0.05, turn: -0.34, tilt: -0.06, head: 0.04 } },
      { t: 2.2, p: { turn: -0.3, tilt: -0.04, shrug: 0.1 } },
      // she sees it: her head comes round first, and her hand follows
      { t: 2.75, p: { turn: 0.34, head: 0.2, tilt: -0.02, shrug: 0.8, shift: 0, hips: 0.02, side: 0, crouch: 0, twist: 0.04 } },
      { t: 3.0, p: { turn: 0.42, head: 0.2 }, mood: 'smile' },
      { t: 3.75, p: { hR: { f: 10, s: 27.5, u: 2.5 }, hL: { f: 11.5, s: -2, u: -7 }, turn: 0.46, head: 0.1, twist: 0.12, shift: 2, hips: 0.08, side: 0.05, tilt: 0.02, shrug: 0.5, open: 1 } },
      { t: 4.6, p: { hR: { f: 10, s: 28, u: 0.4 }, turn: 0.56, head: -0.04, tilt: 0.14, shrug: 1.2, open: 1 }, mood: 'joy' },
      { t: 5.1, p: { tilt: 0.2, shrug: 0.9, side: 0.07 } },
      { t: 5.7, p: { hR: { f: 10, s: 27.5, u: 1.4 }, turn: 0.52, head: -0.06, tilt: 0.16, shrug: 0.4, open: 1 }, mood: 'soft' },
      // it slips off. She watches it go, and sighs
      { t: 6.35, p: { hR: { f: 11, s: 27.5, u: -0.6 }, turn: 0.6, head: -0.02, tilt: 0.06, shrug: 0.9, open: 0.6 } },
      { t: 7.0, p: { hR: { f: 10, s: 23, u: -6 }, hL: { f: 11, s: -3, u: -10 }, turn: 0.4, head: -0.12, tilt: 0.08, shrug: -0.9, shift: 1.4, side: -0.02, crouch: 1, open: 0.2 } },
      { t: 7.7, p: { turn: 0.16, head: -0.1, shrug: -0.7, blink: 1 } },
      { t: 8.1, p: { ...CH_REST, turn: 0.04, head: 0, shrug: -0.2, open: 0, blink: 0 }, mood: 'calm' },
      { t: 9.2, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0, open: 0 } },
    ],
  },
  walk: {
    name: 'Walk', line: 'Her hips sway, her shoulders answer, and something off to one side makes her smile.', sword: 'home', loop: 6, go: 74,
    face: t => (t % 6 > 2.1 && t % 6 < 4.3 ? 'smile' : 'calm'),
    pose: T => {
      const b = T.rig.feet.beat(0.09), late = T.rig.feet.beat(-0.02), look = chBump(T.clock % 6, 1.8, 4.4, 0.7);
      return chBreathe({ ...CH_REST, shift: b.over * 1.5, hips: b.over * 0.085, side: -b.over * 0.06, twist: 0.02 - b.leg * 0.12 + look * 0.08, hyaw: b.leg * 0.13, turn: b.leg * 0.05 + look * 0.42, tilt: 0.02 + late.over * 0.05 + look * 0.1, head: 0.06 + Math.abs(late.leg) * 0.03, lean: 0.05, crouch: 0.5, part: 0.22, shrug: look * 0.3, hR: { f: 5 - b.leg * 5.5, s: 16.5, u: -13.5 + Math.abs(b.leg) * 0.8 }, hL: { f: 10 + b.leg * 1.6, s: -4, u: -11.5 + look * 2.5 } }, T.clock, 0.6);
    },
  },
  turn: {
    name: 'Turn', line: 'A dancer\'s turn, for the joy of it. She laughs behind her sleeve as her hem settles.', sword: 'home', dur: 5.2, breathe: 0.6,
    ev: [[1.0, T => T.burst(12, 60, 150)], [1.5, T => T.burst(16, 110, 190)], [2.0, T => T.burst(10, 120, 150)]],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      { t: 0.35, p: { blink: 1 }, mood: 'smile' },
      // she winds up away from the turn, and her head goes first
      { t: 0.75, p: { spin: -0.46, crouch: 3.4, twist: -0.32, hyaw: 0, shift: 0.6, side: -0.04, hR: { f: 14, s: 4, u: -8 }, hL: { f: 12, s: -10, u: -9 }, head: -0.04, turn: 0.1, tilt: 0.06, shrug: -0.4, blink: 1, stand: [[-1, 3.6], [1, -3.6]] } },
      { t: 1.05, p: { spin: 0.5, turn: 0.5, head: 0.04, blink: 0 }, mood: 'joy' },
      { t: 1.4, p: { spin: 2.4, crouch: 0.2, twist: 0.24, hR: { f: 4, s: 25, u: 1 }, hL: { f: 2, s: -25, u: -1 }, turn: 0.4, head: 0.16, tilt: -0.08, side: 0.05, shrug: 0.5, part: 0.3 } },
      { t: 1.95, p: { spin: 5.2, crouch: 0, twist: 0.2, hR: { f: 4, s: 24.5, u: 7 }, hL: { f: 2, s: -25, u: -5 }, side: 0.09, turn: 0.36, head: 0.14, tilt: -0.1 } },
      { t: 2.5, p: { spin: TAU + 0.14, crouch: 2.2, twist: -0.2, hyaw: 0.06, hR: { f: 12, s: 17, u: -2 }, hL: { f: 6, s: -20, u: -8 }, turn: -0.06, head: 0, side: -0.02, tilt: 0.04, shift: 1.4, shrug: 0 }, mood: 'smile' },
      // and laughs, her sleeve up in front of her
      { t: 3.1, p: { ...CH_REST, spin: TAU, shift: 1.8, hips: 0.1, side: -0.08, twist: -0.1, hR: { f: 12, s: 2.5, u: 9 }, hL: { f: 11, s: -2, u: -9 }, turn: 0.22, head: -0.02, tilt: 0.16, shrug: 1.3, crouch: 0.4 }, mood: 'joy' },
      { t: 3.35, p: { shrug: 0.5, head: -0.06 } },
      { t: 3.6, p: { shrug: 1.2, head: -0.02, tilt: 0.18 } },
      { t: 4.0, p: { hR: { f: 12.5, s: 5, u: 1 }, shrug: 0.2, tilt: 0.12, turn: 0.12 }, mood: 'smile' },
      { t: 4.7, p: { ...CH_REST, spin: TAU, turn: 0, head: 0.06, shrug: 0 } },
      { t: 5.2, p: { ...CH_REST, spin: TAU } },
    ],
  },
  glide: {
    name: 'Petal step', line: 'She leans, and she\'s already past you. Then she looks back to see your face.', sword: 'home', dur: 3.9, back: 62, wide: true,
    ev: [[0.5, T => T.burst(22, 40, 230)], [1.14, T => T.burst(14, 90, 170)]], stream: [0.5, 0.98],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      { t: 0.2, p: { turn: -0.1, head: -0.02, shrug: 0.5, crouch: 1.6 }, mood: 'fierce' },
      { t: 0.44, p: { f: -5, crouch: 5.6, lean: 0.3, twist: 0.4, side: 0.05, hyaw: 0.14, hR: { f: 6, s: 15, u: -12 }, hL: { f: 14, s: 0, u: -8 }, head: 0.1, turn: -0.28, shrug: 0.2, stand: [[-6, 4], [4, -3.4]] } },
      { t: 0.54, p: { f: 2, crouch: 5, lean: 0.38 }, gnd: [[-9, 3.4, 1], [4, -3, 0.6]] },
      { t: 0.8, p: { f: 88, z: 5, crouch: 3, lean: 0.48, twist: -0.16, hR: { f: -8, s: 22, u: -9 }, hL: { f: -8, s: -21, u: -8 }, head: 0.08, turn: 0.1, part: 0.5 } },
      { t: 1.02, p: { f: 121, z: 1, crouch: 5, lean: 0.2, spin: 0.25, turn: 0.4 }, off: true },
      // her head is round before her body is
      { t: 1.4, p: { f: 128, z: 0, spin: 2.2, crouch: 5.4, lean: 0.06, twist: 0.3, hR: { f: 4, s: 24, u: -2 }, hL: { f: 4, s: -23, u: -7 }, turn: 0.6, part: 0.35, stand: [[-5, 5], [4, -5]] }, mood: 'smile' },
      { t: 1.9, p: { f: 129, spin: Math.PI + 0.12, crouch: 2.2, lean: 0.02, twist: 0.02, shift: 1.8, hips: 0.1, side: -0.09, hR: { f: 9, s: 20, u: -4 }, hL: { f: 8, s: -13, u: -11 }, turn: 0.1, tilt: 0.16, head: 0 } },
      { t: 2.4, p: { ...CH_REST, f: 129, spin: Math.PI, tilt: 0.2, turn: 0.14, head: -0.02, shift: 1.9, hips: 0.1, side: -0.09, shrug: 0.7, hR: { f: 12, s: 11, u: -4 } } },
      { t: 3.2, p: { ...CH_REST, f: 129, spin: Math.PI, turn: 0, head: 0.06, shrug: 0 } },
      { t: 3.9, p: { ...CH_REST, f: 129, spin: Math.PI } },
    ],
  },
  draw: {
    name: 'Draw', line: 'She shuts her eyes and breathes in. When she opens them, she\'s someone else.', sword: 'home', dur: 4.6, breathe: 0.5,
    ev: [[1.02, T => T.puff(5)], [1.35, T => T.puff(5)], [1.7, T => T.puff(7)], [2.02, T => T.puff(26, 190)], [2.28, T => T.burst(10, 70, 150)]], gleam: [1.15, 2.1],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0, head: 0.06, shrug: 0 }, mood: 'calm' },
      { t: 0.25, p: { head: -0.06, turn: -0.12 }, mood: 'soft' },
      { t: 0.6, p: { hL: { f: 13.5, s: -3, u: -5 }, hR: { f: 14, s: 4, u: -5 }, hilt: 0, shift: 0.3, hips: 0.02, side: 0, twist: -0.08, hyaw: 0, head: -0.14, tilt: 0.06, turn: -0.16, shrug: 0.4, stand: [[-2, 4.4], [2.4, -4]] } },
      { t: 0.95, p: { hL: { f: 13.5, s: -3.6, u: -5 }, hR: { f: 14, s: 0.4, u: -5.2 }, head: -0.1, shrug: 1.2, pull: 1, ry: -1.55, rp: 0.05, bf: 1, blink: 1, crouch: 0.6 }, sword: 'pull' },
      { t: 1.12, p: { hL: { f: 13.5, s: -4.4, u: -5 }, hR: { f: 14, s: 2, u: -5 }, pull: 1, blink: 1, hilt: 0.45, head: -0.04 } },
      { t: 1.32, p: { hL: { f: 13.1, s: -6.2, u: -4.8 }, hR: { f: 13.7, s: 6, u: -4.4 }, hilt: 1, blink: 1 } },
      { t: 1.5, p: { hL: { f: 12.4, s: -8.9, u: -4.4 }, hR: { f: 13, s: 11, u: -3.4 }, blink: 0, tilt: 0, head: 0.02, shrug: 0.9 }, mood: 'fierce' },
      { t: 1.75, p: { hL: { f: 11.5, s: -12, u: -4 }, hR: { f: 12, s: 17, u: -2.4 }, twist: 0.12, head: 0.04, turn: -0.02, blink: 0, pull: 1, crouch: 1.6 } },
      { t: 2.0, p: { hL: { f: 8, s: -21, u: -4.5 }, hR: { f: 8, s: 25.5, u: 0 }, twist: 0.2, head: 0.06, pull: 1, lean: 0.02, past: 0, shrug: 0.4, stand: [[-6, 7], [5, -6]] } },
      { t: 2.14, p: { hL: { f: 5, s: -23, u: -5 }, hR: { f: 7, s: 26, u: 2 }, twist: 0.36, pull: 0.8, past: 8.5, ry: -1.35, rp: 0.3 }, sword: 'hand' },
      { t: 2.36, p: { hR: { f: 14, s: 24, u: 7 }, hL: { f: 2, s: -24, u: -5 }, twist: 0.2, pull: 0, ry: -0.1, rp: 0.95, crouch: 2 } },
      { t: 2.66, p: { hR: { f: 12, s: 26, u: -1 }, hL: { f: 3, s: -22, u: -6 }, ry: 1.05, rp: 0.14, twist: 0.5, crouch: 4.2, shrug: 0 } },
      { t: 3.1, p: { ...CH_GUARD, rp: -0.36, head: 0.06, pull: 0, shrug: -0.5 } },
      { t: 3.7, p: { ...CH_GUARD, shrug: 0 } },
      { t: 4.6, p: { ...CH_GUARD } },
    ],
  },
  guard: {
    name: 'Sword drawn', line: 'She takes your measure. Something she sees amuses her.', sword: 'hand', loop: 7.57, breathe: 1.25,
    keys: [
      { t: 0, p: { ...CH_GUARD, shrug: 0, head: 0.06 }, mood: 'fierce' },
      { t: 1.6, p: { shift: 0.6, hips: 0.03, side: 0, crouch: 4.2, lean: 0.11, head: 0.02, shrug: -0.3 } },
      { t: 3.1, p: { shift: 0.4, crouch: 4, tilt: -0.04, turn: -0.1 } },
      { t: 4.2, p: { shift: -1.4, hips: -0.07, side: 0.07, crouch: 3, lean: 0.04, tilt: 0.12, turn: -0.2, head: 0.08, shrug: 0.4, ry: 0.8, rp: -0.22 }, mood: 'smile' },
      { t: 5.7, p: { tilt: 0.13, turn: -0.2, shrug: 0.1 } },
      { t: 6.3, p: { blink: 1, tilt: 0.04 } },
      { t: 6.55, p: { blink: 0, tilt: -0.04, head: 0.04 }, mood: 'fierce' },
      { t: 7.57, p: { ...CH_GUARD, shrug: 0, head: 0.06 } },
    ],
  },
  stalk: {
    name: 'Walk, sword drawn', line: 'Her hips roll and her shoulders stay low. Her eyes never leave you.', sword: 'hand', loop: 6, go: 62, mood: 'fierce',
    pose: T => {
      const b = T.rig.feet.beat(0.09), late = T.rig.feet.beat(-0.02);
      return chBreathe({ ...CH_GUARD, stand: [[-3, 4], [4, -4]], shift: b.over * 1.5, hips: b.over * 0.085, side: 0.03 - b.over * 0.055, hyaw: 0.1 + b.leg * 0.12, twist: 0.36 - b.leg * 0.09, turn: -0.12 + b.leg * 0.05, tilt: -0.04 + late.over * 0.035, head: 0.02, crouch: 2.4 + Math.abs(b.leg) * 0.5, lean: 0.12, shrug: -0.2, part: 0.35, hR: { f: 7 + b.leg * 1.4, s: 17, u: -11.5 }, hL: { f: 3 - b.leg * 4.5, s: -17, u: -8 }, ry: 0.6 + b.leg * 0.03, rp: -0.22 }, T.clock, 0.6);
    },
  },
  cut: {
    name: 'One plain cut', line: 'A held breath, a shout, and one long step. It only shows how she swings.', sword: 'hand', dur: 3.8, back: 24, wide: true, planted: true,
    ev: [[1.2, T => T.slash()], [1.22, T => T.burst(18, 120, 210, 34)]], gleam: [0.62, 1.06],
    keys: [
      ...CH_CUT,
      { t: 1.9, p: { f: 31, twist: -0.86, crouch: 8, ry: -2.02, rp: -0.2, lean: 0.22, hL: { f: -11, s: -19, u: -11 } }, mood: 'fierce' },
      // she straightens, and lets out her breath
      { t: 2.5, p: { f: 31, twist: -0.1, hyaw: 0, crouch: 4.2, turn: 0.1, side: 0, tilt: 0.02, head: 0.1, shrug: 0.9, hR: { f: 17, s: 6, u: -6 }, hL: { f: 2, s: -19, u: -8 }, ry: -0.5, rp: 0.02, hurry: 0, stand: [[22, 6], [40, -5]], part: 0.5 } },
      { t: 2.85, p: { hR: { f: 13, s: 11, u: -8 }, hL: { f: 4, s: -18, u: -7.5 }, ry: 0.2, rp: -0.16, twist: 0.2, blink: 1, shrug: -0.2, head: 0 }, mood: 'calm' },
      { t: 3.25, p: { ...CH_GUARD, f: 31, head: 0.06, shrug: -0.4, blink: 0, stand: [[22, 6], [40, -5]] }, mood: 'fierce' },
      { t: 3.8, p: { ...CH_GUARD, f: 31, shrug: 0, stand: [[22, 6], [40, -5]] } },
    ],
  },
  sheathe: {
    name: 'Put it away', line: 'She\'s almost sorry to. She watches it go, and shuts her eyes as it goes home.', sword: 'hand', dur: 5.1, breathe: 0.5,
    ev: [[1.6, T => T.puff(6)], [2.1, T => T.puff(5)], [2.62, T => T.puff(16, 90)]], gleam: [0.5, 1.3],
    keys: [
      { t: 0, p: { ...CH_GUARD, shrug: 0, head: 0.06 }, mood: 'fierce' },
      // she looks up along the blade
      { t: 0.3, p: { hR: { f: 9, s: 24, u: -1 }, ry: 1.4, rp: 0.5 } },
      { t: 0.65, p: { hR: { f: 10, s: 26, u: 5 }, hL: { f: 8, s: -17, u: -6 }, ry: 1.35, rp: 1.2, twist: 0.3, crouch: 2.2, turn: 0.4, head: 0.16, shrug: 0.6, tilt: 0.04, stand: [[-4, 5.6], [4, -5]] }, mood: 'calm' },
      { t: 0.98, p: { hR: { f: 13, s: 26, u: 1 }, ry: 0.35, rp: 0.5, turn: 0.15 } },
      { t: 1.2, p: { hR: { f: 10, s: 26, u: 0.5 }, hL: { f: 8, s: -20, u: -4.5 }, ry: -0.95, rp: 0.2, twist: 0.24, hyaw: 0.06, crouch: 1.4, head: 0, turn: -0.1, shrug: 0.2, pull: 0.2 } },
      { t: 1.45, p: { hR: { f: 8, s: 25.8, u: 0 }, hL: { f: 8, s: -21.5, u: -4.5 }, ry: -1.5, rp: 0.06, twist: 0.2, pull: 1, turn: -0.46, head: -0.06, tilt: -0.02 }, mood: 'soft' },
      { t: 1.6, p: { hR: { f: 8.4, s: 25, u: -0.4 }, hL: { f: 8.4, s: -20.5, u: -4.5 }, pull: 1, past: 12.5 }, sword: 'pull' },
      { t: 1.84, p: { hR: { f: 10, s: 20.5, u: -1.4 }, hL: { f: 9.8, s: -16.6, u: -4.5 }, past: 0, turn: -0.4 } },
      { t: 2.1, p: { hL: { f: 11.5, s: -12, u: -4.4 }, hR: { f: 12, s: 14, u: -3 }, twist: 0.06, head: -0.12, turn: -0.3, tilt: 0.06, shrug: 0.6, pull: 1, blink: 0, hilt: 1 } },
      { t: 2.6, p: { hL: { f: 13.5, s: -4, u: -5 }, hR: { f: 14, s: 1, u: -5.2 }, twist: -0.06, head: -0.18, turn: -0.12, tilt: 0.1, shrug: 1.1, pull: 1, blink: 1, hilt: 0.85, crouch: 0.8, shift: 0.2, side: 0 } },
      { t: 2.95, p: { hL: { f: 13, s: -3.4, u: -6 }, hR: { f: 14, s: 0.4, u: -5.6 }, pull: 1, hilt: 0, blink: 1, crouch: 1.6 }, sword: 'home' },
      { t: 3.35, p: { hR: { f: 13.5, s: 2, u: -5.8 }, shrug: -0.8, head: -0.14, tilt: 0.12, shift: 1, blink: 1 } },
      { t: 3.7, p: { hR: { f: 12.5, s: 8, u: -7 }, blink: 0, head: 0.02, pull: 0, bf: 0, turn: 0.04, shrug: -0.4 }, mood: 'smile' },
      { t: 4.5, p: { ...CH_REST, head: 0.06, bf: 0, pull: 0, turn: 0, shrug: 0 } },
      { t: 5.1, p: { ...CH_REST, bf: 0, pull: 0 }, mood: 'calm' },
    ],
  },
  quick: {
    name: 'Quick sheathe', line: 'The one that ends most of her moves. Petals burst from her sleeve as it goes home.', sword: 'hand', dur: 0.74 + CH_HOME, breathe: 0.4,
    ev: chHomeEv(0.74),
    keys: [
      { t: 0, p: { ...CH_GUARD, shrug: 0, head: 0.06 }, mood: 'fierce' },
      // out to her side on the way up, so that the blade never points straight ahead
      { t: 0.2, p: { hR: { f: 10, s: 23, u: 1 }, ry: 1.35, rp: 0.5 } },
      { t: 0.4, p: { hR: { f: 12, s: 24, u: 3 }, hL: { f: 8, s: -18, u: -5.5 }, ry: 0.3, rp: 1.1, twist: 0.28, hyaw: 0.08, crouch: 1.8, turn: 0, shrug: 0.4, stand: [[-3, 5], [4, -4.6]] } },
      ...chHome(0.74),
    ],
  },
  cutHome: {
    name: 'Cut, then sheathe', line: 'How a move ends: the same cut, straight into the quick sheathe.', sword: 'hand', dur: 2.1 + CH_HOME, back: 24, wide: true, planted: true,
    ev: [[1.2, T => T.slash()], [1.22, T => T.burst(18, 120, 210, 34)], ...chHomeEv(2.1)], gleam: [0.62, 1.06],
    keys: [
      ...CH_CUT,
      { t: 1.62, p: { f: 31, twist: -0.84, crouch: 8, ry: -2, rp: -0.18, lean: 0.22 }, mood: 'fierce' },
      ...chHome(2.1, 31),
    ],
  },
};
