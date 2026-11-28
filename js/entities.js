'use strict';
// Player, wolves (enemies and raised shadows), the boss Ashfang, and projectiles.

// Light chain: four hits. `dir` is the swing direction (0 = thrust).
const LIGHTS = [
  { dur: 0.26, hit: 0.09, span: 1.9, range: 108, mult: 1.0, lunge: 240, dir: 1 },
  { dur: 0.26, hit: 0.09, span: 1.9, range: 108, mult: 1.0, lunge: 240, dir: -1 },
  { dur: 0.30, hit: 0.11, span: 2.5, range: 118, mult: 1.25, lunge: 270, dir: 1 },
  { dur: 0.36, hit: 0.14, span: 1.1, range: 140, mult: 1.6, lunge: 360, dir: 0 },
];
// Smash finishers, indexed by how many lights came before.
const SMASH = [
  { name: 'HEAVY CUT', dur: 0.5, hit: 0.24, span: 2.2, range: 122, mult: 2.2, lunge: 200, stagger: 6, kb: 300 },
  { name: 'RISING FANG', dur: 0.52, hit: 0.2, span: 3.6, range: 138, mult: 3.0, lunge: 320, stagger: 10, kb: 460 },
  { name: 'RISING FANG', dur: 0.52, hit: 0.2, span: 3.6, range: 138, mult: 3.7, lunge: 320, stagger: 12, kb: 460 },
  { name: 'GRAVEBREAKER', dur: 0.78, hit: 0.4, aoe: 175, mult: 5.5, stagger: 16, kb: 520, leap: true },
  { name: 'GRAVEBREAKER', dur: 0.78, hit: 0.4, aoe: 205, mult: 7.5, stagger: 22, kb: 600, leap: true },
];
const REND = { dur: 0.3, hit: 0.1, proj: true, lunge: 0, cost: 20, cd: 4 };
const LUNGE = { cost: 25, cd: 6, dur: 0.22, speed: 1500, mult: 3.2 };

function hostilesOf(team) {
  return team === 'foe' ? [G.player, ...G.allies] : G.enemies;
}

// Damage every hostile inside a circle. Returns true if anything was hit or dodged.
function hitCircle(src, x, y, radius, dmg, opts) {
  let any = false;
  for (const t of hostilesOf(src.team)) {
    if (t.dead) continue;
    if (Math.hypot(t.x - x, t.y - y) < radius + t.r) {
      if (t.takeHit(dmg, src, opts || {})) any = true;
    }
  }
  return any;
}

function keepInRoom(e, margin = 0) {
  const m = e.r + margin;
  e.x = clamp(e.x, m, G.room.W - m);
  e.y = clamp(e.y, m + 10, G.room.H - m);
}

// ------------------------------------------------------------------ Player

class Player {
  constructor() {
    this.team = 'ally';
    this.x = 0; this.y = 0; this.z = 0; this.r = 16;
    this.fx = 1; this.aim = 0; this.walk = 0;
    this.state = 'idle'; this.t = 0;
    this.combo = 0; this.comboT = 0; this.comboSaved = 0;
    this.atk = null; this.kind = ''; this.atkAng = 0; this.didHit = false;
    this.buf = null;
    this.dashI = 0; this.iframes = 0; this.dashCd = 0; this.dashAng = 0; this.ghostT = 0;
    this.perfectLock = 0; this.counterT = 0;
    this.kx = 0; this.ky = 0;
    this.cd = { q: 0, e: 0, f: 0 };
    this.potions = 3;
    this.wAng = 2; this.wLen = 46;
    this.rushSet = null; this.leapFrom = null; this.leapTo = null;
    this.dead = false; this.hurtFlash = 0; this.hpLag = 0;
    this.recalc();
    this.hp = this.maxHp; this.mp = this.maxMp; this.hpLag = this.hp;
  }

  recalc() {
    const s = G.save.stats;
    this.maxHp = 100 + s.vit * 14;
    this.maxMp = 60 + s.int * 6;
    this.atkP = 12 + s.str * 2;
    this.crit = 0.05 + s.agi * 0.006;
    this.aspd = 1 + s.agi * 0.012;
    this.skillP = 1 + s.int * 0.03;
    this.dashCdMax = Math.max(0.35, 0.6 - s.agi * 0.005);
  }

