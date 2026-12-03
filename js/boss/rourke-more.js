'use strict';
// Rourke's later moves (the user, 2026-12-03: "a few more creative moves added ... and a sort of like desperation
// attack where he goes all out"). Three old gunslinger's tricks, and his last stand:
//   fan     Fan the hammer: one cannon at the hip, the other hand slapping its hammer, seven rounds sweeping across a
//           fan with one lane left out; then the other cannon sweeps back, the gap somewhere else
//   brass   Spent brass: he breaks both drums and flings the empty casings out; they scatter round him, rattle and pop
//           one after another, and as the last goes he snaps the drums shut and fires at you
//   kata    Gun kata: three steps in at you, both cannons snapped out opposite ways on each step, the line turning
//           each time; then a spin, and both at you
//   noon    High Noon, once, when he's nearly finished: a bell, he shoots the night open and the street turns to
//           blazing midday. He's gone in smoke and comes back a ghost; his shadow peels out of him, and the two swoop
//           round you leaving echoes of themselves that fire a moment later, then he leaves five round you and one
//           round runs a star between them. Then the draw: three
//           tolls, their sights lock, and they fire as one. The ghost leaves him, the night comes back, and he's
//           spent: down on one knee, open
// Everything that hurts is warned, as with all his moves. Phase 1 gets the fan and the brass; phase 2 all three.

// ---- Fan the hammer
const RK_FAN = { n: 7, step: 0.23, every: 0.065 };
// lane i of a fan: the right cannon sweeps from its right across to its left; the left one from its left to its right
const rkFanA = (T, side, i) => T.fanC + (side === 'R' ? 3 - i : i - 3) * RK_FAN.step;
function rkFanWarn(T, side, key, gap, wait) {
  T.fanC = rkAt(T);
  for (let i = 0; i < RK_FAN.n; i++) if (i !== gap) rkLane(T, rkFanA(T, side, i), 620, 44, wait + i * RK_FAN.every, key + i, side);
}
// its rounds, one a beat; the gap keeps its beat, so you hear it
const rkFanShots = (t0, side, key, g) => Array.from({ length: RK_FAN.n }, (_, i) => [t0 + i * RK_FAN.every, T => {
  if (i === T.fanGap[g]) return;
  rkFire(T, side, { lane: key + i, speed: 900, kick: i === RK_FAN.n - 1 ? 'big' : 'small' });
  Cam.shake(1.5, 0.05);
}]);
// the free hand slapping back and forth across the firing cannon's hammer, once a round
const rkFanHand = (t0, side) => Array.from({ length: RK_FAN.n }, (_, i) => {
  const k = side === 'L' ? 1 : -1, h = i % 2 ? { f: 12, s: 10 * k, u: -3 } : { f: 11, s: 3.5 * k, u: 0 };
  return { t: t0 + i * RK_FAN.every + 0.02, p: side === 'L' ? { hL: h } : { hR: h } };
});

// ---- Spent brass: where the casings land, round him, and when each pops (round from behind him, so the last pops
// come on the side toward you, as the shot does)
function rkCasingSpots(T) {
  const q = T.aimAt(), back = Math.atan2(T.y - q.y, T.x - q.x), L = [], n = 10, a0 = rand(TAU);
  for (let k = 0; k < n; k++) {
    const a = a0 + k / n * TAU + rand(-0.15, 0.15), r = (k % 2 ? 210 : 125) + rand(-15, 15), p = { x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r, r: 64, a };
    if (T.real) pitClamp(p, 10);
    p.air = 0.42 + r / 620;
    L.push(p);
  }
  const off = a => ((a - back) % TAU + TAU) % TAU;
  L.sort((p, q2) => off(p.a) - off(q2.a)).forEach((p, i) => { p.pop = 1.55 + i * 0.07; });
  return L;
}

// ---- Gun kata: a lane from a point he hasn't reached yet (where he'll plant on that step)
function rkLaneFrom(T, at, a, len, w, dur, key, guns = '', shots = 1) {
  const g = T.dir + a, L = { k: 'lane', x: at.x, y: at.y, ang: g, len: T.real ? Math.min(len, Math.max(60, pitRay(at.x, at.y, g, 6))) : len, w };
  T.fx.warn(L, dur);
  if (key) T.lanes[key] = L;
  if (guns) { L.locks = {}; for (const sd of guns) L.locks[sd] = rkAim(T, sd, g, { shots }); }
  return L;
}
// the three steps: how far in he's come (art pixels ahead of where it began), the right cannon's line (from where he
// faces, + to his right; the left fires straight the other way), and when the pair goes off
const RK_KATA = [{ f: 26, r: 0.45, t: 0.7 }, { f: 52, r: Math.PI - 0.45, t: 1.1 }, { f: 78, r: Math.PI / 2, t: 1.5 }];
const rkKataPose = (b, lead) => ({ f: b.f, ...rkArmR(b.r, 22, 2), ...rkArmL(b.r - Math.PI, 22, 2), crouch: 3.6, lean: 0.1, shrug: 0.3, head: 0, stand: lead ? [[b.f + 5, 7.5], [b.f - 5, -7]] : [[b.f - 5, 7.5], [b.f + 5, -7]] });

