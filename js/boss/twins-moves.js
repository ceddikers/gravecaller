'use strict';
// Hale and Hollow's moves (docs/plan/14, A6), as scenes for twins-scene.js. Team moves first.
// Every warning is the exact shape that hits; red for a blow, blue for one that can be countered, deep red for a grab.

// ---- poses used across the moves (hands in the chest's frame, art pixels)
const TWP = {
  // Hale down on his right knee, the axe laid flat out in front of him at his right side, its blade face up
  haleKneelAxe: { crouch: 14, lean: 0.34, shift: 0, hips: 0, side: 0, twist: 0, head: 0.2, turn: 0.1, shrug: 0.2, stand: null,
    gnd: [[-17, 9, 0], [11, -10, 0]], hR: { f: 10, s: 13, u: -38 }, hL: { f: 18, s: 2, u: -36 }, wy: -0.1, wp: 0.5, gk: 0.06, ey: Math.PI / 2, ep: 0, lgrab: 1, lhaft: 0.3 },
  // Hollow running: long low strides, leaning in, arms trailing, the hook swinging behind
  hollowRun: { crouch: 2, lean: 0.3, head: 0.18, turn: 0, tilt: 0, twist: 0, hR: { f: -6, s: 11, u: -36 }, hL: { f: -4, s: -11, u: -36 }, stand: null, gnd: null, legs: null },
};

// ======================================================================== Gallows Lift (Act II)
// Hale drops to one knee and lays the axe flat at his side, head out; Hollow sprints to him, steps onto the flat of the
// axe head, and Hale heaves: Hollow goes up in a high arc over the hunter and comes down hook first, landing on the far
// side, so the hunter is between them. Both are open after.
{
  const HX = -280, HY = 10, LAND = [182, 36], AIM = [96, 30];
  // Hollow's flight, from the axe head to his landing: a high arc (z in art pixels)
  const fly = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6, t = 1.16 + k * 0.9;
    fly.push({ t, p: { x: lerp(-128, LAND[0], k), y: lerp(34, LAND[1], k), z: 8 + Math.sin(Math.PI * k) * 84 - k * 8, face: 0 } });
  }
  twScene('lift', {
    name: 'Gallows Lift', act: 'II', dur: 3.6, cam: [-140, -30], zoom: 1.0,
    line: 'Hale kneels and lays the axe flat; Hollow runs onto its blade and is thrown over you, coming down hook first behind you.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: HX, y: HY, face: 0, lit: 0 } },
      { t: 0.12, p: { lit: 1 } },
      // down on one knee, the axe swung off his shoulder and laid out flat
      { t: 0.45, p: { crouch: 8, lean: 0.2, hR: { f: 12, s: 14, u: -8 }, wy: 0.6, wp: 0.5, gk: 0.12, ey: Math.PI * 0.8, ep: 0.6, head: 0.14, gnd: [[-10, 10, 0], [8, -10, 0]] } },
      { t: 0.85, p: { ...TWP.haleKneelAxe } },
      { t: 1.12, p: { ...TWP.haleKneelAxe, crouch: 15, shrug: 0.6 } },
      // the heave: up off his knee, the axe swung up and forward with the weight on it
      { t: 1.24, p: { crouch: 9, lean: 0.12, hR: { f: 14, s: 12, u: -10 }, hL: { f: 18, s: 2, u: -6 }, wy: 0.08, wp: 0.75, ey: Math.PI / 2, ep: 0.4, head: 0.04, shrug: 1.2, gnd: [[-14, 10, 0], [11, -10, 0]] } },
      { t: 1.42, p: { crouch: 6, lean: -0.06, hR: { f: 10, s: 10, u: 10 }, hL: { f: 12, s: 0, u: 14 }, wy: 0.04, wp: 1.32, ep: 1.2, head: -0.12, shrug: 0.8, lgrab: 0 } },
      // he watches his brother fly, then has to get his feet back under him: the opening on him
      { t: 2.0, p: { crouch: 7, lean: 0.12, hR: { f: 9, s: 12, u: -4 }, hL: { f: 6, s: -13, u: -24 }, wp: 1.0, head: 0.0, turn: 0.1, shrug: 0, lit: 0 } },
      { t: 2.9, p: { ...HALE_IDLE, crouch: 3, lean: 0.06, gnd: null, stand: HALE_STAND, x: HX, y: HY, face: 0 } },
      { t: 3.6, p: { ...HALE_IDLE, x: HX, y: HY, face: 0 } },
    ] },
    hollow: { sway: 0, keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: -500, y: 168, face: -0.34, lit: 0 } },
      { t: 0.3, p: { lit: 1, x: -496, y: 167, crouch: 3, lean: 0.12 } },
      // the sprint: in at Hale's right side
      { t: 0.62, p: { ...TWP.hollowRun, x: -410, y: 130 } },
      { t: 0.95, p: { ...TWP.hollowRun, x: -214, y: 60, face: -0.2 } },
      // a foot onto the flat of the blade, and down into it
      { t: 1.1, p: { crouch: 10, lean: 0.36, x: -128, y: 34, z: 6, face: 0, legs: [[3, 4, -30], [-10, -4, -38]], hR: { f: -4, s: 11, u: -32 }, hL: { f: 4, s: -11, u: -30 }, head: 0.2 } },
      ...fly.map((k, i) => ({ t: k.t, p: { ...k.p,
        // tucked in the air, the hook hand going up and back over his head; then the hook comes over and down
        ...(i === 0 ? { crouch: 0, lean: -0.1, legs: [[-6, 4, -40], [4, -4, -42]], hR: { f: 0, s: 12, u: 8 }, hL: { f: 6, s: -11, u: -20 } } : {}),
        ...(i === 2 ? { lean: 0.05, legs: [[2, 5, -26], [8, -5, -30]], hR: { f: -12, s: 10, u: 30 }, hL: { f: 10, s: -12, u: -6 }, head: -0.2 } : {}),
        ...(i === 4 ? { lean: 0.22, legs: [[6, 5, -30], [12, -5, -32]], hR: { f: -8, s: 8, u: 34 }, head: 0.0 } : {}),
        ...(i === 5 ? { lean: 0.5, legs: [[4, 5, -36], [12, -5, -38]], hR: { f: 26, s: 6, u: 8 }, head: 0.3 } : {}),
      } })),
      // down: the hook bites the stones in front of him, he lands crouched on the far side of you
      { t: 2.08, p: { z: 0, crouch: 20, lean: 0.62, legs: null, gnd: [[-6, 9, 0], [14, -7, 0]], hR: { f: 34, s: 4, u: -26 }, hL: { f: 8, s: -13, u: -30 }, head: 0.32, face: 0 } },
      { t: 2.75, p: { crouch: 17, lean: 0.5, hR: { f: 30, s: 6, u: -24 }, head: 0.2, lit: 0 } },
      // he rises and turns to face you
      { t: 3.3, p: { ...HOLLOW_IDLE, gnd: null, stand: HOLLOW_STAND, x: LAND[0], y: LAND[1], face: Math.PI } },
      { t: 3.6, p: { ...HOLLOW_IDLE, x: LAND[0], y: LAND[1], face: Math.PI } },
    ] },
    hunter: [{ t: 0, at: [80, 30], look: Math.PI }, { t: 1.72, dash: [62, -120] }, { t: 2.5, run: [40, -150] }],
    marks: [
      // where you stood when he left the axe: locked 0.4 s before he lands
      { t0: 1.18, t1: 2.08, s: { k: 'circle', x: AIM[0], y: AIM[1], r: 70 } },
    ],
    ev: [
      [1.14, S => { FX.dust(...twXY(S, -128, 34), 8, twAn(S, Math.PI)); FX.ring(...twXY(S, -128, 34), 6, 44, '#c9b8a4', 0.3, 3); Cam.shake(2, 0.2); }],
      [2.08, S => { const [x, y] = twXY(S, AIM[0], AIM[1]); TwFX.impact(x, y, 1.7); FX.dust(...twXY(S, LAND[0], LAND[1]), 8); TwFX.fissure(x, y, twAn(S, 0), 150, { from: 50, step: 50 }); TwFX.fissure(x, y, twAn(S, Math.PI), 150, { from: 50, step: 50 }); }],
    ],
  });
}

// ======================================================================== helpers for the rope moves
const TwR = {
  // a world point: a hand (side 'R' or 'L') of a brother
  hand: (S, who, side = 'R') => () => { const J = S[who].rig.J; const p = J['a' + side][2]; return { x: p.x, y: p.y, u: p.u }; },
  // the iron ring on the block's side, and the one at the back of Hale's belt
  block: S => () => ({ ...twO(S, 17, 6), u: 12 }),
  belt: S => () => { const J = S.hale.rig.J; return { x: J.O.x - J.bF.x * 9 * AU, y: J.O.y - J.bF.y * 9 * AU, u: J.O.u + 1 * AU }; },
  // the hunter, at the chest (where a hook bites)
  // (in the game, a hook that missed him ends where it bit the stones: S.missAt)
  hunter: () => () => { const S = TwScene.S; return S && S.game && !S.caught && S.missAt ? { x: S.missAt.x, y: S.missAt.y, u: 3 } : { x: G.player.x, y: G.player.y, u: 28 }; },
  // a point fixed in the yard (from the middle), at height u
  at: (S, x, y, u = 2) => () => ({ ...twO(S, x, y), u }),
  // the hook in flight: from wherever it is at t0 to a point (or a moving thing) over dur, in a low arc
  fly(S, from, to, t0, dur, arc = 18) {
    let a = null;
    return () => {
      const k = clamp((TwScene.t - t0) / dur, 0, 1), b = to();
      if (!a) a = from();
      return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u, b.u, k) + Math.sin(Math.PI * k) * arc };
    };
  },
  // throw: the long rope comes out of his hand with the hook on its end, through a ring if there is one
  throw(S, B, via, slack = 0.1) { S.hollow.rig.noHook = true; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B, via: via || null, slack, fresh: true, hook: true }); },
  // and back in his hand
  // (the short end with the hook is laid fresh from his hand: the rope's end has just come home there)
  home(S) { S.rope.off(); S.hollow.rig.noHook = false; S.hollow.rig.hook = null; },
};
const twFace = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

// ---- Hale's poses
const HLP = {
  // the Shoulder Cleave's wind-up: the axe high on his right shoulder, sunk onto his right leg, head turned that way
  shoulderUp: { crouch: 7, lean: 0.06, shift: 2.2, hips: -0.08, side: 0.06, twist: -0.22, head: 0.08, turn: 0.55, shrug: 0.8,
    hR: { f: 4, s: 11, u: 7 }, hL: { f: 10, s: 2, u: -4 }, wy: Math.PI - 0.15, wp: 0.75, gk: 0.12, ey: Math.PI * 1.5, ep: 0.6, lgrab: 1, lhaft: 0.3 },
  // ... and its blow: the axe swept down and out across his right side, head on the stones
  shoulderDown: { crouch: 10, lean: 0.3, shift: 2.6, hips: 0.1, side: -0.04, twist: 0.5, head: 0.24, turn: 0.4, shrug: 0,
    hR: { f: 10, s: 18, u: -24 }, hL: { f: 14, s: 8, u: -20 }, wy: Math.PI / 2 - 0.2, wp: 0.12, ey: Math.PI / 2 + 1.2, ep: -0.9 },
  // the Drop: straight up in both hands, back arched ...
  dropUp: { crouch: 4, lean: -0.14, shift: 0, hips: 0, twist: 0, side: 0, head: -0.22, turn: 0, shrug: 1.4,
    hR: { f: 2, s: 5, u: 24 }, hL: { f: 3, s: -3, u: 21 }, wy: Math.PI, wp: 1.15, gk: 0.1, ey: Math.PI, ep: 0.2, lgrab: 1, lhaft: 0.24 },
  // ... and down, the head buried in the stones in front of him
  dropDown: { crouch: 12, lean: 0.55, head: 0.36, shrug: 0, hR: { f: 22, s: 4, u: -20 }, hL: { f: 21, s: -3, u: -16 }, wy: 0, wp: 0.36, ey: 0, ep: -1.5, wlvl: 1, wlv: -0.04 },
  // carrying the axe low in his right hand while he runs, its head trailing behind
  runDrag: { crouch: 6, lean: 0.3, head: 0.1, turn: 0, twist: 0.1, shrug: 0.2, hR: { f: -4, s: 15, u: -26 }, hL: { f: 6, s: -14, u: -18 }, wy: Math.PI - 0.15, wp: -0.98, gk: 0.12, ey: Math.PI, ep: -1.4, lgrab: 0 },
  // the Mow: axe low and far back like a scythe, body twisted away, front heel up ...
  mowBack: { crouch: 10, lean: 0.22, shift: 1.6, hips: -0.12, side: 0.02, twist: -0.62, head: 0.12, turn: 0.4, shrug: 0.4,
    hR: { f: -8, s: 16, u: -20 }, hL: { f: -2, s: 8, u: -16 }, wy: Math.PI - 0.7, wp: -0.55, gk: 0.1, ey: Math.PI * 1.5, ep: -0.2, lgrab: 1, lhaft: 0.34 },
  // ... and through, the axe swept round flat to his left
  mowThrough: { crouch: 9, lean: 0.26, shift: -1.4, hips: 0.12, twist: 0.7, head: 0.18, turn: -0.3, shrug: 0,
    hR: { f: 14, s: -10, u: -18 }, hL: { f: 8, s: -16, u: -14 }, wy: -1.25, wp: 0.18, ey: -0.2, ep: -0.1 },
};
// A flat sweep, the axe held out at full stretch, a (radians) round from where he faces (+ to his right): the chest
// turns part of the way and the arms the rest, the butt end in his right fist, the left hand close above it.
// dir: which way it is travelling (+1 toward his right, -1 toward his left), so the edge leads.
HLP.sweep = (a, o = {}) => {
  const tw = clamp(a * 0.4, -0.65, 0.65), b = a - tw, r = o.r ?? 18, u = o.u ?? -12, dir = o.dir ?? -1;
  // (the edge's angle taken the near way round from eyNear, so coming out of another pose it never spins round the haft)
  let ey = b + dir * Math.PI / 2; if (o.eyNear !== undefined) ey += 2 * Math.PI * Math.round((o.eyNear - ey) / (2 * Math.PI));
  return { crouch: o.crouch ?? 11, lean: o.lean ?? 0.3, shift: clamp(-a * 0.9, -1.6, 1.6), hips: clamp(a * 0.12, -0.15, 0.15), side: 0, twist: tw, head: 0.16, turn: -tw * 0.4, shrug: 0.1,
    hR: { f: Math.cos(b) * r, s: Math.sin(b) * r, u }, hL: { f: Math.cos(b) * (r + 9), s: Math.sin(b) * (r + 9), u: u - 1 },
    wy: b, wp: 0, wlvl: o.lvl ?? 1, wlv: o.wlv ?? -0.3, gk: 0.04, ey, ep: 0, lgrab: o.two === false ? 0 : 1, lhaft: 0.18 };
};
// keys for a whole sweep from a0 to a1 between t0 and t1, a key every half radian or so (more: o.at(k) adds to each)
HLP.sweepKeys = (t0, t1, a0, a1, o = {}) => {
  const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 0.5)), dir = Math.sign(a1 - a0);
  return Array.from({ length: n + 1 }, (_, i) => ({ t: lerp(t0, t1, i / n), p: { ...HLP.sweep(lerp(a0, a1, i / n), { ...o, dir }), ...(o.at ? o.at(i / n) : {}) } }));
};
// The Mow, struck at AT: from the wind-up behind his right hip, flat round at full stretch through a cone half radians
// either side of where he faces, with a stride into it (o.x, o.y: where he stands; o.face), and the follow-through.
HLP.mowKeys = (AT, o = {}) => {
  const half = o.half ?? 1.31, f = o.face || 0, x = o.x || 0, y = o.y || 0, st = o.step ?? 18;
  const at = k => ({ x: x + Math.cos(f) * st * smooth(k), y: y + Math.sin(f) * st * smooth(k), face: f });
  return [
    { t: AT - 0.2, p: { ...HLP.mowBack, x, y, face: f } },
    ...HLP.sweepKeys(AT - 0.14, AT + 0.08, half + 0.3, -half - 0.44, { r: 22, at }),
    { t: AT + 0.3, p: { ...HLP.sweep(-half - 0.7, { crouch: 12, lean: 0.36, wlv: -0.4, r: 20 }), ...at(1.1) } },
  ];
};
// The Shoulder Cleave, struck at AT: held on the right shoulder, then off it, out behind him and flat round his right
// side to the front (the body turning with it, from face f), and down into the stones
HLP.cleaveKeys = (AT, f = 0) => [
  { t: AT - 0.25, p: { ...HLP.shoulderUp, crouch: 9, shrug: 1, face: f + 0.35 } },
  { t: AT - 0.17, p: { ...HLP.sweep(2.6, { r: 20, wlv: 0.25, eyNear: Math.PI * 1.5 }), face: f + 0.8 } },
  ...HLP.sweepKeys(AT - 0.08, AT + 0.07, 2.45, -0.2, { r: 22, eyNear: Math.PI * 1.5, at: k => ({ face: f + lerp(0.75, -0.15, k) }) }),
  { t: AT + 0.24, p: { ...HLP.sweep(-0.35, { crouch: 13, lean: 0.42, wlv: -0.62, r: 20 }), face: f - 0.2 } },
  { t: AT + 0.65, p: { ...HLP.sweep(-0.35, { crouch: 11, lean: 0.36, wlv: -0.62, r: 20 }), face: f - 0.2, lit: 0 } },
];
// its cone, from where he stands facing f: a wide wedge on his right side, as far as the axe reaches
const twCleaveCone = (x, y, f = 0) => ({ k: 'cone', x, y, ang: f + 1.38, span: 2.2, r: 210 });
// ---- Hollow's poses
const HOP = {
  // winding the hook: two slow loops beside his right knee
  loopA: { crouch: 6, lean: 0.14, twist: -0.12, head: 0.0, turn: 0.1, hR: { f: 12, s: 13, u: -34 }, hL: { f: 4, s: -9, u: -26 } },
  loopB: { crouch: 6, lean: 0.14, twist: -0.18, head: 0.0, turn: 0.1, hR: { f: -2, s: 15, u: -38 }, hL: { f: 4, s: -9, u: -26 } },
  // the release: the arm swung up and forward, underarm, the body following
  release: { crouch: 8, lean: 0.3, twist: 0.2, head: 0.14, turn: 0, hR: { f: 30, s: 6, u: -6 }, hL: { f: -6, s: -12, u: -30 } },
  // hauling, hand over hand, leaning back
  haul: { crouch: 10, lean: -0.22, twist: 0.1, head: 0.06, hR: { f: 10, s: 3, u: -18 }, hL: { f: 18, s: -2, u: -14 }, gnd: [[-14, 6, 0], [10, -6, 0]] },
  haul2: { crouch: 11, lean: -0.3, twist: -0.1, head: 0.08, hR: { f: 20, s: 3, u: -12 }, hL: { f: 6, s: -3, u: -20 } },
};

