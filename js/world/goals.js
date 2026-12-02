'use strict';
// What each room on the road asks of him, the doors between them, and what he gets. Which room comes
// where is settled in world/layouts.js, and what these look like is in pixel/goal-art.js.
//
// Whatever a goal brings in is worth no XP and leaves no soul, so it can't be farmed. (The marked one
// can leave its soul, as any of its kind does.) The goal itself pays, and every goal in the same place
// pays the same. A rest pays nothing, unless he bleeds for it.

// name and say are on the door, never shown during a fight. fight: it is won by killing its waves.
// layouts: rooms made for it.
const GOALS = {
  fight: { name: 'SLAUGHTER', say: 'Kill everything', icon: 'gFight', fight: true },
  stones: { name: 'GATESTONES', say: 'Break all three', icon: 'gStones' },
  hunt: { name: 'THE MARKED', say: 'Kill the one with a name', icon: 'gHunt' },
  hold: { name: 'THREE SEALS', say: 'Stand in each until it fills', icon: 'gHold' },
  chase: { name: 'THE BURNING ROAD', say: 'Reach the far end before it reaches you', icon: 'gChase', layouts: ['burn'] },
  traps: { name: 'IRON FLOOR', say: 'The spikes kill them too', icon: 'gTraps', fight: true, layouts: ['teeth', 'rows'] },
  rest: { name: 'A QUIET FIRE', say: 'Take one gift and go on', icon: 'gRest', layouts: ['hearth'] },
};
const FIRST_GOALS = ['fight', 'stones', 'traps'];   // what the first room can be: he hasn't seen a door yet

const REWARDS = {
  potion: { say: '+1 POTION', color: '#8affb8' },
  mend: { say: 'HEAL 40%', color: '#ff9a8a' },
  xp: { say: '+50% XP', color: '#7fe0ff' },
  soul: { say: 'A SOUL', color: '#c8b4ff' },
};
const REWARD = { potions: 5, mend: 0.4, xp: 0.5, soul: 60 };

// What each gate brings to them. stone: a gatestone's health. cap: how many a goal keeps in the room.
// every: how often one comes, in seconds. spike, burn: what those cost him. marked: who can be
// marked: [type, how many times its health, names]. tide: the colours of the fire behind him, light to dark.
const ROADS = {
  kennel: {
    stone: 150, cap: 4, every: 2.8, spike: 12, burn: 10, brood: ['fangling', 'fangling', 'spiderling', 'imp'], traits: ['blood', 'ember', 'pack', 'ward'],
    marked: [['ridgeback', 4.5, ['Old Marrow', 'Cinderhide', 'Gristle']], ['fangling', 17, ['Pale Sorrow', 'Quickteeth', 'The Runt']], ['leaper', 2, ['Rafter Widow', 'Eight Regrets']]],
    tide: ['#fff2b0', '#ffb03c', '#f0641c', '#8c200c'], glow: '#4a9cff',
  },
  chapel: {
    stone: 360, cap: 3, every: 4.6, spike: 18, burn: 16, brood: ['thrall', 'thrall', 'spiderling', 'acolyte'], traits: ['blood', 'pack', 'ward'],
    marked: [['thrall', 5.5, ['Brother Silt', 'The Last to Kneel']], ['toller', 6, ['Sister Evensong', 'Old Lauds']], ['leaper', 2.5, ['The Choir Widow']]],
    tide: ['#eafff8', '#6cf8d0', '#1fa488', '#0a4448'], glow: '#3cf0c0',
  },
  silk: {
    stone: 400, cap: 3, every: 5, spike: 19, burn: 17, brood: ['spiderling', 'spiderling', 'weaver', 'thrall'], traits: ['blood', 'pack', 'ward'],
    marked: [['weaver', 4, ['The Seamstress', 'Aunt Lace']], ['leaper', 4, ['Long Night', 'She Who Waits']], ['spiderling', 22, ['Firstborn']]],
    tide: ['#fff0f6', '#ff8cb4', '#c42c6c', '#4c0c30'], glow: '#ff5c96',
  },
  hall: {
    stone: 440, cap: 3, every: 5.4, spike: 20, burn: 18, brood: ['oathblade', 'oathblade', 'stormling', 'oathlance'], traits: ['blood', 'pack', 'ward'],
    marked: [['oathblade', 5.2, ['Sir Nobody', 'The Unsworn']], ['oathlance', 4.8, ['Captain Rust', 'Ser Hollow']], ['warden', 3, ['The Last Gaoler']]],
    tide: ['#fffbe8', '#ffd884', '#d8902c', '#6c3c14'], glow: '#e0a848',
  },
  stair: {
    stone: 480, cap: 3, every: 5.4, spike: 21, burn: 19, brood: ['watchman', 'watchman', 'clutch', 'thrall'], traits: ['blood', 'pack', 'ward'],
    marked: [['watchman', 5.4, ['Sergeant of Nobody', 'The Last Relief']], ['bearer', 4.2, ['Old Shoulders', 'The One in Front']], ['clutch', 4.6, ['The Long Reach']]],
    tide: ['#f4ffb8', '#a8dc3c', '#4c8418', '#16300a'], glow: '#8fd024',
  },
  garden: {
    stone: 560, cap: 3, every: 5.2, spike: 23, burn: 21, brood: ['oathblade', 'weaver', 'watchman', 'oathlance'], traits: ['blood', 'pack', 'ward'],
    marked: [['oathblade', 6, ['The Gardener', 'First Guest']], ['leaper', 5, ['Under the Eaves', 'Patient Aunt']], ['warden', 3.4, ['Who Shut the Gate']]],
    tide: ['#f8c0d0', '#e0789c', '#a83c68', '#481430'], glow: '#ff8fb4',
  },
  grove: {
    stone: 600, cap: 3, every: 5, spike: 24, burn: 22, brood: ['thrall', 'eel', 'weaver', 'spiderling'], traits: ['blood', 'pack', 'ward'],
    marked: [['eel', 3.4, ['Old Mouth', 'The Drowned Bell']], ['leaper', 5, ['Reed Widow', 'Under the Water']], ['thrall', 6.4, ['The One Who Waded In']]],
    tide: ['#f4ffc8', '#c2e040', '#6c8a1c', '#1e2a08'], glow: '#b8e03c',
  },
};
const roadNow = () => ROADS[G.gate] || ROADS.kennel;