  update(dt) {
    const m = G.mouseWorld;
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.dashCd -= dt; this.dashI -= dt; this.iframes -= dt;
    this.perfectLock -= dt; this.counterT -= dt; this.hurtFlash -= dt;
    this.hpLag = Math.max(this.hp, this.hpLag - 40 * dt);
    this.mp = Math.min(this.maxMp, this.mp + 2 * dt);
    if (this.dead) return;

    // knockback
    this.x += this.kx * dt; this.y += this.ky * dt;
    const kd = Math.exp(-9 * dt); this.kx *= kd; this.ky *= kd;

    if (G.lockInput) { this.buf = null; if (this.state === 'idle') this.wAng = this.fx > 0 ? 2.1 : Math.PI - 2.1; keepInRoom(this); return; }

    this.aim = Math.atan2(m.y - this.y, m.x - this.x);
    if (Input.mouse.lp) this.buf = { type: 'light', t: 0.28 };
    if (Input.mouse.rp) this.buf = { type: 'smash', t: 0.28 };
    if (Input.pressed.Space) this.buf = { type: 'dash', t: 0.2 };
    if (Input.pressed.KeyQ) this.buf = { type: 'q', t: 0.25 };
    if (Input.pressed.KeyE) this.buf = { type: 'e', t: 0.25 };
    if (Input.pressed.Digit1) this.usePotion();

    const ix = (Input.keys.KeyD ? 1 : 0) - (Input.keys.KeyA ? 1 : 0);
    const iy = (Input.keys.KeyS ? 1 : 0) - (Input.keys.KeyW ? 1 : 0);

    if (this.state === 'idle') {
      if (ix || iy) {
        const l = Math.hypot(ix, iy);
        this.x += ix / l * 300 * dt; this.y += iy / l * 300 * dt;
        this.walk += dt * 14;
      } else {
        this.walk = lerp(this.walk, Math.round(this.walk / Math.PI) * Math.PI, 0.2);
      }
      this.fx = Math.cos(this.aim) >= 0 ? 1 : -1;
      this.wAng = this.aim + 2.2 * this.fx;
      this.wLen = 46;
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    } else if (this.state === 'attack') {
      this.updateAttack(dt);
    } else if (this.state === 'dash') {
      this.t += dt;
      this.x += Math.cos(this.dashAng) * 950 * dt; this.y += Math.sin(this.dashAng) * 950 * dt;
      this.walk += dt * 30;
      this.spawnGhosts(dt);
      if (this.t >= 0.2) this.state = 'idle';
    } else if (this.state === 'rush') {
      this.t += dt;
      this.x += Math.cos(this.atkAng) * LUNGE.speed * dt; this.y += Math.sin(this.atkAng) * LUNGE.speed * dt;
      this.wAng = this.atkAng; this.wLen = 58;
      this.spawnGhosts(dt);
      for (const e of G.enemies) {
        if (e.dead || this.rushSet.has(e) || (e.z || 0) > 70) continue;
        if (dist(this, e) < e.r + 46) {
          this.rushSet.add(e);
          this.strike(e, this.atkP * LUNGE.mult * this.skillP, { stagger: 10, kb: 260 }, true);
          FX.arc(e.x, e.y, this.atkAng, 2.4, e.r + 40, '#9a7bff', { width: 26 });
        }
      }
      if (this.t >= LUNGE.dur) { this.state = 'idle'; this.comboT = 0.6; }
    }

    // act on the buffered input as soon as the current action allows it
    if (this.buf) {
      this.buf.t -= dt;
      if (this.tryAct(this.buf.type, ix, iy)) this.buf = null;
      else if (this.buf.t <= 0) this.buf = null;
    }
    keepInRoom(this);
  }

  canCancel() {
    if (this.state === 'idle') return true;
    return this.state === 'attack' && this.didHit && this.t >= this.atk.hit + 0.05;
  }

  tryAct(type, ix, iy) {
    if (type === 'dash') {
      if (this.dashCd > 0 || this.state === 'dash' || this.state === 'rush') return false;
      if (this.state === 'attack' && this.atk.leap && !this.didHit) return false;
      this.dashAng = (ix || iy) ? Math.atan2(iy, ix) : this.aim;
      this.state = 'dash'; this.t = 0; this.z = 0;
      this.dashI = 0.22; this.dashCd = this.dashCdMax;
      this.comboSaved = this.combo; this.combo = 0;
      this.fx = Math.cos(this.dashAng) >= 0 ? 1 : -1;
      Sfx.play('dash');
      return true;
    }
    if (!this.canCancel()) return false;
    if (type === 'light') {
      if (this.combo >= LIGHTS.length) this.combo = 0;
      this.beginAttack(LIGHTS[this.combo], 'light');
      this.combo++;
      Sfx.play('swing');
      return true;
    }
    if (type === 'smash') {
      this.beginAttack(SMASH[this.combo], 'smash');
      this.combo = 0;
      Sfx.play('swingHeavy');
      return true;
    }
    if (type === 'q') {
      if (this.cd.q > 0 || this.mp < REND.cost) return true; // swallow the press
      this.mp -= REND.cost; this.cd.q = REND.cd;
      this.beginAttack(REND, 'skill');
      Sfx.play('skill');
      return true;
    }
    if (type === 'e') {
      if (!G.save.linkSkill || this.cd.e > 0 || this.mp < LUNGE.cost) return true;
      this.mp -= LUNGE.cost; this.cd.e = LUNGE.cd;
      this.state = 'rush'; this.t = 0; this.atkAng = this.aim;
      this.rushSet = new Set(); this.dashI = LUNGE.dur + 0.08;
      this.fx = Math.cos(this.aim) >= 0 ? 1 : -1;
      Sfx.play('skill'); Sfx.play('dash');
      // joint attack: a deployed Ashfang shadow lunges with you
      for (const a of G.allies) if (a.type === 'ashfang' && !a.dead) a.command(a.pickTarget(), 2);
      return true;
    }
    return false;
  }

  beginAttack(atk, kind) {
    this.state = 'attack'; this.t = 0; this.atk = atk; this.kind = kind;
    this.atkAng = this.aim; this.didHit = false;
    this.fx = Math.cos(this.aim) >= 0 ? 1 : -1;
    if (atk.leap) {
      const m = G.mouseWorld;
      const d = Math.min(240, Math.hypot(m.x - this.x, m.y - this.y));
      this.leapFrom = { x: this.x, y: this.y };
      this.leapTo = { x: this.x + Math.cos(this.aim) * d, y: this.y + Math.sin(this.aim) * d };
    }
  }

