'use strict';
// Plan 17 step 8: what the last five boss skills do in a fight, how they look for each job, and how each is learned
// (the numbers and words are in data/bossskills.js; their versions' numbers are VER in data/talents.js). Loaded after
// jobs/versions.js, so each hook here wraps the ones the game already has.
//   Oathless Draw  a draw-cut down a line, like Vael's own. Pressed as a hit comes, it answers that hit for more.
//                  Vael's shadow draws from the far end of the line. A: an answer or a counter makes it ready again.
//                  B: twice as far, and it never answers or counters
//   Dead Aim       the shadow hand takes the shape of a pistol: three shots, each re-aimed at the cursor, the third
//                  knocks back. A: six at once in a fan. B: one charged round that goes through and wears parts down
//   Blood Wing     a wing of shade opens at his back and sweeps round in front, then carries him back a step; health
//                  for each enemy it hits. A: both wings, all round, no step. B: it throws feathers that stick, and a
//                  heavy attack on that enemy bursts them
//   Sheathe        he sheathes (the blade goes into the dark at his hip); the next attack draws, harder the longer he
//                  waited; a perfect dodge draws at full. Chiyo's shadow draws with him from the other side.
//                  A: the cut hangs in the air and strikes again. B: hits on him while sheathed are halved, and each
//                  one adds to the draw
//   Millstone      a ring of coils turns round him, cutting what it passes and knocking thrown things away; wider
//                  with the serpent's shadow out. A: it follows the cursor. B: it ends flung outward as one cut

// ---------------------------------------------------------------- looks

const BSK = {
  vael: ['#05030f', '#3a2a6a', '#b49cff', '#fff4d8'], gold: '#ffd68a',
  rourke: ['#06140f', '#1e5a48', '#6ae0b4', '#e8fff4'], muzzle: ['#fff6d0', '#ffd068', '#ff7a2a'],
  eschar: ['#12020a', '#5a0a1c', '#d0203a', '#ffb0b8'],
  chiyo: ['#1a0810', '#8c3f78', '#f3a9bd', '#fff3f1'], petal: ['#fff3f1', '#f3a9bd', '#e27c9f', '#8c3f78'],
  serpent: ['#262016', '#4e5c30', '#949a62', '#ded2a8'],
  gloam: ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'],
  mourn: ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'],
};
const bskJob = () => (typeof JOB !== 'undefined' ? JOB.on : null);
// a skill's colours: dark, deep, edge, light. The base hunter wears the boss's; the jobs their own
const bskCols = boss => BSK[bskJob()] || BSK[boss];
const bskPk = hex => { const n = parseInt(hex.slice(1), 16); return packRGB(n >> 16, (n >> 8) & 255, n & 255); };
const bskPks = cols => cols.map(bskPk);
// a boss shadow that is out and free to join in
const bskShadow = type => G.allies.find(a => a.type === type && !a.dead && a.kit && !a.sig && SIG_FREE.includes(a.state)) || null;
// it joins in: through the dark to a spot, then its own move, at twice its damage
function bskJoin(w, tg, x, y, move) {
  if (!w || !tg || tg.dead || !w.kit.moves[move]) return;
  w.x = x; w.y = y; keepInRoom(w);
  sigWarp(w, tg, dist(w, tg));
  if (w.kit) w.stop(); else w.move = null;
  w.boost = 2; w.forced = tg; w.forcedT = 3;
  w.begin(move, tg);
  w.t = (w.move.wind || 0.5) * 0.55;
  FX.ring(w.x, w.y, 10, 80, '#8a6cff', 0.35, 6);
}
// each path's own matter: the Gloamblade's black fire (and dark wisps), the Mourncaller's pale breath and drifting
// wisps (JobFX in jobs/moves.js). Every skill adds these on top of its colours, so a path reads at a glance.
const bskFire = (x, y, h, w, life, z = 0) => JobFX.fire(x, y, h, w, life, z);
const bskBreath = (x, y, z, n, o = {}) => { for (let i = 0; i < n; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(2, 4), span: rand(1, 1.8), seed: rand(TAU), r0: rand(2, 6), dr: rand(24, 46), z: z + rand(-6, 6), vz: rand(10, 40), climb: rand(-6, 10), w: rand(1.4, 2.4), dense: rand(0.85, 1.1), life: rand(0.3, 0.5), pal: 'pale', ...o, t: -(o.delay || 0) * Math.random() }); };
// a cut (FX.cut) that burns: black fire licks up along its whole length as it opens, at its height in the air.
// (a cut is drawn on screen at angle a, len * 0.4 each way, opening in the first third of its life)
// a cut (FX.cut) drawn as the Gloamblade's shadow blade is (jobs/look.js): black fire with licking edges, a violet
// rim, a hot line down the middle and flames tearing off it. Drawn by FX.drawSlashes below.
const bskBurnCut = (x, y, z, a, len, o = {}) => {
  FX.cut(x, y, z, a, len, o.w || 4, { c: '#7040e0', dark: '#04020a', life: o.life || 0.2 });
  const q = FX.cuts[FX.cuts.length - 1];
  q.shade = true; q.seed = rand(100); q.hot = o.hot || 1;
};
const bskDrift = (x0, y0, z0, x1, y1, z1, o = {}) => JobFX.add('drift', { x0, y0, z0, x1, y1, z1, len: 0.35, w: 2.2, wave: 4, dense: 1, seed: rand(TAU), life: 0.5, pal: 'pale', ...o });
const bskFoes = () => G.enemies.filter(e => !e.dead && !e.hidden && e.team !== 'ally' && e.state !== 'corpse' && (e.z || 0) <= 70);
const bskSmall = e => !e.isBoss && !(e.def && (e.def.heavy || e.def.rooted));

// the poses: each job's own, put in place with the rest of its poses
const ODRAW_L = { ...ODRAW, move: ODRAW.move * VER.long.k, counter: false, guard: 0, long: true };
const DEADAIM_FAN = { ...DEADAIM, active: 0.12, fan: true };
const DEADAIM_ONE = { ...DEADAIM, wind: VER.round.charge, active: 0.12, rec: 0.3, one: true, moveK: 0.25 };
const BLOODW_2 = { ...BLOODW, span: VER.both.span, both: true, moveK: 0.15 };
const BLOODW_F = { ...BLOODW, feathers: true };
const SHEATHE_A = { id: 'SHEATHE', wind: 0.05, hold: 0.03, active: 0.07, rec: 0.38, span: SHEATHE.span, range: SHEATHE.range, mult: SHEATHE.lo, stagger: SHEATHE.stagger, kb: SHEATHE.kb, tier: SHEATHE.tier, step: 40, moveK: 0.25 };
const MILL_CAST = { id: 'MILL', wind: 0.2, active: 0.05, rec: 0.24, moveK: 0.5, cast: true };
{
  // a hand at his left hip on the grip, the blade along his left side and back: ready to draw
  const iaiG = mod(AP.SEVER.G, { crouch: 17, leanF: 0.36, twist: 0.85, hR: { f: 6, s: -7, u: 46 }, hL: { f: 2, s: -12, u: 44 }, bYaw: -2.75, bPitch: 0.05 });
  // the shadow hand thrown out at shoulder height, the weapon held low behind
  const aimG = pz({ crouch: 7, leanF: 0.06, twist: -0.3, hR: { f: -4, s: 18, u: 48 }, hL: { f: 20, s: -8, u: 66 }, bYaw: 2.6, bPitch: -0.45, k: 2.2, st: stn(10.5, -2, 2, 0, [9, -4], [-8, 4]) });
  const aimS = pz({ crouch: 8, leanF: 0.14, twist: -0.62, hR: { f: -6, s: 18, u: 46 }, hL: { f: 40, s: -1, u: 74 }, bYaw: 2.6, bPitch: -0.5, k: 2.4, st: stn(10, -3, 3, 1, [10, -4], [-9, 5]) });
  const aimM = { G: mod(aimG, { hR: { f: -2, s: 16, u: 56 }, bYaw: 0.4, bPitch: 1.35 }), S: mod(aimS, { hR: { f: -4, s: 16, u: 56 }, bYaw: 0.4, bPitch: 1.35 }) };
  // sheathed: upright, both hands at his left hip, the blade (gone into the dark) along it
  const sheG = { crouch: 7, leanF: 0.1, twist: 0.55, hR: { f: 6, s: -6, u: 50 }, hL: { f: 3, s: -12, u: 48 }, bYaw: -2.7, bPitch: -0.15, k: 2.2, st: stn(11, 1, 2, 0, [9, -4], [-7, 4]) };
  PP.skSheathe = pz(sheG);
  const SKB = job => {
    const mourn = job === 'mourn', gloam = job === 'gloam', cols = BSK[job] || null;
    const sev = AP.SEVER, cut = mourn ? AP.ML1 : gloam ? AP.GL2 : AP.L2;
    return {
      ODRAW: { G: mourn ? sev.G : iaiG, S: sev.S, F: sev.F, lead: 0.05 },
      DEADAIM: mourn ? { G: aimM.G, S: aimM.S, F: aimM.S } : { G: aimG, S: aimS, F: aimS },
      // (Bloodwing, each path: the Gloamblade spreads both arms as wings, the shadow hand one of them, and sweeps them
      // through together; the Mourncaller draws the scythe far back and sweeps it through in both hands)
      BLOODW: gloam ? { G: AP.BWING.G, S: mod(AP.REAP.S, { hL: { f: -10, s: -34, u: 72 }, hR: { f: 8, s: 30, u: 66 } }), F: AP.BWING.F, E: AP.BWING.E }
        : mourn ? { G: mod(AP.REAP.G, { crouch: 18, twist: 1.15, bYaw: 2.6, hR: { f: -14, s: 22, u: 50 } }), S: mod(AP.ML5 ? AP.ML5.S : AP.REAP.S, { leanF: 0.3 }), F: mod(AP.REAP.F, { leanF: 0.4, twist: -0.75 }), E: AP.REAP.E }
        : { G: mod(AP.REAP.G, { crouch: 16, hR: { f: -8, s: 16, u: 46 } }), S: AP.REAP.S, F: AP.REAP.F, E: AP.REAP.E },
      SHEATHE: { G: mourn ? mod(cut.G, { crouch: 14 }) : iaiG, S: mod(cut.S, { crouch: 13, leanF: 0.34 }), F: mod(cut.F, { crouch: 11, leanF: 0.28 }), lead: 0.03 },
      MILL: AP.CALL,
      // (the Gloamblade's is a crescent of black fire: dark through, a violet rim; oathBlade sets it burning)
      sOD: { ...(SLASHES.SEVER || SLASHES.HEAVY), cols: gloam ? ['#020106', '#0d0520', '#3a1a86', '#9a70ff'] : cols || bskCols('vael'), shade: gloam || undefined },
      sBW: { a0: 1.5, a1: -1.5, tilt: 0.12, w: 58, r: 200, big: true, life: 0.3, cols: cols || BSK.eschar },
      sSH: { a0: -1.55, a1: 1.5, tilt: 0.1, w: 34, r: 190, big: true, life: 0.32, cols: cols || BSK.chiyo },
    };
  };
  const put = job => {
    const S = SKB(job);
    Object.assign(AP, { ODRAW: S.ODRAW, DEADAIM: S.DEADAIM, BLOODW: S.BLOODW, SHEATHE: S.SHEATHE, MILL: S.MILL });
    Object.assign(SLASHES, { ODRAW: S.sOD, BLOODW: S.sBW, SHEATHE: S.sSH });
    PP.skSheathe = job === 'mourn' ? pz({ ...sheG, hR: { f: 8, s: -2, u: 54 }, hL: { f: 6, s: -9, u: 52 }, bYaw: -2.4, bPitch: 0.4 }) : pz(sheG);
  };
  put(null);
  const use0 = jobUse;
  jobUse = function (job) { use0(job); put(job); };
}