// ---------------------------------------------------------------- choosing

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// The goals on offer in each of n rooms: one for the first, and two for each of the others, all
// different. A rest comes near the end, or there would be nothing to rest from.
function rollGoals(n) {
  if (G.onlyGoal || G.onlyLayout) return Array.from({ length: n }, () => [G.onlyGoal || 'fight']);   // (for tests)
  let best = null;
  for (let tries = 0; tries < 4000; tries++) {
    const all = shuffled(Object.keys(GOALS)), out = [[all[0]]];
    for (let i = 1; i < n; i++) out.push([all[i * 2 - 1], all[i * 2]]);
    if (!(G.save.clears ? FIRST_GOALS : ['fight']).includes(all[0]) || out.some((l, i) => i < n - 2 && l.includes('rest'))) continue;
    best = out;
    if (!out.some((l, i) => l.some(g => (lastGoals[i] || []).includes(g)))) break;
  }
  return best;
}

// What each of a room's goals pays on top of its XP. Two doors never pay the same.
function rollRewards(goals) {
  const list = shuffled(['potion', 'mend', 'xp', ...(soulTypes().length ? ['soul'] : [])]);
  return goals.map((g, i) => (g === 'rest' ? null : list[i]));
}
// Who a soul here could belong to: those he has room for.
function soulTypes() {
  if (!G.save.ariseUnlocked) return [];
  const road = roadNow();
  return [...new Set([...road.brood, ...road.marked.map(m => m[0])])].filter(t => SHADOW_DEFS[t] && G.save.shadows.filter(s => s.type === t).length + G.souls.filter(s => s.type === t).length < SHADOW_DEFS[t].max);
}

// ---------------------------------------------------------------- rooms and doors

function setupGoal(room) {
  const make = { stones: StoneGoal, hunt: HuntGoal, hold: HoldGoal, chase: ChaseGoal, traps: SpikeGoal, rest: RestGoal }[room.def.goal];
  if (make) room.goal = new make(room);
}

// XP for part of what this room is worth. XP is counted in whole points, and always adds up.
function payRoad(part, from) {
  if (G.room.floor) { Floor.pay(part * G.room.def.xp, from); return; }   // (a dungeon floor: world/floor.js)
  const r = G.room;
  r.owed = (r.owed || 0) + r.def.xp * part;
  const n = Math.round(r.owed) - (r.paid || 0);
  r.paid = (r.paid || 0) + n;
  gainXp(n);
}
// What a foe is worth: in a room on the road, its share of what the room is worth.
function foeXp(e) {
  const def = G.room && G.room.def;
  if (e.pack) return Floor.packXp(e);
  if (e.called) return 0;
  if (!def || !def.goal || !GOALS[def.goal].fight) return e.def.xp;
  const all = def.waves.flat().reduce((sum, [type, n]) => sum + mobDef(type).xp * n, 0);
  if (!all) return e.def.xp;
  payRoad(e.def.xp / all, e);
  return 0;
}

function clearRoom() {
  const r = G.room;
  r.cleared = true;
  Sfx.play('soul');
  if (r.def.reward) giveReward(r.def.reward);
  openDoors(r);
}
function openDoors(r) {
  if (!G.trial) writeSave();
  const next = !G.trial && G.run.rooms && G.run.rooms[r.i + 1];
  if (!next || !next.other) { r.portal = { x: r.W / 2, y: 95 }; return; }   // before the gate in the back wall
  // one in front of the bay on each side of it
  r.doors = [next, next.other].map((def, i) => ({ x: r.W / 2 + (i ? 1 : -1) * KB.bay, y: 95, def }));
  Sfx.play('doors');
}
// The door he has walked into.
function doorAt(r, p) {
  if (r.portal && dist(p, r.portal) < 70) return r.portal;
  return (r.doors || []).find(d => dist(p, d) < 70) || null;
}

