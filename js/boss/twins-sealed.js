'use strict';
// Hale and Hollow's staged parts, built from the sealed half of docs/plan/14: how they are met, Hollow coming down,
// the Tie, the last stand of whichever brother is left, and how it ends. Loaded after twins.js, whose simple intro,
// Tie and death these replace. Nothing here is shown in menus, sheets or tools before it has been played.

const TW_SEAL = {
  perch: [40, -596, 62],   // the gantry over the north wall, where Hollow waits (from the yard's middle; height in art px)
  aloftSets: 2,            // Hale fights alone for this many sets before Hollow comes down
  stand: 1 / 7,            // the share of the bar the one left standing gets again
  slowHook: 0.72,          // the first Hook comes this much slower
  deadEvery: 3,            // Hollow alone: every third swing the axe sticks
  rope: 200,               // Hollow alone: the rope from his hand to the axe
  axeR: 50,                // the dragged axe hurts what it passes this close
  lying: 1.3,              // hits on a brother lying on the stones
};
// (the last stand is a third act: its pace)
TW_FIGHT.tempo[2] = 1.1; TW_FIGHT.gap[2] = [0.25, 0.55]; TW_FIGHT.sideGap[2] = [0.7, 1.4];
// (the gantry's height in the world: a scene's heights are raised by a third, twins-body.js loud)
const twPerchU = () => TW_SEAL.perch[2] * AU * 1.35;
const twYardF = () => ({ ox: PIT.cx, oy: PIT.cy, hx: 0, hy: 0, rot: 0 });
// an act of one brother, played by its keys (scene keys: where he stands, from wherever its frame puts it)
function twAct(who, id, def) {
  TW_ACTS[who][id] = { name: def.name || id, dur: def.dur, loop: def.loop, scene: true, keys: def.keys, ev: def.ev, breathe: def.breathe, sway: def.sway, wide: true };
  return TW_ACTS[who][id];
}
// an act played where he stands (keys move him by f/s, not by place)
function twHere(who, id, def) { TW_ACTS[who][id] = { name: def.name || id, dur: def.dur, loop: def.loop, keys: def.keys, ev: def.ev, breathe: def.breathe, sway: def.sway }; return TW_ACTS[who][id]; }
const HOOK_FIST = { f: 4, s: -15, u: -22 };
// a hand, safe before the body has been drawn once
const twHand = (T, side = 'R') => () => { const J = T.rig.J, p = J && J['a' + side] && J['a' + side][2]; return p ? { x: p.x, y: p.y, u: p.u } : { x: T.x, y: T.y, u: 60 }; };   // Hale's left hand when it holds his brother's hook

// ======================================================================== the poses the staged parts need
{
  const P = TW_SEAL.perch;
  // Hale at the block before the fight: on one knee, back to the gate, running the stone down the edge
  const ST = [0.7, 1.5, 2.3], strokes = [];
  for (const t of ST) strokes.push({ t: t - 0.12, p: { hL: { f: 20, s: 3, u: -27 } } }, { t: t + 0.18, p: { hL: { f: 31, s: 2, u: -31 } } });
  twAct('hale', 'xopen', { dur: 7.2, breathe: 0.4, keys: [
    { t: 0, p: { ...HALE_IDLE, ...HLP.kneel, x: 0, y: 52, face: -Math.PI / 2, lit: 0 } },
    ...strokes,
    { t: 2.8, p: { ...HLP.kneel, head: 0.3 } },
    // up, without turning round
    { t: 3.3, p: { ...HLP.kneel, head: 0.1, crouch: 18 } },
    { t: 3.8, p: { ...HALE_IDLE, gnd: null, stand: HALE_STAND, x: 0, y: 52, face: -Math.PI / 2 } },
    { t: 4.7, p: { head: -0.06, turn: 0.1 } },
    // then round to the gate, and his eye lights
    { t: 5.0, p: { face: -Math.PI / 2 + 0.4, turn: 0.4, twist: 0.1 } },
    { t: 5.6, p: { ...HALE_IDLE, face: Math.PI / 2, turn: 0, lit: 1 } },
    { t: 7.2, p: { ...HALE_IDLE, face: Math.PI / 2, lit: 1 } },
  ], ev: ST.map(t => [t + 0.16, T => { const p = T.rig.axeAt && T.rig.J.axe && T.rig.axeAt(T.rig.J.axe.L / AU - 6); if (p) { TwFX.sparks(p.x, p.y, p.u, 5 + ST.indexOf(t) * 3, Math.PI / 2 - 0.3); TwFX.star(p.x, p.y, p.u, 0.4 + ST.indexOf(t) * 0.2, 0.3); } }]) });
  // Hollow up on the gantry, crouched on the beam, the rope in his fist
  const perch = (lit, head = 0.3) => ({ ...HOLLOW_IDLE, crouch: 4, lean: 0.42, head, tilt: 0.1, x: P[0], y: P[1], z: P[2], face: Math.PI / 2, legs: [[12, 6, -14], [9, -6, -16]], hR: { f: 12, s: 6, u: -18 }, hL: { f: 14, s: -6, u: -22 }, stand: null, gnd: null, lit });
  twAct('hollow', 'xperch', { loop: 6, keys: [{ t: 0, p: perch(0) }, { t: 3, p: { head: 0.36, tilt: 0.16 } }, { t: 6, p: perch(0) }] });
  twAct('hollow', 'xperch1', { loop: 6, keys: [{ t: 0, p: perch(1, 0.22) }, { t: 2.4, p: { head: 0.28, tilt: 0.04 } }, { t: 6, p: perch(1, 0.22) }] });
}

// Hollow comes down the rope and lands, facing the hunter (built when he does: face is where the hunter is)
function twDownAct(face) {
  const [px, py, pz] = TW_SEAL.perch, X = px, Y0 = py + 8, Y1 = py + 70, keys = [];
  keys.push({ t: 0, p: { ...TW_ACTS.hollow.xperch1.keys[0].p } });
  // off the beam: he swings under it, both hands on the rope
  keys.push({ t: 0.3, p: { ...HOP.hang, x: X, y: Y0, z: pz - 4, face: Math.PI / 2 + 0.3, legs: [[2, 5, -32], [-4, -5, -30]], gnd: null, hR: { f: 4, s: 3, u: 26 }, hL: { f: 4, s: -2, u: 18 }, lit: 1 } });
  // hand over hand, fast and silent
  for (let i = 1; i <= 6; i++) {
    const k = i / 6, t = 0.3 + k * 1.0, a = i % 2;
    keys.push({ t, p: { x: X, y: lerp(Y0, Y1, k), z: Math.max(0, (pz - 4) * (1 - k * k)), legs: [[2 + a * 4, 5, -32 + a * 6], [-4 + (1 - a) * 4, -5, -30]], hR: { f: 4, s: 3, u: 18 + a * 10 }, hL: { f: 4, s: -2, u: 28 - a * 10 } } });
  }
  // down, crouched low, and up facing the hunter
  keys.push({ t: 1.42, p: { ...HOP.squat, z: 0, crouch: 22, lean: 0.5, head: 0.3, x: X, y: Y1, legs: null, gnd: [[-6, 9, 0], [12, -7, 0]], hR: { f: 24, s: 6, u: -28 }, hL: { f: 8, s: -12, u: -30 }, face } });
  keys.push({ t: 2.1, p: { crouch: 16, lean: 0.4, head: 0.2 } });
  keys.push({ t: 2.6, p: { ...HOLLOW_IDLE, gnd: null, stand: HOLLOW_STAND, x: X, y: Y1, face, lit: 1 } });
  keys.push({ t: 2.9, p: { ...HOLLOW_IDLE, x: X, y: Y1, face, lit: 0 } });
  return twAct('hollow', 'xdown', { dur: 2.9, keys });
}

