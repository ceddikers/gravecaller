'use strict';
// What the jobs' own marks do in a fight (docs/plan/17 section 2): the Gloamblade's motes, the Mourncaller's grave
// threads and his wraith, and the first-dash rule for everyone. Also the Mourncaller's hidden gifts from his shadows:
// the Mourning Host (more damage for each shadow standing) and Grave Kin (one thing of its own for each boss shadow in
// his squad, found the first time it happens). The looks and moves are in jobs/moves.js; this file is the numbers.

const JOBK = {
  motes: 5, moteDmg: 0.04, moteFade: 6, moteEvery: 1, kindledReach: 1.15,
  thread: 7, threadK: 1.2, quick: 0.25, wraith: 0.9, reap: 0.8,
  host: 0.03, hostMost: 5,
  dashAgain: 1.5,
};
// Grave Kin: what each boss shadow in the Mourncaller's squad gives him. Each says plainly what it does once found.
const KIN = {
  ashfang: { say: 'Shadows striking threaded enemies speed you up more' },
  bell: { say: "Shadows' hits on threaded enemies stagger more" },
  matron: { say: 'Threads last 12 s' },
  vael: { say: 'Summoned strikes (shadow or wraith) deal 25% more' },
  thole: { say: 'You take 10% less damage while a shadow stands' },
  chiyo: { say: 'Your hits on threaded enemies deal 8% more' },
  serpent: { say: 'Shadows striking threaded enemies heal you a little' },
  twinHale: { say: 'Reaping Order takes more from each thread' },
  twinHollow: { say: 'Shadows striking threaded enemies give you mana' },
  vorn: { say: 'Your heavy attacks on threaded enemies deal 15% more' },
};
const kinOn = type => JOB.on === 'mourn' && !!G.save && (G.save.shadows || []).some(s => s.deployed && s.type === type);
// (the first time a gift does anything, it is named over his head and kept: the hunter card lists those found)
function kinFound(type) {
  const s = G.save; if (!s) return;
  s.kin = s.kin || {};
  if (s.kin[type]) return;
  s.kin[type] = 1;
  const p = G.player;
  if (p) FX.text(p.x, p.y, 'GRAVE KIN: ' + KIN[type].say.toUpperCase(), '#d6c8f0', 13, 110);
  if (!G.lab) writeSave();
}
const threadLife = () => (kinOn('matron') ? 12 : JOBK.thread);
const standing = () => G.allies.filter(a => !a.dead && !a.temp);

// ---------------------------------------------------------------- shadows' blows (combat/combat.js)
allyK = (src, t, o) => {
  if (JOB.on !== 'mourn' || !JOB.threads.has(t)) return 1;
  if (o && kinOn('bell')) { o.stagger = (o.stagger || 0) + 2; kinFound('bell'); }
  return JOBK.threadK;
};
allyLanded = (src, t) => {
  if (JOB.on !== 'mourn' || !JOB.threads.has(t)) return;
  const p = G.player; if (!p || p.dead) return;
  p.quick = kinOn('ashfang') ? 0.4 : JOBK.quick;
  if (kinOn('ashfang')) kinFound('ashfang');
  if (kinOn('serpent') && !(p.kinHealAt > G.simTime)) { p.kinHealAt = G.simTime + 0.5; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.005); kinFound('serpent'); }
  if (kinOn('twinHollow')) { p.mp = Math.min(p.maxMp, p.mp + 2); kinFound('twinHollow'); }
};
// they go for a threaded enemy first
{
  const pick0 = Wolf.prototype.pickTarget;
  Wolf.prototype.pickTarget = function () {
    if (this.team !== 'ally' || JOB.on !== 'mourn' || !JOB.threads.size || (this.forced && !this.forced.dead && this.forcedT > 0)) return pick0.call(this);
    let best = null, bd = 1e9;
    for (const [t] of JOB.threads) { if (t.dead || t.state === 'corpse' || (t.isBoss && (t.state === 'intro' || t.untimed))) continue; const d = dist(this, t); if (d < bd) { bd = d; best = t; } }
    return best && bd < 700 ? best : pick0.call(this);
  };
}

// ---------------------------------------------------------------- the wraith: a shadow's half of a move, with none out
function wraithStrike(e, k = JOBK.wraith, delay = 0.12) {
  const p = G.player, pale = !standing().length;
  JobFX.add('wait', { life: delay + (pale ? 0 : 0.12), tick: (q) => {
    if (q.done || q.t < q.life - 0.001 || e.dead || !p || p.dead) return; q.done = true;
    const a = angTo(p, e), side = Math.random() < 0.5 ? -1 : 1, from = a + side * 1.9;
    const x = e.x + Math.cos(from) * (e.r + 40), y = e.y + Math.sin(from) * (e.r + 40);
    if (pale) {
      FX.slash({ src: { x, y }, ang: angTo({ x, y }, e), z: 34, r: 90, ...SLASHES.ML3, a0: -1.1, a1: 1.3, life: 0.26 });
      FX.burst(x, y, 7, '#d6c8f0', { z: 30, speed: 140 });
      for (let i = 0; i < 3; i++) FX.flame(x + rand(-10, 10), y + rand(-5, 5), { h: rand(26, 40), w: 7, life: 0.45 });
    } else FX.burst(e.x, e.y, 6, '#8a6cff', { z: e.r * 1.2, speed: 160 });   // (with shadows out, it rides on their lunge)
    const vael = kinOn('vael'); if (vael) kinFound('vael');
    e.takeHit(p.atkP * k * (vael ? 1.25 : 1), p, { ang: angTo({ x, y }, e), kb: 90, stagger: 2, tier: 2 });
    Sfx.play('impact', { tier: 2, big: !!e.isBoss, type: e.type });
  } });
}