// ======================================================================== To the Block (Act I)
// Hollow winds the Hook while Hale, at the block, sets a Shoulder Cleave. Caught, the hunter is dragged to the ring
// on the block; the hook lets go, and Hale's blow comes down about half a second after he arrives.
{
  const O = [-330, -40], H = [-20, -60], P = [300, 70];
  const ang = twFace(O, P), lane = { k: 'lane', x: O[0], y: O[1], ang, len: 600, w: 46 };
  twScene('block', {
    name: 'To the Block', act: 'I', dur: 4.6, cam: [-10, -10], zoom: 1.0, block: true,
    line: 'Hollow hooks you to the block, where Hale is already waiting with a Shoulder Cleave. Dash out the moment the hook lets go.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.5, p: { lit: 1 } },
      { t: 1.4, p: { ...HLP.shoulderUp } },
      { t: 2.6, p: { ...HLP.shoulderUp, crouch: 8, shrug: 1.1 } },
      ...HLP.cleaveKeys(3.08, 0),
      { t: 4.6, p: { ...HALE_IDLE, lgrab: 0, face: -0.1 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: ang, lit: 0 } },
      { t: 0.2, p: { lit: 1, ...HOP.loopA } }, { t: 0.5, p: { ...HOP.loopB } }, { t: 0.8, p: { ...HOP.loopA } }, { t: 1.05, p: { ...HOP.loopB } },
      { t: 1.22, p: { ...HOP.release } },
      { t: 1.6, p: { ...HOP.haul } }, { t: 1.85, p: { ...HOP.haul2 } }, { t: 2.1, p: { ...HOP.haul } }, { t: 2.3, p: { ...HOP.haul2 } },
      { t: 2.6, p: { ...HOLLOW_IDLE, crouch: 4, gnd: null, lit: 0 } },
      { t: 4.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: ang + Math.PI }, { t: 2.62, dash: [110, -170] }],
    marks: [
      { t0: 0.2, t1: 1.22, s: lane, col: 'blue' },
      // Hale's Shoulder Cleave over the block, set as soon as you are caught
      { t0: 1.5, t1: 3.08, s: twCleaveCone(H[0], H[1], 0) },
    ],
    ev: [
      [0.2, S => S.rope.off()],
      [1.22, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.hunter(), 1.22, 0.22, 10), TwR.block(S), 0.08)],
      [1.44, S => { S.rope.set({ B: TwR.hunter(), slack: 0.02 }); S.rope.litGo = 1; const p = TwR.hunter()(); TwFX.bite({ x: p.x, y: p.y, u: 28 }); }],
      // dragged to the ring over 0.8 s
      [1.46, (S, T) => { T.drag = { x0: G.player.x, y0: G.player.y, ...twO(S, 34, 30, 'x1', 'y1'), t: 0, dur: 0.8 }; }],
      // the hook lets go
      [2.58, S => { S.rope.set({ B: TwR.at(S, 40, 34, 2), slack: 0.25 }); S.rope.litGo = 0; }],
      [3.25, S => TwFX.onLand(h => TwFX.impact(...(h ? [h.x, h.y] : twXY(S, 140, -90)), 1.5))],
      [3.3, S => S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), 3.3, 0.4, 6), slack: 0.1 })],
      [3.72, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Down the Line (Act I)
// Hollow throws the hook past you into a ring in the wall. The rope from the block's ring to the wall lifts off the
// stones and lights from the ring outward; Hale takes it in his left hand and runs it with the axe dragging, and
// cleaves at the wall end.
{
  const O = [-330, 30], WA = 0.06, W = [Math.cos(WA) * 634, Math.sin(WA) * 634], P = [300, 6];
  const lane = { k: 'lane', x: 17, y: 6, to: W, w: 90 };
  twScene('line', {
    name: 'Down the Line', act: 'I', dur: 4.4, cam: [150, -20], zoom: 1.0, block: true, rings: [WA],
    line: 'The hook bites a ring in the wall past you; the rope lifts and lights, and Hale runs it with the axe dragging. Step off the rope.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: -40, y: -70, face: 0.3, lit: 0 } },
      { t: 1.0, p: { lit: 1, head: 0.1, turn: 0.2 } },
      // he steps to the ring and takes the rope in his left hand; the axe comes off his shoulder into his right
      { t: 1.5, p: { ...HLP.runDrag, x: -6, y: -14, face: WA, hL: { f: 8, s: -12, u: -14 } } },
      { t: 1.9, p: { ...HLP.runDrag, x: 30, y: 2, face: WA, crouch: 8, hL: { f: 12, s: -10, u: -12 } } },
      // and runs it, the head of the axe dragging behind him on the stones
      { t: 2.45, p: { ...HLP.runDrag, x: 300, y: 20, face: WA } },
      { t: 2.78, p: { ...HLP.dropUp, x: 390, y: 25, face: WA } },
      { t: 2.96, p: { ...HLP.dropDown, x: 412, y: 26, face: WA } },
      { t: 3.7, p: { ...HLP.dropDown, crouch: 10, x: 412, y: 26, lit: 0 } },
      { t: 4.4, p: { ...HALE_IDLE, lgrab: 0, x: 405, y: 26, face: WA + Math.PI * 0.8 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1, ...HOP.loopA } }, { t: 0.42, p: { ...HOP.loopB } },
      { t: 0.62, p: { ...HOP.release } },
      // then he holds it tight
      { t: 1.0, p: { ...HOP.haul, lit: 0 } },
      { t: 3.6, p: { ...HOP.haul } },
      { t: 4.4, p: { ...HOLLOW_IDLE, gnd: null } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 1.62, run: [300, -110] }],
    marks: [{ t0: 1.0, t1: 2.5, s: lane }],
    ev: [
      [0.62, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), () => twRingAt(S, WA), 0.62, 0.36, 22), TwR.block(S), 0.06)],
      [1.0, S => { S.rope.set({ B: () => twRingAt(S, WA), slack: 0.005 }); S.rope.litGo = 1; }],
      [1.9, S => S.dragFx = true],
      [2.78, S => S.dragFx = false],
      [2.9, S => TwFX.onLand(h => TwFX.impact(...(h ? [h.x, h.y] : twXY(S, 520, 32)), 1.5))],
      [3.5, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.15 }); }],
    ],
    step(S) { if (S.dragFx && Math.random() < 0.7) { const J = S.hale.rig.J.axe; if (J) { const p = S.hale.rig.axeAt(J.L / AU); FX.spark(p.x, p.y, { z: 2, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 60, vz: 60 + Math.random() * 80, life: 0.3, size: 3, color: '#ffd9a0', grav: 300 }); } } },
  });
}

// ======================================================================== Over the Back (Act I)
// Hale's Mow starts as usual, but Hollow's eye lights behind him and Hollow runs at Hale's back, plants a foot on it
// and vaults over his shoulder, landing in front of Hale with a Heel. Both are open for a moment after.
{
  const H = [-60, 0], P = [110, 10];
  twScene('vault', {
    name: 'Over the Back', act: 'I', dur: 3.6, cam: [-40, -30], zoom: 1.0,
    line: 'Behind Hale is safe from the Mow, but that is where Hollow is running from: he vaults off Hale\'s back and lands kicking. Dash back out of his reach.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1 } },
      ...HLP.mowKeys(1.06, { x: H[0], y: H[1], step: 0 }),
      // bent over the swing, back flat: a step for his brother
      { t: 1.4, p: { ...HLP.sweep(-1.9, { crouch: 13, lean: 0.62, wlv: -0.6, r: 16 }), head: 0.3, lit: 0 } },
      { t: 2.3, p: { ...HLP.sweep(-1.8, { crouch: 10, lean: 0.4, wlv: -0.7, r: 14 }) } },
      { t: 3.2, p: { ...HALE_IDLE, lgrab: 0 } },
      { t: 3.6, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: -330, y: -40, face: 0.14, lit: 0 } },
      { t: 0.5, p: { lit: 1, x: -326, y: -40, crouch: 3 } },
      { t: 0.8, p: { ...HOLLOW_IDLE, ...HOP.loopA, crouch: 2, lean: 0.3, x: -250, y: -26 } },
      { t: 1.12, p: { lean: 0.32, crouch: 4, x: -128, y: -8, face: 0.06 } },
      // a foot on his brother's back ...
      { t: 1.3, p: { x: -78, y: -2, z: 30, crouch: 8, lean: 0.4, legs: [[4, 4, -30], [-10, -4, -40]], hR: { f: 4, s: 12, u: -18 }, hL: { f: 10, s: -12, u: -12 } } },
      // ... over his shoulder ...
      { t: 1.52, p: { x: -20, y: 2, z: 58, crouch: 0, lean: 0.1, legs: [[-2, 5, -30], [6, -5, -26]], hR: { f: 0, s: 12, u: 6 }, hL: { f: 6, s: -12, u: 4 } } },
      { t: 1.7, p: { x: 30, y: 4, z: 18, lean: 0.0, legs: [[2, 5, -38], [24, -4, -24]] } },
      // ... and down onto one foot, the other knee already up, into the Heel: whipped round at full stretch
      { t: 1.76, p: { x: 46, y: 4, z: 0, legs: null, crouch: 6, lean: -0.1, face: -0.9, twist: -0.4, gnd: [[10, 6, 26], [-2, -4, 0]], hR: { f: -6, s: 12, u: -28 }, hL: { f: 4, s: -12, u: -20 } } },
      { t: 1.82, p: { ...HOP.kick, gnd: [[28, 20, 28], [-2, -4, 0]], face: -1.15, twist: -0.1 } },
      { t: 1.88, p: { ...HOP.kick, gnd: [[32, 18, 27], [-2, -4, 0]], face: -0.55, twist: 0.1 } },
      { t: 1.94, p: { ...HOP.kick, gnd: [[32, 18, 26], [-2, -4, 0]], face: 0.1, twist: 0.2 } },
      { t: 2.01, p: { ...HOP.kick, gnd: [[28, 16, 22], [-2, -4, 0]], face: 0.4, twist: 0.2 } },
      { t: 2.2, p: { ...HOP.knee, gnd: [[10, 6, 16], [-2, -4, 0]], face: 0.5, lean: -0.06 } },
      { t: 2.7, p: { crouch: 12, lean: 0.3, lit: 0, gnd: [[-6, 5, 0], [14, -4, 0]], face: 0.3 } },
      { t: 3.6, p: { ...HOLLOW_IDLE, gnd: null, stand: HOLLOW_STAND, x: 46, y: 4, face: 0.2 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.72, dash: [236, -60] }],
    marks: [
      { t0: 0.2, t1: 1.06, s: { k: 'cone', x: H[0], y: H[1], r: 210, ang: 0, span: Math.PI * 150 / 180 } },
      { t0: 1.06, t1: 1.88, s: { k: 'cone', x: 46, y: 4, r: 75, ang: 0, span: 1.4 } },
      // (Hollow's run, shown faintly while the Mow is still coming)
      { t0: 0.5, t1: 1.06, s: { k: 'cone', x: 46, y: 4, r: 75, ang: 0, span: 1.4 }, style: 'next' },
    ],
    ev: [[1.06, S => { FX.dust(...twXY(S, 60, 20), 10); FX.ring(...twXY(S, 40, 10), 6, 40, '#c9b8a4', 0.3, 3); }], [1.88, S => { const F = S.hollow.rig.feet.ft[0]; TwFX.star(F.x, F.y, 14, 0.7, 0); FX.dust(F.x, F.y, 12, twAn(S, 0), { speed: 220, size: 8 }); for (let d = 30; d <= 75; d += 15) FX.dust(...twXY(S, 46 + d, 4 + rand(-20, 20)), 3, twAn(S, rand(-0.6, 0.6)), { speed: 160 }); Cam.shake(2.5, 0.16); }]],
  });
}

