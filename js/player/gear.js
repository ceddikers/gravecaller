'use strict';
// What gear does in a fight. Its numbers and recipes are in data/gear.js; the Player calls these.

// Damage over time never makes anything flinch, parry or drop its guard. Something ordinary just loses
// the health. A boss takes it through its own takeHit, so it keeps to its health limits, but as if one of
// his shadows had struck it from behind: guards don't see it, and it can't wear down parts or count toward
// a stagger check. Returns whether it landed.
function bleedHit(e, dmg) {
  if (e.dead || e.hidden || e.absent || e.gone || e.staged || e.clash || ['spawn', 'intro', 'dying', 'corpse'].includes(e.state)) return false;
  // (a gatestone has no death of its own: it breaks, through its own takeHit. Something that can't be hit at all isn't.)
  if (e.def && !e.isBoss && !e.measure && e.die) {
    if (e.marked && e.marked.ward) dmg *= MARK.ward;
    e.hp -= dmg; e.flash = Math.max(e.flash || 0, 0.06);
    if (e.hp <= 0) e.die({ tier: 1, ang: angTo(G.player, e) });
    return true;
  }
  if (!e.takeHit) return false;
  const back = (e.ang || 0) + Math.PI, src ={ team: 'ally', x: e.x + Math.cos(back) * 80, y: e.y + Math.sin(back) * 80, r: 10 };
  return e.takeHit(dmg, src, { ang: e.ang || 0, tier: 1, kb: 0.001, stagger: 0.01, echo: true }) === 'hit';
}

