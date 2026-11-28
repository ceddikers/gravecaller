'use strict';
// Wolves: the small enemies of the Ashen Kennel, and the shadows raised from them.

// Wolf silhouette in side profile. Used for fanglings, ridgebacks, Ashfang and their shadows.
// o: x, y, z, fx, s (scale), phase, jaw (0..1), crouch (0..1), down, spikes, fang,
//    style ('foe' | 'boss' | 'shadow'), enraged, flash, alpha
function drawWolf(ctx, o) {
  const shadow = o.style === 'shadow';
  const body = o.flash > 0 ? '#ffffff' : shadow ? '#06061a' : '#0d0a0d';
  const rim = shadow ? 'rgba(150,130,255,0.95)'
    : o.style === 'boss' ? (o.enraged ? 'rgba(255,110,40,0.95)' : 'rgba(255,150,80,0.6)')
    : 'rgba(255,90,80,0.5)';
  const eye = shadow ? '#9db4ff' : o.enraged ? '#ffb040' : '#ff5038';

  ctx.save();
  ctx.translate(o.x, o.y * TILT - (o.z || 0));
  ctx.scale(o.fx * o.s, o.s);
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;

  const cr = o.crouch || 0;
  const by = o.down ? -11 : -22 + cr * 7;       // body height
  const hy = o.down ? by + 1 : by - 11 + cr * 5; // head height
  const ph = o.phase || 0;

  // legs
  ctx.strokeStyle = body; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const legX = [-20, -13, 10, 17];
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const sw = o.down ? (i < 2 ? -12 : 12) : Math.sin(ph + i * 1.7) * 8;
    ctx.moveTo(legX[i], by + 4);
    ctx.lineTo(legX[i] + sw * 0.3 - 2, by / 2 + 3);
    ctx.lineTo(legX[i] + sw, 0);
  }
  ctx.stroke();
  // tail
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-24, by - 2);
  ctx.quadraticCurveTo(-40, by - 14 + Math.sin(ph * 0.5) * 4, -48, by + (o.down ? 8 : 2));
  ctx.stroke();

  // torso and chest
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-8, by, 21, 10, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, by - 3, 14, 13, 0, 0, TAU); ctx.fill();

  // back spikes
  if (o.spikes) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const sx = -24 + i * 7.5;
      ctx.moveTo(sx - 3, by - 7);
      ctx.lineTo(sx - 1, by - 19 - (i % 2) * 5 - (i > 3 ? 4 : 0));
      ctx.lineTo(sx + 5, by - 8);
    }
    ctx.fill();
  }

  // head: neck, ear, snout
  const jaw = o.jaw || 0;
  ctx.beginPath();
  ctx.moveTo(10, by - 12);
  ctx.lineTo(21, hy - 9);
  ctx.lineTo(19, hy - 21);   // ear tip
  ctx.lineTo(27, hy - 11);
  ctx.lineTo(43, hy - 4 - jaw * 3);  // snout top
  ctx.lineTo(44, hy + 0 - jaw * 3);  // nose
  ctx.lineTo(28, hy + 3);
  ctx.lineTo(16, by + 4);
  ctx.closePath();
  ctx.fill();
  // lower jaw
  ctx.beginPath();
  ctx.moveTo(24, hy + 2);
  ctx.lineTo(41, hy + 3 + jaw * 9);
  ctx.lineTo(26, hy + 8 + jaw * 4);
  ctx.closePath();
  ctx.fill();
  // fang
  if (o.fang) {
    ctx.fillStyle = o.flash > 0 ? '#ffffff' : '#e9e6f2';
    ctx.beginPath();
    ctx.moveTo(35, hy - 0.5 - jaw * 2); ctx.lineTo(37, hy + 9 - jaw * 2); ctx.lineTo(40, hy - 1 - jaw * 3);
    ctx.closePath(); ctx.fill();
  }

  // rim light along the back and skull
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(-8, by, 21, 10, 0, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, by - 3, 14, 13, 0, Math.PI * 1.2, Math.PI * 1.75); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(19, hy - 21); ctx.lineTo(27, hy - 11); ctx.lineTo(43, hy - 4 - jaw * 3); ctx.stroke();

  // eye
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 30, hy - 5, 7, eye, 1);
  ctx.fillStyle = '#fff4e0';
  ctx.fillRect(29, hy - 6, 3.5, 1.5);
  // glowing cracks when enraged
  if (o.enraged) {
    ctx.strokeStyle = 'rgba(255,120,40,0.8)'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-18, by - 4); ctx.lineTo(-10, by + 2); ctx.lineTo(-4, by - 3); ctx.lineTo(4, by + 3);
    ctx.moveTo(8, by - 10); ctx.lineTo(13, by - 2); ctx.lineTo(18, by - 6);
    ctx.stroke();
  }
  ctx.restore();
}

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
        // aim and lunge length track the target for 0.3 s, then lock; the telegraph shows the locked lunge
        if (tg && this.t < 0.3) {
          this.ang = angTo(this, tg);
          this.lungeDur = clamp((dist(this, tg) - tg.r) / d.lunge + 0.08, 0.26, 0.6);
        }
        this.fx = Math.cos(this.ang) >= 0 ? 1 : -1;
        if (this.t >= (ally ? 0.38 : 0.5)) { this.state = 'lunge'; this.t = 0; this.hitDone = false; }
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

  // Everything the lunge's moving hit circle can touch.
  lungeShape() {
    const hr = this.r * 0.7 + 6;
    return Shape.lane(this.x, this.y, this.ang, this.def.lunge * this.lungeDur + this.r * 0.6 + hr, hr * 2);
  }

  drawGround(ctx) {
    if (this.team === 'foe' && this.state === 'windup') {
      Shape.draw(ctx, this.lungeShape(), clamp(this.t / 0.5, 0, 1));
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
