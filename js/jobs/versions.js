'use strict';
// Plan 17 step 5: the two other versions of Gravecall and of every boss skill built so far (docs/plan/17 section 4.3).
// Their numbers and words are VER and MUTS in data/talents.js; the talent that opens them is on the Throne's SKILLS tab.
// Loaded after jobs/hangman.js and jobs/vorn.js, so it can wrap the hooks they added for their skills.

// Something that happens a moment from now (gone with the room, like any projectile).
const verLater = (t, fn) => G.projectiles.push({ team: 'none', dead: false, t: 0, x: 0, y: 0, z: 0, update(dt) { this.t += dt; if (this.t >= t) { this.dead = true; fn(); } }, draw() {} });
const verBig = e => !hangSmall(e);
const verLive = e => !e.dead && !e.hidden && e.team !== 'ally' && e.state !== 'corpse' && (e.z || 0) <= 70;
// what a skill costs, and the bookkeeping every skill does (as in player/kit.js useSkill)
function verPay(p, id) {
  const S = SKILLS[id];
  if (!S || !ownsSkill(G.save, id) || p.cd[id] > 0) return false;
  if (p.mp < p.gearSkill(S.cost) && !p.sunReady()) { Sfx.play('deny'); return false; }
  p.mp -= p.gearSkill(S.cost);
  if (G.run) (G.run.skillN = G.run.skillN || {})[id] = (G.run.skillN[id] || 0) + 1;
  p.cd[id] = S.cd * (1 - (typeof aspectOf === 'function' ? aspectOf('cd') : 0));
  p.bondSkill();
  p.gest = null; p.brakeT = 0; p.skidT = 0;
  return true;
}
// one cut down a line, from (x, y): what it hits, struck once each
function verLane(p, x, y, ang, len, w, dmg, a) {
  const shape = Shape.lane(x, y, ang, len, w);
  let first = null;
  for (const e of [...G.enemies]) if (verLive(e) && Shape.hits(shape, e) && p.strike(e, dmg, a, true)) first = first || e;
  p.strikeRoom(shape, a, true, true);
  if (first) feel(a.tier || 3, first);
  return first;
}

// copies of the skills' own attacks, for the versions that change how they are done
const HEADSMAN_A = { ...HEADSMAN, counter: true, stay: true };
const HEADSMAN_Q = { ...HEADSMAN, wind: 0.3, hold: 0.04, quarter: true, moveK: 0.3 };
const OUTCRY_W = { ...OUTCRY, wide: VER.walk.wide, moveK: VER.walk.moveK };
const OUTBURST = { id: 'OUTCRY', wind: OUTCRY.wind, hold: 0.05, active: 0.08, rec: 0.4, span: VER.burst.span, range: VER.burst.range, mult: VER.burst.mult, stagger: VER.burst.stagger, kb: 420, tier: 4, moveK: 0.001 };
const MOON_E = { id: 'MOONLINE', wind: 0.12, hold: 0.05, active: 0.06, rec: 0.3, span: 0.3, range: 60, mult: MOONLINE.mult, stagger: MOONLINE.stagger, kb: MOONLINE.kb, tier: 3, moveK: 0.6, eclipse: true };