Object.assign(Player.prototype, {
  // A new room starts fresh.
  resetGear() {
    this.oathAt = this.hideAt = 0;            // when each is next ready
    this.lastDash = -9; this.stillT = 0;      // when he last dashed, and how long since (for the plate)
    this.runT = 0; this.prowlT = 0;           // how long he has been running, and how long the pounce is kept
    this.helmOn = null; this.helmT = 0;       // who the helm is watching, and until when
    this.shedAt = 0; this.wasDash = false;     // when his skin can be shed again
    this.shroudAt = this.mantleAt = 0;        // when the shroud and the mantle are next ready
    this.vigilUsed = false;                   // the Long Vigil has saved him in this room
    this.robeAt = G.simTime + GEAR.robe.calm; // when the robe is calm again
    this.blossomT = 0;                        // until when a blossom is on his blade
    this.dashFrom = null;                     // where his dash began (for the Tripline)
    this.drawAt = 0;                          // when Dead Man's Draw can fire again
    this.swungAt = -9; this.drawCut = false;  // when he last attacked, and whether this light is a draw cut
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
    // the katana goes back in its scabbard a moment after he stops attacking, and comes out fast
    // (a move that ends by sheathing it leaves it there)
    const home = this.state === 'attack' && AP[this.atk.id] && AP[this.atk.id].sheathe && this.t >= atkTimes(this.atk).act;
    if (home) this.swungAt = now - GEAR.katana.sheathe - 0.01; else if (['attack', 'spin', 'rush'].includes(this.state) || this.cutting) this.swungAt = now;
    const rest = wears('katana') && !this.dead && (typeof JOB === 'undefined' || JOB.on !== 'mourn') && (home || ['move', 'dash', 'blink'].includes(this.state)) && !this.cutting && now - this.swungAt > GEAR.katana.sheathe;
    this.sheathAmt = chase(this.sheathAmt || 0, rest ? 1 : 0, rest ? 7 : 26, dt);
    if (this.sheathAmt < 0.01) this.sheathAmt = 0;
    // Shed Skin: as a dash begins, his skin is left standing there
    const dashing = this.state === 'dash';
    if (dashing && !this.wasDash && wears('shed') && now >= this.shedAt && G.state === 'run') {
      this.shedAt = now + GEAR.shed.cd;
      G.decoys.push(new Decoy(this));
      FX.bitBurst(this.x, this.y, 30, 10, { speed: 160, up: 140, life: 0.6, cols: ['#f0ffc8', '#b8e03c', '#4c6a18'] }); Sfx.play('gearHide');
    }
    // Tripline: a thread from where the dash began to where it ends
    if (dashing && !this.wasDash) this.dashFrom = { x: this.x, y: this.y };
    if (!dashing && this.wasDash && this.dashFrom && wears('trip') && G.state === 'run' && dist(this, this.dashFrom) > 20) G.projectiles.push(new Tripline(this.dashFrom, { x: this.x, y: this.y }));
    this.wasDash = dashing;
    // Stair Lantern: a glint as his mana fills
    if (wears('lantern')) { const full = this.mp >= this.maxMp; if (full && !this.lanternLit && G.state === 'run') { Sfx.play('gearPlate', 0.5); FX.ring(this.x, this.y, 30, 16, '#e8ff9a', 0.3, 4); } this.lanternLit = full; }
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
    // the katana: out of its sheath after a rest, the first light attack is a draw cut
    this.drawCut = wears('katana') && G.simTime - this.swungAt > GEAR.katana.rest; this.drawShown = false;
    this.swungAt = G.simTime;
    if (this.drawCut) { Sfx.play('thread', 5); FX.bitBurst(this.x, this.y, 40, 6, { speed: 160, up: 120, life: 0.5, cols: ['#fff0f6', '#ff8fb4', '#a02c64'] }); }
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
    this.swungAt = G.simTime;
    if (this.drawCut && this.kind === 'light' && !this.drawShown) {
      this.drawShown = true;
      const sa = Math.atan2(Math.sin(this.atkAng + 1.2) * TILT, Math.cos(this.atkAng + 1.2));
      FX.cut(e.x, e.y, e.isBoss ? 60 : 26, sa, 110, 2.4, { c: '#ff8fb4', dark: '#4c0c30', life: 0.26 });
      FX.bitBurst(e.x, e.y, 30, 10, { speed: 220, up: 200, life: 0.7, cols: ['#fff0f6', '#ff8fb4', '#a02c64'] });
    }
    if (fin && wears('tooth')) this.bleed(e, dmg);
    if (wears('fangblade') && !isSkill && !fin && this.kind === 'light') this.envenom(e, 1);
    if (wears('needle') && !isSkill) { if (fin) this.cinch(e); else if (this.kind === 'light') this.thread(e, 1); }
    if (fin && wears('pinion')) this.mend(dmg * GEAR.pinion.heal);
    if (!isSkill && wears('chain') && ['light', 'smash'].includes(this.kind)) {
      const q = this.reachOf(e, a);
      if (q < GEAR.chain.near) { this.mp = Math.min(this.maxMp, this.mp + GEAR.chain.mana); FX.bitBurst(this.x, this.y, 44, 3, { speed: 110, up: 160, cols: ['#e4fbff', '#5fd8ff', '#2a6cd0'] }); }
      else if (q > GEAR.chain.far) { FX.ring(e.x, e.y, e.r, e.r + 26, '#a8e8cc', 0.22, 4); Sfx.play('gearChain'); }
    }
  },
  // The venom in each of these bursts (k of his attack for every dose), and is left at full strength.
  venomBurst(hits, k) {
    for (const e of hits) {
      const q = G.projectiles.find(t => t instanceof Venom && t.e === e && !t.dead);
      if (q && q.n && !e.dead && bleedHit(e, this.atkP * k * q.n)) {
        FX.text(e.x, e.y, Math.round(this.atkP * k * q.n), '#c8f05a', 16, e.r * 1.8 + 50);
        FX.bitBurst(e.x, e.y, e.isBoss ? 60 : 26, 16, { speed: 280, up: 260, life: 0.7, cols: VENOM_BITS });
        FX.ring(e.x, e.y, e.r, e.r + 34, '#b8e03c', 0.3, 5);
      }
      if (!e.dead) this.envenom(e, GEAR.fang.most);
    }
  },
  // n more doses of venom in e.
  envenom(e, n) {
    if (e.dead || e.state === 'corpse' || (!e.measure && (!e.die || (!e.def && !e.isBoss)))) return;
    let q = G.projectiles.find(t => t instanceof Venom && t.e === e && !t.dead);
    if (!q) G.projectiles.push(q = new Venom(e));
    q.n = Math.min(GEAR.fang.most, q.n + n); q.t = 0;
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
    if (this.blossomT > G.simTime) { this.blossomT = 0; FX.bitBurst(e.x, e.y, 40, 14, { speed: 260, up: 240, life: 0.8, cols: ['#fff0f6', '#ff8fb4', '#a02c64'] }); }
    if (!wears('clapper') || a.wfin === 'clapper') return;
    const all = G.projectiles.filter(q => q instanceof Knock && !q.dead), hit = all.filter(q => !q.rung && Shape.hits(shape, { x: q.x, y: q.y, r: 34 }));
    if (hit.length) { hit.forEach((q, i) => { q.rung = 0.1 + i * 0.12; }); return; }
    if (all.length >= GEAR.clapper.most) all[0].dead = true;
    const ang = angTo(this, e), at = { x: e.x - Math.cos(ang) * e.r * 0.8, y: e.y - Math.sin(ang) * e.r * 0.8 };
    G.projectiles.push(new Knock(at.x, at.y));
  },

  // How much more one of his hits deals, for what he has on. (Called for every hit: no random numbers here.)
  gearDmg(e) {
    let k = 1;
    if (wears('watch') && e.maxHp && e.hp < e.maxHp * GEAR.watch.below) k *= GEAR.watch.k;
    if (wears('pinion') && this.hp < this.maxHp * GEAR.pinion.below) k *= GEAR.pinion.k;
    if (this.drawCut && this.kind === 'light') k *= GEAR.katana.k;
    if (wears('blossom') && this.kind === 'smash' && this.blossomT > G.simTime) k *= GEAR.blossom.k;
    if (wears('lantern') && ['light', 'smash'].includes(this.kind) && this.mp >= this.maxMp) k *= GEAR.lantern.k;
    const W = WFIN.oathless;
    if (this.atk === W && this.kind === 'smash' && G.simTime - (this.perfectAt ?? -99) < W.after) k *= W.k;
    return k;
  },
  // Health back, shown in his weapon's red.
  mend(n) {
    if (this.dead || n < 0.5 || this.hp >= this.maxHp) return;
    this.hp = Math.min(this.maxHp, this.hp + n);
    this.mendN = (this.mendN || 0) + n;
    if (G.simTime - (this.mendAt ?? -9) > 0.25) { FX.text(this.x, this.y, '+' + Math.round(this.mendN), '#ff8a9a', 13, 100); this.mendN = 0; this.mendAt = G.simTime; }
  },

  // ---------------------------------------------------------------- each weapon's four-light heavy attack

  // As it strikes, before anything is hit: how it looks, and anything it leaves.
  wfinBefore(a, shape) {
    const c = Math.cos(this.atkAng), n = Math.sin(this.atkAng), col = ITEMS[a.wfin].col, B = BLADES[a.wfin], air = B.slash.map(h => packRGB(...hexRGB(h)));
    if (a.wfin === 'tooth') {
      // he lands on it: the floor gives, and the maul begins (Maul, below)
      FX.crack(this.x + c * 40, this.y + n * 40, a.aoe * 0.6);
      FX.ring(this.x, this.y, 20, a.aoe, '#ff6a5a', 0.3, 6);
      FX.bitBurst(this.x, this.y, 8, 18, { speed: 360, up: 260, life: 0.6, cols: ['#fff2dc', '#ff6a3a', '#8c1c18', '#2a0808'] });
      FX.dust(this.x, this.y, 12, null, { speed: 260, size: 9, up: 80, life: 0.6 });
      Sfx.play('feral');
      G.projectiles.push(new Maul(this, a));
    } else if (a.wfin === 'clapper') {
      FX.ring(this.x, this.y, 16, a.aoe, '#6fe8c0', 0.5, 12); FX.ring(this.x, this.y, 8, a.aoe * 0.62, '#f0fff8', 0.32, 6); FX.ring(this.x, this.y, a.aoe * 0.9, a.aoe * 1.35, '#3cf0c0', 0.6, 4);
      FX.crack(this.x, this.y, a.aoe * 0.75);
      SkillFX.add('bell', this.x, this.y, { life: 0.6 });
      FX.bitBurst(this.x, this.y, 10, 24, { speed: 380, up: 280, life: 0.7, cols: ['#f0fff8', '#6fe8c0', '#14705c', '#04181a'] });
      Sfx.play('slam'); Sfx.play('greatToll');
    } else if (a.wfin === 'oathless') {
      const lit = G.simTime - (this.perfectAt ?? -99) < a.after, X = this.x + c * 90, Y = this.y + n * 90;
      this.oathLit = lit;
      SkillFX.flare(X, Y, 50, lit ? 70 : 46, { ang: this.atkAng + Math.PI / 4, life: 0.24, cols: air });
      SkillFX.flare(X, Y, 50, lit ? 70 : 46, { ang: this.atkAng - Math.PI / 4, life: 0.24, cols: air });
      if (lit) { FX.ring(this.x, this.y, 20, a.range, '#ffd88a', 0.4, 8); G.slowT = Math.max(G.slowT, 0.25); }
      Sfx.play(lit ? 'oathbreakLit' : 'oathbreak');
    } else if (a.wfin === 'needle') {
      SkillFX.add('pierce', this.x, this.y, { ang: this.atkAng, z: 30, len: a.range, life: 0.3, cols: air });
      for (let i = 0; i < 3; i++) FX.cut(this.x + c * (40 + i * 60), this.y + n * (40 + i * 60), 30, Math.atan2(n * TILT, c), 120, 1.6, { c: '#ff8cb4', dark: '#4c0c30', life: 0.22 + i * 0.05 });
      Sfx.play('widowLine');
    } else if (a.wfin === 'watch') {
      G.projectiles.push(new WatchWave(this.x + c * 60, this.y + n * 60, this.atkAng, a.wave));
      FX.crack(this.x + c * 80, this.y + n * 80, 60);
      Sfx.play('slam'); Sfx.play('lastWatch');
    } else if (a.wfin === 'fangblade') {
      SkillFX.add('pierce', this.x, this.y, { ang: this.atkAng, z: 30, len: a.range, life: 0.3, cols: air });
      for (let i = 0; i < 4; i++) FX.cut(this.x + c * (50 + i * 62) - n * (i % 2 ? 9 : -9), this.y + n * (50 + i * 62) + c * (i % 2 ? 9 : -9), 28, Math.atan2(n * TILT, c) + (i % 2 ? 0.5 : -0.5), 60, 2, { c: '#b8e03c', dark: '#16300a', life: 0.2 + i * 0.04 });
      Sfx.play('widowLine');
    } else if (a.wfin === 'katana') {
      // the cuts begin, all round him
      G.projectiles.push(new Maelstrom(this, a));
      Sfx.play('widowLine');
    } else if (a.wfin === 'pinion') {
      FX.ring(this.x, this.y, 30, a.range, '#ff4a5a', 0.4, 10);
      for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; FX.cut(this.x + Math.cos(q) * 90, this.y + Math.sin(q) * 90, 34, Math.atan2(Math.sin(q + 1.3) * TILT, Math.cos(q + 1.3)), 70, 3, { c: '#ff4a5a', dark: '#2a040c', life: 0.3, drift: 60 }); }
      FX.bitBurst(this.x, this.y, 40, 30, { speed: 460, up: 260, life: 0.9, cols: ['#ffe0e4', '#ff4a5a', '#8c0c1c', '#24040a'] });
      Sfx.play('bloodwing');
    }
  },
  // After it has hit: hits, everything it hit.
  wfinAfter(a, hits, shape, dmg) {
    if (a.wfin === 'clapper') {
      // every echo in the room rings, a little apart, and each one it hit keeps a new one
      G.projectiles.filter(q => q instanceof Knock && !q.dead && !q.rung).forEach((q, i) => { q.rung = 0.12 + i * 0.1; });
      for (const e of hits.slice(0, GEAR.clapper.most)) { const ang = angTo(this, e); G.projectiles.push(new Knock(e.x - Math.cos(ang) * e.r * 0.8, e.y - Math.sin(ang) * e.r * 0.8)); }
    } else if (a.wfin === 'oathless') {
      if (this.oathLit && hits.length) { this.pips = Math.max(this.pips, a.keep); this.keepChain = true; FX.bitBurst(this.x, this.y, 60, 16, { speed: 220, up: 260, cols: ['#ffffff', '#ffd88a', '#c8842a'] }); }
      this.oathLit = false;
    } else if (a.wfin === 'needle') {
      for (const e of hits) {
        if (e.dead) continue;
        this.thread(e, GEAR.needle.most);
        if (!e.isBoss && !(e.def && (e.def.heavy || e.def.rooted))) { const ang = angTo(e, this), d = Math.max(0, dist(this, e) - e.r - this.r - 30); e.kx = Math.cos(ang) * Math.min(d * 4, a.pull * 4); e.ky = Math.sin(ang) * Math.min(d * 4, a.pull * 4); }
      }
    } else if (a.wfin === 'fangblade') {
      this.venomBurst(hits, a.burst);
    } else if (a.wfin === 'pinion') this.mend(dmg * hits.length * a.heal);
  },

  // ---------------------------------------------------------------- Widow's Needle

  // Winds n more threads round e.
  thread(e, n) {
    if (e.dead || e.state === 'corpse' || (!e.def && !e.isBoss)) return;
    let q = G.projectiles.find(t => t instanceof Threads && t.e === e && !t.dead);
    if (!q) G.projectiles.push(q = new Threads(e));
    const was = q.n;
    q.n = Math.min(GEAR.needle.most, q.n + n); q.t = 0;
    if (q.n > was) Sfx.play('thread', q.n);
  },
  // A heavy attack pulls every thread on e tight.
  cinch(e) {
    const q = G.projectiles.find(t => t instanceof Threads && t.e === e && !t.dead);
    if (!q || !q.n) return;
    const N = GEAR.needle, n = q.n;
    q.dead = true;
    SkillFX.add('cinch', e.x, e.y, { e, r: e.r * 2 + 40, life: 0.22 });
    Sfx.play('cinch', n);
    for (let i = 0; i < n; i++) if (!e.dead) this.strike(e, this.atkP * N.mult, { id: 'CINCH', echo: true, stagger: N.stagger, kb: 40, tier: 2 }, true);
  },

  // How ready an item is, 0 to 1, for the marks by his mana.
  gearReady(id) {
    const now = G.simTime;
    if (id === 'oathless') return clamp(1 - (this.oathAt - now) / GEAR.oathless.cd, 0, 1);
    if (id === 'hide') return clamp(1 - (this.hideAt - now) / GEAR.hide.cd, 0, 1);
    if (id === 'plate') return clamp(this.stillT / GEAR.plate.still, 0, 1);
    if (id === 'leash') return this.prowlT > 0 ? 1 : clamp(this.runT / GEAR.leash.run, 0, 1);
    if (id === 'sun') return this.suns.length / GEAR.sun.swords;
    if (id === 'shed') return clamp(1 - (this.shedAt - now) / GEAR.shed.cd, 0, 1);
    if (id === 'katana') return clamp((now - this.swungAt) / GEAR.katana.rest, 0, 1);
    if (id === 'shroud') return clamp(1 - (this.shroudAt - now) / GEAR.shroud.cd, 0, 1);
    if (id === 'vigil') return this.vigilUsed ? 0 : 1;
    if (id === 'mantle') return clamp(1 - (this.mantleAt - now) / GEAR.mantle.cd, 0, 1);
    if (id === 'robe') return clamp(1 - (this.robeAt - now) / GEAR.robe.calm, 0, 1);
    if (id === 'blossom') return this.blossomT > now ? 1 : 0;
    if (id === 'lantern') return clamp(this.mp / this.maxMp, 0, 1);
    if (id === 'draw') return clamp(1 - (this.drawAt - now) / GEAR.draw.cd, 0, 1);
    return 1;
  },

  // Dead Man's Draw: a ghost's revolver, out and fired in one motion, at the nearest enemy (whoever struck first)
  deadDraw(src) {
    const D = GEAR.draw, near = e => !e.dead && e.team !== 'ally' && !e.hidden && dist(this, e) <= D.range;
    const t = src && G.enemies.includes(src) && near(src) ? src : G.enemies.filter(near).sort((a, b) => dist(this, a) - dist(this, b))[0];
    if (!t) return;
    this.drawAt = G.simTime + D.cd;
    const a = angTo(this, t), mx = this.x + Math.cos(a) * 26, my = this.y + Math.sin(a) * 26, z = 34;
    // the tracer: one straight streak from the muzzle to the target
    const sx = scrX(mx, my), sy = scrY(mx, my, z), tx = scrX(t.x, t.y), ty = scrY(t.x, t.y, Math.min(40, (t.z || 0) + 24)), len = Math.hypot(tx - sx, ty - sy);
    FX.cut((mx + t.x) / 2, (my + t.y) / 2, z, Math.atan2(ty - sy, tx - sx), len / 0.8, 2, { c: '#ffd88a', dark: '#5a2a10', life: 0.14 });
    // the muzzle: a short flash and a puff of pale smoke
    FX.bitBurst(mx, my, z, 10, { speed: 220, up: 60, life: 0.25, cols: ['#ffffff', '#ffe08a', '#ff8a3a'] });
    FX.smoke(mx, my, 'rgba(200,210,230,0.5)', { z });
    Sfx.play('rkShot', 0.6);
    this.strike(t, this.atkP * D.k, { id: 'DRAW', echo: true, stagger: D.stagger, kb: D.kb, tier: 2 }, true);
    FX.bitBurst(t.x, t.y, 30, 8, { speed: 200, up: 140, life: 0.4, cols: ['#ffffff', '#ffd88a', '#7a4a20'] });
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
    if (wears('draw') && G.simTime >= this.drawAt) this.deadDraw(src);
    if (wears('oathless') && G.simTime >= this.oathAt) {
      this.oathAt = G.simTime + GEAR.oathless.cd;
      this.pips = chainMax(); this.savedPips = this.pips;
      Sfx.play('gearOath');
      FX.bitBurst(this.x, this.y, 60, 16, { speed: 220, up: 260, cols: ['#ffffff', '#ffd88a', '#c8842a'] });
    }
    if (wears('helm') && src && G.enemies.includes(src) && !src.dead) { this.helmOn = src; this.helmT = G.simTime + GEAR.helm.time; Sfx.play('gearHelm'); }
    if (wears('mantle') && G.simTime >= this.mantleAt) {
      this.mantleAt = G.simTime + GEAR.mantle.cd;
      this.mend(this.maxHp * GEAR.mantle.heal);
      FX.bitBurst(this.x, this.y, 50, 14, { speed: 240, up: 200, life: 0.9, cols: ['#ffe0e4', '#ff4a5a', '#8c0c1c', '#24040a'] });
    }
    if (wears('tongue') && src && G.enemies.includes(src) && !src.dead) { this.envenom(src, GEAR.tongue.doses); FX.bitBurst(src.x, src.y, 30, 8, { speed: 180, up: 160, life: 0.6, cols: VENOM_BITS }); }
    if (wears('blossom')) { this.blossomT = G.simTime + GEAR.blossom.time; FX.bitBurst(this.x, this.y, 60, 8, { speed: 140, up: 180, life: 0.8, cols: ['#fff0f6', '#ff8fb4', '#a02c64'] }); }
  },

  // Before he is hurt, and after his bond. Returns how much of the hit is left, and whether it can push him.
  gearGuard(dmg, src, opts) {
    const out = { dmg, firm: false }, now = G.simTime;
    if (opts.hazard || dmg <= 0) return out;
    if (G.save.worn && G.save.worn.armour) out.dmg *= GEAR.guard;
    const show = (col, sfx) => { FX.ring(this.x, this.y, 60, 22, col, 0.3, 7); FX.bitBurst(this.x, this.y, 50, 12, { speed: 240, up: 160, cols: ['#ffffff', col, '#1a1420'] }); Sfx.play(sfx); };
    if (wears('hide') && now >= this.hideAt && now - this.lastDash < GEAR.hide.within) { this.hideAt = now + GEAR.hide.cd; out.dmg *= GEAR.hide.k; show('#ff9a5a', 'gearHide'); }
    if (wears('plate') && this.stillT >= GEAR.plate.still) { this.stillT = 0; out.dmg *= GEAR.plate.k; out.firm = true; show('#6fd8b4', 'gearBlock'); }
    if (wears('helm') && src && src === this.helmOn) { this.helmOn = null; out.dmg *= GEAR.helm.k; show('#ffd88a', 'gearBlock'); }
    if (wears('robe')) { if (now >= this.robeAt) { out.dmg *= GEAR.robe.k; show('#ff8fb4', 'gearHide'); } this.robeAt = now + GEAR.robe.calm; }
    // the shroud: a thread back along the blow, and whoever struck it is slowed
    if (wears('shroud') && now >= this.shroudAt && src && G.enemies.includes(src) && !src.dead) {
      this.shroudAt = now + GEAR.shroud.cd;
      src.webT = now + GEAR.shroud.time; src.webK = src.isBoss ? GEAR.shroud.boss : GEAR.shroud.k;
      FX.slash({ src: this, ang: angTo(this, src), thrust: true, len: Math.min(260, dist(this, src)), w: 3, z: 40, sweep: 0.05, life: 0.3, cols: ['#4c0c30', '#a02c64', '#ff9cc4', '#fff6fa'] });
      FX.ring(src.x, src.y, src.r + 30, src.r, '#ff8cb4', 0.35, 5); Sfx.play('thread', 3);
    }
    // the Long Vigil: once in a room, what would have killed him doesn't
    if (wears('vigil') && !this.vigilUsed && this.hp > 1 && out.dmg >= this.hp) {
      this.vigilUsed = true; out.dmg = this.hp - 1; out.firm = true;
      FX.ring(this.x, this.y, 20, 150, '#c8f05a', 0.6, 10); FX.ring(this.x, this.y, 10, 90, '#f4ffb8', 0.4, 6);
      FX.bitBurst(this.x, this.y, 50, 22, { speed: 320, up: 300, life: 0.9, cols: ['#f4ffb8', '#a8dc3c', '#4c8418'] });
      FX.text(this.x, this.y, 'THE VIGIL HOLDS', '#c8f05a', 14, 110); Sfx.play('lastWatch'); G.slowT = Math.max(G.slowT, 0.5);
    }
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

// Feral Pounce, after he lands: three rakes in front of him, each a new bleed (so each bursts the one before), and then
// as he springs off, the tear: a hit round him that throws them back, and every bleed it reaches opens at once.
class Maul {
  constructor(P, a) { Object.assign(this, { P, a, M: a.maul, x: P.x, y: P.y, z: 0, t: 0, n: 0, torn: false, dead: false, light: [255, 90, 70] }); }
  update(dt) {
    const P = this.P, M = this.M, a = this.a, sp = P.aspd * P.haste, on = a.active / sp;
    this.x = P.x; this.y = P.y; this.t += dt;
    if (P.dead || (this.t > 0.05 && (P.state !== 'attack' || P.atk !== a))) { this.dead = true; return; }
    if (this.n < M.rakes && this.t >= (this.n + 0.45) * on / M.rakes) { this.rake(this.n); this.n++; }
    if (!this.torn && this.t >= on) { this.torn = true; this.tear(); }
    if (this.torn && this.t > on + 0.3) this.dead = true;
  }
  // one rake: three claw cuts slanting the other way from the last one
  rake(i) {
    const P = this.P, M = this.M, c = Math.cos(P.atkAng), n = Math.sin(P.atkAng), sd = i % 2 ? -1 : 1, sa = Math.atan2(n * TILT, c) + sd * 1.05;
    for (const k of [-1, 0, 1]) FX.cut(P.x + c * 62 - n * k * 20, P.y + n * 62 + c * k * 20, 22 + k * 4, sa, 120 - Math.abs(k) * 24, 5, { c: '#ff6a5a', dark: '#3a0610', life: 0.26 });
    Sfx.play('swing', 1 + i);
    let first = null;
    for (const e of [...G.enemies]) {
      if (e.dead || e.team !== 'foe' || (e.z || 0) > 70 || dist(P, e) > M.r + e.r || Math.abs(angDiff(P.atkAng, angTo(P, e))) > M.arc / 2) continue;
      if (!P.strike(e, P.atkP * M.mult, { id: 'RAKE', echo: true, stagger: M.stagger, kb: 24, tier: 2 }, true)) continue;
      first = first || e;
      if (!e.dead) P.bleed(e, P.atkP * M.mult);
      FX.bitBurst(e.x, e.y, e.isBoss ? 60 : 24, 8, { ang: P.atkAng, spread: 0.8, speed: 260, up: 200, life: 0.5, cols: ['#ff8a6a', '#d8283a', '#5c0c1c'] });
    }
    if (first) { feel(2, first); Sfx.play('gearBite'); }
  }
  tear() {
    const P = this.P, M = this.M;
    FX.ring(P.x, P.y, 20, M.tearR, '#ff6a5a', 0.35, 9);
    FX.bitBurst(P.x, P.y, 20, 26, { speed: 440, up: 300, life: 0.7, cols: ['#fff2dc', '#ff6a3a', '#8c1c18', '#2a0808'] });
    FX.dust(P.x, P.y, 10, P.atkAng, { speed: 280, size: 9, up: 60, life: 0.6 });
    Sfx.play('slam');
    let first = null;
    for (const e of [...G.enemies]) {
      if (e.dead || e.team !== 'foe' || (e.z || 0) > 70 || dist(P, e) > M.tearR + e.r) continue;
      if (P.strike(e, P.atkP * M.tear, { id: 'TEAR', echo: true, stagger: M.tearStagger, kb: 380, tier: 4 }, true)) first = first || e;
      const b = G.projectiles.find(q => q instanceof Bleed && q.e === e && !q.dead);
      if (b) b.burst();
    }
    if (first) { feel(4, first); G.hitstop = Math.max(G.hitstop, 0.07); Cam.shake(8, 0.25); }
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

// ---------------------------------------------------------------- Tripline

// A silk thread left along his dash. Whatever crosses it is slowed (each enemy once a thread).
class Tripline {
  constructor(a, b) { Object.assign(this, { a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: 0, t: 0, dead: false, caught: new Set() }); }
  update(dt) {
    const T = GEAR.trip;
    this.t += dt;
    if (this.t > T.life) { this.dead = true; return; }
    for (const e of G.enemies) {
      if (e.dead || e.team === 'ally' || this.caught.has(e) || (e.z || 0) > 30 || segDist(e, this.a, this.b) > T.w + (e.r || 10)) continue;
      this.caught.add(e);
      e.webT = G.simTime + T.slow; e.webK = e.isBoss ? T.boss : T.k;
      Sfx.play('thread', 3);
      FX.bitBurst(e.x, e.y, 20, 8, { speed: 120, up: 100, life: 0.5, cols: ['#fff0f6', '#ffb8d4', '#a02c64'] });
    }
  }
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), left = 1 - this.t / GEAR.trip.life, at = p => [Math.floor(scrX(p.x, p.y) * ART_S), Math.floor(scrY(p.x, p.y) * ART_S)];
    if (left > 0.25 || Math.floor(this.t * 10) % 2) {
      const [ax, ay] = at(this.a), [bx, by] = at(this.b);
      L.line(ax, ay + 1, bx, by + 1, packRGB(60, 10, 40, 150), 0, 0);
      L.line(ax, ay, bx, by, packRGB(255, 200, 224, 220), 0, 0);
    }
    L.end();
  }
  draw() {}
}

// ---------------------------------------------------------------- Widow's Needle

// Threads wound round one enemy: pale pink loops that tighten as more are added. They fray after a while.
class Threads {
  constructor(e) { Object.assign(this, { e, n: 0, t: 0, x: e.x, y: e.y, z: 0, dead: false, seed: Math.floor(rand(0, 99)) }); }
  update(dt) {
    const e = this.e;
    this.x = e.x; this.y = e.y; this.t += dt;
    if (e.dead || e.state === 'corpse' || this.t > GEAR.needle.life) this.dead = true;
  }
  draw(ctx) {
    const e = this.e;
    if (e.hidden || (this.t > GEAR.needle.life - 1 && Math.floor(this.t * 10) % 2)) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(e.x, e.y) * ART_S), r = Math.round((e.r + 4) * ART_S * 0.55), line = packRGB(52, 10, 32), mid = packRGB(236, 120, 170), hot = packRGB(255, 236, 246);
    for (let i = 0; i < this.n; i++) {
      const h = (e.isBoss ? 40 : 10) + i * 7 * (e.def ? e.def.s : 2), Y = Math.round(scrY(e.x, e.y, h) * ART_S), w = r - (i % 2);
      for (let x = -w; x <= w; x++) { const y = Y + Math.round(Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * 2); L.dot(X + x, y + 1, line); L.dot(X + x, y, (x + this.seed + i) % 5 ? mid : hot); }
    }
    L.end();
  }
}

// ---------------------------------------------------------------- The Long Watch

// Lantern light running along the floor away from him, a band of green flame that hits each thing once.
class WatchWave {
  constructor(x, y, ang, W) { Object.assign(this, { x, y, x0: x, y0: y, ang, W, z: 0, t: 0, gone: 0, hit: new Set(), dead: false, light: [120, 200, 60] }); }
  update(dt) {
    const W = this.W, P = G.player, c = Math.cos(this.ang), n = Math.sin(this.ang);
    this.t += dt;
    const step = W.speed * dt;
    this.gone += step; this.x += c * step; this.y += n * step;
    if (this.gone > W.len || this.x < 0 || this.y < 0 || this.x > G.room.W || this.y > G.room.H) { this.dead = true; return; }
    if (Math.random() < 0.9) FX.bit(this.x + -n * rand(-W.w, W.w) * 0.5, this.y + c * rand(-W.w, W.w) * 0.5, { z: rand(2, 20), vx: c * 40, vy: n * 40, vz: rand(60, 160), grav: 120, life: 0.45, cols: ['#f4ffb8', '#a8dc3c', '#4c8418'] });
    let first = null;
    if (!P.dead) for (const e of [...G.enemies]) {
      if (e.dead || this.hit.has(e) || (e.z || 0) > 70) continue;
      const dx = e.x - this.x, dy = e.y - this.y, along = dx * c + dy * n, side = -dx * n + dy * c;
      if (Math.abs(along) > 30 + e.r || Math.abs(side) > W.w / 2 + e.r) continue;
      this.hit.add(e);
      if (P.strike(e, P.atkP * W.mult, { id: 'WAVE', echo: true, stagger: W.stagger, kb: 260, tier: 3 }, true)) first = first || e;
    }
    if (first) feel(3, first);
  }
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), n = Math.sin(this.ang), W = this.W, k = this.gone / W.len;
    for (let d = 0; d < Math.min(this.gone, 140); d += 6) for (let s = -W.w / 2; s <= W.w / 2; s += 8) {
      if (hash2(Math.floor(d / 6), Math.floor(s / 8), Math.floor(this.gone / 30)) < 0.45 + d / 300) continue;
      const x = this.x - c * d - n * s, y = this.y - n * d + c * s;
      L.dot(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y) * ART_S), d < 30 ? packRGB(244, 255, 200) : d < 80 ? packRGB(168, 220, 60) : packRGB(76, 132, 24, Math.round(200 * (1 - k))));
    }
    L.end();
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), n = Math.sin(this.ang), W = this.W, tick = Math.floor(this.t * 20);
    for (let s = -W.w / 2; s <= W.w / 2; s += 7) {
      const x = this.x - n * s, y = this.y + c * s, X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y) * ART_S), h = 4 + Math.round(hash2(Math.floor(s), tick) * 6) + (Math.abs(s) < W.w / 4 ? 4 : 0);
      for (let j = 0; j < h; j++) { L.dot(X - 1, Y - j, packRGB(16, 48, 8)); L.dot(X + 1, Y - j, packRGB(16, 48, 8)); L.dot(X, Y - j, j > h - 3 ? packRGB(244, 255, 200) : j > h / 2 ? packRGB(168, 220, 60) : packRGB(76, 132, 24)); }
    }
    L.end();
  }
}