// ---- small acts played where they stand
twHere('hale', 'xsigh', { dur: 1.2, breathe: 0, keys: [{ t: 0, p: { ...HALE_IDLE } }, { t: 0.45, p: { shrug: 1.6, head: -0.06 } }, { t: 0.95, p: { shrug: -0.5, head: 0.12 } }, { t: 1.2, p: { ...HALE_IDLE } }] });
// hauling a rope in, hand over hand
twHere('hale', 'xreel', { loop: 0.8, keys: [
  { t: 0, p: { ...HALE_IDLE, crouch: 5, lean: -0.1, hR: { f: 14, s: 8, u: -12 }, hL: { f: 22, s: -2, u: -10 } } },
  { t: 0.4, p: { hR: { f: 22, s: 6, u: -8 }, hL: { f: 10, s: -6, u: -16 } } },
  { t: 0.8, p: { hR: { f: 14, s: 8, u: -12 }, hL: { f: 22, s: -2, u: -10 } } },
] });
twHere('hale', 'xkneel', { dur: 0.8, breathe: 0.5, keys: [{ t: 0, p: { ...HALE_IDLE } }, { t: 0.8, p: { ...HLP.kneel, hL: { f: 26, s: -2, u: -40 }, head: 0.5 } }] });
// sitting down heavily, the axe across his knees, as he was at the start
twHere('hale', 'xsit', { dur: 1.0, breathe: 0, keys: [{ t: 0, p: { ...HALE_IDLE } }, { t: 0.5, p: { ...HLP.kneel, crouch: 24, head: 0.2 } }, { t: 1.0, p: { ...HLP.kneel, crouch: 23, head: 0.42, shrug: -0.3 } }] });
twHere('hollow', 'xlook', { dur: 0.6, keys: [{ t: 0, p: { ...HOLLOW_IDLE } }, { t: 0.6, p: { ...HOLLOW_IDLE, head: 0.4, tilt: 0.3 } }] });
// threading the rope through the ring on his brother's belt, and pulling it tight
twHere('hollow', 'xthread', { dur: 1.4, keys: [
  { t: 0, p: { ...HOLLOW_IDLE } },
  { t: 0.4, p: { crouch: 6, lean: 0.3, head: 0.3, hR: { f: 20, s: 4, u: -18 }, hL: { f: 18, s: -4, u: -20 } } },
  { t: 0.8, p: { hR: { f: 22, s: 2, u: -16 }, hL: { f: 20, s: -2, u: -18 } } },
  { t: 1.0, p: { crouch: 8, lean: -0.1, head: 0.1, hR: { f: 4, s: 10, u: -16 }, hL: { f: 18, s: -2, u: -20 } } },
  { t: 1.4, p: { ...HOLLOW_IDLE, hR: { f: 6, s: 10, u: -22 } } },
] });
// sitting with his back to his brother's
twHere('hollow', 'xsit', { dur: 0.9, keys: [{ t: 0, p: { ...HOLLOW_IDLE } }, { t: 0.9, p: { ...HOLLOW_IDLE, crouch: 30, lean: -0.36, head: 0.4, tilt: 0.2, gnd: [[22, 8, 0], [24, -8, 0]], hR: { f: -2, s: 12, u: -40 }, hL: { f: -2, s: -12, u: -40 } } }] });
// straining at the axe and failing to lift it
twHere('hollow', 'xstrain', { dur: 1.6, keys: [
  { t: 0, p: { ...HOLLOW_IDLE } },
  { t: 0.4, p: { crouch: 20, lean: 0.6, head: 0.4, hR: { f: 24, s: 4, u: -38 }, hL: { f: 22, s: -4, u: -38 }, gnd: [[-8, 8, 0], [10, -7, 0]] } },
  { t: 0.8, p: { crouch: 14, lean: 0.2, head: 0.0, shrug: 1.2, hR: { f: 20, s: 4, u: -30 }, hL: { f: 18, s: -4, u: -30 } } },
  { t: 1.0, p: { crouch: 20, lean: 0.62, head: 0.45, shrug: 0, hR: { f: 24, s: 4, u: -40 }, hL: { f: 22, s: -4, u: -40 } } },
  { t: 1.6, p: { crouch: 18, lean: 0.55, head: 0.36, hR: { f: 24, s: 2, u: -38 }, hL: { f: 20, s: -6, u: -36 } } },
] });
// lying down beside him
twHere('hollow', 'xlie', { dur: 1.2, keys: [{ t: 0, p: { ...HOLLOW_IDLE } }, ...TW_ACTS.hollow.fall.keys.map(k => ({ t: 0.2 + k.t, p: k.p }))] });
// carried on his brother's back, the sack head at his shoulder (played in a frame that rides Hale's back)
{
  const C = (lit, head) => ({ ...HOLLOW_IDLE, x: 0, y: 0, z: 13, face: 0, crouch: 0, lean: 0.78, head, tilt: 0.35, twist: 0, stand: null, gnd: null,
    legs: [[2, 5, -32], [-2, -5, -33]], hR: { f: 10, s: 9, u: -12 }, hL: { f: 12, s: -9, u: -10 }, lit });
  twAct('hollow', 'xcarried', { loop: 4, keys: [{ t: 0, p: C(0, 0.75) }, { t: 4, p: C(0, 0.75) }] });
  twAct('hollow', 'xcarried1', { loop: 4, keys: [{ t: 0, p: C(1, 0.7) }, { t: 2, p: { head: 0.74 } }, { t: 4, p: C(1, 0.7) }] });
}

// ======================================================================== the last stand: Hale, carrying
const TW_LAST_BLOWS = {
  gaff: { who: 'hale', dmg: 8, shove: 0, down: false, catch: 'gaff' }, chop: { who: 'hale', dmg: 24, shove: 520, down: true },
  wild: { who: 'hale', dmg: 25, shove: 560, down: true }, bury: { who: 'hale', dmg: 32, shove: 680, down: true }, burst: { who: 'hale', dmg: 22, shove: 520, down: false },
  drag: { who: 'hollow', dmg: 24, shove: 600, down: true, every: 0.6 }, over: { who: 'hollow', dmg: 28, shove: 560, down: true }, skid: { who: 'hollow', dmg: 20, shove: 620, down: true },
};
Object.assign(TW_BLOWS, TW_LAST_BLOWS);
const HALE_ONE = { ...HALE_IDLE, hL: HOOK_FIST, lgrab: 0 };