// ---------------------------------------------------------------- in a fight

{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, start0 = P0.startAttack, hit0 = P0.doHit, upd0 = P0.updateAttack, take0 = P0.takeHit, strike0 = P0.strike;
  const act0 = P0.tryAct, mm0 = P0.moveMult, dodge0 = P0.gearDodge, up0 = P0.update;
  const IDS = ['odraw', 'deadaim', 'bloodwing', 'sheathe', 'millstone'];

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot];
    if (this.skSh && id !== 'sheathe') this.unsheathe();
    if (!IDS.includes(id)) return use0.call(this, slot, moving);
    if (id === 'sheathe' && this.skSh) { this.sheatheDraw(false); return; }   // (the second press draws, for nothing)
    if (SKILLS[id].noExam && G.exam) { if (ownsSkill(G.save, id)) { Sfx.play('deny'); FX.text(this.x, this.y, 'NOT IN EXAMS', '#9fc4f0', 13, 120); } return; }
    if (!verPay(this, id)) return;
    const m = mutOf(id);
    if (id === 'odraw') {
      this.startAttack(m === 'B' ? ODRAW_L : ODRAW, 'skill', true);
      this.drawGuardT = m === 'B' ? 0 : G.simTime + ODRAW.guard; this.drawAns = false; this.oathAgain = false;
      this.oathFrom = { x: this.x, y: this.y };
      if (bskJob() === 'gloam') this.odFire = { t: 0, end: 0 };
      Sfx.play('odGrip');
      FX.ring(this.x, this.y, 6, 40, BSK.gold, 0.2, 3);
    } else if (id === 'deadaim') {
      const a = m === 'A' ? DEADAIM_FAN : m === 'B' ? DEADAIM_ONE : DEADAIM;
      this.startAttack(a, 'skill', moving);
      G.projectiles.push(new AimHand(this, a));
      Sfx.play('daForm');
    } else if (id === 'bloodwing') {
      const a = m === 'A' ? BLOODW_2 : m === 'B' ? BLOODW_F : BLOODW;
      this.startAttack(a, 'skill', moving);
      G.projectiles.push(new BloodWingFx(this, a, 1));
      if (a.both) G.projectiles.push(new BloodWingFx(this, a, -1));
      Sfx.play('bwOpen');
    } else if (id === 'sheathe') this.sheathe(slot);
    else if (id === 'millstone') { this.startAttack(MILL_CAST, 'skill', moving); Sfx.play('msCall'); }
  };

  P0.startAttack = function (a, kind, moving) {
    if (a !== ODRAW && a !== ODRAW_L) this.drawGuardT = 0;
    return start0.call(this, a, kind, moving);
  };

  P0.doHit = function (a) {
    if (a.id === 'DEADAIM') return;   // (AimHand fires the rounds)
    if (a === MILL_CAST) { this.millstone(); return; }
    if (a.id === 'BLOODW') {
      this.wingN = 0;
      hit0.call(this, a);
      this.wingAfter(a);
      return;
    }
    hit0.call(this, a);
    if (a === ODRAW || a === ODRAW_L) this.oathFx(a);
    if (a.id === 'SHEATHE') this.drawFx(a);
  };

  // Dead Aim: the shots follow the cursor
  P0.updateAttack = function (dt) {
    const a = this.atk;
    if (this.state === 'attack' && a && a.id === 'DEADAIM') this.atkAng = turnToward(this.atkAng, this.aim, 9 * dt);
    return upd0.call(this, dt);
  };

  P0.strike = function (e, dmg, a, isSkill) {
    if (a.id === 'ODRAW' && this.drawAns && !a.echo) dmg *= ODRAW.answer / ODRAW.mult;
    // Feathers: a heavy attack on something they stick in bursts them
    const fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id);
    const r = strike0.call(this, e, dmg, a, isSkill);
    if (r && a.id === 'BLOODW') this.wingN = (this.wingN || 0) + 1;
    if (r && a.id === 'ODRAW' && (this.drawAns || (this.ctrOf === e && e === G.boss)) && mutOf('odraw') === 'A' && !this.oathAgain) {
      this.oathAgain = true; this.cd.odraw = 0;
      FX.text(this.x, this.y, 'READY AGAIN', BSK.gold, 13, 120);
    }
    if (r && fin && e.featherN > 0 && e.featherT > G.simTime && !a.echo) this.featherBurst(e);
    return r;
  };

  // Oathless Draw answering a hit; Standing Sheath taking one
  P0.takeHit = function (dmg, src, opts = {}) {
    if (!this.dead && this.drawGuardT > G.simTime && this.state === 'attack' && this.atk && this.atk.id === 'ODRAW' && !opts.hazard && !opts.mech && dmg > 0) {
      this.drawGuardT = 0; this.drawAns = true;
      this.iframes = Math.max(this.iframes || 0, 0.45);
      G.slowT = Math.max(G.slowT || 0, 0.35);
      FX.ring(this.x, this.y, 10, 110, BSK.gold, 0.35, 6);
      FX.ring(this.x, this.y, 4, 60, '#ffffff', 0.2, 4);
      FX.text(this.x, this.y, 'STOPPED', BSK.gold, 15, 130);
      this.gainAuth(AUTH.counter);
      Sfx.play('odAnswer');
      return 'dodge';
    }
    if (this.skSh && verIs('sheathe', 'B') && dmg > 0 && !opts.hazard && !this.dead && !(this.iframes > 0) && !(this.dashI > 0) && this.state !== 'dash') {
      const S = this.skSh, r = take0.call(this, dmg * VER.standSh.k, src, opts);
      if (r === 'hit' && S === this.skSh) { S.add = Math.min(VER.standSh.most, S.add + VER.standSh.add); FX.ring(this.x, this.y, 6, 50, BSK.petal[1], 0.3, 4); Sfx.play('shStand'); }
      return r;
    }
    return take0.call(this, dmg, src, opts);
  };

  // ------------------------------------------------------------ Oathless Draw
  // the line it cut: gold light along it, a slow seam of shade, and the click of the sheathe as he stops
  P0.oathFx = function (a) {
    const f = this.oathFrom || this, ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang), L = Math.max(80, dist(f, this)) + 60;
    const C = bskCols('vael'), mx = f.x + c * L * 0.5, my = f.y + n * L * 0.5, sa = Math.atan2(n * TILT, c);
    const job = bskJob();
    if (job === 'gloam') bskBurnCut(mx, my, 40, sa, L * 1.05, { w: this.drawAns ? 7 : 5, life: 0.42, hot: this.drawAns ? 1.3 : 1 });
    else {
      FX.cut(mx, my, 40, sa, L * 1.05, this.drawAns ? 7 : 5, { c: C[2], dark: C[0], life: 0.42 });
      FX.cut(mx, my, 40, sa, L * 0.95, 2, { c: this.drawAns ? BSK.gold : C[3], dark: C[1], life: 0.6 });
    }
    if (job === 'gloam') {
      // (the sword itself burns: see oathBlade.) The cut down the line is a seam of black fire in the air, at the
      // height it was cut, lit from where he drew to where he stopped
      for (let i = 0; i < 16; i++) { const d = (i + 0.5) / 16 * L; FX.bit(f.x + c * d + rand(-6, 6), f.y + n * d + rand(-4, 4), { z: rand(36, 60), vx: c * rand(20, 80), vy: n * rand(20, 80), vz: rand(30, 90), grav: -20, drag: 2, life: rand(0.4, 0.8), cols: ['#b898ff', '#7040e0', '#1c0b44'] }); }
    } else if (job === 'mourn') {
      // pale wisps run down the line after him, a grave thread hangs along it, and a reaping crescent closes the end
      for (let i = 0; i < 6; i++) bskDrift(f.x + rand(-10, 10), f.y + rand(-6, 6), 30 + rand(0, 24), this.x + c * 40, this.y + n * 40, 40 + rand(-10, 10), { life: rand(0.45, 0.7), len: 0.5, delay: i * 0.03 });
      FX.cut(mx, my, 36, sa, L * 1.02, 1, { c: '#f6f0ff', dark: '#4a3a6a', life: 0.95 });
      FX.cut(this.x + c * 30, this.y + n * 30, 44, sa + 1.25, 110, this.drawAns ? 6 : 4, { c: '#f6f0ff', dark: '#4a3a6a', life: 0.38 });
      for (let i = 0; i < 4; i++) { const d = (i + 0.5) / 4 * L; bskBreath(f.x + c * d, f.y + n * d, 30, 2, { delay: 0.2 }); }
    } else for (let i = 0; i < 7; i++) { const d = (i + 0.5) / 7 * L; FX.flame(f.x + c * d + rand(-10, 10), f.y + n * d + rand(-6, 6), { h: rand(18, 34), w: 7, life: rand(0.3, 0.5), kind: 'dusk' }); }
    FX.bitBurst(this.x, this.y, 40, 14, { speed: 220, up: 160, life: 0.6, cols: [C[3], C[2], C[1]] });
    if (this.drawAns) { FX.ring(this.x, this.y, 10, 120, BSK.gold, 0.4, 6); Cam.shake(9, 0.25); }
    Sfx.play('odDraw', this.drawAns ? 1.3 : 1);
    verLater(0.32, () => { if (!this.dead) { Sfx.play('odClick'); FX.ring(this.x, this.y, 4, 30, BSK.gold, 0.18, 2); } });
    // Vael's shadow draws back down the same line from its far end
    const w = bskShadow('vael');
    if (w) {
      const lane = Shape.lane(f.x, f.y, ang, L + 200, 120), tg = bskFoes().filter(e => Shape.hits(lane, e)).sort((p, q) => dist(f, q) - dist(f, p))[0];
      if (tg) bskJoin(w, tg, tg.x + c * (tg.r + 150), tg.y + n * (tg.r + 150), 'draw');
    }
  };

  // ------------------------------------------------------------ Dead Aim
  // one round from the shadow hand. a: the attack it belongs to; o: { ang, mult, stagger, kb, pierce, part }
  P0.aimShot = function (from, o) {
    G.projectiles.push(new AimRound(this, from, o));
    const c = Math.cos(o.ang), n = Math.sin(o.ang), C = bskCols('rourke');
    const job = bskJob(), mx = from.x + c * 10, my = from.y + n * 10;
    if (job === 'gloam') {
      // the shot leaves the barrel as black fire
      FX.spark(mx, my, { z: from.u, life: 0.07, size: o.pierce ? 24 : 14, color: C[3], drag: 0 });
      FX.burst(mx, my, 6, C[2], { ang: o.ang, spread: 0.35, speed: 380, z: from.u, life: 0.14, size: 5 });
      bskFire(mx + c * 6, my + n * 6, o.pierce ? 30 : 18, o.pierce ? 7 : 5, 0.28, from.u - 10);
    } else if (job === 'mourn') {
      // no flash: a cold breath out of the barrel
      FX.spark(mx, my, { z: from.u, life: 0.06, size: o.pierce ? 20 : 11, color: '#ffffff', drag: 0 });
      bskBreath(mx + c * 8, my + n * 8, from.u, o.pierce ? 9 : 5, { dr: rand(22, 38), life: rand(0.4, 0.6) });
    } else {
      FX.spark(mx, my, { z: from.u, life: 0.07, size: o.pierce ? 26 : 16, color: BSK.muzzle[0], drag: 0 });
      FX.burst(mx, my, 5, BSK.muzzle[1], { ang: o.ang, spread: 0.35, speed: 380, z: from.u, life: 0.14, size: 5 });
      for (let i = 0; i < 3; i++) FX.smoke(from.x + c * (12 + i * 5), from.y + n * (12 + i * 5), 'rgba(150,160,170,0.35)', { z: from.u, spread: 3, up: 30, size: 7, life: 0.7 });
    }
    FX.bitBurst(from.x, from.y, from.u, 4, { ang: o.ang + Math.PI, spread: 0.6, speed: 120, up: 80, life: 0.4, cols: [C[3], C[2], C[1]] });
    Sfx.play(o.pierce ? 'daRound' : 'daShot', o.last ? 1.2 : 1);
    Cam.shake(o.pierce ? 8 : o.last ? 5 : 3, 0.12);
  };

  // ------------------------------------------------------------ Blood Wing
  // after the sweep: health for what it hit, a step back on the wing (not with both), and the feathers
  P0.wingAfter = function (a) {
    const n = this.wingN || 0;
    if (n && !this.dead) {
      const k = Math.min(BLOODW.most, BLOODW.heal * n), h = Math.round(this.maxHp * k);
      if (h > 0 && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + h); FX.text(this.x, this.y, '+' + h, '#8fe6a8', 13, 100); }
    }
    if (!a.both) this.wingBack = { t: 0, ang: this.atkAng + Math.PI };
    if (a.feathers) this.throwFeathers();
    Sfx.play('bwSweep', a.both ? 0.8 : 1);
  };
  P0.throwFeathers = function () {
    const V = VER.feather;
    for (let i = 0; i < V.n; i++) {
      const q = this.atkAng + (i / (V.n - 1) - 0.5) * V.span;
      G.projectiles.push(new WingFeather(this, q, i * 0.02));
    }
    Sfx.play('bwFeathers');
  };
  P0.featherBurst = function (e) {
    const n = e.featherN, C = bskCols('eschar');
    e.featherN = 0;
    for (let i = 0; i < n; i++) {
      verLater(i * 0.05, () => {
        if (e.dead || this.dead) return;
        this.strike(e, this.atkP * VER.feather.mult * this.skillP, { id: 'BWFEATHER', echo: true, stagger: 3, kb: 0.001, tier: 2 }, true);
        FX.bitBurst(e.x, e.y, (e.z || 0) + 30, 8, { speed: 240, up: 200, life: 0.5, cols: [C[3], C[2], C[1]] });
        FX.ring(e.x, e.y, 4, 40 + e.r, C[2], 0.25, 3);
        Sfx.play('bwBurst', 0.9 + i * 0.05);
      });
    }
  };

  // ------------------------------------------------------------ Sheathe
  P0.sheathe = function (slot) {
    if (this.state === 'attack') this.endAttack();
    this.skSh = { t: 0, add: 0, full: false, slot, rang: false };
    this.state = 'move'; this.gest = { id: 'skSheathe', t: 0.3 };
    const C = bskCols('chiyo');
    shadeBurst(this.x, this.y, 8, 40, 14);
    FX.bitBurst(this.x, this.y, 44, 10, { speed: 120, up: 90, life: 0.5, cols: [C[3], C[2], C[1]] });
    Sfx.play('shSheathe');
    G.projectiles.push(new SheatheFx(this));
  };
  P0.unsheathe = function () { this.skSh = null; };
  // the draw: one cut, harder the longer he waited (and Standing Sheath's hits)
  P0.sheatheDraw = function (full) {
    const S = this.skSh;
    if (!S) return;
    const k = full || S.full ? 1 : clamp(S.t / SHEATHE.wait, 0, 1);
    this.skSh = null;
    this.drawK = k;
    const a = { ...SHEATHE_A, mult: SHEATHE.lo + (SHEATHE.hi - SHEATHE.lo) * k + S.add, full: k >= 1 };
    this.state = 'move';
    this.startAttack(a, 'skill', true);
    Sfx.play('shDraw', k >= 1 ? 1.25 : 1);
    if (k >= 1) { G.slowT = Math.max(G.slowT || 0, 0.25); FX.text(this.x, this.y, 'FULL DRAW', BSK.petal[1], 14, 120); }
    // Chiyo's shadow draws through the same enemy from its other side
    const w = bskShadow('chiyo');
    if (w) {
      const tg = bskFoes().filter(e => dist(this, e) < SHEATHE.range + e.r + 80).sort((p, q) => dist(this, p) - dist(this, q))[0];
      if (tg) { const g = angTo(this, tg); bskJoin(w, tg, tg.x + Math.cos(g) * (tg.r + 90), tg.y + Math.sin(g) * (tg.r + 90), 'first'); }
    }
  };
  P0.drawFx = function (a) {
    const C = bskCols('chiyo'), ang = this.atkAng, full = a.full, job = bskJob();
    // the draw's arc: black fire springs up across it (Gloamblade), or pale breath sweeps across it (Mourncaller)
    if (job === 'gloam') for (let i = 0; i < (full ? 9 : 6); i++) { const q = ang + (i / ((full ? 9 : 6) - 1) - 0.5) * a.span, d = a.range * rand(0.55, 0.85), x = this.x + Math.cos(q) * d, y = this.y + Math.sin(q) * d; verLater(i * 0.018, () => bskFire(x, y, rand(30, 48) * (full ? 1.3 : 1), rand(6, 8), rand(0.35, 0.5))); }
    if (job === 'mourn') {
      const q0 = ang - a.span / 2, q1 = ang + a.span / 2, r = a.range * 0.7;
      for (let i = 0; i < (full ? 8 : 5); i++) bskDrift(this.x + Math.cos(q0) * r, this.y + Math.sin(q0) * r, 40 + rand(-10, 10), this.x + Math.cos(q1) * r, this.y + Math.sin(q1) * r, 40 + rand(-10, 10), { life: rand(0.4, 0.6), len: 0.6, wave: 8, delay: i * 0.02 });
      for (let i = 0; i < 4; i++) { const q = ang + (i / 3 - 0.5) * a.span; bskBreath(this.x + Math.cos(q) * r, this.y + Math.sin(q) * r, 36, full ? 3 : 2); }
    }
    for (let i = 0; i < (full ? 9 : 5); i++) {
      const q = ang + rand(-0.6, 0.6), d = rand(60, a.range), x = this.x + Math.cos(q) * d, y = this.y + Math.sin(q) * d;
      FX.cut(x, y, rand(20, 60), rand(-0.5, 0.5) + Math.atan2(Math.sin(ang + Math.PI / 2) * TILT, Math.cos(ang + Math.PI / 2)), rand(40, 90), full ? 3 : 2, { c: C[3], dark: C[0], life: rand(0.2, 0.35) });
    }
    for (let i = 0; i < (full ? 26 : 14); i++) {
      const q = ang + rand(-0.8, 0.8), d = rand(30, a.range);
      FX.bit(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, { z: rand(20, 70), vx: Math.cos(q) * rand(40, 160), vy: Math.sin(q) * rand(40, 160), vz: rand(20, 90), grav: 60, drag: 2, life: rand(0.6, 1.2), cols: bskJob() ? [C[3], C[2], C[1]] : BSK.petal });
    }
    if (full) { FX.ring(this.x, this.y, 10, a.range, C[2], 0.35, 5); Cam.shake(10, 0.25); }
    // Blossom: the cut hangs where it was, and opens again
    if (verIs('sheathe', 'A')) {
      const x = this.x, y = this.y, dmg = this.atkP * a.mult * this.skillP * VER.blossom.k;
      G.projectiles.push(new HangingCut(x, y, ang, a, VER.blossom.delay));
      verLater(VER.blossom.delay, () => {
        if (this.dead) return;
        const shape = Shape.cone(x, y, ang, a.span, a.range);
        let first = null;
        for (const e of bskFoes()) if (Shape.hits(shape, e) && this.strike(e, dmg, { ...a, id: 'SHEATHE2', echo: true }, true)) first = first || e;
        if (first) feel(3, first);
        this.blossomFx(x, y, ang, a);
      });
    }
  };
  P0.blossomFx = function (x, y, ang, a) {
    const C = bskCols('chiyo');
    for (let i = 0; i < 6; i++) { const q = ang + (i / 5 - 0.5) * a.span, d = rand(80, a.range); FX.cut(x + Math.cos(q) * d, y + Math.sin(q) * d, 40, rand(TAU), 70, 3, { c: C[3], dark: C[1], life: 0.3 }); }
    for (let i = 0; i < 18; i++) { const q = ang + rand(-0.8, 0.8), d = rand(40, a.range); FX.bit(x + Math.cos(q) * d, y + Math.sin(q) * d, { z: rand(20, 60), vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(40, 120), grav: 50, drag: 2, life: rand(0.7, 1.3), cols: bskJob() ? [C[3], C[2], C[1]] : BSK.petal }); }
    if (bskJob() === 'gloam') for (let i = 0; i < 5; i++) { const q = ang + (i / 4 - 0.5) * a.span, d = a.range * 0.7; bskFire(x + Math.cos(q) * d, y + Math.sin(q) * d, rand(26, 40), 6, 0.4); }
    if (bskJob() === 'mourn') for (let i = 0; i < 5; i++) { const q = ang + (i / 4 - 0.5) * a.span, d = a.range * 0.7; bskBreath(x + Math.cos(q) * d, y + Math.sin(q) * d, 36, 2); }
    Sfx.play('shBlossom');
  };
  // a press of light or heavy while sheathed draws
  P0.tryAct = function (type, mx, my, moving, slot) {
    if (this.skSh && (type === 'light' || type === 'smash') && this.state === 'move' && this.canAct(type)) { this.sheatheDraw(false); return true; }
    return act0.call(this, type, mx, my, moving, slot);
  };
  P0.moveMult = function () { const k = mm0.call(this); return this.skSh && this.state === 'move' ? k * SHEATHE.moveK : k; };
  // a perfect dodge while sheathed: the full draw, as soon as he is out of the dash
  P0.gearDodge = function (src) { dodge0.call(this, src); if (this.skSh) { this.skSh.full = true; FX.ring(this.x, this.y, 8, 70, BSK.petal[1], 0.3, 4); } };

  P0.update = function (dt) {
    const S = this.skSh;
    if (S) {
      if (this.dead || ['knock', 'pair', 'dead'].includes(this.state) || this.wrap || G.lockInput) this.skSh = null;
      else {
        S.t += dt;
        if (this.state === 'move') {
          if (!this.gest || this.gest.id === 'skSheathe') this.gest = { id: 'skSheathe', t: 0.2 };
          if (S.full || S.t >= SHEATHE.wait) this.sheatheDraw(S.full);
        }
        if (!S.rang && S.t >= SHEATHE.wait * 0.97) { S.rang = true; Sfx.play('shReady'); }
      }
    }
    // the blade: gone into the dark while sheathed, out again as he draws
    const want = this.skSh ? 1 : 0;
    this.skSheath = chase(this.skSheath || 0, want, want ? 7 : 28, dt);
    if (this.skSheath < 0.01) this.skSheath = 0;
    // Blood Wing: carried back a step on the wing
    const B = this.wingBack;
    if (B) {
      B.t += dt;
      const T = 0.24, k = 1 - B.t / T;
      if (k <= 0 || this.dead || this.state === 'knock') this.wingBack = null;
      else { const v = BLOODW.back * 2 / T * k; this.x += Math.cos(B.ang) * v * dt; this.y += Math.sin(B.ang) * v * dt; keepInRoom(this); }
    }
    const r = up0.call(this, dt);
    this.oathBlade(dt);
    return r;
  };
  // (and its cut down the line is not Severance's wall of fire: the plain cut, with the violet seam oathFx lays)
  const show1 = Echo.prototype.show;
  Echo.prototype.show = function (main) {
    if (!(JOB.on === 'gloam' && this.a && this.a.id === 'ODRAW')) return show1.call(this, main);
    // violet cuts flashing down the lane, nothing left burning on the floor
    const sh = this.shape, c = Math.cos(sh.ang), n = Math.sin(sh.ang), sa = Math.atan2(n * TILT, c), m = Math.max(4, Math.round(sh.len / 70));
    Sfx.play(main ? 'severCut' : 'echo');
    if (sh.k !== 'lane') return;
    for (let i = 0; i < m; i++) {
      const d = (i + 0.5) / m * sh.len, off = (i % 2 ? 1 : -1) * sh.w * 0.16;
      bskBurnCut(sh.x + c * d - n * off, sh.y + n * d + c * off, 30 + (i % 3) * 12, sa + (i % 2 ? 0.5 : -0.5), sh.w * 1.7, { w: 5, life: 0.22 + i * 0.015 });
    }
    bskBurnCut(sh.x + c * sh.len / 2, sh.y + n * sh.len / 2, 36, sa, sh.len * 1.05, { w: 6, life: 0.3 });
  };
  // Gloamblade's Oathless Draw: the sword is engulfed in black fire as he draws (the same shadow blade Kindled forms,
  // jobs/look.js), burns through the cut, and burns off after it; embers tear off it as it goes
  P0.oathBlade = function (dt) {
    const F = this.odFire;
    if (!F) return;
    F.t += dt;
    const on = this.state === 'attack' && this.atk && this.atk.id === 'ODRAW' && !this.dead;
    if (on) F.end = F.t;
    const k = smooth(clamp(F.t / 0.1, 0, 1)) * (1 - smooth(clamp((F.t - F.end) / 0.5, 0, 1)));
    if (k <= 0 && !on) { this.odFire = null; window.JOB_SHADE = 0; return; }
    window.JOB_SHADE = k * (this.drawAns ? 1 : 0.85);
    if (Math.random() < dt * 60 * k) {
      const d = rand(10, 46), x = this.x + Math.cos(this.atkAng) * d, y = this.y + Math.sin(this.atkAng) * d;
      FX.bit(x, y, { z: rand(36, 62), vx: -Math.cos(this.atkAng) * rand(40, 140), vy: -Math.sin(this.atkAng) * rand(40, 140), vz: rand(40, 110), grav: -30, drag: 2, life: rand(0.3, 0.6), cols: ['#b898ff', '#7040e0', '#1c0b44'] });
    }
  };

  // ------------------------------------------------------------ Millstone
  P0.millstone = function () {
    const w = bskShadow('serpent'), m = mutOf('millstone');
    G.projectiles.push(new MillRing(this, w ? MILL.wider : 1, m));
    FX.crack(this.x, this.y, 60);
    FX.dust(this.x, this.y, 12, null, { speed: 200, size: 8, up: 80 });
    Sfx.play('msRise');
    Cam.shake(5, 0.2);
    if (w) { const tg = enemyNear(this); if (tg && dist(this, tg) < 420) bskJoin(w, tg, this.x - Math.cos(this.thU) * 80, this.y - Math.sin(this.thU) * 80, 'wheel'); }
  };

  // Dead Aim's One Round wears down the part it hits much more
  const wear0 = wearPart;
  wearPart = function (b, name, v) {
    const P = G.player;
    if (P && P.roundPart) v *= VER.round.part;
    wear0(b, name, v);
  };
}

