'use strict';
// Plan 17 step 10: what the Umbra (skills and mana) and Vessel (survival, risk, items) talents do in a fight.
// Their words and numbers are in data/talents.js (UV, TWINABLE, verIs). Loaded after every other skill file, so its
// useSkill is the outside one and sees what each skill cost. A skill counts as used when it calls bondSkill, which
// every way of using one does.
{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, bond0 = P0.bondSkill, act0 = P0.tryAct, take0 = P0.takeHit, strike0 = P0.strike, upd0 = P0.update,
    knock0 = P0.knockFrom, stay0 = P0.bondStay, pot0 = P0.usePotion, auth0 = P0.gainAuth, reset0 = P0.resetTalents, recalc0 = P0.recalc,
    dodge0 = P0.perfectDodge;
  const now = () => G.simTime;
  const alliesUp = () => G.allies.some(a => !a.dead && a.hp > 0);
  const lowHp = (p, k) => p.hp < p.maxHp * k;
  const UMBRA = ['#0b0626', '#3a2aa8', '#6a8cff', '#e4ecff'];

  // ---------------------------------------------------------------- Fifth Seal: a fifth key while it is learned
  const seal5Sync = save => {
    const s = save || G.save, n = s && s.talents && s.talents.seal5 === true ? 5 : 4;
    if (SLOT_KEYS.length === n) return;
    SLOT_KEYS.length = 4; SKILL_ACTS.length = 4;
    if (n === 5) { SLOT_KEYS.push('V'); SKILL_ACTS.push('skill5'); }
    if (s && Array.isArray(s.loadout)) { while (s.loadout.length < n) s.loadout.push(null); s.loadout.length = n; }
  };
  window.seal5Sync = seal5Sync;
  P0.recalc = function () { seal5Sync(); return recalc0.call(this); };

  // ---------------------------------------------------------------- Long Shadow: the travelling skills reach further
  const longer = (o, key) => {
    const base = o[key];
    Object.defineProperty(o, key, { configurable: true, enumerable: true, get() { return base * (G.save && tal('long') ? UV.long : 1); } });
  };
  longer(REND, 'life'); longer(LUNGE, 'dur'); longer(GALLOWS, 'len'); longer(MOONLINE, 'move'); longer(ODRAW, 'move'); longer(ODRAW_L, 'move');

  // ---------------------------------------------------------------- using a skill
  P0.bondSkill = function () { this.skUsed = true; return bond0.call(this); };

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot], S = id && SKILLS[id];
    if (!S) return use0.call(this, slot, moving);
    const burn = tal('burn') && this.pips >= 4, cold = tal('cold') && now() - (this.coldAt ?? -9) <= UV.cold.t, price = tal('price');
    const mp0 = this.mp, k = burn ? 0 : cold ? UV.cold.k : 1;
    let hpCost = 0, give = 0;
    if (price) {
      hpCost = S.cost * UV.price.hp * k;
      if (hpCost > 0 && this.hp <= hpCost + 1) { if (!this.cd[id]) { Sfx.play('deny'); FX.text(this.x, this.y, 'NOT ENOUGH HEALTH', '#ff7a6a', 13, 120); } return; }
      give = 1e6;
    } else give = S.cost * (1 - k);
    const blue = burn && G.boss && bossBlue(G.boss);
    this.skUsed = false;
    this.mp += give;
    const r = use0.call(this, slot, moving);
    if (!this.skUsed) { this.mp = mp0; return r; }
    if (price) {
      this.mp = mp0;
      this.hp = Math.max(1, this.hp - hpCost);
      if (hpCost > 0) { FX.text(this.x, this.y, '-' + Math.round(hpCost), '#ff6a8a', 13, 120); FX.burst(this.x, this.y, 6, '#c01840', { z: 50, speed: 120 }); }
    } else this.mp = Math.min(this.maxMp, this.mp);
    const spent = price ? hpCost / UV.price.hp : Math.max(0, mp0 - this.mp);   // (Blood Price: the mana it would have cost still counts)
    if (burn) {
      this.pips = 0;
      FX.text(this.x, this.y, 'CHAIN BURN', '#ffd75a', 13, 120);
      FX.ring(this.x, this.y, 8, 60, '#ffd75a', 0.3, 4);
      if (blue) { this.ctrAt = now(); this.ctrOf = G.boss; this.burnCtrT = now() + 1.5; }
    }
    if (cold) { this.coldAt = -9; FX.text(this.x, this.y, 'COLD CAST', '#8fd8ff', 13, 120); }
    if (tal('echo')) this.echoReady = true;
    if (tal('sigil')) G.projectiles.push(new UmbraSigil(this.x, this.y));
    if (tal('ublade') && spent > 0) {
      this.ubSpent = (this.ubSpent || 0) + spent;
      if (this.ubSpent >= UV.ublade.spend) { this.ubSpent -= UV.ublade.spend; this.ubladeT = now() + UV.ublade.time; FX.text(this.x, this.y, 'UMBRAL BLADE', UMBRA[2], 13, 140); Sfx.play('reaper'); }
    }
    if (tal('chainSp')) {
      const L = this.spellChain = (this.spellChain || []).filter(q => q !== id);
      L.push(id);
      if (L.length >= UV.chain) {
        const first = L[L.length - UV.chain];
        this.cd[first] = 0;
        if (first === 'shade') this.shadeN = 2;
        this.spellChain = [];
        FX.text(this.x, this.y, 'SPELL CHAIN', UMBRA[3], 14, 150);
        FX.ring(this.x, this.y, 10, 80, UMBRA[2], 0.35, 5);
        Sfx.play('flourish');
      }
    }
    return r;
  };

  // ---------------------------------------------------------------- light attacks: Echo Cast and Umbral Blade
  const bolt = (p, k, o) => {
    const a = p.atkAng, x = p.x + Math.cos(a) * 30, y = p.y + Math.sin(a) * 30;
    G.projectiles.push(new Rend(x, y, a, p.atkP * k, { speed: o.speed, life: o.life, stagger: 1, cols: UMBRA, glow: '#4a6cff', small: true }));
  };
  P0.tryAct = function (type, mx, my, moving, slot) {
    const r = act0.call(this, type, mx, my, moving, slot);
    if (r && type === 'light' && this.state === 'attack' && this.kind === 'light') {
      if (this.echoReady && tal('echo')) { this.echoReady = false; bolt(this, UV.echo.k, UV.echo); Sfx.play('slip'); }
      if (tal('ublade') && this.ubladeT > now()) bolt(this, UV.ublade.k, UV.ublade);
    }
    return r;
  };

  // ---------------------------------------------------------------- Cold Cast: the moment after a perfect dodge or a counter
  P0.perfectDodge = function (src, opts) { this.coldAt = now(); return dodge0.call(this, src, opts); };
  P0.strike = function (e, dmg, a, isSkill) {
    if (isSkill && this.burnCtrT > now() && !a.counter) a = { ...a, counter: true };
    if (!alliesUp() && tal('lone') && G.enemies.length) dmg *= 1 + UV.lone.dmg * cmdOf(G.save);
    const full = this.mp >= this.maxMp - 0.01, fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id), wasDead = e.dead;
    const res = strike0.call(this, e, dmg, a, isSkill);
    if (!res || res === 'block') return res;
    // (the counter itself: a blue flash answered)
    if (a.counter && this.ctrOf === e && G.simTime - (this.ctrAt ?? -9) < 0.6) this.coldAt = now();
    if (tal('overflow') && full && !isSkill) auth0.call(this, (fin ? 6 : 3) * UV.overflow);
    if (tal('price') && isSkill && dmg > 0) this.heal(dmg * UV.price.heal, true);
    if (tal('rally') && this.rallyT > now() && this.rallyLeft > 0) { const h = Math.min(this.rallyLeft, dmg * UV.rally.k); this.rallyLeft -= h; this.heal(h, true); }
    if (tal('devour') && this.kind === 'smash' && !isSkill && !wasDead && e.dead && !e.isBoss && hangSmall(e)) { this.heal(this.maxHp * UV.devour); FX.burst(e.x, e.y, 10, '#ff5a6a', { z: 30, speed: 140 }); }
    return res;
  };
  // (a little health back, with a green number unless it is too small to show)
  P0.heal = function (n, quiet) {
    if (this.dead || n <= 0) return;
    const was = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    this.healShown = (this.healShown || 0) + this.hp - was;
    if (!quiet || this.healShown >= 4) { FX.text(this.x, this.y, '+' + Math.round(this.healShown), '#5cff9a', 13, 100); this.healShown = 0; }
  };

  // ---------------------------------------------------------------- each frame: Deep Well, Overflow, Berserk
  P0.update = function (dt) {
    const mp0 = this.mp, full = mp0 >= this.maxMp - 0.01;
    upd0.call(this, dt);
    if (this.dead) return;
    const idle = this.state !== 'attack' && this.state !== 'spin' && this.state !== 'rush';
    if (tal('well') && idle) this.mp = Math.min(this.maxMp, this.mp + 2 * (UV.well - 1) * dt);
    if (tal('overflow') && full && G.enemies.some(e => !e.dead)) auth0.call(this, 2 * dt * UV.overflow);
  };
  const h0 = Object.getOwnPropertyDescriptor(P0, 'haste');
  Object.defineProperty(P0, 'haste', { configurable: true, get() { return h0.get.call(this) * (tal('berserk') && lowHp(this, UV.berserk.at) ? 1 + UV.berserk.spd : 1); } });
  P0.gainAuth = function (n) { return auth0.call(this, tal('berserk') && lowHp(this, UV.berserk.at) ? n * UV.berserk.auth : n); };

  // ---------------------------------------------------------------- being hit: Hardy, Scar Tissue, Grit, Lone Monarch, Stoneblood
  P0.resetTalents = function () { this.hardyUsed = false; this.rallyT = 0; this.scarT = 0; this.ubladeT = 0; this.echoReady = false; this.spellChain = []; return reset0.call(this); };
  P0.takeHit = function (dmg, src, opts = {}) {
    if (G.boss && G.boss.act !== this.hardyAct) { this.hardyAct = G.boss.act; this.hardyUsed = false; }
    let k = 1;
    const hardy = tal('hardy') && !this.hardyUsed && !opts.hazard;
    if (hardy) k *= UV.hardy;
    if (tal('scar') && this.scarT > now()) k *= 1 - UV.scar.k;
    if (tal('grit') && this.kdGuard > 0) k *= 1 - UV.grit;
    if (tal('lone') && !alliesUp()) k *= Math.max(0.5, 1 - UV.lone.taken * cmdOf(G.save));
    this.stoneNow = tal('stone') && this.state === 'attack' && this.kind === 'smash' && this.phase() === 'wind';
    if (this.stoneNow) opts = { ...opts, shove: 0 };
    const hp0 = this.hp, r = take0.call(this, dmg * k, src, opts);
    this.stoneNow = false;
    if (r === 'hit') {
      if (hardy) { this.hardyUsed = true; FX.text(this.x, this.y, 'HARDY', '#ff8a6a', 12, 130); }
      if (tal('scar')) this.scarT = now() + UV.scar.time;
      if (tal('rally')) { this.rallyT = now() + UV.rally.time; this.rallyLeft = Math.max(0, hp0 - this.hp); }
    }
    return r;
  };
  P0.knockFrom = function (a, shove, opts) { if (this.stoneNow) { FX.ring(this.x, this.y, 8, 40, '#ff8a6a', 0.2, 3); return; } return knock0.call(this, a, shove, opts); };

  // ---------------------------------------------------------------- Iron Will: once each fight, 1 health instead of dying
  P0.bondStay = function () {
    if (stay0.call(this)) return true;
    if (!tal('iron') || this.ironRoom === G.room) return false;
    this.ironRoom = G.room;
    this.hp = 1; this.iframes = 1; G.slowT = Math.max(G.slowT || 0, 0.6);
    for (const e of G.enemies) {
      if (e.dead || dist(this, e) > UV.iron.r + (e.r || 0)) continue;
      const a = angTo(this, e);
      if (e.isBoss) { e.kx = (e.kx || 0) + Math.cos(a) * UV.iron.kb * 0.25; e.ky = (e.ky || 0) + Math.sin(a) * UV.iron.kb * 0.25; }
      else { e.kx = Math.cos(a) * UV.iron.kb; e.ky = Math.sin(a) * UV.iron.kb; }
    }
    FX.ring(this.x, this.y, 10, UV.iron.r, '#ff8a6a', 0.45, 10); FX.ring(this.x, this.y, 30, UV.iron.r * 0.7, '#ffffff', 0.3, 5);
    FX.text(this.x, this.y, 'IRON WILL', '#ff8a6a', 16, 150);
    Sfx.play('bondStay'); Cam.shake(14, 0.4);
    return true;
  };

  // ---------------------------------------------------------------- potions: Field Alchemy and Last Gasp
  P0.usePotion = function () {
    const n = this.potions, hp0 = this.hp, low = tal('gasp') && lowHp(this, UV.gasp.at);
    pot0.call(this);
    if (this.potions >= n) return;
    if (low) { const more = (this.hp - hp0) * (UV.gasp.k - 1); this.hp = Math.min(this.maxHp, this.hp + more); FX.text(this.x, this.y - 20, 'LAST GASP', '#5cff9a', 12, 130); }
    if (tal('alch')) for (const a of G.allies) {
      if (a.dead || !(a.hp > 0) || dist(this, a) > UV.alch.r) continue;
      a.hp = Math.min(a.maxHp || a.hp, a.hp + (a.maxHp || 0) * UV.alch.k);
      FX.burst(a.x, a.y, 8, '#5cff9a', { z: 30, speed: 120, up: 160 });
    }
  };

  // ---------------------------------------------------------------- Break Charges: big heavy attacks wear parts faster
  const wear0 = wearPart;
  wearPart = function (b, name, v) { const P = G.player; return wear0(b, name, v * (tal('charge') && P && P.finNow && P.spent >= 4 ? UV.charge : 1)); };
}

// A sigil left by a skill: standing in it gives mana.
class UmbraSigil {
  constructor(x, y) { Object.assign(this, { x, y, z: 0, t: 0, dead: false, team: 'none', pulse: 0 }); Sfx.play('bellTap', 0.5); }
  update(dt) {
    this.t += dt;
    const P = G.player, on = P && !P.dead && dist(this, P) < UV.sigil.r;
    if (on) P.mp = Math.min(P.maxMp, P.mp + UV.sigil.mp * dt);
    if ((this.pulse -= dt) <= 0) {
      this.pulse = on ? 0.25 : 0.5;
      FX.ring(this.x, this.y, UV.sigil.r - 6, UV.sigil.r, on ? '#a8c0ff' : '#4a6cff', 0.45, 3);
      if (on) FX.burst(P.x + rand(-10, 10), P.y + rand(-10, 10), 1, '#8fb4ff', { z: 30, speed: 30, up: 90, life: 0.4 });
    }
    if (this.t > UV.sigil.life) this.dead = true;
  }
  draw() {}
}
