'use strict';
// The jobs (docs/plan/07; made in tools/jobs): each job's own combo, played by the Player.
// jobUse(job) swaps the light attacks, heavy attacks, guard and run poses; JobFX draws what the moves add
// (the shadow arm's claws, rising darkness, grave threads), and the Mourncaller's moves call his shadows in.

const DARK_SLASH = ['#05030f', '#2a1478', '#7a5cff', '#e6dcff'];
const GHOST_SLASH = ['#0a0612', '#4a3a6a', '#bfaee0', '#f6f0ff'];
const mod = (P, o) => { const q = clonePose(P); for (const k in o) q[k] = (k === 'hR' || k === 'hL') ? { ...o[k] } : o[k]; return q; };

// ---------------------------------------------------------------- the Gloamblade
const GLOAM = {
  guard: pz({ crouch: 4, leanF: 0.12, twist: 0.32, hR: { f: 2, s: 15, u: 46 }, hL: { f: 18, s: -9, u: 62 }, bYaw: 2.3, bPitch: -0.75 }),
  run: pz({ crouch: 8, leanF: 0.45, twist: -0.04, hR: { f: -8, s: 13, u: 44 }, hL: { f: 8, s: -12, u: 58 }, bYaw: 2.95, bPitch: -0.7 }),
  lights: [
    { id: 'GL1', name: 'GLOAM CUT', wind: 0.07, active: 0.06, rec: 0.13, span: 1.92, range: 112, mult: 1.0, tier: 1, step: 40 },
    { id: 'GL2', name: 'GRASP', wind: 0.07, active: 0.07, rec: 0.14, span: 0.9, range: 150, mult: 1.0, tier: 1, step: 26, fx: 'claw' },
    { id: 'GL3', name: 'TWIN EDGE', wind: 0.09, active: 0.07, rec: 0.17, span: 2.62, range: 124, mult: 1.3, tier: 2, step: 46, fx: 'claw2' },
    { id: 'GL4', name: 'PIERCE', wind: 0.11, active: 0.08, rec: 0.19, span: 0.8, range: 170, mult: 1.6, tier: 2, step: 64, fx: 'lance' },
    { id: 'GL5', name: 'ECLIPSE TURN', wind: 0.1, active: 0.16, rec: 0.2, span: TAU, range: 132, mult: 1.9, tier: 2, move: 40, hitAt: 0.5, spin: true, fx: 'whip' },
  ],
  smashes: [
    { id: 'GH0', name: 'NIGHTFALL', wind: 0.17, hold: 0.04, active: 0.1, rec: 0.38, span: 2.9, range: 140, mult: 2.2, stagger: 6, kb: 300, tier: 3, step: 30, fx: 'wall' },
    { id: 'GH1', name: 'RISING GLOAM', wind: 0.16, hold: 0.03, active: 0.09, rec: 0.42, span: 1.2, range: 150, mult: 3.0, stagger: 10, kb: 420, tier: 3, step: 16, launch: true, counter: true, fx: 'spike' },
    { id: 'GH2', name: 'UMBRAL REAP', wind: 0.14, active: 0.2, rec: 0.3, span: TAU, range: 160, mult: 3.6, stagger: 12, kb: 360, tier: 3, move: 60, hitAt: 0.5, spin: true, fx: 'whip' },
    { id: 'GH3', name: 'GLOAM RISING', pos: 'behind', wind: 0.18, hold: 0.06, active: 0.1, rec: 0.6, aoe: 175, mult: 5.5, stagger: 16, kb: 460, tier: 4, plant: true, fx: 'rise', waves: 2 },
    { id: 'GH4', name: 'ECLIPSE', pos: 'onto', wind: 0.22, hold: 0.14, active: 0.1, rec: 0.85, aoe: 225, mult: 7.5, stagger: 22, kb: 560, tier: 4, plant: true, fx: 'eclipse' },
  ],
};
// the shadow fist up, then down into the floor, then the blade rising after what it threw
const GH1G = pz({ st: stn(9, -2, 3, 1, [7, -5], [-8, 5]), crouch: 12, leanF: 0.1, twist: 0.5, hR: { f: -8, s: 18, u: 44 }, hL: { f: 10, s: -12, u: 98 }, bYaw: 2.7, bPitch: -0.6 });
const GH1S = pz({ st: stn(6, 3, 8, 4, [11, -5], [-8, 4, 1]), crouch: 22, leanF: 0.55, twist: 0.2, hR: { f: -6, s: 20, u: 38 }, hL: { f: 27, s: -6, u: 6 }, bYaw: 2.6, bPitch: -0.4 });
// Gloam Rising: the sword up, point down; then into the floor, his shadow arm raised high
const GR_G = pz({ st: stn(13, 0, -4, -2, [6, -4], [-6, 4]), crouch: 2, leanF: -0.14, twist: 0.2, hR: { f: 8, s: 8, u: 104 }, hL: { f: 6, s: -14, u: 70 }, bYaw: 0.2, bPitch: -1.35 });
const GR_S = pz({ st: stn(7, 2, 7, 3, [10, -5], [-8, 5]), crouch: 18, leanF: 0.42, twist: 0.1, hR: { f: 20, s: 6, u: 44 }, hL: { f: 8, s: -16, u: 108 }, bYaw: 0, bPitch: -1.45 });
const GR_E = pz({ st: stn(12, 0, -1, 0, [8, -5], [-7, 5]), crouch: 5, leanF: 0, twist: 0.4, hR: { f: 12, s: 16, u: 54 }, hL: { f: 12, s: -12, u: 62 }, bYaw: 1.5, bPitch: -0.6 });
Object.assign(AP, {
  GL1: { G: mod(AP.L1.G, { hL: { f: 22, s: -10, u: 64 } }), S: mod(AP.L1.S, { hL: { f: -10, s: -20, u: 60 } }), F: AP.L1.F },
  GL2: {
    G: pz({ st: stn(10, -3, 1, 1, [7, -4], [-8, 4]), crouch: 9, leanF: 0.1, twist: 0.7, hR: { f: -6, s: 16, u: 48 }, hL: { f: -6, s: -16, u: 60 }, bYaw: 2.6, bPitch: -0.7 }),
    S: pz({ st: stn(8, 6, 6, 2, [14, -4], [-9, 4]), crouch: 11, leanF: 0.38, twist: -0.75, hR: { f: -10, s: 16, u: 50 }, hL: { f: 38, s: -2, u: 62 }, bYaw: 2.8, bPitch: -0.6 }),
    F: pz({ st: stn(8, 6, 5, 2, [14, -4], [-9, 4]), crouch: 10, leanF: 0.3, twist: -0.8, hR: { f: -10, s: 16, u: 50 }, hL: { f: 34, s: -4, u: 66 }, bYaw: 2.8, bPitch: -0.6 }),
  },
  GL3: { G: AP.L2.G, S: mod(AP.L2.S, { hL: { f: -8, s: -22, u: 58 } }), F: mod(AP.L2.F, { hL: { f: 32, s: -6, u: 62 } }) },
  GL4: { G: AP.L4.G, S: mod(AP.L4.S, { hL: { f: 24, s: 6, u: 56 } }), F: mod(AP.L4.F, { hL: { f: 22, s: 7, u: 56 } }), E: AP.L4.E },
  GL5: { G: AP.REAP.G, S: mod(AP.REAP.S, { hL: { f: -6, s: -30, u: 62 } }), F: AP.REAP.F, E: AP.REAP.E },
  GH0: {
    G: pz({ st: stn(7.5, -5, 3, 2, [9, -5], [-11, 5]), crouch: 16, leanF: 0.2, twist: 1.15, hR: { f: -14, s: 22, u: 46 }, hL: { f: 24, s: -6, u: 58 }, bYaw: 2.5, bPitch: -0.05 }),
    S: pz({ st: stn(7.5, 7, 7, 2, [15, -4], [-10, 5]), crouch: 15, leanF: 0.42, twist: -0.6, hR: { f: 30, s: -6, u: 50 }, hL: { f: -12, s: -22, u: 60 }, bYaw: -0.7, bPitch: 0 }),
    F: pz({ st: stn(7.5, 7, 6, 2, [15, -4], [-10, 5]), crouch: 14, leanF: 0.36, twist: -1.1, hR: { f: 10, s: -26, u: 52 }, hL: { f: -16, s: -14, u: 64 }, bYaw: -2.1, bPitch: -0.05 }),
    E: AP.L1.F,
  },
  GH1: { G: GH1G, S: GH1S, F: mod(AP.RISING.S, { hL: { f: -12, s: -20, u: 54 } }), E: AP.RISING.E },
  GH2: { G: AP.REAP.G, S: mod(AP.REAP.S, { hL: { f: -10, s: -34, u: 60 } }), F: AP.REAP.F, E: AP.REAP.E },
  GH3: { G: GR_G, S: GR_S, F: mod(GR_S, { hL: { f: 10, s: -18, u: 114 }, crouch: 16 }), E: GR_E },
});
AP.GH4 = AP.GH3;
Object.assign(SLASHES, {
  GL1: { ...SLASHES.L1, cols: DARK_SLASH }, GL3: { ...SLASHES.L2, cols: DARK_SLASH }, GL4: { ...SLASHES.L4, cols: DARK_SLASH },
  GL5: { ...SLASHES.L5, a0: 1.4, a1: 1.4 - TAU, tilt: 0.06, cols: DARK_SLASH }, GH0: { ...SLASHES.L1, a0: 2, a1: -2.1, tilt: 0.08, w: 48, big: true, cols: DARK_SLASH },
  GH1: { ...SLASHES.RISING, cols: DARK_SLASH }, GH2: { ...SLASHES.REAP, w: 52, cols: DARK_SLASH },
});