function giveReward(what) {
  const p = G.player, R = REWARDS[what];
  let say = R.say;
  if (what === 'potion') p.potions = Math.min(REWARD.potions, p.potions + 1);
  else if (what === 'mend') p.hp = Math.min(p.maxHp, p.hp + p.maxHp * REWARD.mend);
  else {
    const types = what === 'soul' ? soulTypes() : [];
    if (types.length) {
      const q = { x: p.x + 70, y: p.y - 60, r: 20 };
      keepInRoom(q, 30);
      G.souls.push({ x: q.x, y: q.y, type: pick(types), life: REWARD.soul, hold: 0 });
    } else { const n = Math.round(G.room.def.xp * REWARD.xp); gainXp(n); say = `+${n} XP`; }
  }
  Sfx.play('gift');
  FX.ring(p.x, p.y, 12, 110, R.color, 0.5, 6);
  FX.text(p.x, p.y, say, R.color, 20, 135);
}

// A clear place between two distances from him.
// The part of the room a goal is in: all of it, or on a dungeon floor, the place of the anchor.
const roomBox = () => G.room.box || { x: 0, y: 0, W: G.room.W, H: G.room.H };
function spotNear(lo, hi) {
  const p = G.player, b = roomBox(), q = { x: b.x + b.W / 2, y: b.y + b.H / 2 };
  for (let i = 0; i < 200; i++) {
    const a = rand(TAU), d = rand(lo, hi);
    q.x = p.x + Math.cos(a) * d; q.y = p.y + Math.sin(a) * d;
    if (q.x > b.x + 70 && q.y > b.y + 90 && q.x < b.x + b.W - 70 && q.y < b.y + b.H - 70 && !Blocks.at(q.x, q.y, 50)) return q;
  }
  q.x = clamp(p.x, b.x + 100, b.x + b.W - 100); q.y = Math.max(b.y + 140, p.y - lo);
  return q;
}
// Somebody a goal brings in, on clear floor by a point. The small ones come a few at a time. Returns
// one of them.
function bringIn(type, at, spread = 0) {
  let w = null;
  for (let i = isHorde(type) ? HORDE.bring : 1; i > 0; i--) w = bringOne(type, at, isHorde(type) ? Math.max(70, spread) : spread);
  return w;
}
function bringOne(type, at, spread = 0) {
  const b = roomBox(), q = { x: at.x, y: at.y };
  for (let i = 0; spread && i < 60; i++) {
    const a = rand(TAU), d = rand(0.6, 1) * spread;
    q.x = clamp(at.x + Math.cos(a) * d, b.x + 60, b.x + b.W - 60); q.y = clamp(at.y + Math.sin(a) * d, b.y + 70, b.y + b.H - 60);
    if (!Blocks.at(q.x, q.y, 46)) break;
  }
  const w = spawnWolf(type, q.x, q.y, 'foe');
  w.called = w.brood = true;
  return w;
}
// How much of a goal's limit (cap) those still alive take up.
const broodLeft = () => G.enemies.reduce((sum, e) => sum + (e.dead || !e.brood ? 0 : e.horde ? 1 / HORDE.bring : 1), 0);
const broodRoom = () => broodLeft() < roadNow().cap - 0.99;
// It is over: whatever is left goes with it.
function endBrood() {
  for (const e of [...G.enemies]) {
    if (e.dead || !e.brood) continue;
    e.hidden = false;
    e.die({ tier: 3, ang: angTo(G.player, e) });
    FX.ring(e.x, e.y, 10, 50 + e.r, roadNow().glow, 0.4, 4);
  }
}

// ---------------------------------------------------------------- gatestones

// Splinters of the gate, driven into the floor. Each keeps letting something through until it breaks.
// When one breaks, it bursts, and hurts whatever it let in.
const STONE = { r: 30, gap: 2.1, tell: 1, burst: 210, hurt: 0.7 };

class Gatestone {
  constructor(x, y, hp, n) {
    Object.assign(this, {
      type: 'gatestone', team: 'foe', stone: true, n, x, y, z: 0, px: x, py: y, pz: 0, r: STONE.r, hp, maxHp: hp, kx: 0, ky: 0, ang: Math.PI / 2, state: 'stone',
      t: 0, next: 1.4 + n * 0.8, flash: 0, jolt: 0, dead: false, hasToken: false, def: { hp, r: STONE.r, s: 1.5, xp: 0, soul: 0, rooted: true, heavy: true, armor: true },
      rig: { time: 0, J: null, spr: null, flinch() {}, squash() {}, reset() {}, update() {} },
    });
  }
  releaseToken() {}
  stop() {}
  get stage() { return Math.min(3, Math.floor((1 - this.hp / this.maxHp) * 4)); }
  // how close it is to letting something through
  get heat() { return clamp(1 - this.next / STONE.tell, 0, 1); }