{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, start0 = P0.startAttack, hit0 = P0.doHit, upd0 = P0.updateAttack, rush0 = P0.updateRush, toll0 = P0.toll, trap0 = P0.throwTrap, gal0 = P0.throwGallows, strike0 = P0.strike;

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot], m = id ? mutOf(id) : '';
    // Double Back: the free second lunge, straight back
    if (id === 'lunge' && m === 'A' && this.backT > G.simTime && ['move', 'attack'].includes(this.state)) {
      this.backT = 0; this.backing = true;
      this.state = 'rush'; this.t = 0; this.atkAng = this.backAng;
      this.rushSet = new Set(); this.dashI = LUNGE.dur + LUNGE.after;
      Sfx.play('dash'); Sfx.play('ashRun');
      return;
    }
    if (id === 'outcry' && m) {
      if (!verPay(this, id)) return;
      if (m === 'A') { this.startAttack(OUTCRY_W, 'skill', true); G.projectiles.push(new OutcryRay(this)); Sfx.play('thGather', 1); return; }
      this.startAttack(OUTBURST, 'skill', true); this.gatherFx(); Sfx.play('thGather', 1); return;
    }
    // the rest start as they always do, with their own attack swapped for the version's
    this.swapAtk = id === 'headsman' && m ? (m === 'A' ? HEADSMAN_A : HEADSMAN_Q) : id === 'moonline' && m === 'B' ? MOON_E : null;
    this.swapSlot = slot; this.backing = false;
    try { use0.call(this, slot, moving); } finally { this.swapAtk = null; }
  };
  P0.startAttack = function (a, kind, moving) {
    const sw = this.swapAtk;
    if (sw && (a === HEADSMAN || a === MOONLINE)) { a = sw; this.swapAtk = null; }
    if (a === MOONLINE) this.moonFrom = { x: this.x, y: this.y };
    this.stayT = 0;
    return start0.call(this, a, kind, moving);
  };
  // Stay the Blade: the blade stays up while the key is held
  P0.updateAttack = function (dt) {
    const a = this.atk;
    if (a && a.stay && this.phase() === 'hold' && this.heldSkill && this.heldSkill[this.swapSlot] && this.stayT < 6) {
      this.stayT += dt;
      this.atkAng = turnToward(this.atkAng, this.aim, WIND_TURN * dt);
      if (Math.random() < dt * 14) FX.bitBurst(this.x, this.y, 70, 1, { speed: 40, up: 60, life: 0.4, cols: HANG.bone });
      return;
    }
    return upd0.call(this, dt);
  };
  P0.doHit = function (a) {
    if (a.quarter) { this.quarter(a); return; }
    if (a.eclipse) { this.eclipse(a); return; }
    if (a === OUTBURST) { hit0.call(this, a); this.burstFx(); return; }
    if (a === OUTCRY_W) return;   // (its beam does the rest)
    if (a === FOURSW && mutOf('foursword')) { const m = mutOf('foursword'); if (m === 'A') { G.projectiles.push(new SwordOrbit(this)); Sfx.play('dmSpin', 0.7); } else this.volley(); return; }   // (instead of the spin)
    hit0.call(this, a);
    if (a === HEADSMAN_A) this.headsmanFx(a);
    if (a === MOONLINE && mutOf('moonline') === 'A') this.moonReturn();
  };
  P0.strike = function (e, dmg, a, isSkill) {
    // Cocoon: the next heavy attack on what it holds
    const fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id);
    if (fin && e.cocoonT > G.simTime) { dmg *= VER.cocoon.k; e.cocoonT = 0; FX.ring(e.x, e.y, 10, 70, '#e8e0ff', 0.3, 5); }
    return strike0.call(this, e, dmg, a, isSkill);
  };

  // ---------------------------------------------------------------- Alpha Lunge
  P0.updateRush = function (dt) {
    if (this.swingOn) { this.fvx = this.fvy = 0; return; }   // (Swing moves him itself)
    if (this.maul) { this.mauling(dt); return; }
    const m = mutOf('lunge');
    if (m === 'B' && this.t > 0) {
      const e = G.enemies.find(q => verLive(q) && verBig(q) && dist(this, q) < q.r + 50);
      if (e) { this.maul = { e, n: 0, t: 0 }; this.fvx = this.fvy = 0; this.dashI = Math.max(this.dashI, 0.5); Sfx.play('ashCling'); return; }
    }
    const was = this.state;
    rush0.call(this, dt);
    if (was === 'rush' && this.state !== 'rush' && m === 'A' && !this.backing) { this.backT = G.simTime + VER.back.t; this.backAng = this.atkAng + Math.PI; FX.ring(this.x, this.y, 8, 50, (typeof JOB !== 'undefined' && JOB.on) ? (JOB.on === 'gloam' ? '#b070ff' : '#d6c8f0') : '#ff9a5a', 0.3, 4); }
  };
  // Pounce: three bites and tears on the big one it stopped on
  P0.mauling = function (dt) {
    const M = this.maul, e = M.e, V = VER.pounce;
    this.fvx = this.fvy = 0; this.vx = this.vy = 0;
    M.t += dt;
    if (!e.dead) this.thU = turnToward(this.thU, angTo(this, e), 30 * dt);
    while (M.n < V.hits && M.t >= 0.05 + M.n * V.gap) {
      M.n++;
      if (!e.dead) {
        this.maulOn = true;
        if (this.strike(e, this.atkP * V.mult * this.skillP, { id: 'LUNGE', kb: 0.001, stagger: LUNGE.stagger * 0.5, tier: 2, echo: true }, true)) feel(2, e);
        this.maulOn = false;
        const a = angTo(this, e) + (M.n % 2 ? 1.2 : -1.2), job = typeof JOB !== 'undefined' ? JOB.on : null;
        // (the rakes in Ashfang's orange, or the path's own: violet-black for the Gloamblade's shadow jaws, pale for the scythe)
        const [cc, cd, bits] = job === 'gloam' ? ['#c8a8ff', '#0e0618', ['#f6ecff', '#b070ff', '#2a1478']] : job === 'mourn' ? ['#f0eaff', '#1c1a2a', ['#ffffff', '#d6c8f0', '#4a3a6a']] : ['#ffd0a0', '#3a1404', ['#ffffff', '#ff9a5a', '#5a1a08']];
        for (let i = -1; i <= 1; i++) FX.cut(e.x + Math.cos(a) * i * 9, e.y + Math.sin(a) * i * 9, e.isBoss ? 60 : 30, Math.atan2(Math.sin(a + 1.3) * TILT, Math.cos(a + 1.3)), 50, 2.4, { c: cc, dark: cd, life: 0.22 });
        FX.bitBurst(e.x, e.y, e.isBoss ? 60 : 30, 6, { speed: 220, up: 160, cols: bits });
        if (job === 'gloam') JobFX.add('claw', { x: this.x, y: this.y, z: 40, a: angTo(this, e) + (M.n % 2 ? 0.3 : -0.3), len: Math.min(90, dist(this, e) + 30), life: 0.18 });
        Sfx.play('ashRake', M.n);
      }
    }
    if (M.t >= 0.05 + V.hits * V.gap + 0.08) { this.maul = null; this.state = 'move'; this.chainT = 0.6; }
  };

  // ---------------------------------------------------------------- Toll
  P0.toll = function () {
    const m = mutOf('toll');
    if (m === 'B') { this.stilledBell(); return; }
    toll0.call(this);
    if (m !== 'A') return;
    const x = this.x + Math.cos(this.atkAng) * 26, y = this.y + Math.sin(this.atkAng) * 26, k = VER.toll2.k;
    verLater(VER.toll2.delay, () => {
      if (this.dead) return;
      this.ringOut({ x, y, r: 36, far: KNELL.r, speed: KNELL.speed, w: 18, tall: 8 }, this.atkP * KNELL.mult * this.skillP * k, { ...KNELL, stagger: KNELL.stagger * k });
      FX.ring(x, y, 10, 90, '#c8b8ff', 0.3, 4);
      Sfx.play('bellTap'); Cam.shake(4, 0.15);
    });
  };
  // Stilled Bell: no ring, only quiet. Everything near him slows
  P0.stilledBell = function () {
    const V = VER.still, x = this.x, y = this.y;
    for (const e of G.enemies) {
      if (!verLive(e) || dist(this, e) - e.r > V.r) continue;
      e.webT = G.simTime + V.time; e.webK = e.isBoss ? V.boss : V.slow;
      FX.bitBurst(e.x, e.y, 30, 5, { speed: 80, up: 60, life: 0.6, cols: ['#ffffff', '#c8b8ff', '#3a2a78'] });
    }
    SkillFX.add('bell', x, y, { life: 0.75 });
    SkillFX.sigil(x, y, V.r, { life: 0.8, marks: 12, spin: 0.3, shut: true });
    FX.ring(x, y, V.r, 20, '#c8b8ff', 0.6, 5);
    FX.ring(x, y, 20, V.r, '#ffffff', 0.4, 3);
    Sfx.play('bellTap'); Sfx.play('tempo', 1);
  };

  // ---------------------------------------------------------------- Web Trap
  P0.throwTrap = function () {
    const m = mutOf('trap');
    if (!m) { trap0.call(this); return; }
    const d = clamp(dist(this, this.aimPt), 60, TRAP.reach), q = { x: this.x + Math.cos(this.atkAng) * d, y: this.y + Math.sin(this.atkAng) * d, r: 20 };
    keepInRoom(q, 2);
    const dmg = this.atkP * TRAP.mult * this.skillP;
    if (m === 'A') G.projectiles.push(new Tripwire(this.x, this.y, q.x, q.y, dmg));
    else G.projectiles.push(new CocoonWeb(q.x, q.y, TRAP.r * 0.7, TRAP.life, { fly: TRAP.fly, from: { x: this.x, y: this.y }, dmg }));
    Sfx.play('matNet');
  };

  // ---------------------------------------------------------------- Outcry: Burst
  P0.gatherFx = function () {
    const T = atkTimes(OUTBURST), me = this;
    SkillFX.sigil(this.x, this.y, 84, { life: 0.2, marks: 8, spin: -3, grow: () => 1 - 0.55 * clamp(me.t / T.air, 0, 1), on: () => me.state === 'attack' && me.atk === OUTBURST && !me.hitDone, step: q => { q.x = me.x; q.y = me.y; } });
    G.projectiles.push({ team: 'none', dead: false, x: this.x, y: this.y, z: 0, update(dt) {
      if (me.state !== 'attack' || me.atk !== OUTBURST || me.hitDone) { this.dead = true; return; }
      const h = { x: me.x + Math.cos(me.atkAng) * 44, y: me.y + Math.sin(me.atkAng) * 44 };
      if (Math.random() < dt * 60) { const q = rand(TAU), r = rand(50, 120); FX.bit(h.x + Math.cos(q) * r, h.y + Math.sin(q) * r, { z: 40, vx: -Math.cos(q) * r * 3, vy: -Math.sin(q) * r * 3, vz: 0, grav: 0, life: 0.3, cols: SHADE_BITS }); }
    }, draw() {} });
  };
  P0.burstFx = function () {
    const a = this.atkAng, V = VER.burst;
    SkillFX.add('pierce', this.x + Math.cos(a) * 44, this.y + Math.sin(a) * 44, { ang: a, z: 46, len: V.range * 0.7, life: 0.4, cols: [SKF[0], SKF[2], SKF[3], SKF[4]] });
    for (const s of [-0.4, 0, 0.4]) FX.cut(this.x + Math.cos(a + s) * V.range * 0.5, this.y + Math.sin(a + s) * V.range * 0.5, 40, Math.atan2(Math.sin(a + s) * TILT, Math.cos(a + s)), V.range * 0.8, 5, { c: '#c8b8ff', dark: '#0b0626', life: 0.32 });
    FX.ring(this.x, this.y, 20, V.range, '#8a6cff', 0.35, 8);
    FX.bitBurst(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, 40, 24, { ang: a, spread: V.span / 2, speed: 520, up: 200, cols: SHADE_BITS });
    FX.crack(this.x + Math.cos(a) * 60, this.y + Math.sin(a) * 60, 60);
    Sfx.play('thBeam'); Cam.shake(10, 0.3); Cam.punch(0.03);
  };

  // ---------------------------------------------------------------- Headsman: Quartering
  P0.quarter = function (a) {
    const V = VER.quarter, base = this.atkAng, dmg = this.atkP * V.mult * this.skillP;
    [-V.fan, V.fan, 0].forEach((off, i) => verLater(i * V.gap, () => {
      if (this.dead) return;
      const ang = base + off, c = Math.cos(ang), n = Math.sin(ang), shape = Shape.cone(this.x, this.y, ang, 0.36, V.range);
      let first = null;
      for (const e of [...G.enemies]) if (verLive(e) && Shape.hits(shape, e) && this.strike(e, dmg, { ...a, id: 'QUARTER' }, true)) first = first || e;
      this.strikeRoom(shape, a, true, true);
      if (first) feel(3, first);
      this.atkAng = ang;
      FX.cut(this.x + c * V.range * 0.55, this.y + n * V.range * 0.55, 30, Math.atan2(n * TILT, c), V.range * 1.05, 3.4, { c: HANG.bone[2], dark: HANG.bone[0], life: 0.26 });
      for (let k = 0; k < 2; k++) FX.crack(this.x + c * (70 + k * 50), this.y + n * (70 + k * 50), 28 - k * 4);
      FX.dust(this.x + c * 90, this.y + n * 90, 5, ang, { speed: 200, size: 8 });
      Sfx.play(i === 2 ? 'twAxeStone' : 'slashHeavy'); Cam.shake(5 + i * 2, 0.15);
    }));
  };

  // ---------------------------------------------------------------- Gallows Hook
  P0.throwGallows = function () {
    if (mutOf('gallows') !== 'B') { gal0.call(this); return; }
    const d = clamp(dist(this, this.aimPt), 110, GALLOWS.len * 0.6), q = { x: this.x + Math.cos(this.atkAng) * d, y: this.y + Math.sin(this.atkAng) * d, r: 10 };
    keepInRoom(q, 10);
    G.projectiles.push(new SwingHook(this, q));
    Sfx.play('twThrow'); Sfx.play('twLash', 0.8);
  };

  // ---------------------------------------------------------------- Moonline
  P0.moonReturn = function () {
    const from = this.moonFrom;
    if (!from) return;
    verLater(VER.ret.delay, () => {
      if (this.dead || this.state === 'knock' || this.wrap) return;
      const at = { x: this.x, y: this.y }, ang = angTo(at, from), len = dist(at, from);
      if (len < 40) return;
      this.iframes = Math.max(this.iframes || 0, 0.25);
      this.warpTo(from.x, from.y, ang + Math.PI);
      verLane(this, at.x, at.y, ang, len + 30, MOONLINE.lane, this.atkP * MOONLINE.mult * VER.ret.k * this.skillP, { ...MOONLINE, id: 'MOONLINE', echo: true });
      FX.cut((at.x + from.x) / 2, (at.y + from.y) / 2, 30, Math.atan2(Math.sin(ang) * TILT, Math.cos(ang)), len, 3, { c: VORN_FX.slash[3], dark: VORN_FX.slash[0], life: 0.4 });
      Sfx.play('dmRise', 0.8);
    });
  };
  // Eclipse Line: he stays; the cut runs down the line without him
  P0.eclipse = function (a) {
    const ang = this.atkAng, L = MOONLINE.move, c = Math.cos(ang), n = Math.sin(ang);
    verLane(this, this.x, this.y, ang, L, MOONLINE.lane, this.atkP * a.mult * this.skillP, a);
    FX.cut(this.x + c * L * 0.5, this.y + n * L * 0.5, 30, Math.atan2(n * TILT, c), L, 3.4, { c: VORN_FX.slash[2], dark: VORN_FX.slash[0], life: 0.45 });
    for (let i = 1; i <= 6; i++) FX.flame(this.x + c * L * i / 6 + rand(-8, 8), this.y + n * L * i / 6 + rand(-5, 5), { h: 24, w: 8, life: 0.45, cols: VORN_FX.shade });
    FX.ring(this.x + c * L, this.y + n * L, 8, 60, VORN_COL, 0.3, 5);
    Sfx.play('dmRise', 0.7);
  };

  // ---------------------------------------------------------------- Four Swords: Volley
  P0.volley = function () {
    const V = VER.volley, dmg = this.atkP * V.mult * this.skillP;
    for (let i = 0; i < V.n; i++) verLater(0.04 + i * V.gap, () => {
      if (this.dead) return;
      const side = (i % 2 ? 1 : -1) * (14 + i * 4), a = this.aim, x = this.x - Math.sin(a) * side, y = this.y + Math.cos(a) * side;
      G.projectiles.push(new Rend(x, y, angTo({ x, y }, this.aimPt), dmg, { speed: V.speed, life: V.life, stagger: FOURSW.stagger * 0.5, cols: VORN_FX.slash, glow: VORN_COL }));
      Sfx.play('dmDraw', 0.5 + i * 0.1);
    });
  };

  // wear on parts: Stay the Blade keeps Headsman's, Pounce has its own
  const wear0 = wearPart;
  wearPart = function (b, name, v) {
    const P = G.player;
    if (P && P.state === 'attack' && P.atk === HEADSMAN_A) v *= HEADSMAN.part;
    if (P && P.maulOn) v *= VER.pounce.part;
    wear0(b, name, v);
  };
}