// ---------------------------------------------------------------- the Mourncaller
const MOURN = {
  guard: pz({ crouch: 5, leanF: 0.14, twist: 0.35, hR: { f: 6, s: 12, u: 50 }, hL: { f: 14, s: 0, u: 62 }, bYaw: 2.5, bPitch: 0.75 }),
  run: pz({ crouch: 8, leanF: 0.42, twist: -0.06, hR: { f: -4, s: 12, u: 48 }, hL: { f: 2, s: 4, u: 54 }, bYaw: 2.95, bPitch: -0.45 }),
  lights: [
    { id: 'ML1', name: 'REAP', wind: 0.1, active: 0.08, rec: 0.18, span: 2.8, range: 140, mult: 1.05, tier: 1, step: 30 },
    { id: 'ML2', name: 'RETURN', wind: 0.09, active: 0.08, rec: 0.18, span: 2.6, range: 140, mult: 1.05, tier: 1, step: 20, fx: 'pull' },
    { id: 'ML3', name: 'PASS THE BLADE', wind: 0.1, active: 0.08, rec: 0.2, span: 2.4, range: 136, mult: 1.25, tier: 2, step: 40, fx: 'pass' },
    { id: 'ML4', name: 'HARVEST', wind: 0.14, active: 0.08, rec: 0.24, span: 1.2, range: 150, mult: 1.6, tier: 2, step: 50, fx: 'pin' },
    { id: 'ML5', name: 'WHEEL OF GRAVES', wind: 0.12, active: 0.18, rec: 0.22, span: TAU, range: 150, mult: 1.9, tier: 2, move: 30, hitAt: 0.5, spin: true, fx: 'wheel' },
  ],
  smashes: [
    { id: 'MH0', name: 'HAND OFF', wind: 0.14, hold: 0.04, active: 0.09, rec: 0.36, span: 1.4, range: 150, mult: 2.2, stagger: 6, kb: 40, tier: 3, step: 20, fx: 'fling' },
    { id: 'MH1', name: 'RISE BENEATH', wind: 0.16, hold: 0.03, active: 0.09, rec: 0.42, span: 1.0, range: 170, mult: 3.0, stagger: 10, kb: 120, tier: 3, plant: true, launch: true, counter: true, fx: 'beneath' },   // (it counters, as Rising Fang does: it had lost the flag)
    { id: 'MH2', name: "SHEPHERD'S CIRCLE", wind: 0.14, active: 0.2, rec: 0.32, span: TAU, range: 150, mult: 3.4, stagger: 12, kb: 300, tier: 3, move: 40, hitAt: 0.5, spin: true, fx: 'circle' },
    { id: 'MH3', name: 'REAPING ORDER', wind: 0.2, hold: 0.08, active: 0.08, rec: 0.5, span: 1.4, range: 130, mult: 2.6, stagger: 12, kb: 160, tier: 4, plant: true, fx: 'order' },
    { id: 'MH4', name: 'REAPING ORDER', wind: 0.22, hold: 0.12, active: 0.08, rec: 0.6, span: 1.4, range: 130, mult: 3.4, stagger: 16, kb: 200, tier: 4, plant: true, fx: 'order', twice: true },
  ],
};
const MR_G = pz({ st: stn(14, 0, -4, -2, [6, -5], [-6, 5]), crouch: 0, leanF: -0.15, twist: 0.3, hR: { f: 4, s: 14, u: 100 }, hL: { f: 6, s: 6, u: 112 }, bYaw: 1.6, bPitch: 1.3 });
const MR_S = pz({ st: stn(9, 4, 5, 2, [12, -5], [-8, 5]), crouch: 12, leanF: 0.3, twist: -0.2, hR: { f: 26, s: 6, u: 60 }, hL: { f: 18, s: 2, u: 64 }, bYaw: 0.1, bPitch: 0.25 });
Object.assign(AP, {
  ML1: {
    G: pz({ st: stn(9, -3, 3, 1, [7, -5], [-9, 5]), crouch: 12, leanF: 0.1, twist: 0.9, hR: { f: -4, s: 22, u: 44 }, hL: { f: 4, s: 14, u: 48 }, bYaw: 2.2, bPitch: -0.25 }),
    S: pz({ st: stn(8, 5, 6, 2, [13, -4], [-9, 4]), crouch: 12, leanF: 0.34, twist: -0.5, hR: { f: 24, s: -4, u: 46 }, hL: { f: 16, s: -10, u: 50 }, bYaw: -0.6, bPitch: -0.2 }),
    F: pz({ st: stn(8, 5, 5, 1, [13, -4], [-9, 4]), crouch: 11, leanF: 0.28, twist: -0.9, hR: { f: 10, s: -20, u: 48 }, hL: { f: 2, s: -18, u: 54 }, bYaw: -1.9, bPitch: -0.15 }),
  },
  ML2: {
    G: pz({ st: stn(9, 1, 4, 1, [11, -4], [-7, 4]), crouch: 10, leanF: 0.2, twist: -0.9, hR: { f: 8, s: -20, u: 50 }, hL: { f: 0, s: -16, u: 56 }, bYaw: -2.0, bPitch: -0.1 }),
    S: pz({ st: stn(10, 4, 3, 0, [-8, -4, 1], [12, 4]), crouch: 7, leanF: 0.16, twist: 0.6, hR: { f: 20, s: 14, u: 56 }, hL: { f: 10, s: 4, u: 58 }, bYaw: 0.9, bPitch: 0 }),
    F: pz({ st: stn(11, 2, 0, -1, [-8, -4, 1], [12, 4]), crouch: 5, leanF: -0.05, twist: 0.95, hR: { f: 4, s: 20, u: 56 }, hL: { f: 2, s: 8, u: 60 }, bYaw: 2.2, bPitch: 0.1 }),
  },
  ML3: { G: mod(AP.L3.G, { hL: { f: 0, s: 12, u: 42 } }), S: mod(AP.L3.S, { hL: { f: 14, s: -4, u: 76 } }), F: mod(AP.L3.F, { hL: { f: 4, s: -10, u: 84 } }) },
  ML4: {
    G: pz({ st: stn(13.5, 0, -4, -2, [5, -4], [-6, 4]), crouch: 2, leanF: -0.16, twist: 0.15, hR: { f: 0, s: 10, u: 96 }, hL: { f: 4, s: 2, u: 108 }, bYaw: 2.8, bPitch: 1.1 }),
    S: pz({ st: stn(6.5, 3, 8, 4, [11, -5], [-8, 4, 1]), crouch: 20, leanF: 0.5, twist: 0, hR: { f: 24, s: 4, u: 50 }, hL: { f: 30, s: -2, u: 56 }, bYaw: 0, bPitch: -0.6 }),
    F: pz({ st: stn(6.5, 3, 7, 4, [11, -5], [-8, 4, 1]), crouch: 18, leanF: 0.46, twist: 0, hR: { f: 24, s: 4, u: 52 }, hL: { f: 30, s: -2, u: 58 }, bYaw: 0, bPitch: -0.62 }),
  },
  ML5: { G: AP.REAP.G, S: mod(AP.REAP.S, { hL: { f: 8, s: 20, u: 62 } }), F: AP.REAP.F, E: AP.REAP.E },
  MH0: {
    G: pz({ st: stn(8, 4, 6, 2, [12, -4], [-9, 4]), crouch: 12, leanF: 0.4, twist: -0.2, hR: { f: 26, s: 6, u: 46 }, hL: { f: 20, s: -2, u: 50 }, bYaw: 0.1, bPitch: -0.25 }),
    S: pz({ st: stn(10, -4, -3, 0, [6, -5], [-9, 5]), crouch: 8, leanF: -0.2, twist: 1.0, hR: { f: -6, s: 22, u: 56 }, hL: { f: 2, s: 12, u: 60 }, bYaw: 2.4, bPitch: 0.1 }),
    F: pz({ st: stn(10, -4, -3, 0, [6, -5], [-9, 5]), crouch: 8, leanF: -0.24, twist: 1.1, hR: { f: -8, s: 22, u: 58 }, hL: { f: 0, s: 12, u: 62 }, bYaw: 2.6, bPitch: 0.15 }),
  },
  MH1: {
    G: pz({ st: stn(13, 0, -3, -1, [6, -4], [-6, 4]), crouch: 2, leanF: -0.1, twist: 0.2, hR: { f: 8, s: 6, u: 84 }, hL: { f: 8, s: 2, u: 100 }, bYaw: 0.4, bPitch: 1.4 }),
    S: pz({ st: stn(7, 2, 7, 3, [10, -5], [-8, 5]), crouch: 18, leanF: 0.3, twist: 0.1, hR: { f: 18, s: 4, u: 46 }, hL: { f: 18, s: 0, u: 60 }, bYaw: 0.2, bPitch: 1.45 }),
    F: pz({ st: stn(7, 2, 6, 3, [10, -5], [-8, 5]), crouch: 16, leanF: 0.28, twist: 0.1, hR: { f: 18, s: 4, u: 48 }, hL: { f: 18, s: 0, u: 62 }, bYaw: 0.2, bPitch: 1.45 }),
  },
  MH2: { G: AP.REAP.G, S: mod(AP.REAP.S, { hL: { f: 8, s: 22, u: 64 } }), F: AP.REAP.F, E: AP.REAP.E },
  MH3: { G: MR_G, S: MR_S, F: mod(MR_S, { crouch: 11 }), E: GR_E },
});
AP.MH4 = AP.MH3;
Object.assign(SLASHES, {
  ML1: { ...SLASHES.L1, a0: 1.8, a1: -1.6, w: 34, cols: GHOST_SLASH }, ML2: { ...SLASHES.L2, a0: -1.7, a1: 1.6, w: 34, cols: GHOST_SLASH },
  ML3: { ...SLASHES.L3, cols: GHOST_SLASH }, ML4: { ...SLASHES.HEAVY, w: 40, cols: GHOST_SLASH }, ML5: { ...SLASHES.REAP, cols: GHOST_SLASH },
  MH0: { ...SLASHES.L2, a0: -0.4, a1: 2.2, w: 44, big: true, cols: GHOST_SLASH }, MH2: { ...SLASHES.REAP, w: 50, cols: GHOST_SLASH },
});