// ---- High Noon
// The bell, and he fires both cannons at the sky: the night breaks, and the sun spreads out across the street from
// its middle until it's midday (RkNoon, rourke-street.js). As the light reaches him he's gone in a burst of smoke,
// his shadow left lying on the street; it slides off to one side of you and he comes back up out of it a ghost:
// hovering, his legs gone to violet smoke under his coat, gliding instead of walking, leaving afterimages behind.
// Then his shadow peels out of him, black, and glides round to the far side of you. The two swoop round you, and
// every little while one of them leaves an echo of himself behind, frozen mid-draw, which fires down its warned lane
// a moment later and comes apart into smoke. Then he zips round you leaving five echoes on a ring, each aimed at
// the one two along, and one round runs a star between them, passed on from echo to echo and burned into the street. Then the draw: they glide off
// to two sides of you a quarter-turn apart and drop their guns to their hips. Three tolls: their sights find you, and
// hunt you, and at the third they lock. A beat, and both draw and fire as one. The ghost goes out of him, the shadow
// sinks back into the street and slides home to his feet, the night comes back in, and he goes down.
const RK_NOON = { break: 0.62, vanish: 0.95, back: 1.5, rise: 2.05, glide: 2.75, star: 4.7, relay: 5.95, burn: 7.3, mark: 7.45, toll: [8.25, 8.85, 9.45], bang: 9.9, sink: 10.25, dusk: 10.5, dur: 11.95 };
// the echoes they leave as they swoop round you: when, whose ('R' him, 'S' his shadow), with which hand. Each fires
// RK_ECHO_WAIT after it's left
const RK_ECHO = [[2.95, 'R', 'R'], [3.25, 'S', 'L'], [3.55, 'R', 'L'], [3.85, 'S', 'R'], [4.15, 'R', 'R'], [4.45, 'S', 'L']];
// The star: he zips round you leaving five echoes on a ring (when, and with which hand), each with its cannon turned
// on the one two along; then one round runs the star between them, each leg passed on as it arrives (RK_STAR.path)
const RK_STAR = { r: 250, drops: [[4.85, 'R'], [5.05, 'L'], [5.25, 'R'], [5.45, 'L'], [5.65, 'R']], path: [0, 2, 4, 1, 3, 0], leg: 0.26 };
const RK_ECHO_WAIT = 0.5, RK_RING_WARN = 0.42;
// (the shadow's own clock runs from when it peels out of him; this is his)
const rkNow = T => T.t + (T.t0 || 0);

function rkBell(T, big) { if (T.boss) Sfx.play('rkBell'); FX.ring(T.x, T.y, 30, big ? 760 : 420, big ? '#fff0c4' : '#e8c8ff', 0.4, big ? 10 : 6); }
// His shadow, peeled out of him: a body of his own, played in time with him (he steps it: RkBody.update), drawn black with
// his violet fire on it. It's only drawn among the phantoms; it can't be hit, and its rounds are his.
class RkShade {
  constructor(T, at) {
    const B = (this.body = new RkBody(at.x, at.y, { real: T.real, boss: T.boss, shade: true })), q = T.aimAt();
    B.p2 = true; B.t0 = RK_NOON.rise; B.home = { x: at.x, y: at.y };
    B.play('shade', Math.atan2(q.y - at.y, q.x - at.x)); B.aura = 1; B.ghostK = B.ghostTo = 1;
    Object.assign(this, { x: at.x, y: at.y, z: 0, r: 22, ang: B.ang, team: 'foe', rig: B.rig, dead: false, shade: true });
  }
  step(dt) { const B = this.body; B.update(dt); this.x = B.x; this.y = B.y; this.z = B.z; this.ang = B.ang; }
  update() {}
  drawGround(g) { this.body.lit = this.lit; this.body.drawGround(g); }
  draw(g, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ(alpha);
    if (!J) return;
    B.lit = this.lit;
    B.draw(g, { J, tint: { color: '#0c0614', a: 0.86 }, cue: 'shade' });
  }
}
function rkRaise(T, at) {
  const S = new RkShade(T, at);
  T.shade = S;
  if (G.phantoms) G.phantoms.push(S);
  for (let i = 0; i < 16; i++) S.body.fx.wispAt(at.x, at.y, 30);
  if (T.boss) Sfx.play('rkVanish');
  return S;
}

// Gliding round whoever he's after, facing in: round a centre that follows them a little behind, swooping in and out
// and speeding up and slowing as he goes. stops: times he hangs still in the air; to: an angle to glide round to and
// stop at (turn: how fast); hold: the centre stays put. glide: how he's moving, from where he faces (he leans into it)
function rkRingStep(T, dt) {
  const g = T.ring;
  if (!g) { T.slide = null; T.glide = null; return; }
  const q = T.aimAt(), t = rkNow(T), stop = g.stops.some(([a, b]) => t >= a && t < b);
  if (!g.hold) { g.c.x = chase(g.c.x, q.x, 2.4, dt); g.c.y = chase(g.c.y, q.y, 2.4, dt); }
  if (g.to !== undefined) { g.a = turnToward(g.a, g.to, (g.turn || 2.4) * dt); g.r = chase(g.r, g.R, g.rate || 2.5, dt); }
  else {
    g.v = chase(g.v, stop ? 0 : g.w * (1 + 0.4 * Math.sin(t * 2.3 + g.ph)), 7, dt); g.a += g.v * dt;
    g.r = chase(g.r, stop ? g.r : g.R + 80 * Math.sin(t * 1.8 + g.ph), 3, dt);
  }
  const p = { x: g.c.x + Math.cos(g.a) * g.r, y: g.c.y + Math.sin(g.a) * g.r, r: 30 };
  if (T.real) pitClamp(p, 10);
  const vx = (p.x - T.x) / dt, vy = (p.y - T.y) / dt;
  T.slide = { x: vx, y: vy };
  T.x = p.x; T.y = p.y; T.base = { x: p.x, y: p.y };
  const face = T.duel && T.duel.a !== undefined ? T.duel.a : Math.atan2(q.y - p.y, q.x - p.x);
  T.dir = turnToward(T.dir, face, 7 * dt); T.ang = T.dir;
  const c = Math.cos(T.dir), n = Math.sin(T.dir), gl = T.glide || { f: 0, s: 0 };
  T.glide = { f: chase(gl.f, (vx * c + vy * n) / 260, 6, dt), s: chase(gl.s, (-vx * n + vy * c) / 260, 6, dt) };
}
function rkRingStart(T, w, ph, stops) {
  const q = T.aimAt();
  T.ring = { c: { x: q.x, y: q.y }, a: Math.atan2(T.y - q.y, T.x - q.x), r: Math.hypot(T.x - q.x, T.y - q.y), R: 290, w, ph, v: 0, stops };
  return T.ring;
}
// An echo: the cannon snapped onto you and the moment kept, left hanging in the air as he glides on. Its lane runs
// straight out of the muzzle along the barrel, so its round can only leave where the barrel points
function rkEcho(T, side) {
  const J = T.rig.J;
  if (!J) return;
  const m = rkMuzzle(J, side), a = Math.atan2(m.d.y, m.d.x), L = { k: 'lane', x: m.x, y: m.y, ang: a, len: T.real ? Math.max(60, pitRay(m.x, m.y, a, 6)) : 700, w: 52 };
  T.fx.warn(L, RK_ECHO_WAIT);
  T.fx.echo(T, m, L, RK_ECHO_WAIT);
  for (let i = 0; i < 5; i++) T.fx.wispAt(m.x, m.y, 10);
  if (T.boss) Sfx.play('rkCock', 0);
}

