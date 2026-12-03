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
  // his acts: the same sets, a charge to open Act II, and sets with the fling (which needs the Feeding to be over)
  acts: A => A.map((a, i) => ({
    ...a,
    sets: i === 0 ? [...a.sets, ['charge2']]
      : i === 1 ? [['charge'], ...a.sets, ['fling'], ['fling', 'charge'], ['fling', 'snap3']]
        : [...a.sets, ['fling', 'charge2'], ['fling', 'lunge']],
  })),
};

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
    hitCircle(o, this.tx, this.ty, this.r, F.dmg * o.dmgMult, { ang: angTo(o, this), kb: 260 });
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
  },
  might: b => (b.red ? RED.bossDmg : 1),

  // every frame he is alive
  step(b, dt) {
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
    const w = b.twin;
    if (!w || w.dead || !['chase', 'recover'].includes(w.state) || G.player.dead) return;
    w.boost = 1; w.startWindup(G.player, 'lunge');
    w.t = -ASH_RED.twin.late;
  },

  // A potion drunk in front of him, from Act II: he pounces on it
  onPotion(b, p) {
    if (!b.red || b.act < 2 || b.state !== 'idle' || b.staged || b.down || dist(b, p) > 900) return;
    b.queue.unshift('pounce'); b.gapT = Math.min(b.gapT, 0.1);
    Sfx.play('snarl'); Sfx.play('growl', ASH.size);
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
      b.flingPh = 'whip'; b.t = 0; c.held = true; Sfx.play('bite'); Sfx.play('growl', ASH.size);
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
        Sfx.play('swingHeavy'); Sfx.play('snarl');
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
