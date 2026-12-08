'use strict';
// Plan 17 step 14: what the Sovereign talents do. Words and numbers: SV in data/talents.js. Deep Roster and Legion are
// cmdOf (data/data.js); Kinship and Second Aspect are in aspectsNow (shadows/aspects.js).
{
  const P0 = Player.prototype, strike0 = P0.strike, upd0 = P0.update, reset0 = P0.resetTalents;
  const now = () => G.simTime;

  // ---------------------------------------------------------------- Rearise: quicker back, free by hand
  Object.defineProperty(REFORM, 'time', { configurable: true, enumerable: true, get() { return G.save && tal('rearise') ? SV.rearise : REFORM_TIME; } });
  const cost0 = REFORM.cost;
  Object.defineProperty(REFORM, 'cost', { configurable: true, enumerable: true, get() { return G.save && tal('rearise') ? 0 : cost0; } });

  // ---------------------------------------------------------------- shadows' damage: Standing Order and Close Ranks
  const k0 = allyK;
  allyK = (src, t, o) => {
    let k = k0(src, t, o);
    if (tal('order') && src.order && src.order === t) k *= SV.order;
    if (tal('ranks') && G.player && dist(src, G.player) < SV.ranks.r) k *= SV.ranks.k;
    return k;
  };
  // First Command: a signature that hits a boss adds Stagger, once for each signature
  const landed0 = allyLanded;
  allyLanded = (src, t) => {
    landed0(src, t);
    if (tal('first') && src.sig && !src.sig.firstStag && t.isBoss && t.addStagger && !t.dead) { src.sig.firstStag = true; t.addStagger(SV.first); FX.text(t.x, t.y, '+' + SV.first + ' STAGGER', '#b49cff', 12, (t.r || 40) * 2 + 30); }
  };

  // ---------------------------------------------------------------- the Command tap: Standing Order and Shadow Exchange
  const order0 = orderStrike;
  orderStrike = function () {
    const p = G.player;
    if (p.cd.f > 0 && tal('exchange')) { swapLead(p); return; }
    const was = p.cd.f;
    order0();
    if (tal('order') && p.cd.f > was) {
      const tg = G.allies.find(a => a.forced && !a.dead)?.forced;
      if (tg) for (const a of G.allies) if (!a.dead && !a.temp) a.order = tg;
    }
  };
  function swapLead(p) {
    if ((p.cd.exch || 0) > 0 || p.dead || p.state === 'knock' || p.wrap) { Sfx.play('deny'); return; }
    const sh = leadOf(G.save.shadows), w = sh && G.allies.find(a => a.sh === sh && !a.dead && !a.temp);
    if (!w) { Sfx.play('deny'); return; }
    p.cd.exch = SV.exchange.cd;
    const from = { x: p.x, y: p.y }, to = { x: w.x, y: w.y };
    shadeStreak(from, to); shadeBurst(from.x, from.y, 12, 60, 20); shadeBurst(to.x, to.y, 12, 60, w.r);
    if (p.state === 'attack') p.endAttack();
    p.state = 'move';
    p.warpTo(to.x, to.y, p.aim);
    w.x = w.px = w.lx = from.x; w.y = w.py = w.ly = from.y; w.kx = w.ky = 0;
    if (w.rig) w.rig.reset(w.x, w.y, w.ang);
    p.dashI = Math.max(p.dashI, SV.exchange.safe);
    Sfx.play('tExchange');
    FX.text(p.x, p.y, 'EXCHANGE', '#b49cff', 13, 120);
  }

  // each frame: a standing order holds, until its mark is dead
  P0.update = function (dt) {
    upd0.call(this, dt);
    if (!tal('order')) return;
    for (const a of G.allies) {
      if (!a.order) continue;
      if (a.order.dead || a.order.state === 'corpse' || a.dead) { a.order = null; continue; }
      a.forced = a.order; a.forcedT = Math.max(a.forcedT || 0, 1);
    }
  };
  P0.resetTalents = function () { this.firstSigRoom = null; this.encoreT = 0; return reset0.call(this); };

  // ---------------------------------------------------------------- Shared Fury: a big heavy attack sends them all
  P0.strike = function (e, dmg, a, isSkill) {
    const res = strike0.call(this, e, dmg, a, isSkill);
    const fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id);
    if (res && res !== 'block' && fin && tal('fury') && this.spent >= 4 && this.furyAtk !== this.atk && !e.dead) {
      this.furyAtk = this.atk;
      let any = false;
      for (const w of G.allies) if (!w.dead && !w.temp && w.command) { w.command(e, SV.fury); any = true; }
      if (any) { FX.ring(e.x, e.y, 120, 20, '#b49cff', 0.35, 5); Sfx.play('tFury'); }
    }
    return res;
  };

  // ---------------------------------------------------------------- the Pair bar: Quick Call and Encore
  const gain0 = Pair.gain, use0 = Pair.use;
  Pair.gain = function (n) { return gain0.call(this, tal('quick') ? n * SV.quick : n); };
  Pair.use = function () { const r = use0.call(this); if (r && tal('encore')) G.player.encoreT = now() + SV.encore; return r; };

  // ---------------------------------------------------------------- free signatures: Encore and First Command
  const sigFree = p => (tal('encore') && p.encoreT > now()) || (tal('first') && p.firstSigRoom !== G.room);
  const close0 = closeWheel;
  closeWheel = function () {
    const p = G.player, W = G.wheel, e = W && W.list[W.sel];
    if (!e || !sigFree(p)) return close0();
    const a0 = p.auth;
    p.auth += AUTH.seg;
    close0();
    if (p.auth > a0 + 0.01 || !(e.w && e.w.sigNext)) { p.auth = a0; return; }   // (it didn't go)
    e.w.sigNext.paidFree = true;
    if (!(tal('encore') && p.encoreT > now())) p.firstSigRoom = G.room;
    FX.text(p.x, p.y, 'FREE', '#ffd75a', 13, 120);
  };
  const sig0 = trySignature;
  trySignature = w => {
    const pf = w.sigNext && w.sigNext.paidFree, a0 = G.player.auth;
    sig0(w);
    if (pf && G.player.auth > a0) G.player.auth = a0;   // (no target after all: a free one gives nothing back)
  };
  // (canFire wants a full segment; a free one doesn't)
  const can0 = canFire;
  canFire = (e, target) => can0(e, target) || (sigFree(G.player) && !!(e && e.w && !e.w.dead && !e.w.sig && !e.w.sigNext && (target || e.type === 'ashfang')));
}
