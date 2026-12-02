'use strict';
// Chiyo's scenes, and the last act's own moves. (hide keeps them out of the viewer's list)

// Every key of a movement, changed: f(key, its time)
const chEach = (keys, f) => keys.map(k => ({ ...k, ...f(k) }));

Object.assign(CH_ACTS, {
  // ---- how she meets you: her back to you, a petal in her hand
  arrive: {
    name: 'x', hide: true, sword: 'home', dur: 7.6, breathe: 0.6,
    ev: [[0.3, T => { T.one = { x: T.hand.x, y: T.hand.y, z: T.hand.u + 8, t: 0 }; T.oneKept = true; }], [2.3, T => { T.one = null; T.oneKept = false; const h = T.hand; for (let i = 0; i < 5; i++) T.petal(h.x, h.y, h.u + 6, rand(20, 90), rand(-20, 30), rand(10, 60)); }], [3.2, T => T.burst(16, 70, 150)], [6.5, T => T.burst(12, 90, 120)]],
    keys: [
      { t: 0, p: { ...CH_REST, head: 0.12, turn: 0.2, hR: { f: 12, s: 25, u: 2 }, hL: { f: 11, s: -3, u: -8 }, open: 1, twist: 0.1, tilt: 0.12, shrug: 0.3 }, mood: 'soft' },
      { t: 1.4, p: { head: 0.04, tilt: 0.16, shrug: 0.8, hR: { f: 12, s: 25.4, u: 1 } }, mood: 'smile' },
      // she hears you. Her head comes round first
      { t: 2.0, p: { turn: 0.5, head: 0.02, tilt: 0.06, shrug: 0.3 }, mood: 'calm' },
      { t: 2.4, p: { turn: 0.8, hR: { f: 10, s: 23, u: -3 }, open: 0.3 } },
      { t: 3.3, p: { spin: 1.9, turn: 0.5, hR: { f: 8, s: 20, u: -9 }, hL: { f: 10, s: -8, u: -11 }, open: 0, side: 0.04, crouch: 0.6, part: 0.3, stand: [[-1, 3.8], [1, -3.6]] } },
      { t: 4.1, p: { spin: Math.PI, turn: 0.04, tilt: 0.1, head: 0.04, shift: 1.6, hips: 0.1, side: -0.08, shrug: 0.2 }, mood: 'smile' },
      // a bow, not a deep one
      { t: 4.9, p: { spin: Math.PI, lean: 0.34, crouch: 2.6, head: -0.2, tilt: 0, hR: { f: 15, s: 3, u: -13 }, hL: { f: 15, s: -3, u: -13 }, shift: 0, hips: 0, side: 0, blink: 1, stand: [[0, 3.4], [0, -3.4]] }, mood: 'calm' },
      { t: 5.5, p: { lean: 0.36, blink: 1 } },
      { t: 6.3, p: { spin: Math.PI, lean: 0.02, crouch: 0.2, head: 0.06, blink: 0, hR: { f: 12, s: 2.5, u: 8.6 }, hL: { f: 11, s: -3, u: -9 }, tilt: 0.16, shift: 1.6, hips: 0.1, side: -0.08, shrug: 1.1 }, mood: 'joy' },
      { t: 6.9, p: { shrug: 0.3, hR: { f: 12, s: 5, u: 1 }, tilt: 0.1 }, mood: 'smile' },
      { t: 7.6, p: { ...CH_REST, spin: Math.PI, shrug: 0 } },
    ],
  },
  arrive2: {
    name: 'x', hide: true, sword: 'home', dur: 2.4, breathe: 0.5,
    ev: [[0.5, T => T.burst(14, 70, 150)]],
    keys: [
      { t: 0, p: { ...CH_REST, turn: 0.6, head: 0.04, hR: { f: 10, s: 22, u: -4 } }, mood: 'calm' },
      { t: 0.8, p: { spin: 2.2, turn: 0.4, crouch: 0.6, part: 0.3, hR: { f: 8, s: 20, u: -9 }, stand: [[-1, 3.8], [1, -3.6]] }, mood: 'smile' },
      { t: 1.3, p: { spin: Math.PI, turn: 0, tilt: 0.1 } },
      { t: 1.7, p: { lean: 0.2, head: -0.1, blink: 1, hR: { f: 14, s: 5, u: -12 }, hL: { f: 14, s: -4, u: -12 } } },
      { t: 2.4, p: { ...CH_REST, spin: Math.PI, blink: 0, head: 0.06 } },
    ],
  },

  // ---- the change
  change: {
    name: 'x', hide: true, planted: true, phase: 1, look: { bare: 0, tied: false, loose: false }, sword: 'home', dur: 16.4, blend: 0.14, gleam: [10.3, 10.9],
    ev: [
      [0.1, T => T.burst(26, 60, 260)],
      // everything in the air stops where it is
      [2.2, T => { T.hushTo = 1; }],
      [4.5, T => { T.one = { x: T.hand.x, y: T.hand.y, z: T.hand.u + 8, t: 0, red: false }; T.oneKept = true; }],
      [5.5, T => { if (T.one) T.one.red = true; T.crimR = 0; T.crimGo = 260; FX.ring(T.x, T.y, 8, 260, '#ff4c68', 0.9, 5); }],
      [6.5, T => { T.one = null; T.oneKept = false; }],
      [7.35, T => { T.fling(20); }],
      [9.95, T => { T.crimTo = 1; T.crimGo = 900; T.hushTo = 0; T.burst(60, 120, 520); T.gale = 1; Cam.shake(9, 0.6); FX.ring(T.x, T.y, 30, 520, '#ff4c68', 0.8, 10); }],
      ...chDrawEv(10.5),
      [12.02, T => { T.fx.fall(120); T.fx.scratch(); Cam.shake(16, 0.5); FX.ring(T.x, T.y, 20, 640, '#8c1030', 0.9, 8); T.rim && T.rim(); }],
      ...chHomeEv(13.2),
    ],
    keys: [
      // the last hit sends her back further than she has been all fight
      { t: 0, p: { ...CH_POSE, stand: [[-10, 6], [0, -5]], hurry: 1, crouch: 3, hR: { f: 6, s: 22, u: -2 }, hL: { f: 6, s: -22, u: -2 } }, mood: 'shout' },
      { t: 0.2, p: { f: -18, lean: -0.36, twist: 0.4, side: -0.1, head: 0.22, tilt: 0.2, turn: 0.3, crouch: 5, shrug: 1.2, hR: { f: 2, s: 26, u: 4 }, hL: { f: 2, s: -26, u: 6 }, bf: 0, pull: 0, part: 0.6 } },
      { t: 0.7, p: { f: -34, lean: 0.34, twist: 0, side: 0.06, head: -0.3, tilt: 0.1, turn: 0, crouch: 11, shrug: -0.4, hR: { f: 13, s: 1, u: 0 }, hL: { f: 12, s: -15, u: -11 }, stand: [[-40, 6], [-28, -6]] }, mood: 'soft' },
      { t: 1.7, p: { f: -35, crouch: 9, lean: 0.28, shrug: 0.8, hurry: 0 } },
      // a lock of her hair has been cut. She watches it fall, and nothing else moves
      { t: 2.6, p: { f: -35, crouch: 2, lean: 0.06, head: -0.14, turn: 0.3, tilt: 0.1, shrug: 0, side: 0, hR: { f: 10, s: 17, u: -12 }, hL: { f: 10, s: -12, u: -11 }, stand: [[-37, 4.4], [-33, -4]] }, mood: 'calm' },
      { t: 3.5, p: { turn: 0.36, head: -0.02 } },
      // she takes a petal out of the air
      { t: 4.4, p: { hR: { f: 17, s: 14, u: 3 }, turn: 0.2, head: 0.02, open: 1, tilt: 0.06, shrug: 0.5 }, mood: 'soft' },
      { t: 5.4, p: { hR: { f: 17, s: 13, u: 1.6 }, head: -0.12, shrug: 0.2, open: 1, blink: 0 } },
      { t: 5.9, p: { head: -0.16, shrug: -0.2, blink: 1 } },
      { t: 6.35, p: { hR: { f: 15, s: 12, u: -2 }, head: 0, open: 0, blink: 0, turn: 0, tilt: 0 }, mood: 'fierce' },
      // the cord, out of her hair
      { t: 6.95, p: { hR: { f: -4, s: 9, u: 14 }, hL: { f: 11, s: -11, u: -8 }, head: -0.1, turn: 0.1, tilt: 0.14, shrug: 0.9, crouch: 1 } },
      { t: 7.3, p: { hR: { f: -6, s: 9, u: 13 }, head: -0.16 } },
      { t: 7.5, p: { hR: { f: 6, s: 25, u: 8 }, head: 0.16, tilt: -0.12, turn: -0.2, shrug: 0.2 }, look: { loose: true } },
      // round her sleeve, pulled tight
      { t: 8.0, p: { hR: { f: 13, s: 17, u: -3 }, hL: { f: 13, s: 7, u: -2 }, twist: -0.1, head: -0.1, turn: 0.4, tilt: 0, crouch: 1.4 }, mood: 'calm' },
      { t: 8.5, p: { hR: { f: 15, s: 18, u: -1 }, hL: { f: 11, s: 9, u: 1 }, shrug: 0.6 } },
      { t: 8.72, p: { hL: { f: 14, s: -4, u: 5 }, hR: { f: 14, s: 21, u: -4 }, turn: 0.2, head: 0 }, look: { tied: true } },
      // one shoulder, and then the other
      { t: 9.2, p: { hL: { f: 12, s: -10, u: -6 }, hR: { f: 10, s: 18, u: -10 }, shrug: 1.8, lean: -0.04, side: 0.12, tilt: -0.1, head: 0.02, turn: 0 }, mood: 'fierce' },
      { t: 9.6, p: { shrug: 1.4, side: -0.1, tilt: 0.06, ink: 0.2 } },
      { t: 9.95, p: { shrug: -1.4, side: 0, tilt: 0, lean: 0.06, head: 0.08, crouch: 2.4, hL: { f: 6, s: -18, u: -11 }, hR: { f: 6, s: 20, u: -11 }, part: 0.6, ink: 1, stand: [[-40, 5], [-31, -5]] }, look: { slip: 1 } },
      { t: 10.45, p: { ink: 0.8, shrug: -0.8 } },
      ...chDraw(10.5),
      { t: 11.4, p: { f: -35, hR: { f: 4, s: 14, u: 22 }, hL: { f: 3, s: 9, u: 20 }, ry: 0.3, rp: 1.9, twist: 0.1, lean: -0.14, crouch: 0.6, head: 0.1, turn: 0, shrug: 1.4, ink: 0.6, stand: [[-42, 6], [-30, -5]] } },
      { t: 11.88, p: { f: -36, lean: -0.2, shrug: 1.8 }, mood: 'shout' },
      { t: 12.02, p: { f: -28, hR: { f: 22, s: 4, u: -12 }, hL: { f: 18, s: -1, u: -12 }, ry: 0, rp: -0.5, twist: 0, lean: 0.5, crouch: 11, head: 0.14, shrug: 0, part: 0.8, stand: [[-40, 6], [-18, -5]] } },
      { t: 12.6, p: { f: -28, crouch: 10, lean: 0.44, ink: 0.3 }, mood: 'fierce' },
      { t: 12.92, p: { f: -28, hR: { f: 16, s: 18, u: -4 }, hL: { f: 8, s: -14, u: -6 }, ry: 0.2, rp: 0.5, crouch: 5, lean: 0.14, head: 0, stand: [[-33, 5.5], [-22, -5]] } },
      ...chHome2(13.2, -28).map(k => ({ ...k, p: { ...k.p, f: -28 } })),
    ],
  },
  turn3: {
    name: 'x', hide: true, planted: true, phase: 2, dur: 4.2, blend: 0.2, sword: 'home',
    ev: [[0.1, T => T.burst(26, 60, 240)], [2.3, T => { T.crimTo = 0.5; T.gale = 1; T.burst(70, 160, 460); Cam.shake(10, 0.5); FX.ring(T.x, T.y, 30, 480, '#ffd0dc', 0.7, 8); FX.ring(T.x, T.y, 30, 340, '#ff4c68', 0.6, 8); }]],
    keys: [
      { t: 0, p: { ...CH_REST2, crouch: 4, lean: -0.2, hR: { f: 6, s: 24, u: 2 }, hL: { f: 4, s: -24, u: 2 }, hurry: 1 }, mood: 'shout' },
      { t: 0.4, p: { f: -16, lean: 0.4, crouch: 13, head: -0.34, side: 0.08, hR: { f: 13, s: 13, u: -12 }, hL: { f: 13, s: -12, u: -12 }, shrug: -0.6, stand: [[-23, 6], [-10, -6]] }, mood: 'soft' },
      { t: 1.1, p: { f: -16, shrug: 1, crouch: 11, hurry: 0 } },
      { t: 1.5, p: { shrug: 0.2, head: -0.2, crouch: 10 } },
      // she's laughing
      { t: 1.9, p: { f: -16, crouch: 4, lean: 0.06, head: 0.1, side: 0, shrug: 1.2, hR: { f: 12, s: 12, u: -2 }, hL: { f: 12, s: -12, u: -2 }, stand: [[-19, 5], [-13, -5]], ink: 0.4 }, mood: 'smile' },
      { t: 2.3, p: { f: -16, crouch: 0.4, lean: -0.16, head: 0.28, hR: { f: 6, s: 27, u: 8 }, hL: { f: 6, s: -27, u: 8 }, shrug: 0.2, part: 0.6, ink: 1 }, mood: 'joy' },
      { t: 3.2, p: { f: -16, lean: -0.12, head: 0.22, shrug: 0.6, ink: 0.7 } },
      { t: 4.2, p: { ...CH_REST2, f: -16, stand: [[-19, 4.2], [-12, -3.8]], ink: 0 }, mood: 'smile' },
    ],
  },
  // the last sheathe
  ending: {
    name: 'x', hide: true, planted: true, phase: 2, dur: 13.5, blend: 0.2,
    ev: [[0.1, T => T.burst(40, 60, 300)], [1.2, T => { T.hushTo = 1; }], [7.72, T => { T.puff(30, 160); T.hushTo = 0; T.crimTo = 0; T.gale = 1; T.burst(90, 200, 460); }]],
    keys: [
      { t: 0, p: { ...CH_POSE, stand: [[-10, 6], [0, -5]], hurry: 1, crouch: 3, hR: { f: 6, s: 22, u: -2 }, hL: { f: 6, s: -22, u: -2 }, ink: 1 }, mood: 'shout' },
      { t: 0.22, p: { f: -14, lean: -0.34, twist: 0.3, side: -0.1, head: 0.24, tilt: 0.2, crouch: 5, shrug: 1.2, hR: { f: 2, s: 26, u: 4 }, hL: { f: 2, s: -26, u: 6 }, bf: 1, pull: 0 } },
      { t: 0.8, p: { f: -24, lean: 0.4, twist: 0, side: 0.08, head: -0.36, tilt: -0.1, crouch: 14, shrug: -0.8, ink: 0, hR: { f: 14, s: 10, u: -10 }, hL: { f: 14, s: -9, u: -11 }, stand: [[-32, 6], [-18, -6]] }, mood: 'soft' },
      { t: 2.2, p: { f: -24, crouch: 12, shrug: 0.8, hurry: 0 } },
      // she gets up, and looks at what's left of the petals
      { t: 3.3, p: { f: -24, crouch: 1, lean: 0.02, side: -0.04, head: 0.24, tilt: 0.1, turn: 0.2, shrug: 0, shift: 1.2, hR: { f: 9, s: 18, u: -10 }, hL: { f: 11, s: -6, u: -11 }, stand: [[-26, 4], [-21, -3.6]] }, mood: 'calm' },
      { t: 4.2, p: { turn: 0.1, head: 0.1 }, mood: 'smile' },
      ...chEach(chDraw(4.2), () => ({ mood: 'soft' })).map(k => ({ ...k, t: 4.2 + (k.t - 4.2) * 1.9 })),
      { t: 5.6, p: { hR: { f: 10, s: 26, u: 5 }, hL: { f: 8, s: -17, u: -6 }, ry: 1.35, rp: 1.2, twist: 0.3, turn: 0.4, head: 0.16, tilt: 0.04, shrug: 0.6 }, mood: 'smile' },
      { t: 5.95, p: { hR: { f: 13, s: 26, u: 1 }, ry: 0.35, rp: 0.6, turn: 0.15 } },
      ...chEach(chHome(6.5, -24).filter(k => k.t < 7.9), k => ({ t: k.t < 6.5 + CH_CLICK - 0.01 ? 6.5 + (k.t - 6.5) * 1.7 : 7.72 + (k.t - 6.5 - CH_CLICK), p: { ...k.p, f: -24 }})),
      { t: 8.6, p: { blink: 1, head: 0.04, tilt: 0.12, shrug: -0.4, turn: 0, pull: 0, hR: { f: 12.5, s: 8, u: -7 } } },
      // everything is in flower. She holds out one hand, and something lands on it
      { t: 9.6, p: { bf: 0, blink: 0, hR: { f: 13, s: 24, u: 3 }, hL: { f: 11, s: -3, u: -8 }, open: 1, head: 0.18, turn: 0.3, tilt: 0.1, shrug: 0.5, shift: 1.4 }, mood: 'joy' },
      { t: 10.6, p: { head: 0.04, turn: 0.36, shrug: 0.2 }, mood: 'smile' },
      { t: 11.8, p: { blink: 1, head: 0.1, tilt: 0.16, shrug: -0.4 } },
      { t: 13.5, p: { blink: 1, head: 0.14 } },
    ],
  },

  // ---- the last act's own: both of her powers at once
  eddyR: {
    ...CH_ACTS.eddy, hide: true, phase: 2, dur: 2.8 + CH_HOME,
    keys: [{ ...CH_ACTS.eddy.keys[0], p: { ...CH_REST2 }, mood: 'smile' }, ...CH_ACTS.eddy.keys.slice(1).filter(k => k.t < 2.79), ...chHome2(2.8)],
  },
  firstR: {
    ...CH_ACTS.first, hide: true, phase: 2, keys: [{ ...CH_ACTS.first.keys[0], p: { ...CH_REST2, turn: 0 }, mood: 'calm' }, ...CH_ACTS.first.keys.slice(1).filter(k => k.t < 3.19), ...chHome2(3.2, 27)],
  },
  reprise: {
    ...CH_ACTS.sleeves, hide: true, phase: 2,
    keys: [{ ...CH_ACTS.sleeves.keys[0], p: { ...CH_REST2, turn: 0 } }, ...CH_ACTS.sleeves.keys.slice(1).filter(k => k.t < 4.39), ...chHome2(4.4).map(k => ({ ...k, p: { ...k.p, spin: 3 * TAU } }))],
  },
});

// The change again, for anyone who has already seen it: the same, with the waiting taken out.
CH_ACTS.change2 = (() => {
  const was = CH_ACTS.change, map = [[0, 0], [0.2, 0.2], [0.7, 0.6], [6.35, 1.0], [7.3, 1.35], [7.5, 1.5], [8.0, 1.75], [8.72, 2.05], [9.2, 2.3], [9.95, 2.65], [10.45, 2.85], [16.4, 8.8]];
  const at = t => { let i = 1; while (i < map.length - 1 && map[i][0] < t) i++; const [[a, x], [b, y]] = [map[i - 1], map[i]]; return x + (t - a) / (b - a) * (y - x); };
  return {
    ...was, full: undefined, dur: 8.8, gleam: [2.7, 3.3],
    keys: was.keys.filter(k => k.t < 0.8 || k.t > 6.3).map(k => ({ ...k, t: at(k.t) })),
    ev: was.ev.filter(([t]) => (t < 1 || t > 7) || t === 2.2).map(([t, f]) => [t === 2.2 ? 0.8 : at(t), f]),
  };
})();
for (const id of ['eddyR', 'firstR', 'reprise']) CH_ACTS[id].full = undefined;