// ======================================================================== Cover (Act I, the pair's answer to greed)
// You are hitting Hale from close. Hollow's rope cracks behind you, a red ring, and his single Lash comes across his
// brother: take your hits and step out.
{
  const H = [0, 0], P = [70, 30], O = [-210, 200];
  const ang = twFace(O, [P[0] + 10, P[1] - 8]);
  twScene('cover', {
    name: 'Cover', act: 'I', dur: 3.4, cam: [-40, 40], zoom: 1.0,
    line: 'Stay too long on one brother and the other covers him: Hollow\'s Lash comes across Hale. Take your hits and step out.',
    hale: { breathe: 0.6, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: twFace(H, P), crouch: 6, lean: 0.2, head: 0.2 } },
      { t: 3.4, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: ang, lit: 0 } },
      { t: 0.6, p: { lit: 1, crouch: 4, twist: -0.5, lean: 0.06, hR: { f: -18, s: 14, u: -10 }, hL: { f: 8, s: -10, u: -22 }, turn: 0.3 } },
      { t: 1.1, p: { twist: 0.6, lean: 0.18, crouch: 6, hR: { f: 26, s: -6, u: -4 }, turn: -0.1 } },
      { t: 1.6, p: { twist: 0.3, hR: { f: 14, s: 4, u: -24 }, lit: 0 } },
      { t: 3.4, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.05, hit: 3 }, { t: 0.82, dash: [190, -60] }],
    marks: [{ t0: 0.6, t1: 1.1, s: { k: 'lane', x: O[0], y: O[1], ang, len: 420, w: 34 } }],
    ev: [
      [0.6, S => FX.ring(...twXY(S, O[0], O[1]), 10, 40, '#ff3a2a', 0.35, 4)],
      [1.0, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.at(S, O[0] + Math.cos(ang) * 420, O[1] + Math.sin(ang) * 420, 20), 1.0, 0.16, 4), null, 0.04)],
      [1.16, S => { const [x, y] = twXY(S, O[0] + Math.cos(ang) * 420, O[1] + Math.sin(ang) * 420); TwFX.whip({ x, y, u: 20 }); TwFX.sting(x, y, 6, 1.0, { ang: twAn(S, ang) }); for (let d = 80; d < 420; d += 50) { const [px, py] = twXY(S, O[0] + Math.cos(ang) * d, O[1] + Math.sin(ang) * d); TwFX.later(d / 2400, () => { FX.dust(px, py, 2, twAn(S, ang + Math.PI / 2), { speed: 90, size: 7 }); FX.dust(px, py, 2, twAn(S, ang - Math.PI / 2), { speed: 90, size: 7 }); }); } }],
      [1.2, S => S.rope.set({ B: TwR.fly(S, TwR.at(S, O[0] + Math.cos(ang) * 420, O[1] + Math.sin(ang) * 420, 20), TwR.hand(S, 'hollow', 'R'), 1.2, 0.3, 30), slack: 0.2 })],
      [1.52, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Act II: the rope is tied to Hale's belt
// slack rope from Hollow's hand to the ring at the back of Hale's belt, lying on the stones (bend: how far it curves
// out to one side, as a fraction of the distance)
TwR.tie = (S, bend = 0.25, side = 1) => S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.belt(S), slack: 0.12 + bend * 0.5, hook: false, fresh: true,
  init: (k, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, s = Math.sin(Math.PI * k) * bend * side; return { x: lerp(a.x, b.x, k) - dy * s, y: lerp(a.y, b.y, k) + dx * s, u: 1 }; } });
// Hale running with the axe on his shoulder (Clothesline, Close the Gate)
HLP.runShoulder = { ...HALE_IDLE, crouch: 6, lean: 0.24, head: 0.12, hL: { f: 6, s: -8, u: 6 } };

// ======================================================================== To Hale (Act II)
{
  const O = [-330, 50], H = [-60, -70], P = [250, 80], HF = twFace(H, P), ARR = [H[0] + Math.cos(HF) * 62, H[1] + Math.sin(HF) * 62];
  const ang = twFace(O, P);
  twScene('tohale', {
    name: 'To Hale', act: 'II', dur: 4.2, cam: [-30, -34], zoom: 1.0,
    line: 'In Act II every pull ends at Hale, wherever he stands. He braces, and the Drop is already rising when you arrive.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: HF, lit: 0 } },
      // he braces: feet set wide against the pull
      { t: 0.5, p: { lit: 1, crouch: 6, gnd: [[-12, 13, 0], [10, -12, 0]], head: 0.1 } },
      { t: 1.4, p: { ...HLP.dropUp, crouch: 7, gnd: [[-12, 13, 0], [10, -12, 0]] } },
      { t: 2.36, p: { ...HLP.dropUp, crouch: 8, shrug: 1.6, head: -0.3 } },
      { t: 2.5, p: { ...HLP.dropDown } },
      { t: 3.4, p: { ...HLP.dropDown, crouch: 11, lit: 0 } },
      { t: 4.2, p: { ...HALE_IDLE, gnd: null, lgrab: 0 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: ang, lit: 0 } },
      { t: 0.2, p: { lit: 1, ...HOP.loopA } }, { t: 0.5, p: { ...HOP.loopB } }, { t: 0.8, p: { ...HOP.loopA } }, { t: 1.0, p: { ...HOP.loopB } },
      { t: 1.15, p: { ...HOP.release } },
      { t: 1.5, p: { ...HOP.haul } }, { t: 1.75, p: { ...HOP.haul2 } }, { t: 2.0, p: { ...HOP.haul, lit: 0 } },
      { t: 2.6, p: { ...HOLLOW_IDLE, gnd: null } },
      { t: 4.2, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: ang + Math.PI }, { t: 2.06, dash: [ARR[0] + 40, ARR[1] - 150] }],
    marks: [
      { t0: 0.2, t1: 1.15, s: { k: 'lane', x: O[0], y: O[1], ang, len: 600, w: 46 }, col: 'blue' },
      { t0: 1.4, t1: 2.5, s: { k: 'lane', x: H[0], y: H[1], ang: HF, len: 620, w: 56 } },
    ],
    start: S => TwR.tie(S, 0.3, 1),
    ev: [
      [1.15, S => { S.hollow.rig.noHook = true; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), via: TwR.belt(S), B: TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.hunter(), 1.15, 0.24, 10), slack: 0.06, hook: true }); }],
      [1.4, S => { S.rope.set({ B: TwR.hunter(), slack: 0.02 }); S.rope.litGo = 1; }],
      [1.42, (S, T) => { T.drag = { x0: G.player.x, y0: G.player.y, ...twO(S, ARR[0], ARR[1], 'x1', 'y1'), t: 0, dur: 0.6 }; }],
      [2.04, S => { S.rope.set({ B: TwR.at(S, ARR[0], ARR[1] + 10, 2), slack: 0.2 }); S.rope.litGo = 0; }],
      [2.44, S => TwFX.onLand(h => { const [x, y] = h ? [h.x, h.y] : twXY(S, H[0] + Math.cos(HF) * 120, H[1] + Math.sin(HF) * 120); TwFX.impact(x, y, 1.7); TwFX.fissure(x, y, twAn(S, HF), 620 - twDist(S, x, y, H[0], H[1]), { from: 40 }); })],
      [3.2, S => S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), 3.2, 0.4, 6), slack: 0.2 })],
      [3.62, S => { TwR.home(S); TwR.tie(S, 0.3, 1); }],
    ],
  });
}

// ======================================================================== Hauled Down the Line (Act II)
// Hollow stands off to the side, past you. The hook bites the wall past you too; the rope runs from Hollow's hands
// back through the ring on Hale's belt and out to the wall, so when Hollow hauls hand over hand, the ring (and Hale with
// it) is drawn down the line toward the wall, sliding on his heels with the axe held out, much faster than he could run.
{
  const O = [330, 250], H = [-330, -10], WA = 0.0, W = [634, 0], P = [130, -6], END = [200, -8];
  const of = twFace(O, H);
  twScene('hauled', {
    name: 'Hauled Down the Line', act: 'II', dur: 3.8, cam: [150, 0], zoom: 1.0, rings: [WA],
    line: 'The hook bites the wall past you and the rope runs back through Hale\'s belt: Hollow hauls, and Hale comes down the line sliding, axe out. Step off the rope.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.9, p: { lit: 1, ...HLP.mowBack, crouch: 9, lean: -0.1, gnd: [[-10, 12, 0], [12, -10, 0]] } },
      { t: 1.55, p: { ...HLP.mowBack, crouch: 11, lean: -0.16, gnd: [[-10, 12, 0], [12, -10, 0]] } },
      // pulled along on his heels, the axe held out low
      { t: 1.95, p: { x: END[0] - 30, y: END[1], crouch: 12, lean: -0.24 } },
      { t: 2.12, p: { ...HLP.mowThrough, x: END[0], y: END[1], crouch: 10 } },
      { t: 3.0, p: { ...HLP.mowThrough, crouch: 9, lit: 0 } },
      { t: 3.8, p: { ...HALE_IDLE, gnd: null, lgrab: 0 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: of, lit: 0 } },
      { t: 0.15, p: { lit: 1, ...HOP.loopA } }, { t: 0.42, p: { ...HOP.loopB } }, { t: 0.62, p: { ...HOP.release } },
      { t: 1.0, p: { ...HOP.haul } }, { t: 1.55, p: { ...HOP.haul } },
      // hand over hand, fast
      { t: 1.67, p: { ...HOP.haul2 } }, { t: 1.78, p: { ...HOP.haul } }, { t: 1.89, p: { ...HOP.haul2 } }, { t: 2.0, p: { ...HOP.haul, lit: 0 } },
      { t: 3.8, p: { ...HOLLOW_IDLE, gnd: null } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 1.2, run: [110, -150] }],
    marks: [{ t0: 0.95, t1: 1.75, s: { k: 'lane', x: H[0], y: H[1], to: [END[0] + 60, END[1]], w: 100 } }],
    start: S => TwR.tie(S, 0.25, -1),
    ev: [
      [0.62, S => { S.hollow.rig.noHook = true; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), via: TwR.belt(S), B: TwR.fly(S, TwR.belt(S), () => twRingAt(S, WA), 0.62, 0.36, 22), slack: 0.08, hook: true }); }],
      [0.98, S => { S.rope.set({ B: () => twRingAt(S, WA), slack: 0.01 }); S.rope.litGo = 1; }],
      [1.55, S => S.dragFx = S.skid = true], [2.1, S => S.dragFx = S.skid = false],
      [2.12, S => { FX.dust(...twXY(S, END[0] + 20, END[1]), 16); FX.ring(...twXY(S, END[0] + 20, END[1]), 8, 50, '#c9b8a4', 0.34, 3); Cam.shake(3, 0.24); }],
      [3.0, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.12 }); }],
    ],
    step(S) { if (S.dragFx) for (const ft of S.hale.rig.feet.ft) if (Math.random() < 0.5) FX.dust(ft.x, ft.y, 1, twAn(S, Math.PI)); },
  });
}
// ======================================================================== Clothesline (Act II)
{
  const Y = 160, X0 = -400, X1 = 330;
  twScene('clothes', {
    name: 'Clothesline', act: 'II', dur: 4.6, cam: [-30, -50], zoom: 0.95,
    line: 'Hollow snaps the rope tight between them at neck height and they run the yard side by side. Dash through the rope as it reaches you.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: X0, y: -Y, face: 0.4, lit: 0 } },
      { t: 0.5, p: { lit: 1, face: 0, ...HLP.runShoulder, crouch: 4, lean: 0.1 } },
      { t: 1.2, p: { ...HLP.runShoulder, crouch: 6, x: X0 + 6, y: -Y } },
      { t: 2.25, p: { ...HLP.runShoulder, x: X1, y: -Y } },
      { t: 2.6, p: { ...HLP.runShoulder, crouch: 4, lean: 0.08, x: X1 + 30, y: -Y + 10, lit: 0 } },
      { t: 4.6, p: { ...HALE_IDLE, x: X1 + 30, y: -Y + 10, face: Math.PI - 0.4 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: X0, y: Y, face: -0.4, lit: 0 } },
      { t: 0.5, p: { lit: 1, face: 0, crouch: 3, hR: { f: 4, s: -4, u: 6 }, hL: { f: 6, s: -8, u: -8 }, head: 0.1 } },
      { t: 1.2, p: { crouch: 2, lean: 0.24, hR: { f: 6, s: -4, u: 8 }, x: X0 + 6, y: Y } },
      { t: 2.25, p: { x: X1, y: Y } },
      { t: 2.6, p: { lean: 0.06, x: X1 + 30, y: Y - 10, lit: 0 } },
      { t: 4.6, p: { ...HOLLOW_IDLE, x: X1 + 30, y: Y - 10, face: Math.PI + 0.4 } },
    ] },
    hunter: [{ t: 0, at: [140, 20], look: Math.PI }, { t: 1.86, dash: [-20, 20] }],
    marks: [
      { t0: 0.5, t1: 2.25, s: { k: 'lane', x: X0, y: 0, ang: 0, len: X1 - X0, w: Y * 2 } },
      // the pass back, on a slant, outlined faintly
      { t0: 1.6, t1: 2.25, s: { k: 'lane', x: X1, y: 0, ang: Math.PI - 0.42, len: 620, w: Y * 2 }, style: 'next' },
    ],
    ev: [
      [0.5, S => S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.hand(S, 'hale', 'L'), slack: 0.3, hook: false, fresh: true })],
      [1.0, S => { S.rope.set({ slack: 0.004 }); S.rope.litGo = 1; }],
      [1.98, S => { if (twMissed()) return; const p = G.player; TwFX.fibres(p.x, p.y, 30, 10); TwFX.twang({ x: p.x, y: p.y, u: 30 }); }],
      // the taut rope's wake: dust flattened off the stones under it, a pale streak of air along it
      ...[1.7, 1.8, 1.9, 2.0, 2.1].map(t => [t, S => { const R = S.rope; if (!R.on) return; for (let i = 3; i < R.N - 2; i += 3) { const q = R.P[i]; FX.dust(q.x, q.y, 1, null, { speed: 60, size: 8, up: 10, life: 0.5 }); if (i % 6 === 0) FX.spark(q.x, q.y, { z: q.u, vx: rand(-20, 20), vy: rand(-10, 10), vz: 0, life: 0.25, size: 4, drag: 2, grav: 0, color: 'rgba(233,226,212,0.35)', soft: true }); } }]),
      [2.6, S => { S.rope.set({ slack: 0.2 }); S.rope.litGo = 0; }],
    ],
  });
}

// ======================================================================== Close the Gate (Act II)
{
  const A0 = [-280, -40], B0 = [280, 40];
  const ang = twFace(A0, B0);
  twScene('gate', {
    name: 'Close the Gate', act: 'II', dur: 3.6, cam: [0, -10], zoom: 1.0,
    line: 'Only when you stand on the line between them: the rope snaps tight and low, and they charge each other, pass shoulder to shoulder and swap ends.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: A0[0], y: A0[1], face: ang, lit: 0 } },
      { t: 0.4, p: { lit: 1, crouch: 9, lean: 0.36, head: 0.34, hL: { f: 8, s: -8, u: -22 } } },
      { t: 1.2, p: { ...HLP.runShoulder, crouch: 9, lean: 0.4, head: 0.34, hL: { f: 8, s: -8, u: -22 }, x: A0[0] + 10, y: A0[1] - 4 } },
      { t: 1.75, p: { x: 0, y: -36 } },
      { t: 2.3, p: { x: B0[0], y: B0[1] - 30, lean: 0.2, lit: 0 } },
      { t: 3.6, p: { ...HALE_IDLE, x: B0[0] + 10, y: B0[1] - 12, face: ang + Math.PI } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: B0[0], y: B0[1], face: ang + Math.PI, lit: 0 } },
      { t: 0.4, p: { lit: 1, crouch: 6, lean: 0.34, head: 0.3, hR: { f: 10, s: 6, u: -26 } } },
      { t: 1.2, p: { ...TWP.hollowRun, lean: 0.36, hR: { f: 10, s: 6, u: -26 }, x: B0[0] - 10, y: B0[1] + 4 } },
      { t: 1.75, p: { x: 0, y: 36 } },
      { t: 2.3, p: { x: A0[0], y: A0[1] + 30, lean: 0.18, lit: 0 } },
      { t: 3.6, p: { ...HOLLOW_IDLE, x: A0[0] - 10, y: A0[1] + 12, face: ang } },
    ] },
    hunter: [{ t: 0, at: [10, 6], look: -Math.PI / 2 }, { t: 0.62, dash: [40, -150] }],
    marks: [{ t0: 0.4, t1: 1.2, s: { k: 'lane', x: A0[0], y: A0[1], ang, len: Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), w: 60 } }],
    ev: [
      [0, S => TwR.tie(S, 0.12, 1)],
      [0.4, S => { S.rope.set({ slack: 0.006 }); S.rope.litGo = 1; }],
      [1.75, S => { TwFX.star(...twXY(S, 0, 0), 50, 1.1, 0.3); TwFX.sparks(...twXY(S, 0, 0), 50, 10); FX.dust(...twXY(S, 0, -30), 8); FX.dust(...twXY(S, 0, 30), 8); Cam.shake(3, 0.2); }],
      [2.4, S => { S.rope.set({ slack: 0.25 }); S.rope.litGo = 0; }],
    ],
  });
}

