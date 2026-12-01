'use strict';
// What gear does in a fight. Its numbers and recipes are in data/gear.js; the Player calls these.

// Damage over time never makes anything flinch, parry or drop its guard. Something ordinary just loses
// the health. A boss takes it through its own takeHit, so it keeps to its health limits, but as if one of
// his shadows had struck it from behind: guards don't see it, and it can't wear down parts or count toward
// a stagger check. Returns whether it landed.
function bleedHit(e, dmg) {
  if (e.dead || e.hidden || e.absent || e.gone || e.staged || e.clash || ['spawn', 'intro', 'dying', 'corpse'].includes(e.state)) return false;
  if (e.def && !e.isBoss && !e.measure) {
    if (e.marked && e.marked.ward) dmg *= MARK.ward;
    e.hp -= dmg; e.flash = Math.max(e.flash || 0, 0.06);
    if (e.hp <= 0) e.die({ tier: 1, ang: angTo(G.player, e) });
    return true;
  }
  const back = (e.ang || 0) + Math.PI, src = { team: 'ally', x: e.x + Math.cos(back) * 80, y: e.y + Math.sin(back) * 80, r: 10 };
  return e.takeHit(dmg, src, { ang: e.ang || 0, tier: 1, kb: 0.001, stagger: 0.01, echo: true }) === 'hit';
}