// ---------------------------------------------------------------- Oathless Draw: nothing more (the attack is a through-cut)

// ---------------------------------------------------------------- Dead Aim

// The shadow hand's pistol, from the moment it forms to the last shot, and its rounds.
class AimHand {
  constructor(p, a) {
    Object.assign(this, { p, a, t: 0, x: p.x, y: p.y, z: 0, dead: false, n: 0, kick: 0, form: 0, team: 'none' });
    this.times = a.fan || a.one ? [a.wind] : [0, 1, 2].map(i => a.wind + i * a.gap);
  }
  hand() {
    const P = this.p, J = P.rig && P.rig.J;
    if (J) return hunterHandL(J);
    return { x: P.x + Math.cos(P.atkAng) * 20, y: P.y + Math.sin(P.atkAng) * 20, u: 60 };
  }
  update(dt) {
    const P = this.p, a = this.a;
    this.t += dt; this.x = P.x; this.y = P.y + 2;
    this.form = clamp(this.t / 0.1, 0, 1);
    this.kick = Math.max(0, this.kick - dt * 7);
    if (P.dead || P.state !== 'attack' || P.atk !== a) { this.vanish(); return; }
    // its shade burning off it
    if (Math.random() < dt * 30) { const h = this.hand(); FX.bit(h.x + rand(-4, 4), h.y + rand(-3, 3), { z: h.u + rand(0, 6), vx: 0, vy: 0, vz: rand(30, 60), grav: 0, life: 0.3, cols: bskCols('rourke').slice().reverse() }); }
    // the Gloamblade's pistol burns; the Mourncaller's breathes cold
    if (bskJob() === 'gloam' && Math.random() < dt * 14) { const h = this.hand(); bskFire(h.x + rand(-3, 3), h.y + rand(-2, 2), rand(10, 16), 3.5, 0.22, h.u - 4); }
    if (bskJob() === 'mourn' && Math.random() < dt * 9) { const h = this.hand(); bskBreath(h.x, h.y, h.u, 1, { dr: rand(10, 18), life: 0.4 }); }
    // One Round: the charge gathers into the barrel
    if (a.one && this.t < a.wind && Math.random() < dt * 40) {
      const h = this.hand(), C = bskCols('rourke'), q = rand(TAU), d = rand(30, 50);
      FX.spark(h.x + Math.cos(q) * d, h.y + Math.sin(q) * d, { z: h.u + rand(-14, 14), vx: -Math.cos(q) * d * 4, vy: -Math.sin(q) * d * 4, vz: 0, life: 0.22, size: rand(2, 4), color: C[2], drag: 0 });
    }
    while (this.n < this.times.length && this.t >= this.times[this.n]) {
      const h = this.hand(), ang = P.atkAng, i = this.n++;
      if (a.fan) {
        const V = VER.fan;
        for (let k = 0; k < V.n; k++) P.aimShot(h, { ang: ang + (k / (V.n - 1) - 0.5) * V.span, mult: V.mult, stagger: DEADAIM.stagger, kb: DEADAIM.kb });
      } else if (a.one) P.aimShot(h, { ang, mult: VER.round.mult, stagger: 16, kb: 260, pierce: true, part: true, speed: VER.round.speed, reach: VER.round.reach, last: true });
      else { const last = i === 2; P.aimShot(h, { ang, mult: DEADAIM.mult, stagger: last ? DEADAIM.last.stagger : DEADAIM.stagger, kb: last ? DEADAIM.last.kb : DEADAIM.kb, last }); }
      this.kick = a.one ? 1.4 : 1;
    }
    if (this.n >= this.times.length && this.t > this.times[this.times.length - 1] + 0.22) this.vanish();
  }
  vanish() {
    if (this.dead) return;
    this.dead = true;
    const h = this.hand(), C = bskCols('rourke');
    FX.bitBurst(h.x, h.y, h.u, 8, { speed: 90, up: 90, life: 0.45, cols: [C[3], C[2], C[1]] });
  }
  draw(ctx) {
    const P = this.p, h = this.hand(), L = PixLayer.begin(ctx), C = bskPks(bskCols('rourke'));
    const X = scrX(h.x, h.y) * ART_S, Y = scrY(h.x, h.y, h.u) * ART_S;
    // the barrel along the aim, on the screen; the grip hangs below it; a kick lifts the muzzle
    let dx = Math.cos(P.atkAng), dy = Math.sin(P.atkAng) * TILT;
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const up = this.kick * 0.55 * (dx >= 0 ? -1 : 1), cu = Math.cos(up), su = Math.sin(up);
    const ux = dx * cu - dy * su, uy = dx * su + dy * cu;
    let vx = -uy, vy = ux; if (vy < 0) { vx = -vx; vy = -vy; }   // (down the screen: the grip's side)
    const s = this.form, P2 = (u, v) => [X + ux * u * s + vx * v * s, Y + uy * u * s + vy * v * s];
    const barrel = [P2(-1, -1), P2(8, -1), P2(8, 0.6), P2(-1, 0.6)], grip = [P2(-1, 0), P2(2, 0), P2(1, 3.5), P2(-2, 3.5)];
    const grow = pts => { const cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cy = pts.reduce((q, p) => q + p[1], 0) / pts.length; return pts.map(([x, y]) => [x + Math.sign(x - cx), y + Math.sign(y - cy)]); };
    L.poly(grow(barrel), C[0]); L.poly(grow(grip), C[0]);
    L.poly(barrel, C[1]); L.poly(grip, C[1]);
    const [ax, ay] = P2(0, -0.8), [bx, by] = P2(7, -0.8);
    L.line(ax, ay, bx, by, C[2]);
    const [mx, my] = P2(8, -0.2);
    L.dot(Math.round(mx), Math.round(my), C[3]);
    L.end();
  }
}