// ---------------------------------------------------------------- the Living Edge

// Venom in something: every dose bites a little, twice a second, until it wears off.
const VENOM_BITS = ['#f0ffc8', '#b8e03c', '#4c6a18', '#16300a'];
class Venom {
  constructor(e) { Object.assign(this, { e, n: 0, t: 0, tick: 0, x: e.x, y: e.y, z: 0, dead: false }); }
  update(dt) {
    const e = this.e, V = GEAR.fang;
    this.x = e.x; this.y = e.y; this.t += dt;
    if (e.dead || e.state === 'corpse' || this.t > V.life || !this.n) { this.dead = true; return; }
    if (Math.random() < dt * 3 * this.n) FX.bit(e.x + rand(-e.r, e.r) * 0.6, e.y + 2, { z: rand(10, e.isBoss ? 70 : 28), vz: 0, grav: 380, life: 0.5, cols: VENOM_BITS });
    if ((this.tick += dt) < V.every) return;
    this.tick = 0;
    const dmg = Math.max(1, G.player.atkP * V.per) * this.n;
    if (bleedHit(e, dmg)) FX.text(e.x + rand(-12, 12), e.y, Math.max(1, Math.round(dmg)), '#b8e03c', 11, e.r * 1.8 + 30);
  }
  // a dot over it for each dose
  draw(ctx) {
    const e = this.e;
    if (e.hidden || (this.t > GEAR.fang.life - 1 && Math.floor(this.t * 10) % 2)) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, (e.isBoss ? 70 : 30) + e.r) * ART_S);
    for (let i = 0; i < this.n; i++) { const x = X + (i - (this.n - 1) / 2) * 4; L.row(x - 1, Y, 3, packRGB(22, 48, 10)); L.dot(x, Y - 1, packRGB(22, 48, 10)); L.dot(x, Y + 1, packRGB(22, 48, 10)); L.dot(x, Y, i % 2 ? packRGB(184, 224, 60) : packRGB(240, 255, 200)); }
    L.end();
  }
}