// ---------------------------------------------------------------- switching
const BASE_SET = { lights: LONGSWORD.lights.slice(), smashes: LONGSWORD.smashes.slice(), guard: PP.guard, run: PP.run };
const JOB = { on: null, motes: 0, threads: new Map() };
function jobUse(job) {
  const S = job === 'gloam' ? GLOAM : job === 'mourn' ? MOURN : BASE_SET;
  JOB.on = job === 'gloam' || job === 'mourn' ? job : null;
  LONGSWORD.lights.splice(0, 5, ...S.lights); LONGSWORD.smashes.splice(0, 5, ...S.smashes);
  PP.guard = S.guard; PP.run = S.run;
}

// ---------------------------------------------------------------- what the moves add
const JobFX = {
  list: [], fires: [], puffs: [], thorns: [],
  // Whether something at depth y is drawn now. The fires used to be split only by his depth (front: in front of him),
  // so a flame in front of him was drawn over every enemy too, even one it was behind. In the game they're drawn a slice
  // at a time between the bodies (Depth in fx/fx.js, depthSlices in jobs.js).
  inBand(y, front, py) { return Depth.band || Depth.after ? Depth.in(y) : (y >= py) === front; },
  // how far toward and away from the viewer one of the shadow's shapes reaches (for the slices it is drawn in)
  reach(q) {
    const s = Math.sin(q.a || 0);
    if (q.kind === 'claw' || q.kind === 'lance') { const a = q.y + s * 14, b = q.y + s * ((q.kind === 'lance' ? 40 : 30) + q.len); return [Math.min(a, b) - 16, Math.max(a, b) + 16]; }
    if (q.kind === 'spike') return [q.y - 40, q.y + 40];
    if (q.kind === 'rise') return [q.y - q.r1 - 10, q.y + q.r1 + 10];
    if (q.kind === 'whip') return [q.src.y - q.r, q.src.y + q.r];
    if (q.kind === 'link') return [Math.min(q.src.y, q.e.y), Math.max(q.src.y, q.e.y)];
    if (q.kind === 'pin') return [q.e.y - q.e.r, q.e.y + q.e.r];
    return null;
  },
  // one source of shadow flame on the floor at (x, y): about h tall, w wide (world units), burning for life seconds.
  // It breathes out puffs of black fire that rise, sway, shrink and tear off at the top, so the flame keeps moving.
  fire(x, y, h, w, life, z0 = 0) {
    if (this.fires.length >= 400) return;
    const f = { x, y, h, w, life, z0, t: 0, acc: rand(0.05), seed: rand(TAU), lean: rand(-0.35, 0.35) };
    this.fires.push(f);
    // it bursts up at once: the first puffs are already part way up when it appears
    for (let i = 0; i < 6 + f.h * 0.06; i++) this.puff(f, 1, rand(0, 0.6));
  },
  puff(f, strength, ahead = 0) {
    if (this.puffs.length > 2400) return;
    // three lanes: a tall tongue in the middle and two shorter licks that part from it as they climb
    const lane = Math.random() < 0.5 ? 0 : Math.random() < 0.5 ? -1 : 1, pl = rand(0.26, 0.36);
    this.puffs.push({ x: f.x, y: f.y, z0: f.z0 || 0, ox: (lane * 0.32 + rand(-0.12, 0.12)) * f.w, h: f.h * (0.7 + 0.3 * strength) * (lane ? rand(0.5, 0.7) : rand(0.85, 1.08)), r0: f.w * rand(0.65, 0.92) * (lane ? 0.75 : 1), life: pl, t: pl * ahead, seed: f.seed + lane * 2.1, flick: rand(TAU), sway: f.w * 0.7, lean: f.lean });
  },
  drawFires(g, front, py) {
    // dark shadow fire (user, 2026-12-02: "less light, more dark, less cloud and more.. fire"): black-violet tongues
    // with a glowing violet rim, a violet heart only low down, a hot spark at the root, and pointed tips that lick
    // up and tear off, leaning the way the flame is swaying
    const L = PixLayer.begin(g), C = { edge: packRGB(104, 48, 226), oldEdge: packRGB(46, 18, 112), body: packRGB(16, 6, 36), old: packRGB(7, 2, 16), heart: packRGB(58, 24, 146), inner: packRGB(150, 104, 255), core: packRGB(214, 198, 255), body2: packRGB(110, 52, 232) };
    const list = this.puffs.filter(u => this.inBand(u.y, front, py)).sort((a, b) => a.y - b.y);
    const at = u => { const k = u.t / u.life, ph = u.seed + G.simTime * 11 + k * 3, z = u.z0 + u.h * Math.pow(k, 1.15), sx = u.x + u.ox * (1 + 1.4 * k) + Math.sin(ph) * k * u.sway + u.lean * u.h * k * k;
      const r = u.r0 * Math.min(1, u.t / 0.05 + 0.4) * Math.pow(1 - k, 0.8) * (0.85 + 0.15 * Math.sin(u.flick + G.simTime * 23));
      return [scrX(sx, u.y) * ART_S, scrY(sx, u.y, z) * ART_S, r * ART_S, k, Math.cos(ph) * 0.6 + u.lean]; };
    // a teardrop: round at the bottom, drawn up into a point that leans; it stretches taller as it rises
    const tear = (X, Y, R, k, lean, c, grow = 0) => {
      const Rr = R + grow, up = Rr * (1.5 + 2.4 * k), bot = Math.ceil(Rr);
      for (let j = -Math.ceil(up); j <= bot; j++) {
        let w, ox = 0;
        if (j >= 0) { if (Rr * Rr - j * j < 0) continue; w = Math.sqrt(Rr * Rr - j * j); }
        else { const t = -j / up; w = Rr * Math.pow(1 - t, 2); ox = lean * t * t * Rr * 1.8; }
        if (w < 0.35) continue;
        const wi = Math.round(w);
        L.row(Math.round(X + ox) - wi, Math.round(Y) + j, wi * 2 + 1, c);
      }
    };
    const P = list.map(at).filter(v => v[2] > 0.4);
    for (const [X, Y, R, k, ln] of P) tear(X, Y, R, k, ln, k < 0.55 ? C.edge : C.oldEdge, 1);
    for (const [X, Y, R, k, ln] of P) tear(X, Y, R, k, ln, k < 0.55 ? C.body : C.old);
    // inside the fire: thin streaks licking upward (violet where it is young, a rim-coloured stroke where it is
    // older), so the body reads as many tongues rather than one smooth shape
    for (const [X, Y, R, k, ln] of P) {
      const up = R * (1.5 + 2.4 * k), tipX = X + ln * R * 1.8, tipY = Y - up;
      if (k < 0.45) L.line(X, Y + R * 0.3, X + (tipX - X) * 0.7, Y + (tipY - Y) * 0.7, C.heart);
      else if (k < 0.75 && R > 1.6) { const sd = ln > 0 ? -1 : 1; L.line(X + sd * R * 0.45, Y + R * 0.2, tipX - sd * 0.5, tipY + 1, C.oldEdge); }
    }
    for (const [X, Y, R, k, ln] of P) if (k < 0.14) L.line(X, Y + R * 0.4, X + ln * R * 0.4, Y - R * 0.9, C.inner);
    for (const [X, Y, R, k] of P) if (k < 0.05) L.dot(Math.round(X), Math.round(Y + R * 0.4), C.core);
    // black thorns: curved spines of shadow that tear off the flame and curl away, rimmed in violet
    for (const q of this.thorns) {
      if (!this.inBand(q.y, front, py)) continue;
      const k = q.t / q.life, grow = Math.min(1, k / 0.3), fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, n = 7, pts = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, len = q.len * grow * u, bend = q.curl * u * u;
        pts.push([scrX(q.x + Math.cos(q.a + bend) * len * 0.6, q.y) * ART_S, scrY(q.x, q.y, q.z + q.rise * k + Math.sin(q.tilt + bend) * len) * ART_S, (1 - u) * q.w * fade]);
      }
      for (const pass of [0, 1]) for (let i = 0; i < n; i++) {
        const [x0, y0, w0] = pts[i], [x1, y1] = pts[i + 1], w = pass ? w0 : w0 + 1;
        if (w < 0.3) continue;
        for (let o = -Math.round(w); o <= Math.round(w); o++) L.line(x0 + o * 0.5, y0, x1 + o * 0.5, y1, pass ? C.oldEdge : C.body);
      }
      const [tx, ty] = pts[n]; if (fade > 0.4) L.dot(Math.round(tx), Math.round(ty), C.inner);
    }
    // swirls: ribbons of violet light wound round him, the far half behind him and the near half in front
    for (const q of this.list) {
      if (q.kind !== 'swirl' || q.t < 0) continue;
      const k = q.t / q.life, grow = Math.min(1, k / 0.25), fade = k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1;
      for (let rb = 0; rb < q.n; rb++) {
        const a0 = q.seed + rb * TAU / q.n + q.spin * q.t, span = q.span * grow, r = q.r * (0.7 + 0.3 * grow) * (1 + rb * 0.12), steps = 40;
        let prev = null;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps, ang = a0 + span * u, x = q.src.x + Math.cos(ang) * r, y = q.src.y + Math.sin(ang) * r;
          const z = q.z + Math.sin(ang * 1 + rb * 1.7 + q.t * 3) * q.wob + u * q.climb, X = scrX(x, y) * ART_S, Y = scrY(x, y, z) * ART_S;
          const w = Math.sin(Math.PI * u) * q.w * fade;
          if (prev && (y >= q.src.y) === front && w > 0.3) {
            const [px, py2] = prev;
            for (let o = -Math.ceil(w) - 1; o <= Math.ceil(w) + 1; o++) L.line(px, py2 + o, X, Y + o, Math.abs(o) > w ? C.oldEdge : Math.abs(o) > w * 0.4 ? C.heart : C.edge);
          }
          prev = [X, Y];
        }
      }
    }
    // bolts: crackling violet lightning, its shape jumping every couple of frames
    for (const q of this.list) {
      if (q.kind !== 'bolt' || q.t < 0 || !this.inBand(q.y0, front, py)) continue;
      const fr = Math.floor(q.t * 30 / 2), A = [scrX(q.x0, q.y0) * ART_S, scrY(q.x0, q.y0, q.z0) * ART_S], B = [scrX(q.x1, q.y1) * ART_S, scrY(q.x1, q.y1, q.z1) * ART_S];
      if ((fr + q.seed) % 5 === 4) continue;   // a flicker off
      const zig = (a, b, depth, sd) => {
        if (depth === 0) return [a, b];
        const mx = (a[0] + b[0]) / 2 + (hash2(sd, fr, depth) - 0.5) * Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45, my = (a[1] + b[1]) / 2 + (hash2(fr, sd, depth + 9) - 0.5) * Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45;
        return [...zig(a, [mx, my], depth - 1, sd * 2 + 1).slice(0, -1), ...zig([mx, my], b, depth - 1, sd * 2 + 2)];
      };
      const pts = zig(A, B, 3, q.seed);
      for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; L.line(x0 - 1, y0, x1 - 1, y1, C.body); L.line(x0 + 1, y0, x1 + 1, y1, C.body); L.line(x0, y0 - 1, x1, y1 - 1, C.edge); }
      for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; L.line(x0, y0, x1, y1, C.core); }
      // a fork off the middle
      const m = pts[3], f2 = [m[0] + (hash2(q.seed, fr, 4) - 0.5) * 18, m[1] + (hash2(fr, q.seed, 5) - 0.3) * 12];
      L.line(m[0], m[1], f2[0], f2[1], C.inner);
    }
    // sparkles: four-point twinkles of light hanging in the air
    for (const q of this.list) {
      if (q.kind !== 'twinkle' || q.t < 0 || !this.inBand(q.y, front, py)) continue;
      const k = q.t / q.life, X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y, q.z + q.t * 14) * ART_S), big = Math.sin(Math.PI * k) > 0.6;
      L.dot(X, Y, C.core);
      if (big) { L.dot(X - 1, Y, C.inner); L.dot(X + 1, Y, C.inner); L.dot(X, Y - 1, C.inner); L.dot(X, Y + 1, C.inner); }
    }
    L.end();
  },
  add(kind, o) { this.list.push({ kind, t: 0, life: 0.5, ...o }); },
  update(dt) {
    for (const f of this.fires) {
      f.t += dt;
      const k = f.t / f.life, rate = 40 + f.h * 0.6;
      // it flares up fast, burns, then dies down: fewer, smaller, shorter puffs at the end
      const strength = (k > 0.55 ? 1 - (k - 0.55) / 0.45 : 1);
      f.acc += dt * rate;
      while (f.acc >= 1) {
        f.acc -= 1;
        if (strength > 0.4) this.puff(f, strength);
      }
      if (f.h > 40 && k < 0.7 && Math.random() < dt * 2.2 && this.thorns.length < 160) { const sd = Math.random() < 0.5 ? -1 : 1; this.thorns.push({ x: f.x + sd * f.w * 0.3, y: f.y, z: f.h * rand(0.25, 0.6), a: sd > 0 ? 0 : Math.PI, tilt: rand(0.5, 1.1), curl: sd * rand(1.2, 2.2), len: f.h * rand(0.3, 0.5), w: rand(1.2, 2), rise: rand(20, 40), life: rand(0.35, 0.5), t: 0 }); }
      if (Math.random() < dt * 1.2) this.add('twinkle', { x: f.x + rand(-1, 1) * f.w * 1.5, y: f.y, z: f.h * rand(0.3, 1.2), life: rand(0.3, 0.6) });
      // embers break off the tips and rise
      if (Math.random() < dt * 4 * (f.h / 50)) FX.spark(f.x + rand(-4, 4), f.y, { z: f.h * rand(0.6, 1), vz: rand(30, 80), vx: rand(-14, 14), life: rand(0.3, 0.6), size: rand(3, 5), color: Math.random() < 0.6 ? '#7a5cff' : '#b4a0ff', drag: 1 });
    }
    this.fires = this.fires.filter(f => f.t < f.life);
    for (const u of this.puffs) u.t += dt;
    for (const q of this.thorns) q.t += dt;
    this.thorns = this.thorns.filter(q => q.t < q.life);
    this.puffs = this.puffs.filter(u => u.t < u.life);
    for (const q of this.list) { q.t += dt; if (q.tick) q.tick(q, dt); }
    this.list = this.list.filter(q => q.t < q.life);
    for (const [e, th] of JOB.threads) { th.t += dt; if (e.dead || th.t > threadLife()) JOB.threads.delete(e); }
  },
  drawGround(g) {
    const L = PixLayer.begin(g), deep = packRGB(9, 5, 20), edge = packRGB(58, 34, 140);
    for (const q of this.list) {
      if (q.kind !== 'pool' || q.t < 0) continue;
      const k = q.t / q.life, r = q.r * Math.min(1, k / 0.15) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      const X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y) * ART_S), rx = r * ART_S, ry = rx * TILT;
      if (rx < 1) continue;
      L.oval(X, Y, rx, ry, deep);
      // a ragged rim that crawls
      const n = Math.round(rx * 0.9);
      for (let i = 0; i < n; i++) { const a = i / n * TAU, w = 1 + 0.12 * Math.sin(a * 5 + q.t * 9 + q.seed); L.dot(Math.round(X + Math.cos(a) * rx * w), Math.round(Y + Math.sin(a) * ry * w), edge); }
    }
    L.end();
  },
  draw(g) {
    const L = PixLayer.begin(g), P = (x, y, z = 0) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, z) * ART_S)];
    const C = { core: packRGB(7, 4, 15), deep: packRGB(26, 14, 60), edge: packRGB(106, 72, 224), glint: packRGB(200, 184, 255), pale: packRGB(214, 200, 240), ghost: packRGB(150, 128, 200) };
    // a tapering tongue of shadow from a to b (screen art pixels), w wide at a
    const tongue = (a, b, w, tw = 0.5) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
      L.poly([[a[0] + nx * w, a[1] + ny * w], [b[0] + nx * tw, b[1] + ny * tw], [b[0] - nx * tw, b[1] - ny * tw], [a[0] - nx * w, a[1] - ny * w]], C.core);
      L.line(a[0] + nx * w, a[1] + ny * w - 1, b[0], b[1] - 1, C.edge);
      L.line(a[0] - nx * w, a[1] - ny * w, b[0], b[1], C.deep);
    };
    for (const q of this.list) {
      if (q.t < 0) continue;
      const k = q.t / q.life;
      if (q.kind === 'claw') {
        // the shadow arm thrown out as a claw of smoke: it reaches, holds, and is pulled back
        const reach = k < 0.3 ? k / 0.3 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        const ax = q.x + Math.cos(q.a) * 14, ay = q.y + Math.sin(q.a) * 14, len = q.len * reach;
        const bx = ax + Math.cos(q.a) * len, by = ay + Math.sin(q.a) * len, A = P(ax, ay, q.z), B = P(bx, by, q.z);
        if (!Depth.in((ay + by) / 2)) continue;
        tongue(A, B, 2.6, 1.2);
        for (const s of [-1, 0, 1]) {
          const ta = q.a + s * 0.5, T = P(bx + Math.cos(ta) * 16 * reach, by + Math.sin(ta) * 16 * reach, q.z + (s === 0 ? 4 : 0));
          tongue(B, T, 1.4, 0.3); L.dot(T[0], T[1], C.glint);
        }
      } else if (q.kind === 'lance') {
        const reach = Math.min(1, k / 0.25), fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        const a0 = 40, a1 = a0 + q.len * reach;
        if (!Depth.in(q.y + Math.sin(q.a) * (a0 + a1) / 2)) continue;
        const A = P(q.x + Math.cos(q.a) * a0, q.y + Math.sin(q.a) * a0, q.z), B = P(q.x + Math.cos(q.a) * a1, q.y + Math.sin(q.a) * a1, q.z);
        tongue(A, B, 2 * fade + 0.6, 0.2); L.dot(B[0], B[1], C.glint);
      } else if (q.kind === 'spike') {
        // a black spike up out of the floor, with smaller ones round it
        const up = k < 0.18 ? k / 0.18 : k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
        for (const [ox, oy, s] of q.ring) {
          const B = P(q.x + ox, q.y + oy), h = q.h * s * up, w = 3 + 4 * s;
          if (h < 1 || !Depth.in(q.y + oy)) continue;
          L.poly([[B[0] - w, B[1]], [B[0] + w * 0.4, B[1] - h], [B[0] + w, B[1]]], C.core);
          L.line(B[0] - w, B[1] - 1, B[0] + w * 0.4, B[1] - h, C.edge); L.dot(Math.round(B[0] + w * 0.4), Math.round(B[1] - h), C.glint);
        }
      } else if (q.kind === 'rise') {
        // a wave of darkness rolling out over the floor: black spikes come up as its front passes, then sink behind it
        const front = q.r0 + (q.r1 - q.r0) * Math.min(1, k / 0.6), end = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1, pts = [];
        for (let r = q.r0; r <= q.r1; r += 22) {
          const d = r - front, f = (d > 0 ? Math.max(0, 1 - d / 18) : Math.max(0, 1 + d / 30)) * end;
          if (f <= 0.05) continue;
          const n = Math.max(6, Math.round(TAU * r / 28));
          for (let i = 0; i < n; i++) {
            const a = (i + (r / 22) * 0.5) / n * TAU + q.seed, jr = r + (hash2(i, r | 0, 3) - 0.5) * 10;
            pts.push({ x: q.x + Math.cos(a) * jr, y: q.y + Math.sin(a) * jr, a, s: (0.55 + 0.6 * hash2(i, 7, r | 0)) * f });
          }
        }
        pts.sort((p1, p2) => p1.y - p2.y);
        for (const p of pts) {
          const B = P(p.x, p.y), h = q.h * p.s, w = 3 + 4 * p.s, lean = Math.cos(p.a) * w * 0.7;
          if (h < 1 || !Depth.in(p.y)) continue;
          L.oval(B[0], B[1], w + 1.5, 1.4, C.deep);
          L.poly([[B[0] - w, B[1]], [B[0] + lean, B[1] - h], [B[0] + w, B[1]]], C.core);
          L.line(B[0] - w, B[1] - 1, B[0] + lean, B[1] - h, C.edge); L.dot(Math.round(B[0] + lean), Math.round(B[1] - h), C.glint);
        }
      } else if (q.kind === 'whip') {
        // the arm stretched into a whip of shadow, swept round him
        const sweep = Math.min(1, k / 0.5), fade = k > 0.5 ? 1 - (k - 0.5) / 0.5 : 1, src = q.src, n = 14;
        let prev = null;
        for (let i = 0; i <= n; i++) {
          const a = q.a0 + (q.a1 - q.a0) * sweep * (i / n), rr = q.r * (0.35 + 0.65 * i / n);
          const p = P(src.x + Math.cos(a) * rr, src.y + Math.sin(a) * rr, 30);
          if (prev && Depth.in(src.y + Math.sin(a) * rr)) tongue(prev, p, (2.4 - 1.8 * i / n) * fade + 0.3, 0.3);
          prev = p;
        }
      } else if (q.kind === 'link') {
        // a pale line from him to something his shadows are sent at
        const a = P(q.src.x, q.src.y, 60), e = q.e, b = P(e.x, e.y, e.r * 1.6);
        if (k < 0.7 && Depth.in((q.src.y + e.y) / 2)) L.line(a[0], a[1], b[0], b[1], k < 0.2 ? C.pale : C.ghost, 3, Math.floor(q.t * 30));
      } else if (q.kind === 'pin') {
        // pale hands of the dead round something held down
        const e = q.e, B = P(e.x, e.y), up = k < 0.2 ? k / 0.2 : 1 - Math.max(0, k - 0.6) / 0.4;
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * TAU + 0.4, x = B[0] + Math.cos(a) * e.r * ART_S * 0.9, y = B[1] + Math.sin(a) * e.r * ART_S * 0.4, h = 10 * up;
          if (!Depth.in(e.y + Math.sin(a) * e.r * 0.9)) continue;
          L.line(x, y, x - Math.cos(a) * 3, y - h, C.ghost); L.dot(Math.round(x - Math.cos(a) * 3), Math.round(y - h), C.pale);
        }
      }
    }
    // grave threads: a pale strand rising from each threaded enemy to a knot that sways above it
    for (const [e, th] of JOB.threads) {
      const B = P(e.x, e.y, e.r * 1.4), sway = Math.sin(th.t * 3 + th.seed) * 3, top = [B[0] + sway, B[1] - 14];
      const fade = th.t > threadLife() - 1 ? threadLife() - th.t : 1;
      if (fade <= 0 || !Depth.in(e.y + 0.5)) continue;
      L.line(B[0], B[1], top[0], top[1], C.ghost, 2, Math.floor(th.t * 12));
      L.dot(Math.round(top[0]), Math.round(top[1]), C.pale); L.dot(Math.round(top[0]) + 1, Math.round(top[1]), C.ghost);
    }
    L.end();
  },
};

