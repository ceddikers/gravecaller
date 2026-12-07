'use strict';
// Player poses, as channel targets for the biped rig (rig/biped.js).
//
// Hands are { f, s, u } in the chest frame: forward, right side, height above the ground.
// bYaw turns the blade around the body (0 = straight ahead, + = to the right side, ±π = behind);
// bPitch tilts it up (+) or down (−). Yaw values are authored unwrapped so each swing sweeps the
// way it should. twist turns the chest away from (+, right) or across (−) the attack direction.
//
// Every attack has three key poses: G (gather), S (strike), F (follow-through). Leaps add A (air).
// E (exit) is optional: a pose he passes through on the way back to his guard, such as dragging the
// blade out of the floor. wheel: how many times the blade turns over at his side on the way.
// Both fit in the recovery that is already there, so they never hold the player up.
// The controller plays G → S → F on the timings in combat/combat.js: it snaps into the gather and
// holds it, swings so the blade is cutting through as the damage lands, overshoots into the
// follow-through, holds that, then settles.
//
// stn() is the sprite's stance in that pose: hip height, hips forward, shoulders tipped forward, the
// head further still, then each foot as [forward, right, up] (see ST_READY in rig/biped.js).
const stn = (h, f, t, d, L, R) => ({ h, f, t, d, L: { f: L[0], s: L[1], u: L[2] || 0 }, R: { f: R[0], s: R[1], u: R[2] || 0 } });

function pz(o) {
  const b = basePose();
  for (const k in o) {
    if (k === 'hR' || k === 'hL') b[k] = { ...o[k] };
    else if (k === 'feet') b.feet = { L: { ...o.feet.L }, R: { ...o.feet.R } };
    else b[k] = o[k];
  }
  return b;
}