  updateAttack(dt) {
    const a = this.atk;
    this.t += dt * this.aspd;
    if (a.leap) {
      const k = clamp(this.t / a.hit, 0, 1);
      this.x = lerp(this.leapFrom.x, this.leapTo.x, k);
      this.y = lerp(this.leapFrom.y, this.leapTo.y, k);
      this.z = Math.sin(Math.PI * k) * 80;
      this.wAng = -Math.PI / 2 + this.fx * (k * 2.2 - 0.3);
      this.wLen = 56;
    } else {
      if (this.t < a.hit && a.lunge) {
        const k = 1 - this.t / a.hit;
        this.x += Math.cos(this.atkAng) * a.lunge * k * dt;
        this.y += Math.sin(this.atkAng) * a.lunge * k * dt;
      }
      const p = easeOut(clamp(this.t / (a.hit * 1.7), 0, 1));
      if (a.span && a.dir !== 0) {
        const d = a.dir || 1;
        this.wAng = this.atkAng - d * a.span / 2 + d * a.span * p;
        this.wLen = 50;
      } else {
        this.wAng = this.atkAng;
        this.wLen = 30 + p * 32;
      }
    }
    if (!this.didHit && this.t >= a.hit) { this.didHit = true; this.doHit(a); }
    if (this.t >= a.dur) { this.state = 'idle'; this.z = 0; this.comboT = 0.65; }
  }

  doHit(a) {
    if (a.proj) {
      G.projectiles.push(new Rend(this.x + Math.cos(this.atkAng) * 30, this.y + Math.sin(this.atkAng) * 30, this.atkAng, this.atkP * 2.6 * this.skillP));
      FX.arc(this.x, this.y, this.atkAng, 2.2, 70, '#8f7bff', { width: 20 });
      return;
    }
    const dmg = this.atkP * a.mult;
    const smash = this.kind === 'smash';
    let hits = 0;
    if (a.aoe) {
      this.z = 0;
      FX.ring(this.x, this.y, 30, a.aoe, '#7fa0ff', 0.45, 14);
      FX.ring(this.x, this.y, 10, a.aoe * 0.7, '#ffffff', 0.3, 6);
      FX.burst(this.x, this.y, 36, '#6f8cff', { speed: 620, life: 0.7, size: 12, up: 320, grav: 700 });
      FX.shake(16); Sfx.play('slam');
      G.cam.zoom = BASE_ZOOM + 0.08;
      for (const e of G.enemies) {
        if (e.dead || (e.z || 0) > 70) continue;
        if (dist(this, e) < a.aoe + e.r) { this.strike(e, dmg, a); hits++; }
      }
      if (hits) G.hitstop = Math.max(G.hitstop, 0.13);
    } else {
      const col = smash ? '#a9c4ff' : '#6f9bff';
      FX.arc(this.x, this.y, this.atkAng, a.dir === 0 ? 0.7 : a.span, a.range, col, { width: smash ? 34 : 20, life: smash ? 0.26 : 0.18 });
      for (const e of G.enemies) {
        if (e.dead || (e.z || 0) > 70) continue;
        const d = dist(this, e);
        if (d > a.range + e.r) continue;
        if (d < e.r + 24 || Math.abs(angDiff(this.atkAng, angTo(this, e))) < a.span / 2 + 0.15) {
          this.strike(e, dmg, a); hits++;
        }
      }
      if (hits) {
        G.hitstop = Math.max(G.hitstop, smash ? 0.09 : 0.035);
        FX.shake(smash ? 9 : 3);
        if (smash) G.cam.zoom = BASE_ZOOM + 0.04;
      }
    }
    if (hits) this.counterT = 0;
  }

  // Apply one hit to one enemy, with crit and counter bonuses.
  strike(e, dmg, a, isSkill) {
    let crit = Math.random() < this.crit;
    if (this.counterT > 0) { crit = true; dmg *= 1.5; }
    if (crit) dmg *= 1.8;
    dmg *= rand(0.93, 1.07);
    const res = e.takeHit(dmg, this, { ang: angTo(this, e), kb: a.kb || 110, stagger: a.stagger || 1.5, crit });
    if (!res) return;
    if (!isSkill) this.mp = Math.min(this.maxMp, this.mp + 3);
    Sfx.play(crit ? 'crit' : 'hit');
    FX.burst(e.x, e.y, crit ? 14 : 7, crit ? '#ffd76a' : '#9fc0ff', { speed: crit ? 420 : 280, z: e.r + 14 });
    FX.text(e.x, e.y - e.r * 1.8 - 26, Math.round(dmg), crit ? '#ffd75a' : '#ffffff', crit ? 30 : 20);
  }

  spawnGhosts(dt) {
    this.ghostT -= dt;
    if (this.ghostT <= 0) {
      this.ghostT = 0.03;
      FX.ghost({ x: this.x, y: this.y, z: this.z, fx: this.fx, walk: this.walk, wAng: this.wAng, wLen: this.wLen });
    }
  }

