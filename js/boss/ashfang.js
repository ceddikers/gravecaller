'use strict';
// Ashfang, the Kennel Alpha (E-rank boss). Design: docs/plan/03-bosses.md section 6.1.
//
// The question the fight asks: "where is he about to be?" He always commits in a straight line or a
// single leap, and the wind-up shows where it ends. Three acts in a fixed order; each act is a fixed
// list of sets; who and where a move targets reacts to the hunter.

const ASH = {
  // A 3–4 minute first clear for a hunter who has just come up the road (about level 2).
  hp: 8400, r: 58, size: 3.2, speed: 180,
  // Move briefs. kind sets the minimum warning: melee 0.45–0.7 s, area 1.2 s+, signature 2 s+.
  moves: {
    snap: { kind: 'melee', tell: 0.55, chain: 0.85, third: 1.4, dmg: 18, warn: 'head drops low, shoulders roll; before the third bite (Act II on) he rears his head up and hangs there', impact: 'two cone bites, or three; each after the first re-aims a little', after: 'planted for half a second, or longer after the third' },
    pounce: { kind: 'area', tell: 1.25, next: 0.85, air: 0.5, dmg: 25, r: 135, warn: 'deep crouch, tail goes stiff', impact: 'a circle on your spot', after: 'heavy landing: an opening of 0.7 s' },
    charge: { kind: 'area', tell: 1.25, next: 0.8, speed: 1150, dmg: 23, warn: 'scrapes a paw twice', impact: 'a lane to the wall', after: 'wall: dazed 1.4 s; a cage door: buried 2.8 s' },
    lunge: { kind: 'melee', tell: 0.65, dur: 0.3, speed: 1400, dmg: 32, counter: true, warn: 'blue flash on the body, low growl', impact: 'a short, fast lane', after: 'countered: knocked down 2.5 s' },
    call: { kind: 'signature', tell: 2.1, warn: 'howls at a cage; its door rattles', impact: 'fanglings pour out of that door', after: 'the cage stands open until collapsed' },
    feed: { kind: 'check', tell: 1.6, dur: 6, warn: 'drags the carcass to the centre', impact: 'eats; his health climbs', after: 'broken: flung down for 3 s, the carcass gone' },
  },
  // Acts: health gate, sets in order, and gap: the damage window between sets. snap3 = three bites,
  // pounce3 = three pounces, charge2 = two charges, call2 = two doors, charge5 = the finale.
  acts: [
    { name: 'The Alpha', gate: 0.6, gap: [0.8, 1.2], sets: [['snap'], ['pounce'], ['call'], ['charge'], ['snap', 'lunge'], ['pounce', 'snap'], ['charge'], ['lunge']] },
    { name: 'The Kennel Opens', gate: 0.25, gap: [0.65, 0.95], sets: [['pounce3'], ['snap3'], ['call2'], ['charge2'], ['snap3', 'lunge'], ['charge', 'pounce'], ['lunge', 'charge']] },
    { name: 'Last of the Pack', gate: 0, gap: [0.65, 0.95], sets: [['snap3', 'lunge'], ['pounce3'], ['charge5'], ['snap3'], ['lunge', 'pounce']] },
  ],
};

// the colours of his slashes (dark to light) and of the sparks he throws
const EMBER = ['#2a0406', '#b8260c', '#ff8a2c', '#fff2b8'], EMBER_BITS = ['#fff2b8', '#ff8a2c', '#8c1a08'];

