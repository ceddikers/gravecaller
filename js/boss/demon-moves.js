'use strict';
// Vorn's moves (docs/plan/15, section 5), as acts of his body: keys for how he moves, events for what he does to the
// world. Every blow lands through its own warning (DmFx.warn): when its time is up, whatever is in its shape is hit.
// No move names are shown anywhere on screen (the user's rule); the names here are only for the code.
//
// He travels through shadow: he sinks into the floor, a pool of shadow slides to where he'll come out, that shadow
// turns red at its edge, and he rises out of it. Form 1: the pillars' shadows and the hunter's own. Form 2: fewer
// pillars, four swords. Form 3: the red lake, where every reflection is his.

// ---------------------------------------------------------------- helpers

// the way to whoever he aims at, and how far
const dmAng = T => { const q = T.aimAt(); return Math.atan2(q.y - T.y, q.x - T.x); };
const dmFar = T => { const q = T.aimAt(); return Math.hypot(q.x - T.x, q.y - T.y); };
// a point ahead of him (f) and to his right (s), in ground units
const dmFwd = (T, f, s = 0) => ({ x: T.x + Math.cos(T.dir) * f - Math.sin(T.dir) * s, y: T.y + Math.sin(T.dir) * f + Math.cos(T.dir) * s });
// a blow's reach: shorter once the tip of his sword has snapped
const dmReach = (T, r) => r * (T.broke.tip ? 0.8 : 1);
const dmCone = (T, r, span, off = 0) => ({ k: 'cone', x: T.x, y: T.y, ang: T.dir + off, span, r: dmReach(T, r) });
const dmCircle = (p, r) => ({ k: 'circle', x: p.x, y: p.y, r });
const dmLane = (x, y, ang, len, w) => ({ k: 'lane', x, y, ang, len, w });
// how far a lane can run from a point before the hall's wall (and a fallen pillar) stops it
function dmRun(x, y, ang, most, w) {
  let L = dmLane(x, y, ang, Math.min(most, typeof PIT !== 'undefined' && G.boss && G.boss.type === 'demon' ? Math.max(60, pitRay(x, y, ang, 30)) : most), w);
  if (G.boss && G.boss.type === 'demon') L = DmHall.clip(L);
  return L;
}
// where his shadows are: the pillars' in the fight; in his viewer, three made-up ones round the floor
function dmShadows(T) {
  if (T.real && DmHall.pillars.length) return DmHall.shadows();
  const o = T.home;
  return [[-260, -150], [240, -190], [-40, 230]].map(([x, y]) => dmLane(o.x + x, o.y + y, DM_SUN, DM_HALL_K.shadow, DM_HALL_K.shadowW));
}
// the hunter's own shadow (what he aims at): a little way from his feet, the way the moonlight throws it
const dmHisShadow = (T, back = 46) => { const q = T.aimAt(); return { x: q.x + Math.cos(DM_SUN) * back, y: q.y + Math.sin(DM_SUN) * back }; };
// the best place in a shadow to come out near q: the point of the shadow nearest q, but never closer than near
function dmShadowSpot(T, q, near = 150, skip = null) {
  let best = null, bd = 1e9;
  for (const L of dmShadows(T)) {
    if (skip && L.pillar && L.pillar === skip) continue;
    const c = Math.cos(L.ang), n = Math.sin(L.ang), f = clamp((q.x - L.x) * c + (q.y - L.y) * n, L.len * 0.2, L.len * 0.92), p = { x: L.x + c * f, y: L.y + n * f, L };
    const d = Math.hypot(p.x - q.x, p.y - q.y), score = Math.abs(d - near * 1.4);
    if (score < bd) { bd = score; best = p; }
  }
  if (!best) { const a = rand(TAU); best = { x: q.x + Math.cos(a) * near * 1.4, y: q.y + Math.sin(a) * near * 1.4 }; }
  // (never right on top of him)
  const d = Math.hypot(best.x - q.x, best.y - q.y);
  if (d < near) { const a = d > 1 ? Math.atan2(best.y - q.y, best.x - q.x) : rand(TAU); best = { ...best, x: q.x + Math.cos(a) * near, y: q.y + Math.sin(a) * near }; }
  return dmKeep(best);
}
// kept inside the hall (and out of a pillar)
function dmKeep(p) {
  if (G.boss && G.boss.type === 'demon') {
    const q = { x: p.x, y: p.y, r: 30 }; pitClamp(q, 40);
    for (const P of DmHall.pillars) P.push(q, true);
    return { ...p, x: q.x, y: q.y };
  }
  return p;
}
// he comes out somewhere else: his base moves there, and his feet with him (he is out of sight when this happens)
function dmMoveTo(T, p, face) {
  T.base = { x: p.x, y: p.y }; T.x = p.x; T.y = p.y; T.lx = p.x; T.ly = p.y;
  if (face !== undefined) { T.dir = face; T.ang = face; }
  T.rig.reset(p.x, p.y, T.dir);
}
const dmFaceTo = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
// sound, only in the fight
const dmSnd = (T, s, v) => { if (T.real && typeof Sfx !== 'undefined') Sfx.play(s, v); };
const dmShake = (T, k, t) => { if (T.real) Cam.shake(k, t); };

// ---------------------------------------------------------------- poses

const DMP = {
  // the sword drawn back high over his right shoulder, weight back
  high: { crouch: 2, lean: -0.04, twist: -0.28, hR: { f: 0, s: 15, u: 10 }, wy: 2.1, wp: 0.7, hL: { f: 6, s: -12, u: -22 }, head: 0.04 },
  // and the cut across, from his right to his left, ending low and wide
  across: { crouch: 4, lean: 0.16, twist: 0.42, hR: { f: 20, s: -9, u: -6 }, wy: -1.2, wp: -0.15, hL: { f: -2, s: -15, u: -18 }, head: 0.06 },
  // low at his right side, the point near the floor, ready to rise
  low: { crouch: 6, lean: 0.12, twist: -0.2, hR: { f: 8, s: 16, u: -28 }, wy: 0.6, wp: -1.05 },
  // the rising cut, finished: blade high and to his left
  rise: { crouch: 0, lean: -0.08, twist: 0.3, hR: { f: 12, s: -3, u: 16 }, wy: -0.5, wp: 1.25, head: -0.06 },
  // level, all the way forward, long stance
  lunge: { stand: [[-12, 7.4], [12, -6.4]], crouch: 8, lean: 0.34, twist: 0.06, hR: { f: 28, s: 3, u: -2 }, wy: 0, wp: 0.02, hL: { f: 6, s: -14, u: -14 }, head: 0.04 },
  // crouched low, sunk into the floor
  sunk: { crouch: 12, lean: 0.3, head: 0.2, hR: { f: 6, s: 14, u: -30 }, wp: -1.2 },
};
// the four arms raised one at a time: which arm, its raised pose and its cut
const DM_ARM = {
  bR: { up: { bR: { f: -2, s: 18, u: 32 }, xy: 0.5, xp: 1.4 }, cut: { bR: { f: 16, s: 4, u: -6 }, xy: -0.4, xp: -0.5 } },
  bL: { up: { bL: { f: -2, s: -18, u: 32 }, yy: -0.5, yp: 1.4 }, cut: { bL: { f: 16, s: -4, u: -6 }, yy: 0.4, yp: -0.5 } },
  hR: { up: { hR: { f: 2, s: 15, u: 12 }, wy: 1.9, wp: 0.9 }, cut: { hR: { f: 22, s: -6, u: -8 }, wy: -0.9, wp: -0.2 } },
  hL: { up: { hL: { f: 2, s: -15, u: 12 }, vy: -1.9, vp: 0.9 }, cut: { hL: { f: 22, s: 6, u: -8 }, vy: 0.9, vp: -0.2 } },
};

