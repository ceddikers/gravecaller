'use strict';
// The Archmage: the B-rank promotion (docs/plan/18; anything after act 2 is sealed in its SPOILERS file). A giant
// battlemage in two forms:
//   1  the scholar: a tree-trunk staff, spells written before they go off (100% to 55%)
//   2  the Opened Book: split down the front, the stone hung in the gap as his heart, fast and savage (55% to the end)
// His bodies, moves and effects were made in the viewer (tools/mage/sheet.html) and live in mage-*.js: each move is a
// timeline of poses and events, and every blow lands through its own warning, which calls strike() here when it fills.
// This file only says which moves he picks, how near he comes first, and what happens when he is hit.
//
// Also his: the raid mechanics played live (mage-live.js), the entrance, the turn, the prison and the ending
// (mage-turn.js), his parts, gear hooks, challenges and greed answers (mage-parts.js), his sounds (core/sfx-mage.js) and
// his music (music/mage.js).

// What each kind of blow does. share: a part of the hunter's health instead of dmg. grab: wraps him (mage-turn.js).
const MG_BLOWS = {
  // act 1: the staff
  sweep: { dmg: 26, shove: 480 }, sweepIce: { dmg: 20, shove: 300 }, sweepHand: { dmg: 22, shove: 420 },
  four1: { dmg: 20, shove: 300 }, four2: { dmg: 20, shove: 300 }, four3: { dmg: 24, shove: 420 }, four4: { dmg: 34, shove: 700 }, four4b: { dmg: 22, shove: 420 },
  greatSweep: { dmg: 30, shove: 560 }, greatSlam: { dmg: 36, shove: 640 }, slamHand: { dmg: 28, shove: 500 },
  // act 1: spells
  sigilIn: { dmg: 26, shove: 360 }, sigilOut: { dmg: 26, shove: 420 }, lance: { dmg: 30, shove: 480 }, pages: { dmg: 16, shove: 220, down: false },
  stone: { dmg: 34, shove: 560 }, stoneRing: { dmg: 22, shove: 420 }, bind: { dmg: 30, shove: 620, grab: true }, bindLane: { dmg: 22, shove: 400 },
  long: { dmg: 58, shove: 900 }, hail: { dmg: 16, shove: 200, down: false }, hailBig: { dmg: 30, shove: 520 }, glacier: { dmg: 28, shove: 520 },
  orbIn: { dmg: 22, shove: 300 }, orbOut: { dmg: 26, shove: 460 }, comet: { dmg: 38, shove: 640 }, cometRing: { dmg: 22, shove: 420 },
  vortex: { dmg: 18, shove: 260, down: false }, slab: { dmg: 30, shove: 520 }, cageBars: { dmg: 18, shove: 300 }, cageBurst: { dmg: 32, shove: 560 },
  aegis: { dmg: 16, shove: 220, down: false }, grasp: { dmg: 26, shove: 380 }, avalanche: { dmg: 40, shove: 760 }, pillar: { dmg: 28, shove: 520 },
  // act 2
  unfold: { dmg: 28, shove: 520 }, unfoldIce: { dmg: 20, shove: 300 }, drag: { dmg: 30, shove: 560 }, dragBurst: { dmg: 22, shove: 420 },
  snap: { dmg: 40, shove: 760, grab: true }, shard: { dmg: 14, shove: 200, down: false }, leap: { dmg: 36, shove: 620 }, leapRing: { dmg: 22, shove: 420 },
  gIn: { dmg: 26, shove: 360 }, gOut: { dmg: 26, shove: 420 }, s1: { dmg: 22, shove: 320 }, s2: { dmg: 22, shove: 320 }, s3: { dmg: 24, shove: 420 }, s4: { dmg: 36, shove: 720 },
  heart: { dmg: 30, shove: 520 }, heartSpear: { dmg: 26, shove: 460 }, heartWall: { dmg: 24, shove: 420 }, breaker: { dmg: 34, shove: 620 }, skate: { dmg: 26, shove: 460 },
  fist: { dmg: 32, shove: 560 }, fistRing: { dmg: 22, shove: 420 }, javelin: { dmg: 30, shove: 520 }, javelinDive: { dmg: 32, shove: 560 }, javelinRing: { dmg: 20, shove: 380 },
  whirl: { dmg: 18, shove: 300, down: false }, huntBurst: { dmg: 26, shove: 460 }, ribs: { dmg: 18, shove: 300 }, cleave: { dmg: 36, shove: 680 },
  charge: { dmg: 36, shove: 720 }, pin: { dmg: 24, shove: 300 }, pinLunge: { dmg: 34, shove: 640 }, stormDive: { dmg: 22, shove: 380 }, stormRing: { dmg: 26, shove: 460 },
  // the Last Page
  lpPage: { dmg: 22, shove: 360 }, lpShove: { dmg: 30, shove: 640 }, clap: { share: 0.7, shove: 900 },
  blast: { share: 0.6, shove: 900 },
};
const MG_BLOW_ANY = { dmg: 26, shove: 420 };

