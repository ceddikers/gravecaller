'use strict';
// Plan 17 step 9, last part: what Ruler's Grasp and Quicksilver do in a fight and how each path draws them (numbers
// and words: data/levelskills.js; their versions' numbers: VER in data/talents.js). Loaded after jobs/levelskills2.js,
// so its hooks wrap the ones there, and it uses jobs/levelskills.js's colours (LSK).
//   Ruler's Grasp  he reaches out with his free hand and what he wants comes up off the floor: a small enemy near the
//                  cursor, or a stone torn out of the floor in front of him. It hangs a moment, held (by blue light;
//                  by the shadow blade's black fire; by pale threads), and he throws it. A: Debris Shield, three stones
//                  circle him first and break enemy shots. B: Reel, he is pulled to it instead and cuts it
//   Quicksilver    a flick of the blade and he is lit: he moves and attacks faster, leaving afterimages, his dashes
//                  come back sooner. A: Overdrive, shorter but harder. B: Clean Run, the first hit in a dash is a
//                  perfect dodge

const GRASP_A = { id: 'GRASP', wind: 0.3, hold: 0.04, active: 0.06, rec: 0.3, moveK: 0.3 };
const REEL_A = { id: 'REEL', wind: VER.reel.time, active: 0.06, rec: 0.3, plant: true };
const QUICK_A = { id: 'QUICK', wind: 0.1, active: 0.04, rec: 0.2, moveK: 0.6 };
const GRASP_HIT = { id: 'GRASPHIT', stagger: GRASP.stagger, kb: 360, tier: 3 };
const STONE_HIT = { id: 'STONEHIT', stagger: 8, kb: 260, tier: 2 };
const REEL_HIT = { id: 'REELHIT', span: 2.2, range: 130, stagger: 14, kb: 280, tier: 3 };
const qsOn = p => p.qsT > G.simTime;

// ---------------------------------------------------------------- poses
{
  // the grasp: the free hand thrown out high toward it, the blade held back; then the hand sweeps it on
  const G0 = pz({ crouch: 8, leanF: -0.1, twist: -0.5, hR: { f: -10, s: 16, u: 50 }, hL: { f: 30, s: -6, u: 92 }, bYaw: 2.6, bPitch: -0.4, k: 2, st: stn(11, -2, 0, 0, [9, -5], [-8, 5]) });
  const S0 = pz({ crouch: 12, leanF: 0.35, twist: 0.6, hR: { f: -6, s: 18, u: 48 }, hL: { f: 36, s: -2, u: 70 }, bYaw: 2.6, bPitch: -0.4, k: 4, st: stn(9, 4, 6, 2, [12, -5], [-9, 5]) });
  // the flick: the blade snapped up and out to the side
  const Q0 = pz({ crouch: 4, leanF: -0.08, twist: 0.5, hR: { f: 10, s: 24, u: 96 }, hL: { f: 6, s: -16, u: 60 }, bYaw: 0.4, bPitch: 1.3, k: 4, st: stn(12.5, 0, -2, 0, [8, -5], [-8, 5]) });
  // (the Mourncaller has no shadow hand: the scythe's hook goes out high for it instead, and whips it on)
  const MG = mod(G0, { hR: { f: 30, s: 10, u: 84 }, hL: { f: 22, s: 0, u: 80 }, bYaw: 0.1, bPitch: 0.7, twist: -0.2 });
  const MS = mod(AP.REAP.S, { leanF: 0.38 });
  const put = job => Object.assign(AP, {
    GRASP: job === 'mourn' ? { G: MG, S: MS, F: mod(AP.REAP.F, { leanF: 0.3 }) } : { G: G0, S: S0, F: mod(S0, { leanF: 0.2 }) },
    REEL: job === 'mourn' ? { G: mod(MG, { leanF: 0.25, crouch: 4 }), S: mod(AP.REAP.F, { leanF: -0.1, twist: -0.4 }), F: AP.REAP.E } : { G: mod(G0, { leanF: 0.25, crouch: 4 }), S: AP.RIPOSTE.S, F: AP.RIPOSTE.F },
    QUICK: { G: AP.L1.G, S: Q0, F: mod(Q0, { crouch: 6 }) },
  });
  put(typeof JOB !== 'undefined' ? JOB.on : null);
  const use0 = jobUse;
  jobUse = function (job) { use0(job); put(job); };
}

