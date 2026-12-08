'use strict';
// Plan 17 section 8 / step 5's leftover: each job's own look for the boss skills' versions (and the plain skills they come
// from, where those still shared one pose for both jobs). Looks only: no damage, timing, reach or movement changes here.
// Loaded after jobs/versions.js. C-rank skills, so only the Gloamblade and the Mourncaller get looks (the user's rule).
//
//   Headsman        Gloamblade: the shadow hand reaches up past the raised blade, then slams flat on the floor beside it
//                   Mourncaller: the scythe swung up behind his head, its hook brought down into the floor and dragged back
//   Stay the Blade  held up: black fire climbs the raised blade / pale threads wind round the raised scythe
//   Double Back     a burst where he turns (black fire / a pale ring and a ghost sweep) and a trail on the way back
//   Pounce          three whole-body blows on the big one: bite, tear, rip (shadow hand and sword / scythe hook)
//   Four Swords     own spin poses, a second turn with the swords' second sweep, Volley thrown hand by hand;
//                   black fire on the swords / pale threads from his raised hand to each sword
//   Moonline        own dive and exit poses with bursts at both ends; Return warps back in the same and lands in the
//                   exit cut; Eclipse Line a pose of its own (id ECLIPSE): the cut pushed out by the shadow hand / scythe
//   Second Toll     an echo strikes the spot: fire / pale bits gather, then a shadow fist / ghost haft chop rings it
//   Stilled Bell    no strike: free hand raised flat and pressed down; smoke / still motes round the edge
//   Tripwire        drawn low along the floor by the shadow hand / scythe tip; fire on the wire / a bead along it
//   Cocoon          thrown, then yanked tight; what it catches is wound in black fire / pale threads
//   Burst           own gather and blast: shadow hand thrown open / one wide reap; fire down the cone / a pale reap
//   Walking Beam    every step while it fires leaves black fire / a small pale ring
//   Hang            holds the line up (shadow hand / scythe hook raised), legs free; fire on it / a bead along the rope
//   Swing           leans out from the hook, line in the free hand, weapon out on the far side; cuts in the job's colours
//   Last Stand      its shadows smoulder (black fire / pale motes) and each taunt rings out in the job's colour
//   Pyre            its shadows burn up as their time runs out, and go off in black fire / pale ghost fire
//   Quartering      three real swings, not one pose: Gloamblade sword, shadow claw, then both down together;
//                   Mourncaller a reap, the return reap, then the scythe overhead into the floor

const VL = { on: () => (typeof JOB !== 'undefined' ? JOB.on : null) };

// ---------------------------------------------------------------- Headsman, each job
// Gloamblade: blade up in his right hand, the shadow hand open high above and ahead of it; down, the shadow hand lands
// flat on the floor just beside the blade's tip, his weight going after it
const GHS_UP0 = mod(HS_UP0, { hR: { f: 2, s: 9, u: 96 }, hL: { f: 10, s: -8, u: 112 } });
const GHS_UP = mod(HS_UP, { hR: { f: 3, s: 7, u: 112 }, hL: { f: 14, s: -10, u: 132 }, leanF: -0.3, crouch: 14 });
const GHS_MID = mod(HS_MID, { hR: { f: 17, s: 7, u: 102 }, hL: { f: 26, s: -10, u: 96 } });
const GHS_DOWN = mod(HS_DOWN, { hR: { f: 30, s: 8, u: 46 }, hL: { f: 38, s: -10, u: 16 }, leanF: 0.46, crouch: 26 });
const GHS_HOLD = mod(GHS_DOWN, { bPitch: -0.58, hL: { f: 39, s: -11, u: 12 }, crouch: 27 });
const GHS_OUT = mod(HS_OUT, { hL: { f: 22, s: -12, u: 48 } });
// Mourncaller: the scythe swung up and back until its blade hangs behind his head, then brought over and down so the
// hook bites the floor ahead; he hauls it back toward him (the reaper's drag) as he rises
const MHS_UP0 = mod(AP.ML4.G, { hR: { f: 0, s: 10, u: 98 }, hL: { f: 4, s: 2, u: 110 }, bYaw: 2.6, bPitch: 1.2, crouch: 4 });
const MHS_UP = mod(AP.ML4.G, { hR: { f: -2, s: 9, u: 110 }, hL: { f: 2, s: 1, u: 122 }, bYaw: 2.9, bPitch: 1.55, leanF: -0.24, crouch: 10 });
const MHS_MID = mod(AP.ML4.G, { hR: { f: 14, s: 7, u: 100 }, hL: { f: 16, s: 1, u: 108 }, bYaw: 0.4, bPitch: 1.0, leanF: 0.1, crouch: 14 });
const MHS_DOWN = mod(AP.ML4.S, { hR: { f: 26, s: 6, u: 48 }, hL: { f: 32, s: -2, u: 54 }, bYaw: 0, bPitch: -0.75, leanF: 0.5, crouch: 22 });
const MHS_HOLD = mod(MHS_DOWN, { hR: { f: 24, s: 6, u: 46 }, hL: { f: 30, s: -2, u: 52 }, bPitch: -0.8, crouch: 23 });
const MHS_OUT = mod(AP.ML4.S, { hR: { f: 10, s: 8, u: 50 }, hL: { f: 14, s: 0, u: 56 }, bYaw: 0, bPitch: -0.95, leanF: 0.1, crouch: 12 });
const VL_HS = {
  gloam: { G: GHS_UP0, G2: GHS_UP, mid: GHS_MID, S: GHS_DOWN, F: GHS_HOLD, E: GHS_OUT, lead: 0.12, strain: 0.9 },
  mourn: { G: MHS_UP0, G2: MHS_UP, mid: MHS_MID, S: MHS_DOWN, F: MHS_HOLD, E: MHS_OUT, lead: 0.12, strain: 0.9 },
};