// A round: a short bright slug with a streak behind it. Hits the first enemy in its way (One Round: all of them).
class AimRound {
  constructor(p, from, o) {
    const sp = o.speed || DEADAIM.speed;
    Object.assign(this, { p, o, x: from.x, y: from.y, z: from.u, sx: from.x, sy: from.y, vx: Math.cos(o.ang) * sp, vy: Math.sin(o.ang) * sp, d: 0, reach: o.reach || DEADAIM.reach, dead: false, team: 'none', hits: new Set() });
    this.atk = { id: 'DEADAIM', stagger: o.stagger, kb: o.kb, tier: o.last ? 3 : 2, ang: o.ang };
    this.dmg = p.atkP * o.mult * p.skillP;
  }
  update(dt) {
    const P = this.p, steps = Math.ceil(Math.hypot(this.vx, this.vy) * dt / 18);
    for (let s = 0; s < steps && !this.dead; s++) {
      this.x += this.vx * dt / steps; this.y += this.vy * dt / steps; this.d += Math.hypot(this.vx, this.vy) * dt / steps;
      for (const e of G.enemies) {
        if (e.dead || e.hidden || e.team === 'ally' || this.hits.has(e) || e.state === 'corpse' || (e.z || 0) > 90 || dist(this, e) > e.r + 6) continue;
        this.hits.add(e);
        P.roundPart = !!this.o.part;
        const r = P.strike(e, this.dmg, this.atk, true);
        P.roundPart = false;
        if (r) feel(this.atk.tier, e);
        this.impact(e);
        if (!this.o.pierce) { this.dead = true; break; }
      }
      if (this.d > this.reach) { this.dead = true; this.spent(); }
    }
    if (!this.dead) { const q = { x: this.x, y: this.y }; keepInRoom(q); if (Math.hypot(q.x - this.x, q.y - this.y) > 1) { this.dead = true; this.spent(); } }
  }
  impact(e) {
    const C = bskCols('rourke'), a = Math.atan2(this.vy, this.vx);
    const job = bskJob();
    FX.burst(e.x, e.y, 6, job ? C[2] : BSK.muzzle[1], { ang: a, spread: 0.6, speed: 300, z: this.z, life: 0.18, size: 5 });
    if (job === 'gloam') bskFire(e.x + rand(-6, 6), e.y + rand(-4, 4), this.o.pierce ? 44 : 30, 7, 0.35, Math.max(0, this.z - 30));
    if (job === 'mourn') { bskBreath(e.x, e.y, this.z, this.o.pierce ? 6 : 3); this.trail(); }
    FX.bitBurst(e.x, e.y, this.z, 8, { ang: a, spread: 0.7, speed: 260, up: 120, life: 0.4, cols: [C[3], C[2], C[1]] });
    Sfx.play('daHit');
  }
  // the Mourncaller's round leaves a ghost of its path, drifting where it flew
  trail() { if (!this.trailed) { this.trailed = true; bskDrift(this.sx, this.sy, this.z, this.x, this.y, this.z, { life: 0.55, len: 0.9, w: 1.6, wave: 2 }); } }
  spent() { if (bskJob() === 'mourn') this.trail(); FX.bitBurst(this.x, this.y, Math.max(4, this.z * 0.5), 4, { speed: 120, up: 100, life: 0.3, cols: ['#e8e0d4', '#8a7a6c'] }); }
  draw(ctx) {
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('rourke')), hot = bskJob() ? C[3] : bskPk(BSK.muzzle[0]);
    const X = scrX(this.x, this.y) * ART_S, Y = scrY(this.x, this.y, this.z) * ART_S, a = Math.atan2(this.vy * TILT, this.vx), c = Math.cos(a), n = Math.sin(a);
    const tail = Math.min(this.d * ART_S * 0.6, this.o.pierce ? 34 : 22);
    L.line(X - c * tail, Y - n * tail, X - c * 6, Y - n * 6, C[1]);
    L.line(X - c * tail * 0.5, Y - n * tail * 0.5, X - c * 2, Y - n * 2, C[2]);
    L.line(X - c * 2, Y - n * 2, X + c * 1, Y + n * 1, hot);
    if (this.o.pierce) { L.line(X - c * 8, Y - n * 8 + 1, X, Y + 1, C[3]); L.line(X - c * 8, Y - n * 8 - 1, X, Y - 1, C[2]); }
    // the Mourncaller's round is a small pale soul, its light wavering
    if (bskJob() === 'mourn') { const r = (this.o.pierce ? 3 : 2) + (Math.floor(this.d / 40) % 2) * 0.6; L.oval(X, Y, r + 1, r + 1, C[1]); L.oval(X, Y, r, r, C[2]); L.dot(Math.round(X), Math.round(Y), C[3]); }
    // its shadow on the floor
    L.dot(Math.round(scrX(this.x, this.y) * ART_S), Math.round(scrY(this.x, this.y, 0) * ART_S), packRGB(0, 0, 0, 90));
    L.end();
  }
}