// ---------------------------------------------------------------- in a fight
{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, hit0 = P0.doHit, up0 = P0.update, take0 = P0.takeHit, strike0 = P0.strike;

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot];
    if (id !== 'grasp' && id !== 'quick') return use0.call(this, slot, moving);
    // Debris Shield: a second press sends the stones now
    if (id === 'grasp' && this.shield && !this.shield.dead && !this.shield.gone) { this.shield.loose(); return; }
    if (this.skSh) this.unsheathe();
    if (!verPay(this, id)) return;
    if (id === 'grasp') {
      this.grasp = this.graspPick();
      this.startAttack(GRASP_A, 'skill', moving);
      Sfx.play('graspLift');
    } else {
      this.startAttack(QUICK_A, 'skill', moving);
      Sfx.play('quickDraw');
    }
  };

  // what he seizes: a small enemy near the cursor (and near enough him), else a stone at his feet
  P0.graspPick = function () {
    const m = mutOf('grasp'), aim = this.aimPt;
    if (m === 'A') return { stones: true };
    const near = G.enemies.filter(e => verLive(e) && dist(this, e) - (e.r || 0) < (m === 'B' ? VER.reel.far : GRASP.reach) && dist(aim, e) - (e.r || 0) < GRASP.pick && (m === 'B' || hangSmall(e)))
      .sort((a, b) => dist(aim, a) - dist(aim, b))[0];
    if (m === 'B') return { reel: near || null };
    if (near) { G.projectiles.push(new GraspHold(this, { e: near })); return { e: near }; }
    const ang = this.aim, x = this.x + Math.cos(ang) * 54, y = this.y + Math.sin(ang) * 54;
    G.projectiles.push(new GraspHold(this, { stone: true, x, y }));
    return { stone: true };
  };

  P0.doHit = function (a) {
    if (a === GRASP_A) { this.graspGo(); return; }
    if (a === REEL_A) { this.reelCut(); return; }
    if (a === QUICK_A) { this.quickOn(); return; }
    hit0.call(this, a);
  };

  // the throw (or the stones, or the pull)
  P0.graspGo = function () {
    const g = this.grasp || {}, m = mutOf('grasp');
    this.grasp = null;
    if (g.stones) { this.shield = new DebrisShield(this); G.projectiles.push(this.shield); Sfx.play('graspThrow', 0.7); return; }
    if (m === 'B') {
      const e = g.reel, ang = e ? angTo(this, e) : this.aim;
      const d = e ? Math.max(0, dist(this, e) - (e.r || 0) - this.r - 16) : Math.min(VER.reel.far, dist(this, this.aimPt));
      this.reel = { x0: this.x, y0: this.y, x1: this.x + Math.cos(ang) * d, y1: this.y + Math.sin(ang) * d, e, ang };
      this.aim = ang;
      this.startAttack(REEL_A, 'skill', false);
      this.atkAng = ang;
      G.projectiles.push(new GraspTether(this, this.reel));
      Sfx.play('reelPull');
      return;
    }
    const held = G.projectiles.find(q => q instanceof GraspHold && q.p === this && !q.dead && !q.thrown);
    if (held) held.toss(this.aimPt);
    Sfx.play('graspThrow');
  };

  P0.reelCut = function () {
    const R = this.reel; this.reel = null;
    if (!R) return;
    const e = R.e, dmg = this.atkP * VER.reel.mult * this.skillP;
    if (e && !e.dead) {
      this.strike(e, dmg, { ...REEL_HIT, ang: R.ang }, true);
      feel(3, e);
    }
    const C = lskCols(), job = lskJob();
    FX.slash({ src: this, ang: R.ang, z: 38, r: 120, a0: -1.9, a1: 1.6, tilt: 0.2, w: 44, big: true, life: 0.26, sweep: 0.05, cols: C, shade: job === 'gloam' || undefined });
    Sfx.play('slashHeavy');
  };

  // Quicksilver: lit up
  P0.quickOn = function () {
    const m = mutOf('quick'), job = lskJob(), C = lskCols();
    this.qsT = G.simTime + (verIs('quick', 'A') ? VER.overdrive.time : QUICK.time); this.qsMax = this.qsT - G.simTime; this.qsM = verIs('quick', 'A') ? 'A' : m; this.qsClean = verIs('quick', 'B');
    FX.ring(this.x, this.y, 10, 120, C[3], 0.3, 5);
    FX.text(this.x, this.y, 'QUICKSILVER', C[3], 15, 140);
    if (job === 'gloam') shadeBurst(this.x, this.y, 6, 40, 10);
    else if (job === 'mourn') bskBreath(this.x, this.y, 40, 10, { life: 0.5 });
    else FX.bitBurst(this.x, this.y, 40, 24, { speed: 300, up: 260, cols: ['#ffffff', '#d8e8ff', '#8aa4c8'] });
    Sfx.play('quickOn');
  };

  // Overdrive: harder hits while it lasts
  P0.strike = function (e, dmg, a, isSkill) { return strike0.call(this, e, qsOn(this) && this.qsM === 'A' ? dmg * (1 + VER.overdrive.dmg) : dmg, a, isSkill); };

  // Clean Run: the first hit in a dash is a perfect dodge, however late
  P0.takeHit = function (dmg, src, opts = {}) {
    if (qsOn(this) && this.qsClean && this.state === 'dash' && !this.dead && !opts.hazard && this.dashT >= DASH.perfect * this.memPerfectK()) {
      this.qsClean = false;
      this.perfectDodge(src, opts);
      return 'dodge';
    }
    return take0.call(this, dmg, src, opts);
  };

  P0.update = function (dt) {
    up0.call(this, dt);
    // Reel: pulled along the tether, untouchable
    if (this.reel && this.state === 'attack' && this.atk === REEL_A) {
      const R = this.reel, k = smooth(clamp(this.t / REEL_A.wind, 0, 1));
      this.x = lerp(R.x0, R.x1, k); this.y = lerp(R.y0, R.y1, k); this.z = Math.sin(Math.PI * k) * 26;
      this.iframes = Math.max(this.iframes || 0, 0.08);
      this.atkAng = R.ang;
      if (Math.random() < 0.6) this.rig.wantGhost = true;
    } else if (this.reel && !(this.state === 'attack' && this.atk === REEL_A)) this.reel = null;
    if (!qsOn(this)) return;
    // Quicksilver: dash charges come back twice as fast; afterimages as he moves
    this.dashCd -= dt * QUICK.dash;
    const moving = this.state === 'dash' || this.state === 'attack' || Math.hypot(this.mv.x, this.mv.y) > 0;
    if (moving && (this.qsG = (this.qsG || 0) - dt) <= 0) { this.qsG = 0.07; this.rig.wantGhost = true; }
    const job = lskJob();
    if (moving && Math.random() < dt * 14) {
      const x = this.x + rand(-10, 10), y = this.y + rand(-4, 4);
      if (job === 'gloam') FX.bit(x, y, { z: rand(10, 50), vx: 0, vy: 0, vz: rand(40, 90), grav: -20, life: rand(0.3, 0.5), cols: ['#b898ff', '#7040e0', '#1c0b44'] });
      else if (job === 'mourn') bskBreath(x, y, rand(10, 40), 1, { life: 0.4, dr: rand(8, 16) });
      else FX.bit(x, y, { z: rand(10, 60), vx: rand(-30, 30), vy: rand(-30, 30), vz: rand(20, 60), grav: 0, life: rand(0.25, 0.4), cols: ['#ffffff', '#d8e8ff', '#8aa4c8'] });
    }
  };

  // faster while it lasts (moving and attacking: player.js reads haste for both)
  const d0 = Object.getOwnPropertyDescriptor(P0, 'haste');
  Object.defineProperty(P0, 'haste', { configurable: true, get() { return d0.get.call(this) * (qsOn(this) ? 1 + QUICK.speed : 1); } });
}

