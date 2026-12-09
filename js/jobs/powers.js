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
  // (the Ronin General's shadow is kind 'rnGeneral': KITS.ronin is his own art)
  rnGeneral: { say: "Every 4th shadow hit on the same threaded enemy bursts as ink for 40% of your attack" },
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
// the Path talents' own state (data/talents.js has their words and numbers)
const moteMax = () => (tal('gSixth') ? 6 : JOBK.motes);
const sunNow = () => tal('gSun') && G.player && G.player.sunT > G.simTime;
// (something a moment from now, on the fight's clock)
const soon = (t, fn) => JobFX.add('wait', { life: t, tick: q => { if (!q.done && q.t >= t - 0.001) { q.done = true; fn(); } } });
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
  if (kinOn('rnGeneral') && !t.dead && (t.kinInkN = (t.kinInkN || 0) + 1) % 4 === 0 && p.rnBurst) { p.rnBurst(t, p.atkP * 0.4, 0.7); kinFound('rnGeneral'); }
  if (tal('mCortege')) { p.pips = Math.min(chainMax(), p.pips + 1); p.chainT = Math.max(p.chainT, 1); }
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
    Sfx.play('impact', { tier: 2, big: !!e.isBoss, type: e.type }); if (pale) Sfx.play('tWraith');
  } });
}

// ---------------------------------------------------------------- hooks into the Player
{
  const doHit0 = Player.prototype.doHit, strike0 = Player.prototype.strike, start0 = Player.prototype.startAttack, upd0 = Player.prototype.updateAttack, hit0 = Player.prototype.takeHit, dash0 = Player.prototype.startDash;
  const near = (p, ang, reach) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < 0.9).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;

  Player.prototype.startAttack = function (a, kind, moving) {
    this.moteK = 1; this.firmSmash = false;
    if (JOB.on === 'gloam' && kind === 'smash') {
      const n = JOB.motes;
      this.moteK = 1 + n * JOBK.moteDmg; JOB.motes = 0;
      if (tal('gSixth') && n >= 6) this.firmSmash = true;   // (it can't be interrupted)
      if (tal('gSun') && n >= 5) { this.sunT = G.simTime + PATHK.sun; FX.ring(this.x, this.y, 20, 90, '#7a5cff', 0.4, 6); }
      if (tal('gBlack') && n >= 3) this.blackFire = true;
    }
    // Kindled: at full motes his light attacks reach further
    this.kindled = JOB.on === 'gloam' && kind === 'light' && JOB.motes >= JOBK.motes;
    if (this.kindled && a && a.range) a = { ...a, range: a.range * JOBK.kindledReach };
    // Shadow Twin: every third light attack while Kindled
    if (this.kindled && tal('gTwin') && (this.twinN = (this.twinN || 0) + 1) % 3 === 0) this.twinNow = true;
    // Kept Wraith: every fourth light attack, with no shadow standing
    if (JOB.on === 'mourn' && kind === 'light' && tal('mKept') && !standing().length && (this.keptN = (this.keptN || 0) + 1) % 4 === 0) this.keptNow = true;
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
    const r = strike0.call(this, e, dmg, a, isSkill);
    // Knot: a third thread holds it
    const th = r && JOB.on === 'mourn' && tal('mKnot') && JOB.threads.get(e);
    if (th && th.n >= 3 && !(e.knotAt > G.simTime)) { e.knotAt = G.simTime + PATHK.knotGap; th.n = 0; knot(e); }
    return r;
  };
  Player.prototype.doHit = function (a) {
    // the threads Reaping Order will spend, before the move takes them
    const reaped = JOB.on === 'mourn' && a.fx === 'order' ? [...JOB.threads.keys()].filter(e => !e.dead) : [];
    doHit0.call(this, a);
    if (JOB.on === 'gloam') gloamHit(this, a);
    if (JOB.on === 'gloam' && this.twinNow) { this.twinNow = false; shadowTwin(this, a); }
    if (JOB.on === 'mourn' && this.keptNow) { this.keptNow = false; const e = near(this, this.atkAng, 200); if (e) wraithStrike(e, JOBK.wraith, 0.1); }
    if (JOB.on !== 'mourn' || !a.fx) return;
    const ang = this.atkAng, none = !standing().length;
    // each thread it spends is cut through, by a shadow or the wraith
    const hale = kinOn('twinHale'); if (hale && reaped.length) kinFound('twinHale');
    reaped.forEach((e, i) => wraithStrike(e, (hale ? 1.2 : JOBK.reap) + (none || tal('mPall') ? JOBK.wraith : 0), 0.18 + i * 0.06));
    // the summoned half of the move: his shadow's lunge carries it, or the wraith comes when none is standing
    if (a.fx === 'pass' || a.fx === 'pin' || a.fx === 'fling' || a.fx === 'beneath') { const e = near(this, ang, 220); if (e) wraithStrike(e, JOBK.wraith, a.fx === 'fling' ? 0.18 : 0.12); }
    if (a.fx === 'circle') { const e = near(this, ang, 220) || G.enemies.filter(q => !q.dead && dist(q, this) < 240)[0]; if (e) wraithStrike(e, JOBK.wraith, 0.2); }
    if (a.fx === 'order' && !reaped.length) { const e = near(this, ang, 220); if (e) wraithStrike(e, JOBK.wraith, 0.18); }
  };
  // Sixth Mote: a heavy attack that spends six isn't thrown out of
  const knock0 = Player.prototype.knockFrom;
  Player.prototype.knockFrom = function (a, shove, opts) {
    if (this.firmSmash && this.state === 'attack' && this.kind === 'smash') return;
    return knock0.call(this, a, shove, opts);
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
    if (JOB.on === 'gloam' && tal('gEmber') && JOB.motes >= 3) emberStep(this);
    if (!again && !tal('unbroken')) { this.pips = pips; this.chainT = 0.6; }
  };
}