class Ashfang {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'ashfang'; this.name = 'ASHFANG';
    this.x = x; this.y = y; this.z = 0; this.vz = 0; this.r = ASH.r;
    this.maxHp = this.hp = ASH.hp;
    this.ang = Math.PI / 2; this.lookAng = null;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0;
    this.parts = {
      fang: { hp: 260, max: 260, broken: false },
      mane: { hp: 300, max: 300, broken: false },
      leg: { hp: 260, max: 260, broken: false },
    };
    this.check = null;       // the Feeding's bar
    this.tgt = null; this.dead = false; this.log = [];
    this.rig = new Quad(ASH.size, x, y, this.ang);
    this.rig.onStep = (ft, sp) => { if (sp > 300) FX.dust(ft.x, ft.y, 2, null, { speed: 70, size: 10, life: 0.4 }); };
    this.lx = x; this.ly = y;
    this.hitS = 0; this.landAt = -9; this.snarl = 2;
  }

  get fang() { return !this.parts.fang.broken; }
  light() { return { col: [255, 130, 50], a: (this.parts.mane.broken ? 0.3 : 0.6) * (0.9 + Math.sin(G.time * 11) * 0.1), r: 250 }; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return 1 + this.enrage * 0.1; }
  go(s) { this.state = s; this.t = 0; this.did = {}; }
  once(k) { if (this.did[k]) return false; this.did[k] = true; return true; }
  // a shade from Shade Step keeps the attack it drew, even after it has burned away
  target() { return this.tgt && (!this.tgt.dead || this.tgt.decoy) ? this.tgt : G.player; }
  lookAgain() { if (this.tgt && this.tgt.decoy && this.tgt.dead) this.tgt = null; }

  // ------------------------------------------------------------ choreography

  // Who he goes for: usually the hunter. A shade fools him every time; the Vanguard holds his
  // attention harder than any other shadow.
  choose() {
    const live = G.allies.filter(a => !a.dead);
    let t = G.player;
    if (G.decoys.length) t = G.decoys[G.decoys.length - 1];
    else if (this.tauntBy && !this.tauntBy.dead && this.tauntT > G.simTime) t = this.tauntBy;
    else if (G.player.dead && live.length) t = pick(live);
    else if (G.player.unseenT > 0) t = G.player.lure();
    else if (live.length) {
      const lead = vanguardOf(G.save.shadows), van = lead && live.find(a => a.sh === lead);
      if (van && Math.random() < 0.45) t = van;
      else if (Math.random() < 0.18) t = pick(live);
    }
    this.tgt = t;
  }

  nextSet() {
    const A = ASH.acts[this.act - 1];
    if (this.setIdx >= A.sets.length) {
      // a slow kill: the closing sets come round again, harder each pass
      this.setIdx = Math.max(0, A.sets.length - 3);
      this.loops++; this.enrage++;
    }
    this.queue = A.sets[this.setIdx++].slice();
  }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    const M = ASH.moves;
    if (m.startsWith('snap')) {
      // when each bite lands (and, once it is aimed, its angle)
      const S = M.snap, two = S.tell + S.chain;
      this.bites = (m === 'snap3' ? [S.tell, two, two + S.third] : [S.tell, two]).map(at => ({ at }));
      this.go('snap'); Sfx.play('snarl');
    }
    else if (m.startsWith('pounce')) {
      this.pounces = m === 'pounce3' ? (this.parts.leg.broken ? 2 : 3) : 1;
      this.pwind = M.pounce.tell; this.go('pounce'); Sfx.play('growl', ASH.size * 0.7);
    } else if (m.startsWith('charge')) {
      this.charges = +m.slice(6) || 1; this.chargeMissed = 0; this.cwind = M.charge.tell;
      this.go('charge');
    } else if (m === 'lunge') { this.go('lunge'); Sfx.play('growl', ASH.size); Sfx.play('counterTell'); }
    else if (m.startsWith('call')) {
      const open = G.room.cages.filter(c => c.usable);
      if (!open.length) { this.go('idle'); return; }
      const n = m === 'call2' ? 2 : 1;
      this.calling = [];
      while (this.calling.length < n && open.length) this.calling.push(open.splice(Math.floor(Math.random() * open.length), 1)[0]);
      this.go('call');
    }
  }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const A = ASH.acts[this.act - 1], k = this.hp / this.maxHp;
    if (this.act < 3 && k <= A.gate) {
      if (this.act === 1) { this.go('feedGo'); return; }
      this.go('turn3'); return;
    }
    this.nextSet();
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt;
    if (this.state === 'corpse') { this.animate(dt, null); return; }
    if (this.stutter > 0) { this.stutter -= dt; this.animate(dt, null); return; }   // a hit freezes him for a beat
    const fast = this.act >= 2 ? 1.12 : 1;
    this.t += dt * (['down', 'dying', 'intro', 'feed', 'turn2', 'turn3', 'stun'].includes(this.state) ? 1 : fast);
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    const p = this.target(), M = ASH.moves;
    let face = null;
    this.rig.paw = null;

    // Ember Wake: in Act II on, while the mane stands, embers stream from his back
    if (this.act >= 2 && !this.parts.mane.broken && !this.down && Math.random() < dt * 24) {
      const J = this.rig.J;
      if (J) FX.flame(lerp(J.hip.x, J.sho.x, Math.random()), lerp(J.hip.y, J.sho.y, Math.random()), { z: J.sho.u + 10, h: 34, w: 9, life: 0.5, ember: true, rise: 60 });
    }

    switch (this.state) {
      case 'intro': this.updateIntro(dt); break;

      case 'idle': {
        // close in, then the next set; the pause between sets is the damage window
        this.lookAgain();
        const q = this.target(), d = dist(this, q);
        face = angTo(this, q);
        if (d > 230) { this.x += Math.cos(face) * ASH.speed * fast * dt; this.y += Math.sin(face) * ASH.speed * fast * dt; }
        this.gapT -= dt;
        if (this.gapT <= 0) {
          if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
          this.startMove(this.queue.shift());
        }
        break;
      }

      case 'snap': {
        // each bite after the first re-aims a little, then locks, so its warning is true
        const B = this.bites, last = B[B.length - 1];
        if (this.t < B[0].at - 0.2 || B[0].ang === undefined) B[0].ang = angTo(this, p);
        B.forEach((b, i) => {
          if (i && this.t >= B[i - 1].at && (b.ang === undefined || this.t < b.at - (i > 1 ? 0.5 : 0.35))) b.ang = B[i - 1].ang + clamp(angDiff(B[i - 1].ang, angTo(this, p)), -0.7, 0.7);
          if (this.t >= b.at && this.once('b' + i)) { if (i) this.ang = b.ang; this.bite(b.ang); }
        });
        // the third is a long time coming, and has its own sound
        const rear = B[2] ? B[1].at + 0.45 : 99;
        if (this.t > rear && this.once('rear')) Sfx.play('rear', ASH.size);
        face = this.t > rear ? B[2].ang : this.t < B[1].at ? B[0].ang : B[1].ang;
        if (this.t > last.at + (B[2] ? 0.8 : 0.5)) this.endMove();
        break;
      }

      case 'pounce':
        if (this.t < this.pwind * 0.65) { face = angTo(this, p); this.to = { x: p.x, y: p.y }; pitClamp(this.to, 20); }
        else face = angTo(this, this.to);
        if (this.t >= this.pwind) { this.from = { x: this.x, y: this.y }; this.go('leap'); Sfx.play('pounce', ASH.size); this.rig.squash(1.12); FX.dust(this.x, this.y, 14, angTo(this, this.to) + Math.PI, { speed: 260, size: 12 }); }
        break;

      case 'leap': {
        const k = clamp(this.t / M.pounce.air, 0, 1);
        this.x = lerp(this.from.x, this.to.x, smooth(k)); this.y = lerp(this.from.y, this.to.y, smooth(k));
        this.z = Math.sin(Math.PI * k) * 200;
        face = angTo(this.from, this.to);
        if (k >= 1) {
          this.z = 0;
          hitCircle(this, this.x, this.y, M.pounce.r, M.pounce.dmg * this.dmgMult, { ang: this.ang });
          FX.ring(this.x, this.y, 40, 190, '#ff7a3a', 0.5, 16);
          FX.crack(this.x, this.y, 120);
          FX.dust(this.x, this.y, 20, null, { speed: 300, size: 14, life: 0.8, up: 140 });
          Cam.shake(18, 0.4); Sfx.play('slam'); this.rig.squash(0.82);
          this.landAt = this.rig.time;
          FX.bitBurst(this.x, this.y, 6, 34, { speed: 520, up: 420, life: 0.8, cols: EMBER_BITS });
          this.pounces--;
          if (this.pounces > 0) { this.lookAgain(); this.pwind = M.pounce.next; this.go('pounce'); }
          else { this.go('recover'); this.recoverT = 0.7; }
        }
        break;
      }

      case 'charge': {
        // scrapes a paw twice, then commits to the lane
        const k = this.t / this.cwind;
        if (k < 0.55) { face = angTo(this, p); this.chargeAng = face; } else face = this.chargeAng;
        if (this.cwind > 1) {
          const sc = (k % 0.5) / 0.5;
          this.rig.paw = { i: 0, back: Math.sin(sc * Math.PI) * 9, lift: sc < 0.5 ? 2 : 0 };
          if (k > 0.2 && this.once('s1')) { Sfx.play('scrape'); FX.dust(this.x + Math.cos(face) * 40, this.y + Math.sin(face) * 40, 5, face + Math.PI, { speed: 120, size: 9 }); }
          if (k > 0.7 && this.once('s2')) { Sfx.play('scrape'); FX.dust(this.x + Math.cos(face) * 40, this.y + Math.sin(face) * 40, 5, face + Math.PI, { speed: 120, size: 9 }); }
        }
        if (this.t >= this.cwind) { this.hitSet = new Set(); this.emberD = 0; this.hitAny = false; this.go('rush'); Sfx.play('chargeRoar'); }
        break;
      }

      case 'rush': {
        const sp = M.charge.speed;
        face = this.chargeAng;
        this.x += Math.cos(face) * sp * dt; this.y += Math.sin(face) * sp * dt;
        if (Math.random() < dt * 60) FX.bit(this.x - Math.cos(face) * 50 + rand(-30, 30), this.y - Math.sin(face) * 50 + rand(-20, 20), { z: rand(4, 70), vz: rand(20, 160), vx: -Math.cos(face) * 120, vy: -Math.sin(face) * 120, n: 2, grav: 200, cols: EMBER_BITS });
        if (Math.random() < dt * 40) FX.dust(this.x - Math.cos(face) * 40, this.y - Math.sin(face) * 40, 1, face + Math.PI, { speed: 160, size: 12 });
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hitSet.has(t)) continue;
          if (dist(this, t) < this.r + t.r + 6) {
            const r = t.takeHit(M.charge.dmg * this.dmgMult, this, { ang: face });
            if (r) { this.hitSet.add(t); if (r === 'hit' && t === G.player) this.hitAny = true; }
          }
        }
        if (this.act >= 2 && !this.parts.mane.broken) {
          this.emberD += sp * dt;
          if (this.emberD > 95) { this.emberD = 0; G.hazards.push({ x: this.x, y: this.y, r: 46, life: 6, tick: 0 }); }
        }
        if (pitClamp(this, 4)) this.hitWall();
        break;
      }

      case 'stun':
        if (this.t > this.stunT) this.endMove();
        break;

      case 'lunge':   // blue flash: counter it, or perfect-dodge it
        if (this.t < M.lunge.tell - 0.2) face = angTo(this, p); else face = this.lungeAng;
        this.lungeAng = face;
        if (this.t >= M.lunge.tell) {
          this.hitSet = new Set(); this.go('lunging'); Sfx.play('pounce', ASH.size);
          FX.slash({ src: this, ang: this.lungeAng, z: 60, thrust: true, w: 40, len: 250, sweep: M.lunge.dur * 0.7, life: 0.24, cols: EMBER });
          FX.dust(this.x, this.y, 12, this.lungeAng + Math.PI, { speed: 260, size: 12 });
        }
        break;

      case 'lunging':
        face = this.lungeAng;
        this.x += Math.cos(face) * M.lunge.speed * dt; this.y += Math.sin(face) * M.lunge.speed * dt;
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hitSet.has(t)) continue;
          if (dist(this, t) < this.r + t.r + 10 && t.takeHit(M.lunge.dmg * this.dmgMult, this, { ang: face, counterable: true })) this.hitSet.add(t);
        }
        pitClamp(this, 4);
    if (this.t > M.lunge.dur) {
          const h = this.head;
          FX.bite(h.x, h.y, 62, 42, '#ffb070');
          this.landAt = this.rig.time;
          this.go('recover'); this.recoverT = 0.8;
        }
        break;

      case 'call': {
        // turn to the cage and howl at it; its door rattles, then the pack pours out
        const c = this.calling[0];
        face = angTo(this, c);
        if (this.t > 0.35 && this.once('howl')) { Sfx.play('ashHowl'); for (const cg of this.calling) cg.rattle(); }
        if (this.t > 0.35 + 2.0 && this.once('open')) {
          for (const cg of this.calling) {
            if (cg.state !== 'rattle') continue;   // broken before it opened
            cg.state = 'open'; cg.t = 0;
            Sfx.play('collapse');
            for (let i = 0; i < 3; i++) {
              const w = spawnWolf('fangling', cg.x, cg.y, 'foe');
              const a = angTo(cg, { x: PIT.cx, y: PIT.cy });
              w.x += Math.cos(a) * (20 + i * 26); w.y += Math.sin(a) * (20 + i * 26); w.ang = a;
              w.state = 'chase'; w.t = 0; w.wait = 0.6 + i * 0.3; w.called = true;
            }
          }
        }
        if (this.t > 2.9) this.endMove();
        break;
      }

      case 'recover':
        if (this.t > this.recoverT) this.endMove();
        break;

      case 'down':
        if (this.t > this.downT) {
          this.stagger = 0;
          if (this.afterDown) { const s = this.afterDown; this.afterDown = null; this.go(s); } else this.endMove();
        }
        break;

      case 'feedGo': this.updateFeed(dt); face = this.feedFace; break;
      case 'feed': this.updateFeed(dt); face = this.feedFace; break;
      case 'turn2': this.updateTurn2(dt); face = angTo(this, G.player); break;
      case 'turn3': this.updateTurn3(dt); face = angTo(this, G.player); break;

      case 'dying': {
        // staggers to the last cage still standing and falls against it
        const c = this.lastCage;
        if (c && this.t < 1.3 && dist(this, c) > 120) {
          face = angTo(this, c);
          this.x += Math.cos(face) * 120 * dt; this.y += Math.sin(face) * 120 * dt;
        }
        if (this.t > 1.3 && this.once('fall')) { Sfx.play('thud', ASH.size); Cam.shake(14, 0.5); FX.dust(this.x, this.y, 16, null, { speed: 200, size: 14, life: 1 }); }
        if (this.t > 2.4) { this.state = 'corpse'; onBossDead(); }
        break;
      }
    }

    if (face !== null) {
      const rate = ['rush', 'lunging', 'leap'].includes(this.state) ? 30 : 7;
      this.ang = turnToward(this.ang, face, rate * dt);
    }
    if (!['leap', 'intro'].includes(this.state) || this.z <= 0) pitClamp(this, 2);
    this.animate(dt, p);
  }

  endMove() {
    this.z = 0;
    if (this.queue.length) { this.gapT = 0.15; } else { this.gapT = rand(...ASH.acts[this.act - 1].gap); }
    this.go('idle');
  }

  bite(ang) {
    const S = ASH.moves.snap;
    this.x += Math.cos(ang) * 50; this.y += Math.sin(ang) * 50;
    const s = this.biteShape(ang, 0);
    Sfx.play('bite');
    // a raking sweep of embers over everything the bite reaches, and the jaws clapping shut in front
    const way = this.rakeSide = -(this.rakeSide || 1);
    FX.slash({ x: s.x, y: s.y, ang: s.ang, z: 46, r: s.r * 0.94, a0: way * s.span / 2, a1: -way * s.span / 2, tilt: way * 0.14, w: 62, sweep: 0.06, life: 0.2, big: true, cols: EMBER });
    FX.bite(this.x + Math.cos(ang) * 105, this.y + Math.sin(ang) * 105, 62, 46, '#ffb070');
    FX.bitBurst(this.x + Math.cos(ang) * 100, this.y + Math.sin(ang) * 100, 50, 14, { ang, spread: 0.9, speed: 380, up: 240, cols: EMBER_BITS });
    const dmg = S.dmg * (this.fang ? 1 : 0.6) * this.dmgMult;
    for (const t of hostilesOf('foe')) {
      if (t.dead) continue;
      if (dist(this, t) < this.r + t.r || Shape.hits(s, t)) t.takeHit(dmg, this, { ang });
    }
  }

  hitWall() {
    this.rig.squash(0.8);
    Cam.shake(20, 0.45); Sfx.play('slam');
    FX.burst(this.x, this.y, 24, '#ffb080', { speed: 500, up: 260, grav: 600, life: 0.7 });
    FX.bitBurst(this.x, this.y, 60, 24, { ang: this.chargeAng + Math.PI, spread: 1.2, speed: 460, up: 340, life: 0.8, cols: ['#e8d4b0', '#8a6a54', '#4a3430'] });
    FX.dust(this.x, this.y, 14, null, { speed: 220, size: 12, life: 0.9 });
    // did he hit a cage door?
    const wa = Math.atan2(this.y - PIT.cy, this.x - PIT.cx);
    const cage = G.room.cages.find(c => (c.state === 'shut' || c.state === 'rattle' || c.state === 'open') && Math.abs(angDiff(c.ang, wa)) < 0.14);
    this.charges--;
    if (cage) {
      cage.collapse(true);
      this.addStagger(45);
      FX.burst(this.x, this.y, 20, '#c9a27a', { z: 90, speed: 300, grav: 900, up: 200 });
      this.charges = 0;
      this.stunT = 2.8; this.go('stun'); this.stunKind = 'buried';
      return;
    }
    if (!this.hitAny) this.chargeMissed++;
    if (this.charges > 0) { this.lookAgain(); this.cwind = ASH.moves.charge.next; this.go('charge'); return; }
    if (this.chargeMissed >= 5) {   // the finale: five charges, all missed, and he collapses winded
      this.knockDown(4, 'winded');
      return;
    }
    this.addStagger(30);
    if (this.state !== 'down') { this.stunT = 1.4; this.go('stun'); this.stunKind = 'dazed'; }
  }

  knockDown(sec, kind = 'down') {
    this.z = 0; this.downT = sec; this.downKind = kind;
    this.queue = [];
    this.go('down');
    this.rig.squash(0.8);
    Sfx.play('thud', ASH.size);
    FX.dust(this.x, this.y, 18, null, { speed: 220, size: 14, life: 1 });
  }

  // ------------------------------------------------------------ the Feeding (stagger check)

  updateFeed(dt) {
    const car = G.room.carcass;
    if (this.state === 'feedGo') {
      if (this.t < 0.05 && this.once('start')) { Stage.letterbox(true); Sfx.play('growl', ASH.size); this.queue = []; }
      if (!car || car.gone) { Stage.letterbox(false); this.go('turn2'); return; }
      // go to the carcass, take it in his jaws, drag it to the centre walking backward
      if (!this.dragging) {
        this.feedFace = angTo(this, car);
        const d = dist(this, car);
        if (d > 110) { this.x += Math.cos(this.feedFace) * 330 * dt; this.y += Math.sin(this.feedFace) * 330 * dt; }
        else { this.dragging = true; Sfx.play('bite'); }
      } else {
        const back = angTo(this, { x: PIT.cx, y: PIT.cy });
        const d = dist(this, { x: PIT.cx, y: PIT.cy });
        this.feedFace = back + Math.PI;
        if (d > 60) { this.x += Math.cos(back) * 190 * dt; this.y += Math.sin(back) * 190 * dt; }
        const h = this.head;
        car.x = lerp(car.x, h.x + Math.cos(this.ang) * 30, 0.3); car.y = lerp(car.y, h.y + Math.sin(this.ang) * 30, 0.3);
        car.ang = this.ang + Math.PI / 2;
        if (d <= 60 || this.t > 4) {
          this.go('feed'); Stage.letterbox(false);
          this.check = { v: 100, max: 100, time: ASH.moves.feed.dur, left: ASH.moves.feed.dur };
          Sfx.play('feedStart');
        }
      }
      return;
    }
    // feeding: heals; the bar over him drains as he is hit hard; the timer runs down
    const C = this.check;
    this.feedFace = angTo(this, car);
    C.left -= dt;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.02 * dt);
    car.eaten = 1 - C.left / C.time;
    if (Math.random() < dt * 6) { Sfx.play('chew'); FX.burst(car.x, car.y, 2, '#6a1010', { z: 20, speed: 80 }); }
    if (C.v <= 0) {
      // torn off it: flung down, the carcass gone
      this.check = null; car.gone = true;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.burst(car.x, car.y, 30, '#6a1010', { z: 30, speed: 360, up: 240, grav: 800, life: 0.9 });
      this.dragging = false;
      this.afterDown = 'turn2';
      this.knockDown(3, 'torn');
      return;
    }
    if (C.left <= 0) {
      this.check = null; car.gone = true; this.dragging = false;
      Sfx.play('roar'); Cam.shake(12, 0.5);
      this.go('turn2');
    }
  }

  // Act II begins: he howls, every cage rattles at once, and embers catch in his mane.
  updateTurn2(dt) {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; G.lockInput = false; }
    if (this.t > 0.6 && this.once('howl')) {
      Sfx.play('roar'); Sfx.play('ashHowl'); Cam.shake(18, 0.7);
      for (const c of G.room.cages) if (c.usable) { c.state = 'rattle'; c.t = 0; }
      if (!this.parts.mane.broken) FX.ring(this.x, this.y, 30, 380, '#ff6a20', 0.8, 10);
    }
    if (this.t > 2.6) {
      for (const c of G.room.cages) if (c.state === 'rattle') c.state = 'shut';
      Stage.letterbox(false);
      this.act = 2; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2);
      this.gapT = 0.4; this.go('idle');
    }
  }

  // Act III: the torches go out one by one; he fights lit by his own embers.
  updateTurn3(dt) {
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; Sfx.play('growl', ASH.size); }
    const ts = G.room.torches;
    const n = Math.floor(clamp((this.t - 0.4) / 2.6, 0, 1) * ts.length);
    for (let i = 0; i < n; i++) {
      const t = ts[i];
      if (!t.out) { t.out = true; Sfx.play('torchOut'); FX.smoke(t.gx, t.gy, '#2a2a2a', { z: t.z, size: 10, up: 60 }); }
    }
    Stage.darken(clamp((this.t - 0.4) / 2.6, 0, 1) * 0.82);
    if (this.t > 3.4) {
      Stage.letterbox(false);
      Sfx.play('roar'); Cam.shake(14, 0.5);
      this.act = 3; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2);
      this.gapT = 0.4; this.go('idle');
    }
  }

  // ------------------------------------------------------------ the entrance

  // He drops from the ledge above the bent cage onto the carcass, then looks up.
  updateIntro(dt) {
    const t = this.t;
    if (t < 0.05 && this.once('setup')) { Stage.letterbox(true); this.z = 260; this.vz = 0; }
    if (this.z > 0) {
      this.vz -= 1500 * dt; this.z = Math.max(0, this.z + this.vz * dt);
      if (this.z <= 0 && this.once('land')) {
        Sfx.play('slam'); Cam.shake(18, 0.5); this.rig.squash(0.75);
        FX.dust(this.x, this.y, 26, null, { speed: 320, size: 14, life: 1.1, up: 140 });
        FX.crack(this.x, this.y, 110);
      }
    }
    if (t > 1.5 && this.once('roar')) { Sfx.play('roar'); Cam.shake(14, 0.6); FX.ring(this.x, this.y, 40, 500, '#ff6a2a', 0.9, 10); }
    if (t > 2.9) { Stage.letterbox(false); G.lockInput = false; this.gapT = 0.5; this.nextSet(); this.go('idle'); }
  }

  // ------------------------------------------------------------ being hit

  biteShape(ang, hops) {
    const d = 50 * hops;
    return Shape.cone(this.x + Math.cos(this.ang) * d, this.y + Math.sin(this.ang) * d, ang, 1.5, 200);
  }
  chargeShape(from, ang) {
    const f = from || this;
    return Shape.lane(f.x, f.y, ang, pitRay(f.x, f.y, ang, this.r + 4) + this.r, (this.r + 6) * 2);
  }
  lungeShape() {
    const len = Math.min(ASH.moves.lunge.speed * ASH.moves.lunge.dur, pitRay(this.x, this.y, this.lungeAng, this.r));
    return Shape.lane(this.x, this.y, this.lungeAng, len + this.r + 10, (this.r + 10) * 2);
  }

  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 45 : 15); }

  addStagger(v) {
    if (this.down || ['intro', 'feedGo', 'feed', 'turn2', 'turn3'].includes(this.state)) return;
    this.stagger += v;
    if (this.stagger >= 100) {
      this.stagger = 100;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 240, '#ffe07a', 0.5, 8);
      this.knockDown(4, 'stagger');
    }
  }

  // The part a hit lands on depends on where it lands: the jaws from the front, the mane from the
  // sides, the hind leg from behind.
  partFor(src) {
    const rel = Math.abs(angDiff(this.ang, angTo(this, src)));
    return rel < 0.9 ? 'fang' : rel > 2.2 ? 'leg' : 'mane';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'turn2', 'turn3'].includes(this.state) || this.z > 70) return null;
    const P = G.player;

    // Counter: a hit that can counter, on his front during the blue flash, cancels the lunge and drops him.
    if (this.state === 'lunge' && src === P && opts.counter && Math.abs(angDiff(this.ang, angTo(this, P))) < 1.2) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 260, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 80, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hp -= dmg * 1.5;
      this.knockDown(2.5, 'countered');
      return 'hit';
    }

    if (this.down) dmg *= 1.3;
    if (this.check && src === P) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 30;
    // break damage: a share of every hit, all of it while he is down
    const part = this.parts[this.partFor(src)];
    if (!part.broken && src === P) {
      part.hp -= dmg * (this.down ? 1 : P.kind === 'smash' ? 0.8 : 0.4);
      if (part.hp <= 0) this.breakPart(this.partFor(src));
    }
    this.hp -= dmg; this.flash = 0.07; this.hurtT = 0.16;
    this.hitS = Math.sin(angDiff(this.ang, opts.ang || 0));
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 55, 4 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: EMBER_BITS });
    this.rig.flinch(opts.ang || 0, 40);
    this.addStagger(src === P ? (opts.stagger || 1.5) : (opts.stagger || 1));
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  breakPart(name) {
    const part = this.parts[name];
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    const J = this.rig.J;
    const at = name === 'fang' ? J.nose : name === 'mane' ? J.neckBase : J.lg2[1];
    FX.burst(at.x, at.y, 30, name === 'mane' ? '#ff8a3a' : '#ffffff', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: at.u });
    if (name === 'mane') for (let i = 0; i < 12; i++) FX.smoke(at.x, at.y, '#3a2a2a', { z: at.u, size: 14, up: 120 });
    if (name === 'fang') {
      G.run.fang = true;
      if (!G.save.linkSkill) {
        G.save.linkSkill = true;
        learned('lunge', 'LINK SKILL ACQUIRED');
        writeSave();
      }
    }
  }

  die() {
    this.hp = 0; this.z = 0; this.check = null;
    G.lockInput = true;
    Sfx.play('roar'); feel(6, this);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = [];
    const cs = G.room.cages.filter(c => c.state !== 'gone');
    this.lastCage = cs.sort((a, b) => dist(this, a) - dist(this, b))[0] || null;
    this.go('dying');
  }

  // ------------------------------------------------------------ Arise

  // Black flame climbs the corpse from the floor up, then the shadow shakes itself free of it.
  ariseStep(t, dt) {
    const J = this.rig.J;
    if (!J) return;
    if (t > 0.3 && t < 2.4) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      for (let i = 0; i < 3; i++) {
        const k = Math.random(), b = V.lerp(J.hip, J.sho, k);
        FX.flame(b.x + rand(-20, 20), b.y + rand(-12, 12), { z: b.u * h * rand(0.4, 1.1), h: rand(30, 60), w: rand(8, 14), life: rand(0.5, 0.8), rise: 40 });
      }
    }
    if (!this.shade) {
      this.shade = new Quad(ASH.size, this.x, this.y, this.ang);
      this.shade.t = qpose(this.rig.t); this.shade.c = { ...this.rig.c };
      for (let i = 0; i < 4; i++) this.shade.feet[i] = { ...this.rig.feet[i] };
    }
    const S = this.shade, r = clamp((t - 2.2) / 0.9, 0, 1);
    const shake = t > 3.1 && t < 3.6 ? Math.sin(t * 40) * 0.35 : 0;
    S.x = this.x; S.y = this.y; S.ang = this.ang; S.vx = S.vy = 0;
    S.t = r < 0.4
      ? qpose({ legs: 'lie', crouch: 13, roll: 1.45 * (1 - r * 1.5), headPitch: -0.3, ears: 1 })
      : qpose({ legs: 'walk', crouch: 6 * (1 - r), roll: shake, headPitch: t > 3.7 ? 0.9 : 0.1, jaw: t > 3.7 && t < 4.4 ? 1 : 0.1, ears: 0, tail: 0.5, k: 1.3 });
    S.update(dt);
  }

  drawArise(ctx, t) {
    const a = clamp((t - 2.2) / 0.5, 0, 1);
    this.corpseFade = 1 - a;
    if (this.shade && this.shade.J && a > 0) {
      renderQuad(ctx, this.shade.J, G.settings.style, 'shadow', { rig: this.shade, size: ASH.size, bulk: 1.3, spikes: true, fang: true, mane: true, alpha: a, eyeBright: 1.4 });
    }
  }

  // ------------------------------------------------------------ animation

  animate(dt, tg) {
    const R = this.rig, st = this.state, t = this.t, M = ASH.moves, now = R.time;
    // a bite carries him forward in one step; the body starts that lunge a moment before, so it is
    // seen to strike and arrives exactly as the bite lands
    let vx = 0, vy = 0;
    if (st === 'snap') {
      for (const b of this.bites) {
        if (b.ang === undefined || t < b.at - 0.09 || t >= b.at) continue;
        const q = 50 * easeIn((t - b.at + 0.09) / 0.09);
        vx = Math.cos(b.ang) * q; vy = Math.sin(b.ang) * q;
      }
    }
    const px = this.x + vx, py = this.y + vy, rvx = (px - this.lx) / dt, rvy = (py - this.ly) / dt;
    this.lx = px; this.ly = py;
    R.x = px; R.y = py; R.z = this.z; R.vx = rvx; R.vy = rvy; R.ang = this.ang;
    R.lookAt = tg ? angTo(this, tg) : null;
    const limp = this.parts.leg.broken ? 1 : 0, span = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1));
    const breath = Math.sin(now * 5), shake = (q, dur) => (q > 0 && q < dur ? Math.sin(q * 40) * (1 - q / dur) : 0);
    const land = 1 - smooth(clamp((now - this.landAt) / 0.42, 0, 1));   // just landed: driven into the floor
    // winds down, fills his chest, then rears up and lets it go; from a to b he is roaring
    const roar = (a, b) => {
      const dip = Math.sin(Math.PI * clamp((t - a + 0.5) / 0.5, 0, 1)), h = span(a - 0.12, a + 0.12) * (1 - span(b, b + 0.35)), v = t > a && t < b ? Math.sin(now * 36) * 0.035 : 0;
      return qpose({ crouch: 6 * dip * (1 - h) + 2 * h, pitch: -0.2 * dip * (1 - h) + 0.42 * h + v, headPitch: -0.55 * dip * (1 - h) + 1.05 * h + v, neck: -0.7 * dip * (1 - h) + 0.8 * h, arch: 3 * dip * (1 - h) - 3 * h, bristle: 0.3 + h, jaw: t > a && t < b ? 1 : 0.25, ears: h, tail: 0.3, k: 1.9 });
    };
    const leapPose = q => (q < 0.2 ? qpose({ legs: 'spring', crouch: -1, pitch: 0.42, arch: -3, neck: 0.4, jaw: 0.8, ears: 1, bristle: 0.6, tail: 0.1, k: 4 })
      : q < 0.62 ? qpose({ legs: 'lunge', crouch: -1, pitch: 0.16 - q * 0.25, arch: -3.5, neck: 1, jaw: 1, ears: 1, headPitch: 0.25, tail: 0.1, k: 3 })
        : qpose({ legs: 'reach', crouch: 0, pitch: -0.38, arch: 2, neck: 0.8, jaw: 1, ears: 1, tail: 0.6, k: 3 }));
    let p;
    switch (st) {
      case 'intro':
        p = this.z > 0 ? qpose({ legs: 'reach', pitch: -0.3, arch: 2.5, jaw: 0.6, ears: 1, tail: 0.8, bristle: 0.8, k: 2 })
          : t < 1.05 ? qpose({ crouch: 11 * (1 - span(0.55, 1.05)), pitch: -0.3 * (1 - span(0.5, 1)), headPitch: -0.6, neck: -0.4, arch: 4 * (1 - span(0.5, 1.05)), bristle: 0.5, ears: 0.6, k: 2 })
            : roar(1.5, 2.5);
        break;
      case 'snap': {
        // draws his head back into his shoulders, then the whole body goes into each bite; he shakes
        // what he has caught, and coils again for the second. Before the third he rears up instead,
        // neck high and jaws wide, and hangs there until it all comes down
        const B = this.bites, i = B.findIndex((b, n) => !B[n + 1] || t < b.at + 0.38), b = B[i], q = t - b.at, c0 = i ? B[i - 1].at + 0.3 : 0, w = smooth(clamp((t - c0) / Math.max(0.01, b.at - 0.09 - c0), 0, 1));
        const up = i === 2 ? smooth(clamp((t - c0) / 0.5, 0, 1)) : 0, hang = Math.sin(now * 44) * 0.02 * up;
        p = up && q < -0.09 ? qpose({ crouch: 5 - 4 * up, pitch: 0.46 * up + hang, headPitch: -0.3 + 0.95 * up + hang, headYaw: -0.22 * up, neck: 1.1 * up, arch: -2.5 * up, jaw: 0.35 + 0.65 * up, bristle: 0.4 + 0.9 * up, ears: 1, tail: 0.1 - 0.3 * up, k: 1.7 })
          : q < -0.09 ? qpose({ crouch: 4 + 5 * w, pitch: -0.16 * w + Math.sin(now * 50) * 0.015 * w, headPitch: -0.3, neck: -1.2 * w, arch: 4 * w, bristle: 0.3 + 0.8 * w, jaw: 0.3 + 0.35 * w + Math.sin(now * 38) * 0.06, ears: 0.9, tail: 0.5, k: 1.8 })
          : q < 0.012 ? qpose({ crouch: 1, pitch: 0.06, headPitch: 0.15, neck: 1.5, arch: -3.5, jaw: 1, ears: 1, bristle: 0.4, tail: 0, k: 5 })
            : q < 0.3 ? qpose({ crouch: 4, pitch: -0.14, headPitch: -0.5, headYaw: Math.sin(q * 48) * 0.5 * (1 - q / 0.3), neck: 1.1, arch: -1, roll: Math.sin(q * 48) * 0.1 * (1 - q / 0.3), jaw: 0, ears: 1, bristle: 0.5, tail: 0.1, k: 4 })
              : qpose({ crouch: 5, pitch: -0.1, headPitch: -0.4, jaw: 0.35, ears: 0.6, bristle: 0.3, k: 1.3 });
        break;
      }
      case 'pounce': {
        // chest to the floor and haunches up, shifting his weight from side to side like a cat; then
        // he locks on and coils
        const k = clamp(t / this.pwind, 0, 1), lock = smooth(clamp((k - 0.72) / 0.22, 0, 1)), sway = Math.sin(now * 17) * clamp((k - 0.25) * 4, 0, 1) * (1 - lock);
        p = qpose({ crouch: 7 * Math.min(1, k * 2) + 5 * lock, pitch: -0.24 * Math.min(1, k * 2.5) + 0.14 * lock, roll: sway * 0.09, headPitch: -0.3, neck: -0.4 - 0.8 * lock, arch: 1.5 + 3.5 * lock, bristle: k, ears: 1, tail: 0.5 + 0.35 * lock + sway * 0.1, jaw: 0.25 + lock * 0.3, k: 1.6 });
        break;
      }
      case 'leap': p = leapPose(clamp(t / M.pounce.air, 0, 1)); break;
      case 'charge': {
        // his head drops with each scrape of the paw; at the end he sits right back
        const k = clamp(t / this.cwind, 0, 1), lock = smooth(clamp((k - 0.82) / 0.16, 0, 1)), sc = this.cwind > 1 ? Math.max(0, Math.sin((k % 0.5) / 0.5 * Math.PI)) : 0;
        p = qpose({ crouch: 4 + sc * 2 + 5 * lock, pitch: -0.1 - sc * 0.09 + 0.1 * lock, headPitch: -0.35 - sc * 0.3, neck: 0.2 - 1.2 * lock, arch: 1.5 + 3.5 * lock, bristle: 0.4 + 0.6 * k, ears: 1, jaw: 0.4 + 0.2 * Math.sin(now * 30) * k, tail: 0.1 + 0.5 * lock, k: 1.8 });
        break;
      }
      case 'rush':
        p = qpose({ crouch: 3, pitch: -0.03, headPitch: -0.2, neck: 1, ears: 1, jaw: 0.85 + Math.sin(now * 22) * 0.15, bristle: 0.2, tail: 0.75, k: 2 });
        break;
      case 'stun': {
        const end = t - (this.stunT - 0.5);
        p = t < 0.16 ? qpose({ crouch: 3, pitch: 0.26, headPitch: 0.8, neck: -1.1, arch: 4, roll: 0.15, jaw: 1, ears: 1, k: 4.5 })
          : this.stunKind === 'buried'
            ? qpose({ legs: 'fold', crouch: 10, roll: 0.3 + (Math.sin(t * 2.6) > 0.3 ? Math.sin(t * 30) * 0.12 : 0), arch: Math.sin(t * 2.6) > 0.3 ? 2 : 0, headPitch: -0.6 + Math.max(0, Math.sin(t * 2.6)) * 0.5, jaw: 0.5 + breath * 0.15, ears: 1, tail: -0.5, k: 1.5 })
            : qpose({ crouch: 7 - 2 * span(0.6, 1.2), pitch: -0.12, roll: Math.sin(t * 5.5) * 0.18 * (1 - span(this.stunT - 0.6, this.stunT - 0.4)) + shake(end, 0.5) * 0.28, headPitch: -0.6 + Math.sin(t * 4) * 0.2, headYaw: Math.sin(t * 5.5 + 1) * 0.4 + shake(end, 0.5) * 0.6, arch: 1.5, jaw: 0.5, ears: 1, tail: -0.3, k: 1.4 });
        break;
      }
      case 'lunge': {
        const w = span(0, M.lunge.tell * 0.6), tr = Math.sin(now * 64) * 0.025 * w;
        p = qpose({ crouch: 9 * w, pitch: -0.14 * w + tr, roll: tr, headPitch: -0.3, neck: -1.1 * w, arch: 4.5 * w, bristle: 1.2 * w, jaw: 0.4 + Math.sin(now * 50) * 0.08, ears: 1, tail: 0.3 + 0.4 * w, k: 1.9 });
        break;
      }
      case 'lunging': p = leapPose(clamp(t / M.lunge.dur, 0, 1)); break;
      case 'call': p = t < 1.9 ? roar(0.5, 1.6) : qpose({ crouch: 3, headPitch: -0.2, bristle: 0.4, jaw: 0.3, ears: 0.3 }); break;
      case 'recover':
        p = qpose({ crouch: 4, pitch: -0.05, headPitch: -0.35, neck: -0.2, jaw: 0.4 + breath * 0.15, ears: 0.5, headYaw: shake(t - 0.35, 0.35) * 0.4, k: 1.4 });
        break;
      case 'down': {
        const up = t - (this.downT - 0.45);
        p = up > 0 ? qpose({ legs: up > 0.2 ? 'fold' : 'lie', crouch: 12, roll: 1.4 - 1.1 * smooth(clamp(up / 0.4, 0, 1)), headPitch: 0.3, jaw: 0.6, ears: 1, bristle: up * 2, arch: -2, tail: -0.2, k: 1.8 })
          : qpose({ legs: 'lie', crouch: 13, roll: 1.4, headPitch: t < 0.12 ? 0.7 : -0.35 + breath * 0.06, jaw: 0.45 + breath * 0.15, arch: t < 0.16 ? -4 : breath * 0.8, ears: 1, tail: -0.5, k: t < 0.5 ? 1.8 : 1.1 });
        break;
      }
      case 'feedGo':
        // hauls it backward in heaves
        p = this.dragging ? qpose({ crouch: 6 + Math.sin(now * 7) * 1.5, pitch: -0.1 + Math.sin(now * 7) * 0.08, headPitch: -0.6, neck: 0.4 - Math.sin(now * 7) * 0.5, arch: 2 + Math.sin(now * 7) * 2, jaw: 0.5, ears: 0.8, bristle: 0.6, tail: -0.2, k: 1.5 })
          : qpose({ ears: 0.5, jaw: 0.4, neck: 0.5, crouch: 2, bristle: 0.3 });
        break;
      case 'feed': {
        // bites down, braces, and tears
        const q = (now * 1.5) % 1, tear = q > 0.45 ? Math.sin((q - 0.45) / 0.55 * Math.PI) : 0;
        p = qpose({ crouch: 8 - tear * 2, pitch: -0.2 + tear * 0.12, headPitch: -1.05 + tear * 0.5, headYaw: tear * Math.sin(now * 26) * 0.45, neck: 0.7 - tear * 0.9, arch: 1 + tear * 3, roll: tear * Math.sin(now * 26) * 0.06, jaw: q < 0.3 ? 1 : 0.15, bristle: 0.4 + tear * 0.5, ears: 0.9, tail: 0.1, k: 2 });
        break;
      }
      case 'turn2': p = roar(0.6, 2.1); break;
      case 'turn3':
        p = t < 2.7 ? qpose({ crouch: 5 + span(0, 1) * 3, pitch: -0.14, headPitch: -0.45, neck: -0.3, arch: 2, bristle: span(0, 2.4) * 1.2, jaw: 0.35 + Math.sin(now * 34) * 0.05, ears: 1, tail: 0.2, k: 1.2 }) : roar(3.1, 4.2);
        break;
      case 'dying':
        // staggers, head sinking; falls; lifts it once more, and lets it go
        p = t < 1.3 ? qpose({ crouch: 6 + t * 3.5, pitch: -0.08 + Math.sin(t * 6) * 0.07, headPitch: -0.4 - t * 0.3, neck: -0.3, jaw: 0.6, ears: 1, tail: -0.6, roll: Math.sin(t * 5) * 0.24, arch: 2 + Math.sin(t * 6), k: 1.3 })
          : qpose({ legs: 'lie', crouch: 13, roll: 1.45, headPitch: t > 1.65 && t < 2.1 ? 0.45 : -0.25, jaw: t > 1.65 && t < 2.1 ? 0.6 : 0.3, arch: t < 1.5 ? -3 : 0, ears: 1, tail: -0.7, k: t < 1.7 ? 1.7 : 1 });
        break;
      case 'corpse':
        p = qpose({ legs: 'lie', crouch: 13, roll: 1.45, headPitch: -0.2, jaw: 0.3, ears: 1, tail: -0.7 });
        break;
      default: {
        // stalks with his head low and his shoulders rolling, and bares his teeth now and then
        const sp = Math.hypot(rvx, rvy), go = clamp(sp / 120, 0, 1);
        this.snarl -= dt;
        if (this.snarl < -0.7) this.snarl = rand(1.5, 3.5);
        const bare = this.snarl < 0 ? Math.sin(Math.PI * clamp(-this.snarl / 0.7, 0, 1)) : 0;
        p = qpose({ jaw: 0.15 + Math.max(0, breath) * 0.15 + bare * 0.6, ears: 0.2 + bare * 0.7, tail: 0.35, crouch: 1.5 + go * 2 + bare * 2, pitch: -0.05 * go - bare * 0.06, headPitch: -0.22 * go - bare * 0.2, neck: 0.3 * go + bare * 0.5, arch: 1 + bare * 1.5 + breath * 0.3, bristle: 0.25 + bare * 0.9, roll: go * Math.sin(R.phase * TAU) * 0.06 + limp * Math.sin(now * 6) * 0.07 });
      }
    }
    if (land > 0.01 && ['pounce', 'recover'].includes(st)) {
      p.crouch += 8 * land; p.pitch -= 0.26 * land; p.arch += 3 * land; p.headPitch -= 0.3 * land; p.k = Math.max(p.k, 2.2);
    }
    // a hit rocks his head and shoulders without hiding what he is doing
    if (this.hurtT > 0 && !this.down) { const q = this.hurtT / 0.16; p.headYaw += this.hitS * 0.4 * q; p.roll += this.hitS * 0.08 * q; }
    R.t = p;
    R.update(dt);
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const s = this.state, k = d => clamp(this.t / d, 0, 1), M = ASH.moves;
    // a chain shows the next strike solid and the one after as an outline
    if (s === 'snap') {
      const B = this.bites, i = B.findIndex(b => this.t < b.at), from = i > 0 ? B[i - 1].at : 0;
      if (i >= 0) {
        Shape.draw(ctx, this.biteShape(B[i].ang ?? this.ang, 1), (this.t - from) / (B[i].at - from));
        if (B[i + 1]) Shape.draw(ctx, this.biteShape(B[i].ang ?? this.ang, 2), 0, undefined, 'next');
      }
    }
    if (s === 'pounce' && this.to) {
      Shape.draw(ctx, Shape.circle(this.to.x, this.to.y, M.pounce.r), k(this.pwind));
      if (this.pounces > 1) Shape.draw(ctx, Shape.circle(this.target().x, this.target().y, M.pounce.r), 0, undefined, 'next');
    }
    if (s === 'leap' && this.to) Shape.draw(ctx, Shape.circle(this.to.x, this.to.y, M.pounce.r), 1);
    if (s === 'charge' && this.chargeAng !== undefined) {
      Shape.draw(ctx, this.chargeShape(null, this.chargeAng), k(this.cwind));
      if (this.charges > 1) {
        const end = { x: this.x + Math.cos(this.chargeAng) * pitRay(this.x, this.y, this.chargeAng, this.r + 4), y: this.y + Math.sin(this.chargeAng) * pitRay(this.x, this.y, this.chargeAng, this.r + 4) };
        Shape.draw(ctx, this.chargeShape(end, angTo(end, this.target())), 0, undefined, 'next');
      }
    }
    if (s === 'lunge' && this.lungeAng !== undefined) Shape.draw(ctx, this.lungeShape(), k(M.lunge.tell), '90,170,255');
    if (s === 'call') for (const c of this.calling) if (c.state === 'rattle') Shape.draw(ctx, Shape.circle(c.x, c.y, 90), clamp((this.t - 0.35) / 2, 0, 1), '255,140,60');
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    const s = this.state;
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#ffe2c0', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (s === 'lunge') tint = { color: '#4aa8ff', a: 0.35 + Math.abs(Math.sin(this.t * 22)) * 0.4 };   // the counter flash
    renderQuad(ctx, J, G.settings.style, 'boss', {
      rig: this.rig, ...this.lit, size: ASH.size, bulk: 1.3, spikes: true, fang: this.fang, mane: !this.parts.mane.broken,
      alpha: s === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1, tint,
      eyeBright: this.down ? 0.4 : this.act >= 3 ? 1.8 : 1.2,
      cue: s + (s === 'snap' ? Math.floor((this.t - this.bites[0].at + 0.09) / 0.1) : s === 'leap' || s === 'lunging' ? Math.floor(this.t / 0.06) : ''),
      fast: ['snap', 'leap', 'lunging', 'rush'].includes(s) || ((s === 'down' || s === 'stun') && this.t < 0.4),
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    });
    // the Feeding's bar floats over him with its draining timer
    if (this.check) drawCheckBar(ctx, this.check, J.head, 60);
  }
}
