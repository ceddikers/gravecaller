'use strict';
// Ashfang, the Kennel Alpha (E-rank boss). Rebuilt properly in milestone 3; for now only made
// to fit ground space, with telegraphs that match the hits exactly.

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
    this.tgt = null; this.dead = false; this.stutter = 0; this.ang2 = 0;
  }

  go(s) { this.state = s; this.t = 0; this.did = {}; }
  once(key) { if (this.did[key]) return false; this.did[key] = true; return true; }
  get down() { return this.state === 'staggered' || this.state === 'dying' || this.state === 'corpse'; }
  get head() { return { x: this.x + this.fx * 95, y: this.y }; }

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
    if (this.stutter > 0) { this.stutter -= dt; return; } // a hit freezes the boss for a beat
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
        if (this.t > 0.5 && this.t < 1.5) { this.jaw = 1; if (this.once('roar')) { Sfx.play('roar'); Cam.shake(14, 0.5); FX.ring(this.x, this.y, 40, 500, '#ff6a2a', 0.9, 10); } }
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
        // the second bite re-aims a little after the first, then locks so its telegraph is true
        if (this.t >= 0.55 && this.t < 0.62) this.ang2 = this.ang + clamp(angDiff(this.ang, angTo(this, p)), -0.7, 0.7);
        for (const [key, at] of [['a', 0.55], ['b', 1.0]]) {
          if (this.t >= at && this.once(key)) {
            if (key === 'b') face(this.ang2);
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
          Cam.shake(18, 0.4); Sfx.play('slam');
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
          Cam.shake(20, 0.45); Sfx.play('slam');
          FX.burst(this.x, this.y, 30, '#ffb080', { speed: 500, up: 260, grav: 600, life: 0.7 });
          FX.text(this.x, this.y, 'OPENING', '#ffe08a', 26, 200);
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
          Sfx.play('roar'); Sfx.play('howl'); Cam.shake(22, 0.7);
          FX.ring(this.x, this.y, 40, 700, '#ff5a1a', 1.0, 14);
          FX.burst(this.x, this.y, 60, '#ff6a20', { speed: 700, life: 1, size: 14, up: 300 });
          FX.text(this.x, this.y, 'ENRAGED', '#ff7a3a', 34, 230);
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

  // A bite's area, from where the bite lands (after `hops` 50-unit hops forward).
  biteShape(ang, hops) {
    const d = 50 * hops;
    return Shape.cone(this.x + Math.cos(this.ang) * d, this.y + Math.sin(this.ang) * d, ang, 1.5, 200);
  }

  snap() {
    const s = this.biteShape(this.ang, 0);
    Sfx.play('swingHeavy');
    FX.arc(s.x, s.y, s.ang, s.span, s.r, '#ff6a3a', { width: 40, life: 0.22, z: 50 });
    for (const t of hostilesOf('foe')) {
      if (t.dead) continue;
      if (dist(this, t) < this.r + t.r || Shape.hits(s, t)) t.takeHit(this.fang ? 14 : 10, this, { ang: this.ang });
    }
  }

  chargeShape() { return Shape.lane(this.x, this.y, this.ang, rayToEdge(this.x, this.y, this.ang, this.r + 6) + this.r, (this.r + 6) * 2); }
  lungeShape() { return Shape.lane(this.x, this.y, this.ang, Math.min(1400 * 0.32, rayToEdge(this.x, this.y, this.ang, this.r)) + this.r + 10, (this.r + 10) * 2); }

  onPerfectDodged(opts) { this.addStagger(opts.gold ? 60 : 18); }

  addStagger(v) {
    if (this.down || this.state === 'howl' || this.state === 'intro') return;
    this.stagger += v;
    if (this.stagger >= 100) {
      this.z = 0; this.stagger = 100;
      this.go('staggered');
      G.run.staggers++;
      Sfx.play('stagger'); feel(5, this);
      FX.text(this.x, this.y, 'STAGGERED', '#ffe07a', 32, 210);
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
      G.lockInput = true;
      Sfx.play('roar'); feel(6, this);
      FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
      for (const e of G.enemies) if (e !== this && !e.dead) e.die();
      G.hazards = [];
    }
    return 'hit';
  }

  breakFang() {
    this.fang = false; G.run.fang = true;
    const h = this.head;
    Sfx.play('break'); feel(5, this);
    FX.burst(h.x, h.y, 36, '#ffffff', { speed: 560, life: 0.9, size: 9, up: 380, grav: 800, z: 80 });
    FX.text(h.x, h.y, 'FANG BROKEN', '#ffffff', 34, 230);
    if (!G.save.linkSkill) {
      G.save.linkSkill = true; writeSave();
      G.toast = { text: 'LINK SKILL ACQUIRED: ALPHA LUNGE  [E]', t: 4 };
    }
  }

  drawGround(ctx) {
    const s = this.state, k = t => clamp(this.t / t, 0, 1);
    // a chain shows the next strike solid and the one after as an outline
    if (s === 'bite' && this.t < 0.55) {
      Shape.draw(ctx, this.biteShape(this.ang, 1), this.t / 0.55);
      Shape.draw(ctx, this.biteShape(this.ang, 2), 0, undefined, 'next');
    } else if (s === 'bite' && this.t < 1.0) {
      const a2 = this.t < 0.62 ? this.ang + clamp(angDiff(this.ang, angTo(this, this.tgt || G.player)), -0.7, 0.7) : this.ang2;
      Shape.draw(ctx, this.biteShape(a2, 1), (this.t - 0.55) / 0.45);
    }
    if (!this.to && (s === 'pounce' || s === 'leap')) return;
    if (s === 'pounce') Shape.draw(ctx, Shape.circle(this.to.x, this.to.y, 135), k(this.pwind));
    if (s === 'leap') Shape.draw(ctx, Shape.circle(this.to.x, this.to.y, 135), 1);
    if (s === 'charge') Shape.draw(ctx, this.chargeShape(), k(0.85));
    if (s === 'lunge') Shape.draw(ctx, this.lungeShape(), k(0.6), '255,205,70');
  }

  draw(ctx) {
    const s = this.state;
    if (s === 'lunge') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, this.head.x, this.head.y * TILT - 100, 60 + Math.sin(G.time * 40) * 10, '#ffd24a', 0.8);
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