// Gaff: a short underarm swing of the hook (blue); caught, he pulls you to him for a one-handed chop
{
  const H = [-60, 0], P = [200, 0], REL = 0.6, CHOP = 1.45;
  twScene('cgaff', {
    name: 'Gaff', dur: 2.6, cam: [0, -20], zoom: 1.0,
    hale: { breathe: 0, keys: [
      { t: 0, p: { ...HALE_ONE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.12, p: { lit: 1, twist: 0.3, turn: 0.1, hL: { f: -12, s: -14, u: -26 } } },
      { t: 0.45, p: { twist: 0.1, lean: 0.14, hL: { f: 4, s: -12, u: -34 } } },
      { t: REL, p: { twist: -0.35, lean: 0.24, crouch: 5, hL: { f: 28, s: -4, u: -8 } } },
      { t: 0.95, p: { ...HLP.shoulderUp, lgrab: 0, hL: { f: 18, s: -8, u: -14 }, lit: 1 } },
      { t: CHOP - 0.06, p: { ...HLP.dropDown, lgrab: 0, hL: { f: 6, s: -14, u: -24 } } },
      { t: CHOP + 0.5, p: { ...HLP.wrench(1), lgrab: 0, hL: HOOK_FIST, lit: 0 } },
      { t: 2.6, p: { ...HALE_ONE, x: H[0], y: H[1], face: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [
      { t0: 0, t1: REL, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 300, w: 50 }, col: 'blue' },
      { t0: 0.95, t1: CHOP, s: { k: 'cone', x: H[0], y: H[1], ang: 0, span: 1.3, r: 190 } },
    ],
    ev: [
      [REL - 0.02, S => { S.rope.set({ A: TwR.hand(S, 'hale', 'L'), B: TwR.fly(S, TwR.hand(S, 'hale', 'L'), () => { const [x, y] = twXY(S, H[0] + 300, H[1]); return S.caught ? { x: G.player.x, y: G.player.y, u: 28 } : { x, y, u: 3 }; }, REL, 0.22, 10), slack: 0.06, fresh: true, hook: true }); }],
      [REL + 0.24, S => { if (!S.caught) { const [x, y] = twXY(S, H[0] + 300, H[1]); TwFX.bite({ x, y, u: 2 }); } }],
      [1.0, S => S.rope.off()],
      [CHOP, S => TwFX.onLand(h => { const [x, y] = h ? [h.x, h.y] : twXY(S, H[0] + 140, H[1]); TwFX.impact(x, y, 1.4); })],
    ],
  });
}
// Wild Strokes: the axe up in one hand, no hold: three Drops, each stuck only half a second, the next outlined faintly
{
  const H = [-40, 0], P = [220, 0], A = [0.72, 1.6, 2.48], ANG = [0, 0.45, -0.45], lane = a => ({ k: 'lane', x: H[0], y: H[1], ang: a, len: 520, w: 50 });
  const keys = [{ t: 0, p: { ...HALE_ONE, x: H[0], y: H[1], face: 0, lit: 0 } }, { t: 0.1, p: { lit: 1 } }];
  A.forEach((at, i) => {
    keys.push({ t: at - 0.34, p: { ...HLP.dropUp, lgrab: 0, hL: { f: 2, s: -16, u: -14 }, face: ANG[i], shrug: 1.1 } });
    keys.push({ t: at, p: { ...HLP.dropDown, lgrab: 0, hL: { f: 8, s: -16, u: -26 }, face: ANG[i] } });
    keys.push({ t: at + 0.28, p: { ...HLP.wrench(1), lgrab: 0, hL: HOOK_FIST, face: ANG[i] } });
  });
  keys.push({ t: A[2] + 0.7, p: { ...HLP.wrench(1.2), lgrab: 0, hL: HOOK_FIST } }, { t: A[2] + 1.1, p: { ...HLP.wrench(0.4), lgrab: 0, lit: 0 } }, { t: A[2] + 1.5, p: { ...HALE_ONE, x: H[0], y: H[1], face: ANG[2] } });
  twScene('cwild', {
    name: 'Wild Strokes', dur: A[2] + 1.6, cam: [0, -20], zoom: 1.0,
    hale: { breathe: 0, keys },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [
      { t0: 0.1, t1: A[0], s: lane(ANG[0]) },
      { t0: 0.1, t1: A[0] + 0.3, s: lane(ANG[1]), style: 'next' },
      { t0: A[0] + 0.3, t1: A[1], s: lane(ANG[1]) },
      { t0: A[0] + 0.3, t1: A[1] + 0.3, s: lane(ANG[2]), style: 'next' },
      { t0: A[1] + 0.3, t1: A[2], s: lane(ANG[2]) },
    ],
    ev: A.map((at, i) => [at - 0.04, S => TwFX.onLand(h => { const [x, y, d] = twAlong(S, H[0], H[1], ANG[i], h, 128); TwFX.impact(x, y, 1.6); TwFX.fissure(x, y, twAn(S, ANG[i]), 520 - d, { from: 50, speed: 1500 }); })]),
  });
}
// Bury: both hands on the axe at last, a long rising hold: a lane across the whole yard, and a crack bursting along both
// its sides a moment later. Then the axe is stuck fast for three seconds.
{
  const H = [-120, 0], P = [200, 30], AT = 1.75, LEN = 1240, W = 64, OFF = 70;
  const rise = [];
  for (let i = 0; i <= 6; i++) rise.push({ t: 0.35 + i * 0.2, p: { ...HLP.dropShake(i % 2 ? 0.6 + i * 0.2 : i * 0.3), crouch: 4 - i * 0.4, shrug: 1.3 + i * 0.12, hL: { f: 3, s: -3, u: 21 + i }, hR: { f: 2, s: 5, u: 24 + i } } });
  const stuck = [];
  for (let i = 0; i < 8; i++) stuck.push({ t: AT + 0.4 + i * 0.36, p: { ...HLP.wrench(i % 2 ? 1.3 : 0.3), lit: i < 2 ? 1 : 0 } });
  twScene('cbury', {
    name: 'Bury', dur: AT + 4.0, cam: [0, -20], zoom: 1.0,
    hale: { breathe: 0, keys: [
      { t: 0, p: { ...HALE_ONE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.25, p: { ...HLP.dropUp, lit: 1 } },
      ...rise,
      { t: AT, p: { ...HLP.dropDown, crouch: 14, lean: 0.6 } },
      ...stuck,
      { t: AT + 3.5, p: { ...HLP.dropDown, crouch: 7, lean: 0.12, hR: { f: 14, s: 8, u: -4 }, hL: { f: 12, s: -4, u: 0 }, wy: 0.2, wp: 1.0, wlvl: 0 } },
      { t: AT + 4.0, p: { ...HALE_ONE, x: H[0], y: H[1], face: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [
      { t0: 0.25, t1: AT, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: LEN, w: W } },
      { t0: AT, t1: AT + 0.55, s: { k: 'lane', x: H[0] + 60, y: H[1] - OFF, ang: 0, len: LEN - 60, w: 60 } },
      { t0: AT, t1: AT + 0.55, s: { k: 'lane', x: H[0] + 60, y: H[1] + OFF, ang: 0, len: LEN - 60, w: 60 } },
    ],
    ev: [
      [0.3, () => Sfx.play('twLift')],
      [AT - 0.04, S => TwFX.onLand(h => { const [x, y, d] = twAlong(S, H[0], H[1], 0, h, 128); TwFX.impact(x, y, 2.4); Cam.shake(7, 0.5); TwFX.fissure(x, y, twAn(S, 0), LEN - d, { from: 50, speed: 1700 }); })],
      [AT + 0.5, S => { for (const o of [-OFF, OFF]) { const [x, y] = twXY(S, H[0] + 60, H[1] + o); TwFX.fissure(x, y, twAn(S, 0), LEN - 60, { from: 0, speed: 2600 }); for (let d = 80; d < LEN; d += 160) TwFX.later(d / 2600, () => { const [a, b] = twXY(S, H[0] + 60 + d, H[1] + o); FX.dust(a, b, 6, null, { speed: 140, size: 11, up: 80 }); FX.bitBurst(a, b, 2, 4, { cols: TW_CHIPS, speed: 120, up: 120, life: 0.5 }); }); } Sfx.play('twTrench'); }],
      [AT + 0.4, () => Sfx.play('twStuck')], [AT + 1.2, () => Sfx.play('twWrench')], [AT + 2.4, () => Sfx.play('twWrench')], [AT + 3.4, () => Sfx.play('twWrench')],
    ],
  });
}

// ======================================================================== the last stand: Hollow, hauling
// The axe on 200 of rope: it follows his hand, scraping, unless a move throws it (TwStage.axeGo)
const TW_HAUL = { at: s => s };
// a curve he runs on (quadratic, from a through c to e)
const twQuad = (a, c, e, s) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * c[0] + s * s * e[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * c[1] + s * s * e[1]];

// Drag Arc: he runs past you, the axe following on the rope with sparks, swung out wide of his curve: the danger
// arrives 0.4 s after he has gone by. Let him pass and step inside his curve.
{
  const A = [-240, -220], C = [0, 60], E = [240, -220], P = [0, 0], RUN0 = 0.5, RUN = 1.1, LAG = 0.4, WIDE = 135;
  const at = s => twQuad(A, C, E, clamp(s, 0, 1));
  // the outward side of the curve (away from where it turns), and the axe's path out along it
  const out = s => { const [x0, y0] = at(s - 0.01), [x1, y1] = at(s + 0.01), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  const axeAt = s => { const [x, y] = at(s), [nx, ny] = out(s), w = WIDE * Math.sin(Math.PI * clamp(s, 0, 1)); return [x - nx * w, y - ny * w]; };
  const keys = [{ t: 0, p: { ...HOLLOW_IDLE, x: A[0], y: A[1], face: Math.atan2(C[1] - A[1], C[0] - A[0]), lit: 0 } }, { t: 0.2, p: { lit: 1, crouch: 8, lean: 0.3, hR: { f: -14, s: 12, u: -26 } } }];
  for (let i = 0; i <= 10; i++) { const s = i / 10, [x, y] = at(s), [x1, y1] = at(s + 0.02), [x0, y0] = at(s - 0.02); keys.push({ t: RUN0 + s * RUN, p: { ...TWP.hollowRun, x, y, face: Math.atan2(y1 - y0, x1 - x0), hR: { f: -10, s: 12, u: -30 } } }); }
  const [ex, ey] = at(1), fe = Math.atan2(E[1] - C[1], E[0] - C[0]);
  keys.push({ t: RUN0 + RUN + 0.35, p: { ...HOLLOW_IDLE, crouch: 8, lean: -0.2, x: ex + Math.cos(fe) * 50, y: ey + Math.sin(fe) * 50, face: fe, hR: { f: 10, s: 8, u: -20 } } });
  keys.push({ t: RUN0 + RUN + 0.9, p: { ...HOLLOW_IDLE, x: ex + Math.cos(fe) * 56, y: ey + Math.sin(fe) * 56, face: fe + Math.PI * 0.8, lit: 0 } });
  // the warning: the axe's path, in short lanes
  const marks = [], N = 7;
  for (let i = 0; i < N; i++) { const [x0, y0] = axeAt(i / N), [x1, y1] = axeAt((i + 1) / N); marks.push({ t0: 0.1, t1: RUN0 + LAG, s: { k: 'lane', x: x0, y: y0, to: [x1, y1], len: 0, w: 76 } }); }
  for (let i = 0; i < N; i++) marks.push({ ...marks[i], t0: RUN0 + LAG, t1: RUN0 + LAG + RUN * (i + 1) / N + 0.05, full: true, style: 'solid' });
  twScene('udrag', {
    name: 'Drag Arc', dur: RUN0 + RUN + 1.0, cam: [0, -60], zoom: 0.9,
    hollow: { keys },
    hunter: [{ t: 0, at: P, look: -Math.PI / 2 }],
    marks,
    start(S) { S.axeGo = (S2, t) => { if (t < RUN0 + LAG - 0.3) return null; const s = (t - RUN0 - LAG) / RUN; if (s > 1.08) return null; const [x, y] = axeAt(s), [a, b] = twXY(S, x, y); return { x: a, y: b, u: 3, k: clamp((t - RUN0 - LAG + 0.3) / 0.3, 0, 1), hurt: s > 0 && s < 1, scrape: true }; }; },
  });
}
// Overhand: he hauls the rope over his shoulder with his whole body: the axe comes over in a high arc onto where you
// stand, and skids on. Dash out, then off the lane.
{
  const O = [-140, 0], P = [180, 0], AT = 1.35, SK = 0.45, SKID = 280;
  twScene('uover', {
    name: 'Overhand', dur: AT + 1.3, cam: [0, -30], zoom: 1.0,
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1, crouch: 6, lean: -0.2, twist: 0.5, turn: 0.4, hR: { f: -16, s: 10, u: -20 }, hL: { f: -10, s: -6, u: -22 } } },
      // the haul: both fists go up over his right shoulder and he throws his whole weight forward
      { t: 0.55, p: { crouch: 10, lean: -0.3, twist: 0.6, hR: { f: -4, s: 10, u: 10 }, hL: { f: -2, s: 4, u: 6 }, head: -0.1 } },
      { t: 0.9, p: { crouch: 16, lean: 0.7, twist: -0.2, turn: 0, head: 0.4, hR: { f: 18, s: 8, u: -30 }, hL: { f: 20, s: -2, u: -32 } } },
      { t: AT, p: { crouch: 18, lean: 0.72, head: 0.3 } },
      { t: AT + 0.8, p: { ...HOLLOW_IDLE, crouch: 8, lean: 0.2, lit: 0 } },
      { t: AT + 1.3, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [
      { t0: 0.15, t1: AT, s: { k: 'circle', x: P[0], y: P[1], r: 96 } },
      { t0: 0.55, t1: AT + SK, s: { k: 'lane', x: P[0], y: P[1], ang: 0, len: SKID, w: 70 } },
    ],
    start(S) {
      let from = null;
      S.axeGo = (S2, t, axe) => {
        if (t < 0.45 || t > AT + SK + 0.1) { from = null; return null; }
        if (!from) from = { x: axe.x, y: axe.y };
        const [px, py] = twXY(S, P[0], P[1]);
        if (t < AT) { const k = smooth(clamp((t - 0.45) / (AT - 0.45), 0, 1)); return { x: lerp(from.x, px, k), y: lerp(from.y, py, k), u: 4 + Math.sin(Math.PI * k) * 240, spin: k * 9, hurt: false }; }
        const k = 1 - Math.pow(1 - clamp((t - AT) / SK, 0, 1), 2), [sx, sy] = twXY(S, P[0] + SKID * k, P[1]);
        return { x: sx, y: sy, u: 3, scrape: true, hurt: false };
      };
    },
    ev: [[0.5, () => Sfx.play('twThrow')], [AT - 0.03, S => { const [x, y] = twXY(S, P[0], P[1]); TwFX.impact(x, y, 1.8); Cam.shake(5, 0.3); }], [AT + 0.1, () => Sfx.play('twDrag')]],
  });
}
// Dead Weight: every third swing the axe sticks, and he is jerked off his feet by his own rope and lies there
{
  const O = [0, 0];
  twScene('udead', {
    name: 'Dead Weight', dur: 3.2, cam: [0, -20], zoom: 1.1,
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.12, p: { crouch: 4, lean: -0.5, head: -0.4, z: 14, x: O[0] - 20, legs: [[14, 5, -30], [18, -5, -28]], stand: null, hR: { f: -20, s: 10, u: -6 }, hL: { f: -10, s: -12, u: 0 } } },
      { t: 0.4, p: { ...TW_ACTS.hollow.fall.keys[1].p, z: 0, legs: null, x: O[0] - 60, y: O[1] } },
      { t: 2.4, p: { ...TW_ACTS.hollow.fall.keys[1].p, x: O[0] - 60, y: O[1] } },
      { t: 2.9, p: { ...HOLLOW_IDLE, crouch: 10, lean: 0.4, gnd: null, stand: HOLLOW_STAND, x: O[0] - 60, y: O[1] } },
      { t: 3.2, p: { ...HOLLOW_IDLE, x: O[0] - 60, y: O[1] } },
    ] },
    hunter: [{ t: 0, at: [200, 0], look: Math.PI }],
    marks: [],
    ev: [[0.08, () => { Sfx.play('twStuck'); Sfx.play('twTwang'); }], [0.42, S => { FX.dust(S.hollow.x, S.hollow.y, 12, null, { speed: 130, size: 10 }); Sfx.play('twFall', 0.5); }]],
  });
}
Object.assign(TWM, {
  cgaff: { hits: ['gaff', 'chop'] }, cwild: { hits: ['wild', null, 'wild', null, 'wild'] }, cbury: { hits: ['bury', 'burst', 'burst'] },
  udrag: { hits: [] }, uover: { hits: ['over', 'skid'] }, udead: { hits: [] },
});
Object.assign(RANGES.twins, { cgaff: 'mid', cwild: 'mid', cbury: 'far', udrag: 'mid', uover: 'any', udead: 'any' });
const TW_LAST = {
  hale: { slow: 8, sets: [['cwild'], ['cgaff'], ['cbury'], ['cgaff', 'cwild'], ['cwild', 'cgaff']] },
  hollow: { slow: 8, sets: [['udrag'], ['uover'], ['udrag', 'uover'], ['uover', 'udrag'], ['udrag']] },
};
const TW_ALOFT = { slow: 99, sets: [['hdrop'], ['hmow', 'hhaft'], ['hshoulder', 'hround'], ['hdrag'], ['hmow', 'hbare']] };

// The axe dragged on its rope (a thing of the room, drawn lying flat or flying)
class TwDragAxe {
  constructor(b) { this.b = b; this.spr = {}; this.lit = {}; this.x = 0; this.y = 0; this.z = 0; this.thing = true; this.n = 0; this.r = 1; this.noPool = true; this.team = 'prop'; }
  get rig() { return this; }
  update() {}
  draw(ctx) {
    const h = this.b.haul; if (!h) return;
    const L = 84 * TW_LOOK.axe * AU, a = h.ang, up = h.u > 12;
    // (lying: the haft along the rope, the blade flat; flying: turning end over end)
    const w = up ? { x: Math.cos(a) * Math.cos(h.spin), y: Math.sin(a) * Math.cos(h.spin), u: Math.sin(h.spin) } : { x: Math.cos(a), y: Math.sin(a), u: 0.05 };
    const e = up ? { x: -Math.sin(a), y: Math.cos(a), u: 0 } : { x: -Math.sin(a) * 0.3, y: Math.cos(a) * 0.3, u: 0.95 };
    const el = Math.hypot(e.x, e.y, e.u); e.x /= el; e.y /= el; e.u /= el;
    const b = { x: h.x - w.x * L * 0.62, y: h.y - w.y * L * 0.62, u: h.u - w.u * L * 0.62 };
    this.x = h.x; this.y = h.y;
    const J = { root: { x: h.x, y: h.y, u: Math.max(0, h.u - 50) }, O: { x: h.x, y: h.y, u: h.u }, b, w, e };
    pixMon(ctx, J, G.settings.style, TW_AXE_KIT, { rig: this, yaw: 0, ...this.lit, cue: 'haul' + (this.n++ % 100000), fast: true });
  }
}

// ======================================================================== the fight, as staged
{
  const TP = Twins.prototype, base = {};
  for (const k of ['update', 'startMove', 'cleanLane', 'die', 'nextSet', 'sync', 'nearer', 'canPrep', 'greedy', 'land', 'caught', 'updateLane', 'endLane', 'begin', 'takeHit', 'drawUnder', 'drawOver', 'drawBar', 'tie']) base[k] = TP[k];
  const flag = (k, get) => Object.defineProperty(TP, k, { get, configurable: true });
  flag('staged', function () { return ['intro', 'turn', 'dying', 'corpse', 'descend', 'fallen'].includes(this.state); });
  flag('untimed', function () { return this.state === 'turn' || this.state === 'fallen'; });
  flag('barName', function () { return this.act === 3 ? (this.alone === 'hale' ? 'HALE' : 'HOLLOW') : this.act === 1 ? 'HALE AND HOLLOW' : 'HALE AND HOLLOW, TIED'; });
  flag('gaze', function () { return ['turn', 'dying', 'descend', 'fallen'].includes(this.state); });
  flag('shot', function () {
    // (the intro: Hale at the block; up to the gantry when the eye lights; back down as he turns)
    if (this.state === 'intro') return this.t < 3.4 ? { z: 1.2, k: 1, up: 60, at: { x: PIT.cx, y: PIT.cy + 40 } } : this.t < 4.9 ? { z: 1.05, k: 1, up: 190, at: { x: PIT.cx + TW_SEAL.perch[0], y: PIT.cy + TW_SEAL.perch[1] + 40 } } : { z: 1.1, k: 0.75, up: 80 };
    if (this.state === 'descend') return { z: 1.0, k: 0.85, up: lerp(170, 70, clamp(this.t / 1.6, 0, 1)), at: { x: this.hollow.x, y: this.hollow.y + 40 } };
    if (this.state === 'turn') return { z: 1.3, k: 0.9, up: 80 };
    if (this.state === 'fallen' || this.state === 'dying') { const T = this[this.alone || 'hale']; return { z: 1.25, k: 0.9, up: 60, at: { x: T.x, y: T.y } }; }
    return null;
  });
  // the song: none while they tie the knot, then the second; one voice of the canon for the one left
  flag('songNow', function () {
    if (this.state === 'turn' && !this.tieLit) return null;
    if (this.state === 'fallen') return null;
    if (this.act === 3) return 'boss-twins-3' + (this.alone === 'hale' ? 'h' : 'o');
    return undefined;
  });
  // the brothers who can be hit: not one up on the gantry, nor one who has fallen
  TP.up = function (T) { return !(T.st === 'aloft' || T.st === 'gone'); };
  TP.nearer = function (q) {
    const H = this.hale, O = this.hollow;
    if (!this.up(O)) return H;
    if (!this.up(H)) return O;
    return base.nearer.call(this, q);
  };
  TP.sync = function () {
    base.sync.call(this);
    if (this.segs) this.segs = this.segs.filter(s => this.up(this[s.who]));
    // (with one left, the boss is wherever he is)
    if (this.act === 3 && this.alone === 'hollow') { const O = this.hollow; this.x = O.x; this.y = O.y; this.ang = O.ang; this.rig = O.rig; }
  };
  TP.canPrep = function (T) { if (this.act === 3 || T.st === 'aloft' || T.st === 'gone' || (this.aloft && T.who === 'hollow')) return false; return base.canPrep.call(this, T); };
  // (with only one of them able to fight, a move nobody can do is dropped)
  TP.startMove = function (id) { if ((this.act === 3 || this.aloft) && TW_SCENES[id] && !this.able(id)) { this.choose(); this.gapT = 0.3; return; } return base.startMove.call(this, id); };
  // turned toward a, without changing what he is doing
  TP.turnTo = function (T, a, dt, rate = 3) { T.dir += clamp(angDiff(T.dir, a), -rate * dt, rate * dt); };
  TP.greedy = function () { if (this.aloft || this.act === 3) { this.answered = false; return false; } return base.greedy.call(this); };
  TP.nextSet = function () {
    if (this.act === 3) return nextSetOf(this, TW_LAST[this.alone], 3);
    if (this.aloft) { this.aloftN = (this.aloftN || 0) + 1; return nextSetOf(this, TW_ALOFT, 3); }
    return base.nextSet.call(this);
  };

  // ---------------------------------------------------------------- the entrance
  TP.updateIntro = function (dt) {
    const H = this.hale, O = this.hollow, S = this.S, P = TW_SEAL.perch;
    if (this.once('setup')) {
      Stage.letterbox(true); G.lockInput = true;
      H.st = 'staged'; O.st = 'aloft';
      H.enter('xopen', -Math.PI / 2, twYardF()); H.gl = null;
      O.enter('xperch', Math.PI / 2, twYardF()); O.gl = null;
      O.x = PIT.cx + P[0]; O.y = PIT.cy + P[1];
      // the rope from his fist, down the wall and across the stones to the ring on the block
      S.rope.set({ A: twHand(O), B: () => ({ x: PIT.cx + 17, y: PIT.cy + 6, u: 12 }), via: () => ({ x: PIT.cx + P[0], y: PIT.cy - PIT.R + 14, u: 3 }), slack: 0.08, hook: false, fresh: true });
    }
    for (const t of [0.82, 1.62, 2.42]) if (this.t >= t && this.once('whet' + t)) Sfx.play('twWhet');
    if (this.t > 3.05 && this.once('twitch')) { S.rope.slack = 0.0; Sfx.play('twRope'); }
    if (this.t > 3.3 && this.once('slack')) S.rope.slack = 0.08;
    if (this.t > 3.7 && this.once('eye1')) { O.enter('xperch1', Math.PI / 2, twYardF()); O.gl = null; const h = O.rig.J && O.rig.J.head; if (h) TwFX.glint({ x: h.x, y: h.y, u: h.u }); Sfx.play('twHum'); }
    if (this.t > 5.55 && this.once('eye2')) { Sfx.play('twRoar'); Cam.shake(3, 0.3); }
    if (this.t < 7.0) return;
    H.st = 'free'; H.enter('rest', H.ang);
    Stage.letterbox(false); G.lockInput = false;
    this.aloft = true; this.aloftN = 0;
    this.go('idle'); this.gapT = 0.5;
  };
  // Hollow comes down the rope; the hook lands at the hunter's feet; then his first Hook, slow
  TP.descend = function () {
    this.queue = []; this.go('descend');
    const O = this.hollow, P = G.player, [px, py] = TW_SEAL.perch;
    twDownAct(Math.atan2(P.y - (PIT.cy + py + 70), P.x - (PIT.cx + px)));
    O.st = 'staged'; O.enter('xdown', Math.PI / 2, twYardF()); O.gl = null;
    this.S.rope.set({ A: () => ({ x: PIT.cx + px, y: PIT.cy + py - 30, u: twPerchU() + 6 }), B: () => ({ x: PIT.cx + 17, y: PIT.cy + 6, u: 12 }), via: () => ({ x: PIT.cx + px, y: PIT.cy - PIT.R + 14, u: 3 }), slack: 0.08, hook: false });
  };
  // FIGHT AGAIN or the lab from a later act: Hollow is already down in the yard, the block split, the pair tied
  const labForm = TP.labForm;
  TP.labForm = function (a) {
    if (a >= 2 && (this.aloft || this.hollow.st === 'aloft' || this.hollow.st === 'gone')) {
      const O = this.hollow; this.S.rope.off(); this.aloft = false;
      O.x = PIT.cx + 140; O.y = PIT.cy + 60; O.z = 0; O.st = 'free'; O.enter('rest', O.ang); O.gl = null;
      if (!TW_BLOCK.split) this.splitBlock();
      this.tieDue = false; this.noose = false; this.tieLit = true;
    }
    return labForm.call(this, a);
  };
  TP.updateDescend = function (dt) {
    const O = this.hollow, S = this.S, P = G.player;
    if (this.t > 0.95 && this.once('hookfall')) {
      // the hook drops at the hunter's feet, a step short
      const a = angTo(P, O), x = P.x + Math.cos(a) * 34, y = P.y + Math.sin(a) * 34;
      this.hookAt = { x, y, u: 2 };
      const t0 = this.t;
      S.rope2.set({ A: twHand(O), B: () => { const k = clamp((this.t - t0) / 0.3, 0, 1), q = this.hookAt || { x, y, u: 2 }; return k < 1 ? { x, y, u: lerp(140, 2, k * k) } : q; }, slack: 0.15, hook: true, fresh: true });
      TwFX.later(0.3, () => { TwFX.bite({ x, y, u: 2 }); FX.dust(x, y, 6, null, { speed: 90, size: 8 }); });
      this.rope2T = 0;
    }
    if (this.t > 1.42 && this.once('land')) { S.rope.off(); FX.dust(O.x, O.y, 12, null, { speed: 150, size: 10 }); Sfx.play('twFall', 0.4); }
    // he reels the hook back in
    if (this.hookAt && this.t > 1.9) { const h = O.rig.J.aR[2], k = clamp((this.t - 1.9) / 0.6, 0, 1); this.hookAt = { x: lerp(this.hookAt.x, h.x, k), y: lerp(this.hookAt.y, h.y, k), u: lerp(2, h.u, k) }; }
    if (this.t > 2.55 && this.once('home')) { S.rope2.off(); this.hookAt = null; }
    if (this.t < 2.9) return;
    O.st = 'free'; O.enter('rest', O.ang); O.hitAt = G.simTime;
    this.aloft = false;
    this.queue = ['ohook']; this.slowNext = TW_SEAL.slowHook;
    this.go('idle'); this.gapT = 0.15;
  };
  // (Hollow's swings aim at where the hunter stands, wherever Hollow is: he sets off from there)
  const place = TP.place;
  TP.place = function (id) {
    if (!['udrag', 'uover'].includes(id)) return place.call(this, id);
    const pl = place.call(this, id), D = TW_SCENES[id], h0 = D.hunter[0].at, P = this.target(), c = Math.cos(pl.rot), n = Math.sin(pl.rot);
    return { mid: { x: P.x - (h0[0] * c - h0[1] * n), y: P.y - (h0[0] * n + h0[1] * c) }, rot: pl.rot };
  };
  TP.begin = function (id, L = this.main) {
    L.S.axeGo = null;
    base.begin.call(this, id, L);
    if (L.sc && id === 'ohook' && this.slowNext) { L.sc.slow = this.slowNext; this.slowNext = 0; }
    if (L.sc && this.act === 3 && ['udrag', 'uover'].includes(id)) this.swings = (this.swings || 0) + 1;
  };
  TP.updateLane = function (L, dt) {
    const sc = L.sc;
    if (sc && sc.slow) dt *= sc.slow;
    // (the Gaff's pull: to his feet, and the scene goes on to the chop)
    const pull = sc && sc.pull && sc.pull.keep ? sc.pull : null;
    if (pull) {
      sc.pull = null; const P = G.player;
      pull.t += dt; const k = smooth(clamp(pull.t / pull.dur, 0, 1));
      P.x = lerp(pull.x0, pull.x1, k); P.y = lerp(pull.y0, pull.y1, k); P.kx = P.ky = P.vx = P.vy = 0;
    }
    base.updateLane.call(this, L, dt);
    if (pull && L.sc === sc && pull.t < pull.dur) sc.pull = pull;
  };

  // ---------------------------------------------------------------- the Tie
  TP.land = function (L, m, B, full) {
    if (B === TW_BLOWS.sentence && this.tieDue && !TW_BLOCK.split) this.splitBlock();
    return base.land.call(this, L, m, B, full);
  };
  TP.splitBlock = function () {
    TW_BLOCK.split = G.simTime || 1e-3;
    Sfx.play('twCrack'); Cam.shake(6, 0.4);
    FX.bitBurst(PIT.cx, PIT.cy, 14, 24, { cols: ['#3f2c1d', '#55402c', '#2b1e14'], speed: 260, up: 260, life: 0.8 });
    // the iron ring rolls away across the flags, rings, and settles
    const a = angTo(this.hollow, { x: PIT.cx, y: PIT.cy }) + 0.5;
    this.ring = { x0: PIT.cx + 17, y0: PIT.cy + 6, x1: PIT.cx + 17 + Math.cos(a) * 170, y1: PIT.cy + 6 + Math.sin(a) * 170, t: 0 };
    for (const [t, v] of [[0.35, 0.7], [0.8, 0.5], [1.2, 0.35], [1.5, 0.2]]) TwFX.later(t, () => Sfx.play('twClack', v));
  };
  TP.tie = function () {
    if (!TW_BLOCK.split) this.splitBlock();
    base.tie.call(this);
    this.tieLit = false;
  };
  TP.updateTie = function (dt) {
    const H = this.hale, O = this.hollow, S = this.S, ring = this.ring, rp = ring ? { x: lerp(ring.x0, ring.x1, 1 - Math.pow(1 - clamp(ring.t / 1.5, 0, 1), 2)), y: lerp(ring.y0, ring.y1, 1 - Math.pow(1 - clamp(ring.t / 1.5, 0, 1), 2)) } : H;
    // 0-1.6: Hollow looks at the ring on the ground, then at his brother. Hale waits at the block
    if (this.t < 2.0) {
      this.stand(H, angTo(H, { x: PIT.cx, y: PIT.cy }), dt, 2);
      if (this.t < 0.3) this.stand(O, angTo(O, rp), dt, 3); else { if (this.once('look')) O.enter('xlook', O.ang); this.turnTo(O, this.t < 1.2 ? angTo(O, rp) : angTo(O, H), dt, 3); }
    }
    // 1.8: Hale turns his back to him
    else if (this.t < 3.2) {
      this.stand(H, angTo(O, H), dt, 2.2);
      const a = angTo(H, O), bx = H.x + Math.cos(a) * 52, by = H.y + Math.sin(a) * 52;
      if (this.walk(O, bx, by, dt, 12)) this.stand(O, angTo(O, H), dt, 4);
    } else { this.turnTo(H, angTo(O, H), dt, 2); this.turnTo(O, angTo(O, H), dt, 4); }
    if (this.t > 3.2 && this.once('thread')) { O.enter('xthread', O.ang); S.rope2.set({ A: twHand(O), B: TwR.belt(S), slack: 0.4, hook: false, fresh: true }); Sfx.play('twKnot'); }
    if (this.t > 4.2 && this.once('tight')) { S.rope2.slack = 0.02; Sfx.play('twTwang'); TwFX.fibres(H.x, H.y, 30, 10); H.enter('xsigh', H.ang); }
    // both eyes together for the first time; one bar of silence, then the hit
    if (this.t > 5.4 && this.once('lit')) { this.tieLit = true; H.litOn = 1; O.litOn = 1; S.rope2.litGo = 1; this.act = 2; Sfx.play('twRoar'); Cam.shake(6, 0.4); FX.ring(H.x, H.y, 30, 300, '#e9e2d4', 0.5, 8); }
    if (this.t < 6.4) return;
    S.rope2.off(); H.litOn = 0; O.litOn = 0;
    for (const T of this.pair) if (T.id !== 'rest') { T.st = 'free'; T.enter('rest', T.ang); }
    Stage.letterbox(false); Stage.darken(0);
    this.nextAct(2);
  };

  // ---------------------------------------------------------------- the last stand
  TP.die = function () {
    if (this.act === 3) return this.ending();
    if (this.state === 'fallen') return;
    // the more wounded falls; the other stands alone
    const fallen = this.dmg.hale >= this.dmg.hollow ? 'hale' : 'hollow';
    this.fallenWho = fallen; this.alone = fallen === 'hale' ? 'hollow' : 'hale';
    this.hp = 1; this.queue = [];
    this.cleanScene(); this.S.rope.off(); this.S.rope2.off();
    G.lockInput = true; Stage.letterbox(true);
    feel(5, this);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    if (G.player.wrap) G.player.freed();
    const F = this[fallen], A = this[this.alone];
    for (const T of this.pair) { this.stopPrep(T); T.flash = 0; }
    F.st = 'gone'; F.litOn = 0; F.enter('fall', F.ang);
    A.st = 'staged'; A.enter('rest', A.ang);
    Sfx.play('twFall', 1);
    this.go('fallen');
  };
  TP.updateFallen = function (dt) {
    const H = this.hale, O = this.hollow, S = this.S;
    if (this.alone === 'hale') {
      // Hollow folds like an empty coat; Hale's eye flickers; he reels him in and lifts him onto his back
      if (this.t > 0.6 && this.once('dust')) FX.bitBurst(O.x, O.y, 30, 16, { cols: ['#6f6962', '#857e75', '#3e3a36'], speed: 60, up: 90, life: 1.4 });
      H.litOn = this.t < 1.2 ? ((this.t * 9) | 0) % 3 === 0 ? 0 : 1 : this.t < 2.0 ? 1 : H.litOn;
      if (this.t < 1.3) { this.stand(H, angTo(H, O), dt, 3); return; }
      if (this.once('reel')) { H.enter('xreel', angTo(H, O)); S.rope2.set({ A: TwR.hand(S, 'hale', 'R'), B: () => { const J = O.rig.J, c = J && J.chest; return c ? { x: c.x, y: c.y, u: c.u } : { x: O.x, y: O.y, u: 20 }; }, slack: 0.05, hook: false, fresh: true }); this.dragFrom = { x: O.base.x, y: O.base.y }; }
      if (this.t < 3.0) {
        const a = angTo(H, this.dragFrom), to = { x: H.x + Math.cos(a) * 58, y: H.y + Math.sin(a) * 58 }, k = smooth(clamp((this.t - 1.3) / 1.6, 0, 1));
        O.base = { x: lerp(this.dragFrom.x, to.x, k), y: lerp(this.dragFrom.y, to.y, k) };
        if (((this.t * 2.5) | 0) !== (((this.t - dt) * 2.5) | 0)) { Sfx.play('twRope', 0.6); FX.dust(O.x, O.y, 3, null, { speed: 40, size: 7 }); }
        return;
      }
      if (this.once('kneel')) { S.rope2.off(); H.enter('xkneel', H.ang); }
      if (this.t < 4.2) return;
      if (this.once('lift')) {
        H.enter('getup', H.ang); this.carry(true, false);
        Sfx.play('twLift'); FX.dust(H.x, H.y, 10, null, { speed: 90, size: 9 }); TwFX.fibres(H.x, H.y, 50, 14);
      }
      if (this.t > 5.0 && this.once('relit')) { this.carry(true, true); const h = O.rig.J && O.rig.J.head; if (h) TwFX.glint({ x: h.x, y: h.y, u: h.u }); Sfx.play('twHum'); }
      if (this.t < 6.0) return;
    } else {
      // Hale drops to his knees, then down, and the yard shakes; Hollow stands at the end of a tight rope
      if (this.once('rope')) S.rope2.set({ A: TwR.hand(S, 'hollow', 'R'), B: TwR.belt(S), slack: 0.02, hook: false, fresh: true });
      if (this.t > 0.9 && this.once('thud')) { Cam.shake(10, 0.6); FX.dust(H.x, H.y, 22, null, { speed: 200, size: 12 }); Sfx.play('twTrench', 0.6); }
      const a = angTo(H, O), back = { x: H.x + Math.cos(a) * 40, y: H.y + Math.sin(a) * 40 };
      if (this.t < 2.0) { this.stand(O, angTo(O, H), dt, 2); return; }
      if (this.t < 4.0 && !this.did.sat) { S.rope2.slack = 0.3; if (this.walk(O, back.x, back.y, dt, 14)) { this.did.sat = true; this.satAt = this.t; O.enter('xsit', angTo(H, O)); } return; }
      if (!this.did.sat && this.once('sitlate')) { this.did.sat = true; this.satAt = this.t; O.enter('xsit', angTo(H, O)); }
      if (this.t < this.satAt + 1.6) return;
      if (this.once('rise')) { O.enter('getup', O.ang); S.rope2.off(); }
      if (this.t < this.satAt + 2.3) return;
      // he can't lift the axe; he ties the rope to the haft under the head
      if (this.once('strain')) { this.dropAxe(); O.dir = angTo(O, this.haul); O.enter('xstrain', angTo(O, this.haul)); Sfx.play('twWrench'); }
      if (this.t > this.satAt + 3.2 && this.once('jerk')) { this.haul.u = 14; TwFX.later(0.15, () => { if (this.haul) { this.haul.u = 3; Sfx.play('twAxeStone', 0.5); } }); }
      if (this.t > this.satAt + 3.9 && this.once('tied')) { Sfx.play('twKnot'); this.haulRope.set({ A: TwR.hand(S, 'hollow', 'R'), B: () => this.haftEnd(), slack: 0.3, hook: false, fresh: true }); }
      if (this.t > this.satAt + 4.5 && this.once('breath')) { O.enter('rest', O.ang); TwFX.breath(O); Sfx.play('twBreath', 1); }
      if (this.t < this.satAt + 5.3) return;
    }
    this.lastStand();
  };
  // Hollow on Hale's back (or off it)
  TP.carry = function (on, lit) {
    const O = this.hollow;
    this.carried = on;
    if (on) { O.enter(lit ? 'xcarried1' : 'xcarried', 0, this.backF()); O.gl = null; }
  };
  TP.backF = function () { const H = this.hale, a = H.ang, d = 15; return { ox: H.x - Math.cos(a) * d, oy: H.y - Math.sin(a) * d, hx: 0, hy: 0, rot: a }; };
  // Hale's axe left on the stones for Hollow, and the rope he will drag it by
  TP.dropAxe = function () {
    const H = this.hale, X = H.rig.J && H.rig.J.axe;
    let at = { x: H.x + Math.cos(H.ang) * 60, y: H.y + Math.sin(H.ang) * 60 };
    if (X && !H.rig.noAxe) { const q = H.rig.axeAt(X.L / AU * 0.7); if (q) at = { x: q.x, y: q.y }; }
    H.rig.noAxe = true;
    this.haul = { x: at.x, y: at.y, u: 3, ang: angTo(at, this.hollow), spin: 0, vx: 0, vy: 0, hurtAt: new Map() };
    this.haulRope = this.haulRope || new TwRope();
    if (!this.haulThing) { this.haulThing = new TwDragAxe(this); G.room.things.push(this.haulThing); }
  };
  // where the rope is tied: the haft just under the head
  TP.haftEnd = function () { const h = this.haul, L = 84 * TW_LOOK.axe * AU * 0.3; return { x: h.x + Math.cos(h.ang) * L, y: h.y + Math.sin(h.ang) * L, u: h.u + 2 }; };
  TP.lastStand = function () {
    const A = this[this.alone];
    this.act = 3; this.maxHp = this.hp = Math.round(TW_FIGHT.hp * TW_SEAL.stand);
    this.dmg = { hale: 0, hollow: 0 }; this.swings = 0; this.enrage = 0; this.setIdx = 0; this.loops = 0; this.queue = [];
    A.st = 'free'; A.stag = 0; A.enter('rest', A.ang); A.hitAt = G.simTime;
    if (this.alone === 'hale') this.hale.sharp = false;
    Stage.letterbox(false); G.lockInput = false;
    this.go('idle'); this.gapT = 0.8; this.breathT = 2;
  };
  // the axe, between moves: it follows his hand on its rope, scraping
  TP.stepHaul = function (dt) {
    const h = this.haul, O = this.hollow, L = (this.laneOf && this.laneOf(O)) || this.main;   // (Red: he may haul it in the side lane)
    if (!h) return;
    const go = L.sc && L.S.axeGo ? twIn(L.T, () => L.S.axeGo(L.S, L.T.t, h)) : null;
    const x0 = h.x, y0 = h.y;
    if (go) {
      const k = go.k === undefined ? 1 : go.k;
      h.x = lerp(h.x, go.x, k); h.y = lerp(h.y, go.y, k); h.u = go.u; h.spin = go.spin || 0;
      h.hurt = go.hurt !== false && (go.hurt || h.u < 20);
    } else {
      h.hurt = false; h.u = Math.max(3, h.u - 600 * dt); h.spin = 0;
      const d = dist(h, O), R = TW_SEAL.rope;
      if (d > R && this.state !== 'fallen') { const a = angTo(O, h); h.x = O.x + Math.cos(a) * R; h.y = O.y + Math.sin(a) * R; }
    }
    const [cx, cy] = this.inPit(h.x, h.y, 50); h.x = cx; h.y = cy;
    const v = Math.hypot(h.x - x0, h.y - y0) / Math.max(dt, 1e-4);
    if (v > 20 && h.u < 8) h.ang = Math.atan2(O.y - h.y, O.x - h.x);
    if (v > 60 && h.u < 8 && Math.random() < 0.7) FX.spark(h.x, h.y, { z: 2, vx: rand(-60, 60), vy: rand(-50, 50), vz: rand(50, 130), life: 0.3, size: 3, color: '#ffd9a0', grav: 300 });
    if (v > 120 && h.u < 8 && (this.scrapeT = (this.scrapeT || 0) - dt) <= 0) { this.scrapeT = 0.28; Sfx.play('twDrag', 0.5); }
    // the dragged axe hurts what it runs over (only in a swing: walking, it trails harmlessly)
    if (h.hurt && v > 140 && (this.act === 3 || this.exchanged) && (this.state === 'move' || (L.sc && L.st === 'move'))) {
      for (const q of hostilesOf('foe')) {
        if (q.dead || dist(q, h) > TW_SEAL.axeR + (q.r || 0)) continue;
        if ((h.hurtAt.get(q) || 0) > G.simTime) continue;
        h.hurtAt.set(q, G.simTime + 0.6);
        this.strike(q, TW_BLOWS.drag, O, { k: 'circle', x: h.x, y: h.y });
      }
    }
    this.haulRope.step(dt);
  };
  TP.cleanLane = function (L) {
    if (L === this.main) { L.S.axeGo = null; if (this.act === 3 && this.alone === 'hale' && L.sc) this.S.rope.off(); }
    return base.cleanLane.call(this, L);
  };
  TP.endLane = function (L, quiet) {
    const id = L.sc && L.sc.id;
    base.endLane.call(this, L, quiet);
    // every third swing the axe sticks
    if (L === this.main && this.act === 3 && this.alone === 'hollow' && ['udrag', 'uover'].includes(id) && this.swings % TW_SEAL.deadEvery === 0) { this.queue.unshift('udead'); this.gapT = 0.02; }
  };
  TP.caught = function (L, kind, hit, s) {
    if (kind === 'gaff') {
      const P = G.player;
      if (hit && P.coatSlip && P.coatSlip()) hit = false;
      if (!hit) return;
      L.S.caught = true;
      const H = this.hale, a = angTo(H, P), h = this.parts.hook.broken ? 0.5 : 1;
      L.sc.pull = { t: 0, dur: 0.45, x0: P.x, y0: P.y, x1: lerp(P.x, H.x + Math.cos(a) * 90, h), y1: lerp(P.y, H.y + Math.sin(a) * 90, h), keep: true };
      return;
    }
    return base.caught.call(this, L, kind, hit, s);
  };
  TP.takeHit = function (dmg, src, opts = {}) {
    if (this.state === 'move' && this.main.sc && this.main.sc.id === 'udead' && this.main.T.t > 0.35 && this.main.T.t < 2.5) dmg *= TW_SEAL.lying;
    return base.takeHit.call(this, dmg, src, opts);
  };

  // ---------------------------------------------------------------- the endings
  TP.ending = function () {
    if (this.state === 'dying') return;
    this.hp = 0; this.queue = [];
    this.cleanScene(); this.S.rope.off(); this.S.rope2.off();
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    if (G.player.wrap) G.player.freed();
    const A = this[this.alone];
    A.st = 'staged'; A.enter('reel', A.ang);
    Sfx.play(this.alone === 'hale' ? 'twSnarl' : 'twCrack');
    this.go('dying');
  };
  TP.updateDying = function (dt) {
    const H = this.hale, O = this.hollow, P = G.player;
    if (this.alone === 'hale') {
      // he sits down heavily on the split block, back to the hunter, his brother on his back; both eyes go out
      const to = { x: PIT.cx, y: PIT.cy + 52 }, away = angTo(P, to);
      if (!this.did.sat) {
        if (this.t < 0.7) return;
        if (this.walk(H, to.x, to.y, dt, 14) || this.t > 4) { this.did.sat = true; this.satAt = this.t; H.dir = away; H.enter('xsit', away); }
        return;
      }
      if (this.t < this.satAt + 0.5) { H.dir += clamp(angDiff(H.dir, away), -3 * dt, 3 * dt); return; }
      if (this.once('thud')) { Cam.shake(4, 0.3); FX.dust(H.x, H.y, 12, null, { speed: 120, size: 10 }); Sfx.play('twFall', 0.6); }
      if (this.t > this.satAt + 1.6 && this.once('out')) { H.litOn = 0; this.carry(true, false); Sfx.play('twBreath', 0.6); }
      if (this.t < this.satAt + 3.2) return;
    } else {
      // he lies down beside Hale and pulls the slack of the rope over them both; the eye goes out
      const a = angTo(H, P) + Math.PI / 2, to = { x: H.x + Math.cos(a) * 46, y: H.y + Math.sin(a) * 46 };
      if (!this.did.lay) {
        if (this.t < 0.7) return;
        if (this.walk(O, to.x, to.y, dt, 12) || this.t > 4) { this.did.lay = true; this.layAt = this.t; O.dir = angTo(O, H) + 0.6; O.enter('xlie', O.dir); }
        return;
      }
      if (this.t > this.layAt + 1.3 && this.once('cover')) {
        const S = this.S, mid = { x: (H.x + O.x) / 2, y: (H.y + O.y) / 2 }, b = angTo(H, O);
        S.rope2.set({ A: () => ({ x: mid.x - Math.cos(b) * 70, y: mid.y - Math.sin(b) * 70, u: 2 }), B: () => ({ x: mid.x + Math.cos(b) * 70, y: mid.y + Math.sin(b) * 70, u: 2 }), slack: 0.5, hook: false, fresh: true,
          init: (k, p, q) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), u: 40 * Math.sin(Math.PI * k) }) });
        Sfx.play('twRope', 0.7);
      }
      if (this.t > this.layAt + 2.4 && this.once('out')) { O.litOn = 0; Sfx.play('twBreath', 0.5); }
      if (this.t < this.layAt + 3.6) return;
    }
    this.state = 'corpse';
    Stage.letterbox(false);
    onBossDead();
  };

  // ---------------------------------------------------------------- each step
  TP.update = function (dt) {
    const S = this.S, H = this.hale, O = this.hollow;
    // (the act 1 line: the first Sentence comes first, then the Tie)
    if (this.state === 'idle' && this.act === 1 && !this.aloft && this.hp <= this.least + 1 && !this.tieDue) { this.tieDue = true; this.tieAt = G.simTime; this.noose = true; this.sentAt = -99; }
    if (this.tieDue && this.act === 1 && this.state === 'idle' && G.simTime - this.tieAt > 14) this.noose = false;
    // Hollow comes down after two sets (or as soon as the bar reaches the line)
    if (this.state === 'idle' && this.aloft && !this.main.sc && (this.aloftN >= TW_SEAL.aloftSets && !this.queue.length || this.hp <= this.least + 1)) { this.cleanLane(this.main); this.descend(); }
    if (this.state === 'descend') this.updateDescend(dt);
    if (this.state === 'fallen') this.updateFallen(dt);
    // (in the last stand, the one carried is moved only here, after Hale)
    const carried = this.carried;
    if (carried) O.carryTick = false;
    base.update.call(this, dt);
    if (carried) {
      // (his chest kept at his brother's shoulders, however low Hale crouches or kneels)
      const JH = H.rig.J, JO = O.rig.J;
      if (JH && JH.chest && JO && JO.chest) { const want = JH.chest.u - (JO.chest.u - O.z) - 4; this.carryZ = this.carryZ === undefined ? want : chase(this.carryZ, want, 6, dt); for (const id of ['xcarried', 'xcarried1']) for (const k of twFulls(TW_ACTS.hollow[id])) k.z = Math.max(0, this.carryZ) / (AU * 1.35); }
      O.frame = this.backF(); O.carryTick = true; O.update(dt); O.carryTick = undefined;
    }
    // (the ropes and the dragged axe move here when no scene of theirs is running)
    if (!this.main.sc && !this.side.sc) { S.rope.step(dt); S.rope2.step(dt); }
    if (this.ring) this.ring.t += dt;
    if (this.haul) this.stepHaul(dt);
    // Hollow alone breathes, and it is his brother's breath
    if (this.act === 3 && this.alone === 'hollow' && this.state !== 'corpse' && (this.breathT -= dt) <= 0) { this.breathT = rand(2.8, 3.6); TwFX.breath(O); Sfx.play('twBreath', 0.8); }
    // Hale carrying: only the rope creaking on his back
    if (this.act === 3 && this.alone === 'hale' && this.state !== 'corpse' && (this.breathT -= dt) <= 0) { this.breathT = rand(1.4, 2.2); Sfx.play('twRope', 0.35); }
  };
  // the body carried is stepped once, after Hale has moved
  {
    const bu = TwBody.prototype.update;
    TwBody.prototype.update = function (dt) { if (this.carryTick === false) return; return bu.call(this, dt); };
  }
  // Hale stops breathing aloud once he carries his brother
  {
    const br = TwFX.breath;
    TwFX.breath = function (T) { const b = G.boss; if (b && b.type === 'twins' && b.act === 3 && b.alone === 'hale' && T === b.hale) return; return br.call(this, T); };
  }

  // ---------------------------------------------------------------- drawing
  TP.drawUnder = function (g) {
    base.drawUnder.call(this, g);
    if (this.haulRope) this.haulRope.draw(g, true);
    if (this.state === 'intro' || this.aloft || this.state === 'descend') twDrawGantry(g);
    if (this.ring) twDrawRing(g, this.ring);
  };
  TP.drawOver = function (g) {
    base.drawOver.call(this, g);
    if (this.haulRope) this.haulRope.draw(g, false);
    // the whetstone in Hale's left hand while he sits at the block
    if (this.state === 'intro' && this.t > 0.4 && this.t < 3.2) twDrawStone(g, this.hale);
    // Hale carrying: his brother's hook in his left fist (unless it is out on the rope)
    if (this.act === 3 && this.alone === 'hale' && !this.S.rope.on) twDrawFistHook(g, this.hale);
  };
  TP.drawBar = function (bx, by, bw, col) {
    if (this.act !== 3) return base.drawBar.call(this, bx, by, bw, col);
    const T = this[this.alone];
    bar(bx, by, bw, 14, this.hp / this.maxHp, col);
    bar(bx + bw / 2 - 150, by + 22, 300, 6, T.stag / PARTS.full, T.st === 'down' ? '#ffffff' : '#ffd75a');
  };
}

// ---- drawing helpers
const twSealPx = (L, p, u) => [Math.round(scrX(p.x, p.y) * ART_S), Math.round(scrY(p.x, p.y, u === undefined ? p.u || 0 : u) * ART_S)];
// the gantry: a black beam out from the top of the north wall, with its brace
function twDrawGantry(g) {
  const [px, py] = TW_SEAL.perch, L = PixLayer.begin(g), W = ['#0d0b09', '#1a140f', '#2a2018', '#3a2c20'].map(PK);
  const u = twPerchU() - 5, x = PIT.cx + px, y0 = PIT.cy - PIT.R + 6, y1 = PIT.cy + py + 26;
  for (let k = 0; k <= 24; k++) {
    const y = lerp(y0, y1, k / 24), [X, Y] = twSealPx(L, { x, y }, u);
    L.row(X - 10, Y - 2, 21, W[2]); L.row(X - 10, Y - 1, 21, W[1]); L.row(X - 10, Y, 21, W[0]); L.row(X - 10, Y - 3, 21, W[3]);
  }
  // the brace down to the wall
  for (let k = 0; k <= 20; k++) { const q = k / 20, [X, Y] = twSealPx(L, { x, y: lerp(y0, lerp(y0, y1, 0.6), q) }, lerp(u - 40, u, q)); L.row(X - 2, Y, 5, W[1]); }
  L.end();
}
function twDrawRing(g, r) {
  const k = 1 - Math.pow(1 - clamp(r.t / 1.5, 0, 1), 2), x = lerp(r.x0, r.x1, k), y = lerp(r.y0, r.y1, k);
  const hop = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 10, roll = k < 1, L = PixLayer.begin(g), I = ['#0d0c10', '#2c2a34', '#5a5666', '#8a8696'].map(PK);
  const [X, Y] = twSealPx(L, { x, y }, hop);
  for (let a = 0; a < 18; a++) { const t = a / 18 * TAU, rx = roll ? 2 : 4, ry = roll ? 4.4 : 2.2; L.dot(Math.round(X + Math.cos(t) * rx), Math.round(Y - 4 + Math.sin(t) * ry), a < 5 ? I[3] : a < 10 ? I[2] : I[1]); }
  L.end();
}
function twDrawStone(g, T) {
  const J = T.rig.J, h = J && J.aL && J.aL[2]; if (!h) return;
  const L = PixLayer.begin(g), [X, Y] = twSealPx(L, h);
  L.row(X - 2, Y - 1, 4, PK('#8a8f96')); L.row(X - 2, Y, 4, PK('#5b6068')); L.dot(X - 1, Y - 1, PK('#c9ced4'));
  L.end();
}
function twDrawFistHook(g, T) {
  const J = T.rig.J, h = J && J.aL && J.aL[2]; if (!h) return;
  const L = PixLayer.begin(g), [X, Y] = twSealPx(L, h), I = ['#0d0c10', '#2c2a34', '#5a5666', '#e9e2d4'].map(PK);
  // the shank down out of his fist and the curve of the hook
  for (let i = 0; i < 7; i++) L.dot(X, Y + i, i < 2 ? I[2] : I[1]);
  for (let a = 0; a < 8; a++) { const t = Math.PI * (a / 7); L.dot(Math.round(X + 3 - Math.cos(t) * 3), Math.round(Y + 7 + Math.sin(t) * 3), a === 7 ? I[3] : I[1]); }
  L.end();
}
// the block, split to its step once the Tie's cleave lands
{
  const draw = TW_BLOCK.draw;
  TW_BLOCK.draw = function (ctx) {
    if (!this.split || !G.boss || G.boss.type !== 'twins') return draw.call(this, ctx);
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y) * ART_S);
    const S = ['#2a2724', '#3e3a36', '#56514b', '#6f6962', '#857e75'].map(PK), W = ['#1a120c', '#2b1e14', '#3f2c1d', '#55402c'].map(PK), D = PK('#0a0705');
    L.oval(X, Y + 1, 30, 19, S[0]); L.oval(X, Y, 30, 18, S[1]); L.oval(X, Y - 2, 29, 17, S[2]); L.oval(X, Y - 3, 27, 15, S[3]);
    // two halves leaning apart, the split between them black, and a crack through the step
    const bh = 12, top = Y - 4 - bh;
    for (const [dx, lean] of [[-9, -2], [9, 2]]) {
      for (let y = 0; y < bh; y++) L.row(X + dx - 7 + Math.round(lean * (1 - y / bh)), top + 8 + y, 14, y < 2 ? W[2] : y > bh - 3 ? W[0] : W[1]);
      for (let y = 0; y < 9; y++) L.row(X + dx - 7 + lean, top + y, 14, y < 3 ? W[3] : W[2]);
    }
    for (let y = -3; y < bh + 8; y++) L.dot(X + (y % 3 === 0 ? 1 : 0), top + y, D);
    for (let i = 0; i < 12; i++) L.dot(X + (i % 2), Y - 3 + i, S[0]);
    L.end();
  };
}

