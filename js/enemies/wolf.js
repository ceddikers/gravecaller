'use strict';
// Wolves: the small enemies of the Ashen Kennel and the shadows raised from them, on the quadruped
// rig (rig/quad.js).

// ---------------------------------------------------------------- the pack

const WOLF = {
  // s: rig size (1 = a large dog; the hunter stands about 4.5 times a size-1 shoulder height)
  fangling: { hp: 42, r: 18, s: 1.3, speed: 215, dmg: 8, xp: 12, lunge: 620, soul: 0.4 },
  ridgeback: { hp: 200, r: 27, s: 1.85, speed: 185, dmg: 14, xp: 55, lunge: 600, spikes: true, armor: true, soul: 1 },
  // stands back and howls to drive the pack faster and harder; kill it first
  howler: { hp: 60, r: 19, s: 1.4, speed: 230, dmg: 6, xp: 25, lunge: 560, mane: true, soul: 0, howler: true },
  ashfang: { hp: 520, r: 40, s: 2.4, speed: 240, dmg: 20, xp: 0, lunge: 720, spikes: true, armor: true, fang: true, mane: true, soul: 0 },
};

const GRAV = 1300;

// The numbers for any enemy: a wolf's are above, the other monsters' are in their kits.
const mobDef = type => WOLF[type] || KITS[type].def;

// One class serves enemies (team 'foe') and raised shadows (team 'ally').
//
// Reactions follow the hit's weight tier (see combat/combat.js):
//   1 flinch (and a light stagger on unarmoured wolves) · 2 stumble back · 3 knocked back, or
//   launched by a launcher · 4 knocked down, slides, gets up. Armour (Ridgeback) takes a tier less.
// Deaths are chosen by the killing hit: crumple, thrown, or cut down mid-lunge; then the body
// dissolves into shade.
class Wolf {
  constructor(type, x, y, team, grade = 0) {
    const d = mobDef(type);
    this.type = type; this.def = d; this.team = team; this.grade = grade;
    this.x = x; this.y = y; this.z = 0; this.vz = 0; this.r = d.r;
    const mult = team === 'ally' ? GRADE_MULT[grade] : 1;
    this.maxHp = this.hp = d.hp * mult * (team === 'ally' ? 1.6 : 1);
    this.dmg = d.dmg * mult;
    this.ang = rand(TAU);
    this.state = 'spawn'; this.t = 0;
    this.strafe = pick([-1, 1]); this.wait = rand(0.4, 1.6);
    this.kx = 0; this.ky = 0; this.flash = 0;
    this.hasToken = false; this.hitDone = false;
    this.lungeDur = 0.3; this.boost = 1; this.forced = null; this.forcedT = 0;
    this.buffT = 0; this.howlCd = rand(2.5, 4); this.react = 0; this.downT = 0; this.rollSide = 1; this.tumble = 0;
    this.dead = false; this.gone = false; this.death = null;
    this.hitF = 0; this.hitS = 0; this.hopT = 9; this.hopH = 0; this.snarl = rand(1, 4); this.glint = false;
    this.rig = this.newRig(d, x, y);
    this.rig.onStep = (ft, sp) => { if (sp > 200 && Math.random() < 0.35) FX.dust(ft.x, ft.y, 1, null, { speed: 40, size: 4 * d.s, life: 0.3 }); };
    this.lx = x; this.ly = y;
  }

  get buffed() { return this.buffT > 0; }