Object.assign(Player.prototype, {
  // A new room starts fresh.
  resetGear() {
    this.oathAt = this.hideAt = 0;            // when each is next ready
    this.lastDash = -9; this.stillT = 0;      // when he last dashed, and how long since (for the plate)
    this.runT = 0; this.prowlT = 0;           // how long he has been running, and how long the pounce is kept
    this.helmOn = null; this.helmT = 0;       // who the helm is watching, and until when
    const boost = this.sunK > 1;
    this.suns = []; this.sunK = 1;            // which heavy attacks have lit a sword, and how much his skill gains
    if (boost) this.recalc();
  },
  // His stats, with what he is wearing.
  gearStats() {
    if (!G.save.worn) return;
    if (G.save.worn.weapon) this.atkP += GEAR.atk;
    if (G.save.worn.armour) this.maxHp += GEAR.hp;
  },
  tickGear(dt) {
    const now = G.simTime;
    if (this.state === 'dash') { this.lastDash = now; this.stillT = 0; } else if (wears('plate')) {
      const was = this.stillT;
      this.stillT += dt;
      if (was < GEAR.plate.still && this.stillT >= GEAR.plate.still && G.state === 'run') { Sfx.play('gearPlate'); FX.ring(this.x, this.y, 44, 20, '#6fd8b4', 0.3, 5); }
    }
    if (this.helmOn && (now > this.helmT || this.helmOn.dead)) this.helmOn = null;
    if (!wears('leash') || this.dead) { this.runT = this.prowlT = 0; return; }
    const L = GEAR.leash, running = this.state === 'move' && Math.hypot(this.vx, this.vy) > L.speed * Math.min(1, Water.drag * Web.drag(this));
    if (running) {
      const was = this.runT;
      this.runT += dt;
      if (this.runT >= L.run) {
        this.prowlT = L.hold;
        if (was < L.run) { Sfx.play('gearLeash'); FX.ring(this.x, this.y, 10, 50, '#ff9a4a', 0.3, 4); }
        // embers at his heels while it's ready
        if (Math.random() < dt * 30) FX.bit(this.x + rand(-9, 9), this.y + rand(-4, 4), { z: rand(1, 8), vx: -this.vx * 0.2, vy: -this.vy * 0.2, vz: rand(20, 70), grav: 60, life: 0.4, cols: ['#ffe0a0', '#ff8a3a', '#7a2010'] });
      }
    } else { this.runT = 0; this.prowlT = Math.max(0, this.prowlT - dt); }
  },
  // The light attack that comes out next.
  nextLight() {
    if (this.prowlT <= 0) return LONGSWORD.lights[this.pips];
    this.prowlT = this.runT = 0;
    FX.dust(this.x, this.y, 8, this.aim + Math.PI, { speed: 200 });
    return PROWL;
  },

  // How much more Stagger a hit does. Read before it lands.
  gearStagger(e, a) { return wears('chain') && ['light', 'smash'].includes(this.kind) && this.reachOf(e, a) > GEAR.chain.far ? GEAR.chain.stagger : 1; },
  // How far out along an attack's reach something is, 0 to 1, or 0.5 for hits that reach all round him
  reachOf(e, a) { return a.range && !a.echo && !a.aoe && !a.through ? clamp((dist(this, e) - e.r) / a.range, 0, 1) : 0.5; },

  // One of his own hits has landed. fin: it was a heavy attack
  gearHit(e, dmg, a, fin, isSkill) {
    if (a.echo) return;
    if (fin && wears('tooth')) this.bleed(e, dmg);
    if (!isSkill && wears('chain') && ['light', 'smash'].includes(this.kind)) {
      const q = this.reachOf(e, a);
      if (q < GEAR.chain.near) { this.mp = Math.min(this.maxMp, this.mp + GEAR.chain.mana); FX.bitBurst(this.x, this.y, 44, 3, { speed: 110, up: 160, cols: ['#e4fbff', '#5fd8ff', '#2a6cd0'] }); }
      else if (q > GEAR.chain.far) { FX.ring(e.x, e.y, e.r, e.r + 26, '#a8e8cc', 0.22, 4); Sfx.play('gearChain'); }
    }
  },
  bleed(e, dmg) {
    if (!e.measure && (!e.die || (!e.def && !e.isBoss))) return;   // (stone and cages don't bleed)
    const T = GEAR.tooth, old = G.projectiles.find(q => q instanceof Bleed && q.e === e && !q.dead);
    if (old) old.burst();
    if (!e.dead && e.state !== 'corpse') G.projectiles.push(new Bleed(e, dmg * T.k));
  },
  // A heavy attack has landed. shape: what it covered
  gearFinisher(e, shape, a) {
    if (!e || a.echo) return;
    if (wears('sun') && !this.suns.includes(a.id) && this.suns.length < GEAR.sun.swords) {
      this.suns.push(a.id);
      Sfx.play('gearSun', this.suns.length);
      if (this.suns.length === GEAR.sun.swords) FX.ring(this.x, this.y, 14, 90, '#ffd88a', 0.45, 6);
    }
    if (!wears('clapper')) return;
    const all = G.projectiles.filter(q => q instanceof Knock && !q.dead), hit = all.filter(q => !q.rung && Shape.hits(shape, { x: q.x, y: q.y, r: 34 }));
    if (hit.length) { hit.forEach((q, i) => { q.rung = 0.1 + i * 0.12; }); return; }
    if (all.length >= GEAR.clapper.most) all[0].dead = true;
    const ang = angTo(this, e), at = { x: e.x - Math.cos(ang) * e.r * 0.8, y: e.y - Math.sin(ang) * e.r * 0.8 };
    G.projectiles.push(new Knock(at.x, at.y));
  },

  // How ready an item is, 0 to 1, for the marks by his mana.
  gearReady(id) {
    const now = G.simTime;
    if (id === 'oathless') return clamp(1 - (this.oathAt - now) / GEAR.oathless.cd, 0, 1);
    if (id === 'hide') return clamp(1 - (this.hideAt - now) / GEAR.hide.cd, 0, 1);
    if (id === 'plate') return clamp(this.stillT / GEAR.plate.still, 0, 1);
    if (id === 'leash') return this.prowlT > 0 ? 1 : clamp(this.runT / GEAR.leash.run, 0, 1);
    if (id === 'sun') return this.suns.length / GEAR.sun.swords;
    return 1;
  },

  // Whether the Dead Sun will pay for his next skill.
  sunReady() { return wears('sun') && this.suns.length >= GEAR.sun.swords; },
  // He is using a skill. Returns what it costs.
  gearSkill(cost) {
    const lit = this.sunReady(), k = lit ? GEAR.sun.k : 1;
    if (k !== this.sunK) { this.sunK = k; this.recalc(); }
    if (!lit) return cost;
    this.suns = [];
    Sfx.play('gearSunOut');
    FX.ring(this.x, this.y, 90, 16, '#ffd88a', 0.35, 8);
    FX.bitBurst(this.x, this.y, 70, 18, { speed: 260, up: 240, cols: ['#ffffff', '#ffdf8a', '#b8722a'] });
    return 0;
  },

  gearDodge(src) {
    if (wears('oathless') && G.simTime >= this.oathAt) {
      this.oathAt = G.simTime + GEAR.oathless.cd;
      this.pips = chainMax(); this.savedPips = this.pips;
      Sfx.play('gearOath');
      FX.bitBurst(this.x, this.y, 60, 16, { speed: 220, up: 260, cols: ['#ffffff', '#ffd88a', '#c8842a'] });
    }
    if (wears('helm') && src && G.enemies.includes(src) && !src.dead) { this.helmOn = src; this.helmT = G.simTime + GEAR.helm.time; Sfx.play('gearHelm'); }
  },

  // Before he is hurt, and after his bond. Returns how much of the hit is left, and whether it can push him.
  gearGuard(dmg, src, opts) {
    const out = { dmg, firm: false }, now = G.simTime;
    if (opts.hazard || dmg <= 0) return out;
    const show = (col, sfx) => { FX.ring(this.x, this.y, 60, 22, col, 0.3, 7); FX.bitBurst(this.x, this.y, 50, 12, { speed: 240, up: 160, cols: ['#ffffff', col, '#1a1420'] }); Sfx.play(sfx); };
    if (wears('hide') && now >= this.hideAt && now - this.lastDash < GEAR.hide.within) { this.hideAt = now + GEAR.hide.cd; out.dmg *= GEAR.hide.k; show('#ff9a5a', 'gearHide'); }
    if (wears('plate') && this.stillT >= GEAR.plate.still) { this.stillT = 0; out.dmg *= GEAR.plate.k; out.firm = true; show('#6fd8b4', 'gearBlock'); }
    if (wears('helm') && src && src === this.helmOn) { this.helmOn = null; out.dmg *= GEAR.helm.k; show('#ffd88a', 'gearBlock'); }
    return out;
  },

  // Under him: the mark of whoever the helm is watching.
  drawGearGround(ctx) {
    const e = this.helmOn;
    if (!e || e.dead || e.hidden || this.dead) return;
    const L = PixLayer.begin(ctx), left = clamp((this.helmT - G.simTime) / GEAR.helm.time, 0, 1), r = (e.r * 1.2 + 10) * ART_S, X = scrX(e.x, e.y) * ART_S, Y = scrY(e.x, e.y) * ART_S, n = Math.ceil(r * 4);
    for (let i = 0; i < n * left; i++) {
      const a = -Math.PI / 2 + i / n * TAU;
      if (i % 5 < 3) L.dot(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * TILT), i % 5 ? packRGB(200, 132, 42) : packRGB(255, 232, 168));
    }
    L.end();
  },
  // Behind him: a sword of pale gold for each different heavy attack, fanned out round an empty sun.
  drawSuns(ctx) {
    const n = this.suns.length;
    if (!n || !wears('sun') || this.dead || !this.rig.J) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S) - 21, full = n >= GEAR.sun.swords, t = Math.floor(G.time * 8);
    const line = packRGB(40, 20, 8), dark = packRGB(150, 88, 34), mid = packRGB(255, 200, 110), tip = packRGB(255, 246, 214);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (GEAR.sun.swords - 1) / 2) * 0.62, c = Math.cos(a), s = Math.sin(a), r0 = 17 + ((t + i) % 4 === 0 ? 1 : 0), len = full ? 14 : 12;
      for (const w of [1, 0]) for (let k = -3; k <= len; k++) {
        const x = Math.round(X + c * (r0 + k)), y = Math.round(Y + s * (r0 + k));
        if (w) { L.row(x - 1, y, 3, line); L.dot(x, y - 1, line); L.dot(x, y + 1, line); } else if (k === 0) { for (const q of [-2, -1, 1, 2]) L.dot(Math.round(x - s * q), Math.round(y + c * q), mid); L.dot(x, y, tip); } else L.dot(x, y, k < 0 ? dark : k > len - 4 || (full && (t + k) % 5 === 0) ? tip : mid);
      }
    }
    L.end();
  },
});