const PP = {
  // sword held low and forward on the right side, tip near the floor
  guard: pz({ crouch: 3, leanF: 0.06, twist: 0.18, hR: { f: 13, s: 11, u: 55 }, hL: { f: 6, s: -12, u: 57 }, bYaw: 0.55, bPitch: -0.45 }),
  // the katana in its scabbard: the sword hand across his body on the hilt at his left hip (only the hand and blade are used)
  hilt: pz({ hR: { f: 9, s: -11, u: 52 }, bYaw: -2.75, bPitch: -0.38 }),
  // running: leaning in, sword hand low at the hip, blade trailing behind and down toward the floor
  run: pz({ crouch: 7, leanF: 0.42, twist: -0.06, hR: { f: -4, s: 12, u: 46 }, hL: { f: 4, s: -10, u: 54 }, bYaw: 2.9, bPitch: -0.62 }),
  // sprinting out of a fight: low and far forward, the free arm pumping, the blade swept back along his side
  sprint: pz({ crouch: 10, leanF: 0.66, twist: -0.12, hR: { f: -12, s: 13, u: 43 }, hL: { f: 6, s: -9, u: 57 }, bYaw: 3.05, bPitch: -0.78 }),
  dash: pz({ st: stn(8, 2, 9, 3, [-13, -3, 4], [10, 3, 4]),
    crouch: 10, leanF: 0.55, twist: -0.15, hR: { f: -14, s: 14, u: 50 }, hL: { f: -10, s: -13, u: 54 }, bYaw: 2.75, bPitch: -0.12, k: 1.6,
    feet: { L: { f: -18, s: -6, u: 7 }, R: { f: 7, s: 6, u: 13 } },
  }),
  // braking after a dash: weight back, lead foot braced, sliding
  skid: pz({ st: stn(11, -4, -5, -1, [9, -6], [-8, 5]),
    crouch: 15, leanF: -0.32, twist: 0.25, hR: { f: 4, s: 17, u: 46 }, hL: { f: 14, s: -15, u: 50 }, bYaw: 1.9, bPitch: -0.65,
    feet: { L: { f: 15, s: -8, u: 0 }, R: { f: -13, s: 7, u: 0 } },
  }),
  rush: pz({ st: stn(8, 4, 8, 3, [-11, -3, 4], [11, 3, 3]),
    crouch: 12, leanF: 0.6, twist: -0.2, hR: { f: 32, s: 8, u: 58 }, hL: { f: -14, s: -14, u: 54 }, bYaw: 0.2, bPitch: -0.04, k: 1.6,
    feet: { L: { f: -18, s: -6, u: 6 }, R: { f: 9, s: 6, u: 11 } },
  }),
  // Shade Step: folding down into the floor, then up out of it with the coat thrown wide
  sink: pz({ crouch: 24, leanF: 0.55, twist: -0.2, hR: { f: 4, s: 13, u: 26 }, hL: { f: 10, s: -8, u: 30 }, bYaw: 2.6, bPitch: -0.3, k: 2.8, st: stn(5.5, 0, 7, 4, [5, -4], [-6, 4]) }),
  arise: pz({ crouch: 12, leanF: 0.1, twist: 0.35, hR: { f: 2, s: 25, u: 58 }, hL: { f: 12, s: -24, u: 66 }, bYaw: 1.7, bPitch: -0.35, k: 2.6, st: stn(9, 0, 1, 0, [9, -6], [-8, 6]) }),
  // stopping out of a full run: heels dug in, weight thrown back
  brake: pz({ crouch: 6, leanF: -0.24, twist: 0.2, hR: { f: -6, s: 18, u: 52 }, hL: { f: 14, s: -16, u: 62 }, bYaw: 2.5, bPitch: -0.5, k: 1.5, st: stn(12.5, -1.5, -3, 0, [7.5, -4], [-6.5, 4]) }),
  // struck from the front, and from behind
  hurt: pz({ crouch: 6, leanF: -0.5, twist: 0.4, hR: { f: 10, s: 24, u: 60 }, hL: { f: 14, s: -24, u: 72 }, bYaw: 1.5, bPitch: 0.2, k: 3, st: stn(11, -4, -7, -3, [5, -5], [-9, 5]) }),
  hurtB: pz({ crouch: 6, leanF: 0.4, twist: -0.3, hR: { f: -8, s: 24, u: 66 }, hL: { f: -10, s: -24, u: 70 }, bYaw: 2.2, bPitch: 0.2, k: 3, st: stn(10.5, 4, 7, -4, [9, -5], [-6, 5]) }),
  // beaten: down on one knee, holding himself up on the planted sword; then he lets go
  kneel: pz({ crouch: 22, leanF: 0.4, twist: 0, hR: { f: 24, s: 5, u: 46 }, hL: { f: 20, s: -5, u: 50 }, bYaw: 0.05, bPitch: -1.45, k: 1.3, st: stn(6.5, 0, 5, 4, [8, -5], [-7, 4]) }),
  topple: pz({ crouch: 26, leanF: 0.8, twist: 0.2, hR: { f: 18, s: 14, u: 24 }, hL: { f: 10, s: -14, u: 26 }, bYaw: 0.9, bPitch: -0.3, k: 1.2, st: stn(5, 1, 10, 6, [6, -5], [-7, 4]) }),
  // knocked about (player.js KNOCK): reeling back a few steps from a heavy hit, from the front and from behind
  reel: pz({ crouch: 9, leanF: -0.7, twist: 0.5, hR: { f: 4, s: 26, u: 68 }, hL: { f: 18, s: -22, u: 82 }, bYaw: 1.8, bPitch: 0.35, k: 2.6, st: stn(10.5, -5, -9, -4, [7, -5], [-12, 6]) }),
  reelB: pz({ crouch: 7, leanF: 0.48, twist: -0.35, hR: { f: -10, s: 24, u: 62 }, hL: { f: 16, s: -20, u: 58 }, bYaw: 2.4, bPitch: 0.1, k: 2.6, st: stn(10, 5, 9, 5, [12, -5], [-6, 5]) }),
  // thrown: off his feet, arched back with his arms flung and his legs coming up; from behind, pitched forward
  thrown: pz({ crouch: 10, leanF: -0.3, twist: 0.3, hR: { f: -2, s: 28, u: 76 }, hL: { f: 6, s: -28, u: 86 }, bYaw: 2.0, bPitch: 0.5, k: 3.4, st: stn(10, -1.5, -2.5, -1, [10, -5, 6], [6, 5, 9]) }),
  thrownB: pz({ crouch: 10, leanF: 0.3, twist: -0.3, hR: { f: 14, s: 22, u: 50 }, hL: { f: 22, s: -18, u: 52 }, bYaw: 0.6, bPitch: -0.2, k: 3.4, st: stn(10, 1.5, 2.5, 1, [-10, -5, 7], [-6, 5, 10]) }),
  // lying, drawn standing and then turned over (player.js kdRoll): on his back, arms flung out past his head, the
  // blade fallen across; on his front, arms reaching on ahead. Then curled up to rock onto his knee.
  flat: pz({ crouch: 0, leanF: -0.08, twist: 0.1, hR: { f: -2, s: 14, u: 84 }, hL: { f: -4, s: -22, u: 74 }, bYaw: 2.9, bPitch: 1.25, k: 3, st: stn(14.5, -0.5, -1, 0, [3, -4], [-2, 4]) }),
  flatB: pz({ crouch: 0, leanF: 0.08, twist: -0.1, hR: { f: 8, s: 12, u: 86 }, hL: { f: 12, s: -16, u: 84 }, bYaw: 0.3, bPitch: 1.25, k: 3, st: stn(14.5, 0.5, 1, 0, [2, -4], [-3, 4]) }),
  curl: pz({ crouch: 20, leanF: 0.72, twist: 0.1, hR: { f: 14, s: 9, u: 30 }, hL: { f: 14, s: -9, u: 32 }, bYaw: 0.3, bPitch: -0.8, k: 2.8, st: stn(6, 3, 8, 5, [9, -4, 3], [7, 4, 2]) }),
  // getting up: sitting up off his back with a hand down behind him, or pushing up off his front on both hands;
  // then up onto one knee on the planted sword (kneel) and back to his guard
  push: pz({ crouch: 28, leanF: -0.32, twist: 0.25, hR: { f: 20, s: 12, u: 26 }, hL: { f: -10, s: -14, u: 5 }, bYaw: 0.4, bPitch: -1.2, k: 2.4, st: stn(4.5, -3, -4, -2, [10, -5], [8, 5]) }),
  pushB: pz({ crouch: 28, leanF: 0.9, twist: 0, hR: { f: 16, s: 10, u: 7 }, hL: { f: 16, s: -10, u: 5 }, bYaw: 0.3, bPitch: -1.0, k: 2.4, st: stn(5, 4, 10, 6, [-8, -5], [-10, 5]) }),
  // GET UP (player.js), the push off the floor: face down, both hands planted under his shoulders with the elbows
  // bent; on his back, hands planted back beside his head and knees drawn up; then the arms thrown straight
  plantF: pz({ crouch: 26, leanF: 0.95, twist: 0, hR: { f: 13, s: 12, u: 3 }, hL: { f: 13, s: -12, u: 3 }, bYaw: 0.35, bPitch: -1.1, k: 2.6, st: stn(5, 4, 10, 6, [-8, -5], [-10, 5]) }),
  pushOffF: pz({ crouch: 16, leanF: 0.55, twist: 0, hR: { f: 18, s: 13, u: 0 }, hL: { f: 18, s: -13, u: 0 }, bYaw: 0.35, bPitch: -1.0, k: 2.6, st: stn(8, 2, 6, 2, [2, -6, 10], [0, 6, 12]) }),
  plantB: pz({ crouch: 24, leanF: -0.62, twist: 0, hR: { f: -14, s: 14, u: 6 }, hL: { f: -14, s: -14, u: 6 }, bYaw: 2.4, bPitch: -0.9, k: 2.6, st: stn(5, -4, -6, -3, [10, -5, 6], [8, 5, 8]) }),
  pushOffB: pz({ crouch: 14, leanF: -0.2, twist: 0, hR: { f: -10, s: 14, u: 0 }, hL: { f: -10, s: -14, u: 0 }, bYaw: 2.2, bPitch: -0.8, k: 2.6, st: stn(8, -1, -2, 0, [4, -6, 10], [2, 6, 12]) }),
  // GET UP, the natural way (drawn standing, then turned with his body: see player.js): face down, a push-up on
  // straight arms, legs flat out behind; then up on hands and feet with his knees under him
  pushUpF: pz({ crouch: 10, leanF: 0.2, twist: 0, hR: { f: 17, s: 13, u: 26 }, hL: { f: 18, s: -14, u: 27 }, bYaw: 0, bPitch: 1.3, k: 2.6, st: stn(7, -2, 2, 1, [-13, -4, 0], [-11, 4, 0]) }),
  crawlF: pz({ crouch: 20, leanF: 0.5, twist: 0, hR: { f: 14, s: 10, u: 14 }, hL: { f: 14, s: -10, u: 14 }, bYaw: 0.2, bPitch: 0.4, k: 2.6, st: stn(5.5, 1, 6, 3, [-4, -6, 0], [2, 6, 0]) }),
  // on his back: sitting up on both hands planted behind him, legs out in front; then his feet drawn in under him
  sitB: pz({ crouch: 10, leanF: -0.2, twist: 0, hR: { f: -16, s: 13, u: 24 }, hL: { f: -16, s: -13, u: 24 }, bYaw: 3.0, bPitch: 0.9, k: 2.6, st: stn(7, 2, -2, -1, [13, -4, 0], [11, 4, 0]) }),
  tuckB: pz({ crouch: 22, leanF: -0.4, twist: 0, hR: { f: -12, s: 10, u: 12 }, hL: { f: -12, s: -10, u: 12 }, bYaw: 3.0, bPitch: 0.4, k: 2.6, st: stn(5.5, -1, -5, -2, [5, -6, 0], [3, 6, 0]) }),
  // GET UP between the push and the second jump: low in a crouch on his free hand, sword hand back; then gathered
  // lower still, weight over the feet, to jump
  crouch3: pz({ crouch: 24, leanF: 0.55, twist: 0.25, hR: { f: 6, s: 16, u: 26 }, hL: { f: 12, s: -8, u: 3 }, bYaw: 2.7, bPitch: -0.12, k: 2.6, st: stn(5.5, 2, 8, 4, [7, -11], [-6, 10]) }),
  gather: pz({ crouch: 27, leanF: 0.42, leanS: -0.12, twist: 0.2, hR: { f: -4, s: 18, u: 30 }, hL: { f: 9, s: -10, u: 6 }, bYaw: 2.2, bPitch: -0.55, k: 2.6, st: stn(5, 1, 6, 3, [6, -11], [-5, 11]) }),
  // GET UP (player.js): rolled onto his side and tucked to push off; the leap to his right with his legs drawn up and
  // his free arm out; landing in a wide crouch with a hand toward the floor (sidePose turns them to the left)
  sideTuck: pz({ crouch: 22, leanF: 0.3, leanS: -0.2, twist: 0.2, hR: { f: 12, s: 16, u: 30 }, hL: { f: 6, s: -14, u: 18 }, bYaw: 1.4, bPitch: -0.6, k: 2.6, st: stn(5.5, 1, 6, 3, [6, -10], [-4, 9]) }),
  sideLeap: pz({ crouch: 14, leanF: 0.08, leanS: 0.34, twist: 0.12, hR: { f: 10, s: 22, u: 50 }, hL: { f: 4, s: -24, u: 70 }, bYaw: 2.5, bPitch: 0, k: 2.6, st: stn(9, 0, 2, 0, [3, -9, 9], [1, 13, 12]) }),
  sideLand: pz({ crouch: 18, leanF: 0.15, leanS: -0.12, twist: 0.15, hR: { f: 14, s: 14, u: 40 }, hL: { f: 8, s: -18, u: 24 }, bYaw: 0.6, bPitch: -0.1, k: 2.6, st: stn(6.5, 0, 4, 2, [3, -14], [-1, 15]) }),
  // the dark hand held out over a fallen foe, then thrown up as the dead rise
  call: pz({ crouch: 5, leanF: 0.1, twist: 0.25, hR: { f: 2, s: 18, u: 50 }, hL: { f: 30, s: -4, u: 62 }, bYaw: 2.2, bPitch: -0.6, k: 1.2, st: stn(11.5, -1, 1, 1, [6, -5], [-6, 5]) }),
  // leaning his whole weight away from what he is dragging up out of the dark
  haul: pz({ crouch: 11, leanF: -0.42, twist: 0.42, hR: { f: -4, s: 20, u: 50 }, hL: { f: 31, s: -2, u: 66 }, bYaw: 2.5, bPitch: -0.5, k: 1.9, st: stn(11, -3, -4, 0, [6.5, -4], [-7.5, 5]) }),
  raise: pz({ crouch: -2, leanF: -0.15, twist: 0.3, hR: { f: 0, s: 20, u: 48 }, hL: { f: 14, s: -10, u: 112 }, bYaw: 2.3, bPitch: -0.6, k: 2.6, st: stn(15, -1, -4, -2, [6, -5], [-6, 5]) }),
  // the sword levelled at a target: go
  point: pz({ crouch: 4, leanF: 0.2, twist: -0.25, hR: { f: 32, s: 12, u: 64 }, hL: { f: -12, s: -18, u: 56 }, bYaw: 0.25, bPitch: 0.02, k: 2.2, st: stn(11, 2, 3, 0, [10, -4], [-7, 4]) }),
  dead: pz({
    crouch: 30, leanF: -1.2, twist: 0.3, hR: { f: -8, s: 22, u: 18 }, hL: { f: -4, s: -22, u: 20 }, bYaw: 1.4, bPitch: -1.3,
    feet: { L: { f: 20, s: -9, u: 0 }, R: { f: 24, s: 9, u: 0 } },
  }),
};