// ======================================================================== Stripes (Act II, their big set piece)
// They take opposite sides of the yard and turn the rope between them in great slow loops; each comes down with a
// crack. Four full-width stripes march across the yard toward you; step into the one that has just landed.
{
  const XW = 480, Y0 = -250, STEP = 120, T0 = 1.0, PER = 0.8, N = 4;
  const slam = i => T0 + PER * (i + 1);         // when stripe i lands
  const yAt = t => Y0 + STEP * clamp((t - T0) / PER - 0.15, 0, N - 1);   // the line they stand on (they walk it forward)
  const keysFor = (who, x) => {
    const K = [{ t: 0, p: { ...(who === 'hale' ? HALE_IDLE : HOLLOW_IDLE), x, y: Y0, face: Math.PI / 2, lit: 0 } }];
    for (let t = 0.6; t <= slam(N - 1) + 0.01; t += 0.1) {
      const th = (t - T0) / PER * TAU, up = Math.sin(th), fw = Math.cos(th);
      // turning the rope with both hands, the whole body in it
      K.push({ t: +t.toFixed(2), p: { x, y: yAt(t), lit: 1, crouch: 6 + Math.max(0, -up) * 6, lean: 0.12 + fw * 0.12, twist: (who === 'hale' ? -1 : 1) * 0.2 * up,
        hR: { f: 12 + fw * 8, s: 4, u: -6 + up * 12 }, hL: { f: 12 + fw * 8, s: -4, u: -8 + up * 12 }, ...(who === 'hale' ? { wy: Math.PI - 0.5, wp: 0.2 } : {}) } });
    }
    K.push({ t: slam(N - 1) + 0.6, p: { crouch: 8, lean: 0.2, lit: 0 } });
    K.push({ t: slam(N - 1) + 1.8, p: { ...(who === 'hale' ? HALE_IDLE : HOLLOW_IDLE), x, y: yAt(9), face: Math.PI / 2 } });
    return K;
  };
  const marks = [];
  for (let i = 0; i < N; i++) {
    const s = { k: 'lane', x: -XW, y: Y0 + STEP * i, ang: 0, len: XW * 2, w: 64 };
    marks.push({ t0: slam(i) - PER, t1: slam(i), s });
    if (i < N - 1) marks.push({ t0: slam(i) - PER, t1: slam(i), s: { ...s, y: Y0 + STEP * (i + 1) }, style: 'next' });
  }
  twScene('stripes', {
    name: 'Stripes', act: 'II', dur: slam(N - 1) + 1.9, cam: [0, -20], zoom: 0.95,
    line: 'Four full-width stripes, 0.8 s apart, march across the yard toward you. Step into the stripe that has just landed.',
    hale: { keys: keysFor('hale', -XW) },
    hollow: { keys: keysFor('hollow', XW) },
    hunter: [{ t: 0, at: [30, 150], look: -Math.PI / 2 }, { t: slam(2) + 0.04, dash: [40, Y0 + STEP * 2] }],
    marks,
    start: S => {
      // the rope, laid by the turning: a great loop over and down onto the line they stand on
      S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.hand(S, 'hale', 'L'), hook: false, fresh: true, slack: 0.3 });
    },
    ev: [
      [T0 - 0.4, S => { S.rope.litGo = 1; S.rope.script = k => {
        const a = S.rope.A(), b = S.rope.B(), t = TwScene.t, th = (t - T0) / PER * TAU, d = Math.sin(Math.PI * k), amp = t < T0 ? 0 : 150;
        return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) + d * Math.cos(th - Math.PI / 2) * amp * 0.9, u: lerp(a.u, b.u, k) + d * (Math.sin(th - Math.PI / 2) * amp - (t < T0 ? 40 : 0)) };
      }; }],
      ...Array.from({ length: N }, (_, i) => [slam(i), S => {
        const y = S.mid.y + Y0 + STEP * i;
        // a wall of grit thrown up the whole width, both ways off the line, and chips where it bites hardest
        for (let x = -XW + 30; x < XW; x += 45) { FX.dust(S.mid.x + x, y - 4, 3, -Math.PI / 2, { speed: 120, size: 9, up: 100, life: 0.8 }); FX.dust(S.mid.x + x, y + 4, 3, Math.PI / 2, { speed: 120, size: 9, up: 100, life: 0.8 }); }
        for (let x = -XW + 70; x < XW; x += 90) { TwFX.chips(S.mid.x + x, y, 2, 5, TW_CHIPS); TwFX.rubble(S.mid.x + x, y, 26, 2); }
        for (let x = -XW + 80; x < XW - 80; x += 150) TwFX.split({ x: S.mid.x + x, y: y + rand(-6, 6) }, { x: S.mid.x + x + rand(50, 90), y: y + rand(-6, 6) }, 2);
        TwFX.star(S.mid.x + (i % 2 ? 90 : -90), y, 6, 1.3, 0); TwFX.star(S.mid.x + (i % 2 ? -260 : 260), y, 6, 0.8, 0.5);
        FX.ring(S.mid.x, y, 10, 70, '#e9e2d4', 0.3, 3); Cam.shake(4, 0.24);
        // the rope's whole length slapping down, in Hollow's colour: stings and a running line of embers along it
        for (let x = -XW + 60; x < XW; x += 120) { const px = S.mid.x + x + rand(-20, 20); FX.bitBurst(px, y, 3, twN(4), { cols: TW_FIBRE, speed: 110, up: 120, life: 0.6 }); TwSmash.flashes.push({ x: px, y, t: 0, life: 0.22, r: twV(16, 0.4), who: 'hollow' }); }
        TwFX.sting(S.mid.x + (i % 2 ? -150 : 150), y, 3, 1.0);
        for (let x = -XW + 20; x < XW; x += 30) TwFX.later((x + XW) / 4000, () => FX.bitBurst(S.mid.x + x, y, 3, 2, { cols: twEmbers('hollow'), speed: 60, up: 110, life: 0.55 }));
      }]),
      [slam(N - 1) + 0.05, S => { S.rope.script = null; S.rope.set({ slack: 0.15 }); S.rope.litGo = 0; }],
    ],
    // (a struck stripe is safe at once: it shows as the scar and the grit, no flat band laid over it)
  });
}

// ======================================================================== Back to Back (Act II)
// Both hit lately and standing close: they set their backs together. A full circle 280 out in two halves, 0.8 s apart:
// Hale's Mow first, then Hollow's Lash (outlined faintly until it is the one coming).
{
  const H = [26, 0], O = [-22, 2], P = [-190, 64];
  const LASH = 1.9;
  twScene('backs', {
    name: 'Back to Back', act: 'II', dur: 3.8, cam: [-10, -20], zoom: 1.0,
    line: 'They set their backs together: a full circle in two halves, Hale\'s Mow and then Hollow\'s Lash. Wait in Hollow\'s half while the Mow passes, then step across.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0] + 30, y: H[1] - 10, face: 0, lit: 0 } },
      { t: 0.3, p: { lit: 1, x: H[0], y: H[1], crouch: 4 } },
      ...HLP.mowKeys(1.1, { x: H[0], y: H[1], half: Math.PI / 2, step: 0 }),
      { t: 1.7, p: { ...HLP.sweep(-2.2, { crouch: 10, lean: 0.3, wlv: -0.6, r: 14 }), lit: 0 } },
      { t: 2.6, p: { ...HALE_IDLE, lgrab: 0 } },
      { t: 3.8, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0] - 40, y: O[1] + 10, face: Math.PI, lit: 0 } },
      { t: 0.3, p: { x: O[0], y: O[1], lit: 1, crouch: 2 } },
      { t: 1.1, p: { crouch: 4, twist: -0.3, hR: { f: 4, s: 14, u: -20 } } },
      { t: 1.65, p: { crouch: 5, twist: -0.6, lean: 0.06, hR: { f: -18, s: 14, u: -8 }, hL: { f: 8, s: -10, u: -22 }, turn: 0.3 } },
      { t: LASH, p: { twist: 0.7, lean: 0.2, crouch: 7, hR: { f: 24, s: -10, u: -4 }, turn: -0.2 } },
      { t: 2.3, p: { twist: 0.3, hR: { f: 14, s: 4, u: -24 }, lit: 0 } },
      { t: 3.8, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: 0 }, { t: 0.05, hit: 2 }, { t: 1.12, dash: [110, 74] }, { t: 1.95, hit: 3 }],
    marks: [
      { t0: 0.3, t1: 1.1, s: { k: 'cone', x: H[0], y: H[1], ang: 0, span: Math.PI, r: 210 } },
      { t0: 0.3, t1: 1.1, s: { k: 'cone', x: O[0], y: O[1], ang: Math.PI, span: Math.PI, r: 280 }, style: 'next' },
      { t0: 1.1, t1: LASH, s: { k: 'cone', x: O[0], y: O[1], ang: Math.PI, span: Math.PI, r: 280 } },
    ],
    ev: [
      [1.1, S => FX.dust(...twXY(S, H[0] + 60, H[1] - 60), 10, twAn(S, -Math.PI / 2))],
      // the lash: the rope thrown out and swept round the whole back half
      [LASH - 0.12, S => TwR.throw(S, () => {
        const k = clamp((TwScene.t - (LASH - 0.12)) / 0.26, 0, 1), a = Math.PI * 1.5 - k * Math.PI, r = 270 * Math.min(1, 0.3 + k * 2);
        return { ...twO(S, O[0] + Math.cos(a) * r, O[1] + Math.sin(a) * r), u: 16 };
      }, null, 0.02)],
      [LASH + 0.1, S => { const e = S.rope.P[S.rope.N - 1]; TwFX.star(e.x, e.y, e.u, 0.6, 1); FX.ring(e.x, e.y, 4, 30, '#e9e2d4', 0.24, 2); FX.dust(e.x, e.y, 6); }],
      [LASH + 0.16, S => S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), LASH + 0.16, 0.34, 24), slack: 0.2 })],
      [LASH + 0.52, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Relay (Act II)
// Hale hurls the axe end over end down the line to Hollow; Hollow snags the haft with the hook, lets it carry him round,
// and slings it back on a curve that ends in Hale's hands. The curve is outlined faintly while the axe is still flying.
{
  const H = [-260, -20], O = [260, 20], C = O, RR = 90, SN = [O[0] - RR, O[1]];
  const T1 = 1.0, T2 = 1.4, T3 = 1.75, T4 = 2.55;
  // the way back: an arc of a circle from below Hollow round to Hale's hands, bowing south
  const R0 = [O[0], O[1] + RR], HC = [H[0] + 22, H[1] + 6], CC = [45, -94];
  const RA = Math.hypot(R0[0] - CC[0], R0[1] - CC[1]), a0 = Math.atan2(R0[1] - CC[1], R0[0] - CC[0]), a1 = Math.atan2(HC[1] - CC[1], HC[0] - CC[0]);
  const spinIn = (dx, dy, s) => { const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, c = Math.cos(s), n = Math.sin(s);
    return { w: { x: ux * c, y: uy * c, u: n }, e: { x: -ux * n, y: -uy * n, u: c } }; };
  let rel = null;   // the axe as it left his hand
  const blend = (a, b, k) => { const m = (p, q) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), u: lerp(p.u, q.u, k) }), n = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    return { ...m(a, b), w: n(m(a.w, b.w)), e: n(m(a.e, b.e)) }; };
  const axeAt = (S, t) => {
    const M = S.mid;
    if (t < T1 || t > T4) return null;
    if (t < T2) {   // end over end down the line (out of his hand: the first tenth of a second eases from the grip)
      const k = (t - T1) / (T2 - T1), x = lerp(H[0] - 8, SN[0], k), y = lerp(H[1] + 14, SN[1], k), u = lerp(52, 40, k) + Math.sin(Math.PI * k) * 26;
      const q = { x: M.x + x, y: M.y + y, u, ...spinIn(1, 0.08, -(t - T1) * TAU * 2.6) };
      return rel && t < T1 + 0.12 ? blend(rel, q, smooth((t - T1) / 0.12)) : q;
    }
    if (t < T3) {   // on the hook, carried round him three quarters of a turn
      const a = Math.PI + (t - T2) / (T3 - T2) * Math.PI * 1.5;
      return { x: M.x + C[0] + Math.cos(a) * RR, y: M.y + C[1] + Math.sin(a) * RR, u: 40, w: { x: Math.cos(a), y: Math.sin(a), u: 0 }, e: { x: -Math.sin(a), y: Math.cos(a), u: 0 } };
    }
    // slung back along the arc
    const k = (t - T3) / (T4 - T3), a = lerp(a0, a1, k), x = CC[0] + Math.cos(a) * RA, y = CC[1] + Math.sin(a) * RA;
    return { x: M.x + x, y: M.y + y, u: 40 + Math.sin(Math.PI * k) * 18 + k * 8, ...spinIn(-Math.sin(a), Math.cos(a), -(t - T3) * TAU * 2.2) };
  };
  const hf = twFace(H, O);
  twScene('relay', {
    name: 'Relay', act: 'II', dur: 3.6, cam: [0, -10], zoom: 1.0,
    line: 'Hale throws the axe down the line; Hollow hooks it, swings round and slings it back on a curve. Off the line, then off the curve. Hale is bare-handed while it flies.',
    things: S => [new TwFlyAxe(t => axeAt(S, t))],
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: hf, lit: 0 } },
      // side-on, the axe drawn back one-handed like a stone about to be thrown
      { t: 0.35, p: { lit: 1, twist: -0.5, turn: 0.4, crouch: 5, shift: 1.6, hR: { f: 0, s: 16, u: 6 }, hL: { f: 18, s: -6, u: 2 }, wy: Math.PI - 0.5, wp: 0.4, lgrab: 0 } },
      { t: 0.84, p: { twist: -0.8, turn: 0.5, crouch: 7, shift: 2.2, lean: -0.06, hR: { f: -14, s: 16, u: 8 }, hL: { f: 20, s: -4, u: 6 }, wy: Math.PI, wp: 0.3 } },
      { t: T1, p: { twist: 0.5, turn: -0.1, crouch: 8, shift: -1, lean: 0.3, hR: { f: 26, s: 2, u: 4 }, hL: { f: 4, s: -14, u: -16 }, wy: 0, wp: 0.3 } },
      // bare-handed
      { t: 1.4, p: { twist: 0.1, crouch: 6, lean: 0.12, shift: 0, hR: { f: 12, s: 12, u: -14 }, hL: { f: 14, s: -8, u: -10 }, lit: 0 } },
      { t: 2.0, p: { twist: -0.5, turn: 0.3, hR: { f: 2, s: 22, u: -4 } } },
      // Bare Hand: a backhand across, at full stretch
      { t: 2.12, p: { twist: 0.1, lean: 0.18, hR: { f: 28, s: 6, u: -2 }, lit: 1 } },
      { t: 2.2, p: { twist: 0.6, lean: 0.2, turn: -0.2, hR: { f: 20, s: -22, u: -2 } } },
      // and the catch
      { t: T4 - 0.15, p: { twist: -0.2, lean: 0.04, face: hf + 0.6, hR: { f: 14, s: 16, u: 8 }, hL: { f: 12, s: -4, u: -6 } } },
      { t: T4, p: { hR: { f: 12, s: 14, u: 4 }, wy: Math.PI / 2, wp: 1.0, gk: 0.1, lit: 0 } },
      { t: 3.4, p: { ...HALE_IDLE, face: hf } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: Math.PI + hf, lit: 0 } },
      { t: 0.3, p: { lit: 1, ...HOP.loopA } }, { t: 0.62, p: { ...HOP.loopB } }, { t: 0.92, p: { ...HOP.loopA } },
      { t: 1.18, p: { ...HOP.release } },
      // carried round by the axe's weight, leaning out against it
      { t: T2, p: { face: Math.PI, lean: -0.12, crouch: 8, hR: { f: 22, s: 4, u: -6 }, hL: { f: 6, s: -10, u: -20 } } },
      { t: T2 + 0.117, p: { face: Math.PI * 1.5 } }, { t: T2 + 0.233, p: { face: Math.PI * 2 } },
      { t: T3, p: { face: Math.PI * 2.5, twist: 0.5, lean: 0.2, hR: { f: 26, s: -4, u: -2 } } },
      { t: 2.1, p: { face: Math.PI + hf - 0.4, twist: 0.1, lean: 0.06, hR: { f: 12, s: 6, u: -24 }, lit: 0 } },
      { t: 3.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [30, 10], look: Math.PI / 2 }, { t: 0.62, dash: [30, -150] }, { t: 1.3, run: [-190, -90] }, { t: 1.75, hit: 2 }, { t: 2.12, dash: [-120, -230] }],
    marks: [
      { t0: 0.35, t1: T1, s: { k: 'lane', x: H[0], y: H[1], to: [O[0], O[1]], w: 54 } },
      { t0: 0.8, t1: T3, s: { k: 'band', x: CC[0], y: CC[1], ang: (a0 + a1) / 2, span: a1 - a0, r0: RA - 30, r: RA + 30 }, style: 'next' },
      { t0: T3, t1: T4, s: { k: 'band', x: CC[0], y: CC[1], ang: (a0 + a1) / 2, span: a1 - a0, r0: RA - 30, r: RA + 30 } },
      { t0: 1.9, t1: 2.16, s: { k: 'cone', x: H[0], y: H[1], ang: hf - 0.2, span: 1.9, r: 75 } },
    ],
    ev: [
      [T1, S => { const X = S.hale.rig.J.axe, L = 84 * TW_LOOK.axe * AU; rel = X && { x: X.b.x + X.w.x * L * 0.62, y: X.b.y + X.w.y * L * 0.62, u: X.b.u + X.w.u * L * 0.62, w: X.w, e: X.e }; S.hale.rig.noAxe = true; }],
      [1.18, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.at(S, SN[0], SN[1], 40), 1.18, T2 - 1.18, 8), null, 0.04)],
      [T2, S => { S.rope.set({ B: () => { const q = axeAt(S, TwScene.t); return q ? { x: q.x - q.w.x * 20, y: q.y - q.w.y * 20, u: q.u } : TwR.hand(S, 'hollow', 'R')(); }, slack: 0.01 }); S.rope.litGo = 1; TwFX.bite({ ...twO(S, SN[0], SN[1]), u: 40 }); }],
      [T3, S => { S.rope.litGo = 0; S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), T3, 0.3, 10), slack: 0.2 }); }],
      [T3 + 0.32, S => TwR.home(S)],
      [T4, S => { const q = axeAt(S, T4 - 1e-4), L = 84 * TW_LOOK.axe * AU; if (q) S.hale.rig.axeFrom = { b: { x: q.x - q.w.x * L * 0.62, y: q.y - q.w.y * L * 0.62, u: q.u - q.w.u * L * 0.62 }, w: q.w, e: q.e, k: 1 };
        S.hale.rig.noAxe = false; const h = TwR.hand(S, 'hale', 'R')(); TwFX.star(h.x, h.y, h.u, 0.7, 0.2); TwFX.sparks(h.x, h.y, h.u, 6); Cam.shake(2.5, 0.18); }],
    ],
  });
}