  update(dt) {
    const p = G.player, road = roadNow();
    this.t += dt; this.flash -= dt; this.jolt = Math.max(0, this.jolt - dt * 6);
    this.kx = this.ky = 0;
    this.ang = angTo(this, p);          // it has no back
    this.next -= dt;
    if (this.next <= 0) {
      if (broodRoom()) {
        const w = bringIn(pick(road.brood), this, 90);
        FX.ring(this.x, this.y, 12, 100, road.glow, 0.5, 6);
        FX.cut(this.x, this.y, 40, angTo(this, w), 120, 3, { c: road.glow, life: 0.25 });
        Sfx.play('stoneOpen');
        this.next = road.every * STONE.gap;
      } else this.next = 0.2;
    }
    // nothing walks through it
    for (const e of [p, ...G.allies]) {
      const d = dist(e, this), min = this.r + e.r * 0.6;
      if (e.dead || e.hidden || e.passing || e.aloft || (e.z || 0) > 20 || d >= min || d < 0.01) continue;
      e.x = this.x + (e.x - this.x) / d * min; e.y = this.y + (e.y - this.y) / d * min;
    }
  }

  takeHit(dmg, src, opts = {}) {
    if (this.dead) return null;
    const was = this.stage, glow = roadNow().glow;
    this.hp -= dmg; this.flash = 0.11; this.jolt = 1;
    FX.bitBurst(this.x, this.y, 34, 5 + (opts.tier || 1) * 2, { ang: opts.ang, spread: 0.9, speed: 240, up: 220, cols: ['#ffffff', glow, '#2a2440'] });
    if (this.hp <= 0) { this.break(); return 'hit'; }
    if (this.stage !== was) { Sfx.play('stoneCrack'); FX.bitBurst(this.x, this.y, 50, 14, { speed: 260, up: 300, cols: ['#8a80a8', '#4a4260', '#1c1828'] }); }
    return 'hit';
  }

  break() {
    const road = roadNow();
    this.dead = true; this.hp = 0;
    Sfx.play('stoneBreak'); Cam.shake(16, 0.45);
    FX.ring(this.x, this.y, 20, STONE.burst * 1.05, road.glow, 0.5, 14);
    FX.ring(this.x, this.y, 6, 110, '#ffffff', 0.25, 6);
    FX.crack(this.x, this.y, 120);
    FX.bitBurst(this.x, this.y, 40, 46, { speed: 460, up: 480, life: 0.9, cols: ['#ffffff', road.glow, '#5a5078', '#2a2440'] });
    FX.dust(this.x, this.y, 14, null, { speed: 260, size: 11, life: 0.8 });
    for (const e of [...G.enemies]) {
      if (e === this || e.dead || e.stone || dist(e, this) - e.r > STONE.burst) continue;
      e.takeHit(e.maxHp * STONE.hurt, this, { ang: angTo(this, e), kb: 560, tier: 4 });
    }
    G.room.things.push(new Stump(this.x, this.y, this.n));
    payRoad(1 / 3);
  }

  drawGround() {}
  draw(ctx) {
    const st = this.rig.spr = gatestoneArt(roadNow().glow, this.stage, Math.round(this.heat * 3), this.flash > 0, this.n), li = this.lit && this.lit.light;
    const x = scrX(this.x, this.y) + (this.jolt > 0.2 ? Math.round(Math.sin(this.t * 90)) * 2 : 0);
    sprDraw(ctx, st, x, scrY(this.x, this.y), li ? { shade: li.shade * 0.7, rimL: li.L, rimR: li.R } : {});
  }
}
// What is left of one.
class Stump {
  constructor(x, y, n) { Object.assign(this, { x, y, z: 0, r: 20, n, thing: true }); }
  update() {}
  draw(ctx) { sprDraw(ctx, gatestoneArt(roadNow().glow, 4, 0, false, this.n), scrX(this.x, this.y), scrY(this.x, this.y), { shade: this.lit ? this.lit.light.shade : 0 }); }
}

class StoneGoal {
  constructor(room) {
    this.stones = room.def.spots.map(([x, y], i) => new Gatestone(x, y, roadNow().stone, i));
    G.enemies.push(...this.stones);
    this.done = false;
  }
  get left() { return this.stones.filter(s => !s.dead); }
  update() { if (!this.left.length) { this.done = true; endBrood(); } }
  lights(add) { for (const s of this.left) add(s.x, s.y, 40, 230 + s.heat * 120, hexRGB(roadNow().glow), 0.5 + s.heat * 0.5, true); }
  // where a bot should go
  aim() { return this.left.sort((a, b) => dist(a, G.player) - dist(b, G.player))[0]; }
  hud() { goalPips(3, 3 - this.left.length); for (const s of this.left) goalPointer(s, 'gStones'); }
}

// ---------------------------------------------------------------- the marked

// One of them has a name, far more health, and something of its own. The room is won when it dies. It
// attacks more often, and once a blow has staggered it, nothing does again for a while (steady).
const TRAITS_M = {
  blood: { name: 'BLOODED', color: '#ff4a3a' },      // below half health it goes mad
  ember: { name: 'CINDERBORN', color: '#ff9a3a' },   // its attacks leave the floor burning
  pack: { name: 'PACKLORD', color: '#ffd75a' },      // twice, it calls for more
  ward: { name: 'WARDED', color: '#7fd8ff' },        // nearly nothing gets through its ward, until a finisher breaks it
};
const MARK = { size: 1.2, dmg: 1.2, haste: 1, steady: 3.2, ward: 0.2, wardBack: 7, fire: 58, fireFor: 3, calls: [0.66, 0.33] };