  usePotion() {
    if (this.potions <= 0 || this.hp >= this.maxHp) return;
    this.potions--;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.4);
    if (G.boss) G.run.potions++;
    Sfx.play('potion');
    FX.burst(this.x, this.y, 16, '#5cff9a', { speed: 160, up: 260, life: 0.8 });
    FX.text(this.x, this.y - 80, '+' + Math.round(this.maxHp * 0.4), '#5cff9a', 22);
  }

  takeHit(dmg, src, opts) {
    if (this.dead) return null;
    if (this.dashI > 0) {
      if (this.perfectLock <= 0 && !opts.hazard) this.perfectDodge(src, opts);
      return 'dodge';
    }
    if (this.iframes > 0) return null;
    this.hp -= dmg;
    this.iframes = 0.5; this.hurtFlash = 0.25;
    if (G.boss) G.run.hits++;
    const a = src ? angTo(src, this) : 0;
    this.kx = Math.cos(a) * 380; this.ky = Math.sin(a) * 380;
    Sfx.play('hurt'); FX.shake(10);
    FX.burst(this.x, this.y, 12, '#ff5a4a', { z: 34 });
    FX.text(this.x, this.y - 84, '-' + Math.round(dmg), '#ff6a5a', 22);
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.state = 'dead'; this.z = 0; onPlayerDeath(); }
    return 'hit';
  }

  perfectDodge(src, opts) {
    this.perfectLock = 0.6;
    this.dashI = Math.max(this.dashI, 0.4);
    this.counterT = 1.8;
    this.combo = this.comboSaved; this.comboT = 1.4; // a perfect dodge keeps your chain
    this.mp = Math.min(this.maxMp, this.mp + 10);
    G.slowT = 0.75;
    if (G.boss) G.run.perfects++;
    Sfx.play('perfect');
    FX.ring(this.x, this.y, 10, 130, '#7fe0ff', 0.5, 8);
    FX.text(this.x, this.y - 96, 'PERFECT', '#7fe0ff', 26);
    if (src && src.onPerfectDodged) src.onPerfectDodged(opts || {});
  }

  drawGround() {}

  draw(ctx) {
    if (this.dead) {
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(Math.PI / 2 * this.fx); ctx.translate(-this.x, -this.y + 10);
      drawPlayer(ctx, this, 0.8);
      ctx.restore();
      return;
    }
    const blink = this.iframes > 0 && this.dashI <= 0 && Math.floor(G.time * 30) % 2 === 0;
    if (this.counterT > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, this.x, this.y - 30 - this.z, 46, '#4fb8ff', 0.35);
      ctx.restore();
    }
    drawPlayer(ctx, this, blink ? 0.45 : 1);
  }
}