// While seized, an enemy does nothing of its own: the grasp moves it, lifts it and throws it
for (const K of [Wolf, typeof Monster !== 'undefined' ? Monster : null]) {
  if (!K || !Object.prototype.hasOwnProperty.call(K.prototype, 'update')) continue;
  const u0 = K.prototype.update;
  K.prototype.update = function (dt) { if (this.grasped && !this.dead) { this.kx = this.ky = 0; return; } return u0.call(this, dt); };
}

// on the hunter's buff row
STATUS.you.push({ id: 'quick', kind: 'buff', icon: 'up', col: 'cyan', name: 'QUICKSILVER', get: p => (qsOn(p) ? { left: p.qsT - G.simTime, max: p.qsMax } : null),
  say: p => `You move and attack ${Math.round(QUICK.speed * 100)}% faster and your dash charges come back twice as fast.${p.qsM === 'A' ? ` You deal ${Math.round(VER.overdrive.dmg * 100)}% more damage.` : ''}${p.qsM === 'B' && p.qsClean ? ' The next hit in a dash is a perfect dodge.' : ''}` });

// ---------------------------------------------------------------- the stone
// A stone torn out of the floor: a rough lump, lit on top and dark under, with grit falling off it.
const stoneShape = seed => { const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = 1 + 0.28 * Math.sin(seed + i * 2.3); pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.82]); } return pts; };
function drawStone(L, x, y, z, s, spin, seed) {
  const X = scrX(x, y) * ART_S, Y = scrY(x, y, z) * ART_S, R = s * ART_S, c = Math.cos(spin), n = Math.sin(spin);
  const pts = stoneShape(seed).map(([u, v]) => [X + (u * c - v * n) * R, Y + (u * n + v * c) * R]);
  L.poly(pts, lskPk('#4a4048'));
  L.poly(pts.map(([u, v]) => [lerp(u, X, 0.3), lerp(v, Y - R * 0.2, 0.3)]), lskPk('#7a6c62'));
  L.poly(pts.map(([u, v]) => [lerp(u, X, 0.65), lerp(v, Y - R * 0.45, 0.6)]), lskPk('#b8a894'));
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.line(a[0], a[1], b[0], b[1], lskPk('#1c1820')); }
}