// ---------------------------------------------------------------- Gallows Hook: Hang
{
  const bite0 = GallowsLine.prototype.bite, up0 = GallowsLine.prototype.update;
  GallowsLine.prototype.bite = function (e, seg) {
    bite0.call(this, e, seg);
    if (mutOf('gallows') !== 'A') return;
    this.st = 'hang'; this.t = 0; this.tick = 0;
    if (this.small && !e.dead) G.projectiles.push(new Snare(e, VER.hang.time));
  };
  GallowsLine.prototype.update = function (dt) {
    if (this.st !== 'hang') return up0.call(this, dt);
    const P = this.p, e = this.e, V = VER.hang;
    this.t += dt;
    if (P.dead || e.dead || this.t >= V.time) { if (this.small && !e.dead) e.z = 0; this.st = 'back'; this.t = 0; return; }
    const q = this.at(); this.ang = angTo(P, q); this.d = dist(P, q); Object.assign(this, { x: q.x, y: q.y });
    if (this.small) { const k = smooth(clamp(this.t / 0.25, 0, 1)) * (1 - smooth(clamp((this.t - V.time + 0.2) / 0.2, 0, 1))); e.z = V.lift * k; return; }
    this.tick += dt;
    if (this.tick >= 0.5) {
      this.tick -= 0.5;
      if (e.addStagger && !e.down) e.addStagger(V.stagger * 0.5); else if (e.takeHit) e.takeHit(1, P, { ang: this.ang, tier: 1, kb: 0.001, stagger: V.stagger * 0.5, echo: true });
      FX.bitBurst(q.x, q.y, 40, 4, { speed: 120, up: 100, life: 0.4, cols: HANG.rope });
      Sfx.play('twLash', 0.4);
    }
  };
}