// ======================================================================== Long Swing (Act II)
// Hale heaves the axe straight up into the air. Hollow, from where he stands, throws the hook and snags its haft at the
// top of its flight, yanks, and leaps into the middle of the yard while it falls; landing, he swings it round himself
// on the rope, the head skimming the stones and the rope held high over his head. It goes out wide, then closes in on
// Hollow turn by turn, faster as it tightens, so the safe middle shrinks under you and you must slip out over the line
// just after the head goes by. Out there Hale stalks round the ring, keeping just clear of it, bare-handed, waiting for
// you to come out. Then the swing slows, the axe drops onto the stones and Hollow hauls it in along a straight line
// (step off it), and flicks it out to Hale.
// (Hale can't wait in the middle: the rope runs down from Hollow's hand to the axe on the stones, through his head)
{
  // (the middle of the swing sits a little north of the yard's middle, so its ring stays clear of the south wall)
  const C = [0, -50], H = [-250, 10], O0 = [200, -130], HU = [-90, -10];   // (HU: where the hunter comes in)
  const AP = [H[0] + 36, H[1] - 14], UP = 300;                                    // the top of the axe's flight, above Hale
  const T1 = 0.92, TR = 1.22, TC = 1.62, TJ = 1.86, TL = 2.4, TOUT = 2.75, TSLOW = 5.15, TD = 6.0, TH = 6.62, TF = 7.22;
  const A0 = Math.atan2(AP[1] - C[1], AP[0] - C[0]), RC = Math.hypot(AP[0] - C[0], AP[1] - C[1]);
  const RA = 315, RB = 180, AEND = Math.PI / 4, TH0 = AEND - A0 + 4 * TAU;       // (out to RA, closing to RB; three and two thirds turns)
  const IN = 65, OUT = 80;                                                         // the deadly ring round the head's path: the haft inside, the head and its wobble outside
  // how far out the head runs: paid out to RA by TOUT, then closing in on them until the swing slows
  const rAt = t => t < TOUT ? lerp(RC, RA, smooth(clamp((t - TC) / (TOUT - TC), 0, 1))) : lerp(RA, RB, smooth(clamp((t - TOUT) / (TSLOW - TOUT), 0, 1)));
  const ring = t => { const r = rAt(Math.max(t, TOUT)); return { k: 'band', x: C[0], y: C[1], ang: 0, span: TAU, r0: r - IN, r: r + OUT }; };
  const pol = (a, r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
  const D = [C[0] + Math.cos(AEND) * RB, C[1] + Math.sin(AEND) * RB], HOME = [C[0] + Math.cos(AEND) * 46, C[1] + Math.sin(AEND) * 46];
  const AXL = () => 84 * TW_LOOK.axe * AU;
  // how far round it has gone: slow off the catch, then the head keeps its speed as the circle tightens (so it turns
  // faster and faster as it closes in), slowing to a crawl as it drops
  const NA = 600, ANG = (() => {
    const v = t => (t < TC + 0.95 ? lerp(0.12, 1, smooth((t - TC) / 0.95)) : t > TSLOW ? lerp(1, 0.18, smooth((t - TSLOW) / (TD - TSLOW))) : 1) / rAt(t);
    const out = [0]; let s = 0; for (let i = 1; i <= NA; i++) { s += v(TC + (i - 0.5) / NA * (TD - TC)); out.push(s); }
    return out.map(x => A0 + x / s * TH0);
  })();
  const angAt = t => { const k = clamp((t - TC) / (TD - TC), 0, 1) * NA, i = Math.min(NA - 1, Math.floor(k)); return lerp(ANG[i], ANG[i + 1], k - i); };
  const spinIn = (dx, dy, s) => { const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, c = Math.cos(s), n = Math.sin(s);
    return { w: { x: ux * c, y: uy * c, u: n }, e: { x: -ux * n, y: -uy * n, u: c } }; };
  const blend = (a, b, k) => { const m = (p, q) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), u: lerp(p.u, q.u, k) }), n = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
    return { ...m(a, b), w: n(m(a.w, b.w)), e: n(m(a.e, b.e)) }; };
  let rel = null;   // the axe as it left Hale's hand
  // the axe, by its middle, its haft (w, butt to head) and its edge (e)
  // straight up: even sideways drift, rising slower and slower to a stop at the top, turning end over end at a steady rate
  const toss = (S, t) => {
    const M = S.mid, k = clamp((t - T1) / (TC - T1), 0, 1), p0 = rel || { x: M.x + H[0] + 12, y: M.y + H[1] - 2, u: 120 };
    const q = { x: lerp(p0.x, M.x + AP[0], k), y: lerp(p0.y, M.y + AP[1], k), u: lerp(p0.u, UP, 1 - (1 - k) * (1 - k)),
      ...spinIn(C[0] - H[0], C[1] - H[1], Math.PI / 2 + (Math.PI / 2 + TAU) * k) };
    return rel && t < T1 + 0.12 ? blend(rel, q, smooth((t - T1) / 0.12)) : q;
  };
  // round the middle: from where it was caught (high over Hale), swooping down to skim the stones while Hollow leaps in
  const swing = (S, t) => {
    const M = S.mid, a = angAt(t), go = smooth(clamp((t - TC) / (TOUT - TC), 0, 1)), slow = smooth(clamp((t - TSLOW) / (TD - TSLOW), 0, 1));
    const drop = smooth(clamp((t - TC) / (TL + 0.25 - TC), 0, 1));
    const r = rAt(t) + go * (1 - slow) * 20 * Math.sin(a * 3 + 0.4);
    const u = lerp(UP, 15 + 7 * Math.sin(a * 2 + 1), drop) * (1 - slow) + 3 * slow;
    const c = Math.cos(a), n = Math.sin(a), wl = Math.hypot(1, 0.1);
    return { x: M.x + C[0] + c * r, y: M.y + C[1] + n * r, u, w: { x: c / wl, y: n / wl, u: -0.1 / wl }, e: { x: -n, y: c, u: 0 } };
  };
  const haul = (S, t) => {
    const M = S.mid, k = clamp((t - TD) / (TH - TD), 0, 1), kk = k * k * (3 - 2 * k), c = Math.cos(AEND), n = Math.sin(AEND);
    return { x: M.x + lerp(D[0], HOME[0], kk), y: M.y + lerp(D[1], HOME[1], kk), u: 3, w: { x: c, y: n, u: 0 }, e: { x: -n, y: c, u: 0 } };
  };
  const flick = (S, t) => {
    const k = clamp((t - TH) / (TF - TH), 0, 1), h = TwR.hand(S, 'hale', 'R')(), M = S.mid;
    const a = { x: M.x + HOME[0], y: M.y + HOME[1] };
    const q = { x: lerp(a.x, h.x, k), y: lerp(a.y, h.y, k), u: lerp(3, h.u, k) + Math.sin(Math.PI * k) * 110, ...spinIn(HF[0] - HOME[0], HF[1] - HOME[1], -k * Math.PI * 1.25) };
    return t < TH + 0.12 ? blend(haul(S, TH), q, smooth((t - TH) / 0.12)) : q;
  };
  const axeAt = (S, t) => {
    if (t < T1 || t > TF) return null;
    if (t < TC) return toss(S, t);
    if (t < TD) return t < TC + 0.2 ? blend(toss(S, TC), swing(S, t), smooth((t - TC) / 0.2)) : swing(S, t);
    if (t < TH) return haul(S, t);
    return flick(S, t);
  };
  // where the hook has hold of the haft: a little up from the butt (so the head flies outermost)
  const bite = q => { const L = AXL(); return { x: q.x - q.w.x * L * 0.5, y: q.y - q.w.y * L * 0.5, u: q.u - q.w.u * L * 0.5 }; };
  const head = q => { const L = AXL(); return { x: q.x + q.w.x * L * 0.34, y: q.y + q.w.y * L * 0.34, u: q.u + q.w.u * L * 0.34 }; };
  const hf = twFace(H, C), fo = twFace(O0, AP);
  // Hollow, turning with it once he has landed: he faces the axe and leans back against its pull, the rope held up over
  // his head so it runs over his brother
  const spinKeys = [];
  for (let t = TL + 0.3; t < TD - 0.01; t += 0.05) {
    const sp = Math.min(1, clamp((t - TL) / 0.5, 0, 1)) * (1 - smooth(clamp((t - TSLOW) / (TD - TSLOW), 0, 1)) * 0.7);
    spinKeys.push({ t, p: { face: angAt(t) - 0.12, lean: -0.08 - 0.22 * sp, crouch: 6 + 4 * sp, twist: 0.1, head: -0.1 * sp, hR: { f: 8, s: 3, u: 36 }, hL: { f: 11, s: -2, u: 5 } } });
  }
  // the leap into the middle, turning in the air as the axe comes round
  const at = k => ({ x: lerp(O0[0], C[0], k), y: lerp(O0[1], C[1], k) });
  const fa = t => angAt(t) - 0.12;
  // when the head goes by angle a: past(a, t) is how far it has gone round beyond a (0 to a whole turn)
  const past = (a, t) => ((angAt(t) - a) % TAU + TAU) % TAU;
  const when = (a, t0, t1, d0, d1) => { for (let t = t0; t < t1; t += 1 / 120) { const d = past(a, t); if (d > d0 && d < d1) return t; } return t0; };
  const gap = OUT + 30;                                                            // how far clear of the head Hale keeps
  const AH = 3.4, HW = pol(AH, RA + gap);
  // 1. the grab: right behind the head as it goes by him, Hale lunges in across its path and grabs at you inside the
  //    ring, then backs out before it comes round again (he knows its rhythm)
  const AG = 3.8, TG = when(AG, 3.3, 4.2, 0.15, 0.4), TNG = when(AG, TG + 0.3, 5.5, 0, 0.12);
  const GO = pol(AG, rAt(TG) + gap), GI = pol(AG, rAt(TG + 0.36) - 34), GC = pol(AG, rAt(TG + 0.36) - 34 - 58);
  const TGB = Math.min(TNG - 0.14, TG + 0.95), GB = pol(AG, rAt(TGB) + gap - 8);
  const FG = twFace(GO, C);
  // 2. the barge: you slip out over the line just after the head goes by, a little way round from him, and he charges
  //    along the edge of the ring to knock you into it, stopping dead at its edge as it sweeps past his face
  const PHI = AG - 0.45;
  const TOFF = when(PHI, TNG - 0.05, 5.1, 0.4, 0.65), HX = pol(PHI, rAt(TOFF) - IN - 14);
  const OFF = pol(PHI, rAt(TOFF) + OUT + 30), ESC = pol(PHI - 0.32, rAt(TOFF) + OUT + 95);
  const BO = GB, BD = (() => { const dx = OFF[0] - BO[0], dy = OFF[1] - BO[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
  const TBG = TOFF + 0.36, TBS = TOFF + 0.58, SP = [OFF[0] + BD[0] * 20, OFF[1] + BD[1] * 20], LE = [OFF[0] + BD[0] * 72, OFF[1] + BD[1] * 72];
  const TNB = when(Math.atan2(SP[1] - C[1], SP[0] - C[0]), TBS - 0.4, 5.8, 0, 0.12), FB = twFace(BO, OFF);
  const HF = pol(Math.atan2(SP[1] - C[1], SP[0] - C[0]), RB + gap);
  // 3. caught (the scene 'longswingcaught'): he hoists you up as he backs out, and throws you down in the head's path
  //    a little way on round from him, just before it comes round (it passes him first, once he is out); it hits you
//    and knocks you flying on round and out of the ring, away from him
  const TCA = TG + 0.36, TREL = TG + 0.72, TLAND = TREL + 0.22;
  const AT = AG + 0.3, THIT = when(AT, TLAND, TNG + 0.4, 0, 0.1), TT = pol(AT, rAt(THIT) + 18);
  const HT = pol(AG, rAt(TREL) + 45), FT = twFace(HT, TT);
  const TGC = Math.max(TGB, TNG - 0.05), GBC = pol(AG, rAt(TGC) + gap - 8);   // (after the throw: out with every moment the head allows)
  const KD = (() => { const tx = -Math.sin(AT), ty = Math.cos(AT), ox = Math.cos(AT), oy = Math.sin(AT), x = tx * 0.8 + ox * 0.45, y = ty * 0.8 + oy * 0.45, l = Math.hypot(x, y); return [x / l, y / l]; })();
  const TK = [TT[0] + KD[0] * 190, TT[1] + KD[1] * 190];
  let relP = null;   // where the hunter left his hands
  // held overhead he lies across Hale's hands on his back (his own body turned over, as when knocked down); thrown, he
  // turns over in the air and comes down on his feet, staggering, in the head's way; the head's hit throws him for real
  // (the game's knockdown: the flight, the fall, lying, getting up)
  const onBack = S => -(Math.cos(G.player.thU) < 0 ? -1 : 1) * Math.PI / 2;
  const carry = (S, t) => {
    const M = S.mid, R0 = onBack(S);
    if (t < TREL) {
      const a = TwR.hand(S, 'hale', 'R')(), b = TwR.hand(S, 'hale', 'L')(), k = smooth(clamp((t - TCA) / 0.18, 0, 1));
      relP = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: Math.max(0, (a.u + b.u) / 2 - 38 * (1 - k) - 14 * k) };
      // (drawn in front of him, not hidden behind his back: a little nearer the viewer, and raised just as much, so
      // on the screen he stays in his hands)
      relP.dy = Math.max(0, S.hale.y + 6 - relP.y);
      return { x: relP.x, y: relP.y + relP.dy, z: relP.z + relP.dy * TILT, hurt: 1, pose: k < 0.5 ? 'hurt' : 'flat', roll: R0 * 0.92 * k };
    }
    if (t < TLAND) {
      const k = (t - TREL) / (TLAND - TREL);
      const dy = relP.dy * (1 - smooth(clamp(k / 0.4, 0, 1)));
      return { x: lerp(relP.x, M.x + TT[0], k), y: lerp(relP.y, M.y + TT[1], k) + dy, z: lerp(relP.z, 0, k) + Math.sin(Math.PI * k) * 26 + dy * TILT, hurt: 1, pose: k < 0.55 ? 'thrown' : 'reel', roll: R0 * 0.92 * (1 - smooth(k)) };
    }
    if (t < THIT) return { x: M.x + TT[0], y: M.y + TT[1], z: 0, hurt: 1, pose: 'reel', roll: 0 };
    return null;
  };
  // stalking round the ring, just clear of it: from the throw to the grab, and from the grab to the barge
  const stalk = (t0, t1, a0, a1, p0, p1) => { const out = []; for (let t = t0 + 0.25; t < t1 - 0.12; t += 0.25) { const k = smooth((t - t0) / (t1 - t0)), q = pol(lerp(a0, a1, k), rAt(t) + lerp(p0, p1, k)); out.push({ t, p: { x: q[0], y: q[1], face: twFace(q, C) } }); } return out; };
  for (const caught of [false, true]) twScene(caught ? 'longswingcaught' : 'longswing', {
    name: caught ? 'Long Swing (caught)' : 'Long Swing', act: 'II', dur: 8.2, cam: [0, -30], zoom: 0.62,
    line: 'Hale throws the axe straight up; Hollow hooks it at the top, leaps into the middle and swings it round on the rope, closing in on them turn by turn. Get in close, mind Hale, then slip out over the line just after the head goes by, and step off the line as it is hauled in.',
    things: S => [new TwFlyAxe(t => axeAt(S, t))],
    start() { rel = null; relP = null; },
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: hf, lit: 0 } },
      // the axe up behind his head in both hands, a deep dip ...
      { t: 0.3, p: { lit: 1, crouch: 6, lean: 0.1, hR: { f: 10, s: 10, u: -4 }, hL: { f: 12, s: -4, u: -6 }, lgrab: 1, lhaft: 0.42 } },
      { t: 0.62, p: { ...HLP.dropUp, lgrab: 1, lhaft: 0.42, crouch: 13, lean: 0.16, head: 0.04, shrug: 1.1 } },
      // ... and up off his heels, heaving it straight up over his head
      { t: 0.8, p: { crouch: 4, lean: -0.06, head: -0.22, shrug: 1.4, hR: { f: 4, s: 5, u: 26 }, hL: { f: 5, s: -3, u: 23 }, wy: Math.PI, wp: 1.35 } },
      { t: T1, p: { crouch: 0, lean: -0.22, head: -0.42, shrug: 1.5, hR: { f: 6, s: 4, u: 32 }, hL: { f: 6, s: -3, u: 30 }, wy: Math.PI, wp: 1.5, lgrab: 0 } },
      { t: 1.18, p: { crouch: 3, lean: -0.1, head: -0.36, shrug: 0.6, hR: { f: 12, s: 12, u: -8 }, hL: { f: 12, s: -9, u: -9 }, lit: 0 } },
      // out past the ring, bare-handed, before it is deadly
      { t: 1.4, p: { x: H[0] - 6, y: H[1] + 2, head: 0 } },
      { t: 2.6, p: { x: HW[0], y: HW[1], face: twFace(HW, C), crouch: 6, lean: 0.12, hR: { f: 10, s: 11, u: -8 }, hL: { f: 12, s: -9, u: -9 } } },
      // round it as it closes in, keeping just clear of it
      ...stalk(2.6, TG - 0.1, AH, AG, gap, gap),
      { t: TG - 0.1, p: { x: GO[0], y: GO[1], face: FG, crouch: 6, lean: 0.12 } },
      // the head goes by: in behind it, arms wide, and a grab at full stretch
      { t: TG + 0.1, p: { lit: 1, crouch: 12, lean: 0.3, head: 0.1, shrug: 0.5, hR: { f: 6, s: 22, u: -2 }, hL: { f: 6, s: -22, u: -2 } } },
      { t: TG + 0.36, p: { x: GI[0], y: GI[1], crouch: 10, lean: 0.55, head: 0.2, shrug: 0.2, hR: { f: 36, s: 9, u: -6 }, hL: { f: 36, s: -9, u: -6 } } },
      ...(caught ? [
        // got you: up off your feet as he backs out across its path ...
        { t: TG + 0.52, p: { x: lerp(GI[0], HT[0], 0.45), y: lerp(GI[1], HT[1], 0.45), crouch: 6, lean: -0.12, head: -0.15, shrug: 1.2, hR: { f: 20, s: 6, u: 16 }, hL: { f: 20, s: -6, u: 16 } } },
        { t: TG + 0.62, p: { face: FT - 0.5, twist: -0.5, turn: -0.3, crouch: 8, lean: -0.18, hR: { f: 16, s: 8, u: 20 }, hL: { f: 18, s: -4, u: 20 } } },
        // ... and down into the way it is coming
        { t: TREL, p: { x: HT[0], y: HT[1], face: FT, twist: 0.45, turn: 0.2, crouch: 12, lean: 0.42, head: 0.2, shrug: 0.4, hR: { f: 34, s: 6, u: -12 }, hL: { f: 34, s: -6, u: -12 } } },
        { t: TREL + 0.12, p: { twist: 0.25, lean: 0.28, hR: { f: 24, s: 9, u: -10 }, hL: { f: 24, s: -8, u: -10 } } },
        { t: TGC, p: { x: GBC[0], y: GBC[1], face: FG, twist: 0, turn: 0, crouch: 6, lean: 0.12, head: 0, shrug: 0, hR: { f: 12, s: 12, u: -8 }, hL: { f: 12, s: -10, u: -9 } } },
        // he watches it land
        { t: THIT + 0.3, p: { face: twFace(GBC, TK), lean: 0.05, head: -0.05, lit: 0 } },
      ] : [
        { t: TG + 0.46, p: { crouch: 9, lean: 0.48, hR: { f: 30, s: 3, u: -8 }, hL: { f: 30, s: -3, u: -8 } } },
        // and back out before it comes round again
        { t: TG + 0.6, p: { crouch: 8, lean: 0.1, head: 0, hR: { f: 12, s: 12, u: -8 }, hL: { f: 12, s: -10, u: -9 } } },
        { t: TGB, p: { x: GB[0], y: GB[1], face: FG, crouch: 6, lean: 0.12, lit: 0 } },
        { t: TOFF - 0.05, p: { x: BO[0], y: BO[1], face: FB } },
        // you come out: the left shoulder down, and the charge
        { t: TOFF + 0.18, p: { lit: 1, face: FB, crouch: 12, lean: 0.36, twist: 0.5, turn: -0.3, head: 0.1, shrug: 0.9, hR: { f: 4, s: 12, u: -20 }, hL: { f: 10, s: -8, u: -6 } } },
        { t: TBG, p: { x: BO[0], y: BO[1], crouch: 13, lean: 0.42, twist: 0.6, turn: -0.35 } },
        { t: TBS - 0.08, p: { x: lerp(BO[0], SP[0], 0.86), y: lerp(BO[1], SP[1], 0.86), crouch: 8, lean: 0.5, twist: 0.55 } },
        // dug in at the edge: heels down, leaning back as it sweeps past his face
        { t: TBS, p: { x: SP[0], y: SP[1], crouch: 14, lean: -0.22, twist: 0.2, turn: 0, head: -0.25, shrug: 1.2, gnd: [[-14, 10, 0], [16, -10, 0]], hR: { f: 14, s: 16, u: 4 }, hL: { f: 14, s: -16, u: 4 } } },
        { t: Math.max(TBS + 0.2, TNB + 0.12), p: { crouch: 12, lean: -0.3, head: -0.32, shrug: 1.4 } },
        { t: Math.max(TBS + 0.6, TNB + 0.5), p: { gnd: null, crouch: 6, lean: 0.12, twist: 0, head: 0, shrug: 0, hR: { f: 10, s: 11, u: -8 }, hL: { f: 12, s: -9, u: -9 }, lit: 0 } },
      ]),
      { t: 6.0, p: { x: HF[0], y: HF[1], face: twFace(HF, C) } },
      { t: 6.7, p: { face: twFace(HF, HOME), hR: { f: 10, s: 11, u: -8 } } },
      { t: TF - 0.18, p: { twist: -0.2, lean: 0.04, hR: { f: 14, s: 16, u: 8 }, hL: { f: 12, s: -4, u: -6 } } },
      { t: TF, p: { hR: { f: 12, s: 14, u: 4 }, wy: Math.PI / 2, wp: 1.0, gk: 0.1 } },
      { t: 8.2, p: { ...HALE_IDLE, face: twFace(HF, HOME) } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O0[0], y: O0[1], face: fo, lit: 0 } },
      { t: 0.25, p: { ...HOP.loopA, lit: 1, face: fo } }, { t: 0.55, p: { ...HOP.loopB } }, { t: 0.85, p: { ...HOP.loopA } }, { t: 1.05, p: { ...HOP.loopB } },
      // the hook thrown up at the rising axe
      { t: TR, p: { ...HOP.release, face: fo - 0.1, hR: { f: 22, s: 4, u: 18 } } },
      // caught: the rope snaps tight, and he yanks it
      { t: TC, p: { face: fo, lean: -0.2, crouch: 8, twist: 0.1, head: -0.12, hR: { f: 14, s: 4, u: 20 }, hL: { f: 11, s: -2, u: 5 } } },
      { t: TC + 0.14, p: { lean: -0.34, crouch: 10, hR: { f: 4, s: 6, u: 4 }, hL: { f: 8, s: -4, u: -6 } } },
      // down, and up off both feet into the middle
      { t: TJ, p: { face: fa(TJ), crouch: 16, lean: 0.32, head: 0.1, hR: { f: 10, s: 6, u: 10 }, hL: { f: 6, s: -8, u: -18 } } },
      { t: 1.94, p: { ...at(0.1), z: 16, face: fa(1.94), crouch: 4, lean: 0.2, head: 0, legs: [[-8, 5, -34], [-14, -5, -30]], hR: { f: 12, s: 5, u: 20 }, hL: { f: 6, s: -10, u: -10 } } },
      { t: 2.14, p: { ...at(0.58), z: 64, face: fa(2.14), crouch: 0, lean: 0.04, legs: [[6, 5, -26], [-4, -5, -24]], hR: { f: 14, s: 4, u: 22 }, hL: { f: 8, s: -10, u: -4 } } },
      { t: 2.34, p: { ...at(0.94), z: 14, face: fa(2.34), lean: -0.06, legs: [[-10, 8, -36], [8, -8, -34]] } },
      { t: TL, p: { x: C[0], y: C[1], z: 0, legs: null, face: fa(TL), crouch: 18, lean: 0.3, head: 0.2, gnd: [[-12, 8, 0], [10, -8, 0]], hR: { f: 14, s: 4, u: 12 }, hL: { f: 12, s: -10, u: -24 } } },
      { t: TL + 0.24, p: { gnd: null, face: fa(TL + 0.24), crouch: 9, lean: -0.12, head: -0.05, hR: { f: 10, s: 3, u: 30 }, hL: { f: 11, s: -2, u: 5 } } },
      ...spinKeys,
      // hauled in hand over hand along the stones
      // (his facing carries on from the turns he made: four whole turns on from where it began)
      { t: TD + 0.2, p: { ...HOP.haul, face: AEND + 4 * TAU } }, { t: TD + 0.31, p: { ...HOP.haul2 } }, { t: TD + 0.42, p: { ...HOP.haul } }, { t: TD + 0.53, p: { ...HOP.haul2 } },
      // and flicked up to Hale
      { t: TH + 0.05, p: { ...HOP.release, face: twFace(C, HF) + 4 * TAU, lit: 0 } },
      { t: 7.6, p: { ...HOLLOW_IDLE, face: twFace(C, HF) + 4 * TAU } },
    ] },
    hunter: caught
      ? [{ t: 0, at: [340, 250], look: Math.PI }, { t: 0.7, run: HU }, { t: 2.5, hit: 3 }, { t: TG - 0.5, run: pol(AG, rAt(TG + 0.36) - 34 - 50) }, { t: TCA, carry }]
      : [{ t: 0, at: [340, 250], look: Math.PI }, { t: 0.7, run: HU }, { t: 2.5, hit: 3 }, { t: TG - 0.5, run: pol(AG, rAt(TG + 0.36) - 34 - 50) }, { t: TG + 0.2, dash: pol(AG - 0.6, 60) }, { t: TG + 0.42, hit: 2 }, { t: TOFF - 0.42, run: HX }, { t: TOFF, dash: OFF }, { t: TOFF + 0.2, dash: ESC }, { t: 6.9, run: [110, -30] }],
    marks: [
      { t0: TC, t1: TOUT, s: ring(TOUT) },
      // (then it closes in with the head)
      { t0: TOUT, t1: TD, s: (S, sc) => ring(sc.t), full: true },
      { t0: TG + 0.02, t1: TG + 0.36, s: { k: 'circle', x: GC[0], y: GC[1], r: 52 }, col: 'grab' },
      ...(caught ? [] : [{ t0: TOFF + 0.02, t1: TBS, s: { k: 'lane', x: BO[0], y: BO[1], to: LE, w: 70 } }]),
      { t0: 5.45, t1: TD, s: { k: 'lane', x: D[0], y: D[1], to: HOME, w: 64 } },
    ],
    // (what hurts besides the warned shapes, for verify: the axe head)
    hazards: (S, T) => { const q = axeAt(S, T.t); return q ? [head(q)] : []; },
    ev: [
      [T1, S => { const X = S.hale.rig.J.axe, L = AXL(); rel = X && { x: X.b.x + X.w.x * L * 0.62, y: X.b.y + X.w.y * L * 0.62, u: X.b.u + X.w.u * L * 0.62, w: X.w, e: X.e }; S.hale.rig.noAxe = true; }],
      [TR, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), () => bite(axeAt(S, Math.min(TwScene.t, TC - 1e-4))), TR, TC - TR, 30), null, 0.04)],
      [TC, S => { S.rope.set({ B: () => { const q = axeAt(S, TwScene.t); return q ? bite(q) : TwR.hand(S, 'hollow', 'R')(); }, slack: 0.0 }); S.rope.litGo = 1; TwFX.bite(bite(axeAt(S, TC))); Cam.shake(2, 0.15); }],
      [TD, S => { const q = axeAt(S, TD); TwFX.impact(q.x, q.y, 1.0, { who: 'hollow' }); }],
      [TH, S => { S.rope.litGo = 0; }],
      [TF, S => { S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), TF, 0.3, 10), slack: 0.2 });
        const q = axeAt(S, TF - 1e-4), L = AXL(); if (q) S.hale.rig.axeFrom = { b: { x: q.x - q.w.x * L * 0.62, y: q.y - q.w.y * L * 0.62, u: q.u - q.w.u * L * 0.62 }, w: q.w, e: q.e, k: 1 };
        S.hale.rig.noAxe = false; const h = TwR.hand(S, 'hale', 'R')(); TwFX.star(h.x, h.y, h.u, 0.7, 0.2); TwFX.sparks(h.x, h.y, h.u, 6); Cam.shake(2.5, 0.18); }],
      [TF + 0.32, S => TwR.home(S)],
      // caught: the grip closes, then the head comes round into you
      ...(caught ? [
        [TCA, S => { if (twMissed()) return; const p = G.player; TwFX.star(p.x, p.y, 40, 0.5, 0.15); Cam.shake(4, 0.2); }],
        // slammed down on his feet in the way it is coming: a stagger, dust and a thud
        [TLAND, S => { if (twMissed()) return; const p = G.player; Sfx.play('thud', 0.7); FX.dust(p.x, p.y, 10, null, { speed: 120, size: 7 }); Cam.shake(4, 0.15); }],
        [THIT, (S, T) => { const p = G.player, q = axeAt(S, THIT), h = q ? head(q) : { x: p.x, y: p.y, u: 20 };
          // (struck from where the head came from: thrown on round and out of the ring, a full tumble)
          twPHit(p, Math.round(p.maxHp * 0.45), { x: p.x - KD[0] * 40, y: p.y - KD[1] * 40 }, { down: true, shove: 840 });
          TwFX.star(p.x, p.y, 30, 1.4, 0.3); TwFX.sparks(h.x, h.y, 20, 16); TwFX.chips && TwFX.chips(p.x, p.y, 8, 12);
          FX.ring(p.x, p.y, 10, 120, '#e9e2d4', 0.25, 4); TwFX.stop = Math.max(TwFX.stop || 0, 0.14); Cam.shake(14, 0.35); }],
      ] : []),
    ],
    // the head skimming the stones: a wake of grit and dust behind it, sparks and a scar wherever it touches, and a
    // ring of air each time round; dragged in, it sparks all the way
    step(S, T) {
      const t = T.t, q = axeAt(S, t), m = this.mem = (this.mem && this.mem.t <= t ? this.mem : {});
      m.t = t;
      if (!q || t < TC + 0.3) { m.h = null; return; }
      const h = head(q), p = m.h;
      if (p) {
        const v = Math.hypot(h.x - p.x, h.y - p.y) / STEP, dir = Math.atan2(p.y - h.y, p.x - h.x);
        if (h.u < 40 && v > 300 && Math.random() < 0.7) FX.dust(h.x, h.y, 2, dir, { speed: 90 + v * 0.06, size: 8, up: 30 });
        if (h.u < 12) { if (Math.random() < 0.6) TwFX.sparks(h.x, h.y, 2, 2, dir); TwFX.scar(p, h, 2.2); }
        if (t < TD) { const a = angAt(t), turn = Math.floor((a - A0) / TAU); if (m.turn !== undefined && turn !== m.turn && t > TOUT) { FX.ring(...twXY(S, C[0], C[1]), rAt(t) - 40, rAt(t) + 70, '#e9e2d4', 0.18, 3); Cam.shake(1.4, 0.14); } m.turn = turn; }
      }
      m.h = { x: h.x, y: h.y, u: h.u };
    },
  });
}