const AP = {
  // L1: horizontal cut, right to left. The shoulder leads.
  L1: {
    G: pz({ st: stn(10.5, -4, -1, 1, [6, -4], [-9, 4]), crouch: 7, leanF: 0.04, twist: 0.8, hR: { f: 0, s: 20, u: 72 }, hL: { f: 20, s: -8, u: 62 }, bYaw: 1.95, bPitch: 0.4 }),
    S: pz({ st: stn(8, 5, 6, 2, [13, -4], [-9, 4]), crouch: 10, leanF: 0.3, twist: -0.5, hR: { f: 27, s: -4, u: 53 }, hL: { f: -12, s: -19, u: 58 }, bYaw: -1.05, bPitch: -0.06 }),
    F: pz({ st: stn(8, 5, 5, 1, [13, -4], [-9, 4]), crouch: 9, leanF: 0.26, twist: -0.85, hR: { f: 14, s: -20, u: 55 }, hL: { f: -15, s: -16, u: 62 }, bYaw: -2.1, bPitch: -0.05 }),
  },
  // L2: backhand return, left to right. The hips counter-rotate.
  L2: {
    G: pz({ st: stn(9, 1, 4, 1, [11, -4], [-7, 4]), crouch: 8, leanF: 0.16, twist: -0.85, hR: { f: 10, s: -21, u: 60 }, hL: { f: -10, s: -14, u: 60 }, bYaw: -2.15, bPitch: 0.12 }),
    S: pz({ st: stn(10.5, 6, 3, 0, [-8, -4, 1], [13, 4]), crouch: 5, leanF: 0.18, twist: 0.55, hR: { f: 25, s: 14, u: 68 }, hL: { f: -6, s: -20, u: 58 }, bYaw: 1.15, bPitch: 0.1 }),
    F: pz({ st: stn(11.5, 5, 0, -1, [-8, -4, 1], [13, 4]), crouch: 4, leanF: 0.06, twist: 0.9, hR: { f: 10, s: 22, u: 67 }, hL: { f: -4, s: -22, u: 62 }, bYaw: 2.1, bPitch: 0.05 }),
  },
  // L3: rising diagonal with a step through.
  L3: {
    G: pz({ st: stn(6, 0, 7, 3, [-9, -4], [9, 4]), crouch: 18, leanF: 0.32, twist: 0.85, hR: { f: -2, s: 19, u: 38 }, hL: { f: 16, s: -8, u: 48 }, bYaw: 1.8, bPitch: -0.6 }),
    S: pz({ st: stn(15.5, 5, -4, -2, [10, -3], [-5, 3, 3]), crouch: 0, leanF: 0.12, twist: -0.55, hR: { f: 22, s: -9, u: 86 }, hL: { f: -14, s: -20, u: 56 }, bYaw: -0.85, bPitch: 0.85 }),
    F: pz({ st: stn(16, 4, -6, -2, [9, -3], [-5, 3, 4]), crouch: -1, leanF: 0.04, twist: -0.8, hR: { f: 9, s: -15, u: 94 }, hL: { f: -16, s: -20, u: 60 }, bYaw: -1.6, bPitch: 1.2 }),
  },
  // L4: full-body lunging thrust, off hand thrown back. (The blade turns with the chest, so to point
  // straight at the target a thrust turns it back by the twist.) E draws it out again.
  L4: {
    G: pz({ st: stn(7.5, -6, 1, 1, [8, -4], [-11, 5]), crouch: 14, leanF: 0.04, twist: 0.9, hR: { f: -12, s: 20, u: 48 }, hL: { f: 26, s: -2, u: 62 }, bYaw: -0.4, bPitch: -0.05 }),
    S: pz({ st: stn(7, 7, 8, 2, [16, -3], [-9, 4, 1]), crouch: 12, leanF: 0.44, twist: -0.4, hR: { f: 35, s: 13, u: 54 }, hL: { f: -20, s: -16, u: 62 }, bYaw: 0.4, bPitch: 0 }),
    F: pz({ st: stn(7, 7, 7, 2, [16, -3], [-9, 4, 1]), crouch: 12, leanF: 0.42, twist: -0.5, hR: { f: 34, s: 15, u: 53 }, hL: { f: -21, s: -17, u: 68 }, bYaw: 0.5, bPitch: -0.03 }),
    E: pz({ st: stn(10, 0, -1, 0, [11, -4], [-8, 4]), crouch: 7, leanF: 0.02, twist: 0.5, hR: { f: -2, s: 20, u: 56 }, hL: { f: 16, s: -14, u: 60 }, bYaw: 1, bPitch: -0.5 }),
  },
  // L5 (Fifth Light): up off his back foot with the blade over his left shoulder, then down across his
  // body from high left to low right. The only light that falls.
  L5: {
    G: pz({ st: stn(15, -2, -4, -2, [6, -4, 2], [-6, 4]), crouch: -2, leanF: -0.12, twist: -0.65, hR: { f: 6, s: -9, u: 104 }, hL: { f: 4, s: -16, u: 96 }, bYaw: -2.5, bPitch: 0.8 }),
    S: pz({ st: stn(7, 5, 7, 3, [-7, -4, 1], [13, 4]), crouch: 15, leanF: 0.4, twist: 0.5, hR: { f: 26, s: 12, u: 42 }, hL: { f: -4, s: -18, u: 66 }, bYaw: 0.75, bPitch: -0.8 }),
    F: pz({ st: stn(6.5, 5, 7, 2, [-7, -4], [13, 4]), crouch: 14, leanF: 0.34, twist: 0.75, hR: { f: 12, s: 22, u: 36 }, hL: { f: -6, s: -20, u: 70 }, bYaw: 1.8, bPitch: -0.75 }),
  },
  // PROWL (Broken Leash): off all fours, almost. He drops until his hand is at the floor, springs flat out, and
  // lands in a long low slide with the blade swept right round him.
  PROWL: {
    G: pz({ st: stn(6, -2, 8, 4, [8, -5], [-10, 5]), crouch: 20, leanF: 0.5, twist: 0.8, hR: { f: -12, s: 18, u: 42 }, hL: { f: 16, s: -11, u: 28 }, bYaw: 2.6, bPitch: -0.1 }),
    S: pz({ st: stn(6.5, 7, 10, 4, [14, -4], [-13, 4, 2]), crouch: 17, leanF: 0.6, twist: -0.35, hR: { f: 31, s: 6, u: 28 }, hL: { f: -16, s: -17, u: 50 }, bYaw: -0.3, bPitch: -0.12 }),
    F: pz({ st: stn(6, 6, 8, 3, [14, -5], [-11, 5]), crouch: 18, leanF: 0.45, twist: -0.8, hR: { f: 12, s: -20, u: 42 }, hL: { f: 10, s: -15, u: 30 }, bYaw: -2.1, bPitch: -0.08 }),
  },
  // Severance: blade held low and level behind him, then gone, and at the far end of it he stands
  // quite still with his back to what he cut and the sword out at his side.
  SEVER: {
    G: pz({ st: stn(6, -4, 7, 4, [9, -5], [-11, 5]), crouch: 20, leanF: 0.42, twist: 0.95, hR: { f: -18, s: 16, u: 44 }, hL: { f: -4, s: 8, u: 46 }, bYaw: 2.95, bPitch: 0.02 }),
    S: pz({ st: stn(6.5, 8, 11, 4, [-14, -3, 3], [14, 3, 1]), crouch: 14, leanF: 0.62, twist: -0.4, hR: { f: 30, s: -14, u: 58 }, hL: { f: -14, s: -18, u: 58 }, bYaw: -1.1, bPitch: 0.05 }),
    F: pz({ st: stn(13.5, 1, -2, 3, [8, -4], [-8, 4]), crouch: 2, leanF: -0.04, twist: 0.5, hR: { f: 0, s: 27, u: 54 }, hL: { f: 4, s: -14, u: 56 }, bYaw: 1.5, bPitch: -0.55 }),
  },
  // Heavy Cut: two-handed overhead diagonal.
  HEAVY: {
    G: pz({ st: stn(14.5, -3, -5, -2, [6, -4, 2], [-7, 4]), crouch: 4, leanF: -0.16, twist: 0.6, hR: { f: -3, s: 8, u: 104 }, hL: { f: -1, s: 1, u: 102 }, bYaw: 2.7, bPitch: 0.7 }),
    S: pz({ st: stn(6.5, 7, 9, 3, [14, -4], [-8, 4, 1]), crouch: 17, leanF: 0.5, twist: -0.4, hR: { f: 31, s: -2, u: 40 }, hL: { f: 28, s: -6, u: 42 }, bYaw: -0.3, bPitch: -0.85 }),
    F: pz({ st: stn(5.8, 7, 10, 4, [14, -4], [-8, 4]), crouch: 18, leanF: 0.5, twist: -0.6, hR: { f: 29, s: -4, u: 30 }, hL: { f: 27, s: -8, u: 32 }, bYaw: -0.6, bPitch: -1.05 }),
    E: pz({ st: stn(13.5, 1, -3, -1, [7, -5], [-6, 5]), crouch: 5, leanF: -0.14, twist: 0.5, hR: { f: 8, s: 20, u: 62 }, hL: { f: 8, s: -18, u: 58 }, bYaw: 0.5, bPitch: 0.6 }),
    wheel: 1,
  },
  // Rising Fang: drops low, rips upward, rises onto the toes.
  RISING: {
    G: pz({ st: stn(6, -1, 8, 4, [8, -5], [-9, 5]), crouch: 21, leanF: 0.34, twist: 0.85, hR: { f: 0, s: 18, u: 30 }, hL: { f: 14, s: -12, u: 40 }, bYaw: 2.1, bPitch: -0.75 }),
    S: pz({ st: stn(16, 2, -5, -3, [5, -2, 5], [-2, 3, 1]), crouch: -6, leanF: -0.14, twist: -0.5, hR: { f: 17, s: -2, u: 104 }, hL: { f: -12, s: -20, u: 54 }, bYaw: -0.2, bPitch: 1.25 }),
    F: pz({ st: stn(16, 2, -5, -3, [7, -2, 7], [-2, 3, 0]), crouch: -4, leanF: -0.16, twist: -0.65, hR: { f: 8, s: -4, u: 110 }, hL: { f: -14, s: -21, u: 52 }, bYaw: -0.2, bPitch: 1.85 }),
    E: pz({ st: stn(7, 2, 6, 2, [10, -5], [-8, 5]), crouch: 18, leanF: 0.34, twist: 0.3, hR: { f: 12, s: 20, u: 48 }, hL: { f: -6, s: -20, u: 62 }, bYaw: 0.7, bPitch: -0.3 }),
  },
  // Crescent Reap: a full spin on the lead foot, blade held out at arm's length.
  REAP: {
    G: pz({ st: stn(6.5, -4, 7, 3, [9, -5], [-11, 5]), crouch: 20, leanF: 0.36, twist: 1.05, hR: { f: -10, s: 21, u: 50 }, hL: { f: 22, s: -4, u: 50 }, bYaw: 2, bPitch: 0.12 }),
    S: pz({ st: stn(8.5, 1, 3, 1, [8, -6], [-10, 6]),
      crouch: 13, leanS: 0.15, twist: 0, hR: { f: 6, s: 32, u: 62 }, hL: { f: -6, s: -24, u: 64 }, bYaw: 1.45, bPitch: 0.05,
      feet: { L: { f: 4, s: -7, u: 0 }, R: { f: -8, s: 8, u: 5 } },
    }),
    F: pz({ st: stn(6.2, 4, 7, 2, [13, -5], [-11, 5]), crouch: 16, leanF: 0.36, twist: -0.6, hR: { f: 18, s: -12, u: 54 }, hL: { f: -14, s: -19, u: 60 }, bYaw: -0.9, bPitch: -0.12 }),
    E: pz({ st: stn(11, 0, -2, 0, [9, -5], [-8, 5]), crouch: 5, leanF: -0.04, twist: 0.5, hR: { f: 8, s: 25, u: 58 }, hL: { f: 4, s: -18, u: 58 }, bYaw: 1.4, bPitch: -0.35 }),
  },
  // Gravebreaker: crouch, leap with the blade overhead, drive it into the floor.
  GRAVE: {
    G: pz({ st: stn(7, -1, 6, 3, [6, -5], [-6, 5]), crouch: 16, leanF: 0.3, twist: 0.4, hR: { f: -6, s: 14, u: 40 }, hL: { f: 6, s: -14, u: 44 }, bYaw: 2.4, bPitch: -0.4 }),
    A: pz({ st: stn(13, 0, -5, -2, [7, -3, 9], [-6, 3, 4]),
      crouch: 4, leanF: -0.24, twist: 0.3, hR: { f: -2, s: 5, u: 106 }, hL: { f: 2, s: -1, u: 102 }, bYaw: 3.0, bPitch: 1.0,
      feet: { L: { f: 8, s: -7, u: 22 }, R: { f: -8, s: 7, u: 30 } },
    }),
    S: pz({ st: stn(6.5, 3, 8, 4, [10, -5], [-7, 4]),
      crouch: 22, leanF: 0.55, twist: -0.2, hR: { f: 30, s: -2, u: 26 }, hL: { f: 26, s: -6, u: 28 }, bYaw: 0, bPitch: -1.2,
      feet: { L: { f: 10, s: -8, u: 0 }, R: { f: -14, s: 8, u: 0 } },
    }),
    F: pz({ st: stn(6.5, 3, 7, 4, [10, -5], [-7, 4]), crouch: 16, leanF: 0.45, twist: -0.2, hR: { f: 28, s: -2, u: 30 }, hL: { f: 24, s: -6, u: 32 }, bYaw: 0, bPitch: -1.1 }),
    E: pz({ st: stn(13.5, 1, -2, 0, [7, -5], [-6, 5]), crouch: 5, leanF: -0.16, twist: 0.5, hR: { f: 8, s: 21, u: 66 }, hL: { f: 6, s: -19, u: 60 }, bYaw: 0.5, bPitch: 0.6 }),
    wheel: 1,
  },
  // Vital Thrust: coiled low with the point drawn right back and the free hand sighting along it,
  // then everything he has behind one long thrust, rising as it goes in.
  VITAL: {
    G: pz({ st: stn(7.5, -6, 1, 1, [8, -5], [-10, 5]), crouch: 14, leanF: 0.04, twist: 0.95, hR: { f: -16, s: 16, u: 64 }, hL: { f: 27, s: -3, u: 64 }, bYaw: -0.35, bPitch: 0.12 }),
    S: pz({ st: stn(7, 8, 8, 2, [17, -3], [-8, 4, 1]), crouch: 13, leanF: 0.5, twist: -0.5, hR: { f: 37, s: 18, u: 60 }, hL: { f: -18, s: -17, u: 66 }, bYaw: 0.5, bPitch: 0 }),
    F: pz({ st: stn(7.5, 8, 7, 1, [17, -3], [-8, 4, 1]), crouch: 12, leanF: 0.46, twist: -0.55, hR: { f: 36, s: 20, u: 59 }, hL: { f: -19, s: -18, u: 72 }, bYaw: 0.55, bPitch: -0.03 }),
    E: pz({ st: stn(12.5, 1, -2, 0, [8, -4], [-7, 4]), crouch: 8, leanF: -0.06, twist: 0.7, hR: { f: -6, s: 21, u: 58 }, hL: { f: 18, s: -12, u: 62 }, bYaw: 0.9, bPitch: -0.45 }),
  },
  // Riposte: out of the dark already wound up across his body, then one rising backhand right
  // through, finishing open and tall with the blade out behind him.
  RIPOSTE: {
    G: pz({ st: stn(6.5, 0, 6, 3, [9, -4], [-7, 5]), crouch: 19, leanF: 0.3, twist: -0.9, hR: { f: 9, s: -20, u: 38 }, hL: { f: 4, s: -14, u: 44 }, bYaw: -2.5, bPitch: -0.5 }),
    S: pz({ st: stn(11, 6, 3, -1, [-8, -4, 1], [14, 4]), crouch: 5, leanF: 0.2, twist: 0.6, hR: { f: 24, s: 16, u: 80 }, hL: { f: -8, s: -20, u: 60 }, bYaw: 1.2, bPitch: 0.5 }),
    F: pz({ st: stn(13.5, 5, -2, -2, [-8, -4], [13, 4]), crouch: 2, leanF: 0.02, twist: 0.95, hR: { f: 4, s: 26, u: 88 }, hL: { f: -6, s: -22, u: 58 }, bYaw: 2.6, bPitch: 0.45 }),
    E: pz({ st: stn(12.5, 1, 2, 1, [-7, -4], [9, 4]), crouch: 3, leanF: 0.08, twist: 0.3, hR: { f: 10, s: 24, u: 50 }, hL: { f: 0, s: -16, u: 58 }, bYaw: 1.1, bPitch: -0.65 }),
  },
  // Toll: the blade held straight up in both hands, like a bell rope; then hauled down into the floor,
  // down on one knee over it.
  KNELL: {
    G: pz({ st: stn(13.5, 0, -4, -2, [5, -4], [-6, 4]), crouch: 2, leanF: -0.16, twist: 0.15, hR: { f: 4, s: 9, u: 114 }, hL: { f: 4, s: 4, u: 107 }, bYaw: 1.4, bPitch: 1.42 }),
    S: pz({ st: stn(6, 3, 8, 4, [11, -5], [-8, 4, 1]), crouch: 22, leanF: 0.55, twist: -0.05, hR: { f: 30, s: 2, u: 46 }, hL: { f: 29, s: -4, u: 52 }, bYaw: 0, bPitch: -1.42 }),
    F: pz({ st: stn(6.5, 3, 7, 5, [11, -5], [-8, 4, 1]), crouch: 18, leanF: 0.46, twist: -0.05, hR: { f: 29, s: 2, u: 49 }, hL: { f: 28, s: -4, u: 55 }, bYaw: 0, bPitch: -1.42 }),
  },
  // Web Trap: the free hand gathers it behind him, and flings it low across the floor.
  TRAP: {
    G: pz({ st: stn(10, -5, -3, 0, [6, -5], [-9, 5]), crouch: 7, leanF: -0.04, twist: -0.6, hR: { f: 10, s: 16, u: 52 }, hL: { f: -16, s: -17, u: 70 }, bYaw: 0.6, bPitch: -0.6 }),
    S: pz({ st: stn(8, 5, 6, 2, [14, -4], [-9, 4]), crouch: 13, leanF: 0.42, twist: 0.5, hR: { f: -8, s: 18, u: 52 }, hL: { f: 30, s: -6, u: 54 }, bYaw: 2.2, bPitch: -0.5 }),
    F: pz({ st: stn(8.5, 5, 5, 1, [14, -4], [-9, 4]), crouch: 10, leanF: 0.32, twist: 0.6, hR: { f: -8, s: 18, u: 52 }, hL: { f: 26, s: -12, u: 66 }, bYaw: 2.2, bPitch: -0.5 }),
  },
  // Outcry: sunk low with both hands drawn back round what he is gathering, then held out in front of
  // him, braced, while he turns.
  OUTCRY: {
    G: pz({ st: stn(8, -4, -2, 1, [8, -5], [-9, 5]), crouch: 14, leanF: 0.14, twist: 0.35, hR: { f: 4, s: 16, u: 56 }, hL: { f: 8, s: 6, u: 60 }, bYaw: 0.3, bPitch: -0.1 }),
    S: pz({ st: stn(8, 1, 5, 2, [13, -5], [-10, 5]), crouch: 13, leanF: 0.34, twist: 0.1, hR: { f: 28, s: 5, u: 62 }, hL: { f: 27, s: -3, u: 60 }, bYaw: 0, bPitch: 0.02 }),
    F: pz({ st: stn(8.5, 0, 4, 2, [13, -5], [-10, 5]), crouch: 11, leanF: 0.26, twist: 0.1, hR: { f: 25, s: 6, u: 60 }, hL: { f: 24, s: -4, u: 58 }, bYaw: 0.05, bPitch: -0.1 }),
    // (plan 17 step 7) through the gather the sword is drawn back to his hip, point to the front, and he coils lower and
    // turns away; it goes out in one quick thrust as the beam starts, then he leans into it, shaking, until it ends
    G2: pz({ st: stn(7, -5, -3, 1, [9, -5], [-10, 5]), crouch: 19, leanF: 0.04, twist: 0.7, hR: { f: -7, s: 15, u: 50 }, hL: { f: -3, s: 8, u: 54 }, bYaw: 0.12, bPitch: 0.04 }),
    strikeT: 0.1, holdF: true, shake: 1.1,
  },
  // Gravecall: down on one knee with his free hand flat on the floor, then he hauls the dead up with it.
  CALL: {
    G: pz({ st: stn(5.5, 2, 8, 2, [10, -6], [-9, 4, 1]), crouch: 25, leanF: 0.62, twist: 0.3, hR: { f: -10, s: 24, u: 40 }, hL: { f: 25, s: -10, u: 6 }, bYaw: 2.5, bPitch: -0.2 }),
    S: pz({ st: stn(13, 0, -3, -1, [7, -5], [-7, 5]), crouch: 1, leanF: -0.18, twist: 0.35, hR: { f: -4, s: 22, u: 50 }, hL: { f: 20, s: -10, u: 108 }, bYaw: 2.4, bPitch: -0.5 }),
    F: pz({ st: stn(14.5, -1, -4, -2, [7, -5], [-7, 5]), crouch: -1, leanF: -0.22, twist: 0.3, hR: { f: -3, s: 22, u: 48 }, hL: { f: 14, s: -13, u: 113 }, bYaw: 2.3, bPitch: -0.6 }),
  },
  // Umbral Rend: a draw cut. Sunk low, with the blade back at his left hip and both hands on it, then
  // out across everything in one pull that throws the crescent off the end of it.
  REND: {
    G: pz({ st: stn(6.5, -2, 7, 3, [-10, -5], [9, 5]), crouch: 18, leanF: 0.36, twist: -0.7, hR: { f: 14, s: -14, u: 46 }, hL: { f: 6, s: -17, u: 46 }, bYaw: -2.2, bPitch: -0.12 }),
    S: pz({ st: stn(8, 6, 5, 1, [-10, -4, 1], [14, 4]), crouch: 9, leanF: 0.26, twist: 0.45, hR: { f: 25, s: 18, u: 66 }, hL: { f: -12, s: -20, u: 52 }, bYaw: 1.2, bPitch: 0.1 }),
    F: pz({ st: stn(9, 6, 1, -1, [-10, -4, 1], [14, 4]), crouch: 7, leanF: 0.08, twist: 0.9, hR: { f: 12, s: 25, u: 72 }, hL: { f: -14, s: -20, u: 50 }, bYaw: 1.6, bPitch: 0.25 }),
  },
};