// ---------------------------------------------------------------- the moves

const DM_MOVES = {
  // ======================================================== form 1: one sword

  // Idle Cut: a flick one-handed without looking, a thin crescent in front. Blue: it can be countered
  idle: {
    form: 1, dur: 1.35, blue: [0.32, 0.6],
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.32, p: { turn: 0.7, tilt: 0.1, head: 0.02, hR: { f: 6, s: 17, u: -12 }, wy: 1.5, wp: -0.1, twist: -0.18, shrug: 0.4 } },
      { t: 0.6, p: { ...DMP.across, turn: 0.55, crouch: 2 } },
      { t: 0.75, p: { hR: { f: 18, s: -12, u: -10 }, wy: -1.5, wp: -0.4 } },
      { t: 1.35, p: { form: true } },
    ],
    ev: [
      [0.06, T => T.fx.warn(dmCone(T, 190, 2.1), 0.54, 'idle', { col: 'blue' })],
      [0.58, T => { T.fx.slash(T.x, T.y, 46, T.dir + 1.05, T.dir - 1.05, dmReach(T, 170), { w: 16, life: 0.4 }); dmSnd(T, 'dmCut'); }],
    ],
  },
  // Shadow Step: into the floor, a pool slides to a pillar's shadow, that shadow reddens, and he rises with a cut
  step: {
    form: 1, dur: 2.1,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.32, p: { ...DMP.sunk, sink: 0.4 } },
      { t: 0.5, p: { ...DMP.sunk, sink: 1 } },
      { t: 1.02, p: { ...DMP.low, sink: 1 } },
      { t: 1.18, p: { ...DMP.low, sink: 0 } },
      { t: 1.32, p: { ...DMP.rise } },
      { t: 2.1, p: { form: true } },
    ],
    ev: [
      [0.02, T => { const q = T.aimAt(); T.dest = dmShadowSpot(T, q, 120); dmSnd(T, 'dmSink'); }],
      [0.4, T => { T.fx.pool(T.x, T.y, T.dest.x, T.dest.y, 0.6 * (T.slowPools || 1), 0.4, 0.4); }],
      [0.6, T => { const d = T.dest; T.fx.warn(dmCircle(d, 128), 0.66, 'rise'); }],
      [1.05, T => dmMoveTo(T, T.dest, dmFaceTo(T.dest, T.aimAt()))],
      [1.24, T => { T.fx.burst(T.x, T.y, 20, 22); T.fx.slash(T.x, T.y, 30, T.dir + 1.3, T.dir - 1.0, 128, { w: 20, life: 0.45, tilt: 40 }); dmSnd(T, 'dmRise'); dmShake(T, 3, 0.15); }],
    ],
  },
  // Behind You: the hunter's own shadow reddens and stretches; he rises out of it at the hunter's back
  behind: {
    form: 1, dur: 2.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.28, p: { ...DMP.sunk, sink: 0.5 } },
      { t: 0.45, p: { ...DMP.sunk, sink: 1 } },
      { t: 1.0, p: { ...DMP.high, sink: 1 } },
      { t: 1.12, p: { ...DMP.high, sink: 0 } },
      { t: 1.25, p: { ...DMP.across } },
      { t: 2.0, p: { form: true } },
    ],
    ev: [
      [0.08, T => { T.fx.shade(() => ({ k: 'circle', ...dmHisShadow(T), r: 34 }), 0.75, { stretch: 0.7 }); dmSnd(T, 'dmSink'); }],
      // where he'll come out is locked here: his back, the side his shadow is on
      [0.56, T => { const q = T.aimAt(), s = dmHisShadow(T, 70); T.dest = dmKeep(s); T.fx.warn([dmCircle(s, 96), dmCone({ x: s.x, y: s.y, dir: dmFaceTo(s, q), broke: T.broke }, 150, 1.5)], 0.6, 'back'); }],
      [1.04, T => dmMoveTo(T, T.dest, dmFaceTo(T.dest, T.aimAt()))],
      [1.16, T => { T.fx.burst(T.x, T.y, 30, 18); T.fx.slash(T.x, T.y, 46, T.dir + 1.1, T.dir - 1.1, 140, { w: 20, life: 0.42 }); dmSnd(T, 'dmRise'); dmSnd(T, 'dmCut'); }],
    ],
  },
  // Passing Line: he walks straight past the hunter, close by his side; a moment later a cut opens along the whole path
  line: {
    form: 1, dur: 2.5,
    keys: [
      { t: 0, p: { form: true, f: 0 } },
      { t: 0.25, p: { ...DM_IDLE, crouch: 1, lean: 0.06, head: 0, turn: 0, f: 20 } },
      { t: 1.05, p: { ...DM_IDLE, crouch: 1, lean: 0.06, f: 'far', hR: { f: -2, s: 14, u: -24 }, wy: 2.6, wp: -0.6 } },
      { t: 1.25, p: { f: 'far2', hR: { f: 6, s: 16, u: -22 }, wy: 0.6, wp: -0.8 } },
      { t: 2.5, p: { form: true, f: 'far2' } },
    ],
    walk: true,
    ev: [
      [0.0, T => {
        // the path: from where he is, past the hunter on his near side, on until well past him
        const q = T.aimAt(), d = Math.hypot(q.x - T.x, q.y - T.y), side = 46, len = Math.min(900, d + 230);
        T.dir = dmFaceTo(T, q) + Math.atan2(side, Math.max(80, d));
        const L = dmRun(T.x, T.y, T.dir, len, 64);
        T.far = L.len / AU * 0.92; T.far2 = L.len / AU; T.path = L; T.full = null;
        T.fx.warn(L, 1.75, 'line');
      }],
      [0.1, T => { const L = T.path; T.fx.line(L.x, L.y, L.x + Math.cos(L.ang) * L.len, L.y + Math.sin(L.ang) * L.len, 40, { hang: 1.65, grow: 1.0 }); dmSnd(T, 'dmDraw'); }],
      [1.75, T => { dmSnd(T, 'dmLine'); dmShake(T, 4, 0.2); }],
    ],
  },
  // Blood Flick: he flicks the blood off his blade; drops land in a scatter and burst a moment later
  flick: {
    form: 1, dur: 2.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { hR: { f: 8, s: 17, u: 2 }, wy: 1.2, wp: 0.6, twist: -0.2, turn: 0.2, shrug: 0.6 } },
      { t: 0.52, p: { hR: { f: 20, s: -2, u: -18 }, wy: -0.6, wp: -0.9, twist: 0.2, turn: 0.1 } },
      { t: 0.9, p: { hR: { f: 10, s: 14, u: -24 }, wy: 0.6, wp: -0.8 }, mood: 'grin' },
      { t: 2.2, p: { form: true } },
    ],
    ev: [
      [0.5, T => {
        const q = T.aimAt(), tip = T.tip('R'), n = T.form >= 2 ? 9 : 7;
        for (let i = 0; i < n; i++) {
          const a = dmFaceTo(T, q) + (i - (n - 1) / 2) * 0.22 + rand(-0.06, 0.06), d = Math.min(560, Math.hypot(q.x - T.x, q.y - T.y)) * rand(0.55, 1.25), p = dmKeep({ x: T.x + Math.cos(a) * d, y: T.y + Math.sin(a) * d });
          T.fx.drop(tip, p.x, p.y, 0.3 + i * 0.03, 1.2, 62, 'blood');
        }
        // and one right where he stands
        const p = dmKeep({ x: q.x + rand(-20, 20), y: q.y + rand(-20, 20) }); T.fx.drop(tip, p.x, p.y, 0.4, 1.2, 62, 'blood');
        dmSnd(T, 'dmFlick');
      }],
    ],
  },
  // Thrown Blade: throws the sword far into the floor, steps into its shadow, and rises from it with a wide spin
  throw: {
    form: 1, dur: 3.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.45, p: { crouch: 2, lean: -0.1, twist: -0.4, hR: { f: -4, s: 14, u: 14 }, wy: 2.4, wp: 0.3, hL: { f: 14, s: -8, u: -4 }, head: 0 } },
      { t: 0.62, p: { crouch: 4, lean: 0.24, twist: 0.4, hR: { f: 24, s: -4, u: 4 }, wy: 0, wp: 0, hL: { f: -2, s: -14, u: -20 } } },
      { t: 0.95, p: { ...DMP.sunk, sink: 0.2, hR: { f: 6, s: 13, u: -26 } } },
      { t: 1.2, p: { ...DMP.sunk, sink: 1 } },
      { t: 2.2, p: { ...DMP.sunk, sink: 1 } },
      { t: 2.34, p: { crouch: 3, sink: 0, spin: 0, hR: { f: 6, s: 24, u: -4 }, wy: 1.57, wp: -0.1, hL: { f: 4, s: -22, u: -6 } } },
      { t: 2.62, p: { spin: TAU, crouch: 3 } },
      { t: 3.4, p: { form: true, spin: TAU } },
    ],
    ev: [
      [0.62, T => {
        const q = T.aimAt(), a = dmFaceTo(T, q), d = clamp(Math.hypot(q.x - T.x, q.y - T.y) + 60, 260, 640), L = dmRun(T.x, T.y, a, d, 50);
        T.dest = dmKeep({ x: T.x + Math.cos(a) * L.len, y: T.y + Math.sin(a) * L.len }); T.noSword = true;
        T.thrown = T.fx.blade(T.dest.x, T.dest.y, a, { life: 2.3, len: 56 });
        T.fx.warn(dmLane(T.x, T.y, a, L.len, 40), 0.16, 'throwing');
        dmSnd(T, 'dmThrow');
      }],
      [0.78, T => { T.fx.spark({ ...T.dest, u: 4 }, 12); T.fx.ring(T.dest.x, T.dest.y, 4, 60, 0.35); dmSnd(T, 'dmStick'); }],
      [1.0, T => T.fx.pool(T.x, T.y, T.dest.x, T.dest.y, 0.7 * (T.slowPools || 1), 0.6, 0.6)],
      [1.45, T => T.fx.warn(dmCircle(T.dest, 190), 0.92, 'spin')],
      [2.2, T => { dmMoveTo(T, T.dest, dmFaceTo(T.dest, T.aimAt())); T.noSword = false; T.thrown = null; T.fx.blades = []; }],
      [2.37, T => { T.fx.burst(T.x, T.y, 20, 24); T.fx.slash(T.x, T.y, 40, T.dir, T.dir + TAU * 0.98, 180, { w: 24, life: 0.5, sweep: 0.26 }); dmSnd(T, 'dmSpin'); dmShake(T, 4, 0.2); }],
    ],
  },
  // Bind: he lunges straight in, blade level. Caught on it, the hunter is in a clash (the boss runs it)
  bind: {
    form: 1, dur: 1.7, clash: 'bind',
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.45, p: { crouch: 6, lean: 0.1, twist: -0.1, hR: { f: 6, s: 10, u: -6 }, wy: 0.1, wp: 0.02, hL: { f: 4, s: -12, u: -10 }, head: 0.08 }, mood: 'grin' },
      { t: 0.6, p: { ...DMP.lunge, f: 'far' } },
      { t: 0.75, p: { f: 'far' } },
      { t: 1.7, p: { form: true, f: 'far' } },
    ],
    ev: [
      [0.0, T => { const q = T.aimAt(), d = Math.hypot(q.x - T.x, q.y - T.y); T.dir = dmFaceTo(T, q); const L = dmRun(T.x, T.y, T.dir, clamp(d + 40, 120, 420), 70); T.lunge = L; T.far = Math.max(0, L.len - 70) / AU; T.full = null; T.fx.warn(L, 0.6, 'bind', { col: 'grab' }); }],
      [0.58, T => dmSnd(T, 'dmLunge')],
    ],
  },
  // what he answers someone greedy with: he catches the blade bare-handed and kicks them away
  catch: {
    dur: 1.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.18, p: { hL: { f: 18, s: -2, u: 4 }, lean: -0.06, crouch: 2, head: -0.04 }, mood: 'grin' },
      { t: 0.42, p: { hL: { f: 14, s: -4, u: 0 }, lean: -0.16, legs: [[16, 6, -16], [-4, -6, -38]], crouch: 4 } },
      { t: 0.6, p: { legs: null, lean: 0.04 } },
      { t: 1.2, p: { form: true } },
    ],
    ev: [
      [0.02, T => { T.dir = dmAng(T); T.fx.warn(dmCone(T, 150, 1.6), 0.4, 'kick'); }],
      [0.42, T => { T.fx.ring(T.x, T.y, 10, 120, 0.3, 'pale'); dmSnd(T, 'dmKick'); }],
    ],
  },

  // ======================================================== the transformation (65%)
  change: {
    form: 1, dur: 4.6, staged: true,
    keys: [
      { t: 0, p: { form: true } },
      // he stops and laughs, head back
      { t: 0.5, p: { ...DM_IDLE, head: -0.22, tilt: 0.12, shrug: 1.2, crouch: 0 }, mood: 'grin' },
      { t: 1.2, p: { head: -0.3, shrug: 0.6, hot: 0.4 } },
      // he folds forward as his skin cracks
      { t: 1.7, p: { crouch: 7, lean: 0.4, head: 0.3, shrug: 1.6, hot: 1, hR: { f: 6, s: 12, u: -28 }, hL: { f: 8, s: -10, u: -20 } } },
      { t: 2.1, p: { grow: 0.12, wing: 0.1 } },
      // the arms tear out of his back and the wings open; he straightens
      { t: 2.9, p: { crouch: 2, lean: -0.1, head: -0.12, shrug: 0.6, grow: 1, wing: 1, spread: 1.1, bR: { f: -4, s: 30, u: 22 }, bL: { f: -4, s: -30, u: 22 }, xy: 1.5, xp: 0.8, yy: -1.5, yp: 0.8, hot: 1 } },
      // the back hands reach down into his shadow and draw two more swords
      { t: 3.4, p: { bR: { f: 4, s: 20, u: -20 }, bL: { f: 4, s: -20, u: -20 }, xy: 0.6, xp: -1.2, yy: -0.6, yp: -1.2, crouch: 4, spread: 0.6 } },
      { t: 3.9, p: { ...DM_IDLE2, hot: 0.6, spread: 0.9 } },
      { t: 4.6, p: { ...DM_IDLE2, hot: 0.2 } },
    ],
    ev: [
      [0.4, T => dmSnd(T, 'dmLaugh')],
      [1.6, T => { T.form = 2; T.full = null; T.fx.burst(T.x, T.y, 60, 20); dmSnd(T, 'dmCrack'); }],
      [2.2, T => { const J = T.rig.J; if (J && J.chest) T.fx.burst(J.chest.x, J.chest.y, J.chest.u, 30, 1.2); dmSnd(T, 'dmTear'); }],
      [2.85, T => { T.fx.ring(T.x, T.y, 30, 700, 0.9); T.fx.ring(T.x, T.y, 10, 420, 0.7, 'pale'); dmShake(T, 9, 0.6); dmSnd(T, 'dmWave'); if (T.real) { DmHall.cracked = 1; Sfx.play('dmGlass'); } }],
      [3.4, T => { T.fx.burst(T.x, T.y, 4, 26); dmSnd(T, 'dmDraw'); }],
    ],
  },

  // ======================================================== form 2: four swords

  // Four Cuts: one arm raised at a time, each showing which way it cuts; an X, then a +. The last can be countered
  four: {
    form: 2, dur: 2.9, blue: [2.05, 2.32],
    keys: (() => {
      const K = [{ t: 0, p: { form: true } }], order = ['bR', 'bL', 'hR', 'hL'], at = [0.55, 0.95, 1.6, 2.0];
      order.forEach((a, i) => { K.push({ t: at[i] - 0.32, p: { ...DM_ARM[a].up, crouch: 2 } }); K.push({ t: at[i] + 0.02, p: { ...DM_ARM[a].cut, crouch: 4, lean: 0.12 } }); });
      K.push({ t: 2.9, p: { form: true } });
      return K;
    })(),
    ev: [
      ...[[0.55, 0.785, 'bR'], [0.95, -0.785, 'bL'], [1.6, 0, 'hR'], [2.0, Math.PI / 2, 'hL']].map(([t, a, arm], i) => [t - 0.52, T => {
        // (a broken back arm makes no cut)
        if ((T.broke.limp || '').includes(arm[1]) && arm[0] === 'b') return;
        const g = T.dir + a, L = dmReach(T, 300);
        T.fx.warn(dmLane(T.x - Math.cos(g) * L, T.y - Math.sin(g) * L, g, L * 2, 54), 0.52, 'four', { col: i === 3 ? 'blue' : 'red' });
      }]),
      ...[[0.55, 0.785], [0.95, -0.785], [1.6, 0], [2.0, Math.PI / 2]].map(([t, a]) => [t, T => { const g = T.dir + a, L = dmReach(T, 300); T.fx.line(T.x - Math.cos(g) * L, T.y - Math.sin(g) * L, T.x + Math.cos(g) * L, T.y + Math.sin(g) * L, 44, { grow: 0.08 }); dmSnd(T, 'dmCut'); }]),
    ],
  },
  // Wheel: crouched with all four blades out, he rolls across the floor like a bladed wheel, and off a wall once
  wheel: {
    form: 2, dur: 3.2,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.75, p: { crouch: 14, lean: 0.5, head: 0.3, hR: { f: 8, s: 22, u: -10 }, wy: 1.57, wp: 0, hL: { f: 8, s: -22, u: -10 }, vy: -1.57, vp: 0, bR: { f: -6, s: 26, u: 8 }, bL: { f: -6, s: -26, u: 8 }, xy: 1.57, xp: 0.3, yy: -1.57, yp: 0.3, spread: 0.1, spin: 0 } },
      { t: 0.8, p: { f: 0, spin: 0 } },
      { t: 2.5, p: { f: 0, spin: TAU * 6 } },
      { t: 3.2, p: { form: true, spin: TAU * 6 } },
    ],
    ev: [
      [0.0, T => { T.dir = dmAng(T); const L = dmRun(T.x, T.y, T.dir, 900, 92); T.lanes = [L]; T.fx.warn(L, 0.8, 'wheel'); }],
      [0.8, T => { T.roll = { L: T.lanes[0], t: 0, speed: 1100, n: 0 }; T.trailOn = true; dmSnd(T, 'dmWheel'); }],
    ],
    // (the rolling itself is worked out each step: along the lane, then the bounce)
    step(T, dt) {
      const R = T.roll;
      if (!R) return;
      R.t += dt;
      const f = Math.min(R.L.len, R.t * R.speed);
      T.base = { x: R.L.x + Math.cos(R.L.ang) * f, y: R.L.y + Math.sin(R.L.ang) * f };
      if (Math.random() < dt * 30) T.fx.spark({ x: T.x, y: T.y, u: 2 }, 2, 0.6);
      if (f >= R.L.len) {
        T.fx.ring(T.x, T.y, 10, 120, 0.35); dmShake(T, 4, 0.2); dmSnd(T, 'dmBounce');
        if (R.n === 0) {
          // off the wall, back toward where the hunter is now
          const q = T.aimAt(), a = dmFaceTo(T.base, q) + rand(-0.15, 0.15), L = dmRun(T.base.x, T.base.y, a, 900, 92);
          T.fx.warn(L, 0.45, 'wheel'); T.roll = { L, t: -0.45, speed: 1250, n: 1 };
        } else { T.roll = null; T.trailOn = false; }
      }
    },
  },
  // Pillar Cut: he steps through to a pillar and cuts through it; it falls in a line, and its shadow is gone for good
  pillar: {
    form: 2, dur: 3.0,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.3, p: { ...DMP.sunk, sink: 1 } },
      { t: 0.8, p: { ...DMP.sunk, sink: 1 } },
      { t: 0.95, p: { ...DM_IDLE2, sink: 0, twist: -0.4, hR: { f: 0, s: 18, u: 6 }, wy: 2.2, wp: 0.3, hL: { f: 0, s: -18, u: 6 }, vy: 2.0, vp: 0.3, bR: { f: -2, s: 24, u: 16 }, xy: 1.9, xp: 0.5, bL: { f: 2, s: -18, u: 14 }, yy: 1.2, yp: 0.5 } },
      { t: 1.55, p: { twist: -0.5, crouch: 3 } },
      { t: 1.75, p: { twist: 0.5, crouch: 6, lean: 0.2, hR: { f: 20, s: -12, u: -4 }, wy: -1.4, wp: -0.1, hL: { f: 18, s: -18, u: -4 }, vy: -1.5, vp: -0.1, bR: { f: 10, s: 6, u: 4 }, xy: -1, xp: 0, bL: { f: 8, s: -22, u: 4 }, yy: -1.6, yp: 0 } },
      { t: 3.0, p: { form: true } },
    ],
    ev: [
      [0.0, T => {
        // the standing pillar nearest the hunter; he comes out on its far side from him, and it falls toward him
        const q = T.aimAt(), P = T.real ? DmHall.nearest(q) : null;
        if (!P) { T.pil = null; T.dest = dmShadowSpot(T, q, 200); return; }
        const a = dmFaceTo(P, q);
        T.pil = P; T.dest = dmKeep({ x: P.x - Math.cos(a) * 62, y: P.y - Math.sin(a) * 62 }); T.fa = a;
        T.fx.pool(T.x, T.y, T.dest.x, T.dest.y, 0.5, 0.3, 0.3);
        dmSnd(T, 'dmSink');
      }],
      [0.82, T => dmMoveTo(T, T.dest, T.pil ? T.fa : dmFaceTo(T.dest, T.aimAt()))],
      [0.9, T => { if (T.pil) T.fx.warn({ ...T.pil.lying(), ang: T.fa, w: 96 }, 1.75 - 0.9 + 0.8, 'fall'); else T.fx.warn(dmCone(T, 200, 2), 0.85, 'four'); }],
      [1.75, T => { T.fx.slash(T.x, T.y, 50, T.dir + 1.4, T.dir - 1.4, 110, { w: 26, life: 0.4 }); dmSnd(T, 'dmCut'); if (T.pil) { T.fx.spark({ x: T.pil.x, y: T.pil.y, u: 50 }, 20); dmSnd(T, 'dmStone'); } }],
      [1.8, T => { if (T.pil) T.pil.fall(T.fa); }],
      [2.6, T => { if (T.pil) { const L = T.pil.lying(); T.fx.ring(L.x + Math.cos(L.ang) * L.len * 0.6, L.y + Math.sin(L.ang) * L.len * 0.6, 20, 200, 0.6, 'pale'); dmShake(T, 8, 0.4); dmSnd(T, 'dmFall'); } }],
    ],
  },
  // Split: into his shadow, and up as three of him round the hunter; each cuts once, one after another. Only the real one
  // has a shadow
  split: {
    form: 2, dur: 3.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMP.sunk, sink: 1 } },
      { t: 0.7, p: { ...DMP.sunk, sink: 1 } },
      { t: 0.9, p: { ...DM_IDLE2, sink: 0, ...DMP.high, bR: { f: -2, s: 22, u: 24 }, xy: 1.2, xp: 1.2, bL: { f: -2, s: -22, u: 24 }, yy: -1.2, yp: 1.2 } },
      { t: 1.45, p: { ...DMP.across } }, { t: 1.6, p: { ...DMP.high } },
      { t: 1.95, p: { ...DMP.across } }, { t: 2.1, p: { ...DMP.high } },
      { t: 2.45, p: { ...DMP.across } },
      { t: 3.6, p: { form: true } },
    ],
    ev: [
      [0.05, T => {
        const q = T.aimAt(), a0 = rand(TAU), real = Math.floor(rand(3));
        T.spots = [0, 1, 2].map(i => dmKeep({ x: q.x + Math.cos(a0 + i * 2.1) * 170, y: q.y + Math.sin(a0 + i * 2.1) * 170 }));
        T.real3 = real; dmSnd(T, 'dmSink');
      }],
      [0.72, T => {
        const q = T.aimAt();
        dmMoveTo(T, T.spots[T.real3], dmFaceTo(T.spots[T.real3], q));
        T.fx.copies = T.spots.filter((_, i) => i !== T.real3).map(p => ({ x: p.x, y: p.y, t: 0, life: 2.0, turn: angDiff(T.dir, dmFaceTo(p, q)) }));
        for (const p of T.spots) T.fx.burst(p.x, p.y, 20, 14);
        dmSnd(T, 'dmRise');
      }],
      // each cuts in turn: the order is random, and the real one is somewhere in it
      ...[0, 1, 2].map(i => [0.95 + i * 0.5, T => {
        const p = T.spots[(T.real3 + 1 + i) % 3], q = T.aimAt();
        T.fx.warn({ k: 'cone', x: p.x, y: p.y, ang: dmFaceTo(p, q), span: 1.5, r: 190 }, 0.5, 'copy', { from: p });
        T.cutAt = T.cutAt || []; T.cutAt[i] = { p, a: dmFaceTo(p, q) };
      }]),
      ...[0, 1, 2].map(i => [1.45 + i * 0.5, T => { const c = T.cutAt[i]; T.fx.slash(c.p.x, c.p.y, 46, c.a + 0.75, c.a - 0.75, 170, { w: 18, life: 0.4 }); dmSnd(T, 'dmCut'); }]),
      [2.75, T => { for (const c of T.fx.copies) { T.fx.burst(c.x, c.y, 40, 20); } T.fx.copies = []; dmSnd(T, 'dmPop'); }],
    ],
  },
  // Four-Sword Bind: all four swords forward, and a longer, harder clash
  bind4: {
    form: 2, dur: 1.8, clash: 'bind4',
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.55, p: { crouch: 6, lean: 0.06, hR: { f: 8, s: 8, u: -6 }, wy: 0.15, wp: 0, hL: { f: 8, s: -8, u: -6 }, vy: -0.15, vp: 0, bR: { f: 2, s: 18, u: 10 }, xy: 0.35, xp: 0.1, bL: { f: 2, s: -18, u: 10 }, yy: -0.35, yp: 0.1, spread: 0.3 }, mood: 'grin' },
      { t: 0.7, p: { ...DMP.lunge, hL: { f: 26, s: -4, u: -2 }, vy: 0, vp: 0.02, bR: { f: 16, s: 10, u: 8 }, xy: 0.1, xp: 0, bL: { f: 16, s: -10, u: 8 }, yy: -0.1, yp: 0, f: 'far' } },
      { t: 0.85, p: { f: 'far' } },
      { t: 1.8, p: { form: true, f: 'far' } },
    ],
    ev: [
      [0.0, T => { const q = T.aimAt(), d = Math.hypot(q.x - T.x, q.y - T.y); T.dir = dmFaceTo(T, q); const L = dmRun(T.x, T.y, T.dir, clamp(d + 40, 120, 460), 96); T.lunge = L; T.far = Math.max(0, L.len - 80) / AU; T.full = null; T.fx.warn(L, 0.7, 'bind4', { col: 'grab' }); }],
      [0.68, T => dmSnd(T, 'dmLunge')],
    ],
  },
  // Embrace: the back arms spread wide, and close on the hunter; the front pair draw back to stab (the boss holds him)
  embrace: {
    form: 2, dur: 1.9, hold: 'embrace',
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.9, p: { crouch: 4, lean: 0.1, bR: { f: 4, s: 36, u: 14 }, bL: { f: 4, s: -36, u: 14 }, xy: 1.4, xp: 0.2, yy: -1.4, yp: 0.2, spread: 1.1, hR: { f: -2, s: 14, u: -10 }, hL: { f: -2, s: -14, u: -10 }, wy: 0.2, wp: 0, vy: -0.2, vp: 0 }, mood: 'grin' },
      { t: 1.05, p: { lean: 0.24, f: 22, bR: { f: 26, s: 6, u: 4 }, bL: { f: 26, s: -6, u: 4 }, xy: -1.2, xp: 0, yy: 1.2, yp: 0, spread: 0.6 } },
      { t: 1.9, p: { form: true, f: 22 } },
    ],
    ev: [
      [0.0, T => { T.dir = dmAng(T); T.fx.warn(dmCone(T, 170, 1.5), 0.95, 'grab', { col: 'grab' }); }],
      [0.95, T => dmSnd(T, 'dmGrab')],
    ],
  },
  // what the hunter sees once held: the front swords drawn back, then driven in (the boss cuts it short if he breaks free)
  hold: {
    form: 2, dur: 2.6,
    keys: [
      { t: 0, p: { form: true, lean: 0.2, bR: { f: 24, s: 6, u: 4 }, bL: { f: 24, s: -6, u: 4 }, xy: -1.2, xp: 0, yy: 1.2, yp: 0, f: 22 } },
      { t: 1.6, p: { hR: { f: -6, s: 12, u: 4 }, wy: 0, wp: 0.1, hL: { f: -6, s: -12, u: 4 }, vy: 0, vp: 0.1, twist: 0, crouch: 3 }, mood: 'grin' },
      { t: 1.85, p: { hR: { f: 24, s: 3, u: 0 }, hL: { f: 24, s: -3, u: 0 }, lean: 0.3 } },
      { t: 2.6, p: { form: true, f: 22 } },
    ],
  },
  // Shadow Rain: all four swords into his own shadow; blades come up out of every pillar's shadow, one after another
  rain: {
    form: 2, dur: 3.8,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.5, p: { crouch: 2, lean: -0.1, hR: { f: 4, s: 10, u: 16 }, wy: 0, wp: 1.4, hL: { f: 4, s: -10, u: 16 }, vy: 0, vp: 1.4, bR: { f: 2, s: 20, u: 26 }, xy: 0.3, xp: 1.4, bL: { f: 2, s: -20, u: 26 }, yy: -0.3, yp: 1.4, head: -0.1 } },
      { t: 0.75, p: { crouch: 12, lean: 0.4, head: 0.2, hR: { f: 10, s: 6, u: -26 }, wy: 0, wp: -1.5, hL: { f: 10, s: -6, u: -26 }, vy: 0, vp: -1.5, bR: { f: 10, s: 14, u: -20 }, xy: 0.2, xp: -1.5, bL: { f: 10, s: -14, u: -20 }, yy: -0.2, yp: -1.5 } },
      { t: 3.2, p: { crouch: 12, lean: 0.4 } },
      { t: 3.8, p: { form: true } },
    ],
    ev: [
      [0.75, T => { T.fx.ring(T.x, T.y, 10, 160, 0.5); T.fx.burst(T.x, T.y, 4, 20); dmShake(T, 5, 0.25); dmSnd(T, 'dmStab'); }],
      [0.8, T => {
        const S = dmShadows(T), q = T.aimAt();
        // nearest the hunter first
        S.sort((a, b) => dist(DmHall.inShadow(a, 0.5), q) - dist(DmHall.inShadow(b, 0.5), q));
        S.forEach((L, i) => {
          T.fx.warnLater(i * 0.32, { ...L, w: L.w + 12 }, 0.9, 'rain');
          T.fx.after(i * 0.32 + 0.9, () => { for (let k = 0; k < 5; k++) { const p = DmHall.inShadow(L, 0.15 + k * 0.19); T.fx.blade(p.x + rand(-10, 10), p.y + rand(-10, 10), L.ang, { rise: 0.12, life: 0.7, len: 50 }); } dmSnd(T, 'dmRain'); });
        });
        // (in the domain, or with every pillar down, the blades come from his own shadow round the hunter)
        if (!S.length) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rand(0.4), p = { x: q.x + Math.cos(a) * 90, y: q.y + Math.sin(a) * 90 }; T.fx.warnLater(i * 0.3, dmCircle(p, 80), 0.9, 'rain'); }
      }],
    ],
  },

  // ======================================================== the domain (30%)
  domain: {
    form: 2, dur: 4.8, staged: true,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.8, p: { crouch: 0, lean: -0.16, head: -0.2, hR: { f: 2, s: 10, u: 18 }, wy: 0, wp: 1.5, hL: { f: 2, s: -10, u: 18 }, vy: 0, vp: 1.5, bR: { f: 0, s: 18, u: 30 }, xy: 0.2, xp: 1.5, bL: { f: 0, s: -18, u: 30 }, yy: -0.2, yp: 1.5, spread: 1.2, hot: 1 }, mood: 'grin' },
      { t: 1.2, p: { crouch: 14, lean: 0.5, head: 0.3, hR: { f: 12, s: 6, u: -30 }, wp: -1.55, hL: { f: 12, s: -6, u: -30 }, vp: -1.55, bR: { f: 12, s: 12, u: -26 }, xp: -1.55, bL: { f: 12, s: -12, u: -26 }, yp: -1.55, spread: 0.4 } },
      { t: 3.0, p: { crouch: 13, lean: 0.48 } },
      { t: 3.6, p: { ...DM_IDLE3, hot: 0.8 } },
      { t: 4.8, p: { ...DM_IDLE3 } },
    ],
    ev: [
      [1.2, T => { T.fx.ring(T.x, T.y, 10, 300, 0.6); dmShake(T, 8, 0.5); dmSnd(T, 'dmStab'); }],
      [1.4, T => { if (T.real) { DmHall.domainTo = 1; Sfx.play('dmFlood'); } for (let i = 0; i < 8; i++) T.fx.ring(T.x, T.y, 20 + i * 30, 900, 1.6 + i * 0.1); }],
      [3.0, T => { T.form = 3; T.full = null; dmSnd(T, 'dmBell'); }],
    ],
  },

  // ======================================================== form 3: the domain

  // Time Stop: the world goes grey and still; he walks round the hunter leaving red cuts hanging in the air. Then time
  // comes back and they all cut at once. The hunter can still move, at a quarter of his speed: find the gap
  stop: {
    form: 3, dur: 5.0, stop: [0.4, 3.6],
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.4, p: { ...DM_IDLE3, head: 0.2 } },
      { t: 3.4, p: { ...DM_IDLE3 } },
      { t: 3.6, p: { ...DMP.across, ...DM_IDLE3, hR: { f: 20, s: -9, u: -6 }, wy: -1.2, wp: -0.15 } },
      { t: 5.0, p: { form: true } },
    ],
    ev: [
      [0.3, T => dmSnd(T, 'dmStop')],
      // each cut: a line through near the hunter, at its own angle; one gap is left between them
      ...[0, 1, 2, 3, 4, 5].map(i => [0.7 + i * 0.45, T => {
        const q = T.aimAt();
        if (!T.stopA) T.stopA = rand(TAU);
        const a = T.stopA + i * 0.52, off = (i - 2.5) * 52 + (i >= 3 ? 70 : 0), c = Math.cos(a), n = Math.sin(a), mx = q.x - n * off, my = q.y + c * off, L = 520;
        const l = T.fx.line(mx - c * L, my - n * L, mx + c * L, my + n * L, 36, { hang: 3.6 - (0.7 + i * 0.45), grow: 0.3 });
        T.fx.warn(dmLane(mx - c * L, my - n * L, a, L * 2, 46), 3.6 - (0.7 + i * 0.45), 'stopcut');
        // he steps from one place to the next round the hunter (seen only in the grey)
        dmMoveTo(T, dmKeep({ x: q.x + Math.cos(a + 1.6) * 240, y: q.y + Math.sin(a + 1.6) * 240 }), dmFaceTo({ x: q.x + Math.cos(a + 1.6) * 240, y: q.y + Math.sin(a + 1.6) * 240 }, q));
        T.fx.burst(T.x, T.y, 30, 6, 0.6);
        dmSnd(T, 'dmTick');
      }]),
      [3.6, T => { T.stopA = null; dmSnd(T, 'dmLine'); dmShake(T, 7, 0.4); }],
    ],
  },
  // Reflection: he sinks into the lake, and his reflection runs under the surface toward the hunter; where it stops, he
  // cuts up out of it. The rise can be countered
  reflect: {
    form: 3, dur: 3.4, blue: [2.25, 2.55],
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.4, p: { ...DMP.sunk, sink: 1 } },
      { t: 2.2, p: { ...DMP.low, sink: 1 } },
      { t: 2.32, p: { ...DMP.low, sink: 0 } },
      { t: 2.5, p: { ...DMP.rise, z: 30 } },
      { t: 2.8, p: { ...DMP.rise, z: 0 } },
      { t: 3.4, p: { form: true } },
    ],
    ev: [
      [0.3, T => { T.chase = { x: T.x, y: T.y, t: 0 }; dmSnd(T, 'dmSink'); }],
      [1.78, T => { const c = T.chase; c.stop = true; T.dest = dmKeep({ x: c.x, y: c.y }); T.fx.warn(dmCircle(T.dest, 110), 0.5, 'reflect', { col: 'blue' }); dmSnd(T, 'dmStill'); }],
      [2.2, T => { dmMoveTo(T, T.dest, dmFaceTo(T.dest, T.aimAt())); T.chase = null; }],
      [2.28, T => { T.fx.burst(T.x, T.y, 4, 26, 1.2); T.fx.ripples.push({ x: T.x, y: T.y, r0: 10, r1: 200, t: 0, life: 0.8 }); T.fx.slash(T.x, T.y, 20, T.dir + 1.3, T.dir - 1.0, 110, { w: 20, tilt: 60, life: 0.45 }); dmSnd(T, 'dmRise'); }],
    ],
    // the reflection under the surface, following the hunter until it stops
    step(T, dt) {
      const c = T.chase;
      if (!c) return;
      c.t += dt;
      if (!c.stop) { const q = T.aimAt(), a = Math.atan2(q.y - c.y, q.x - c.x), d = Math.hypot(q.x - c.x, q.y - c.y), v = Math.min(d, 430 * dt); c.x += Math.cos(a) * v; c.y += Math.sin(a) * v; }
      if ((c.rip = (c.rip || 0) - dt) <= 0) { c.rip = 0.16; T.fx.ripples.push({ x: c.x, y: c.y, r0: 8, r1: 60, t: 0, life: 0.6 }); }
    },
  },
  // Watching Eyes: eyes open across the sky and look at spots on the lake; each spot is cut a moment later, and the spots
  // follow the hunter
  eyes: {
    form: 3, dur: 4.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.6, p: { ...DM_IDLE3, head: -0.25, spread: 1.1 }, mood: 'grin' },
      { t: 3.6, p: { ...DM_IDLE3, head: -0.2 } },
      { t: 4.4, p: { form: true } },
    ],
    ev: [
      [0.2, T => { if (T.real) DmHall.eyes = [[-420, 60, 26], [-200, 30, 20], [60, 20, 30], [300, 44, 22], [470, 70, 18]].map(([x, y, w], i) => ({ x, y, w, open: -i * 0.15, look: 0 })); dmSnd(T, 'dmEyes'); }],
      ...[0, 1, 2, 3, 4, 5].map(i => [0.8 + i * 0.4, T => { const q = T.aimAt(), p = dmKeep({ x: q.x + (q.vx || 0) * 0.3, y: q.y + (q.vy || 0) * 0.3 }); T.fx.warn(dmCircle(p, 96), 1.2, 'eye'); T.fx.after(1.2, () => { T.fx.slash(p.x, p.y, 2, rand(TAU), 0, 0, {}); T.fx.ring(p.x, p.y, 10, 96, 0.35); T.fx.line(p.x - 70, p.y - 30, p.x + 70, p.y + 30, 30, { grow: 0.05 }); dmSnd(T, 'dmCut'); }); }]),
      [4.0, T => { if (T.real) DmHall.eyes = null; }],
    ],
    step(T, dt) { for (const e of DmHall.eyes || []) { e.open += dt * 1.6; const q = T.aimAt(); e.look = Math.atan2(q.y - PIT.cy + 400, q.x - PIT.cx - e.x) ; } },
  },
  // Moon Slash: he leaps up in front of the moon, all four swords raised, and cuts a huge crescent across the lake. The
  // one safe place is the moon's reflection, the road of light down the middle of the lake
  moon: {
    form: 3, dur: 4.4, staged: false,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.5, p: { crouch: 12, lean: 0.2, spread: 0.3 } },
      { t: 0.8, p: { crouch: 0, z: 200, f: 0, lean: -0.2, hR: { f: 0, s: 10, u: 22 }, wy: 0, wp: 1.5, hL: { f: 0, s: -10, u: 22 }, vy: 0, vp: 1.5, bR: { f: -2, s: 20, u: 30 }, xy: 0.4, xp: 1.4, bL: { f: -2, s: -20, u: 30 }, yy: -0.4, yp: 1.4, spread: 1.2, legs: [[4, 6, -40], [-6, -6, -36]] } },
      { t: 2.6, p: { z: 220 } },
      { t: 2.8, p: { z: 160, lean: 0.4, hR: { f: 22, s: 4, u: -16 }, wp: -0.8, hL: { f: 22, s: -4, u: -16 }, vp: -0.8, bR: { f: 20, s: 14, u: -10 }, xp: -0.8, bL: { f: 20, s: -14, u: -10 }, yp: -0.8 } },
      { t: 3.3, p: { z: 0, crouch: 10, legs: null, lean: 0.3 } },
      { t: 4.4, p: { form: true } },
    ],
    ev: [
      [0.0, T => { if (T.real) { const c = { x: PIT.cx, y: PIT.cy - PIT.R * 0.55 }; dmMoveTo(T, dmKeep(c), Math.PI / 2); } }],
      [0.8, T => {
        dmSnd(T, 'dmLeap');
        const cx = T.real ? PIT.cx : T.home.x, cy = T.real ? PIT.cy : T.home.y, gap = 58;
        T.fx.warn([dmLane(cx - gap, cy, Math.PI, 1400, 2400), dmLane(cx + gap, cy, 0, 1400, 2400)], 2.0, 'moon');
      }],
      [2.8, T => { const cx = T.real ? PIT.cx : T.home.x, cy = T.real ? PIT.cy : T.home.y; T.fx.slash(cx, cy - 200, 60, Math.PI * 0.95, Math.PI * 0.05, 560, { w: 60, life: 0.8, sweep: 0.22 }); dmShake(T, 10, 0.6); dmSnd(T, 'dmMoon'); }],
    ],
  },
  // Every Shadow: he dives into the lake; every shadow and reflection round the hunter turns red at once. He rises out of
  // two of them, one after the other; the real ones darken half a second first
  every: {
    form: 3, dur: 3.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.35, p: { ...DMP.sunk, sink: 1 } },
      { t: 1.55, p: { ...DMP.low, sink: 1 } },
      { t: 1.65, p: { ...DMP.low, sink: 0 } },
      { t: 1.8, p: { ...DMP.rise } },
      { t: 2.15, p: { ...DMP.sunk, sink: 1 } },
      { t: 2.25, p: { ...DMP.low, sink: 1 } },
      { t: 2.35, p: { ...DMP.low, sink: 0 } },
      { t: 2.5, p: { ...DMP.rise } },
      { t: 3.6, p: { form: true } },
    ],
    ev: [
      [0.3, T => {
        const q = T.aimAt(), a0 = rand(TAU);
        T.spots = [0, 1, 2, 3, 4, 5].map(i => dmKeep({ x: q.x + Math.cos(a0 + i * TAU / 6) * 130, y: q.y + Math.sin(a0 + i * TAU / 6) * 130 }));
        for (const p of T.spots) T.fx.shade({ k: 'circle', x: p.x, y: p.y, r: 30 }, 1.9, { stretch: 0.3 });
        T.pick = [Math.floor(rand(6))]; T.pick.push((T.pick[0] + 2 + Math.floor(rand(3))) % 6);
        dmSnd(T, 'dmSink');
      }],
      [0.85, T => { const p = T.spots[T.pick[0]]; T.fx.pool(p.x, p.y, p.x, p.y, 0.3, 0.7, 0); T.fx.warn(dmCircle(p, 110), 0.8, 'every'); }],
      [1.5, T => { const p = T.spots[T.pick[1]]; T.fx.pool(p.x, p.y, p.x, p.y, 0.3, 0.9, 0); T.fx.warn(dmCircle(p, 110), 0.9, 'every'); }],
      [1.6, T => { const p = T.spots[T.pick[0]]; dmMoveTo(T, p, dmFaceTo(p, T.aimAt())); T.fx.burst(p.x, p.y, 4, 22); T.fx.slash(p.x, p.y, 20, T.dir + 1.2, T.dir - 1.2, 110, { w: 18, tilt: 50 }); dmSnd(T, 'dmRise'); }],
      [2.3, T => { const p = T.spots[T.pick[1]]; dmMoveTo(T, p, dmFaceTo(p, T.aimAt())); T.fx.burst(p.x, p.y, 4, 22); T.fx.slash(p.x, p.y, 20, T.dir + 1.2, T.dir - 1.2, 110, { w: 18, tilt: 50 }); dmSnd(T, 'dmRise'); }],
    ],
  },

  // ======================================================== the big moments

  // the Blood Moon: he floats up and the moon starts to sink toward the lake (the boss runs the bar)
  bloodmoon: {
    form: 3, dur: 9, staged: false,
    keys: [
      { t: 0, p: { form: true } },
      { t: 1.2, p: { ...DM_IDLE3, z: 120, spread: 1.2, head: -0.2, hR: { f: 4, s: 20, u: 4 }, hL: { f: 4, s: -20, u: 4 }, bR: { f: 0, s: 28, u: 26 }, bL: { f: 0, s: -28, u: 26 }, legs: [[2, 6, -44], [-2, -6, -44]] }, mood: 'grin' },
      { t: 9, p: { z: 140 } },
    ],
    ev: [[0.1, T => dmSnd(T, 'dmRiseUp')]],
  },
  // pinned down by the hunter's shadows after the Blood Moon is broken: on his knees, swords in the lake
  pinned: {
    form: 3, dur: 2, loop: 2,
    keys: [{ t: 0, p: { ...DM_IDLE3, z: 0, crouch: 24, lean: 0.5, head: 0.4, legs: null, gnd: [[-10, 7, 0], [8, -6, 0]], hR: { f: 10, s: 14, u: -40 }, hL: { f: 10, s: -14, u: -40 }, bR: { f: 6, s: 20, u: -24 }, bL: { f: 6, s: -20, u: -24 }, spread: 0.2, hot: 0.3 } }, { t: 2, p: { crouch: 24.5 } }],
  },
  // thrown back by a clash he lost, and open
  reel: {
    dur: 0.9,
    keys: [{ t: 0, p: { form: true, f: 0 } }, { t: 0.18, p: { lean: -0.34, head: -0.3, shrug: 1.2, f: -30, crouch: 2 } }, { t: 0.9, p: { lean: -0.1, f: -40, crouch: 5 } }],
  },
  open: { dur: 3, loop: 3, breathe: 1.4, keys: [{ t: 0, p: { form: true, crouch: 6, lean: 0.24, head: 0.22, hR: { f: 6, s: 14, u: -32 }, wp: -1.3 } }, { t: 3, p: { crouch: 6.6 } }] },
  down: { dur: 0.6, keys: [{ t: 0, p: { form: true } }, { t: 0.6, p: { crouch: 22, lean: 0.55, head: 0.4, gnd: [[-10, 7, 0], [8, -6, 0]], stand: null, hR: { f: 12, s: 14, u: -40 }, hL: { f: 10, s: -14, u: -38 } } }] },
  getup: { dur: 0.8, keys: [{ t: 0, p: { crouch: 22, lean: 0.55, head: 0.4, gnd: [[-10, 7, 0], [8, -6, 0]] } }, { t: 0.8, p: { form: true, gnd: null } }] },
  jar: { dur: 0.7, keys: [{ t: 0, p: { form: true } }, { t: 0.15, p: { lean: -0.3, head: -0.3, shrug: 1, f: -16 } }, { t: 0.7, p: { form: true, f: -20 } }] },
  // the entrance: sitting on the stair with the sword across his knees, until the hunter comes close; then he stands
  sit: { form: 1, dur: 4, loop: 4, breathe: 0.7, keys: [{ t: 0, p: { ...DM_IDLE, crouch: 22, lean: 0.1, head: 0.2, gnd: [[-6, 9, 0], [-6, -9, 0]], stand: null, hR: { f: 14, s: 10, u: -30 }, wy: -1.4, wp: 0.05, hL: { f: 14, s: -10, u: -30 } } }, { t: 4, p: { head: 0.24 } }] },
  stand_up: {
    form: 1, dur: 2.6,
    keys: [
      { t: 0, p: { ...DM_IDLE, crouch: 22, lean: 0.1, head: 0.2, gnd: [[-6, 9, 0], [-6, -9, 0]], stand: null, hR: { f: 14, s: 10, u: -30 }, wy: -1.4, wp: 0.05, hL: { f: 14, s: -10, u: -30 } } },
      { t: 0.7, p: { head: -0.06, turn: 0 } },
      { t: 1.4, p: { ...DM_IDLE, gnd: null, stand: DM_STAND, crouch: 1, head: 0, tilt: 0.22 } },
      // he stretches his neck one way, then the other
      { t: 1.8, p: { tilt: -0.2 } },
      { t: 2.6, p: { ...DM_IDLE } },
    ],
    ev: [[1.2, T => dmSnd(T, 'dmLaugh', 0.4)], [1.75, T => dmSnd(T, 'dmNeck')]],
  },
};

// The moves become acts of his body (a key's f of 'far' or 'far2' is read from the body, set by the move's first event)
for (const id in DM_MOVES) DM_ACTS[id] = DM_MOVES[id];
// a move's own step (the wheel rolling, the reflection following), run with the body
{
  const up = DmBody.prototype.update;
  DmBody.prototype.update = function (dt) {
    if (this.act && this.act.step) this.act.step(this, dt);
    up.call(this, dt);
  };
}
