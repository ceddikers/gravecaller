'use strict';
// Vorn, the Demon Swordsman: the last C-rank gate boss, in the Moon Hall (docs/plan/15; the ending is sealed in its
// SPOILERS file). He travels through shadow, and clashes are his signature. Three forms, which are the three acts:
//   1  one sword, lazy and elegant, toying with you (100% to 65%)
//   2  four arms, four swords, black wings; he cuts the pillars down (65% to 30%)
//   3  his domain: the hall is a red lake under a blood moon (30% to the end)
// How he moves is in demon-body.js and demon-moves.js, how he looks in demon-model.js, what he leaves in the world in
// demon-fx.js, and the hall in demon-hall.js. A move here only says how near he wants to be, how long he keeps turning
// to you, and when he can go on to the next of a set.

// What each kind of blow does. shove: how far it throws you. down: false never knocks you down.
// clash: it starts a clash instead (bind, bind4). hold: it starts the Embrace
const DM_BLOWS = {
  idle: { dmg: 22, shove: 380 }, rise: { dmg: 25, shove: 460 }, back: { dmg: 27, shove: 420 }, line: { dmg: 29, shove: 300 },
  blood: { dmg: 15, shove: 200, down: false }, throwing: { dmg: 14, shove: 260, down: false }, spin: { dmg: 27, shove: 560 }, kick: { dmg: 18, shove: 760 },
  bind: { clash: 'bind' }, bind4: { clash: 'bind4' }, grab: { dmg: 4, shove: 0, down: false, hold: true }, stab: { dmg: 46, shove: 820 },
  four: { dmg: 22, shove: 420 }, wheel: { dmg: 27, shove: 620 }, fall: { dmg: 36, shove: 660 }, copy: { dmg: 21, shove: 420 }, rain: { dmg: 24, shove: 420 },
  stopcut: { dmg: 31, shove: 500 }, reflect: { dmg: 27, shove: 480 }, eye: { dmg: 18, shove: 300, down: false }, moon: { dmg: 50, shove: 900 }, every: { dmg: 27, shove: 480 },
  lost: { dmg: 36, shove: 720 }, lost4: { dmg: 48, shove: 820 }, wave: { share: 0.45, shove: 900 }, last: { share: 0.3, shove: 900 },
};
const DM_FIGHT = {
  hp: 76000, r: 30, might: 4.6,
  // where each act ends, and how far down his health can go before that has happened
  change: 0.65, domain: 0.3, moon: 0.15, last: 0.01, floor: [0.6, 0.26, 0.01],
  gap: [[0.35, 0.65], [0.2, 0.45], [0.15, 0.35]],
  tempo: [1, 1.1, 1.16],
  turn: [2.6, 3, 3.4], glide: [260, 320, 360],
  // a clash: how many presses win it, and how long there is
  clash: { bind: { n: 11, time: 2.4 }, bind4: { n: 17, time: 3.2 }, last: { n: 26, time: 5.5 } },
  hold: { n: 9, stab: 1.8 },
  // the Blood Moon: how much it takes to break it, and how long
  check: { v: 260, time: 8.5, pinned: 8 },
  // the last clash comes again this long after he wins it
  again: 15,
  acts: [
    { slow: 10, sets: [['idle'], ['step', 'idle'], ['line'], ['behind'], ['flick', 'step'], ['throw'], ['bind'], ['step', 'step', 'behind'], ['idle', 'bind'], ['line', 'idle'], ['flick', 'behind'], ['throw', 'idle']] },
    { slow: 10, sets: [['four'], ['wheel'], ['pillar'], ['split'], ['bind4'], ['embrace'], ['rain'], ['step', 'four'], ['behind', 'embrace'], ['pillar', 'wheel'], ['four', 'bind4'], ['flick', 'split'], ['behind', 'four'], ['rain', 'step']] },
    { slow: 9, sets: [['stop'], ['reflect'], ['eyes'], ['moon'], ['every'], ['reflect', 'every'], ['eyes', 'reflect'], ['four', 'stop'], ['every', 'four'], ['wheel', 'reflect'], ['split', 'eyes']] },
  ],
};
// how much each part takes to break
const DM_PARTS = { horns: 2100, tip: 1800, arm: 2000 };
// far: how near he comes before he starts (he glides in). aim: until when he keeps turning to you. link: when he can go
// on to the next move of a set
const DMM = {
  idle: { far: 230, aim: 0.3, link: 0.95 }, step: { far: 2000, link: 1.6 }, behind: { far: 2000, link: 1.55 }, line: { far: 700, link: 2.0 },
  flick: { far: 560, aim: 0.4, link: 1.2 }, throw: { far: 760, aim: 0.5, link: 2.8 }, bind: { far: 420, link: 1.3 }, catch: { far: 300, link: 0.9 },
  four: { far: 300, aim: 0.4, link: 2.4 }, wheel: { far: 900, link: 2.9 }, pillar: { far: 2000, link: 2.4 }, split: { far: 2000, link: 2.9 },
  bind4: { far: 460, link: 1.4 }, embrace: { far: 260, aim: 0.8, link: 1.6 }, rain: { far: 2000, link: 3.0 },
  stop: { far: 2000, link: 4.4 }, reflect: { far: 2000, link: 2.8 }, eyes: { far: 2000, link: 3.6 }, moon: { far: 2000, link: 3.8 }, every: { far: 2000, link: 3.0 },
};
for (const k in DMM) DMM[k].end = DM_ACTS[k].dur;
RANGES.demon = { idle: 'close', bind: 'mid', four: 'close', embrace: 'close', catch: 'close', line: 'mid', flick: 'mid', throw: 'far', wheel: 'far', bind4: 'mid',
  step: 'any', behind: 'any', pillar: 'any:16', split: 'any:12', rain: 'any:18', stop: 'any:20', reflect: 'any', eyes: 'any:14', moon: 'any:22', every: 'any:10' };