  // What other monsters change (see monsters/monster.js)
  newRig(d, x, y) { return new Quad(d.s, x, y, this.ang); }
  get gore() { return this.team === 'ally' ? ['#e8dcff', '#8a6cff', '#3a2488'] : ['#ffd0a0', '#c02a20', '#4c0c14']; }
  cry(what) { Sfx.play(what === 'die' ? 'wolfDie' : what, this.def.s); }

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
    if (this.state === 'chase') { this.boost = boost; this.glint = false; this.startWindup(target); this.t = 0.2; }
  }

  startWindup(tg) {
    this.state = 'windup'; this.t = 0; this.glint = false;
    this.lungeAng = angTo(this, tg);
    if (this.team === 'foe') { this.hasToken = true; G.tokens++; }
    Sfx.play('growl', this.def.s);
  }

  windDur() { return this.team === 'ally' ? 0.38 : this.buffed ? 0.4 : 0.5; }

  update(dt) {
    if (this.dead) { this.updateDeath(dt); return; }
    this.flash -= dt; this.t += dt; this.forcedT -= dt; this.buffT -= dt; this.howlCd -= dt; this.hopT += dt;
    const d = this.def, ally = this.team === 'ally';
    const spd = d.speed * (this.buffed ? 1.3 : 1);
    const tg = this.pickTarget();
    const ox = this.x, oy = this.y;
    let face = null;   // where the body should turn this step

    // knockback slides the body; much less friction once it is down
    this.x += this.kx * dt; this.y += this.ky * dt;
    const kd = Math.exp(-(this.state === 'down' || this.state === 'air' ? 2.6 : 8) * dt);
    this.kx *= kd; this.ky *= kd;

    if (ally && this.z < 30 && Math.random() < dt * 2.5) FX.flame(this.x + pick([-1, 1]) * this.r * rand(0.9, 1.25), this.y + rand(-6, 2), { z: 0, h: 10 + 4 * d.s, w: 4 + d.s, life: 0.5 });
    if (this.buffed && Math.random() < dt * 9) FX.flame(this.x + rand(-1, 1) * this.r * 0.6, this.y + rand(-4, 4), { z: d.s * 16, h: 18 * d.s, w: 5.5 * d.s, life: 0.5, ember: true });

    switch (this.state) {
      case 'spawn':
        if (this.t > 0.5) { this.state = 'chase'; this.t = 0; }
        break;

      case 'chase': {
        const goal = tg || (ally ? G.player : null);
        if (!goal) break;
        const dd = dist(this, goal), a = angTo(this, goal);
        if (d.howler && !ally) { face = this.howlerMove(dt, goal, dd, a, spd); break; }
        const ring = tg ? 190 + goal.r : 120;
        if (dd > ring + 40) {
          this.x += Math.cos(a) * spd * dt; this.y += Math.sin(a) * spd * dt;
          face = a;
        } else if (tg) {
          // circle the target while waiting for a turn to attack
          const sa = a + Math.PI / 2 * this.strafe;
          const push = dd < ring - 40 ? -0.6 : 0;
          const mx = Math.cos(sa) * 0.55 + Math.cos(a) * push, my = Math.sin(sa) * 0.55 + Math.sin(a) * push;
          this.x += mx * spd * dt; this.y += my * spd * dt;
          face = Math.atan2(my, mx);
          this.wait -= dt;
          if (this.wait <= 0 && (ally || G.tokens < 2)) { this.boost = 1; this.startWindup(tg); }
        }
        break;
      }

      case 'windup': {
        // aim and lunge length track the target for 0.3 s, then lock; the telegraph shows the locked lunge
        if (tg && this.t < 0.3) {
          this.lungeAng = angTo(this, tg);
          this.lungeDur = clamp((dist(this, tg) - tg.r) / d.lunge + 0.08, 0.26, 0.6);
        }
        face = this.lungeAng;
        if (this.t >= 0.3 && !this.glint) {
          this.glint = true;   // the aim is locked: its eyes flash, its claws bite the floor
          const J = this.rig.J, c = ally ? { c: '#9a8cff', life: 0.22 } : { c: '#ffb04a', dark: '#3a0a06', life: 0.22 };
          if (J) { FX.cut(J.head.x, J.head.y, J.head.u + 2, 0, 34 + d.s * 10, 2.2, c); FX.cut(J.head.x, J.head.y, J.head.u + 2, Math.PI / 2, 20 + d.s * 6, 1.8, c); }
          FX.dust(this.x - Math.cos(this.lungeAng) * 14 * d.s, this.y - Math.sin(this.lungeAng) * 14 * d.s, 3, this.lungeAng + Math.PI, { speed: 90, size: 4 * d.s });
        }
        // the weight rocks back onto the hind legs before the spring
        const k = clamp(this.t / this.windDur(), 0, 1);
        this.x -= Math.cos(this.lungeAng) * 22 * (1 - k) * dt; this.y -= Math.sin(this.lungeAng) * 22 * (1 - k) * dt;
        if (this.t >= this.windDur()) { this.state = 'lunge'; this.t = 0; this.hitDone = false; this.rig.squash(1.08); this.snapped = false; Sfx.play('pounce', d.s); FX.dust(this.x, this.y, 5, this.lungeAng + Math.PI, { speed: 190, size: 5 * d.s }); }
        break;
      }

      case 'lunge': {
        const k = this.t / this.lungeDur;
        this.x += Math.cos(this.lungeAng) * d.lunge * dt; this.y += Math.sin(this.lungeAng) * d.lunge * dt;
        this.z = Math.sin(Math.PI * clamp(k, 0, 1)) * 12 * d.s;
        face = this.lungeAng;
        if (!this.hitDone) {
          const hx = this.x + Math.cos(this.lungeAng) * this.r * 0.6, hy = this.y + Math.sin(this.lungeAng) * this.r * 0.6;
          const dmg = this.dmg * this.boost * (this.buffed ? 1.3 : 1);
          if (hitCircle(this, hx, hy, this.r * 0.7 + 6, dmg, { ang: this.lungeAng, kb: 160, stagger: ally ? 1.5 * this.boost : 0, tier: ally ? 2 : 1 })) {
            this.hitDone = true;
            this.snap(hx, hy);
          }
        }
        if (this.t >= this.lungeDur) {
          if (!this.snapped) this.snap(this.x + Math.cos(this.lungeAng) * this.r, this.y + Math.sin(this.lungeAng) * this.r);
          this.state = 'recover'; this.t = 0; this.z = 0; this.releaseToken(); this.hopT = 9;
          this.rig.squash(0.9);
          FX.dust(this.x, this.y, 3, this.lungeAng, { speed: 110, size: 5 * d.s });
          // momentum carries into a short skid
          this.kx = Math.cos(this.lungeAng) * 220; this.ky = Math.sin(this.lungeAng) * 220;
        }
        break;
      }

      case 'recover':
        face = this.lungeAng;
        if (this.t >= (ally ? 0.3 : 0.5)) this.toChase();
        break;

      case 'howl':
        face = tg ? angTo(this, tg) : this.ang;
        if (this.t > 0.85 && !this.howled) {
          this.howled = true;
          Sfx.play('packHowl');
          FX.ring(this.x, this.y, 20, 520, '#ff7a3a', 0.9, 8);
          for (const o of G.enemies) {
            if (o === this || o.dead || o.isBoss || dist(this, o) > 560) continue;
            o.buffT = 6;
            FX.ring(o.x, o.y, 10, 50 + o.r, '#ff7a3a', 0.4, 4);
          }
        }
        if (this.t > 1.5) { this.howlCd = rand(6, 8); this.toChase(); }
        break;

      default: this.stepReact(dt);
    }

    if (face !== null) {
      const rate = this.state === 'windup' || this.state === 'lunge' ? 16 : 8;
      this.ang = turnToward(this.ang, face, rate * dt);
    }

    // keep wolves from stacking on each other
    if (this.state !== 'air') {
      const pack = ally ? G.allies : G.enemies;
      for (const o of pack) {
        if (o === this || o.dead || o.isBoss) continue;
        const dx = this.x - o.x, dy = this.y - o.y, dd = Math.hypot(dx, dy), min = this.r + o.r;
        if (dd > 0 && dd < min) { this.x += dx / dd * (min - dd) * 0.5; this.y += dy / dd * (min - dd) * 0.5; }
      }
    }
    keepInRoom(this);
    this.animate(dt, ox, oy, tg);
  }

  // Reeling, thrown, down or getting up: the same for every enemy.
  stepReact(dt) {
    switch (this.state) {
      case 'stagger':
      case 'stumble':
        if (this.t >= this.react) this.toChase();
        break;

      case 'air':
        this.vz -= GRAV * dt; this.z += this.vz * dt;
        this.tumble += dt * 7 * this.rollSide;
        if (this.z <= 0) this.land();
        break;

      case 'down':
        if (Math.hypot(this.kx, this.ky) > 120 && Math.random() < dt * 30) FX.dust(this.x, this.y, 1, Math.atan2(this.ky, this.kx) + Math.PI, { speed: 60, size: 6 * this.def.s });
        if (this.t >= this.downT) { this.state = 'getup'; this.t = 0; }
        break;

      case 'getup':
        if (this.t >= 0.42) this.toChase();
        break;
    }
  }

  // Howlers keep their distance, run from a close hunter, and howl when the pack is fighting.
  howlerMove(dt, goal, dd, a, spd) {
    const packAlive = G.enemies.some(o => o !== this && !o.dead && !o.isBoss);
    if (packAlive && this.howlCd <= 0 && dd > 220) {
      this.state = 'howl'; this.t = 0; this.howled = false;
      Sfx.play('growl', 1.2);
      return a;
    }
    if (!packAlive && dd < 260) { this.startWindup(goal); return a; }
    let mx = 0, my = 0;
    if (dd < 300) { mx = -Math.cos(a); my = -Math.sin(a); }                  // too close: run
    else if (dd > 440) { mx = Math.cos(a) * 0.7; my = Math.sin(a) * 0.7; }   // too far: come back
    else { const sa = a + Math.PI / 2 * this.strafe; mx = Math.cos(sa) * 0.35; my = Math.sin(sa) * 0.35; }
    this.x += mx * spd * dt; this.y += my * spd * dt;
    // cornered against a wall: turn and fight
    if (dd < 120) this.startWindup(goal);
    return mx || my ? Math.atan2(my, mx) : a;
  }

  // the jaws clap shut
  snap(x, y) {
    this.snapped = true; this.snapT = this.t;
    FX.bite(x, y, 25 * this.def.s, 13 + 8 * this.def.s, this.team === 'ally' ? '#b0a0ff' : '#ffc09a');
  }

  // a body that lands hard bounces (looks only: the fight still has it on the floor)
  hop(h) { this.hopT = 0; this.hopH = h; }
  get hopZ() {
    const a = this.hopT / 0.2, b = (this.hopT - 0.2) / 0.13;
    return a < 1 ? Math.sin(Math.PI * a) * this.hopH : b < 1 ? Math.sin(Math.PI * b) * this.hopH * 0.3 : 0;
  }

  toChase() {
    this.state = 'chase'; this.t = 0;
    this.wait = this.team === 'ally' ? rand(0.3, 0.9) : rand(0.9, 2.2);
    this.strafe = pick([-1, 1]);
  }

  land() {
    this.z = 0;
    this.state = 'down'; this.t = 0; this.downT = 0.55;
    this.rig.squash(0.8); this.hop(11 * this.def.s);
    FX.bitBurst(this.x, this.y, 3, 8, { speed: 190, up: 200, cols: ['#b8a894', '#7a6c62', '#4a4048'] });
    Sfx.play('thud', this.def.s);
    FX.dust(this.x, this.y, 7, null, { speed: 150, size: 7 * this.def.s, life: 0.6 });
  }

  launch(ang, vz) {
    this.releaseToken();
    this.state = 'air'; this.t = 0; this.vz = vz;
    this.rollSide = Math.random() < 0.5 ? -1 : 1; this.tumble = 0;
    this.kx = Math.cos(ang) * 120; this.ky = Math.sin(ang) * 120;
  }

  knockdown(ang, speed) {
    this.releaseToken();
    this.state = 'air'; this.t = 0; this.vz = 260;
    this.rollSide = Math.random() < 0.5 ? -1 : 1; this.tumble = 0;
    this.kx = Math.cos(ang) * speed; this.ky = Math.sin(ang) * speed;
  }

  takeHit(dmg, src, opts = {}) {
    if (this.dead || this.state === 'spawn') return null;
    this.hp -= dmg; this.flash = 0.11;
    const ang = opts.ang || 0, armor = !!this.def.armor;
    // which way the blow goes through the body: forward (+) or back, to its right (+) or left
    this.hitF = Math.cos(angDiff(this.ang, ang)); this.hitS = Math.sin(angDiff(this.ang, ang)); this.hitT = this.rig.time;
    const gore = this.gore;
    FX.bitBurst(this.x, this.y, 18 * this.def.s, 3 + (opts.tier || 1) * 2, { ang, spread: 0.7, speed: 170 + (opts.tier || 1) * 60, up: 160, cols: gore });
    const tier = Math.max(1, (opts.tier || 1) - (armor ? 1 : 0));
    if (this.hp <= 0) { this.die(opts); return 'hit'; }
    this.rig.flinch(ang, 60 + tier * 30);
    if (this.team === 'ally') FX.flame(this.x, this.y, { z: this.r, h: 20, w: 7, life: 0.5 });

    // already off its feet: hits keep it in the air (a juggle) or just land on it
    if (this.state === 'air') { this.vz = Math.max(this.vz, 250); this.kx += Math.cos(ang) * 60; this.ky += Math.sin(ang) * 60; return 'hit'; }
    if (this.state === 'down' || this.state === 'getup') { this.downT = Math.max(this.downT, this.t + 0.2); return 'hit'; }

    const kb = (opts.kb || 100) * (armor ? 0.35 : 1);
    if (this.state === 'howl' && tier >= 1) this.howlCd = 3;   // any hit breaks the howl
    if (opts.launch && !armor) { this.launch(ang, 430); this.cry('yelp'); return 'hit'; }
    if (tier >= 4 || (tier >= 3 && (opts.kb || 0) >= 500)) { this.knockdown(ang, 300 + kb * 0.5); this.cry('yelp'); return 'hit'; }
    this.kx = Math.cos(ang) * kb; this.ky = Math.sin(ang) * kb;
    if (tier >= 2 || this.state === 'howl') {
      this.releaseToken();
      this.state = 'stumble'; this.t = 0; this.react = 0.3 + tier * 0.08;
      if (tier >= 3) { this.kx *= 1.4; this.ky *= 1.4; this.cry('yelp'); }
    } else if (!armor && ['windup', 'chase', 'recover', 'stagger'].includes(this.state)) {
      this.releaseToken();
      this.state = 'stagger'; this.t = 0; this.react = 0.3;
    }
    return 'hit';
  }

  die(opts = {}) {
    if (this.dead) return;
    const tier = opts.tier || 1, ang = opts.ang === undefined ? this.ang + Math.PI : opts.ang;
    let kind = 'crumple';
    if (this.state === 'lunge') kind = 'cut';
    else if (opts.launch || tier >= 3 || this.state === 'air') kind = 'thrown';
    this.dead = true; this.releaseToken(); this.hp = 0; this.flash = 0.12;
    this.death = { kind, t: 0, landed: kind === 'crumple' };
    // the killing cut goes right through
    this.hitF = Math.cos(angDiff(this.ang, ang)); this.hitS = Math.sin(angDiff(this.ang, ang)); this.hopT = 9;
    const al = this.team === 'ally', tone = al ? { c: '#8a6cff', life: 0.3 } : { c: '#ff5a3a', dark: '#2a0408', life: 0.3 };
    FX.cut(this.x, this.y, 16 * this.def.s, rand(-0.7, -0.2) + (Math.cos(ang) < 0 ? Math.PI / 2 : 0), 120 + 50 * this.def.s, 5, tone);
    FX.bitBurst(this.x, this.y, 18 * this.def.s, 16, { ang, spread: 1.1, speed: 360, up: 300, life: 0.7, cols: this.gore });
    this.rollSide = Math.random() < 0.5 ? -1 : 1;
    if (kind === 'thrown') {
      this.vz = Math.max(this.vz, 220 + tier * 35);
      this.kx = Math.cos(ang) * (170 + tier * 45); this.ky = Math.sin(ang) * (170 + tier * 45);
    } else if (kind === 'cut') {
      this.vz = 110;
      this.kx = Math.cos(this.lungeAng) * this.def.lunge * 0.75; this.ky = Math.sin(this.lungeAng) * this.def.lunge * 0.75;
    } else {
      this.kx = Math.cos(ang) * 90; this.ky = Math.sin(ang) * 90; this.z = 0;
    }
    G.corpses.push(this);
    this.cry('die');
    const col = this.team === 'ally' ? '#6a4cff' : '#ff4a3a';
    FX.burst(this.x, this.y, 8 + this.r * 0.4, col, { speed: 260, life: 0.5, z: this.r });
    if (this.team === 'foe') {
      gainXp(this.def.xp);
      dropSoul(this.type, this.x, this.y);
    }
  }

  // The body after death: it flies or slides, lands, lies still, then burns away as shade.
  updateDeath(dt) {
    const D = this.death;
    D.t += dt; this.flash -= dt; this.hopT += dt;
    this.x += this.kx * dt; this.y += this.ky * dt;
    const kd = Math.exp(-(D.landed ? 3.2 : 0.6) * dt);
    this.kx *= kd; this.ky *= kd;
    if (!D.landed) {
      this.vz -= GRAV * dt; this.z += this.vz * dt;
      this.tumble += dt * (D.kind === 'cut' ? 9 : 6) * this.rollSide;
      if (this.z <= 0) {
        this.z = 0; D.landed = true; D.landT = D.t;
        this.rig.squash(0.78); this.hop(15 * this.def.s);
        Sfx.play('thud', this.def.s);
        FX.dust(this.x, this.y, 8, null, { speed: 160, size: 7 * this.def.s, life: 0.6 });
      }
    } else if (Math.hypot(this.kx, this.ky) > 100 && Math.random() < dt * 30) {
      FX.dust(this.x, this.y, 1, Math.atan2(this.ky, this.kx) + Math.PI, { speed: 50, size: 6 * this.def.s });
    }
    keepInRoom(this);
    // dissolve
    // the body blackens into shade, then burns away upward in black flame
    const start = (D.landT || 0) + 0.7;
    if (D.landed && D.t > start) {
      const k = (D.t - start) / 1.1;
      this.shade = clamp(k * 2.5, 0, 1);
      if (Math.random() < dt * 55 * this.def.s * (1 - k * 0.5)) {
        const a = rand(TAU), r = rand(0, this.r * 1.1);
        FX.flame(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r * 0.6, {
          z: rand(2, 10) * this.def.s, h: rand(22, 40) * this.def.s * (1 - k * 0.4), w: rand(5, 9) * this.def.s, life: rand(0.45, 0.8), rise: 45,
        });
      }
      this.fade = clamp(1 - (k - 0.35) / 0.65, 0, 1);
      if (k >= 1) this.gone = true;
    }
    this.animate(dt, this.x, this.y, null);
  }

  // Turns the state into a pose for the rig and steps it.
  animate(dt, ox, oy, tg) {
    const R = this.rig, d = this.def, st = this.state, k = this.t, now = R.time;
    const rvx = (this.x - this.lx) / dt, rvy = (this.y - this.ly) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z + this.hopZ; R.vx = rvx; R.vy = rvy; R.ang = this.ang;
    R.lookAt = tg && !['stagger', 'stumble', 'air', 'down'].includes(st) ? angTo(this, tg) : null;
    const pant = Math.max(0, Math.sin(now * 9)) * 0.25, F = this.hitF, S = this.hitS, ease = (a, b) => smooth(clamp((k - a) / (b - a), 0, 1));
    // shaking itself out: a quick roll from side to side that dies away
    const shake = (t, dur) => (t > 0 && t < dur ? Math.sin(t * 46) * 0.3 * (1 - t / dur) : 0);
    let p;
    if (this.dead) {
      const D = this.death, side = this.rollSide * 1.45;
      if (!D.landed) p = qpose({ legs: 'flail', jaw: 0.9, ears: 1, tail: -0.4, arch: -4 * F, headPitch: F > 0 ? 0.5 : -0.4, pitch: D.kind === 'cut' ? this.tumble * 0.5 : 0, roll: this.tumble, k: 3 });
      else if (D.kind === 'crumple' && D.t < 0.42) {
        // the blow rocks it, the front legs go, then the rest of it follows
        const a = D.t;
        p = a < 0.12 ? qpose({ crouch: 3, pitch: 0.2 * -F, roll: S * 0.45, headPitch: 0.6, headYaw: S * 0.7, jaw: 1, ears: 1, arch: 2, k: 3 })
          : qpose({ legs: a < 0.26 ? 'walk' : 'fold', crouch: 7 + a * 10, pitch: -0.34, roll: side * clamp((a - 0.2) * 3, 0, 0.6), headPitch: -0.7, headYaw: S * 0.4, jaw: 0.5, ears: 1, tail: -0.5, arch: 3, k: 1.7 });
      } else {
        const q = D.t - (D.landT || 0.42), twitch = q > 0.1 && q < 0.5;
        p = qpose({ legs: 'lie', crouch: 13, roll: side, headPitch: twitch ? -0.1 : -0.5, jaw: twitch ? 0.6 : 0.35, ears: 1, tail: -0.6, arch: twitch ? -2.5 : 0, k: twitch ? 1.5 : 1 });
      }
    } else if (st === 'windup') {
      // sinks with its chest to the floor and its haunches high, hackles up, shivering; once the aim
      // is locked it coils right back
      const w = ease(0, 0.2), lock = ease(0.28, this.windDur() - 0.04), tr = Math.sin(now * 62) * 0.03 * w;
      p = qpose({ crouch: 4.5 * w + 3 * lock, pitch: -0.26 * w + 0.12 * lock + tr, roll: tr, headPitch: -0.42 * w, neck: -0.5 * w - 0.6 * lock, arch: 1.2 * w + 3.2 * lock, bristle: w, ears: 1, jaw: 0.4 + 0.25 * lock + Math.sin(now * 40) * 0.06, tail: -0.1 + 0.5 * lock, k: 1.7 });
    } else if (st === 'lunge') {
      // springs off its hind legs, stretches out with its jaws wide, then bites and reaches for the floor
      const q = clamp(k / this.lungeDur, 0, 1), shut = this.snapped;
      p = q < 0.2 ? qpose({ legs: 'spring', crouch: -1, pitch: 0.34, stretch: 1.04, arch: -2, neck: 0.3, jaw: 0.7, ears: 1, bristle: 0.6, headPitch: -0.1, tail: 0.1, k: 4 })
        : q < 0.68 ? qpose({ legs: 'lunge', crouch: -1, pitch: 0.12 - q * 0.2, stretch: 1.04, arch: -3, neck: 1, jaw: shut ? 0 : 1, ears: 1, bristle: 0.3, headPitch: shut ? -0.5 : 0.25, headYaw: shut ? Math.sin(now * 50) * 0.35 : 0, tail: 0.05, k: 3.2 })
          : qpose({ legs: 'reach', crouch: 0, pitch: -0.26, arch: 1, neck: 0.8, jaw: shut ? 0.05 : 1, ears: 1, headPitch: shut ? -0.5 : 0.1, headYaw: shut ? Math.sin(now * 50) * 0.35 : 0, tail: 0.5, k: 3 });
    } else if (st === 'recover') {
      // the front legs take the weight, the haunches catch up and swing round; then it shakes its head
      const r = ease(0.1, 0.36);
      p = qpose({ crouch: 7 * (1 - r) + 1.5, pitch: -0.28 * (1 - r), roll: this.strafe * 0.2 * (1 - r), arch: 3.4 * (1 - r), neck: -0.3, jaw: 0.3, ears: 0.5, headPitch: -0.35 * (1 - r), headYaw: k > 0.24 ? Math.sin(k * 40) * 0.35 * (1 - ease(0.24, 0.5)) : 0, tail: 0.5 - 0.4 * r, k: 2 });
    } else if (st === 'stagger' || st === 'stumble') {
      // thrown the way the blow went: the head whips round, the body rolls and buckles, then it finds its feet
      const hard = st === 'stumble', r = 1 - ease(hard ? 0.14 : 0.08, this.react);
      const a = (hard ? 1.6 : 1) * r;
      p = qpose({
        crouch: (hard ? 6 : 3.5) * r, pitch: 0.2 * -F * a, roll: S * 0.36 * a + (hard ? shake(k - this.react * 0.62, this.react * 0.4) : 0),
        headPitch: (F < 0 ? 0.6 : -0.55) * a, headYaw: S * 0.75 * a, neck: -0.7 * r * (F < 0 ? 1 : -0.4), arch: (F < 0 ? 2.6 : -2) * a,
        ears: 1, jaw: 0.25 + 0.75 * r, tail: -0.35, k: k < 0.1 ? 4 : 1.6,
      });
    } else if (st === 'air') {
      p = qpose({ legs: 'flail', jaw: 0.8 + Math.sin(now * 20) * 0.2, ears: 1, tail: -0.3, roll: this.tumble, pitch: Math.sin(this.tumble * 0.8) * 0.3, arch: 3 * Math.sin(this.tumble), headPitch: -0.3, k: 3 });
    } else if (st === 'down') {
      const still = k > this.downT - 0.16;
      p = qpose({ legs: 'lie', crouch: 13, roll: this.rollSide * (still ? 1.1 : 1.45), headPitch: still ? 0.2 : -0.2, jaw: 0.3 + pant, ears: 1, tail: -0.5, arch: k < 0.14 ? -3 : 1, k: k < 0.34 ? 1.6 : 1.1 });
    } else if (st === 'getup') {
      // rolls onto its belly, shoves up on its front legs, drags the hind end up, shakes itself
      const g = clamp(k / 0.42, 0, 1), up = smooth(clamp((g - 0.2) / 0.5, 0, 1));
      p = qpose({ legs: g < 0.25 ? 'fold' : 'walk', crouch: 9 * (1 - up), pitch: 0.36 * Math.sin(Math.PI * clamp((g - 0.1) / 0.7, 0, 1)), roll: this.rollSide * 1.45 * (1 - smooth(Math.min(1, g * 2.6))) + shake(g - 0.62, 0.4), arch: -2 * (1 - up), headPitch: -0.3 * (1 - g), bristle: g, jaw: 0.3, ears: 0.7, tail: -0.2, k: 2 });
    } else if (st === 'howl') {
      // drops its head and fills its lungs, then throws its whole front up into the howl
      const dip = Math.sin(Math.PI * clamp(k / 0.5, 0, 1)), h = ease(0.42, 0.78), out = k > 0.8 && k < 1.38, v = out ? Math.sin(now * 34) * 0.04 : 0;
      p = qpose({ crouch: 5 * dip + 2 * h, pitch: -0.22 * dip * (1 - h) + 0.46 * h + v, headPitch: -0.6 * dip * (1 - h) + 1.15 * h + v, neck: -0.6 * dip * (1 - h) + 0.6 * h, arch: 2.5 * dip * (1 - h) - 3 * h, bristle: h, jaw: out ? 1 : 0.1, ears: h, tail: -0.1 - 0.2 * h, k: 1.8 });
    } else if (st === 'spawn') {
      // up out of the dark, low and bristling
      const q = clamp(k / 0.5, 0, 1);
      p = qpose({ crouch: 11 * (1 - q), pitch: -0.2 * (1 - q), headPitch: -0.4 * (1 - q), bristle: 1 - q * 0.5, arch: 3 * (1 - q), jaw: 0.5 * q, ears: 0.8, k: 1.4 });
    } else {
      const sp = Math.hypot(rvx, rvy), near = tg && dist(this, tg) < 300, run = sp > d.speed * 0.8;
      // closing in it runs flat out; near its prey it prowls, head low, shoulders rolling, and now and
      // then bares its teeth and bristles
      this.snarl -= dt;
      if (this.snarl < -0.5) this.snarl = rand(1.6, 4.5);
      const bare = near && this.snarl < 0 ? Math.sin(Math.PI * clamp(-this.snarl / 0.5, 0, 1)) : 0, prowl = near && !run ? 1 : 0;
      p = qpose({
        jaw: 0.1 + pant * clamp(sp / 150, 0, 1) + bare * 0.55, ears: Math.max(this.buffed ? 0.7 : 0.15, run ? 0.7 : 0, bare), tail: run ? 0.75 : this.team === 'ally' ? 0.45 : 0.25,
        crouch: run ? 2 : prowl * 3.2 + bare, pitch: prowl * -0.07, headPitch: prowl * -0.28 - bare * 0.15 + (run ? -0.1 : 0), neck: run ? 0.5 : prowl * 0.25 + bare * 0.5,
        roll: prowl * Math.sin(R.phase * TAU) * 0.06, arch: prowl * 1.1 + bare, bristle: Math.max(this.buffed ? 0.8 : 0, prowl * 0.3, bare),
      });
    }
    R.t = p;
    R.update(dt);
  }

  // Everything the lunge's moving hit circle can touch.
  lungeShape() {
    const hr = this.r * 0.7 + 6;
    return Shape.lane(this.x, this.y, this.lungeAng, this.def.lunge * this.lungeDur + this.r * 0.6 + hr, hr * 2);
  }

  drawGround(ctx) {
    if (this.dead) return;
    if (this.team === 'foe' && this.state === 'windup') {
      Shape.draw(ctx, this.lungeShape(), clamp(this.t / this.windDur(), 0, 1));
    }
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    const d = this.def;
    let a = this.state === 'spawn' ? clamp(this.t / 0.5, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    renderQuad(ctx, J, G.settings.style, this.team === 'ally' ? 'shadow' : 'foe', {
      rig: this.rig, ...this.lit, size: d.s, bulk: d.armor ? 1.2 : 1, spikes: d.spikes, fang: d.fang, mane: d.mane, alpha: a,
      tint: this.flash > 0 ? { color: '#ffffff', a: this.flash > 0.5 ? 1 : Math.min(0.67, this.flash * 7) }
        : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : null,
      eyeBright: this.state === 'windup' && !this.dead ? 1 + clamp(this.t / this.windDur(), 0, 1) * 1.4 : this.state === 'spawn' ? 2.4 : this.buffed ? 1.6 : this.dead ? 0.3 : 1,
      // the moment it is in, so its sprite changes the instant it does
      cue: (this.dead ? 'dead' + (this.death.landed ? 1 : 0) : this.state) + (this.state === 'lunge' ? Math.floor(this.t / this.lungeDur * 5) + (this.snapped ? 's' : '') : ''),
      fast: ['lunge', 'stagger', 'stumble', 'air'].includes(this.state) || (this.dead && this.death.t < 0.6),
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    });
  }
}