// Each weapon's four-light heavy attack (data/gear.js WFIN), each with a body of its own. Feral Pounce: a low
// spring with the blade trailed back at his right side, then raked across as he lands in the Leash's slide.
Object.assign(AP, {
  FERAL: {
    G: AP.PROWL.G,
    A: pz({ st: stn(11, 4, 6, 2, [9, -4, 10], [-10, 4, 18]), crouch: 6, leanF: 0.5, twist: 0.9, hR: { f: -14, s: 20, u: 66 }, hL: { f: 22, s: -8, u: 70 }, bYaw: 2.8, bPitch: 0.3,
      feet: { L: { f: 8, s: -7, u: 16 }, R: { f: -10, s: 7, u: 22 } } }),
    S: AP.PROWL.S,
    // (v0.48.0) the maul: rake, rake, rake, then he springs back off it, crouched in the air
    flurry: [AP.L1.S, AP.L2.S, AP.L1.S], flurryT: 0.14,
    F: pz({ st: stn(10, -4, 7, 2, [9, -4, 10], [-10, 4, 14]), crouch: 12, leanF: 0.3, twist: 0.6, hR: { f: 6, s: 22, u: 62 }, hL: { f: 14, s: -10, u: 64 }, bYaw: 2.2, bPitch: 0.1 }),
  },
  // Great Toll: up on his toes with both hands stretched high on the grip, like a man taking a bell rope; then
  // his whole weight hauls it down, hips dropped back into a wide squat, the blade slammed in at a slant in front
  // of him. It rings back up out of the floor (E, and a turn over at his side).
  GTOLL: {
    G: pz({ st: stn(16.5, -2, -6, -3, [5, -5, 3], [-5, 5, 2]), crouch: -6, leanF: -0.22, twist: 0.05, hR: { f: 2, s: 5, u: 126 }, hL: { f: 3, s: 0, u: 119 }, bYaw: 0.2, bPitch: 1.5 }),
    S: pz({ st: stn(5, -5, 9, 5, [9, -9], [-6, 9]), crouch: 26, leanF: 0.3, twist: 0, hR: { f: 25, s: 3, u: 34 }, hL: { f: 22, s: -3, u: 40 }, bYaw: 0, bPitch: -1.05,
      feet: { L: { f: 9, s: -12, u: 0 }, R: { f: -6, s: 12, u: 0 } } }),
    F: pz({ st: stn(5.2, -5, 8, 6, [9, -9], [-6, 9]), crouch: 25, leanF: 0.24, twist: 0, hR: { f: 24, s: 3, u: 36 }, hL: { f: 21, s: -3, u: 42 }, bYaw: 0, bPitch: -1.12 }),
    E: pz({ st: stn(13, -1, -3, -1, [6, -6], [-6, 6]), crouch: 4, leanF: -0.12, twist: 0.4, hR: { f: 10, s: 16, u: 78 }, hL: { f: 8, s: -12, u: 64 }, bYaw: 0.6, bPitch: 1.1 }),
    wheel: 1,
  },
  // Oathbreaker: he turns his back on them, the blade low behind his left hip and his head turned to look
  // over his shoulder; then it all unwinds into one huge rising backhand that ends up on his toes, tall,
  // the blade straight up over his right shoulder and the free arm flung out the other way.
  OATHB: {
    G: pz({ st: stn(7, -4, 6, 2, [7, -5], [-10, 6]), crouch: 17, leanF: 0.22, twist: -1.35, hR: { f: -6, s: -16, u: 36 }, hL: { f: -2, s: -12, u: 40 }, bYaw: -2.9, bPitch: -0.55 }),
    S: pz({ st: stn(13, 7, 1, -2, [-9, -4, 2], [15, 4]), crouch: 2, leanF: 0.08, twist: 0.75, hR: { f: 20, s: 20, u: 96 }, hL: { f: -12, s: -24, u: 66 }, bYaw: 1.0, bPitch: 1.0 }),
    F: pz({ st: stn(16.5, 6, -5, -3, [-8, -4, 5], [14, 4, 1]), crouch: -5, leanF: -0.1, twist: 1.0, hR: { f: 6, s: 18, u: 118 }, hL: { f: -6, s: -30, u: 70 }, bYaw: 1.5, bPitch: 1.5 }),
    E: pz({ st: stn(12, 2, 1, 0, [-6, -4], [9, 4]), crouch: 5, leanF: 0.06, twist: 0.4, hR: { f: 8, s: 22, u: 54 }, hL: { f: 2, s: -16, u: 58 }, bYaw: 1.2, bPitch: -0.6 }),
  },
  // Widow's Line: a fencer's guard, the blade level at his ear with the point on them and two fingers of the
  // free hand out along it; then the longest lunge he has, front knee far forward and the back leg straight,
  // and he rocks back onto his back foot to reel in whatever is on the end of it.
  WLINE: {
    G: pz({ st: stn(10.5, -5, -1, 1, [9, -4], [-11, 5]), crouch: 9, leanF: -0.04, twist: 0.7, hR: { f: -4, s: 12, u: 82 }, hL: { f: 22, s: -6, u: 74 }, bYaw: -0.15, bPitch: 0.06 }),
    S: pz({ st: stn(4.8, 11, 9, 2, [22, -3], [-14, 5]), crouch: 24, leanF: 0.56, twist: -0.55, hR: { f: 40, s: 14, u: 50 }, hL: { f: -24, s: -14, u: 72 }, bYaw: 0.5, bPitch: -0.04,
      feet: { L: { f: 24, s: -4, u: 0 }, R: { f: -17, s: 6, u: 0 } } }),
    F: pz({ st: stn(8, -2, -3, 0, [17, -3], [-13, 5]), crouch: 15, leanF: -0.18, twist: 0.1, hR: { f: 20, s: 10, u: 58 }, hL: { f: 12, s: -12, u: 60 }, bYaw: 0.2, bPitch: 0.04 }),
    E: pz({ st: stn(11.5, -1, 0, 0, [9, -4], [-8, 4]), crouch: 7, leanF: 0, twist: 0.5, hR: { f: 4, s: 18, u: 58 }, hL: { f: 14, s: -12, u: 60 }, bYaw: 0.8, bPitch: -0.4 }),
  },
  // Last Watch: square to them, the blade held straight up over his head like a lantern on a pole; then one
  // straight cut down the middle into a long lunge, the point run along the floor ahead of him to send the
  // light, and his free hand pushing out after it.
  LWATCH: {
    G: pz({ st: stn(15, -1, -4, -2, [5, -5], [-6, 5]), crouch: 0, leanF: -0.1, twist: 0, hR: { f: 6, s: 4, u: 122 }, hL: { f: 6, s: -2, u: 114 }, bYaw: 0, bPitch: 1.52 }),
    S: pz({ st: stn(6, 9, 10, 4, [18, -4], [-10, 5, 1]), crouch: 20, leanF: 0.6, twist: -0.05, hR: { f: 36, s: 2, u: 24 }, hL: { f: 32, s: -3, u: 28 }, bYaw: 0, bPitch: -0.62 }),
    F: pz({ st: stn(5.5, 10, 11, 4, [19, -4], [-11, 5, 1]), crouch: 22, leanF: 0.62, twist: 0.2, hR: { f: 38, s: 6, u: 20 }, hL: { f: 30, s: -16, u: 44 }, bYaw: 0.05, bPitch: -0.46 }),
    E: pz({ st: stn(13, 1, -2, -1, [7, -5], [-6, 5]), crouch: 5, leanF: -0.12, twist: 0.4, hR: { f: 10, s: 20, u: 62 }, hL: { f: 6, s: -16, u: 58 }, bYaw: 0.6, bPitch: 0.5 }),
  },
  // Serpent's Lash (the Living Edge): reared back like a snake about to strike, the blade drawn up and back over his
  // sword shoulder and his free hand out along the line; then the whole arm thrown out flat, as far as it goes, from
  // a long low lunge; and it whips back across him.
  LASH: {
    G: pz({ st: stn(12, -6, -4, -2, [8, -4], [-11, 5]), crouch: 6, leanF: -0.22, twist: 1.05, hR: { f: -16, s: 14, u: 92 }, hL: { f: 26, s: -6, u: 70 }, bYaw: 2.9, bPitch: 0.5 }),
    S: pz({ st: stn(5.2, 10, 10, 3, [21, -3], [-14, 5]), crouch: 22, leanF: 0.6, twist: -0.6, hR: { f: 41, s: 8, u: 46 }, hL: { f: -22, s: -16, u: 60 }, bYaw: 0.2, bPitch: -0.02,
      feet: { L: { f: 23, s: -4, u: 0 }, R: { f: -17, s: 6, u: 0 } } }),
    F: pz({ st: stn(8, 4, 4, 1, [16, -4], [-11, 5]), crouch: 14, leanF: 0.2, twist: -1.0, hR: { f: 10, s: -22, u: 60 }, hL: { f: -12, s: -18, u: 58 }, bYaw: -2.2, bPitch: 0.1 }),
    E: pz({ st: stn(11.5, 0, -1, 0, [9, -4], [-8, 4]), crouch: 6, leanF: 0, twist: 0.5, hR: { f: 6, s: 22, u: 56 }, hL: { f: 4, s: -18, u: 58 }, bYaw: 1.2, bPitch: -0.4 }),
  },
  // Maelstrom (the katana): sunk low with the blade back at his left hip and both hands on it, as if sheathed. Then
  // cut after cut, each a different way (flurry: the poses he flickers through while it is out). Then he stands,
  // quite calm, and slides it home at his hip.
  IAI: {
    G: pz({ st: stn(6, -3, 8, 4, [10, -5], [-10, 5]), crouch: 20, leanF: 0.42, twist: -0.85, hR: { f: 12, s: -15, u: 44 }, hL: { f: 5, s: -17, u: 45 }, bYaw: -2.6, bPitch: -0.2 }),
    S: AP.L2.S,
    F: pz({ st: stn(13.5, 1, -2, -1, [6, -4], [-6, 4]), crouch: 2, leanF: -0.04, twist: -0.35, hR: { f: 8, s: -12, u: 52 }, hL: { f: 3, s: -15, u: 48 }, bYaw: -2.75, bPitch: -0.38 }),
    flurry: [AP.L2.S, AP.L5.S, AP.L3.S, AP.L1.S, AP.RISING.S, AP.L2.F, AP.L5.G, AP.L1.F], sheathe: true,
  },
  // Bloodwing: bent low with both arms spread like wings, the blade one of them; the spin goes round leaning
  // into it, the blade held high and flat; and he comes out of it low, wings wide again, the blade swept
  // back behind him.
  BWING: {
    G: pz({ st: stn(7, -3, 8, 3, [8, -7], [-10, 7]), crouch: 18, leanF: 0.5, twist: 0.9, hR: { f: -4, s: 32, u: 66 }, hL: { f: -2, s: -32, u: 68 }, bYaw: 2.0, bPitch: 0.25 }),
    S: pz({ st: stn(9, 1, 3, 1, [8, -7], [-10, 7]), crouch: 11, leanS: 0.3, twist: 0, hR: { f: 4, s: 34, u: 78 }, hL: { f: -4, s: -30, u: 76 }, bYaw: 1.5, bPitch: 0.3,
      feet: { L: { f: 4, s: -7, u: 0 }, R: { f: -8, s: 8, u: 6 } } }),
    F: pz({ st: stn(5.5, 4, 8, 3, [14, -6], [-12, 6]), crouch: 22, leanF: 0.44, twist: -0.7, hR: { f: 10, s: -30, u: 60 }, hL: { f: -10, s: 30, u: 64 }, bYaw: -2.4, bPitch: 0.15 }),
    E: pz({ st: stn(11, 0, -1, 0, [9, -5], [-8, 5]), crouch: 6, leanF: 0, twist: 0.5, hR: { f: 8, s: 24, u: 58 }, hL: { f: 4, s: -18, u: 58 }, bYaw: 1.4, bPitch: -0.35 }),
  },
});

