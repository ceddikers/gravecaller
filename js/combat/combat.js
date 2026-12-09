'use strict';
// Attack data, hit resolution and hit weight.
//
// Timings are seconds. Every attack runs wind (gather) → hold (heavy moves only) → air (leaps) →
// active (the strike; damage lands at its start, or at hitAt × active) → rec (follow-through, then
// settle). Ranges are ground units. Tier sets the hit-stop, shake and zoom (see TIERS).

// What five lights turn the finisher into (see the Fifth Light talent): he goes through everything in
// his path, and the cut opens behind him a moment later.
const SEVER = { id: 'SEVER', name: 'SEVERANCE', wind: 0.2, hold: 0.06, active: 0.14, rec: 0.46, range: 150, span: 0.6, mult: 8.5, stagger: 26, kb: 320, tier: 4, move: 430, hitAt: 1, through: true, lane: 120, late: 0.2 };

const LONGSWORD = {
  // the fifth light, and the last finisher, need a talent: see chainMax
  lights: [
    { id: 'L1', wind: 0.07, active: 0.06, rec: 0.13, span: 1.92, range: 108, mult: 1.0, tier: 1, step: 40 },
    { id: 'L2', wind: 0.07, active: 0.06, rec: 0.13, span: 1.92, range: 108, mult: 1.0, tier: 1, step: 40 },
    { id: 'L3', wind: 0.09, active: 0.07, rec: 0.15, span: 2.62, range: 118, mult: 1.25, tier: 2, step: 46 },
    { id: 'L4', wind: 0.11, active: 0.08, rec: 0.19, span: 1.05, range: 140, mult: 1.6, tier: 2, step: 64 },
    { id: 'L5', wind: 0.12, active: 0.08, rec: 0.21, span: 2.4, range: 128, mult: 1.9, tier: 2, step: 54, hop: 12 },
  ],
  // indexed by pips: how many lights came before the smash
  smashes: [
    { id: 'HEAVY', name: 'HEAVY CUT', wind: 0.17, hold: 0.04, active: 0.09, rec: 0.36, span: 2.27, range: 122, mult: 2.2, stagger: 6, kb: 300, tier: 3, step: 30 },
    { id: 'RISING', name: 'RISING FANG', wind: 0.16, hold: 0.03, active: 0.09, rec: 0.38, span: 3.49, range: 130, mult: 3.0, stagger: 10, kb: 420, tier: 3, step: 36, hop: 16, launch: true, counter: true },
    { id: 'REAP', name: 'CRESCENT REAP', wind: 0.14, active: 0.2, rec: 0.3, span: TAU, range: 128, mult: 3.6, stagger: 12, kb: 360, tier: 3, move: 80, hitAt: 0.5, spin: true },
    { id: 'GRAVE', name: 'GRAVEBREAKER', wind: 0.14, air: 0.34, active: 0.08, rec: 0.34, aoe: 175, mult: 5.5, stagger: 16, kb: 520, tier: 4, leap: 240, height: 80 },
    { id: 'GRAVE', name: 'GRAVEBREAKER', wind: 0.16, air: 0.48, active: 0.08, rec: 0.38, aoe: 205, ring: 290, mult: 7.5, stagger: 22, kb: 600, tier: 4, leap: 260, height: 118, apex: true },
    SEVER,
  ],
};

// The light chain's damage, for every job (the user, 2026-12-05: "left click hits do too much damage ... its actually
// braindead to hold down left click"). Holding it did about 4 x attack a second against about 4.9 for the best
// light-into-finisher chain; now about 2.8, so finishers and heavies carry the damage. Part damage is unchanged
// (PARTS.lightChain makes up for it), and memories can build a light-attack run (data/memories.js).
const LIGHT_K = 0.7;
const chainLight = a => !!a && /^[GM]?L\d$/.test(a.id);

const REND = { id: 'REND', wind: 0.1, active: 0.06, rec: 0.2, proj: true, mult: 2.6, stagger: 8, speed: 950, life: 0.55, cost: 20, cd: 4, tier: 2 };
const LUNGE = { cost: 25, cd: 6, dur: 0.22, speed: 1500, mult: 3.2, stagger: 10, after: 0.08 };