// ---------------------------------------------------------------- hooks into the Player
{
  const doHit0 = Player.prototype.doHit, strike0 = Player.prototype.strike, start0 = Player.prototype.startAttack, upd0 = Player.prototype.updateAttack;
  const near = (p, ang, reach) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < 0.9).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;
  const allies = () => G.allies.filter(a => !a.dead);
  // a shadow is sent at something: it closes the gap and strikes
  const send = (a, e, delay = 0) => {
    const go = () => {
      if (a.dead || e.dead) return;
      if (dist(a, e) > 150) { const ang = angTo(e, a); a.x = e.x + Math.cos(ang) * 90; a.y = e.y + Math.sin(ang) * 90; if (a.rig && a.rig.warp) a.rig.warp(a.x, a.y); for (let i = 0; i < 5; i++) FX.flame(a.x + rand(-14, 14), a.y + rand(-8, 8), { h: 22, w: 7, life: 0.5 }); }
      a.startWindup(e, 'lunge');
    };
    if (delay) JobFX.add('wait', { life: delay, tick: (q) => { if (!q.done && q.t >= delay - 0.001) { q.done = true; go(); } } }); else go();
  };
  Player.prototype.updateAttack = function (dt) {
    const a = this.atk, before = this.slashed;
    upd0.call(this, dt);
    if (!JOB.on || !a || !a.fx || before || !this.slashed) return;
    // as the strike begins
    const ang = this.atkAng;
    if (a.fx === 'claw' || a.fx === 'claw2') JobFX.add('claw', { x: this.x, y: this.y, z: 34, a: ang + (a.fx === 'claw2' ? 0.15 : 0), len: a.fx === 'claw2' ? 96 : 120, life: 0.34, ...(a.fx === 'claw2' ? { t: -0.08 } : {}) });
    if (a.fx === 'lance') JobFX.add('lance', { x: this.x, y: this.y, z: 36, a: ang, len: 150, life: 0.32 });
    if (a.fx === 'whip') JobFX.add('whip', { src: this, a0: ang + Math.PI, a1: ang + Math.PI - TAU, r: a.range * 1.05, life: 0.4 });
    if (a.fx === 'wall') {
      const p = this, sweep = 0.16;
      JobFX.add('emit', { life: sweep + 0.05, tick: (q) => {
        const k = Math.min(1, q.t / sweep), from = q.k || 0; q.k = k;
        for (let s2 = from; s2 < k; s2 += 0.13) {
          const qa = ang + 1.3 - 2.6 * s2, r = rand(88, 112);
          JobFX.fire(p.x + Math.cos(qa) * r, p.y + Math.sin(qa) * r, rand(40, 58), rand(12, 15), rand(0.7, 0.95));
        }
      } });
    }
    if (a.fx === 'wheel' || a.fx === 'circle') for (let i = 0; i < 10; i++) { const q = ang + i / 10 * TAU; FX.flame(this.x + Math.cos(q) * 70, this.y + Math.sin(q) * 70, { h: 26, w: 7, life: 0.55 }); }
  };
  Player.prototype.doHit = function (a) {
    doHit0.call(this, a);
    if (!JOB.on || !a.fx) return;
    const ang = this.atkAng, p = this;
    // a tongue of shadow flame, bigger than the game's own (its cap is lifted for these)
    const flame = (x, y, h, w, life) => JobFX.fire(x, y, h, w, life);
    // a blaze: a tall tongue with two shorter ones leaning off it, so a lone fire never reads as a blob
    const swirl = (o) => JobFX.add('swirl', { src: p, n: 2, r: 46, z: 18, wob: 8, climb: 30, span: 3.6, spin: 6, w: 3.2, life: 0.7, seed: rand(TAU), ...o });
    const bolt = (x0, y0, z0, x1, y1, z1, life = 0.3, delay = 0) => JobFX.add('bolt', { x0, y0, z0, x1, y1, z1, life, t: -delay, seed: (Math.random() * 1000) | 0 });
    const blaze = (x, y, h, w, life) => { flame(x, y, h, w, life); const s1 = Math.random() < 0.5 ? -1 : 1; flame(x + s1 * w * 0.7, y + rand(-2, 2), h * rand(0.55, 0.75), w * 0.8, life * 0.9); flame(x - s1 * w * 0.6, y + rand(-2, 2), h * rand(0.35, 0.5), w * 0.7, life * 0.8); };
    const emit = (life, fn) => JobFX.add('emit', { life, acc: 0, tick: (q, dt) => { q.acc += dt; while (q.acc >= 1 / 30) { q.acc -= 1 / 30; fn(q.t, 1 / 30); } } });
    if (a.fx === 'spike') {
      // Rising Gloam: a column of shadow flame bursts up under the target and throws it
      const e = near(p, ang, 230), x = e ? e.x : p.x + Math.cos(ang) * 110, y = e ? e.y : p.y + Math.sin(ang) * 110;
      JobFX.add('pool', { x, y, r: 34, life: 0.9, seed: rand(9) });
      for (let i = 0; i < 5; i++) { const q = rand(TAU), r = rand(0, 14); flame(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.6, rand(74, 104), rand(11, 14), rand(0.5, 0.7)); }
      emit(0.3, (t) => { for (let i = 0; i < 1; i++) { const q = rand(TAU), r = rand(4, 22); flame(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.6, rand(44, 80) * (1 - t * 1.5), rand(8, 12), rand(0.4, 0.6)); } });
      for (let i = 0; i < 3; i++) bolt(x + rand(-10, 10), y + rand(-4, 4), 0, x + rand(-14, 14), y + rand(-4, 4), rand(80, 110), 0.28, i * 0.06);
      bolt(p.x + Math.cos(ang) * 14, p.y + Math.sin(ang) * 14, 4, x, y, 2, 0.2);
      if (e && e.vz !== undefined) e.vz = Math.max(e.vz || 0, 320);
    }
    if (a.fx === 'rise') {
      // Gloam Rising: shadow flame comes up out of the floor and rolls outward from him in one wave
      const R = a.aoe, cx = p.x, cy = p.y;
      JobFX.add('pool', { x: cx, y: cy, r: R * 0.3, life: 1, seed: rand(9) });
      swirl({ n: 2, r: 40, life: 0.75 });
      for (let i = 0; i < 4; i++) { const q = rand(TAU); bolt(cx + Math.cos(q) * 20, cy + Math.sin(q) * 20, 2, cx + Math.cos(q) * R * 0.8, cy + Math.sin(q) * R * 0.8, 2, 0.24, 0.05 + i * 0.07); }
      for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; blaze(cx + Math.cos(q) * 22, cy + Math.sin(q) * 22, rand(60, 74), 10, 0.6); }
      emit(0.45, (t, dt) => {
        const r = 26 + (R - 26) * Math.min(1, t / 0.4), n = Math.round(t * 30) % 2 ? 0 : 2;
        for (let i = 0; i < n; i++) { const q = rand(TAU), rr = r + rand(-10, 6); blaze(cx + Math.cos(q) * rr, cy + Math.sin(q) * rr, rand(56, 74) * (1 - t * 0.5), rand(9, 11), rand(0.4, 0.55)); }
      });
      JOB.motes = 0;
    }
    if (a.fx === 'eclipse') {
      // Eclipse: a pool of darkness opens under him, five arms of shadow flame spiral out of it, and then it all
      // goes up at once in a ring at the edge
      const R = a.aoe, cx = p.x, cy = p.y, turn = rand(TAU);
      JobFX.add('pool', { x: cx, y: cy, r: R * 0.45, life: 1.3, seed: rand(9) });
      swirl({ n: 3, r: 56, climb: 44, span: 3.8, spin: 7, w: 3.8, life: 0.9 });
      for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; blaze(cx + Math.cos(q) * 24, cy + Math.sin(q) * 24, rand(96, 120), 11, 0.8); }
      emit(0.55, (t) => {
        const k = Math.min(1, t / 0.5);
        if (Math.round(t * 30) % 3) return;
        for (let arm = 0; arm < 4; arm++) {
          const q = turn + arm / 4 * TAU + k * 2.6, r = 30 + (R - 30) * k;
          blaze(cx + Math.cos(q) * r + rand(-6, 6), cy + Math.sin(q) * r + rand(-4, 4), rand(70, 92), rand(9, 11), rand(0.45, 0.6));
        }
      });
      JobFX.add('emit', { life: 0.75, t: 0, tick: (q) => {
        if (q.done || q.t < 0.6) return; q.done = true;
        for (let i = 0; i < 10; i++) { const qa = i / 10 * TAU, rr = R * rand(0.86, 1.02); blaze(cx + Math.cos(qa) * rr, cy + Math.sin(qa) * rr, rand(86, 116), rand(10, 12), rand(0.5, 0.7)); }
        FX.ring(cx, cy, R * 0.6, R * 1.1, '#7a5cff', 0.4, 10);
        for (let i = 0; i < 7; i++) { const q2 = i / 7 * TAU + rand(-0.2, 0.2); bolt(cx + Math.cos(q2) * 30, cy + Math.sin(q2) * 30, 3, cx + Math.cos(q2) * R, cy + Math.sin(q2) * R, 3, 0.3); }
        for (const e of G.enemies) if (!e.dead && dist(e, p) < R + e.r) { e.kx = (e.kx || 0) + Math.cos(angTo(p, e)) * 420; e.ky = (e.ky || 0) + Math.sin(angTo(p, e)) * 420; }
      } });
      JOB.motes = 0;
    }
    if (a.fx === 'pass') {
      const e = near(p, ang, 200), sh = allies()[0];
      if (e && sh) send(sh, e);
      if (e) FX.slash({ src: { x: e.x + Math.cos(ang) * 50, y: e.y + Math.sin(ang) * 50 }, ang: ang + Math.PI, z: 30, r: 80, ...SLASHES.ML3, a0: -1.2, a1: 1.4 });
    }
    if (a.fx === 'pin') { const e = near(p, ang, 200); if (e) { JobFX.add('pin', { e, life: 0.9 }); allies().forEach((s, i) => send(s, e, 0.06 * i)); } }
    if (a.fx === 'fling') {
      const e = near(p, ang, 200), sh = allies().sort((s1, s2) => dist(e || p, s1) - dist(e || p, s2))[0];
      if (e) {
        const to = sh ? angTo(e, sh) : angTo(e, p), v = sh ? Math.min(900, dist(e, sh) * 5) : 500;
        e.kx = Math.cos(to) * v; e.ky = Math.sin(to) * v;
        if (sh) send(sh, e, 0.16);
      }
    }
    if (a.fx === 'beneath') {
      const e = near(p, ang, 260), x = e ? e.x : p.x + Math.cos(ang) * 130, y = e ? e.y : p.y + Math.sin(ang) * 130, sh = allies()[0];
      for (let i = 0; i < 12; i++) FX.flame(x + rand(-16, 16), y + rand(-8, 8), { h: rand(30, 52), w: 9, life: rand(0.5, 0.8) });
      FX.ring(x, y, 10, 70, '#8a6cff', 0.35, 8);
      if (sh) { sh.x = x - Math.cos(ang) * 20; sh.y = y - Math.sin(ang) * 20; if (sh.rig && sh.rig.warp) sh.rig.warp(sh.x, sh.y); if (e) sh.startWindup(e, 'lunge'); }
      if (e && e.vz !== undefined) e.vz = Math.max(e.vz || 0, 320);
    }
    if (a.fx === 'circle') allies().forEach(s => { const e = G.enemies.filter(q => !q.dead).sort((q1, q2) => dist(s, q1) - dist(s, q2))[0]; if (e) send(s, e); });
    if (a.fx === 'order') {
      const marks = [...JOB.threads.keys()].filter(e => !e.dead), tg = marks.length ? marks : G.enemies.filter(e => !e.dead);
      allies().forEach((s, i) => { const e = tg[i % tg.length]; if (!e) return; send(s, e, 0.05 * i); if (a.twice) send(s, e, 0.5 + 0.05 * i); });
      for (const e of tg) JobFX.add('link', { src: p, e, life: 0.5 });
      for (const e of marks) { FX.burst(e.x, e.y, 8, '#d6c8f0', { z: e.r * 1.4, speed: 200 }); JOB.threads.delete(e); }
    }
  };
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    const r = strike0.call(this, e, dmg, a, isSkill);
    if (r && JOB.on === 'gloam') { JOB.motes = Math.min(moteMax(), JOB.motes + (sunNow() ? 2 : 1)); JOB.moteAt = G.simTime; }
    if (r && JOB.on === 'mourn' && (!isSkill || tal('mLong'))) { const th = JOB.threads.get(e); JOB.threads.set(e, { t: 0, seed: th ? th.seed : rand(9), n: (th ? th.n || 1 : 0) + 1 }); }
    if (r && JOB.on === 'mourn' && a && a.fx === 'pull') { const to = angTo(e, this), v = tal('mTug') && JOB.threads.has(e) ? 520 : 260; e.kx = Math.cos(to) * v; e.ky = Math.sin(to) * v; }
    return r;
  };
  Player.prototype.startAttack = function (a, kind, moving) {
    start0.call(this, a, kind, moving);
    // (what a heavy attack does with the motes: jobs/powers.js)
  };
}