// The draw: his sight finds you at the first toll and hunts you, slower than you can run, until it locks
function rkDuelStep(T, dt) {
  const d = T.duel;
  if (!d || d.locked) return;
  const q = T.aimAt(), want = Math.atan2(q.y - T.y, q.x - T.x);
  d.a = d.a === undefined ? want : turnToward(d.a, want, 1.25 * dt);
  // (the lane runs through the hand that will draw, so the round leaves the barrel on its line)
  const J = T.rig.J, h = J && (T.isShade ? J.aL : J.aR)[2], c = Math.cos(d.a), n = Math.sin(d.a), side = h ? clamp(-(h.x - T.x) * n + (h.y - T.y) * c, -30, 30) : 0, x = T.x - n * side, y = T.y + c * side;
  d.L = { k: 'lane', x, y, ang: d.a, len: T.real ? Math.max(60, pitRay(x, y, d.a, 6)) : 900, w: 92 };
  T.fx.aim(d.L, clamp((rkNow(T) - RK_NOON.toll[0]) / (RK_NOON.toll[2] - RK_NOON.toll[0]), 0, 1), false);
}
function rkDuelLock(T) {
  const d = T.duel;
  if (!d || !d.L) return;
  d.locked = true; T.fx.track = null; T.lanes.duel = d.L;
  T.fx.warn(d.L, RK_NOON.bang - RK_NOON.toll[2]);
}
const rkBoth = (T, fn) => { fn(T); if (T.shade) fn(T.shade.body); };

// the ghost's keys while it swoops: arms out wide, cannons trailing; at each echo the cannon snaps onto you and back.
// who: 'R' him or 'S' his shadow, on his clock (less off: the shadow's own)
const RK_GLIDE = { ...RK_HUNT, stand: null, crouch: 1.6, lean: 0.16, head: 0.04, shrug: 0.45, twist: 0, hR: { f: 1, s: 17, u: -5 }, wy: 0.9, wp: -0.3, hL: { f: 1, s: -17, u: -5 }, vy: -0.9, vp: -0.3 };
function rkEchoKeys(who, off = 0) {
  const K = [], both = who === 'R' ? 'R' : 'L';
  for (const [t, , side] of RK_ECHO.filter(s => s[1] === who)) {
    const arm = side === 'R' ? rkArmR(0, 22, 2) : rkArmL(0, 22, 2), tw = side === 'R' ? -0.16 : 0.16;
    K.push({ t: t - 0.18 - off, p: { ...RK_GLIDE } }, { t: t - 0.05 - off, p: { ...RK_GLIDE, ...arm, twist: tw, lean: 0.08 }, mood: 'shout' }, { t: t + 0.08 - off, p: { ...RK_GLIDE, ...arm, twist: tw, lean: 0.08 } }, { t: t + 0.3 - off, p: { ...RK_GLIDE }, mood: 'cackle' });
  }
  // the star: a cannon snapped out at each point as he zips round
  if (who === 'R') for (const [t, side] of RK_STAR.drops) { const arm = side === 'R' ? rkArmR(0, 22, 2) : rkArmL(0, 22, 2); K.push({ t: t - 0.09, p: { ...RK_GLIDE, ...arm, lean: 0.12 }, mood: 'shout' }, { t: t + 0.05, p: { ...RK_GLIDE, ...arm, lean: 0.12 } }); }
  if (who === 'R') K.push({ t: RK_STAR.drops[4][0] + 0.3, p: { ...RK_GLIDE }, mood: 'cackle' });
  return K;
}
// the draw: guns hanging at his hips, hands open over them; side: the hand that draws
const rkDuelStance = (side, o = {}) => ({ ...RK_HUNT, stand: [[-4, 9], [4, -9]], crouch: 3.6, lean: 0.05, head: 0.02, shrug: 0.25, twist: 0, hR: { f: 5, s: 15, u: -12 }, wy: 0.12, wp: -0.9, hL: { f: 5, s: -15, u: -12 }, vy: -0.12, vp: -0.9, ...o });
function rkDrawKeys(side, off = 0) {
  const arm = side === 'R' ? rkArmR(0, 22, 2) : rkArmL(0, 22, 2), B = RK_NOON.bang - off;
  return [
    { t: RK_NOON.mark - off, p: rkDuelStance(side), mood: 'mad' },
    { t: RK_NOON.toll[0] + 0.2 - off, p: rkDuelStance(side) },
    // the thumb on the hammer
    { t: RK_NOON.toll[1] + 0.1 - off, p: rkDuelStance(side, { shrug: 0.4, crouch: 3.9, [side === 'R' ? 'hR' : 'hL']: { f: 6, s: side === 'R' ? 15 : -15, u: -11 } }) },
    { t: B - 0.13, p: rkDuelStance(side, { shrug: 0.45, crouch: 4, [side === 'R' ? 'hR' : 'hL']: { f: 6, s: side === 'R' ? 15 : -15, u: -11 } }) },
    // up and fired in a blink
    { t: B - 0.02, p: { ...rkDuelStance(side), ...arm, lean: 0.12, crouch: 4.4, twist: side === 'R' ? -0.14 : 0.14 }, mood: 'shout' },
    { t: B, p: { ...rkDuelStance(side), ...arm, lean: 0.12, crouch: 4.4, twist: side === 'R' ? -0.14 : 0.14 } },
  ];
}