// Start of each part of an attack's timeline.
function atkTimes(a) {
  const w = a.wind, h = w + (a.hold || 0), air = h + (a.air || 0), act = air + a.active;
  return { w, h, air, act, end: act + a.rec };
}

// ---------------------------------------------------------------- hit weight

// 1 lights · 2 late lights, small skills · 3 finishers · 4 leaps, big skills
// 5 counters, part breaks, stagger breaks · 6 boss kill
const TIERS = [null,
  { stop: 0.035, shake: 2, zoom: 0 },
  { stop: 0.055, shake: 5, zoom: 0 },
  { stop: 0.08, shake: 9, zoom: 0.03 },
  { stop: 0.12, shake: 16, zoom: 0.06, frame: true },
  { stop: 0.18, shake: 22, zoom: 0.09, frame: true },
  { stop: 0.3, shake: 26, zoom: 0.12, frame: true, slow: 1.6 },
];

function feel(tier, target) {
  const T = TIERS[tier];
  if (!T) return;
  G.hitstop = Math.max(G.hitstop, T.stop);
  // the view is knocked the way the blow drives what it struck (from the hunter to it), with less jitter
  const p = G.player, dir = target && p && target !== p && (target.x !== p.x || target.y !== p.y);
  if (dir) Cam.kick(Math.atan2(target.y - p.y, target.x - p.x), T.shake * 0.5);
  Cam.shake(T.shake * (dir ? 0.6 : 1), 0.16 + tier * 0.08);
  if (T.zoom) Cam.punch(T.zoom);
  if (T.frame && target) G.impact = { t: 0.05, rim: 0.12, target };
  if (T.slow) G.slowT = Math.max(G.slowT, T.slow);
}

// ---------------------------------------------------------------- hit resolution

function hostilesOf(team) {
  return team === 'foe' ? [G.player, ...G.allies, ...G.decoys] : G.enemies;
}

// A shadow's blow, as the jobs change it (jobs/powers.js): how much harder it lands on t, and what follows
let allyK = (src, t, o) => 1, allyLanded = (src, t) => {};
// A blow from something on either side. What a shadow takes off is shown.
function landBlow(ally, t, dmg, src, o) {
  if (ally) dmg *= allyK(src, t, o);
  const hp = t.hp, r = t.takeHit(dmg, src, o);
  if (ally && r) allyLanded(src, t);
  if (ally && r && hp !== undefined) FX.tally(t, t.hp > 0 ? hp - t.hp : dmg);
  return r;
}

// Damage every hostile inside a shape. Returns true if anything was hit or dodged.
function hitShape(src, shape, dmg, opts = {}) {
  let any = false;
  for (const t of hostilesOf(src.team)) {
    if (t.dead) continue;
    if (!Shape.hits(shape, t)) continue;
    const al = src.team === 'ally' && src !== G.player;
    if (t.takeHit(al ? dmg * allyK(src, t, opts) : dmg, src, opts)) { any = true; if (al) allyLanded(src, t); }
  }
  if (G.room && G.room.floor) Floor.struck(src, shape);   // (a quiet anchor on a dungeon floor)
  return any;
}

function hitCircle(src, x, y, radius, dmg, opts) {
  return hitShape(src, Shape.circle(x, y, radius), dmg, opts);
}

// most: how far it can be moved at once, if it is right inside something. (Aloft, it goes over.)
function keepInRoom(e, margin = 0, most = 1e9) {
  if (G.room && G.room.pit) { pitClamp(e, margin); return; }
  const m = e.r + margin, inside = G.room.floor ? () => Floor.keep(e, m) : () => { e.x = clamp(e.x, m, G.room.W - m); e.y = clamp(e.y, m + 10, G.room.H - m); };
  inside();
  if (e.aloft || !Blocks.list.length) return;
  const bm = clamp(m, 4, 46);
  for (let i = 0; i < 3; i++) { Blocks.push(e, bm, most); inside(); if (most < 1e9) break; }
}