// ---------------------------------------------------------------- hooks into the Player
{
  const doHit0 = Player.prototype.doHit, strike0 = Player.prototype.strike, start0 = Player.prototype.startAttack, upd0 = Player.prototype.updateAttack, hit0 = Player.prototype.takeHit, dash0 = Player.prototype.startDash;
  const near = (p, ang, reach) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < 0.9).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;

  Player.prototype.startAttack = function (a, kind, moving) {
    this.moteK = 1;
    if (JOB.on === 'gloam' && kind === 'smash') { this.moteK = 1 + JOB.motes * JOBK.moteDmg; JOB.motes = 0; }
    // Kindled: at five motes his light attacks reach further
    if (JOB.on === 'gloam' && kind === 'light' && JOB.motes >= JOBK.motes && a && a.range) a = { ...a, range: a.range * JOBK.kindledReach };
    this.quickNow = this.quick || 0; this.quick = 0;
    start0.call(this, a, kind, moving);
  };
  Player.prototype.updateAttack = function (dt) {
    // a shadow struck a thread: this attack winds up faster
    if (this.quickNow && this.atk && this.phase() === 'wind') this.t += dt * this.aspd * this.haste * this.quickNow;
    upd0.call(this, dt);
  };
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    if (JOB.on === 'gloam' && this.kind === 'smash' && !isSkill && this.moteK > 1) dmg *= this.moteK;
    if (JOB.on === 'mourn') {
      dmg *= 1 + JOBK.host * Math.min(JOBK.hostMost, standing().length);   // the Mourning Host
      if (JOB.threads.has(e)) {
        if (kinOn('chiyo')) { dmg *= 1.08; kinFound('chiyo'); }
        if (kinOn('vorn') && this.kind === 'smash' && !isSkill) { dmg *= 1.15; kinFound('vorn'); }
      }
    }
    return strike0.call(this, e, dmg, a, isSkill);
  };
  Player.prototype.doHit = function (a) {
    // the threads Reaping Order will spend, before the move takes them
    const reaped = JOB.on === 'mourn' && a.fx === 'order' ? [...JOB.threads.keys()].filter(e => !e.dead) : [];
    doHit0.call(this, a);
    if (JOB.on !== 'mourn' || !a.fx) return;
    const ang = this.atkAng, none = !standing().length;
    // each thread it spends is cut through, by a shadow or the wraith
    const hale = kinOn('twinHale'); if (hale && reaped.length) kinFound('twinHale');
    reaped.forEach((e, i) => wraithStrike(e, (hale ? 1.2 : JOBK.reap) + (none ? JOBK.wraith : 0), 0.18 + i * 0.06));
    // the summoned half of the move: his shadow's lunge carries it, or the wraith comes when none is standing
    if (a.fx === 'pass' || a.fx === 'pin' || a.fx === 'fling' || a.fx === 'beneath') { const e = near(this, ang, 220); if (e) wraithStrike(e, JOBK.wraith, a.fx === 'fling' ? 0.18 : 0.12); }
    if (a.fx === 'circle') { const e = near(this, ang, 220) || G.enemies.filter(q => !q.dead && dist(q, this) < 240)[0]; if (e) wraithStrike(e, JOBK.wraith, 0.2); }
    if (a.fx === 'order' && !reaped.length) { const e = near(this, ang, 220); if (e) wraithStrike(e, JOBK.wraith, 0.18); }
  };
  Player.prototype.takeHit = function (dmg, src, opts) {
    if (kinOn('thole') && standing().length) { dmg *= 0.9; if (src && !this.dead) kinFound('thole'); }
    return hit0.call(this, dmg, src, opts);
  };
  // everyone: the first dash keeps the pips, a second soon after clears them
  Player.prototype.startDash = function (mx, my, moving) {
    const again = G.simTime - (this.dashAt === undefined ? -99 : this.dashAt) < JOBK.dashAgain, pips = this.pips;
    this.dashAt = G.simTime;
    dash0.call(this, mx, my, moving);
    if (!again && !tal('unbroken')) { this.pips = pips; this.chainT = 0.6; }
  };
}

// ---------------------------------------------------------------- motes fade
{
  const sim0 = simStep;
  simStep = function (dt) {
    sim0(dt);
    if (JOB.on !== 'gloam' || !JOB.motes) return;
    if (G.simTime - (JOB.moteAt || 0) > JOBK.moteFade) { JOB.motes--; JOB.moteAt = G.simTime - JOBK.moteFade + JOBK.moteEvery; }
  };
}
