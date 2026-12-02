'use strict';
// What the Living Sheath gives him: its shadow, and its bond (Envenom).
//
// Its shadow is smaller than it was, and holds the sword in its jaws. Its head goes wherever the game moves
// it, and its body follows the head's own track, the way the serpent's always did. Its bite is a thrust of
// the blade, its cut sweeps the blade across, and its signature is the Grave Wheel.

// The rig the game's monster code drives. It keeps a serpent's body (serpent-body.js) and steers its head;
// the poses the monster code asks for are only used to say what the head and the sword are doing.
class SpShadeRig {
  constructor(x, y, ang) {
    const sc = 0.78, Z = AU * sc;
    Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, face: ang, t: null, time: 0, spr: undefined, wantGhost: false, paw: null, J: null, onStep: null });
    this.sp = { pose: { lean: 0, head: 0, crouch: 0, hR: { f: 0, s: 0, u: 0 }, hL: { f: 0, s: 0, u: 0 }, wy: 0, wp: 0 }, shW: 7, hipW: 4, thigh: 8, shin: 8, upper: 7, fore: 7, hip: 16 };
    const b = (this.b = new SpBody(x - Math.cos(ang) * 38 * Z, y - Math.sin(ang) * 38 * Z, { scale: sc, dir: ang, quiet: true, grip: 'm' }));
    b.real = true; b.torn = true;
    b.play('shade', ang, { keep: true, grip: 'm', blend: 0.3 });
    b.extHead = { x, y }; b.extAng = ang;
    this.J = b.J;
  }
  // (drawn exactly as it lies, never at one of the set facings)
  get ang() { return 0; }
  set ang(v) { this.face = v; }
  pose(p) { return p; }
  reset(x, y, a) { this.x = x; this.y = y; this.face = a; }
  squash() {}
  flinch() { const b = this.b; b.kick = { f: -2, s: (Math.random() - 0.5) * 3, u: 2 }; }
  update(dt) {
    const b = this.b;
    this.time += dt;
    b.extHead = { x: this.x, y: this.y }; b.extAng = this.face;
    b.update(dt);
    this.J = b.J;
  }
  lerpJ() { return this.J; }
}

// what its head and blade are doing, as channels (see SP_POSE)
const SP_SHADE_POSES = {
  rest: { hu: 26, hp: 0.02, hood: 0.4, jaw: 0.12, sp: 0.45, sy: 0.4, hy: 0, lit: 0 },
  lanceW: { hu: 20, hp: -0.05, hood: 1, lit: 0.8, sy: 1.5, sp: 0.02, hy: 0 },
  lanceS: { hu: 18, hp: 0.05, hood: 1, lit: 0.6, sy: 1.5, sp: 0.1, hy: 0 },
  cutW: { hu: 34, hp: -0.05, hood: 0.9, lit: 0.5, sy: 0.3, sp: 0.08, hy: 1.2 },
  cutS: { hu: 34, hp: -0.05, hood: 0.9, lit: 0.3, sy: 0.3, sp: 0.02, hy: -1.2 },
};
const spShadeArc = (m, o) => FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, r: 230, w: 34, z: 30, sweep: 0.12, life: 0.24, cols: VS.cols, big: true, ...o });

