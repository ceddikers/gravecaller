'use strict';
// The Ronin General's moves, played in the viewer for films before the fight is built. Each move is a list of poses
// (keys) plus events (ev: [time, what happens]) that lay the warnings and the ink. No move is a plain slash: each one
// writes something, and what it writes is the attack.
//   Sealed (form 1): the bound sword is his brush. Ink Stride, The Single Line, The Planted Brush.
//   Released (form 2): stances. Each stance floods the blade with ink, and a spirit leaps out of the cut. Tiger first.

// ---- the body gets an ink kit, a leap, and plays a move's events as it passes their times
{
  const P = RnBody.prototype, play = P.play, update = P.update, draw = P.draw;
  P.play = function (id, dir) { this.fx = this.fx || new RnFx(this); this.fx.clear(); this.jump = null; this.z = 0; this.alpha = 1; this.r = 26; play.call(this, id, dir); };
  P.update = function (dt) {
    const t0 = this.t, J0 = this.jump;
    this.z = J0 && this.t >= J0.t0 && this.t < J0.t0 + J0.dur ? Math.sin(Math.PI * (this.t - J0.t0) / J0.dur) * J0.h : this.act.z ? this.act.z(this, this.t) : 0;
    update.call(this, dt);
    const A = this.act;
    if (A.ev) for (const [at, fn] of A.ev) if (t0 < at && this.t >= at) fn(this);
    if (A.each) A.each(this, dt);
    this.fx.step(dt);
  };
  P.drawGround = function (g) { if (this.fx) this.fx.ground(g); };
  // (sinking into ink: the part of him below the floor line at his feet isn't drawn)
  P.draw = function (g, o) {
    if (this.alpha > 0.01) {
      if (this.z < -0.5) { g.save(); g.beginPath(); g.rect(-1e6, -1e6, 2e6, 1e6 + scrY(this.x, this.y, 0) + 1); g.clip(); draw.call(this, g, o); g.restore(); }
      else draw.call(this, g, o);
    }
    if (this.fx) this.fx.over(g);
  };
}
// points on him: his hands, the sword's point, a point d along the sword
RnBody.prototype.hand = function (k = 'R') { return { ...this.rig.J['a' + k][2] }; };
RnBody.prototype.along = function (d) { const J = this.rig.J, h = J.aR[2], w = J.w; return { x: h.x + w.x * d * AU, y: h.y + w.y * d * AU, u: h.u + w.u * d * AU }; };
RnBody.prototype.tip = function () { return this.along((this.m && this.m.form >= 2 ? RN_BLADE : RN_SEALED) - 2); };
// a point on the floor f ahead of where the move started and s to his right
RnBody.prototype.at = function (f, s = 0) { return this.point(f / AU, s / AU); };
const rnAhead = (T, d, side = 0) => ({ x: T.x + Math.cos(T.dir) * d - Math.sin(T.dir) * side, y: T.y + Math.sin(T.dir) * d + Math.cos(T.dir) * side });

// ---- poses shared by the moves
// sealed: down low, the bound sword trailed back behind his right leg, its end on the floor
// feet for a glide: a long low lunge, carried along under him
const RN_GLIDE = [[-7, 10], [8, -9]];
const RN_TRAIL = { crouch: 7, lean: 0.24, twist: 0.42, hyaw: 0.2, hips: 0.06, side: 0.04, head: -0.06, turn: -0.1,
  hR: { f: -4, s: 21, u: -17 }, hL: { f: 15, s: -9, u: -6 }, wy: 2.6, wp: -0.72 };
// sealed: the iai crouch, the bound sword level at his left hip, right hand on the hilt, left hand on the sheath
const RN_IAI = { crouch: 7.5, lean: 0.2, twist: 0.42, hyaw: 0.22, hips: 0.1, side: 0.03, head: -0.12, turn: -0.18, shift: 0.6,
  stand: [[-3.4, 9.4], [6.4, -9.8]], hR: { f: 9, s: -7, u: -14 }, hL: { f: 3, s: -13, u: -16 }, wy: -2.62, wp: -0.42 };
