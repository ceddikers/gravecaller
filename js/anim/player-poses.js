'use strict';
// Player poses, as channel targets for the biped rig (rig/biped.js).
//
// Hands are { f, s, u } in the chest frame: forward, right side, height above the ground.
// bYaw turns the blade around the body (0 = straight ahead, + = to the right side, ±π = behind);
// bPitch tilts it up (+) or down (−). Yaw values are authored unwrapped so each swing sweeps the
// way it should. twist turns the chest away from (+, right) or across (−) the attack direction.
//
// Every attack has three key poses: G (gather), S (strike), F (follow-through). Leaps add A (air).
// The controller blends guard → G → S → F → guard on the timings in combat/combat.js.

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
  // running: leaning in, blade trailing behind
  run: pz({ crouch: 6, leanF: 0.28, twist: -0.08, hR: { f: -5, s: 13, u: 52 }, hL: { f: 3, s: -11, u: 56 }, bYaw: 2.45, bPitch: -0.28 }),
  dash: pz({
    crouch: 10, leanF: 0.55, twist: -0.15, hR: { f: -14, s: 14, u: 50 }, hL: { f: -10, s: -13, u: 54 }, bYaw: 2.75, bPitch: -0.12, k: 1.6,
    feet: { L: { f: -18, s: -6, u: 7 }, R: { f: 7, s: 6, u: 13 } },
  }),
  // braking after a dash: weight back, lead foot braced, sliding
  skid: pz({
    crouch: 15, leanF: -0.32, twist: 0.25, hR: { f: 4, s: 17, u: 46 }, hL: { f: 14, s: -15, u: 50 }, bYaw: 1.9, bPitch: -0.65,
    feet: { L: { f: 15, s: -8, u: 0 }, R: { f: -13, s: 7, u: 0 } },
  }),
  rush: pz({
    crouch: 12, leanF: 0.6, twist: -0.2, hR: { f: 32, s: 4, u: 58 }, hL: { f: -14, s: -14, u: 54 }, bYaw: 0.02, bPitch: -0.04, k: 1.6,
    feet: { L: { f: -18, s: -6, u: 6 }, R: { f: 9, s: 6, u: 11 } },
  }),
  dead: pz({
    crouch: 30, leanF: -1.2, twist: 0.3, hR: { f: -8, s: 22, u: 18 }, hL: { f: -4, s: -22, u: 20 }, bYaw: 1.4, bPitch: -1.3,
    feet: { L: { f: 20, s: -9, u: 0 }, R: { f: 24, s: 9, u: 0 } },
  }),
};

