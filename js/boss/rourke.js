'use strict';
// Rourke, the D-rank exam. A dead gunslinger with two huge hand cannons, fought alone in an empty street at
// night. He takes the Measure's place (the user, 2026-12-02: "replace the D test boss with this guy").
//
// The moves are the user's own, from their notes: the roundabout, the cross shot, the fused gun, the big guns
// (two sets of three giant cannons, the second at right angles), the bombs and the kicked cannon with a cone of
// shots. Halfway, he is Unbound: violet wisps rise round him, every move is a quarter faster, and he has Deadeye
// as well ("just quicker and deadlier movements"). Later moves (Fan the Hammer, Spent Brass, Gun Kata) and High Noon,
// his desperation at 15%, are in rourke-more.js.
//
// How he moves is in rourke-acts.js and rourke-body.js, how he looks in rourke-model.js, and what he leaves in
// the world (and what of it hurts) in rourke-fx.js. Every hit is the shape of its own warning: a round fired down
// a warned lane can't leave it, a beam hits its lane, a bomb its circle. A move here only says how near he wants
// to be, how he aims, and when he can go on to the next. The times are the act's own, so in phase 2 they all
// come a quarter sooner with it. The concept and its viewer are in tools/rourke/.

// What each kind of blow takes: a share of the hunter's whole health, so his level makes no difference (an exam).
// shove: how far it throws him. down: false never knocks him down (bullets and beams)
const RK_BLOWS = {
  shot: { dmg: 0.11, shove: 260, down: false }, spray: { dmg: 0.07, shove: 160, down: false }, spin: { dmg: 0.15, shove: 520 }, beam: { dmg: 0.3, shove: 720, down: false },
  giant: { dmg: 0.21, shove: 560, down: false }, bomb: { dmg: 0.17, shove: 460 }, slug: { dmg: 0.23, shove: 640, down: false },
  // his dark energy
  hex: { dmg: 0.13, shove: 300, down: false }, grave: { dmg: 0.16, shove: 480 }, halo: { dmg: 0.1, shove: 220, down: false }, phantom: { dmg: 0.18, shove: 520 }, void: { dmg: 0.24, shove: 760 }, rite: { dmg: 0.3, shove: 800 },
  // his later tricks, and High Noon
  brass: { dmg: 0.12, shove: 320 }, rain: { dmg: 0.14, shove: 300 }, last: { dmg: 0.34, shove: 860, down: false },
};
const RK_FIGHT = {
  // his health is this many times what the hunter's attack comes to, with his speed and critical hits
  hp: 450, might: 1, r: 30,
  // Unbound at half his health; it can't go lower than floor[0] before that has happened
  change: 0.5, floor: [0.46, 0],
  // High Noon, his desperation: once, at this much health in phase 2; until it's over he can't go below noonFloor
  noon: 0.15, noonFloor: 0.05, spent: 5,
  gap: [[0.4, 0.7], [0.15, 0.4]],
  turn: [2.4, 3.2],      // how fast he turns to you between moves (radians a second)
  walk: [1, 1.15],       // and how fast he walks (times each walk's own pace)
  acts: [
    { slow: 11, sets: [['cross'], ['roundabout'], ['bank'], ['kick'], ['fan'], ['graves'], ['fused'], ['brass'], ['halo'], ['bombs', 'cross'], ['bigguns'], ['graves', 'roundabout'], ['brass', 'fan'], ['bank', 'kick'], ['cross', 'halo']] },
    { slow: 11, sets: [['phantom', 'deadeye'], ['kata'], ['rites'], ['eclipse'], ['cross', 'deadeye'], ['kata', 'phantom'], ['halo', 'phantom'], ['bigguns'], ['fan', 'deadeye'], ['eclipse', 'bombs'], ['bank', 'phantom'], ['brass', 'kata'], ['roundabout', 'kick'], ['rites', 'graves'], ['deadeye', 'halo'], ['fused'], ['kick', 'cross']] },
  ],
};
// how much each part takes to break, as a share of his health
const RK_PARTS = { hat: 0.05, gunR: 0.045, gunL: 0.045 };
// far: how near he comes before he starts. aim: until when he keeps turning to you. turn: where he faces from you
// ('diag': so that one of the cross shot's lanes runs at you; 'cone': one of the cone's). link: when he can go on to
// the next move of a set, or answer someone greedy, once everything of it that can hurt is done.
const RKM = {
  cross: { far: 430, aim: 0.3, turn: 'diag', link: 2.2 },
  roundabout: { far: 230, aim: 0.3, link: 3.15 },
  fused: { far: 640, aim: 0.86, link: 3.45 },
  bigguns: { far: 2000, link: 5.9 },
  bombs: { far: 2000, aim: 0.3, link: 3.4 },
  kick: { far: 520, aim: 0.3, turn: 'cone', link: 3.7 },
  deadeye: { far: 620, aim: 0.4, link: 2.65 },
  bank: { far: 2000, turn: 'bank', link: 2.0 },
  graves: { far: 700, aim: 0.4, link: 2.4 },
  halo: { far: 380, link: 3.5 },
  phantom: { far: 2000, link: 1.9 },
  eclipse: { far: 720, aim: 1.0, link: 2.5 },
  rites: { far: 2000, aim: 0.3, turn: 'back', link: 2.9 },
  fan: { far: 480, aim: 0.42, link: 2.55 },
  brass: { far: 300, aim: 0.3, link: 2.55 },
  kata: { far: 430, aim: 0.3, link: 2.6 },
  // (nothing follows High Noon: he's spent)
  noon: { far: 9999, link: 99 },
};
for (const k in RKM) RKM[k].end = RK_ACTS[k].dur;
// what he answers greed with: someone still hitting him as he finishes gets the roundabout, or the kick
const RK_ANSWERS = ['roundabout', 'kick', 'halo'];

