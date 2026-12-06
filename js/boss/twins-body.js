'use strict';
// Hale's and Hollow's bodies: what plays their movements (copied from tools/twins, where the moves were filmed; in the
// game a scene's keys are played in a frame: placed and turned to wherever the fight needs them, see twMap). Each movement is a list of poses
// (keys) with one smooth curve through them, or a pose worked out every step (pose). Hands are given in the chest's
// own frame, in art pixels (forward, to his right, up from the chest joint), shoulder offset included.
// Besides the rig's channels, a key can set: lit (his eye), shrug (shoulders up), f, s, spin (where he is).

// Hale's axe (see TwRig.axeSolve): gk, how far up the haft the right hand holds it (0 butt, 1 head), gkL the left;
// ey, ep, which way its edge faces (yaw and pitch in the chest's frame). Reaching for the real axe: rgrab, lgrab
// (0 to 1) pull a hand onto the haft at rhaft, lhaft (as gk); lthumb pulls the left hand's thumb onto the edge at
// ledge (0 its top corner to 1 the beard). A key's hold: 'R' or 'L' says which hand has it from then on.
// how much louder each channel moves (on top of itself), and how far it may go
const TW_LOUD = [['crouch', 1.1, -2, 18], ['lean', 1.1, -0.75, 0.9], ['twist', 1.1, -1.6, 1.6], ['side', 0.9, -0.45, 0.45], ['hips', 0.9, -0.45, 0.45], ['head', 0.9, -0.55, 0.65], ['tilt', 0.9, -0.45, 0.45], ['turn', 0.9, -1.1, 1.1], ['hyaw', 0.9, -0.7, 0.7], ['shrug', 1.1, -0.5, 2], ['shift', 0.9, -5, 5], ['wp', 0.5, -1.57, 1.57]];
const TW_ZERO = { f: 0, s: 0, spin: 0, lit: 0, x: 0, y: 0, face: 0, z: 0, gk: 0.1, gkL: 0.1, ey: Math.PI, ep: 1.4, rgrab: 0, rhaft: 0.3, lgrab: 0, lhaft: 0.5, lthumb: 0, ledge: 0, wlvl: 0, wlv: 0 };

// ---- Hale: standing square, weight a little on his back leg, the axe on his right shoulder, head low and forward
const HALE_STAND = [[-2.4, 11], [2.6, -10.6]];
const HALE_IDLE = { stand: HALE_STAND, crouch: 0.4, lean: 0, shift: 0.5, hips: -0.03, side: -0.03, twist: 0.05, hyaw: 0.04, head: 0.04, turn: 0, tilt: 0, shrug: 0,
  hR: { f: 8.4, s: 12.6, u: 2.4 }, hL: { f: 3, s: -15, u: -30 }, wy: Math.PI - 0.5, wp: 0.2, a: 0, b: 0, gk: 0.1, ey: Math.PI, ep: 1.4, legs: null };
// the same, with the axe on his left shoulder
const RGRIP = { f: 9.8, s: -9, u: -19.4 };   // where the right hand takes the haft in 'back' (measured)
const HALE_IDLE_L = { ...HALE_IDLE, hR: { f: 3, s: 15, u: -30 }, hL: { f: 8.4, s: -12.6, u: 2.4 }, wy: -(Math.PI - 0.5), gkL: 0.1, ey: -Math.PI, ep: 1.4, shift: -0.5, hips: 0.03, side: 0.03, twist: -0.05, hyaw: -0.04 };
const HALE_HANG_R = { f: 3, s: 15, u: -30 }, HALE_HANG_L = { f: 3, s: -15, u: -30 };
// ---- Hollow: tall and still, the long neck forward, both arms hanging to his knees, the hook below his right hand
const HOLLOW_STAND = [[-1.4, 4.6], [1.8, -4]];
const HOLLOW_IDLE = { stand: HOLLOW_STAND, crouch: 0.2, lean: 0, shift: 0.3, hips: 0.02, side: -0.01, twist: 0.02, hyaw: 0.02, head: -0.04, turn: 0, tilt: 0.04, shrug: 0,
  hR: { f: 3.4, s: 10.6, u: -39.4 }, hL: { f: 2.4, s: -10.2, u: -39.6 }, wy: 0, wp: -1.3, a: 0, b: 0, legs: null };

// Hale's breathing: big and slow, the shoulders rising and falling on their own (you hear him), weight shifting
function haleBreathe(P, t, k = 1) {
  const b = Math.sin(t * 1.15), w = Math.sin(t * 0.47) * 0.65 + Math.sin(t * 0.83 + 1) * 0.35;
  P.shrug = (P.shrug || 0) + b * 1.2 * k; P.crouch += -b * 0.3 * k; P.lean += b * 0.012 * k;
  P.shift += w * 0.7 * k; P.hips = (P.hips || 0) + w * 0.025 * k; P.side -= w * 0.02 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.6 * k }; P.hL = { ...P.hL, u: P.hL.u + b * 0.45 * k };
  return P;
}
// Hollow doesn't breathe (no breath of his own): only the faintest sway, like something hung up
function hollowSway(P, t, k = 1) {
  const s = Math.sin(t * 0.61) * 0.7 + Math.sin(t * 1.37 + 2) * 0.3;
  P.side = (P.side || 0) + s * 0.018 * k; P.tilt = (P.tilt || 0) + s * 0.03 * k; P.shift += s * 0.4 * k;
  return P;
}

