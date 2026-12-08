'use strict';
// Red Ashfang: the Kennel Alpha in the Red Kennel (world/red.js; what he gains: docs/plan/SPOILERS-red-gates.md).
// Everything he had, a rank harder, and:
//  - a second alpha, out of a cage at the turn of Act II, that comes in a beat behind each of his charges;
//  - drinking a potion in front of him from Act II on is answered with a pounce;
//  - what is left of the carcass after the Feeding stays, and he can fling it at you. Where it lands it is
//    cover, and a charge into it breaks it and leaves him dazed.
// Ashfang's own file calls into this one only when this.red is set, so a normal fight is exactly as it was.

// twin: the second alpha's health and bite, and how long after he commits to a charge it springs.
// fling: fetch (how fast, and the longest he looks for it), tell, when the aim locks, its flight, the blow,
// how high it goes, the rest after, how wide it is as cover, and how long a charge into it dazes him.
const ASH_RED = {
  twin: { hp: 2600, dmg: 24, late: 0.35, apart: 260 },
  fling: { kind: 'area', fetch: 520, find: 1.6, tell: 1.0, lock: 0.7, air: 0.7, dmg: 26, r: 130, high: 230, rest: 0.8, cover: 46, daze: 1.8,
    warn: 'takes what is left of the carcass in his jaws and swings his head back', impact: 'it lands on your spot', after: 'it lies there as cover; a charge into it breaks it and dazes him' },
  // his acts: the same sets, a charge to open Act II, and sets with the fling (which needs the Feeding to be over).
  // (v0.41: he opens on the Hunting Line, and his four Red moves come in every act, alone and in combos)
  acts: A => A.map((a, i) => ({
    ...a,
    sets: i === 0 ? [['trail', 'snap'], ...a.sets, ['charge2'], ['leash'], ['quake'], ['trail', 'kick'], ['leash', 'snap'], ['trail']]
      : i === 1 ? [['charge'], ...a.sets, ['fling'], ['fling', 'charge'], ['fling', 'snap3'], ['pincer'], ['pincer', 'lunge'], ['quake', 'pounce'], ['leash', 'chain'], ['trail', 'snap3'], ['leash']]
        : [...a.sets, ['fling', 'charge2'], ['fling', 'lunge'], ['pincer', 'charge'], ['quake', 'stalk'], ['leash', 'snap3'], ['trail', 'lunge'], ['pincer', 'kick'], ['quake', 'leash']],
  })),
};

// v0.41: how his moves come out in the Red Kennel, and four of his own. (Spoilers: docs/plan/SPOILERS-red-gates.md.)
const ASH_RX = {
  // Red Worry: when each bite lands. Two: a quick one, then he worries it and the second is held back. Three: two
  // quick, then the long rear; and he spins straight round into a Scorn Kick (only one kick, not the Red pair)
  snap: { two: [0.5, 1.55], three: [0.5, 1.0, 2.35] },
  // Cinderfall: the last landing of a set throws a cross of fire, along and across his leap, a moment after
  cross: { delay: 0.5, len: 330, w: 72, dmg: 18 },
  // Throat Lunge comes twice; Off the Bars, from two doors; a Jaw Lock that finds nobody is tried once more.
  // Circling Hunger: back through once before the rake, from a dig this much longer than the first
  recut: 0.5,
  // Scorn Kick: a second kick, re-aimed, this long after the first
  kick: 0.55,
  // Hackle Blaze: the fire rolls on out past the burst, as a ring this deep, this long after it
  blaze: { delay: 0.6, w: 170, dmg: 20 },
  // Choke Chain: whipped back the other way, with this long a warning
  chain: 0.85,
  // Shaking Embers, inside out: the far ring first
  shake: [[0.5, 335, 10], [1.15, 180, 6], [1.8, 335, 10]],

  // His own.
  // Hunting Line: nose to the floor, he runs the very path the hunter walked. keep: how much of it (seconds). step:
  // the shortest stretch between turns. most: the longest path he will run
  trail: { kind: 'area', tell: 1.3, keep: 2.4, step: 70, most: 1500, speed: 1250, past: 170, w: 112, dmg: 24, rest: 0.9,
    warn: 'puts his nose to the floor and snuffles; the path you walked glows behind you', impact: 'he runs it, every turn of it, and on through your spot', after: 'an opening of 0.9 s at the end of it' },
  // Burning Leash: rears with the chain in his jaws and drags it through his burning mane, then slams it down straight
  // ahead. fall: how long the far end takes to come down. burn: how long the line burns
  leash: { kind: 'area', tell: 1.3, lock: 0.45, w: 76, dmg: 27, fall: 0.14, burn: 5, rest: 1.0,
    warn: 'rears up with the chain in his jaws, and it catches in his mane', impact: 'slams it down in a straight line in front of him', after: 'the line burns for 5 s; an opening of 1 s' },
  // Kennel Quake: he throws his shoulder into the pit wall and every door still standing spits its bars at you
  quake: { kind: 'area', tell: 1.4, lock: 0.45, run: 820, w: 84, len: 760, past: 150, dmg: 20, rest: 1.1,
    warn: 'bolts for the wall; a lane runs from every cage door to you', impact: 'every door with bars still in it throws them down its lane', after: 'dazed against the wall for 1.1 s' },
  // Two Alphas (Act II on, while the second alpha lives): it runs round to your side while both mark a lane through
  // you, then they go together, crossing where you stood. side: how far round it goes
  pincer: { kind: 'signature', tell: 1.4, lock: 0.45, dash: 0.38, past: 220, side: 330, run: 760, w: 84, dmg: 24, twinDmg: 22, rest: 0.9,
    warn: 'one bark; the second alpha runs round to your side and both lanes cross on you', impact: 'they go at once, crossing where you stand', after: 'an opening of 0.9 s' },
};
Object.assign(RANGES.ashfang, { trail: 'mid:12', leash: 'mid:12', quake: 'far:16', pincer: 'any:14' });

// The lab's list, with his own moves when Red (BOSSES is made after this file loads)
let ashRedLabDone = false;
function ashRedLab() {
  if (ashRedLabDone || typeof BOSSES === 'undefined' || !BOSSES.ashfang) return;
  const base = Object.getOwnPropertyDescriptor(BOSSES.ashfang, 'lab');
  if (!base || !base.get) return;
  ashRedLabDone = true;
  Object.defineProperty(BOSSES.ashfang, 'lab', { configurable: true, enumerable: true, get() { const l = base.get.call(this); return isRed() ? [...l, 'trail', 'leash', 'quake', 'pincer'] : l; } });
}
addEventListener('DOMContentLoaded', ashRedLab);

