'use strict';
// Gravecall: every small enemy that has just died near him gets up, and fights for him for a while.
//
// What gets up is as strong as its own entry (mobDef), so stronger than the weak one he killed
// (world/horde.js). Nothing about him changes it. It is nobody's shadow: it has no level, it isn't
// saved, and when its time is up it burns away and does no harm. Its numbers are in data/skills.js.

const Grave = {
  fallen: [],    // the dead: { e: the body, type, t: when }
  risers: [],    // on their way up: { x, y, type, at: when }
  waves: [],     // of black fire, running out from him: { x, y, t }

  clear() { this.fallen = []; this.risers = []; this.waves = []; },

  // Something has died (Wolf.die calls this).
  note(e) {
    const d = SHADOW_DEFS[e.type];
    if (e.team !== 'foe' || !d || d.big) return;
    this.fallen.push({ e, type: e.type, t: G.simTime });
    if (this.fallen.length > 40) this.fallen.shift();
  },
  // Those that would answer, the nearest first.
  ready(r = GRAVE.r) {
    const p = G.player, d = f => Math.hypot(f.e.x - p.x, f.e.y - p.y);
    return this.fallen.filter(f => G.simTime - f.t < GRAVE.since && d(f) < r).sort((a, b) => d(a) - d(b)).slice(0, this.most);
  },
  get out() { return this.risers.length + G.allies.filter(a => a.temp && !a.dead).length; },
  // Standing Orders (a memory): fewer rise, they stay, and there are never more than that many at once
  get most() { return hasMem('orders') ? Math.max(0, MEM.orders.most - this.out) : GRAVE.most; },
  get least() { return hasMem('orders') ? Math.min(MEM.orders.least, this.most) : GRAVE.least; },

  // (looks only) A gate opens under his hand as he reaches down.
  gateFx(p) {
    const x = p.x + Math.cos(p.atkAng) * 34, y = p.y + Math.sin(p.atkAng) * 34, T = atkTimes(GRAVE);
    SkillFX.sigil(x, y, 52, { life: 0.5, marks: 9, spin: 2.4, grow: () => 0.25 + 0.75 * clamp(p.t / T.air, 0, 1), on: () => p.state === 'attack' && p.atk === GRAVE && !p.hitDone && !p.dead, done: q => { q.grow = () => 1; } });
  },

  // He calls. With fewer than `least` bodies near him, the gate's own dead come up round him as well.
  call(p) {
    const list = this.ready(), kinds = roadNow().brood.filter(isHorde);
    const up = list.map(f => ({ x: f.e.x, y: f.e.y, type: f.type }));
    this.fallen = this.fallen.filter(f => !list.includes(f));
    const a0 = rand(TAU);
    for (let i = up.length, n = 0, least = this.least; i < least; i++, n++) {
      const q = { x: p.x, y: p.y, r: 20 };
      for (let tries = 0; tries < 30; tries++) {
        const a = a0 + n / GRAVE.least * TAU + rand(-0.4, 0.4) + tries * 0.2, d = rand(110, 190);
        q.x = p.x + Math.cos(a) * d; q.y = p.y + Math.sin(a) * d;
        keepInRoom(q, 10);
        if (!Blocks.at(q.x, q.y, 24)) break;
      }
      up.push({ x: q.x, y: q.y, type: pick(kinds) });
    }
    for (const q of up) this.risers.push({ ...q, at: G.simTime + 0.06 + Math.hypot(q.x - p.x, q.y - p.y) / GRAVE.speed });
    this.risers.sort((a, b) => a.at - b.at);
    this.waves.push({ x: p.x, y: p.y, t: 0 });
    for (const q of up) SkillFX.add('vein', p.x, p.y, { tx: q.x, ty: q.y, speed: GRAVE.speed, life: 0.9 });
    Sfx.play('graveCall'); Cam.shake(9, 0.45);
    FX.crack(p.x, p.y, 70);
    FX.ring(p.x, p.y, 20, GRAVE.r, '#7a5cff', GRAVE.r / GRAVE.speed, 9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; FX.dust(p.x + Math.cos(a) * 58, p.y + Math.sin(a) * 58, 1, a, { speed: 260, size: 7, up: 40 }); }
    FX.bitBurst(p.x, p.y, 8, 12, { speed: 280, up: 320, cols: SHADE_COLS });
    shadeRing(p.x, p.y, 34, 9, 24);
  },

  rise(q) {
    const w = spawnWolf(q.type, q.x, q.y, 'ally', 0), tg = w.pickTarget();
    w.temp = { from: G.simTime, to: hasMem('orders') ? Infinity : G.simTime + GRAVE.life };
    w.state = 'chase'; w.t = 0; w.wait = rand(0.15, 0.5);   // (it comes up out of the floor, not the way its kind usually arrives)
    keepInRoom(w);
    if (tg) w.ang = w.rig.ang = angTo(w, tg);
    w.rig.reset(w.x, w.y, w.ang); w.rig.update(STEP);   // (something can hit it before its first update)
    FX.crack(q.x, q.y, 26);
    FX.dust(q.x, q.y, 6, null, { speed: 150, size: 7, up: 120 });
    shadeBurst(q.x, q.y, 9, 72, w.r * 0.7);
    SkillFX.add('hand', q.x, q.y, { dx: -9, life: 0.55 }); SkillFX.add('hand', q.x, q.y + 6, { dx: 8, life: 0.6, wait: 0.05 });
    Sfx.play('graveUp', w.def.s);
  },

  // Its time is up: it burns away where it stands.
  end(w) {
    w.dead = true; w.hp = 0; w.sig = w.sigNext = null;
    w.releaseToken(); if (w.stop) w.stop();
    w.death = { kind: 'crumple', t: 0, landed: true, landT: -0.7 };
    w.hitF = w.hitS = 0; w.kx = w.ky = 0; w.z = 0;
    G.corpses.push(w);
    shadeBurst(w.x, w.y, 7, 60, w.r * 0.8);
    Sfx.play('graveEnd', w.def.s);
  },

  step(dt) {
    // dark gathers round his hand on the floor, drawn in from all sides
    const p = G.player;
    if (p.state === 'attack' && p.atk === GRAVE && !p.hitDone && Math.random() < dt * 60) {
      const a = rand(TAU), d = rand(50, 110), h = { x: p.x + Math.cos(p.atkAng) * 34, y: p.y + Math.sin(p.atkAng) * 34 };
      FX.bit(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * 0.7, { z: 3, vx: -Math.cos(a) * d * 3.4, vy: -Math.sin(a) * d * 2.4, vz: 8, grav: 0, life: 0.28, cols: SHADE_COLS });
    }
    while (this.risers.length && this.risers[0].at <= G.simTime) this.rise(this.risers.shift());
    for (const w of G.allies) if (w.temp && !w.dead && G.simTime >= w.temp.to) this.end(w);
    // the wave: a ring of black fire
    for (const v of this.waves) {
      v.t += dt;
      const r = 40 + v.t * GRAVE.speed, n = Math.ceil(dt * 950);
      for (let i = 0; i < n; i++) {
        const a = rand(TAU), q = { x: v.x + Math.cos(a) * r, y: v.y + Math.sin(a) * r };
        if (!Blocks.at(q.x, q.y)) FX.flame(q.x, q.y, { h: rand(24, 46), w: rand(6, 10), life: rand(0.09, 0.17), rise: 30 });
      }
    }
    this.waves = this.waves.filter(v => v.t * GRAVE.speed < GRAVE.r);
    // a low flame on each body that would get up
    if (G.save.ariseUnlocked && slotOf(G.save, 'grave') >= 0 && !G.exam) {
      for (const f of this.ready(1e9)) {
        if (f.e.gone && Math.random() < dt * 3.2) FX.flame(f.e.x + rand(-7, 7), f.e.y + rand(-4, 4), { h: rand(13, 22), w: rand(4, 6), life: rand(0.4, 0.7), rise: 26 });
      }
    }
  },
};

// How solid one of them is drawn: it comes up quickly, and in its last moments it gutters.
function tempAlpha(w) {
  if (!w.temp || w.dead) return 1;
  const t = G.simTime - w.temp.from, left = w.temp.to - G.simTime;
  if (t < 0.3) return 0.25 + Math.floor(t / 0.1) * 0.25;
  return left < GRAVE.gutter && Math.sin(left * (34 - left * 8)) > 0.2 ? 0.45 : 1;
}