// What he has seized, held up in front of him and then thrown: a small enemy or a stone.
class GraspHold {
  constructor(p, o) {
    Object.assign(this, { p, e: o.e || null, stone: !!o.stone, x: o.e ? o.e.x : o.x, y: o.e ? o.e.y : o.y, z: 0, t: 0, dead: false, team: 'none', job: lskJob(), seed: rand(9), spin: 0, thrown: false, hit: new Set() });
    this.x0 = this.x; this.y0 = this.y;
    if (this.e) { const e = this.e; if (e.kit && e.stop) e.stop(); else { e.move = null; if (e.rig) e.rig.paw = null; } e.state = 'stumble'; e.t = 0; e.react = 3; e.grasped = true; }
    else { FX.crack(this.x, this.y, 26, 1.2); FX.bitBurst(this.x, this.y, 2, 10, { speed: 160, up: 260, life: 0.5, cols: ['#b8a894', '#7a6c62', '#4a4048'] }); Cam.shake(3, 0.1); }
  }
  // where it hangs while he holds it: up off the floor between him and the cursor
  holdAt() { const p = this.p, ang = p.atkAng || p.aim; return { x: lerp(this.x0, p.x + Math.cos(ang) * 70, 0.5), y: lerp(this.y0, p.y + Math.sin(ang) * 70, 0.5), z: 100 }; }
  toss(to) {
    const ang = angTo(this, to);
    this.thrown = true; this.t = 0; this.ang = ang; this.vx = Math.cos(ang) * GRASP.speed; this.vy = Math.sin(ang) * GRASP.speed; this.went = 0;
    if (this.e) this.hit.add(this.e);
  }
  update(dt) {
    const p = this.p, e = this.e, C = lskCols();
    this.t += dt; this.spin += dt * (this.thrown ? 14 : 3);
    if (e && (e.dead || e.state === 'corpse')) { this.dead = true; return; }
    if (!this.thrown) {
      // lifted: it rises and drifts to where he holds it, and hangs there turning
      if (!p || p.dead || p.state !== 'attack' || (p.atk !== GRASP_A)) { this.drop(); return; }
      const h = this.holdAt(), k = smooth(clamp(this.t / GRASP_A.wind, 0, 1));
      this.x = lerp(this.x0, h.x, k); this.y = lerp(this.y0, h.y, k); this.z = h.z * k + Math.sin(this.t * 9) * 3;
      if (e) { e.x = this.x; e.y = this.y; e.z = this.z; e.vx = e.vy = 0; e.kx = e.ky = 0; e.state = 'stumble'; e.t = 0; }
      if (Math.random() < dt * 18) this.held(C);
      return;
    }
    // thrown: straight on, low over the floor, into the first enemy in its way
    const step = GRASP.speed * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.went += step; this.z = Math.max(26, this.z - 160 * dt);
    if (e) { e.x = this.x; e.y = this.y; e.z = this.z; e.kx = e.ky = 0; }
    keepInRoom(this, 4);
    if (Math.random() < 0.7) FX.bit(this.x, this.y, { z: this.z, vx: -this.vx * 0.05, vy: -this.vy * 0.05, vz: rand(-20, 20), grav: 200, life: 0.3, cols: e ? [C[3], C[2]] : ['#b8a894', '#7a6c62'] });
    for (const o of G.enemies) {
      if (this.hit.has(o) || !verLive(o) || dist(this, o) > (o.r || 0) + (this.e ? (e.r || 20) : 18)) continue;
      this.land(o); return;
    }
    if (this.went > GRASP.far) this.land(null);
  }
  held(C) {
    const x = this.x + rand(-14, 14), y = this.y + rand(-6, 6);
    if (this.job === 'gloam') FX.bit(x, y, { z: this.z + rand(-10, 20), vx: 0, vy: 0, vz: rand(30, 80), grav: -10, life: rand(0.3, 0.5), cols: ['#b898ff', '#7040e0', '#1c0b44'] });
    else if (this.job === 'mourn') bskBreath(x, y, this.z, 1, { life: 0.4, dr: rand(8, 16) });
    else FX.bit(x, y, { z: this.z + rand(-10, 10), vx: rand(-40, 40), vy: rand(-20, 20), vz: rand(30, 90), grav: 0, life: rand(0.25, 0.4), cols: [C[3], C[2], C[1]] });
    if (this.stone && Math.random() < 0.4) FX.bit(this.x, this.y, { z: this.z - 8, vx: rand(-20, 20), vy: rand(-10, 10), vz: 0, grav: 500, life: 0.6, cols: ['#7a6c62', '#4a4048'] });
  }
  // it strikes what it hit (and the enemy thrown is hit too); counts as a counter on a boss flashing blue
  land(o) {
    const p = this.p, e = this.e, dmg = p.atkP * GRASP.mult * p.skillP;
    this.dead = true;
    if (o && p && !p.dead) {
      const blue = (o === G.boss || o.isBoss) && bossBlue(o);
      if (blue) { p.ctrAt = G.simTime; p.ctrOf = o; }
      p.strike(o, dmg, { ...GRASP_HIT, ang: this.ang, counter: blue }, true);
      if (blue) FX.text(o.x, o.y, 'COUNTER', '#9fe0ff', 15, (o.r || 40) * 2 + 50);
    }
    if (e && p && !p.dead) { p.strike(e, dmg, { ...GRASP_HIT, ang: this.ang }, true); e.grasped = false; e.z = 0; if (e.land && !e.dead) e.land(); }
    const C = lskCols();
    FX.ring(this.x, this.y, 8, 70, C[2], 0.25, 4);
    FX.bitBurst(this.x, this.y, this.z, 14, { speed: 280, up: 220, cols: this.stone ? ['#b8a894', '#7a6c62', '#4a4048'] : [C[3], C[2], C[1]] });
    if (this.job === 'gloam') shadeBurst(this.x, this.y, 5, 30, 10);
    else if (this.job === 'mourn') bskBreath(this.x, this.y, 30, 6, { life: 0.4 });
    Cam.shake(o ? 7 : 4, 0.2);
    Sfx.play('graspLand');
  }
  drop() { this.dead = true; if (this.e) { this.e.grasped = false; this.e.z = 0; if (this.e.land) this.e.land(); } }
  draw(ctx) {
    const p = this.p, L = PixLayer.begin(ctx), C = lskCols();
    // what holds it: blue light, black fire, or pale threads, from his hand while he holds it
    if (!this.thrown && p && !p.dead) {
      const hx = scrX(p.x + Math.cos(p.atkAng) * 16, p.y) * ART_S, hy = scrY(p.x, p.y + Math.sin(p.atkAng) * 16, 66) * ART_S, ox = scrX(this.x, this.y) * ART_S, oy = scrY(this.x, this.y, this.z) * ART_S;
      if (this.job === 'gloam' && window.bskShadeBand) {
        const nx = -(oy - hy), ny = ox - hx, nl = Math.hypot(nx, ny) || 1, w = 3 / ART_S, A = [], B = [];
        for (let i = 0; i <= 8; i++) { const u = i / 8, wob = Math.sin(u * 9 + G.time * 12) * 2; const x = lerp(hx, ox, u) / ART_S, y = lerp(hy, oy, u) / ART_S; A.push([x + nx / nl * (w + wob / ART_S), y + ny / nl * (w + wob / ART_S)]); B.push([x - nx / nl * w, y - ny / nl * w]); }
        window.bskShadeBand(L, A, B, G.time * 14, 4, 0.7);
      } else if (this.job === 'mourn') {
        for (let j = -1; j <= 1; j++) { let px = hx, py = hy; for (let i = 1; i <= 10; i++) { const u = i / 10, x = lerp(hx, ox, u) + Math.sin(u * 7 + G.time * 6 + j * 2) * 3 * j, y = lerp(hy, oy, u) + j * 2 * Math.sin(u * Math.PI); L.line(px, py, x, y, lskPk(j ? '#c8c0dc' : '#f6f2ff', 200)); px = x; py = y; } }
      } else {
        L.line(hx, hy, ox, oy, lskPk(C[2], 150)); L.line(hx, hy + 1, ox, oy + 1, lskPk(C[1], 110));
        const g = (G.time * 3) % 1; L.dot(Math.round(lerp(hx, ox, g)), Math.round(lerp(hy, oy, g)), lskPk('#ffffff'));
      }
      // a ring round it
      const R = (this.e ? (this.e.r || 20) : 16) * ART_S * 1.2;
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + G.time * 2; if (i % 3) L.dot(Math.round(ox + Math.cos(a) * R), Math.round(oy + Math.sin(a) * R * 0.45 + R * 0.4), lskPk(i % 2 ? C[2] : C[3], 200)); }
    }
    if (this.stone) drawStone(L, this.x, this.y, this.z, 14, this.spin, this.seed);
    L.end();
  }
}