// ======================================================================== Haul Off (Act II)
// Three hits running on one brother from close: the other plants his feet, the rope lights, and the brother being hit
// is hauled out of your combo, skidding across the yard to him. The skid is a lane that hurts.
{
  const H = [60, 0], O = [-380, -40], P = [134, 22], END = [-170, -30];
  const ho = twFace(O, H);
  twScene('haul', {
    name: 'Haul Off', act: 'II', dur: 3.2, cam: [-90, -20], zoom: 1.0,
    line: 'Three hits running on one brother and the other hauls him out of your combo: he skids across the yard on the rope. Stop, and step off his slide.',
    hale: { breathe: 0.6, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0.3, crouch: 6, lean: 0.2, head: 0.2 } },
      { t: 0.5, p: { crouch: 8, lean: 0.3, head: 0.3, shift: 1 } },
      { t: 0.9, p: { crouch: 7, lean: 0.24, shift: -0.6 } },
      // yanked: the belt goes first, the rest of him after it, heels ploughing the stones
      { t: 1.4, p: { crouch: 8, lean: 0.1, x: H[0] - 6, y: H[1], lit: 0, gnd: [[8, 12, 0], [12, -10, 0]] } },
      { t: 1.55, p: { crouch: 13, lean: -0.3, head: 0.24, shrug: 1, x: H[0] - 120, y: H[1] - 10, lit: 1, hL: { f: 14, s: -12, u: -8 }, gnd: [[10, 12, 0], [16, -10, 0]] } },
      { t: 1.95, p: { crouch: 12, lean: -0.2, x: END[0], y: END[1], gnd: [[10, 12, 0], [16, -10, 0]] } },
      { t: 2.4, p: { crouch: 7, lean: 0.06, lit: 0, gnd: null } },
      { t: 3.2, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: ho, lit: 0 } },
      { t: 0.9, p: { lit: 1, ...HOP.haul } },
      { t: 1.4, p: { ...HOP.haul } },
      { t: 1.6, p: { ...HOP.haul2, crouch: 13, lean: -0.38 } },
      { t: 1.95, p: { ...HOP.haul } },
      { t: 2.4, p: { ...HOLLOW_IDLE, gnd: null, lit: 0 } },
      { t: 3.2, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.05, hit: 3 }, { t: 1.6, run: [40, 80] }],
    marks: [{ t0: 0.9, t1: 1.4, s: { k: 'lane', x: H[0], y: H[1], to: [END[0], END[1]], w: 64 } }],
    start: S => TwR.tie(S, 0.18, 1),
    ev: [
      [0.9, S => { S.rope.set({ slack: 0.004 }); S.rope.litGo = 1; }],
      [1.4, S => S.dragFx = S.skid = true], [1.95, S => S.dragFx = S.skid = false],
      [2.3, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.15 }); }],
    ],
    step(S) { if (S.dragFx) for (const ft of S.hale.rig.feet.ft) if (Math.random() < 0.6) FX.dust(ft.x, ft.y, 1, 0); },
  });
}