class Rourke {
  constructor(x, y) {
    const P = G.player;
    this.isBoss = true; this.team = 'foe'; this.type = 'rourke'; this.name = 'ROURKE'; this.r = RK_FIGHT.r; this.z = 0;
    this.maxHp = this.hp = Math.round(P.atkP * (1 + P.crit * 0.8) * Math.pow(P.aspd, 0.75) * RK_FIGHT.hp);
    this.first = !sceneSeen('rourkeSeen');
    const B = (this.body = new RkBody(x, y, { real: true, boss: this }));
    B.play(this.first ? 'arrive' : 'arrive2', Math.PI / 2);
    this.rig = B.rig;
    this.rig.onStep = ft => { if (this.state === 'close' || this.state === 'idle') { Sfx.play('rkStep'); FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 5, life: 0.3 }); } };
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.downT = 0; this.check = null;
    this.parts = bossParts(Object.fromEntries(Object.entries(RK_PARTS).map(([k, v]) => [k, v * this.maxHp])));
    this.move = null; this.M = null; this.tgt = null; this.dead = false; this.log = [];
    this.layer = new RkLayer(this);
    this.sync(); this.px = this.x; this.py = this.y;
  }

  sync() { const B = this.body; this.x = B.x; this.y = B.y; this.z = B.z; this.ang = B.ang + B.late; this.layer.x = B.x; this.layer.y = B.y; }
  // each muzzle flash lights up the street round it for a moment (the light map reads these)
  get rays() { const S = this.body.shade; return [...this.body.fx.flashes, ...(S ? S.body.fx.flashes : [])].filter(f => f.t < 0.05).slice(-3).map(f => ({ x: f.x, y: f.y, z: f.u - 30, light: f.col === 'hex' ? [170, 100, 255] : [255, 190, 110] })); }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get staged() { return ['intro', 'change', 'dying', 'corpse'].includes(this.state); }
  get untimed() { return this.state === 'change'; }
  get gaze() { return this.state === 'change' || this.state === 'dying'; }   // the camera looks at him
  get shot() { return this.state === 'intro' ? { z: 1.3, k: 0.8, up: 66 } : this.state === 'change' ? { z: 1.4, k: 0.85, up: 70 } : { z: 1.3, k: 0.85, up: 56 }; }
  get head() { const J = this.rig.J; return J ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return RK_FIGHT.might * (this.act > 1 ? 1.1 : 1) * (1 + this.enrage * 0.1); }
  get barName() { return this.act === 1 ? 'ROURKE, THE LAST GUN' : this.move === 'noon' ? 'ROURKE, HIGH NOON' : 'ROURKE, UNBOUND'; }
  light() { const k = this.body.aura; return { col: k > 0.3 ? [176, 110, 255] : [150, 90, 230], a: (0.2 + k * 0.16) * this.body.alpha, r: 220 + k * 120 }; }
  play(id, dir = this.body.dir) { this.body.go(id, dir); }

  // ------------------------------------------------------------ choosing what to do

  seam() {
    if (this.act === 1 && this.hp / this.maxHp <= RK_FIGHT.change + 1e-6) { this.change(); return; }
    // nearly finished: High Noon, once
    if (this.act === 2 && !this.noonDone && this.hp / this.maxHp <= RK_FIGHT.noon + 1e-6) { this.queue = ['noon']; return; }
    this.queue = nextSetOf(this, RK_FIGHT.acts[this.act - 1], 3);
  }
  get least() { return this.maxHp * (this.act === 2 && !this.noonDone ? RK_FIGHT.noonFloor : RK_FIGHT.floor[this.act - 1]); }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    this.then = m;
    if (dist(this.body, this.target()) <= RKM[m].far) this.begin(m);
    else { this.go('close'); this.play(this.act > 1 ? 'hunt' : 'strut', angTo(this.body, this.target())); }
  }
  // Where he faces as he starts it, from where you are.
  aimFor(m) {
    const a = angTo(this.body, this.target()), T = RKM[m].turn;
    if (T === 'diag') return a + (Math.random() < 0.5 ? 0.78 : -0.78);
    if (T === 'cone') return a + (Math.random() < 0.5 ? 0.17 : -0.17);
    // the Bank Shot goes off to his right, so he faces round from whichever way off the wall comes back at you
    if (T === 'bank') return rkBankAim(this.body.x, this.body.y, this.target()) - RK_BANK;
    if (T === 'back') return a + Math.PI;
    return a;
  }
  begin(m) {
    this.move = m; this.M = RKM[m]; this.asked = false; this.aimOff = 0;
    if (m === 'noon') { Stage.darken(0); this.queue = []; }
    const dir = this.aimFor(m);
    this.aimOff = angDiff(angTo(this.body, this.target()), dir);
    this.play(m, dir);
    this.go('move');
  }
  // What he can answer greed with.
  answers() { return RK_ANSWERS; }

  updateMove(dt) {
    const B = this.body, M = this.M, t = B.t;
    // he keeps turning to follow you until he's lined it up
    if (M.aim && t < M.aim) { const want = angTo(B, this.target()) + this.aimOff; B.dir = turnToward(B.dir, want, 3.2 * dt); }
    // (he holds his last pose while something of his is still coming: a round banking, an orb about to fall in)
    if (t >= M.end && (!B.fx.busy || t >= M.end + 3)) {
      // after High Noon he's spent: down on one knee a good while, open
      if (this.move === 'noon') { this.noonDone = true; Stage.darken(0.06); this.spend(RK_FIGHT.spent); return; }
      this.endMove(); return;
    }
    if (t < M.link || B.fx.busy) return;
    if (this.queue.length) { this.endMove(true); return; }
    // greed: someone still hitting him as he finishes can get one more, straight away
    if (this.asked || G.lab) return;
    this.asked = true;
    const P = G.player;
    if (P.dead || G.simTime - (this.struckAt || -9) > GREED.fresh || dist(this, P) > GREED.near || this.answered || Math.random() > GREED.chance[this.act - 1]) { this.answered = false; return; }
    this.queue = [pick(this.answers().filter(q => q !== this.move))];
    this.answered = true;
    this.snarl();
    FX.ring(this.x, this.y, 30, 150, '#b474ff', 0.32, 7);
    this.flash = 0.12;
    this.endMove(true);
  }
  // fast: straight on into the next of a set
  endMove(fast = false) {
    this.move = null; this.M = null; this.check = null;
    this.gapT = fast ? 0.02 : rand(...RK_FIGHT.gap[this.act - 1]);
    if (!fast) this.play('stand');
    this.go('idle');
  }
  snarl() { Sfx.play('rkLaugh'); this.body.look.mood = 'cackle'; }

  // Everything a blow touches that it hasn't yet. true if it hurt anyone
  strike(blow, shapes, got, from) {
    if (this.staged || this.state === 'corpse') return false;
    const D = RK_BLOWS[blow], src = { x: from.x, y: from.y, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o) };
    let hurt = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t) || (t.z || 0) > 60) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      const ang = s.k === 'lane' ? s.ang : angTo(from, t);
      const r = t.takeHit(G.player.maxHp * D.dmg * this.dmgMult, src, { ang, shove: D.shove, down: D.down });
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
        const want = angTo(B, this.target()), r = RK_FIGHT.turn[this.act - 1];
        B.dir = turnToward(B.dir, want, r * dt);
        this.gapT -= dt;
        if (this.gapT > 0) break;
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }
      case 'close': {
        this.lookAgain();
        const q = this.target(), M = RKM[this.then];
        B.dir = turnToward(B.dir, angTo(B, q), 4 * dt);
        B.goK = RK_FIGHT.walk[this.act - 1];
        if (dist(B, q) < M.far * 0.8 || this.t > 3.2) this.begin(this.then);
        break;
      }
      case 'move': this.updateMove(dt); break;
      case 'jar': if (B.done) jarDone(this); break;
      case 'down':
        if (this.t >= this.downT && this.once('up')) this.play('getup');
        if (this.did.up && B.id === 'getup' && B.done) { this.stagger = 0; this.queue = []; this.endMove(); }
        break;
      case 'change': this.updateChange(); break;
      case 'dying': this.updateDying(dt); break;
    }
    B.update(dt);
    RkNoon.update(dt);
    this.sync();
  }

  // ------------------------------------------------------------ thrown back, and knocked down

  jar() {
    if (['change', 'dying', 'intro', 'corpse'].includes(this.state) || this.move === 'noon') return false;
    this.queue = []; this.move = null; this.M = null;
    this.play('jar');
    this.go('jar');
    Sfx.play('rkRoar', 0.3);
  }
  knockDown(sec) {
    this.downT = sec; this.queue = []; this.check = null; this.move = null; this.M = null;
    this.play('down');
    this.go('down');
  }
  // (spent after High Noon: the same as knocked down, but he's already on his knee)
  spend(sec) {
    this.downT = sec; this.queue = []; this.check = null; this.move = null; this.M = null;
    this.play('spent');
    this.go('down');
  }
  onPerfectDodged() { this.addStagger(20); }
  addStagger(v) {
    // (nothing stops High Noon once it's begun)
    if (this.down || this.staged || this.state === 'jar' || this.move === 'noon') return;
    this.stagger += v * 0.55;
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
    this.knockDown(4 + holdFast());
  }

  // ------------------------------------------------------------ being hit

  // Whichever part faces him: his hat from in front, a cannon from its side.
  partFor(src) {
    const a = angDiff(this.body.ang, angTo(this, src));
    return Math.abs(a) < 0.8 ? 'hat' : a > 0 ? 'gunR' : 'gunL';
  }
  partAt(name) {
    const J = this.rig.J, p = name === 'hat' ? J.head : name === 'gunR' ? J.aR[2] : J.aL[2];
    return { x: p.x, y: p.y, u: p.u + (name === 'hat' ? 14 : 0), r: name === 'hat' ? 30 : 28 };
  }
  takeHit(dmg, src, opts = {}) {
    // (gone to smoke, there's nothing to hit)
    if (this.staged || (this.body.m && this.body.m.veil > 0.5)) return null;
    const P = G.player, mine = src === P;
    if (this.down) dmg *= 1.3;
    if (mine) { this.struckAt = G.simTime; chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo); }
    this.flash = 0.07;
    const a = opts.ang || 0;
    if (this.rig.flinch && !this.down) this.rig.flinch(a, (opts.tier || 1) >= 2 ? 90 : 45);
    const J = this.rig.J, at = J && J.chest;
    if (at) FX.bitBurst(at.x, at.y, at.u, (opts.tier || 1) >= 2 ? 7 : 4, { ang: a, speed: 200, up: 140, life: 0.4, cols: ['#ead4ff', '#8a30e0', '#1a0d22'] });
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name);
    part.broken = true; part.hp = 0; this.body.broke[name] = true;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play(name === 'hat' ? 'rkSnap' : 'rkClank', 1); feel(5, this);
    const cols = name === 'hat' ? ['#6a5e70', '#242028', '#cabec2'] : ['#c4bad6', '#474052', '#ffe9a8'];
    FX.burst(at.x, at.y, 22, cols[0], { speed: 460, life: 0.8, size: 7, up: 340, grav: 800, z: at.u });
    FX.bitBurst(at.x, at.y, at.u, 26, { speed: 400, up: 340, life: 0.8, cols });
  }

  // ------------------------------------------------------------ staged moments

  updateIntro() {
    const B = this.body;
    if (this.once('setup')) { Stage.letterbox(true); G.lockInput = true; }
    if (!B.done) return;
    if (this.first && !G.lab) { G.save.rourkeSeen = 1; writeSave(); }
    Stage.letterbox(false); G.lockInput = false; Sfx.intensity(true);
    this.endMove(); this.gapT = 0.5;
  }
  // Unbound: both cannons up and crossed over his head, then down and out with a roar, and his aura erupts.
  // From then on everything he does is a quarter faster.
  change() {
    this.queue = []; this.move = null; this.M = null;
    Stage.letterbox(true); Stage.darken(0.12);
    this.body.fx.disarm();
    this.play('rise', angTo(this.body, G.player));
    this.go('change');
  }
  updateChange() {
    const B = this.body;
    if (!B.done) return;
    Stage.letterbox(false); Stage.darken(0.06);
    B.p2 = true;
    this.act = 2; this.setIdx = 0; this.bag = null; this.queue = []; this.enrage = Math.floor(this.enrage / 2);
    this.endMove(); this.gapT = 0.4;
  }

  die() {
    if (this.state === 'dying') return;
    this.hp = 0; this.check = null; this.queue = []; this.move = null; this.M = null;
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    this.body.fx.disarm();
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.go('dying');
    this.play('dying', angTo(this.body, G.player));
  }
  updateDying() {
    const B = this.body;
    // he comes apart into violet smoke, from his feet up, as the wisps rise
    B.alpha = 1 - smooth(clamp((B.t - 6.1) / 1.9, 0, 1));
    // (his shadow on the floor goes with him: the dark under his feet shrinks, and once he's gone there's no body to cast one)
    this.r = RK_FIGHT.r * B.alpha;
    if (B.alpha <= 0.02 && this.once('gone')) this.rig = { J: B.rig.J, time: 0, flinch() {} };
    if (B.t < 8.7) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    examPassed();
  }

  // For the boss lab: as he is in an act.
  labForm(a) {
    const B = this.body;
    B.p2 = a > 1; B.aura = a > 1 ? 1 : 0;
    if (this.state === 'idle') this.play('stand');
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) { this.body.lit = this.lit; this.body.drawGround(ctx); }
  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ(alpha);
    if (!J || B.alpha <= 0.01) return;
    let tint = null;
    if (this.flash > 0) tint = { color: '#ffffff', a: Math.min(0.18, this.flash * 3) };
    B.lit = this.lit;
    B.draw(ctx, { J, tint, jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0 });
  }
}
// the same choices as the other bosses (go, once, and whom he goes for: one time in ten, a shadow)
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Rourke.prototype[f] = Ashfang.prototype[f];