// Debris Shield: three stones circle him, breaking enemy shots, and then fly at the cursor one after another.
class DebrisShield {
  constructor(p) {
    const S = VER.shield;
    Object.assign(this, { p, x: p.x, y: p.y, z: 0, t: 0, dead: false, team: 'none', gone: false, seen: new Map(), job: lskJob() });
    this.stones = Array.from({ length: S.n }, (_, i) => ({ a: i / S.n * TAU, seed: rand(9), spin: 0, out: false, x: p.x, y: p.y, z: 0, went: 0, hit: false }));
    for (const s of this.stones) { FX.crack(p.x + Math.cos(s.a) * 40, p.y + Math.sin(s.a) * 40, 22, 1.2); }
    Cam.shake(4, 0.15);
  }
  loose() {
    if (this.gone) return;
    this.gone = true;
    const p = this.p;
    this.stones.forEach((s, i) => { s.wait = i * 0.12; const ang = angTo(s, p.aimPt); s.vx = Math.cos(ang) * GRASP.speed; s.vy = Math.sin(ang) * GRASP.speed; s.ang = ang; });
    Sfx.play('graspThrow');
  }
  update(dt) {
    const S = VER.shield, p = this.p;
    this.t += dt;
    if (!p || p.dead) { this.dead = true; return; }
    this.x = p.x; this.y = p.y + 1;
    if (!this.gone && this.t >= S.time) this.loose();
    for (const s of this.stones) {
      s.spin += dt * 6;
      if (s.hit) continue;
      if (!this.gone || s.wait > 0) {
        if (this.gone) s.wait -= dt;
        // up from the floor, then round him
        s.a += dt * 3.2;
        const k = smooth(clamp(this.t / 0.3, 0, 1));
        s.x = p.x + Math.cos(s.a) * S.r * k; s.y = p.y + Math.sin(s.a) * S.r * k * 0.9; s.z = 40 * k + Math.sin(this.t * 6 + s.a) * 4;
        if (this.gone && s.wait <= 0) { const ang = angTo(s, p.aimPt); s.vx = Math.cos(ang) * GRASP.speed; s.vy = Math.sin(ang) * GRASP.speed; s.ang = ang; s.out = true; }
        continue;
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.went += GRASP.speed * dt; s.z = Math.max(24, s.z - 100 * dt);
      for (const o of G.enemies) {
        if (!verLive(o) || dist(s, o) > (o.r || 0) + 18) continue;
        p.strike(o, p.atkP * S.mult * p.skillP, { ...STONE_HIT, ang: s.ang }, true);
        this.burst(s); break;
      }
      if (!s.hit && s.went > GRASP.far) this.burst(s);
    }
    // enemy shots that touch a circling stone are broken
    if (!this.gone || this.stones.some(s => !s.out && !s.hit)) {
      for (const q of G.projectiles) {
        if (q === this || q.dead || q.team === 'ally' || q.team === 'none' || q.team === undefined || typeof q.x !== 'number' || (q.r || 0) > 70) continue;
        const was = this.seen.get(q); this.seen.set(q, { x: q.x, y: q.y });
        if (!was || Math.hypot(q.x - was.x, q.y - was.y) / Math.max(dt, 1e-3) < 160) continue;
        const s = this.stones.find(s1 => !s1.out && !s1.hit && Math.hypot(q.x - s1.x, q.y - s1.y) < 30);
        if (!s) continue;
        q.dead = true;
        FX.burst(q.x, q.y, 8, '#ffffff', { speed: 300, z: q.z || 20, life: 0.2, size: 5 });
        Sfx.play('graspLand', 0.5);
      }
    }
    if (this.gone && this.stones.every(s => s.hit)) this.dead = true;
  }
  burst(s) {
    s.hit = true;
    FX.bitBurst(s.x, s.y, s.z, 10, { speed: 240, up: 200, cols: ['#b8a894', '#7a6c62', '#4a4048'] });
    if (this.job === 'gloam') shadeBurst(s.x, s.y, 3, 24, 8); else if (this.job === 'mourn') bskBreath(s.x, s.y, 20, 3, { life: 0.3 });
    Sfx.play('graspLand', 0.7);
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), C = lskCols();
    for (const s of this.stones) {
      if (s.hit) continue;
      // a glow under each while it circles
      if (!s.out) { const X = scrX(s.x, s.y) * ART_S, Y = scrY(s.x, s.y, 0) * ART_S; for (let i = -3; i <= 3; i++) L.dot(Math.round(X + i * 2), Math.round(Y), lskPk(this.job === 'gloam' ? '#3a1a86' : C[1], 140)); }
      drawStone(L, s.x, s.y, s.z, 11, s.spin, s.seed);
    }
    L.end();
  }
}