// released: the tiger stance, wide and low, the blade swept back low behind him, the left hand reaching like a claw
const RN_TIGER = { stand: [[-7, 12], [7.4, -11]], crouch: 8, lean: 0.26, twist: 0.52, hyaw: 0.26, hips: 0.08, side: 0.02, head: 0.04, turn: -0.2,
  hR: { f: -10, s: 21, u: -12 }, hL: { f: 24, s: -6, u: 6 }, wy: 2.45, wp: -0.22 };

// the sword's point, sampled while it moves, so a stroke can follow where it actually went
// where a point beside him will be from t0 to t1 of this move (back: behind him, side: to his right), read off his keys
// ahead of time, with when he gets to each point: so the ink he drags is laid as he starts and written in under him as
// he goes (o.times on a stroke), never dropped in whole after he has passed
function rnTrack(T, t0, t1, back = 0, side = 0, dt = 0.015) {
  const pts = [], times = [], c = Math.cos(T.dir), n = Math.sin(T.dir);
  for (let t = t0; ; t = Math.min(t1, t + dt)) {
    const P = T.sample(t), o = T.point(P.f || 0, P.s || 0), p = { x: o.x - c * back - n * side, y: o.y - n * back + c * side, u: 0 }, l = pts[pts.length - 1];
    if (!l || Math.hypot(p.x - l.x, p.y - l.y) > 2 || t >= t1) { pts.push(p); times.push(t - t0); }
    if (t >= t1) break;
  }
  return { pts, times };
}
function rnTrace(T, key, on) { if (on) { (T[key] = T[key] || []).push(T.tip()); } }

