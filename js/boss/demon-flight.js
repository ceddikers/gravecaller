'use strict';
// Vorn's flight (docs/plan/16, section 3). In form 2 he takes off for his air moves: a hard beat of the wings throws
// a ring of dust and feathers off the floor, then he hangs 90-140 up with the wings beating slowly and his shadow on
// the floor below him. Up there the hunter's melee can't reach him (anything over 70 up is out of reach); ranged skills
// still hit. He comes down hard, and a dive leaves him crouched over his swords for a moment: that is the opening.
// Loaded after demon-swords.js. The keys here are shared with the form 2 sword moves (demon-swords2.js).

Object.assign(DM_BLOWS, { dive: { dmg: 38, shove: 720 } });

// the air pose: up off his hips, legs hanging, wings wide
const DMF = {
  gather: { crouch: 14, lean: 0.24, spread: 0.35, flap: -0.5, head: 0.12 },
  air: { crouch: 0, lean: 0.1, head: 0.08, spread: 1.2, legs: [[3, 6, -42], [-4, -6, -38]] },
  // a hard landing: down on one knee over the swords
  land: { z: 0, legs: null, crouch: 18, lean: 0.46, head: 0.2, spread: 0.7, flap: -0.3 },
};
// slow wing beats from t0 to t1, as keys (the down stroke is quicker than the lift)
function dmBeats(t0, t1, per = 0.62, amp = 0.55) {
  const out = [];
  for (let t = t0; t + per <= t1 + 1e-6; t += per) out.push({ t: t + per * 0.4, p: { flap: -amp } }, { t: t + per, p: { flap: amp * 0.8 } });
  return out;
}

// the take-off: the floor under him blows out (dust, feathers thrown flat across the floor)
function dmLift(T, k = 1) {
  T.fx.ring(T.x, T.y, 16, 150 * k, 0.45, 'dust');
  T.fx.burst(T.x, T.y, 4, Math.round(10 * k), 0.8);
  DmAura.gust(T, Math.round(18 * k), 1);
  dmSnd(T, 'dmLeap'); dmSnd(T, 'dmWing'); dmShake(T, 2 + k, 0.18);
}
// coming down: a ring of force, the floor cracks under him
function dmTouch(T, k = 1) {
  T.fx.ring(T.x, T.y, 10, 130 * k, 0.4);
  T.fx.ring(T.x, T.y, 20, 190 * k, 0.6, 'dust');
  T.fx.burst(T.x, T.y, 6, Math.round(22 * k), 1.1);
  DmAura.gust(T, Math.round(10 * k), 0.7);
  dmSnd(T, 'dmFall'); dmShake(T, 6 * k, 0.35);
}
// while he flies the body's base follows the hunter (speed in units a second), so he hangs over where they are going
function dmTrack(T, dt, sp = 240, lead = 0.25) {
  const q = T.aimAt(), to = dmKeep({ x: q.x + (q.vx || 0) * lead, y: q.y + (q.vy || 0) * lead }), b = T.base;
  const d = Math.hypot(to.x - b.x, to.y - b.y), s = Math.min(d, sp * dt);
  if (d > 1) { b.x += (to.x - b.x) / d * s; b.y += (to.y - b.y) / d * s; }
  T.dir = Math.atan2(q.y - b.y, q.x - b.x) || T.dir;
}

// ---------------------------------------------------------------- feathers thrown out by a wing beat
DmAura.gust = function (T, n = 16, k = 1) {
  if (!T.rig || !T.rig.J) return;
  const S = this.of(T);
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), v = rand(120, 320) * k, low = Math.random() < 0.6;
    const q = low ? { x: T.x + Math.cos(a) * rand(6, 20), y: T.y + Math.sin(a) * rand(4, 14), u: rand(2, 10) } : this.wing(T, Math.random() < 0.5 ? -1 : 1, rand(16, 46));
    S.f.push({ x: q.x, y: q.y, u: q.u, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, lift: low ? rand(30, 90) * k : 0, drag: 2.4, t: 0, life: rand(1.6, 2.6), a: rand(TAU), spin: rand(-9, 9), seed: rand(9) });
  }
};
{
  // thrown feathers slow down, and the low ones are lifted off the floor first
  const step0 = DmAura.step;
  DmAura.step = function (T, dt) {
    const S = this.of(T);
    for (const q of S.f) if (q.drag) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; if (q.lift) { q.u += q.lift * dt; q.lift *= Math.exp(-3 * dt); } }
    step0.call(this, T, dt);
  };
}