// Reel: the line he is pulled along
class GraspTether {
  constructor(p, R) { Object.assign(this, { p, R, x: p.x, y: p.y, z: 0, dead: false, team: 'none', job: lskJob(), t: 0 }); }
  update(dt) { this.t += dt; const p = this.p; this.x = p.x; this.y = p.y; if (!p.reel || p.reel !== this.R || p.dead) this.dead = true; }
  draw(ctx) {
    const p = this.p, R = this.R, L = PixLayer.begin(ctx), C = lskCols();
    const tx = R.e ? R.e.x : R.x1, ty = R.e ? R.e.y : R.y1;
    const ax = scrX(p.x, p.y) * ART_S, ay = scrY(p.x, p.y, 40 + p.z) * ART_S, bx = scrX(tx, ty) * ART_S, by = scrY(tx, ty, 40) * ART_S;
    if (this.job === 'gloam' && window.bskShadeBand) {
      const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1, w = 2.5 / ART_S, A = [], B = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8, x = lerp(ax, bx, u) / ART_S, y = lerp(ay, by, u) / ART_S; A.push([x + nx / nl * w, y + ny / nl * w]); B.push([x - nx / nl * w, y - ny / nl * w]); }
      window.bskShadeBand(L, A, B, G.time * 14, 6, 0.7);
    } else {
      const c = this.job === 'mourn' ? ['#f6f2ff', '#c8c0dc'] : [C[3], C[2]];
      L.line(ax, ay, bx, by, lskPk(c[0])); L.line(ax, ay + 1, bx, by + 1, lskPk(c[1], 160));
    }
    L.end();
  }
}