const MG_FIGHT = {
  hp: 92000, r: 36, might: 4.8,
  // where the turn and the Last Page come, and how far down his health can go before each has happened
  turn: 0.55, last: 0.15, floor: [0.5, 0.12],
  gap: [[0.55, 0.95], [0.25, 0.55]], tempo: [1, 1.08],
  aim: [2.0, 3.2], walk: [3, 1.7],
  // the Long Spell's bar: how much it takes, and how long he reads
  long: { v: 230, from: 0.5, to: 4.75 },
  // the Last Page comes again this long after he shuts the book, and how long he lies when he tires
  again: 24, tired: 10,
  acts: [
    { slow: 10, sets: [['four1'], ['sweep1'], ['sigil1'], ['lance1'], ['pages1'], ['stone1'], ['bind1'], ['long1'], ['hands1'], ['hail1'], ['glacier1'], ['orb1'],
      ['comet1'], ['vortex1'], ['blade1'], ['prison1'], ['aegis1'], ['grasp1'], ['avalanche1'], ['sweep1', 'four1'], ['sigil1', 'lance1'], ['blade1', 'sweep1'], ['grasp1', 'comet1'], ['prison1', 'stone1']] },
    { slow: 10, sets: [['savage2'], ['unfold2'], ['drag2'], ['snap2'], ['volley2'], ['leap2'], ['sigil2'], ['heart2'], ['hands2'], ['shatter2'], ['skate2'], ['pound2'],
      ['javelin2'], ['whirl2'], ['hunt2'], ['cage2'], ['charge2'], ['storm2'], ['unfold2', 'savage2'], ['leap2', 'pound2'], ['drag2', 'snap2'], ['hunt2', 'javelin2'], ['skate2', 'whirl2']] },
  ],
};
// how near he wants to be before each starts (he walks in), and the range it suits for picking
RANGES.mage = {
  sweep: 'close', four: 'close', blade: 'close', aegis: 'close:14', sigil: 'mid', bind: 'mid:12', hands: 'mid', glacier: 'mid', vortex: 'mid', prison: 'mid:12', grasp: 'mid',
  lance: 'far', pages: 'far', stone: 'far', hail: 'far', comet: 'far', orb: 'any:14', long: 'any:30', avalanche: 'any:22',
  savage: 'close', snap: 'close:10', shatter: 'close', pound: 'close', whirl: 'close', unfold: 'mid', drag: 'mid', cage: 'mid', volley: 'far', leap: 'far', skate: 'far',
  javelin: 'far', hunt: 'far', charge: 'far', heart: 'any:16', storm: 'any:18',
};
const MG_NEAR = { close: 250, mid: 470, far: 2000, any: 2000 };
const mgNear = m => MG_NEAR[(RANGES.mage[m.replace(/\d+$/, '')] || 'any').split(':')[0]];
BLUE_NOW.mage = b => !!b.blueNow;