function makeMarked(e, k, name, trait) {
  e.called = true; e.marked = { name, trait, calls: 0, was: '', ward: trait === 'ward' ? 1 : 0, wardT: 0, steadyT: 0 };
  e.horde = false;   // not one of a crowd, whatever its kind
  e.hp = e.maxHp = Math.round(e.def.hp * k); e.dmg = e.def.dmg * MARK.dmg;
  e.mark = TRAITS_M[trait].color;
  e.def = { ...e.def, armor: true, grit: Math.min(2, e.def.grit || 3) };
  if (!e.kit) {
    // a wolf is drawn at whatever size it is
    e.def.s *= MARK.size; e.def.r = e.r = e.r * MARK.size;
    const step = e.rig.onStep;
    e.rig = e.newRig(e.def, e.x, e.y); e.rig.onStep = step;
  }
  const hit = e.takeHit, off = ['stumble', 'stagger', 'air', 'down'];
  e.takeHit = function (dmg, src, opts = {}) {
    const m = this.marked, ready = !this.dead && this.state !== 'spawn' && !this.hidden;
    if (m.ward && ready) {
      if (opts.smash) {
        // a finisher goes through the ward
        m.ward = 0; m.wardT = MARK.wardBack; m.steadyT = 0;
        Sfx.play('break'); Cam.shake(12, 0.3);
        FX.ring(this.x, this.y, 30, 150, TRAITS_M.ward.color, 0.4, 10);
        FX.bitBurst(this.x, this.y, 40, 30, { speed: 380, up: 300, cols: ['#ffffff', TRAITS_M.ward.color, '#1c4c9c'] });
      } else {
        FX.cut(this.x, this.y, 30 * this.def.s, rand(TAU), 60, 2, { c: TRAITS_M.ward.color, life: 0.15 });
        return hit.call(this, dmg * MARK.ward, src, { ...opts, tier: 1, launch: false, kb: 20 });
      }
    }
    if (!ready || m.steadyT <= 0) {
      const was = this.state, r = hit.call(this, dmg, src, opts);
      if (!this.dead && off.includes(this.state) && !off.includes(was)) m.steadyT = MARK.steady;
      return r;
    }
    // (while it is off its feet, everything lands as usual)
    return hit.call(this, dmg, src, off.includes(this.state) ? opts : { ...opts, tier: 1, launch: false, kb: Math.min(opts.kb || 100, 60) });
  };
  return e;
}

class HuntGoal {
  constructor(room) {
    const road = roadNow(), [type, k, names] = pick(road.marked);
    this.done = false; this.type = type;
    const b = roomBox(), at = { x: b.x + b.W / 2, y: b.y + b.H * 0.3 };
    for (let i = 0; i < 300 && (Blocks.at(at.x, at.y, 70, room.blocks) || i === 0); i++) { at.x = b.x + rand(150, b.W - 150); at.y = b.y + rand(150, b.H * 0.5); }
    this.at = at; this.t = 0; this.k = k; this.name = pick(names); this.trait = G.onlyTrait || pick(road.traits);   // (onlyTrait: for tests)
    this.e = null;
  }
  update(dt) {
    const road = roadNow();
    this.t += dt;
    if (!this.e) {
      if (this.t < 0.9) return;
      this.e = makeMarked(spawnWolf(this.type, this.at.x, this.at.y, 'foe'), this.k, this.name, this.trait);
      for (let i = 0; i < 2; i++) bringIn(road.brood[0], this.at, 130);
      this.e.cry('tell'); Sfx.play('marked');
      FX.ring(this.at.x, this.at.y, 20, 260, this.e.mark, 0.8, 12);
      return;
    }
    const e = this.e, m = e.marked, hp = e.hp / e.maxHp;
    if (e.dead) { this.done = true; payRoad(1); endBrood(); return; }
    m.steadyT -= dt;
    if (e.state === 'chase') e.wait -= dt * MARK.haste;
    if (m.trait === 'blood' && hp < 0.5 && e.buffT < 1e6) {
      e.buffT = 1e9;
      Sfx.play('marked'); FX.ring(e.x, e.y, 20, 220, e.mark, 0.7, 12); Cam.shake(10, 0.4);
    }
    if (m.trait === 'ember') {
      if (e.state === 'recover' && ['lunge', 'act', 'strike'].includes(m.was)) G.hazards.push({ x: e.x, y: e.y, r: MARK.fire, life: MARK.fireFor, tick: 0.5 });
      m.was = e.state;
    }
    if (m.trait === 'pack' && m.calls < MARK.calls.length && hp < MARK.calls[m.calls]) {
      m.calls++;
      Sfx.play('marked'); FX.ring(e.x, e.y, 20, 320, e.mark, 0.8, 10);
      for (let i = 0; i < 2 && G.enemies.length < HORDE.out; i++) bringIn(road.brood[0], e, 150);
    }
    if (m.trait === 'ward' && !m.ward && (m.wardT -= dt) <= 0) { m.ward = 1; Sfx.play('sealOn', 1); FX.ring(e.x, e.y, 120, 40, '#7fd8ff', 0.4, 6); }
  }
  lights(add) { const e = this.e; if (e && !e.dead) add(e.x, e.y, 30, 210, hexRGB(e.mark), 0.45); }
  aim() { return this.e; }
  over(ctx) { if (this.e && !this.e.dead && !this.e.hidden) drawMark(ctx, this.e); }
  hud() {
    const e = this.e;
    if (!e) return;
    const bw = 380, bx = VW / 2 - bw / 2, by = 44;
    txt(`${this.name.toUpperCase()}  -  ${TRAITS_M[this.trait].name}`, VW / 2, by - 10, 14, e.mark, 'center', 700, 3, 'line');
    bar(bx, by, bw, 10, e.hp / e.maxHp, e.marked.ward ? '#4a9cd8' : '#d8392f');
    for (const s of [-1, 1]) barEnd(VW / 2 + s * (bw / 2 + 4), by + 5, s, e.mark);
    if (!e.hidden) goalPointer(e, 'gHunt', e.mark);
  }
}