// ---------------------------------------------------------------- sounds
(() => {
  const { tone, noise, swish, ring, burst, thump } = Sfx.kit;
  Sfx.add({
    // Ruler's Grasp: a low hum as it comes up, the floor cracking; a heavy whoosh as it goes; a crunch as it lands
    graspLift() { tone(60, 90, 0.4, 'sine', 0.08); noise(0.35, 200, 900, 0.07, 1.2, 'bandpass'); for (let i = 0; i < 3; i++) burst({ t: 0.05 + i * 0.06, dur: 0.04, f: 700 + Math.random() * 500, q: 3, vol: 0.12 }); },
    graspThrow(k = 1) { swish({ dur: 0.3, f0: 300, fp: 1600, f1: 500, q: 1.4, vol: 0.5 * k }); thump({ f0: 90, f1: 50, dur: 0.15, vol: 0.2 * k }); },
    graspLand(k = 1) { thump({ f0: 130, f1: 40, dur: 0.3, vol: 0.5 * k }); burst({ dur: 0.2, f: 1400, f1: 200, type: 'lowpass', vol: 0.35 * k }); for (let i = 0; i < 4; i++) burst({ t: 0.02 + i * 0.03, dur: 0.03, f: 900 + Math.random() * 1200, q: 3, vol: 0.12 * k }); },
    reelPull() { swish({ dur: 0.25, f0: 500, fp: 3000, f1: 900, q: 2, vol: 0.45 }); ring({ f: 880, dur: 0.3, vol: 0.04, parts: [1, 1.5] }); },
    // Quicksilver: a bright flick, then a rising shimmer
    quickDraw() { swish({ dur: 0.1, f0: 1400, fp: 5000, f1: 2400, q: 3, vol: 0.3 }); },
    quickOn() { ring({ f: 1318, dur: 0.8, vol: 0.06, parts: [1, 2.01, 3] }); tone(660, 1320, 0.35, 'triangle', 0.05); noise(0.4, 3000, 9000, 0.04, 1.4, 'bandpass'); },
  });
})();

// ---------------------------------------------------------------- icons
Object.assign(ICONS, {
  grasp: [
    '..p..p..p..p....', '..p..p..p..p....', '..p..p..p..p....', '..pp.pp.pp.p..p.', '..pppppppppp.pp.', '..ppppppppppppp.', '...pppppppppppp.', '....pppppppppp..',
    '.....pppppppp...', '................', '.....wwwwww.....', '....wwwwwwww....', '...wwwwwwwwww...', '....wwwwwwww....', '......wwww......', '................',
  ],
  quick: [
    '..........wwww..', '.........wwww...', '........wwww....', '.......wwww.....', '......wwwwwwww..', '.....wwwwwwww...', '.........www....', '........www.....',
    '.......www......', '......ww........', '.....ww.........', '....w...........', 'p.p.p...........', '.p.p.p..........', 'p.p.p...........', '................',
  ],
});