// ---------------------------------------------------------------- Alpha's Tooth

// A wound that bleeds: small bites of the damage that made it, or all that's left at once.
class Bleed {
  constructor(e, dmg) { Object.assign(this, { e, left: dmg, each: dmg / (GEAR.tooth.time / GEAR.tooth.every), t: 0, n: 0, x: e.x, y: e.y, z: 0, dead: false }); }
  hurt(dmg, big) {
    const e = this.e, z = e.isBoss ? 66 : 26;
    if (!bleedHit(e, dmg)) return false;
    FX.bitBurst(e.x, e.y, z, big ? 18 : 4, { speed: big ? 300 : 120, up: big ? 280 : 90, life: 0.6, cols: ['#ff8a6a', '#d8283a', '#5c0c1c'] });
    FX.text(e.x + (big ? 0 : rand(-12, 12)), e.y, Math.max(1, Math.round(dmg)), '#ff7a6a', big ? 17 : 11, e.r * 1.8 + (big ? 58 : 34));
    return true;
  }
  burst() {
    this.dead = true;
    const e = this.e, z = e.isBoss ? 70 : 28;
    if (this.left < 0.5 || !this.hurt(this.left, true)) return;
    Sfx.play('gearBite');
    for (const k of [-1, 0, 1]) FX.cut(e.x + k * 15, e.y, z, -1.05, 78 - Math.abs(k) * 16, 4, { c: '#ff6a5a', dark: '#3a0610', life: 0.24 });
  }
  update(dt) {
    const e = this.e;
    this.x = e.x; this.y = e.y;
    if (e.dead || e.state === 'corpse' || this.left < 0.01) { this.dead = true; return; }
    this.t += dt;
    if (Math.random() < dt * 9) FX.bit(e.x + rand(-e.r, e.r) * 0.6, e.y + 2, { z: rand(10, e.isBoss ? 70 : 28), vz: 0, grav: 420, life: 0.5, cols: ['#e8404a', '#8c1020'] });
    if (this.t < (this.n + 1) * GEAR.tooth.every) return;
    // (while it can't be hurt, the wound waits)
    if (this.hurt(Math.min(this.left, this.each))) this.left -= this.each;
    this.n++;
    if (this.t > GEAR.tooth.time * 3) this.dead = true;
  }
  draw() {}
}