// ---------------------------------------------------------------- Quartering: three swings
// Each cut: [the pose it swings to, the slash it leaves]. The gather coils low the other way, ready for the first.
const VL_Q = {
  gloam: {
    G: mod(AP.GL1.G, { crouch: 17, twist: 1.25, leanF: -0.04, hR: { f: -12, s: 16, u: 72 }, hL: { f: 20, s: -12, u: 66 }, bYaw: 2.5, bPitch: 0.7 }),
    cuts: [
      { S: mod(AP.GL1.S, { crouch: 14, leanF: 0.42 }), sl: { ...SLASHES.L1, cols: DARK_SLASH, w: 40 } },
      { S: mod(AP.GL2.S, { crouch: 13, leanF: 0.4, hL: { f: 40, s: -4, u: 58 } }), claw: true },
      { S: mod(GHS_DOWN, { hL: { f: 36, s: -4, u: 30 } }), sl: { ...SLASHES.HEADSMAN, cols: DARK_SLASH, r: 60 } },
    ],
    F: mod(GHS_HOLD, { hL: { f: 36, s: -5, u: 26 } }),
  },
  mourn: {
    G: mod(AP.ML1.G, { crouch: 16, twist: 1.2, leanF: 0.0 }),
    cuts: [
      { S: mod(AP.ML1.S, { crouch: 14, leanF: 0.4 }), sl: { ...SLASHES.ML1, w: 40 } },
      { S: mod(AP.ML2.S, { crouch: 12, leanF: 0.3 }), sl: { ...SLASHES.ML2, w: 40 } },
      { S: MHS_DOWN, sl: { ...SLASHES.HEADSMAN, cols: GHOST_SLASH, r: 60 } },
    ],
    F: MHS_HOLD,
  },
};
// ---------------------------------------------------------------- Pounce: the maul
// Planted on the big one: [the pose drawn back, the pose of the blow] for each of the three hits.
const VL_ST = stn(8, 5, 6, 2, [14, -4], [-9, 4]);
const VL_MAUL = {
  // Gloamblade: the shadow hand is the wolf's head, as in the lunge. It bites down, then tears to one side and the other;
  // the sword stays low behind him
  gloam: [
    // bite: the jaws come down on it, his whole weight going in low
    [pz({ st: VL_ST, crouch: 10, leanF: 0.25, twist: 0.35, hR: { f: -16, s: 16, u: 50 }, hL: { f: 16, s: -10, u: 92 }, bYaw: 2.8, bPitch: -0.4 }),
      pz({ st: VL_ST, crouch: 22, leanF: 0.7, twist: -0.1, hR: { f: -14, s: 16, u: 42 }, hL: { f: 40, s: -2, u: 30 }, bYaw: 2.8, bPitch: -0.5 })],
    // tear: the jaws wrench aside as the sword drives in beside them
    [pz({ st: VL_ST, crouch: 16, leanF: 0.4, twist: 0.7, hR: { f: -18, s: 18, u: 56 }, hL: { f: 34, s: -4, u: 40 }, bYaw: 2.6, bPitch: 0.2 }),
      pz({ st: VL_ST, crouch: 18, leanF: 0.62, twist: -0.6, hR: { f: 34, s: 8, u: 54 }, hL: { f: 30, s: -26, u: 46 }, bYaw: 0.1, bPitch: -0.15 })],
    // rip: he rears back and the jaws tear up and away over his shoulder, the sword pulled out low
    [pz({ st: VL_ST, crouch: 18, leanF: 0.55, twist: -0.4, hR: { f: 30, s: 8, u: 54 }, hL: { f: 36, s: -10, u: 40 }, bYaw: 0.2, bPitch: -0.2 }),
      pz({ st: VL_ST, crouch: 8, leanF: -0.25, twist: 0.6, hR: { f: 6, s: 18, u: 46 }, hL: { f: -4, s: -16, u: 98 }, bYaw: 1.9, bPitch: -0.55 })],
  ],
  // Mourncaller: the scythe's hook reached over the big one and hauled back through it, twice, then ripped out to the side
  mourn: [
    [pz({ st: VL_ST, crouch: 10, leanF: 0.5, twist: -0.1, hR: { f: 28, s: 6, u: 62 }, hL: { f: 24, s: -2, u: 70 }, bYaw: 0.1, bPitch: -0.2 }),
      pz({ st: VL_ST, crouch: 15, leanF: 0.05, twist: 0.25, hR: { f: 6, s: 10, u: 54 }, hL: { f: 4, s: 2, u: 60 }, bYaw: 0.15, bPitch: -0.55 })],
    [pz({ st: VL_ST, crouch: 11, leanF: 0.48, twist: -0.15, hR: { f: 26, s: 6, u: 64 }, hL: { f: 22, s: -2, u: 72 }, bYaw: 0.05, bPitch: -0.2 }),
      pz({ st: VL_ST, crouch: 16, leanF: 0.0, twist: 0.3, hR: { f: 4, s: 10, u: 54 }, hL: { f: 2, s: 2, u: 60 }, bYaw: 0.2, bPitch: -0.6 })],
    [pz({ st: VL_ST, crouch: 12, leanF: 0.45, twist: -0.3, hR: { f: 24, s: 2, u: 62 }, hL: { f: 20, s: -6, u: 70 }, bYaw: -0.2, bPitch: -0.2 }),
      pz({ st: VL_ST, crouch: 12, leanF: 0.1, twist: 1.0, hR: { f: -2, s: 22, u: 58 }, hL: { f: 4, s: 12, u: 62 }, bYaw: 2.3, bPitch: 0.1 })],
  ],
};

// ---------------------------------------------------------------- Four Swords, each job (plain, Orbit and Volley share the gather)
// Gloamblade: crouched, the blade low behind him and the shadow hand raised high, palm up, calling the four swords out of the
// floor; in the spin the blade is held flat out and the shadow hand stays up over his head, turning the swords round him;
// out of it low, the shadow hand pressed down to the floor.
// Mourncaller: the scythe trailed low behind him and his free hand out to the side (the threads to the swords run from it);
// in the spin the scythe is out at full reach in one hand and the free hand high; out of it the scythe swept behind him.
const VL_FS = {
  gloam: {
    G: mod(AP.BWING.G, { hR: { f: -8, s: 22, u: 40 }, hL: { f: 8, s: -12, u: 118 }, crouch: 18, leanF: 0.24, twist: 0.6 }),
    S: mod(AP.BWING.S, { hR: { f: 6, s: 36, u: 72 }, hL: { f: 0, s: -8, u: 124 } }),
    F: mod(AP.BWING.F, { hR: { f: -6, s: 28, u: 62 }, hL: { f: 26, s: -10, u: 18 }, crouch: 26, leanF: 0.52 }),
    E: AP.BWING.E,
    throws: [
      mod(AP.BWING.S, { hL: { f: 36, s: -6, u: 84 }, hR: { f: -8, s: 28, u: 60 }, twist: -0.5, leanF: 0.3, bYaw: 1.9 }),
      mod(AP.BWING.S, { hR: { f: 34, s: 4, u: 78 }, hL: { f: -10, s: -26, u: 70 }, twist: 0.5, leanF: 0.3, bYaw: 0.2, bPitch: 0 }),
    ],
  },
  mourn: {
    G: mod(AP.REAP.G, { hR: { f: -14, s: 16, u: 42 }, hL: { f: 6, s: -26, u: 104 }, crouch: 16, twist: 0.8, bYaw: 2.4, bPitch: 0.4 }),
    S: mod(AP.REAP.S, { hR: { f: 6, s: 42, u: 70 }, hL: { f: -2, s: -14, u: 116 }, bYaw: 1.55, bPitch: 0.1 }),
    F: mod(AP.REAP.F, { hR: { f: -8, s: 30, u: 54 }, hL: { f: 22, s: -14, u: 96 }, bYaw: -2.4, bPitch: 0.3, crouch: 18, leanF: 0.3, twist: -0.6 }),
    E: AP.REAP.E,
    throws: [
      mod(AP.REAP.F, { hR: { f: 26, s: -8, u: 64 }, hL: { f: 24, s: -16, u: 100 }, bYaw: -0.6, leanF: 0.34 }),
      mod(AP.REAP.S, { hR: { f: 24, s: 26, u: 66 }, hL: { f: 30, s: 2, u: 100 }, bYaw: 0.9, leanF: 0.34 }),
    ],
  },
};