// ---------------------------------------------------------------- his shadow on the floor while he is up
{
  const ground0 = DmFx.prototype.ground;
  DmFx.prototype.ground = function (g) {
    const T = this.T;
    if (T && (T.z || 0) > 6 && T.alpha > 0.2) {
      const L = PixLayer.begin(g), [X, Y] = dmScr(T.x, T.y), k = clamp(1 - T.z / 420, 0.45, 1), a = 0.75 * k * T.alpha;
      L.oval(X, Y, Math.round(15 * k), Math.max(2, Math.round(6 * k)), dmPx(DM_COL.black, a));
      L.oval(X, Y, Math.round(9 * k), Math.max(1, Math.round(4 * k)), dmPx(DM_COL.black, Math.min(1, a * 1.3)));
      L.end();
    }
    ground0.call(this, g);
  };
}

const DM_FLY_MOVES = {
  // the dive: he takes off, hangs over the hunter (his shadow on the floor follows them), rises, and drops on them
  // with all four swords. He stays down over his swords after, open
  dive: {
    form: 2, dur: 4.1,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.4, p: { ...DMF.gather } },
      { t: 0.62, p: { ...DMF.air, z: 70, flap: 0.9, bR: { f: -4, s: 24, u: 18 }, bL: { f: -4, s: -24, u: 18 } } },
      { t: 0.9, p: { z: 110 } },
      ...dmBeats(0.9, 2.1),
      { t: 2.1, p: { z: 120 } },
      { t: 2.3, p: { z: 150, lean: -0.24, flap: 0.9, hR: { f: 2, s: 12, u: 30 }, wy: 0.2, wp: 1.5, hL: { f: 2, s: -12, u: 30 }, vy: -0.2, vp: 1.5, bR: { f: -2, s: 20, u: 32 }, xp: 1.4, bL: { f: -2, s: -20, u: 32 }, yp: 1.4 } },
      { t: 2.62, p: { ...DMF.land, hR: { f: 22, s: 6, u: -34 }, wp: -1.1, hL: { f: 22, s: -6, u: -34 }, vp: -1.1, bR: { f: 18, s: 16, u: -20 }, xp: -1, bL: { f: 18, s: -16, u: -20 }, yp: -1 } },
      { t: 3.5, p: { crouch: 17 } },
      { t: 4.1, p: { form: true } },
    ],
    ev: [
      [0.5, T => dmLift(T)],
      [0.7, T => { T.flying = true; }],
      [2.0, T => {
        const q = T.aimAt(); T.lock = dmKeep({ x: q.x + (q.vx || 0) * 0.15, y: q.y + (q.vy || 0) * 0.15 });
        T.fx.warn(dmCircle(T.lock, 120), 0.62, 'dive', { then: () => { T.fx.ring(T.lock.x, T.lock.y, 20, 120, 0.3); dmSnd(T, 'dmCut'); } });
      }],
      [2.62, T => { T.flying = false; dmTouch(T, 1.2); }],
      [3.5, T => { T.fx.spark({ x: T.x, y: T.y, u: 4 }, 10); dmSnd(T, 'dmGrind', 0.5); }],
    ],
    step(T, dt) {
      if (T.t > 0.7 && T.t < 2.0) dmTrack(T, dt, 260);
      else if (T.t >= 2.2 && T.t < 2.62 && T.lock) { const k = clamp((T.t - 2.2) / 0.42, 0, 1), b = T.base; b.x = lerp(b.x, T.lock.x, k); b.y = lerp(b.y, T.lock.y, k); }
    },
  },
};
for (const id in DM_FLY_MOVES) DM_ACTS[id] = DM_FLY_MOVES[id];
Object.assign(DMM, { dive: { far: 2000, link: 3.9 } });
for (const id in DM_FLY_MOVES) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { dive: 'any:12' });
DM_FIGHT.acts[1].sets.push(['dive'], ['dive', 'embrace'], ['four', 'dive']);
BOSSES.demon.lab.push('dive');
