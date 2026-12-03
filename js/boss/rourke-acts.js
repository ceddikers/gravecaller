'use strict';
// How Rourke moves (the D-rank exam: rourke.js says when, these say how). Cool, not goofy (the user, 2026-12-02): a dead gunslinger. He's calm and still until he
// moves, then he's sudden and exact. No clowning: no knee-slapping, no reeling dizzy, no covering his ears.
// What's left of the rowdy outlaw is a low laugh under the brim, smoke he lets curl off a barrel, and the way he
// doesn't flinch at his own explosions. Every shot is lined up and held for a beat first, so the
// moves stay fair to read.
//
// Phase 1 is the six moves from the user's notes, in their order:
//   1 roundabout   coils, then spins on his heel with both arms out, spraying shots all round; skids to a stop
//   2 cross shot   arms crossed, each cannon down a front diagonal; then both swung back, down the back diagonals
//   3 fused gun    forces both cannons together into one huge gun and lets it go in one long blast
//   4 big guns     a signal shot; three giant copies of his cannon fire a beam each, then three more at right angles
//   5 bombs        fires one cannon straight up; the shell bursts and bombs rain down; he stands in the blasts
//   6 kick + cone  drops the cannon from his hand and kicks it spinning, firing on its own; meanwhile a cone of four
// Phase 2 (the user, after their second picture): he keeps both cannons; "just quicker and deadlier movements".

const RK_STAND = [[-2.6, 6.6], [3.4, -6]];
// standing tall, weight on his back leg, hat tipped down, the cannons held low and out, barrels angled at the floor
// ahead of him (the grip the user picked, "Low and out")
const RK_IDLE = { stand: RK_STAND, crouch: 1, lean: 0.04, shift: 1.4, hips: 0.07, side: -0.05, twist: 0.1, hyaw: 0.05, head: 0.08, turn: 0, tilt: 0.03, hR: { f: 6, s: 15, u: -16 }, hL: { f: 6, s: -15, u: -16 }, wy: 0.45, wp: -0.9, vy: -0.45, vp: -0.9, shrug: 0, look: 0, legs: null };
const RK_REST_R = { hR: { f: 6, s: 15, u: -16 }, wy: 0.45, wp: -0.9 };
// phase 2: lower and hungrier, leaning in, the cannons up and half-aimed
const RK_HUNT = { ...RK_IDLE, stand: [[-5, 6.8], [5, -6.4]], crouch: 3.2, lean: 0.2, head: -0.02, shift: 0, hips: 0, side: 0, twist: 0.08, tilt: 0, hR: { f: 12, s: 13, u: -9 }, hL: { f: 12, s: -13, u: -9 }, wy: 0.22, wp: -0.3, vy: -0.22, vp: -0.3 };
// one arm out at angle a (from straight ahead, + to his right), gun along it
const rkArmR = (a, r = 20, u = 1) => ({ hR: { f: Math.cos(a) * r, s: Math.sin(a) * r + 5, u }, wy: a, wp: 0 });
const rkArmL = (a, r = 20, u = 1) => ({ hL: { f: Math.cos(a) * r, s: Math.sin(a) * r - 5, u }, vy: a, vp: 0 });

// slow, heavy breathing, so he's never quite still
function rkBreathe(P, t, k = 1) {
  const b = Math.sin(t * 1.3), w = Math.sin(t * 0.53) * 0.65 + Math.sin(t * 0.91 + 1) * 0.35;
  P.shrug = (P.shrug || 0) + b * 0.9 * k; P.crouch += b * -0.3 * k; P.lean += b * 0.015 * k;
  P.shift += w * 0.8 * k; P.hips = (P.hips || 0) + w * 0.03 * k; P.side -= w * 0.025 * k;
  P.tilt = (P.tilt || 0) + Math.sin(t * 0.47 - 0.4) * 0.025 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.4 * k }; P.hL = { ...P.hL, u: P.hL.u + b * 0.4 * k };
  return P;
}

// A plain, confident walk, measured from his own feet: each arm swings forward with the opposite leg (right foot
// forward, left arm forward), hips turn with the leading leg and shoulders turn back against them, the weight rides
// over the planted foot, and his head stays level and on you. Arms hang straight and swing from the shoulder like
// pendulums, the guns tipping with them. sw: +1 right foot fully forward, -1 left
function rkWalk(T, k = 1) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  // the hands are springs and trail what they're told, so they're told a little ahead of the feet (about 0.13 s)
  const raw = (fw(0) - fw(1)) / 15, was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.13, -1, 1) * k, b = R.feet.beat(0.04), A = 8.5;
  return rkBreathe({ ...RK_IDLE, crouch: 1.2 + Math.abs(sw) * 0.7, lean: 0.07, head: 0.1, shift: b.over * 1.4, hips: b.over * 0.06, side: -b.over * 0.03,
    hyaw: sw * 0.16, twist: -sw * 0.13, turn: sw * 0.1, tilt: -b.over * 0.025, shrug: 0,
    hR: { f: 4 - sw * A, s: 14, u: -18 + Math.abs(sw) * 1.2 }, hL: { f: 4 + sw * A, s: -14, u: -18 + Math.abs(sw) * 1.2 },
    wy: 0.35, wp: -0.8 - sw * 0.25, vy: -0.35, vp: -0.8 + sw * 0.25 }, T.clock, 0.25);
}
// A flourish to end a move: the guns come up a little, spin once in his hands, and drop back to his sides.
// sides: 'RL', 'R' or 'L'. Returns three keys from t; o goes on the last (where he ends up standing)
function rkFlourish(t, sides = 'RL', o = {}) {
  const R = sides.includes('R'), L = sides.includes('L');
  return [
    // (held up and out a little, so the long barrels swing clear of the floor as they spin)
    { t, p: { ...(R ? { hR: { f: 11, s: 14, u: -3 }, wy: 0.15, wp: -0.35 } : {}), ...(L ? { hL: { f: 11, s: -14, u: -3 }, vy: -0.15, vp: -0.35 } : {}), shrug: 0.2, head: 0.04 } },
    { t: t + 0.3, p: { ...(R ? { wp: -0.35 - TAU, hR: { f: 10, s: 14, u: -5 } } : {}), ...(L ? { vp: -0.35 - TAU, hL: { f: 10, s: -14, u: -5 } } : {}) } },
    { t: t + 0.55, p: { ...RK_IDLE, ...o, ...(R ? { wp: RK_IDLE.wp - TAU } : {}), ...(L ? { vp: RK_IDLE.vp - TAU } : {}) } },
  ];
}

// ---- what the moves do to the world

// a shot from one cannon, along the floor the way it points. air: straight up, a signal. lane: the name of a warned
// lane (rkLane) to fire down, exactly
function rkFire(T, side, o = {}) {
  const m = rkMuzzle(T.rig.J, side), a = Math.atan2(m.d.y, m.d.x);
  if (o.air) { T.fx.flash(m, -Math.PI / 2, 1.3); for (let i = 0; i < 3; i++) T.fx.puff(m.x, m.y, m.u + 10, rand(-12, 12), rand(-10, 10), rand(30, 60), 4, 1.4); if (T.boss) Sfx.play('rkBlast', 0); T.kick(side, 'big', true); return; }
  const L = o.lane ? T.lanes[o.lane] : null;
  // (the cannon that fires down a lane has been held along it: rkAim. Once its last round is out it's let go)
  const k = L && L.locks && L.locks[side];
  if (k && --k.shots <= 0) { k.fired = T.t; k.end = T.t + (k.hold || 0.1); }
  T.fx.shoot(m, a, { big: 1, ...o, lane: L });
  // the kick: a full one for that hand's last round for now; a medium one when that hand has another lane lined up;
  // a small one inside a fast string (or for loose rounds sprayed off fast). So each round leaves a level barrel
  const more = L && T.locks.some(q => q.side === side && q !== k && q.fired === undefined);
  const s = T.kick(side, o.kick !== undefined ? o.kick : !L ? 'small' : k && k.shots > 0 ? 'small' : more ? 'mid' : 'big');
  if (s) s.hex = o.col === 'hex';
}
// Holds one cannon pointing along a ground angle (and pitch: up is +) from now until let go (end), easing in and out.
// A later hold on the same hand waits for the one before it to end. Returns the hold, so a move can keep turning it.
function rkAim(T, side, ang, o = {}) {
  const k = { side, ang, pitch: o.pitch || 0, at: o.at, start: T.t, end: o.end === undefined ? null : o.end, shots: o.shots || 1, hold: o.hold };
  T.locks.push(k);
  return k;
}
// smoke curling up off a barrel
function rkSmoke(T, side, n = 4) { const m = rkMuzzle(T.rig.J, side); for (let i = 0; i < n; i++) T.fx.puff(m.x, m.y, m.u + 2, rand(-8, 8), rand(-6, 6), rand(18, 36), 3, 1.6); }
// a warning lane out of him at angle a from where he faces, as far as the wall. key: its name, for the rounds that
// will run down it (rkFire's lane). guns: which cannons fire down it ('R', 'L' or 'RL'), and how many rounds each:
// those cannons are held pointing straight along it until their last round is out, so every round leaves the barrel
// in line with its lane
function rkLane(T, a, len, w, dur, key, guns = '', shots = 1, hold) {
  const g = T.dir + a, L = { k: 'lane', x: T.x, y: T.y, ang: g, len: T.real ? Math.min(len, Math.max(60, pitRay(T.x, T.y, g, 6))) : len, w };
  T.fx.warn(L, dur);
  if (key) T.lanes[key] = L;
  if (guns) {
    L.locks = {};
    for (const sd of guns) L.locks[sd] = rkAim(T, sd, g, { shots, hold });
    // fired by one hand: the lane runs through that hand, not his middle, so the rounds leave the barrel on its line
    const J = T.rig.J;
    if (guns.length === 1 && J && J.aR) {
      const h = (guns === 'R' ? J.aR : J.aL)[2], c = Math.cos(g), n = Math.sin(g), side = clamp(-(h.x - T.x) * n + (h.y - T.y) * c, -30, 30);
      L.x -= n * side; L.y += c * side;
      if (T.real) L.len = Math.min(len, Math.max(60, pitRay(L.x, L.y, g, 6)));
    }
  }
  return L;
}
// sparks flying off a point
function rkSparks(T, a, n) { for (let i = 0; i < n; i++) { const g = rand(TAU); T.fx.sparks.push({ x: a.x, y: a.y, u: a.u, vx: Math.cos(g) * rand(80, 240), vy: Math.sin(g) * rand(60, 170), vu: rand(40, 220), t: 0, life: rand(0.2, 0.5) }); } }
const rkEvery = (a, b, step, fn) => { const L = []; for (let t = a; t <= b + 1e-6; t += step) L.push([t, fn]); return L; };
const rkHands = T => V.lerp(T.rig.J.aR[2], T.rig.J.aL[2], 0.5);
// the angle to whoever he's aiming at, from where he stands now, measured from where he faces (a little either way at most)
const rkAt = T => { const q = T.aimAt(); return clamp(angDiff(T.dir, Math.atan2(q.y - T.y, q.x - T.x)), -0.3, 0.3); };