// ---------------------------------------------------------------- seals

// Three circles, lit one at a time. Each fills only while he stands in it, and never empties.
const SEAL = { r: 125, time: 6.5, push: 330 };

class HoldGoal {
  constructor(room) {
    this.seals = shuffled(room.def.spots).map(([x, y]) => ({ x, y, k: 0 }));
    this.i = 0; this.t = 0; this.next = 1.4; this.on = false; this.done = false;
  }
  get now() { return this.seals[this.i]; }
  update(dt) {
    const p = G.player, road = roadNow(), s = this.now, was = this.on;
    this.t += dt; this.next -= dt;
    if (this.next <= 0) {
      this.next = road.every;
      if (broodRoom()) bringIn(pick(road.brood), spotNear(330, 560));
    }
    this.on = !p.dead && dist(p, s) < SEAL.r;
    if (!this.on) return;
    if (!was) Sfx.play('sealOn', this.i);
    s.k += dt / SEAL.time;
    if (Math.random() < dt * 14) { const a = rand(TAU); FX.bit(s.x + Math.cos(a) * SEAL.r, s.y + Math.sin(a) * SEAL.r, { z: 2, vz: rand(60, 160), cols: ['#ffffff', road.glow, '#1a1440'] }); }
    if (s.k < 1) return;
    s.k = 1; this.on = false; this.i++;
    payRoad(1 / 3);
    Sfx.play('seal', this.i); Cam.shake(10, 0.35);
    FX.ring(s.x, s.y, 30, SEAL.push, road.glow, 0.6, 14);
    for (const e of [...G.enemies]) if (!e.dead && dist(e, s) < SEAL.push) e.takeHit(1, { x: s.x, y: s.y, r: 1 }, { ang: angTo(s, e), kb: 560, tier: 4 });
    if (this.i >= this.seals.length) { this.done = true; endBrood(); }
  }
  lights(add) { this.seals.forEach((s, i) => { if (i <= this.i) add(s.x, s.y, 10, i === this.i ? 300 : 200, hexRGB(roadNow().glow), i === this.i ? (this.on ? 0.8 : 0.5) : 0.35); }); }
  ground(ctx) { this.seals.forEach((s, i) => drawSeal(ctx, s, SEAL.r, i < this.i ? 2 : i === this.i ? 1 : 0, this.on && i === this.i, roadNow().glow)); }
  aim() { return this.now && { x: this.now.x, y: this.now.y, stay: SEAL.r * 0.6 }; }
  hud() { goalPips(3, this.i, this.now ? this.now.k : 0); if (this.now) goalPointer(this.now, 'gHold'); }
}

// ---------------------------------------------------------------- the burning road

// A wall of fire comes up the room behind him. It is never far behind, and slows as it closes in, so
// he can make a mistake or two. Whatever it catches burns. Shadows come through the dark to stay with him.
const TIDE = { wait: 1.2, from: 190, slow: 125, most: 440, gain: 0.95, near: 130, end: 330, ahead: 620 };