BLUE_NOW.demon = b => !!b.blueNow;

class Vorn {
  constructor(x, y) {
    Object.assign(this, { isBoss: true, team: 'foe', type: 'demon', name: 'VORN', r: DM_FIGHT.r, z: 0, alpha: 1 });
    this.maxHp = this.hp = DM_FIGHT.hp;
    this.first = !sceneSeen('demonSeen');
    const B = (this.body = new DmBody(x, y, { real: true, boss: this }));
    B.home = { x, y }; B.play('sit', Math.PI / 2);
    this.rig = B.rig;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.downT = 0; this.check = null; this.clash = null; this.held = null;
    this.parts = bossParts(DM_PARTS);
    this.parts.horns.name = 'horns'; this.parts.tip.name = 'sword tip'; this.parts.arm.name = 'back arm';
    this.move = null; this.M = null; this.tgt = null; this.dead = false; this.log = [];
    this.sync(); this.px = this.x; this.py = this.y;
  }
  sync() { const B = this.body; this.x = B.x; this.y = B.y; this.z = B.z; this.ang = B.ang; this.alpha = B.alpha; }
  get down() { return ['down', 'pinned', 'dying', 'corpse'].includes(this.state); }
  get staged() { return ['intro', 'change', 'domain', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change' || this.state === 'domain'; }
  get gaze() { return this.state === 'change' || this.state === 'domain' || this.state === 'dying'; }
  get shot() { return this.state === 'intro' ? { z: 1.25, k: 0.8, up: 70 } : this.state === 'change' ? { z: 1.35, k: 0.85, up: 80 } : this.state === 'domain' ? { z: 1.1, k: 0.85, up: 70 } : this.state === 'dying' ? { z: 1.3, k: 0.9, up: 60 } : null; }
  get head() { const J = this.rig.J; return J && J.head ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get hidden() { return this.body.sink > 0.7; }
  // his third form has a song of its own (music/moon.js)
  get songNow() { return this.act >= 3 && this.state !== 'dying' && this.state !== 'corpse' ? 'boss-demon-3' : undefined; }
  get dmgMult() { return DM_FIGHT.might * (1 + this.enrage * 0.1); }
  get least() { return this.maxHp * (this.state === 'moon' ? DM_FIGHT.moon * 0.7 : this.act === 3 && !this.moonDone ? Math.max(DM_FIGHT.floor[2], DM_FIGHT.moon * 0.9) : DM_FIGHT.floor[this.act - 1]); }
  get barName() { return this.act === 1 ? 'VORN, THE DEMON SWORDSMAN' : this.act === 2 ? 'VORN, FOUR SWORDS' : 'VORN, THE BLOOD MOON'; }
  get blueNow() { const M = this.move && DM_ACTS[this.move], t = this.body.t; return this.state === 'move' && !!M && !!M.blue && t >= M.blue[0] && t < M.blue[1]; }
  light() { return { col: this.act > 1 ? [255, 90, 100] : [200, 214, 255], a: 0.24 * this.body.alpha, r: 240 }; }
  play(id, dir = this.body.dir) { this.body.go(id, dir); }

  // ------------------------------------------------------------ choosing what to do

  seam() {
    const k = this.hp / this.maxHp;
    if (this.act === 1 && k <= DM_FIGHT.change + 1e-6) { this.change(); return; }
    if (this.act === 2 && k <= DM_FIGHT.domain + 1e-6) { this.domain(); return; }
    if (this.act === 3 && !this.moonDone && k <= DM_FIGHT.moon + 1e-6) { this.bloodMoon(); return; }
    if (this.act === 3 && k <= DM_FIGHT.last + 1e-6 && G.simTime >= (this.lastAt || 0)) { this.lastClash(); return; }
    this.queue = nextSetOf(this, DM_FIGHT.acts[this.act - 1], 3);
  }
  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time }); if (this.log.length > 10) this.log.shift();
    this.then = m;
    if (dist(this.body, this.target()) <= DMM[m].far) this.begin(m);
    else { this.go('close'); this.body.go('glide', angTo(this.body, this.target())); }
  }
  begin(m) {
    this.move = m; this.M = DMM[m]; this.asked = false;
    this.body.rate = DM_FIGHT.tempo[this.act - 1];
    this.play(m, angTo(this.body, this.target()));
    this.go('move');
  }
  answers() { return ['catch']; }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t;
    if (M.aim && t < M.aim) B.dir = turnToward(B.dir, angTo(B, this.target()), 3.4 * dt);
    if (t >= M.end && !B.fx.busy) { this.endMove(); return; }
    if (t < M.link || B.fx.busy) return;
    if (this.queue.length) { this.endMove(true); return; }
    // greed: someone still hitting him as he finishes can get one more
    if (this.asked || (G.lab && !G.lab.greed)) return;
    this.asked = true;
    const P = G.player;
    if (P.dead || G.simTime - (this.struckAt || -9) > GREED.fresh || dist(this, P) > GREED.near || this.answered || Math.random() > GREED.chance[this.act - 1]) { this.answered = false; return; }
    this.queue = ['catch']; this.answered = true;
    this.flash = 0.12; FX.ring(this.x, this.y, 30, 150, '#ff3a4a', 0.32, 7); Sfx.play('dmLaugh', 0.3);
    this.endMove(true);
  }
  endMove(fast = false) {
    this.move = null; this.M = null;
    this.gapT = fast ? 0.02 : rand(...DM_FIGHT.gap[this.act - 1]);
    this.body.rate = 1;
    if (!fast) this.play('stand');
    this.go('idle');
  }

  // Everything a blow touches that it hasn't yet. true if it hurt anyone
  strike(blow, shapes, got, from) {
    if (this.staged || this.state === 'corpse') return false;
    const D = DM_BLOWS[blow], P = G.player;
    if (!D) return false;
    const src = { x: from.x, y: from.y, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o) };
    let hurt = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t) || (t.z || 0) > 60) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      // a clash or a grab only takes the hunter (and only if he isn't already dodging through it)
      if (D.clash || D.hold) {
        if (t !== P || P.dead || P.wrap || P.dashI > 0 || P.iframes > 0) { if (t === P && (P.dashI > 0 || P.iframes > 0)) this.onPerfectDodged({}); continue; }
        got.add(t);
        if (D.clash) this.startClash(D.clash); else this.startHold();
        return true;
      }
      const ang = s.k === 'lane' ? s.ang : angTo(from, t);
      const dmg = D.share ? t.maxHp * D.share : D.dmg * this.dmgMult;
      const r = t.takeHit(dmg, src, { ang, shove: D.shove, down: D.down, counterable: s === shapes[0] && this.blueNow });
      if (r) got.add(t);
      if (r === 'hit') hurt = true;
    }
    return hurt;
  }

  // ------------------------------------------------------------ clashes

  // Locked blades: he holds, sparks fly, and the hunter mashes. Win: he's thrown back and open (and in his second form a
  // back sword shatters). Lose: he cuts you.
  startClash(kind) {
    const P = G.player, B = this.body, C = DM_FIGHT.clash[kind];
    const q = { dead: false, team: 'none', x: P.x, y: P.y, z: 0, snd: 'dmClank', cols: ['#ffe0d8', '#ff8a7a', '#1a0a10'], update() {}, draw() {} };
    G.projectiles.push(q);
    P.wrap = { n: C.n, max: C.n, q };
    this.clash = { kind, q, t: 0, time: C.time, n: C.n };
    // the hunter is set at the end of his blade, facing him
    const a = B.dir, d = kind === 'last' ? 80 : 96;
    P.x = B.x + Math.cos(a) * d; P.y = B.y + Math.sin(a) * d; P.kx = P.ky = P.vx = P.vy = 0;
    G.hitstop = Math.max(G.hitstop, 0.12);
    Sfx.play('dmClash'); feel(4, this); Cam.shake(5, 0.3);
    this.queue = []; this.move = null; this.M = null;
    this.go('clash');
  }
  updateClash(dt) {
    const C = this.clash, P = G.player, B = this.body;
    C.t += dt;
    const mid = { x: (B.x + P.x) / 2, y: (B.y + P.y) / 2, u: 44 };
    if ((C.sp = (C.sp || 0) - dt) <= 0) { C.sp = 0.07; B.fx.spark(mid, 4, 0.9); if (Math.random() < 0.3) Sfx.play('dmGrind', 0.3); }
    // (the presses wear his side down: the farther along, the more he gives)
    if (C.q.dead || !P.wrap || P.wrap.q !== C.q) return this.clashWon();
    if (C.t >= C.time) return this.clashLost();
  }
  clashWon() {
    const C = this.clash, B = this.body, P = G.player;
    this.clash = null; if (P.wrap && P.wrap.q === C.q) P.wrap = null; C.q.dead = true;
    G.run.clashes = (G.run.clashes || 0) + 1;
    Sfx.play('dmBreak'); feel(5, this); G.hitstop = Math.max(G.hitstop, 0.14);
    B.fx.spark({ x: (B.x + P.x) / 2, y: (B.y + P.y) / 2, u: 44 }, 30, 1.4);
    if (C.kind === 'last') { this.hp = 0; this.die(); return; }
    // the Four-Sword Bind won: one of his back swords shatters, for the rest of the fight
    if (C.kind === 'bind4') {
      const k = ['R', 'L'].find(s => !(B.broke.shatter || '').includes(s) && !(B.broke.limp || '').includes(s));
      if (k) { B.broke.shatter = (B.broke.shatter || '') + k; const J = this.rig.J, h = J && J['b' + k] ? J['b' + k][2] : { x: B.x, y: B.y, u: 80 }; B.fx.spark(h, 40, 1.6); FX.bitBurst(h.x, h.y, h.u, 26, { speed: 420, up: 320, life: 0.9, cols: ['#ff8a7a', '#1a0a10', '#3a1a24'] }); Sfx.play('break'); }
    }
    this.open(C.kind === 'bind4' ? 3.6 : 3);
  }
  clashLost() {
    const C = this.clash, B = this.body, P = G.player;
    this.clash = null; if (P.wrap && P.wrap.q === C.q) P.wrap = null; C.q.dead = true;
    B.fx.slash(B.x, B.y, 46, B.dir + 0.9, B.dir - 0.9, 150, { w: 22, life: 0.45 });
    Sfx.play('dmCut');
    this.strike(C.kind === 'bind4' ? 'lost4' : C.kind === 'last' ? 'last' : 'lost', [Shape.circle(P.x, P.y, 60)], new Set(), B);
    if (C.kind === 'last') { this.hp = Math.max(this.hp, this.maxHp * 0.03); this.lastAt = G.simTime + DM_FIGHT.again; }
    this.endMove();
  }
  // thrown back and open: he reels, then stands open a while, taking more
  open(sec) { this.queue = []; this.move = null; this.M = null; this.openT = sec; this.body.go('reel', this.body.dir); this.go('open'); }

  // ------------------------------------------------------------ the Embrace

  startHold() {
    const P = G.player, B = this.body;
    const q = { dead: false, team: 'none', x: P.x, y: P.y, z: 0, snd: 'dmGrind', cols: ['#ff8a7a', '#3a1a24', '#d4ccd0'], update() {}, draw() {} };
    G.projectiles.push(q);
    P.wrap = { n: DM_FIGHT.hold.n, max: DM_FIGHT.hold.n, q };
    this.held = { q, t: 0 };
    this.queue = []; this.move = null; this.M = null;
    B.go('hold', B.dir);
    Sfx.play('dmGrab');
    this.go('held');
  }
  updateHeld(dt) {
    const H = this.held, P = G.player, B = this.body;
    H.t += dt;
    const a = B.dir; P.x = B.x + Math.cos(a) * 74; P.y = B.y + Math.sin(a) * 74; P.kx = P.ky = 0;
    if (H.q.dead || !P.wrap || P.wrap.q !== H.q) { this.held = null; Sfx.play('dmBreak'); this.open(1.6); return; }
    if (H.t >= DM_FIGHT.hold.stab) {
      this.held = null; P.wrap = null; H.q.dead = true;
      B.fx.spark({ x: P.x, y: P.y, u: 40 }, 20, 1.2); Cam.shake(7, 0.3);
      this.strike('stab', [Shape.circle(P.x, P.y, 50)], new Set(), B);
      this.go('idle'); this.gapT = 0.9; this.play('stand');
    }
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    const B = this.body;
    this.t += dt;
    DmHall.update(dt);
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    G.dragK = this.timeStop() ? 0.25 : 1;
    switch (this.state) {
      case 'intro': this.updateIntro(); break;
      case 'idle': {
        this.lookAgain();
        B.dir = turnToward(B.dir, angTo(B, this.target()), DM_FIGHT.turn[this.act - 1] * dt);
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }
      case 'close': {
        this.lookAgain();
        const q = this.target(), M = DMM[this.then];
        B.dir = turnToward(B.dir, angTo(B, q), 4 * dt);
        B.goK = DM_FIGHT.glide[this.act - 1] / 260;
        B.trailOn = true;
        if (dist(B, q) < M.far * 0.85 || this.t > 2.6) { B.trailOn = false; this.begin(this.then); }
        break;
      }
      case 'move': this.updateMove(dt); break;
      case 'clash': this.updateClash(dt); break;
      case 'held': this.updateHeld(dt); break;
      case 'open':
        if (B.id === 'reel' && B.done) B.go('open', B.dir);
        if (this.t >= this.openT + 0.9) { B.go('stand', B.dir); this.endMove(); }
        break;
      case 'jar': if (B.done) jarDone(this); break;
      case 'down': case 'pinned':
        if (this.t >= this.downT && this.once('up')) this.play('getup');
        if (this.did.up && B.id === 'getup' && B.done) { this.stagger = 0; this.queue = []; this.endMove(); }
        break;
      case 'change': this.updateChange(); break;
      case 'domain': this.updateDomain(); break;
      case 'moon': this.updateMoon(dt); break;
      case 'dying': this.updateDying(dt); break;
    }
    // (the body runs in his own time: faster in the later forms)
    B.update(dt * (B.rate || 1));
    this.sync();
  }
  // whether time is stopped for the hunter now (the Time Stop)
  timeStop() { const A = this.state === 'move' && DM_ACTS[this.move]; return !!(A && A.stop && this.body.t >= A.stop[0] && this.body.t < A.stop[1]); }

  // ------------------------------------------------------------ thrown back, knocked down, staggered

  jar() {
    if (this.staged || this.state === 'clash' || this.state === 'held' || this.state === 'moon') return false;
    this.queue = []; this.move = null; this.M = null;
    this.play('jar'); this.go('jar');
    Sfx.play('dmGrunt', 0.3);
  }
  knockDown(sec, how = 'down') {
    if (this.held) { const P = G.player; if (P.wrap && P.wrap.q === this.held.q) P.wrap = null; this.held.q.dead = true; this.held = null; }
    this.downT = sec; this.queue = []; this.move = null; this.M = null; this.body.fx.disarm();
    this.play(how === 'pinned' ? 'pinned' : 'down');
    this.go(how === 'pinned' ? 'pinned' : 'down');
  }
  onPerfectDodged(opts) { this.addStagger(opts && opts.counterable ? 60 : 20); }
  addStagger(v) {
    if (this.down || this.staged || ['jar', 'clash', 'held', 'moon'].includes(this.state)) return;
    this.stagger += v * 0.55;
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(4 + holdFast());
  }

  // ------------------------------------------------------------ being hit

  // his horns from in front, his sword's tip from the sides (one sword only), a back arm from behind (four arms on)
  partFor(src) {
    const a = Math.abs(angDiff(this.body.ang, angTo(this, src)));
    if (a < 0.9) return 'horns';
    if (this.act >= 2 && a > 2.1) return 'arm';
    return this.act === 1 ? 'tip' : 'horns';
  }
  partAt(name) {
    const J = this.rig.J, B = this.body;
    if (name === 'horns') return { x: J.head.x, y: J.head.y, u: J.head.u + 16, r: 30 };
    if (name === 'tip') { const p = B.tip('R'); return { ...p, r: 30 }; }
    const b = J.bR ? J.bR[1] : J.chest; return { x: b.x, y: b.y, u: b.u, r: 30 };
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name), B = this.body;
    part.broken = true; part.hp = 0;
    if (name === 'horns') { B.broke.horns = true; B.slowPools = 1.35; }
    if (name === 'tip') B.broke.tip = true;
    if (name === 'arm') { const k = (B.broke.shatter || '').includes('R') ? 'L' : 'R'; B.broke.limp = (B.broke.limp || '') + k; }
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play(name === 'arm' ? 'dmTear' : 'dmSnap', 1); feel(5, this);
    const cols = name === 'arm' ? ['#d4ccd0', '#7a0e1c', '#2a2030'] : ['#3a3040', '#0a0608', '#ff8a7a'];
    FX.burst(at.x, at.y, 22, cols[0], { speed: 460, life: 0.8, size: 7, up: 340, grav: 800, z: at.u });
    FX.bitBurst(at.x, at.y, at.u, 26, { speed: 400, up: 340, life: 0.8, cols });
  }
  takeHit(dmg, src, opts = {}) {
    // (gone into a shadow, there's nothing to hit; nor while staged)
    if (this.staged || this.hidden) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 90, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.body.fx.disarm();
      this.hurt(dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(2.9);
      return 'hit';
    }
    if (mine) this.struckAt = G.simTime;
    if (this.down || this.state === 'open') dmg *= 1.3;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 4 + dmg * 0.004;
    // hitting him frees whoever he holds
    if (this.held && !mine && P.wrap && P.wrap.q === this.held.q && P.wrap.n > 0) P.struggle();
    if (mine && this.parts) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.flash = 0.07;
    const a = opts.ang || 0;
    if (!this.down) this.rig.flinch(a, (opts.tier || 1) >= 2 ? 60 : 30);
    const J = this.rig.J, at = J && J.chest;
    if (at) FX.bitBurst(at.x, at.y, at.u, (opts.tier || 1) >= 2 ? 7 : 4, { ang: a, speed: 200, up: 140, life: 0.4, cols: ['#ffd8d0', '#a01224', '#1a0a10'] });
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }

  // ------------------------------------------------------------ staged moments

  updateIntro() {
    const B = this.body, P = G.player;
    if (this.once('setup')) { if (!G.lab) Sfx.intensity(false); }
    // he sits on the stair until the hunter comes close, then stands and stretches his neck
    if (B.id === 'sit') { if (dist(P, B) < 380 || this.t > 14 || G.lab) { Stage.letterbox(true); G.lockInput = true; B.go('stand_up', angTo(B, P)); Sfx.play('dmBell', 0.4); } return; }
    if (!B.done) return;
    if (this.first && !G.lab) { G.save.demonSeen = Math.max(1, G.save.demonSeen || 0); writeSave(); }
    Stage.letterbox(false); G.lockInput = false; Sfx.intensity(true);
    this.endMove(); this.gapT = 0.5;
  }
  change() {
    this.queue = []; this.move = null; this.M = null; this.body.fx.disarm();
    Stage.letterbox(true); Stage.darken(0.12);
    this.body.rate = this.first || sceneSeen('demonSeen') < 2 ? 1 : 1.4;
    this.play('change', angTo(this.body, G.player));
    this.go('change');
  }
  updateChange() {
    const B = this.body, P = G.player;
    if (B.t > 2.85 && this.once('push')) { const a = angTo(B, P), k = clamp(1 - dist(B, P) / 600, 0, 1); P.kx = Math.cos(a) * 800 * k; P.ky = Math.sin(a) * 800 * k; }
    if (!B.done) return;
    if (!G.lab) { G.save.demonSeen = Math.max(2, G.save.demonSeen || 0); writeSave(); }
    Stage.letterbox(false); Stage.darken(0.04);
    this.nextAct(2);
  }
  domain() {
    this.queue = []; this.move = null; this.M = null; this.body.fx.disarm();
    Stage.letterbox(true); Stage.darken(0.1);
    // (in toward the middle of the hall first, through a shadow, so the lake opens round him)
    const B = this.body; dmMoveTo(B, { x: PIT.cx, y: PIT.cy - 120 }, angTo({ x: PIT.cx, y: PIT.cy - 120 }, G.player)); B.fx.burst(B.x, B.y, 20, 30);
    this.play('domain', B.dir);
    this.go('domain');
  }
  updateDomain() {
    if (!this.body.done) return;
    Stage.letterbox(false); Stage.darken(0);
    this.nextAct(3);
  }
  nextAct(n) {
    this.act = n; this.setIdx = 0; this.bag = null; this.queue = []; this.enrage = Math.floor(this.enrage / 2);
    this.body.form = n; this.body.full = null;
    this.endMove(); this.gapT = 0.6;
  }
  labForm(a) {
    const B = this.body;
    this.act = a; B.form = a; B.full = null;
    DmHall.domainTo = DmHall.domain = a >= 3 ? 1 : 0; DmHall.cracked = a >= 2 ? 1 : 0;
    if (this.state === 'idle') this.play('stand');
  }

  // The Blood Moon (form 3, about 15%): he floats up, the moon sinks toward the lake and the bar shows over him. Broken,
  // the hunter's shadows burst out of the lake and pin him down. If not, the moon reaches the lake.
  bloodMoon() {
    this.moonDone = true; this.queue = []; this.move = null; this.M = null; this.body.fx.disarm();
    const C = DM_FIGHT.check;
    this.check = { v: C.v, max: C.v, left: C.time, time: C.time };
    this.play('bloodmoon', angTo(this.body, G.player));
    Sfx.play('dmRiseUp'); Stage.darken(0.18);
    this.go('moon');
  }
  updateMoon(dt) {
    const C = this.check, B = this.body;
    C.left -= dt;
    if (C.v <= 0) {
      // broken: the shadows come up out of the lake and hold him down
      this.check = null; Stage.darken(0);
      const n = Math.max(1, G.allies.filter(a => !a.dead).length);
      for (let i = 0; i < 6 + n * 2; i++) { const a = rand(TAU), r = rand(40, 160); B.fx.burst(B.x + Math.cos(a) * r, B.y + Math.sin(a) * r, 0, 10, 1.4); }
      FX.ring(B.x, B.y, 30, 400, '#6a4cff', 0.8, 10); Sfx.play('dmBreak'); Sfx.play('stagger'); feel(6, this);
      G.run.staggers++;
      dmMoveTo(B, { x: B.x, y: B.y }, B.dir);
      this.knockDown(DM_FIGHT.check.pinned, 'pinned');
      return;
    }
    if (C.left <= 0) {
      // the moon reaches the lake: a wave across all of it
      this.check = null; Stage.darken(0);
      B.fx.ring(PIT.cx, PIT.cy - 400, 40, 1400, 1.2); Cam.shake(12, 0.8); Sfx.play('dmMoon');
      this.strike('wave', [Shape.circle(PIT.cx, PIT.cy, 2000)], new Set(), { x: PIT.cx, y: PIT.cy - 600 });
      this.endMove(); this.gapT = 1.2;
    }
  }

  // ------------------------------------------------------------ the end (sealed: docs/plan/SPOILERS-demon-swordsman.md)

  lastClash() {
    this.queue = []; this.move = null; this.M = null; this.body.fx.disarm();
    const B = this.body, P = G.player;
    B.dir = angTo(B, P);
    // straight at the hunter, no shadows this time
    const d = Math.max(0, dist(B, P) - 100);
    B.far = d / AU; B.full = null;
    this.play('charge', B.dir);
    this.go('move'); this.move = 'charge'; this.M = { end: DM_ACTS.charge.dur, link: 99 };
  }
  die() {
    if (this.state === 'dying') return;
    const P = G.player;
    if (this.held) { if (P.wrap && P.wrap.q === this.held.q) P.wrap = null; this.held = null; }
    if (this.clash) { if (P.wrap && P.wrap.q === this.clash.q) P.wrap = null; this.clash.q.dead = true; this.clash = null; }
    this.hp = 0; this.check = null; this.queue = []; this.move = null; this.M = null;
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    this.body.fx.disarm(); this.body.broke.tip = true;
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.body.rate = 1;
    this.go('dying');
    this.play('ending', angTo(this.body, P));
  }
  updateDying(dt) {
    const B = this.body, t = B.t;
    if (t > 0.3 && this.once('crack')) { DmHall.domainTo = 0; Sfx.play('dmGlass'); Cam.shake(6, 0.6); }
    // he sinks into his own shadow, and the shadow stays a moment without him
    if (t > 6.2 && this.once('left')) this.left = { x: B.x, y: B.y, t: 0 };
    if (this.left) this.left.t += dt;
    if (t < 10) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    onBossDead();
  }
  // the shadow he leaves (after he has gone into it)
  drawLeft(g) {
    const q = this.left;
    if (!q) return;
    const a = 1 - smooth(clamp((q.t - 2.2) / 1.4, 0, 1));
    if (a <= 0) return;
    const L = PixLayer.begin(g), [X, Y] = dmScr(q.x, q.y), c = Math.cos(DM_SUN), n = Math.sin(DM_SUN), turn = smooth(clamp((q.t - 1) / 0.8, 0, 1));
    for (let i = 0; i < 70; i++) {
      const w = i < 50 ? 9 - Math.abs(i - 24) * 0.1 : 6, x = X + Math.round(c * i * 1.1), y = Y + Math.round(n * i * 1.1 * TILT);
      L.row(x - Math.round(w / 2), y, Math.max(2, Math.round(w)), dmPx([4, 2, 8], a * 0.7));
    }
    const hx = X + Math.round(c * 78) - Math.round(turn * 4), hy = Y + Math.round(n * 78 * TILT) + Math.round(turn * 2);
    L.oval(hx, hy, 6, 5, dmPx([4, 2, 8], a * 0.7));
    L.end();
  }

  // ------------------------------------------------------------ drawing

  drawReflections(g) {
    // in the domain, his reflection in the lake: upside down under him, dark and faint
    if (DmHall.domain < 0.3 || !this.rig.J || this.body.alpha < 0.1) return;
    const B = this.body, J = this.rig.J, flip = {};
    const mv = v => (v && typeof v === 'object' && 'u' in v && 'x' in v ? { ...v, u: -v.u - 2 * (B.z || 0) } : v), deep = v => (Array.isArray(v) ? v.map(deep) : mv(v));
    for (const k in J) flip[k] = /^(w|v|x|y|e|[a-z]?[FSU])$/.test(k) ? (J[k] && 'u' in J[k] ? { ...J[k], u: -J[k].u } : J[k]) : deep(J[k]);
    pixMon(g, flip, 'A', B.art, { rig: dmOwnRig(B.rig, B.reflSpr || (B.reflSpr = {})), yaw: B.ang, m: { ...B.m }, alpha: 0.28 * DmHall.domain * B.alpha, tint: { color: '#3a0008', a: 0.6 }, cue: 'reflect', fast: true });
  }
  drawOver(g) {
    this.drawLeft(g);
    if (this.check) { const J = this.rig.J; if (J && J.head) drawCheckBar(g, this.check, { x: J.head.x, y: J.head.y, u: J.head.u }, 40); }
    if (this.clash) {
      const C = this.clash, P = G.player, B = this.body;
      drawCheckBar(g, { v: C.n - (P.wrap ? P.wrap.n : 0), max: C.n, left: C.time - C.t, time: C.time }, { x: (B.x + P.x) / 2, y: (B.y + P.y) / 2, u: 110 }, 0);
    }
  }
  drawGround(ctx) {}
  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ ? B.rig.lerpJ(alpha) : B.rig.J;
    // (the in-between frame blends points, not chains of them: his hair keeps this frame's)
    if (J && J !== B.rig.J) for (const k in B.rig.J) { const v = B.rig.J[k]; if (Array.isArray(v) && Array.isArray(v[0])) J[k] = v; }
    B.fx.bodies(ctx);
    if (!J || B.alpha <= 0.01) return;
    let tint = null;
    if (this.flash > 0) tint = { color: '#ffffff', a: Math.min(0.18, this.flash * 3) };
    else if (this.blueNow) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    B.lit = this.lit;
    B.draw(ctx, { J, tint });
  }
}
// the same choices as the other bosses (go, once, and whom he goes for: one time in ten, a shadow)
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Vorn.prototype[f] = Ashfang.prototype[f];