// The Gloamblade's Black Coil: a snake of shadow thrown out along the floor from his blade, weaving as it goes, its
// head a pair of green fangs, venom running off its whole length. (It only shows it: the hit is his.)
class ShadowCoil {
  constructor(P, ang, len) { Object.assign(this, { x: P.x, y: P.y, z: 0, ang, len, t: 0, dead: false, seed: rand(TAU), light: [90, 150, 40] }); }
  at(k, t) { const c = Math.cos(this.ang), n = Math.sin(this.ang), d = k * this.len, w = Math.sin(k * 11 - t * 16 + this.seed) * 16 * Math.sin(Math.PI * Math.min(1, k * 1.4)); return { x: this.x + c * d - n * w, y: this.y + n * d + c * w, z: 22 + 10 * Math.sin(Math.PI * k) }; }
  update(dt) {
    this.t += dt;
    if (this.t > 0.6) { this.dead = true; return; }
    const out = Math.min(1, this.t / 0.12);
    // shadow fire lifting off it, and venom dripping from it
    if (typeof JobFX !== 'undefined' && Math.random() < dt * 50) { const p = this.at(rand(0.1, out), this.t); JobFX.fire(p.x, p.y, rand(12, 22), rand(3, 4.4), rand(0.25, 0.4), p.z); }
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) { const p = this.at(rand(0.05, out), this.t); FX.bit(p.x, p.y, { z: p.z, vx: rand(-30, 30), vy: rand(-20, 20), vz: rand(-20, 40), grav: 420, life: rand(0.3, 0.55), cols: VENOM_BITS }); }
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), out = Math.min(1, this.t / 0.12), fade = this.t > 0.42 ? 1 - (this.t - 0.42) / 0.18 : 1, N = Math.round(this.len * ART_S * 1.3);
    const black = packRGB(5, 3, 15), edge = packRGB(74, 34, 184), hot = packRGB(154, 108, 255), green = packRGB(184, 224, 60), pale = packRGB(240, 255, 200);
    for (let i = Math.round(N * (1 - fade) * 0.9); i <= N * out; i++) {
      const k = i / N, p = this.at(k, this.t), X = Math.round(scrX(p.x, p.y) * ART_S), Y = Math.round(scrY(p.x, p.y, p.z) * ART_S), w = k > 0.9 ? 2 : 1 + (Math.sin(Math.PI * k) > 0.5 ? 1 : 0);
      for (let j = -w; j <= w; j++) L.dot(X, Y + j, Math.abs(j) === w ? (i % 5 ? edge : hot) : black);
      if (i % 9 === 0) L.dot(X, Y, i % 18 ? green : pale);   // venom in its scales
    }
    if (out >= 1 && fade > 0.4) {
      // the head: two fangs and an eye
      const h = this.at(1, this.t), X = Math.round(scrX(h.x, h.y) * ART_S), Y = Math.round(scrY(h.x, h.y, h.z) * ART_S);
      for (const [dx, dy, c] of [[0, -3, edge], [1, -3, edge], [-1, 3, pale], [-1, 4, green], [2, 3, pale], [2, 4, green], [0, -1, pale]]) L.dot(X + dx, Y + dy, c);
    }
    L.end();
  }
}