// What he leaves in the world (his rounds, smoke, bombs, the giant cannons, the kicked one), drawn over
// everything else so a round is never hidden behind somebody. It sits among the projectiles only to be drawn.
class RkLayer {
  constructor(b) { this.b = b; this.x = b.body.x; this.y = b.body.y; this.z = 0; this.dead = false; this.light = [24, 14, 36]; }
  update() {}
  draw(ctx) { const B = this.b.body; B.fx.drawWorldBits(ctx, null); if (B.shade) B.shade.body.fx.drawWorldBits(ctx, null); }
}

// The street: lanterns round the walls.
function setupStreet(room) {
  room.cages = []; room.torches = [];
  for (const a of [-1.24, -0.62, 0.62, 1.24]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.85, 1.85, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
}
BOSSES.rourke = {
  name: 'Rourke', title: 'THE LAST GUN', bar: 'ROURKE, THE LAST GUN', size: 66,
  tones: ['#b474ff', '#ead4ff', '#12042a', '#d8b4ff'],
  act2: ['#ead4ff', '#8a30e0'],
  xp: 400,
  place(room) {
    setupStreet(room);
    RkNoon.prep(room);
    const b = new Rourke(PIT.cx, PIT.cy - 120);
    G.projectiles.push(b.layer);
    return b;
  },
  rise() {},
  lab: ['cross', 'roundabout', 'fused', 'bigguns', 'bombs', 'kick', 'fan', 'brass', 'bank', 'graves', 'halo', 'deadeye', 'kata', 'phantom', 'eclipse', 'rites', 'noon'],
  labAct(b, a) { b.act = Math.min(2, a); b.labForm(b.act); },
  labCheck: ['KNOCK DOWN', b => b.knockDown(4)],
};