Object.assign(RN_ACTS, {
  // ---- SEALED --------------------------------------------------------------------------------------------------
  // He sinks and trails the bound sword's end on the floor behind him, then crosses the room in one low rush; the end
  // writes a long stroke of ink behind him. He stops, turns, and flicks the sword up: the stroke stands up off the
  // floor as a row of black thorns. Dodge the rush, then get off the line.
  stride: {
    form: 1, name: 'Ink Stride', line: 'One low rush across the room, the sword dragging a brushstroke; then the stroke stands up in thorns.', dur: 3.2, breathe: 0.2,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.55, p: { ...RN_TRAIL } },
      { t: 0.9, p: { ...RN_TRAIL, crouch: 7.8, lean: 0.3, head: -0.1 } },
      // the rush: hardly a step, he's across
      { t: 1.18, p: { ...RN_TRAIL, f: 100, crouch: 6.4, lean: 0.4, twist: 0.36, gnd: RN_GLIDE } },
      { t: 1.34, p: { ...RN_TRAIL, f: 108, crouch: 8.4, lean: 0.12, twist: 0.3, spin: 0.25, gnd: RN_GLIDE } },
      // the flick: the sword whipped up and over to his left, the stroke lifting with it
      { t: 1.5, p: { f: 108, spin: 0.35, crouch: 5, lean: -0.04, twist: -0.5, hyaw: -0.2, head: 0.1, hR: { f: 14, s: -4, u: 24 }, hL: { f: 4, s: -16, u: -4 }, wy: -0.9, wp: 1.05 } },
      { t: 1.9, p: { f: 108, spin: 0.35, crouch: 4.4, twist: -0.46, hR: { f: 12, s: -6, u: 22 }, wy: -0.95, wp: 1.1 } },
      { t: 3.2, p: { ...RN_IDLE, f: 108, spin: 0 } },
    ],
    ev: [
      [0.02, T => { const a = T.at(-40, 22); T.fx.warn(rnLane(a.x, a.y, T.dir, 240, 44), 1.56); }],
      // ink wells up where the sword's end touches the floor
      [0.6, T => { const p = T.tip(); T.fx.wash(p.x, p.y, 16 * AU, { life: 3, grow: 5 }); T.fx.wisp(p, 3); }],
      // the stroke, written in under the sword's end as he runs (beside his right foot, where it drags)
      [0.92, T => { const R = rnTrack(T, 0.92, 1.36, 30, 22); T.trace = R.pts; T.fx.stroke(R.pts, { w: 11, times: R.times, hold: 1.4, dry: 1.4 }); }],
      [1.36, T => { T.fx.splash(T.tip(), 10, T.dir + Math.PI, 0.8, 0.8); }],
      [1.5, T => { const P = T.trace; if (P && P.length > 2) T.fx.thorn(P.map(p => ({ x: p.x, y: p.y })), { h: 62, w: 6.5, gap: 9, run: 0.2, life: 1.1 }); T.fx.splash(T.tip(), 12, T.dir + 2.4, 0.8, 0.9); T.fx.scrap(T.tip(), 4); }],
    ],
  },
  // The iai, with the sword still bound: he crouches with it at his hip and waits, the seals stirring; then the cut is
  // already over, his arm out to his right, and a single black line hangs in the air across the whole front of him. He
  // snaps the sword back to his hip with a click, and the line bursts: ink rains down along it.
  ichi: {
    form: 1, name: 'The Single Line', line: 'A long wait at his hip; the cut is already over; one black line hangs across the room until he clicks the sword home.', dur: 3.6, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      { t: 0.65, p: { ...RN_IAI } },
      { t: 1.55, p: { ...RN_IAI, crouch: 8, lean: 0.22, head: -0.14 } },
      // already done: the arm out to his right, the body turned through, a long slide forward
      { t: 1.66, p: { ...RN_IAI, f: 34, crouch: 8.6, lean: 0.3, twist: -0.62, hyaw: -0.26, turn: 0.18, hR: { f: 24, s: 27, u: 3 }, hL: { f: -4, s: -19, u: -8 }, wy: 1.62, wp: 0.06 } },
      { t: 2.05, p: { f: 38, crouch: 8.2, lean: 0.27, twist: -0.6, hyaw: -0.24, turn: 0.18, hR: { f: 24, s: 27, u: 2 }, hL: { f: -4, s: -19, u: -9 }, wy: 1.64, wp: 0.04 } },
      // the click: back to his hip
      { t: 2.2, p: { ...RN_IAI, f: 38, crouch: 7, lean: 0.14, twist: 0.3 } },
      { t: 2.6, p: { ...RN_IAI, f: 38, crouch: 6, lean: 0.1, twist: 0.26 } },
      { t: 3.6, p: { ...RN_IDLE, f: 38 } },
    ],
    ev: [
      // (blue: the draw is a counter, plan 19 section 6)
      [0.02, T => T.fx.warn(rnCone(T.at(0), T.dir, 2.5, 175), 2.18, { col: 'blue' })],
      [0.9, T => { T.fx.scrap(T.along(40), 3, 0.5); }],
      [1.3, T => { T.fx.scrap(T.along(30), 3, 0.6); T.fx.wisp(T.along(20), 2); }],
      // the line: written all at once, heavy, a little rising to his right
      [1.6, T => { const o = T.at(30); T.fx.arc(o.x, o.y, 84, T.dir - 1.25, T.dir + 1.25, 150, { w: 6.5, write: 0.06, hold: 0.5, dry: 0.5, tilt: 8, wet: 0.6 }); T.fx.splash(T.tip(), 8, T.dir + 1.5, 0.5, 0.7); }],
      // the click, and the line bursts
      [2.18, T => {
        const o = T.at(30);
        for (let i = 0; i <= 12; i++) {
          const a = T.dir - 1.25 + 2.5 * i / 12, p = { x: o.x + Math.cos(a) * 150, y: o.y + Math.sin(a) * 150, u: 84 };
          T.fx.splash(p, 4, a, 1.2, 0.6);
          T.fx.wash(p.x, p.y, rand(14, 22) * AU, { wait: 0.08 + rand(0.1), life: 3, grow: 7 });
        }
        T.fx.scrap(T.along(40), 5, 0.8);
      }],
    ],
  },
  // He takes the bound sword in both hands point-down like a great brush, jumps, and drives it into the floor. Ink
  // blooms out round it, then eight strokes are written out from it one after another, a character in the floor, and
  // the strokes stand up as thorns. Get out of the bloom, then out from between the strokes.
  plant: {
    form: 1, name: 'The Planted Brush', line: 'Both hands, point down, a jump, and the sword driven into the floor; a character is written out round it, stroke by stroke, and stands up.', dur: 4, breathe: 0.15,
    keys: [
      { t: 0, p: { ...RN_IDLE } },
      // he turns the sword point-down in front of him, both hands on the hilt at his chest
      { t: 0.55, p: { crouch: 3.6, lean: 0.06, twist: 0.04, head: 0.06, hR: { f: 16, s: 3, u: 12 }, hL: { f: 15, s: -2, u: 8 }, wy: 0, wp: -1.36 } },
      { t: 0.85, p: { crouch: 6, lean: 0.1, head: 0.02, hR: { f: 15, s: 3, u: 10 }, hL: { f: 14, s: -2, u: 6 }, wy: 0, wp: -1.38 } },
      // up: the hands lift high over his head
      { t: 1.15, p: { crouch: 0.4, lean: -0.08, head: 0.22, hR: { f: 12, s: 2, u: 34 }, hL: { f: 11, s: -2, u: 30 }, wy: 0, wp: -1.45 } },
      { t: 1.4, p: { crouch: 0.6, lean: -0.06, head: 0.24, hR: { f: 13, s: 2, u: 36 }, hL: { f: 12, s: -2, u: 32 }, wy: 0, wp: -1.48 } },
      // down: driven in to the guard, his weight on it
      { t: 1.56, p: { crouch: 11, lean: 0.36, head: -0.12, hR: { f: 20, s: 2, u: -8 }, hL: { f: 19, s: -2, u: -11 }, wy: 0, wp: -1.5 } },
      { t: 2.6, p: { crouch: 10.4, lean: 0.34, head: -0.14, hR: { f: 20, s: 2, u: -8 }, hL: { f: 19, s: -2, u: -11 }, wy: 0, wp: -1.5 } },
      // wrenched out
      { t: 2.95, p: { crouch: 4, lean: 0.02, twist: 0.3, head: 0.04, hR: { f: 14, s: 12, u: 14 }, hL: { f: 8, s: -10, u: -8 }, wy: 0.6, wp: 0.6 } },
      { t: 4, p: { ...RN_IDLE } },
    ],
    ev: [
      [0.02, T => T.fx.warn(rnCircle(rnAhead(T, 48), 80), 1.58)],
      [0.9, T => { T.jump = { t0: 0.95, dur: 0.6, h: 34 }; }],
      [1.57, T => {
        const p = { ...T.tip(), u: 0 };
        T.fx.wash(p.x, p.y, 70 * AU, { life: 3.4, grow: 7, lobes: 9 });
        T.fx.splash({ ...p, u: 6 }, 30, 0, Math.PI, 1.1);
        T.fx.scrap({ ...p, u: 30 }, 8, 1);
        T.fx.wisp({ ...p, u: 4 }, 8);
        // the strokes it writes: eight, one after another, each turning a little like a brush
        const spokes = 8;
        for (let i = 0; i < spokes; i++) {
          const a = T.dir + i / spokes * TAU + 0.2, bend = (i % 2 ? 1 : -1) * 0.25, pts = [];
          for (let j = 0; j <= 10; j++) { const f = j / 10, r = lerp(40, 190, f), b = a + bend * f * f; pts.push({ x: p.x + Math.cos(b) * r, y: p.y + Math.sin(b) * r, u: 0 }); }
          T.fx.warn(rnLane(p.x + Math.cos(a) * 40, p.y + Math.sin(a) * 40, a + bend * 0.5, 150, 26), 1.2 + i * 0.05);
          T.fx.stroke(pts, { w: 6.5, wait: 0.1 + i * 0.08, write: 0.32, hold: 0.96, dry: 1.2 });
          T.fx.thorn(pts, { wait: 1.2 + i * 0.05, h: 34, w: 3.8, gap: 16, run: 0.16, life: 0.9 });
        }
      }],
    ],
  },

  // ---- RELEASED: STANCES ------------------------------------------------------------------------------------------
  // Tiger stance: wide and low, the blade swept back behind him. Ink pours up the blade from the guard and drips off
  // it, pooling under him. He comes up through a rising cut, and a tiger of brushwork leaps out of the stroke: it is
  // written in mid-air, lands running, crosses the room in a gallop leaving inky paw prints, and pounces, raking the
  // floor in three claw marks and bursting into ink. Not a minion: one strike that runs. It can't be hit or targeted,
  // and only the lane and the circle hurt.
  tiger: {
    form: 2, name: 'Tiger Stance: Rending Tiger', line: 'Ink floods the blade; a rising cut, and a tiger of brushwork leaps out of the stroke and runs you down.', dur: 5.1, breathe: 0.1,
    keys: [
      { t: 0, p: { ...RN_IDLE2 } },
      { t: 0.7, p: { ...RN_TIGER, hot: 0.4 } },
      { t: 1.55, p: { ...RN_TIGER, crouch: 8.8, lean: 0.3, hot: 1, gx: 40, gu: 60 } },
      // up through the rising cut, the blade swept from low behind him to high in front
      { t: 1.74, p: { stand: [[-7, 12], [7.4, -11]], f: 26, crouch: 4, lean: 0.06, twist: -0.4, hyaw: -0.2, head: 0.14, turn: 0.1, hR: { f: 26, s: 4, u: 22 }, hL: { f: 4, s: -18, u: -6 }, wy: -0.3, wp: 0.9, hot: 1, gx: -120, gu: 160 } },
      { t: 2.1, p: { stand: [[-7, 12], [7.4, -11]], f: 28, crouch: 3.6, lean: 0.02, twist: -0.42, head: 0.12, hR: { f: 24, s: 2, u: 24 }, hL: { f: 2, s: -18, u: -6 }, wy: -0.34, wp: 1, hot: 0.6, gx: -40, gu: 40 } },
      { t: 5.1, p: { ...RN_IDLE2, f: 28 } },
    ],
    ev: [
      [0.02, T => { const a = T.at(30); T.fx.warn(rnLane(a.x, a.y, T.dir, 360, 46), 3.4); }],
      [0.75, T => { const p = T.at(-4, 6); T.fx.wash(p.x, p.y, 30 * AU, { life: 3.6, grow: 2 }); }],
      [1.62, T => { T.cut = []; }],
      [1.76, T => {
        const P = T.cut || [];
        if (P.length > 2) T.fx.stroke(P, { air: true, w: 6, write: 0.05, hold: 0.25, dry: 0.5, verm: 0.8 });
        // it is sent at a spot: the circle is where it lands and bursts
        const p = T.tip(), end = rnAhead(T, 440);
        T.fx.splash(p, 14, T.dir, 0.7, 1);
        T.fx.warn(rnCircle(end, 92), 1.1 + 0.5 + 0.14 + 0.5);
        T.fx.beast({ x: p.x, y: p.y, u: Math.min(60, p.u), a: T.dir, form: 1.1, run: 0.5, sp: 340, gather: 0.14, leap: 0.5, high: 100, to: end, scale: 2.1 });
      }],
    ],
    each(T) {
      rnTrace(T, 'cut', T.t > 1.62 && T.t < 1.78);
      // the blade floods with ink and drips while he holds the stance
      if (T.t > 0.75 && T.t < 1.72 && (T.drip = (T.drip || 0) + STEP) > 0.06) {
        T.drip = 0;
        const d = rand(10, RN_BLADE - 4), p = T.along(d);
        T.fx.drops.push({ x: p.x, y: p.y, u: p.u, vx: rand(-8, 8), vy: rand(-8, 8), vu: -rand(0, 20), t: 0, r: rand(1, 2) });
        if (Math.random() < 0.3) T.fx.wisp(p, 1);
      }
    },
  },
});