// ---- the poses the fight needs that the viewer didn't: standing about, reeling and down, getting up
{
  const READY1 = { ...MG_IDLE, crouch: 1.2, head: 0.02 }, DOWN1 = { crouch: 14, lean: 0.42, head: -0.36, twist: 0.1, shrug: -0.4, hR: { f: 12, s: 22, u: -30 }, hL: { f: 8, s: -18, u: -42 }, hot: 0 };
  const DOWN3 = { crouch: 18, lean: 0.95, spread: 0.3, head: 0.35, hot: 0, hR: { f: 40, s: 36, u: -30 }, hL: { f: 40, s: -36, u: -30 } };
  Object.assign(MG_ACTS, {
    stand1: { form: 1, loop: 4, breathe: 1, keys: [{ t: 0, p: { ...READY1 } }, { t: 2, p: { ...READY1, head: 0.06, turn: 0.06 } }, { t: 4, p: { ...READY1 } }] },
    stand3: { form: 3, loop: 3, breathe: 1, keys: [{ t: 0, p: { ...MG3_IDLE } }, { t: 1.5, p: { ...MG3_IDLE, head: 0, spread: 0.6 } }, { t: 3, p: { ...MG3_IDLE } }] },
    down1: { form: 1, dur: 30, breathe: 0.6, keys: [{ t: 0, p: {} }, { t: 0.25, p: { ...DOWN1, crouch: 6, lean: -0.15, head: 0.3 } }, { t: 0.7, p: { ...DOWN1 } }, { t: 30, p: { ...DOWN1 } }] },
    getup1: { form: 1, dur: 1.1, breathe: 0.4, keys: [{ t: 0, p: { ...DOWN1 } }, { t: 0.6, p: { ...DOWN1, crouch: 6, lean: 0.15, head: 0 } }, { t: 1.1, p: { ...READY1 } }] },
    down3: { form: 3, dur: 30, breathe: 0.6, keys: [{ t: 0, p: {} }, { t: 0.25, p: { crouch: -2, lean: -0.25, spread: 1, neck: 0.5, head: 0.5, hot: 1 } }, { t: 1.0, p: { ...DOWN3 } }, { t: 30, p: { ...DOWN3 } }] },
    getup3: { form: 3, dur: 1.0, breathe: 0.4, keys: [{ t: 0, p: { ...DOWN3 } }, { t: 0.55, p: { ...DOWN3, crouch: 8, lean: 0.6 } }, { t: 1.0, p: { ...MG3_IDLE } }] },
  });
}

// ---- moves start where he is now (the viewer started each from the middle of the hall, and set his body afresh)
MgBody.prototype.go = function (id, dir = this.dir) {
  const A = this.acts[id], form = A.form || 1;
  this.fx = this.fx || new MgFx(this);
  this.mech = null; this.immune = false; this.noStone = false; this.jump = null; this.crownFast = 0; this.z = 0;
  if (form !== this.form) {
    // a new body (the turn): set up already standing in the new form's first pose
    this.form = null; this.body(form);
    const R = this.rig; R.reset(this.x, this.y, dir); R.time = 0;
    Object.assign(this, { id, act: A, dir, t: 0 }); this.base = { x: this.x, y: this.y };
    for (let i = 0; i < 120; i++) { const P = A.pose ? A.pose(this) : this.sample(0); R.t = R.pose(this.strip(P)); R.update(STEP); }
    this.spr = {};
  }
  this.home = { x: this.x, y: this.y };
  this.start(id, dir); this.speed = 0;
};
// how fast he walks: the fight can ask more of the viewer's slow walk
{
  const P = MgBody.prototype, update = P.update;
  P.update = function (dt) {
    const A = this.act;
    if (A && A.go && this.goK) { const g = A.go; A.go = g * this.goK; update.call(this, dt); A.go = g; } else update.call(this, dt);
    if (A && A.loop && !A.pose && this.t >= A.loop) this.t -= A.loop;
  };
}