// the last clash: he charges straight in with every sword he has left (sealed)
DM_ACTS.charge = {
  dur: 1.4, keys: [
    { t: 0, p: { form: true } },
    { t: 0.4, p: { crouch: 8, lean: 0.3, spread: 0.2, hR: { f: 10, s: 10, u: -6 }, wy: 0.1, wp: 0, hL: { f: 10, s: -10, u: -6 }, vy: -0.1, vp: 0 }, mood: 'grin' },
    { t: 1.2, p: { ...DMP.lunge, f: 'far', hL: { f: 26, s: -4, u: -2 }, vy: 0, vp: 0, bR: { f: 16, s: 10, u: 8 }, xy: 0.1, xp: 0, bL: { f: 16, s: -10, u: 8 }, yy: -0.1, yp: 0 } },
    { t: 1.4, p: { f: 'far' } },
  ],
  ev: [
    [0.3, T => { dmSnd(T, 'dmLaugh'); T.trailOn = true; }],
    [1.2, T => { T.trailOn = false; for (let i = 0; i < 6; i++) T.fx.ripples.push({ x: T.x + rand(-60, 60), y: T.y + rand(-40, 40), r0: 10, r1: 120, t: 0, life: 0.7 }); if (T.boss) T.boss.startClash('last'); }],
  ],
};
// the ending (sealed): on one knee with the stump of his sword, a quiet laugh; he stands, drops the hilt at the hunter's
// feet, and goes down into his own shadow as if leaving
DM_ACTS.ending = {
  dur: 10, keys: [
    { t: 0, p: { form: true } },
    { t: 0.8, p: { crouch: 22, lean: 0.4, head: 0.4, gnd: [[-12, 8, 0], [10, -7, 0]], stand: null, hR: { f: 12, s: 12, u: -30 }, wy: 0.3, wp: -0.6, hL: { f: 14, s: -8, u: -26 }, spread: 0.1, wing: 0.6, hot: 0.2 } },
    { t: 2.6, p: { head: 0.3, shrug: 1.2 }, mood: 'grin' },
    { t: 3.4, p: { head: 0.36, shrug: 0.4 }, mood: 'grin' },
    { t: 4.6, p: { ...DM_IDLE, gnd: null, stand: DM_STAND, crouch: 1, head: 0.1, wing: 0.3, spread: 0 }, mood: 'grin' },
    { t: 5.2, p: { hR: { f: 18, s: 6, u: -14 }, wy: 0, wp: -1 } },
    { t: 5.5, p: { hR: { f: 8, s: 14, u: -26 } } },
    { t: 6.2, p: { sink: 0.4, crouch: 6 } },
    { t: 7.4, p: { sink: 1, crouch: 12 } },
    { t: 10, p: { sink: 1 } },
  ],
  ev: [
    [2.4, T => dmSnd(T, 'dmLaugh', 0.4)],
    [5.4, T => { T.noSword = true; const p = dmFwd(T, 60); T.fx.blade(p.x, p.y, T.dir, { len: 22, life: 99 }); dmSnd(T, 'dmStick'); }],
    [6.0, T => dmSnd(T, 'dmSink')],
  ],
};