// ---------------------------------------------------------------- The Clapper

// An echo with no sound yet, left where a heavy attack landed. Another heavy attack rings it.
class Knock {
  constructor(x, y) { Object.assign(this, { x, y, z: 0, t: 0, rung: 0, dead: false, light: [60, 150, 120] }); Sfx.play('gearHush'); }
  update(dt) {
    this.t += dt;
    if (this.rung) { if ((this.rung -= dt) <= 0) this.ring(); return; }
    if (this.t > GEAR.clapper.life) this.dead = true;
  }
  ring() {
    this.dead = true;
    const K = GEAR.clapper, P = G.player, shape = Shape.circle(this.x, this.y, K.r);
    let first = null;
    if (!P.dead) for (const e of [...G.enemies]) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && P.strike(e, P.atkP * K.mult, { id: 'KNOCK', echo: true, stagger: K.stagger, kb: K.kb, tier: K.tier }, true)) first = first || e;
    Sfx.play('gearKnock');
    FX.ring(this.x, this.y, 12, K.r, '#8affd8', 0.45, 10); FX.ring(this.x, this.y, 6, K.r * 0.6, '#f0fff8', 0.3, 5);
    FX.crack(this.x, this.y, 54);
    FX.bitBurst(this.x, this.y, 20, 18, { speed: 300, up: 240, cols: ['#f0fff8', '#6fe8c0', '#1c6a58'] });
    if (first) feel(2, first);
  }
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), left = 1 - this.t / GEAR.clapper.life;
    if (left > 0.25 || Math.floor(this.t * 10) % 2) markDashes(L, shapePts(Shape.circle(this.x, this.y, 36)), packRGB(111, 232, 192, 170), 4);
    L.end();
  }
  // a bell of still air, so thin it's only an outline
  draw(ctx) {
    const L = PixLayer.begin(ctx), bob = Math.floor(this.t * 5) % 4 < 2 ? 0 : 1, X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, 10) * ART_S) - bob;
    const line = packRGB(8, 40, 36, 200), edge = packRGB(92, 208, 172), hot = packRGB(220, 255, 240);
    if (this.t > GEAR.clapper.life * 0.75 && Math.floor(this.t * 10) % 2 && !this.rung) { L.end(); return; }
    const half = [1, 3, 4, 4, 5, 5, 5, 6, 6, 7, 9];
    half.forEach((w, i) => { const y = Y - 12 + i; for (const s of [-1, 1]) { L.dot(X + s * (w + 1), y, line); L.dot(X + s * w, y, s < 0 ? hot : edge); } if (i % 4 === 1) L.dot(X - w + 2, y, edge); });
    L.row(X - 9, Y - 1, 19, line); L.row(X - 8, Y - 1, 17, edge); L.row(X - 8, Y - 1, 5, hot);
    L.row(X - 1, Y - 14, 3, edge); L.dot(X, Y - 15, hot); L.row(X - 1, Y, 3, edge);
    L.end();
  }
}