// A slow, heavy walk measured from his feet: each arm swings with the opposite leg (only his left: the right holds
// the axe on his shoulder), the hips come over the planted foot, the axe settles a moment after each footfall
function haleWalk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const raw = (fw(0) - fw(1)) / 18, was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.15, -1, 1), bt = R.feet.beat(0.05), land = R.feet.beat(-0.12);
  return haleBreathe({ ...HALE_IDLE, crouch: 0.6 + Math.abs(sw) * 0.5, lean: 0.03, head: 0.06, shift: bt.over * 2.2, hips: bt.over * 0.08, side: -bt.over * 0.05,
    hyaw: sw * 0.14, twist: -sw * 0.11, turn: sw * 0.06, tilt: -bt.over * 0.03,
    hR: { f: 8.4, s: 12.6, u: 2.4 - Math.abs(land.over) * 0.8 }, wp: 0.2 + Math.abs(land.over) * 0.04, hL: { f: 3 + sw * 7.5, s: -15, u: -30 + Math.abs(sw) * 1.2 } }, T.clock, 0.4);
}
// Long quiet strides, heel first, hardly any bob: he glides where Hale stamps. Arms hang and swing a little,
// opposite to the legs; the hook follows on its rope
function hollowWalk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const raw = (fw(0) - fw(1)) / 26, was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.12, -1, 1), bt = R.feet.beat(0.05);
  return hollowSway({ ...HOLLOW_IDLE, crouch: 0.6 + Math.abs(sw) * 0.4, lean: 0.05, head: -0.02, shift: bt.over * 0.8, hips: bt.over * 0.04, side: -bt.over * 0.01,
    hyaw: sw * 0.12, twist: -sw * 0.1, turn: 0,
    hR: { f: 3.4 - sw * 6, s: 10.6, u: -39 + Math.abs(sw) * 1 }, hL: { f: 2.4 + sw * 6, s: -10.2, u: -39.2 + Math.abs(sw) * 1 } }, T.clock, 0.5);
}