Object.assign(RK_ACTS, {
  fan: {
    name: 'Fan the hammer', phase: 1, wide: true, mood: 'mad', dur: 3.4, line: 'One cannon at the hip, his other hand slapping its hammer: seven rounds sweep across a fan with one lane left out. Then the other cannon sweeps back, the gap somewhere else.',
    ev: [
      [0.3, T => { const g = 1 + Math.floor(Math.random() * 5); let h; do h = 1 + Math.floor(Math.random() * 5); while (Math.abs(h - g) < 2); T.fanGap = [g, h]; if (T.boss) Sfx.play('rkCock'); }],
      [0.45, T => rkFanWarn(T, 'R', 'fa', T.fanGap[0], 0.45)],
      ...rkFanShots(0.9, 'R', 'fa', 0),
      [1.5, T => rkFanWarn(T, 'L', 'fb', T.fanGap[1], 0.45)],
      ...rkFanShots(1.95, 'L', 'fb', 1),
      [2.6, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // the right cannon down at his hip; the left one raised by his shoulder, its hand ready over the hammer
      { t: 0.4, p: { crouch: 4.2, lean: 0.18, twist: -0.12, side: 0.04, head: 0.02, shrug: 0.4, hR: { f: 13, s: 9, u: -7 }, wy: 0, wp: 0, hL: { f: 10, s: 3, u: 0 }, vy: 0.2, vp: 1.0, stand: [[-6, 8], [6, -8]] } },
      { t: 0.86, p: { crouch: 4.6, shrug: 0.5 }, mood: 'shout' },
      ...rkFanHand(0.9, 'L'),
      // swap: the left cannon drops to his hip, the right comes up, and the right hand fans
      { t: 1.45, p: { twist: 0.12, side: -0.04, hL: { f: 13, s: -9, u: -7 }, vy: 0, vp: 0, hR: { f: 10, s: -3, u: 0 }, wy: -0.2, wp: 1.0 }, mood: 'mad' },
      { t: 1.9, p: { crouch: 4.6, shrug: 0.5 }, mood: 'shout' },
      ...rkFanHand(1.95, 'R'),
      { t: 2.45, p: { crouch: 3.6, shrug: 0.2 }, mood: 'cackle' },
      ...rkFlourish(2.75, 'RL'),
    ],
  },

  brass: {
    name: 'Spent brass', phase: 1, wide: true, mood: 'mad', dur: 3.4, line: 'Breaks both drums and flings the spent casings out; they scatter round him and pop one after another. As the last goes, he snaps the drums shut and fires at you.',
    ev: [
      [0.32, T => { if (T.boss) Sfx.play('rkCock'); }],
      // the brass flies out of both drums as he snaps the cannons down
      [0.62, T => {
        rkCasingSpots(T).forEach((q, i) => { const h = (i % 2 ? T.rig.J.aL : T.rig.J.aR)[2]; T.fx.casing({ x: h.x, y: h.y, u: h.u + 10 }, q, q.air, q.pop - 0.62 - q.air, 64); });
        for (const sd of 'RL') rkSmoke(T, sd, 3);
      }],
      [1.4, T => { if (T.boss) Sfx.play('rkCock'); Cam.shake(2, 0.1); }],
      [1.65, T => rkLane(T, rkAt(T), 680, 52, 0.55, 'b', 'R')],
      [2.2, T => { rkFire(T, 'R', { lane: 'b', speed: 900, loud: 1 }); Cam.shake(5, 0.15); }],
      [2.75, T => rkSmoke(T, 'R', 3)],
    ],
    keys: [
      { t: 0, p: { ...RK_IDLE }, mood: 'mad' },
      // both cannons up, muzzles at the sky: the drums break open
      { t: 0.3, p: { hR: { f: 8, s: 12, u: 4 }, wy: 0.2, wp: 1.2, hL: { f: 8, s: -12, u: 4 }, vy: -0.2, vp: 1.2, crouch: 2.4, shrug: 0.6, head: 0.06 } },
      { t: 0.52, p: { hR: { f: 8, s: 12, u: 7 }, wp: 1.35, hL: { f: 8, s: -12, u: 7 }, vp: 1.35, shrug: 0.9 } },
      // a hard downward snap of both wrists flings the brass out
      { t: 0.62, p: { hR: { f: 11, s: 14, u: -6 }, wp: -0.2, hL: { f: 11, s: -14, u: -6 }, vp: -0.2, crouch: 3.6, shrug: 0.1, head: -0.04 }, mood: 'shout' },
      { t: 0.85, p: { hR: { f: 10, s: 14, u: -4 }, wp: 0.3, hL: { f: 10, s: -14, u: -4 }, vp: 0.3, crouch: 3 }, mood: 'mad' },
      // the drums snapped shut with a flick out to the side
      { t: 1.32, p: { hR: { f: 9, s: 17, u: -3 }, wy: 0.7, wp: 0.1, hL: { f: 9, s: -17, u: -3 }, vy: -0.7, vp: 0.1 } },
      { t: 1.42, p: { hR: { f: 11, s: 12, u: -4 }, wy: 0.1, hL: { f: 10, s: -13, u: -7 }, vy: -0.3, vp: -0.4, shrug: 0.3 } },
      // and the right one comes up at you
      { t: 1.72, p: { ...rkArmR(0, 22, 2), twist: -0.12, lean: 0.12, crouch: 2.8 } },
      { t: 2.2, p: { ...rkArmR(0, 22, 2) }, mood: 'shout' },
      { t: 2.45, p: { hR: { f: 16, s: 10, u: 0 }, wp: 0.2 }, mood: 'cackle' },
      ...rkFlourish(2.8, 'R'),
    ],
  },

  kata: {
    name: 'Gun kata', phase: 2, wide: true, mood: 'mad', dur: 3.4, fit: true, line: 'Three quick steps in at you; on each, both cannons snap out opposite ways and fire, the line turning each time. Then a spin, and both at you.',
    ev: [
      // (he comes in only as far as stops him a body's length short of you)
      [0.0, T => { const q = T.aimAt(); T.fit = clamp((Math.hypot(q.x - T.x, q.y - T.y) - 120) / (78 * AU), 0.15, 1); }],
      // (each pair goes off before the next step's lanes are laid, so each round gets a full kick)
      ...RK_KATA.map((b, i) => [b.t, T => { rkFire(T, 'R', { lane: 'kr' + i, speed: 950 }); rkFire(T, 'L', { lane: 'kl' + i, speed: 950 }); Cam.shake(4, 0.1); }]),
      ...RK_KATA.map((b, i) => [b.t - 0.4, T => { const at = T.point(b.f * T.fit, 0); rkLaneFrom(T, at, b.r, 620, 50, 0.4, 'kr' + i, 'R'); rkLaneFrom(T, at, b.r - Math.PI, 620, 50, 0.4, 'kl' + i, 'L'); }]),
      [1.62, T => { if (T.boss) Sfx.play('rkSpurs'); }],
      [1.9, T => { const at = T.point(78 * T.fit, 0), q = T.aimAt(); rkLaneFrom(T, at, clamp(angDiff(T.dir, Math.atan2(q.y - at.y, q.x - at.x)), -0.35, 0.35), 760, 96, 0.4, 'kf', 'RL'); }],
      [2.3, T => { rkFire(T, 'R', { lane: 'kf', speed: 1000, blow: 'slug', loud: 1 }); rkFire(T, 'L', { lane: 'kf', speed: 1000, blow: 'slug' }); Cam.shake(9, 0.25); for (let i = 0; i < 6; i++) T.fx.puff(T.x + rand(-16, 16), T.y + rand(-10, 10), 2, -Math.cos(T.dir) * 90, -Math.sin(T.dir) * 90, 12, 6, 0.6); }],
      [2.75, T => { rkSmoke(T, 'R', 3); rkSmoke(T, 'L', 3); }],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT }, mood: 'mad' },
      // cocked: low, both cannons crossed at his chest
      { t: 0.3, p: { crouch: 4.6, lean: 0.22, shrug: 0.6, hR: { f: 8, s: -4, u: 0 }, wy: -0.6, wp: 0.3, hL: { f: 8, s: 4, u: -1 }, vy: 0.6, vp: 0.3, stand: [[-5, 6.8], [5, -6.4]] } },
      // each step: in, plant, arms snapped out along the line
      { t: 0.6, p: rkKataPose(RK_KATA[0], true), mood: 'shout' },
      { t: 0.76, p: { crouch: 3.2 } },
      { t: 1.0, p: rkKataPose(RK_KATA[1], false) },
      { t: 1.16, p: { crouch: 3.2 } },
      { t: 1.4, p: rkKataPose(RK_KATA[2], true) },
      { t: 1.56, p: { crouch: 3.4 }, mood: 'mad' },
      // a spin on his heel, arms in, and both cannons come round at you
      { t: 1.66, p: { spin: 0, crouch: 5, hR: { f: 7, s: 9, u: -4 }, wy: 0.3, wp: 0, hL: { f: 7, s: -9, u: -4 }, vy: -0.3, vp: 0 } },
      { t: 1.95, p: { spin: TAU, ...rkArmR(0.03, 22, 2), ...rkArmL(-0.03, 22, 2), crouch: 4.4, lean: 0.14, shrug: 0.4, stand: [[73, 7.5], [83, -7]] } },
      { t: 2.3, p: { ...rkArmR(0.03, 22, 2), ...rkArmL(-0.03, 22, 2) }, mood: 'shout' },
      { t: 2.38, p: { f: 70, crouch: 5.2, lean: 0, hR: { f: 17, s: 5, u: 5 }, hL: { f: 17, s: -5, u: 5 }, stand: [[65, 7.5], [75, -7]] } },
      ...rkFlourish(2.8, 'RL', { ...RK_HUNT, f: 70, stand: [[65, 6.8], [75, -6.4]] }),
    ],
  },

  // His last stand. It plays at its own pace (not a quarter faster like the rest of phase 2): it's long enough already.
  noon: {
    name: 'High Noon', phase: 2, own: true, wide: 'far', mood: 'shout', dur: RK_NOON.dur, line: 'Desperation, once, when he is nearly finished: a bell, he shoots the night open and the street turns to blazing midday. He is gone in smoke and comes back a ghost; his shadow peels out of him and the two swoop round you, leaving echoes of themselves that fire a moment later; then he zips round you leaving five more, and one round runs a star between them. Then the draw: three tolls, their sights lock, and they fire as one. The ghost leaves him, the night comes back, and he is spent, down on one knee.',
    tick(T, dt) { rkRingStep(T, dt); rkDuelStep(T, dt); },
    ev: [
      [0.0, T => { T.ring = null; T.duel = null; T.slide = null; T.glide = null; T.ringW = 0; T.ghostTo = 0; if (T.boss) Sfx.play('rkRoar', 1); }],
      [0.56, T => { T.fx.burst(); rkBell(T, true); }],
      // both at the sky: the night breaks, and the sun comes out over the street
      [RK_NOON.break, T => { rkFire(T, 'R', { air: 1 }); RkNoon.set(1, 1.5); Cam.shake(8, 0.4); }],
      [RK_NOON.break + 0.08, T => rkFire(T, 'L', { air: 1 })],
      // as the light reaches him he's gone in smoke, his shadow left lying where he stood...
      [RK_NOON.vanish, T => {
        for (let i = 0; i < 26; i++) T.fx.wispAt(T.x, T.y, 40);
        FX.ring(T.x, T.y, 20, 200, '#d8b8ff', 0.3, 6); if (T.boss) Sfx.play('rkVanish');
        const q = T.aimAt(), a = Math.atan2(T.y - q.y, T.x - q.x) + (Math.random() < 0.5 ? 0.9 : -0.9);
        T.noonS = { x: q.x + Math.cos(a) * 300, y: q.y + Math.sin(a) * 300, r: 40 }; if (T.real) pitClamp(T.noonS, 40);
        T.fx.pool(T, T, 0.01, 0.12);
      }],
      // ...and it slides off to one side of you, and he comes back up out of it, a ghost
      [RK_NOON.vanish + 0.13, T => T.fx.pool(T, T.noonS, RK_NOON.back - RK_NOON.vanish - 0.13, 0.45)],
      [RK_NOON.back, T => {
        const p = T.noonS, q = T.aimAt();
        T.base = { x: p.x, y: p.y }; T.x = p.x; T.y = p.y; T.dir = T.ang = Math.atan2(q.y - p.y, q.x - p.x); T.late = 0;
        T.ghostK = T.ghostTo = 1; T.rig.reset(p.x, p.y, T.dir);
        for (let i = 0; i < 20; i++) T.fx.wispAt(p.x, p.y, 34);
        rkRingStart(T, 0, 0, [[0, RK_NOON.glide - 0.1]]);
        if (T.boss) Sfx.play('rkVanish');
      }],
      // his shadow peels out of him, black, and glides round to the far side of you
      [RK_NOON.rise, T => {
        const S = rkRaise(T, { x: T.x, y: T.y }).body, w = (T.ringW = Math.random() < 0.5 ? 0.95 : -0.95);
        const g = rkRingStart(S, w, Math.PI, []);
        g.a = T.ring.a; g.r = T.ring.r; g.c = { ...T.ring.c }; g.to = T.ring.a + Math.sign(w) * Math.PI; g.turn = 4.6;
        Cam.shake(4, 0.2);
      }],
      // and the two swoop round you, the same way
      [RK_NOON.glide, T => { if (T.ring) T.ring.w = T.ringW; const S = T.shade && T.shade.body; if (S && S.ring) { S.ring.to = undefined; S.ring.v = S.ring.w * 0.6; } }],
      // leaving echoes behind them, each snapped onto you, each firing a moment after it's left
      ...RK_ECHO.flatMap(([t, who, side]) => [
        [t - 0.18, T => { const X = who === 'R' ? T : T.shade && T.shade.body; if (X) { const q = X.aimAt(); X.echoLock = rkAim(X, side, Math.atan2(q.y - X.y, q.x - X.x)); } }],
        [t, T => { const X = who === 'R' ? T : T.shade && T.shade.body; if (!X) return; rkEcho(X, side); if (X.echoLock) { X.echoLock.fired = X.t; X.echoLock.end = X.t + 0.08; X.echoLock = null; } }],
      ]),
      // the star: he zips round you, leaving an echo at each point of it, each echo's cannon on the point two along
      [RK_NOON.star, T => {
        if (!T.ring) return;
        const q = T.aimAt(), sg = Math.sign(T.ringW || 1), a0 = T.ring.a, c = { x: q.x, y: q.y };
        T.star = { c, a0, sg, E: [], L: [], P: RK_STAR.drops.map((_, k) => { const p = { x: c.x + Math.cos(a0 + sg * k * TAU / 5) * RK_STAR.r, y: c.y + Math.sin(a0 + sg * k * TAU / 5) * RK_STAR.r, r: 30 }; if (T.real) pitClamp(p, 10); return p; }) };
        Object.assign(T.ring, { hold: true, c: { ...c }, R: RK_STAR.r, rate: 14, turn: 10, to: a0 });
        const S = T.shade && T.shade.body; if (S && S.ring) S.ring.R = 440;
        if (T.boss) Sfx.play('rkSpurs');
      }],
      ...RK_STAR.drops.flatMap(([t, side], k) => [
        [t - 0.2, T => { if (T.star && T.ring) T.ring.to = T.star.a0 + T.star.sg * k * TAU / 5; }],
        // (settled right on the point, with the cannon on the point two along)
        [t - 0.13, T => { if (!T.star || !T.ring) return; const P = T.star.P[(k + 2) % 5], H = T.star.P[k]; Object.assign(T.ring, { a: T.star.a0 + T.star.sg * k * TAU / 5, r: RK_STAR.r }); T.star.lock = rkAim(T, side, Math.atan2(P.y - H.y, P.x - H.x)); }],
        [t, T => { const J = T.rig.J; if (!T.star || !J) return; T.star.E[k] = T.fx.echo(T, rkMuzzle(J, side), null, null);
          // (the moment's kept, so the hand's let go: the next point's hold can take it)
          if (T.star.lock) { T.star.lock.fired = T.t; T.star.lock.end = T.t + 0.06; T.star.lock = null; } for (let i = 0; i < 8; i++) T.fx.wispAt(T.x, T.y, 24); if (T.boss) Sfx.play('rkCock', 0); }],
      ]),
      [RK_STAR.drops[4][0] + 0.12, T => { if (T.ring) Object.assign(T.ring, { hold: false, to: undefined, R: 320, rate: 2.5, turn: 2.4, v: 0 }); const S = T.shade && T.shade.body; if (S && S.ring) S.ring.R = 300; }],
      // and one round runs the star: each leg warned, each echo passing it on as it arrives
      ...RK_STAR.path.slice(0, -1).flatMap((from, j) => [
        [RK_NOON.relay + j * RK_STAR.leg - 0.45, T => {
          const st = T.star, e = st && st.E[from], f = st && st.E[RK_STAR.path[j + 1]];
          if (!e || !f) return;
          const a = Math.atan2(e.m.d.y, e.m.d.x), len = Math.max(60, (f.m.x - e.m.x) * Math.cos(a) + (f.m.y - e.m.y) * Math.sin(a) + 10);
          st.L[j] = { k: 'lane', x: e.m.x, y: e.m.y, ang: a, len: T.real ? Math.min(len, Math.max(40, pitRay(e.m.x, e.m.y, a, 6))) : len, w: 46 };
          T.fx.warn(st.L[j], 0.45);
        }],
        [RK_NOON.relay + j * RK_STAR.leg, T => {
          const st = T.star, e = st && st.E[from], L = st && st.L[j];
          if (!e || !L) return;
          T.fx.relay(e, L, { x: L.x + Math.cos(L.ang) * L.len, y: L.y + Math.sin(L.ang) * L.len });
          Cam.shake(3, 0.08); if (T.boss) Sfx.play('rkShot');
        }],
      ]),
      // the echoes come apart, and the star burned into the street flares and fades
      [RK_NOON.burn, T => { T.fx.shatter(); if (T.star) FX.ring(T.star.c.x, T.star.c.y, 30, RK_STAR.r * 1.2, '#e2c8ff', 0.45, 8); T.star = null; Cam.shake(7, 0.25); if (T.boss) Sfx.play('rkBlast', 0); }],
      // the draw: they glide off to two sides of you, a quarter-turn apart, and hang there
      [RK_NOON.mark, T => {
        if (!T.ring) return;
        T.ring.hold = true; T.ring.to = T.ring.a; T.ring.R = 360;
        const S = T.shade && T.shade.body;
        if (S && S.ring) { const a = T.ring.a, c = [a + Math.PI / 2, a - Math.PI / 2]; S.ring.hold = true; S.ring.c = { ...T.ring.c }; S.ring.R = 360; S.ring.turn = 2.4; S.ring.to = Math.abs(angDiff(S.ring.a, c[0])) < Math.abs(angDiff(S.ring.a, c[1])) ? c[0] : c[1]; }
        if (T.boss) Sfx.play('rkSpurs');
      }],
      [RK_NOON.toll[0], T => { rkBell(T); rkBoth(T, X => { X.duel = {}; }); }],
      [RK_NOON.toll[1], T => { rkBell(T); if (T.boss) Sfx.play('rkCock'); }],
      [RK_NOON.toll[2], T => { rkBell(T, true); rkBoth(T, rkDuelLock); if (T.boss) Sfx.play('rkLock'); }],
      // (each hand held along its lane as it comes up, so the round leaves the barrel on it)
      [RK_NOON.bang - 0.13, T => rkBoth(T, X => { X.ring = null; X.slide = null; X.glide = null; const L = X.lanes.duel, sd = X === T ? 'R' : 'L'; if (L) { L.locks = {}; L.locks[sd] = rkAim(X, sd, L.ang, { pitch: 0.02 }); } })],
      [RK_NOON.bang, T => {
        rkBoth(T, X => {
          const sd = X === T ? 'R' : 'L';
          if (!X.lanes.duel) return;
          rkFire(X, sd, { lane: 'duel', speed: 1500, blow: 'last', loud: 1, kick: 'big' });
          const m = rkMuzzle(X.rig.J, sd); X.fx.flash(m, X.lanes.duel.ang, 2.4);
          for (let i = 0; i < 8; i++) X.fx.puff(X.x + rand(-18, 18), X.y + rand(-10, 10), 2, -Math.cos(X.dir) * 110, -Math.sin(X.dir) * 110, 12, 6, 0.6);
        });
        Cam.shake(15, 0.4);
      }],
      // the ghost goes out of him with the kick: his feet come down on the street
      [RK_NOON.bang + 0.12, T => { T.ghostTo = 0; for (let i = 0; i < 14; i++) T.fx.wispAt(T.x, T.y, 30); }],
      // the shadow sinks back into the street and slides home to his feet; the night comes back in
      [RK_NOON.sink + 0.35, T => { const S = T.shade; if (!S) return; T.fx.pool(S, T, 0.55, 0.35); for (let i = 0; i < 12; i++) T.fx.wispAt(S.x, S.y, 30); S.dead = true; T.shade = null; }],
      [RK_NOON.dusk, T => RkNoon.set(0, 1.6)],
      [RK_NOON.bang + 1.25, T => { rkSmoke(T, 'R', 4); rkSmoke(T, 'L', 3); if (T.boss) Sfx.play('rkKneel'); }],
    ],
    keys: [
      { t: 0, p: { ...RK_HUNT, veil: 0 }, mood: 'shout' },
      // all in: both cannons thrown up and crossed over his head, his head back, a roar
      { t: 0.35, p: { hR: { f: 3, s: -3, u: 22 }, wy: -0.4, wp: 1.3, hL: { f: 3, s: 3, u: 21 }, vy: 0.4, vp: 1.3, head: -0.3, lean: -0.1, crouch: 2, shrug: 1.2 } },
      // flung apart, straight up at the sky, and fired
      { t: 0.56, p: { hR: { f: 3, s: 9, u: 21 }, wy: 0, wp: 1.5, hL: { f: 3, s: -9, u: 21 }, vy: 0, vp: 1.5, head: -0.24, lean: -0.06, crouch: 2.6, shrug: 0.9, stand: [[-5, 7], [5, -7]] } },
      { t: 0.9, p: { hR: { f: 3, s: 10, u: 20 }, hL: { f: 3, s: -10, u: 20 }, head: -0.32, shrug: 0.7, veil: 0 }, mood: 'cackle' },
      // gone in smoke
      { t: 1.04, p: { veil: 1, crouch: 5, head: -0.1 } },
      // and back up out of his shadow, a ghost
      { t: RK_NOON.back, p: { ...RK_GLIDE, veil: 1, crouch: 9, lean: 0.4, head: 0.3, hR: { f: 4, s: 15, u: -14 }, hL: { f: 4, s: -15, u: -14 } } },
      { t: RK_NOON.back + 0.35, p: { ...RK_GLIDE, veil: 0, head: -0.06 }, mood: 'cackle' },
      { t: RK_NOON.rise, p: { ...RK_GLIDE, shrug: 0.8, head: -0.12 } },
      { t: RK_NOON.rise + 0.3, p: { ...RK_GLIDE }, mood: 'mad' },
      ...rkEchoKeys('R'),
      ...rkDrawKeys('R'),
      // the kick of it throws him back, the ghost goes out of him, and he has nothing left: down on one knee
      { t: RK_NOON.bang + 0.15, p: { ...rkDuelStance('R'), f: -14, lean: -0.08, crouch: 7, hR: { f: 10, s: 4, u: 6 }, wy: 0, wp: 0.6, shrug: 0.2, stand: [[-18, 8.4], [-8, -8.4]] } },
      { t: RK_NOON.bang + 1.15, p: { f: -15, crouch: 11, lean: 0.2, head: 0.2, hR: { f: 6, s: 17, u: -14 }, wy: 0.4, wp: -0.4, hL: { f: 4, s: -17, u: -14 }, vy: -0.4, vp: -0.4 }, mood: 'mad' },
      { t: RK_NOON.dur, p: { ...RK_KNEEL, f: -15, head: 0.26, wp: -0.18, vp: -0.2 } },
    ],
  },

  // his shadow, peeled out of him (High Noon): its keys are on its own clock, from when it comes out. A ghost like
  // him; it draws with its left hand where he draws with his right
  shade: {
    name: 'His shadow', phase: 2, own: true, wide: 'far', mood: 'grin', dur: RK_NOON.sink + 0.6 - RK_NOON.rise,
    tick(T, dt) { rkRingStep(T, dt); rkDuelStep(T, dt); },
    keys: [
      // pulled out of him, sideways, darkening as it comes
      { t: 0, p: { ...RK_GLIDE, veil: 0.75, lean: -0.2, head: -0.2 } },
      { t: 0.3, p: { ...RK_GLIDE, veil: 0, lean: 0.3 }, mood: 'cackle' },
      ...rkEchoKeys('S', RK_NOON.rise),
      ...rkDrawKeys('L', RK_NOON.rise),
      { t: RK_NOON.bang + 0.15 - RK_NOON.rise, p: { ...rkDuelStance('L'), f: -10, lean: -0.06, crouch: 6, hL: { f: 10, s: -4, u: 6 }, vy: 0, vp: 0.6 } },
      // and down into the street again
      { t: RK_NOON.sink - RK_NOON.rise, p: { ...rkDuelStance('L'), f: -10, crouch: 6, veil: 0 } },
      { t: RK_NOON.sink + 0.4 - RK_NOON.rise, p: { ...rkDuelStance('L'), f: -10, crouch: 15, lean: 0.4, head: 0.3, veil: 1 } },
      { t: RK_NOON.sink + 0.6 - RK_NOON.rise, p: { ...rkDuelStance('L'), f: -10, crouch: 16, veil: 1 } },
    ],
  },

  // after High Noon: down on one knee, guns smoking, breathing hard. The fight holds him here a while, then he gets up
  spent: {
    name: 'Spent', mood: 'mad', loop: 2.4, breathe: 1.8, loose: true,
    ev: [[0.4, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }], [1.6, T => { rkSmoke(T, 'R', 2); rkSmoke(T, 'L', 2); }]],
    keys: [{ t: 0, p: { ...RK_KNEEL, head: 0.26, wp: -0.26, vp: -0.28 } }, { t: 2.4, p: { ...RK_KNEEL, head: 0.26, wp: -0.26, vp: -0.28 } }],
  },
});