// The hook bites the floor; he swings round it.
class SwingHook {
  constructor(p, at) {
    Object.assign(this, { p, at, st: 'out', t: 0, x: p.x, y: p.y, z: 0, dead: false, got: new Set() });
    this.job = typeof JOB !== 'undefined' ? JOB.on : null;
  }
  update(dt) {
    const P = this.p, V = VER.swing;
    this.t += dt;
    if (P.dead || P.state === 'knock' || P.wrap) { this.end(); return; }
    if (this.st === 'out') {
      const k = Math.min(1, this.t / 0.1);
      this.x = lerp(P.x, this.at.x, k); this.y = lerp(P.y, this.at.y, k);
      if (k < 1) return;
      Sfx.play('twHookStone', 0.7); FX.dust(this.at.x, this.at.y, 5, null, { speed: 120, size: 7 }); FX.crack(this.at.x, this.at.y, 20);
      this.st = 'swing'; this.t = 0;
      this.r = clamp(dist(P, this.at), 90, 240); this.a0 = angTo(this.at, P);
      this.dir = angDiff(P.atkAng, this.a0 + Math.PI / 2) < angDiff(P.atkAng, this.a0 - Math.PI / 2) ? 1 : -1;
      P.state = 'rush'; P.t = 0; P.swingOn = this;
      return;
    }
    const k = smooth(clamp(this.t / V.time, 0, 1)), a = this.a0 + this.dir * V.turn * k, r = this.r * (1 - 0.5 * k);   // (the line shortens: he swings in close round it)
    P.x = this.at.x + Math.cos(a) * r; P.y = this.at.y + Math.sin(a) * r; P.vx = P.vy = P.kx = P.ky = 0;
    keepInRoom(P, 2);
    P.thU = P.atkAng = a + this.dir * Math.PI / 2;
    P.dashI = Math.max(P.dashI, 0.1);
    if (Math.random() < dt * 40) FX.dust(P.x, P.y, 1, P.thU + Math.PI, { speed: 140, size: 7 });
    if (Math.random() < dt * 30) FX.cut(P.x, P.y, 34, Math.atan2(Math.sin(P.thU) * TILT, Math.cos(P.thU)), 70, 2, this.job === 'gloam' ? { c: '#c8a8ff', dark: '#0e0618', life: 0.16 } : this.job === 'mourn' ? { c: '#f0eaff', dark: '#1c1a2a', life: 0.16 } : { c: HANG.bone[2], dark: HANG.bone[0], life: 0.16 });
    for (const e of [...G.enemies]) {
      if (!verLive(e) || this.got.has(e) || dist(P, e) - e.r > V.reach) continue;
      this.got.add(e);
      if (P.strike(e, P.atkP * GALLOWS.mult * V.mult * P.skillP, { ...GALLOWS, id: 'GALLOWS', kb: 200, tier: 3 }, true)) { feel(3, e); Sfx.play('slashHeavy'); }
    }
    if (this.t >= V.time) { P.iframes = Math.max(P.iframes || 0, 0.2); this.end(); }
  }
  end() {
    const P = this.p;
    this.dead = true;
    if (P.swingOn === this) { P.swingOn = null; if (P.state === 'rush') { P.state = 'move'; P.chainT = 0.6; } }
  }
  draw(ctx) {
    const P = this.p, L = PixLayer.begin(ctx);
    const ax = Math.round(scrX(P.x, P.y) * ART_S), ay = Math.round(scrY(P.x, P.y, 32) * ART_S), bx = Math.round(scrX(this.x, this.y) * ART_S), by = Math.round(scrY(this.x, this.y, 2) * ART_S);
    const [dk, md, hi] = this.job === 'gloam' ? [packRGB(14, 6, 24), packRGB(90, 46, 210), packRGB(200, 170, 255)] : this.job === 'mourn' ? [packRGB(28, 26, 42), packRGB(170, 160, 200), packRGB(240, 236, 255)] : [packRGB(30, 20, 12), packRGB(154, 122, 82), packRGB(216, 192, 154)];
    L.line(ax, ay + 1, bx, by + 1, dk, 0, 0); L.line(ax, ay, bx, by, md, 0, 0);
    L.dot(bx, by, hi); L.dot(bx + 1, by, hi); L.dot(bx, by - 1, md);
    L.end();
  }
}

