// The talents of plan 17 step 3 that are not a job's: the six that took the old sockets' places in Blade and
// Phantom, and the Tempering tree (the tree of mixed bonuses any build can take). Their numbers are TN in
// data/talents.js; Deep Pockets is potionCap/potionStart (data/memories.js), Read is readK (boss/parts.js),
// Sunder and Footing read sunderK/footingK.
{
  const P0 = Player.prototype;
  const act0 = P0.tryAct, upd0 = P0.updateAttack, start0 = P0.startAttack, hit0 = P0.doHit, dash0 = P0.startDash, strike0 = P0.strike, pot0 = P0.usePotion, re0 = P0.recalc;
  const ahead = (p, ang, reach, cone) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < cone).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;
  // a cut that isn't a whole attack: Cross Cut and Backstep
  const cutAt = (p, e, k, ang) => {
    strike0.call(p, e, p.atkP * k, { id: null, kb: 90, tier: 1, stagger: 1 }, true);
    FX.cut(e.x, e.y, 34, ang, 90, 4, { c: '#d7e8ff' });
    FX.bitBurst(e.x, e.y, 34, 6, { speed: 160, up: 120 });
    Sfx.play('sever');
  };

  P0.tryAct = function (type, mx, my, moving, slot) {
    // Cross Cut: light attack just as a heavy attack lands
    if (type === 'light' && tal('cross') && this.crossT > G.simTime) {
      this.crossT = 0;
      const e = ahead(this, this.atkAng, 150, 1.1);
      if (e) { cutAt(this, e, TN.cross.k, this.atkAng + 0.8); FX.cut(e.x, e.y, 34, this.atkAng - 0.8, 90, 4, { c: '#8ff0ff' }); return true; }
    }
    // Whetstone Turn: a heavy attack with no pips, soon after a dash, starts with two
    if (type === 'smash' && tal('whetstone') && this.pips === 0 && G.simTime - (this.dashAt ?? -99) <= TN.whetstone && this.canAct(type)) {
      this.pips = 2; FX.text(this.x, this.y, 'WHETSTONE', '#d7e8ff', 13, 90);
    }
    return act0.call(this, type, mx, my, moving, slot);
  };
  // Charged Edge: holding the heavy attack keeps it winding, and it hits harder for it
  P0.startAttack = function (a, kind, moving) { this.chg = 0; this.chgOn = kind === 'smash' && tal('charged'); return start0.call(this, a, kind, moving); };
  P0.updateAttack = function (dt) {
    if (this.chgOn && this.atk && this.kind === 'smash' && this.phase() === 'wind' && this.chg < TN.charged.most && typeof Bind !== 'undefined' && Bind.down('heavy') && !G.lab) {
      this.chg = Math.min(TN.charged.most, this.chg + dt);
      if (Math.random() < 0.5) FX.burst(this.x + rand(-14, 14), this.y + rand(-14, 14), 1, '#8ff0ff', { speed: 40, up: 60, life: 0.3 });
      if (this.chg >= TN.charged.most && !this.chgFull) { this.chgFull = true; FX.ring(this.x, this.y, 10, 60, '#d7e8ff', 0.3, 4); }
      return;   // (the wind-up waits while it is held)
    }
    this.chgFull = false;
    return upd0.call(this, dt);
  };
  P0.strike = function (e, dmg, a, isSkill) {
    if (this.kind === 'smash' && !isSkill && this.chg > 0) dmg *= 1 + TN.charged.k * this.chg / TN.charged.most;
    // Trophy Hunter: each broken part of a boss
    if (tal('tTrophy') && e.isBoss && e.parts) dmg *= 1 + TN.trophy * Object.values(e.parts).filter(q => q.broken).length;
    return strike0.call(this, e, dmg, a, isSkill);
  };
  P0.doHit = function (a) {
    hit0.call(this, a);
    if (this.kind === 'smash' && tal('cross')) this.crossT = G.simTime + TN.cross.t + 0.1;   // (a little more for the press to be read)
  };
  // Backstep: dashing straight away from a close enemy cuts it
  P0.startDash = function (mx, my, moving) {
    const r = dash0.call(this, mx, my, moving);
    if (tal('backstep') && (mx || my)) {
      const away = Math.atan2(my, mx), e = G.enemies.filter(q => !q.dead && dist(this, q) < 150 + q.r).sort((q1, q2) => dist(this, q1) - dist(this, q2))[0];
      if (e && Math.abs(angDiff(away, angTo(e, this))) < 0.7) cutAt(this, e, TN.backstep, angTo(this, e));
    }
    return r;
  };
  // Steady Hands
  P0.usePotion = function () {
    const hp = this.hp, n = this.potions;
    pot0.call(this);
    if (tal('tHands') && this.potions < n) this.hp = Math.min(this.maxHp, hp + (this.hp - hp) * TN.hands);
  };
  // Tempered: +2 to every stat
  P0.recalc = function () {
    const s = G.save && G.save.stats, on = s && tal('tTempered');
    if (on) for (const k in s) s[k] += 2;
    try { return re0.call(this); } finally { if (on) for (const k in s) s[k] -= 2; }
  };
}
// Salt Nose
{
  const gain0 = gainMat;
  gainMat = function (id, n, from) {
    if (id === 'salt' && tal('tSalt')) { const x = n * TN.salt; n = Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
    return gain0(id, n, from);
  };
}
// Answer: a counter gives a pip and a quicker next attack (watches the fight's counters)
{
  const sim0 = simStep;
  simStep = function (dt) {
    const c0 = (G.run && G.run.counters) || 0;
    sim0(dt);
    const c = (G.run && G.run.counters) || 0, p = G.player;
    if (c > c0 && p && tal('answer')) { p.pips = Math.min(chainMax(), p.pips + 1); p.quick = Math.max(p.quick || 0, TN.answer); FX.text(p.x, p.y, 'ANSWER', '#8ff0ff', 13, 100); }
  };
}