const TW_ACTS = {
  hale: {
    rest: {
      name: 'At rest', line: 'Breathing hard. He rolls his neck, looks across for his brother, and shifts his weight.', loop: 9.4, breathe: 1,
      keys: [
        { t: 0, p: { ...HALE_IDLE } },
        // a deep breath in and out: the shoulders lift, the axe rides up with them
        { t: 1.1, p: { shrug: 1.4, head: 0.1 } },
        { t: 2.0, p: { shrug: -0.4, head: 0.02 } },
        // he rolls his neck: over to the right, down, over to the left, and back up
        { t: 2.7, p: { tilt: 0.26, head: 0.02, turn: 0.06 } },
        { t: 3.2, p: { tilt: 0.12, head: -0.2, turn: 0 } },
        { t: 3.7, p: { tilt: -0.24, head: -0.04, turn: -0.06 } },
        { t: 4.3, p: { tilt: 0, head: 0.08, turn: 0, shrug: 0.4 } },
        // a look across to his left, where his brother would be: the head leads, the shoulders follow
        { t: 5.3, p: { turn: -0.55, twist: -0.06, shrug: 0 } },
        { t: 6.8, p: { turn: -0.6, twist: -0.08 } },
        { t: 7.3, p: { turn: 0, twist: 0.05 } },
        // weight onto the other leg, by a step
        { t: 8.1, p: { shift: -0.6, hips: -0.03, side: 0.02 } },
        { t: 9.4, p: { ...HALE_IDLE } },
      ],
    },
    walk: { name: 'Walk', line: 'Slow and square, no wasted steps. The axe settles on his shoulder after each footfall.', loop: 4.4, go: 36, pose: T => haleWalk(T) },
    edge: {
      name: 'Thumbs the edge', line: 'He sets the axe down on its butt, runs his thumb along the edge, and takes it up onto his other shoulder.', dur: 8.2, breathe: 0.7,
      keys: [
        { t: 0, p: { ...HALE_IDLE } },
        // off the shoulder: the head lifts and swings round in front of him
        { t: 0.55, p: { hR: { f: 10, s: 12, u: 4.6 }, wp: 0.55, head: 0.1, shrug: 0.4 } },
        // upright in front of his right side, leaning back toward him; the haft slides down through his hand
        { t: 1.25, p: { hR: { f: 12, s: 13, u: -6 }, wy: 0.1, wp: 1.3, gk: 0.45, ey: 0.5, ep: 0.35, head: 0.16, turn: 0.14, twist: 0.06, shrug: 0 } },
        // the butt comes down on the stones (and his eyes go up the haft to the edge)
        { t: 1.7, p: { hR: { f: 12, s: 12.5, u: -11.6 }, wy: 0, wp: 1.4, gk: 0.62, ey: 0.5, ep: 0, head: 0.3, turn: 0.22, crouch: 0.8 } },
        { t: 2.0, p: { crouch: 0.4 } },
        // the left hand comes up; its thumb finds the top of the edge
        { t: 2.6, p: { lthumb: 1, ledge: 0, head: 0.34, turn: 0.18, twist: -0.04 } },
        // and runs slowly down it to the beard
        { t: 4.2, p: { lthumb: 1, ledge: 1, head: 0.22, turn: 0.14 } },
        { t: 4.5, p: { lthumb: 1, ledge: 0.96 } },
        // the left hand closes on the haft just above the right
        { t: 5.0, p: { hL: { f: 13.1, s: 12.5, u: -5.2 }, lthumb: 0, lgrab: 1, lhaft: 0.7, gkL: 0.7, head: 0.12, turn: 0.06 } },
        { t: 5.2, hold: 'L', p: { lgrab: 1 } },
        // the right hand lets go and drops; the left lifts the axe up and back onto his left shoulder
        { t: 5.45, p: { lgrab: 0, hL: { f: 13.1, s: 12.5, u: -5.2 }, hR: { f: 6, s: 13, u: -16 } } },
        // lifted by the haft high up: the head tips back over his left shoulder, the butt swings forward and down
        { t: 6.0, p: { hL: { f: 9, s: -7, u: 5 }, wy: -(Math.PI - 0.35), wp: 0.75, gkL: 0.66, ey: -Math.PI * 0.75, ep: 1.1, hR: HALE_HANG_R, head: 0.06, turn: -0.04, shrug: 0.3 } },
        // then the haft comes down onto the shoulder, butt still out in front
        { t: 6.4, p: { hL: { f: 9.5, s: -10, u: 3.6 }, wy: -(Math.PI - 0.42), wp: 0.32, gkL: 0.52, ey: -Math.PI * 0.85, ep: 1.3, shrug: 0.5 } },
        // and slides back over it through his hand to the carry
        { t: 6.9, p: { ...HALE_IDLE_L, shrug: 0.6 } },
        { t: 7.3, p: { shrug: -0.2 } },
        { t: 8.2, p: { ...HALE_IDLE_L } },
      ],
    },
    back: {
      name: 'Other shoulder', line: 'The axe comes off his left shoulder upright in front of him, changes hands, and goes back onto his right.', dur: 3.4, breathe: 0.7, hold: 'L',
      keys: [
        { t: 0, hold: 'L', p: { ...HALE_IDLE_L } },
        // the haft slides forward over his left shoulder through his hand
        { t: 0.45, p: { hL: { f: 9.5, s: -10, u: 3.6 }, wy: -(Math.PI - 0.42), wp: 0.32, gkL: 0.52, ey: -Math.PI * 0.85, ep: 1.3, shrug: 0.4 } },
        // and he stands it upright at his left side, the butt just touching the stones; the right hand comes across
        // and takes the haft below the left
        { t: 1.0, p: { hL: { f: 12, s: -9, u: -3 }, wy: 0, wp: 1.38, gkL: 0.7, ey: -0.5, ep: 0.3, rgrab: 1, rhaft: 0.5, gk: 0.5, head: 0.06, turn: -0.1, twist: -0.06, shrug: 0 } },
        { t: 1.2, p: { rgrab: 1, hR: RGRIP } },
        { t: 1.28, hold: 'R', p: { rgrab: 1 } },
        // the left lets go; the right tips the head back over his right shoulder
        { t: 1.5, p: { rgrab: 0, hR: RGRIP, hL: { f: 6, s: -13, u: -16 } } },
        { t: 1.95, p: { hR: { f: 9, s: 7, u: 5 }, wy: Math.PI - 0.35, wp: 0.75, gk: 0.5, ey: Math.PI * 0.75, ep: 1.1, hL: HALE_HANG_L, head: 0, turn: 0.04, twist: 0.04, shrug: 0.3 } },
        // lays it on the shoulder, and slides it back to the carry
        { t: 2.35, p: { hR: { f: 9.5, s: 10, u: 3.6 }, wy: Math.PI - 0.42, wp: 0.32, gk: 0.42, ey: Math.PI * 0.85, ep: 1.3, shrug: 0.5 } },
        { t: 2.85, p: { ...HALE_IDLE, shrug: 0.5 } },
        { t: 3.4, p: { ...HALE_IDLE } },
      ],
    },
  },
  hollow: {
    rest: {
      name: 'At rest', line: 'Still as something hung up. He tips his head like a bird, sets the hook swinging, snatches it out of the air, and looks across.', loop: 11.2, sway: 1,
      keys: [
        { t: 0, p: { ...HOLLOW_IDLE } },
        // a bird's tip of the head: a snap over, held, then a droop back
        { t: 0.9, p: { tilt: 0.04, head: -0.04 } },
        { t: 1.02, p: { tilt: 0.42, head: 0.08, turn: 0.12 } },
        { t: 1.8, p: { tilt: 0.4, head: 0.06, turn: 0.1 } },
        { t: 2.3, p: { tilt: 0.02, head: -0.1, turn: 0 } },
        // the hook hand lifts a little, the wrist flicks, and the hook swings round and round on its rope
        { t: 2.9, p: { hR: { f: 7, s: 11, u: -31 } } },
        { t: 3.25, p: { hR: { f: 8.6, s: 10, u: -29 } } },
        { t: 3.9, p: { hR: { f: 5, s: 10.6, u: -36 }, head: -0.08 } },
        // a jerk of the wrist throws the hook up in front of him, and his left hand snatches it out of the air
        { t: 4.35, p: { hR: { f: 6, s: 9.6, u: -34.5 }, hL: { f: 6, s: -6, u: -30 }, head: -0.14, turn: -0.06 } },
        { t: 4.5, p: { hR: { f: 9.6, s: 8, u: -24 } } },
        { t: 4.72, p: { hL: { f: 12, s: -1.5, u: -19 }, head: -0.22, turn: -0.1 } },
        // he holds it up and looks at it, tipping his head, the rope hanging between his hands
        { t: 5.1, p: { hR: { f: 8, s: 7, u: -27 }, hL: { f: 12.6, s: -1, u: -15 }, head: -0.12, tilt: 0.3, turn: -0.12 } },
        { t: 5.9, p: { hL: { f: 12.4, s: -1.6, u: -16 }, head: -0.1, tilt: -0.12, turn: -0.08 } },
        // lets it drop, and his hands fall back to his sides
        { t: 6.3, p: { hL: { f: 9, s: -4, u: -20 } } },
        { t: 6.8, p: { hR: { f: 4, s: 10.6, u: -38.6 }, hL: { f: 2.4, s: -10.2, u: -39.6 }, head: -0.04, tilt: 0.04, turn: 0 } },
        // a look across at his brother, the long neck turning first
        { t: 7.6, p: { turn: 0.62, twist: 0.04, head: -0.02 } },
        { t: 9.0, p: { turn: 0.6, twist: 0.04 } },
        { t: 9.4, p: { turn: 0, twist: 0.02 } },
        // the head droops forward, and snaps up level, as if a string had been pulled
        { t: 9.9, p: { head: -0.3, tilt: 0.1 } },
        { t: 10.22, p: { head: 0.02, tilt: 0.02 } },
        { t: 11.2, p: { ...HOLLOW_IDLE } },
      ],
      ev: [[3.25, T => T.rig.flick({ x: Math.cos(T.dir + 0.9) * 260, y: Math.sin(T.dir + 0.9) * 260, u: 90 })], [3.42, T => T.rig.flick({ x: Math.cos(T.dir - 1.2) * 180, y: Math.sin(T.dir - 1.2) * 180, u: 0 })],
        // the jerk: up and across toward his left hand
        [4.42, T => T.rig.flick({ x: Math.cos(T.dir) * 120 + Math.cos(T.dir - Math.PI / 2) * 150, y: Math.sin(T.dir) * 120 + Math.sin(T.dir - Math.PI / 2) * 150, u: 420 })],
        [4.5, T => T.rig.holdHook('L')], [6.25, T => T.rig.holdHook(null)]],
    },
    walk: { name: 'Walk', line: 'Long, quiet strides, heel first, hardly any bob. The hook follows on its rope.', loop: 4.4, go: 74, pose: T => hollowWalk(T) },
  },
};