// Umbral Rend: a piercing crescent.
class Rend {
  constructor(x, y, ang, dmg) {
    this.x = x; this.y = y; this.ang = ang; this.dmg = dmg;
    this.life = 0.55; this.hit = new Set(); this.dead = false;
  }
  update(dt) {
    this.life -= dt;
    this.x += Math.cos(this.ang) * 950 * dt; this.y += Math.sin(this.ang) * 950 * dt;
    FX.spark(this.x + rand(-20, 20), this.y + rand(-20, 20), { z: 30, life: 0.3, size: 9, color: '#7a5cff' });
    for (const e of G.enemies) {
      if (e.dead || this.hit.has(e) || (e.z || 0) > 70) continue;
      if (dist(this, e) < 52 + e.r) {
        this.hit.add(e);
        G.player.strike(e, this.dmg, { stagger: 8, kb: 220 }, true);
        G.hitstop = Math.max(G.hitstop, 0.04);
      }
    }
    if (this.life <= 0 || this.x < -50 || this.y < -50 || this.x > G.room.W + 50 || this.y > G.room.H + 50) this.dead = true;
  }
  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(this.x, this.y - 30);
    glow(ctx, 0, 0, 60, '#6a4cff', 0.5);
    ctx.lineCap = 'round';
    for (const [w, c] of [[16, '#7a5cff'], [5, '#ffffff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(-Math.cos(this.ang) * 40, -Math.sin(this.ang) * 40, 60, this.ang - 0.85, this.ang + 0.85); ctx.stroke();
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ Wolves

const WOLF = {
  fangling: { hp: 42, r: 16, s: 1, speed: 215, dmg: 8, xp: 12, lunge: 620, spikes: false, soul: 0.4 },
  ridgeback: { hp: 200, r: 25, s: 1.6, speed: 185, dmg: 14, xp: 55, lunge: 600, spikes: true, armor: true, soul: 1 },
  ashfang: { hp: 520, r: 40, s: 2.2, speed: 240, dmg: 20, xp: 0, lunge: 720, spikes: true, armor: true, fang: true, soul: 0 },
};

// One class serves enemies (team 'foe') and raised shadows (team 'ally').
class Wolf {
  constructor(type, x, y, team, grade = 0) {
    const d = WOLF[type];
    this.type = type; this.def = d; this.team = team; this.grade = grade;
    this.x = x; this.y = y; this.z = 0; this.r = d.r;
    const mult = team === 'ally' ? GRADE_MULT[grade] : 1;
    this.maxHp = this.hp = d.hp * mult * (team === 'ally' ? 1.6 : 1);
    this.dmg = d.dmg * mult;
    this.fx = 1; this.ang = 0; this.phase = rand(TAU);
    this.state = 'spawn'; this.t = 0;
    this.strafe = pick([-1, 1]); this.wait = rand(0.4, 1.6);
    this.kx = 0; this.ky = 0; this.flash = 0;
    this.hasToken = false; this.hitDone = false;
    this.lungeDur = 0.3; this.boost = 1; this.forced = null; this.forcedT = 0;
    this.dead = false;
  }

  pickTarget() {
    if (this.forced && !this.forced.dead && this.forcedT > 0) return this.forced;
    let best = null, bd = 1e9;
    for (const t of hostilesOf(this.team)) {
      if (t.dead || t.state === 'corpse') continue;
      let d = dist(this, t);
      if (t === G.player) d *= 0.75; // enemies prefer the player a little
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  releaseToken() { if (this.hasToken) { this.hasToken = false; G.tokens--; } }

  // Ordered to attack now, at extra damage.
  command(target, boost) {
    if (!target || this.dead || this.state === 'spawn') return;
    this.forced = target; this.forcedT = 4;
    if (this.state === 'chase') { this.boost = boost; this.startWindup(target); this.t = 0.2; }
  }

  startWindup(tg) {
    this.state = 'windup'; this.t = 0;
    this.ang = angTo(this, tg);
    if (this.team === 'foe') { this.hasToken = true; G.tokens++; Sfx.play('tell'); }
  }

  update(dt) {
    this.flash -= dt; this.t += dt; this.forcedT -= dt;
    this.x += this.kx * dt; this.y += this.ky * dt;
    const kd = Math.exp(-8 * dt); this.kx *= kd; this.ky *= kd;
    const d = this.def, ally = this.team === 'ally';
    const tg = this.pickTarget();
    if (ally && Math.random() < dt * 14) FX.smoke(this.x, this.y, '#5a3cff', { spread: this.r, size: 6 + this.r * 0.2 });

    switch (this.state) {
      case 'spawn':
        if (this.t > 0.5) { this.state = 'chase'; this.t = 0; }
        break;
      case 'chase': {
        const goal = tg || (ally ? G.player : null);
        if (!goal) break;
        const dd = dist(this, goal), a = angTo(this, goal);
        this.fx = Math.cos(a) >= 0 ? 1 : -1;
        const ring = tg ? 190 + goal.r : 120;
        if (dd > ring + 40) {
          this.x += Math.cos(a) * d.speed * dt; this.y += Math.sin(a) * d.speed * dt;
          this.phase += dt * 16;
        } else if (tg) {
          // circle the target while waiting for a turn to attack
          const sa = a + Math.PI / 2 * this.strafe;
          const push = dd < ring - 40 ? -0.6 : 0;
          this.x += (Math.cos(sa) * 0.55 + Math.cos(a) * push) * d.speed * dt;
          this.y += (Math.sin(sa) * 0.55 + Math.sin(a) * push) * d.speed * dt;
          this.phase += dt * 10;
          this.wait -= dt;
          if (this.wait <= 0 && (ally || G.tokens < 2)) { this.boost = 1; this.startWindup(tg); }
        }
        break;
      }
      case 'windup': {
        if (tg && this.t < 0.3) this.ang = angTo(this, tg);
        this.fx = Math.cos(this.ang) >= 0 ? 1 : -1;
        if (this.t >= (ally ? 0.38 : 0.5)) {
          const dd = tg ? dist(this, tg) - tg.r : 150;
          this.lungeDur = clamp(dd / d.lunge + 0.08, 0.26, 0.6);
          this.state = 'lunge'; this.t = 0; this.hitDone = false;
        }
        break;
      }
      case 'lunge':
        this.x += Math.cos(this.ang) * d.lunge * dt; this.y += Math.sin(this.ang) * d.lunge * dt;
        this.phase += dt * 30;
        if (!this.hitDone) {
          const hx = this.x + Math.cos(this.ang) * this.r * 0.6, hy = this.y + Math.sin(this.ang) * this.r * 0.6;
          if (hitCircle(this, hx, hy, this.r * 0.7 + 6, this.dmg * this.boost, { ang: this.ang, kb: 160, stagger: ally ? 1.5 * this.boost : 0 })) {
            this.hitDone = true;
            if (ally) FX.arc(hx, hy, this.ang, 2, this.r + 30, '#8a6cff', { width: 14 + this.r * 0.3 });
          }
        }
        if (this.t >= this.lungeDur) {
          this.state = 'recover'; this.t = 0; this.releaseToken();
        }
        break;
      case 'recover':
        if (this.t >= (ally ? 0.3 : 0.5)) { this.state = 'chase'; this.wait = ally ? rand(0.3, 0.9) : rand(0.9, 2.2); this.strafe = pick([-1, 1]); }
        break;
      case 'stun':
        if (this.t >= 0.35) { this.state = 'chase'; this.wait = rand(0.4, 1); }
        break;
    }

    // keep wolves from stacking on each other
    const pack = ally ? G.allies : G.enemies;
    for (const o of pack) {
      if (o === this || o.dead || o.isBoss) continue;
      const dx = this.x - o.x, dy = this.y - o.y, dd = Math.hypot(dx, dy), min = this.r + o.r;
      if (dd > 0 && dd < min) { this.x += dx / dd * (min - dd) * 0.5; this.y += dy / dd * (min - dd) * 0.5; }
    }
    keepInRoom(this);
  }

  takeHit(dmg, src, opts) {
    if (this.dead || this.state === 'spawn') return null;
    this.hp -= dmg; this.flash = 0.1;
    const kb = (opts.kb || 100) * (this.def.armor ? 0.3 : 1);
    this.kx = Math.cos(opts.ang || 0) * kb; this.ky = Math.sin(opts.ang || 0) * kb;
    if (!this.def.armor && (this.state === 'windup' || this.state === 'chase')) {
      this.state = 'stun'; this.t = 0; this.releaseToken();
    }
    if (this.team === 'ally') FX.burst(this.x, this.y, 5, '#8a6cff', { z: this.r });
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  die() {
    if (this.dead) return;
    this.dead = true; this.releaseToken();
    Sfx.play('death');
    const col = this.team === 'ally' ? '#6a4cff' : '#ff4a3a';
    FX.burst(this.x, this.y, 18 + this.r, col, { speed: 320, life: 0.7, z: this.r });
    for (let i = 0; i < 10; i++) FX.smoke(this.x, this.y, '#3a2a55', { spread: this.r * 1.5, life: 1.1, size: 14 });
    if (this.team === 'foe') {
      gainXp(this.def.xp);
      dropSoul(this.type, this.x, this.y);
    }
  }

  drawGround(ctx) {
    if (this.team === 'foe' && this.state === 'windup') {
      const k = clamp(this.t / 0.5, 0, 1);
      tellLine(ctx, this.x, this.y, this.ang, this.def.lunge * 0.34 + this.r, this.r * 1.6, k);
    }
  }

  draw(ctx) {
    const st = this.state;
    drawWolf(ctx, {
      x: this.x, y: this.y, z: 0, fx: this.fx, s: this.def.s, phase: this.phase,
      jaw: st === 'lunge' ? 1 : st === 'windup' ? 0.3 : 0,
      crouch: st === 'windup' ? clamp(this.t / 0.4, 0, 1) : 0,
      spikes: this.def.spikes, fang: this.def.fang,
      style: this.team === 'ally' ? 'shadow' : 'foe',
      flash: this.flash, alpha: st === 'spawn' ? this.t / 0.5 : 1,
    });
  }
}

// ------------------------------------------------------------------ Boss

class Ashfang {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'ashfang'; this.name = 'ASHFANG';
    this.x = x; this.y = y; this.z = 0; this.r = 56; this.s = 3;
    this.maxHp = this.hp = 2600;
    this.fx = 1; this.ang = Math.PI / 2; this.phaseAnim = 0;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.phase = 1; this.stagger = 0; this.staggerDur = 4;
    this.breakHp = 320; this.fang = true;
    this.flash = 0; this.jaw = 0; this.crouch = 0;
    this.last = ''; this.gap = 0.8; this.chain = 0; this.pwind = 0.75;
    this.from = null; this.to = null; this.hitSet = null; this.emberD = 0;
    this.tgt = null; this.dead = false;
  }

  go(s) { this.state = s; this.t = 0; this.did = {}; }
  once(key) { if (this.did[key]) return false; this.did[key] = true; return true; }
  get down() { return this.state === 'staggered' || this.state === 'dying' || this.state === 'corpse'; }
  get head() { return { x: this.x + this.fx * 95, y: this.y - 10 }; }

  choose() {
    // usually the player; sometimes a shadow, so a squad actually draws attention
    const live = G.allies.filter(a => !a.dead);
    this.tgt = (G.player.dead || (live.length && Math.random() < 0.25)) ? (pick(live) || G.player) : G.player;
    const d = dist(this, this.tgt);
    let opts = d < 280
      ? ['bite', 'bite', 'bite', 'lunge', 'lunge', 'pounce', 'charge']
      : ['pounce', 'pounce', 'charge', 'charge', 'lunge'];
    opts = opts.filter(o => o !== this.last);
    const m = pick(opts);
    this.last = m;
    if (m === 'pounce') { this.chain = this.phase === 2 ? 3 : 1; this.pwind = 0.75; }
    if (m === 'lunge') Sfx.play('gold'); else Sfx.play('tell');
    this.go(m);
  }

  update(dt) {
    this.flash -= dt;
    if (this.state === 'corpse') return;
    const fast = this.phase === 2 ? 1.22 : 1;
    this.t += dt * (this.down || this.state === 'intro' || this.state === 'howl' ? 1 : fast);
    const p = (this.tgt && !this.tgt.dead) ? this.tgt : G.player;
    const face = a => { this.ang = a; this.fx = Math.cos(a) >= 0 ? 1 : -1; };
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    this.jaw = 0; this.crouch = 0;
    if (this.phase === 2 && Math.random() < dt * 30) FX.smoke(this.x - this.fx * rand(-60, 60), this.y, '#ff6a20', { z: rand(60, 110), size: 12, up: 140 });

    switch (this.state) {
      case 'intro':
        face(angTo(this, G.player));
        if (this.t > 0.5 && this.t < 1.5) { this.jaw = 1; if (this.once('roar')) { Sfx.play('roar'); FX.shake(14); FX.ring(this.x, this.y, 40, 500, '#ff6a2a', 0.9, 10); } }
        if (this.t > 1.9) { G.lockInput = false; this.go('idle'); }
        break;

      case 'idle': {
        face(angTo(this, p));
        const d = dist(this, p);
        if (d > 240) { this.x += Math.cos(this.ang) * 170 * fast * dt; this.y += Math.sin(this.ang) * 170 * fast * dt; this.phaseAnim += dt * 9; }
        if (this.phase === 1 && this.hp < this.maxHp * 0.55) { this.go('howl'); break; }
        if (this.t > this.gap) { this.gap = rand(0.5, 1.0); this.choose(); }
        break;
      }

      case 'bite':
        if (this.t < 0.35) face(angTo(this, p));
        this.crouch = clamp(this.t / 0.5, 0, 1) * 0.6;
        for (const [key, at] of [['a', 0.55], ['b', 1.0]]) {
          if (this.t >= at && this.once(key)) {
            if (key === 'b') face(this.ang + clamp(angDiff(this.ang, angTo(this, p)), -0.7, 0.7));
            this.x += Math.cos(this.ang) * 50; this.y += Math.sin(this.ang) * 50;
            this.snap();
          }
        }
        if ((this.t > 0.5 && this.t < 0.7) || (this.t > 0.95 && this.t < 1.15)) this.jaw = 1;
        if (this.t > 1.45) this.go('idle');
        break;

      case 'pounce':
        this.crouch = clamp(this.t / this.pwind, 0, 1);
        if (this.t < this.pwind * 0.65) { face(angTo(this, p)); this.to = { x: p.x, y: p.y }; }
        if (this.t >= this.pwind) { this.from = { x: this.x, y: this.y }; this.go('leap'); }
        break;

      case 'leap': {
        const k = clamp(this.t / 0.45, 0, 1);
        this.x = lerp(this.from.x, this.to.x, k); this.y = lerp(this.from.y, this.to.y, k);
        this.z = Math.sin(Math.PI * k) * 230; this.jaw = 1; this.phaseAnim += dt * 20;
        if (k >= 1) {
          this.z = 0;
          hitCircle(this, this.x, this.y, 135, 22, { ang: this.ang });
          FX.ring(this.x, this.y, 40, 190, '#ff7a3a', 0.5, 16);
          FX.burst(this.x, this.y, 40, '#ff8a4a', { speed: 600, life: 0.7, size: 12, up: 300, grav: 700 });
          FX.shake(18); Sfx.play('slam');
          this.chain--;
          if (this.chain > 0) { this.pwind = 0.5; this.go('pounce'); } else this.go('recover');
        }
        break;
      }

      case 'charge':
        if (this.t < 0.6) face(angTo(this, p));
        this.crouch = clamp(this.t / 0.85, 0, 1) * 0.8;
        if (this.t >= 0.85) { this.hitSet = new Set(); this.emberD = 0; this.go('rush'); Sfx.play('howl'); }
        break;

      case 'rush': {
        const sp = 1150;
        this.x += Math.cos(this.ang) * sp * dt; this.y += Math.sin(this.ang) * sp * dt;
        this.phaseAnim += dt * 34; this.jaw = 0.6;
        FX.spark(this.x, this.y, { z: 40, life: 0.4, size: 22, color: '#ff5a1a' });
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hitSet.has(t)) continue;
          if (dist(this, t) < this.r + t.r + 6 && t.takeHit(20, this, { ang: this.ang })) this.hitSet.add(t);
        }
        if (this.phase === 2) {
          this.emberD += sp * dt;
          if (this.emberD > 95) { this.emberD = 0; G.hazards.push({ x: this.x, y: this.y, r: 46, life: 4, tick: 0 }); }
        }
        const m = this.r + 6;
        if (this.x < m || this.x > G.room.W - m || this.y < m + 10 || this.y > G.room.H - m) {
          keepInRoom(this, 6);
          FX.shake(20); Sfx.play('slam');
          FX.burst(this.x, this.y, 30, '#ffb080', { speed: 500, up: 260, grav: 600, life: 0.7 });
          FX.text(this.x, this.y - 200, 'OPENING', '#ffe08a', 26);
          this.addStagger(35);
          if (this.state === 'rush') this.go('wallstun');
        } else if (this.t > 1.3) this.go('recover');
        break;
      }

      case 'wallstun':
        if (this.t > 1.5) this.go('idle');
        break;

      case 'lunge': // gold tell: perfect-dodge it for a big stagger
        if (this.t < 0.45) face(angTo(this, p));
        this.crouch = clamp(this.t / 0.6, 0, 1);
        if (this.t >= 0.6) { this.hitSet = new Set(); this.go('lunging'); }
        break;

      case 'lunging':
        this.x += Math.cos(this.ang) * 1400 * dt; this.y += Math.sin(this.ang) * 1400 * dt;
        this.jaw = 1; this.phaseAnim += dt * 34;
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hitSet.has(t)) continue;
          if (dist(this, t) < this.r + t.r + 10 && t.takeHit(20, this, { ang: this.ang, gold: true })) this.hitSet.add(t);
        }
        keepInRoom(this);
        if (this.t > 0.32) { this.go('recover'); this.t = -0.4; }
        break;

      case 'recover':
        if (this.t > 0.7) this.go('idle');
        break;

      case 'howl':
        this.jaw = this.t > 0.25 ? 1 : 0;
        if (this.t > 0.3 && this.once('howl')) {
          this.phase = 2;
          Sfx.play('roar'); Sfx.play('howl'); FX.shake(22);
          FX.ring(this.x, this.y, 40, 700, '#ff5a1a', 1.0, 14);
          FX.burst(this.x, this.y, 60, '#ff6a20', { speed: 700, life: 1, size: 14, up: 300 });
          FX.text(this.x, this.y - 230, 'ENRAGED', '#ff7a3a', 34);
          const pl = G.player, a = angTo(this, pl);
          if (dist(this, pl) < 420) { pl.kx = Math.cos(a) * 900; pl.ky = Math.sin(a) * 900; }
          for (let i = 0; i < 3; i++) {
            const sa = i / 3 * TAU + 0.5;
            spawnWolf('fangling', clamp(this.x + Math.cos(sa) * 260, 60, G.room.W - 60), clamp(this.y + Math.sin(sa) * 200, 60, G.room.H - 60), 'foe');
          }
        }
        if (this.t > 1.6) this.go('idle');
        break;

      case 'staggered':
        if (Math.random() < dt * 20) FX.spark(this.head.x + rand(-20, 20), this.head.y, { z: rand(60, 110), life: 0.5, size: 8, color: '#ffe07a', vz: 40 });
        if (this.t > this.staggerDur) { this.stagger = 0; this.go('idle'); }
        break;

      case 'dying':
        if (Math.random() < dt * 40) FX.smoke(this.x, this.y, '#3a2a55', { spread: 110, life: 1.4, size: 20, up: 120 });
        if (this.t > 1.8) { this.state = 'corpse'; onBossDead(); }
        break;
    }
    if (this.state !== 'leap' && this.state !== 'corpse') keepInRoom(this);
  }

  snap() {
    const range = 200, span = 1.5;
    Sfx.play('swingHeavy');
    FX.arc(this.x, this.y, this.ang, span, range, '#ff6a3a', { width: 40, life: 0.22, z: 50 });
    for (const t of hostilesOf('foe')) {
      if (t.dead) continue;
      const d = dist(this, t);
      if (d < range + t.r && (d < this.r || Math.abs(angDiff(this.ang, angTo(this, t))) < span / 2)) {
        t.takeHit(this.fang ? 14 : 10, this, { ang: this.ang });
      }
    }
  }

  onPerfectDodged(opts) { this.addStagger(opts.gold ? 60 : 18); }

  addStagger(v) {
    if (this.down || this.state === 'howl' || this.state === 'intro') return;
    this.stagger += v;
    if (this.stagger >= 100) {
      this.z = 0; this.stagger = 100;
      this.go('staggered');
      G.run.staggers++;
      Sfx.play('stagger'); FX.shake(12);
      FX.text(this.x, this.y - 210, 'STAGGERED', '#ffe07a', 32);
      FX.ring(this.x, this.y, 30, 240, '#ffe07a', 0.5, 8);
    }
  }

  takeHit(dmg, src, opts) {
    if (this.state === 'dying' || this.state === 'corpse' || this.state === 'intro' || this.z > 70) return null;
    if (this.state === 'howl') dmg *= 0.5;
    if (this.state === 'staggered' || this.state === 'wallstun') {
      dmg *= 1.3;
      if (this.fang) { this.breakHp -= dmg; if (this.breakHp <= 0) this.breakFang(); }
    }
    this.hp -= dmg; this.flash = 0.07;
    this.addStagger(src === G.player ? (opts.stagger || 1.5) : (opts.stagger || 1));
    if (this.hp <= 0) {
      this.hp = 0; this.z = 0;
      this.go('dying');
      G.slowT = 1.6; G.hitstop = 0.3; G.lockInput = true;
      Sfx.play('roar'); FX.shake(26);
      FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
      for (const e of G.enemies) if (e !== this && !e.dead) e.die();
      G.hazards = [];
    }
    return 'hit';
  }

  breakFang() {
    this.fang = false; G.run.fang = true;
    const h = this.head;
    Sfx.play('break'); G.hitstop = 0.28; FX.shake(18);
    FX.burst(h.x, h.y, 36, '#ffffff', { speed: 560, life: 0.9, size: 9, up: 380, grav: 800, z: 80 });
    FX.text(h.x, h.y - 150, 'FANG BROKEN', '#ffffff', 34);
    if (!G.save.linkSkill) {
      G.save.linkSkill = true; writeSave();
      G.toast = { text: 'LINK SKILL ACQUIRED: ALPHA LUNGE  [E]', t: 4 };
    }
  }

  drawGround(ctx) {
    const s = this.state, k = t => clamp(this.t / t, 0, 1);
    if (s === 'bite' && this.t < 1.0) {
      const kk = this.t < 0.55 ? this.t / 0.55 : (this.t - 0.55) / 0.45;
      tellCone(ctx, this.x, this.y, this.ang, 1.5, 200 + this.r * 0.5, clamp(kk, 0, 1));
    }
    if (!this.to && (s === 'pounce' || s === 'leap')) return;
    if (s === 'pounce') tellCircle(ctx, this.to.x, this.to.y, 150, k(this.pwind));
    if (s === 'leap') tellCircle(ctx, this.to.x, this.to.y, 150, 1);
    if (s === 'charge') tellLine(ctx, this.x, this.y, this.ang, 1300, 130, k(0.85));
    if (s === 'lunge') tellLine(ctx, this.x, this.y, this.ang, 520, 120, k(0.6), '255,205,70');
  }

  draw(ctx) {
    const s = this.state;
    if (s === 'lunge') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, this.head.x, this.head.y - 70, 60 + Math.sin(G.time * 40) * 10, '#ffd24a', 0.8);
      ctx.restore();
    }
    drawWolf(ctx, {
      x: this.x, y: this.y, z: this.z, fx: this.fx, s: this.s, phase: this.phaseAnim,
      jaw: this.jaw, crouch: this.crouch, down: this.down,
      spikes: true, fang: this.fang, style: 'boss', enraged: this.phase === 2,
      flash: this.flash, alpha: s === 'corpse' ? 0.75 : 1,
    });
  }
}