// ---------------------------------------------------------------- Blood Wing

// The wing: long feathers of shade fanned from his shoulder. It opens at his back on one side, sweeps round in front
// with the cut, and folds away into loose bits. side: 1 his left, -1 his right (Both Wings has one of each).
class BloodWingFx {
  constructor(p, a, side) {
    const T = atkTimes(a);
    Object.assign(this, { p, a, side, t: 0, x: p.x, y: p.y, z: 0, dead: false, team: 'none', T, ang: p.atkAng });
    this.from = a.both ? Math.PI - 0.15 : 1.5; this.to = a.both ? 0.05 : -1.45;
    this.n = 8; this.lens = Array.from({ length: this.n }, (q, i) => 70 + 100 * Math.sin(Math.PI * (0.25 + 0.7 * i / (this.n - 1))));
  }
  get k() { const t = this.t * (this.p.aspd || 1), T = this.T; return { open: smooth(clamp(t / T.w, 0, 1)), sweep: smooth(clamp((t - T.h) / (T.act - T.h + 0.04), 0, 1)), fold: clamp((t - T.act - 0.12) / 0.26, 0, 1) }; }
  update(dt) {
    const P = this.p;
    this.t += dt; this.x = P.x; this.y = P.y - 4;
    if (P.state === 'attack' && P.atk === this.a) this.ang = P.atkAng;
    const K = this.k;
    if (K.fold >= 1 || P.dead || (P.state !== 'attack' && K.sweep < 1)) { this.dead = true; this.scatter(); return; }
    // the Gloamblade's wing burns as it sweeps; the Mourncaller's trails wisps from its torn edge
    const job = bskJob();
    if (job === 'gloam' && K.open > 0.5 && K.fold < 0.6 && Math.random() < dt * (K.sweep > 0 && K.sweep < 1 ? 46 : 14)) { const f = this.feather((Math.random() * this.n) | 0, rand(0.45, 1)); bskFire(f.x, f.y, rand(16, 28), rand(4, 6), rand(0.22, 0.34), Math.max(0, f.z - 14)); }
    if (job === 'mourn' && K.open > 0.5 && K.fold < 0.6 && Math.random() < dt * (K.sweep > 0 && K.sweep < 1 ? 30 : 8)) { const i = (Math.random() * this.n) | 0, f = this.feather(i, 1), g = this.feather(i, 0.6); bskDrift(f.x, f.y, f.z, f.x + (f.x - g.x) * 0.9, f.y + (f.y - g.y) * 0.9, f.z + rand(10, 30), { life: rand(0.35, 0.55), w: 1.6 }); }
    if (K.sweep > 0 && K.sweep < 1 && Math.random() < dt * 30) { const f = this.feather(this.n - 1, 0.7 + rand(0.3)); FX.bit(f.x, f.y, { z: f.z, vx: rand(-60, 60), vy: rand(-60, 60), vz: rand(-20, 60), grav: 200, life: rand(0.4, 0.8), cols: [bskCols('eschar')[3], bskCols('eschar')[2], bskCols('eschar')[1]] }); }
  }
  // where along feather i, at q (0 root, 1 tip), in the room
  feather(i, q) {
    const P = this.p, K = this.k, s = this.side, sw = lerp(this.from, this.to, K.sweep);
    const yaw = this.ang + s * (sw + (i - (this.n - 1) / 2) * 0.09 * (1 + K.sweep * 0.6));
    const L = this.lens[i] * K.open * (1 - K.fold * 0.8) * (1 + 0.15 * K.sweep), r = L * q;
    const rx = P.x - Math.cos(this.ang) * 6 + Math.cos(this.ang + s * Math.PI / 2) * 7, ry = P.y - Math.sin(this.ang) * 6 + Math.sin(this.ang + s * Math.PI / 2) * 7;
    return { x: rx + Math.cos(yaw) * r, y: ry + Math.sin(yaw) * r, z: 62 + r * (0.12 - 0.3 * K.sweep * q) + Math.sin(q * Math.PI) * 6 };
  }
  scatter() {
    const C = bskCols('eschar');
    for (let i = 0; i < this.n; i += 2) { const f = this.feather(i, 0.8); FX.bitBurst(f.x, f.y, f.z, 4, { speed: 120, up: 80, life: 0.5, cols: [C[3], C[2], C[1]] }); }
  }
  draw(ctx) {
    const K = this.k;
    if (K.open <= 0.02) return;
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('eschar')), gone = K.fold;
    const scr = f => [scrX(f.x, f.y) * ART_S, scrY(f.x, f.y, f.z) * ART_S];
    // the back feathers first, the long front ones over them
    for (let i = 0; i < this.n; i++) {
      const pts = [], back = [];
      for (let j = 0; j <= 6; j++) {
        const q = j / 6, f = this.feather(i, q), g = this.feather(i, Math.min(1, q + 0.05)), [x, y] = scr(f), [x2, y2] = scr(g);
        let nx = -(y2 - y), ny = x2 - x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        // (the Mourncaller's wing is a torn shroud: thinner, ragged strips)
        const w = bskJob() === 'mourn' ? ((1 - q) * 2.6 + 0.5) * (j % 2 ? 0.55 : 1) * (i % 2 ? 0.8 : 1) : (1 - q) * 3.4 + 0.6;
        pts.push([x + nx * w, y + ny * w]); back.unshift([x - nx * w, y - ny * w]);
      }
      const poly = [...pts, ...back];
      if (gone > 0 && i % 2 && gone > 0.4) continue;
      L.poly(poly.map(([x, y], j) => [x + (j < pts.length ? 1 : -1), y + 1]), C[0]);
      L.poly(poly, C[1]);
      const a = scr(this.feather(i, 0.08)), b = scr(this.feather(i, 0.95));
      L.line(a[0], a[1], b[0], b[1], i > this.n / 2 ? C[2] : C[1]);
      const tp = scr(this.feather(i, 1));
      L.dot(Math.round(tp[0]), Math.round(tp[1]), C[3]);
      // the floor shadow of the wing's edge
      if (i === this.n - 1) { const f = this.feather(i, 1), g = this.feather(i, 0.3); L.line(scrX(g.x, g.y) * ART_S, scrY(g.x, g.y, 0) * ART_S, scrX(f.x, f.y) * ART_S, scrY(f.x, f.y, 0) * ART_S, packRGB(0, 0, 0, 80)); }
    }
    L.end();
  }
}