class ChaseGoal {
  constructor(room) {
    this.y = room.H + TIDE.from; this.t = 0; this.done = false; this.fade = 1; this.sound = 0; this.lag = 0;
    // who is waiting on the way up, in pairs
    this.waits = [0.8, 0.67, 0.55, 0.43, 0.31, 0.18].map(k => room.H * k);
    room.things.push(this.wall = new FireWall(this));
  }
  update(dt) {
    const p = G.player, road = roadNow(), gap = this.y - p.y;
    this.t += dt;
    while (this.waits.length && p.y < this.waits[0] + TIDE.ahead) {
      const y = this.waits.shift();
      for (let i = 0; i < 2; i++) bringIn(pick(road.brood), { x: rand(150, G.room.W - 150), y }, 110);
    }
    if (p.y < TIDE.end) { this.done = true; payRoad(1); endBrood(); Sfx.play('torchOut'); return; }
    if (this.t < TIDE.wait) return;
    this.y -= clamp(TIDE.slow + (gap - TIDE.near) * TIDE.gain, TIDE.slow, TIDE.most) * dt;
    this.sound -= dt;
    if (this.sound <= 0) { this.sound = 1.1; Sfx.play('tide', clamp(1 - gap / 600, 0.15, 1)); Cam.shake(3, 0.5); }
    if (p.y > this.y - p.r && p.z < 60) {
      p.takeHit(road.burn, { x: p.x, y: p.y + 100, r: 1 }, { hazard: true, shove: 700 });
      p.y = Math.min(p.y, this.y + 20);
      keepInRoom(p);
    }
    for (const e of [...G.enemies]) if (!e.dead && !e.hidden && e.y > this.y) { e.die({ tier: 4, ang: -Math.PI / 2 }); FX.burst(e.x, e.y, 14, road.tide[1], { speed: 280, up: 300, life: 0.6 }); }
    // anyone left behind comes up just ahead of him
    this.lag -= dt;
    for (const a of G.allies) if (!a.dead && a.y > this.y - 50 && this.lag <= 0 && a.state === 'chase') { sigWarp(a, { x: p.x, y: p.y - 150, r: 10 }, 50); this.lag = 0.15; }
    for (const q of G.pools) if (q.y > this.y - 40) { q.y = clamp(p.y - 60, 80, G.room.H); q.x = p.x; }
  }
  lights(add) {
    const c = hexRGB(roadNow().tide[1]);
    for (let i = 0; i < 4; i++) add(G.room.W * (i + 0.5) / 4, this.y + 30, 30, 430, c, this.wall.k * (0.85 + Math.sin(G.time * 11 + i * 2) * 0.1), i % 2 === 0);
  }
  ground(ctx) { if (this.wall.k > 0.02) drawTideFloor(ctx, G.room, this.y, roadNow().tide, this.wall.k); }
  aim() { return { x: G.room.W / 2, y: 200, run: true }; }
}
class FireWall {
  constructor(goal) { Object.assign(this, { goal, x: G.room ? G.room.W / 2 : 0, y: goal.y, z: 0, r: 1, k: 1, thing: true }); }
  update(dt) { this.y = this.goal.y; if (this.goal.done) this.k = Math.max(0, this.k - dt * 1.3); if (this.k <= 0) this.gone = true; }
  draw(ctx) { drawTide(ctx, G.room, this.y, roadNow().tide, this.k); }
}

// ---------------------------------------------------------------- iron floors

// Spikes come up out of each set of plates in turn. They are always the same way round, and they kill
// his enemies far better than they kill him. Shadows are only smoke to them.
const SPIKES = { start: 1.6, tell: 1.25, up: 0.5, bite: 0.18, foes: 0.4, gap: [0, 0, 2.3, 0, 1.15], cycle: [0, 0, 4.6, 0, 6.2] };

class SpikeGoal {
  constructor(room) {
    this.waves = true; this.t = 0;
    this.sets = 1 + Math.max(...room.def.plates.map(q => q[4]));
    this.plates = room.def.plates.map(([x, y, w, h, set]) => ({ x, y, w, h, set, up: 0, shape: Shape.lane(x + w / 2, y + h, -Math.PI / 2, h, w), hit: new Set() }));
    for (const q of this.plates) for (let y = 17; y < q.h; y += 34) room.things.push(new SpikeRow(q, q.y + y));
  }
  // Where a set is in its turn: less than 0 before it starts
  at(set) { const n = this.t - SPIKES.start - set * SPIKES.gap[this.sets]; return n < 0 ? -1 : n % SPIKES.cycle[this.sets]; }
  update(dt) {
    const p = G.player, was = this.plates.map(q => this.at(q.set));
    this.t += dt;
    let bang = false, tell = false;
    this.plates.forEach((q, i) => {
      const n = this.at(q.set), u = n - SPIKES.tell;
      q.k = n >= 0 && u < 0 ? n / SPIKES.tell : 0;
      q.up = u < 0 ? 0 : u < 0.06 ? u / 0.06 : u < SPIKES.up - 0.14 ? 1 : Math.max(0, (SPIKES.up - u) / 0.14);
      if (n >= 0 && (was[i] < 0 || n < was[i])) { tell = true; q.hit.clear(); }
      if (u < 0 || u > SPIKES.bite) return;
      if (was[i] < SPIKES.tell) bang = true;
      const src = { x: q.x + q.w / 2, y: q.y + q.h / 2, r: 1 };
      if (!q.hit.has(p) && (p.z || 0) < 30 && !p.aloft && Shape.hits(q.shape, p) && p.takeHit(roadNow().spike, src, { shove: 260 })) q.hit.add(p);
      for (const e of [...G.enemies]) {
        if (e.dead || e.hidden || (e.z || 0) > 40 || e.state === 'spawn' || q.hit.has(e) || !Shape.hits(q.shape, e)) continue;
        q.hit.add(e);
        e.takeHit(e.maxHp * SPIKES.foes, src, { ang: angTo(src, e), kb: 120, tier: 3, launch: true });
      }
    });
    if (tell) Sfx.play('spikeTell');
    if (bang) { Sfx.play('spikeUp'); Cam.shake(5, 0.2); }
  }
  marks(ctx) { for (const q of this.plates) if (q.k > 0) Shape.draw(ctx, q.shape, q.k); }
}
class SpikeRow {
  constructor(plate, y) { Object.assign(this, { plate, x: plate.x + plate.w / 2, y, z: 0, r: 1, thing: true }); }
  update(dt) { if (G.room.cleared) this.plate.up = Math.max(0, this.plate.up - dt * 2); if (G.room.cleared) this.plate.k = 0; }
  draw(ctx) { if (this.plate.up > 0.03) drawSpikeRow(ctx, this.plate, this.y); }
}