// ---------------------------------------------------------------- Web Trap: Tripwire and Cocoon

class Tripwire {
  constructor(x0, y0, x1, y1, dmg) { Object.assign(this, { x0, y0, x1, y1, dmg, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0, t: 0, dead: false, done: new Set(), light: [60, 40, 120] }); FX.ring(x1, y1, 10, 40, '#8a6cff', 0.3, 4); }
  update(dt) {
    const P = G.player, V = VER.trip;
    this.t += dt;
    if (this.t > V.life || P.dead) { this.dead = true; FX.bitBurst(this.x, this.y, 4, 10, { speed: 120, up: 100, cols: SHADE_COLS }); return; }
    const a = { x: this.x0, y: this.y0 }, b = { x: this.x1, y: this.y1 };
    for (const e of [...G.enemies]) {
      if (!verLive(e) || (e.z || 0) > 40 || this.done.has(e) || segDist(e, a, b) > e.r * 0.6 + 6) continue;
      this.done.add(e);
      if (!P.strike(e, this.dmg, { ...TRAP, echo: true, kb: 160, tier: 3 }, true)) continue;
      feel(TRAP.tier, e); Sfx.play('matWrap');
      FX.bitBurst(e.x, e.y, 8, 10, { speed: 200, up: 140, cols: SHADE_COLS });
      if (!e.dead && hangSmall(e)) G.projectiles.push(new Snare(e, V.down));
    }
  }
  draw() {}
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), left = VER.trip.life - this.t, k = Math.min(1, this.t / 0.12);
    if (left < 1 && Math.floor(left * 10) % 3 === 0) { L.end(); return; }
    const ax = scrX(this.x0, this.y0) * ART_S, ay = scrY(this.x0, this.y0, 6) * ART_S, bx = scrX(lerp(this.x0, this.x1, k), lerp(this.y0, this.y1, k)) * ART_S, by = scrY(lerp(this.x0, this.x1, k), lerp(this.y0, this.y1, k), 6) * ART_S;
    L.line(ax, ay + 2, bx, by + 2, packRGB(10, 4, 32, 230)); L.line(ax, ay + 1, bx, by + 1, packRGB(110, 80, 230)); L.line(ax, ay, bx, by, packRGB(200, 180, 255));
    for (const [x, y] of [[ax, ay], [bx, by]]) { L.oval(x, y, 3, 2, packRGB(240, 230, 255)); }
    const n = Math.max(1, Math.floor(Math.hypot(bx - ax, by - ay) / 14));
    for (let i = 1; i < n; i++) L.dot(Math.round(lerp(ax, bx, i / n)), Math.round(lerp(ay, by, i / n)), packRGB(240, 230, 255));
    L.end();
  }
}