// Feathers: thrown out with the wing, they stick in the first enemy they meet (and burst on a heavy attack there)
class WingFeather {
  constructor(p, ang, delay) {
    Object.assign(this, { p, ang, t: -delay, x: p.x + Math.cos(ang) * 30, y: p.y + Math.sin(ang) * 30, z: 54, d: 0, dead: false, team: 'none', stuck: null, sx: 0, sy: 0, sz: 0 });
  }
  update(dt) {
    this.t += dt;
    if (this.t < 0) return;
    const V = VER.feather;
    if (this.stuck) {
      const e = this.stuck;
      this.x = e.x + this.sx; this.y = e.y + this.sy; this.z = (e.z || 0) + this.sz;
      if (e.dead || !(e.featherN > 0) || e.featherT < G.simTime) { this.dead = true; FX.bitBurst(this.x, this.y, this.z, 4, { speed: 100, up: 80, cols: [bskCols('eschar')[2], bskCols('eschar')[1]] }); }
      return;
    }
    const v = 900 * dt;
    this.x += Math.cos(this.ang) * v; this.y += Math.sin(this.ang) * v; this.d += v; this.z = 54 - this.d * 0.06;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || e.team === 'ally' || e.state === 'corpse' || (e.z || 0) > 90 || dist(this, e) > e.r + 4) continue;
      this.stuck = e; this.sx = this.x - e.x; this.sy = this.y - e.y; this.sz = clamp(this.z - (e.z || 0), 10, 70);
      e.featherN = (e.featherN || 0) + 1; e.featherT = G.simTime + V.life;
      FX.bitBurst(this.x, this.y, this.z, 3, { speed: 80, up: 40, cols: [bskCols('eschar')[3], bskCols('eschar')[2]] });
      Sfx.play('bwStick', 0.9 + Math.random() * 0.2);
      return;
    }
    if (this.d > V.reach) this.dead = true;
  }
  draw(ctx) {
    if (this.t < 0) return;
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('eschar')), X = scrX(this.x, this.y) * ART_S, Y = scrY(this.x, this.y, this.z) * ART_S;
    const a = Math.atan2(Math.sin(this.ang) * TILT, Math.cos(this.ang)), c = Math.cos(a), n = Math.sin(a), len = this.stuck ? 5 : 8;
    L.line(X - c * len, Y - n * len + 1, X, Y + 1, C[0]);
    L.line(X - c * len, Y - n * len, X, Y, C[1]);
    L.line(X - c * len * 0.6, Y - n * len * 0.6 - 1, X - c * len * 0.1, Y - n * len * 0.1 - 1, C[2]);
    L.dot(Math.round(X), Math.round(Y), C[3]);
    L.end();
  }
}

// ---------------------------------------------------------------- Sheathe

// While sheathed: the dark at his hip where the blade went, drawing in; a thin arc on the floor round him that fills
// as the wait goes on, bright when it is full.
class SheatheFx {
  constructor(p) { Object.assign(this, { p, t: 0, x: p.x, y: p.y, z: 0, dead: false, team: 'none', S: p.skSh }); }
  update(dt) {
    const P = this.p;
    this.t += dt; this.x = P.x; this.y = P.y + 1;
    if (P.skSh !== this.S) { this.dead = true; return; }
    const k = clamp(this.S.t / SHEATHE.wait, 0, 1), C = bskCols('chiyo');
    // the Gloamblade's sheath smoulders with black fire; the Mourncaller's breath circles him, faster as he waits
    const job = bskJob();
    if (job === 'gloam' && Math.random() < dt * (8 + 18 * k)) bskFire(P.x + Math.cos(P.thU + 1.7) * 12 + rand(-3, 3), P.y + Math.sin(P.thU + 1.7) * 12 + rand(-2, 2), rand(18, 26 + 18 * k), 5, 0.3, 20);
    if (job === 'mourn' && Math.random() < dt * (9 + 20 * k)) bskBreath(P.x, P.y, 40, 1, { dr: rand(34, 50), speed: rand(3, 5) + 4 * k, w: rand(2, 3), life: rand(0.5, 0.7) });
    if (Math.random() < dt * (8 + 26 * k)) {
      const q = rand(TAU), d = rand(26, 46), hx = P.x + Math.cos(P.thU + 1.7) * 10, hy = P.y + Math.sin(P.thU + 1.7) * 10;
      FX.spark(hx + Math.cos(q) * d, hy + Math.sin(q) * d, { z: 46 + rand(-12, 12), vx: -Math.cos(q) * d * 3, vy: -Math.sin(q) * d * 3, vz: 0, life: 0.3, size: rand(2, 3), color: C[2], drag: 0 });
    }
  }
  draw(ctx) {
    const P = this.p, S = this.S, k = clamp(S.t / SHEATHE.wait, 0, 1), full = S.full || k >= 1;
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('chiyo')), r = 38, n = 40, on = Math.round(n * (S.full ? 1 : k));
    for (let i = 0; i < n; i++) {
      const q = -Math.PI / 2 + i / n * TAU, x = P.x + Math.cos(q) * r, y = P.y + Math.sin(q) * r;
      const col = i < on ? (full && Math.floor(this.t * 12) % 2 ? C[3] : C[2]) : C[0];
      L.dot(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, 0) * ART_S), col);
    }
    if (S.add) for (let i = 0; i < S.add; i++) { const q = P.thU + Math.PI + (i - (S.add - 1) / 2) * 0.35, x = P.x + Math.cos(q) * (r + 7), y = P.y + Math.sin(q) * (r + 7); L.dot(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, 0) * ART_S), C[3]); }
    L.end();
  }
}

// Blossom: the draw's cut, left hanging in the air until it opens again
class HangingCut {
  constructor(x, y, ang, a, life) { Object.assign(this, { x, y, z: 0, ang, a, life, t: 0, dead: false, team: 'none' }); }
  update(dt) { this.t += dt; if (this.t >= this.life) this.dead = true; }
  draw(ctx) {
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('chiyo')), k = this.t / this.life, r = this.a.range * 0.72;
    for (let i = 0; i <= 30; i++) {
      const q = this.ang + (i / 30 - 0.5) * this.a.span, x = this.x + Math.cos(q) * r, y = this.y + Math.sin(q) * r;
      if ((i + Math.floor(this.t * 20)) % 3 === 0 && k < 0.85) continue;
      L.dot(Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, 40) * ART_S), k > 0.8 ? C[3] : C[2]);
    }
    L.end();
  }
}

// ---------------------------------------------------------------- Millstone

// The ring: a long body of coils lying round him, scale on scale, its head chasing its tail. It rises out of the floor,
// turns, cuts every so often, knocks away thrown things that touch it, and sinks again. wide: how much wider.
// mode: '' round him, 'A' Grind (it follows the cursor), 'B' Throw (it ends flung outward)
class MillRing {
  constructor(p, wide, mode) {
    Object.assign(this, { p, wide, mode, t: 0, x: p.x, y: p.y, z: 0, dead: false, team: 'none', rot: p.thU, cut: 0, seen: new Map() });
    this.r = MILL.r * wide; this.w = MILL.w * (wide > 1 ? 1.15 : 1);
  }
  get rise() { return smooth(clamp(this.t / 0.25, 0, 1)) * (1 - smooth(clamp((this.t - MILL.time + 0.25) / 0.25, 0, 1))); }
  update(dt) {
    const P = this.p;
    this.t += dt;
    if (P.dead) { this.dead = true; return; }
    if (this.mode === 'A' && this.t > 0.2) {
      const m = P.aimPt || P, d = dist(this, m), v = Math.min(d, VER.grind.speed * dt);
      if (d > 1) { this.x += (m.x - this.x) / d * v; this.y += (m.y - this.y) / d * v; }
    } else if (this.mode !== 'A') { this.x = P.x; this.y = P.y; }
    this.rot += dt * 3.4;
    // the Gloamblade's coils trail black fire; the Mourncaller's bones shed pale wisps
    const job = bskJob(), rk = this.rise;
    if (job === 'gloam' && rk > 0.5 && Math.random() < dt * 40 * this.wide) { const q = this.rot + rand(TAU * 0.94); bskFire(this.x + Math.cos(q) * this.r, this.y + Math.sin(q) * this.r, rand(26, 44), rand(7, 9), rand(0.26, 0.38), 6); }
    if (job === 'mourn' && rk > 0.5 && Math.random() < dt * 16 * this.wide) { const q = this.rot + rand(TAU * 0.94), x = this.x + Math.cos(q) * this.r, y = this.y + Math.sin(q) * this.r; bskDrift(x, y, 14, x - Math.sin(q) * 40, y + Math.cos(q) * 40, 40, { life: rand(0.4, 0.6), w: 1.6 }); }
    // its cuts, evenly through its time
    const every = MILL.time / MILL.hits;
    while (this.cut < MILL.hits && this.t >= 0.2 + this.cut * every) {
      this.cut++;
      let first = null;
      for (const e of bskFoes()) {
        const d = dist(this, e);
        if (d < this.r - this.w / 2 - e.r || d > this.r + this.w / 2 + e.r) continue;
        if (P.strike(e, P.atkP * MILL.mult * P.skillP, { id: 'MILL', stagger: MILL.stagger, kb: MILL.kb, tier: MILL.tier, ang: angTo(this, e) }, true)) first = first || e;
      }
      if (first) feel(2, first);
      Sfx.play('msGrind', 0.9 + this.cut * 0.04);
      const C = bskCols('serpent');
      for (let i = 0; i < 8; i++) { const q = rand(TAU); FX.bit(this.x + Math.cos(q) * this.r, this.y + Math.sin(q) * this.r, { z: 10, vx: Math.cos(q + 1.6) * 120, vy: Math.sin(q + 1.6) * 120, vz: rand(40, 120), grav: 400, life: 0.4, cols: [C[3], C[2], C[1]] }); }
    }
    // thrown things that touch it are knocked away
    for (const q of G.projectiles) {
      if (q === this || q.dead || q.team === 'ally' || q.team === 'none' || q.team === undefined) continue;
      const was = this.seen.get(q), now = { x: q.x, y: q.y };
      this.seen.set(q, now);
      if (!was || typeof q.x !== 'number') continue;
      const v = Math.hypot(now.x - was.x, now.y - was.y) / Math.max(dt, 1e-3), d = dist(this, q);
      if (v < 160 || (q.r || 0) > 70 || d < this.r - this.w / 2 - 8 || d > this.r + this.w / 2 + 8) continue;
      q.dead = true;
      FX.burst(q.x, q.y, 8, '#ffffff', { speed: 300, z: q.z || 20, life: 0.2, size: 5 });
      FX.ring(q.x, q.y, 4, 30, bskCols('serpent')[3], 0.2, 3);
      Sfx.play('msKnock');
    }
    if (this.t >= MILL.time) {
      this.dead = true;
      if (this.mode === 'B') this.fling();
    }
  }
  // Throw: the ring goes out from where it is as one wide cut
  fling() {
    const P = this.p, T = VER.throwRing;
    P.ringOut({ x: this.x, y: this.y, r: this.r, far: T.far, speed: T.speed, w: 30, tall: 12 }, P.atkP * T.mult * P.skillP, { id: 'MILLTHROW', mult: T.mult, stagger: 14, kb: 300, tier: 3 });
    FX.ring(this.x, this.y, this.r, T.far, bskCols('serpent')[3], 0.4, 8);
    FX.dust(this.x, this.y, 16, null, { speed: 300, size: 9, up: 80 });
    Sfx.play('msThrow'); Cam.shake(8, 0.25);
  }
  draw(ctx) {
    const k = this.rise;
    if (k <= 0) return;
    const L = PixLayer.begin(ctx), C = bskPks(bskCols('serpent')), n = Math.round(30 * this.wide), r = this.r, job = bskJob();
    const MB = bskPks(['#1c1a2a', '#6e6888', '#8c84a8', '#c8c0dc']), GB = bskPks(['#160a2a', '#22103e']);
    const at = (q, z) => [scrX(this.x + Math.cos(q) * r, this.y + Math.sin(q) * r) * ART_S, scrY(this.x + Math.cos(q) * r, this.y + Math.sin(q) * r, z) * ART_S];
    // its shadow under it
    for (let i = 0; i < n * 2; i++) { const q = i / (n * 2) * TAU, [x, y] = at(q, 0); L.row(Math.round(x) - 2, Math.round(y) + 1, 5, packRGB(0, 0, 0, 70)); }
    // the far side first, then the near side over him
    const order = Array.from({ length: n }, (q, i) => i).sort((a, b) => Math.sin(this.rot + a / n * TAU) - Math.sin(this.rot + b / n * TAU));
    for (const i of order) {
      const u = i / n, q = this.rot + u * TAU * 0.94, thin = u < 0.12 ? u / 0.12 : 1;   // (the tail end thins out)
      const z = (6 + 10 * Math.abs(Math.sin(u * TAU * 3 + this.t * 6))) * k, [x, y] = at(q, z), rw = (this.w * ART_S * 0.3 + 1) * thin * k + 1, rh = rw * 0.62;
      if (job === 'mourn') {
        // a vertebra: a small grey bone with gaps between them, a dark joint across it and a spur to each side
        const tx = -Math.sin(q), ty = Math.cos(q) * TILT, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, bw = rw * 0.6, bh = rh * 0.85;
        L.oval(x, y + 1, bw + 1, bh + 1, MB[0]);
        L.oval(x, y, bw, bh, i % 2 ? MB[1] : MB[2]);
        L.line(x - uy * bh, y + ux * bh, x + uy * bh, y - ux * bh, MB[0]);
        L.dot(Math.round(x + ux * (bw + 1.5)), Math.round(y + uy * (bw + 1.5)), MB[2]); L.dot(Math.round(x - ux * (bw + 1.5)), Math.round(y - uy * (bw + 1.5)), MB[2]);
        L.dot(Math.round(x - bw * 0.3), Math.round(y - bh * 0.5), MB[3]);
      } else if (job === 'gloam') {
        // a coil of shade: dark, with a violet sheen along its top, for the black fire to show against
        L.oval(x, y + 1, rw + 1, rh + 1, C[0]);
        L.oval(x, y, rw, rh, i % 2 ? GB[0] : GB[1]);
        L.row(Math.round(x - rw * 0.5), Math.round(y - rh * 0.55), Math.max(1, Math.round(rw * 0.9)), C[1]);
        L.row(Math.round(x - rw * 0.2), Math.round(y - rh * 0.7), Math.max(1, Math.round(rw * 0.4)), C[2]);
      } else {
        L.oval(x, y + 1, rw + 1, rh + 1, C[0]);
        L.oval(x, y, rw, rh, i % 2 ? C[1] : C[2]);
        L.row(Math.round(x - rw * 0.4), Math.round(y - rh * 0.5), Math.max(1, Math.round(rw * 0.6)), C[3]);
      }
    }
    // the head, at the front end, chasing the tail
    const hq = this.rot + TAU * 0.96, [hx, hy] = at(hq, 18 * k), dx = -Math.sin(hq), dy = Math.cos(hq) * TILT;
    L.oval(hx, hy, 5 * k + 1, 3.5 * k + 1, C[0]); L.oval(hx, hy - 1, 4 * k, 3 * k, C[2]);
    if (job === 'mourn') {
      // a snake's skull: two dark sockets with a cold light in them
      const sx = -dy * 1.6, sy = dx * 1.6;
      L.dot(Math.round(hx + dx * 2 + sx), Math.round(hy + dy * 2 + sy - 1), C[0]); L.dot(Math.round(hx + dx * 2 - sx), Math.round(hy + dy * 2 - sy - 1), C[0]);
      L.dot(Math.round(hx + dx * 3), Math.round(hy + dy * 3), C[3]);
    } else L.dot(Math.round(hx + dx * 3), Math.round(hy + dy * 3 - 1), bskPk(job === 'gloam' ? '#f6ecff' : '#e8ff6a'));
    L.end();
  }
}