// ---------------------------------------------------------------- salt

// Grave salt flying up out of something and into his hand. It's already his: this only shows it.
class SaltMote {
  constructor(from, n) {
    const a = rand(TAU);
    Object.assign(this, { x: from.x, y: from.y, z: 14, vx: Math.cos(a) * rand(50, 120), vy: Math.sin(a) * rand(50, 120), vz: rand(170, 240), t: -rand(0, 0.12), dead: false, n: Math.min(3, 1 + Math.floor(n / 3)), seed: Math.floor(rand(0, 8)) });
  }
  update(dt) {
    const P = G.player;
    this.t += dt;
    if (this.t < 0) return;
    if (this.t < 0.45) {
      this.vz -= 620 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z = Math.max(3, this.z + this.vz * dt);
      return;
    }
    const k = 6 + (this.t - 0.45) * 26;
    this.x = chase(this.x, P.x, k, dt); this.y = chase(this.y, P.y, k, dt); this.z = chase(this.z, 42, k, dt);
    if (this.t < 0.6 || (dist(this, P) > 20 && this.t < 1.6)) return;
    this.dead = true;
    if (G.simTime - (SaltMote.heard || -1) > 0.07) { SaltMote.heard = G.simTime; Sfx.play('salt'); }
    FX.bit(P.x, P.y, { z: 44, vx: rand(-40, 40), vy: 0, vz: 70, life: 0.25, cols: ['#ffffff', '#bfe0ff'] });
  }
  draw(ctx) {
    if (this.t < 0) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S), f = (Math.floor(this.t * 14) + this.seed) % 4;
    for (let i = 0; i < this.n; i++) {
      const x = X + [0, 3, -2][i], y = Y + [0, 2, 3][i];
      L.row(x - 1, y, 4, packRGB(22, 34, 62)); L.row(x, y - 1, 2, packRGB(22, 34, 62)); L.row(x, y + 1, 2, packRGB(22, 34, 62));
      L.row(x, y, 2, (f + i) % 4 ? packRGB(168, 204, 240) : packRGB(255, 255, 255));
    }
    L.end();
  }
}