class CocoonWeb extends ShadeWeb {
  update(dt) {
    super.update(dt);
    if (!this.done.size || this.dead) return;
    const e = [...this.done][0];
    this.dead = true;
    if (e.dead) return;
    e.cocoonT = G.simTime + VER.cocoon.time;
    if (hangSmall(e)) G.projectiles.push(new Snare(e, VER.cocoon.hold));
    FX.text(e.x, e.y, 'COCOONED', '#e8e0ff', 12, e.r * 1.8 + 40);
  }
}

// ---------------------------------------------------------------- Four Swords: Orbit

class SwordOrbit {
  constructor(p) { Object.assign(this, { p, t: 0, x: p.x, y: p.y, z: 0, dead: false, last: new Map(), a: p.atkAng, dir: 1, light: [255, 60, 80] }); }
  swords() { const V = VER.orbit; return [0, 1, 2, 3].map(i => { const q = this.a + i * Math.PI / 2; return { q, x: this.p.x + Math.cos(q) * V.r, y: this.p.y + Math.sin(q) * V.r }; }); }
  update(dt) {
    const P = this.p, V = VER.orbit;
    this.t += dt; this.a += V.spin * dt; this.x = P.x; this.y = P.y;
    if (P.dead || this.t > V.time) { this.dead = true; for (const s of this.swords()) FX.bitBurst(s.x, s.y, 30, 6, { speed: 140, up: 120, cols: VORN_FX.shade }); return; }
    this.swords().forEach((s, i) => {
      for (const e of [...G.enemies]) {
        if (!verLive(e) || Math.hypot(e.x - s.x, e.y - s.y) > e.r + 26) continue;
        const at = this.last.get(e) || [];
        if (at[i] && G.simTime - at[i] < V.every) continue;
        at[i] = G.simTime; this.last.set(e, at);
        if (P.strike(e, P.atkP * V.mult * P.skillP, { ...FOURSW, id: 'FOURSW', kb: 90, tier: 2, echo: true }, true)) { FX.cut(e.x, e.y, 34, Math.atan2(Math.sin(s.q + 1.57) * TILT, Math.cos(s.q + 1.57)), 60, 2.4, { c: VORN_FX.slash[2], dark: VORN_FX.slash[0], life: 0.2 }); Sfx.play('dmDraw', 0.4); }
      }
    });
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), dark = packRGB(5, 3, 10), red = packRGB(255, 58, 74), pale = packRGB(255, 216, 216);
    for (const s of this.swords()) {
      // a blade lying along the circle, point first
      // (a long blade, three pixels thick: dark under it, red, a pale edge, and a crossguard at the back end)
      const tq = s.q + Math.PI / 2 * this.dir, len = 46, x0 = s.x - Math.cos(tq) * len * 0.5, y0 = s.y - Math.sin(tq) * len * 0.5, x1 = s.x + Math.cos(tq) * len * 0.5, y1 = s.y + Math.sin(tq) * len * 0.5;
      const ax = scrX(x0, y0) * ART_S, ay = scrY(x0, y0, 36) * ART_S, bx = scrX(x1, y1) * ART_S, by = scrY(x1, y1, 36) * ART_S;
      L.line(ax, ay + 2, bx, by + 2, dark); L.line(ax, ay + 1, bx, by + 1, red); L.line(ax, ay, bx, by, red); L.line(lerp(ax, bx, 0.25), ay - 1, bx, by - 1, pale);
      const gx = lerp(ax, bx, 0.2), gy = lerp(ay, by, 0.2), nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
      L.line(gx - nx / nl * 5, gy - ny / nl * 5, gx + nx / nl * 5, gy + ny / nl * 5, dark);
      L.dot(Math.round(bx), Math.round(by), pale);
    }
    L.end();
  }
}