// ---------------------------------------------------------------- learning them

{
  // a broken part teaches its skill, once (never in a trial)
  const teach = (C, part, flag, id) => {
    const brk0 = C.prototype.breakPart;
    C.prototype.breakPart = function (name) {
      brk0.call(this, name);
      if (G.trial || !(Array.isArray(part) ? part.includes(name) : name === part) || G.save[flag]) return;
      G.save[flag] = true; learned(id, 'LINK SKILL ACQUIRED'); writeSave();
    };
  };
  teach(Vael, 'gauntlet', 'vaelSkill', 'odraw');
  teach(Rourke, ['gunR', 'gunL'], 'rourkeSkill', 'deadaim');
  teach(Eschar, 'crystal', 'escharSkill', 'bloodwing');
  teach(Chiyo, 'guard', 'chiyoSkill', 'sheathe');
  teach(Serpent, 'tail', 'serpentSkill', 'millstone');
}

// ---------------------------------------------------------------- sounds

(() => {
  const { tone, noise, swish, ring, burst, thump, scrape, koto, vary } = Sfx.kit;
  const R = (a, b) => a + Math.random() * (b - a);
  Sfx.add({
    // Oathless Draw: the hand closing on the grip, the draw, the answer, the click back into the sheathe
    odGrip() { burst({ dur: 0.03, f: 2600, q: 4, vol: 0.12 }); tone(220, 200, 0.2, 'triangle', 0.04); },
    odDraw(k = 1) {
      scrape({ dur: 0.16 * k, f0: 2200, f1: 6400, vol: 0.2 });
      swish({ t: 0.04, dur: 0.18, f0: 900, fp: 5200, f1: 1600, q: 2, vol: 0.55 * k });
      ring({ t: 0.05, f: 1760 * vary(0.03), dur: 0.9 * k, vol: 0.06, parts: [1, 2.76, 5.4] });
      thump({ t: 0.05, f0: 140, f1: 50, dur: 0.2, vol: 0.3 });
    },
    odAnswer() { ring({ f: 2637, dur: 1.2, vol: 0.1, parts: [1, 2.01, 3.02] }); ring({ t: 0.04, f: 1318.5, dur: 1, vol: 0.08, parts: [1, 2] }); burst({ dur: 0.06, f: 5200, q: 2, vol: 0.25 }); tone(330, 165, 0.4, 'sine', 0.1); },
    odClick() { burst({ dur: 0.02, f: 3400, q: 6, vol: 0.2 }); burst({ t: 0.05, dur: 0.02, f: 2400, q: 6, vol: 0.14 }); },
    // Dead Aim: the hand taking shape, a shot (crack, boom, tail), the round striking, the charged round
    daForm() { noise(0.25, 300, 1800, 0.06, 1.2, 'bandpass'); burst({ t: 0.08, dur: 0.03, f: 1800, q: 5, vol: 0.16 }); burst({ t: 0.12, dur: 0.02, f: 2600, q: 6, vol: 0.12 }); },
    daShot(k = 1) {
      burst({ dur: 0.03, f: 3800 * vary(0.08), q: 0.8, vol: 0.5 * k });
      thump({ f0: 190 * vary(0.06), f1: 46, dur: 0.22, vol: 0.55 * k });
      burst({ t: 0.01, dur: 0.3, f: 1200, f1: 180, type: 'lowpass', vol: 0.3 * k });
      noise(0.5, 900, 300, 0.05, 0.8, 'lowpass', 0.05);
    },
    daRound() {
      burst({ dur: 0.04, f: 3000, q: 0.7, vol: 0.6 }); thump({ f0: 150, f1: 30, dur: 0.45, vol: 0.85 });
      burst({ t: 0.01, dur: 0.5, f: 900, f1: 120, type: 'lowpass', vol: 0.4 });
      swish({ t: 0.02, dur: 0.3, f0: 2400, fp: 7000, f1: 1600, q: 3, vol: 0.25 });
      ring({ t: 0.05, f: 880, dur: 0.8, vol: 0.04, parts: [1, 1.5] });
    },
    daHit() { burst({ dur: 0.04, f: 1600 * vary(0.1), q: 1.2, vol: 0.22 }); thump({ f0: 110, f1: 60, dur: 0.08, vol: 0.18 }); },
    // Blood Wing: the wing unfurling, its sweep, the feathers thrown, one sticking, one bursting
    bwOpen() { noise(0.3, 400, 2400, 0.1, 0.9, 'bandpass'); for (let i = 0; i < 4; i++) burst({ t: i * 0.04, dur: 0.03, f: R(900, 1800), q: 2, vol: 0.08 }); tone(98, 130, 0.4, 'sine', 0.08); },
    bwSweep(k = 1) { swish({ dur: 0.34, f0: 260, fp: 1300, f1: 300, q: 0.8, vol: 0.75 * k }); noise(0.35, 500, 160, 0.14, 0.7, 'lowpass'); for (let i = 0; i < 5; i++) burst({ t: 0.05 + i * 0.04, dur: 0.03, f: R(700, 1600), q: 2, vol: 0.06 }); },
    bwFeathers() { for (let i = 0; i < 7; i++) swish({ t: i * 0.02, dur: 0.1, f0: 1800, fp: 4800, f1: 2400, q: 3, vol: 0.12, pan: R(-0.6, 0.6) }); },
    bwStick(k = 1) { burst({ dur: 0.025, f: 2200 * k, q: 4, vol: 0.14 }); thump({ f0: 220, f1: 120, dur: 0.05, vol: 0.12 }); },
    bwBurst(k = 1) { burst({ dur: 0.08, f: 1400 * k, q: 1, vol: 0.3 }); thump({ f0: 140, f1: 50, dur: 0.16, vol: 0.35 }); },
    // Sheathe: the blade going into the dark, ready at full, the draw, Blossom opening, a hit taken while sheathed
    shSheathe() { scrape({ dur: 0.3, f0: 5200, f1: 1800, vol: 0.14 }); burst({ t: 0.3, dur: 0.02, f: 3000, q: 6, vol: 0.2 }); noise(0.35, 200, 900, 0.05, 1, 'bandpass'); },
    shReady() { koto(1046.5, 0.07); koto(1568, 0.05, 0.06); },
    shDraw(k = 1) {
      scrape({ dur: 0.1, f0: 1800, f1: 7000, vol: 0.22 * k });
      swish({ t: 0.03, dur: 0.16, f0: 1200, fp: 6400, f1: 2000, q: 2.4, vol: 0.6 * k });
      ring({ t: 0.04, f: 2093 * vary(0.02), dur: 1.1 * k, vol: 0.07 * k, parts: [1, 2.76, 5.4] });
      if (k > 1) { koto(523.3, 0.08, 0.05); koto(784, 0.06, 0.1); thump({ t: 0.04, f0: 130, f1: 40, dur: 0.35, vol: 0.45 }); }
    },
    shBlossom() { for (let i = 0; i < 6; i++) swish({ t: i * 0.03, dur: 0.1, f0: 1600, fp: 5600, f1: 2200, q: 2.6, vol: 0.16, pan: R(-0.5, 0.5) }); koto(1318.5, 0.05, 0.05); },
    shStand() { burst({ dur: 0.04, f: 2600, q: 3, vol: 0.18 }); koto(880, 0.04); },
    // Millstone: the coils coming up, their grind as they turn and cut, a thrown thing knocked off, the throw
    msCall() { tone(80, 60, 0.5, 'sine', 0.12); noise(0.4, 200, 700, 0.08, 1, 'bandpass'); },
    msRise() { thump({ f0: 110, f1: 40, dur: 0.4, vol: 0.5 }); scrape({ t: 0.05, dur: 0.5, f0: 800, f1: 300, vol: 0.12 }); noise(0.6, 300, 1400, 0.08, 1.2, 'bandpass', 0.05); },
    msGrind(k = 1) { scrape({ dur: 0.18, f0: 700 * k, f1: 1600 * k, vol: 0.1 }); burst({ dur: 0.05, f: 600, q: 1.4, vol: 0.14 }); swish({ dur: 0.2, f0: 300, fp: 900, f1: 400, q: 1, vol: 0.2, pan: R(-0.5, 0.5) }); },
    msKnock() { burst({ dur: 0.03, f: 3200, q: 3, vol: 0.25 }); ring({ f: 1900, dur: 0.4, vol: 0.05, parts: [1, 2.4] }); },
    msThrow() { swish({ dur: 0.4, f0: 200, fp: 1100, f1: 260, q: 0.8, vol: 0.7 }); thump({ f0: 120, f1: 36, dur: 0.4, vol: 0.5 }); burst({ dur: 0.4, f: 800, f1: 120, type: 'lowpass', vol: 0.3 }); },
  });
})();