// ---- the last stand's music: the second song with one voice of the canon gone
// Hale alone: only the low voice, on trombones and cellos over a slow drum. Hollow alone: only the solo violin, high
// and fast over trembling strings.
{
  const T2 = SONGS['boss-twins-2'];
  const keep = (list, map) => ({ ...T2, rise: null, sections: T2.sections.map(s => ({ ...s, build: () => { const ev = s.build().filter(e => list.includes(e.inst)); return map ? ev.flatMap(map) : ev; } })) });
  SONGS['boss-twins-3h'] = { ...keep(['vc', 'cb', 'bdrum', 'timp', 'timproll', 'odaiko', 'gong', 'tuba'], e => (e.inst === 'vc' ? [e, { ...e, inst: 'tbn', v: e.v * 0.8 }] : [e])),
    title: 'HALE AND HOLLOW · HALE', name: 'Carried', bpm: 84, mix: { ...T2.mix, tbn: 0.36, vc: 0.44, bdrum: 0.4 } };
  SONGS['boss-twins-3o'] = { ...keep(['vln', 'vlnspic', 'gmtrem', 'vctrem', 'vla'], e => (e.inst === 'vln' ? [{ ...e, m: e.m + 12 }] : [e])),
    title: 'HALE AND HOLLOW · HOLLOW', name: 'Hauling', bpm: 132, mix: { ...T2.mix, vln: 0.44, gmtrem: 0.3 } };
}

// each fight starts with the block whole
{
  const place = BOSSES.twins.place;
  BOSSES.twins.place = function (room) { TW_BLOCK.split = 0; return place.call(this, room); };
}

// one lighting up high on the gantry: his aura flares off him, not off the stones below
{
  const roar = TwFX.roar;
  TwFX.roar = function (T) { if (T && T.z > 30) { const c = T.rig.J && T.rig.J.chest; if (c && typeof TwAura !== 'undefined') TwAura.burst(T, c.x, c.y, twN(12), { out: 1.3 }); return; } return roar.call(this, T); };
}
// (nor off his feet, which stay on the stones below him while he is up there)
{
  const points = TwAura.points;
  TwAura.points = function (T) { const L = points.call(this, T); return T.z > 30 ? L.filter(([q]) => q && (q.u || 0) > 20) : L; };
}