// The cross of fire a Red Cinderfall throws where it lands
class FireCross {
  constructor(o, x, y, a) { Object.assign(this, { owner: o, team: o.team, x, y, a, t: 0, dead: false }); }
  static shapes(x, y, a) { const X = ASH_RX.cross; return [0, 1, 2, 3].map(i => Shape.lane(x, y, a + i * Math.PI / 2, X.len * ASH.reach, X.w)); }
  update(dt) {
    const X = ASH_RX.cross, o = this.owner, S = FireCross.shapes(this.x, this.y, this.a);
    this.t += dt;
    // the fire runs out along the arms before it goes up
    if (Math.random() < dt * 40) { const s = pick(S), d = rand(0.2, 1) * s.len * Math.min(1, this.t / X.delay); FX.flame(this.x + Math.cos(s.ang) * d, this.y + Math.sin(s.ang) * d, { h: 14, w: 7, life: 0.35, ember: true, rise: 40 }); }
    if (this.t < X.delay) return;
    this.dead = true;
    if (o.dead || o.hp <= 0) return;
    for (const t of hostilesOf('foe')) if (!t.dead && S.some(s => Shape.hits(s, t))) t.takeHit(X.dmg * o.dmgMult, o, { ang: angTo(this, t), shove: 500 });
    for (const s of S) for (let i = 1; i <= 7; i++) { const d = s.len * i / 7; FX.flame(this.x + Math.cos(s.ang) * d, this.y + Math.sin(s.ang) * d, { h: rand(34, 54), w: 12, life: rand(0.35, 0.55), ember: true, rise: 90 }); }
    FX.bitBurst(this.x, this.y, 20, 30, { speed: 460, up: 300, life: 0.7, cols: EMBER_BITS });
    Sfx.play('bellowsOut'); Cam.shake(9, 0.25);
  }
  drawMark(ctx) { if (!this.dead) for (const s of FireCross.shapes(this.x, this.y, this.a)) Shape.draw(ctx, s, 1); }
  draw() {}
}

// His look: the mane burns crimson into black, and the eyes and glow are red
BEAST_PAL.A.bossRed = {
  ...BEAST_PAL.A.boss,
  hide: ['#070305', '#160a0d', '#2a1316', '#43201f', '#683228', '#9c4a3a', '#e08a72'],
  fur: ['#0c0204', '#2c040a', '#5e0a14', '#9a1424', '#d8323c', '#ff8a86'],
  eye: '#ff4a46', glow: '#ff2a3a', ember: '#ff6a6a',
};
{
  const P = BEAST_PAL.A.bossRed, up = r => r && r.map((h, i) => (i ? rgbHex(mixRGB(hexRGB(h), [255, 236, 224], 0.13)) : h));
  BEAST_PAL.B.bossRed = { ...P, hide: up(P.hide), belly: up(P.belly), fur: up(P.fur), spike: up(P.spike) };
}
const RED_EMBER = ['#1a0206', '#8c0a16', '#ff3a3a', '#ffc0b0'], RED_EMBER_BITS = ['#ffc0b0', '#ff3a3a', '#6a0610'];

// What is left of the carcass, on its way through the air. Where it lands it hurts, then lies there as cover.
class CarcassThrow {
  constructor(o, car, tx, ty) {
    Object.assign(this, { owner: o, team: o.team, car, sx: car.x, sy: car.y, sz: car.z || 40, tx, ty, x: car.x, y: car.y, z: car.z || 40, t: 0, dead: false, r: ASH_RED.fling.r * ASH.reach });
  }
  update(dt) {
    const F = ASH_RED.fling, c = this.car, o = this.owner;
    this.t += dt;
    const k = Math.min(1, this.t / F.air);
    this.x = c.x = lerp(this.sx, this.tx, k); this.y = c.y = lerp(this.sy, this.ty, k);
    this.z = c.z = lerp(this.sz, 0, k) + Math.sin(Math.PI * k) * F.high;
    c.ang += dt * 9;
    if (Math.random() < dt * 30) FX.bit(c.x, c.y, { z: c.z, vx: rand(-40, 40), vy: rand(-40, 40), vz: rand(-20, 40), cols: ['#6a1010', '#3a0808', '#8a6a54'] });
    if (k < 1 && !o.dead && o.hp > 0) return;
    this.dead = true; c.z = 0; c.held = false;
    if (o.dead || o.hp <= 0) return;
    c.cover = true; c.ang = rand(TAU);
    hitCircle(o, this.tx, this.ty, this.r, F.dmg * o.dmgMult, { ang: angTo(o, this), kb: 260, down: true, shove: 520 });
    FX.ring(this.tx, this.ty, 12, this.r * 1.1, '#ff4a3a', 0.4, 10);
    FX.dust(this.tx, this.ty, 20, null, { speed: 280, size: 13, up: 130, life: 0.9 });
    FX.burst(this.tx, this.ty, 22, '#6a1010', { z: 20, speed: 320, up: 220, grav: 900, life: 0.8 });
    Sfx.play('thud', ASH.size); Sfx.play('slam'); Cam.shake(14, 0.4);
  }
  drawMark(ctx) { if (!this.dead) Shape.draw(ctx, Shape.circle(this.tx, this.ty, this.r), 1); }
  draw() {}   // (the carcass draws itself)
}

const AshRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(ASH.hp * RED.bossHp);
    b.acts = ASH_RED.acts(ASH.acts);
    b.barName = 'ASHFANG, THE RED ALPHA';
    b.rx = {}; b.scent = [];
    ashRedLab();
  },
  might: b => (b.red ? RED.bossDmg : 1),

  // every frame he is alive
  step(b, dt) {
    // (the hunter's path, for the Hunting Line)
    const P = G.player, sc = b.scent;
    if (P && !P.dead && (!sc.length || G.simTime - sc[sc.length - 1].t >= 0.08)) { sc.push({ x: P.x, y: P.y, t: G.simTime }); if (sc.length > 40) sc.shift(); }
    // (the second alpha goes back to its own fight when Two Alphas is over, however it ended)
    if (b.twin && !b.twin.dead && b.twin.ashHeld && !['rPincer', 'rPincerGo'].includes(b.state)) { b.twin.ashHeld = false; b.twin.wait = 0.8; }
    const car = G.room.carcass, F = ASH_RED.fling;
    // dropped if he is stopped while he has it
    if (car && car.held && b.state !== 'fling' && !G.projectiles.some(q => q instanceof CarcassThrow && !q.dead)) { car.held = false; car.z = 0; }
    // the carcass as cover: it keeps bodies out of it; a charge into it breaks it, and him
    if (car && car.cover && !car.gone) {
      if (b.state === 'rush' && dist(b, car) < b.r * ASH.reach + F.cover) { this.shatter(b, car); return; }
      for (const e of [G.player, ...G.allies, ...G.enemies, b]) {
        if (!e || e.dead || (e.z || 0) > 40) continue;
        const d = dist(e, car), need = (e.r || 20) + F.cover;
        if (d < need && d > 0.01) { const a = angTo(car, e); e.x = car.x + Math.cos(a) * need; e.y = car.y + Math.sin(a) * need; }
      }
    }
    // the second alpha: kept apart from him, so they come from two sides
    const w = b.twin;
    if (w && !w.dead && w.state === 'chase' && dist(w, b) < ASH_RED.twin.apart) {
      const a = angTo(b, w);
      w.x += Math.cos(a) * 160 * dt; w.y += Math.sin(a) * 160 * dt;
    }
  },

  // At the turn of Act II, a shut cage bursts and the second alpha comes out
  twin(b) {
    const T = ASH_RED.twin, P = G.player, cs = G.room.cages.filter(c => c.state === 'shut' || c.state === 'rattle');
    if (!cs.length) return;
    // the door furthest round from him, on the hunter's far side if it can be
    const c = cs.sort((x, y) => dist(y, b) + dist(y, P) * 0.3 - dist(x, b) - dist(x, P) * 0.3)[0];
    c.collapse(false);
    const a = angTo(c, { x: PIT.cx, y: PIT.cy }), w = spawnWolf('ashfang', c.x + Math.cos(a) * 70, c.y + Math.sin(a) * 70, 'foe');
    w.maxHp = w.hp = T.hp; w.dmg = T.dmg; w.look = 'bossRed'; w.twin = true; w.ang = a; w.rig.reset(w.x, w.y, a);
    w.state = 'chase'; w.t = 0; w.wait = 1.2;
    const die = w.die.bind(w);
    w.die = o => { if (!b.dead && b.hp > 0) G.run.twinKilled = true; die(o); };
    b.twin = w;
    Sfx.play('ashHowl'); Sfx.play('roar'); Cam.shake(16, 0.6);
    FX.ring(w.x, w.y, 20, 260, RED.col, 0.7, 10);
    FX.bitBurst(w.x, w.y, 40, 40, { speed: 420, up: 280, cols: RED_EMBER_BITS });
  },

  // He commits to a charge: the second alpha springs a beat after
  onCharge(b) {
    b.rx.bounced = false;   // (each charge of a Red set comes off the wall once)
    const w = b.twin;
    if (!w || w.dead || !['chase', 'recover'].includes(w.state) || G.player.dead) return;
    w.boost = 1; w.startWindup(G.player, 'lunge');
    w.t = -ASH_RED.twin.late;
  },

  // A potion drunk in front of him, from Act II: he pounces on it
  onPotion(b, p) {
    if (!b.red || b.act < 2 || b.state !== 'idle' || b.staged || b.down || dist(b, p) > 900) return;
    b.queue.unshift('pounce'); b.gapT = Math.min(b.gapT, 0.1);
    Sfx.play('snarl'); Sfx.play('ashGrowl', ASH.size);
  },

  // after the Feeding: the remnant stays
  leave(car) { car.remnant = true; car.eaten = Math.min(car.eaten, 0.55); },
  canFling: b => { const c = G.room.carcass; return !!(b.red && c && c.remnant && !c.gone); },

  startFling(b) {
    if (!this.canFling(b)) return false;
    const c = G.room.carcass;
    c.cover = false;
    b.flingPh = 'fetch'; b.flingTo = null;
    b.go('fling'); Sfx.play('ashRun');
    return true;
  },
  fling(b, dt) {
    const F = ASH_RED.fling, c = G.room.carcass, p = b.target();
    if (!c || c.gone) { b.endMove(); return angTo(b, p); }
    if (b.flingPh === 'fetch') {
      const a = angTo(b, c);
      if (dist(b, c) > 100 && b.t < F.find) { b.x += Math.cos(a) * F.fetch * dt; b.y += Math.sin(a) * F.fetch * dt; return a; }
      b.flingPh = 'whip'; b.t = 0; c.held = true; Sfx.play('ashBite'); Sfx.play('ashGrowl', ASH.size);
      return a;
    }
    if (b.flingPh === 'whip') {
      // swings it back over his shoulder, the aim following the hunter until it locks
      const h = b.head, sw = Math.sin(clamp(b.t / F.tell, 0, 1) * Math.PI) * 0.9;
      if (b.t < F.lock) b.flingTo = { x: p.x, y: p.y };
      const face = angTo(b, b.flingTo);
      c.x = h.x - Math.cos(face + sw) * 30; c.y = h.y - Math.sin(face + sw) * 30; c.z = 50 + sw * 40; c.ang = face + sw;
      if (b.t >= F.tell) {
        const to = { ...b.flingTo }; pitClamp(to, 60);
        G.projectiles.push(new CarcassThrow(b, c, to.x, to.y));
        Sfx.play('ashSwing'); Sfx.play('snarl');
        b.flingPh = 'thrown'; b.t = 0;
      }
      return face;
    }
    // thrown: he watches it land, then recovers
    if (b.t > F.air * 0.6) { b.go('recover'); b.recoverT = b.rec(F.rest); }
    return b.flingTo ? angTo(b, b.flingTo) : null;
  },
  pose(b, t, now) {
    const F = ASH_RED.fling;
    if (b.flingPh === 'fetch') return qpose({ crouch: 3, pitch: -0.1, headPitch: -0.4, neck: 0.6, jaw: 0.6, ears: 1, bristle: 0.6, tail: 0.4, k: 2 });
    if (b.flingPh === 'whip') {
      const k = clamp(t / F.tell, 0, 1), back = smooth(clamp(k / 0.75, 0, 1)), tr = k > 0.75 ? Math.sin(now * 50) * 0.03 : 0;
      return qpose({ crouch: 5 - back * 2, pitch: -0.1 + back * 0.25 + tr, headPitch: -0.3 + back * 0.6, headYaw: back * 0.9, neck: 0.4 + back * 0.6, arch: -back * 2, jaw: 0.4, ears: 1, bristle: 0.8 + back * 0.6, tail: 0.6, k: 2.4 });
    }
    return qpose({ crouch: 2, pitch: 0.2, headPitch: 0.4, headYaw: -0.7, neck: 1.2, arch: -2.5, jaw: 0.8, ears: 1, bristle: 1, tail: 0.3, k: 5 });
  },
  drawGround(ctx, b) {
    if (b.state === 'fling' && b.flingPh === 'whip' && b.flingTo) Shape.draw(ctx, Shape.circle(b.flingTo.x, b.flingTo.y, ASH_RED.fling.r * ASH.reach), clamp(b.t / ASH_RED.fling.tell, 0, 1));
    this.drawRx(ctx, b);
  },

  // ------------------------------------------------------------ v0.41: how his moves come out in Red

  // Every move he starts. Returns true if it is one of his own (started here); otherwise it marks how the plain one
  // will come out this time, and his own code starts it.
  start(b, m) {
    if (!b.redAgain) { b.rx = b.rxNext || {}; b.rxNext = null; }
    b.redAgain = false;
    if (m === 'pincer' && !this.twinUp(b)) m = 'trail';
    if (m === 'quake' && this.doors().length < 2) m = 'trail';
    if (m === 'charge' || m === 'charge2') b.rx.bounce = true;   // (not the finale)
    if (m === 'trail') { this.startTrail(b); return true; }
    if (m === 'leash') { this.startLeash(b); return true; }
    if (m === 'quake') { this.startQuake(b); return true; }
    if (m === 'pincer') { this.startPincer(b); return true; }
    return false;
  },
  // the same move again, as part of this one (keeps what has been marked)
  again(b, m) { b.redAgain = true; b.startMove(m); },

  // Red Worry: a new rhythm, and the three bites end in a kick
  bites(b, m) {
    b.bites = (m === 'snap3' ? ASH_RX.snap.three : ASH_RX.snap.two).map(at => ({ at }));
    if (m === 'snap3') { b.queue.unshift('kick'); b.rxNext = { kick2: true }; }
  },
  // Cinderfall: the last landing throws a cross of fire, along and across the leap
  landed(b) {
    if (b.pounces !== 1) return;
    G.projectiles.push(new FireCross(b, b.x, b.y, angTo(b.from, b.to)));
    Sfx.play('furnace');
  },
  // Bar-Breaker: off the wall (not a cage door) and straight across again
  wallAt(b, ang) { const d = pitRay(b.x, b.y, ang, b.r + 4); return { x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d }; },
  reflect(x, y, a) {
    const n = Math.atan2(y - PIT.cy, x - PIT.cx), dx = Math.cos(a), dy = Math.sin(a), nx = Math.cos(n), ny = Math.sin(n), k = dx * nx + dy * ny;
    return Math.atan2(dy - 2 * k * ny, dx - 2 * k * nx);
  },
  doorAt(q) { const wa = Math.atan2(q.y - PIT.cy, q.x - PIT.cx); return G.room.cages.some(c => ['shut', 'rattle', 'open'].includes(c.state) && Math.abs(angDiff(c.ang, wa)) < 0.14); },
  bounce(b) {
    if (!b.rx.bounce || b.rx.bounced || this.doorAt(b)) return false;
    b.rx.bounced = true;
    const a = this.reflect(b.x, b.y, b.chargeAng);
    b.chargeAng = a; b.lane = b.chargeShape(null, a); b.emberD = 0;
    b.go('rush');
    b.rig.squash(0.86); Cam.shake(14, 0.3); Sfx.play('slam'); Sfx.play('ashCharge');
    FX.dust(b.x, b.y, 14, a, { speed: 300, size: 12, up: 120 });
    FX.bitBurst(b.x, b.y, 60, 20, { ang: a, spread: 1.2, speed: 420, up: 300, life: 0.8, cols: ['#e8d4b0', '#8a6a54', ...RED_EMBER_BITS] });
    return true;
  },
  // Throat Lunge: a second blue lunge straight after the first
  lungeAgain(b) {
    if (b.rx.lunge2) return false;
    b.rx.lunge2 = true;
    b.go('lunge'); Sfx.play('ashGrowl', ASH.size); Sfx.play('counterTell');
    return true;
  },
  // Circling Hunger: he digs in again where he came out and tears back through, before the rake
  recut(b, p) {
    if (b.rx.recut) return false;
    b.rx.recut = true;
    b.cutTo = undefined; b.cutAng = angTo(b, p);
    b.go('dig'); b.t = -ASH_RX.recut; Sfx.play('ashDig');
    FX.dust(b.x, b.y, 12, b.cutAng + Math.PI, { speed: 300, size: 12 });
    return true;
  },
  // Off the Bars: up the next door and off it again
  reboundAgain(b) {
    if (b.rx.reb) return false;
    b.rx.reb = true;
    this.again(b, 'rebound');
    return true;
  },
  // Scorn Kick: a second, re-aimed (one hind leg can't)
  kickAgain(b) {
    if (b.rx.kick2 || b.parts.leg.broken) return false;
    b.rx.kick2 = true;
    b.go('kick'); b.t = ASH.moves.kick.tell - ASH_RX.kick; Sfx.play('ashGrind', ASH.size * 0.8);
    return true;
  },
  // Hackle Blaze: the fire rolls on out past the burst. True while he holds for it
  blazeOuter(b) { const s = b.blazeShape(); return Shape.band(s.x, s.y, 0, TAU, s.r, s.r + ASH_RX.blaze.w * ASH.reach); },
  blazeOn(b) {
    const B = ASH.moves.blaze, X = ASH_RX.blaze;
    if (b.t >= B.tell + X.delay && b.once('outer')) {
      const s = this.blazeOuter(b), mid = (s.r0 + s.r) / 2;
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rand(-0.1, 0.1), d = mid + rand(-0.35, 0.35) * (s.r - s.r0); FX.flame(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, { h: rand(30, 52), w: rand(11, 16), life: rand(0.35, 0.55), ember: true, rise: 80 }); }
      FX.ring(s.x, s.y, s.r0, s.r * 1.03, '#ff4a3a', 0.45, 14);
      Sfx.play('bellowsOut'); Cam.shake(10, 0.3);
      b.hitSet = null; b.strikeAll([s], X.dmg, b.ang, { down: true, shove: 520 });
    }
    return b.t < B.tell + X.delay + 0.2;
  },
  // Choke Chain: hauled back and whipped the other way
  backSwing(b) {
    if (b.rx.swing2) return false;
    b.rx.swing2 = true;
    b.chainSide = -(b.chainSide || 1); b.hitSet = new Set(); b.chainRel = 0;
    b.go('chain'); b.t = ASH.moves.chain.tell - ASH_RX.chain;
    Sfx.play('ashChainOut'); Sfx.play('ashGrowl', ASH.size);
    return true;
  },
  // Run the Bars: off the wall straight into a charge across the middle
  afterBars(b) { b.queue.unshift('charge'); b.recoverT = b.rec(ASH.moves.bars.rest); },
  // Jaw Lock: one that found nobody is tried again at once
  jawAgain(b) {
    if (b.rx.jaw2 || G.player.dead || Shape.hits(b.jawShape(), G.player)) return false;
    b.rx.jaw2 = true;
    this.again(b, 'jaw');
    return true;
  },

  // ------------------------------------------------------------ v0.41: his own moves
  owns: st => ['rTrail', 'rTrailRun', 'rLeash', 'rLeashDown', 'rQuakeTo', 'rQuake', 'rPincer', 'rPincerGo'].includes(st),
  holdsChain: b => b.state === 'rLeash' || b.state === 'rLeashDown',
  doors: () => G.room.cages.filter(c => ['shut', 'rattle', 'open', 'bent'].includes(c.state)),
  twinUp: b => !!(b.twin && !b.twin.dead && b.twin.state !== 'spawn' && b.act >= 2),

  // Hunting Line: the hunter's own path, from him, and on past where they stand
  startTrail(b) {
    const X = ASH_RX.trail, P = b.target(), now = G.simTime;
    const back = [{ x: P.x, y: P.y }];
    let len = 0;
    for (let i = b.scent.length - 1; i >= 0; i--) {
      const q = b.scent[i], last = back[back.length - 1];
      if (now - q.t > X.keep) break;
      const d = dist(q, last);
      if (d < X.step) continue;
      if (len + d > X.most) break;
      len += d; back.push({ x: q.x, y: q.y });
    }
    const path = [{ x: b.x, y: b.y }, ...back.reverse()];
    if (dist(path[0], path[1]) < 1) path.splice(1, 1);
    if (path.length < 2) path.push({ x: b.x + Math.cos(b.ang) * 300, y: b.y + Math.sin(b.ang) * 300 });
    const A = path[path.length - 2], B = path[path.length - 1], a = angTo(A, B), ext = Math.min(X.past, pitRay(B.x, B.y, a, b.r + 6));
    if (ext > 5) path.push({ x: B.x + Math.cos(a) * ext, y: B.y + Math.sin(a) * ext });
    for (const q of path) { q.r = b.r; pitClamp(q, 4); }
    b.trail = path; b.trailI = 0; b.hitSet = new Set();
    b.go('rTrail'); Sfx.play('ashGrowl', ASH.size * 0.6);
  },
  trailLane(b, i) {
    const T = b.trail, A = T[i], B = T[i + 1], a = angTo(A, B), w = ASH_RX.trail.w, h = w / 2;
    return Shape.lane(A.x - Math.cos(a) * h, A.y - Math.sin(a) * h, a, dist(A, B) + h, w);
  },

  // Burning Leash
  leashShape(b) { return Shape.lane(b.x, b.y, b.leashAng, b.linkL + 120, ASH_RX.leash.w); },
  startLeash(b) {
    b.leashAng = angTo(b, b.target());
    b.chainMake(); b.hitSet = null;
    b.go('rLeash'); Sfx.play('ashChainOut'); Sfx.play('ashGrowl', ASH.size);
  },
  // where each link of the leash is: held up and back over his shoulders, then laid down in a line
  leashLinks(b, dt) {
    const N = b.links, n = N.length - 1, h = b.head, hz = (b.rig.J && b.rig.J.head.u) || 30, a = b.leashAng, L = b.linkL, X = ASH_RX.leash;
    const down = b.state === 'rLeashDown', q = down ? b.t : 0, up = down ? 1 : smooth(clamp(b.t / 0.6, 0, 1));
    for (let i = 0; i <= n; i++) {
      const o = N[i], u = i / n;
      let x, y, z, f;
      if (!down) {
        // a loop hanging from his jaws, thrown back over his shoulders as he rears
        const back = u * L * 0.42 * up, sway = Math.sin(b.t * 6 + u * 4) * 10 * u;
        x = h.x - Math.cos(a) * back - Math.sin(a) * sway; y = h.y - Math.sin(a) * back + Math.cos(a) * sway;
        z = Math.max(0, hz + Math.sin(Math.PI * u) * 60 * up - u * 40);
        f = 1 - Math.exp(-10 * dt);
      } else {
        // the whole length comes down, the near end first
        const k = clamp((q - u * X.fall) / 0.06, 0, 1);
        x = h.x + Math.cos(a) * u * L; y = h.y + Math.sin(a) * u * L; z = (1 - k) * (o.z || 0);
        f = k >= 1 ? 1 : 0.4;
      }
      if (!i) { o.x = h.x; o.y = h.y; o.z = hz; } else { o.x += (x - o.x) * f; o.y += (y - o.y) * f; o.z += (z - o.z) * f; }
      o.px = o.x; o.py = o.y; o.pz = o.z;
    }
  },

  // Kennel Quake
  quakeLane(L) { return Shape.lane(L.x, L.y, L.ang, L.len, ASH_RX.quake.w); },
  startQuake(b) {
    const a = Math.atan2(b.y - PIT.cy, b.x - PIT.cx), P = b.target();
    b.quakeA = a; b.perch = pitPoint(a, b.r + 8);
    b.quakeL = this.doors().map(c => ({ c, x: c.x, y: c.y, ang: angTo(c, P), len: Math.min(ASH_RX.quake.len, dist(c, P) + ASH_RX.quake.past) }));
    b.go('rQuakeTo'); Sfx.play('ashRun');
  },

  // Two Alphas
  pincerLane(f, ang, len, w) { return Shape.lane(f.x, f.y, ang, len, w); },
  startPincer(b) {
    const w = b.twin, P = b.target();
    if (w.releaseToken) w.releaseToken();
    w.state = 'chase'; w.t = 0; w.wait = 9; w.ashHeld = true;
    // it goes round to whichever side of the line from him to the hunter it is already on
    const a = angTo(b, P), side = Math.sign(angDiff(a, angTo(b, w))) || 1;
    b.pinc = { w, side, me: null, it: null, set: new Set() };
    this.aimPincer(b, 0);
    b.hitSet = new Set();
    b.go('rPincer'); Sfx.play('snarl'); Sfx.play('roar');
  },
  aimPincer(b, dt) {
    const X = ASH_RX.pincer, K = b.pinc, w = K.w, P = b.target(), a = angTo(b, P);
    K.me = { x: b.x, y: b.y, ang: a, len: Math.min(dist(b, P) + X.past, pitRay(b.x, b.y, a, b.r + 6)) };
    if (w.dead) { K.it = null; return; }
    const spot = { x: P.x + Math.cos(a + K.side * Math.PI / 2) * X.side, y: P.y + Math.sin(a + K.side * Math.PI / 2) * X.side, r: w.r };
    pitClamp(spot, 20);
    const d = dist(w, spot), go = Math.min(d, X.run * dt);
    if (d > 1) { const g = angTo(w, spot); w.x += Math.cos(g) * go; w.y += Math.sin(g) * go; }
    const wa = angTo(w, P);
    w.ang = wa; w.kx = w.ky = 0; w.pace = 0; w.state = 'chase'; w.wait = 9;
    K.it = { x: w.x, y: w.y, ang: wa, len: Math.min(dist(w, P) + X.past, pitRay(w.x, w.y, wa, w.r + 6)) };
  },

  // Each frame of his own moves. Returns where he should face (or null)
  update(b, dt, p) {
    const st = b.state;
    if (st === 'rTrail') {
      const X = ASH_RX.trail;
      if (b.trail[1]) { b.ang = turnToward(b.ang, angTo(b, b.trail[1]), 6 * dt); }
      if (Math.random() < dt * 6) Sfx.play('ashGrowl', ASH.size * 0.4);
      if (b.t >= X.tell) { b.trailI = 0; b.go('rTrailRun'); Sfx.play('ashCharge'); FX.dust(b.x, b.y, 12, b.ang + Math.PI, { speed: 280, size: 12 }); }
      return null;
    }
    if (st === 'rTrailRun') {
      const X = ASH_RX.trail, T = b.trail;
      let go = X.speed * dt;
      while (go > 0 && b.trailI < T.length - 1) {
        const q = T[b.trailI + 1], d = dist(b, q);
        if (d <= go) { b.x = q.x; b.y = q.y; go -= d; b.trailI++; } else { const a = angTo(b, q); b.x += Math.cos(a) * go; b.y += Math.sin(a) * go; go = 0; }
      }
      const i = Math.min(b.trailI, T.length - 2), a = angTo(T[i], T[i + 1]);
      b.ang = turnToward(b.ang, a, 30 * dt);
      if (Math.random() < dt * 50) FX.dust(b.x - Math.cos(a) * 40, b.y - Math.sin(a) * 40, 1, a + Math.PI, { speed: 160, size: 11 });
      if (Math.random() < dt * 40) FX.bit(b.x + rand(-30, 30), b.y + rand(-20, 20), { z: rand(4, 60), vz: rand(20, 140), vx: -Math.cos(a) * 120, vy: -Math.sin(a) * 120, n: 2, grav: 200, cols: RED_EMBER_BITS });
      b.runInto(X.dmg, a, this.trailLane(b, i), { down: true, shove: 520 });
      if (b.trailI >= T.length - 1) { FX.dust(b.x, b.y, 12, a, { speed: 300, size: 12 }); Sfx.play('ashDig'); b.go('recover'); b.recoverT = b.rec(X.rest); }
      return null;
    }
    if (st === 'rLeash') {
      const X = ASH_RX.leash, left = X.tell - b.t, J = b.rig.J;
      if (left > X.lock) b.leashAng = angTo(b, p);
      // the chain catches in his mane: fire runs along it
      if (b.links && Math.random() < dt * (8 + 30 * clamp(b.t / X.tell, 0, 1))) { const o = b.links[Math.floor(rand(1, b.links.length))]; FX.flame(o.x, o.y, { z: o.z, h: 18, w: 7, life: 0.35, ember: true, rise: 50 }); }
      if (J && Math.random() < dt * 14) { const n = V.lerp(J.sho, J.head, Math.random()); FX.flame(n.x, n.y, { z: n.u + 6, h: 24, w: 9, life: 0.4, ember: true, rise: 60 }); }
      if (b.links) this.leashLinks(b, dt);
      if (left <= 0) { b.go('rLeashDown'); Sfx.play('ashSwing'); }
      return b.leashAng;
    }
    if (st === 'rLeashDown') {
      const X = ASH_RX.leash;
      if (b.links) this.leashLinks(b, dt);
      b.ang = turnToward(b.ang, b.leashAng, 20 * dt);
      if (b.t >= X.fall && b.once('slam')) {
        const s = this.leashShape(b);
        b.strikeAll([s], X.dmg, b.leashAng, { down: true, shove: 520 });
        for (let d = 60; d < s.len; d += 58) {
          const q = { x: b.x + Math.cos(b.leashAng) * d, y: b.y + Math.sin(b.leashAng) * d };
          if (Math.hypot(q.x - PIT.cx, q.y - PIT.cy) > PIT.R - 30) break;
          G.hazards.push({ x: q.x, y: q.y, r: 34, life: X.burn, tick: 0.5 });
          FX.dust(q.x, q.y, 3, b.leashAng + Math.PI / 2 * (d % 2 ? 1 : -1), { speed: 220, size: 11, up: 90 });
          FX.flame(q.x, q.y, { h: 44, w: 13, life: 0.5, ember: true, rise: 90 });
        }
        Sfx.play('slam'); Sfx.play('ashChainIn'); Cam.shake(15, 0.35); b.rig.squash(1.08);
      }
      if (b.t >= X.fall + 0.45) { b.go('recover'); b.recoverT = b.rec(X.rest); }
      return null;
    }
    if (st === 'rQuakeTo') {
      const X = ASH_RX.quake, q = b.perch, d = dist(b, q), left = X.tell - b.t;
      if (left > X.lock) for (const L of b.quakeL) { L.ang = angTo(L, p); L.len = Math.min(X.len, dist(L, p) + X.past); }
      const go = Math.min(d, X.run * Math.min(1, 0.4 + b.t * 3) * dt);
      if (d > 1) { const a = angTo(b, q); b.x += Math.cos(a) * go; b.y += Math.sin(a) * go; }
      if ((d < 14 && left <= 0) || b.t > X.tell + 1) this.quake(b);
      return d > 14 ? angTo(b, q) : b.quakeA + Math.PI / 2;
    }
    if (st === 'rQuake') {
      if (b.t >= 0.35) { b.go('recover'); b.recoverT = b.rec(ASH_RX.quake.rest); b.dizzy = true; }
      return null;
    }
    if (st === 'rPincer') {
      const X = ASH_RX.pincer, left = X.tell - b.t;
      if (left > X.lock) this.aimPincer(b, dt);
      else if (b.pinc.w && !b.pinc.w.dead) { const w = b.pinc.w; w.x = b.pinc.it.x; w.y = b.pinc.it.y; w.kx = w.ky = 0; w.pace = 0; w.ang = b.pinc.it.ang; w.wait = 9; }
      if (left <= 0) { b.go('rPincerGo'); Sfx.play('ashPounce', ASH.size); Sfx.play('howl'); Cam.shake(6, 0.2); b.lane = this.pincerLane(b.pinc.me, b.pinc.me.ang, b.pinc.me.len + b.r, b.laneW(6)); }
      return b.pinc.me.ang;
    }
    if (st === 'rPincerGo') {
      const X = ASH_RX.pincer, K = b.pinc, k = clamp(b.t / X.dash, 0, 1);
      b.x = K.me.x + Math.cos(K.me.ang) * K.me.len * k; b.y = K.me.y + Math.sin(K.me.ang) * K.me.len * k;
      b.ang = turnToward(b.ang, K.me.ang, 30 * dt);
      b.runInto(X.dmg, K.me.ang, b.lane, { down: true, shove: 520 });
      const w = K.w;
      if (K.it && !w.dead) {
        w.x = K.it.x + Math.cos(K.it.ang) * K.it.len * k; w.y = K.it.y + Math.sin(K.it.ang) * K.it.len * k; w.ang = K.it.ang; w.kx = w.ky = 0; w.wait = 9;
        const lane = this.pincerLane(K.it, K.it.ang, K.it.len + w.r, X.w);
        for (const t of hostilesOf('foe')) {
          if (t.dead || K.set.has(t) || dist(w, t) > w.r + t.r + 24 || !Shape.hits(lane, t)) continue;
          if (t.takeHit(X.twinDmg * RED.bossDmg, w, { ang: K.it.ang, down: true, shove: 520 })) K.set.add(t);
        }
        if (Math.random() < dt * 40) FX.dust(w.x, w.y, 1, K.it.ang + Math.PI, { speed: 150, size: 10 });
      }
      if (b.t >= X.dash + 0.05) {
        if (!w.dead) { w.ashHeld = false; w.wait = 0.8; }
        b.go('recover'); b.recoverT = b.rec(X.rest);
      }
      return null;
    }
    return null;
  },

  // He hits the wall shoulder first, and every door spits its bars down its lane
  quake(b) {
    const X = ASH_RX.quake;
    b.go('rQuake');
    b.rig.squash(0.8); Cam.shake(20, 0.55); Sfx.play('slam'); Sfx.play('thud', ASH.size); Sfx.play('rattle');
    FX.dust(b.x, b.y, 18, null, { speed: 260, size: 13, up: 140, life: 0.9 });
    for (const L of b.quakeL) {
      if (!['shut', 'rattle', 'open', 'bent'].includes(L.c.state)) continue;
      L.c.shake = 9;
      const s = this.quakeLane(L);
      FX.slash({ x: L.x, y: L.y, ang: L.ang, z: 30, thrust: true, w: 26, len: L.len, sweep: 0.2, life: 0.3, cols: RED_EMBER });
      FX.bitBurst(L.x, L.y, 60, 16, { ang: L.ang, spread: 0.3, speed: 620, up: 160, life: 0.7, cols: ['#86747a', '#c9a27a', ...RED_EMBER_BITS] });
      for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(s, t)) t.takeHit(X.dmg * b.dmgMult, b, { ang: L.ang, down: false });
    }
  },

  // Poses for his own moves (null: his own code's)
  posed(b, st, t, now, leapPose) {
    if (!this.owns(st)) return null;
    const sm = (a, c) => smooth(clamp((t - a) / (c - a), 0, 1));
    if (st === 'rTrail') {
      // nose to the floor, snuffling from side to side; his head comes up just before he goes
      const X = ASH_RX.trail, w = sm(0, 0.4), lift = sm(X.tell - 0.35, X.tell - 0.05);
      return qpose({ crouch: 5 * w + 3 * lift, pitch: -0.18 * w, headPitch: -0.95 * w + 0.7 * lift, headYaw: Math.sin(now * 9) * 0.25 * w * (1 - lift), neck: -0.7 * w + 0.4 * lift, arch: 1.5 * w + 2 * lift, jaw: 0.15 + 0.5 * lift, ears: 1, bristle: 0.4 + 0.6 * w, tail: 0.6, k: 2 });
    }
    if (st === 'rTrailRun') return qpose({ crouch: 3.5, pitch: -0.06, headPitch: -0.45, neck: 0.8, ears: 1, jaw: 0.8 + Math.sin(now * 22) * 0.15, bristle: 0.4, tail: 0.75, k: 2.2 });
    if (st === 'rLeash') {
      // up on his hind legs, the chain in his teeth, held there trembling as it catches
      const X = ASH_RX.leash, up = sm(0, 0.5), tr = t > 0.5 && t < X.tell - X.lock ? Math.sin(now * 46) * 0.02 : 0;
      return qpose({ legs: 'rear', crouch: 1, pitch: 0.72 * up + tr, headPitch: 0.45 * up, headYaw: tr * 4, neck: 0.5 * up, arch: -1.5 * up, jaw: 0.4, bristle: 0.6 + 0.9 * up, ears: 1, tail: 0.2, k: 2.2 });
    }
    if (st === 'rLeashDown') {
      return t < 0.16 ? qpose({ legs: 'reach', crouch: 3, pitch: -0.4, headPitch: -0.9, neck: 1, arch: 2.5, jaw: 0.4, bristle: 1.4, ears: 1, tail: 0.8, k: 6 })
        : qpose({ crouch: 6, pitch: -0.25, headPitch: -0.7, neck: 0.6, arch: 1.5, jaw: 0.4, bristle: 1, ears: 1, tail: 0.5, k: 3 });
    }
    if (st === 'rQuakeTo') {
      const at = dist(b, b.perch) < 14;
      return at ? qpose({ crouch: 7, pitch: -0.15, headPitch: -0.3, neck: -0.6, arch: 3, roll: 0.1, jaw: 0.5, bristle: 1, ears: 1, tail: 0.4, k: 2 })
        : qpose({ crouch: 2.5, pitch: 0.02, headPitch: 0.1, neck: 0.9, ears: 1, jaw: 0.5 + Math.sin(now * 20) * 0.15, bristle: 0.3, tail: 0.7, k: 2 });
    }
    if (st === 'rQuake') return qpose({ crouch: 2, roll: 0.35 * (1 - sm(0.12, 0.35)), pitch: 0.1, headPitch: 0.2, neck: -0.5, arch: -2, jaw: 0.8, bristle: 1.4, ears: 1, tail: 0.3, k: t < 0.12 ? 6 : 2.5 });
    if (st === 'rPincer') {
      const w = sm(0, 0.6), bark = t > 0.1 && t < 0.35 ? 1 : 0;
      return qpose({ crouch: 8 * w, pitch: -0.14 * w + 0.15 * bark, headPitch: -0.3 + 0.6 * bark, neck: -1 * w, arch: 4 * w, bristle: 0.5 + 0.8 * w, jaw: bark ? 1 : 0.5 + Math.sin(now * 40) * 0.06, ears: 1, tail: 0.3 + 0.4 * w, k: 1.9 });
    }
    if (st === 'rPincerGo') return leapPose(clamp(t / ASH_RX.pincer.dash, 0, 1));
    return null;
  },

  // Warnings for all of the above
  drawRx(ctx, b) {
    const s = b.state, t = b.t, M = ASH.moves, rx = b.rx || {};
    // Cinderfall's cross: an outline while he picks his spot, then solid
    if ((s === 'pounce' || s === 'leap') && b.pounces === 1 && b.to) for (const q of FireCross.shapes(b.to.x, b.to.y, angTo(s === 'leap' ? b.from : b, b.to))) Shape.draw(ctx, q, s === 'leap' ? 1 : 0, undefined, s === 'leap' ? 'solid' : 'next');
    // Bar-Breaker: the lane off the wall
    if ((s === 'charge' || (s === 'rush' && !rx.bounced)) && rx.bounce && b.chargeAng !== undefined) {
      const w = s === 'rush' ? { x: b.x + Math.cos(b.chargeAng) * pitRay(b.x, b.y, b.chargeAng, b.r + 4), y: b.y + Math.sin(b.chargeAng) * pitRay(b.x, b.y, b.chargeAng, b.r + 4) } : this.wallAt(b, b.chargeAng);
      if (!this.doorAt(w)) Shape.draw(ctx, b.chargeShape(w, this.reflect(w.x, w.y, b.chargeAng)), s === 'rush' ? 1 : clamp(t / b.cwind, 0, 1));
    }
    // Hackle Blaze: the ring the fire rolls out into
    if (s === 'blaze' && !b.did.outer) { if (t < M.blaze.tell) Shape.draw(ctx, this.blazeOuter(b), 0, undefined, 'next'); else Shape.draw(ctx, this.blazeOuter(b), (t - M.blaze.tell) / ASH_RX.blaze.delay); }
    // Choke Chain: the swing back shows while the first is still going round
    if (s === 'chain' && t >= M.chain.tell && !rx.swing2) Shape.draw(ctx, b.chainShape(), 0, undefined, 'next');
    // his own
    if ((s === 'rTrail' || s === 'rTrailRun') && b.trail) for (let i = s === 'rTrail' ? 0 : Math.min(b.trailI, b.trail.length - 2); i < b.trail.length - 1; i++) Shape.draw(ctx, this.trailLane(b, i), s === 'rTrail' ? t / ASH_RX.trail.tell : 1);
    if (s === 'rLeash' || (s === 'rLeashDown' && t < ASH_RX.leash.fall)) Shape.draw(ctx, this.leashShape(b), s === 'rLeash' ? t / ASH_RX.leash.tell : 1);
    if (s === 'rQuakeTo' && b.quakeL) for (const L of b.quakeL) if (['shut', 'rattle', 'open', 'bent'].includes(L.c.state)) Shape.draw(ctx, this.quakeLane(L), Math.min(1, t / ASH_RX.quake.tell));
    if ((s === 'rPincer' || s === 'rPincerGo') && b.pinc) {
      const K = b.pinc, k = s === 'rPincer' ? t / ASH_RX.pincer.tell : 1;
      if (K.me) Shape.draw(ctx, this.pincerLane(K.me, K.me.ang, K.me.len + b.r, b.laneW(6)), k);
      if (K.it && !K.w.dead) Shape.draw(ctx, this.pincerLane(K.it, K.it.ang, K.it.len + K.w.r, ASH_RX.pincer.w), k);
    }
  },

  // a charge into the carcass breaks it apart and leaves him dazed
  shatter(b, car) {
    car.gone = true; car.cover = false;
    b.charges = 0; b.queue = [];
    FX.burst(car.x, car.y, 36, '#6a1010', { z: 30, speed: 420, up: 300, grav: 900, life: 1 });
    FX.bitBurst(car.x, car.y, 50, 24, { speed: 460, up: 340, life: 0.9, cols: ['#e8d4b0', '#8a6a54', '#6a1010'] });
    FX.dust(car.x, car.y, 16, null, { speed: 240, size: 13, life: 0.9 });
    Sfx.play('slam'); Sfx.play('thud', ASH.size); Cam.shake(18, 0.5);
    b.rig.squash(0.8);
    b.addStagger(30);
    if (b.state !== 'down') { b.stunT = ASH_RED.fling.daze; b.go('stun'); b.stunKind = 'dazed'; }
  },

  light: () => ({ col: [255, 60, 64] }),
};
