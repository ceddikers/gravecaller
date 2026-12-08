'use strict';
// Plan 17 section 8 / step 5's leftover: each job's own look for the boss skills' versions (and the plain skills they come
// from, where those still shared one pose for both jobs). Looks only: no damage, timing, reach or movement changes here.
// Loaded after jobs/versions.js. C-rank skills, so only the Gloamblade and the Mourncaller get looks (the user's rule).
//
//   Headsman        Gloamblade: the shadow hand reaches up past the raised blade, then slams flat on the floor beside it
//                   Mourncaller: the scythe swung up behind his head, its hook brought down into the floor and dragged back
//   Stay the Blade  held up: black fire climbs the raised blade / pale threads wind round the raised scythe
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
const VL_COLS = { gloam: ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'], mourn: ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'] };

{
  // ids of their own, so each version can carry its own poses
  HEADSMAN_Q.id = 'QUARTER';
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
    AP.QUARTER = VL_Q[job] ? { G: VL_Q[job].G, S: VL_Q[job].cuts[0].S, F: VL_Q[job].F, lead: 0.03 } : { ...AP.HEADSMAN, lead: 0.03 };
  };
  jobUse(VL.on());

  const P0 = Player.prototype, pose0 = P0.computePose, upd0 = P0.updateAttack, q0 = P0.quarter;

  P0.computePose = function () {
    const a = this.atk;
    if (this.state === 'attack' && a === HEADSMAN_Q && VL_Q[VL.on()]) return this.quarterPose(pose0.call(this));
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
}