// The Mourncaller's Venom Harvest: where the scythe swept, the ground stays poisoned for a while. Anything standing in
// it takes another dose of venom twice a second.
class VenomPool {
  constructor(x, y, r, life) { Object.assign(this, { x, y, z: 0, r, life, t: 0, tick: 0, dead: false, seed: Math.floor(rand(999)), light: [90, 150, 40] }); }
  update(dt) {
    const P = G.player;
    this.t += dt;
    if (this.t > this.life) { this.dead = true; return; }
    if (Math.random() < dt * 16) { const a = rand(TAU), d = Math.sqrt(Math.random()) * this.r; FX.bit(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, { z: 2, vz: rand(60, 150), grav: 60, life: rand(0.4, 0.8), cols: VENOM_BITS }); }
    if ((this.tick += dt) < GEAR.fang.every) return;
    this.tick = 0;
    if (!P.dead) for (const e of G.enemies) if (!e.dead && (e.z || 0) < 40 && dist(this, e) < this.r + e.r * 0.5) P.envenom(e, 1);
  }
  // a broken ring of green on the floor, bubbles inside it
  drawMark(ctx) { this.paint(ctx); }
  paint(ctx) {
    const L = PixLayer.begin(ctx), k = this.t / this.life, grow = Math.min(1, this.t / 0.15), fade = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1, tick = Math.floor(this.t * 8), n = 170;
    const dark = packRGB(22, 48, 10, 200), mid = packRGB(140, 190, 60), hot = packRGB(240, 255, 200);
    for (let i = 0; i < n; i++) {
      if (hash2(i, tick, this.seed) > 0.9 * fade) continue;
      const a = i / n * TAU, r = this.r * grow * (0.95 + 0.05 * hash2(i, 2, this.seed)), x = this.x + Math.cos(a) * r, y = this.y + Math.sin(a) * r;
      L.dot(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y) * ART_S), i % 6 ? mid : hot);
    }
    for (let i = 0; i < 60; i++) {
      if (hash2(i, Math.floor(this.t * 3 + i), this.seed) > 0.7 * fade) continue;
      const a = hash2(i, 7, this.seed) * TAU, d = Math.sqrt(hash2(i, 9, this.seed)) * this.r * 0.9 * grow, X = Math.round(scrX(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d) * ART_S), Y = Math.round(scrY(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d) * ART_S);
      L.row(X - 1, Y, 3, dark); L.dot(X, Y - 1, dark); L.dot(X, Y, i % 3 ? mid : hot);
    }
    L.end();
  }
  draw() {}
}