// ======================================================================== The Sentence (Act I, the stagger check)
// Hollow spins the Noose overhead, two turns; it lands where you stood (locked 0.35 s before). Caught, you are drawn to
// the block's ring and held; Hale comes over in three heavy steps and raises the Drop. Mash light attack: the bar
// fills, the rope gives, Hollow sits down hard and the Drop buries itself in the block.
{
  const O = [-300, 50], P = [190, 90], HOLD = [34, 18], HS = [-230, -230], HE = [-88, -106], T0 = 0.2, TT = 1.25, TL = 1.6, BRK = 6.0, DROP = 6.32;
  const of = twFace(O, P), hf = twFace(HE, HOLD);
  // his right hand going round over his head while the loop spins (two turns)
  const spinKeys = [];
  for (let t = T0; t < TT - 0.01; t += 0.1) { const a = (t - T0) / (TT - T0) * TAU * 2; spinKeys.push({ t: +t.toFixed(2), p: { lit: 1, crouch: 3, lean: -0.04, head: -0.12, hR: { f: 4 + Math.cos(a) * 5, s: 6 + Math.sin(a) * 5, u: 24 }, hL: { f: 6, s: -9, u: -22 } } }); }
  const loopAt = S => () => { const h = TwR.hand(S, 'hollow', 'R')(), a = (TwScene.t - T0) / (TT - T0) * TAU * 2 + 0.5; return { x: h.x + Math.cos(a) * 26, y: h.y + Math.sin(a) * 26, u: h.u + 10 }; };
  // (in the game only while the rope really holds him: Player.wrap, set by twins.js)
  const held = () => TwScene.t > TL + 0.7 && TwScene.t < BRK && (!TwScene.S || !TwScene.S.game || !!G.player.wrap);
  // where the noose comes down: where the hunter stood when it locked (in the game it follows him until then, but only so far from Hollow)
  const aim = S => {
    if (!S.game) return P;
    if (!S.nooseAt || TwScene.t < TL - 0.35) {
      const p = G.player, dx = p.x - S.mid.x, dy = p.y - S.mid.y, c = Math.cos(-S.rot), n = Math.sin(-S.rot);
      let x = dx * c - dy * n, y = dx * n + dy * c; const d = Math.hypot(x - O[0], y - O[1]);
      if (d > 600) { x = O[0] + (x - O[0]) / d * 600; y = O[1] + (y - O[1]) / d * 600; }
      S.nooseAt = [x, y];
    }
    return S.nooseAt;
  };
  twScene('sentence', {
    name: 'The Sentence', act: 'I', dur: 8.0, cam: [-50, -70], zoom: 1.0, block: true,
    line: 'The Noose lands where you stood. Caught, you are held at the block while Hale walks over and raises the Drop: mash light attack to break the rope before it falls.',
    hale: { breathe: 0.7, keys: [
      { t: 0, p: { ...HALE_IDLE, x: HS[0], y: HS[1], face: twFace(HS, HE), lit: 0 } },
      { t: 2.0, p: { x: HS[0], y: HS[1] } },
      // three heavy steps
      { t: 3.6, p: { x: HE[0], y: HE[1], face: hf, crouch: 2 } },
      { t: 3.9, p: { lit: 1 } },
      { t: 4.7, p: { ...HLP.dropUp } },
      { t: 6.18, p: { ...HLP.dropUp, crouch: 6, shrug: 1.7, head: -0.3 } },
      { t: DROP, p: { ...HLP.dropDown } },
      // stuck in the block: he wrenches at it
      { t: 6.9, p: { ...HLP.dropDown, crouch: 13, lean: 0.4, shrug: 0.8, lit: 0 } },
      { t: 7.3, p: { ...HLP.dropDown, crouch: 11, lean: 0.3, shrug: 0 } },
      { t: 7.6, p: { ...HLP.dropDown, crouch: 13, lean: 0.42, shrug: 0.9 } },
      { t: 8.0, p: { ...HLP.dropDown, crouch: 12 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: of, lit: 0 } },
      ...spinKeys,
      { t: TT, p: { ...HOP.release } },
      { t: TL + 0.1, p: { ...HOP.haul, face: twFace(O, [0, 0]) } }, { t: TL + 0.3, p: { ...HOP.haul2 } }, { t: TL + 0.5, p: { ...HOP.haul } }, { t: TL + 0.7, p: { ...HOP.haul2 } },
      // holding, while the hunter fights the rope
      { t: 3.0, p: { ...HOP.haul } }, { t: 4.2, p: { ...HOP.haul2 } }, { t: 5.2, p: { ...HOP.haul, crouch: 12, lean: -0.32 } },
      { t: BRK - 0.06, p: { ...HOP.haul2, crouch: 12, lean: -0.36 } },
      // the rope gives: he sits down hard
      { t: BRK + 0.22, p: { crouch: 38, lean: -0.4, head: 0.24, gnd: [[30, 8, 0], [34, -7, 0]], hR: { f: -16, s: 14, u: -50 }, hL: { f: -16, s: -14, u: -50 }, lit: 0 } },
      { t: 7.4, p: { crouch: 37, lean: -0.36, head: 0.12 } },
      { t: 8.0, p: { crouch: 37, lean: -0.36 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: BRK + 0.02, dash: [150, -10] }, { t: 6.62, run: [60, -30] }, { t: 6.95, hit: 4 }],
    marks: [
      // where you stood: locked 0.35 s before it lands; a grab, so deep red with a hooked outline
      { t0: T0, t1: TL, s: S => { const a = aim(S); return { k: 'circle', x: a[0], y: a[1], r: 55 }; }, col: 'grab' },
      { t0: 3.9, t1: DROP, s: { k: 'circle', x: HOLD[0] - 10, y: HOLD[1] - 8, r: 64 } },
    ],
    ev: [
      [T0, S => { S.hollow.rig.noHook = true; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: loopAt(S), hook: false, noose: { r: 14 }, fresh: true, slack: 0 });
        S.rope.script = k => { const a = S.rope.A(), b = S.rope.B(); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u, b.u, k) }; }; }],
      [TT, S => { S.rope.script = null; S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.fly(S, loopAt(S), () => { const a = aim(S); return { ...twO(S, a[0], a[1]), u: 4 }; }, TT, TL - TT, 40), hook: false, noose: { r: 15 }, slack: 0.1 }); }],
      [TL, S => {
        // a miss: the noose slaps the empty stones, and he reels it in
        if (S.game && !S.caught) { const a = aim(S), at = TwR.at(S, a[0], a[1], 1); S.rope.set({ B: at, noose: { r: 15, at }, slack: 0.3 }); const [x, y] = twXY(S, a[0], a[1]); FX.dust(x, y, 10, null, { size: 8 }); TwFX.later(0.9, () => { if (TwScene.S === S && !S.caught) TwR.home(S); }); return; }
        S.rope.set({ B: () => ({ x: G.player.x, y: G.player.y, u: 14 }), via: TwR.block(S), noose: { r: 8, at: () => ({ x: G.player.x, y: G.player.y, u: 14 }) }, slack: 0.04 }); S.rope.litGo = 1; }],
      [TL + 0.04, (S, T) => { T.drag = { x0: G.player.x, y0: G.player.y, ...twO(S, HOLD[0], HOLD[1], 'x1', 'y1'), t: 0, dur: 0.7 }; }],
      // the rope gives
      [BRK, S => { if (S.game) return; S.rope.litGo = 0; S.rope.set({ B: TwR.at(S, HOLD[0] + 6, HOLD[1] + 4, 1), noose: { r: 13, at: TwR.at(S, HOLD[0] + 6, HOLD[1] + 4, 1) }, slack: 0.3 });
        TwFX.fibres(...twXY(S, HOLD[0], HOLD[1]), 14, 22); TwFX.twang({ ...twO(S, HOLD[0], HOLD[1]), u: 14 }); }],
      [BRK + 0.24, S => FX.dust(...twXY(S, O[0], O[1]), 12)],
      // (in the game: once the Drop has come down, a rope still holding him gives)
      [DROP + 0.12, S => { if (!S.game || !S.caught) return; S.rope.litGo = 0; S.rope.set({ B: TwR.at(S, HOLD[0] + 6, HOLD[1] + 4, 1), noose: { r: 13, at: TwR.at(S, HOLD[0] + 6, HOLD[1] + 4, 1) }, slack: 0.3 }); if (G.player.wrap) G.player.freed(); }],
      [DROP - 0.06, S => TwFX.onLand(h => { const [x, y] = h ? [h.x, h.y] : twXY(S, HOLD[0] - 10, HOLD[1] - 8); TwFX.impact(x, y, 2); TwFX.chips(x, y, 10, 14); })],
      // the hold builds: a slow ring in his colour closing the block in, his aura welling, rust off the raised axe,
      // the rope shedding fibres as the hunter fights it; each beat a little bigger than the last
      ...Array.from({ length: 5 }, (_, i) => [TL + 1.2 + i * 0.8, S => {
        if (S.game && !G.player.wrap) return;
        const [x, y] = twXY(S, HOLD[0], HOLD[1]), k = 1 + i * 0.25;
        FX.ring(x, y, 4, twV(70 * k, 0.4), twEmbers('hale')[1], 0.7, 2); TwAura.burst(S.hale, S.hale.x, S.hale.y, twN(5 + i * 2), { out: 0.8 + i * 0.1 });
        const X = S.hale.rig.J.axe; if (X) { const q = S.hale.rig.axeAt(X.L / AU - 4); FX.bitBurst(q.x, q.y, q.u, twN(3 + i), { cols: twEmbers('hale'), speed: 40, up: 30, life: 0.9 }); }
        const p = G.player; TwFX.fibres(p.x, p.y, 16, 4 + i); TwFX.twang({ x: p.x, y: p.y, u: 16 }); FX.dust(x, y, 2 + i, null, { speed: 30, size: 7 });
      }]),
    ],
    step(S, T) {
      // held at the ring: the hunter fights the rope (each press a small jerk)
      if (held()) { const p = G.player, k = Math.sin(T.t * 38) * (Math.sin(T.t * 7) > 0 ? 1.6 : 0.6); [p.x, p.y] = twXY(S, HOLD[0] + k, HOLD[1]); }
      if (held() && Math.random() < 0.08) FX.burst(G.player.x, G.player.y, 2, '#e9e2d4', { z: 16, speed: 60, life: 0.25 });
    },
    // the bar over the held hunter: it fills as you mash
    over(g, S, T) {
      if (!held()) return;
      const p = G.player, X = Math.round(scrX(p.x, p.y) * ART_S), Y = Math.round(scrY(p.x, p.y, 64) * ART_S), L = PixLayer.begin(g);
      const w = G.player.wrap, k = S.game && w ? clamp(1 - w.n / w.max, 0, 1) : clamp((T.t - TL - 0.7) / (BRK - TL - 0.7), 0, 1) ** 0.8, W = 34, f = Math.round(W * k);
      L.row(X - W / 2 - 1, Y - 1, W + 2, PK('#0d0c10')); L.row(X - W / 2 - 1, Y + 3, W + 2, PK('#0d0c10'));
      for (let y = 0; y < 3; y++) { L.dot(X - W / 2 - 1, Y + y, PK('#0d0c10')); L.dot(X + W / 2, Y + y, PK('#0d0c10')); L.row(X - W / 2, Y + y, W, PK('#2a1d14')); if (f) L.row(X - W / 2, Y + y, f, PK(y === 0 ? '#ffffff' : '#e9e2d4')); }
      L.end();
    },
  });
}