class SpShade extends Monster {
  update(dt) {
    super.update(dt);
    const b = this.rig.b, mv = this.mv, st = this.state, k = this.move && st === 'windup' ? clamp(this.t / this.windDur(), 0, 1) : 0;
    let P = SP_SHADE_POSES.rest;
    if (st === 'windup' || st === 'strike') P = SP_SHADE_POSES[(mv === 'wheel' ? 'cut' : mv) + (st === 'windup' ? 'W' : 'S')] || P;
    const o = { ...P };
    if (mv === 'wheel' && st === 'strike') o.hy = lerp(1.6, -1.6, clamp(this.t / this.move.dur, 0, 1)) * 1.6;
    if (st === 'windup') o.lit = (o.lit || 0) * k;
    if (this.dead) Object.assign(o, { hu: 6, hood: 0, jaw: 0.6, lit: 0 });
    b.over = o;
  }
  draw(ctx, alpha = 1) {
    const b = this.rig.b;
    if (!b.J || this.hidden) return;
    let a = this.state === 'spawn' ? clamp(this.t / 0.5, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    a *= tempAlpha(this);
    b.lit = this.lit;
    b.draw(ctx, {
      shadow: this.team === 'ally', alpha: a,
      tint: this.flash > 0 ? { color: '#ffffff', a: Math.min(0.5, this.flash * 7) } : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : null,
      eyeBright: this.state === 'windup' ? 2 : this.buffed ? 1.5 : 1.2,
    });
  }
}

KITS.serpent = {
  ...SP_KIT, name: 'The Living Sheath', cls: SpShade,
  body: 'brute', boss: true, spawnT: 1.0, flairT: 1.4,
  def: { hp: 820, r: 30, s: 2.2, speed: 240, dmg: 26, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 130, far: 230, circle: 0.7, back: 0.5, face: true }, turn: 4, turnAim: 8, acc: 5,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  voice: { tell: 'spHiss', attack: 'spSwing', yelp: 'spHiss', die: 'spThud' },
  rig: (x, y, ang) => new SpShadeRig(x, y, ang),
  step() {},
  tick(m, dt) { if (Math.random() < dt * 1.4) FX.bit(m.x + rand(-30, 30), m.y + rand(-16, 16), { z: rand(10, 60), vz: 30, life: rand(0.6, 1.1), grav: 0, cols: SHADE_BITS }); },
  moves: {
    // the Venom Lance, without the venom
    lance: {
      range: [0, 220], wind: 0.55, lock: 0.7, dur: 0.32, rec: 1.0, weight: 3, firm: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 300, 80),
      go(m) { m.did = false; Sfx.play('spLunge'); },
      run(m, k, dt) {
        if (m.t < 0.2) { const x = m.x, y = m.y; m.go(1100, dt); keepInRoom(m); m.strike(Shape.lane(x, y, m.lungeAng, dist(m, { x, y }) + 140, 80), 1.6, { kb: 220, stagger: 5, tier: 3 }); }
        if (!m.did) { m.did = true; FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 20, thrust: true, w: 16, len: 260, sweep: 0.05, life: 0.2, cols: VS.cols }); }
      },
    },
    // the blade swept across in front of it
    cut: {
      range: [0, 230], wind: 0.6, lock: 0.75, dur: 0.3, rec: 1.1, weight: 2, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.6, 240),
      go(m) { m.did = false; Sfx.play('spSwing', 0); },
      run(m) { if (m.did || m.t < 0.08) return; m.did = true; spShadeArc(m, { a0: 1.3, a1: -1.3 }); m.strike(Shape.cone(m.x, m.y, m.lungeAng, 2.6, 240), 1.5, { kb: 260, stagger: 5, tier: 3 }); },
    },
    // Grave Wheel, its signature
    wheel: {
      range: [0, 260], wind: 0.7, lock: 0.8, dur: 0.45, rec: 1.2, weight: 0, firm: true,
      shape: m => Shape.band(m.x, m.y, 0, TAU, 30, 300),
      go(m) { m.did = false; Sfx.play('spSwing', 1); },
      run(m) { if (m.did || m.t < 0.12) return; m.did = true; Cam.shake(6, 0.3); FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, a0: 0, a1: -TAU, r: 290, w: 40, z: 20, cols: VS.cols, life: 0.3, sweep: 0.3 }); m.strike(Shape.band(m.x, m.y, 0, TAU, 30, 300), 1.8, { kb: 360, stagger: 6, tier: 3 }); },
    },
  },
  pose: () => ({}),
  dead: () => ({}),
};

// ---------------------------------------------------------------- Envenom

// The venom his heavy attacks leave on something: it hurts every half second until it wears off.
class Envenom {
  constructor(e) { Object.assign(this, { e, t: 0, left: 0, k: 0, x: e.x, y: e.y, z: 0, dead: false, light: [150, 220, 60] }); }
  update(dt) {
    const e = this.e, w = bondNow('serpent');
    this.x = e.x; this.y = e.y; this.left -= dt; this.t += dt;
    if (!w || e.dead || this.left <= 0 || ['corpse', 'dying'].includes(e.state)) { this.dead = true; return; }
    if (Math.random() < dt * 10) { const p = e.hitPt ? e.hitPt(G.player) : null; FX.bit((p ? p.x : e.x) + rand(-14, 14), (p ? p.y : e.y) + rand(-8, 8), { z: rand(10, 50), vz: rand(30, 70), grav: -20, life: rand(0.4, 0.8), cols: ['#f2ffb4', '#a8d030', '#3e5810'] }); }
    if (this.t < BONDS.serpent.tick) return;
    this.t -= BONDS.serpent.tick;
    G.player.strike(e, G.player.atkP * this.k, { id: 'VENOM', echo: true, stagger: 0.3, kb: 0, tier: 1 }, true);
  }
  draw() {}
}
function envenom(e) {
  const w = bondNow('serpent');
  if (!w || !e || e.dead || e.state === 'corpse') return;
  let q = G.projectiles.find(v => v instanceof Envenom && v.e === e && !v.dead);
  if (!q) { G.projectiles.push((q = new Envenom(e))); Sfx.play('spSizzle'); }
  q.left = BONDS.serpent.time; q.k = BONDS.serpent.k[w.grade];
}