// ---------------------------------------------------------------- motes fade
{
  const sim0 = simStep;
  simStep = function (dt) {
    sim0(dt);
    if (JOB.on !== 'gloam' || !JOB.motes) return;
    const fade = JOBK.moteFade, every = JOBK.moteEvery;
    if (G.simTime - (JOB.moteAt || 0) > fade) { JOB.motes--; JOB.moteAt = G.simTime - fade + every; }
  };
}

// ---------------------------------------------------------------- the Path talents' own moments
// The Gloamblade, as one of his attacks lands: Long Arm, Gloam Tide and Black Fire
function gloamHit(p, a) {
  const ang = p.atkAng;
  // Kindled: the cut leaves tongues of black fire along its arc
  if (p.kindled && p.kind === 'light') {
    const r = (a.range || 120) * 0.8, sp = Math.min(a.span || 1.6, 2.6);
    for (let i = 0; i < 5; i++) { const q = ang - sp / 2 + sp * (i + 0.5) / 5; JobFX.fire(p.x + Math.cos(q) * r * rand(0.75, 1), p.y + Math.sin(q) * r * rand(0.75, 1), rand(34, 52), rand(8, 11), rand(0.35, 0.5)); }
  }
  if (a.fx === 'claw' && tal('gArm')) {
    const e = G.enemies.filter(q => !q.dead && dist(p, q) < 190 + q.r && Math.abs(angDiff(ang, angTo(p, q))) < 0.6).sort((q1, q2) => dist(p, q1) - dist(p, q2))[0];
    if (e && e.isBoss) { const d = Math.max(0, dist(p, e) - e.r - p.r - 24); p.kx = Math.cos(ang) * d * 5; p.ky = Math.sin(ang) * d * 5; }
    else if (e) { const to = angTo(e, p); e.kx = Math.cos(to) * 240; e.ky = Math.sin(to) * 240; }
  }
  if ((a.fx === 'rise' || a.fx === 'eclipse') && tal('gTide'))
    for (const e of G.enemies) if (!e.dead && !e.isBoss && dist(e, p) < (a.aoe || 200) * 1.6) { const to = angTo(e, p); e.kx = Math.cos(to) * 420; e.ky = Math.sin(to) * 420; }
  if (p.blackFire && p.kind === 'smash') { p.blackFire = false; blackFloor(p, p.x + Math.cos(ang) * 80, p.y + Math.sin(ang) * 80, 90, 3); }
}
// black fire on the floor that burns what stands in it (Black Fire and Ember Step)
function blackFloor(p, x, y, R, life) {
  JobFX.add('pool', { x, y, r: R, life, seed: rand(9) });
  JobFX.add('emit', { life, acc: 0, tick: (q, dt) => {
    if (Math.random() < dt * 10 * R / 90) JobFX.fire(x + rand(-R, R) * 0.8, y + rand(-R, R) * 0.5, rand(30, 54), rand(8, 11), rand(0.4, 0.6));
    q.acc += dt; if (q.acc < 0.5) return; q.acc -= 0.5;
    for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < R + e.r) e.takeHit(p.atkP * PATHK.black, p, { ang: angTo({ x, y }, e), kb: 0, stagger: 0.5, tier: 1 });
  } });
}
// Ember Step: the dash leaves a line of fire behind it
function emberStep(p) {
  const a = p.dashAng, x0 = p.x, y0 = p.y;
  for (let i = 0; i < 4; i++) { const d = 30 + i * 45; blackFloor(p, x0 + Math.cos(a) * d, y0 + Math.sin(a) * d, 34, 2); }
}
// Shadow Twin: the arm cuts again where the sword went
function shadowTwin(p, a) {
  const ang = p.atkAng, r = a.range || 120, dmg = p.atkP * (a.mult || 1) * PATHK.twin;
  soon(0.14, () => {
    if (p.dead) return;
    JobFX.add('claw', { x: p.x, y: p.y, z: 34, a: ang + 0.25, len: r, life: 0.3 });
    FX.slash({ src: p, ang, z: 34, r: r * 0.95, ...SLASHES.GL3, a0: -1.0, a1: 1.1, life: 0.22 });
    for (const e of G.enemies) if (!e.dead && dist(p, e) < r + e.r && Math.abs(angDiff(ang, angTo(p, e))) < (a.span || 1.6) / 2 + 0.2) {
      e.takeHit(dmg, p, { ang: angTo(p, e), kb: 60, stagger: 1, tier: 1 });
      JobFX.fire(e.x + rand(-8, 8), e.y + rand(-4, 4), rand(30, 46), 8, 0.4);
    }
  });
}
// a threaded enemy has died
function threadDied(e, th) {
  if (tal('mLast')) {
    const n = G.enemies.filter(q => !q.dead && q !== e && !JOB.threads.has(q)).sort((a, b) => dist(e, a) - dist(e, b))[0];
    if (n && dist(e, n) < 500) { JOB.threads.set(n, { t: 0, seed: th.seed, n: th.n || 1 }); JobFX.add('link', { src: e, e: n, life: 0.45 }); }
  }
  if (tal('mPuppet') && !e.isBoss && typeof SHADOW_DEFS !== 'undefined' && SHADOW_DEFS[e.type] && !SHADOW_DEFS[e.type].boss && G.allies.filter(a => a.puppet && !a.dead).length < PATHK.puppetMost) {
    soon(0.3, () => {
      Grave.rise({ type: e.type, x: e.x, y: e.y });
      const w = G.allies[G.allies.length - 1];
      if (w && w.temp) { w.temp.to = G.simTime + PATHK.puppet; w.puppet = true; }
    });
  }
}
// Knot: hands of the dead hold it
function knot(e) {
  JobFX.add('pin', { e, life: 1 });
  FX.ring(e.x, e.y, 8, e.r + 30, '#d6c8f0', 0.35, 4);
  if (e.isBoss) { if (e.addStagger) e.addStagger(PATHK.knot); return; }
  e.kx = e.ky = 0; e.state = 'recover'; e.t = -1;
}
{
  const sim1 = simStep;
  simStep = function (dt) {
    const tied = JOB.on === 'mourn' && (tal('mPuppet') || tal('mLast')) ? [...JOB.threads].filter(([e]) => !e.dead) : null;
    sim1(dt);
    if (tied) for (const [e, th] of tied) if (e.dead) threadDied(e, th);
    const p = G.player;
    if (!p || p.dead || !JOB.on) return;
    // Kindled: the shadow blade forms over the sword as the last mote lands, and burns while it holds
    const kin = JOB.on === 'gloam' && JOB.motes >= JOBK.motes;
    if (kin && !JOB.kindled) {
      for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; JobFX.fire(p.x + Math.cos(q) * 46, p.y + Math.sin(q) * 30, rand(44, 66), rand(9, 12), rand(0.45, 0.65)); }
      FX.ring(p.x, p.y, 16, 110, '#7a5cff', 0.4, 6);
      Sfx.play('tKindle');
    }
    JOB.kindled = kin;
    JOB.kindleK = clamp((JOB.kindleK || 0) + (kin ? dt * 5 : -dt * 3), 0, 1);
    if (kin && Math.random() < dt * 2) JobFX.fire(p.x + rand(-10, 10), p.y + rand(-4, 4), rand(18, 28), rand(5, 7), rand(0.25, 0.35));
    // The Arm Answers: a counter, as a perfect dodge, makes the arm lash at what was countered
    const c = (G.run && G.run.counters) || 0;
    if (c > (p.ctrSeen || 0) && JOB.on === 'gloam' && tal('gAnswer')) {
      const e = G.boss && !G.boss.dead ? G.boss : null;
      if (e && dist(p, e) < 300) { JobFX.add('claw', { x: p.x, y: p.y, z: 40, a: angTo(p, e), len: Math.min(210, dist(p, e)), life: 0.3 }); e.takeHit(p.atkP * 0.5, p, { ang: angTo(p, e), kb: 0, stagger: 3, tier: 2 }); }
    }
    p.ctrSeen = c;
    // Cortege: no shadow strays far from him
    if (JOB.on === 'mourn' && tal('mCortege')) for (const w of standing()) { const d = dist(w, p); if (d > 300) { const to = angTo(w, p); w.x += Math.cos(to) * (d - 300); w.y += Math.sin(to) * (d - 300); } }
    // Mourning: faster for a while after a shadow falls
    if (JOB.on === 'mourn' && tal('mMourn') && p.mournT > G.simTime && p.state === 'attack') p.t += dt * p.aspd * p.haste * PATHK.mourn;
  };
  const fell0 = shadowFell;
  shadowFell = function (w) { const r = fell0(w); if (G.player && JOB.on === 'mourn' && tal('mMourn')) G.player.mournT = G.simTime + 6; return r; };
}