const AP = {
  // L1: horizontal cut, right to left. The shoulder leads.
  L1: {
    G: pz({ crouch: 4, leanF: 0.02, twist: 0.55, hR: { f: 4, s: 19, u: 66 }, hL: { f: 10, s: -13, u: 62 }, bYaw: 1.9, bPitch: 0.1 }),
    S: pz({ crouch: 8, leanF: 0.24, twist: -0.45, hR: { f: 26, s: -6, u: 62 }, hL: { f: -6, s: -16, u: 56 }, bYaw: -1.05, bPitch: 0 }),
    F: pz({ crouch: 7, leanF: 0.2, twist: -0.7, hR: { f: 16, s: -17, u: 60 }, hL: { f: -8, s: -14, u: 56 }, bYaw: -2.0, bPitch: -0.15 }),
  },
  // L2: backhand return, left to right. The hips counter-rotate.
  L2: {
    G: pz({ crouch: 5, leanF: 0.1, twist: -0.6, hR: { f: 14, s: -17, u: 68 }, hL: { f: -6, s: -14, u: 58 }, bYaw: -1.9, bPitch: 0.2 }),
    S: pz({ crouch: 8, leanF: 0.24, twist: 0.5, hR: { f: 25, s: 13, u: 63 }, hL: { f: 4, s: -15, u: 58 }, bYaw: 1.15, bPitch: 0 }),
    F: pz({ crouch: 7, leanF: 0.18, twist: 0.7, hR: { f: 14, s: 19, u: 60 }, hL: { f: 6, s: -14, u: 58 }, bYaw: 2.1, bPitch: -0.1 }),
  },
  // L3: rising diagonal with a step through.
  L3: {
    G: pz({ crouch: 11, leanF: 0.15, twist: 0.55, hR: { f: 4, s: 18, u: 42 }, hL: { f: 12, s: -12, u: 54 }, bYaw: 1.7, bPitch: -0.7 }),
    S: pz({ crouch: 2, leanF: 0.18, twist: -0.5, hR: { f: 22, s: -9, u: 84 }, hL: { f: -10, s: -15, u: 58 }, bYaw: -0.9, bPitch: 0.85 }),
    F: pz({ crouch: 2, leanF: 0.12, twist: -0.6, hR: { f: 12, s: -13, u: 90 }, hL: { f: -10, s: -15, u: 58 }, bYaw: -1.5, bPitch: 1.15 }),
  },
  // L4: full-body lunging thrust, off hand thrown back.
  L4: {
    G: pz({ crouch: 9, leanF: -0.05, twist: 0.75, hR: { f: -8, s: 14, u: 62 }, hL: { f: 20, s: -6, u: 66 }, bYaw: 0.05, bPitch: 0.02 }),
    S: pz({ crouch: 11, leanF: 0.38, twist: -0.3, hR: { f: 38, s: 2, u: 63 }, hL: { f: -16, s: -15, u: 60 }, bYaw: 0, bPitch: -0.02 }),
    F: pz({ crouch: 10, leanF: 0.34, twist: -0.3, hR: { f: 34, s: 2, u: 62 }, hL: { f: -16, s: -15, u: 60 }, bYaw: 0, bPitch: -0.06 }),
  },
  // Heavy Cut: two-handed overhead diagonal.
  HEAVY: {
    G: pz({ crouch: 6, leanF: -0.12, twist: 0.5, hR: { f: 0, s: 8, u: 100 }, hL: { f: 2, s: 1, u: 98 }, bYaw: 2.7, bPitch: 0.85 }),
    S: pz({ crouch: 14, leanF: 0.4, twist: -0.35, hR: { f: 28, s: -4, u: 50 }, hL: { f: 24, s: -8, u: 52 }, bYaw: -0.35, bPitch: -0.95 }),
    F: pz({ crouch: 12, leanF: 0.35, twist: -0.5, hR: { f: 22, s: -10, u: 40 }, hL: { f: 20, s: -12, u: 42 }, bYaw: -0.7, bPitch: -1.15 }),
  },
  // Rising Fang: drops low, rips upward, rises onto the toes.
  RISING: {
    G: pz({ crouch: 18, leanF: 0.25, twist: 0.6, hR: { f: 2, s: 17, u: 30 }, hL: { f: 10, s: -14, u: 44 }, bYaw: 2.2, bPitch: -0.85 }),
    S: pz({ crouch: -6, leanF: -0.1, twist: -0.4, hR: { f: 16, s: -2, u: 104 }, hL: { f: -8, s: -16, u: 60 }, bYaw: -0.25, bPitch: 1.3 }),
    F: pz({ crouch: -2, leanF: -0.12, twist: -0.55, hR: { f: 10, s: -6, u: 108 }, hL: { f: -8, s: -16, u: 60 }, bYaw: -0.4, bPitch: 1.5 }),
  },
  // Crescent Reap: a full spin on the lead foot, blade held out at arm's length.
  REAP: {
    G: pz({ crouch: 10, leanF: 0.15, twist: 0.85, hR: { f: 2, s: 22, u: 60 }, hL: { f: 12, s: -12, u: 62 }, bYaw: 1.8, bPitch: 0 }),
    S: pz({
      crouch: 12, leanS: 0.15, twist: 0, hR: { f: 6, s: 30, u: 62 }, hL: { f: -4, s: -18, u: 60 }, bYaw: 1.45, bPitch: 0.05,
      feet: { L: { f: 4, s: -7, u: 0 }, R: { f: -8, s: 8, u: 5 } },
    }),
    F: pz({ crouch: 9, leanF: 0.2, twist: -0.3, hR: { f: 18, s: -8, u: 58 }, hL: { f: -6, s: -16, u: 58 }, bYaw: -0.6, bPitch: -0.1 }),
  },
  // Gravebreaker: crouch, leap with the blade overhead, drive it into the floor.
  GRAVE: {
    G: pz({ crouch: 16, leanF: 0.3, twist: 0.4, hR: { f: -6, s: 14, u: 40 }, hL: { f: 6, s: -14, u: 44 }, bYaw: 2.4, bPitch: -0.4 }),
    A: pz({
      crouch: 4, leanF: -0.15, twist: 0.3, hR: { f: 0, s: 5, u: 104 }, hL: { f: 2, s: -1, u: 102 }, bYaw: 3.0, bPitch: 1.0,
      feet: { L: { f: 8, s: -7, u: 22 }, R: { f: -8, s: 7, u: 30 } },
    }),
    S: pz({
      crouch: 22, leanF: 0.55, twist: -0.2, hR: { f: 30, s: -2, u: 26 }, hL: { f: 26, s: -6, u: 28 }, bYaw: 0, bPitch: -1.2,
      feet: { L: { f: 10, s: -8, u: 0 }, R: { f: -14, s: 8, u: 0 } },
    }),
    F: pz({ crouch: 16, leanF: 0.45, twist: -0.2, hR: { f: 28, s: -2, u: 30 }, hL: { f: 24, s: -6, u: 32 }, bYaw: 0, bPitch: -1.1 }),
  },
  // Umbral Rend: a fast flat cut that throws a crescent.
  REND: {
    G: pz({ crouch: 5, leanF: 0, twist: 0.6, hR: { f: 0, s: 18, u: 72 }, hL: { f: 12, s: -12, u: 64 }, bYaw: 2.0, bPitch: 0.3 }),
    S: pz({ crouch: 9, leanF: 0.25, twist: -0.5, hR: { f: 26, s: -8, u: 66 }, hL: { f: -8, s: -16, u: 56 }, bYaw: -1.2, bPitch: -0.1 }),
    F: pz({ crouch: 7, leanF: 0.2, twist: -0.7, hR: { f: 16, s: -17, u: 60 }, hL: { f: -8, s: -14, u: 56 }, bYaw: -2.0, bPitch: -0.15 }),
  },
};