function twFulls(A) {
  if (!A.full) { let full = { ...BRUTE_POSE, shrug: 0, ...TW_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}

// A foot never changes speed faster than a foot can (TW_FOOT_A art pixels a frame, each frame): at a dead stop or a
// sudden turn the walk would otherwise yank a planted foot to the end of its reach, or throw a swinging one at a new
// landing place, in a single frame. Now it gets there over a few frames instead (only the brothers' feet; the
// game's shared rig is left as it is)
const TW_FOOT_A = 5;
function twFootLimit(F) {
  if (!F || F.limited) return;
  const up = F.update.bind(F), A = TW_FOOT_A * AU;
  F.update = (dt, place) => {
    up(dt, place);
    const k = dt * 60;
    for (const ft of F.ft) {
      const m = ft.m || (ft.m = { x: ft.x, y: ft.y, u: ft.u, vx: 0, vy: 0, vu: 0 });
      let vx = (ft.x - m.x) / k, vy = (ft.y - m.y) / k, vu = (ft.u - m.u) / k;
      const ax = vx - m.vx, ay = vy - m.vy, au = vu - m.vu, a = Math.hypot(ax, ay, au);
      // (k: the step is part of a frame)
      if (a > A * k) { const c = A * k / a; vx = m.vx + ax * c; vy = m.vy + ay * c; vu = m.vu + au * c; ft.x = m.x + vx * k; ft.y = m.y + vy * k; ft.u = m.u + vu * k; }
      // (but a foot coming down stops dead on the stones: that is a footfall)
      if (ft.u < 0) { ft.u = 0; vu = 0; }
      m.x = ft.x; m.y = ft.y; m.u = ft.u; m.vx = vx; m.vy = vy; m.vu = vu;
    }
  };
  const rs = F.reset.bind(F);
  F.reset = () => { rs(); };
  F.limited = true;
}

// A scene's place in the yard. Keys are given from the yard's middle (TwStage.mid) in the films; a frame moves and
// turns them: the point (hx, hy) of the scene goes to (ox, oy), turned by rot. No frame: as filmed, about TwStage.mid.
function twMap(F, x, y) {
  if (!F) return { x: TwStage.mid.x + x, y: TwStage.mid.y + y };
  const dx = x - F.hx, dy = y - F.hy, c = Math.cos(F.rot), n = Math.sin(F.rot);
  return { x: F.ox + dx * c - dy * n, y: F.oy + dx * n + dy * c };
}
// and an angle in the scene, in the world
const twMapA = (F, a) => a + (F ? F.rot : 0);

class TwBody {
  constructor(who, x, y) {
    this.who = who; this.art = KITS[who]; this.acts = TW_ACTS[who];
    this.rig = this.art.rig(x, y, 0.8);
    twFootLimit(this.rig.feet);
    Object.assign(this, { hp: 1e9, maxHp: 1e9, spr: {}, x, y, z: 0, ang: 0, r: who === 'hale' ? 30 : 22, isBoss: true, team: 'foe', state: 'intro', type: who, home: { x, y }, vx: 0, vy: 0, dir: 0, clock: 0, alpha: 1 });
    // (his light: the yard's warm lamp, tinted by his aura, brighter while a warning is up)
    this.kit = { lamp: T => { const c = TW_AURA[who].lamp; return { r: 230, col: [255, 214, 160].map((v, i) => Math.round(lerp(v, c[i], 0.65))), a: 0.26 + (T.litOn ? 0.1 : 0) }; } };
    this.look = { lit: 0 };
    this.litOn = 0;
    this.play('rest', 0.8);
  }
  // The game's way into an act: from wherever the body is now, no reset (the springs carry him into its first pose).
  // frame: where a scene's keys are played (twMap)
  enter(id, dir = this.dir, frame = null) {
    const A = this.acts[id];
    if (this.who === 'hale' && !A.pose && !A.loop && A.dur && !A.plan) twPlanEdge(id);
    this.frame = frame; this.yawFix = 0;
    // (in the game a new act starts from wherever he really is: he glides into its first key rather than jumping)
    this.gl = TwStage.game ? { x: this.x, y: this.y, a: this.ang, d: A.scene ? 0.35 : 0.2 } : null;
    this.start(id, dir);
    this.loudM = null;
    if (this.who === 'hale') { const R = this.rig; R.axe = R.axe || { gk: 0.1, gkL: 0.1, ey: Math.PI, ep: 1.4 }; }
  }
  start(id, dir) {
    const A = this.acts[id];
    if (A.ev && !A.sorted) { A.ev.sort((a, b) => a[0] - b[0]); A.sorted = true; }
    Object.assign(this, { id, act: A, dir, ang: dir, t: 0, ei: 0 });
    this.base = { x: this.x, y: this.y };
  }
  play(id, dir = this.dir) {
    const A = this.acts[id], R = this.rig, back = A.go ? 120 : 0, dir0 = dir;
    // a scene's first key says where he stands and which way he looks
    if (A.scene) { const F = twFulls(A)[0]; this.home = { x: TwStage.mid.x + F.x, y: TwStage.mid.y + F.y }; dir = F.face; }
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    this.lx = this.x; this.ly = this.y; this.vxs = 0; this.vys = 0;
    Object.assign(this, { clock: 0, speed: 0, z: 0, spr: {}, loudM: null });
    this.start(id, dir);
    R.reset(this.x, this.y, dir); R.time = 0;
    if (this.who === 'hale') R.axe = { hold: A.hold || 'R', gk: 0.1, gkL: 0.1, ey: Math.PI, ep: 1.4 };
    R.settle = true;
    for (let i = 0; i < 240; i++) { const P = A.pose ? A.pose(this) : this.sample(0); this.axeKeys(P, 0); R.t = R.pose(this.strip(P)); R.update(STEP); }
    R.settle = false;
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
    if (this.who === 'hale' && !A.pose && !A.loop && A.dur && !A.plan && !this.planning) { this.planEdge(A); this.play(id, dir0); }
  }
  // Which way each swing turns, worked out ahead so the edge can face the blow before it comes. The move is played
  // through once unseen (his body alone, no events); wherever the axe head moves fast across its haft (faster than 500 a
  // second, so winding up counts for little and blows for a lot; and only going down or across: a lift, a wrench out of
  // the stones or a pull back up leads with the back of the head, as it should), the turn of the swing is written down
  // (o: the way round which the haft turns, weighted by how fast, in his facing's frame). Each moment then sums what is
  // coming in the next 0.8 s and what has just been in the last 0.4 s, nearer counting more: A.plan[i] = [x, y, u, m]
  planEdge(A) {
    const R = this.rig, N = Math.ceil(A.dur * 60) + 1, rec = [], ev = A.ev;
    A.ev = null; this.planning = true;
    for (let i = 0; i <= N; i++) {
      if (i) this.update(1 / 60);
      const X = R.J.axe;
      rec.push(X ? { w: X.w, h: { x: X.b.x + X.w.x * X.L - this.x, y: X.b.y + X.w.y * X.L - this.y, u: X.b.u + X.w.u * X.L - (this.z || 0) }, ang: this.ang } : null);
    }
    A.ev = ev; this.planning = false; this.aura = null;
    // (a blow upward, like the Dragging Cut's rising cut, is named in the move's rises: [[t0, t1]]; anywhere else a fast
    // rise is a lift)
    const rising = i => (A.rises || []).some(([a, b]) => i / 60 >= a && i / 60 <= b);
    const om = rec.map((r, i) => {
      const a = rec[i - 1], b = rec[i + 1];
      if (!r || !a || !b) return null;
      const w = r.w, V = { x: (b.h.x - a.h.x) * 30, y: (b.h.y - a.h.y) * 30, u: (b.h.u - a.h.u) * 30 }, d = V.x * w.x + V.y * w.y + V.u * w.u;
      const v = { x: V.x - w.x * d, y: V.y - w.y * d, u: V.u - w.u * d }, s = Math.hypot(v.x, v.y, v.u), wt = v.u > 0.3 * s && !rising(i) ? 0 : Math.max(0, s - 500) ** 2;
      if (!wt) return null;
      const o = { x: w.y * v.u - w.u * v.y, y: w.u * v.x - w.x * v.u, u: w.x * v.y - w.y * v.x }, l = Math.hypot(o.x, o.y, o.u) || 1, c = Math.cos(-r.ang), n = Math.sin(-r.ang);
      return { x: (o.x * c - o.y * n) / l * wt, y: (o.x * n + o.y * c) / l * wt, u: o.u / l * wt };
    });
    A.plan = om.map((_, i) => {
      const D = { x: 0, y: 0, u: 0 };
      for (let j = Math.max(0, i - 24); j <= Math.min(om.length - 1, i + 48); j++) {
        const q = om[j]; if (!q) continue;
        const k = j >= i ? Math.exp(-(j - i) / 18) : Math.exp(-(i - j) / 12);
        D.x += q.x * k; D.y += q.y * k; D.u += q.u * k;
      }
      const l = Math.hypot(D.x, D.y, D.u);
      return l > 1 ? [D.x / l, D.y / l, D.u / l, l / 1.5e6] : null;
    });
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }

  sample(t) {
    let K = this.act.keys, F = twFulls(this.act);
    // (one key: a body that only stands there)
    if (K.length < 2) { K = [K[0], { ...K[0], t: (K[0].t || 0) + 1 }]; F = [F[0], F[0]]; }
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') continue;
      if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand;
    P.legs = q > 0 ? b.legs : a.legs;
    // feet the pose puts down: from one placing to the next they travel with the rest of the pose, not at its start
    P.gnd = a.gnd && b.gnd && a.gnd !== b.gnd ? b.gnd.map((f, j) => { const e = a.gnd[j] || f, k = smooth(q); return [lerp(e[0], f[0], k), lerp(e[1], f[1], k), lerp(e[2] || 0, f[2] || 0, k)]; }) : q > 0 ? b.gnd : a.gnd;
    P.k = 4;
    return P;
  }
  // hands are already in the chest's frame; only the build's own hunch is added
  strip(P) {
    const o = { ...P }, S = this.art.spec;
    for (const k in TW_ZERO) delete o[k];
    if (typeof o.lean === 'number') o.lean += S.lean || 0;
    return o;
  }
  // Loud, not reserved (the user, 2026-12-06: "these two feel a bit small and reserved in comparison to other bosses").
  // In a move, each channel of the pose is compared with where it has been lately (lagging about a third of a second
  // behind) and that difference is added on again: so a wind-up winds further, a blow carries further through, and
  // every stop overshoots and settles back, while a pose that is held stays exactly as keyed. Jumps go higher. The
  // axe's yaw and where he stands and faces are left alone, so blows still go where their warnings say
  loud(P, dt) {
    const L = this.loudM || (this.loudM = {}), k = 1 - Math.exp(-dt / 0.3);
    const go = (key, v, g, lo, hi) => { const b = L[key] === undefined ? v : L[key]; L[key] = b + (v - b) * k; return clamp(v + (v - b) * g, lo, hi); };
    for (const [n, g, lo, hi] of TW_LOUD) if (typeof P[n] === 'number') P[n] = go(n, P[n], g, lo, hi);
    for (const h of ['hR', 'hL']) if (P[h]) P[h] = { f: go(h + 'f', P[h].f, 0.6, -40, 40), s: go(h + 's', P[h].s, 0.6, -40, 40), u: go(h + 'u', P[h].u, 0.6, -46, 12) };
    if (typeof P.z === 'number' && P.z > 0) P.z *= 1.35;
    // the tell is a roar: as his eye lights, the chest comes up and the head goes back (0.22 s), then he sinks into a
    // braced crouch, chin down, and comes up out of it as the move goes on (to 0.6 s). At most once every 0.9 s
    const lit = (P.lit || 0) > 0.5;
    if (lit && !L.lit && this.t - (L.roarAt ?? -9) > 0.9 && this.t > 0.05) L.roarAt = this.t;
    L.lit = lit;
    const s = this.t - (L.roarAt ?? -9);
    if (s >= 0 && s < 0.6) {
      const up = s < 0.22 ? Math.sin(Math.PI * s / 0.22) : 0, dn = s >= 0.16 ? Math.sin(Math.PI * clamp((s - 0.16) / 0.44, 0, 1)) : 0, hale = this.who === 'hale';
      P.head = (P.head || 0) - 0.4 * up + 0.16 * dn; P.lean = (P.lean || 0) - (hale ? 0.16 : 0.12) * up + 0.06 * dn;
      P.shrug = (P.shrug || 0) + 1.0 * up + 0.3 * dn; P.crouch = (P.crouch || 0) + (hale ? 5 : 4) * dn;
    }
  }
  // Loose, not stiff: the body is a set of springs that run a little past each pose. Hale is heavy and slow to
  // settle; Hollow hangs, so he swings back upright like something on a string
  loosen(P, dt) {
    const S = this.spr, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    const hale = this.who === 'hale', z = hale ? 0.36 : 0.26;
    for (const [n, k] of [['lean', 60], ['twist', 55], ['side', 50], ['tilt', hale ? 36 : 60], ['head', hale ? 40 : 70], ['turn', 46], ['shrug', 70], ['hips', 60], ['hyaw', 55], ['shift', 70], ['crouch', 100]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k, z);
    for (const k of ['hR', 'hL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 200, 0.75), s: go(k + 's', h.s, 200, 0.75), u: go(k + 'u', h.u, 200, 0.75) }; }
    // the axe on his shoulder settles a moment after him
    if (typeof P.wp === 'number') P.wp = go('wp', P.wp, 90, 0.4);
  }
  update(dt) {
    const A = this.act, R = this.rig;
    this.t += dt; this.clock += dt;
    let P;
    if (A.pose) {
      if (A.go) { this.speed = chase(this.speed || 0, this.goSpeed === undefined ? A.go : this.goSpeed, 5, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; }
      P = A.pose(this); this.ang = this.dir;
    } else {
      const t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur);
      if (A.loop && t < (this.lastT || 0)) this.ei = 0;
      this.lastT = t;
      P = this.sample(t);
      if (A.breathe) haleBreathe(P, this.clock, A.breathe);
      if (A.sway) hollowSway(P, this.clock, A.sway);
      if (A.scene) this.loud(P, dt);
      if (A.scene) {
        // where the scene's keys put him, and how fast that is (so his feet walk or run)
        const W = twMap(this.frame, P.x, P.y); this.x = W.x; this.y = W.y; this.ang = P.face + (this.frame ? this.frame.rot : 0) + (this.yawFix || 0); this.z = Math.max(0, P.z || 0) * AU;
        if (this.frame && this.frame.keep) this.frame.keep(this);
        this.litOn = P.lit > 0.5 ? 1 : 0;
      } else { const at = this.point(P.f || 0, P.s || 0); this.x = at.x; this.y = at.y; this.ang = this.dir + (P.spin || 0); }
    }
    if (this.gl) {
      const g = this.gl, k = smooth(clamp(this.t / g.d, 0, 1));
      this.x = lerp(g.x, this.x, k); this.y = lerp(g.y, this.y, k); this.ang = this.ang - angDiff(g.a, this.ang) * (1 - k);
      if (k >= 1) this.gl = null;
    }
    const tt = A.loop ? this.t % A.loop : this.t;
    while (A.ev && this.ei < A.ev.length && tt >= A.ev[this.ei][0]) A.ev[this.ei++][1](this);
    this.loosen(P, dt);
    this.axeKeys(P, A.pose ? 0 : (A.loop ? this.t % A.loop : Math.min(this.t, A.dur)));
    this.m = { lit: this.litOn };
    R.vx = A.pose ? Math.cos(this.dir) * (this.speed || 0) : 0; R.vy = A.pose ? Math.sin(this.dir) * (this.speed || 0) : 0;
    if (A.scene) {
      const kk = 1 - Math.exp(-14 * dt);
      this.vxs += ((this.x - this.lx) / dt - this.vxs) * kk; this.vys += ((this.y - this.ly) / dt - this.vys) * kk;
      this.lx = this.x; this.ly = this.y;
      // (in the air the feet are wherever the pose holds them)
      R.vx = this.z > 0.5 ? 0 : this.vxs; R.vy = this.z > 0.5 ? 0 : this.vys;
    }
    // running fast, each foot spends longer in the air (a run, not a fast walk), so it never has to snap forward
    if (R.feet && R.feet.g) { const g = R.feet.g; g.d0 = g.d0 || g.duty; g.duty = lerp(g.d0, 0.4, clamp((Math.hypot(R.vx, R.vy) - 240) / 380, 0, 1)); }
    R.x = this.x; R.y = this.y; R.z = A.scene ? this.z : 0; R.ang = this.ang; R.t = R.pose(this.strip(P));
    R.update(dt);
    if (typeof TwAura !== 'undefined') TwAura.step(this, dt);
  }
  // Hale: hands the axe's channels to the rig, says which hand holds it, and pulls a hand onto the real haft or its
  // thumb onto the real edge (worked out from the axe as it was drawn last step, in the chest's frame)
  axeKeys(P, t) {
    if (this.who !== 'hale') return;
    const R = this.rig, X = R.axe, A = this.act;
    let hold = A.hold || 'R';
    if (A.keys) for (const k of A.keys) { if (k.t > t + 1e-6) break; if (k.hold) hold = k.hold; }
    Object.assign(X, { hold, gk: P.gk, gkL: P.gkL, ey: P.ey, ep: P.ep, lvl: P.wlvl, lv: P.wlv, wy: P.wy, plan: null });
    // (the swing's turn at this moment, from planEdge, back from his facing's frame into the world)
    const pq = A.plan && A.plan[clamp(Math.round(t * 60), 0, A.plan.length - 1)];
    if (pq) { const c = Math.cos(this.ang), n = Math.sin(this.ang); X.plan = { o: { x: pq[0] * c - pq[1] * n, y: pq[0] * n + pq[1] * c, u: pq[2] }, m: pq[3] }; }
    const J = R.J;
    if (!J || !J.axe || !J.cF) return;
    const toChest = p => { const d = { x: (p.x - J.chest.x) / AU, y: (p.y - J.chest.y) / AU, u: (p.u - J.chest.u) / AU }; return { f: d.x * J.cF.x + d.y * J.cF.y + d.u * J.cF.u, s: d.x * J.cS.x + d.y * J.cS.y + d.u * J.cS.u, u: d.x * J.cU.x + d.y * J.cU.y + d.u * J.cU.u }; };
    const mix = (h, p, k) => ({ f: lerp(h.f, p.f, k), s: lerp(h.s, p.s, k), u: lerp(h.u, p.u, k) });
    const L = J.axe.L / AU, k = twHeadK(), top = L + 4 * k;
    if (P.rgrab > 0.001) P.hR = mix(P.hR, toChest(R.axeAt(P.rhaft * L)), smooth(clamp(P.rgrab, 0, 1)));
    if (P.lgrab > 0.001) P.hL = mix(P.hL, toChest(R.axeAt(P.lhaft * L)), smooth(clamp(P.lgrab, 0, 1)));
    if (P.lthumb > 0.001) {
      // the hand sits just in from the edge, on the side of the blade toward him, with its thumb on the edge
      const e = P.ledge, a = top + lerp(-4, -25, e) * k, o = lerp(26.2, 21.4, e) * k - 2.2;
      const w = J.axe.w, ed = J.axe.e, sd = { x: w.y * ed.u - w.u * ed.y, y: w.u * ed.x - w.x * ed.u, u: w.x * ed.y - w.y * ed.x };
      const at = R.axeAt(a, o), toMe = (J.chest.x - at.x) * sd.x + (J.chest.y - at.y) * sd.y + (J.chest.u - at.u) * sd.u > 0 ? 1 : -1;
      const p = { x: at.x + sd.x * 2.4 * AU * toMe, y: at.y + sd.y * 2.4 * AU * toMe, u: at.u + sd.u * 2.4 * AU * toMe };
      P.hL = mix(P.hL, toChest(p), smooth(clamp(P.lthumb, 0, 1)));
    }
    this.lastH = { hR: P.hR, hL: P.hL };
  }
  // the hunter's blows land: he shakes (nothing is hurt in this viewer)
  takeHit(dmg, src) { const a = Math.atan2(this.y - (src ? src.y : this.y), this.x - (src ? src.x : this.x)); this.rig.flinch(a, 50); if (typeof TwFX !== 'undefined') TwFX.hit(this, src); return true; }
  drawGround() {}
  draw(g, o = {}) {
    const li = this.lit || {}, m = this.m || {};
    const hood = this.who === 'hale' ? TW_LOOK.haleHood : TW_LOOK.hollowHood;
    const aura = typeof TwAura !== 'undefined' && !o.J && !o.noAura;
    if (aura) TwAura.draw(g, this, false);
    pixMon(g, o.J || this.rig.J, "A", this.art, {
      rig: this.rig, yaw: this.ang, ...li, ...o,
      m: { ...m, hood, axe: TW_LOOK.axe }, alpha: this.alpha,
      cue: [this.id, m.lit, hood, TW_LOOK.axe, o.cue || ''].join(), fast: true,
    });
    if (aura) TwAura.draw(g, this, true);
  }
}

// Hale's swings, planned once each on a body of his own nobody sees (planEdge plays the move through)
let twPlanner = null;
function twPlanEdge(id) {
  const A = TW_ACTS.hale[id];
  if (A.plan || A.pose || A.loop || !A.dur) return;
  const T = twPlanner || (twPlanner = new TwBody('hale', 0, 0));
  T.frame = null; T.planning = false;
  const sv = typeof TwAura !== 'undefined' ? TwAura.step : null;
  if (sv) TwAura.step = () => {};
  try { T.play(id, 0); } finally { if (sv) TwAura.step = sv; }
}