// Double Back's turn: the first moment of the lunge back, pushing off low. Gloamblade: the shadow hand flat on the floor
// as he pivots on it; Mourncaller: the scythe swung round low behind him like a rudder
const VL_TURN = {
  gloam: mod(PP.rush, { crouch: 26, leanF: 0.66, hL: { f: 12, s: -16, u: 12 }, hR: { f: 4, s: 18, u: 52 }, bYaw: 1.2 }),
  mourn: mod(PP.rush, { crouch: 24, leanF: 0.6, hR: { f: -16, s: 14, u: 34 }, hL: { f: -6, s: 4, u: 44 }, bYaw: 2.7, bPitch: -0.25 }),
};
// ---------------------------------------------------------------- Moonline, each job
// Gloamblade: sinks into his shadow with the shadow hand flat on the floor, comes out cutting with the shadow hand flung
// back behind him; Eclipse Line: the blade held back and the shadow hand pushed out flat, sending the cut down the line.
// Mourncaller: goes down wrapped round the scythe, comes out reaping wide; Eclipse Line: the scythe swung flat out
// ahead, let go of the cut, his free hand pointing it down the line.
const VL_ML = {
  gloam: {
    G: mod(AP.SEVER.G, { hL: { f: 14, s: -8, u: 10 }, crouch: 26, leanF: 0.6 }),
    S: mod(AP.SEVER.S, { hL: { f: -24, s: -16, u: 70 } }),
    F: mod(AP.SEVER.F, { hL: { f: -14, s: -22, u: 74 } }),
    eG: mod(AP.SEVER.G, { hL: { f: -12, s: -14, u: 52 }, crouch: 18 }),
    eS: mod(AP.SEVER.S, { hR: { f: -8, s: 22, u: 48 }, hL: { f: 40, s: -4, u: 72 }, twist: -0.7, leanF: 0.5, bYaw: 2.4, bPitch: 0.1 }),
    eF: mod(AP.SEVER.S, { hR: { f: -10, s: 22, u: 50 }, hL: { f: 42, s: -4, u: 74 }, twist: -0.75, leanF: 0.44, bYaw: 2.5, bPitch: 0.1 }),
  },
  mourn: {
    G: mod(AP.REAP.G, { crouch: 26, leanF: 0.56, hR: { f: -12, s: 14, u: 40 }, hL: { f: 8, s: -2, u: 44 } }),
    S: mod(AP.REAP.S, { hR: { f: 10, s: 38, u: 64 }, leanF: 0.3 }),
    F: AP.REAP.F,
    eG: mod(AP.REAP.G, { hR: { f: -16, s: 22, u: 52 } }),
    eS: mod(AP.REAP.S, { hR: { f: 22, s: 24, u: 66 }, hL: { f: 30, s: -6, u: 80 }, bYaw: 0.6, leanF: 0.4 }),
    eF: mod(AP.REAP.F, { hR: { f: 20, s: -6, u: 60 }, hL: { f: 36, s: -6, u: 86 }, bYaw: -0.4, leanF: 0.36 }),
  },
};
// ---------------------------------------------------------------- Toll's versions, each job
// Stilled Bell rings nothing, so no strike: the blade lowered and the free hand raised flat, then pressed slowly down,
// as if quieting the floor. Gloamblade: sword point down by his side, the shadow hand out; Mourncaller: the scythe stood
// upright beside him, the free hand out.
const VL_STILL = {
  gloam: {
    G: mod(GH1G, { hR: { f: 6, s: 14, u: 50 }, hL: { f: 22, s: -6, u: 70 }, bYaw: 0.3, bPitch: -1.2, crouch: 6, leanF: 0.05, twist: 0.2 }),
    S: mod(GH1G, { hR: { f: 6, s: 14, u: 48 }, hL: { f: 26, s: -4, u: 36 }, bYaw: 0.3, bPitch: -1.25, crouch: 16, leanF: 0.22, twist: 0.1 }),
  },
  mourn: {
    G: mod(AP.MH1.G, { hR: { f: 6, s: 12, u: 64 }, hL: { f: 22, s: -8, u: 72 }, bYaw: 0.3, bPitch: 1.5, crouch: 4 }),
    S: mod(AP.MH1.G, { hR: { f: 6, s: 12, u: 60 }, hL: { f: 26, s: -6, u: 38 }, bYaw: 0.3, bPitch: 1.5, crouch: 14, leanF: 0.2 }),
  },
};
// ---------------------------------------------------------------- Web Trap's versions, each job
// Tripwire: the line drawn low along the floor out to the point, by the shadow hand (Gloamblade) or the scythe's tip
// (Mourncaller), crouched right down for it. Cocoon: thrown, then yanked tight, the hand or the scythe pulled back in.
const VL_TRAP = {
  gloam: {
    A: { G: mod(AP.TRAP.G, { hL: { f: -12, s: -14, u: 40 }, crouch: 14 }),
         S: mod(AP.TRAP.S, { hL: { f: 38, s: -6, u: 12 }, crouch: 28, leanF: 0.62 }),
         F: mod(AP.TRAP.F, { hL: { f: 40, s: -8, u: 10 }, crouch: 26, leanF: 0.58 }) },
    B: { G: mod(AP.TRAP.G, { hL: { f: -14, s: -18, u: 88 } }),
         S: AP.TRAP.S,
         F: mod(AP.TRAP.F, { hL: { f: 4, s: -16, u: 72 }, leanF: -0.12, twist: 0.2, crouch: 14 }) },
  },
  mourn: {
    A: { G: mod(AP.TRAP.G, { hR: { f: -6, s: 18, u: 50 }, hL: { f: -6, s: 6, u: 54 }, bYaw: 2.2, bPitch: 0.2, crouch: 12 }),
         S: mod(AP.TRAP.S, { hR: { f: 24, s: 6, u: 34 }, hL: { f: 18, s: -2, u: 42 }, bYaw: 0.2, bPitch: -0.9, crouch: 26, leanF: 0.6 }),
         F: mod(AP.TRAP.F, { hR: { f: 26, s: 4, u: 32 }, hL: { f: 20, s: -4, u: 40 }, bYaw: 0.1, bPitch: -0.95, crouch: 24, leanF: 0.56 }) },
    B: { G: mod(AP.TRAP.G, { hR: { f: -4, s: 20, u: 70 }, hL: { f: -8, s: 4, u: 72 }, bYaw: 2.6, bPitch: 0.9 }),
         S: mod(AP.TRAP.S, { hR: { f: 24, s: 6, u: 58 }, hL: { f: 18, s: -2, u: 60 }, bYaw: 0.2, bPitch: 0.3 }),
         F: mod(AP.TRAP.F, { hR: { f: 4, s: 12, u: 62 }, hL: { f: 0, s: 2, u: 64 }, bYaw: 2.0, bPitch: 0.7, leanF: -0.14, crouch: 12 }) },
  },
};
// ---------------------------------------------------------------- Outcry's versions, each job
// Burst: one blast, not a beam. Gloamblade: coiled low with the shadow hand drawn back by his hip, then thrown out wide
// open, the sword flung back behind him for balance. Mourncaller: the scythe drawn right round behind him, then one
// wide reap through the front that lets the cone go.
const VL_BURST = {
  gloam: {
    G: mod(AP.OUTCRY.G, { hL: { f: -10, s: -16, u: 50 }, hR: { f: -4, s: 18, u: 50 }, crouch: 18, twist: 0.7, bYaw: 2.6, bPitch: -0.6 }),
    G2: mod(AP.OUTCRY.G2, { hL: { f: -14, s: -14, u: 46 }, hR: { f: -4, s: 18, u: 48 }, crouch: 22, twist: 0.85, bYaw: 2.6, bPitch: -0.6 }),
    S: mod(AP.OUTCRY.S, { hL: { f: 40, s: -4, u: 68 }, hR: { f: -16, s: 22, u: 58 }, leanF: 0.52, twist: -0.2, crouch: 16, bYaw: 2.9, bPitch: -0.3 }),
    F: mod(AP.OUTCRY.S, { hL: { f: 38, s: -6, u: 70 }, hR: { f: -14, s: 24, u: 60 }, leanF: 0.46, twist: -0.25, crouch: 14, bYaw: 2.9, bPitch: -0.3 }),
    strikeT: 0.07,
  },
  mourn: {
    G: mod(AP.REAP.G, { crouch: 18, twist: 1.0, bYaw: 2.4 }),
    G2: mod(AP.REAP.G, { crouch: 22, twist: 1.2, bYaw: 2.7, hR: { f: -14, s: 22, u: 48 } }),
    S: mod(AP.REAP.S, { hR: { f: 12, s: 38, u: 64 }, leanF: 0.36 }),
    F: mod(AP.REAP.F, { hR: { f: 24, s: -16, u: 58 }, leanF: 0.42, twist: -0.8, bYaw: -1.1 }),
    strikeT: 0.08,
  },
};
const VL_COLS = { gloam: ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'], mourn: ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'] };