// ---------------------------------------------------------------- the Sleeved Katana

// Maelstrom: while he cuts, cuts open in every direction round him, and stay there, hanging in the air. Each hits what
// is near a little as it is made. When the blade goes home they all open at once: the big hit, on everything inside.
// style: 'edge' the katana's own (violet), 'dark' the Gloamblade's (black, burning), 'reap' the Mourncaller's scythe
// (pale crescents, which close in on him and drag everything with them when the haft comes down).
const STORM_BITS = ['#f6ecff', '#c090ff', '#6a2ac0', '#1a0a30', '#ff9cc0'];
const STORM_LOOK = {
  edge: { line: [26, 10, 48], mid: [176, 112, 255], hot: [246, 236, 255], c: '#b070ff', bits: STORM_BITS },
  dark: { line: [4, 2, 10], mid: [74, 34, 184], hot: [154, 108, 255], c: '#7a5cff', bits: ['#9a6cff', '#4a22b8', '#1a0a3a', '#05030f'] },
  reap: { line: [34, 28, 52], mid: [191, 174, 224], hot: [246, 240, 255], c: '#bfaee0', bits: ['#f6f0ff', '#bfaee0', '#4a3a6a'] },
};
class Maelstrom {
  constructor(P, a) { Object.assign(this, { P, a, S: a.storm, K: STORM_LOOK[a.storm.style] || STORM_LOOK.edge, x: P.x, y: P.y, z: 0, t: 0, n: 0, next: 0, cuts: [], marked: new Set(), dead: false, light: [120, 70, 220] }); }
  // one more cut, hanging where it was made: its middle, the way it runs on the floor, how it slants, how long
  cut(x, y, z, len) {
    // (the user: simple blade slashes. A straight thin line, a little thicker in its middle, at any slant and height)
    const a = rand(TAU), reap = this.S.style === 'reap';
    const q = { x, y, z, a, dz: rand(-0.5, 0.5) * len * 0.5, len, t: this.t, bend: reap ? pick([-1, 1]) * rand(0.3, 0.5) : rand(-0.06, 0.06), seed: Math.floor(rand(999)) };
    this.cuts.push(q);
    if (this.S.style === 'dark') this.flame(q, 2, 0.5);
  }
  update(dt) {
    const P = this.P, S = this.S, a = this.a, sp = P.aspd * P.haste, on = a.active / sp;
    this.x = P.x; this.y = P.y; this.t += dt;
    if (P.dead || (this.t > 0.1 && (P.state !== 'attack' || P.atk !== a))) { this.fade(); return; }   // (knocked out of it: they just go out)
    if (this.t < on) {
      if (S.style === 'dark' && Math.random() < dt * 40) this.bladeWisp();
      if ((this.next -= dt) <= 0) {
        this.next = S.style === 'reap' ? 0.05 : 0.034;
        const q = rand(TAU), r = rand(10, S.r) * Math.sqrt(Math.random() * 0.6 + 0.4);
        this.cut(P.x + Math.cos(q) * r, P.y + Math.sin(q) * r, rand(4, 96), S.style === 'reap' ? rand(110, 190) : rand(90, 240));
        if (Math.random() < 0.5) FX.bit(P.x + Math.cos(q) * r, P.y + Math.sin(q) * r, { z: rand(10, 50), vx: rand(-200, 200), vy: rand(-140, 140), vz: rand(40, 180), grav: 300, life: 0.4, cols: this.K.bits });
        if (Math.random() < 0.3) Sfx.play('thread', 1 + Math.floor(rand(5)));
      }
      if (this.t >= (this.n + 0.6) * on / S.ticks && this.n < S.ticks) {
        this.n++;
        const shape = Shape.circle(P.x, P.y, S.r);
        let first = null;
        for (const e of [...G.enemies]) {
          if (e.dead || (e.z || 0) > 70 || !Shape.hits(shape, e)) continue;
          if (P.strike(e, P.atkP * S.mult, { id: 'STORM', echo: true, stagger: S.stagger, kb: 8, tier: 1 }, true)) { first = first || e; this.marked.add(e); this.cut(e.x + rand(-10, 10), e.y + rand(-6, 6), (e.isBoss ? 60 : 26) + rand(-8, 8), rand(90, 130)); }
        }
        if (first) feel(1, first);
      }
      return;
    }
    if (S.style === 'dark' && this.cuts.length && Math.random() < dt * 14) this.flame(pick(this.cuts), 1, 0.45);
    // the blade goes home (or the haft comes down), and every cut opens
    const end = on + S.sheathe / sp;
    if (this.t < end) return;
    // (they have opened: each flares where it hangs for a moment, then it is over)
    if (this.blown !== undefined) { if (this.t - this.blown > 0.2) this.dead = true; return; }
    this.blown = this.t;
    const shape = Shape.circle(P.x, P.y, S.r + 30);
    for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e)) this.marked.add(e);
    // the burst comes off every slash, where it is now: sparks thrown out all along it
    for (const q of this.cuts) {
      const c = Math.cos(q.a), n = Math.sin(q.a);
      if (S.style === 'dark') this.flame(q, Math.max(3, Math.round(q.len / 40)), 0.7, 1.9);
      for (let i = 0; i < 7; i++) { const k = rand(-0.5, 0.5), sd = pick([-1, 1]); FX.bit(q.x + c * k * q.len, q.y + n * k * q.len, { z: q.z + q.dz * k * 2, vx: -n * sd * rand(120, 420), vy: c * sd * rand(120, 420), vz: rand(-40, 200), grav: 260, life: rand(0.3, 0.6), n: Math.random() < 0.3 ? 2 : 1, cols: this.K.bits }); }
    }
    let first = null;
    for (const e of this.marked) {
      if (e.dead || e.state === 'corpse') continue;
      const z = e.isBoss ? 62 : 26;
      if (P.strike(e, P.atkP * S.burst, { id: 'SHEATHE', echo: true, stagger: S.burstStagger, kb: 320, tier: 4 }, true)) first = first || e;
      FX.bitBurst(e.x, e.y, z, 12, { speed: 300, up: 260, life: 0.7, cols: this.K.bits });
    }
    Sfx.play(S.style === 'reap' ? 'slam' : 'chLand'); Sfx.play('cinch', 5);
    if (first) { feel(4, first); G.hitstop = Math.max(G.hitstop, 0.09); Cam.shake(9, 0.3); }
  }
  // shadow flame on a slash, the same fire as Eclipse's (JobFX.fire), but thin: a few wisps lifting off its length
  flame(q, n, life, tall = 1) {
    if (typeof JobFX === 'undefined') return;
    const c = Math.cos(q.a), s = Math.sin(q.a);
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n - 0.5 + rand(-0.08, 0.08); JobFX.fire(q.x + c * k * q.len, q.y + s * k * q.len, rand(16, 30) * tall, rand(3.4, 5.2), life * rand(0.7, 1.1), Math.max(0, q.z + q.dz * k * 2)); }
  }
  // (and off the blade itself while it is out: wisps torn from it as it goes)
  bladeWisp() {
    const J = this.P.rig.J;
    if (typeof JobFX === 'undefined' || !J || !J.tip || !J.grip) return;
    const k = rand(0.35, 1);
    JobFX.fire(lerp(J.grip.x, J.tip.x, k), lerp(J.grip.y, J.tip.y, k), rand(14, 26), rand(3, 4.6), rand(0.28, 0.42), Math.max(0, lerp(J.grip.u, J.tip.u, k)));
  }
  fade() { this.dead = true; for (const q of this.cuts) FX.bit(q.x, q.y, { z: q.z, vz: 60, grav: 100, life: 0.35, n: 2, cols: this.K.bits }); }
  // the slashes, hanging: thin bright lines, drawn out fast from one end. When they open, each swells white along its
  // whole length, where it is, and thins away again.
  draw(ctx) {
    const L = PixLayer.begin(ctx), K = this.K, tick = Math.floor(this.t * 18), dark = this.S.style === 'dark';
    const line = packRGB(...K.line), mid = packRGB(...K.mid), hot = packRGB(...K.hot), white = packRGB(255, 255, 255);
    const blow = this.blown === undefined ? -1 : (this.t - this.blown) / 0.2;
    for (const q of this.cuts) {
      const age = this.t - q.t, c = Math.cos(q.a), n = Math.sin(q.a), N = Math.max(8, Math.round(q.len * ART_S * 1.4)), shown = Math.min(1, age / 0.05);
      const grow = blow < 0 ? 1 : 1 + 0.5 * Math.sin(Math.PI * Math.min(1, blow)), fat = blow < 0 ? 0 : Math.round(2.2 * (1 - blow) ** 1.5);
      for (let i = 0; i <= N * shown; i++) {
        const k = (i / N - 0.5) * grow, b = q.bend * (0.25 - k * k) * q.len;
        const wx = q.x + c * k * q.len - n * b, wy = q.y + n * k * q.len + c * b, X = Math.round(scrX(wx, wy) * ART_S), Y = Math.round(scrY(wx, wy, q.z + q.dz * k * 2) * ART_S);
        const e = 1 - Math.abs(k) / (0.5 * grow), w = (e > 0.45 ? 1 : 0) + Math.round(fat * e);
        if (blow >= 0) { for (let j = -w; j <= w; j++) L.dot(X, Y + j, j === 0 ? white : Math.abs(j) < w ? hot : mid); continue; }
        L.dot(X, Y + 1, line);
        if (w) L.dot(X, Y - 1, e > 0.7 ? hot : dark ? line : mid);
        L.dot(X, Y, age < 0.09 || e > 0.35 || (i + tick + q.seed) % 13 === 0 ? (dark && age >= 0.09 ? mid : hot) : mid);
      }
    }
    L.end();
  }
  // each one it has cut carries a small mark until then
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), f = Math.floor(this.t * 16) % 2, mid = packRGB(...this.K.mid), hot = packRGB(...this.K.hot);
    for (const e of this.marked) {
      if (e.dead || e.hidden) continue;
      const X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, (e.isBoss ? 60 : 26) + e.r) * ART_S);
      for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2], [0, 0]]) L.dot(X + dx, Y + dy, dx || dy ? mid : f ? hot : mid);
    }
    L.end();
  }
}