// ---------------------------------------------------------------- Gravecall: Last Stand and Pyre
{
  const base = Object.getOwnPropertyDescriptors(Grave);
  Object.defineProperty(Grave, 'most', { get() { const n = base.most.get.call(this); return mutOf('grave') === 'A' ? Math.min(VER.stand.most, n) : n; } });
  Object.defineProperty(Grave, 'least', { get() { const n = base.least.get.call(this); return mutOf('grave') === 'A' ? Math.min(VER.stand.most, n) : n; } });
  const rise0 = Grave.rise, end0 = Grave.end, step0 = Grave.step;
  Grave.rise = function (q) {
    rise0.call(this, q);
    const w = G.allies[G.allies.length - 1], m = mutOf('grave');
    if (!w || !w.temp || !m) return;
    if (m === 'A') {
      const V = VER.stand;
      w.temp.to = G.simTime + V.life; w.stand = true; w.tauntAt = 0;
      w.maxHp *= V.hp; w.hp = w.maxHp; w.dmg *= V.dmg;
      FX.ring(w.x, w.y, 10, w.r * 2.4, '#b49cff', 0.5, 6);
    } else {
      w.temp.to = G.simTime + VER.pyre.life; w.pyre = true;
    }
  };
  Grave.end = function (w) {
    if (w.pyre && !w.dead) {
      const V = VER.pyre, P = G.player, dmg = P.atkP * V.mult * P.skillP;
      for (const e of [...G.enemies]) if (verLive(e) && dist(w, e) - e.r < V.r && P.strike(e, dmg, { id: 'PYRE', kb: 220, stagger: 6, tier: 3, echo: true }, true)) feel(2, e);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; FX.flame(w.x + Math.cos(a) * V.r * 0.5, w.y + Math.sin(a) * V.r * 0.5, { h: rand(30, 50), w: 10, life: 0.5, rise: 40 }); }
      FX.ring(w.x, w.y, 10, V.r, '#7a5cff', 0.35, 7);
      shadeBurst(w.x, w.y, 9, 80, w.r);
      Sfx.play('graveCall'); Cam.shake(4, 0.15);
    }
    end0.call(this, w);
  };
  Grave.step = function (dt) {
    step0.call(this, dt);
    const V = VER.stand;
    for (const w of G.allies) {
      if (!w.stand || w.dead || G.simTime < w.tauntAt) continue;
      w.tauntAt = G.simTime + V.every;
      for (const e of G.enemies) if (verLive(e) && !e.isBoss && dist(w, e) < V.taunt) taunt(w, e);
    }
  };
}