const RK_ACTS = {
  // ================= basics
  rest: {
    name: 'At rest', line: 'Hat low, breathing slow. He looks up, spins one gun once, and laughs low under the brim.', loop: 7.4, breathe: 1, mood: 'mad',
    ev: [[0.4, T => rkSmoke(T, 'R', 3)], [3.65, T => rkSmoke(T, 'R', 2)], [6.6, T => rkSmoke(T, 'L', 3)]],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 1.4, p: { head: 0.16, crouch: 2.8, shrug: 0.6, turn: -0.1 } },
      // his head comes up, sharp, and he looks right at you
      { t: 2.3, p: { head: 0.14 } },
      { t: 2.45, p: { head: -0.06, turn: 0.12, shrug: -0.2, crouch: 2.2 } },
      // one clean spin of the right-hand gun
      { t: 2.9, p: { hR: { f: 12, s: 13, u: -13 }, wy: 0.1, wp: -0.5 } },
      { t: 3.35, p: { wp: -0.5 - TAU } },
      { t: 3.5, p: { ...RK_REST_R, wp: RK_IDLE.wp - TAU } },
      // a low laugh; his eyes never leave you
      { t: 4.4, p: { shrug: 0.5, head: 0 }, mood: 'cackle' },
      { t: 5.4, p: { shrug: 0.2, head: 0.04 }, mood: 'mad' },
      { t: 6.4, p: { ...RK_IDLE, wp: RK_IDLE.wp - TAU, turn: -0.08 } },
      { t: 7.4, p: { ...RK_IDLE, wp: RK_IDLE.wp - TAU } },
    ],
  },
  strut: {
    name: 'Walk', line: 'An unhurried gunslinger\'s walk: long strides, each arm swinging with the opposite leg, coat rolling behind him, hat low.', loop: 4, go: 58, mood: 'mad',
    pose: T => rkWalk(T),
  },
  taunt: {
    name: 'Called out', line: 'Spins one cannon up into his hand, levels it at you, thumbs the hammer back and laughs low.', dur: 4, breathe: 0.5, mood: 'mad',
    ev: [[1.25, T => rkSparks(T, rkMuzzle(T.rig.J, 'R'), 2)], [3.2, T => rkSmoke(T, 'R', 2)]],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // the gun spins once as it comes up, and stops dead, pointed at you
      { t: 0.45, p: { hR: { f: 9, s: 13, u: -11 }, wy: 0.1, wp: -0.35, shrug: 0.2 } },
      { t: 0.8, p: { wp: -0.35 - TAU, hR: { f: 14, s: 12, u: -4 } } },
      { t: 0.95, p: { ...rkArmR(0, 21, 3), wp: -TAU, head: -0.04, tilt: -0.08, twist: -0.18, shrug: 0.3 } },
      { t: 1.2, p: { ...rkArmR(0.02, 21, 3.2), wp: 0.04 - TAU } },
      { t: 1.3, p: { ...rkArmR(0, 21, 3), wp: -TAU } },
      { t: 1.7, p: { tilt: -0.12, shrug: 0.6 }, mood: 'cackle' },
      { t: 2.6, p: { shrug: 0.3 }, mood: 'mad' },
      { t: 3.2, p: { ...RK_REST_R, wp: RK_IDLE.wp - TAU, head: 0.08, tilt: 0.03, twist: 0.1, shrug: 0 } },
      { t: 4, p: { ...RK_IDLE, wp: RK_IDLE.wp - TAU } },
    ],
  },

  // ================= phase 1: the user's six moves
  roundabout: {
    name: '1  Roundabout', phase: 1, wide: true, mood: 'mad', line: 'Coils low, then spins on his heel with both arms out, spraying shots all round. Skids to a stop.', dur: 4.4,
    ev: [
      [0.4, T => T.fx.warn({ k: 'circle', x: T.x, y: T.y, r: 140 }, 0.62, 'spin')],
      ...rkEvery(1.02, 2.68, 0.065, T => { rkFire(T, 'R', { speed: 700, life: 1.1, blow: 'spray' }); rkFire(T, 'L', { speed: 700, life: 1.1, blow: 'spray' }); }),
      ...rkEvery(2.75, 3.05, 0.08, T => T.fx.puff(T.x + rand(-20, 20), T.y + rand(-12, 12), 2, rand(-40, 40), rand(-30, 30), 10, 6, 0.7)),
      [3.3, T => { rkSmoke(T, 'R', 3); rkSmoke(T, 'L', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.45, p: { hR: { f: 10, s: -4, u: -8 }, wy: -1.3, wp: -0.1, hL: { f: 10, s: 4, u: -7 }, vy: 1.3, vp: -0.1, crouch: 5, twist: 0.55, spin: -0.45, shrug: 0.6, head: 0.06, stand: [[-3, 7.4], [3, -7.4]] } },
      { t: 0.88, p: { crouch: 5.8, twist: 0.66, spin: -0.6, shrug: 0.9 } },
      { t: 1.0, p: { hR: { f: 0, s: 23, u: 2 }, wy: 1.5, wp: 0.03, hL: { f: 0, s: -23, u: 2 }, vy: -1.5, vp: 0.03, twist: 0, spin: 0.6, crouch: 3.4, shrug: 0, head: 0 }, mood: 'shout' },
      { t: 1.43, p: { spin: 0.6 + Math.PI } }, { t: 1.85, p: { spin: 0.6 + TAU } }, { t: 2.28, p: { spin: 0.6 + 3 * Math.PI } }, { t: 2.7, p: { spin: 0.6 + 2 * TAU } },
      // the spin dies in a long skid, low, arms still out
      // the spin dies in a long skid, low: the spin's swing carries his arms on round, the right one trailing back and
      // low, the left cannon brought across in front to brace, his chest still turned into the spin
      { t: 2.86, p: { hR: { f: -3, s: 22, u: -1 }, wy: 1.9, wp: -0.1, hL: { f: 9, s: -20, u: 1 }, vy: -1.1, vp: 0, twist: 0.22 } },
      { t: 3.05, p: { spin: 0.85 + 2 * TAU, f: -10, crouch: 6.4, lean: 0.36, twist: 0.3, side: -0.08, head: -0.06, hR: { f: -8, s: 17, u: -9 }, wy: 2.1, wp: -0.55, hL: { f: 15, s: -6, u: -5 }, vy: -0.35, vp: -0.2, stand: [[-14, 8], [-6, -7]] }, mood: 'mad' },
      { t: 3.32, p: { f: -11, crouch: 5.6, twist: 0.14, hR: { f: -2, s: 16, u: -12 }, wy: 1.2, wp: -0.75, hL: { f: 13, s: -9, u: -7 }, vy: -0.3, vp: -0.4 } },
      { t: 3.5, p: { f: -11, crouch: 5, twist: 0.06, head: 0 } },
      // then a spin of both guns as he straightens
      ...rkFlourish(3.65, 'RL', { f: -11, spin: 2 * TAU, stand: [[-13.6, 6.6], [-7.6, -6]] }),
    ],
  },
  cross: {
    name: '2  Cross shot', phase: 1, wide: true, mood: 'mad', line: 'Crosses his arms and fires each cannon down a front diagonal. Then swings both back and fires down the two back diagonals: together, an X.', dur: 3.2,
    ev: [
      // one warning out of each gun, along the line it will fire down
      [0.42, T => { rkLane(T, -0.78, 620, 58, 0.6, 'R', 'R', 3); rkLane(T, 0.78, 620, 58, 0.6, 'L', 'L', 3); }],
      ...[1.0, 1.08, 1.16].map(t => [t, T => { rkFire(T, 'R', { lane: 'R' }); rkFire(T, 'L', { lane: 'L' }); }]),
      // (after the last front round is out: these lanes take over the same names)
      [1.161, T => { rkLane(T, 2.36, 620, 58, 0.56, 'R', 'R', 3); rkLane(T, -2.36, 620, 58, 0.56, 'L', 'L', 3); }],
      ...[1.72, 1.8, 1.88].map(t => [t, T => { rkFire(T, 'R', { lane: 'R' }); rkFire(T, 'L', { lane: 'L' }); }]),
      [2.3, T => { rkSmoke(T, 'R', 3); rkSmoke(T, 'L', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // arms cross in front: the right cannon aims front-left, the left one front-right
      { t: 0.4, p: { hR: { f: 15, s: -5, u: 1 }, wy: -0.78, wp: 0, hL: { f: 14, s: 5, u: 0 }, vy: 0.78, vp: 0, crouch: 3.2, shrug: 0.6, head: 0.06, twist: 0, stand: [[-1.5, 7.2], [1.5, -7.2]] } },
      { t: 0.92, p: { crouch: 3.8, shrug: 0.8 } },
      { t: 1.0, p: { crouch: 3, shrug: 0.2, head: 0 }, mood: 'shout' },
      { t: 1.18, p: { crouch: 3.2 } },
      // both swing back, out past his hips, to the back diagonals; he doesn't look
      { t: 1.4, p: { hR: { f: -9, s: 17, u: 1 }, wy: 2.36, wp: 0, hL: { f: -9, s: -17, u: 1 }, vy: -2.36, vp: 0, crouch: 3.4, shrug: 0.5, head: 0.1, lean: 0.12 }, mood: 'mad' },
      { t: 1.7, p: { crouch: 3.8, shrug: 0.6 } },
      { t: 1.74, p: { crouch: 3, shrug: 0 }, mood: 'shout' },
      { t: 1.95, p: { lean: 0.06 }, mood: 'mad' },
      ...rkFlourish(2.35, 'RL'),
    ],
  },
  fused: {
    name: '3  Fused gun', phase: 1, wide: true, mood: 'mad', line: 'Forces both pistols together into one huge gun, charges it, and lets go in one long blast.', dur: 5.2,
    ev: [
      [0.62, T => { const a = rkHands(T); for (let i = 0; i < 10; i++) T.fx.puff(a.x + rand(-8, 8), a.y + rand(-6, 6), a.u + rand(-4, 4), rand(-70, 70), rand(-50, 50), rand(-10, 50), rand(4, 7), 0.6); rkSparks(T, a, 12); Cam.shake(5, 0.15); }],
      [0.62, T => { if (T.boss) Sfx.play('rkFuse'); }],
      [0.9, T => { rkLane(T, 0, 900, 120, 1.42, 'F', 'R', 1, 0.95); if (T.boss) Sfx.play('rkCharge'); }],
      [2.32, T => { const m = rkMuzzle(T.rig.J, 'R', true); const F = T.lanes.F; F.locks.R.fired = T.t + 0.95; F.locks.R.end = T.t + 0.95; T.fx.beam(m, F.ang, F.len, 112, 0.92, true, F, 'beam'); }],
      ...rkEvery(2.4, 3.1, 0.1, T => T.fx.puff(T.x + rand(-20, 20), T.y + rand(-10, 10), 2, -Math.cos(T.dir) * 60, -Math.sin(T.dir) * 60, 10, 6, 0.6)),
      [3.45, T => rkSparks(T, rkHands(T), 16)],
      [4.2, T => { rkSmoke(T, 'R', 3); rkSmoke(T, 'L', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.36, p: { hR: { f: 10, s: 20, u: -4 }, wy: 0.9, wp: 0, hL: { f: 10, s: -20, u: -4 }, vy: -0.9, vp: 0, crouch: 3, shrug: 0.8 } },
      { t: 0.62, p: { hR: { f: 18, s: 1.5, u: -6 }, wy: 0, wp: 0, hL: { f: 18, s: -1.5, u: -6 }, vy: 0, vp: 0, crouch: 4, shrug: 1.1, fused: 0 } },
      { t: 0.66, p: { fused: 1 } },
      { t: 0.9, p: { hR: { f: 12, s: 4, u: -9 }, hL: { f: 17, s: -1, u: -7 }, wy: 0, wp: 0.02, crouch: 6, lean: 0.18, shrug: 0.2, charge: 0, head: 0, stand: [[-7, 8.4], [6, -8.4]] } },
      { t: 1.9, p: { charge: 0.75, shrug: 1, crouch: 6.6, head: -0.04 }, mood: 'shout' },
      { t: 2.28, p: { charge: 1, shrug: 1.4, crouch: 7 } },
      { t: 2.42, p: { f: -8, lean: 0.08, crouch: 7.4, shrug: 0.4, head: -0.08, hR: { f: 10, s: 4, u: -8 }, hL: { f: 15, s: -1, u: -6 } } },
      { t: 3.22, p: { f: -30, charge: 0.3, lean: 0.12 } },
      { t: 3.42, p: { f: -31, charge: 0, fused: 1, lean: 0.12, crouch: 5 } },
      // it comes apart in a shower of sparks, and the two guns are back in his hands
      { t: 3.5, p: { fused: 0, hR: { f: 9, s: 16, u: -12 }, wy: 0.5, wp: -0.8, hL: { f: 9, s: -16, u: -12 }, vy: -0.5, vp: -0.8, crouch: 4 }, mood: 'mad' },
      ...rkFlourish(4.0, 'RL', { f: -31, stand: [[-33.6, 6.6], [-27.6, -6]] }),
    ],
  },
  bigguns: {
    name: '4  Big guns', phase: 1, wide: 'far', mood: 'mad', line: 'One shot straight up, a signal. Three giant copies of his cannon rise out of violet smoke at his side and fire one beam each, one, two, three. Then three more, at right angles.', dur: 7.4,
    ev: [
      [0.55, T => rkFire(T, 'R', { air: 1 })],
      [0.8, T => rkGiants(T, 0, [1.1, 1.45, 1.8])],
      [3.3, T => rkGiants(T, 1, [1.1, 1.45, 1.8])],
      [6, T => { rkSmoke(T, 'R', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.45, p: { hR: { f: 2, s: 11, u: 20 }, wy: 0, wp: 1.55, head: -0.06, shrug: 0.4, crouch: 2 } },
      { t: 0.62, p: { hR: { f: 2, s: 11, u: 19 } } },
      // he watches them come, and doesn't move while they fire past him
      { t: 1.2, p: { ...RK_IDLE, turn: -0.35, head: 0.02 }, mood: 'cackle' },
      { t: 2.0, p: { turn: -0.3 }, mood: 'mad' },
      { t: 3.0, p: { turn: 0, head: 0.08 } },
      { t: 3.6, p: { turn: 0.05, head: -0.04, shrug: 0.3 }, mood: 'cackle' },
      { t: 4.4, p: { shrug: 0 }, mood: 'mad' },
      ...rkFlourish(5.6, 'R', { turn: 0, head: 0.08 }),
    ],
  },
  bombs: {
    name: '5  Bombs', phase: 1, wide: 'far', mood: 'mad', line: 'Points one cannon straight up and fires: the shell bursts high overhead and lit bombs rain down everywhere. He stands in the blasts and doesn\'t flinch.', dur: 5,
    ev: [
      [0.7, T => { rkFire(T, 'L', { air: 1 }); if (T.boss) Sfx.play('rkMortar'); Cam.shake(6, 0.2); const m = rkMuzzle(T.rig.J, 'L'); for (let i = 0; i < 6; i++) T.fx.puff(m.x, m.y, m.u, rand(-30, 30), rand(-20, 20), rand(40, 90), 6, 1); }],
      [0.94, T => { T.drops = rkBombSpots(T); }],
      ...Array.from({ length: 12 }, (_, i) => [0.95 + i * 0.05, T => {
        const top = { x: T.x + rand(-30, 30), y: T.y + rand(-20, 20), u: 230 }, air = 0.7 + hash2(i, 5) * 0.45, q = T.drops[i];
        T.fx.bomb(top, { x: q.x, y: q.y, u: 0 }, air, q.fuse, 96);
      }]),
      [2.2, T => rkSmoke(T, 'L', 4)],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // the left cannon comes up to point at the sky; he braces
      { t: 0.4, p: { hL: { f: 3, s: -9, u: 20 }, vy: 0, vp: 1.5, crouch: 2.6, shrug: 0.3, head: 0.02, twist: 0.05 } },
      { t: 0.66, p: { crouch: 3, shrug: 0.5 } },
      { t: 0.74, p: { hL: { f: 1, s: -9, u: 17 }, crouch: 4.2, shrug: 0, head: -0.06 }, mood: 'shout' },
      { t: 1.1, p: { hL: { f: 2, s: -9, u: 19 }, crouch: 3 }, mood: 'mad' },
      // he lowers it and waits in the middle of it, still
      { t: 1.8, p: { ...RK_IDLE, crouch: 1.4, head: 0.02 } },
      { t: 3.2, p: { turn: 0.1, shrug: 0.4 }, mood: 'cackle' },
      { t: 4, p: { turn: 0, shrug: 0 }, mood: 'mad' },
      { t: 5, p: { ...RK_IDLE } },
    ],
  },
  kick: {
    name: '6  Kick and cone', phase: 1, wide: 'far', mood: 'mad', line: 'Lets go of the cannon in his left hand and kicks it as it falls: it goes skidding off, hopping and spinning wildly, firing on its own. Meanwhile, four shots in a cone, one at a time.', dur: 4.6,
    ev: [
      // the cannon leaves his hand and falls toward where his foot will meet it
      [0.36, T => { const h = T.rig.J.aL[2], d = rkMuzzle(T.rig.J, 'L').d, k = T.point(13, 2); T.kicked = T.fx.drop(h, Math.atan2(d.y, d.x)); T.kicked.side = 'L'; T.kicked.p = Math.max(0, -Math.asin(clamp(d.u, -1, 1))); T.kicked.vx = (k.x - h.x) / 0.24; T.kicked.vy = (k.y - h.y) / 0.24; }],
      [0.6, T => { const a = T.dir - 0.75, g = T.kicked; if (g) T.fx.kick(g, Math.cos(a) * 640, Math.sin(a) * 640); const f = T.rig.J.l0[2]; T.fx.puff(f.x, f.y, 10, 0, 0, 20, 6, 0.5); rkSparks(T, { x: f.x, y: f.y, u: 12 }, 6); Cam.shake(4, 0.12); if (T.boss) Sfx.play('rkKick'); }],
      ...[0.85, 1.07, 1.29, 1.51].map((t, i) => [t, T => rkLane(T, [0.5, 0.17, -0.17, -0.5][i], 620, 52, 0.52, 'k' + i, 'R')]),
      ...[1.37, 1.59, 1.81, 2.03].map((t, i) => [t, T => rkFire(T, 'R', { lane: 'k' + i })]),
      [2.5, T => rkSmoke(T, 'R', 3)],
      // it comes skidding back to his foot
      [3.05, T => { if (T.kicked) T.kicked.back = T.rig.J.l1[2]; }],
      [3.6, T => { if (T.kicked) T.kicked.taken = true; T.kicked = null; const f = T.rig.J.l1[2]; T.fx.puff(f.x, f.y, 8, 0, 0, 30, 6, 0.5); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE, legs: null }, mood: 'mad' },
      { t: 0.3, p: { hL: { f: 9, s: -12, u: -14 }, vy: -0.2, vp: -1.3, legs: [[-1, 6.6, 0], [2.2, -6.2, 0]] } },
      { t: 0.36, p: { hL: { f: 9, s: -13, u: -13 } }, gL: 'none' },
      { t: 0.48, p: { legs: [[-8, 6, 4], [2.2, -6.2, 0]], lean: 0.3, crouch: 3, twist: 0.2 } },
      { t: 0.6, p: { legs: [[13, 2, 6], [2.2, -6.2, 0]], lean: 0.12, twist: -0.2, crouch: 2.6 } },
      { t: 0.74, p: { legs: [[9, 4, 2], [2.2, -6.2, 0]] } },
      { t: 0.88, p: { legs: [[-1, 6.6, 0], [2.2, -6.2, 0]], lean: 0.1, twist: 0, ...rkArmR(0.5), hL: { f: 4, s: -13, u: -18 }, crouch: 3.2 } },
      { t: 0.95, p: { legs: null } },
      { t: 1.37, p: { ...rkArmR(0.5) } }, { t: 1.59, p: { ...rkArmR(0.17) } }, { t: 1.81, p: { ...rkArmR(-0.17) } }, { t: 2.03, p: { ...rkArmR(-0.5), twist: -0.2 } },
      { t: 2.6, p: { ...RK_REST_R, twist: 0, head: 0, turn: -0.15, legs: [[-1, 6.6, 0], [2.2, -6.2, 0]] } },
      // it comes skidding back; he flicks it up with his foot and catches it without looking
      { t: 3.5, p: { legs: [[-1, 6.6, 0], [4, -6, 4]], turn: 0 } },
      { t: 3.62, p: { legs: [[-1, 6.6, 0], [2.2, -6.2, 0]], hL: { f: 9, s: -12, u: -10 }, vy: 0, vp: -0.6 }, gL: 'gun' },
      { t: 3.75, p: { legs: null } },
      // and spins it once before letting it hang
      ...rkFlourish(3.95, 'L'),
    ],
  },

  // ================= phase 2: the user's "just quicker and deadlier movements". He keeps both cannons
  rise: {
    name: 'Unbound', phase: 2, change: true, wide: true, straight: 0.7, mood: 'mad', line: 'In one motion: both cannons sweep up and cross over his head, then come down and out as he roars, and a violet aura explodes out of him, tearing up the floor. From here every move is faster.', dur: 3.2,
    ev: [
      [0.1, T => { if (T.boss) Sfx.play('rkStrain'); }],
      [0.78, T => { T.auraBurst = 0; T.fx.burst(); if (T.boss) { Sfx.play('rkRoar'); Sfx.play('rkBoom'); } }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // up and across, without stopping
      { t: 0.32, p: { aura: 0, hR: { f: 6, s: 2, u: 14 }, wy: -0.4, wp: 0.4, hL: { f: 6, s: -2, u: 13 }, vy: 0.4, vp: 0.4, head: 0.1, crouch: 2, shrug: 0.5, stand: [[-1, 8.2], [1, -8.2]] } },
      { t: 0.56, p: { aura: 0, hR: { f: 5, s: -4, u: 23 }, wy: -0.7, wp: 0.6, hL: { f: 6, s: 4, u: 22 }, vy: 0.7, vp: 0.6, head: 0.18, crouch: 3, shrug: 1 } },
      // and straight on down and out, chest up, head back, roaring, as the aura blooms
      { t: 0.76, p: { aura: 0 } },
      { t: 0.78, p: { aura: 1, hR: { f: 3, s: 20, u: -12 }, wy: 0.75, wp: -0.75, hL: { f: 3, s: -20, u: -12 }, vy: -0.75, vp: -0.75, head: -0.28, crouch: 2.2, shrug: 0, lean: -0.06 }, mood: 'shout' },
      { t: 0.82, p: { crouch: 2 } },
      { t: 1.0, p: { aura: 1, hR: { f: 3, s: 19.5, u: -13 }, hL: { f: 3, s: -19.5, u: -13 }, crouch: 2.6 } },
      { t: 1.8, p: { head: -0.24, shrug: 0.2 } },
      { t: 2.2, p: { ...RK_HUNT }, mood: 'mad' },
      { t: 3.2, p: { ...RK_HUNT } },
    ],
  },
  hunt: {
    name: 'Hunt', phase: 2, mood: 'mad', line: 'Phase 2\'s walk: quicker, lower, leaning in, both cannons up and half-aimed.', loop: 3, go: 110,
    pose: T => {
      const P = rkWalk(T, 0.6), sw = P.hyaw / 0.16;
      return { ...P, crouch: 2.6 + Math.abs(sw) * 0.5, lean: 0.2, head: -0.02,
        hR: { f: 12 - sw * 2, s: 13, u: -9 }, hL: { f: 12 + sw * 2, s: -13, u: -9 }, wy: 0.22, wp: -0.3 - sw * 0.08, vy: -0.22, vp: -0.3 + sw * 0.08 };
    },
  },
  deadeye: {
    name: 'Deadeye', phase: 2, wide: true, mood: 'mad', line: 'Dashes aside and fires three fast shots; dashes back and fires three more; then plants and lets go with both cannons at once.', dur: 3.2,
    ev: [
      // three rounds fanned out: right gun out to his right, left gun to his left, then the right one straight at you
      // (nearly side by side, two rounds a beat apart read as one round drawn twice)
      [0.42, T => { const c = rkAt(T); [c + 0.18, c - 0.18, c].forEach((a, i) => rkLane(T, a, 620, 46, 0.3, 'a' + i, 'RLR'[i])); }],
      ...[[0.72, 'R', 0], [0.8, 'L', 1], [0.88, 'R', 2]].map(([t, sd, i]) => [t, T => { rkFire(T, sd, { lane: 'a' + i, speed: 900 }); Cam.shake(3, 0.08); }]),
      [1.22, T => { const c = rkAt(T); [c - 0.18, c + 0.18, c].forEach((a, i) => rkLane(T, a, 620, 46, 0.3, 'b' + i, 'LRL'[i])); }],
      ...[[1.52, 'L', 0], [1.6, 'R', 1], [1.68, 'L', 2]].map(([t, sd, i]) => [t, T => { rkFire(T, sd, { lane: 'b' + i, speed: 900 }); Cam.shake(3, 0.08); }]),
      [1.95, T => rkLane(T, 0, 760, 96, 0.45, 'D', 'RL')],
      [2.4, T => { rkFire(T, 'R', { lane: 'D', speed: 1000, blow: 'slug', loud: 1 }); rkFire(T, 'L', { lane: 'D', speed: 1000, blow: 'slug' }); Cam.shake(10, 0.3); for (let i = 0; i < 6; i++) T.fx.puff(T.x + rand(-16, 16), T.y + rand(-10, 10), 2, -Math.cos(T.dir) * 90, -Math.sin(T.dir) * 90, 12, 6, 0.6); }],
      [2.8, T => { rkSmoke(T, 'R', 3); rkSmoke(T, 'L', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT }, mood: 'mad' },
      // a quick dash to his right, skidding, cannons coming up
      { t: 0.22, p: { crouch: 4, lean: 0.24, side: 0.12 } },
      { t: 0.42, p: { s: 26, crouch: 3.6, side: -0.16, lean: 0.12, stand: [[-5, 32], [5, 19.6]], ...rkArmR(0.06, 21, 2), ...rkArmL(-0.04, 21, 2) } },
      { t: 0.72, p: { hR: { f: 18, s: 9, u: 3 }, wy: 0.2, wp: 0.12 }, mood: 'shout' },
      { t: 0.8, p: { ...rkArmR(0.06, 21, 2), hL: { f: 18, s: -9, u: 3 }, vy: -0.2, vp: 0.12 } },
      { t: 0.88, p: { hR: { f: 20, s: 4, u: 3 }, wy: 0, wp: 0.12, ...rkArmL(-0.04, 21, 2) } },
      // and back past where he started, the other way
      { t: 1.02, p: { crouch: 4, side: 0.16, ...rkArmR(0.1, 20, 0) }, mood: 'mad' },
      { t: 1.22, p: { s: -22, crouch: 3.6, side: 0.14, stand: [[-5, -15.2], [5, -28.4]], ...rkArmR(0.04, 21, 2), ...rkArmL(-0.06, 21, 2) } },
      { t: 1.52, p: { hL: { f: 18, s: -9, u: 3 }, vy: -0.2, vp: 0.12 }, mood: 'shout' },
      { t: 1.6, p: { hR: { f: 18, s: 9, u: 3 }, wy: 0.2, wp: 0.12, ...rkArmL(-0.06, 21, 2) } },
      { t: 1.68, p: { ...rkArmR(0.04, 21, 2), hL: { f: 20, s: -4, u: 3 }, vy: 0, vp: 0.12 } },
      // he plants, both cannons together, and lets go
      { t: 1.95, p: { s: -22, crouch: 4.4, lean: 0.14, side: 0, stand: [[-6, -15.2], [6, -28.4]], ...rkArmR(0.02, 22, 3), ...rkArmL(-0.02, 22, 3), shrug: 0.4 }, mood: 'mad' },
      { t: 2.38, p: { crouch: 5, shrug: 0.7 } },
      { t: 2.46, p: { f: -10, crouch: 5.4, lean: 0, shrug: 0, hR: { f: 17, s: 5, u: 5 }, wp: 0.1, hL: { f: 17, s: -5, u: 5 }, vp: 0.1, stand: [[-14, -15.2], [-4, -28.4]] }, mood: 'shout' },
      ...rkFlourish(2.65, 'RL', { ...RK_HUNT, f: -10, s: -22, stand: [[-15, -15.2], [-5, -28.4]] }),
    ],
  },
};

// Three giant cannons, rising out of violet smoke at the arena's edge (the user's first note: "big guns on the side of
// the map, 2 sets"). Each fires one beam straight across, one after another; their lanes are 200 apart, the middle one
// through where you stand when they come. set 0 fires across the line between you and him; set 1, at right angles to
// that, along it. fire: when each one fires, after it appears. Each lane is warned from 0.35 seconds before then.
function rkGiants(T, set, fire) {
  const q = T.aimAt(), u = Math.atan2(q.y - T.y, q.x - T.x), a = set ? u + Math.PI : u + Math.PI / 2, side = a + Math.PI / 2, mid = T.real ? { x: PIT.cx, y: PIT.cy } : T.home;
  const order = Math.random() < 0.5 ? [-1, 0, 1] : [1, 0, -1];
  order.forEach((o, i) => {
    // the lane through this point, from wall to wall, and the giant just inside the wall where it starts
    const px = q.x + Math.cos(side) * o * 200, py = q.y + Math.sin(side) * o * 200, c = Math.cos(a), n = Math.sin(a);
    const R = T.real ? PIT.R - 40 : 700, dx = px - mid.x, dy = py - mid.y, b = dx * c + dy * n, h = Math.sqrt(Math.max(0, R * R - (dx * dx + dy * dy - b * b))), back = b + h;
    const sx = px - c * back, sy = py - n * back, len = 2 * h + 40, gx = sx - c * (RK_GIANT_L / ART_S), gy = sy - n * (RK_GIANT_L / ART_S);
    T.fx.giant(gx, gy, a, fire[i], { len });
  });
}

// Where the mortar's twelve bombs come down: three on you (one right where you stand), the rest scattered over the
// floor round him, none in the wall. fuse: how long each sits before it goes off.
function rkBombSpots(T) {
  const q = T.aimAt(), L = [];
  for (let i = 0; i < 12; i++) {
    let p;
    if (i === 3) p = { x: q.x, y: q.y };
    else if (i === 7 || i === 10) { const a = rand(TAU), r = rand(110, 170); p = { x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r }; }
    else { const a = hash2(i, 3) * TAU + rand(-0.3, 0.3), r = 150 + hash2(i, 4) * 380; p = { x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r * 0.85 }; }
    if (T.real) { p.r = 96; pitClamp(p, 10); }
    L.push({ x: p.x, y: p.y, fuse: 0.55 + hash2(i, 6) * 0.9 });
  }
  return L;
}

// ================= the fight's own: standing between moves, coming in, reeling, knocked down, getting up, the end
// down on his left knee, the right foot planted ahead; he leans on the right cannon, its muzzle on the ground
const RK_KNEEL = { stand: null, legs: [[7, 7, 0], [-17, -5, 2]], crouch: 18, lean: 0.24, head: 0.22, shift: 0, hips: 0.1, side: 0.04, twist: 0.1, hyaw: 0.08, turn: 0, tilt: 0.04, shrug: 0.5,
  hR: { f: 10, s: 14, u: -23 }, wy: 0.25, wp: -0.33, hL: { f: 4, s: -14, u: -24 }, vy: -0.3, vp: -0.36 };   // (the long barrels laid flatter, so the mouths rest on the floor)
// A cannon leaving his hand (his end): from where his hand holds it, pointing as it points, with the hand's own speed.
function rkLetGo(T, side) {
  const J = T.rig.J, h = (side === 'R' ? J.aR : J.aL)[2], was = T.handWas && T.handWas[side], m = rkMuzzle(J, side);
  const v = was ? { x: (h.x - was.x) / STEP, y: (h.y - was.y) / STEP, u: (h.u - was.u) / STEP } : { x: 0, y: 0, u: 0 };
  T.fx.let(h, m.d, { x: clamp(v.x, -120, 120), y: clamp(v.y, -120, 120), u: clamp(v.u, -200, 0) }).side = side;
}
// the taunt, moved later by `by` seconds, after a still, hat-low wait
const rkLater = (A, by) => ({ ev: A.ev.map(([t, f]) => [t + by, f]), keys: A.keys.slice(1).map(k => ({ ...k, t: k.t + by })) });
Object.assign(RK_ACTS, {
  // between moves: still, breathing, the cannons low (in phase 2, lower and leaning in, the cannons half up)
  stand: { name: 'Standing', loop: 4, mood: 'mad', pose: T => rkBreathe({ ...(T.p2 ? RK_HUNT : RK_IDLE) }, T.clock, 0.8) },
  // the first time: standing in the street with his hat down. Then he looks up, spins a cannon up, levels it at you
  // and laughs low
  arrive: {
    name: 'Arrival', mood: 'mad', dur: 5.8, breathe: 0.6, straight: 0.85,
    ev: [[0.3, T => rkSmoke(T, 'R', 3)], [1.6, T => { if (T.boss) Sfx.play('rkSpurs'); }], [2.4, T => { if (T.boss) Sfx.play('rkCock'); }], [3.3, T => { if (T.boss) Sfx.play('rkLaugh'); }], ...rkLater(RK_ACTS.taunt, 1.8).ev],
    keys: [
      { t: 0, p: { ...RK_IDLE, head: 0.2, crouch: 2.6, shrug: 0.5 }, mood: 'mad' },
      { t: 1.4, p: { head: 0.22, crouch: 2.8, shrug: 0.6, turn: -0.06 } },
      { t: 1.8, p: { ...RK_IDLE, head: 0.16 } },
      ...rkLater(RK_ACTS.taunt, 1.8).keys,
    ],
  },
  // after that: only the taunt
  arrive2: { ...RK_ACTS.taunt, name: 'Arrival (again)', ev: [[0.7, T => { if (T.boss) Sfx.play('rkCock'); }], [1.7, T => { if (T.boss) Sfx.play('rkLaugh'); }], ...RK_ACTS.taunt.ev] },
  // a part broken: thrown back a step, head snapped back, arms flung out; he catches himself
  jar: {
    name: 'Jarred', mood: 'shout', dur: 0.95, loose: true,
    keys: [
      { t: 0, p: { ...RK_IDLE } },
      { t: 0.1, p: { f: -9, lean: -0.24, head: -0.26, shrug: 0.8, twist: -0.2, crouch: 2, hR: { f: 1, s: 19, u: -8 }, wy: 0.9, wp: -0.4, hL: { f: 1, s: -19, u: -8 }, vy: -0.9, vp: -0.4, stand: [[-10, 7.6], [-4, -6.4]] }, mood: 'shout' },
      { t: 0.42, p: { f: -13, lean: 0.12, head: 0.06, shrug: 0.2, twist: 0.06, crouch: 3.4, stand: [[-15.6, 6.6], [-9.6, -6]] }, mood: 'mad' },
      { t: 0.95, p: { ...RK_IDLE, f: -13, stand: [[-15.6, 6.6], [-9.6, -6]] } },
    ],
  },
  // staggered: down on one knee, his weight on the cannons, head hanging. It holds until he gets up
  down: {
    name: 'Knocked down', mood: 'mad', dur: 1.1, breathe: 1.4, loose: true,
    ev: [[0.62, T => { const f = T.rig.J.l1[1]; T.fx.puff(f.x, f.y, 4, 0, 0, 14, 6, 0.6); Cam.shake(5, 0.2); if (T.boss) Sfx.play('rkKneel'); }]],
    keys: [
      { t: 0, p: { ...RK_IDLE, legs: null } },
      { t: 0.14, p: { f: -6, lean: -0.18, head: -0.24, shrug: 0.8, crouch: 3, hR: { f: 2, s: 18, u: -10 }, wy: 0.8, wp: -0.5, hL: { f: 2, s: -18, u: -10 }, vy: -0.8, vp: -0.5, legs: [[-4, 7, 0], [-9, -6, 0]] }, mood: 'shout' },
      { t: 0.4, p: { f: -6, crouch: 9, lean: 0.2, head: 0.1, legs: [[3, 7, 0], [-12, -6, 3]] } },
      { t: 0.62, p: { ...RK_KNEEL, f: -6, crouch: 20, head: 0.3, wp: -0.1, vp: -0.14 }, mood: 'mad' },
      { t: 1.1, p: { ...RK_KNEEL, f: -6 } },
    ],
  },
  // up again: he pushes up off his knee, rolls his shoulders, and spins both cannons once
  getup: {
    name: 'Getting up', mood: 'mad', dur: 1.55,
    keys: [
      { t: 0, p: { ...RK_KNEEL } },
      { t: 0.3, p: { crouch: 14, lean: 0.4, head: 0.1, wp: -0.02, vp: -0.05, legs: [[9, 7, 0], [-6, -6, 3]] } },
      { t: 0.62, p: { ...RK_IDLE, crouch: 3, lean: 0.1, head: 0.04, shrug: 0.6, wp: -0.45, vp: -0.45, legs: [[3, 7, 0], [-2, -6, 0]] } },
      { t: 0.78, p: { legs: null, shrug: 0, wp: RK_IDLE.wp, vp: RK_IDLE.vp } },
      ...rkFlourish(0.95, 'RL'),
    ],
  },
  // The end. Thrown back, he goes down on one knee. He brings one cannon up at you and holds it there, shaking;
  // it sinks, and slips out of his hand, then the other. He looks up at you and laughs, low, once more, and
  // comes apart into violet smoke from his feet up. His cannons stay lying in the street.
  dying: {
    name: 'The end', mood: 'shout', dur: 8.4, change: true, loose: true, straight: 0.8,
    ev: [
      [0.05, T => { if (T.boss) Sfx.play('rkRoar', 0.5); }],
      [0.72, T => { const f = T.rig.J.l1[1]; T.fx.puff(f.x, f.y, 4, 0, 0, 14, 6, 0.6); Cam.shake(5, 0.2); if (T.boss) Sfx.play('rkKneel'); }],
      [1.9, T => { if (T.boss) Sfx.play('rkCock'); }],
      // each cannon is let go from the hand, as it is held, and carries on the way the hand was moving
      [3.62, T => rkLetGo(T, 'R')],
      [4.36, T => rkLetGo(T, 'L')],
      [4.95, T => { if (T.boss) Sfx.play('rkLaugh', 1); }],
      [6.0, T => { if (T.boss) Sfx.play('rkFade'); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE, legs: null, aura: 0 }, mood: 'shout' },
      { t: 0.16, p: { f: -10, lean: -0.26, head: -0.3, shrug: 0.9, twist: -0.24, crouch: 2.4, hR: { f: 0, s: 19, u: -7 }, wy: 0.9, wp: -0.4, hL: { f: 0, s: -19, u: -7 }, vy: -0.9, vp: -0.4, legs: [[-8, 7, 0], [-14, -6, 0]] } },
      { t: 0.46, p: { f: -12, crouch: 10, lean: 0.24, head: 0.12, legs: [[-4, 7, 0], [-20, -6, 3]] } },
      { t: 0.72, p: { ...RK_KNEEL, f: -12, crouch: 20, head: 0.32, wp: 0.02, vp: -0.02 }, mood: 'mad' },
      { t: 1.4, p: { ...RK_KNEEL, f: -12, head: 0.26, wp: -0.26, vp: -0.28 } },
      // the right cannon comes up, slow, and levels at you, shaking
      { t: 2.2, p: { ...rkArmR(0.05, 21, 1), head: 0.02, lean: 0.22, shrug: 0.7, twist: -0.1 } },
      { t: 2.45, p: { hR: { f: 20.6, s: 6.4, u: 2.4 }, wp: 0.06 } },
      { t: 2.65, p: { hR: { f: 21, s: 5.4, u: 1.2 }, wp: -0.02 } },
      { t: 2.85, p: { hR: { f: 20.4, s: 6.2, u: 1.8 }, wp: 0.04, head: 0.04 } },
      // it's too heavy now: the arm gives, slowly at first, the muzzle dipping ahead of the hand, his head going down with it
      { t: 3.1, p: { hR: { f: 20, s: 7, u: -1.5 }, wp: -0.12, head: 0.08, shrug: 0.6 } },
      { t: 3.45, p: { hR: { f: 16, s: 11, u: -8 }, wy: 0.25, wp: -0.45, head: 0.18, shrug: 0.4, lean: 0.28 } },
      // the fingers open low over the ground and the cannon slips out; the empty hand carries on down and hangs
      { t: 3.62, p: { hR: { f: 14, s: 13, u: -8 }, wy: 0.35, wp: -0.5 }, gR: 'none' },
      { t: 3.95, p: { hR: { f: 11, s: 14, u: -22 }, head: 0.24, shrug: 0.2, twist: -0.02 } },
      // then the left: his shoulders sag, the arm swings in a little, and it slides out of that hand too
      { t: 4.1, p: { hL: { f: 9, s: -12, u: -10 }, vy: -0.15, vp: -0.32, shrug: 0, lean: 0.32, head: 0.28 } },
      { t: 4.36, p: { hL: { f: 8, s: -11, u: -10 }, vp: -0.36 }, gL: 'none' },
      { t: 4.6, p: { hL: { f: 6, s: -13, u: -25 }, lean: 0.3 } },
      // he looks up at you, and laughs
      { t: 4.95, p: { head: -0.08, lean: 0.24, shrug: 0.6, aura: 0 }, mood: 'cackle' },
      { t: 5.8, p: { head: -0.02, shrug: 0.3 } },
      // and comes apart
      { t: 6.0, p: { aura: 0.6 }, mood: 'mad' },
      { t: 7.3, p: { aura: 1, head: 0.06 } },
      { t: 8.4, p: { aura: 1 } },
    ],
  },
});

// ================= his dark energy: six more (the user, 2026-12-03: "make them sick... 'damn this guy's got style'")
// Phase 1: Bank Shot, Six Graves, Dead Halo. Phase 2: Phantom Draw, Eclipse, Last Rites.

// Where a round fired from (x, y) along a goes, banking off the wall: n legs, each a lane (what it can hit)
function rkBankPath(x, y, a, n = 3) {
  const L = [], R = PIT.R - 14;
  for (let i = 0; i < n; i++) {
    const len = Math.max(30, pitRay(x, y, a, 14));
    L.push({ k: 'lane', x, y, ang: a, len, w: 52 });
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, nx = (ex - PIT.cx) / R, ny = (ey - PIT.cy) / R, dx = Math.cos(a), dy = Math.sin(a), dot = dx * nx + dy * ny;
    a = Math.atan2(dy - 2 * dot * ny, dx - 2 * dot * nx); x = ex; y = ey;
  }
  return L;
}
// Which way to fire it so it comes back at q off the wall: every way is tried (except straight at q), and the one whose
// later legs run nearest q is kept
function rkBankAim(x, y, q) {
  const at = Math.atan2(q.y - y, q.x - x);
  let best = at + 1.1, bd = 1e9;
  for (let a = -Math.PI; a < Math.PI; a += 0.01) {
    const g = at + a;
    if (Math.abs(a) < 0.6) continue;
    const P = rkBankPath(x, y, g, 3);
    for (let i = 1; i < 3; i++) { const L = P[i], c = Math.cos(L.ang), n = Math.sin(L.ang), al = (q.x - L.x) * c + (q.y - L.y) * n, pe = Math.abs(-(q.x - L.x) * n + (q.y - L.y) * c); if (al > 80 && al < L.len && pe < bd) { bd = pe; best = g; } }
  }
  return best;
}
// Six Graves: one right where you stand, five round it
function rkGraveSpots(T) {
  const q = T.aimAt(), a0 = rand(TAU), L = [{ x: q.x, y: q.y }];
  for (let k = 0; k < 5; k++) L.push({ x: q.x + Math.cos(a0 + k * TAU / 5) * 135, y: q.y + Math.sin(a0 + k * TAU / 5) * 135 });
  if (T.real) for (const p of L) { p.r = 72; pitClamp(p, 10); }
  return L;
}
const RK_BANK = 1.1;   // how far round to his right the Bank Shot goes off, from where he faces
const rkHold = (t, o = {}) => ({ t, p: { ...RK_IDLE, wp: RK_IDLE.wp - TAU, vp: RK_IDLE.vp - TAU, ...o } });

Object.assign(RK_ACTS, {
  // He spins the right cannon up and fires it out to his side without even looking at it, his eyes on you. The round
  // goes off the wall, and again, and comes back at you. Every leg of its way is warned.
  bank: {
    name: 'Bank shot', phase: 1, wide: 'far', mood: 'mad', dur: 2.6, straight: 0.9, line: 'Fires out to his side without looking; the round banks off the wall twice and comes back at you.',
    ev: [
      [0.4, T => { const P = (T.bank = rkBankPath(T.x, T.y, T.dir + RK_BANK, 3)); let at = 0.65; for (const L of P) { at += L.len / 1300; T.fx.warn(L, at); } T.bankLock = rkAim(T, 'R', P[0].ang); if (T.boss) Sfx.play('rkCock'); }],
      [1.05, T => { const m = rkMuzzle(T.rig.J, 'R'); T.bankLock.fired = T.t; T.bankLock.end = T.t + 0.1; T.fx.shoot(m, 0, { speed: 1300, lane: T.bank[0], path: T.bank.slice(1), blow: 'hex', col: 'hex', big: 1, life: 9, loud: 1 }); const s = T.kick('R', 'big'); if (s) s.hex = true; Cam.shake(5, 0.15); }],
      [1.9, T => rkSmoke(T, 'R', 3)],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.28, p: { hR: { f: 9, s: 13, u: -11 }, wy: 0.6, wp: -0.35, shrug: 0.2, head: 0.05 } },
      { t: 0.55, p: { hR: { f: 12, s: 17, u: -4 }, wp: -0.35 - TAU } },
      // out to the side; he looks at you, not at the gun
      { t: 0.78, p: { ...rkArmR(RK_BANK, 21, 2), wp: -TAU, turn: -0.4, head: -0.03, twist: 0.16, tilt: -0.07, shrug: 0.1 } },
      { t: 1.0, p: { ...rkArmR(RK_BANK + 0.02, 21, 2.2), wp: 0.02 - TAU } },
      { t: 1.05, p: { ...rkArmR(RK_BANK, 21, 2), wp: -TAU }, mood: 'shout' },
      { t: 1.15, p: { hR: { f: Math.cos(RK_BANK) * 18, s: Math.sin(RK_BANK) * 18 + 5, u: 5 }, wp: 0.2 - TAU, shrug: 0.4, twist: 0.1 } },
      { t: 1.5, p: { ...rkArmR(RK_BANK, 20, 4), wp: 0.25 - TAU, turn: -0.3, shrug: 0.1 }, mood: 'cackle' },
      { t: 1.95, p: { ...RK_REST_R, wp: RK_IDLE.wp - TAU, turn: -0.1, twist: 0.1, tilt: 0.03 } },
      rkHold(2.6, { vp: RK_IDLE.vp }),
    ],
  },
  // Both cannons from the hip, down into the floor round you, left, right, left: six rounds, and where each goes in a
  // violet sigil burns. He spins the cannons and lets them hang, and the graves erupt, one after another.
  graves: {
    name: 'Six graves', phase: 1, wide: 'far', mood: 'mad', dur: 3.3, line: 'Six hip shots into the floor round you; each leaves a sigil, and they erupt into pillars of dark energy one after another.',
    ev: [
      [0.3, T => {
        T.drops = rkGraveSpots(T);
        T.drops.forEach((q, i) => { const sd = i % 2 ? 'L' : 'R', h = (sd === 'R' ? T.rig.J.aR : T.rig.J.aL)[2], d = Math.hypot(q.x - h.x, q.y - h.y); q.lock = rkAim(T, sd, Math.atan2(q.y - h.y, q.x - h.x), { pitch: -Math.atan2(h.u, d), at: q }); });
      }],
      ...[0, 1, 2, 3, 4, 5].map(i => [0.55 + i * 0.11, T => {
        // (fired along the line the gun is held on, from its hand to the grave, so the round leaves straight down the barrel)
        const side = i % 2 ? 'L' : 'R', m = rkMuzzle(T.rig.J, side), q = T.drops[i], h = (side === 'R' ? T.rig.J.aR : T.rig.J.aL)[2], d = Math.hypot(q.x - m.x, q.y - m.y);
        q.lock.fired = T.t; q.lock.end = T.t + 0.06;
        T.fx.shoot(m, Math.atan2(q.y - h.y, q.x - h.x), { speed: 1700, life: d / 1700, blow: null, col: 'hex', floor: true, exact: true });
        const s = T.kick(side, 'mid'); if (s) s.hex = true;
        T.fx.sigil(q.x, q.y, 72, 0.95 + i * 0.09);
      }]),
      [1.4, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.38, p: { hR: { f: 17, s: 9, u: -6 }, wy: 0.1, wp: -0.45, hL: { f: 17, s: -9, u: -6 }, vy: -0.1, vp: -0.45, crouch: 2.6, lean: 0.12, head: 0.02, shrug: 0.3 } },
      // braced from the hip while the six go out (each one's kick is the shot's own), his weight rocking forward
      { t: 0.55, p: { crouch: 3.2, lean: 0.16, shrug: 0.5 }, mood: 'shout' },
      { t: 1.0, p: { crouch: 3, lean: 0.12, shrug: 0.4 } },
      { t: 1.3, p: { hR: { f: 9, s: 13, u: -11 }, wy: 0.15, wp: -0.35, hL: { f: 9, s: -13, u: -11 }, vy: -0.15, vp: -0.35, crouch: 1.4, lean: 0.04, shrug: 0.1 }, mood: 'mad' },
      { t: 1.6, p: { wp: -0.35 - TAU, vp: -0.35 - TAU } },
      // and lets them hang while the graves go up, one after another
      rkHold(1.85, { head: -0.05, tilt: 0.06 }),
      { t: 2.0, p: { shrug: 0.4 }, mood: 'cackle' },
      { t: 2.8, p: { shrug: 0, head: 0.06, tilt: 0.02 }, mood: 'mad' },
      rkHold(3.3),
    ],
  },
  // He spins on his heel with both arms out; every round he fires stops dead in the air a step from him, until he
  // stands in a ring of them. He crosses his cannons, snaps them down, and the whole ring fires outward. Then both
  // cannons at the sky: a second ring, between the lines of the first, and down again. Close in, inside the ring, is safe.
  halo: {
    name: 'Dead halo', phase: 1, wide: true, mood: 'mad', dur: 3.9, line: 'Spins and his rounds freeze in a ring round him; he snaps the cannons down and they all fire outward. Then a second ring, offset.',
    ev: [
      ...Array.from({ length: 12 }, (_, k) => [0.27 + k * 0.1, T => {
        const R = k % 2 === 0, m = rkMuzzle(T.rig.J, R ? 'R' : 'L'), a = Math.atan2(m.d.y, m.d.x);
        rkFire(T, R ? 'R' : 'L', { blow: null, col: 'hex', life: 0.05, speed: 1000, quiet: true, kick: 'mid' });
        T.fx.hang(m.x + Math.cos(a) * 55, m.y + Math.sin(a) * 55, m.u, a, 2.05 - (0.27 + k * 0.1) * 1);
        if (T.boss) Sfx.play('rkShot');
      }]),
      [2.35, T => { rkFire(T, 'R', { air: 1 }); rkFire(T, 'L', { air: 1 }); const b = T.ang + TAU / 24; for (let k = 0; k < 12; k++) { const a = b + k * TAU / 12; T.fx.hang(T.x + Math.cos(a) * 95, T.y + Math.sin(a) * 95, 42, a, 0.8); } }],
      [3.4, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      { t: 0.22, p: { ...rkArmR(1.5, 22, 2), ...rkArmL(-1.5, 22, 2), crouch: 2.6, spin: 0, shrug: 0.3, head: 0.02 }, mood: 'shout' },
      { t: 0.84, p: { spin: Math.PI } },
      { t: 1.45, p: { spin: TAU, crouch: 3 } },
      // cannons crossed in front of his chest, muzzles up
      { t: 1.65, p: { hR: { f: 8, s: -4, u: 4 }, wy: -0.5, wp: 1.2, hL: { f: 8, s: 4, u: 3 }, vy: 0.5, vp: 1.2, crouch: 2, head: 0.12, shrug: 0.5 }, mood: 'mad' },
      { t: 1.95, p: { hR: { f: 8.4, s: -4, u: 5 }, hL: { f: 8.4, s: 4, u: 4 }, shrug: 0.7 } },
      // snapped down and out: the ring fires
      { t: 2.05, p: { hR: { f: 4, s: 19, u: -14 }, wy: 0.8, wp: -0.8, hL: { f: 4, s: -19, u: -14 }, vy: -0.8, vp: -0.8, head: -0.1, shrug: 0, crouch: 3.2 }, mood: 'shout' },
      // both at the sky
      { t: 2.3, p: { hR: { f: 3, s: 10, u: 20 }, wy: 0, wp: 1.5, hL: { f: 3, s: -10, u: 20 }, vy: 0, vp: 1.5, head: -0.08, crouch: 2.4 } },
      { t: 2.45, p: { hR: { f: 3, s: 10, u: 19 }, hL: { f: 3, s: -10, u: 19 }, crouch: 3 } },
      { t: 3.0, p: { hR: { f: 6, s: 12, u: 8 }, wp: 0.6, hL: { f: 6, s: -12, u: 8 }, vp: 0.6, head: 0.04 }, mood: 'mad' },
      { t: 3.15, p: { hR: { f: 4, s: 19, u: -14 }, wy: 0.8, wp: -0.8, hL: { f: 4, s: -19, u: -14 }, vy: -0.8, vp: -0.8, head: -0.1, crouch: 3.2 }, mood: 'shout' },
      { t: 3.6, p: { ...RK_IDLE }, mood: 'cackle' },
      { t: 3.9, p: { ...RK_IDLE }, mood: 'mad' },
    ],
  },
  // He tips his hat down and comes apart into smoke. A moment later he's at your side, low, cannons crossed at his
  // hips, and draws both: a cone of rounds at point blank.
  phantom: {
    name: 'Phantom draw', phase: 2, wide: true, mood: 'mad', dur: 2.5, line: 'Comes apart into smoke and reforms at your flank, crouched, cannons crossed; quick-draws both into a cone.',
    ev: [
      [0.05, T => { if (T.boss) Sfx.play('rkVanish'); }],
      [0.2, T => { for (let i = 0; i < 18; i++) T.fx.wispAt(T.x, T.y, 34); }],
      [0.42, T => {
        const q = T.aimAt(), side = Math.random() < 0.5 ? 1 : -1, a = Math.atan2(T.y - q.y, T.x - q.x) + side * 1.75, spot = { x: q.x + Math.cos(a) * 200, y: q.y + Math.sin(a) * 200, r: 40 };
        if (T.real) pitClamp(spot, 30);
        T.base = { x: spot.x, y: spot.y }; T.x = spot.x; T.y = spot.y; T.dir = T.ang = Math.atan2(q.y - spot.y, q.x - spot.x); T.late = 0;
        T.rig.reset(spot.x, spot.y, T.dir);
        for (let i = 0; i < 18; i++) T.fx.wispAt(spot.x, spot.y, 34);
        if (T.boss) Sfx.play('rkVanish');
      }],
      [0.56, T => T.fx.warn({ k: 'cone', x: T.x, y: T.y, ang: T.dir, span: 1.0, r: 320 }, 0.5, 'phantom')],
      // one heavy round out of each cannon at once (two each, a hair apart, read as a glitch)
      [1.06, T => { for (const sd of 'RL') rkFire(T, sd, { blow: null, col: 'hex', life: 0.42, speed: 760, quiet: true, kick: 'big' }); if (T.boss) Sfx.play('rkBlast', 1); Cam.shake(6, 0.15); }],
      [1.7, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT, veil: 0 }, mood: 'mad' },
      { t: 0.2, p: { head: 0.24, crouch: 3.6, shrug: 0.4, veil: 0.2 } },
      { t: 0.4, p: { veil: 1, crouch: 4.4 } },
      // (where he reforms) low, the cannons crossed at his hips
      { t: 0.45, p: { veil: 1, crouch: 5, lean: 0.26, head: 0.08, hR: { f: 4, s: -6, u: -10 }, wy: -1.2, wp: -0.6, hL: { f: 4, s: 6, u: -10 }, vy: 1.2, vp: -0.6, shrug: 0.5, stand: [[-4, 8], [4, -8]] } },
      { t: 0.72, p: { veil: 0 } },
      { t: 0.96, p: { ...rkArmR(0.2, 22, 2), ...rkArmL(-0.2, 22, 2), crouch: 3.6, lean: 0.18, head: -0.02, shrug: 0.2 }, mood: 'shout' },
      { t: 1.06, p: { ...rkArmR(0.2, 22, 2), ...rkArmL(-0.2, 22, 2) } },
      { t: 1.16, p: { hR: { f: 18, s: 9, u: 4 }, wp: 0.08, hL: { f: 18, s: -9, u: 4 }, vp: 0.08, lean: 0.04, shrug: 0.5 } },
      { t: 1.5, p: { ...rkArmR(0.2, 20, 0), ...rkArmL(-0.2, 20, 0), shrug: 0.1 }, mood: 'cackle' },
      { t: 1.95, p: { ...RK_HUNT }, mood: 'mad' },
      { t: 2.5, p: { ...RK_HUNT } },
    ],
  },
  // Both cannons forced together, and the charge in its mouth is violet, not brass. What comes out is slow: a black
  // orb that drifts at you and drags you toward it, then falls in on itself.
  eclipse: {
    name: 'Eclipse', phase: 2, wide: 'far', mood: 'mad', dur: 3.4, line: 'Fuses the cannons and fires a slow black orb that drags you in, then implodes.',
    ev: [
      [0.62, T => { const a = rkHands(T); for (let i = 0; i < 10; i++) T.fx.puff(a.x + rand(-8, 8), a.y + rand(-6, 6), a.u + rand(-4, 4), rand(-70, 70), rand(-50, 50), rand(-10, 50), rand(4, 7), 0.6); rkSparks(T, a, 12); Cam.shake(5, 0.15); if (T.boss) Sfx.play('rkFuse'); }],
      [0.9, T => { if (T.boss) Sfx.play('rkCharge'); }],
      [1.35, T => { const m = rkMuzzle(T.rig.J, 'R', true); T.fx.orb(m, T.aimAt(), 3.0); T.fx.flash(m, T.dir, 2.4, 'hex'); Cam.shake(8, 0.3); if (T.boss) Sfx.play('rkBlast', 1); for (let i = 0; i < 6; i++) T.fx.puff(T.x + rand(-16, 16), T.y + rand(-10, 10), 2, -Math.cos(T.dir) * 90, -Math.sin(T.dir) * 90, 12, 6, 0.6); }],
      [2.2, T => rkSparks(T, rkHands(T), 14)],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT }, mood: 'mad' },
      { t: 0.36, p: { hR: { f: 10, s: 20, u: -4 }, wy: 0.9, wp: 0, hL: { f: 10, s: -20, u: -4 }, vy: -0.9, vp: 0, crouch: 3, shrug: 0.8 } },
      { t: 0.62, p: { hR: { f: 18, s: 1.5, u: -6 }, wy: 0, wp: 0, hL: { f: 18, s: -1.5, u: -6 }, vy: 0, vp: 0, crouch: 4, shrug: 1.1, fused: 0 } },
      { t: 0.66, p: { fused: 1, dark: 1 } },
      { t: 0.9, p: { hR: { f: 13, s: 4, u: -3 }, hL: { f: 17, s: -1, u: -1 }, wy: 0, wp: 0.12, crouch: 5, lean: 0.14, shrug: 0.3, charge: 0, head: 0, stand: [[-6, 8.4], [6, -8.4]] } },
      { t: 1.3, p: { charge: 1, shrug: 1.2, crouch: 6 }, mood: 'shout' },
      { t: 1.42, p: { f: -12, charge: 0, lean: -0.04, crouch: 6.6, hR: { f: 10, s: 4, u: 4 }, hL: { f: 14, s: -1, u: 6 }, wp: 0.5, shrug: 0.2, stand: [[-16, 8.4], [-6, -8.4]] } },
      { t: 1.9, p: { f: -14, lean: 0.08, crouch: 5, hR: { f: 12, s: 4, u: -2 }, hL: { f: 16, s: -1, u: 0 }, wp: 0.15, stand: [[-18, 8.4], [-8, -8.4]] }, mood: 'cackle' },
      { t: 2.2, p: { fused: 0, dark: 0, hR: { f: 9, s: 16, u: -12 }, wy: 0.5, wp: -0.8, hL: { f: 9, s: -16, u: -12 }, vy: -0.5, vp: -0.8, crouch: 4 }, mood: 'mad' },
      { t: 2.9, p: { ...RK_HUNT, f: -14, stand: [[-19, 6.8], [-9, -6.4]] } },
      { t: 3.4, p: { ...RK_HUNT, f: -14, stand: [[-19, 6.8], [-9, -6.4]] } },
    ],
  },
  // He turns his back on you. The cannon goes up over his shoulder, pointing back at you, and he looks at you over it.
  // A crosshair follows you; it locks; the shot is a rail of black and violet straight down it. Move once it locks.
  rites: {
    name: 'Last rites', phase: 2, wide: 'far', mood: 'mad', dur: 3.6, straight: 0.25, line: 'Turns his back, rests a cannon over his shoulder and tracks you with a crosshair. It locks, then a black-violet rail shot.',
    tick(T, dt) {
      const t = T.t;
      if (t < 0.32 || T.riteDone) return;
      const q = T.aimAt();
      if (T.riteA === undefined) T.riteA = T.dir + Math.PI;
      if (t < 1.75) T.riteA = turnToward(T.riteA, Math.atan2(q.y - T.y, q.x - T.x), 1.7 * dt);
      if (!T.riteLock) T.riteLock = rkAim(T, 'R', T.riteA, { pitch: 0.02 });
      T.riteLock.ang = T.riteA;
      // (from the muzzle, which is where the shot will come from)
      const m = rkMuzzle(T.rig.J, 'R'), x = m.x, y = m.y;
      T.riteL = { k: 'lane', x, y, ang: T.riteA, len: T.real ? Math.max(60, pitRay(x, y, T.riteA, 6)) : 900, w: 64 };
      T.fx.aim(T.riteL, clamp((t - 0.32) / 1.88, 0, 1), t >= 1.75);
    },
    ev: [
      [0.0, T => { T.riteA = undefined; T.riteDone = false; T.riteLock = null; }],
      [0.35, T => { if (T.boss) Sfx.play('rkCock'); }],
      // locked: from here the crosshair is an ordinary warning, still, flickering until the shot
      [1.75, T => { if (T.boss) Sfx.play('rkLock'); T.riteDone = true; T.fx.track = null; T.fx.warn(T.riteL, 0.45); }],
      [2.2, T => {
        const L = T.riteL, m = rkMuzzle(T.rig.J, 'R');
        T.riteLock.fired = T.t; T.riteLock.end = T.t + 0.12;
        T.fx.beam({ x: L.x, y: L.y, u: m.u }, L.ang, L.len, 70, 0.42, false, L, 'rite', 'hex');
        T.fx.flash(m, L.ang, 2.6, 'hex'); Cam.shake(12, 0.3);
      }],
      [2.6, T => rkSmoke(T, 'R', 3)],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT }, mood: 'mad' },
      // over the shoulder, pointing back; he looks back at you along it
      { t: 0.32, p: { hR: { f: -2, s: 9, u: 9 }, wy: 3.0, wp: 0.05, hL: { f: 4, s: -14, u: -18 }, vy: -0.4, vp: -1, turn: 0.95, tilt: 0.1, head: 0.02, lean: 0.06, crouch: 1.8, twist: 0.2, shrug: 0.4 } },
      { t: 1.75, p: { hR: { f: -2.4, s: 9, u: 9.4 }, wp: 0.02, turn: 1.0, head: 0.06, shrug: 0.5 } },
      { t: 2.15, p: { hR: { f: -2.2, s: 9, u: 9.2 }, wp: 0.03 } },
      // the kick of it throws the cannon up and him a step forward
      { t: 2.25, p: { f: 6, hR: { f: 1, s: 10, u: 15 }, wp: 0.7, lean: 0.14, shrug: 0.8, head: 0.1, stand: [[1, 6.8], [11, -6.4]] }, mood: 'shout' },
      { t: 2.6, p: { hR: { f: 0, s: 10, u: 12 }, wp: 0.4, shrug: 0.3, turn: 0.8 }, mood: 'cackle' },
      // brought round in front with a spin, and he turns back to you
      { t: 2.85, p: { hR: { f: 9, s: 13, u: -10 }, wy: 0.4, wp: -0.4, turn: 0.2, twist: 0, tilt: 0 } },
      { t: 3.1, p: { wp: -0.4 - TAU } },
      { t: 3.6, p: { ...RK_HUNT, f: 6, wp: RK_HUNT.wp - TAU, stand: [[1, 6.8], [11, -6.4]] }, mood: 'mad' },
    ],
  },
});