// ---------------------------------------------------------------- a quiet fire

// Three gifts, and he can take one.
const GIFTS = {
  spring: { icon: 'mend', name: 'DRINK', say: () => 'Heal to full' },
  flask: { icon: 'potion', name: 'TAKE THE FLASK', say: () => '+1 potion' },
  pact: { icon: 'gPact', name: 'BLEED FOR IT', say: r => `Lose 30% of your health, gain ${r.def.xp} XP` },
};
const PACT = 0.3;

class RestGoal {
  constructor(room) {
    this.done = true;
    const at = [[255, 470], [500, 385], [745, 470]];
    room.gifts = Object.keys(GIFTS).map((id, i) => ({ id, gift: true, x: at[i][0], y: at[i][1], z: 0, r: 22, hold: 0, left: 1, used: false, thing: true, update(dt) { if (this.used) this.left = Math.max(0, this.left - dt * 2); }, draw(ctx) { drawGift(ctx, this); } }));
    room.things.push(...room.gifts);
  }
  lights(add) { for (const q of G.room.gifts) add(q.x, q.y, 30, 170, hexRGB(GIFT_LIGHT[q.id]), 0.6 * q.left); }
}
function takeGift(q) {
  const p = G.player, r = G.room;
  if (q.used) return;
  for (const o of r.gifts) { o.used = true; o.hold = 0; }
  if (q.id === 'spring') { p.hp = p.maxHp; FX.text(p.x, p.y, 'HEALED', '#ff9a8a', 20, 135); }
  else if (q.id === 'flask') { p.potions = Math.min(REWARD.potions, p.potions + 1); FX.text(p.x, p.y, REWARDS.potion.say, REWARDS.potion.color, 20, 135); }
  else {
    // it never kills him
    p.hp = Math.max(1, p.hp - p.maxHp * PACT); p.hurtFlash = 0.25;
    FX.bitBurst(p.x, p.y, 50, 26, { speed: 260, up: 240, cols: ['#ff8a7a', '#c02a30', '#4c0c18'] });
    FX.text(p.x, p.y, `+${r.def.xp} XP`, '#7fe0ff', 20, 135);
    payRoad(1);
  }
  p.gesture('raise', 0.6);
  Sfx.play('gift');
  FX.ring(q.x, q.y, 10, 130, GIFT_LIGHT[q.id], 0.6, 8);
  FX.burst(q.x, q.y, 18, GIFT_LIGHT[q.id], { speed: 160, up: 300, life: 0.8 });
}

// ---------------------------------------------------------------- shown on screen

// Where something he has to reach is, while it is out of sight: its picture near the edge of the screen,
// and a point beyond it. The ring it sits on keeps clear of the corners, where everything else is.
const POINTER = { x: 540, y: 225, cy: 340, edge: 30, foot: 120 };
function goalPointer(o, icon, color = roadNow().glow) {
  const sx = VW / 2 + (scrX(o.x, o.y) - Cam.x) * Cam.zoom, sy = VH / 2 + (scrY(o.x, o.y, 30) - Cam.y) * Cam.zoom, { x, y, cy, edge, foot } = POINTER;
  if (sx > edge && sx < VW - edge && sy > edge && sy < VH - foot) return false;
  const a = Math.atan2((sy - cy) / y, (sx - VW / 2) / x), X = VW / 2 + Math.cos(a) * x, Y = cy + Math.sin(a) * y;
  const out = Math.atan2(sy - Y, sx - X), d = 28 + Math.floor(G.time * 3) % 2 * 2;
  stamp(iconArt(icon), X - 18, Y - 18);
  diamond(X + Math.cos(out) * d, Y + Math.sin(out) * d, 4, color);
  return true;
}

// A mark for each part of the goal, filled once it is done. k: how far through the next one he is
function goalPips(n, done, k = 0) {
  const c = roadNow().glow;
  for (let i = 0; i < n; i++) diamond(VW / 2 + (i - (n - 1) / 2) * 34, 40, 7, c, '#04050f', i < done ? 1 : i === done ? k : 0, '#1a2444');
}