{
  // ids of their own, so each version can carry its own poses
  HEADSMAN_Q.id = 'QUARTER';
  MOON_E.id = 'ECLIPSE';   // (Eclipse Line stays where he is: a pose of its own, not Moonline's dash)
  // (Stay the Blade: its swing starts just before the cut, so the blade is still up, not mid-swing, while it is held;
  // with Headsman's id its slash came out at the start of the hold, and the floor split twice)
  HEADSMAN_A.id = 'STAY';
  // (kept in sight from every facing, as Headsman's blade is: js/pixel/hunter.js)
  SHOW_BLADE = new RegExp(SHOW_BLADE.source.replace('HEADSMAN|', 'HEADSMAN|QUARTER|STAY|'));
  const use0 = jobUse;
  jobUse = function (job) {
    use0(job);
    if (VL_HS[job]) AP.HEADSMAN = VL_HS[job];
    AP.STAY = { ...AP.HEADSMAN, lead: 0.04 }; SLASHES.STAY = SLASHES.HEADSMAN;
    if (VL_FS[job]) AP.FOURSW = { G: VL_FS[job].G, S: VL_FS[job].S, F: VL_FS[job].F, E: VL_FS[job].E };
    if (VL_ML[job]) { const M = VL_ML[job]; AP.MOONLINE = { G: M.G, S: M.S, F: M.F }; AP.ECLIPSE = { G: M.eG, S: M.eS, F: M.eF }; } else AP.ECLIPSE = AP.MOONLINE;
    SLASHES.ECLIPSE = SLASHES.MOONLINE;
    AP.QUARTER = VL_Q[job] ? { G: VL_Q[job].G, S: VL_Q[job].cuts[0].S, F: VL_Q[job].F, lead: 0.03 } : { ...AP.HEADSMAN, lead: 0.03 };
  };
  jobUse(VL.on());

  const P0 = Player.prototype, pose0 = P0.computePose, upd0 = P0.updateAttack, q0 = P0.quarter;

  P0.computePose = function () {
    const a = this.atk;
    if (this.state === 'rush' && this.maul && VL_MAUL[VL.on()]) return this.maulPose();
    if (this.state === 'rush' && this.backing && VL_TURN[VL.on()] && this.t < 0.14) {
      const p = mixPose(VL_TURN[VL.on()], pose0.call(this), smooth(clamp((this.t - 0.05) / 0.09, 0, 1))); p.k = 5; return p;
    }
    if (this.state === 'attack' && a === HEADSMAN_Q && VL_Q[VL.on()]) return this.quarterPose(pose0.call(this));
    if (this.state === 'attack' && a === FOURSW && VL_FS[VL.on()]) return this.fourPose(pose0.call(this));
    if (this.state === 'rush' && this.swingOn && VL.on() && VL_COLS[VL.on()]) return this.swingPose(pose0.call(this));
    if (this.state !== 'attack' && this.state !== 'rush' && this.state !== 'knock' && VL_COLS[VL.on()] && mutOf('gallows') === 'A') {
      const L = G.projectiles.find(q => q instanceof GallowsLine && q.p === this && q.st === 'hang' && !q.dead);
      if (L) return this.hangPose(pose0.call(this), L);
    }
    if (this.state === 'attack' && a === OUTBURST && VL_BURST[VL.on()]) {
      const keep = AP.OUTCRY; AP.OUTCRY = VL_BURST[VL.on()];
      try { return pose0.call(this); } finally { AP.OUTCRY = keep; }
    }
    if (this.state === 'attack' && a === TRAP && VL_TRAP[VL.on()] && VL_TRAP[VL.on()][mutOf('trap')]) {
      const keep = AP.TRAP; AP.TRAP = VL_TRAP[VL.on()][mutOf('trap')];
      try { return pose0.call(this); } finally { AP.TRAP = keep; }
    }
    if (this.state === 'attack' && a === KNELL && mutOf('toll') === 'B' && VL_STILL[VL.on()]) {
      const K = VL_STILL[VL.on()], T = atkTimes(KNELL), t = this.t, n = pose0.call(this);
      let p;
      if (t < T.air - 0.06) { p = mixPose(n, K.G, smooth(clamp(t / 0.12, 0, 1))); p.k = 3; }
      else if (t < T.act + 0.1) { p = mixPose(K.G, K.S, smooth(clamp((t - T.air + 0.06) / 0.16, 0, 1))); p.k = 2.4; }
      else { p = mixPose(K.S, n, smooth(clamp((t - T.act - 0.1) / Math.max(0.05, T.end - T.act - 0.1), 0, 1))); p.k = 2; }
      return p;
    }
    return pose0.call(this);
  };
  // the three cuts land at air, air + gap, air + 2 gap (jobs/versions.js); each swing starts a moment before its cut
  P0.quarterPose = function (normal) {
    const Q = VL_Q[VL.on()], T = atkTimes(HEADSMAN_Q), t = this.t, gap = VER.quarter.gap, lead = 0.035, at = i => T.air + i * gap;
    if (t < at(0) - lead) return normal;   // (the gather, as any attack)
    const n = Q.cuts.length, last = at(n - 1);
    let p;
    if (t < last + 0.02) {
      const i = clamp(Math.floor((t - (at(0) - lead)) / gap), 0, n - 1), from = i ? Q.cuts[i - 1].S : Q.G, k = clamp((t - (at(i) - lead)) / (lead + 0.015), 0, 1);
      p = mixPose(from, Q.cuts[i].S, smooth(k)); p.k = 7;
    } else if (t < last + 0.2) {
      p = mixPose(Q.cuts[n - 1].S, Q.F, easeOut(clamp((t - last - 0.02) / 0.14, 0, 1))); p.k = 3;
    } else {
      p = mixPose(Q.F, normal, smooth(clamp((t - last - 0.2) / Math.max(0.05, T.end - last - 0.2), 0, 1))); p.k = 1.4;
    }
    p.feet = null;
    return p;
  };
  // Pounce: each bite lands at 0.05 + n gap (jobs/versions.js mauling); the blow is struck 0.04 s before it and held a
  // moment, then drawn back for the next. After the last he rises out of it.
  P0.maulPose = function () {
    const K = VL_MAUL[VL.on()], M = this.maul, V = VER.pounce, t = M.t, hit = n => 0.05 + n * V.gap, n = K.length;
    let p;
    const i = clamp(Math.floor((t - hit(0) + 0.04) / V.gap), -1, n - 1);
    if (i < 0) { p = mixPose(PP.rush, K[0][0], smooth(clamp(t / 0.03, 0, 1))); p.k = 6; }
    else {
      const u = t - (hit(i) - 0.04), [A, B] = K[i];
      if (u < 0.045) { p = mixPose(A, B, smooth(u / 0.045)); p.k = 7; }
      else if (i < n - 1) { p = mixPose(B, K[i + 1][0], smooth(clamp((u - 0.07) / (V.gap - 0.07 - 0.005), 0, 1))); p.k = 4; }
      else { p = mixPose(B, PP.guard, smooth(clamp((u - 0.1) / 0.2, 0, 1))); p.k = 2; }
    }
    return p;
  };
  // each cut's own slash in the job's colours, the claw for the Gloamblade's second
  P0.quarter = function (a) {
    q0.call(this, a);
    const Q = VL_Q[VL.on()];
    if (!Q) return;
    const base = this.atkAng, V = VER.quarter, offs = [-V.fan, V.fan, 0];
    Q.cuts.forEach((c, i) => verLater(i * V.gap, () => {
      if (this.dead) return;
      const ang = base + offs[i];
      if (c.claw) {
        JobFX.add('claw', { x: this.x, y: this.y, z: 40, a: ang, len: V.range * 0.7, life: 0.22 });
        FX.bitBurst(this.x + Math.cos(ang) * 80, this.y + Math.sin(ang) * 80, 40, 8, { ang, spread: 0.5, speed: 240, up: 120, cols: VL_COLS.gloam });
      } else FX.slash({ src: this, ang, z: 38, r: V.range * 0.85, ...c.sl, sweep: 0.05, life: 0.2 });
    }));
  };

  // Stay the Blade, held: the raised weapon gathers the job's own light while the key is down
  const hsFx0 = P0.headsmanFx;
  // the Gloamblade's shadow hand lands flat on the floor beside the blade: a burst of black fire where it struck
  P0.headsmanFx = function (a) {
    hsFx0.call(this, a);
    if (VL.on() !== 'gloam' || !this.rig || !this.rig.J || !this.rig.J.haL) return;
    const h = hunterHandL(this.rig.J), C = VL_COLS.gloam;
    for (let i = 0; i < 7; i++) FX.flame(h.x + rand(-14, 14), h.y + rand(-8, 8), { h: rand(16, 30), w: rand(6, 9), life: rand(0.3, 0.5), cols: [C[0], C[1], C[2]] });
    FX.ring(h.x, h.y, 6, 54, C[2], 0.26, 4);
    FX.crack(h.x, h.y, 26);
  };
  P0.updateAttack = function (dt) {
    const r = upd0.call(this, dt), a = this.atk, job = VL.on();
    // Headsman's wind-up: black fire burns on the Gloamblade's raised shadow hand, more of it as the blade climbs
    if (this.state === 'attack' && job === 'gloam' && a && (a.id === 'HEADSMAN' || a.id === 'STAY') && this.phase() !== 'rec' && !this.hitDone && this.rig && this.rig.J && this.rig.J.haL && Math.random() < dt * 30) {
      const h = hunterHandL(this.rig.J), C = VL_COLS.gloam;
      FX.flame(h.x + rand(-4, 4), h.y + rand(-3, 3), { z: h.u - 6, h: rand(8, 14), w: rand(4, 6), life: rand(0.2, 0.32), cols: [C[0], C[1], C[2]] });
    }
    if (this.state === 'attack' && a === HEADSMAN_A && this.stayT > 0 && job && this.rig && this.rig.J && this.phase() === 'hold') {
      const b = hunterBlade(this.rig.J), q = Math.random(), C = VL_COLS[job];
      if (job === 'gloam' && Math.random() < dt * 40) FX.flame(lerp(b.inner.x, b.tip.x, q), lerp(b.inner.y, b.tip.y, q), { z: lerp(b.inner.u, b.tip.u, q), h: rand(10, 18), w: rand(5, 8), life: rand(0.25, 0.4), cols: [C[0], C[1], C[2]] });
      // (three threads wound round the raised scythe, each a short trail of pale bits that keeps turning)
      if (job === 'mourn') for (let k = 0; k < 3; k++) if (Math.random() < dt * 30) {
        const s = this.stayT * 6 + k * TAU / 3, rr = 18 + 6 * Math.sin(this.stayT * 3 + k), cx = lerp(b.inner.x, b.tip.x, 0.55), cy = lerp(b.inner.y, b.tip.y, 0.55), cz = lerp(b.inner.u, b.tip.u, 0.55) + Math.sin(this.stayT * 4 + k * 2) * 10;
        FX.bit(cx + Math.cos(s) * rr, cy + Math.sin(s) * rr * 0.6, { z: cz, vx: -Math.sin(s) * 50, vy: Math.cos(s) * 30, vz: 10, grav: 0, drag: 4, life: 0.4, n: 2, cols: [C[3], C[2], C[1]] });
      }
    }
    return r;
  };

  // Double Back, each job: a mark where the second lunge waits, a burst where he turns, and a trail on the way back
  const use1 = P0.useSkill, rush1 = P0.updateRush;
  P0.useSkill = function (slot, moving) {
    const was = this.backing;
    const r = use1.call(this, slot, moving), job = VL.on();
    if (!was && this.backing && this.state === 'rush' && this.t === 0 && VL_COLS[job]) {
      const C = VL_COLS[job], a = this.atkAng;
      if (job === 'gloam') {
        for (let i = 0; i < 9; i++) FX.flame(this.x + rand(-16, 16), this.y + rand(-10, 10), { h: rand(18, 32), w: rand(6, 9), life: rand(0.3, 0.5), cols: [C[0], C[1], C[2]] });
        FX.bitBurst(this.x, this.y, 20, 10, { ang: a + Math.PI, spread: 0.9, speed: 200, up: 90, cols: [C[3], C[2], C[1]] });
      } else {
        FX.ring(this.x, this.y, 6, 60, C[3], 0.3, 3);
        FX.ring(this.x, this.y, 4, 36, C[2], 0.22, 2);
        FX.slash({ src: this, ang: a, z: 30, r: 70, a0: -1.3, a1: 1.3, tilt: 0.1, w: 24, sweep: 0.06, life: 0.2, cols: GHOST_SLASH });
      }
      FX.ring(this.x, this.y, 8, 50, C[2], 0.26, 4);
    }
    return r;
  };
  P0.updateRush = function (dt) {
    const job = VL.on(), C = VL_COLS[job], wasR = this.state === 'rush', ready0 = this.backT;
    const r = rush1.call(this, dt);
    if (!C) return r;
    // (the trail behind him on the way back: black fire on the floor, or pale threads hanging in the air)
    if (this.state === 'rush' && this.backing && Math.random() < dt * 40) {
      if (job === 'gloam') FX.flame(this.x + rand(-6, 6), this.y + rand(-4, 4), { h: rand(10, 18), w: rand(5, 7), life: rand(0.25, 0.4), cols: [C[0], C[1], C[2]] });
      else FX.bit(this.x + rand(-6, 6), this.y + rand(-4, 4), { z: rand(20, 50), vx: 0, vy: 0, vz: 6, grav: 0, drag: 3, life: 0.45, n: 2, cols: [C[3], C[2], C[1]] });
    }
    // (the second lunge is ready: a small mark of the job's colour under him, on top of the plain ring)
    if (wasR && this.state !== 'rush' && this.backT !== ready0 && this.backT > G.simTime) {
      FX.ring(this.x, this.y, 6, 40, C[2], 0.3, 3);
      if (job === 'gloam') for (let i = 0; i < 4; i++) FX.flame(this.x + rand(-10, 10), this.y + rand(-6, 6), { h: rand(10, 16), w: rand(5, 7), life: rand(0.25, 0.4), cols: [C[0], C[1], C[2]] });
    }
    return r;
  };

  // Four Swords: plain turns round a second time with the swords' second sweep; Volley throws instead of spinning
  P0.fourPose = function (normal) {
    const K = VL_FS[VL.on()], a = FOURSW, T = atkTimes(a), t = this.t * (this.aspd || 1), hit = T.air + a.active * a.hitAt, m = mutOf('foursword');
    if (m === 'B') {
      if (t < T.air) return normal;
      // (each sword thrown from the hand that throws it, one after another, then out of it into the guard)
      const V = VER.volley, at = i => hit + 0.04 + i * V.gap, last = at(V.n - 1);
      if (t < at(0)) { const p = mixPose(K.G, K.throws[1], smooth(clamp((t - T.air) / (at(0) - T.air), 0, 1))); p.k = 4; return p; }
      if (t < last + V.gap) {
        const i = Math.min(V.n - 1, Math.floor((t - at(0)) / V.gap)), u = (t - at(i)) / V.gap;
        const p = mixPose(K.throws[(i + 1) % 2], K.throws[i % 2], smooth(clamp(u / 0.5, 0, 1))); p.k = 6; return p;
      }
      const p = mixPose(K.throws[(V.n - 1) % 2], PP.guard, smooth(clamp((t - last - V.gap) / 0.25, 0, 1))); p.k = 2; return p;
    }
    if (m) return normal;
    // (the second cut: the swords sweep round again from hit + again - 0.13 to hit + again + 0.11, and so does he)
    const a2 = hit + a.again - 0.13, b2 = hit + a.again + 0.11;
    if (t < a2 - 0.04 || t > b2 + 0.2) return normal;
    let p;
    if (t < a2) { p = mixPose(K.F, K.G, smooth((t - a2 + 0.04) / 0.04)); p.k = 4; }
    else if (t < b2) { p = mixPose(K.G, K.S, smooth(clamp((t - a2) / 0.05, 0, 1))); p.spin = -TAU * smooth((t - a2) / (b2 - a2)); p.k = 6; if (K.S.feet) p.feet = clonePose(K.S).feet; }
    else { p = mixPose(K.S, K.F, easeOut(clamp((t - b2) / 0.12, 0, 1))); p.k = 3; }
    return p;
  };
  // the swords, each job: black fire where they rise and as they sweep / pale threads from his raised hand to each one
  // (where a sword's blade lies: along its circle, point first the way it turns; the drawings in jobs/vorn.js and
  // jobs/versions.js put it there too)
  const bladeAt = (fx, w, u) => {
    const tq = fx instanceof SwordOrbit ? w.q + Math.PI / 2 * fx.dir : w.q - Math.PI / 2, len = fx instanceof SwordOrbit ? 46 : 54;
    return { x: w.x + Math.cos(tq) * len * (u - 0.5), y: w.y + Math.sin(tq) * len * (u - 0.5), z: w.z || 36 };
  };
  const swordsFx = function (dt) {
    const P = this.p, job = VL.on(), C = VL_COLS[job];
    if (job !== 'gloam' || this.dead || !P || P !== G.player || !P.rig || !P.rig.J || !P.rig.J.haL) return;
    const orbit = this instanceof SwordOrbit;
    // black fire licking up off each blade, small, and gone before it falls far behind
    for (const w of this.swords()) if (Math.random() < dt * (orbit ? 12 : 26)) {
      const b = bladeAt(this, w, rand(0.15, 1));
      FX.flame(b.x, b.y, { z: b.z - 2, h: rand(7, 12), w: rand(4, 5), life: rand(0.14, 0.22), cols: [C[0], C[1], C[2]] });
    }
    if (!orbit && Math.random() < dt * 24) { const h = hunterHandL(P.rig.J); FX.flame(h.x + rand(-4, 4), h.y + rand(-3, 3), { z: h.u - 6, h: rand(8, 14), w: rand(4, 6), life: rand(0.2, 0.3), cols: [C[0], C[1], C[2]] }); }
  };
  // the Mourncaller's threads, drawn as lines: from his raised hand to each sword's grip, sagging a little, with a bright
  // bead running along each one out to the sword. Orbit's are fainter, it lasts five seconds.
  const threads = function (ctx) {
    const P = this.p;
    if (VL.on() !== 'mourn' || this.dead || !P || P !== G.player || !P.rig || !P.rig.J || !P.rig.J.haL) return;
    const L = PixLayer.begin(ctx), h = hunterHandL(P.rig.J), orbit = this instanceof SwordOrbit;
    const line = packRGB(214, 200, 240, orbit ? 90 : 160), bead = packRGB(255, 255, 255, orbit ? 160 : 255);
    this.swords().forEach((w, i) => {
      const g = bladeAt(this, w, 0.15), N = 8, pt = u => { const z = lerp(h.u, g.z, u) - Math.sin(Math.PI * u) * 9, x = lerp(h.x, g.x, u), y = lerp(h.y, g.y, u); return [scrX(x, y) * ART_S, scrY(x, y, z) * ART_S]; };
      let [ax, ay] = pt(0);
      for (let n = 1; n <= N; n++) { const [bx, by] = pt(n / N); L.line(ax, ay, bx, by, line); ax = bx; ay = by; }
      const [dx, dy] = pt((G.time * 2.2 + i * 0.25) % 1); L.dot(Math.round(dx), Math.round(dy), bead);
    });
    L.end();
  };
  for (const K of [FourSwordsFx, SwordOrbit]) {
    const u0 = K.prototype.update, d0 = K.prototype.draw;
    K.prototype.update = function (dt) { u0.call(this, dt); swordsFx.call(this, dt); };
    K.prototype.draw = function (ctx) { threads.call(this, ctx); d0.call(this, ctx); };
  }
  // Volley doesn't spin, so no full-circle spin slash: each throw gets a short flick of the job's colour instead
  const upd3 = P0.updateAttack, vol0 = P0.volley;
  P0.updateAttack = function (dt) {
    if (this.state === 'attack' && this.atk === FOURSW && mutOf('foursword') === 'B' && VL_COLS[VL.on()]) this.slashed = true;
    return upd3.call(this, dt);
  };
  P0.volley = function () {
    vol0.call(this);
    const job = VL.on();
    if (!VL_COLS[job]) return;
    const V = VER.volley, cols = job === 'gloam' ? DARK_SLASH : GHOST_SLASH;
    for (let i = 0; i < V.n; i++) verLater(0.02 + i * V.gap, () => {
      if (this.dead) return;
      const sg = i % 2 ? -1 : 1;
      FX.slash({ src: this, ang: this.aim, z: 40, r: 76, a0: 1.1 * sg, a1: -0.5 * sg, tilt: 0.25 * sg, w: 22, sweep: 0.05, life: 0.16, cols });
    });
  };
  // Moonline's ends, each job: where he sinks in and where he comes out; Return's warp back gets the same, and he
  // arrives in the exit cut's pose; Eclipse Line's push gets a burst at the hand that sends it
  const moonBurst = (x, y, job, big) => {
    const C = VL_COLS[job];
    if (job === 'gloam') {
      for (let i = 0; i < (big ? 9 : 6); i++) FX.flame(x + rand(-16, 16), y + rand(-10, 10), { h: rand(14, 26), w: rand(6, 8), life: rand(0.3, 0.45), cols: [C[0], C[1], C[2]] });
      FX.ring(x, y, 6, big ? 56 : 40, C[2], 0.26, 4);
    } else {
      FX.ring(x, y, 6, big ? 60 : 44, C[3], 0.3, 3); FX.ring(x, y, 4, big ? 36 : 26, C[2], 0.22, 2);
      FX.bitBurst(x, y, 20, big ? 12 : 8, { speed: 120, up: 140, life: 0.5, cols: [C[3], C[2], C[1]] });
    }
  };
  const st4 = P0.startAttack, hit4 = P0.doHit, ret4 = P0.moonReturn, warp4 = P0.warpTo;
  P0.startAttack = function (a, kind, moving) {
    const r = st4.call(this, a, kind, moving), job = VL.on();
    if (this.atk === MOONLINE && VL_COLS[job]) moonBurst(this.x, this.y, job, false);
    return r;
  };
  P0.doHit = function (a) {
    hit4.call(this, a);
    const job = VL.on();
    if (!VL_COLS[job]) return;
    if (a === MOONLINE) moonBurst(this.x, this.y, job, true);
    if (a === MOON_E && this.rig && this.rig.J && this.rig.J.haL) {
      const h = hunterHandL(this.rig.J), C = VL_COLS[job], c = Math.cos(this.atkAng), n = Math.sin(this.atkAng);
      FX.ring(h.x, h.y, 4, 34, C[job === 'gloam' ? 2 : 3], 0.2, 3);
      FX.bitBurst(h.x, h.y, h.u, 10, { ang: this.atkAng, spread: 0.35, speed: 340, up: 40, cols: [C[3], C[2], C[1]] });
      // (down the line it sent: black fire for the Gloamblade, a row of pale ghost bits for the Mourncaller)
      for (let i = 1; i <= 6; i++) verLater(i * 0.025, () => {
        const x = this.x + c * MOONLINE.move * i / 6, y = this.y + n * MOONLINE.move * i / 6;
        if (job === 'gloam') FX.flame(x + rand(-8, 8), y + rand(-5, 5), { h: rand(16, 24), w: 7, life: 0.4, cols: [C[0], C[1], C[2]] });
        else FX.bitBurst(x, y, 24, 4, { speed: 60, up: 80, life: 0.45, cols: [C[3], C[2]] });
      });
    }
  };
  P0.moonReturn = function () { ret4.call(this); this.retArm = G.simTime + VER.ret.delay + 0.1; };
  P0.warpTo = function (x, y, ang) {
    const job = VL.on(), back = this.retArm > G.simTime && VL_COLS[job];
    if (back) moonBurst(this.x, this.y, job, false);
    const r = warp4.call(this, x, y, ang);
    if (back) { this.retArm = 0; this.retT = G.simTime; moonBurst(x, y, job, true); }
    return r;
  };
  const pose5 = P0.computePose;
  P0.computePose = function () {
    const p = pose5.call(this), M = VL_ML[VL.on()];
    if (!M || !this.retT || this.state === 'attack' || this.state === 'rush' || this.state === 'knock') return p;
    const u = (G.simTime - this.retT) / 0.32;
    if (u >= 1) { this.retT = 0; return p; }
    // (he lands in the cut's follow-through and settles out of it)
    const q = mixPose(M.F, p, smooth(clamp((u - 0.25) / 0.75, 0, 1))); q.k = 4; return q;
  };
  // Second Toll: the echo strikes where the first did. Fire or pale bits gather there a moment before, then a shadow
  // fist (Gloamblade) or a ghost scythe haft (Mourncaller) comes down and rings it. Stilled Bell: quiet marks of the job
  // round the circle and on everything it slowed.
  const toll6 = P0.toll, still6 = P0.stilledBell;
  P0.toll = function () {
    const m = mutOf('toll'), job = VL.on(), C = VL_COLS[job];
    toll6.call(this);
    if (m !== 'A' || !C) return;
    const x = this.x + Math.cos(this.atkAng) * 26, y = this.y + Math.sin(this.atkAng) * 26, D = VER.toll2.delay, ang = this.atkAng;
    for (let i = 0; i < 6; i++) verLater(D - 0.3 + i * 0.04, () => {
      if (this.dead) return;
      if (job === 'gloam') FX.flame(x + rand(-12, 12), y + rand(-8, 8), { h: rand(10, 18), w: rand(5, 7), life: 0.3, cols: [C[0], C[1], C[2]] });
      else FX.bit(x + rand(-16, 16), y + rand(-10, 10), { z: rand(30, 60), vx: 0, vy: 0, vz: -60, grav: 0, drag: 1, life: 0.3, n: 2, cols: [C[3], C[2]] });
    });
    verLater(D - 0.06, () => {
      if (this.dead) return;
      // (a short upright chop at the spot, coming down onto it, in the job's colours)
      FX.slash({ src: { x: x - Math.cos(ang) * 30, y: y - Math.sin(ang) * 30 }, ang, z: 34, r: 64, a0: 2.4, a1: -0.1, tilt: 1.55, w: job === 'gloam' ? 40 : 30, sweep: 0.07, life: 0.26, big: true, cols: job === 'gloam' ? DARK_SLASH : GHOST_SLASH });
    });
    verLater(D, () => {
      if (this.dead) return;
      FX.crack(x, y, 40); FX.ring(x, y, 8, 70, C[2], 0.3, 4);
      if (job === 'gloam') for (let i = 0; i < 8; i++) FX.flame(x + rand(-18, 18), y + rand(-10, 10), { h: rand(16, 28), w: rand(6, 8), life: rand(0.3, 0.45), cols: [C[0], C[1], C[2]] });
      else FX.bitBurst(x, y, 10, 14, { speed: 200, up: 200, life: 0.5, cols: [C[3], C[2], C[1]] });
    });
  };
  P0.stilledBell = function () {
    still6.call(this);
    const job = VL.on(), C = VL_COLS[job];
    if (!C) return;
    const V = VER.still, x = this.x, y = this.y;
    // (round the edge: low black smoke that rises slowly / pale motes that hang still in the air)
    for (let i = 0; i < 20; i++) {
      const q = i / 20 * TAU + rand(-0.1, 0.1), r = V.r * rand(0.88, 1);
      if (job === 'gloam') FX.flame(x + Math.cos(q) * r, y + Math.sin(q) * r, { h: rand(10, 16), w: rand(6, 8), life: rand(0.7, 1), cols: [C[0], C[1], C[1]] });
      else FX.bit(x + Math.cos(q) * r, y + Math.sin(q) * r, { z: rand(10, 50), vx: 0, vy: 0, vz: 4, grav: 0, drag: 0, life: rand(0.9, 1.3), n: 2, cols: [C[3], C[2]] });
    }
    for (const e of G.enemies) if (verLive(e) && e.webT > G.simTime && dist(this, e) - e.r <= V.r) {
      if (job === 'gloam') for (let i = 0; i < 3; i++) FX.flame(e.x + rand(-10, 10), e.y + rand(-6, 6), { h: rand(10, 16), w: 6, life: 0.6, cols: [C[0], C[1], C[2]] });
      else FX.ring(e.x, e.y, (e.r || 20) * 1.4, (e.r || 20) * 0.8, C[3], 0.5, 2);
    }
  };
  // Tripwire, each job: black fire licking along the wire now and then / a pale bead running along it, as the threads do;
  // whatever trips it gets a burst. Cocoon: what it catches is wrapped in black fire / pale threads wound round it.
  const tu0 = Tripwire.prototype.update, td0 = Tripwire.prototype.drawMark, cu0 = CocoonWeb.prototype.update;
  Tripwire.prototype.update = function (dt) {
    const n0 = this.done.size;
    tu0.call(this, dt);
    const job = VL.on(), C = VL_COLS[job];
    if (!C || this.dead) return;
    if (job === 'gloam' && Math.random() < dt * 5) { const u = rand(0.05, 0.95); FX.flame(lerp(this.x0, this.x1, u), lerp(this.y0, this.y1, u), { h: rand(8, 14), w: 5, life: 0.3, cols: [C[0], C[1], C[2]] }); }
    if (this.done.size > n0) for (const e of [...this.done].slice(n0)) {
      if (job === 'gloam') for (let i = 0; i < 5; i++) FX.flame(e.x + rand(-12, 12), e.y + rand(-8, 8), { h: rand(14, 22), w: 7, life: 0.4, cols: [C[0], C[1], C[2]] });
      else FX.ring(e.x, e.y, 6, (e.r || 20) * 2, C[3], 0.3, 3);
    }
  };
  Tripwire.prototype.drawMark = function (ctx) {
    td0.call(this, ctx);
    if (VL.on() !== 'mourn' || this.dead) return;
    const left = VER.trip.life - this.t;
    if (left < 1 && Math.floor(left * 10) % 3 === 0) return;
    const L = PixLayer.begin(ctx), u = (G.time * 0.8) % 1, x = lerp(this.x0, this.x1, u), y = lerp(this.y0, this.y1, u);
    L.oval(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, 6) * ART_S) - 1, 2, 1, packRGB(255, 255, 255));
    L.end();
  };
  CocoonWeb.prototype.update = function (dt) {
    const was = this.dead;
    cu0.call(this, dt);
    const job = VL.on(), C = VL_COLS[job];
    if (was || !this.dead || !C || !this.done.size) return;
    const e = [...this.done][0];
    if (e.dead) return;
    // (wound round it from the feet up, a moment apart)
    for (let i = 0; i < 10; i++) verLater(i * 0.03, () => {
      if (e.dead) return;
      const q = i * 1.3, rr = (e.r || 20) * 0.9, z = 6 + i * (e.isBoss ? 9 : 5);
      if (job === 'gloam') FX.flame(e.x + Math.cos(q) * rr, e.y + Math.sin(q) * rr * 0.6, { z, h: rand(10, 16), w: 6, life: 0.4, cols: [C[0], C[1], C[2]] });
      else FX.bit(e.x + Math.cos(q) * rr, e.y + Math.sin(q) * rr * 0.6, { z, vx: -Math.sin(q) * 60, vy: Math.cos(q) * 36, vz: 0, grav: 0, drag: 3, life: 0.6, n: 3, cols: [C[3], C[2], C[1]] });
    });
  };
  // laying the Tripwire: black fire (Gloamblade) or pale sparks (Mourncaller) run out along the floor from him to the
  // far end as the wire goes down, so it reads as drawn, whichever hand does it
  const throw7 = P0.throwTrap;
  P0.throwTrap = function () {
    const n0 = G.projectiles.length;
    throw7.call(this);
    const job = VL.on(), C = VL_COLS[job], w = G.projectiles.slice(n0).find(q => q instanceof Tripwire);
    if (!C || !w) return;
    for (let i = 0; i <= 8; i++) verLater(i * 0.014, () => {
      const u = i / 8, x = lerp(w.x0, w.x1, u), y = lerp(w.y0, w.y1, u);
      if (job === 'gloam') FX.flame(x + rand(-4, 4), y + rand(-3, 3), { h: rand(10, 16), w: 6, life: 0.32, cols: [C[0], C[1], C[2]] });
      else FX.bit(x, y, { z: 4, vx: rand(-30, 30), vy: rand(-20, 20), vz: rand(40, 90), grav: 300, drag: 1, life: 0.3, n: 2, cols: [C[3], C[2]] });
    });
  };
  // Burst's blast, each job: black fire down the cone's three cut lines / one wide pale reap across the front
  const burst8 = P0.burstFx, upd8 = P0.updateAttack;
  P0.burstFx = function () {
    burst8.call(this);
    const job = VL.on(), C = VL_COLS[job];
    if (!C) return;
    const a = this.atkAng, V = VER.burst;
    if (job === 'gloam') {
      for (const sd of [-0.4, 0, 0.4]) for (let i = 1; i <= 5; i++) verLater(i * 0.02, () => {
        const r = V.range * i / 5.5;
        FX.flame(this.x + Math.cos(a + sd) * r + rand(-6, 6), this.y + Math.sin(a + sd) * r + rand(-4, 4), { h: rand(16, 26), w: 7, life: 0.4, cols: [C[0], C[1], C[2]] });
      });
    } else {
      FX.slash({ src: this, ang: a, z: 40, r: V.range * 0.8, a0: -V.span / 2 - 0.3, a1: V.span / 2 + 0.3, tilt: 0.12, w: 44, sweep: 0.08, life: 0.3, big: true, cols: GHOST_SLASH });
      FX.bitBurst(this.x + Math.cos(a) * V.range * 0.5, this.y + Math.sin(a) * V.range * 0.5, 30, 16, { ang: a, spread: V.span / 2, speed: 360, up: 120, cols: [C[3], C[2], C[1]] });
    }
  };
  // Walking Beam: each step he takes while it fires leaves a mark, black fire / a small pale ring
  P0.updateAttack = function (dt) {
    const r = upd8.call(this, dt), job = VL.on(), C = VL_COLS[job];
    if (C && this.state === 'attack' && this.atk === OUTCRY_W && this.t > atkTimes(OUTCRY_W).air) {
      const lp = this.stepAt || { x: this.x, y: this.y };
      this.stepD = (this.stepD || 0) + Math.hypot(this.x - lp.x, this.y - lp.y); this.stepAt = { x: this.x, y: this.y };
      if (this.stepD > 22) {
        this.stepD = 0; this.stepSide = -(this.stepSide || 1);
        const q = this.atkAng + Math.PI / 2, x = this.x + Math.cos(q) * 6 * this.stepSide, y = this.y + Math.sin(q) * 6 * this.stepSide;
        if (job === 'gloam') for (let i = 0; i < 3; i++) FX.flame(x + rand(-4, 4), y + rand(-3, 3), { h: rand(14, 22), w: rand(6, 8), life: rand(0.55, 0.75), cols: [C[0], C[1], C[2]] });
        else { FX.ring(x, y, 4, 24, C[3], 0.6, 3); FX.bitBurst(x, y, 4, 5, { speed: 50, up: 70, life: 0.5, cols: [C[3], C[2]] }); }
      }
    } else this.stepAt = null;
    return r;
  };
  // Gallows Hook: Hang. While the line holds it up he holds the line up: the shadow hand (Gloamblade) or the scythe's
  // hook (Mourncaller) raised high, leaning back against the weight. His legs stay his own, so he can still walk.
  P0.hangPose = function (base, L) {
    const job = VL.on(), u = clamp(L.t / 0.15, 0, 1) * (1 - clamp((L.t - VER.hang.time + 0.15) / 0.15, 0, 1)), p = clonePose(base);
    const want = job === 'gloam' ? { hL: { f: 16, s: -6, u: 98 } } : { hR: { f: 12, s: 8, u: 98 }, hL: { f: 10, s: 0, u: 90 }, bYaw: 0.2, bPitch: 1.3 };
    const q = mixPose(p, mod(p, { ...want, leanF: (p.leanF || 0) - 0.18 }), smooth(u));
    q.st = p.st; q.feet = p.feet; q.k = Math.max(p.k || 2, 3);
    return q;
  };
  // Swing: leaning out from the hook, the line in his free hand toward it and his weapon held out on the far side
  P0.swingPose = function (base) {
    const S = this.swingOn, job = VL.on(), side = S.dir > 0 ? -1 : 1;
    const p = job === 'gloam'
      ? mod(base, { hL: { f: 4, s: 30 * side, u: 70 }, hR: { f: 18, s: -30 * side, u: 58 }, crouch: 16, leanF: 0.3, twist: 0.3 * side, bYaw: side > 0 ? -1.4 : 1.4, bPitch: 0.1 })
      : mod(base, { hL: { f: 2, s: 28 * side, u: 72 }, hR: { f: 16, s: -34 * side, u: 62 }, crouch: 16, leanF: 0.3, twist: 0.3 * side, bYaw: side > 0 ? -1.5 : 1.5, bPitch: 0.15 });
    p.k = 6;
    return p;
  };
  const gup0 = GallowsLine.prototype.update;
  GallowsLine.prototype.update = function (dt) {
    gup0.call(this, dt);
    const job = VL.on(), C = VL_COLS[job];
    if (!C || this.dead || this.st !== 'hang' || !this.e || this.e.dead) return;
    const P = this.p, q = this.at(), e = this.e;
    if (job === 'gloam') {
      if (Math.random() < dt * 10) FX.flame(e.x + rand(-10, 10), e.y + rand(-6, 6), { z: (e.z || 0) + rand(0, 20), h: rand(10, 16), w: 6, life: 0.35, cols: [C[0], C[1], C[2]] });
      if (Math.random() < dt * 8) { const u = rand(0.1, 0.9); FX.flame(lerp(P.x, q.x, u), lerp(P.y, q.y, u), { z: lerp(60, (e.z || 0) + 30, u), h: rand(6, 10), w: 4, life: 0.25, cols: [C[0], C[1], C[2]] }); }
    } else if (Math.random() < dt * 30) {
      const u = (G.time * 1.6) % 1;
      FX.bit(lerp(P.x, q.x, u), lerp(P.y, q.y, u), { z: lerp(60, (e.z || 0) + 30, u), vx: 0, vy: 0, vz: 0, grav: 0, drag: 0, life: 0.06, n: 2, cols: [C[3], C[3]] });
    }
  };
  // Gravecall's versions, each job, on the shadows it raises. Last Stand: they smoulder (black fire / pale motes) and
  // every taunt sends out a ring of the job's colour. Pyre: they burn up as their time runs out, faster at the end, and
  // go off in black fire (Gloamblade) or pale ghost fire (Mourncaller) instead of the plain blast's colours.
  // (FX.flame draws by kind, not colour: ghost is the pale fire, beside shade and ember in fx/fx.js)
  FLAME.ghost = ['#1c1a2a', '#3a3456', '#8a80b0', '#d6c8f0', '#ffffff'];
  const fl = job => (job === 'gloam' ? 'shade' : 'ghost');
  const rise9 = Grave.rise, step9 = Grave.step, end9 = Grave.end;
  Grave.rise = function (q) {
    rise9.call(this, q);
    const w = G.allies[G.allies.length - 1], job = VL.on(), C = VL_COLS[job];
    if (!w || !w.temp || !C || !(w.stand || w.pyre)) return;
    FX.ring(w.x, w.y, 10, w.r * 2.4, C[job === 'gloam' ? 2 : 3], 0.5, 5);
    for (let i = 0; i < 6; i++) FX.flame(w.x + rand(-12, 12), w.y + rand(-8, 8), { h: rand(16, 26), w: 7, life: rand(0.35, 0.5), kind: fl(job) });
  };
  Grave.step = function (dt) {
    const before = new Map(G.allies.filter(w => w.stand).map(w => [w, w.tauntAt]));
    step9.call(this, dt);
    const job = VL.on(), C = VL_COLS[job];
    if (!C) return;
    for (const w of G.allies) {
      if (w.dead || !w.temp) continue;
      if (w.stand) {
        if (Math.random() < dt * 4) { if (job === 'gloam') FX.flame(w.x + rand(-10, 10), w.y + rand(-6, 6), { h: rand(8, 14), w: 5, life: 0.4 }); else FX.bit(w.x + rand(-12, 12), w.y + rand(-8, 8), { z: rand(10, 40), vx: 0, vy: 0, vz: 14, grav: 0, drag: 0, life: 0.9, n: 2, cols: [C[3], C[2]] }); }
        if (before.has(w) && w.tauntAt !== before.get(w)) { FX.ring(w.x, w.y, 10, VER.stand.taunt * 0.5, C[job === 'gloam' ? 2 : 3], 0.4, 4); FX.ring(w.x, w.y, 6, w.r * 1.8, C[3], 0.3, 2); }
      }
      if (w.pyre) {
        const left = w.temp.to - G.simTime, k = 1 - clamp(left / VER.pyre.life, 0, 1);
        if (Math.random() < dt * (4 + 22 * k)) FX.flame(w.x + rand(-w.r, w.r) * 0.7, w.y + rand(-w.r, w.r) * 0.4, { z: rand(0, 30), h: rand(10, 18 + 14 * k), w: rand(5, 7), life: rand(0.3, 0.45), kind: fl(job) });
      }
    }
  };
  Grave.end = function (w) {
    const job = VL.on(), go = w.pyre && !w.dead && VL_COLS[job];
    end9.call(this, w);
    if (!go) return;
    const V = VER.pyre, C = VL_COLS[job];
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = V.r * rand(0.3, 0.8); FX.flame(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, { h: rand(28, 48), w: 10, life: rand(0.45, 0.6), rise: 50, kind: fl(job) }); }
    FX.ring(w.x, w.y, 10, V.r, C[job === 'gloam' ? 2 : 3], 0.35, 6);
  };
}