// ---------------------------------------------------------------- icons
Object.assign(ICON_PAL, { a: '#ffd68a', A: '#8a6a2a', f: '#c9ffe8', F: '#3aa890', B: '#ff3048', C: '#6a0a18', i: '#f3a9bd', I: '#8c3f78', D: '#ded2a8', N: '#4e5c30' });
Object.assign(ICONS, {
  odraw: [
    '................', '..............p.', '.............pw.', '............pw..', '...........pw...', '..........pw....', '.........pw.....', '........pw......',
    '.......aa.......', '......aAAa......', '.....VVaa.......', '....VkV.........', '...VkV..........', '..VkV...........', '.VVV............', '................',
  ],
  deadaim: [
    '................', '................', '................', '..kkkkkkkkkkk...', '.kVVVVVVVVVVVkff', '.kVpVVVVVVVVVk.f', '.kkkkkkkkkkkkk..', '....kVVk........',
    '....kVVkk.......', '...kVVk.k.......', '...kVVkk........', '..kVVk..........', '..kkkk..........', '................', '................', '................',
  ],
  bloodwing: [
    '................', '.CCC............', '.CBBCC..........', '..CBBBCC........', '..CBBBBBCC......', '...CBBBBBBCC....', '...CBBwBBBBBCC..', '....CBBwBBBBBBC.',
    '....CBBBwBBBBC..', '.....CBBBwBBC...', '.....CCBBBBC....', '......CCBBC.....', '.......CCC......', '................', '................', '................',
  ],
  sheathe: [
    '................', '.i..............', 'iIi.........i...', '.i.........iIi..', '............i...', '................', '.............yY.', '............yYk.',
    '...........kIk..', '..........kIk...', '.........kIk.....', '........kIk.....', '.......kIk......', '......kIk..i....', '.....kkk..iIi...', '...........i....',
  ].map(r => r.slice(0, 16).padEnd(16, '.')),
  millstone: [
    '.....NNNNNN.....', '...NNDDDDDDNN...', '..NDDNNNNNNDDN..', '.NDNN......NNDN.', '.NDN........NDN.', 'NDN..........NDN', 'NDN..........NDN', 'NDN..........NDN',
    'NDN..........NDN', 'NDN..........NDN', '.NDN........NDN.', '.NDNN......NNDN.', '..NDDNNNN.NDDN..', '...NNDDDDwwNN...', '.....NNNNNyy....', '................',
  ],
});

// The shadow blade's fire (jobs/look.js, the sword engulfed in Oathless Draw and Kindled) on a slash or a cut marked
// shade: the same black body with edges that lick like flame, the same violet rim flickering along the leading
// edge, the hot line down the middle, licks of black flame tearing off the edges and embers rising off it.
{
  const PK = {}, col = c => PK[c] || (PK[c] = (q => packRGB(q[0], q[1], q[2], 255))(cssRGB(c)));
  // a band given as pairs of edge points (screen units), lead edge first: out[i], inn[i]
  const shadeBand = (L, out, inn, tk, seed, hot = 1) => {
    const A = p => [p[0] * ART_S, p[1] * ART_S], N = out.length - 1;
    if (N < 1) return;
    // the edges lick: each point is pushed out from the middle and back as the fire moves along it
    const mid = out.map((p, i) => [(p[0] + inn[i][0]) / 2, (p[1] + inn[i][1]) / 2]);
    const lick = (p, m, i, k) => { const w = 1 + 0.28 * Math.sin(i / N * 13 - tk * 1.7 + seed) + (i % 3 === 1 ? 0.22 * Math.max(0, Math.sin(tk * 1.3 + i + seed)) : 0); return [m[0] + (p[0] - m[0]) * w * k, m[1] + (p[1] - m[1]) * w * k]; };
    const O = out.map((p, i) => A(lick(p, mid[i], i, 1))), I = inn.map((p, i) => A(lick(p, mid[i], i + 5, 0.85))), M = mid.map(A);
    const grow = (P, k) => P.map((p, i) => [M[i][0] + (p[0] - M[i][0]) * k, M[i][1] + (p[1] - M[i][1]) * k + (k > 1 ? 0 : 0)]);
    L.poly([...grow(O, 1.18), ...grow(I, 1.18).reverse()], col('#020106'));
    L.poly([...O, ...[...I].reverse()], col('#0d0520'));
    L.poly([...grow(O, 0.55), ...grow(I, 0.2).reverse()], col('#1c0b44'));
    // the violet rim along the lead edge, a darker one along the other, flickering in and out
    for (let i = 0; i < N; i++) if ((i + Math.floor(tk * 1.5)) % 3) L.line(O[i][0], O[i][1], O[i + 1][0], O[i + 1][1], col('#7040e0'));
    for (let i = 0; i < N; i++) if ((i + Math.floor(tk * 1.5)) % 4 === 0) L.line(I[i][0], I[i][1], I[i + 1][0], I[i + 1][1], col('#3a1a86'));
    // the hot line down the middle
    for (let i = 1; i < N; i++) if ((i + Math.floor(tk * 2)) % 4) { const h = i / N < 0.6 * hot ? '#b898ff' : '#7040e0'; L.line(M[i][0], M[i][1], (M[i][0] + M[i + 1][0]) / 2, (M[i][1] + M[i + 1][1]) / 2, col(h)); }
    // licks of black flame tearing off the edges, up and back, and embers rising
    for (let i = 1; i < N; i += 2) {
      const ph = (tk * 0.5 + i * 0.37 + seed) % 1, E = i % 4 === 1 ? O : I;
      if (ph > 0.7) continue;
      const b = E[i], dx = b[0] - M[i][0], dy = b[1] - M[i][1], dl = Math.hypot(dx, dy) || 1, ex = dx / dl, ey = dy / dl, s = 1.5 + ph * 4;
      const t = [b[0] + ex * s, b[1] + ey * s - s * 0.8 - ph * 3], w = Math.max(1, 2.5 * (1 - ph));
      L.poly([[b[0] - ey * w, b[1] + ex * w], t, [b[0] + ey * w, b[1] - ex * w]], col('#0d0520'));
      L.dot(Math.round(t[0]), Math.round(t[1]), col(ph < 0.35 ? '#7040e0' : '#3a1a86'));
    }
    for (let i = 0; i < 8; i++) {
      const u = (i * 0.37 + tk * 0.07 + seed) % 1, ph = (tk * 0.21 + i * 0.53) % 1, k = Math.min(N, Math.floor(u * N)), E = i % 2 ? O : I;
      if (ph < 0.8) L.dot(Math.round(E[k][0]), Math.round(E[k][1] - 1 - ph * 6), col(ph < 0.35 ? '#3a1a86' : '#1c0b44'));
    }
  };
  window.bskShadeBand = shadeBand;   // (Mirror Veil and Dread Howl draw with it too: jobs/levelskills.js)
  const ds0 = FX.drawSlashes;
  FX.drawSlashes = function (ctx, st) {
    if (!this.slashes.some(s => s.shade) && !this.cuts.some(s => s.shade)) return ds0.call(this, ctx, st);
    const S0 = this.slashes, C0 = this.cuts, sh = S0.filter(s => s.shade), cu = C0.filter(s => s.shade);
    this.slashes = S0.filter(s => !s.shade); this.cuts = C0.filter(s => !s.shade);
    try { ds0.call(this, ctx, st); } finally { this.slashes = S0; this.cuts = C0; }
    const L = PixLayer.begin(ctx), tk = G.time * 14;
    for (const s of sh) {
      // (the slash's own shape, as FX.drawSlashes lays it)
      const o = s.src || s, x0 = o.x, y0 = o.y, z0 = s.z + (s.src ? s.src.z || 0 : 0);
      if (!Depth.in(y0 + 0.5)) continue;
      if (s.src && s.t < s.sweep && s.src.atkAng !== undefined) s.ang = s.src.atkAng;
      const c = Math.cos(s.ang), n = Math.sin(s.ang), tl = Math.abs(s.tilt) > 0.8 ? Math.sign(s.tilt) * lerp(Math.abs(s.tilt), 0.72, n * n) : s.tilt, ct = Math.cos(tl), sn = Math.sin(tl);
      const die = clamp((s.t - s.sweep) / (s.life - s.sweep), 0, 1), head = easeOut(clamp(s.t / s.sweep, 0, 1)), tail = smooth(die) * 0.94;
      if (head - tail < 0.02) continue;
      const P = (f, sd, u) => [scrX(x0 + f * c - sd * n, 0), scrY(0, y0 + f * n + sd * c, Math.max(2, z0 + u))];
      const pt = (p, r) => { const q = lerp(s.a0, s.a1, p), sd = Math.sin(q) * r; return P(Math.cos(q) * r, sd * ct, sd * sn); };
      const span = Math.abs(s.a1 - s.a0), Nn = Math.ceil(10 + span * 8);
      const wide = p => { const k = clamp((p - tail) / Math.max(0.05, head - tail), 0, 1); return s.w * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, k * 0.94 + 0.02), 1.35)), 0.8) * (1 - 0.6 * die); };
      const out = [], inn = [];
      for (let i = 0; i <= Nn; i++) { const p = lerp(tail, head, i / Nn), w = wide(p); out.push(pt(p, s.r)); inn.push(pt(p, s.r - w * 1.15)); }
      shadeBand(L, out, inn, tk, s.seed || 0, 1 - die);
    }
    for (const s of cu) {
      if (!Depth.in(s.y)) continue;
      // (a cut's own shape, as FX.drawSlashes lays it: it opens out from its middle, and thins as it goes)
      const k = s.t / s.life, go = easeOut(Math.min(1, k * 3)), L2 = s.len * 0.4 * go, w = Math.max(0.75 / ART_S, s.w * 1.5 * (1 - smooth(k)));
      const x = scrX(s.x, s.y), y = scrY(s.x, s.y, s.z), ux = Math.cos(s.a), uy = Math.sin(s.a), Nn = Math.max(6, Math.round(L2 / 6));
      const out = [], inn = [];
      for (let i = 0; i <= Nn; i++) { const u = i / Nn * 2 - 1, d = u * L2, h = w * Math.sqrt(1 - u * u * 0.96); out.push([x + ux * d + uy * h, y + uy * d - ux * h]); inn.push([x + ux * d - uy * h, y + uy * d + ux * h]); }
      shadeBand(L, out, inn, tk, s.seed || 0, s.hot * (1 - k));
    }
    L.end();
  };
}