BOSSES.demon = {
  name: 'Vorn', title: 'THE DEMON SWORDSMAN', bar: 'VORN, THE DEMON SWORDSMAN', size: 66, him: 'him',
  tones: ['#ff3a4a', '#ffd0d0', '#14060a', '#ff8a8a'],
  act2: ['#ffd0d0', '#ff3a4a'],
  xp: 1900, will: 7, par: [330, 430],
  trick: run => ['Blades crossed', Math.min(10, (run.clashes || 0) * 3 + (run.counters || 0))],
  earned: run => ({ vNopot: run.potions === 0, vFast: run.time < 330, vParts: (run.parts || 0) >= 2, vNohit: run.hits === 0, vClash: (run.clashes || 0) >= 2 }),
  record: s => ({ clears: (s.bosses.demon || {}).clears || 0, best: (s.bosses.demon || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.demon = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    DmHall.plant(room);
    // he waits on the stair at the far side of the hall
    return new Vorn(PIT.cx, PIT.cy - PIT.R + 150);
  },
  rise() { Sfx.play('dmLaugh'); },
  status(b) {
    const out = [];
    if (b.state === 'open') out.push({ id: 'open', kind: 'debuff', icon: 'slash', col: 'white', name: 'OPEN', left: Math.max(0, b.openT + 0.9 - b.t), say: 'Thrown back from a clash: he takes 30% more damage until he recovers.' });
    if (b.body.broke.tip) out.push({ id: 'tip', kind: 'debuff', icon: 'slash', col: 'tan', name: 'SNAPPED', say: 'The tip of his sword is gone: his cuts reach less far.' });
    if (b.body.broke.horns) out.push({ id: 'horns', kind: 'debuff', icon: 'eye', col: 'tan', name: 'HORNS BROKEN', say: 'His shadows move slower, and show where he will rise for longer.' });
    return out;
  },
  lab: ['idle', 'step', 'behind', 'line', 'flick', 'throw', 'bind', 'catch', 'four', 'wheel', 'pillar', 'split', 'bind4', 'embrace', 'rain', 'stop', 'reflect', 'eyes', 'moon', 'every'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['BLOOD MOON', b => { b.labForm(3); b.moonDone = false; b.queue = []; b.bloodMoon(); }],
};