// ---------------------------------------------------------------- salt

// Grave salt, or a gate's material, flying up out of something and into his hand. It's already his: this only shows it.
// Its colours, edge to glint.
const MOTE_COLS = {
  salt: [[22, 34, 62], [168, 204, 240], [255, 255, 255]],
  pelt: [[34, 18, 14], [150, 96, 70], [255, 196, 140]],
  silt: [[6, 34, 32], [60, 190, 156], [210, 255, 240]],
  thread: [[52, 10, 32], [236, 120, 170], [255, 236, 246]],
  rust: [[40, 22, 6], [196, 128, 48], [255, 226, 160]],
  glass: [[16, 34, 8], [150, 210, 70], [244, 255, 200]],
  petal: [[76, 12, 48], [255, 143, 180], [255, 240, 246]],
  scale: [[22, 48, 10], [140, 190, 60], [240, 255, 200]],
};
class SaltMote {
  constructor(from, n, id = 'salt') {
    const a = rand(TAU);
    Object.assign(this, { x: from.x, y: from.y, z: 14, vx: Math.cos(a) * rand(50, 120), vy: Math.sin(a) * rand(50, 120), vz: rand(170, 240), t: -rand(0, 0.12), dead: false, n: id === 'salt' ? Math.min(3, 1 + Math.floor(n / 3)) : 2, seed: Math.floor(rand(0, 8)), id, cols: (MOTE_COLS[id] || MOTE_COLS.salt).map(c => packRGB(...c)) });
    if (id !== 'salt' && MATS[id]) FX.text(from.x, from.y, `+${n} ${MATS[id].name.toUpperCase()}`, `rgb(${MOTE_COLS[id] ? MOTE_COLS[id][1].join(',') : '255,255,255'})`, 12, 70);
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
    if (G.simTime - (SaltMote.heard || -1) > 0.07) { SaltMote.heard = G.simTime; Sfx.play('salt', this.id === 'salt' ? 0 : 1); }
    FX.bit(P.x, P.y, { z: 44, vx: rand(-40, 40), vy: 0, vz: 70, life: 0.25, cols: ['#ffffff', '#bfe0ff'] });
  }
  draw(ctx) {
    if (this.t < 0) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S), f = (Math.floor(this.t * 14) + this.seed) % 4;
    for (let i = 0; i < this.n; i++) {
      const x = X + [0, 3, -2][i], y = Y + [0, 2, 3][i];
      const [line, mid, hot] = this.cols;
      L.row(x - 1, y, 4, line); L.row(x, y - 1, 2, line); L.row(x, y + 1, 2, line);
      L.row(x, y, 2, (f + i) % 4 ? mid : hot);
    }
    L.end();
  }
}