// The shape each attack cuts through the air, drawn by FX.slash: from angle a0 to a1 around him
// (0 straight ahead, + to his right) in a plane rolled by tilt (+ lifts his right side; π/2 stands the
// plane upright, so + angles are overhead). k: reach against the attack's range, w: thickness.
const SLASHES = {
  L1: { a0: 1.45, a1: -1.35, tilt: 0.2, w: 30 },
  L2: { a0: -1.45, a1: 1.35, tilt: 0.16, w: 30 },
  L3: { a0: 1.35, a1: -1.7, tilt: -0.75, w: 36 },
  L4: { thrust: true, w: 17, len: 168, z: 17 },
  L5: { a0: -1.8, a1: 1.45, tilt: -0.85, w: 40 },
  PROWL: { a0: 2, a1: -1.7, tilt: 0.02, w: 40, z: 26, r: 122, big: true, cols: ['#1a0806', '#8c2a14', '#ff9a4a', '#fff0c8'] },
  HEAVY: { a0: 2.2, a1: -0.45, tilt: 1.2, w: 50, big: true },
  RISING: { a0: -0.6, a1: 2.3, tilt: 1.32, w: 50, big: true },
  REAP: { a0: 1.4, a1: 1.4 - TAU, tilt: 0.06, w: 46, big: true, life: 0.24 },
  GRAVE: { a0: 2.5, a1: -0.4, tilt: 1.5, w: 56, r: 128, big: true, life: 0.3 },
  VITAL: { thrust: true, w: 13, len: 205, z: 15, life: 0.2 },
  RIPOSTE: { a0: -2.3, a1: 2.1, tilt: 0.08, w: 46, r: 122, big: true, life: 0.26, cols: ['#05030f', '#3a1ea0', '#9a6cff', '#f0e6ff'] },
  REND: { a0: -1.7, a1: 1.6, tilt: 0.1, w: 44, r: 112, big: true },
  FERAL: { a0: 2, a1: -1.9, tilt: 0.02, w: 50, z: 20, r: 140, big: true, life: 0.28 },
  GTOLL: { a0: 2.6, a1: -0.2, tilt: 1.55, w: 56, r: 120, big: true, life: 0.3 },
  OATHB: { a0: -2.5, a1: 1.7, tilt: 0.95, w: 54, r: 150, big: true, life: 0.28 },
  WLINE: { thrust: true, w: 16, len: 245, z: 17, life: 0.22 },
  LWATCH: { a0: 1.75, a1: -0.6, tilt: 1.57, w: 56, big: true },
  BWING: { a0: 1.4, a1: 1.4 - TAU, tilt: 0.06, w: 52, r: 160, big: true, life: 0.28 },
  LASH: { thrust: true, w: 12, len: 290, z: 22, life: 0.22 },
  // (Maelstrom's first cut out of the scabbard; the rest are its own: Maelstrom in player/gear.js)
  IAI: { a0: -1.2, a1: 1.1, tilt: 0.16, w: 9, r: 84, life: 0.1, cols: ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'] },
};