class Archmage {
  constructor(x, y) {
    Object.assign(this, { isBoss: true, team: 'foe', type: 'mage', name: 'THE ARCHMAGE', r: MG_FIGHT.r, z: 0, alpha: 1 });
    this.maxHp = this.hp = MG_FIGHT.hp;
    const B = (this.body = new MgBody(x, y));
    B.boss = this; B.fx = new MgFx(B); B.home = { x, y };
    B.dir = Math.PI / 2; B.go('stand1', Math.PI / 2);
    this.rig = B.rig;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.downT = 0; this.check = null;
    this.parts = null; this.move = null; this.then = null; this.dead = false; this.log = [];
    this.sync(); this.px = this.x; this.py = this.y;
  }
  sync() { const B = this.body; this.x = B.x; this.y = B.y; this.z = B.z || 0; this.ang = B.ang; this.alpha = B.alpha; this.rig = B.rig; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  // (a raid mechanic is running: the bars go grey, and pair skills let go. The Hunter plan's rule, plan 18 section 5e)
  get mech() { return this.state === 'mech'; }
  get staged() { return ['intro', 'turn', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'turn'; }
  get gaze() { return this.state === 'turn' || this.state === 'dying'; }
  get shot() { return this.state === 'turn' ? { z: 1.2, k: 0.85, up: 90 } : null; }
  get head() { const J = this.rig.J; return J && J.head ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return MG_FIGHT.might * (1 + this.enrage * 0.1); }
  get least() {
    let k = this.lastDone && this.tiredOut ? 0 : this.act === 1 ? MG_FIGHT.floor[0] : MG_FIGHT.floor[1];
    const m = this.nextMech(); if (m) k = Math.max(k, m.at);
    return this.maxHp * k;
  }
  // the next raid mechanic of this form he hasn't done yet
  nextMech() { return MG_MECHS.find(m => m.act === this.act && !(this.mechDone || {})[m.id]) || null; }
  get barName() { return this.act === 1 ? 'THE ARCHMAGE' : 'THE ARCHMAGE, OPENED'; }
  // the blue flash: a blue warning in its last moments, or the Last Page's shove
  get blueNow() {
    const B = this.body, M = B.mech;
    if (this.state === 'mech' && M && M.blue && !M.blue.countered && B.t >= M.blue.at - LP.early) return true;
    return this.state === 'move' && B.fx.marks.some(k => k.col === 'blue' && k.blow && k.dur - k.t < 0.6);
  }
  light() { return { col: this.act > 1 ? [120, 190, 255] : [170, 200, 255], a: 0.26 * this.body.alpha, r: 260 }; }
  play(id, dir = this.body.dir) { this.body.go(id, dir); }
  rest() { this.play(this.act === 1 ? 'stand1' : 'stand3'); }

  // ------------------------------------------------------------ choosing what to do

  seam() {
    const k = this.hp / this.maxHp;
    const mm = this.nextMech();
    if (mm && k <= mm.at + 1e-6) { this.startMech(mm.id); return; }
    if (this.act === 1 && k <= MG_FIGHT.turn + 1e-6) { this.turn(); return; }
    if (this.act === 2 && !this.tiredOut && k <= MG_FIGHT.last + 1e-6 && G.simTime >= (this.lastAt || 0)) { this.lastPage(); return; }
    this.queue = nextSetOf(this, MG_FIGHT.acts[this.act - 1], 3);
  }
  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time }); if (this.log.length > 10) this.log.shift();
    this.then = m;
    if (dist(this.body, this.target()) <= mgNear(m)) this.begin(m);
    else { this.walkT = 0; this.play(this.act === 1 ? 'walk' : 'walk3', angTo(this.body, this.target())); this.body.goK = MG_FIGHT.walk[this.act - 1]; this.go('close'); }
  }
  begin(m) {
    const B = this.body;
    B.goK = 0; this.move = m;
    this.play(m, angTo(B, this.target()));
    B.rate = MG_FIGHT.tempo[this.act - 1];
    if (m === 'long1') this.check = null;
    this.go('move');
  }
  updateMove(dt) {
    const B = this.body, A = B.act, m = this.move, end = A.dur || 3;
    // the Long Spell: a bar shows while he reads; break it and he's thrown down
    if (m === 'long1') {
      const L = MG_FIGHT.long;
      if (!this.check && B.t >= L.from && B.t < L.to) this.check = { v: L.v, max: L.v, left: L.to - B.t, time: L.to - L.from };
      if (this.check) { this.check.left = L.to - B.t; if (this.check.v <= 0) { this.check = null; G.run.staggers++; Sfx.play('stagger'); feel(5, this); FX.ring(this.x, this.y, 30, 300, '#9fd0ff', 0.6, 10); this.knockDown(5); return; } if (B.t >= L.to) this.check = null; }
    }
    if (B.t >= end && !B.fx.busy) { this.endMove(); return; }
    if (B.t < end * 0.8 || B.fx.busy || !this.queue.length) return;
    this.endMove(true);
  }
  endMove(fast = false) {
    this.move = null; this.check = null;
    this.gapT = fast ? 0.05 : rand(...MG_FIGHT.gap[this.act - 1]);
    this.body.rate = 1;
    if (!fast) this.rest();
    this.go('idle');
  }

  // Everything a blow touches that it hasn't yet. true if it hurt anyone
  strike(blow, shapes, got, from, col) {
    if (this.state === 'corpse' || this.state === 'dying') return false;
    const D = MG_BLOWS[blow] || MG_BLOW_ANY, P = G.player;
    const src = { x: from.x, y: from.y, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o) };
    let hurt = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t) || (t.z || 0) > 60) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      // (a grab only takes the hunter: the prison that follows is in mage-turn.js)
      if (D.grab && t !== P) continue;
      const ang = s.k === 'lane' ? s.ang : angTo(from, t);
      const dmg = D.share ? t.maxHp * D.share : D.dmg * this.dmgMult;
      const r = t.takeHit(dmg, src, { ang, shove: D.shove, down: D.down, counterable: col === 'blue', mech: this.state === 'mech' });
      if (r) got.add(t);
      if (r === 'hit') hurt = true;
    }
    return hurt;
  }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt;
    const B = this.body;
    this.t += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    switch (this.state) {
      case 'intro': this.updateIntro(); break;
      case 'idle': {
        this.lookAgain();
        B.dir = turnToward(B.dir, angTo(B, this.target()), MG_FIGHT.aim[this.act - 1] * dt);
        if ((this.gapT -= dt) > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }
      case 'close': {
        this.lookAgain();
        const q = this.target();
        B.dir = turnToward(B.dir, angTo(B, q), 2.4 * dt);
        if (dist(B, q) < mgNear(this.then) * 0.85 || this.t > 3.2) this.begin(this.then);
        break;
      }
      case 'move': this.updateMove(dt); break;
      case 'jar': if (B.t >= 0.5) jarDone(this); break;
      case 'down':
        if (this.t >= this.downT && this.once('up')) this.play(this.act === 1 ? 'getup1' : 'getup3');
        if (this.did.up && B.t >= B.act.dur) { this.stagger = 0; this.queue = []; this.endMove(); }
        break;
      case 'turn': this.updateTurn(); break;
      case 'mech': this.updateMech(); break;
      case 'dying': this.updateDying(); break;
    }
    B.update(dt * (B.rate || 1));
    // (he stays in the hall)
    pitClamp(B, 20);
    this.sync();
  }

  // ------------------------------------------------------------ thrown back, knocked down, staggered

  jar() {
    if (this.staged || this.state === 'mech' || this.state === 'down') return false;
    this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    this.go('jar');
  }
  knockDown(sec) {
    this.downT = sec; this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    this.play(this.act === 1 ? 'down1' : 'down3');
    this.go('down');
  }
  onPerfectDodged(opts) { this.addStagger(opts && opts.counterable ? 60 : 20); }
  addStagger(v) {
    if (this.down || this.staged || this.state === 'mech') return;
    this.stagger += v * 0.5;
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(4 + holdFast());
  }

  // ------------------------------------------------------------ being hit

  takeHit(dmg, src, opts = {}) {
    if (this.staged) return null;
    const P = G.player, mine = src === P, B = this.body, M = B.mech;
    // the Last Page: he can't be hurt; a counter on his shove throws the book open
    if (this.state === 'mech' && this.mechId !== 'lastpage') {
      if (mine && M && (this.dullAt || 0) < G.simTime - 0.25) { this.dullAt = G.simTime; mkDull(M, P, B, 60); }
      return null;
    }
    if (this.state === 'mech') {
      if (mine && M && M.blue && !M.blue.countered && opts.counter && B.t >= M.blue.at - LP.early) { M.blue.countered = true; lpPush(B, true); G.run.counters = (G.run.counters || 0) + 1; Sfx.play('counter'); feel(5, this); P.gainAuth(AUTH.counter); }
      return null;
    }
    const front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 300, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 120, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      B.fx.disarm();
      this.hurt(dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(2.9);
      return 'hit';
    }
    if (mine) this.struckAt = G.simTime;
    if (this.down) dmg *= 1.3;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 4 + dmg * 0.004;
    this.flash = 0.07;
    const a = opts.ang || 0;
    if (!this.down) this.rig.flinch(a, (opts.tier || 1) >= 2 ? 50 : 24);
    const J = this.rig.J, at = J && (J.fork || J.chest || J.head);
    if (at) FX.bitBurst(at.x, at.y, at.u || 80, (opts.tier || 1) >= 2 ? 7 : 4, { ang: a, speed: 200, up: 140, life: 0.4, cols: ['#e8f4ff', '#6aa8e8', '#0a1424'] });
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
    // he stands reading in the middle of the hall until the hunter comes near
    if (!this.did.seen) { if (dist(P, B) < 520 || this.t > 10 || G.lab) { this.did.seen = true; this.seenAt = this.t; B.fx.flash({ x: B.x, y: B.y, u: 120 }, 260, 0.8, 0.5, 4); } return; }
    if (this.t - this.seenAt < 1.2) return;
    Sfx.intensity(true);
    this.endMove(); this.gapT = 0.4;
  }
  // The turn (55%). For now a short version: he raises the staff and the light gathers, then he bursts open into his
  // second form and the shockwave throws the hunter back. (mage-turn.js plays the full turn in its place.)
  turn() {
    this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    Stage.letterbox(true); Stage.darken(0.1);
    this.play('cast', angTo(this.body, G.player));
    this.go('turn'); this.turnK = 0;
  }
  updateTurn() {
    const B = this.body, P = G.player, f = B.fx;
    if (B.form === 1) {
      if (B.t > 0.3 && (this.turnK += STEP) > 0.12) { this.turnK = 0; f.mote(B.stoneAt(), 6, { gather: true, r: 120, life: 0.5 }); }
      if (B.t < 3.2) return;
      // he bursts open
      this.play('roar3', angTo(B, P));
      const h = B.heart(); f.flash(h, 600, 1, 0.7, 10); f.nova(B.x, B.y, 10, 600, 0.7); f.shatter(h, 30, 1.6, { big: 1.4 }); f.spark(h, 26, 1.5);
      Cam.shake(12, 0.6); Sfx.play('stagger');
      const a = angTo(B, P), k = clamp(1 - dist(B, P) / 600, 0, 1); P.kx = Math.cos(a) * 900 * k; P.ky = Math.sin(a) * 900 * k;
      return;
    }
    if (B.t < (B.act.dur || 3)) return;
    Stage.letterbox(false); Stage.darken(0);
    this.act = 2; this.setIdx = 0; this.queue = []; this.enrage = Math.floor(this.enrage / 2); this.lastSet = null;
    this.endMove(); this.gapT = 0.5;
  }
  // The Last Page (15%): he can't be hurt; heavy attacks on him and counters on his shoves hold the book open
  // The Ward, the Shelter, the Loose Heart (mage-live.js): he goes to the middle of the hall first, in a blink of frost
  startMech(id) {
    const B = this.body, f = B.fx, mid = { x: PIT.cx, y: PIT.cy - 60 };
    this.queue = []; this.move = null; this.check = null; f.disarm();
    this.mechId = id; this.mechEnd = null;
    if (dist(B, mid) > 40) { f.mist({ x: B.x, y: B.y }, 90, 6, 1.2); f.flash({ x: B.x, y: B.y, u: 80 }, 300, 1, 0.5, 5); f.shatter({ x: B.x, y: B.y, u: 60 }, 16, 1.2); }
    B.home = mid; B.play(id + 'Live', angTo(mid, G.player));
    f.flash({ x: B.x, y: B.y, u: 80 }, 360, 1, 0.5, 6); f.nova(B.x, B.y, 8, 160, 0.5);
    Sfx.play('stagger');
    this.go('mech');
  }
  lastPage() {
    this.mechId = 'lastpage';
    this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    this.play('lastpage', angTo(this.body, G.player));
    this.go('mech');
  }
  updateMech() {
    const B = this.body, M = B.mech;
    if (!M) return;
    if (this.mechId !== 'lastpage') {
      // won: thrown down for a while. Lost: the fight just goes on (the failure was the hit)
      const won = this.mechId === 'ward' ? M.broken : M.done === 'won';
      if (won || M.done === 'fail') {
        (this.mechDone = this.mechDone || {})[this.mechId] = true;
        if (won) { G.run.staggers++; feel(5, this); this.knockDown(MG_LIVE[this.mechId].down); }
        else { this.endMove(); this.gapT = 1.0; }
        this.mechId = null;
      }
      return;
    }
    if (M.tired && !this.tiredOut) {
      // held open until he tired: he falls, and can be finished
      this.tiredOut = true; this.lastDone = true;
      this.downT = MG_FIGHT.tired; this.state = 'down'; this.t = 0; this.did.up = false;
      return;
    }
    if (M.clapped && B.t - M.shutAt > 3.6) { this.lastAt = G.simTime + MG_FIGHT.again; this.endMove(); this.gapT = 0.6; }
  }

  // ------------------------------------------------------------ the end (a plain fall for now; the real one is sealed)

  die() {
    if (this.state === 'dying' || this.state === 'corpse') return;
    this.hp = 0; this.check = null; this.queue = []; this.move = null;
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    this.body.fx.disarm();
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.body.rate = 1;
    this.play(this.act === 1 ? 'down1' : 'down3', this.body.dir);
    this.go('dying');
  }
  updateDying() {
    const B = this.body;
    if (this.t > 0.8 && this.once('crack')) { const h = this.act === 1 ? B.stoneAt() : B.heart(); B.fx.flash(h, 500, 1, 0.8, 10); B.fx.shatter(h, 30, 1.6, { big: 1.4 }); Cam.shake(8, 0.5); }
    if (this.t < 4) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    onBossDead();
  }

  // ------------------------------------------------------------ drawing

  drawOver(g) {
    if (this.check) { const J = this.rig.J; if (J && J.head) drawCheckBar(g, this.check, { x: J.head.x, y: J.head.y, u: J.head.u }, 40); }
  }
  drawGround(ctx) { this.body.drawGround(ctx); }
  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ ? B.rig.lerpJ(alpha) : B.rig.J;
    if (J && J !== B.rig.J) for (const k in B.rig.J) { const v = B.rig.J[k]; if (Array.isArray(v) && Array.isArray(v[0])) J[k] = v; }
    if (!J || B.alpha <= 0.01) return;
    let tint = null;
    if (this.flash > 0) tint = { color: '#ffffff', a: Math.min(0.18, this.flash * 3) };
    else if (this.blueNow) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    B.lit = this.lit;
    B.draw(ctx, { J, tint });
  }
}
// the same choices as the other bosses (go, once, and whom he goes for: one time in ten, a shadow)
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Archmage.prototype[f] = Ashfang.prototype[f];