// ======================================================================== Hook the Headsman (the fight's own trick)
// Stand so Hale is between you and Hollow when the Hook is thrown: it bites Hale instead, and the ring pulls him off
// his feet toward the block. Hollow freezes for a moment. Both are open.
{
  const O = [-330, 10], H = [150, 12], P = [340, 24], BITE = 1.3;
  twScene('hookhale', {
    name: 'Hook the Headsman', act: 'I', dur: 3.8, cam: [0, -30], zoom: 1.0, block: true,
    line: 'Put Hale between you and Hollow when the Hook comes: it bites Hale instead and drags him to the block, and Hollow freezes. Hit them.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.4, p: { lit: 1 } },
      { t: 1.2, p: { ...HLP.dropUp } },
      // bitten in the back: thrown off balance, the axe falling away behind him
      { t: BITE + 0.06, p: { ...HLP.dropUp, lean: -0.3, crouch: 6, head: -0.4, shrug: 1.8, x: H[0] - 6, gnd: [[-6, 12, 0], [8, -10, 0]] } },
      { t: BITE + 0.4, p: { crouch: 12, lean: -0.44, head: -0.2, shrug: 1, x: 64, y: 12, twist: 0.3, hR: { f: -4, s: 18, u: -6 }, hL: { f: 10, s: -18, u: 4 }, wy: Math.PI - 0.6, wp: -0.6, lgrab: 0, gnd: [[-6, 12, 0], [10, -10, 0]] } },
      { t: 1.95, p: { crouch: 14, lean: 0.3, head: 0.3, twist: -0.1, hR: { f: 8, s: 16, u: -26 }, hL: { f: 12, s: -12, u: -24 }, wy: Math.PI - 0.3, wp: -0.9, lit: 0 } },
      { t: 2.7, p: { crouch: 13, lean: 0.36, shrug: 0.4, gnd: null } },
      { t: 3.3, p: { crouch: 12, lean: 0.32, shrug: 0 } },
      { t: 3.8, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1, ...HOP.loopA } }, { t: 0.5, p: { ...HOP.loopB } }, { t: 0.8, p: { ...HOP.loopA } },
      { t: 1.05, p: { ...HOP.release } },
      { t: BITE + 0.1, p: { ...HOP.haul } }, { t: BITE + 0.3, p: { ...HOP.haul2 } },
      // he freezes, head tipped: that was his brother
      { t: 1.9, p: { ...HOP.haul, lean: -0.04, crouch: 5, head: 0.3, tilt: 0.3, lit: 0 } },
      { t: 3.2, p: { ...HOP.haul, lean: -0.02, crouch: 4, head: 0.34, tilt: 0.34 } },
      { t: 3.8, p: { ...HOLLOW_IDLE, gnd: null } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 1.5, run: [150, 26] }, { t: 2.0, hit: 5 }],
    marks: [
      { t0: 0.2, t1: 1.05, s: { k: 'lane', x: O[0], y: O[1], to: [P[0], P[1]], w: 46 }, col: 'blue', stopped: 'Hale is in its way' },
      { t0: 0.6, t1: BITE, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 260, w: 56 }, stopped: 'the hook bites him first' },
    ],
    ev: [
      [1.05, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.belt(S), 1.05, BITE - 1.05, 12), TwR.block(S), 0.08)],
      [BITE, S => { S.rope.set({ B: TwR.belt(S), slack: 0.01 }); S.rope.litGo = 1; const b = TwR.belt(S)(); TwFX.bite(b); TwFX.sparks(b.x, b.y, b.u, 8); FX.ring(b.x, b.y, 6, 30, '#e9e2d4', 0.3, 3); Cam.shake(2.5, 0.2); }],
      [1.9, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.1 }); }],
    ],
  });
}

// ======================================================================== Counter the Hook
// Strike the hook as it arrives: the pull turns round, and Hollow is the one dragged down his own rope to the ring,
// landing at Hale's feet. Both in reach at once.
{
  const O = [-330, -40], H = [56, -104], P = [300, 70], ARR = 1.22;
  const ang = twFace(O, P), LAND = [-64, 12];
  twScene('counter', {
    name: 'Counter the Hook', act: 'I', dur: 3.8, cam: [-10, -20], zoom: 1.0, block: true,
    line: 'Strike the hook as it reaches you: the pull turns round and drags Hollow down his own rope to the block, at Hale\'s feet.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: twFace(H, P), lit: 0 } },
      { t: 0.5, p: { ...HLP.shoulderUp, lit: 1 } },
      { t: 1.7, p: { ...HLP.shoulderUp } },
      // his brother slams into the block at his feet: he jolts, and the cleave goes nowhere
      { t: 1.86, p: { ...HLP.shoulderUp, crouch: 11, lean: -0.1, shrug: 1.4, head: 0.3, turn: 0.9 } },
      { t: 2.1, p: { ...HLP.shoulderUp, crouch: 8, lean: 0.04, shrug: 0.6, head: 0.4, turn: 0.9, lit: 0 } },
      { t: 3.8, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: ang, lit: 0 } },
      { t: 0.2, p: { lit: 1, ...HOP.loopA } }, { t: 0.5, p: { ...HOP.loopB } }, { t: 0.8, p: { ...HOP.loopA } },
      { t: 1.0, p: { ...HOP.release } },
      { t: ARR + 0.06, p: { ...HOP.release, lean: 0.5, crouch: 10 } },
      // yanked off his feet down his own rope
      { t: 1.42, p: { x: O[0] + 60, y: O[1] + 10, z: 10, lean: 0.7, crouch: 4, legs: [[-16, 6, -34], [-22, -6, -30]], hR: { f: 34, s: 4, u: 2 }, hL: { f: 30, s: -4, u: 0 } } },
      { t: 1.78, p: { x: LAND[0] - 40, y: LAND[1] - 4, z: 4 } },
      { t: 1.86, p: { x: LAND[0], y: LAND[1], z: 0, legs: null, crouch: 22, lean: 0.62, head: 0.4, gnd: [[-10, 8, 0], [6, -8, 0]], hR: { f: 18, s: 10, u: -40 }, hL: { f: 18, s: -10, u: -40 } } },
      { t: 2.6, p: { crouch: 20, lean: 0.5, head: 0.2, lit: 0 } },
      { t: 3.4, p: { crouch: 16, lean: 0.4 } },
      { t: 3.8, p: { ...HOLLOW_IDLE, gnd: null, face: ang } },
    ] },
    hunter: [{ t: 0, at: P, look: ang + Math.PI }, { t: ARR - 0.1, hit: 1 }, { t: 1.6, run: [6, 70] }, { t: 2.0, hit: 4 }],
    marks: [{ t0: 0.2, t1: 1.0, s: { k: 'lane', x: O[0], y: O[1], ang, len: 600, w: 46 }, col: 'blue' }],
    ev: [
      [1.0, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.hunter(), 1.0, ARR - 1.0, 10), TwR.block(S), 0.08)],
      // struck: the hook bites the stones at your feet, and the rope through the ring turns the pull round
      [ARR, S => { const x = G.player.x - 14, y = G.player.y + 2; S.rope.set({ B: () => ({ x, y, u: 1 }), slack: 0.0 }); S.rope.litGo = 1;
        FX.burst(x, y, 16, '#5aaaff', { z: 24, speed: 240 }); FX.ring(x, y, 8, 46, '#5aaaff', 0.35, 4); }],
      [1.86, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.25 }); TwFX.impact(...twXY(S, LAND[0], LAND[1]), 1.2, { quiet: true, who: 'hollow' }); }],
    ],
  });
}

// ======================================================================== Cut Loose (Act II)
// While the rope lies on the stones between them, draw Hale's Drop across it: the axe cuts the rope. Hollow reels in
// his half and kneels to splice it, a long moment with his hands busy.
{
  const H = [-210, -90], O = [210, -70], P = [40, 150], CUT = 2.0;
  const hf = twFace(H, P);
  twScene('cut', {
    name: 'Cut Loose', act: 'II', dur: 5.6, cam: [0, -20], zoom: 1.0,
    line: 'While the rope lies on the stones between them, draw Hale\'s Drop across it. He cuts his own rope, and Hollow kneels to splice it.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: hf, lit: 0 } },
      { t: 0.8, p: { lit: 1 } },
      { t: 1.8, p: { ...HLP.dropUp } },
      { t: 1.9, p: { ...HLP.dropUp, crouch: 6, shrug: 1.6, head: -0.3 } },
      { t: CUT, p: { ...HLP.dropDown } },
      { t: 2.8, p: { ...HLP.dropDown, crouch: 13, lean: 0.4, shrug: 0.7, lit: 0 } },
      { t: 3.4, p: { ...HLP.dropDown, crouch: 11, lean: 0.3, shrug: 0 } },
      { t: 4.4, p: { ...HALE_IDLE, lgrab: 0 } },
      { t: 5.6, p: { ...HALE_IDLE } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: Math.PI - 0.3, lit: 0 } },
      { t: CUT + 0.1, p: { head: 0.2, tilt: 0.2 } },
      // reels in his half, hand over hand
      { t: CUT + 0.3, p: { ...HOP.haul2, gnd: null, crouch: 5, lean: -0.08 } }, { t: CUT + 0.55, p: { ...HOP.haul, gnd: null, crouch: 5, lean: -0.06 } }, { t: CUT + 0.8, p: { ...HOP.haul2, gnd: null, crouch: 5, lean: -0.08 } },
      // and kneels to splice it, head down, both hands busy
      { t: 3.3, p: { crouch: 20, lean: 0.5, head: 0.4, gnd: [[-12, 8, 0], [8, -8, 8]], hR: { f: 16, s: 4, u: -36 }, hL: { f: 16, s: -4, u: -36 } } },
      { t: 3.55, p: { hR: { f: 17, s: 1, u: -34 }, hL: { f: 15, s: -6, u: -37 } } },
      { t: 3.8, p: { hR: { f: 15, s: 6, u: -37 }, hL: { f: 17, s: -1, u: -34 } } },
      { t: 4.05, p: { hR: { f: 17, s: 1, u: -34 }, hL: { f: 15, s: -6, u: -37 } } },
      { t: 4.3, p: { hR: { f: 15, s: 6, u: -37 }, hL: { f: 17, s: -1, u: -34 } } },
      { t: 4.55, p: { hR: { f: 17, s: 1, u: -34 }, hL: { f: 15, s: -6, u: -37 } } },
      { t: 4.8, p: { hR: { f: 15, s: 6, u: -37 }, hL: { f: 17, s: -1, u: -34 } } },
      { t: 5.6, p: { hR: { f: 16, s: 2, u: -35 }, hL: { f: 16, s: -2, u: -35 } } },
    ] },
    hunter: [{ t: 0, at: P, look: hf + Math.PI }, { t: 1.86, dash: [180, 150] }, { t: 2.6, run: [150, -30] }, { t: 3.4, hit: 3 }],
    marks: [{ t0: 0.8, t1: CUT, s: { k: 'lane', x: H[0], y: H[1], ang: hf, len: 420, w: 56 } }],
    // the slack rope lies in a curve whose middle is where the blade will land
    start: S => {
      const X = { ...twO(S, H[0] + Math.cos(hf) * 140, H[1] + Math.sin(hf) * 140)};
      S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.belt(S), hook: false, fresh: true, init: (k, a, b) => {
        const cx = 2 * X.x - (a.x + b.x) / 2, cy = 2 * X.y - (a.y + b.y) / 2, m = 1 - k;
        return { x: m * m * a.x + 2 * m * k * cx + k * k * b.x, y: m * m * a.y + 2 * m * k * cy + k * k * b.y, u: 1 }; } });
      const P = S.rope.P; S.rope.set({ hook: false, len: P.reduce((s, p, i) => i ? s + Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y) : 0, 0) * 1.06 + 150 });   // (and enough to rise to his hand and to the belt)
    },
    ev: [
      [CUT, S => {
        const [x, y] = twXY(S, H[0] + Math.cos(hf) * 140, H[1] + Math.sin(hf) * 140);
        TwFX.onLand(h => { const lx = h ? h.x : x, ly = h ? h.y : y; TwFX.impact(lx, ly, 1.8); TwFX.fissure(lx, ly, twAn(S, hf), 420 - twDist(S, lx, ly, H[0], H[1]), { from: 40 }); }, 0.25);
        // where the blade crossed the rope: the nearest point on it
        const R = S.rope, P0 = R.P; let ci = 1, cd = 1e9;
        P0.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < cd && i > 1 && i < R.N - 2) { cd = d; ci = i; } });
        const a = P0.slice(0, ci + 1).map(p => ({ ...p })), b = P0.slice(ci).reverse().map(p => ({ ...p }));
        const along = pts => (k => { const f = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), r = f - i; return { x: lerp(pts[i].x, pts[i + 1].x, r), y: lerp(pts[i].y, pts[i + 1].y, r), u: 1 }; });
        const lenOf = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0, 0);
        const ca = { ...a[a.length - 1] }, cb = { ...b[b.length - 1] };
        R.set({ A: TwR.hand(S, 'hollow', 'R'), B: () => ({ x: ca.x, y: ca.y, u: 1 }), len: lenOf(a), hook: false, fresh: true, init: along(a) });
        S.rope2.set({ A: TwR.belt(S), B: () => ({ x: cb.x + 3, y: cb.y + 2, u: 1 }), len: lenOf(b) + 4, hook: false, fresh: true, init: along(b) });
        TwFX.fibres(x, y, 4, 24); TwFX.twang({ x, y, u: 4 });
      }],
      // Hollow reels his half in
      [CUT + 0.3, S => { const e = { ...S.rope.P[S.rope.N - 1] }; S.rope.set({ B: TwR.fly(S, () => e, TwR.hand(S, 'hollow', 'L'), CUT + 0.3, 0.9, 4), len: 0, slack: 0.4 }); }],
      [3.3, S => S.rope.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.hand(S, 'hollow', 'L'), len: 70, slack: 0 })],
    ],
  });
}