BOSSES.mage = {
  name: 'The Archmage', title: 'THE ARCHMAGE', bar: 'THE ARCHMAGE', size: 70, him: 'him',
  tones: ['#6ab8ff', '#e8f4ff', '#060a14', '#9fd0ff'],
  act2: ['#e8f4ff', '#6ab8ff'],
  xp: 2300, will: 8, par: [360, 470],
  trick: run => ['Spells broken', Math.min(10, (run.counters || 0) * 2 + (run.staggers || 0))],
  earned: run => ({ mgNopot: run.potions === 0, mgFast: run.time < 380, mgNohit: run.hits === 0 }),
  record: s => ({ clears: (s.bosses.mage || {}).clears || 0, best: (s.bosses.mage || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.mage = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    MgHall.plant(room);
    // he waits reading at the far side of the hall
    return new Archmage(PIT.cx, PIT.cy - 200);
  },
  rise() {},
  // (a rank-up: no Arise, no shadow. The user, 2026-12-07)
  noArise: true,
  status(b) { return []; },
  lab: ['sweep1', 'four1', 'sigil1', 'lance1', 'pages1', 'stone1', 'bind1', 'long1', 'hands1', 'hail1', 'glacier1', 'orb1', 'comet1', 'vortex1', 'blade1', 'prison1', 'aegis1', 'grasp1', 'avalanche1',
    'savage2', 'unfold2', 'drag2', 'snap2', 'volley2', 'leap2', 'sigil2', 'heart2', 'hands2', 'shatter2', 'skate2', 'pound2', 'javelin2', 'whirl2', 'hunt2', 'cage2', 'charge2', 'storm2'],
  labAct(b, a) { if (a !== b.act) { b.act = a; b.play(a === 1 ? 'stand1' : 'stand3'); } },
  labCheck: ['THE LAST PAGE', b => { b.act = 2; b.lastPage(); }],
};
